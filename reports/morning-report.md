> This report was rebuilt after the run from the same saved state. Timeline on 2026-12-20: first, between 14:13 and 14:45 IST, four fix attempts on test/cancel-unused-connect.js (gemini-3-flash-preview exit 1, gemini-3.8-flash timed out, gemini-3.7-flash exit 1, gemini-3.5-flash-lite ran but changed nothing). Later, at 20:45 IST, the end-of-run Reporter failed and the reason was not recorded; the code now logs the reason and tries a second model.

# Test Suite Performance Report

### While you slept
The system completed 541 cycles across 457 files, executing 10,820 test runs. There were 424 stable files. No flaky files were found.

### Needs your attention
We have 33 broken files that failed every attempt, likely due to a platform-specific environment issue:
* `test/cancel-unused-connect.js` (25/25 failed)
* `test/connect-pre-shared-session.js` (25/25 failed)
* `test/fetch/bundle-parser.js` (25/25 failed)
* `test/fetch/bundle.js` (25/25 failed)
* `test/fetch/client-node-max-header-size.js` (25/25 failed)
* `test/fetch/cookies.js` (25/25 failed)
* `test/fetch/export-env-proxy-agent.js` (25/25 failed)
* `test/fetch/fetch-leak.js` (25/25 failed)
* `test/fetch/fire-and-forget.js` (25/25 failed)
* `test/fetch/issue-1447.js` (25/25 failed)
* `test/fetch/issue-4058.js` (25/25 failed)
* `test/fetch/response.js` (25/25 failed)
* `test/fetch/user-agent.js` (25/25 failed)
* `test/gc.js` (25/25 failed)
* `test/h2-disconnect-guard.js` (25/25 failed)
* `test/http2-connection.js` (25/25 failed)
* `test/http2-dispatcher.js` (25/25 failed)
* `test/http2-max-concurrent-streams-zero-unref.js` (25/25 failed)
* `test/http2-trailers.js` (25/25 failed)
* `test/https.js` (25/25 failed)
* `test/interceptors/dns.js` (25/25 failed)
* `test/node-test/ca-fingerprint.js` (25/25 failed)
* `test/node-test/client-dispatch.js` (25/25 failed)
* `test/node-test/client-errors.js` (25/25 failed)
* `test/node-test/diagnostics-channel/get-h2.js` (25/25 failed)
* `test/node-test/global-dispatcher-version.js` (20/20 failed)
* `test/servername-switch-while-connecting.js` (20/20 failed)
* `test/tls-cert-leak.js` (20/20 failed)
* `test/websocket/diagnostics-channel-handshake-response-h2.js` (20/20 failed)
* `test/websocket/h2-keep-process-alive.js` (20/20 failed)
* `test/websocket/h2-rejected-handshake.js` (20/20 failed)
* `test/websocket/issue-4989.js` (20/20 failed)
* `test/websocket/opening-handshake.js` (20/20 failed)

### What the crew did
* `test/cancel-unused-connect.js`: No change; four separate fix attempts yielded no results.

### What went wrong or is unproven
The 33 broken files failed every run, which is currently unproven and suggests an environment issue on this platform. Furthermore, the end-of-run Reporter failed at 20:45 IST, suggesting the machine might just be having a bad day.

---

# Night Loop Report

- Files checked: 457
- Total test runs: 10820
- Flaky tests: 0
- Broken tests: 33

## Flaky Tests
None.

## Broken Tests
- test/cancel-unused-connect.js (failed 25 of 25)
- test/connect-pre-shared-session.js (failed 25 of 25)
- test/fetch/bundle-parser.js (failed 25 of 25)
- test/fetch/bundle.js (failed 25 of 25)
- test/fetch/client-node-max-header-size.js (failed 25 of 25)
- test/fetch/cookies.js (failed 25 of 25)
- test/fetch/export-env-proxy-agent.js (failed 25 of 25)
- test/fetch/fetch-leak.js (failed 25 of 25)
- test/fetch/fire-and-forget.js (failed 25 of 25)
- test/fetch/issue-1447.js (failed 25 of 25)
- test/fetch/issue-4058.js (failed 25 of 25)
- test/fetch/response.js (failed 25 of 25)
- test/fetch/user-agent.js (failed 25 of 25)
- test/gc.js (failed 25 of 25)
- test/h2-disconnect-guard.js (failed 25 of 25)
- test/http2-connection.js (failed 25 of 25)
- test/http2-dispatcher.js (failed 25 of 25)
- test/http2-max-concurrent-streams-zero-unref.js (failed 25 of 25)
- test/http2-trailers.js (failed 25 of 25)
- test/https.js (failed 25 of 25)
- test/interceptors/dns.js (failed 25 of 25)
- test/node-test/ca-fingerprint.js (failed 25 of 25)
- test/node-test/client-dispatch.js (failed 25 of 25)
- test/node-test/client-errors.js (failed 25 of 25)
- test/node-test/diagnostics-channel/get-h2.js (failed 25 of 25)
- test/node-test/global-dispatcher-version.js (failed 20 of 20)
- test/servername-switch-while-connecting.js (failed 20 of 20)
- test/tls-cert-leak.js (failed 20 of 20)
- test/websocket/diagnostics-channel-handshake-response-h2.js (failed 20 of 20)
- test/websocket/h2-keep-process-alive.js (failed 20 of 20)
- test/websocket/h2-rejected-handshake.js (failed 20 of 20)
- test/websocket/issue-4989.js (failed 20 of 20)
- test/websocket/opening-handshake.js (failed 20 of 20)
