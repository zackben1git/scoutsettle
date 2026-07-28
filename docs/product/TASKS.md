# ScoutSettle delivery tasks

## First vertical slice

- User-visible outcome: one local page shows isolated buyer/provider identities, a provider service intent, autonomous buyer discovery, one test-token payment request/payment, and one correlated weather result.
- Included requirements: FR-01 through FR-09.
- Acceptance evidence: targeted automated tests plus one live Testnet v2 run with an exported redacted receipt.

## Tasks

| ID | Outcome | Dependencies | Acceptance evidence | Status |
|---|---|---|---|---|
| T01 | Initialize pnpm/Vite/React/TypeScript project and quality gates | readiness approval | clean install, typecheck, lint, test, build | Complete |
| T02 | Implement pure protocol schemas, order state machine, and policy | T01 | boundary and transition tests | Complete |
| T03 | Prove two isolated Sphere wallets and unique nametags | T01 | isolated storage + live identity evidence | Complete |
| T04 | Implement provider market intent and buyer discovery | T02,T03 | live intent/search IDs | Complete |
| T05 | Implement structured order/result DM protocol | T02,T03 | schema/replay tests + live message IDs | Complete |
| T06 | Implement payment request, policy validation, and exact-once payment | T02,T03,T05 | concurrent/recovery tests + live transfer ID | Complete |
| T07 | Implement paid weather fulfillment and retry without re-charge | T05,T06 | retry/idempotency tests + live result | Complete |
| T08 | Build reviewer UI, health panel, audit timeline, receipt export, and reload lock | T02-T07 | component, journal, and export tests | Complete |
| T09 | Run full automated and live acceptance | T08 | ACCEPTANCE statuses and evidence | Complete locally |
| T10 | Prepare public repository, Pages deployment, demo media, and submission copy | T09 | public URLs and reviewer instructions | Complete; video only if portal requires it |
| T11 | Connect Sphere wallet and submit through portal | T10, release authorization, user login/signature | submission confirmation | Complete; under review |
| T12 | Correct portal gaps: Sphere Connect lifecycle, branding, media, and public verification | T11 | tests, deployed smoke, portal metadata | In progress |

## Deferred work

| Item | Reason | Revisit trigger |
|---|---|---|
| AstridOS integration | Adds runtime risk for only 500 optional XP | Core live acceptance passes with at least one day remaining |
| Persistent hosted provider | Requires secret-bearing server and operating cost | Reviewer feedback requires always-on service |
| Multiple competing providers | Expands orchestration and test matrix | Single-provider MVP accepted |
| LLM negotiation | Cost and injection surface | Deterministic flow accepted and clear value remains |
