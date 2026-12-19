/* One-time OAuth callback validation. No callback is valid without a live, explicitly started flow. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.PakerVideoAuthPolicy = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const TTL = 10 * 60 * 1000;
  const statePattern = /^(web|desktop|android)\.[0-9a-f]{64}$/;
  function start(mode, now, crypto) {
    if (!['web','desktop','android'].includes(mode)) throw new Error('mode');
    const data = crypto.getRandomValues(new Uint8Array(32));
    return { state: mode + '.' + Array.from(data, b => b.toString(16).padStart(2, '0')).join(''), at: now };
  }
  function parse(q) {
    if (typeof q !== 'string' || q.length > 16384) return null;
    const p = new URLSearchParams(q.replace(/^[?#]/, ''));
    if (['access_token','state','expires_in'].some(k => p.getAll(k).length !== 1) || p.has('error')) return null;
    const token = p.get('access_token'), state = p.get('state'), exp = p.get('expires_in');
    if (!token || token.length > 8192 || /[\s\u0000-\u001f\u007f]/.test(token) || !statePattern.test(state) || !/^\d{1,5}$/.test(exp)) return null;
    const seconds = Number(exp);
    if (seconds < 1 || seconds > 86400) return null;
    return { token, state, seconds: Math.min(seconds, 3600) };
  }
  function verify(q, pending, mode, now) {
    const p = parse(q);
    if (!p || !pending || p.state !== pending.state || !p.state.startsWith(mode + '.') || !Number.isFinite(pending.at) || now < pending.at || now - pending.at > TTL) return null;
    return { token: p.token, exp: now + p.seconds * 1000 };
  }
  return { start, parse, verify, TTL, statePattern };
});
