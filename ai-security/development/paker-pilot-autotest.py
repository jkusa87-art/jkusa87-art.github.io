"""Visible, bounded Windows 11 pilot for the exact tested Paker beta source.
GPL-3.0-only. No remote control, persistence, administrator rights, or private-data scan.
Run with Python -I; --online explicitly permits public CERT and FreshClam data.
"""
from __future__ import annotations

import argparse
import hashlib
import importlib.util
import os
from pathlib import Path
import platform
import re
import stat
import subprocess
import sys
import tempfile
import threading
import time
import uuid
import zipfile

APP_DIGEST = "13e0ba1bc017703d98c49e6737f509499989c5ec45ab73a84a1891cde559fb6a"
CLAM_DIGEST = "90169f5e551010bfbd0208b50d9b2fa8988ef396cccbd46b0cc8cae03e22a4a4"
PILOT_NAME = re.compile(r"Paker-Pilot-[0-9a-f]{32}", re.I)


class Blocked(Exception):
    """Fixed, non-sensitive reason for an unexecuted or incomplete test."""


def require(condition, reason):
    if not condition:
        raise AssertionError(reason)


def plain(path, directory=False):
    try:
        info = path.lstat()
        return (stat.S_ISDIR(info.st_mode) if directory else stat.S_ISREG(info.st_mode)) and not (
            getattr(info, "st_file_attributes", 0) & 0x400)
    except OSError:
        return False


def digest_copy(source, destination, expected):
    # Work with a fresh private copy, then verify the exact bytes that are extracted.
    if not plain(source):
        raise Blocked("Brak zwyklego pliku archiwum")
    h = hashlib.sha256()
    with source.open("rb") as inp, destination.open("xb") as out:
        for chunk in iter(lambda: inp.read(1024 * 1024), b""):
            h.update(chunk)
            out.write(chunk)
    require(h.hexdigest() == expected, "Nieprawidlowa suma kontrolna archiwum")


def find_pilot(local):
    # Prefer the source directory from the previous test command, otherwise
    # inspect only the exact Paker pilot directory names under LOCALAPPDATA.
    found = []
    current = Path.cwd()
    for p in (current, current.parent):
        if p.parent == local and PILOT_NAME.fullmatch(p.name) and plain(p, True):
            found.append(p)
    for p in local.iterdir():
        if PILOT_NAME.fullmatch(p.name) and plain(p, True) and p not in found:
            found.append(p)
    # Unique prior pilot archives only; no user documents or recursive search.
    others = sorted(found[1:] if found else [], key=lambda p:p.stat().st_mtime, reverse=True)
    candidates = ([found[0]] + others) if found else []
    for p in candidates[:20]:
        if plain(p / "Paker.zip") and plain(p / "ClamAV.zip"):
            with (p / "Paker.zip").open("rb") as f:
                if hashlib.file_digest(f, "sha256").hexdigest() == APP_DIGEST:
                    return p
    raise Blocked("Nie znaleziono poprzedniej zweryfikowanej paczki Paker-Pilot")


class Results:
    def __init__(self, path):
        self.path = path
        self.count = {"OK":0,"BLAD":0,"POMINIETY":0}

    def line(self, text):
        print(text, flush=True)
        with self.path.open("a", encoding="utf-8") as f:
            f.write(text + "\n")

    def run(self, name, test):
        self.line("\n>>> " + name)
        try:
            detail = test()
        except Blocked as e:
            status, detail = "POMINIETY", str(e)
        except AssertionError as e:
            status, detail = "BLAD", str(e)
        except Exception as e:
            # Never include paths, raw subprocess logs, data or credentials.
            status, detail = "BLAD", type(e).__name__
        else:
            status = "OK"
        self.count[status] += 1
        self.line(f"[{status}] {name}" + (f" - {detail}" if detail else ""))
        return status == "OK"

    def summary(self):
        self.line("\n=== PODSUMOWANIE ===")
        self.line(" | ".join(f"{key}: {value}" for key,value in self.count.items()))
        self.line("Testy syntetyczne. Brak wyniku nie oznacza bezpieczenstwa pliku.")
        self.line("Nie testowano podpisanego instalatora ani fizycznego Androida.")
        print(f"Raport lokalny: {self.path}", flush=True)


def visible_wait(operation, description, log):
    stop = threading.Event()
    output = []
    def work():
        try:
            output.append((True, operation(stop)))
        except Exception as exc:
            output.append((False, exc))
    thread = threading.Thread(target=work, daemon=False)
    thread.start()
    start = time.monotonic()
    try:
        while thread.is_alive():
            thread.join(10)
            if thread.is_alive():
                log.line(f"  {description} ({int(time.monotonic()-start)} s)...")
    except KeyboardInterrupt:
        stop.set()
        thread.join()
        raise
    require(len(output)==1,"Brak wyniku zadania")
    ok, value = output[0]
    if not ok:
        raise value
    return value


def checks(source, engine, work, results, online):
    # Import only the verified beta source from the freshly extracted directory.
    sys.path.insert(0,str(source))
    sys.dont_write_bytecode = True
    from shared.scanner import VERSION, ClamAV, scan_paths, summarize, MAX_FILES
    from shared.scam import inspect_message
    from shared.url_ai import inspect_url
    from shared.cert_feed import CertSnapshot, check_text_url, fetch_cert
    from shared.passwords import generate_password, GROUPS
    from shared.clam_worker import managed_database
    from shared.clam_update import update_database
    from shared.clam_database import database_status
    from shared.vault import backend_available, encrypt_vault, decrypt_vault

    require(VERSION == "0.20.0-beta.1", "Niewlasciwy kandydat")
    fixtures = work / "fixtures"
    fixtures.mkdir()
    ordinary = fixtures / "ordinary.txt"
    marker = fixtures / "marker.txt"
    ordinary.write_text("Nieszkodliwy dokument testowy 123",encoding="utf-8")
    payload = b"PAKER-HARMLESS-INTEGRATION-MARKER-932753"
    marker.write_bytes(payload)
    database = work / "synthetic-db"
    database.mkdir()
    (database / "synthetic.ndb").write_text("Paker.CI.Harmless:0:*:" + payload.hex() + "\n",encoding="ascii")

    def gui():
        p = subprocess.run([sys.executable,"-I",str(source/"dev/python315_smoke.py")],
                           cwd=source, capture_output=True, timeout=60)
        require(p.returncode == 0, f"GUI zwrocilo kod {p.returncode}")
        return "okno, zakladki, skan GUI, stan paska postepu"
    results.run("Windows: prawdziwe okno i skan GUI", gui)

    def files():
        rows=list(scan_paths([ordinary,marker]))
        require(len(rows)==2 and all(r.sha256 and r.state=="unknown" for r in rows),"Niepoprawne wyniki SHA-256")
        require(ordinary.read_text(encoding="utf-8")=="Nieszkodliwy dokument testowy 123","Plik testowy sie zmienil")
        limited=list(scan_paths([ordinary,marker],max_files=1))
        require(len(limited)==2 and summarize(limited)["execution_status"]=="incomplete"
                and any(e.code=="file_limit" for e in limited[-1].evidence),"Brak jawnego limitu")
        return f"2 pliki i test limitu (ustawienie produkcyjne: {MAX_FILES})"
    results.run("Skanowanie plikow i oznaczanie niepelnego skanu",files)

    def scams():
        examples=[("Hej, podeślesz mi kod BLIK? Muszę pilnie zapłacić. Oddam wieczorem.","strong_signals"),
                  ("Dzień dobry, pracownik banku. Konto jest zablokowane. Zainstaluj AnyDesk natychmiast.","strong_signals"),
                  ("Babciu, miałem wypadek. Przelej mi pieniądze, nie dzwoń do nikogo.","strong_signals"),
                  ("Zapłaciłem dziś BLIKIEM za zakupy.","no_pattern")]
        for text,expected in examples:
            r=inspect_message(text)
            require(r["status"]==expected and r["network_used"] is False,"Niezgodny wynik syntetycznej wiadomosci")
        return "BLIK, zdalny pulpit, na wnuczka i zwykla wiadomosc"
    results.run("Antyscam: lokalna analiza fikcyjnych wiadomosci", scams)

    def urls():
        r=inspect_url("https://example.invalid/")
        require(r["network_used"] is False,"Analiza URL nie byla lokalna")
        snapshot=CertSnapshot(frozenset({"example.invalid"}),time.monotonic())
        require(check_text_url("https://example.invalid/",snapshot,enabled=True)=="match","Brak dopasowania domeny")
        return "analiza tekstowa bez otwierania adresow"
    results.run("Linki AI i lokalne dopasowanie domen",urls)

    def clam():
        c=ClamAV(engine,timeout=60,database=database)
        positive=c.scan(marker)
        negative=c.scan(ordinary)
        require(positive.state=="detected",f"Syntetyczna sygnatura: {positive.state}")
        require((negative.state,negative.code)==("incomplete","clam_db_missing"),"Brak zachowawczej oceny bez bazy")
        return "wykrycie nieszkodliwego znacznika i brak falszywej deklaracji bezpieczenstwa"
    results.run("ClamAV: rzeczywisty silnik i syntetyczna sygnatura",clam)

    def probe():
        r=update_database(engine,probe=True,timeout=45)
        require(r.state=="probe_ok",f"FreshClam: {r.state}")
        return "oficjalny aktualizator uruchamia sie lokalnie"
    results.run("FreshClam: sprawdzenie lokalnego uruchomienia",probe)

    def passwords():
        value=generate_password(24)
        require(len(value)==24 and all(any(c in group for c in value) for group in GROUPS),"Niepoprawny generator")
        return "haslo testowe nie jest wyswietlane ani zapisywane"
    results.run("Generator hasel",passwords)

    def yara():
        if importlib.util.find_spec("yara") is None:
            raise Blocked("Brak opcjonalnego yara-python w izolowanym interpreterze")
        from shared.yara_adapter import YaraEngine
        y=YaraEngine(b'rule PakerPilot { strings: $a = "Paker pilot YARA" condition: $a }')
        require(y.scan(b"Paker pilot YARA").state=="review","Brak dopasowania syntetycznej reguly")
        return "syntetyczna regula"
    results.run("YARA: opcjonalny lokalny silnik",yara)

    def vault():
        if not backend_available():
            raise Blocked("Brak opcjonalnej biblioteki cryptography w izolowanym interpreterze")
        master="Fictional Paker pilot password only"
        require(decrypt_vault(encrypt_vault([],master),master)==[],"Niepoprawny roundtrip sejfu")
        return "tylko fikcyjny sejf w pamieci"
    results.run("Sejf hasel: szyfrowanie i odszyfrowanie",vault)

    def cert_live():
        if not online:
            raise Blocked("Brak zgody --online")
        snapshot=visible_wait(lambda stop:fetch_cert(stop=stop),"Pobieranie publicznej listy CERT",results)
        require(len(snapshot.domains)>0 and snapshot.status()=="active","Lista nieaktywna")
        # The chosen domain is checked as text only; it is never opened, resolved or printed.
        require(check_text_url("https://"+min(snapshot.domains)+"/",snapshot,enabled=True)=="match","Brak trafienia listy")
        return f"{len(snapshot.domains)} domen i dopasowanie lokalne"
    results.run("CERT Polska: pobranie publicznej listy i dopasowanie",cert_live)

    def live_clam():
        if not online:
            raise Blocked("Brak zgody --online")
        try:
            current=managed_database()
            status=database_status(current)
        except FileNotFoundError:
            current=None
            status=None
        except (OSError,ValueError):
            raise Blocked("Katalog bazy niedostepny lub niepoprawny; nie zmieniono go")
        if status is not None and status.state=="recent_header":
            mode="Istniejacy aktualny naglowek bazy; bez ponownego pobierania"
        else:
            update=visible_wait(lambda stop:update_database(engine,stop,timeout=600),"Pobieranie i sprawdzanie bazy FreshClam",results)
            if update.state not in ("updated","current"):
                raise Blocked(f"Aktualizacja: {update.state}; kod={update.exit_code}; bez ponawiania")
            current=update.database
            mode="FreshClam: "+update.state
        status=database_status(current)
        require(status.state=="recent_header","Brak aktualnego naglowka sygnatur")
        ev=ClamAV(engine,timeout=120,database=current).scan(ordinary)
        require(ev.state=="no_detections",f"Plik testowy: {ev.state} ({ev.code})")
        return mode+"; brak wykrycia w pliku testowym (nie jest to werdykt bezpieczenstwa)"
    results.run("ClamAV: publiczne bazy i skan kontrolny",live_clam)


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--online",action="store_true",help="Jawna zgoda na pobranie publicznej listy CERT i sygnatur FreshClam")
    args=parser.parse_args()
    if os.name!="nt" or not os.environ.get("LOCALAPPDATA"):
        raise SystemExit("Autotest wymaga Windows i LOCALAPPDATA")
    local=Path(os.environ["LOCALAPPDATA"])
    report=local/("Paker-Autotest-"+uuid.uuid4().hex+".txt")
    with report.open("x",encoding="utf-8"):
        pass
    results=Results(report)
    results.line("PAKER SECURITY - LOKALNY AUTOTEST 0.20.0-beta.1")
    results.line(f"Python {platform.python_version()}, architektura {platform.machine()}")
    results.line("Bez administratora, bez skanowania prywatnych plikow, bez przesylania raportu.")
    results.line("Online: " + ("TAK - publiczna lista CERT i aktualizacja Paker/FreshClam; dostawcy widza IP i metadane." if args.online else "NIE"))
    try:
        with tempfile.TemporaryDirectory(prefix="Paker-Autotest-",dir=local) as tmp:
            work=Path(tmp)
            def prepare():
                pilot=find_pilot(local)
                results.line("  Sprawdzanie sum SHA-256 dwoch posiadanych paczek...")
                digest_copy(pilot/"Paker.zip",work/"copy-paker.zip",APP_DIGEST)
                digest_copy(pilot/"ClamAV.zip",work/"copy-clam.zip",CLAM_DIGEST)
                results.line("  Rozpakowywanie do jednorazowego katalogu testowego...")
                with zipfile.ZipFile(work/"copy-paker.zip") as z:
                    z.extractall(work/"source")
                with zipfile.ZipFile(work/"copy-clam.zip") as z:
                    z.extractall(work/"engine")
                engines=list((work/"engine").rglob("clamscan.exe"))
                require(len(engines)==1 and plain(engines[0]),"Nieprawidlowy uklad ClamAV")
                return "dwie zweryfikowane paczki; zadnych instalacji systemowych"
            if results.run("Weryfikacja zrodel i silnika",prepare):
                engine=next((work/"engine").rglob("clamscan.exe"))
                checks(work/"source/AI-Security-by-Paker",engine,work,results,args.online)
    except KeyboardInterrupt:
        results.line("[PRZERWANO] Anulowano przez uzytkownika.")
    except Exception as exc:
        results.count["BLAD"]+=1
        results.line("[BLAD] Autotest: "+type(exc).__name__)
    finally:
        results.summary()
    return 1 if results.count["BLAD"] else 2 if results.count["POMINIETY"] else 0


if __name__=="__main__":
    raise SystemExit(main())
