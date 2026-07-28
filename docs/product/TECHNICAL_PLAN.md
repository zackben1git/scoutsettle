# ScoutSettle technical plan

Status: Approved
Requirements baseline: ACCEPTANCE 1.0

## 1. Context and constraints

- Greenfield public demonstration with an inferred submission deadline around 2026-08-05.
- Must use live Unicity Testnet v2 for final acceptance; mocks alone do not pass.
- Must require no real tokens, paid hosting, database, or model API.
- Sphere SDK is rapidly changing; use exact version `@unicitylabs/sphere-sdk@0.13.0` until a source-reviewed upgrade is approved.
- External publication, repository creation, wallet login, and final portal submission remain explicit release gates.

## 2. Proposed architecture

A static React/TypeScript single-page application hosts two independently configured agent runtimes:

```text
Reviewer goal + budget
          |
          v
Buyer policy/orchestrator -- semantic search --> Unicity Market API
          |                                      ^
          | structured DM                        | signed service intent
          v                                      |
Provider protocol/orchestrator ------------------+
          |
          | wallet-api payment request
          v
Buyer payment policy -- certified transfer --> Unicity Testnet v2
          |                                      |
          | paid response                        v
          +------------------------------ Provider fulfillment
                                                   |
                                                   +--> Open-Meteo
                                                   +--> result DM
```

The browser process is shared only for demonstration and UI. Each agent has a distinct seed, IndexedDB namespace, device ID, Sphere instance, state machine, and policy. Communication and payment cross real Unicity service boundaries.

## 3. Components and responsibilities

### UI shell

- Reviewer input for city and maximum budget.
- Health, identities, balances, current state, audit timeline, and receipt export.
- No direct payment button in the primary flow.
- Identity-only Sphere Connect control using official `autoConnect`; it requests no balance, token, signing, transfer, messaging, or payment permission.
- Connected viewer identity is presentation/session state only and is never injected into buyer/provider runtimes.

### Buyer agent

- Converts the reviewer goal into deterministic selection criteria.
- Searches service intents and selects the best eligible result.
- Sends a versioned structured order DM.
- Validates the provider's payment request against the order and budget.
- Pays through `payPaymentRequest()` once and handles recovery states.
- Validates and stores the correlated result DM.

### Provider agent

- Registers a unique identity and publishes one fixed-price weather service intent.
- Validates versioned order DMs and deduplicates by order ID.
- Sends one wallet-api payment request per accepted order.
- Observes paid status and fulfills only after acceptable settlement evidence.
- Calls Open-Meteo and sends one structured result DM; paid orders remain retryable for fulfillment without a new charge.

### Sphere adapters

- Construct isolated providers with unique IndexedDB `dbName`/prefix and device IDs.
- Wrap market, communication, identity, mint, payment-request, payment, and recovery APIs.
- Translate SDK states/errors into stable domain outcomes.

### Domain state machines

- Pure TypeScript reducers for order, quote/request, payment, fulfillment, and recovery.
- Enforce legal transitions and idempotency independent of the SDK/UI.

### Receipt/audit module

- Append-only typed events with monotonic sequence, timestamp, actor, state, public network IDs, and redacted metadata.
- Export only an allowlisted JSON schema.

## 4. Data model and lifecycle

Primary `Order` fields:

- `orderId`: UUID generated once by buyer.
- `protocolVersion`: fixed `1`.
- `city`, `latitude`, `longitude`, requested weather fields.
- `maxAmountAtomic`, `coinId` as decimal/hex strings; never JavaScript numbers for token amounts.
- provider intent ID, provider chain pubkey, provider nametag.
- payment request ID and transfer ID.
- state: `draft -> discovering -> ordered -> payment_requested -> validating -> settling -> paid -> fulfilling -> completed`, with explicit rejection/failure branches.
- result payload and public evidence identifiers.

Persist only the minimum state needed to resume an in-flight order and export evidence. Never persist secrets outside the SDK's isolated test-wallet storage.

## 5. Interfaces and integrations

- Sphere SDK market module: post/search/close service intent.
- Sphere SDK communications: NIP-17 DMs for JSON order and result envelopes.
- Sphere wallet-api: durable payment requests, payment response/state, mailbox delivery, and token inventory.
- Testnet v2 gateway: self-mint and certified payment.
- Open-Meteo public forecast endpoint: current conditions by fixed coordinates selected from an allowlisted city catalog.
- No custom backend API in the MVP.

Protocol envelopes use runtime validation and contain `kind`, `version`, `orderId`, actor identity, payload, and timestamp. Unknown versions or fields outside limits fail closed.

## 6. Authentication, authorization, privacy, and security

- Testnet-only guard is enforced both in configuration and runtime display.
- Agent seeds are generated per browser session namespace and never logged, rendered, exported, or committed.
- The published Testnet v2 gateway key is allowed; any future mainnet/API secret must stay outside the browser and is out of scope.
- Buyer authorizes value transfer only when order ID, provider chain pubkey, amount, coin ID, expiry, and budget all match.
- Amounts remain strings/BigInt across domain and adapter layers.
- Untrusted DMs and market descriptions are data, not instructions; no LLM evaluates them in MVP.
- Audit receipt is allowlist-based and rejects secret-shaped fields.
- Reset destroys both Sphere instances before clearing only project-owned IndexedDB namespaces.

## 7. Failure handling and recovery

- Dependencies have explicit health states and bounded UI timeouts.
- Clean pre-commit failures may return the payment request to payable state.
- Possibly committed payment outcomes remain non-payable. The application calls `resumeOpenIntents()` and reconciles the existing request/transfer link.
- `deliveryPending` is shown as certified with deferred delivery, never as a reason to resend.
- Provider fulfillment is idempotent by order ID. Weather/API failure after payment retries fulfillment only.
- Duplicate DMs, callbacks, and reload recovery converge on the existing order record.
- No automated infinite retry loops; retry counts and next retry time are visible.

## 8. Environments, deployment, observability, backup, and rollback

### Environments

- Local development: Vite dev server and Testnet v2.
- Automated test: pure fakes and deterministic fixtures; no false PASS for live network acceptance.
- Public demo: static Vite build on GitHub Pages, Testnet v2 only.

### Deployment

- GitHub Actions runs install, typecheck, lint, tests, build, and secret scan.
- A separate authorized Pages workflow deploys the static artifact.
- No server, database, or recurring paid resource.

### Observability

- In-app audit timeline and dependency health panel.
- Console logging is structured and redacted in development; secrets never logged.
- Exported receipt serves as reviewer evidence.

### Backup and rollback

- Source and docs in git; deployment rollback is redeploying a known commit.
- Test wallet state is disposable and excluded from backup.

## 9. Test strategy

- Vitest unit tests for policies, state machines, schemas, idempotency, receipt redaction, and amount exactness.
- Adapter contract tests with deterministic fakes for market, DM, wallet API, gateway, and weather.
- React Testing Library for reviewer flow and failure rendering.
- Controlled browser checks for persistence/reload and public UI.
- One live Testnet v2 acceptance run recorded separately; offline mocks cannot satisfy live criteria.
- Clean-checkout verification on Node.js 22 with pnpm.

## 10. Alternatives considered

- Persistent Node.js provider: more realistic, but requires paid/fragile hosting and secret deployment; rejected for MVP.
- Custom backend/database: unnecessary for a reproducible demonstration; rejected.
- Using the viewer's Sphere wallet for agent payments: would add approval clicks and weaken the autonomous primary flow; rejected. Identity-only Sphere Connect is included separately for portal compliance.
- Experimental accounting invoices: richer semantics but larger and explicitly experimental; wallet-api payment requests are smaller and safer.
- AstridOS first: optional 500 XP is not worth risking the core submission; deferred until live acceptance passes.
- LLM buyer: variable cost and prompt-injection surface are unnecessary for a deterministic policy demo; rejected.

## 11. Costs, risks, and irreversible choices

- Mandatory recurring cost: $0.
- Optional cost: custom domain is unnecessary.
- Primary risks: SDK/service drift, exact deadline uncertainty, browser dual-agent reviewer perception, and authenticated portal fields.
- Public repository publication is effectively irreversible from a confidentiality perspective; repository contains only intended open-source code and no secret data.
- GitHub Pages is reversible and can be disabled; no production user data is stored.

## 12. Approval

- Approved by: zak
- Date: 2026-07-28
- Delegated implementation choices: reversible UI details, naming of internal modules, test fixture structure, and minor dependency versions compatible with the baseline
