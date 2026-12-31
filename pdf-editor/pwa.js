// Dodatki wersji w przeglądarce: praca offline oraz otwieranie plików z systemu po instalacji jako aplikacja.
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

if ('launchQueue' in window) {
  window.launchQueue.setConsumer(async params => {
    if (!params.files || !params.files.length) return;
    const files = [];
    for (const h of params.files) { const f = await h.getFile(); files.push({ name: f.name, data: new Uint8Array(await f.arrayBuffer()) }); }
    const wait = () => window.__editor ? Promise.resolve() : new Promise(r => setTimeout(() => r(wait()), 50));
    await wait();
    window.__editor.openFiles(files);
  });
}

import('/strona/motyw-programu.js').catch(() => {});   // ten sam motyw co na stronie
