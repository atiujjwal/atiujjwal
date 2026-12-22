# Progress

Updated: 2026-12-22 by session S-015

## Now
- Phase: P1 Hub core (docs/build/phases/P1.md); P0 gate passed 2026-12-21
- Current task: none; next task P1-03 Invoices: draft, issue, numbering, GST, PDF, credit notes, dummy guard (session S-016)
- State: P1-02 done: 492/493 tests (only env.test fails while a dev server holds port 3000), typecheck and lint clean; /plans checked in the Hub at 1280 px and 360 px
- Next step: /next
- Blocked by: none (open, non-blocking: Q-060, Q-059, Q-058, Q-056, Q-054, Q-044, Q-007, Q-008, Q-021, Q-026, Q-035, Q-039, Q-047)

## Phase status
| Phase | Status | Tasks done |
| --- | --- | --- |
| P0 Foundation | Done (gate 2026-12-21) | 13/13 |
| P1 Hub core | In progress | 2/9 |

## Known issues (open)
- I-006 tests/env.test.ts (T-P0-01) fails when a dev server already runs on port 3000 (Next refuses a second one); stop it and rerun
- P1-01 screens not checked at 768 px or 360 px and loading/error states not seen in a browser; P1-02 screen not checked at 768 px, loading and error states not seen; run `bun db:seed` once so role_permissions gets clients.view (D-071)
- seed.test.ts (D-072) no longer compares seeded add-ons exactly or the SMS weight: the P1-02 tests change those rows in parallel
- Test clients from S-014 runs before the cleanup fix (4 "Acme" rows) may remain in the local database
- I-005 (seen again in S-011: a full run failed, the rerun passed) packages/db/tests/rls.test.ts fixture sometimes hits the 5 s Prisma transaction timeout under load (about 1 full run in 2); a rerun passes
- View as client has no start flow (P1 client page); a staff session cannot reach app.* yet, so the banner is untested in the browser (D-064)
- RBAC-006 CODEOWNERS part waits for GitHub access (D-064)
- SEC-002 partly met: static OTP step; TOTP and recovery codes go in P6 (D-062, D-070)
- Deferred: provision adapter to P3 (D-056); message_logs, credits, delivery updates, mock:status to P4 (D-055)
- I-004 In the S-003 Claude session, commands got no database variables (db:migrate reported them missing);
  tests ran against a temporary container with the CI values. .env.local was not opened
- I-002 CLAUDE.md lists "bun test", but tests run with "bun run test" (D-034); CLAUDE.md is unchanged
- I-003 supabase_vector (log collector) keeps restarting on this machine; database unaffected
- SEC-025 2-year retention is documented only; no purge job (D-066)
- DB-006, DB-010, DB-012 code is deferred to the tasks that write that data (D-040)
- I-001 .claude/settings.json has only the ask and deny rules; the PB-14 allow list is Ujjwal's to add (Q-007)

## Environment facts
- Tests: bun run test (Vitest). CI (.github/workflows/ci.yml) has not run yet: nothing pushed
- Repo: github.com/atiujjwal/atiujjwal (PUBLIC, also the GitHub profile repo; keep README.md and .github/workflows/*)
- Checked 2026-12-19: bun 1.4.0, Node 22.13, Git 2.40, Docker client 29.6; GitHub CLI not installed
- bun db:reset wipes and re-seeds the LOCAL database (needs PRISMA_USER_CONSENT_FOR_DANGEROUS_AI_ACTION when an AI agent runs it; needs SEED_OWNER_EMAIL and SEED_OWNER_PASSWORD in .env.local)
- Local DB: Docker + bunx supabase start (ports: API 54321, DB 54322, Studio 54323), then bun db:migrate
- .env.local is created by Ujjwal from .env.example (D-041)
- DB tests with the local env: bun --env-file=.env.local run test
- Run Prisma with "bun run prisma" inside packages/db; "bunx prisma" at the root fetches Prisma 8
