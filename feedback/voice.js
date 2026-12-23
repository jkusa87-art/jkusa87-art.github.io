/* Wiadomość głosowa: nagranie powstaje i zostaje w tej karcie. Strona niczego nie wysyła sama – robi to dopiero użytkownik w swojej poczcie. */
(function () {
  'use strict';
  const MAX = 300, MAIL = 'pakersoft@gmail.com'; // 5 minut mieści się w załączniku każdej poczty
  const words = {
    pl: { title:'Powiedz wprost, co nie działa', intro:'Nie musisz pisać. Nagraj, co Ci nie pasuje, co się zepsuło albo co mamy poprawić, i wyślij nam wiadomość głosową. Odsłuchamy ją.', record:'Nagraj wiadomość', stop:'Zakończ nagrywanie', recording:'Nagrywam. Mów, a potem zakończ przyciskiem.', again:'Nagraj od nowa', remove:'Usuń', share:'Wyślij nagranie', gmail:'Wyślij przez Gmaila', save:'Zapisz nagranie',
      ready:'Posłuchaj nagrania i wyślij je. Niczego jeszcze nie wysłano.', shareHint:'Wybierz pocztę, na przykład Gmail. Adres mamy już skopiowany: wklej go w polu „Do”.', shared:'Adres jest skopiowany: wklej go w polu „Do” i naciśnij Wyślij.', attach:'Nagranie zapisało się w Pobranych. Przeciągnij plik {f} do otwartej wiadomości i naciśnij Wyślij.', denied:'Zezwól przeglądarce na używanie mikrofonu i spróbuj ponownie.', failed:'Nie udało się nagrać. Sprawdź mikrofon.', limit:'Osiągnięto limit 5 minut.', deleted:'Nagranie usunięte.', or:'Wolisz napisać? Wypełnij formularz poniżej.', subject:'Wiadomość głosowa', body:'W załączniku nagranie: ', app:'Aplikacja', version:'Wersja', platform:'Platforma', privacy:'Nagranie zostaje na Twoim urządzeniu, dopóki sam go nie wyślesz. Nie podawaj haseł ani danych innych osób.' },
    en: { title:'Just say what’s wrong', intro:'No need to type. Record what doesn’t work, what bothers you or what we should improve, and send us a voice message. We will listen to it.', record:'Record a message', stop:'Stop recording', recording:'Recording. Speak, then press stop.', again:'Record again', remove:'Delete', share:'Send recording', gmail:'Send with Gmail', save:'Save recording',
      ready:'Listen to the recording and send it. Nothing has been sent yet.', shareHint:'Choose your email app, such as Gmail. Our address is already copied: paste it into the “To” field.', shared:'The address is copied: paste it into the “To” field and press Send.', attach:'The recording was saved to Downloads. Drag the file {f} into the open message and press Send.', denied:'Allow the browser to use the microphone and try again.', failed:'Recording failed. Check your microphone.', limit:'The 5-minute limit has been reached.', deleted:'Recording deleted.', or:'Prefer to type? Use the form below.', subject:'Voice message', body:'Recording attached: ', app:'Application', version:'Version', platform:'Platform', privacy:'The recording stays on your device until you send it yourself. Don’t include passwords or other people’s data.' }
  };
  const id = (n) => document.getElementById(n), box = id('voice');
  if (!box || !window.MediaRecorder || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;
  const lang = () => (id('lang').value === 'pl' ? 'pl' : 'en'), t = (k) => words[lang()][k];
  const type = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg'].find((x) => MediaRecorder.isTypeSupported(x)) || '', ext = type.includes('mp4') ? 'm4a' : type.includes('ogg') ? 'ogg' : 'webm';
  const touch = matchMedia('(pointer: coarse)').matches;
  let rec = null, stream = null, chunks = [], file = null, url = '', timer = 0, started = 0, state = '', stateFile = '';
  const say = (k, f) => { state = k; stateFile = f || ''; id('voice-status').textContent = k ? t(k).replace('{f}', stateFile) : ''; };
  const canShare = () => !!(file && navigator.canShare && navigator.canShare({ files: [file] }));
  function draw() {
    box.querySelectorAll('[data-voice]').forEach((n) => { n.textContent = t(n.dataset.voice); }); say(state, stateFile);
    const on = !!rec; id('voice-record').textContent = t(on ? 'stop' : file ? 'again' : 'record'); id('voice-record').classList.toggle('on', on); id('voice-record').classList.toggle('primary', on || !file);
    id('voice-done').hidden = on || !file; id('voice-share').hidden = !canShare(); id('voice-share').classList.toggle('primary', touch); id('voice-gmail').hidden = touch && canShare(); id('voice-gmail').classList.toggle('primary', !touch);
  }
  const clock = () => { const s = Math.floor((Date.now() - started) / 1000); id('voice-time').textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); if (s >= MAX) { stop(); say('limit'); } };
  function drop() { if (url) URL.revokeObjectURL(url); url = ''; file = null; id('voice-audio').removeAttribute('src'); id('voice-time').textContent = ''; }
  function stop() { if (rec && rec.state !== 'inactive') rec.stop(); }
  async function start() {
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { say(e && e.name === 'NotAllowedError' ? 'denied' : 'failed'); return; }
    drop(); chunks = []; rec = new MediaRecorder(stream, type ? { mimeType: type, audioBitsPerSecond: 48000 } : undefined);
    rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    rec.onstop = () => {
      clearInterval(timer); stream.getTracks().forEach((x) => x.stop()); rec = null; const blob = new Blob(chunks, { type: type.split(';')[0] || 'audio/webm' }); chunks = [];
      if (blob.size < 500) { say('failed'); draw(); return; }
      const d = new Date(), two = (n) => String(n).padStart(2, '0'), app = id('app').value.replace(/[^a-zA-Z0-9-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30) || 'paker';
      file = new File([blob], `${app}-${d.getFullYear()}${two(d.getMonth() + 1)}${two(d.getDate())}-${two(d.getHours())}${two(d.getMinutes())}.${ext}`, { type: blob.type }); url = URL.createObjectURL(file); id('voice-audio').src = url; if (state !== 'limit') state = 'ready'; draw();
    };
    rec.start(1000); started = Date.now(); clock(); timer = setInterval(clock, 500); say('recording'); draw();
  }
  const details = () => [['app', 'app'], ['version', 'version'], ['platform', 'platform']].map(([f, k]) => (id(f).value.trim() ? t(k) + ': ' + id(f).value.trim() : '')).filter(Boolean).join('\n');
  const subject = () => '[PakerSoft] ' + (id('app').value.trim() || 'Paker') + ' - ' + t('subject');
  function save() { const a = document.createElement('a'); a.href = url; a.download = file.name; document.body.appendChild(a); a.click(); a.remove(); }
  id('voice-record').addEventListener('click', () => (rec ? stop() : start()));
  id('voice-remove').addEventListener('click', () => { drop(); say('deleted'); draw(); id('voice-record').focus(); });
  id('voice-save').addEventListener('click', save);
  id('voice-share').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(MAIL); } catch (e) { /* adres jest też w treści */ }
    say('shareHint'); try { await navigator.share({ files: [file], title: subject(), text: MAIL + '\n' + details() }); say('shared'); } catch (e) { if (e.name !== 'AbortError') say('failed'); }
  });
  id('voice-gmail').addEventListener('click', () => {
    save(); const q = encodeURIComponent; window.open('https://mail.google.com/mail/?view=cm&fs=1&to=' + MAIL + '&su=' + q(subject()) + '&body=' + q(t('body') + file.name + '\r\n\r\n' + details().replace(/\n/g, '\r\n')), '_blank', 'noopener'); say('attach', file.name);
  });
  id('lang').addEventListener('change', draw); box.hidden = false; draw();
})();
