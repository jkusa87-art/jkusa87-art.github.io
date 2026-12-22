/* Local-only feedback report and optional email composer link. No collection, storage or transport by this page. */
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
  const MAX_DIAGNOSTICS_LENGTH = 100000;
  const MAX_TARGETS = 300;
  const validRepo = value => typeof value === 'string' && /^jkusa87-art\/[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/i.test(value);
  const validTemplate = value => typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9_.-]{0,199}$/.test(value.replaceAll('{version}', '1.0.0'));
  const validTag = value => typeof value === 'string' && /^[vV]?[0-9]+\.[0-9]+(?:\.[0-9]+){0,2}$/.test(value);
  const diagnosticPlatforms = ['windows','android','linux','mac-arm','mac-x86'];
  const diagnosticStatuses = ['ok','missing','unknown'];
  const issues = ['noRelease','noAssetName','invalidMetadata','Invalid release response','Network / timeout','API rate limit / access'];
  function diagnostics(text) {
    if (typeof text !== 'string' || text.length > MAX_DIAGNOSTICS_LENGTH) throw new Error('Invalid diagnostic report');
    const data = JSON.parse(text);
    if (!data || data.format !== 1 || data.kind !== 'paker-release-metadata' || !Array.isArray(data.targets) ||
        data.targets.length === 0 || data.targets.length > MAX_TARGETS) throw new Error('Invalid diagnostic report');
    const totals = {ok:0,missing:0,unknown:0};
    const targets = data.targets.map(target => {
      if (!target || !validRepo(target.repository) || !diagnosticPlatforms.includes(target.platform) ||
          !validTemplate(target.assetTemplate) || !(target.tag === null || validTag(target.tag)) ||
          !diagnosticStatuses.includes(target.status) ||
          !(target.issue === null || (typeof target.issue === 'string' && (issues.includes(target.issue) || /^HTTP [1-5][0-9]{2}$/.test(target.issue))))) {
        throw new Error('Invalid diagnostic target');
      }
      totals[target.status]++;
      return {repository:target.repository,platform:target.platform,assetTemplate:target.assetTemplate,tag:target.tag,status:target.status,issue:target.issue};
    });
    if (!data.totals || diagnosticStatuses.some(status => data.totals[status] !== totals[status])) throw new Error('Invalid diagnostic totals');
    // Preserve only public distribution metadata. No timestamps, paths, raw API payloads or client information.
    return {format:1,kind:'paker-release-metadata',totals,targets};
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
    if (input.diagnostics !== undefined && input.diagnostics !== '') {
      data.releaseDiagnostics = diagnostics(input.diagnostics);
      data.schema = 'paker-feedback/2';
    }
    return data;
  }
  // Validate exactly the fields required by the existing report contract.
  // Return field identifiers only; never log or transmit the user's input.
  function fieldIssue(input) {
    if (!input || typeof input !== 'object') return {field:'app',code:'invalid'};
    for (const [field, max, multiline, required] of [
      ['app',100,false,true], ['version',50,false,false],
      ['description',4000,true,true], ['steps',2000,true,false]
    ]) {
      let value;
      try { value = clean(input[field] ?? '', max, multiline); }
      catch (_) { return {field,code:'invalid'}; }
      if (required && !value) return {field,code:'required'};
    }
    if (!kinds.includes(input.kind)) return {field:'kind',code:'required'};
    if (!platforms.includes(input.platform)) return {field:'platform',code:'required'};
    if (input.diagnostics !== undefined && input.diagnostics !== '') {
      try { diagnostics(input.diagnostics); }
      catch (_) { return {field:'diagnostics',code:'invalidDiagnostics'}; }
    }
    return null;
  }
  // Advisory only. Matches common patterns locally, returns categories, not
  // excerpts or secrets; does not replace manual review or modify the report.
  function safetyHints(data) {
    const value = ['app','version','description','steps'].map(k => String(data?.[k] ?? '')).join('\n');
    const hints = [];
    if (/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i.test(value)) hints.push('safetyEmail');
    if (/(?:-----BEGIN (?:[A-Z ]+ )?PRIVATE KEY-----|\bgh[pousr]_[A-Za-z0-9_]{12,}|\bgithub_pat_[A-Za-z0-9_]{12,}|\bAIza[A-Za-z0-9_-]{20,}|\b(?:password|passwd|secret|api[_ -]?key|token|hasło)\s*[:=]\s*\S+)/i.test(value)) hints.push('safetySecret');
    if (/(?:[A-Z]:[\\/](?:Users|Documents and Settings)[\\/]|\/(?:home|Users)\/)/i.test(value)) hints.push('safetyPath');
    if (/[\u202A-\u202E\u2066-\u2069]/.test(value)) hints.push('safetyDirection');
    return hints;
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
  const mailWords = {
    en: {bug:'Bug',idea:'Feature request',opinion:'Opinion',help:'Help',app:'Application',version:'Version',platform:'Platform',kind:'Type',steps:'Steps to reproduce',diagnostics:'Release diagnostics',
      more:'[The report is longer. Its full text was copied - paste it here (Ctrl+V).]'},
    pl: {bug:'Błąd',idea:'Propozycja funkcji',opinion:'Opinia',help:'Pomoc',app:'Aplikacja',version:'Wersja',platform:'Platforma',kind:'Rodzaj',steps:'Kroki odtworzenia',diagnostics:'Diagnostyka wydań',
      more:'[Zgłoszenie jest dłuższe. Cały tekst jest w schowku - wklej go tutaj (Ctrl+V).]'}
  };
  // Windows mail clients cut mailto links at about 2000 characters.
  const mailLimits = {mailto:1900, gmail:7000};
  // Readable text of the validated report: the same fields as in the preview.
  function emailText(input, lang) {
    const d = report(input), w = mailWords[lang === 'pl' ? 'pl' : 'en'];
    const lines = [w.app + ': ' + d.app];
    if (d.version) lines.push(w.version + ': ' + d.version);
    lines.push(w.platform + ': ' + d.platform, w.kind + ': ' + w[d.kind], '', d.description);
    if (d.steps) lines.push('', w.steps + ':', d.steps);
    if (d.releaseDiagnostics) lines.push('', w.diagnostics + ':', JSON.stringify(d.releaseDiagnostics));
    return lines.join('\n');
  }
  // Fixed recipient; all report text is percent-encoded, so it cannot add recipients or headers.
  // Opening the link only prepares a draft: the user still sends the message.
  function emailDraft(input, lang, service) {
    if (!Object.hasOwn(mailLimits, service)) throw new Error('Invalid mail service');
    const d = report(input), w = mailWords[lang === 'pl' ? 'pl' : 'en'], text = emailText(input, lang);
    const encode = v => encodeURIComponent(v.replace(/\p{Surrogate}/gu, '\uFFFD').replace(/\n/g, '\r\n'));
    const subject = '[PakerSoft] ' + d.app + (d.version ? ' ' + d.version : '') + ' - ' + w[d.kind];
    const start = service === 'gmail'
      ? 'https://mail.google.com/mail/?view=cm&fs=1&to=pakersoft@gmail.com&su=' + encode(subject) + '&body='
      : 'mailto:pakersoft@gmail.com?subject=' + encode(subject) + '&body=';
    const full = start + encode(text);
    if (full.length <= mailLimits[service]) return {href:full, text, complete:true};
    const points = Array.from(text), link = n => start + encode(points.slice(0, n).join('').trimEnd() + '…\n\n' + w.more);
    let low = 0, high = points.length;
    while (low < high) {
      const mid = Math.ceil((low + high) / 2);
      if (link(mid).length <= mailLimits[service]) low = mid; else high = mid - 1;
    }
    return {href:link(low), text, complete:false};
  }
  return Object.freeze({ report, format, prefill, link, emailText, emailDraft, diagnostics, fieldIssue, safetyHints, kinds, platforms });
});
