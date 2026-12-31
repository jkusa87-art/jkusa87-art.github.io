// Dodatki wersji w przeglądarce: praca offline, otwieranie plików PDF z systemu po instalacji, link do Print to PDF Web.
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

// Po instalacji jako aplikacja: „Otwórz za pomocą → PDF Reader” albo dwuklik pliku .pdf
if ('launchQueue' in window) {
  window.launchQueue.setConsumer(async params => {
    const h = params.files && params.files[0];
    if (!h) return;
    const f = await h.getFile();
    const wait = () => window.__reader ? Promise.resolve() : new Promise(r => setTimeout(() => r(wait()), 50));
    await wait();
    window.__reader.openData({ name: f.name, data: new Uint8Array(await f.arrayBuffer()) });
  });
}

import('/strona/motyw-programu.js').catch(() => {});   // ten sam motyw co na stronie
