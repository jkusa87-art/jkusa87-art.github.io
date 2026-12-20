/* Local-only feedback report. No collection, storage or transport. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.PakerFeedback = api;
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';
  const kinds = Object.freeze(['bug', 'idea', 'opinion', 'help']);
  const platforms = Object.freeze(['Windows', 'Android', 'Linux', 'macOS', 'iOS', 'Web', 'Other']);
  function clean(value, max, multiline = false) {
    if (typeof value !== 'string') throw new TypeError('Expected text');
    const text = value.replace(/\r\n?/g, '\n').trim();
    if (text.length > max || /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(text) || (!multiline && /[\n\t]/.test(text))) {
      throw new Error('Invalid text');
    }
    return text;
  }
  function report(input) {
    if (!input || !kinds.includes(input.kind) || !platforms.includes(input.platform)) throw new Error('Invalid selection');
    const data = {
      schema: 'paker-feedback/1',
      kind: input.kind,
      app: clean(input.app, 100),
      version: clean(input.version || '', 50),
      platform: input.platform,
      description: clean(input.description, 4000, true),
      steps: clean(input.steps || '', 2000, true)
    };
    if (!data.app || !data.description) throw new Error('Required text missing');
    return data;
  }
  function format(input) {
    const data = report(input);
    return JSON.stringify(data, null, 2) + '\n';
  }
  function prefill(hash) {
    const p = new URLSearchParams(String(hash || '').replace(/^#/, ''));
    const app = p.get('app') || '', version = p.get('version') || '';
    return {
      app: /^[a-zA-Z0-9][a-zA-Z0-9._ -]{0,79}$/.test(app) ? app : '',
      version: /^[a-zA-Z0-9][a-zA-Z0-9.+_-]{0,39}$/.test(version) ? version : '',
      platform: platforms.includes(p.get('platform')) ? p.get('platform') : '',
      lang: p.get('lang') === 'pl' ? 'pl' : p.get('lang') === 'en' ? 'en' : ''
    };
  }
  function link(app, lang) {
    const params = new URLSearchParams();
    if (typeof app === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9._ -]{0,79}$/.test(app)) params.set('app', app);
    params.set('lang', lang === 'pl' ? 'pl' : 'en');
    return 'feedback/index.html#' + params.toString();
  }
  return Object.freeze({ report, format, prefill, link, kinds, platforms });
});
