# Acceptance tests

A phase is finished only when every test for it passes. Tests marked **[auto]** must exist as automated tests (Vitest for unit/integration against a real Postgres with RLS on, Playwright for end-to-end) and run in CI on every pull request; **[manual]** tests are run by hand on staging and ticked here with the date. Test IDs are referenced in pull requests.

## Test setup

- Integration tests use `TEST_DATABASE_URL`, run migrations including RLS SQL, connect as `app_user`, and reset with a transaction rollback per test.
- End-to-end tests run against `bun dev` with seeded demo data and all drivers on `mock`.
- Fixtures: `owner@test`, `admin@test`, `dev-scoped@test` (scoped to site A), `support@test`, `accounts@test`; client A (sites A1, A2) and client B (site B1), each with owner, editor and front-desk users.

## P0 Foundation

| ID | Scenario | Expected |
| --- | --- | --- |
| T-P0-01 [auto] | Platform app starts with a required env variable missing | Process exits with a message naming the variable (ENV-001) |
| T-P0-02 [auto] | Staff logs in with correct password, no MFA set | Forced to MFA setup before any Hub page loads (SEC-002) |
| T-P0-03 [auto] | 5 wrong passwords for one account | 6th attempt locked for 15 minutes; lockout email sent (SEC-004) |
| T-P0-04 [auto] | Login with unknown email vs wrong password | Same error text and similar response time |
| T-P0-05 [auto] | Password reset token used twice, or after 30 minutes | Rejected; other sessions revoked after a successful reset |
| T-P0-06 [auto] | Invitation accepted after 48 hours | Rejected with "ask for a new invitation" |
| T-P0-07 [auto] | RLS suite: as client A context, select/insert/update/delete on every tenant table targeting client B rows | Zero rows returned or affected for each table (SEC-011) |
| T-P0-08 [auto] | Query a tenant table without `withTenant` | Lint fails; at runtime zero rows (no context set) |
| T-P0-09 [auto] | Editor calls a server action that needs `users.manage` | 403; audit row not written; no data changed (RBAC-001) |
| T-P0-10 [auto] | Every create/update/delete action in the code base | Writes an AuditLog row with before/after (lint/test checks the action registry) |
| T-P0-11 [auto] | `UPDATE audit_logs` as app_user | Permission denied |
| T-P0-12 [manual] | Hub and Dashboard shells at 360, 768, 1280 px, light and dark | No overflow, sidebar and command palette work, keyboard focus visible |
| T-P0-13 [auto] | `/api/health` and `/api/health/deep` | 200 with component statuses; deep returns 503 when the DB is down |

## P1 Hub core

| ID | Scenario | Expected |
| --- | --- | --- |
| T-P1-01 [auto] | Create client with GSTIN whose state digits don't match the chosen state | Validation error on GSTIN |
| T-P1-02 [auto] | Issue invoice for a client in the same state as the business (GST on, 18%) on ₹10,000 | CGST ₹900 + SGST ₹900, total ₹11,800, amount in words correct |
| T-P1-03 [auto] | Same for a client in another state | IGST ₹1,800 |
| T-P1-04 [auto] | GST registration off | No tax lines, document titled "Invoice" (INV-008) |
| T-P1-05 [auto] | 20 invoices issued concurrently | Numbers consecutive, no gaps or duplicates, all at most 16 characters |
| T-P1-06 [auto] | Edit an issued invoice | Refused; credit note flow offered (INV-004) |
| T-P1-07 [auto] | Business settings still dummy, issue and send invoice | PDF has DUMMY watermark and red strip, subject has [DUMMY], send blocked without the Owner's test tick (INV-007) |
| T-P1-08 [auto] | Record ₹10,620 payment + ₹1,180 TDS against an ₹11,800 invoice | Invoice PAID; receipt PDF created and emailed (PAY-003) |
| T-P1-09 [auto] | One payment allocated across 3 invoices with ₹500 left over | 3 invoices updated; ₹500 advance shown on client |
| T-P1-10 [auto] | Reverse a payment | Invoice re-opens; reversal audited; payment row kept (PAY-005) |
| T-P1-11 [auto] | Renewal job on a monthly subscription 7 days before renewal | One renewal invoice issued; running the job again creates none |
| T-P1-12 [auto] | Invoice unpaid past due + 15 grace days | Subscription SUSPENDED; linked sites SUSPENDED; client notified |
| T-P1-13 [auto] | Billing hold set until a future date | No suspension until the hold date |
| T-P1-14 [auto] | Payment recorded for a suspended client | Sites restored within 60 seconds (SUB-004) |
| T-P1-15 [auto] | Upgrade mid-cycle (₹1,499 to ₹2,999 plan, 15 of 30 days left) | Prorated invoice for ₹750 before tax; features on immediately |
| T-P1-16 [auto] | Downgrade when usage exceeds new limits | Warning listing the excess; change scheduled for renewal |
| T-P1-17 [auto] | 50 parallel credit consumptions on a wallet holding 30 credits | Exactly 30 succeed; ledger sums to zero balance; no negative balance (CRD-004) |
| T-P1-18 [auto] | Same message ID consumed twice (retry) | Charged once |
| T-P1-19 [auto] | New billing cycle with 120 unused included credits, rollover off | 120 expired, plan's included credits granted, both in ledger |
| T-P1-20 [manual] | Reminder emails on day −7, 0, +3, +7, +14 | Received with correct amounts and links |

## P2 Content

| ID | Scenario | Expected |
| --- | --- | --- |
| T-P2-01 [auto] | Publish the Acme Builders example schema from the Content schema format tab | Accepted; Dashboard shows Home, About, Contact, Services, Projects, Equipment, Testimonials, FAQs |
| T-P2-02 [auto] | Schema with duplicate keys, reserved key, reference to a missing collection, 3-level repeater | Each rejected with a precise message (SCH-001, SCH-004, SCH-005) |
| T-P2-03 [auto] | Change type of a field with data from text to number | Rejected; text to textarea allowed with Convert (SCH-006) |
| T-P2-04 [auto] | Remove a field with data, then restore it | Data still present after restore (CMS-004) |
| T-P2-05 [auto] | Save draft with missing required fields; then publish | Draft saves; publish lists missing fields (SCH-002) |
| T-P2-06 [auto] | Publish an image without alt text | Blocked (SCH-003) |
| T-P2-07 [auto] | Publish 25 times | Only the latest 20 versions kept; restore of version 5 creates a draft with its data |
| T-P2-08 [auto] | Two users open the same entry | Second is read-only with the first user's name; lock released after 10 minutes idle (CMS-008) |
| T-P2-09 [auto] | Content API for site A called with site B's key | 401; no data leaked |
| T-P2-10 [auto] | Content API: collection filter on a non-filterable field | 422 VALIDATION |
| T-P2-11 [auto] | Draft content requested without a valid preview token | Only published content returned |
| T-P2-12 [auto] | `platform types pull` then `tsc` on the starter | Compiles; changing a schema field without re-pulling fails CI (SDK-006) |
| T-P2-13 [auto] | Upload a 12 MB image, an .exe, an SVG with a script tag | Rejected, rejected, accepted with the script removed (MED-001, SEC-021) |
| T-P2-14 [auto] | Upload a photo with GPS EXIF | Stored copy has no GPS data (MED-002) |
| T-P2-15 [auto] | Delete media used by a published entry | Blocked with "used in" list |
| T-P2-16 [auto] | Storage at 100% of plan | Upload refused with upgrade message (MED-004) |
| T-P2-17 [auto] | Rich text with `<script>`, `onerror=`, `javascript:` link | All stripped on save and render |
| T-P2-18 [manual] | Starter site renders every page from the API with seed data | No missing data, no console errors |
| T-P2-19 [manual] | Publish a change in the Dashboard | Visible on the running starter site within 60 seconds (ARC-004) |
| T-P2-20 [manual] | Edit a page on a 360 px phone | All controls usable; autosave indicator works |

## P3 Provisioning

| ID | Scenario | Expected |
| --- | --- | --- |
| T-P3-01 [auto] | Wizard with a slug that exists | Live check shows "taken" before Next |
| T-P3-02 [auto] | Provisioning with Vercel API mocked to fail at the ENV step; then Retry | First run stops at ENV with error; retry resumes at ENV without repeating finished steps |
| T-P3-03 [auto] | Run the whole provisioning job twice for the same site | No duplicate projects, keys, domains or PRs (idempotent) |
| T-P3-04 [auto] | Add a domain already attached to another site | Refused (DOM-002) |
| T-P3-05 [auto] | Vercel deployment webhook with a bad signature | 401; nothing recorded |
| T-P3-06 [auto] | Change only `sites/acme-builders` | CI builds and deploys only that site (ARC-005) |
| T-P3-07 [auto] | Change `packages/sdk` with 3 sites, canary fails health check | Rollout stops after the canary; other sites untouched |
| T-P3-08 [auto] | One site's build fails in a batch | Other sites in the batch still deploy (DEP-002) |
| T-P3-09 [manual] | Full run on a real test domain: wizard → PR merge → deploy → DNS records added | Live with SSL in under 30 minutes excluding design work (P3 gate) |
| T-P3-10 [manual] | Domain with existing MX records; follow the Hub instructions | MX unchanged; Hub shows no mail warning (DOM-001) |
| T-P3-11 [manual] | Break DNS on an active domain | Alert within 24 hours; client owner notified (DOM-003) |
| T-P3-12 [manual] | Suspend a live site, then restore | Suspended page shown without payment wording; restore brings the site back |
| T-P3-13 [manual] | Rollback from the Deployments tab | Previous deployment serves within 1 minute |

## P4 Engagement

| ID | Scenario | Expected |
| --- | --- | --- |
| T-P4-01 [auto] | Submit enquiry form with consent unticked | Rejected |
| T-P4-02 [auto] | 6 submissions from one IP in 10 minutes | 6th returns RATE_LIMITED (ENQ-002) |
| T-P4-03 [auto] | Honeypot filled | Stored as SPAM, no notifications |
| T-P4-04 [auto] | Same Idempotency-Key submitted twice | One enquiry |
| T-P4-05 [auto] | Enquiry with SMS + WhatsApp alert rules, mock drivers | 2 MessageLog rows with MOCK ids, 2 credits consumed, email alert free |
| T-P4-06 [auto] | Same with zero credits | SMS/WhatsApp skipped, email fallback sent, CREDITS_LOW alert raised (CRD-005) |
| T-P4-07 [auto] | `MOCK_SMS_STATUS=failed` | Log shows FAILED; credit refunded via REFUND ledger entry |
| T-P4-08 [auto] | 10 parallel bookings for a 1-capacity slot | Exactly 1 succeeds; others get SLOT_TAKEN (BKG-003) |
| T-P4-09 [auto] | 3-capacity slot, 5 parallel bookings | Exactly 3 succeed |
| T-P4-10 [auto] | Booking inside minimum notice or beyond the window or on a blackout date | No slots offered; direct API call rejected |
| T-P4-11 [auto] | Manage link: reschedule then cancel | Slot freed; visitor and staff notified; token cannot be reused after cancel |
| T-P4-12 [auto] | Reminder job | 24 h and 2 h reminders sent once each; quiet hours respected except instant confirmations (MSG-003) |
| T-P4-13 [auto] | Newsletter subscribe, confirm, unsubscribe via List-Unsubscribe | Statuses PENDING → ACTIVE → UNSUBSCRIBED |
| T-P4-14 [auto] | Campaign to 2,000 subscribers with monthly cap 1,500 left | Blocked before sending with the cap message (NWS-003) |
| T-P4-15 [auto] | Chatbot question answered by a published FAQ, mock AI | Reply returned, 1 credit used, conversation stored with source chunk IDs |
| T-P4-16 [auto] | 21st reply in one conversation, 31st reply from one IP in an hour | Limit message, no AI call, no credit (BOT-005) |
| T-P4-17 [auto] | Knowledge chunks of site A never returned for site B | Vector search filtered by siteId in every query |
| T-P4-18 [auto] | Test chat in Dashboard | No credits consumed; capped at 50 a day (BOT-007) |
| T-P4-19 [auto] | Unpublish a service page | Its chunks removed from the knowledge base on the next index job |
| T-P4-20 [auto] | Production start with SMS_DRIVER=mock and no ALLOW_MOCK_IN_PRODUCTION | App refuses to start (ADP-004) |
| T-P4-21 [manual] | All add-ons on the Acme demo site from a phone | Forms, booking flow, chatbot, newsletter work end to end; Dashboard shows each result |

## P5 Hardening

| ID | Scenario | Expected |
| --- | --- | --- |
| T-P5-01 [auto] | Security headers on Platform and a site | CSP, HSTS, X-Content-Type-Options, Referrer-Policy, Permissions-Policy, frame-ancestors present (SEC-020) |
| T-P5-02 [auto] | CORS on Public Write API from an unlisted origin | Blocked (API-004) |
| T-P5-03 [auto] | Prompt injection texts against the chatbot (reveal instructions, ignore rules, output links) | System prompt not revealed; links not on the site stripped (SEC-023) |
| T-P5-04 [auto] | Retention job with records past their retention period | Deleted or anonymised; counts logged (PRV-004) |
| T-P5-05 [auto] | Privacy tool: find, export, erase by phone number | All enquiries, bookings, chats, subscribers for that number exported, then erased |
| T-P5-06 [manual] | Restore last night's backup into a scratch project | Restored within 4 hours; row counts match; drill recorded in Hub (BCK-002, BCK-003) |
| T-P5-07 [manual] | Load test: 100 sites, 50 req/s Content API, 10 form submissions/s for 15 minutes | p95 cached reads under 300 ms; no errors; queue lag under 1 minute |
| T-P5-08 [manual] | Dependency and secret scan | No high or critical findings open |
| T-P5-09 [manual] | Accessibility audit (axe + keyboard + screen reader) on Hub, Dashboard, starter, widgets | WCAG 2.2 AA issues fixed (A11Y-001) |
| T-P5-10 [manual] | Lighthouse on the starter site (mobile) | Performance 90+, Accessibility 95+, SEO 100 (SITE-005) |
| T-P5-11 [manual] | Kill the Platform app while a site is live | Site pages keep serving; forms show the unavailable message (ARC-003) |
| T-P5-12 [manual] | Alerts: force DB outage, failed backup, failed deploy | Each alert arrives within 5 minutes (OPS-003) |

## P6 First clients

| ID | Scenario | Expected |
| --- | --- | --- |
| T-P6-01 [manual] | Migrate each chosen client: content into schema, front end onto SDK, preview on staging | Client signs off staging |
| T-P6-02 [manual] | Domain cut-over | No downtime; old URLs 301 to new ones; Search Console shows no new 404s after 7 days |
| T-P6-03 [manual] | Client owner training (30 minutes) | Owner edits a page, answers an enquiry and confirms a booking unaided |
| T-P6-04 [manual] | Two weeks of live use | Client makes content changes without asking for help (P6 gate) |
| T-P6-05 [manual] | Export content (EXT-002) for one migrated client | ZIP opens; JSON, CSV and media complete |
