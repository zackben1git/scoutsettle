# ScoutSettle contributor guide

## Runtime

- Node.js 22+
- pnpm 11+
- Unicity Testnet v2 only

## Commands

```bash
pnpm install
pnpm dev
pnpm typecheck
pnpm lint
pnpm test:run
pnpm build
pnpm check
pnpm preview
```

## Review rules

- Keep all token amounts as decimal strings or `bigint`; never use JavaScript numbers for atomic amounts.
- Never retry a possibly committed payment by creating a new transfer. Resume the original intent.
- Treat `deliveryPending` as certified success awaiting delivery.
- Do not log, render, export, or commit mnemonics/private keys.
- Mocks can validate logic but cannot satisfy live Testnet v2 acceptance.
- Do not add mainnet configuration, paid infrastructure, or an LLM dependency without returning to technical-plan review.

## Authoritative product documents

- `docs/product/PRD.md`
- `docs/product/ACCEPTANCE.md`
- `docs/product/TECHNICAL_PLAN.md`
- `docs/product/TASKS.md`
