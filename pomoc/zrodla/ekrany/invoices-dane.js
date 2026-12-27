/* Przykładowe dane do ekranów „Faktury”, policzone silnikiem programu. Uruchamiane w kopii repozytorium Invoices-by-Paker
   (npm i): node invoices-dane.js <pomoc/zrodla/ekrany/invoices.json> */
const fs=require('fs'),os=require('os'),path=require('path');
const {Magazyn}=require('./lib/magazyn'),{Usluga}=require('./lib/usluga'),{serwer}=require('./test/zamiennik'),{faktura}=require('./test/dane');
(async()=>{const s=await serwer();let dzis='2026-12-02';const kat=fs.mkdtempSync(path.join(os.tmpdir(),'fv-'));
const u=new Usluga({magazyn:new Magazyn(kat),srodowisko:'test',sejf:{szyfruj:t=>Buffer.from(t).toString('base64'),odszyfruj:b=>Buffer.from(b,'base64').toString()},dzis:()=>dzis,api:s.url,odstep:5});
const pusty=u.stan();
u.firma({...u.d.firma,nip:'5265877635',nazwa:'Serwis Testowy',adres1:'ul. Próbna 1',adres2:'00-001 Warszawa',email:'biuro@example.com',telefon:'600 100 200',miejsce:'Warszawa',vat:true});
const bez=u.stan();u.certyfikatTestowy();
const A={typ:'nip',nip:'1111111111',nazwa:'Kwiaciarnia Róża',adres1:'ul. Długa 5',adres2:'30-001 Kraków'},B={typ:'brak',nazwa:'Anna Przykładowa',adres1:'ul. Krótka 2',adres2:'00-002 Warszawa'};
u.klientZapisz(A);u.klientZapisz(B);u.produktZapisz({nazwa:'Naprawa laptopa',jm:'szt.',cena:'240',ceny:'netto',stawka:'23'});u.produktZapisz({nazwa:'Zasilacz do laptopa',jm:'szt.',cena:'120',ceny:'netto',stawka:'23'});
const P=(n,c,i='1')=>({nazwa:n,jm:'szt.',ilosc:i,cena:c,stawka:'23'});
const f1=u.szkic({...u.nowa(),nabywca:A,pozycje:[P('Naprawa laptopa','240'),P('Zasilacz do laptopa','120')]});await u.wystaw(f1);u.wplata(f1,'442,80','2026-12-05');
dzis='2026-12-15';const f2=u.szkic({...u.nowa(),nabywca:B,pozycje:[P('Naprawa laptopa','240')]});await u.wystaw(f2);
dzis='2026-12-27';const nowaPusta=u.nowa();const przed=u.stan();
const f3d={...u.nowa(),nabywca:A,pozycje:[P('Naprawa laptopa','240','2')]};const f3=u.szkic(f3d);await u.wystaw(f3);
await u.pobierzKoszty().catch(e=>console.error('koszty',e.message));
const S=u.stan();const html={};for(const f of S.faktury)html[f.id]=await u.html(f.id);const kh={};for(const k of S.koszty)kh[k.id]=await u.kosztHtml(k.id).catch(e=>'');
S.przed=0;console.error(S.koszty.map(k=>[k.numer,k.sprzedawca.nazwa,k.data]),S.faktury.map(f=>[f.numer,f.status]));
fs.writeFileSync(process.argv[2],JSON.stringify({pusty,bez,przed,S,html,kh,nowa:nowaPusta,f3,raport:u.raport('2026-12'),korekta:u.nowaKorekta(f1)}));process.exit(0)})()
