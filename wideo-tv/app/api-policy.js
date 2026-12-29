"use strict";
(function(root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.PakerVideoApi = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function() {
  function errorCode(status, body) {
    const err = body && body.error || {}, reasons = [...Array.isArray(err.errors) ? err.errors : [], ...Array.isArray(err.details) ? err.details : []].map((e) => e && e.reason);
    if (status === 401) return "expired";
    if (reasons.some((r) => ["quotaExceeded", "dailyLimitExceeded", "QUOTA_EXCEEDED", "rateLimitExceeded", "userRateLimitExceeded"].includes(r)) || status === 429) return "quota";
    if (status === 403 || reasons.some((r) => ["API_KEY_HTTP_REFERRER_BLOCKED", "API_KEY_SERVICE_BLOCKED", "ACCESS_DENIED", "API_KEY_INVALID"].includes(r))) return "permission";
    if (status >= 500) return "service";
    return "api";
  }
  function officialSearch(query) {
    const url = new URL("https://www.youtube.com/results");
    url.searchParams.set("search_query", String(query));
    return url.href;
  }
  return { errorCode, officialSearch };
});
