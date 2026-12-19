# Screen specs

Every screen of the Hub (`hub.atiujjwal.in`) and the Dashboard (`app.atiujjwal.in`): route, who can open it, what it shows, what each action does, and how it behaves when empty, loading or failing. Requirement IDs point to the Specification tab; table and field names point to the Database schema tab.

## 1. Conventions for every screen

| Topic | Rule |
| --- | --- |
| Access | Route checks the permission on the server before rendering; no access shows a 403 page with "Ask your admin" (Dashboard) or "Ask the Owner" (Hub). Never a blank page. |
| Loading | Skeletons shaped like the final layout; no spinners over whole pages. Data tables show 8 skeleton rows. |
| Empty | Illustration-free empty state: one line saying what goes here, one primary button for the next action. |
| Errors | Field errors under the field, linked by `aria-describedby`; form-level errors in a banner at the top; unexpected errors show a toast with "Try again" and the request ID. |
| Saving | Primary button shows a progress state and is disabled while saving; success toast says what happened ("Invoice WS/26-27/0007 issued"). |
| Destructive actions | Confirm dialog naming the object; irreversible ones require typing its name (delete client, purge data). |
| Tables | Server-side pagination (25 per page, 25/50/100), sort, filters in a toolbar, column visibility, saved views per user, CSV export where the role allows, row click opens detail, checkbox bulk actions. URL holds filters so links can be shared. |
| Forms | React Hook Form + Zod schema shared with the server action. Unsaved-change warning on leave. Dates in a date picker, times in 12-hour IST. |
| Money | Inputs accept rupees (₹ 1,25,000.50) and store paise. Display with Indian grouping. |
| Phone | Input with +91 default, stored E.164, shown as +91 98765 43210. |
| Audit | Every create, update, delete, status change writes an `AuditLog` row with before/after. |
| Mobile | Hub: usable at 768 px and up, read-only lists fine on phones. Dashboard: every screen works at 360 px (UX-D01). |

## 2. Authentication (both apps)

| Route | Screen | Behaviour |
| --- | --- | --- |
| `/login` | Email, password, "Forgot password" link | On success: if MFA enabled go to `/login/mfa`, else start session. Hub staff without MFA are forced to `/account/mfa/setup` before anything else (SEC-002). Lockout message after 5 failures (SEC-004). Generic error "Email or password is wrong". |
| `/login/mfa` | 6-digit code input (auto-submit on 6th digit), "Use a recovery code" | 5 wrong codes ends the login attempt. |
| `/forgot` | Email input | Always shows "If that email exists, we've sent a link" (no account probing). |
| `/reset/[token]` | New password twice, strength meter | Token 30 minutes, single use; all other sessions revoked after reset. |
| `/invite/[token]` | Name (prefilled), password, then MFA setup if role requires it | Token 48 hours; shows who invited and to which site/role. |
| `/account` | Profile (name, phone), change password, MFA setup/reset, recovery codes (regenerate), active sessions list with "Sign out" per session and "Sign out everywhere" | Changing email sends a confirmation to the new address first. |

## 3. Hub screens

### 3.1 Home `/`

All staff; cards hidden by permission.

- **Revenue strip:** MRR, ARR, outstanding total, overdue total (Owner, Admin, Accounts).
- **Needs attention list,** sorted by urgency: overdue invoices (by days), sites in GRACE about to suspend, failed deploys, misconfigured domains, resold domains expiring in 30 days, tickets breaching SLA, failed jobs, low-credit clients, dummy business settings (INV-007).
- **Site constellation** (UX-H04): every site as a dot coloured by status; hover shows client and status; click opens the site.
- **Renewals in the next 30 days** table: client, plan, amount, date, invoice status.
- Empty state on a fresh install: "No clients yet" with "Add your first client".

### 3.2 Clients list `/clients`

Columns: client (brand + legal name), status, sites (count + worst status), plan, MRR, outstanding, credits balance, owner contact, created. Filters: status, plan, has overdue, has suspended site. Actions: New client (opens wizard), export CSV.

### 3.3 New client wizard `/clients/new`

Five steps with a progress bar; each step validated before Next; Back keeps values; draft saved to local state so a refresh doesn't lose it.

| Step | Fields | Validation |
| --- | --- | --- |
| 1 Client | Legal name*, brand name*, GSTIN (optional), address line 1*, line 2, city*, state* (dropdown of GST states, sets stateCode), PIN*, owner name*, owner email*, owner mobile*, billing contact (same as owner toggle) | GSTIN format `^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$` and first 2 digits = state code; email unique across client users; PIN 6 digits |
| 2 Plan | Plan*, cycle* (monthly/yearly), start date*, setup fee (prefilled from plan), add-ons (checkboxes with prices), discount (%/₹ + end date + reason), extra credits | Reason required when any override is set (PLN-003) |
| 3 Site | Site name*, slug* (auto from brand, editable, live availability check), industry preset* (cards with description), timezone, language | Slug regex and unique |
| 4 Domain | Choice: client owns a domain (hostname input) / register for client (hostname, registrar, expiry, cost, price) / staging only for now | Hostname valid, not already on the Platform (DOM-002) |
| 5 Review | Read-only summary with Edit links per step; totals of setup invoice and first subscription invoice; checkbox "Send invitation to owner when site reaches Staging" (default on) | — |

Create runs the provisioning job and redirects to the site's Provisioning tab.

### 3.4 Client 360° `/clients/[id]`

Header: brand name, legal name, status badge, owner contact with call/WhatsApp/email buttons, quick actions (Record payment, New invoice, View as client, Add site, Raise ticket). Tabs:

| Tab | Contents and actions |
| --- | --- |
| Overview | Money owed, next renewal, sites with health, credit balance with sparkline of last 30 days usage, open tickets, last 10 activity items, notes |
| Details | Edit client fields and contacts; GSTIN change warns that only future invoices use it |
| Sites | Site cards (status, domain, last deploy, plan link); Add site (wizard steps 3 to 5 only) |
| Subscriptions | Current plan, add-ons, overrides, renewal date; actions: change plan (upgrade now with prorated preview, downgrade at renewal), add/remove add-on, set discount, set billing hold (date + reason), cancel (at period end or now, with reason) |
| Invoices | Invoice table for this client; New invoice |
| Payments | Payments table; Record payment; advance balance shown |
| Credits | Balances (included, purchased), ledger table with filters (type, site, feature), Add credits (pack or manual adjust with reason) |
| Users | Client users across sites with roles, status, last login; invite, change role, disable, reset MFA, transfer ownership |
| Tickets | Tickets for this client |
| Licences | Sector product licences (ePadm, hotelManagerApp): link tenant, plan, status, valid until |
| Activity | Audit log filtered to this client |
| Exit | Exit terms (EXT-001), Export content, Sell source licence (raises invoice), Start exit checklist (EXT-004) |

### 3.5 Sites list `/sites` and site detail `/sites/[id]`

List columns: site, client, status, primary domain + status, last deploy (time + status), storage used, credits used this month. Filters: status, deploy failed, domain issue.

Detail tabs:

| Tab | Contents and actions |
| --- | --- |
| Overview | Status with lifecycle diagram position, URLs (staging, live), Vercel project link, quick actions: Redeploy, View as client, Suspend/Restore (with reason), Archive |
| Provisioning | Each `ProvisionStep` with status, attempts, output, error; Retry step; Retry all failed |
| Domains | Domains table (hostname, kind, primary, status, last check); Add domain; required records with copy buttons and registrar guides; Check now; Make primary; Remove; send-records message to client (DOM-001 to DOM-005) |
| Deployments | Deployments table (commit, status, canary, who, time, duration); open Vercel log; Rollback to this deployment; Redeploy |
| Schema | Schema editor (see 3.6); version history with diff; Publish schema; "Download types" button that shows the CLI command |
| Keys and env | API key prefix, public key, revalidate secret (masked); Rotate each (SEC-012); env vars pushed to Vercel (read-only list) |
| Launch checklist | The checklist from Design requirements with tick state, who ticked, notes; Go live is blocked until all required items are ticked or overridden by Owner with reason |
| Revalidation | Webhook deliveries to this site with status and retry |
| Developers | Scoped developers for this site (RBAC-006): add, set end date, remove |

### 3.6 Schema editor

Left: tree of singletons (with their sections), collections and settings groups; drag to reorder. Right: editor for the selected node. Developer, Admin, Owner only.

- **Collection / singleton properties:** key (immutable once records exist), display name, singular name, icon, description, kind, slug source field, title field, default sort, list columns, enabled features (SEO, featured, scheduling, sort by drag).
- **Field properties:** key (immutable once data exists unless renamed through "Rename field" which runs a migration job), label, type, required, help text, placeholder, default, validation (min/max length, min/max value, pattern), options (select), aspect ratio (image), allowed types (file), reference target, repeater/group sub-fields, show in list, filterable, translatable (reserved).
- **Buttons:** Add field, Duplicate, Remove (hides field; data kept, CMS-004), Copy from preset, Copy from site, Validate, Save draft, Publish schema.
- **Publish dialog:** shows the diff (added, changed, hidden fields) and the count of records affected; publishing makes Dashboard forms update immediately.

### 3.7 Plans and catalogue `/plans`

Tabs: Plans (list + version history; edit creates a new version; "Move subscribers to latest version" bulk action with preview), Add-ons, Credit packs, Credit weights (one row per feature, number input, last changed by), Industry presets (name, schema editor in preset mode, seed content JSON editor with validation, add-on hints).

### 3.8 Subscriptions `/subscriptions`

Columns: client, plan, cycle, status, amount per cycle, next renewal, last payment. Filters: status, renewal window, plan. Bulk: send reminder.

### 3.9 Invoices `/invoices`, `/invoices/new`, `/invoices/[id]`

- **List columns:** number (or "Draft"), client, issue date, due date, total, paid, balance, status, dummy badge. Filters: status, FY, client, overdue days.
- **New / edit draft:** client picker, invoice date, due date (default +7 days), lines (type, description, SAC prefilled by type, qty, unit price, discount, GST rate prefilled from settings), notes; live totals with CGST/SGST or IGST chosen from client state vs business state; preview PDF. Buttons: Save draft, Issue (assigns number, locks), Issue and send.
- **Detail:** PDF preview, status timeline (created, issued, sent, reminders, payments), allocations, credit notes; actions: Send / Resend, Download PDF, Record payment, Create credit note (lines + reason), Cancel (only if no payments; creates full credit note). Issued invoices cannot be edited (INV-004).
- **Dummy guard:** if `isDummy`, a red banner on the page and Send needs the "send anyway (test)" tick (INV-007).

### 3.10 Payments `/payments`, `/payments/new`

Record form: client*, amount*, received on*, mode*, reference, TDS amount + section, proof upload; allocation table listing the client's open invoices oldest first with auto-allocate button and editable amounts; remaining amount shown as advance. Detail: receipt PDF, allocations, Reverse (reason required; PAY-005).

### 3.11 Domains `/domains`

All domains across clients: hostname, site, client, kind, status, SSL, resold, expiry. Filters: status, resold, expiring within N days. Row actions as in the site Domains tab; Renewal invoice for resold domains.

### 3.12 Messages `/messages`

Message log across sites: time, site, channel, driver (Mock badge), recipient (masked), template, status, credits, error. Filters: channel, status, site, driver. Row opens full payload (Owner/Admin can unmask recipient, which is audited).

### 3.13 Support `/support`, `/support/[id]`

Queue columns: number, subject, client, site, category, priority, status, assignee, SLA due (red when breached), last update. Detail: thread with public replies and internal notes (yellow background), attachments, saved replies picker, status/priority/assignee controls, Quote (amount + description; client accepts in Dashboard; then Create invoice).

### 3.14 Products `/products`, `/products/[id]`

Products list; detail with plans editor, webhook URL + secret (rotate), integration keys (create shows full key once, revoke), licences table (client, external tenant ID, plan, status, valid until; edit, suspend, restore), usage reports chart, webhook delivery log.

### 3.15 Reports `/reports`

Reports, each with date range and export: Revenue (by month, by plan, by line type), GST summary (taxable value and CGST/SGST/IGST by month, for the CA), Receivables ageing (0–30, 31–60, 61–90, 90+), Credits (granted, purchased, used by feature and client), Churn (cancellations and reasons), Sites (by status, by preset).

### 3.16 Settings `/settings`

| Section | Fields |
| --- | --- |
| Business | Legal name, trade name, address, state, PAN, GSTIN, GST registered toggle + effective date, email, phone, logo, signature image. Each shows a red DUMMY tag while `isDummy` is true. |
| Invoicing | Series prefix per FY, default due days, default SAC per line type, GST rate, bank details, UPI ID, footer notes, terms |
| Billing rules | Default grace days, reminder schedule (days list), suspension time of day, default exit terms |
| Drivers | Per channel: driver select (mock / real when available), credentials (secret), mock values (MOCK_* overrides), Test send button, Mock badge |
| Email templates | Invitation, reset, invoice, receipt, reminder, suspension, restored, low credits, ticket reply: subject + body with variables, preview, send test |
| Staff | Staff users: invite, role, status, MFA status, last login, scoped sites, access end date |
| Security | Session lengths, login rate limits, allowed IPs for Hub (optional), required MFA roles |

### 3.17 System `/system` and Audit `/audit`

System: queue depth by job type, oldest queued age, failed and dead jobs with payload and error (Retry, Discard), webhook deliveries failing, driver status, last backup and restore drill date (BCK-003 record form). Audit: filterable log (actor, client, site, action, entity, date) with before/after diff viewer and CSV export (Owner/Admin).

## 4. Dashboard screens

All Dashboard routes sit under the site's slug: `app.atiujjwal.in/[site]/...`. A user with one site lands straight in it; a user with several lands on `/select-site` (cards with site name, logo, status). The header shows the client's logo and brand colour (UX-D06), a site switcher, help, and the account menu. On phones the sidebar becomes a menu sheet and Enquiries, Bookings, Chat and Overview sit in a bottom tab bar.

While staff are viewing as client, a fixed amber bar shows "Viewing as Acme Builders — read-only — 41 min left — Exit" (RBAC-004). Editing is allowed only for Support/Admin/Owner and the bar then says "editing".

### 4.1 Overview `/[site]`

- **Status card:** "Your website is live at acmebuilders.in" (or Staging / Suspended with plain explanation and a support link).
- **Today:** new enquiries count (link), today's bookings list (time, name, service, status), unread chat leads.
- **This week chart:** enquiries, bookings, chats, sign-ups by day (ANL-002).
- **Credits card:** balance, used this month, progress bar, "Request more credits" (creates a ticket of category BILLING with the pack chosen).
- **Quick edit:** the 5 most-edited pages and collections.
- **Recent activity:** last 8 changes by the team.
- **First-run checklist** (until done): upload logo, check contact details, set enquiry recipients, invite a teammate, review the privacy policy, accept the processing agreement (PRV-001, blocking modal for Client owner on first login).

### 4.2 Pages `/[site]/pages` and `/[site]/pages/[key]`

List of singletons as cards (name, last edited, status: Published / Unpublished changes). Editor:

- Top bar: page name, status pill, "Saved" indicator (autosave every 5 s, UX-D03), Preview (opens signed preview, CMS-003), Publish (or Schedule via dropdown), ⋮ menu: History, Discard draft changes.
- Body: one card per section, collapsible, in schema order; each field rendered by type (section 5 below). Section cards show a short summary when collapsed (first text field).
- Right panel (desktop) / bottom sheet (phone): SEO (title with 60-char counter, description with 160-char counter, social image, hide from search), and a Google-style search result preview.
- History drawer: list of versions (who, when), view, Restore as draft.
- Lock (CMS-008): if someone else is editing, a banner "Priya is editing this page" and fields are read-only; "Request edit" notifies them.

### 4.3 Collections `/[site]/c/[key]` and `/[site]/c/[key]/[id]`

- **List:** columns from the schema's list columns plus status and updated; search; filters from filterable fields; status tabs (All, Published, Drafts, Scheduled, Archived); drag to reorder when sort-by-drag is on; bulk publish, unpublish, archive, delete; New button named by the singular ("New project").
- **Item editor:** same layout as the page editor, plus slug field (auto from title, editable, uniqueness check), featured toggle, and Duplicate in the ⋮ menu.
- **Free pages** `/[site]/free-pages`: list and editor with title, slug, rich text body and SEO.
- **Blog** uses the built-in Posts collection plus categories and authors managers on its list page; editor adds cover image, excerpt, reading time (computed), categories, tags, author, scheduled publish.
- **Limits:** when the plan's collection limit is reached, New is replaced by an upgrade panel.

### 4.4 Media `/[site]/media`

Grid (default) or list; folders sidebar; search by name/alt; filter by type; upload by drag-drop, button, or phone camera; upload queue with progress and per-file errors (type, size, quota). Detail drawer: preview, file name, size, dimensions, alt text (required badge if empty), focal point picker, tags, folder, where used (MED-005), copy URL, replace file, delete (blocked if used). Storage meter at top with 80/95/100% states (MED-004).

### 4.5 Menus `/[site]/menus`

Header and footer menus as nested drag-and-drop lists (max depth 2). Add item: link to a page, a collection item (search picker), or a URL; label; open in new tab. Publish menu separately from pages.

### 4.6 Enquiries `/[site]/enquiries` and `/[site]/enquiries/[id]`

- **List:** status tabs with counts (New, Contacted, Qualified, Won, Lost, Spam); columns: name, phone, form/source, page, assigned to, received; search by name/phone/email; filters: form, date range, assignee, UTM source. Bulk: assign, change status, export CSV (Owner/Admin, ENQ-004), mark spam.
- **Detail:** all submitted fields, source details (page, referrer, UTM, device), consent text and time; status dropdown; assignee; follow-up date with reminder; notes thread; buttons Call, WhatsApp (opens `wa.me` with a prefilled greeting), Email, Copy phone (ENQ-006); linked chat transcript if it came from the chatbot.
- **Phone layout:** list items are large cards with name, phone, time, status chip; swipe actions for Contacted and Assign to me.

### 4.7 Bookings `/[site]/bookings`

- **Calendar:** day, week, month views; bookings coloured by status; click a booking for a side panel: visitor details, service, time, status actions (Confirm, Reschedule, Cancel with reason, Mark completed, Mark no-show), notes, call/WhatsApp buttons.
- **List view:** upcoming, pending approval, past; filters by service and status; export CSV.
- **Add booking** (phone bookings): service, slot picker showing only free slots, visitor details.
- **Services** `/[site]/bookings/services`: list and editor with all `BookingService` fields, weekly availability grid (add time ranges per day), blackout dates calendar, booking form fields builder, confirmation mode, reminder channels.

### 4.8 Newsletter `/[site]/newsletter`

Tabs: Subscribers (status filters, search, add manually with consent tick, import CSV with consent declaration, export, unsubscribe), Campaigns (list with status and stats), Campaign editor (subject, preview text, body in rich text or "Start from a blog post", send test to me, schedule or send now, recipients count, monthly cap remaining, NWS-003), Campaign report (delivered, opened, clicked, unsubscribed, failed).

### 4.9 Chatbot `/[site]/chatbot`

Tabs: Setup (enable toggle, bot name, greeting, tone, languages, suggested questions, handoff message, WhatsApp handoff number, widget colour and position with live mini-preview); Knowledge (what is indexed: list of sources with last indexed time and chunk count, Re-index now, extra Q&A pairs editor, PDF uploads); Test chat (BOT-007, shows sources used for each answer); Transcripts (conversations list with date, page, reply count, lead yes/no; open to read; link to enquiry). Shows credits used by the chatbot this month.

### 4.10 Messaging `/[site]/messaging`

Tabs: Alerts (rules table: event, channel, recipients, template, on/off; add rule dialog), Templates (per channel; body with variable chips, preview with sample data, vendor fields shown only to staff: DLT template ID, sender ID, WhatsApp template name), Delivery log (time, channel, recipient masked, template, status, credits), Opt-outs.

### 4.11 SEO `/[site]/seo`

Overview table of every published page and item: title length, description length, social image present, no-index, warnings (missing, too long, duplicate titles). Defaults (title suffix, default social image). Redirects (from, to, code, hits; add, edit, delete, import CSV). Sitemap status (last generated, URL count, link to the live sitemap).

### 4.12 Settings `/[site]/settings`

Sections: Business details (name, tagline, about line, logo, favicon), Contact (phones, emails, WhatsApp number, address with map pin, Google Maps link), Business hours (per day, holidays), Social links, Announcement bar (text, link, colour, on/off, date range), Forms (recipients per form, auto-reply on/off), Analytics (GA4, GTM, Meta Pixel, Search Console verification; ANL-001), Domain (read-only status for most; Client owner can start connecting a new domain, same flow as the Hub), Data and privacy (retention periods, privacy request tools: search person, export, erase; PRV-004, PRV-005), Export my website data (EXT-002). Settings also have draft and Publish, because they appear on the live site.

### 4.13 Users `/[site]/users`

Table: name, email, role, sites, status, last login. Invite (email, role, which sites), change role, remove from site, resend invite, transfer ownership (Client owner only, requires password re-entry). Users over the plan limit cannot be invited; the dialog shows the upgrade panel.

### 4.14 Billing `/[site]/billing`

Client owner and admin only. Shows plan and add-ons, cycle, next renewal date and amount, status (with grace countdown if overdue), credit balance and usage by feature chart, invoices table (number, date, amount, status, Download PDF), payments and receipts, how to pay (bank details, UPI QR from settings), "Request credit top-up" and "Ask about upgrading" (both create Hub tickets/leads). No card or online payment in v1 (D-008).

### 4.15 Support `/[site]/support`

My tickets list; New ticket (category, subject, description, attachments, site); ticket thread with replies; accept or decline a quote (SUP-003); help articles search panel.

### 4.16 Activity `/[site]/activity`

Client owner and admin only: who changed what and when, filter by person, area, date; staff actions while viewing as client show "atiujjwal support (Ravi)".

## 5. Field controls in the Dashboard editor

| Field type | Control | Details |
| --- | --- | --- |
| Short text | Text input | Counter when max length set |
| Long text | Auto-growing textarea |  |
| Rich text | TipTap editor | Toolbar: headings 2-4, bold, italic, link, bullet/numbered list, quote, table, image from media library; paste cleans Word/Google Docs formatting |
| Number / Price | Numeric input | Price shows ₹ prefix and Indian grouping on blur |
| Toggle | Switch |  |
| Date / Date and time | Date picker / date + time picker | Site timezone shown |
| Select / Multi-select | Dropdown / multi-select with chips |  |
| Image | Media picker card | Shows thumbnail cropped to the schema's aspect ratio, focal point, alt text inline, Replace, Remove |
| Gallery | Sortable thumbnail grid | Add many at once, drag to reorder, alt text per image |
| File | Media picker for documents | Shows file name, size, type icon |
| Video | URL input | Validates YouTube/Vimeo and shows an embed preview |
| Link | Combo | Internal (search pages and items) or external URL, open in new tab toggle |
| Reference | Search picker | Single or multiple, shows titles, opens referenced item in a new tab |
| Repeater | List of collapsible cards | Add, duplicate, drag to reorder, remove; min/max items from schema |
| Group | Fieldset |  |
| Location | Address + map pin | Lat/long from pin; Google Maps link generated |
| Colour | Swatch + hex input | Contrast warning against white and black text |
| Slug | Text input with prefix showing the URL | Auto from title until edited; uniqueness check |
