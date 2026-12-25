// Teksty programów z shared/i18n.js (kluczem jest tekst polski): {klucz: [14 języków]} oraz nazwa programu.
import { createRequire } from 'module'; const I = createRequire(import.meta.url)(process.argv[2]);
const L = 'pl en de fr es it pt nl cs sk uk ru tr zh'.split(' '), src = {};
for (const k in I.D) src[k] = L.map((l) => (I.translator || I.make)(l)(k));
console.log(JSON.stringify({ src, names: L.map((l) => I.appName ? I.appName(l) : I.APP_NAMES[l] || I.APP_NAMES.en) }));
