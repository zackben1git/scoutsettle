# ScoutSettle product requirements document

Status: Approved
Version: 1.1
Owner: zak
Last updated: 2026-07-28

## 1. Executive summary

ScoutSettle is a public Unicity Testnet v2 demonstration in which a client agent autonomously procures a structured weather-report service from a provider agent. A human supplies a goal and maximum budget once. The client then discovers a signed service intent, evaluates fit and price, requests the service, validates and pays the provider's payment request, receives the result, and exposes a complete audit timeline without further human confirmation.

The submission is designed to prove meaningful use of Unicity identity, market intents, messaging, and payment rails while remaining small enough to complete and independently reproduce within the campaign window.

## 2. Problem and evidence

The activity rewards applications that make deep, correct use of network primitives and demonstrate autonomous economic action. Cosmetic SDK wrappers and human-clicked payment flows do not qualify for the agentic bonus.

Official SDK research confirms that Testnet v2 currently supports:

- agent identities and nametags;
- signed service intents with semantic search;
- direct messages;
- wallet-api payment requests;
- certified token transfers and recovery;
- self-minted test tokens.

The remaining problem is to combine these primitives into one clear, safe, reviewer-reproducible economic flow.

## 3. Target users

Primary user:

- Unicity campaign reviewer who needs to run and verify an original agentic application.

Secondary users:

- developers evaluating how to build autonomous buyers and service providers with Sphere SDK;
- users who want a visual explanation of machine-to-machine purchasing with explicit budgets.

## 4. Primary scenarios and jobs to be done

### Scenario A: successful autonomous procurement

A reviewer opens the demo, sets a city and maximum test-token budget, and starts one run. The provider advertises a paid weather service. The client autonomously finds and selects the offer, requests the report, verifies the payment request against its policy, pays exactly once, receives the weather result, and shows evidence for every transition.

### Scenario B: policy rejection

The provider price exceeds the client budget or uses the wrong currency. The client refuses payment, records the reason, and never transfers value.

### Scenario C: indeterminate or delayed payment

Certification or delivery is temporarily indeterminate. The client does not create a second payment. It resumes the original transfer or reports certified-but-delivery-pending state until reconciliation completes.

## 5. Goals and success indicators

- Demonstrate one real Testnet v2 value transfer caused by an autonomous client policy decision.
- Exercise at least four meaningful Unicity capabilities: identity, market intent/search, direct messaging, and wallet-api payment request/payment.
- Require no per-step human approval after the reviewer starts the run and sets the budget.
- Complete the normal live flow within 90 seconds under healthy external services.
- Make every state transition and network identifier visible in an audit timeline.
- Guarantee at application level that a single order ID cannot cause more than one new payment initiation.
- Let a new reviewer reproduce the project using only documented prerequisites and test assets.

## 6. MVP scope

### Must have

- Public responsive web application with a guided reviewer mode.
- Two logically isolated agents: buyer and weather-service provider.
- Unique Testnet v2 identities and resolvable nametags.
- Provider publishes a signed fixed-price service intent to the Unicity market.
- Client semantically searches for the service and filters candidates by type, currency, price, expiry, and minimum match score.
- Client sends a structured order over direct messaging.
- Provider validates the order and creates a wallet-api payment request linked to the order ID.
- Client validates recipient, amount, currency, expiry, and budget before paying.
- Provider fulfills a paid order by querying current weather data and returning a structured result over direct messaging.
- Client correlates result, order, payment request, and transfer ID.
- Audit timeline clearly distinguishes local decisions, messages, market actions, payment state, and external service calls.
- Safe handling for insufficient budget, invalid quote, duplicate message, timeout, delivery pending, and certification unconfirmed.
- Exact SDK version pinned; testnet configuration and public test key documented.
- Automated unit/component tests plus a documented live Testnet v2 acceptance flow.
- Public repository, public deployment, README, architecture explanation, and campaign submission copy.
- Sphere Connect entry point for the reviewer's public identity using only `identity:read`, with silent resume where supported and correct wallet lifecycle handling.

### Should have

- One-click reset that creates a fresh isolated reviewer session without exposing recovery phrases.
- Downloadable JSON execution receipt containing non-secret identifiers and state transitions.
- Health panel for market API, wallet API, Nostr relay, Testnet v2 gateway, and weather API.
- Accessibility checks for keyboard use, visible focus, status announcements, and reduced motion.

### Later

- Additional provider plugins and competitive multi-provider bidding.
- AstridOS runtime integration for the optional 500 XP boost.
- LLM-based service negotiation.
- Persistent remote provider agent.

## 7. Explicit non-goals

- Mainnet or real-money transfers.
- Production custody or handling of user funds.
- A general-purpose escrow protocol.
- Claims that XP has monetary value or guaranteed token conversion.
- Multi-account farming, referrals, quests, or artificial activity generation.
- Building a new blockchain, wallet, market API, or messaging protocol.
- Depending on paid model APIs or paid hosting for the core demonstration.
- Copying or reskinning an official example application.

## 8. Functional requirements

| ID | Requirement | Priority | Rationale |
|---|---|---|---|
| FR-01 | Create two isolated Testnet v2 agent identities | Must | Prevent identity and wallet-state contamination |
| FR-02 | Publish and discover a signed service intent | Must | Demonstrate genuine market contribution and discovery |
| FR-03 | Apply an explicit buyer budget and selection policy | Must | Prove autonomous, constrained decision-making |
| FR-04 | Exchange structured order and result messages | Must | Prove agent-to-agent coordination |
| FR-05 | Create, validate, and pay a linked payment request | Must | Prove real economic action |
| FR-06 | Fulfill only after payment reaches an acceptable state | Must | Prevent unpaid service and ambiguous state |
| FR-07 | Never initiate a second payment for the same order | Must | Core money-safety requirement |
| FR-08 | Resume indeterminate transfers using SDK recovery | Must | Required by SDK certification semantics |
| FR-09 | Display an auditable end-to-end event timeline | Must | Allow reviewers to verify autonomy and network use |
| FR-10 | Export a non-secret execution receipt | Should | Durable evidence for review |
| FR-11 | Provide service health and actionable failures | Should | Reduce demo ambiguity and recovery time |
| FR-12 | Connect the reviewer's Sphere identity with least privilege and handle identity/lock lifecycle events | Must | Satisfy portal integration and wallet-safety review criteria without changing agent payment authority |

## 9. Constraints and dependencies

- Delivery must use Unicity Testnet v2; mainnet value movement is excluded.
- `@unicitylabs/sphere-sdk` requires Node.js 22 or newer and will be pinned to the verified release.
- Live flow depends on Unicity gateway, wallet API, market API, Nostr relay, token registry, and Open-Meteo availability.
- Exact submission fields and deadline require authenticated Sphere Developer Portal access.
- A public GitHub repository and public deployment are release actions requiring separate authorization under the lifecycle process.

## 10. Assumptions and risks

- The SDK and services are changing quickly; pinning alone cannot prevent server-side contract drift.
- A browser-only dual-agent design is lower cost but less representative of an always-on provider service.
- Reviewers may interpret two agents in one browser process as less autonomous; the UI and architecture must show isolated wallets, independent policies, and message/payment boundaries.
- Test nametags may collide; names must include a safe random suffix and registration recovery.
- Testnet operations can be delayed; the 90-second goal is a normal-service target, not a hard correctness timeout.
- Open-Meteo results are third-party data and not cryptographically trusted by Unicity; the demo proves commerce flow, not oracle truth.

## 11. Open questions

No blocking product question remains other than approval of this direction, MVP, and non-goals.

## 12. Approval

- Product direction approved by: zak
- Date: 2026-07-28
- Approved scope changes: 2026-07-28 portal-compliance patch adding identity-only Sphere Connect and project branding; user authorized the agent to fill the omissions.
