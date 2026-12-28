// x86_64-w64-mingw32-g++ -std=c++17 -Wall -Wextra -static -municode tests/wersja.cpp -o wersja.exe -lshell32 -ladvapi32 && wine wersja.exe versions.json [jezyk]
#include "../wspolne/paker-wersja.h"
#include <cstdio>
#include <fstream>
#include <iterator>
using namespace paker_wersja;
int wmain(int ac, wchar_t **av) {
    int bad = 0; auto t = [&](const char *n, bool ok) { printf("%s %s\n", ok ? "OK  " : "BLAD", n); bad += !ok; };
    t("nowsza", newer("0.10.0", "0.9.9") && newer("v1.0.0", "0.99.99")); t("ta sama i starsza", !newer("1.2.3", "1.2.3") && !newer("1.2.2", "1.2.3")); t("zly numer", !newer("abc", "1.0.0") && !newer("1.0", "0.9.0"));
    std::ifstream f(av[1], std::ios::binary); std::string j((std::istreambuf_iterator<char>(f)), {}), v, u;
    t("menu start", find(j, "start-menu", v, u) && u.find("MenuStart-Windows.exe") != std::string::npos); t("system repair", find(j, "system-repair", v, u) && u.find("System-Repair-by-Paker") != std::string::npos);
    t("nieznany program", !find(j, "nie-ma-takiego", v, u)); t("pusty plik", !find("", "paker", v, u) && !find("{\"apps\":{\"paker\":{", "paker", v, u));
    t("obcy adres", !find("{\"apps\":{\"paker\":{\"version\":\"9.0.0\",\"files\":{\"windows\":\"https://example.com/a.exe\"}}}}", "paker", v, u));
    t("zly znak w adresie", !find("{\"apps\":{\"paker\":{\"version\":\"9.0.0\",\"files\":{\"windows\":\"https://github.com/jkusa87-art/a&calc.exe\"}}}}", "paker", v, u));
    for (const char *l : {"pl", "de", "fr", "es", "it", "pt", "nl", "cs", "sk", "uk", "ru", "tr", "zh"}) { auto x = texts(l); t(l, x != texts("en") && wcsstr(x[1], L"{v}") && wcsstr(x[1], L"{m}")); }
    if (ac > 2) { std::string l; for (wchar_t *c = av[2]; *c; c++) l += (char)*c; printf("wybor: %d\n", ask(L"Menu Start by Paker", "9.9.9", "0.8.1", l.c_str())); }
    return bad;
}
