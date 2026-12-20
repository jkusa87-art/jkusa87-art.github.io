/* GPL-3.0-only. No network, storage, analytics, or message history. */
(function(){
"use strict";
const rules={"blik":"\\bblik\\w*\\b","request":"\\b(?:podaj|podasz|podac|podajcie|podeslij|podeslesz|podeslac|wyslij|wyslesz|wyslac|przeslij|przeslesz|przeslac|przelej|przelejesz|przelac|zrob|zrobisz|zrobic|zaplac|zaplacisz|zaplacic|pozycz|pozyczysz|pozyczyc|daj|dasz|dac|potwierdz|potwierdzisz|potwierdzic|send|give|pay|transfer|approve)\\b","credential":"\\b(?:kod sms|kod z sms|kod autoryzacyjny|kod weryfikacyjny|kod z aplikacji|haslo|pin|otp|verification code|password)\\b","payment":"\\b(?:przelew\\w*|pieniadz\\w*|pieni[ea]dz\\w*|pieniedzy|gotowk\\w*|platnos\\w*|zl|pln|money|payment|cash|transfer|wire)\\b","urgency":"\\b(?:pilnie|szybko|natychmiast|teraz|zaraz|od razu|nie ma czasu|za chwile|dzisiaj|urgent\\w*|right now|immediately|asap)\\b","repayment":"\\b(?:oddam\\w*|zwroce|zwroci\\w*|oddac|pay you back|repay)\\b","authority":"\\b(?:bank\\w*|policj\\w*|prokurator\\w*|pracownik banku|konsultant\\w*|bank officer|police)\\b","account":"\\b(?:zablokow\\w*|blokad\\w*|zagrozon\\w*|wlaman\\w*|wlamal\\w*|podejrzan\\w* transakcj\\w*|bezpieczn\\w* kont\\w*|konto techniczne|blocked|compromised|safe account)\\b","relative":"\\b(?:wnucz\\w*|wnuk\\w*|babci\\w*|dziad\\w*|syn\\w*|cork\\w*|mam\\w*|tat\\w*|grandson|granddaughter|grandma|grandpa|mom|dad)\\b","crisis":"\\b(?:wypad\\w*|potrac\\w*|szpital\\w*|kaucj\\w*|areszt\\w*|accident|hospital|bail)\\b","remote":"\\b(?:any\\s*desk|team\\s*viewer|rust\\s*desk|quick\\s*assist|zdaln\\w* pulpit\\w*|zdaln\\w* dostep\\w*|remote access)\\b","install":"\\b(?:zainstal\\w*|instaluj\\w*|pobierz\\w*|uruchom\\w*|udostepnij\\w* ekran\\w*|install\\w*|download\\w*|run|share your screen)\\b","secrecy":"\\b(?:nikomu nie m[o\u00f3]w|nie mow nikomu|nie dzwon\\w*|nie rozlaczaj\\w*|zachowaj tajemnic\\w*|tylko miedzy nami|dont tell|do not tell|dont hang up|do not hang up)\\b","new_number":"\\b(?:nowy numer|nowego numeru|nowym numerze|zmienil\\w* numer|stary numer|new number)\\b"};
const labels={"en":{"scam_check":"Check suspicious message","scam_prompt":"Paste a suspicious message (Polish-first rules; local only).","scam_invalid":"Empty or unsupported message.","scam_strong_signals":"Strong scam indicators — pause","scam_review":"Verify this message","scam_no_pattern":"No known rule matched — not a safety guarantee","scam_blik_pressure":"BLIK request with pressure or other context","scam_remote_access_pressure":"Remote access request with pressure or bank context","scam_family_emergency":"Family emergency and money request","scam_bank_impersonation":"Bank or authority, account warning and payment request","scam_new_number_payment":"New number and money request","scam_coercive_payment":"Pressure, secrecy or repayment promise with money request","scam_blik_request":"BLIK request","scam_credential_request":"Request for a password or verification code","scam_credential_pressure":"Request for a password or verification code with pressure or impersonation","scam_remote_access_request":"Remote access installation request","scam_account_warning":"Account warning","scam_family_emergency_context":"Family emergency context","scam_new_number_context":"New number and payments","scam_guidance":"Experimental contextual rules, not an AI verdict. Do not send codes, money or install remote access on a stranger’s request. Verify independently by calling a known number.","scam_share":"Ask a trusted person for help","scam_share_text":"I received a suspicious request. Please contact me so we can verify it.","scam_intro":"Paste a message or share text explicitly from another app. Nothing is monitored in the background. Analysis is local."},"pl":{"scam_check":"Sprawdź podejrzaną wiadomość","scam_prompt":"Wklej podejrzaną wiadomość (reguły głównie polskie, tylko lokalnie).","scam_invalid":"Pusta lub nieobsługiwana wiadomość.","scam_strong_signals":"Silne oznaki oszustwa — zatrzymaj się","scam_review":"Zweryfikuj tę wiadomość","scam_no_pattern":"Brak trafienia reguł — nie jest to gwarancja bezpieczeństwa","scam_blik_pressure":"Prośba o BLIK z presją lub innymi sygnałami","scam_remote_access_pressure":"Prośba o zdalny dostęp w kontekście presji lub banku","scam_family_emergency":"Rodzinny wypadek i prośba o pieniądze","scam_bank_impersonation":"Bank lub instytucja, ostrzeżenie o koncie i żądanie płatności","scam_new_number_payment":"Nowy numer i prośba o pieniądze","scam_coercive_payment":"Presja, tajemnica lub obietnica zwrotu przy prośbie o pieniądze","scam_blik_request":"Prośba o BLIK","scam_credential_request":"Prośba o hasło lub kod weryfikacyjny","scam_credential_pressure":"Prośba o hasło lub kod w kontekście presji lub podszywania się","scam_remote_access_request":"Prośba o instalację zdalnego dostępu","scam_account_warning":"Ostrzeżenie dotyczące konta","scam_family_emergency_context":"Rodzinna sytuacja awaryjna","scam_new_number_context":"Nowy numer i płatności","scam_guidance":"Eksperymentalne reguły kontekstowe, nie werdykt AI. Nie podawaj kodów, nie przelewaj pieniędzy ani nie instaluj zdalnego dostępu na prośbę niezweryfikowanej osoby. Zadzwoń na znany numer.","scam_share":"Poproś zaufaną osobę o pomoc","scam_share_text":"Otrzymałem podejrzaną prośbę. Skontaktuj się ze mną, abyśmy mogli ją sprawdzić.","scam_intro":"Wklej wiadomość lub świadomie udostępnij tekst z innej aplikacji. Brak monitoringu w tle. Analiza jest lokalna."}};
const compiled=Object.entries(rules).map(([name,re])=>[name,new RegExp(re)]);
function inspect(text){
  if(typeof text!=="string"||!text.trim()||text.length>8192)throw new Error("invalid_message");
  const clean=text.toLowerCase().replace(/ł/g,"l").normalize("NFKD").replace(/[\p{Mn}\p{Cf}]/gu,"").replace(/[^a-z0-9]+/g," ").trim();
  const flags=new Set(compiled.filter(([,re])=>re.test(clean)).map(([n])=>n));
  const all=(...k)=>k.every(n=>flags.has(n)), any=(...k)=>k.some(n=>flags.has(n));
  const patterns=[];
  if(all("blik","request")&&any("urgency","repayment","account","secrecy"))patterns.push("blik_pressure");
  if(all("credential","request")&&any("urgency","authority","account","secrecy"))patterns.push("credential_pressure");
  if(all("remote","install")&&any("authority","account","urgency","payment","secrecy"))patterns.push("remote_access_pressure");
  if(all("relative","crisis")&&any("payment","request","secrecy"))patterns.push("family_emergency");
  if(all("authority","account")&&any("payment","request","remote","secrecy"))patterns.push("bank_impersonation");
  if(all("new_number","request")&&any("payment","blik","urgency","repayment"))patterns.push("new_number_payment");
  if(all("payment","request","secrecy")||all("payment","request","urgency","repayment"))patterns.push("coercive_payment");
  const strong=patterns.length>0;
  if(!strong){
    if(all("blik","request"))patterns.push("blik_request");
    if(all("credential","request"))patterns.push("credential_request");
    if(all("remote","install"))patterns.push("remote_access_request");
    if(all("authority","account"))patterns.push("account_warning");
    if(all("relative","crisis"))patterns.push("family_emergency_context");
    if(all("new_number","payment"))patterns.push("new_number_context");
  }
  return {module:"paker-anti-scam-rules-v1",status:strong?"strong_signals":patterns.length?"review":"no_pattern",
    patterns,signals:[...flags].sort(),analysis:"contextual_rules_not_ml",verdict:"not_a_safety_verdict",network_used:false};
}
if(typeof module!=="undefined"&&module.exports){module.exports={inspect};return;}
const copy={
 pl:{back:"← Aplikacje Paker",tag:"Bezpieczeństwo • wersja rozwojowa",headline:"Sprawdź, zanim zaufasz.",description:"AI Security by Paker to rozwijany pakiet ochrony komputera i telefonu. Wypróbuj lokalny analizator podejrzanych wiadomości.",demo:"Sprawdź wiadomość",demoDesc:"Wklej podejrzaną wiadomość. Nie wpisuj rzeczywistych kodów, haseł ani danych osobowych. Tekst będzie analizowany wyłącznie w przeglądarce.",placeholder:"Wklej tekst wiadomości (maks. 8192 znaki)",analyze:"Sprawdź",clear:"Wyczyść",example:"Wstaw przykład",initial:"Wynik pojawi się tutaj.",source:"Kod źródłowy",sourceDesc:"Wersja 0.4.0-alpha · źródła, nie instalator. Nie zastępuje używanego antywirusa.",modules:"Stan modułów",m1:"Skaner plików",m1d:"Lokalna identyfikacja SHA-256, opcjonalny silnik ClamAV.",m2:"AI Link",m2d:"Eksperymentalny model cech hosta; nie rozstrzyga o bezpieczeństwie.",m3:"Anti-Scam",m3d:"Reguły kontekstowe; wklejanie i udostępnianie tekstu.",m4:"Password Vault",m4d:"Generator haseł. Sejf pozostaje w planie.",m5:"APK Inspect",m5d:"Analiza metadanych archiwum. Podpis nie jest weryfikowany.",m6:"Bazy zagrożeń",m6d:"Prototyp sprawdzania podpisu Ed25519; brak produkcyjnego klucza.",download:"Pobierz źródła ZIP",privacy:"Prywatność: demo nie wysyła tekstu, nie zapisuje historii i nie monitoruje innych aplikacji.",notAI:"To demonstracja reguł, nie model językowy i nie werdykt bezpieczeństwa. Brak ostrzeżeń nie oznacza, że wiadomość jest prawdziwa."},
 en:{back:"← Paker apps",tag:"Security • development preview",headline:"Check before you trust.",description:"AI Security by Paker is a developing security suite for computers and phones. Try the local suspicious-message analyzer.",demo:"Check a message",demoDesc:"Paste a suspicious message. Do not enter real codes, passwords or personal data. Text is analyzed only in your browser.",placeholder:"Paste message text (max. 8192 characters)",analyze:"Check",clear:"Clear",example:"Insert example",initial:"The result will appear here.",source:"Source code",sourceDesc:"Version 0.4.0-alpha · source, not an installer. Keep your existing antivirus.",modules:"Module status",m1:"File scanner",m1d:"Local SHA-256 identification and optional ClamAV engine.",m2:"AI Link",m2d:"Experimental hostname-feature model; not a safety verdict.",m3:"Anti-Scam",m3d:"Contextual rules for pasted or explicitly shared text.",m4:"Password Vault",m4d:"Password generator. The vault is planned.",m5:"APK Inspect",m5d:"Archive metadata. Signatures are not verified.",m6:"Threat indicators",m6d:"Ed25519 verification prototype; no production key.",download:"Download source ZIP",privacy:"Privacy: the demo does not transmit text, store history, or monitor other apps.",notAI:"This is a rule demonstration, not a language model or safety verdict. No match does not establish that a message is genuine."}
};
let lang=(navigator.language||"en").toLowerCase().startsWith("pl")?"pl":"en";
const $=id=>document.getElementById(id);
function language(l){
  lang=l;document.documentElement.lang=l;
  document.querySelectorAll("[data-copy]").forEach(node=>{node.textContent=copy[l][node.dataset.copy]});
  $("message").placeholder=copy[l].placeholder;
  $("pl").setAttribute("aria-pressed",String(l==="pl"));$("en").setAttribute("aria-pressed",String(l==="en"));
  reset();
}
function reset(){ $("result").className="result";$("result-title").textContent=copy[lang].initial;$("result-list").replaceChildren();$("guidance").textContent="";}
$("check").addEventListener("click",()=>{
  reset();
  try{
    const r=inspect($("message").value);
    $("result").classList.add(r.status);
    $("result-title").textContent=labels[lang]["scam_"+r.status];
    for(const pattern of r.patterns){const li=document.createElement("li");li.textContent=labels[lang]["scam_"+pattern];$("result-list").append(li);}
    $("guidance").textContent=labels[lang].scam_guidance;
  }catch(e){$("result-title").textContent=labels[lang].scam_invalid;}
  finally{$("message").value="";}
});
$("clear").addEventListener("click",()=>{$("message").value="";reset();$("message").focus();});
$("example").addEventListener("click",()=>{$("message").value=lang==="pl"?"Hej, podeślesz mi kod BLIK? Muszę pilnie zapłacić. Oddam wieczorem.":"Please send a verification code right now. Your bank account is blocked.";reset();$("message").focus();});
$("pl").addEventListener("click",()=>language("pl"));$("en").addEventListener("click",()=>language("en"));
language(lang);
})();
