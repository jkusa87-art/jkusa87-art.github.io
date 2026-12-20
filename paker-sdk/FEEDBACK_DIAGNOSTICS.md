# Feedback / diagnostic report format

The local feedback center /feedback/ uses feedback/report.js as the common report validator (browser/Node).
- `paker-feedback/1`: unchanged fields, when no diagnostic report is supplied.
- `paker-feedback/2`: the same fields plus `releaseDiagnostics` (schema format 1), only if the user explicitly pastes a release-status JSON and prepares a preview. Counts are verified, target fields are strictly validated, and unknown fields and timestamps are omitted. Limit: 300 targets / 100,000 characters for the pasted report.
- Reports are local; no automatic sending or telemetry. The reviewed JSON may be copied or saved and manually attached to an email. The email link includes only a fixed recipient and report category.

Do not pass raw crash logs, paths, account/device IDs or credentials into this contract. The release report describes public artifact metadata, not runtime crash diagnosis or binary safety. Native applications should use the existing feedback deep-link contract (app ID, version, platform, language only) and not attach diagnostics without explicit user review. No automatic native crash capture is implemented by this web module.

Test command: `node --test scripts/test_feedback.cjs tests/release-status.test.cjs` from repository root.
