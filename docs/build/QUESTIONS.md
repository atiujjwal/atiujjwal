# Questions for Ujjwal

## Open
### Q-060 [NON-BLOCKING] Choices made in P1-02 that the spec does not state
(a) /plans uses platform.settings (Owner, Admin only); Accounts and Support cannot open it. (b) No "new plan" button: PLN-001 does not say plans can be created. (c) Feature flags are a fixed list of 6 (blog, newsletter, bookings, messaging, chatbot, footerCreditRemovable) and limits the 6 of PLN-001; a blank limit is left unset; keys already stored under other names are kept. (d) Credit weights have no "changed by" column, so it is read from the audit log; rows changed by a deleted user show "Unknown". (e) Version history shows month, year, credits and date only. (f) Add-on and pack prices are the SPEC-18 proposed values until you change them in the Hub. Keep or change?

### Q-059 [NON-BLOCKING] Choices made in P1-01 that the spec does not state
(a) New permission clients.view (D-071) (read the client list and 360) for Owner, Admin, Support and Accounts; Developer has none (RBAC-006: a Developer cannot see other clients). (b) Client creation in P1-01 is a server action only; the screen is the P1-08 wizard, and "New client" opens /clients/new which stays "coming soon". (c) GST state list is the standard GST state and UT codes (01-24, 26-38, plus 97 other territory and 99 centre jurisdiction; 25 was merged into 26): please check it. (d) Plan, MRR, outstanding, credits and sites columns show "-" until their tasks. (e) Only the status filter is built; "plan", "has overdue" and "has suspended site" come with their data. (f) Owner contact in the header and list = the PRIMARY contact. (g) No delete-client button yet (clients.delete is Owner only). (h) Overview shows the details and contacts; money, renewal, sites, credits, tickets and activity cards wait for their tasks. Keep or change?

### Q-058 [NON-BLOCKING] Choices made in P0-11 that the spec does not state
(a) Site.revalidateSecretEnc is the text "seed-placeholder" until the DB-006 encryption helper exists; the site API key is random and only its hash is stored. (b) Internal site atiujjwal uses preset "services". (c) Demo content is a home page and 3 collection entries with placeholder shapes until P2. (d) Message template wording is my draft (packages/db/src/seed/settings.ts). (e) Demo clients have no client users. (f) Demo invoices carry no GST (invoice.gstEnabled=false) and no SAC code. (g) Credit ledger balanceAfter is the included-bucket balance. Keep or change?

### Q-056 [NON-BLOCKING] Choices made in P0-10 that the spec does not state
(a) Dashboard links have no site slug (/enquiries, not /[site]/enquiries): site routing is not built; the site switcher
shows only with 2 or more sites and gets an empty list until then. (b) No logo or brand colour is stored yet, so the
Dashboard header shows the product name; the Brand props (name, logo, colour) are ready for site settings. (c) Header
"Help" links to /support and the bottom bar holds Overview, Enquiries, Bookings, Chatbot (02 section 4 says "Chat"). (d) Hub
below 768 px uses a menu sheet instead of the sidebar. (e) Data table, date picker and saved views (DS-003) are not
built; they come with the first screen that needs them. (f) next-themes 0.4.6 logs a dev-only React 19 "script tag"
warning. (g) Theme choice is kept per browser by next-themes. Keep or change?

### Q-054 [NON-BLOCKING] Choices made in P0-08 that the spec does not state
(a) A client permission is always checked against one site, with the user's role on that site; no site, no access.
(b) A scoped Developer must name an assigned site for every permission, and sees no client row or billing.
(c) View as client allows read keys only: enquiries.read, bookings.read, chatbot.read, chatbot.transcripts,
activity.read; no billing.view, even for staff who can see billing. (d) A viewing window longer than 60 minutes is
ignored. (e) The banner reads "Viewing as <client> (read-only). Signed in as <staff>." (f) A "Yes" cell holds both the
manage and the read key. (g) db:seed only adds missing role permissions and removes none, one audit row per row
added. (h) The audit helper takes an optional impersonatedBy. Keep or change?

### Q-047 [NON-BLOCKING] Choices made in P0-07 that the spec and D-062 do not state
(a) The email-change link lasts 30 minutes and opens /account/email/[token], with a Confirm button. (b) A login
waiting for its code expires with the normal idle timeout (12 hours Hub, 7 days Dashboard). (c) Changing the
password asks for the current one and leaves other sessions signed in. (d) Session activity times and login_attempts
rows get no audit row. (e) /forgot has no rate limit of its own. (f) Screen labels, button and error texts are plain
wording in apps/platform/src/app/_auth and src/lib/schemas/auth.ts. (g) Auth actions check the session, not a
permission (requirePermission is P0-08). Keep or change?

### Q-046 [ANSWERED, D-070] Which phase adds authenticator-app TOTP and recovery codes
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

### Q-026 [ANSWERED, D-066] Audit rows from client actions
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
### Q-057 [ANSWERED, D-068] Seed values the spec does not state
All below are my proposals, not decided. Reply "approve all" or change any line.
1. Demo data scope: the tables for enquiries, bookings, invoices, payments, credit ledger and content entries already
   exist in the schema, so seed them fully as ENV-002 and 01 section 11 say (20 enquiries, 10 bookings, 1 issued invoice,
   1 part payment, some credit usage, content per client). Invoice numbers come from the series. All marked as demo.
2. Prices: SPEC-18 numbers as written, in paise. Add-ons: chatbot 1,499, bookings 799, newsletter 499, messaging 499,
   storage10 299 (per month; yearly = 10 x monthly, "2 months free" like plans), extra-site = 60% of plan price is a
   billing rule, not a seeded add-on row. No priority-support add-on (no price in spec). Setup fee on plan versions 0.
   graceDays 15 (schema default). creditRollover false, purchasedCreditsExpireDays null. supportLevel BASIC/GROWTH/PRO.
   Limits per SPEC-18 table: users 3/5/10, storageGb 2/10/25, monthlyEmails 0/5000/20000; sites, forms, collections
   left out of limits because the spec gives no numbers (schema comment is only an example).
3. Presets: seed key, name, addOnHints from the SPEC-06 table; schema = {} and seedContent = {} until P2 defines the
   ContentSchema format. Keys: construction, travel, clinic, school, hotel, services, generic.
4. Settings keys (all isDummy true, value "DUMMY..." per INV-007): business.legalName "DUMMY BUSINESS NAME",
   business.gstin "DUMMY-GSTIN-0000", business.address "DUMMY ADDRESS", business.bankAccount "DUMMY",
   business.upi "DUMMY". Also invoice.gstEnabled=false (not dummy). No drivers.* rows: drivers come from env.
5. Invoice series FY 2026-27: INVOICE "WS/26-27/", CREDIT_NOTE "CN/26-27/", RECEIPT "RC/26-27/", nextNumber 1.
6. Message templates (platform default, siteId null): otp (sms, whatsapp-less), invite (email), password_reset (email),
   enquiry_alert (email), invoice_email (email). Short plain English bodies with {{variables}}; I will list the exact
   text in the plan for you to read.
7. Owner user: display name "Ujjwal", no phone (null). Email and password only from SEED_OWNER_EMAIL / _PASSWORD;
   seed stops with a clear message if either is missing.
8. Demo clients: obviously fake names "Demo Construction Co", "Demo Travels", "Demo Clinic"; GSTIN null; cities and
   state code: Lucknow 09, Jaipur 08, Pune 27; addresses "DEMO ADDRESS". Internal client "atiujjwal (internal)":
   legalName and brandName both that name, address "DUMMY ADDRESS", state 09.

### Q-048 [ANSWERED, D-064] Permission keys and how non-Yes cells are stored
SPEC-04 "Platform roles (Hub)" / "Client roles (Dashboard)" give the matrices; RBAC-005 says "role + permission
keys" but names none (only T-P0-09 names `users.manage`). Proposed keys:
Staff: staff.manage, platform.settings, clients.manage, sites.deploy, schemas.edit, clients.view_as,
clients.view_as_edit, billing.manage, tickets.manage, tickets.read, audit.read, audit.read_own, clients.delete.
Client: users.manage, site.settings, content.edit, enquiries.manage, enquiries.read, bookings.manage, bookings.read,
chatbot.settings, chatbot.knowledge, chatbot.transcripts, chatbot.read, messaging.settings, newsletter.send,
billing.view, tickets.manage, activity.read.
"Not owners" (Client admin) is a rule in code on top of users.manage. Chatbot "Read" (Viewer) is read of knowledge,
settings and transcripts.
Options: (a) use these; (b) Ujjwal edits the list. Recommendation: (a), it follows the matrices row by row.

### Q-049 [ANSWERED, D-064] Where the RolePermission seed runs
P0.md P0-08: "RolePermission seed from the role matrices". No db:seed exists yet (P0-11).
Options: (a) add `bun db:seed` now, seeding role_permissions only, extended by P0-11; (b) seed function only, the
command comes in P0-11. Recommendation: (a), the local app can then check permissions.

### Q-050 [ANSWERED, D-064] Which server action T-P0-09 calls
06, T-P0-09: "Editor calls a server action that needs `users.manage` | 403; audit row not written; no data changed".
No user management action exists yet. Options: (a) a test-only action built on the real permission wrapper;
(b) a real "invite client user" action now. Recommendation: (a), (b) is a feature outside this task.

### Q-051 [ANSWERED, D-064] How much of "View-as-client session skeleton with banner"
RBAC-004: "time-limited (60 minutes), show a visible banner". The Hub has no client page to start it from, and hub.*
and app.* keep separate cookies. Options: (a) session context (60 minutes, read-only), audit fields and the banner,
tested, with no way to start it until the P1 client page; (b) also a start flow now, with a one-time link from hub.* to
app.*. Recommendation: (a). Editing while viewing comes with the start flow.

### Q-052 [ANSWERED, D-064] RBAC-002, 003, 006 without screens
Options: (a) server functions and tests only (sites a user may switch to, ownership transfer, developer site scope);
screens later; CODEOWNERS part of RBAC-006 when GitHub access is set up; (b) add screens or CODEOWNERS now.
Recommendation: (a), no screen is listed for this task.

### Q-053 [ANSWERED, D-065] What ownership transfer does to roles
RBAC-003: "each client has exactly one Client owner. Ownership can be transferred only by the current owner or by Hub
Owner/Admin." Roles live per site (SiteMembership), and the spec does not say what the former owner becomes, or
what the new owner gets on sites they are not yet a member of. Not built; RBAC-003 is not met until answered.
Options: (a) new owner becomes CLIENT_OWNER on every site of the client (added where missing), former owner becomes
CLIENT_ADMIN on each site they were owner of; (b) former owner is removed from the client's sites; (c) other.
Recommendation: (a), nobody loses access and there is still exactly one owner. Needs a unique rule too: at most one
CLIENT_OWNER user per client (checked in code; a database constraint would be a migration, so ask first).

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

### Q-055 [ANSWERED, D-066] Action registry, client audit writes, retention
The spec says only "lint/test checks the action registry" (T-P0-10) and gives no registry format.
(a) Registry: a typed list in apps/platform/src/lib/audit/registry.ts, one entry per mutating server action
(action key like "user.password_change", entityType). A test scans server-action files and fails if an
exported action is missing from the registry or never calls audit(). Recommendation: yes.
(b) Q-026: audit_logs RLS is staff only, so client actions cannot insert. Options: (1) a SECURITY DEFINER
function insert_audit_log() that app_user may call, new migration 0003; (2) widen the INSERT policy to clients
for their own client_id. Recommendation: (1), so clients still cannot read or forge other rows.
(c) SEC-025 "kept 2 years": enforce now (purge job) or only document? Recommendation: document; the purge job
needs the jobs runner (later phase) and a delete grant that conflicts with append-only.
(d) Move audit.ts from lib/auth/ to lib/audit/ and keep the same audit() signature? Recommendation: yes.
