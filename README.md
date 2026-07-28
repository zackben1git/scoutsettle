# ScoutSettle

ScoutSettle is an original Unicity Testnet v2 demonstration of autonomous machine-to-machine commerce.

- Live demo: https://zackben1git.github.io/scoutsettle/
- Source: https://github.com/zackben1git/scoutsettle

A reviewer gives a buyer agent one goal and one budget. The buyer then discovers a signed weather-service intent, evaluates provider identity and price, sends a structured order, validates a durable payment request, pays exactly once, and receives a weather result from the provider agent without per-step human clicks.

## Why this is agentic

The human chooses the destination and maximum budget, then starts the run once. After that:

1. the provider publishes a signed service intent;
2. the buyer performs semantic discovery and policy filtering;
3. the agents exchange a versioned order over NIP-17 direct messaging;
4. the provider creates a wallet-api payment request;
5. the buyer verifies order, recipient, coin, amount, expiry, and budget;
6. the buyer settles one certified Testnet v2 transfer;
7. the provider verifies payment, obtains live weather data, and returns it over an authenticated DM.

The UI exposes every transition and public network identifier in an audit timeline. The generated evidence receipt excludes wallet secrets.

The header also supports Sphere Connect for the reviewer's public identity. It requests only `identity:read`, silently resumes an approved session when the browser transport permits it, and reacts to wallet lock, unlock, disconnect, and active-identity changes. This viewer connection never signs or funds the autonomous purchase: buyer and provider continue to use their isolated disposable Testnet wallets.

## Unicity primitives used

- Testnet v2 agent identities and nametags
- Signed Market intents and semantic search
- NIP-17 direct messages
- Wallet API payment requests and status reconciliation
- Testnet v2 self-mint and certified token transfers
- `resumeOpenIntents()` recovery for possibly committed payments
- Sphere Connect viewer identity with least-privilege `identity:read`

## Money-safety invariant

One order may initiate at most one payment.

Token amounts remain decimal strings or `bigint`. A clean pre-commit failure may be retried by policy, but `CERTIFICATION_UNCONFIRMED` and other possibly committed outcomes never create a fresh transfer. ScoutSettle resumes the original intent instead.

## Run locally

Requirements:

- Node.js 22 or newer
- pnpm 11 or newer
- current Chromium-based browser

```bash
pnpm install
pnpm dev
```

Open the displayed local URL. The default `0.02 UCT` budget permits the provider's `0.01 UCT` price. Set a budget below `0.01` to verify the no-payment rejection path.

The demo depends on live Testnet services. If Market intent publication reports `Failed to fetch`, the run stops before ordering or payment; wait briefly and start a new run rather than treating the failed attempt as paid.

No wallet extension, real token, paid server, database, or model API is required for the agent run. Sphere Connect is optional for reviewers and falls back to the official Sphere popup when the extension is unavailable. Test UCT is self-minted through the official Testnet v2 token engine.

## Validation

```bash
pnpm check
```

This runs:

- TypeScript type checking
- strict ESLint
- Vitest unit, policy, protocol, settlement, adapter, and UI tests
- production build

Live Testnet acceptance is separate from the automated suite. Mocks never count as live evidence.

## Current evidence

On 2026-07-28, the final post-refactor live run completed in approximately 47 seconds:

- two isolated public identities registered;
- 1 test UCT self-minted;
- signed intent published and discovered with semantic score `0.552`;
- order DM delivered and validated;
- payment request policy passed;
- one transfer certified with `deliveryState=landed`;
- current Singapore weather returned by authenticated DM.

A second live run with a `0.005 UCT` budget rejected the `0.01 UCT` offer before any payment request or transfer.

The local quality gate covers the autonomous flow, viewer-wallet lifecycle, strict lint, typecheck, secret scan, and production build. A small allowlisted local journal prevents a fresh payment after an interrupted settling run and offers recovery of only the original SDK intent.

A controlled live reload during settlement restored the same order and payment-request IDs, disabled fresh purchasing, resumed the original open SDK intent, and stopped explicitly at `Needs reconciliation` when provider-side paid status remained unconfirmed. It did not initiate another payment.

## Architecture

```text
Reviewer goal and budget
         |
         v
Buyer agent ---- semantic search ----> Unicity Market
     |                                      ^
     | order DM                             | signed service intent
     v                                      |
Provider agent -----------------------------+
     |
     | wallet-api payment request
     v
Buyer policy ---- certified transfer ----> Testnet v2
                                             |
Provider fulfillment <-----------------------+
     |
     +---- Open-Meteo
     +---- result DM ----> Buyer agent
```

Both agents run in the reviewer browser for a zero-cost reproducible demo, but use distinct seeds, IndexedDB namespaces, device IDs, Sphere instances, policies, and public identities. Messages, market operations, and payments cross real Unicity services.

## Important limitations

- Testnet only; this project must not be used with real funds.
- Sphere SDK 0.13.0 is pinned because its services and interfaces are changing rapidly.
- Sphere SDK currently omits TypeScript declarations for its browser implementation subpath; `src/sphere-browser.d.ts` is a narrow declaration matched to the inspected official source.
- The SDK can emit late inventory-pump warnings during wallet teardown after IndexedDB disconnects. This is an upstream lifecycle race and does not change a completed transfer.
- Open-Meteo supplies the demonstration data; Unicity proves the commerce flow, not the truth of the weather oracle.
- Unicity XP has no published token conversion ratio or guaranteed monetary value.

## Product and acceptance documents

- [`docs/product/PRD.md`](docs/product/PRD.md)
- [`docs/product/ACCEPTANCE.md`](docs/product/ACCEPTANCE.md)
- [`docs/product/TECHNICAL_PLAN.md`](docs/product/TECHNICAL_PLAN.md)
- [`docs/product/TASKS.md`](docs/product/TASKS.md)
