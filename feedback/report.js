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
  // Only a fixed recipient and an allowlisted category go into the mailto URL.
  // Never include report text, device information or other user data in this URL.
  function emailLink(kind) {
    if (!kinds.includes(kind)) throw new Error('Invalid report kind');
    return 'mailto:pakersoft@gmail.com?subject=' + encodeURIComponent('[PakerSoft] ' + kind.toUpperCase());
  }
  return Object.freeze({ report, format, prefill, link, emailLink, diagnostics, fieldIssue, safetyHints, kinds, platforms });
});
