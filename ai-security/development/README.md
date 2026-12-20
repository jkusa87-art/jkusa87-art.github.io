# AI Security — development only

Base released version: 0.19.0-alpha. This branch is not a new release. No installers, stable catalog, release tag or site links are created here. Changes accumulate for a later tested release.

- Explicit local Windows process review (names, PID, creation time, executable path; bounded snapshots).
- Explainable review hints for remote-support names, default Downloads, temporary paths and system-like names outside expected directories.
- Optional additional caution during explicit anti-scam message analysis from fresh opted-in observations, with no assertion of a connection.
- Session-only data; no launch blocking, memory read, command-line collection, automatic process termination or upload.

## Next development batch (10 improvements)

1. Rotating process query budget.
2. Conservative new-process identity tracking with partial metadata.
3. Default Startup directory review hints.
4. Executable names resembling documents.
5. Up to 50 transient review events (no paths in timeline).
6. Search and filter by name, PID or status; sort by name/PID.
7. Clear stale observation indication.
8. User-confirmed single fixed-drive executable scan with PID/time/path revalidation before and after the read; no process memory or process control.
9. More remote-support scam terms and combined credential-request patterns.
10. Dedicated PL/EN actionable remote-access guidance on Windows, Android and web.

Local source suite: 375 tests, 367 passed, 8 environment-dependent skips; web UI and Java/JS/Python parity checks passed. Windows-native source checks run on GitHub Actions. No new release or installation package.

## 50-change development batch

# AI Security by Paker — 50 unreleased development changes

Base release remains 0.19.0-alpha. These are development changes, not a new
installer or an independently certified antivirus. All message reviews are
explicit and local; no new Android permission, live surveillance, remote
control, file execution or automatic removal/blocking has been added.

## Contextual scam indicators (1–20)

Each scenario has two independently matched phrase groups, an action/pressure
signal for stronger alerts, PL/EN explanations, its own practical caution,
and affirmative PL/EN plus ordinary-message test examples. Their presence
indicates a request worth checking, not confirmed fraud.

1. Marketplace payment collection (OLX, Vinted, etc.).
2. Transfer to an alleged safe account.
3. Tax refund and request for data.
4. Threatened utility disconnection.
5. Alleged fine payment.
6. Subscription expiry/failed payment.
7. Upfront recruitment fee.
8. Prize with a requested fee.
9. Loan with a requested advance fee.
10. Fund recovery for a fee.
11. Gift-card code request.
12. Changed supplier invoice payment details.
13. Payment instruction allegedly from a boss.
14. Unexpected login approval request.
15. SIM/eSIM activation-code request.
16. QR-based payment request.
17. Emotional relationship language combined with money request.
18. Alleged medical fee.
19. Alleged customs fee.
20. Unexpected security/banking app from an unverified source.

## Windows/Linux file-review indicators (21–30)

21. More document/media extensions recognized.
22. More active/disk-image extensions considered in document-name combinations.
23. Specific invisible formatting characters in document/active filenames.
24. Space-padded document suffix before an active suffix.
25. Active suffix followed by trailing spaces/dots.
26. Fullwidth dot in a visually document-then-active suffix.
27. Binary Shell Link header in an apparent document/media file.
28. Internet shortcut header (UTF-8/BOM or UTF-16) in an apparent document.
29. Known script interpreter shebang in a document-like file.
30. Bounded ZIP-like header in a file named as a normally non-ZIP format.

The scanner checks only its existing bounded header; it does not unzip,
execute, access embedded URLs, or delete files. A recognized hint is
review evidence, not malware detection.

## Manual message engine and user experience (31–45)

31. Broadened PL/EN request/action verbs.
32. Retain additional distinct precautions in messages with several patterns.
33. Dedicated advice for standalone requests for credentials.
34. Dedicated advice for coercive payments.
35. Compile Java regex patterns once, instead of per message.
36. Android shows exact UTF-16 input length.
37. Android prevents checking oversized input, without silently truncating it.
38. Android clear-review button (including larger senior-mode control).
39. Android clears stale results when the input changes.
40. Android clears the current input and result when the screen stops.
41. Web shows input length and prevents checking oversized input.
42. Web clears stale result if input changes.
43. Web retranslates the last sanitized result when switching PL/EN.
44. Web supports explicit Ctrl/Command+Enter to check a valid-length input.
45. Web clears session text/results/checklist when leaving the page.

## Desktop workflow and process monitoring (46–50)

46. Replaced the single-line entry with a multiline local message dialog.
47. Desktop UTF-16 length validation; no automatic truncation.
48. Scrollable read-only result dialog with localized long-form guidance.
49. Process review timeline suppresses repeat events for the same identity and
    hints after temporary metadata loss (bounded to the existing session history).
50. After the user's file-scan confirmation, the selected process identity and
    path must still appear in the fresh snapshot, before worker revalidation.

Additional minor corrections: reject negative/out-of-range row identifiers;
only correlate a fresh process observation with a matched remote-access
message rule, rather than unrelated keyword presence.

## Verification and limitations

Run the full Python unittest suite, Java/JavaScript parity, the web UI contract
and Windows source checks. Android source compilation and debug-resource
processing are separate development checks; they do not produce a published
APK. Rule fixtures are synthetic and not a real-world detection benchmark.
Multiple phrases may be from unrelated parts of a message. The heuristics
cannot confirm the origin or safety of a message or running process. No
automated reading of Messenger, WhatsApp, SMS or call audio.


Local validation: 394 Python unittest cases, 386 passed, 8 environment-dependent skips. Synthetic Java/JavaScript parity and web UI tests passed; generated artifacts verified deterministic. Windows source and Android compile checks run in development CI.

Archive SHA-256: e8ca79aa2ede488b6ea4aec40d0377bf2710926f68f1c8bfc217ef0a9d9e0602
