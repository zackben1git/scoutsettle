# ScoutSettle acceptance baseline

Status: Approved
Baseline version: 1.0
Execution status: RELEASED — PORTAL REVIEW PENDING

## User-flow acceptance

### Flow: successful autonomous procurement

Given the reviewer has opened a fresh ScoutSettle session and Unicity/Open-Meteo health checks pass
When the reviewer selects Singapore, sets a maximum budget at or above the provider price, and presses `Run autonomous purchase` once
Then the provider and buyer obtain isolated Testnet v2 identities, the provider publishes a service intent, the buyer discovers and selects it, the agents exchange an order and payment request, the buyer pays exactly once, the provider returns current weather data, and the UI reaches `completed` without another human action.

### Flow: policy rejection

Given the provider quote exceeds the buyer's configured maximum or has an unexpected currency/recipient
When the buyer evaluates the incoming payment request
Then it rejects the request, emits a machine-readable rejection reason, transfers no value, and never reports the order as fulfilled.

### Flow: indeterminate payment recovery

Given payment certification returns a possibly committed or delivery-pending state
When the orchestrator handles the outcome
Then it does not issue another payment, retains the original request/transfer linkage, resumes the original open intent when required, and reaches either one paid result or an explicit unresolved terminal display.

### Flow: replayed order or result

Given a DM or handler delivers the same order ID more than once
When either agent processes the duplicate
Then no second payment request, payment, weather fetch, or result record is created for that order.

## Requirement traceability

| Requirement ID | Acceptance scenario | Automated check | Manual check | Status |
|---|---|---|---|---|
| FR-01 | Buyer/provider isolation | distinct storage namespaces and runtime construction | live run showed different nametags and chain public keys | PASS |
| FR-02 | Publish and discover intent | production build covers pinned adapter surface | final intent `6a7b8101-…0c41e0`, score `0.552` | PASS |
| FR-03 | Budget/selection policy | exact-amount and boundary tests | `0.02` success plus `0.005` pre-order rejection | PASS |
| FR-04 | Structured DM protocol | schema, malformed-input, and replay-guard tests | live order/result message IDs visible | PASS |
| FR-05 | Payment-request settlement | policy and settlement tests | final request `3401df2e-…f18e3e`, landed transfer `23366989-…0b791e` | PASS |
| FR-06 | Pay-before-fulfill | legal-transition tests | final timeline places certified payment before weather/result | PASS |
| FR-07 | Single payment per order | concurrent guard, replay, and recovery tests | final receipt/timeline reports one transfer ID | PASS |
| FR-08 | Resume indeterminate transfer | injected certification failure resumes once; persisted journal locks fresh payment | SDK recovery was observed; destructive mid-transfer live fault injection remains NOT RUN | PASS (controlled) |
| FR-09 | Audit timeline | receipt schema and UI smoke tests | reviewer inspected all ten final transitions | PASS |
| FR-10 | Export receipt | Blob, filename, click, cleanup, schema, and redaction tests | browser button smoke passed; browser harness does not expose Blob download events | PASS |
| FR-11 | Health and failures | timeout, malformed dependency, and UI smoke tests | five dependency labels visible; error paths are actionable | PASS |
| FR-12 | Viewer Sphere Connect | identity-only permission and lifecycle adapter tests | public popup approval exposed only `View identity`; connected as `@zakkk`; popup reload guard verified | PASS |

## Boundary and failure cases

| Case | Expected behavior | Evidence method | Status |
|---|---|---|---|
| Budget equals price | Allow payment | unit test | PASS |
| Budget one atomic unit below price | Reject before payment | unit test | PASS |
| Wrong coin ID | Reject before payment | unit test | PASS |
| Wrong recipient | Reject before payment | unit test | PASS |
| Expired payment request | Reject/no transfer | unit test | PASS |
| Empty or malformed order DM | Ignore safely | schema test | PASS |
| Duplicate order/result DM | Ignore duplicate work for the same order and scope | replay-guard test | PASS |
| Duplicate payment callback | Reuse the same request and reject a conflicting request | exact-once guard test | PASS |
| Insufficient test balance | Clean failure never enters recovery or issues another payment | settlement failure test | PASS |
| Market API unavailable | Stop before order with dependency-specific error | live `Failed to fetch` before intent/order/payment, with market health marked failed | PASS |
| Nostr delay | Stop after a bounded timeout with dependency label | fake-timer test | PASS |
| `deliveryPending=true` | Treat certified payment as success awaiting delivery, never resend | settlement test | PASS |
| `CERTIFICATION_UNCONFIRMED` | Resume original intent without another `pay` call | injected settlement test | PASS |
| Weather API unavailable | Retry fulfillment once without entering settlement again | bounded-retry tests | PASS |
| Page reload during settling | Restore allowlisted order/request journal, disable new payment, resume only original intent | live reload restored order/request, resumed original SDK intent, and reached explicit unresolved with no new payment | PASS |
| Nametag collision | Generate a new suffix and retry within five attempts | forced-collision adapter test | PASS |

## Non-functional acceptance

| Area | Requirement | Threshold or observable condition | Evidence | Status |
|---|---|---|---|---|
| Performance | Healthy live flow completes promptly | target <=90 seconds | final live run completed in about 44 seconds | PASS |
| Accessibility | Core flow works with keyboard and status updates are announced | no keyboard trap; visible focus; live region; reduced motion | semantic browser snapshot, native controls, focus CSS, live regions, reduced-motion CSS; full assistive-tech audit deferred | PARTIAL (should-have) |
| Security | No real seed, secret, or mainnet credential is shipped or exported | only official public Testnet v2 key in client | secret scan, schema and Blob tests | PASS |
| Money safety | One order cannot initiate two payments | all concurrency/replay/recovery tests pass | automated suite plus one-transfer live runs | PASS |
| Privacy | Export excludes mnemonic, private keys, full storage, and unrelated messages | allowlisted receipt schema only | schema and download tests | PASS |
| Wallet least privilege | Viewer connection cannot request or initiate value movement | exactly `identity:read`; viewer state is not passed to the agent runtime | adapter test and source review | PASS locally |
| Reproducibility | New checkout installs, checks, builds, and previews with documented commands | clean-environment verification | clean temporary checkout install, secret scan, 35 tests, lint, typecheck, and build passed; hosted CI waits for release | PASS locally |
| Compatibility | Chromium desktop current version supports full flow | required; Safari/Firefox best effort | in-app Chromium acceptance record | PASS |
| Cost | Core local and public demo use no paid service | $0 recurring mandatory cost | dependency/deployment config review | PASS |

## Approved exceptions

None. `PARTIAL` and `NOT RUN` evidence above remain open and are not silently treated as PASS.
