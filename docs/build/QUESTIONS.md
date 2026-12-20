# Questions for Ujjwal

## Open
### Q-047 [NON-BLOCKING] Choices made in P0-07 that the spec and D-062 do not state
(a) The email-change link lasts 30 minutes and opens /account/email/[token], with a Confirm button. (b) A login
waiting for its code expires with the normal idle timeout (12 hours Hub, 7 days Dashboard). (c) Changing the
password asks for the current one and leaves other sessions signed in. (d) Session activity times and login_attempts
rows get no audit row. (e) /forgot has no rate limit of its own. (f) Screen labels, button and error texts are plain
wording in apps/platform/src/app/_auth and src/lib/schemas/auth.ts. (g) Auth actions check the session, not a
permission (requirePermission is P0-08). Keep or change?

### Q-046 [NON-BLOCKING, needed by the P0 gate] Which phase adds authenticator-app TOTP and recovery codes
SEC-002 stays partly met after P0-07 (D-062). Spec P0 gate says "staff log in to the Hub with MFA"; the static OTP
step is what passes it today.

### Q-007 [NON-BLOCKING] Allow list in .claude/settings.json
PB-14 pre-approves commands (bun run, bun test, git add, git commit and others). Claude does not widen its own
permissions, so only the ask and deny rules were written. Paste the "allow" list from PLAYBOOK PB-14 yourself
if you want fewer prompts.
Ujjwal 2026-12-20: "yes", wants the allow list. Stays open until Ujjwal has pasted it.


### Q-008 [NON-BLOCKING, needed by the P3 gate] What the early home site contains
Q-005 was answered yes: a simpler atiujjwal home site goes live right after P3. Which pages and features
should it have, before the P5 add-ons (enquiry form, chatbot) exist?

### Q-021 [NON-BLOCKING, needed before staging] Supabase Data API can reach tables without RLS
Local Supabase has its Data API on by default (supabase/config.jsonc "api"), and its "anon" role can select from
"sessions" (checked 2026-12-20). The tables without RLS (D-038) would be exposed the same way on a hosted
project. The spec uses Supabase "as plain Postgres" (SPEC-16). Options: (a) switch the Data API off, locally and
on staging/production; (b) add a migration revoking anon and authenticated from all tables; (c) both.
Recommendation: (c).

### Q-026 [NON-BLOCKING, needed by P0-09] Audit rows from client actions
audit_logs is staff only, including inserts, so a client context cannot write the AuditLog row that every
create, update and delete needs.

### Q-035 [NON-BLOCKING] Choices made in P0-04 that the spec does not state
(a) DIRECT_URL is required only when APP_ENV=local (05 says required, but also "not set in the runtime env of
production functions if avoidable"). (b) Each deep health check times out after 3 seconds. (c) .env.example uses
PLATFORM_ROOT_DOMAIN=localhost and SITES_STAGING_DOMAIN=sites.atiujjwal.in for local use. Keep or change?

### Q-039 [NON-BLOCKING] Choices made in P0-05 that the spec does not state
(a) WhatsApp sendText takes { to, text }. (b) The email mock always reports "delivered" (there is no
MOCK_EMAIL_STATUS). (c) MOCK_AI_LATENCY_MS is one delay before the reply, not one per word. (d) openai, gemini and
turnstile stop the app like zeptomail, as none is built. (e) The OTP outbox line holds the user and email, not the
code. (f) The recipient in an email file name is cut at 60 characters, like the subject. Keep or change?

### Q-044 [NON-BLOCKING] apps/platform/AGENTS.md from "next dev"
Next.js 16.5 writes this file (notes for AI coding agents) each time the dev server starts. It was left uncommitted.
Options: (a) commit it; (b) add it to .gitignore; (c) set "agentRules: false" in next.config.ts.
Recommendation: (c).

## Answered
- Q-003 2026-12-19 Repo state: the local folder was empty; the GitHub repo is the public profile repo.
  Answer: "use this existing repo: https://github.com/atiujjwal/atiujjwal.git" (D-026)
- Q-004 2026-12-19 Branching: "Main, ask before push" (D-025)
- Q-001 2026-12-20 Provisioning mocks: "yes" (D-027)
- Q-002 2026-12-20 Outbox location: "yes" (D-028)
- Q-005 2026-12-20 Simpler home site right after P3: "yes" (D-029; scope is Q-008)
- Q-006 2026-12-20 Proposed tools: "decide per task" (D-030)
- Q-009 2026-12-20 Stubs: packages/* and apps/platform only: "Yes, build it" (D-031)
- Q-010 2026-12-20 TypeScript 6.0.3: "Yes, build it" (D-032)
- Q-011 2026-12-20 Tailwind 4 with a CSS preset: "Yes, build it" (D-033)
- Q-012 2026-12-20 Vitest, "bun run test": "Yes, build it" (D-034)
- Q-013 2026-12-20 Names, formatting, CI triggers: "Yes, build it" (D-035)
- Q-014 2026-12-20 Prisma 6.19.3: "Yes, build it" (D-036)
- Q-015 2026-12-20 Parent key columns: "Yes, build it" (D-037)
- Q-016 2026-12-20 No RLS on login and system tables: "Yes, build it" (D-038)
- Q-017 2026-12-20 Timestamps follow 01: "Yes, build it" (D-039)
- Q-018 2026-12-20 DB-006, DB-010, DB-012 scope: "Yes, build it" (D-040)
- Q-019 2026-12-20 app_user password: "Yes, build it" (D-041)
- Q-020 2026-12-20 Database tests in CI: "Yes, build it" (D-042)
- Q-022 2026-12-20 Platform templates: "Yes, build it" (D-043)
- Q-023 2026-12-20 System context: "Yes, build it" (D-044)
- Q-024 2026-12-20 Lint rule: "Yes, build it" (D-045)
- Q-025 2026-12-20 RLS tests: "Yes, build it" (D-046)
- Q-027 2026-12-20 app_is_staff() empty setting: "Yes, fix it" (D-047)
- Q-028 2026-12-20 Next.js added in P0-04, health routes only: "Yes, build it" (D-048)
- Q-029 2026-12-20 Real-service variables optional when APP_ENV=local: "Yes, build it" (D-049)
- Q-030 2026-12-20 One root .env.example and .env.local: "Yes, build it" (D-050)
- Q-031 2026-12-20 Upstash approved; "not_configured" until REDIS_URL is set: "Yes, build it" (D-051)
- Q-032 2026-12-20 Migration 0004 function returns queue lag only: "Yes, build it" (D-052)
- Q-033 2026-12-20 503 only when the database is down: "Yes, build it" (D-053)
- Q-034 2026-12-20 Own JSON logger: "Yes, build it" (D-054)
- Q-036 2026-12-20 Message log, credits and mock:status move to P4: "Yes, build it" (D-055)
- Q-037 2026-12-20 OTP and AI shapes; provisioning adapter moves to P3: "Yes, build it" (D-056)
- Q-038 2026-12-20 Mock values: "Yes, build it" (D-057)
- Q-040 2026-12-20 proxy.ts, internal hub/dashboard folders, unknown hosts 404: "Yes, build it" (D-058)
- Q-041 2026-12-20 API host answers JSON: "Yes, build it" (D-059)
- Q-042 2026-12-20 Page text: "Yes, build it" (D-060)
- Q-043 2026-12-20 Unstyled pages, authInterrupts for 403: "Yes, build it" (D-061)
- Q-045 2026-12-20 P0-07 authentication points 1-13, recommendations: "Yes, build it" (D-062, D-063)
