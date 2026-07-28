# Product status

Updated: 2026-07-28
Current state: SUBMITTED — CORRECTIVE RELEASE IN PROGRESS
Current version: 0.1.1 candidate

## Product summary

- Product: ScoutSettle
- Target user: reviewers and early builders evaluating autonomous machine-to-machine commerce on Unicity
- Problem: existing demos show wallets or chat, but do not clearly prove that an agent can discover, evaluate, purchase, and receive a service under a human-defined budget without per-step clicks
- Proposed value: a public, reproducible Testnet v2 demo of autonomous service procurement with an auditable timeline and safe payment recovery
- Current scope: browser-based client and provider agents, with a paid weather-report service as the reference transaction

## Confirmed decisions

| Date | Decision | Rationale | Approved by |
|---|---|---|---|
| 2026-07-28 | Use a separate durable directory under `/Users/zak/Developer` | Required project-location convention and isolation from the unrelated current repository | User authorized project creation |
| 2026-07-28 | Treat XP as having zero guaranteed monetary value | No official conversion, TGE, or sale terms are published | Evidence-based constraint |
| 2026-07-28 | Approve ScoutSettle direction, MVP, and non-goals in PRD 1.0 | User explicitly replied “批准PRD，按此开工” | zak |
| 2026-07-28 | Approve acceptance baseline 1.0, technical plan, and implementation | User explicitly replied “批准基线和技术方案，开始实施” | zak |
| 2026-07-28 | Add missing portal-compliance integration and branding | User asked the agent to fill the audited omissions | zak |

## Working assumptions

| Assumption | Evidence | Risk if wrong | Validation plan |
|---|---|---|---|
| Campaign closes around 2026-08-05 | Official post says four weeks from 2026-07-08 | Submission could close earlier | Check authenticated portal and official Discord before release |
| Browser-only dual-agent demo can isolate two wallets | SDK exposes configurable storage and identity providers | Shared storage could corrupt identities or balances | Build an isolation spike before the vertical slice |
| Market API and wallet-api payment requests remain live | Current SDK 0.13.0 implements both | External service drift could block acceptance | Pin SDK, add health checks, and preserve a recorded evidence path |
| Open-Meteo is adequate for a deterministic paid service | Public no-key API with structured output | Third-party outage could block demo | Add a clearly marked offline fixture only for UI testing; live acceptance still requires the API |

## Open questions

| Question | Blocking? | Owner | Needed by stage |
|---|---|---|---|
| What exact campaign timestamp and submission fields appear after wallet login? | No for build; yes for release | Agent + user login | RELEASE_READY |

## Stage checklist

- [x] Discovery exit criteria satisfied
- [x] Draft product direction is internally reviewable
- [x] Product direction, MVP, and non-goals explicitly approved
- [x] Requirements baseline and technical plan explicitly approved
- [x] Core implementation and local live success/rejection paths complete
- [x] Automated suite, lint, typecheck, build, dependency audit, and secret scan pass
- [x] Clean-checkout reproduction complete
- [x] Forced nametag-collision and live mid-transfer reload safety evidence complete
- [x] Public release explicitly authorized
- [x] Public repository, CI, and GitHub Pages deployment live
- [x] Authenticated Sphere Developer Portal submission complete
- [ ] Corrective Sphere Connect/branding release deployed and reflected in the submitted project

## Next action

Deploy the corrective build, smoke-test Sphere Connect on the public origin, and add logo/banner/screenshot metadata to the submitted portal project.
