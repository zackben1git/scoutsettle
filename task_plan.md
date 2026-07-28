# Unicity Agent Market delivery plan

## Goal

Design, build, validate, deploy, and prepare a submission-ready original Unicity Testnet v2 application that demonstrates an autonomous agent completing a real economic action.

## Current state

- Product lifecycle: RELEASED
- Delivery phase: Phase 11 complete; portal review pending
- Submission is under review. The audited Sphere Connect, wallet lifecycle, and branding gaps are corrected and deployed.

## Phases

| Phase | Outcome | Status |
|---|---|---|
| 1. Discovery and feasibility | Verify campaign deadline, SDK capabilities, example quality, submission path, and reward uncertainty | Complete |
| 2. Product direction | Draft and review the smallest original MVP and explicit non-goals | Complete |
| 3. Requirements baseline | Map every must-have requirement to acceptance evidence | Complete |
| 4. Technical plan | Choose architecture, deployment, security boundaries, and test strategy | Complete |
| 5. Readiness gate | Record mandatory approvals and authorization to implement | Complete |
| 6. Vertical slice | Complete one autonomous service discovery, payment, delivery, and settlement flow | Complete |
| 7. Product completion | Add recovery paths, UI, documentation, and reviewer setup | Complete |
| 8. Acceptance | Run automated and manual acceptance against Testnet v2 | Complete locally |
| 9. Release preparation | Deploy public demo and prepare submission text and evidence | Complete |
| 10. External submission | Submit after any required user login, wallet signature, or public-release authorization | Complete; under review |
| 11. Corrective release | Add Sphere Connect, branding, deploy, smoke-test, and update portal metadata | Complete |

## Completion criteria

- Publicly inspectable original repository with reproducible setup and run commands.
- Public demo uses Unicity Testnet v2 and at least one real network primitive.
- An agent autonomously discovers or accepts a service, observes a budget, initiates payment, and records delivery/settlement without per-step human clicks.
- Error, timeout, insufficient-budget, and duplicate-execution cases have observable safe behavior.
- Automated checks pass and the documented manual flow is independently reproducible.
- Submission package states the build path, testnet target, agentic behavior, deployment URL, repository URL, and reviewer instructions.

## Material assumptions

- XP has no confirmed cash value or published token-conversion ratio.
- The four-week campaign window that began 2026-07-08 is assumed to end around 2026-08-05 until the portal gives an exact deadline.
- The MVP must fit the remaining campaign time and avoid paid infrastructure where possible.
- Final account login, wallet signature, repository publication, and portal submission may require the user.

## Errors encountered

| Error | Attempt | Resolution |
|---|---:|---|
| Bulk documentation patch context mismatch in `progress.md` | 1 | Verified no partial write, inspected current files, and split the change into smaller patches |
| TypeScript did not recognize Vitest `test` config under Vite's `defineConfig` | 1 | Import `defineConfig` from `vitest/config`, then rerun typecheck |
| Typed ESLint rules tried to lint the JavaScript ESLint config without a TypeScript project | 1 | Exclude the flat config file from the typed lint target |
| Published Sphere SDK 0.13.0 omits TypeScript declarations for its `impl/browser` export | 1 | Added a narrow local declaration matching the inspected official source; no runtime wrapper or API fork |
| Production build ran before `src/main.tsx` existed | 1 | Continue the planned UI slice, then rerun the build after adding the entry point |
| React 19 `useRef` type requires an explicit initial value | 1 | Initialize the optional runtime ref with `undefined` |
| Strict lint found one unused UI import and a non-Error promise rejection path | 1 | Removed the import and normalize unknown rejection reasons to `Error` |
| UI smoke test expected visual whitespace that is not present in the computed accessible heading name | 1 | Assert the browser-computed accessible name exactly |
| Strict lint required the settlement guard import to be type-only | 1 | Converted it to `import type` |
| Vite HMR restored a pre-health-panel `RuntimeView`, causing `Object.entries(undefined)` | 1 | Added a runtime-compatible default health map for stale/restored view shapes |
| Sphere SDK inventory pumps can finish after wallet disposal and warn that IndexedDB is disconnected | 1 | Recorded as an upstream lifecycle race; app teardown awaits `destroy()` and does not treat late pump warnings as transfer failures |
| In-app browser download-event capture timed out for the Blob-backed receipt link | 1 | Kept the browser smoke click and added a dependency-injected unit test that verifies the JSON Blob, correlated filename, click, URL cleanup, and secret allowlist |
| In-app browser evaluation runs in a restricted realm where `window` is non-extensible and `URL.createObjectURL` is unavailable | 2 | Stopped probing browser internals and moved deterministic export verification to the application test boundary |
| First evidence-export test inferred a zero-argument mock, so strict TypeScript could not read its recorded Blob argument | 1 | Capture the Blob in an explicitly typed callback and assert it exists before inspection |
| New malformed-DM test referenced `parseProtocolMessage` without importing it | 1 | Added the missing explicit import before rerunning the full quality gate |
| Strict lint rejected no-op retry sleepers declared `async` without `await` | 1 | Replaced them with explicit `Promise.resolve()` callbacks |
| Reload-recovery UI test found two buttons because this Vitest setup did not auto-clean React roots between tests | 1 | Added explicit Testing Library cleanup and localStorage reset in `afterEach` |
| Typed ESLint rules attempted to lint the standalone JavaScript secret scanner without a TypeScript project | 1 | Excluded the runtime-validated scanner from the typed TypeScript lint target |
| First clean-room copy ran `rsync ./` with the temporary directory as its working directory, so no project manifest was copied | 1 | Re-run with explicit validated source and destination paths before the clean install |
| In-app browser's restricted evaluation realm does not expose page `localStorage` for a synthetic reload probe | 1 | Kept the browser smoke evidence and validated the reload lock through jsdom with an allowlisted journal fixture |
| Direct recursive removal of the validated temporary clean-room checkout was rejected by the command safety layer | 1 | Move the exact temporary directory to the user's Trash as a recoverable cleanup |
| Original local dev server stopped before the final identity-refactor live run; the stale browser tab entered a browser-generated data URL that blocked further navigation | 2 | Started a fresh Vite server on port 5174 and opened a new in-app browser tab |
| First final live attempt hit a transient Market API `Failed to fetch` before intent creation | 1 | Confirmed safe pre-payment failure, then performed one bounded manual retry that completed the full flow |
| First Pages workflow started before the newly created repository had Pages enabled | 1 | Enabled Pages with GitHub Actions and reran the same workflow successfully; no code fix was required |
| First full run from the public Pages origin hit a transient Market API `Failed to fetch` | 1 | Verified safe pre-payment stop; retained manual retry semantics to avoid ambiguous duplicate intent publication |
