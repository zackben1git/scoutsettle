# Decision log

## 2026-07-28 - Use autonomous service procurement as the product direction

- State: Approved
- Stage: PRD_REVIEW
- Decision: Build ScoutSettle, a constrained client agent and paid weather-service provider that transact over Unicity Testnet v2.
- Context: The campaign rewards meaningful SDK use, autonomous economic action, usefulness, completeness, and network contribution. The remaining window favors one narrow vertical slice.
- Alternatives: generic chatbot; lottery; trading agent; static wallet demo; persistent server marketplace.
- Consequences: Strong coverage of judging criteria with no real capital, but the browser-only provider is a demonstration rather than an always-on service.
- Approved by: zak on 2026-07-28
- Supersedes: None

## 2026-07-28 - Exclude AstridOS from the MVP

- State: Approved
- Stage: PRD_REVIEW
- Decision: Treat AstridOS as an optional extension only after core live acceptance passes.
- Context: It adds at most 500 XP while expanding runtime, deployment, and debugging risk late in the campaign.
- Alternatives: make AstridOS mandatory from the first slice.
- Consequences: Protects the core 1,000 XP agentic bonus and Gold/Silver quality target; may leave 500 XP unclaimed.
- Approved by: zak on 2026-07-28 as part of PRD scope approval
- Supersedes: None

## 2026-07-28 - Add identity-only Sphere Connect for portal compliance

- State: Approved
- Stage: RELEASED_CORRECTION
- Decision: Add `autoConnect` as an optional reviewer-identity layer requesting only `identity:read`; keep buyer/provider wallets and all autonomous payment authority isolated from the connected viewer wallet.
- Context: The authenticated portal review checklist requires Sphere Connect, lifecycle handling, and complete logo/banner metadata. The released build did not contain those items because the original MVP intentionally excluded extension integration.
- Alternatives: leave the submitted build unchanged; route agent payments through the reviewer's wallet.
- Consequences: Satisfies the portal integration requirement without weakening autonomous execution or exposing user funds. The app must handle `identity:changed`, `wallet:locked`, `wallet:unlocked`, and `wallet:disconnected` correctly.
- Approved by: zak on 2026-07-28 via “你能自己补吗”
- Supersedes: the Sphere-extension rejection in Technical Plan 1.0, only for viewer identity and portal compliance
