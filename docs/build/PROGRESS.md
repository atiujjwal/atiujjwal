# Progress

Updated: 2026-12-21 by session S-012

## Now
- Phase: P0 Foundation (docs/build/phases/P0.md)
- Current task: none; next task P0-13 Gate (session S-013)
- State: P0-12 done (/system/outbox, Mock badges, Clear with audit); not yet seen in a browser; T-P0-12 manual check pending with Ujjwal
- Next step: /next
- Blocked by: none (open, non-blocking: Q-058, Q-056, Q-054, Q-007, Q-008, Q-021, Q-026, Q-035, Q-039, Q-044, Q-046, Q-047)

## Phase status
| Phase | Status | Tasks done |
| --- | --- | --- |
| P0 Foundation | In progress | 12/13 |

## Known issues (open)
- P0-12 manual check for Ujjwal: sign in at hub.localhost:3000, log in once, open Mock outbox in the sidebar; check 360/1280 px, tabs, search, email preview, Clear
- I-005 (seen again in S-011: a full run failed, the rerun passed) packages/db/tests/rls.test.ts fixture sometimes hits the 5 s Prisma transaction timeout under load (about 1 full run in 2); a rerun passes
- T-P0-12 [manual] still for Ujjwal: shells at 360/768/1280 px, light and dark, keyboard focus; the Owner is now seeded from SEED_OWNER_* in .env.local, so sign in at hub.localhost:3000 (static OTP)
- View as client has no start flow (P1 client page); a staff session cannot reach app.* yet, so the banner is untested in the browser (D-064)
- RBAC-006 CODEOWNERS part waits for GitHub access (D-064)
- SEC-002 partly met: static OTP step, no authenticator TOTP or recovery codes yet (D-062, Q-046)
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
