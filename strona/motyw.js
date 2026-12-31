/* Motyw strony ustawiany, zanim cokolwiek się narysuje; ten sam wybór co na stronie głównej (localStorage „theme”). Dla podstron z data-page="doc". */
(function(){var r=document.documentElement,q=new URLSearchParams(location.search),s=null;try{s=localStorage.getItem('theme');}catch(e){}
if(q.get('embed')){r.classList.add('embed');s=q.get('theme')==='dark'?'dark':'light';}   // w okienku programu motyw podaje program
r.classList.add('js');r.classList.toggle('dark',s==='dark'||(!s&&matchMedia('(prefers-color-scheme: dark)').matches));})();
