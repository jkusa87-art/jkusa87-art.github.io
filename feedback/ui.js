(function () {
  'use strict';
  const strings = {
    en: {
      language:'Language',heading:'Feedback Center',intro:'Prepare a bug report, idea or feedback. Review the content before sharing it.',
      privacy:'This page prepares a report locally; it does not send anything, collect device information, save drafts or request access to your files. Do not enter passwords, keys, private files or unnecessary personal data. If you send an email, your email provider and the PakerSoft mailbox will process the message and your email address.',
      privacyLink:'Feedback privacy notice',
      directContact:'Direct contact:',copyAddress:'Copy address',addressCopied:'Email address copied.',addressCopyError:'Select and copy the visible email address.',securityContact:'Report possible security vulnerabilities privately by email. Do not post technical details publicly.',
      clearDiagnostics:'Remove diagnostics',diagnosticsRemoved:'Diagnostics removed locally.',clearReport:'Clear report',clearConfirm:'Clear all report fields and the preview?',cleared:'Report cleared locally.',editReport:'Edit report',
      reviewed:'I checked this exact report and removed unnecessary sensitive information.',reviewNeeded:'Check the preview and confirm your review before sharing.',sharingReady:'Review confirmed. Nothing has been sent.',
      safetyHeading:'Potential sensitive content',safetyDetails:'Review and remove unnecessary sensitive information before sharing. This local check is not exhaustive and can produce false positives.',safetyEmail:'An email address may be present.',safetySecret:'A credential or secret may be present.',safetyPath:'A local user path may be present.',safetyDirection:'Text may contain invisible direction-control characters.',
      fieldRequired:'Complete this field:',fieldInvalid:'Check the content or length of this field:',
      app:'Application *',version:'Version (optional)',type:'Report type *',bug:'Bug',idea:'Feature request',opinion:'Opinion',help:'Help',platform:'Platform *',choosePlatform:'Select platform',other:'Other',description:'Description *',steps:'Steps to reproduce (optional)',preview:'Prepare preview',review:'Review the exact report',copy:'Copy report',download:'Save report (.json)',
      diagnosticsTitle:'Optional release diagnostics',diagnosticsHelp:'Paste only the JSON from the Paker release status panel. Other reports and raw logs are not accepted. The preview includes only approved public metadata fields.',diagnosticsLink:'Open release status',diagnosticsLabel:'Release report JSON (optional)',diagnosticsInvalid:'The release diagnostic JSON is invalid or exceeds the limit.',
      emailInstructions:'Copy the reviewed report, then open a new email and paste it into the message. You decide whether to send it. Contact: pakersoft@gmail.com.',email:'Open email to PakerSoft',
      publicWarning:'For general, non-sensitive feedback only, you can separately open the public Paker Manager issue tracker and paste the reviewed report yourself. Never post personal information, secrets or security vulnerability details there.',
      tracker:'Open public Paker Manager tracker',ready:'Preview ready. Nothing has been sent.',copied:'Copied locally. Nothing has been sent.',copyError:'Select the report and copy it manually.',saved:'Download requested. Nothing has been sent.',invalid:'Check required fields and remove invalid control characters.'
    },
    pl: {
      language:'Język',heading:'Centrum zgłoszeń',intro:'Przygotuj zgłoszenie błędu, propozycję lub opinię. Sprawdź treść przed udostępnieniem.',
      privacy:'Ta strona przygotowuje zgłoszenie lokalnie: niczego nie wysyła, nie zbiera danych urządzenia, nie zapisuje szkiców i nie prosi o dostęp do plików. Nie wpisuj haseł, kluczy, prywatnych plików ani zbędnych danych osobowych. Jeżeli wyślesz e-mail, dostawca poczty i skrzynka PakerSoft będą przetwarzać wiadomość oraz Twój adres e-mail.',
      privacyLink:'Informacja o prywatności zgłoszeń',
      directContact:'Kontakt bezpośredni:',copyAddress:'Kopiuj adres',addressCopied:'Skopiowano adres e-mail.',addressCopyError:'Zaznacz i skopiuj widoczny adres e-mail.',securityContact:'Możliwe luki bezpieczeństwa zgłaszaj prywatnie pocztą. Nie publikuj szczegółów technicznych.',
      clearDiagnostics:'Usuń diagnostykę',diagnosticsRemoved:'Usunięto diagnostykę lokalnie.',clearReport:'Wyczyść zgłoszenie',clearConfirm:'Wyczyścić wszystkie pola zgłoszenia i podgląd?',cleared:'Wyczyszczono zgłoszenie lokalnie.',editReport:'Edytuj zgłoszenie',
      reviewed:'Sprawdziłem dokładną treść zgłoszenia i usunąłem zbędne informacje wrażliwe.',reviewNeeded:'Sprawdź podgląd i potwierdź jego sprawdzenie przed udostępnieniem.',sharingReady:'Potwierdzono sprawdzenie. Niczego nie wysłano.',
      safetyHeading:'Możliwe dane wrażliwe',safetyDetails:'Sprawdź i usuń zbędne informacje wrażliwe przed udostępnieniem. Ta lokalna kontrola jest niepełna i może dawać fałszywe ostrzeżenia.',safetyEmail:'Możliwy adres e-mail.',safetySecret:'Możliwe dane uwierzytelniające lub sekret.',safetyPath:'Możliwa lokalna ścieżka użytkownika.',safetyDirection:'Możliwe niewidoczne znaki sterujące kierunkiem tekstu.',
      fieldRequired:'Uzupełnij pole:',fieldInvalid:'Sprawdź treść lub długość pola:',
      app:'Aplikacja *',version:'Wersja (opcjonalnie)',type:'Rodzaj zgłoszenia *',bug:'Błąd',idea:'Propozycja funkcji',opinion:'Opinia',help:'Pomoc',platform:'Platforma *',choosePlatform:'Wybierz platformę',other:'Inna',description:'Opis *',steps:'Kroki odtworzenia (opcjonalnie)',preview:'Przygotuj podgląd',review:'Sprawdź dokładną treść zgłoszenia',copy:'Kopiuj zgłoszenie',download:'Zapisz zgłoszenie (.json)',
      diagnosticsTitle:'Opcjonalna diagnostyka wydań',diagnosticsHelp:'Wklej wyłącznie JSON z panelu kontroli wydań Paker. Inne raporty i surowe logi nie są obsługiwane. Podgląd obejmie tylko dozwolone pola publicznych metadanych.',diagnosticsLink:'Otwórz kontrolę wydań',diagnosticsLabel:'Raport wydań JSON (opcjonalnie)',diagnosticsInvalid:'Raport diagnostyczny JSON jest niepoprawny lub przekracza limit.',
      emailInstructions:'Skopiuj sprawdzone zgłoszenie, otwórz nową wiadomość e-mail i wklej jej treść. Ty decydujesz o wysłaniu. Kontakt: pakersoft@gmail.com.',email:'Otwórz wiadomość do PakerSoft',
      publicWarning:'Wyłącznie ogólne, niewrażliwe uwagi możesz samodzielnie wkleić po sprawdzeniu do publicznego systemu zgłoszeń Menedżera Paker. Nie publikuj tam danych osobowych, sekretów ani szczegółów luk bezpieczeństwa.',
      tracker:'Otwórz publiczne zgłoszenia Menedżera Paker',ready:'Podgląd gotowy. Niczego nie wysłano.',copied:'Skopiowano lokalnie. Niczego nie wysłano.',copyError:'Zaznacz i skopiuj zgłoszenie ręcznie.',saved:'Zlecono zapis pliku. Niczego nie wysłano.',invalid:'Sprawdź wymagane pola i usuń niedozwolone znaki sterujące.'
    }
  };
  const id = name => document.getElementById(name);
  const preset = PakerFeedback.prefill(location.hash);
  let savedLang = '';
  try { savedLang = localStorage.getItem('pakerFeedbackLang') || localStorage.getItem('lang') || ''; } catch (_) {}
  let lang = preset.lang || (savedLang ? (savedLang === 'pl' ? 'pl' : 'en') : (/^pl(?:-|$)/i.test(navigator.language || '') ? 'pl' : 'en'));
  const t = key => strings[lang][key];
  const fields = ['app','version','kind','platform','description','steps','diagnostics'];
  const labels = {app:'app',version:'version',kind:'type',platform:'platform',description:'description',steps:'steps',diagnostics:'diagnosticsLabel'};
  let status = '', statusField = '', output = '', hints = [];
  function show(key, field = '') {
    status = key; statusField = field;
    id('status').textContent = key ? t(key) + (field ? ' ' + t(labels[field]) : '') : '';
  }
  function showHints() {
    id('safety-notice').hidden = hints.length === 0;
    id('safety-list').replaceChildren(...hints.map(key => {
      const item = document.createElement('li');
      item.textContent = t(key);
      return item;
    }));
  }
  function translate() {
    document.documentElement.lang = lang;
    document.title = 'PakerSoft — ' + t('heading');
    id('lang').value = lang;
    document.querySelectorAll('[data-text]').forEach(n => { n.textContent = t(n.dataset.text); });
    show(status, statusField);
    showHints();
  }
  function count() {
    for (const field of ['description','steps','diagnostics']) {
      const node = id(field);
      id(field+'-count').textContent = node.value.length + ' / ' + node.maxLength;
    }
  }
  function clearErrors() {
    for (const field of fields) id(field).removeAttribute('aria-invalid');
  }
  function resetPreview() {
    output = ''; hints = [];
    id('output').value = '';
    id('reviewed').checked = false;
    id('share-actions').hidden = true;
    id('result').hidden = true;
    showHints();
  }
  function changed() {
    resetPreview(); clearErrors(); count(); show('');
  }
  function input() {
    return Object.fromEntries(fields.map(k => [k,id(k).value]));
  }
  function permitted() { return Boolean(output && id('reviewed').checked); }
  id('app').value = preset.app;
  id('version').value = preset.version;
  id('platform').value = preset.platform;
  translate(); count();
  id('lang').addEventListener('change', () => {
    lang = id('lang').value === 'pl' ? 'pl' : 'en';
    // Store only the language preference, never report content.
    try { localStorage.setItem('pakerFeedbackLang', lang); } catch (_) {}
    translate();
  });
  id('form').addEventListener('input', changed);
  id('form').addEventListener('change', changed);
  for (const name of ['copy-address','clear-report','clear-diagnostics']) id(name).hidden = false;
  id('copy-address').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText('pakersoft@gmail.com'); show('addressCopied'); }
    catch (_) { show('addressCopyError'); }
  });
  id('clear-diagnostics').addEventListener('click', () => {
    id('diagnostics').value = ''; changed(); show('diagnosticsRemoved'); id('diagnostics').focus();
  });
  id('clear-report').addEventListener('click', () => {
    if (!window.confirm(t('clearConfirm'))) return;
    id('form').reset();
    id('app').value = ''; id('version').value = ''; id('platform').value = '';
    id('description').value = ''; id('steps').value = ''; id('diagnostics').value = '';
    changed(); show('cleared'); id('app').focus();
  });
  id('edit-report').addEventListener('click', () => { changed(); id('description').focus(); });
  id('form').addEventListener('submit', event => {
    event.preventDefault();
    resetPreview(); clearErrors();
    const data = input(), issue = PakerFeedback.fieldIssue(data);
    if (issue) {
      const field = id(issue.field);
      field.setAttribute('aria-invalid','true');
      if (issue.field === 'diagnostics') {
        field.closest('details').open = true; show('diagnosticsInvalid');
      } else {
        show(issue.code === 'required' ? 'fieldRequired' : 'fieldInvalid', issue.field);
      }
      field.focus(); return;
    }
    try {
      output = PakerFeedback.format(data);
      hints = PakerFeedback.safetyHints(data);
      id('email').href = PakerFeedback.emailLink(data.kind);
      id('output').value = output;
      showHints(); id('result').hidden = false; show('reviewNeeded'); id('output').focus();
    } catch (_) { resetPreview(); show('invalid'); }
  });
  id('form').noValidate = true;
  id('reviewed').addEventListener('change', () => {
    id('share-actions').hidden = !permitted();
    show(permitted() ? 'sharingReady' : 'reviewNeeded');
  });
  id('copy').addEventListener('click', async () => {
    if (!permitted()) return;
    const reviewedOutput = output;
    try {
      await navigator.clipboard.writeText(reviewedOutput);
      if (output === reviewedOutput) show('copied');
    }
    catch (_) {
      if (output === reviewedOutput) { id('output').focus(); id('output').select(); show('copyError'); }
    }
  });
  id('download').addEventListener('click', () => {
    if (!permitted()) return;
    const link = document.createElement('a'), url = URL.createObjectURL(new Blob([output], { type:'application/json;charset=utf-8' }));
    link.href = url; link.download = 'paker-feedback.json'; document.body.appendChild(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000); show('saved');
  });
  id('email').addEventListener('click', event => { if (!permitted()) event.preventDefault(); });
})();
