// wypisuje teksty Edytora i Czytnika PDF: {klucz:[14 języków]}
import fs from 'fs'; globalThis.document={documentElement:{},querySelectorAll:()=>[]};
const d=process.argv[2]; const I=await import(d+'/web/i18n.js'); const L='pl en de fr es it pt nl cs sk uk ru tr zh'.split(' ');
const src=['i18n.js','i18n-more.js','i18n-tools.js'].filter(f=>fs.existsSync(d+'/web/'+f)).map(f=>fs.readFileSync(d+'/web/'+f,'utf8')).join('\n');
const keys=[...new Set([...src.matchAll(/\b(\w+):\s*(?=["'[])/g)].map(m=>m[1]))], o={}; for(const k of keys)o[k]=[]; for(const l of L){I.setLang(l);for(const k of keys)o[k].push(I.t(k));} console.log(JSON.stringify(o));
