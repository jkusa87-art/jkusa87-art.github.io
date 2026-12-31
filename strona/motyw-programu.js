/* PDF Editor, PDF Reader i Drukuj do PDF w przeglądarce mają własny wybór motywu (#setTheme). Zmiana motywu na pakersoft.com przechodzi do nich raz; potem w programie nadal można wybrać inny. */
const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { return null; } };
const site = store('theme'), select = document.getElementById('setTheme'), ok = site === 'light' || site === 'dark';
if (select && !select.onchange) {   // Drukuj do PDF: w przeglądarce sam program nie obsługuje tego pola
  const root = document.documentElement;
  const show = v => { if (v === 'system') delete root.dataset.theme; else root.dataset.theme = v; };
  select.value = ok ? site : 'system'; show(select.value);
  select.onchange = () => { show(select.value); try { if (select.value === 'system') localStorage.removeItem('theme'); else localStorage.setItem('theme', select.value); } catch {} };
} else if (select && ok) {
  const key = 'theme-' + location.pathname.split('/')[1];
  if (store(key) !== site) { store(key, site); if (select.value !== site) { select.value = site; select.dispatchEvent(new Event('change', { bubbles: true })); } }
}
