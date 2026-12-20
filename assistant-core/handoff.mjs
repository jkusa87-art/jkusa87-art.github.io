// Paker AI local handoff v1 — data only, no transport, execution or permission grant.
// Source/target identities MUST be supplied by a trusted broker, not by the envelope or AI.
const routes = Object.freeze({
  'cleaner:security:suspicious-file': true,
  'cleaner:system-repair:system-issue': true,
  'security:system-repair:system-issue': true,
  'system-repair:security:suspicious-file': true
});
const APPS = ['cleaner','security','system-repair'];
const KINDS = ['suspicious-file','system-issue'];
const MAX_AGE = 120_000;
const LIMIT = 512;
const fields = ['version','id','source','target','kind','observedAt','state','count'];
function fail() { throw new Error('Rejected handoff'); }
function exact(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).length === fields.length && fields.every(k=>Object.hasOwn(value,k));
}
// Parse only serialized input. Return a sanitized frozen copy. No arbitrary content or path.
export function parseHandoff(json, {source, target, now}) {
  if(typeof json !== 'string' || json.length > 1024 || !Number.isSafeInteger(now) || now < 0) fail();
  let v; try { v = JSON.parse(json); } catch { fail(); }
  if(!exact(v) || v.version !== 1 || typeof v.id !== 'string' || !/^[0-9a-f]{32}$/.test(v.id)
    || !APPS.includes(v.source) || !APPS.includes(v.target) || !KINDS.includes(v.kind)
    || v.source !== source || v.target !== target || !Object.hasOwn(routes, v.source+':'+v.target+':'+v.kind)
    || !Number.isSafeInteger(v.observedAt) || v.observedAt < 0 || v.observedAt > now || now-v.observedAt >= MAX_AGE
    || !['observed','incomplete'].includes(v.state)
    || !Number.isSafeInteger(v.count) || v.count < 0 || v.count > 1_000_000
    || (v.state === 'observed' && v.count === 0)) fail();
  return Object.freeze(Object.fromEntries(fields.map(k=>[k,v[k]])));
}
// In-memory broker-session gate. User must accept in the trusted native UI BEFORE receiving a preview.
// Approval is bound to the exact normalized envelope; this gate does not authenticate peers or dispatch.
// The application's trusted host must ensure approval cannot be synthesized by AI or untrusted UI.
export function createHandoffGate({source,target,clock=()=>Date.now()}) {
  const seen = new Map();
  let lastNow = -1;
  return Object.freeze({
    acceptPreview(json, approvedJson) {
      const now = clock();
      if(!Number.isSafeInteger(now) || now < lastNow) fail();
      lastNow = now;
      const v = parseHandoff(json,{source,target,now});
      if(typeof approvedJson !== 'string') fail();
      const approval = parseHandoff(approvedJson,{source,target,now});
      if(fields.some(k=>v[k]!==approval[k])) fail();
      for(const [id,expiry] of seen) if(expiry<=now) seen.delete(id);
      if(seen.has(v.id) || seen.size>=LIMIT) fail();
      seen.set(v.id,v.observedAt+MAX_AGE);
      return v; // preview of facts only; never an action, scan request or consent to scan
    }
  });
}
