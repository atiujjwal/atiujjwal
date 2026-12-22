# Decisions (append-only)

D-001 .. D-018: see docs/spec/00-specification.md SPEC-01. D-019 .. D-024 are copied from PLAYBOOK PB-03.

| ID | Decision | Status |
| --- | --- | --- |
| D-019 | Built with Claude Code in `C:\Users\KIIT\Desktop\atiUjjwal`, pushed to `github.com/atiujjwal/atiujjwal` (this replaces `atiujjwal/platform` wherever the spec names the repo). | Decided |
| D-020 | Login is email + password, then a 6-digit OTP step. During development the OTP is static: the value of `DEV_STATIC_OTP` (default `123456`) is accepted for every user. It sits behind an `otp` adapter (`OTP_DRIVER=static`), so authenticator-app TOTP (SEC-002) plugs in later without touching screens. Production refuses to start with `OTP_DRIVER=static` unless `ALLOW_MOCK_IN_PRODUCTION=true`. | Decided |
| D-021 | Ujjwal’s own home page, introducing his services, is the first client site: `sites/atiujjwal`, served on `atiujjwal.in`, its content edited from his own Dashboard. The Platform records an internal client “atiujjwal (internal)” for it with no invoices. | Decided |
| D-022 | Local development uses Docker Desktop with Supabase local (`supabase start`) for PostgreSQL and Storage. No cloud database is needed until staging. | Decided |
| D-023 | Every mock channel (SMS, WhatsApp, email, AI, OTP notices) writes what it would have sent into the git-ignored folder `.mock-outbox/` at the repo root, and the Hub shows those files at `/system/outbox` outside production. Details in Mock services for development. | Proposed, until Q-002 is answered |
| D-024 | Platform-level outside services (Vercel API, GitHub API, DNS checks) also get `mock` drivers that simulate success and write to `.mock-outbox/provision.jsonl`, so P3 can be built and tested without real deploys. Real drivers run only when Ujjwal switches them on. | Proposed — see Open questions |

## D-025 2026-12-19: Branching and pushing
Context: Q-004. Decision: commit on main, git tag at each phase gate, ask before every push.
Decided by: Ujjwal (bootstrap session), chose "Main, ask before push".

## D-026 2026-12-19: Keep D-019 although the repo is public
Context: Q-003. github.com/atiujjwal/atiujjwal is public and holds the GitHub profile README.
Decision: use it; keep the existing README.md and workflows.
Decided by: Ujjwal (bootstrap session): "use this existing repo: https://github.com/atiujjwal/atiujjwal.git"

## Note: env variables added by PB-10
PB-10 adds OTP_DRIVER, DEV_STATIC_OTP, PROVISION_DRIVER and MOCK_OUTBOX_DIR to
docs/spec/05-environment-variables.md (to appear in .env.example at P0-04).

## D-027 2026-12-20: Platform-level services are mocked in development
Context: Q-001. Decision: D-024 is now Decided.
Decided by: Ujjwal: "yes"

## D-028 2026-12-20: Outbox location
Context: Q-002. Decision: D-023 is now Decided.
Decided by: Ujjwal: "yes"

## D-029 2026-12-20: Early home site
Context: Q-005. Decision: a simpler atiujjwal home site goes live right after P3 (scope: Q-008).
Decided by: Ujjwal: "yes"

## D-030 2026-12-20: Proposed tools are approved one at a time
Context: Q-006. Decision: each SPEC-20 proposed item is confirmed when a task first needs it.
Decided by: Ujjwal: "decide per task"

## D-031 2026-12-20: Scaffold stubs
Context: Q-009. Decision: stubs for packages/* and apps/platform only; sites/ and templates/ come in their own phases.
Decided by: Ujjwal (S-001): "Yes, build it"

## D-032 2026-12-20: TypeScript 6.0.3
Context: Q-010. typescript-eslint does not support TypeScript 7 yet.
Decided by: Ujjwal (S-001): "Yes, build it"

## D-033 2026-12-20: Tailwind 4
Context: Q-011. The shared preset is a CSS file; no tokens until P0-10.
Decided by: Ujjwal (S-001): "Yes, build it"

## D-034 2026-12-20: Vitest
Context: Q-012. Decision: Vitest, run with "bun run test" ("bun test" would start Bun's own runner).
Decided by: Ujjwal (S-001): "Yes, build it"

## D-035 2026-12-20: Names, formatting, CI
Context: Q-013. Packages are @platform/<name>; Prettier single quotes, semicolons, trailing commas, width 100; CI on pull requests and pushes to main.
Decided by: Ujjwal (S-001): "Yes, build it"

## New dependencies (P0-01, approved with the plan)
- turbo: monorepo task runner.
- typescript: the language compiler.
- eslint, @eslint/js, typescript-eslint: linting, including TypeScript rules.
- prettier, eslint-config-prettier: formatting, with lint rules that clash switched off.
- tailwindcss: styling, used by the shared preset.
- vitest: test runner.
- @types/node: Node 22 type definitions.

## D-036 2026-12-20: Prisma 6.19.3
Context: Q-014. Decision: The schema in 01 works as written. New dependencies: prisma and @prisma/client (ORM and migrations), supabase (local database CLI).
Decided by: Ujjwal (S-002): "Yes, build it"

## D-037 2026-12-20: Parent key columns
Context: Q-015. Decision: Add siteId to CampaignSend; add clientId to SubscriptionItem, CreditNote, PaymentAllocation, TicketMessage and InvoiceLine; each with RLS. Differs from 01.
Decided by: Ujjwal (S-002): "Yes, build it"

## D-038 2026-12-20: No RLS on login and system tables
Context: Q-016. Decision: role_permissions, sessions, auth_tokens, login_attempts, idempotency_records.
Decided by: Ujjwal (S-002): "Yes, build it"

## D-039 2026-12-20: Timestamps follow 01
Context: Q-017. Decision: createdAt/updatedAt exactly as the schema has them, not on every model.
Decided by: Ujjwal (S-002): "Yes, build it"

## D-040 2026-12-20: DB-006, DB-010, DB-012 scope
Context: Q-018. Decision: P0-02 adds only columns and indexes; encryption, Zod validation and the diff screen come with the tasks that write that data.
Decided by: Ujjwal (S-002): "Yes, build it"

## D-041 2026-12-20: app_user password
Context: Q-019. Decision: The migration creates app_user without a password; db:migrate sets it from APP_DB_PASSWORD. Ujjwal creates .env.local from .env.example.
Decided by: Ujjwal (S-002): "Yes, build it"

## D-042 2026-12-20: Database tests in CI
Context: Q-020. Decision: CI starts Postgres with pgvector, migrates, then tests.
Decided by: Ujjwal (S-002): "Yes, build it"

## D-043 2026-12-20: Platform message templates
Context: Q-022. Decision: Migration 0003 lets only staff contexts update or delete rows with siteId NULL. Differs from 01.
Decided by: Ujjwal (S-003): "Yes, build it"

## D-044 2026-12-20: System context
Context: Q-023. Decision: Build only the one-site system context of 01 section 9.
Decided by: Ujjwal (S-003): "Yes, build it"

## D-045 2026-12-20: Raw Prisma lint rule
Context: Q-024. Decision: Ban every import of @prisma/client outside packages/db; @platform/db re-exports types and enums.
Decided by: Ujjwal (S-003): "Yes, build it"

## D-046 2026-12-20: RLS test suite and SEC-010
Context: Q-025. Decision: Cover every table with RLS; rejected insert or permission denied counts as pass; owner connection removes test rows. SEC-010 is partly met until P0-08.
Decided by: Ujjwal (S-003): "Yes, build it"

## D-047 2026-12-20: app_is_staff() with an empty setting
Context: Q-027. Decision: Migration 0003 treats '' as not staff, so a query with no context returns zero rows. Differs from 01.
Decided by: Ujjwal (S-003): "Yes, fix it"

## D-048 2026-12-20: Next.js added in P0-04, health routes only
Context: Q-028. Decision: the recommended option.
Decided by: Ujjwal (S-004): "Yes, build it"

## D-049 2026-12-20: Real-service variables optional when APP_ENV=local
Context: Q-029. Decision: the recommended option.
Decided by: Ujjwal (S-004): "Yes, build it"

## D-050 2026-12-20: One root .env.example and .env.local
Context: Q-030. Decision: the recommended option.
Decided by: Ujjwal (S-004): "Yes, build it"

## D-051 2026-12-20: Upstash approved; "not_configured" until REDIS_URL is set
Context: Q-031. Decision: the recommended option.
Decided by: Ujjwal (S-004): "Yes, build it"

## D-052 2026-12-20: Migration 0004 function returns queue lag only
Context: Q-032. Decision: the recommended option.
Decided by: Ujjwal (S-004): "Yes, build it"

## D-053 2026-12-20: 503 only when the database is down
Context: Q-033. Decision: the recommended option.
Decided by: Ujjwal (S-004): "Yes, build it"

## D-054 2026-12-20: Own JSON logger
Context: Q-034. Decision: the recommended option.
Decided by: Ujjwal (S-004): "Yes, build it"

## New dependencies (P0-04, approved with the plan)
- next, react, react-dom: the Platform app framework.
- zod: validation of environment variables.

## D-055 2026-12-20: Message log, credits and mock:status move to P4
Context: Q-036. Decision: P0-05 adapters only send and write the outbox. message_logs rows, credit use, delivery
updates (ADP-002, ADP-003, ADP-005) and mock:status (MOCK-004) are built with the P4 messaging task.
Decided by: Ujjwal (S-005): "Yes, build it"

## D-056 2026-12-20: OTP and AI shapes; provisioning adapter moves to P3
Context: Q-037. Decision: otp start({ userId, email }) and verify({ userId, code }); AI chat() and chatStream(),
usage counted in words. The provision adapter is built in P3.
Decided by: Ujjwal (S-005): "Yes, build it"

## D-057 2026-12-20: Mock values
Context: Q-038. Decision: 1536-number hash embeddings; captcha passes every token; unset MOCK_* use the PB-10
values; 5 MB rotation to name.1.jsonl, name.2.jsonl; email file names cleaned, subject cut at 60; ZeptoMail not
built, choosing it stops the app.
Decided by: Ujjwal (S-005): "Yes, build it"

## D-058 2026-12-20: Host routing
Context: Q-040. Decision: src/proxy.ts; pages in internal folders (hub)/hub and (dashboard)/dashboard; hosts from
HUB_URL, APP_URL, API_URL; other hosts 404; the health routes answer on every host.
Decided by: Ujjwal (S-006): "Yes, build it"

## D-059 2026-12-20: API host placeholder
Context: Q-041. Decision: GET / returns {"service":"atiujjwal API"}; other paths return 404 in the API-001 shape.
Decided by: Ujjwal (S-006): "Yes, build it"

## D-060 2026-12-20: Shell page text
Context: Q-042. Decision: "Hub", "Dashboard", "Page not found", "Something went wrong" / "Try again",
"You don't have access" / "Ask the Owner" or "Ask your admin".
Decided by: Ujjwal (S-006): "Yes, build it"

## D-061 2026-12-20: Unstyled shell, experimental authInterrupts
Context: Q-043. Decision: no Tailwind or shadcn/ui until P0-10; the 403 pages use forbidden().
Decided by: Ujjwal (S-006): "Yes, build it"

## D-062 2026-12-20: Authentication choices
Context: Q-045. Decision: static OTP step for every user, no TOTP or recovery codes yet; breached-password mock with a
fixed list; own strength meter; lockout counted in login_attempts including wrong OTP codes, IP from
x-forwarded-for; new device = unseen user agent, no alert on first login; the five email subjects of Q-045; audit rows
through a helper P0-09 extends; an auth context (is_staff) used only by the auth module; hub.* signs in staff, app.*
clients; idle timeout only; passwords 10-128; change email included; invitation service and accept page only.
Decided by: Ujjwal (S-007): "Yes, build it"

## D-063 2026-12-20: New dependencies for P0-07
@node-rs/argon2 (Argon2id, SEC-001, prebuilt for Windows and Vercel); react-hook-form (forms, decided stack).
Decided by: Ujjwal (S-007): "Yes, build it"

## D-064 2026-12-21: Permission system choices
Context: Q-048..Q-052. Decision: permission keys as listed in Q-048 (SPEC-04 matrices row by row, stored in
role_permissions, seeded by `bun db:seed` which holds role permissions only until P0-11); T-P0-09 uses a test-only
action on the real requirePermission(); View as client is a read-only 60-minute context plus banner with no start
flow until P1; RBAC-002/003/006 are server functions and tests, no screens, CODEOWNERS later.
Decided by: Ujjwal (S-008): "Yes, build it"

## D-065 2026-12-21: Ownership transfer
Context: Q-053. Decision: the new owner becomes CLIENT_OWNER on every site of the client (added where missing), the
former owner becomes CLIENT_ADMIN on each site; at most one owner per client, checked in code (no constraint).
Decided by: Ujjwal (S-008): "Yes, option a"

## D-066 2026-12-21: Audit service
Context: Q-026, Q-055. Decision: (a) apps/platform/src/lib/audit/registry.ts lists every server action and the audit
actions it writes; tests/audit-registry.test.ts scans src and fails on an unlisted server action, an unlisted audit
action, a listed action never written, or a direct auditLog write; (b) audit() writes through the SECURITY DEFINER
function insert_audit_log() (migration 0005; 0003 and 0004 were taken), which lets a client context insert only rows
of its own client with actor type CLIENT_USER and gives no read access; (c) the 2-year retention (SEC-025) is
documented only, no purge job (it needs the jobs runner and a delete grant); (d) audit.ts moved to lib/audit/.
No new dependencies.
Decided by: Ujjwal (S-009): "Yes, all recommended"

## D-067 2026-12-21: P0-10 design system choices
Context: P0-10 plan, 8 confirm points. Decision: Geist + Geist Mono (next/font); neutral greys with one indigo accent
and the DS-004 status colours; client logo/colour read from site settings if present, else platform accent and site
name; sidebar = the 14 Hub screens rows, unbuilt items open a "coming soon" empty state; Dashboard nav = screens
4.1-4.16, same rule; global search is a placeholder that opens the palette; Q-048..Q-053 moved to Answered at /done.
New dependencies (ui-app): react, react-dom (peer for components), class-variance-authority, clsx, tailwind-merge
(shadcn class helpers), lucide-react (icons), cmdk (command palette), sonner (toasts), next-themes (light/dark),
@radix-ui/react-dialog, -tabs, -select, -slot, -dropdown-menu (shadcn primitives). apps/platform: tailwindcss 4.3.5
and @tailwindcss/turbopack (the Next.js 16 docs' Tailwind loader). lucide-react also in apps/platform (the shells import icons). @types/node (dev, ui-app tests read the CSS). framer-motion not added.
Decided by: Ujjwal (S-010): "Yes, use proposals"

## D-068 2026-12-21: P0-11 seed
Context: P0-11 plan, Q-057 (8 points). Decision: seed values as proposed in Q-057 (SPEC-18 prices in paise, yearly add-on = 10 x monthly, 7 presets with empty schema and seedContent, 5 dummy business settings plus invoice.gstEnabled=false, series WS/CN/RC for the current financial year, 5 platform templates, Owner named "Ujjwal", 3 demo clients); demo data only when SEED_DEMO_DATA=true; seed adds what is missing and changes nothing that exists. Added `bun db:reset` (local databases only; wipes, migrates, seeds). New dependency: @node-rs/argon2 2.2.2 in packages/db (same version as apps/platform; the seed hashes the Owner password with Argon2id).
Decided by: Ujjwal (S-011): "Approve all"

## D-069 2026-12-21: P0-12 outbox viewer
Context: P0-12 plan, six open points. Decision: any signed-in staff user may open /system/outbox (no new permission); Clear writes an audit row (mock_outbox.clear); a "Mock outbox" sidebar link shown outside production; page hidden when APP_ENV=production only; no cap on lines per tab; email iframe fully sandboxed (no scripts).
Decided by: Ujjwal (S-012): "Yes, use defaults"

## D-070 2026-12-21: P0 gate, MFA and TOTP
Context: P0-13 gate; spec P0 gate says "staff log in with MFA", Q-046. Decision: the static OTP step (D-020) passes the P0 gate; authenticator TOTP and recovery codes are added in P6 Hardening. CI green is not verifiable until the first push.
Decided by: Ujjwal (S-013): "Yes, proceed" to the proposed answers

## D-071 2026-12-21: P1-01 clients list and Client 360
Context: P1-01 plan, 7 confirm points (Q-059). Decision: new permission clients.view (Owner, Admin, Support, Accounts; not Developer) read-only on the client screens, edit needs clients.manage; client creation is the createClient lib function until the P1-08 wizard; GST state list is the standard codes 01-24, 26-38, 97, 99; plan, MRR, outstanding and credits columns show "-" until their tasks; only the status filter is built; owner contact = PRIMARY contact; no delete-client button yet; audit actions client.create, client.update, contact.create, contact.update, contact.delete. No new dependencies. Existing databases need `bun db:seed` to receive clients.view.
Decided by: Ujjwal (S-014): "Yes, use suggestions"

## D-072 2026-12-22: P1-02 plans, add-ons, credit packs, credit weights
Context: P1-02 plan, 7 confirm points (Q-060). Decision: screen /plans is guarded by platform.settings (Owner, Admin; the plan catalogue row of SPEC-04), no new permission; editing a plan with changed price, feature or limit fields writes a new PlanVersion, a name or status change alone updates the Plan only; no create-plan flow; industry presets tab and "Move subscribers to latest version" are left out until their data exists; add-ons and credit packs are created and edited, switched inactive instead of deleted; credit weights allow 0; audit actions plan.update, plan_version.create, add_on.create, add_on.update, credit_pack.create, credit_pack.update, credit_weight.update. packages/db/tests/seed.test.ts now checks seeded add-ons as a subset and ignores the SMS weight, because the catalogue tests change those tables while files run in parallel. No new dependencies.
Decided by: Ujjwal (S-015): "Yes, go ahead"
