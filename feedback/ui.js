(function () {
  'use strict';
  const strings = {
    en: {
      language:'Language',heading:'Feedback Center',intro:'Prepare a bug report, idea or feedback. Review the content before sharing it.',
      privacy:'This page prepares a report locally; it does not send anything, collect device information, save drafts or request access to your files. Do not enter passwords, keys, private files or unnecessary personal data. If you send an email, your email provider and the PakerSoft mailbox will process the message and your email address.',
      privacyLink:'Feedback privacy notice',
      app:'Application *',version:'Version (optional)',type:'Report type *',bug:'Bug',idea:'Feature request',opinion:'Opinion',help:'Help',platform:'Platform *',choosePlatform:'Select platform',other:'Other',description:'Description *',steps:'Steps to reproduce (optional)',preview:'Prepare preview',review:'Review the exact report',copy:'Copy report',download:'Save report (.json)',
      diagnosticsTitle:'Optional release diagnostics',diagnosticsHelp:'Paste only the JSON from the Paker release status panel. Other reports and raw logs are not accepted. The preview includes only approved public metadata fields.',diagnosticsLink:'Open release status',diagnosticsLabel:'Release report JSON (optional)',diagnosticsInvalid:'The release diagnostic JSON is invalid or exceeds the limit.',
      emailInstructions:'Copy the reviewed report, then open a new email and paste it into the message. You decide whether to send it. Contact: pakersoft@gmail.com.',email:'Open email to PakerSoft',
      publicWarning:'For general, non-sensitive feedback only, you can separately open the public Paker issue tracker and paste the reviewed report yourself. Never post personal information, secrets or security vulnerability details there.',
      tracker:'Open public tracker',ready:'Preview ready. Nothing has been sent.',copied:'Copied locally. Nothing has been sent.',copyError:'Select the report and copy it manually.',saved:'Download requested. Nothing has been sent.',invalid:'Check required fields and remove invalid control characters.'
    },
    pl: {
      language:'Język',heading:'Centrum zgłoszeń',intro:'Przygotuj zgłoszenie błędu, propozycję lub opinię. Sprawdź treść przed udostępnieniem.',
      privacy:'Ta strona przygotowuje zgłoszenie lokalnie: niczego nie wysyła, nie zbiera danych urządzenia, nie zapisuje szkiców i nie prosi o dostęp do plików. Nie wpisuj haseł, kluczy, prywatnych plików ani zbędnych danych osobowych. Jeżeli wyślesz e-mail, dostawca poczty i skrzynka PakerSoft będą przetwarzać wiadomość oraz Twój adres e-mail.',
      privacyLink:'Informacja o prywatności zgłoszeń',
      app:'Aplikacja *',version:'Wersja (opcjonalnie)',type:'Rodzaj zgłoszenia *',bug:'Błąd',idea:'Propozycja funkcji',opinion:'Opinia',help:'Pomoc',platform:'Platforma *',choosePlatform:'Wybierz platformę',other:'Inna',description:'Opis *',steps:'Kroki odtworzenia (opcjonalnie)',preview:'Przygotuj podgląd',review:'Sprawdź dokładną treść zgłoszenia',copy:'Kopiuj zgłoszenie',download:'Zapisz zgłoszenie (.json)',
      diagnosticsTitle:'Opcjonalna diagnostyka wydań',diagnosticsHelp:'Wklej wyłącznie JSON z panelu kontroli wydań Paker. Inne raporty i surowe logi nie są obsługiwane. Podgląd obejmie tylko dozwolone pola publicznych metadanych.',diagnosticsLink:'Otwórz kontrolę wydań',diagnosticsLabel:'Raport wydań JSON (opcjonalnie)',diagnosticsInvalid:'Raport diagnostyczny JSON jest niepoprawny lub przekracza limit.',
      emailInstructions:'Skopiuj sprawdzone zgłoszenie, otwórz nową wiadomość e-mail i wklej jej treść. Ty decydujesz o wysłaniu. Kontakt: pakersoft@gmail.com.',email:'Otwórz wiadomość do PakerSoft',
      publicWarning:'Wyłącznie ogólne, niewrażliwe uwagi możesz samodzielnie wkleić po sprawdzeniu do publicznego systemu zgłoszeń Paker. Nie publikuj tam danych osobowych, sekretów ani szczegółów luk bezpieczeństwa.',
      tracker:'Otwórz publiczne zgłoszenia',ready:'Podgląd gotowy. Niczego nie wysłano.',copied:'Skopiowano lokalnie. Niczego nie wysłano.',copyError:'Zaznacz i skopiuj zgłoszenie ręcznie.',saved:'Zlecono zapis pliku. Niczego nie wysłano.',invalid:'Sprawdź wymagane pola i usuń niedozwolone znaki sterujące.'
    }
  };
  const id = name => document.getElementById(name);
  const preset = PakerFeedback.prefill(location.hash);
  let savedLang = '';
  try { savedLang = localStorage.getItem('lang') || ''; } catch (_) {}
  let lang = preset.lang || (savedLang ? (savedLang === 'pl' ? 'pl' : 'en') : (/^pl(?:-|$)/i.test(navigator.language || '') ? 'pl' : 'en'));
  const t = key => strings[lang][key];
  let status = '', output = '';
  function show(key) { status = key; id('status').textContent = key ? t(key) : ''; }
  function translate() { document.documentElement.lang = lang; id('lang').value = lang; document.querySelectorAll('[data-text]').forEach(n => { n.textContent = t(n.dataset.text); }); show(status); }
  id('app').value = preset.app;
  id('version').value = preset.version;
  id('platform').value = preset.platform;
  translate();
  id('lang').addEventListener('change', () => { lang = id('lang').value; translate(); });
  id('form').addEventListener('input', () => { output = ''; id('output').value = ''; id('result').hidden = true; show(''); });
  id('form').addEventListener('submit', event => {
    event.preventDefault();
    const diagnosticText = id('diagnostics').value;
    if (diagnosticText !== '') {
      try { PakerFeedback.diagnostics(diagnosticText); }
      catch (_) { output = ''; id('output').value = ''; id('result').hidden = true; show('diagnosticsInvalid'); id('diagnostics').focus(); return; }
    }
    try {
      output = PakerFeedback.format(Object.fromEntries(['app','version','kind','platform','description','steps','diagnostics'].map(k => [k,id(k).value])));
      id('email').href = PakerFeedback.emailLink(id('kind').value);
      id('output').value = output; id('result').hidden = false; show('ready'); id('output').focus();
    } catch (_) { output = ''; id('output').value = ''; id('result').hidden = true; show('invalid'); }
  });
  id('copy').addEventListener('click', async () => {
    if (!output) return;
    try { await navigator.clipboard.writeText(output); show('copied'); }
    catch (_) { id('output').focus(); id('output').select(); show('copyError'); }
  });
  id('download').addEventListener('click', () => {
    if (!output) return;
    const link = document.createElement('a'), url = URL.createObjectURL(new Blob([output], { type:'application/json;charset=utf-8' }));
    link.href = url; link.download = 'paker-feedback.json'; document.body.appendChild(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000); show('saved');
  });
})();
