# Findings

## Verified campaign facts

- Official campaign post date: 2026-07-08.
- Campaign duration: four weeks; the official article does not state an exact closing timestamp.
- Required target: Unicity Testnet v2.
- Submission must be public code, publicly viewable deployment, clear description, selected build path, and reproducible run instructions.
- Cosmetic forks, generated clones without original behavior, non-running submissions, and apps that exercise no network primitive earn no XP.
- Award bands: Bronze 1,000 XP, Silver 2,500 XP, Gold 5,000 XP; autonomous economic action adds 1,000 XP; AstridOS adds 500 XP.
- XP is not currently documented as transferable, redeemable for a fixed token amount, or saleable at a specified date.

## Candidate product hypothesis

Working title: Agent Market.

An autonomous client agent discovers a service offer, evaluates it against a user-defined budget and policy, requests the service, pays over Unicity testnet primitives, receives a deterministic deliverable, and records proof of the completed exchange. A provider agent publishes the offer and fulfills accepted requests.

Why this is a strong fit:

- Uses identity, messaging/service discovery, payment, and autonomous decision-making rather than adding a wallet to a conventional UI.
- Can be demonstrated deterministically without an expensive external model dependency.
- Small enough to finish before the inferred deadline.
- Other agents can interact with the provider, contributing a reusable network service.

## Unverified items

- Exact campaign closing timestamp and portal availability.
- Exact current Sphere SDK package names, APIs, and Testnet v2 environment configuration.
- Whether the intent market is stable enough for the MVP or direct messaging plus payment is the safer first slice.
- Deployment constraints for persistent autonomous agents.
- Whether AstridOS integration is feasible within the remaining time without risking the core submission.
- The public portal does not expose a campaign deadline or a dedicated builder-submission form before login.

## SDK feasibility evidence

- The official `@unicitylabs/sphere-sdk` package is active at version 0.13.0 and requires Node.js 22 or newer.
- Testnet v2 is the currently supported value-transfer environment; the SDK maps `testnet` to Testnet v2 network id 4.
- The SDK exposes concrete modules for payments, payment requests, signed market intents with semantic search/live feed, Nostr direct messages, atomic swaps, accounting, and group chat.
- Browser and Node.js providers are both available. A Node.js provider-agent plus a browser reviewer dashboard is technically viable.
- Test tokens are self-minted on Testnet v2; no real capital or faucet dependency is required for the MVP.
- Payments use a wallet-api mailbox and token-storage layer. Messaging uses Nostr and must not be mistaken for the payment-delivery rail.
- Payment safety requirement: `CERTIFICATION_UNCONFIRMED` may represent an already-certified spend and must never trigger a fresh send. Recovery must call `resumeOpenIntents()` with the original transfer id semantics.
- `deliveryPending` is a successful certified payment awaiting mailbox delivery, not a failed payment.
- Recipient payment requires a published identity/chain public key such as a registered Unicity ID.
- The official organization has current repositories for the SDK, agentic chatbot, lottery example, Sphere app, CLI, UI, extension, and submission review.

## Portal inspection

- `https://developers.unicity.network/` currently loads as the Sphere Developer Portal.
- Public landing claims 8,400+ wallet users and describes project registration, marketplace publication, quests, analytics, webhooks, and project-specific reward tokens.
- Developer account setup requires wallet connection/sign-in.
- Public flow shown on the page: connect wallet and create an organization, create project branding/category, build quest flows, then submit for review.
- Project-specific reward tokens are explicitly described as separate from Unicity XP.
- No exact four-week campaign closing timestamp or builder-entry submission fields are visible before authentication.
- Login page states that authentication requires connecting a Sphere wallet; no email/password path is offered publicly.
- Authenticated review checklist requires official Sphere Connect usage, least privilege, intent-mediated sensitive operations, correct `identity:changed`/`wallet:locked` behavior, reachable URLs, complete branding, and truthful metadata.
- Project `6a687c95438e406d87097908` is submitted and awaiting review. Its initial portal metadata had no logo, banner, screenshot, or video.

## Product-shape feasibility

- A browser-only MVP is supported by the official SDK with no additional runtime dependency beyond the SDK and native WebSocket.
- Browser wallet secrets persist in localStorage and token state in IndexedDB. The design must isolate the client and provider agent wallets explicitly rather than accidentally sharing a default storage namespace.
- Nametag registration is a concrete SDK operation and creates/persists a Testnet v2 Unicity ID claim; both demo agents can be given resolvable identities.
- Payment requests have a durable wallet-api path and include requester/addressee state, expiry, decline, paid status, and transfer-id linkage. This is a better protocol primitive than inventing quote-payment state over plain DMs.
- The official SDK already contains no-double-pay reconciliation for settling payment requests, but the application must still surface indeterminate certification safely and avoid initiating a second payment.
- Direct messages remain suitable for order parameters and the fulfilled weather report; value transfer should use the payment-request/payment rail.
- The official lottery example is an older multi-service application pinned to an early beta SDK and should be treated as historical design evidence, not copied as a starter.
- Current `createBrowserProviders()` uses `IndexedDBStorageProvider`, despite an older quick-start sentence describing wallet data as localStorage. Source code is authoritative for the pinned version.
- Two wallet seeds can be isolated with different IndexedDB `dbName` and key `prefix` values. Token databases are separately scoped by full chain public key and network.
- Wallet-api payment requests are the preferred payment primitive: `payPaymentRequest()` implements per-request single-flight and journals possibly committed transfers as non-payable `settling` state until recovery reconciles them.
- A clean pre-commit payment failure may become payable again; a possibly committed outcome must remain non-payable until `resumeOpenIntents()` resolves it.
- The provider can watch outgoing payment-request response/status and the client can pay using the request ID. The order ID remains an application-layer idempotency key carried in the encrypted memo and DM payload.
- Live teardown observation: Sphere SDK 0.13.0 can emit late inventory-pump warnings after `destroy()` disconnects IndexedDB. The completed transfer and result remain valid; this is a background lifecycle race, not payment failure.

## Sources

- https://www.unicity.ai/blog/developer-incentives-for-incentivised-testnet
- https://developers.unicity.network/docs
- https://github.com/unicity-sphere
