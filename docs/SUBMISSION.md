# ScoutSettle submission package

Status: Submitted and awaiting review; corrective Sphere Connect and branding update deployed and saved to the portal.

## Title

ScoutSettle — Autonomous Service Procurement on Unicity Testnet v2

## Track

Autonomous agents

Secondary fit: Payments and markets

## Short description

ScoutSettle makes autonomous machine commerce visible. A human sets a location and maximum budget once; a buyer agent then discovers a signed weather-service intent, evaluates identity and price, orders over NIP-17 messaging, validates and pays a wallet-api request exactly once, and receives the live result from the provider agent without per-step human clicks.

## What is original

ScoutSettle is not a wallet reskin or a modified official example. It combines four live Sphere primitives into one policy-constrained procurement state machine and adds application-level payment idempotency, indeterminate-certification recovery, replay protection, a reviewer-visible audit trail, and a redacted execution receipt.

## Why it is agentic

The reviewer supplies only the goal and spending limit. The buyer independently searches, selects, validates, pays, and verifies delivery. The provider independently advertises, prices, requests payment, confirms settlement, calls the service, and delivers the result. Human clicks are not required for individual economic actions.

## Unicity features used

- Testnet v2 identities and nametags
- signed service intents and semantic search
- NIP-17 direct messaging
- wallet-api payment requests
- self-minted Testnet UCT
- certified token transfers
- open-intent recovery without duplicate payment

## Reviewer steps

1. Open the public demo URL.
2. Optionally press `Connect Sphere`; the app requests only public identity access and does not use the viewer wallet for payment.
3. Keep Singapore and the default `0.02 UCT` budget.
4. Press `Run autonomous purchase` once.
5. Watch the execution timeline reach `Completed` in about one minute.
6. Inspect the public intent, message, payment-request, transfer, and result identifiers.
7. Download the redacted JSON evidence receipt.
8. Set budget to `0.005 UCT` and run again to verify the safe no-payment rejection path.

## Required links

- Public demo: https://zackben1git.github.io/scoutsettle/
- Public source: https://github.com/zackben1git/scoutsettle
- Demo video: not yet recorded; use the reproducible live demo unless the portal requires media

## Build path

- Browser application: React, Vite, TypeScript
- SDK: `@unicitylabs/sphere-sdk@0.13.0`
- Network: Unicity Testnet v2 only
- Viewer integration: official Sphere Connect `autoConnect`, `identity:read` only
- External service: Open-Meteo current weather
- Hosting: static GitHub Pages

## Agentic declaration

Yes. An autonomous agent initiates and completes the economic action after a human defines the goal and budget. The buyer discovers a counterparty, evaluates policy, and settles payment programmatically.

## AstridOS declaration

No for the MVP. It is intentionally deferred until the core submission is accepted and stable.

## Evidence summary

- Automated: 39 tests across 14 files, strict lint, typecheck, secret scan, dependency audit, clean-checkout reproduction, and production build pass as of 2026-07-28.
- Viewer wallet: public HTTPS connection approved with only `View identity`, displayed `@zakkk`, and remained separate from the buyer/provider payment runtimes.
- Live success: the final post-refactor run completed one landed transfer and authenticated result delivery in about 47 seconds.
- Live rejection: below-price budget rejected before payment.
- Live recovery: a mid-settlement reload restored the original request, disabled fresh payment, called only original-intent recovery, and surfaced unresolved status when confirmation remained pending.
- Known upstream limitation: late inventory-pump warnings can appear during SDK wallet teardown; completed transfer evidence is unaffected.
