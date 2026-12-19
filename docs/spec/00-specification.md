# Website-as-a-Service platform — product & technical specification

2026-12-14 · Ujjwal Kash

## SPEC-00 Read first: rules for builders and section map

This section tells anyone building from this specification, human or Claude, how to use it. It is exported as `docs/spec/00-specification.md`. Never read the whole file: every section starts with `## SPEC-nn Title`; list them with `grep -n "^## SPEC-" docs/spec/00-specification.md` and read from one heading to the next `## SPEC-`. Requirement IDs (for example **SEC-010**) are unique across all spec files, so `grep -rn "SEC-010" docs/spec` finds a rule directly.

### Rules for builders

1. **Never assume.** If something needed is not written here, is unclear, or two parts disagree, stop that part and ask Ujjwal. Do not choose a default, name, field, limit, copy text, colour, layout, library, version or env variable yourself.
2. **Confirm before building.** Before implementing any task, show Ujjwal a plan (what, which files, data changes, tests, requirement IDs) with a “Please confirm” list of every unclear point, and wait for his explicit yes. Re-confirm if the plan changes.
3. **“Proposed” is not decided.** Items marked Proposed (tools, prices, some decisions) are confirmed with Ujjwal before anything depends on them. Values marked DUMMY stay dummy until Ujjwal supplies real ones.
4. **This document wins over memory.** If code, a past conversation or a habit disagrees with the spec, the spec wins unless Ujjwal decides otherwise; record every such decision in the decision log (SPEC-01) or `docs/build/DECISIONS.md`.
5. **Build only what is specified.** Anything extra is a suggestion to Ujjwal, not code.

### Section map: this file

| ID | Section | What it holds | Requirement prefixes |
| --- | --- | --- | --- |
| SPEC-00 | Read first | Builder rules, this map | — |
| SPEC-01 | Document control | Naming, domain, keywords, decision log D-001+ | D- |
| SPEC-02 | Vision, business model and goals | Problem, business flow, targets, principles | — |
| SPEC-03 | Scope, non-goals and phasing | In and out of v1, phases at a glance | — |
| SPEC-04 | Personas, roles and permissions | Personas, staff and client role matrices | RBAC |
| SPEC-05 | System architecture | Diagram, components, architecture rules | ARC |
| SPEC-06 | Client onboarding and site provisioning | Wizard, provisioning job, site lifecycle, presets | — |
| SPEC-07 | Content model and client Dashboard | Content concepts, field types, CMS rules, media, Dashboard areas | CMS, MED |
| SPEC-08 | Custom site delivery | Monorepo, starter kit, SDK summary, caching, deploy pipeline | SITE, DEP |
| SPEC-09 | Domains, SSL and DNS | Connecting domains, resold domains, platform hostnames | DOM |
| SPEC-10 | Integrations and add-ons | Adapters, credits, enquiries, bookings, blog, newsletter, chatbot, messaging, analytics | ADP, CRD, ENQ, BKG, BLG, NWS, BOT, MSG, ANL |
| SPEC-11 | Hub: clients, plans, subscriptions, billing, support | Hub screens, plans, subscriptions, GST invoices, payments, support, client exit | PLN, SUB, INV, PAY, SUP, EXT |
| SPEC-12 | Sector product integration contract | ePadm / hotelManagerApp licence API | INT |
| SPEC-13 | Data model | Conventions, entities, content storage | DB |
| SPEC-14 | API specification | API families, endpoints, API rules | API |
| SPEC-15 | Security, privacy and compliance | Auth, isolation, app security, DPDP privacy, backups | SEC, PRV, BCK |
| SPEC-16 | Tech stack, infrastructure, environments, monitoring | Stack table, environments, ops | ENV, OPS |
| SPEC-17 | Design requirements | Design system, Hub and Dashboard UX, accessibility, formats, client-site standards | DS, UX-H, UX-D, A11Y, FMT |
| SPEC-18 | Pricing and packaging (proposed) | Setup fees, plans, add-ons, credit packs | — |
| SPEC-19 | Build roadmap and phases | Phases P0 to P6 with tasks and gates | — |
| SPEC-20 | Open questions | Items still waiting for Ujjwal | — |

### Section map: other spec files (tabs)

| File (tab) | Sections (`## ` headings) | Prefixes |
| --- | --- | --- |
| `01-database-schema.md` (Database schema) | 1 Generator, datasource, extensions · 2 Enums · 3 Identity and access · 4 Clients, sites, domains, deployments · 5 Content · 6 Engagement · 7 Billing · 8 Products, support, operations · 9 SQL that Prisma cannot express · 10 Key transactional rules · 11 Seed data | DB |
| `02-screen-specs.md` (Screen specs) | 1 Conventions · 2 Authentication · 3 Hub screens (3.1 to 3.17) · 4 Dashboard screens (4.1 to 4.16) · 5 Field controls | — |
| `03-content-schema-format.md` (Content schema format) | 1 TypeScript definition · 2 Stored value shapes · 3 Validation rules · 4 Built-in collections · 5 Complete example · 6 Generated types | SCH |
| `04-sdk-reference.md` (SDK reference) | 1 Setup · 2 Shared types · 3 Server API · 4 Metadata and structured data · 5 Route handlers and middleware · 6 Client hooks · 7 Components · 8 Rules for site developers | SDK |
| `05-environment-variables.md` (Environment variables) | 1 Platform app · 2 Client site · 3 GitHub Actions · 4 Rules | ENV |
| `06-acceptance-tests.md` (Acceptance tests) | Test setup · P0 · P1 · P2 · P3 · P4 · P5 · P6 | T-Pn |

How to build (session protocol, memory files, mock services, phase plan for this build) is in the separate Claude Code build playbook, exported as `docs/build/PLAYBOOK.md`.

## SPEC-01 Document control

This is the single source of truth for building the platform. A developer or coding agent should be able to build every part from this document without asking what or how. Anything not yet decided is listed under Open questions and marked Open in the log below.

Developer reference tabs: Database schema (Prisma schema, Row Level Security SQL, transaction rules, seed), Screen specs (every Hub and Dashboard screen), Content schema format (schema JSON format with a full example site), SDK reference (every SDK function, hook and component), Environment variables (every variable for the Platform, sites and CI), and Acceptance tests (the tests that close each phase).

- **Working name:** the brand is atiujjwal and the platform domain is atiujjwal.in. Wherever this document writes <platform-domain>, read atiujjwal.in (so hub.atiujjwal.in, app.atiujjwal.in, api.atiujjwal.in, <slug>.sites.atiujjwal.in). The existing portfolio.atiujjwal.in stays untouched. In the text, the whole system is "the Platform", the operator console is "the Hub" and the client-facing CMS is "the Dashboard".
- **Owner:** Ujjwal (product owner, architect, operator).
- **Version:** 0.1, draft built interactively.
- **Requirement keywords:** MUST = required for launch; SHOULD = required unless a written reason exists; MAY = optional.
- **IDs:** requirements carry IDs (e.g. `HUB-012`, `CMS-030`) so prompts, tickets and tests can reference them.

### Decision log

| ID | Decision | Date | Status |
| --- | --- | --- | --- |
| D-018 | This document is the deliverable for development; no separate agent prompts are produced. Sections are written to be built from directly. | 15 Dec 2026 | Decided |
| D-017 | External developers may build client sites. The Developer role can be limited to assigned sites only, with repo access matching. | 15 Dec 2026 | Decided |
| D-016 | Client exit terms are set per client: content + media export is always free; the site source code can be sold as a one-time licence. Both options are supported. | 15 Dec 2026 | Decided |
| D-015 | All prices, plans, add-ons, credit packs and credit weights are editable in the Hub; the proposed numbers are only seed data. | 15 Dec 2026 | Decided |
| D-014 | Not GST-registered yet. Business and tax details are seeded with dummy placeholder values, flagged loudly everywhere they appear, until real values are entered. | 15 Dec 2026 | Decided |
| D-013 | Brand name atiujjwal; platform domain atiujjwal.in. | 15 Dec 2026 | Decided |
| D-012 | Domains: by default the client owns the domain and the Hub connects it with guided DNS + automatic verification. Ujjwal can also register a domain for a client as a paid, renewable service tracked in the Hub. | 15 Dec 2026 | Decided |
| D-011 | Usage add-ons are metered in credits: 1 credit = 1 billable call (one SMS, one WhatsApp message, one AI chatbot reply). Plans, included credits and credit-pack prices are fully configurable in the Hub. | 15 Dec 2026 | Decided |
| D-010 | SMS, WhatsApp, email and AI providers sit behind a vendor-agnostic adapter chosen per environment. Until real vendors are chosen, a `mock` driver is used: it sends nothing, logs the message, and returns static values set in env. | 15 Dec 2026 | Decided |
| D-009 | Same infrastructure stack as ePadm: Supabase Mumbai used only as PostgreSQL, Supabase Storage (Mumbai) for files, ZeptoMail for email, Prisma ORM, bun. Data stays in India. | 15 Dec 2026 | Decided |
| D-008 | Subscription payments are recorded manually in the Hub (bank transfer, UPI, cash, cheque). The Hub raises invoices, tracks due dates, sends reminders and suspends on non-payment. No automatic charging in v1. | 14 Dec 2026 | Decided |
| D-007 | Four add-ons ship in v1: AI chatbot, SMS + WhatsApp alerts, bookings/appointments, blog + newsletter. | 14 Dec 2026 | Decided |
| D-006 | The Dashboard (CMS) and Hub are built in-house on Next.js + Prisma + PostgreSQL. Core content types are built in; per-site custom collections are defined in the Hub without code. | 14 Dec 2026 | Decided |
| D-005 | All client sites live in one monorepo as separate Next.js apps sharing an SDK. Each site is its own Vercel project, created and deployed by the Hub through the Vercel API. | 14 Dec 2026 | Decided |
| D-004 | Operator-led onboarding from a Hub wizard; clients then manage their own content. Self-signup is out of scope. | 14 Dec 2026 | Decided |
| D-003 | No website builder. Every client site is custom-designed and hand-coded; the Platform supplies everything behind it. | 14 Dec 2026 | Decided |
| D-002 | Client sites are hosted on Vercel Pro. | 14 Dec 2026 | Decided |
| D-001 | Scope of v1: the shared Hub plus the Website platform. ePadm and hotelManagerApp get only the integration contract; each keeps its own database and stack. | 14 Dec 2026 | Decided |

## SPEC-02 Vision, business model and goals

The Platform turns one-off website projects into recurring revenue. Each client still gets a uniquely designed website, but every site runs on one shared backend, so adding the 50th client costs almost the same effort as the 5th: design and code the front end, then everything else (content, forms, domains, SEO, chatbot, SMS, billing, backups, support) is already there.

### The problem today

- Each site is a separate Next.js project with its own content hard-coded or in its own database.
- Every text or image change comes back to Ujjwal as unpaid work.
- Hosting, renewals and support are informal, so revenue stops after handover.
- Nothing is reused between projects except copy-pasted code.

### How the business works after the Platform

1. **Sell** a custom website to a business (construction, travel, hospital, school, hotel, retail, professional services).
2. **Charge a one-time setup fee** that covers custom design and front-end development.
3. **Onboard in the Hub**: create the client, pick a plan, attach the domain, generate the site from the starter kit.
4. **Build the custom front end** against the Platform SDK. No backend, database or admin work per client.
5. **Hand over** a Dashboard login; the client edits content, reads enquiries and turns on add-ons.
6. **Bill a recurring subscription** (monthly or yearly) for hosting, CMS, security, backups, support, and paid add-ons (AI chatbot, SMS/WhatsApp, extra storage, etc.).
7. **Cross-sell sector products** (ePadm, hotelManagerApp) to the same clients from the same Hub.

### Goals and success measures

| Goal | Measure | Target |
| --- | --- | --- |
| Cut per-client backend work to zero | Backend/admin code written per new client | 0 lines |
| Fast onboarding | Time from "client created" to live site on its domain, excluding design work | under 30 minutes |
| Scale | Sites one operator can run | 100+ without new infrastructure per site |
| Predictable revenue | Share of revenue that is recurring | over 50% within 18 months of launch |
| Client self-service | Content-change requests sent to Ujjwal instead of done in the Dashboard | under 10% |
| Reliability | Public site uptime | 99.9% monthly |

### Guiding principles

- **Custom front, shared back.** Design freedom per site; zero duplication behind it.
- **Build deep, present simply.** Clients see a calm, simple Dashboard; the depth lives in the Hub.
- **Automate onboarding.** Any step done twice by hand becomes a Hub action.
- **Isolation by default.** One client can never see, change or slow down another client.
- **Portable.** Avoid lock-in so hosting can move later without rewriting sites.

## SPEC-03 Scope, non-goals and phasing

Version 1 delivers everything needed to run paying clients end to end: the Hub, the Dashboard, the Content API, the SDK and starter kit, automated deploys and domains, manual billing with GST invoices, and all four add-ons behind mock vendors. Real vendors, client self-signup and online payments come later.

### In scope for v1

- **Hub:** clients, contacts, sites, plans, subscriptions, credit wallets, invoices (GST), manual payment recording, reminders, suspension, domains (connect + resell tracking), deployments, support tickets, audit log, operator users and roles, platform settings, Integration API keys for sector products.
- **Dashboard:** content editing for built-in and custom collections, media library, SEO, site settings, enquiries inbox, bookings, blog, newsletter, chatbot setup and transcripts, SMS/WhatsApp settings and logs, credit balance and usage, invoices and payment history (read-only), client users, support tickets, activity log.
- **Content API + Public Write API**, Platform SDK, site starter kit, revalidation.
- **Provisioning automation:** create a site from the starter, create the Vercel project, set env vars, deploy, attach the domain, verify DNS, issue SSL.
- **Add-ons:** AI chatbot, SMS + WhatsApp alerts, bookings/appointments, blog + newsletter, all metered in credits.
- **Vendor adapters** for SMS, WhatsApp, email and AI, with a `mock` driver returning static env values.
- **Integration contract** for ePadm and hotelManagerApp (licence/subscription check only).

### Out of scope for v1 (non-goals)

- A visual website or page builder (decision D-003).
- Client self-signup and self-onboarding (D-004).
- Online or automatic subscription payments, payment gateways (D-008).
- Real SMS, WhatsApp or AI vendors in production (D-010); the adapters exist, the vendors plug in later.
- E-commerce, carts, or payments collected by client websites from their own customers.
- Client email hosting (mailboxes). The Hub only shows DNS records for the client's chosen mail provider.
- Multi-language content. The data model reserves a `locale` field so it can be added later without migration pain.
- Single sign-on into ePadm or hotelManagerApp. Reserved for a later phase.
- Native mobile apps.

### Phasing at a glance

| Phase | Outcome | Gate to move on |
| --- | --- | --- |
| P0 Foundation | Monorepo, Platform app shell, auth, RBAC, database, audit log, design system | Operator can log in to Hub with MFA; tests green |
| P1 Hub core | Clients, sites, plans, subscriptions, invoices, payments, credits | First invoice generated and a manual payment recorded |
| P2 Content | Dashboard, content types, custom collections, media, SEO, Content API, SDK, starter kit | A starter site renders fully from the API |
| P3 Provisioning | Vercel automation, domains, SSL, revalidation | New site live on a custom domain in under 30 minutes |
| P4 Engagement | Enquiries, bookings, blog, newsletter, SMS/WhatsApp, chatbot (all on mock vendors) | Every add-on works end to end with credit metering |
| P5 Hardening | Security review, backups and restore drill, monitoring, load test, docs | Production checklist 100% complete |
| P6 First migrations | Move 2 to 3 existing client sites onto the Platform | Clients editing their own content |
| Later | Real vendors, online payments, self-signup, SSO for sector products, multi-language | Per-feature decision |

Detailed build steps for each phase are in Build roadmap and phases.

## SPEC-04 Personas, roles and permissions

There are two separate user worlds: platform staff, who log in to the Hub and can act across all clients, and client users, who log in to the Dashboard and only ever see their own client's sites. One person cannot be both in the same account; platform staff use "View as client" instead.

### Personas

| Persona | Who | Main jobs | Tech comfort |
| --- | --- | --- | --- |
| Platform owner | Ujjwal | Sell, onboard, deploy, bill, support, decide | Expert |
| Platform developer | Freelancer or employee building client front ends | Build `sites/<slug>`, preview, request deploys | Expert |
| Support / accounts staff | Future hire | Answer tickets, record payments, send reminders | Moderate |
| Client owner | Business owner (builder, travel agent, hospital admin) | Approve content, see enquiries, pay invoices, add users | Low to moderate |
| Client editor | Their marketing person or receptionist | Update pages, projects, gallery, blog, banners | Low |
| Client front desk | Sales or reception staff | Answer enquiries, confirm bookings, read chat transcripts | Low; often on a phone |
| Website visitor | The client's customer | Browse, enquire, chat, book, subscribe | Any |

### Platform roles (Hub)

| Permission | Owner | Admin | Developer | Support | Accounts |
| --- | --- | --- | --- | --- | --- |
| Manage platform staff and roles | Yes | No | No | No | No |
| Platform settings, vendor keys, plan catalogue | Yes | Yes | No | No | No |
| Create and edit clients and sites | Yes | Yes | No | No | No |
| Deploy sites, manage env vars, domains | Yes | Yes | Yes | No | No |
| Edit custom collection schemas | Yes | Yes | Yes | No | No |
| View as client (read-only by default) | Yes | Yes | Yes | Yes | No |
| Edit client content while viewing as client | Yes | Yes | No | Yes | No |
| Invoices, payments, credits, suspension | Yes | Yes | No | No | Yes |
| Support tickets | Yes | Yes | Read | Yes | Read |
| Audit log | Yes | Yes | Own actions | Own actions | Own actions |
| Delete a client (soft delete, 30-day hold) | Yes | No | No | No | No |

### Client roles (Dashboard)

| Permission | Client owner | Client admin | Editor | Front desk | Viewer |
| --- | --- | --- | --- | --- | --- |
| Manage client users | Yes | Yes (not owners) | No | No | No |
| Site settings, branding, SEO defaults | Yes | Yes | No | No | No |
| Edit and publish content, media, blog | Yes | Yes | Yes | No | No |
| Enquiries inbox: read, reply, assign, export | Yes | Yes | No | Yes | Read |
| Bookings: confirm, reschedule, cancel | Yes | Yes | No | Yes | Read |
| Chatbot: knowledge, settings, transcripts | Yes | Yes | Knowledge only | Transcripts | Read |
| SMS/WhatsApp settings and recipients | Yes | Yes | No | No | No |
| Newsletter: send campaigns | Yes | Yes | Yes | No | No |
| Credits, invoices, payment history | Yes | Yes | No | No | No |
| Support tickets | Yes | Yes | Yes | Yes | No |
| Activity log | Yes | Yes | No | No | No |

### Role rules

- **RBAC-001** MUST: permissions are checked on the server in every action and API route, never only by hiding buttons.
- **RBAC-002** MUST: a client user can belong to more than one site of the same client; the site switcher shows only those sites.
- **RBAC-003** MUST: each client has exactly one Client owner. Ownership can be transferred only by the current owner or by Hub Owner/Admin.
- **RBAC-004** MUST: "View as client" sessions are time-limited (60 minutes), show a visible banner, and every action is written to both the client's activity log and the Hub audit log with the staff member's name.
- **RBAC-005** SHOULD: roles are stored as data (role + permission keys) so new roles can be added without code changes; the matrices above are the seeded defaults.

- **RBAC-006** MUST: a Developer can be scoped to specific sites. A scoped Developer sees, deploys and edits schemas only for assigned sites, cannot see billing or other clients, and their access ends automatically on a set end date. Their GitHub access is limited the same way (CODEOWNERS on `sites/<slug>` and required review by Owner/Admin for `packages/*` and `apps/*`).

## SPEC-05 System architecture

The Platform is one Next.js application holding the Hub, the client Dashboard, the Content API and the add-on engine. Every client site is a separate, custom-designed Next.js app that reads its content from that API. Sector products stay independent and only check plans and licences with the Hub.

> Diagram (transcribed): System architecture, one shared platform serves every custom client site.
> - Ujjwal + team -> Hub (clients, billing, domains). Client staff -> Client Dashboard (content, enquiries, add-ons).
> - Website visitors -> Client sites (custom design per client; own Vercel project + domain; built on the Platform SDK).
> - Platform app (one deployment): Hub, Client Dashboard, Jobs + webhooks (deploys, alerts, backups), Add-on engine (chatbot, SMS, bookings, blog), Content API (read by every client site).
> - Client sites call the Content API. The Platform uses PostgreSQL (tenant-scoped rows), File storage (images, docs, CDN), Cache + queue (jobs, rate limits).
> - External services: Vercel API (projects, domains), SMS + WhatsApp gateway, transactional email, AI model provider.
> - Sector products (ePadm, hotelManagerApp): own database and stack; read plan and licence status from the Hub Integration API.

### Components

| Component | What it is | Lives at | Built with |
| --- | --- | --- | --- |
| Hub | Operator console: clients, sites, plans, invoices, payments, domains, deployments, support, audit | `hub.<platform-domain>` | Platform app, route group `(hub)` |
| Client Dashboard | Client-facing CMS: content, media, enquiries, bookings, blog, add-on settings, users, billing view | `app.<platform-domain>` | Platform app, route group `(dashboard)` |
| Content API | Read-only, cached, per-site API that client sites call for pages, collections, settings, SEO | `api.<platform-domain>/v1` | Platform app, route handlers |
| Public Write API | Form submissions, booking requests, newsletter sign-ups, chatbot messages from visitors | `api.<platform-domain>/v1/public` | Platform app, rate-limited |
| Add-on engine | Chatbot, SMS/WhatsApp, bookings, blog/newsletter services shared by all sites | inside Platform app | Platform modules + queue workers |
| Jobs + webhooks | Background work: deploys, domain checks, notifications, newsletters, backups, cache revalidation | queue + cron | Platform app + managed queue |
| Client sites | One custom Next.js app per client in `sites/<slug>`, built on the Platform SDK | client's own domain | Separate Vercel project each |
| Platform SDK | Typed TypeScript client + React helpers (SEO, forms, chatbot widget, booking widget, image loader) | `packages/sdk` | Shared package |
| Integration API | Licence and subscription checks for sector products; later single sign-on | `api.<platform-domain>/v1/integrations` | Platform app |

### Key architecture rules

- **ARC-001** MUST: one PostgreSQL database for the Platform; every client-owned row carries `site_id` (and `client_id` where relevant) and is filtered by it in every query. PostgreSQL Row Level Security is enabled as a second guard.
- **ARC-002** MUST: client sites never connect to the database. They only use the Content API and Public Write API with a per-site key.
- **ARC-003** MUST: a client site keeps working if the Platform is briefly down, because pages are statically generated and cached; only forms, chat and bookings pause.
- **ARC-004** MUST: content edits reach the live site within 60 seconds through on-demand revalidation (the Platform calls each site's revalidate endpoint with a signed token). No rebuild is needed for content changes.
- **ARC-005** MUST: a code change to one client site deploys only that site.
- **ARC-006** SHOULD: no Vercel-only APIs inside client sites beyond standard Next.js features, so sites can move to another host later.
- **ARC-007** MUST: sector products keep their own databases. They talk to the Hub only through the Integration API.

## SPEC-06 Client onboarding and site provisioning

Onboarding is a five-step Hub wizard followed by an automated job. The only manual step left is designing and coding the client's front end; everything around it is generated.

### Onboarding wizard (Hub)

1. **Client** — legal name, brand name, GSTIN (optional, validated format), billing address with state (decides CGST+SGST vs IGST), primary contact, client owner's name, email and mobile.
2. **Plan** — plan, billing cycle (monthly or yearly), setup fee, start date, add-ons, included credits, discount. Creates a draft setup-fee invoice and the subscription.
3. **Site** — site name, slug (lowercase, unique, used for folder and staging URL), industry preset, timezone (default Asia/Kolkata), language (default en-IN).
4. **Domain** — one of: client owns a domain (enter it); register a domain for the client (record registrar, cost, expiry); staging subdomain only for now.
5. **Review and create** — summary, then Create. The owner gets an invitation email once the site reaches Staging.

### What the provisioning job does

1. Writes the client, site, subscription and wallet records in one transaction.
2. Seeds content from the industry preset (enabled content types, sample pages, settings, menu).
3. Generates the site's API key (read), public key (browser-safe, write-limited) and revalidation secret; stores them hashed or encrypted.
4. Dispatches the GitHub workflow `scaffold-site` with the slug: it copies `templates/starter` to `sites/<slug>`, fills `site.config.ts`, and opens a pull request.
5. Creates the Vercel project `site-<slug>` through the Vercel API, sets env vars (`PLATFORM_API_URL`, `SITE_ID`, `SITE_API_KEY`, `SITE_PUBLIC_KEY`, `REVALIDATE_SECRET`) and the Mumbai function region.
6. Adds the staging domain `<slug>.sites.<platform-domain>` and, if given, the client domain.
7. When the pull request merges, CI deploys the site. The Hub receives the Vercel deployment webhook and moves the site to Staging.
8. A domain check job polls DNS every 10 minutes for 72 hours; when records match, the site moves to Live and the Hub notifies the owner.

Each step is idempotent and logged; a failed step can be retried from the Hub without repeating finished steps.

### Site lifecycle

> Diagram (transcribed): Site lifecycle, 7 states. A site only goes live after its build passes and its domain verifies.
> - Draft -(create)-> Provisioning -(deployed)-> Staging -(DNS ok)-> Live
> - Provisioning -(error)-> Failed -(retry)-> Provisioning
> - Live -(unpaid past grace)-> Suspended -(paid)-> Live
> - Suspended -(cancelled or 90 days suspended)-> Archived

A suspended site shows a neutral "temporarily unavailable" page (no mention of payment). Content, enquiries and data are kept. Archiving removes the Vercel project and domains but keeps data for 90 more days before permanent deletion (Owner-confirmed).

### Industry presets

| Preset | Content types switched on | Typical add-ons |
| --- | --- | --- |
| Construction and infrastructure | Services, Projects (with status, location, gallery), Equipment, Clients, Certifications, Careers | Enquiries, WhatsApp alerts, chatbot |
| Tours and travel | Tour packages (itinerary days, price, inclusions), Destinations, Departures, Reviews | Bookings, chatbot, WhatsApp |
| Hospital and clinic | Departments, Doctors (with OPD timings), Facilities, Health packages, Notices | Appointments, SMS, chatbot |
| School and coaching | Courses, Faculty, Notices, Events, Admissions, Results highlights | Enquiries, SMS, newsletter |
| Hotel and restaurant | Rooms, Menu, Offers, Events, Amenities | Bookings, WhatsApp |
| Professional services | Services, Team, Case studies, Insights | Bookings, blog, newsletter |
| Generic business | Services, Team, Gallery, FAQs | Enquiries |

Presets are data, not code: an Admin can add or edit presets in the Hub. Built-in content types (pages, banners, testimonials, gallery, FAQs, team, blog) are available to every preset.

## SPEC-07 Content model and client Dashboard

Content is schema-driven: each site has a content schema, stored in the Platform and edited in the Hub, that lists its pages, sections and collections with typed fields. The Dashboard draws its editing forms from that schema, and the SDK generates matching TypeScript types for the site's code. A designer can therefore lay out any custom page while the client edits it through plain forms.

### Building blocks

| Concept | What it is | Example |
| --- | --- | --- |
| Singleton | One record with fixed fields, edited as a form | Home page, About page, Site settings |
| Section | A named group of fields inside a singleton, shown as a card in the form | Home → Hero, Stats strip, Why us |
| Collection | A list of records of one type | Projects, Tour packages, Doctors |
| Built-in collection | A collection the Platform ships with a fixed schema and SDK helpers | Testimonials, FAQs, Team, Gallery, Blog posts, Banners, Notices |
| Custom collection | A collection defined per site in the Hub schema editor | Equipment fleet, Departures, Health packages |
| Free page | A client-created page with a title, rich text and SEO, rendered by the site's generic page template | Privacy policy, Careers, any landing page |
| Menu | Ordered, nestable links to pages, collection items or URLs | Header, Footer |

### Field types

| Field type | Stored as | Notes |
| --- | --- | --- |
| Short text | string | Optional max length and pattern |
| Long text | string | Plain multi-line |
| Rich text | JSON (TipTap document) + rendered HTML | Headings, lists, links, bold/italic, images, tables; no raw HTML from clients |
| Number, Price (INR) | decimal | Price shows ₹ and Indian grouping (1,25,000) |
| Toggle | boolean |  |
| Date, Date and time | timestamptz | Stored UTC, shown in site timezone |
| Select, Multi-select | string / string[] | Options defined in schema |
| Image, Gallery | media ID / media ID[] | Alt text required |
| File | media ID | PDF brochures, price lists |
| Video | URL | YouTube/Vimeo URL validated |
| Link | object | Internal page/item or external URL, open-in-new-tab flag |
| Reference | ID / ID[] | Points to another collection (e.g. Project → Services) |
| Repeater | array of objects | Lists of sub-fields (itinerary days, stats, FAQs on a page) |
| Group | object | Groups fields visually |
| Location | object | Address, latitude, longitude, Google Maps link |
| Colour | string | Hex, for things like a promo banner background |
| Slug | string | Auto from title, unique within collection |

Every collection record also has: status (draft, published, scheduled, archived), publish date, sort order, featured flag, SEO group (title, description, social image, no-index), created/updated by and at.

### Content rules

- **CMS-001** MUST: drafts and publishing. Clients edit a draft; Publish copies it to the live version and triggers revalidation. Scheduled publishing is supported with a minute-level job.
- **CMS-002** MUST: version history keeps the last 20 published versions per record; any version can be previewed and restored.
- **CMS-003** MUST: live preview. A Preview button opens the real site in Next.js draft mode on a signed, 30-minute URL.
- **CMS-004** MUST: schema changes never delete data silently. Removing a field hides it; data stays until an Admin purges it. Renames are migrations run by the Hub.
- **CMS-005** MUST: field-level validation from the schema runs on both the Dashboard and the API.
- **CMS-006** MUST: `bun platform types pull <slug>` generates TypeScript types for a site from its schema; the SDK functions are typed with them.
- **CMS-007** SHOULD: schema editor has "copy from preset" and "copy from another site" to save time.
- **CMS-008** MUST: content edit lock. If two users open the same record, the second sees who is editing and can only read until the first leaves or 10 minutes pass.

### Media library

- **MED-001** MUST: upload by drag-and-drop or phone camera; images up to 10 MB, documents up to 25 MB, types allow-listed (jpg, png, webp, avif, gif, svg sanitised, pdf, docx, xlsx).
- **MED-002** MUST: on upload, strip EXIF location data, create a blurred placeholder, record width/height, and convert large images to WebP; originals kept.
- **MED-003** MUST: alt text required before an image can be used on a published record.
- **MED-004** MUST: per-site storage quota from the plan; uploads stop with a clear message at 100%; warnings at 80% and 95%.
- **MED-005** SHOULD: folders and tags, search by name/alt text, "where used" list, and block deletion of media in use.

### Dashboard: navigation and screens

| Area | What the client does there |
| --- | --- |
| Overview | Site status, new enquiries, today's bookings, credits left, recent edits, quick links to the most-edited pages |
| Pages | Edit singletons (Home, About…) section by section; manage free pages |
| Collections | One menu item per enabled collection, list with search, filters, bulk publish, drag to reorder |
| Media | Library, uploads, storage usage |
| Menus | Header and footer navigation |
| Enquiries | Inbox of form submissions and chatbot leads, status, assignee, notes, export CSV |
| Bookings | Calendar and list, confirm/reschedule/cancel, availability settings |
| Blog | Posts, categories, authors |
| Newsletter | Subscribers, campaigns, send, results |
| Chatbot | Persona, knowledge, test chat, transcripts, lead capture |
| Messaging | SMS/WhatsApp alert rules, recipients, templates, delivery log |
| SEO | Defaults, per-page overview with warnings, redirects, sitemap status |
| Settings | Business details, contact, hours, social links, logo, favicon, announcement bar, analytics IDs, form recipients |
| Users | Invite, roles, remove, transfer ownership |
| Billing | Plan, renewal date, credit balance and usage, invoices (download PDF), payment history, request top-up |
| Support | Raise and track tickets |
| Activity | Who changed what, when |

Menu items for add-ons not on the client's plan are shown with a short "Available on request" panel that creates a lead in the Hub, so the Dashboard also sells upgrades.

## SPEC-08 Custom site delivery: repo, starter kit, SDK, caching, deploys

A developer building a new client site copies nothing by hand: the starter kit already has data fetching, SEO, forms, chatbot, booking, sitemap, revalidation, preview and security headers wired up. The developer only designs and codes the visual layer.

### Monorepo layout (Turborepo + bun workspaces)

```
platform/
  apps/
    platform/            Hub + Dashboard + APIs + jobs (one Next.js app)
  sites/
    acme-builders/       one custom Next.js app per client
    sky-tours/
  templates/
    starter/             copied to sites/<slug> by scaffold-site
  packages/
    sdk/                 typed Content + Public API client, React hooks
    widgets/             headless + styled chatbot, booking, forms, newsletter
    ui/                  optional shared primitives for client sites (never forces a look)
    ui-app/              design system for the Hub and Dashboard only
    config/              tsconfig, eslint, prettier, tailwind preset
    db/                  Prisma schema + client (used only by apps/platform)
    adapters/            sms, whatsapp, email, ai, storage, dns drivers
    cli/                 `platform` CLI: types pull, site dev, schema diff
  .github/workflows/     ci.yml, deploy-sites.yml, scaffold-site.yml
```

### Starter kit contents (`templates/starter`)

- `site.config.ts` — slug, site ID, locale, timezone, revalidate fallback.
- `lib/platform.ts` — SDK client created from env.
- `app/layout.tsx` — settings, menus, analytics, announcement bar, chatbot widget mount.
- `app/page.tsx` — Home reading the Home singleton.
- `app/[...slug]/page.tsx` — free pages and 404 fallback.
- `app/sitemap.ts`, `app/robots.ts` — generated from published pages and items.
- `app/api/revalidate/route.ts` — verifies HMAC signature, revalidates tags.
- `app/api/draft/route.ts` — enables draft mode from signed preview links.
- `middleware.ts` — redirects from the Platform redirect table; suspended-site page.
- `next.config.ts` — security headers, image loader for Supabase Storage.
- Example components showing every SDK feature, deleted when the real design is built.

### SDK surface (`@platform/sdk`)

| Function / hook | Returns or does |
| --- | --- |
| `getSettings()` | Business details, contact, hours, socials, logo, status |
| `getPage(key)` | A singleton with its sections, typed |
| `getCollection(key, { filter, sort, limit, page })` | Paginated published items |
| `getItem(key, slug)` | One item with references resolved one level |
| `getMenu(key)` | Menu tree |
| `getPosts()`, `getPost(slug)` | Blog |
| `getRedirects()` | Redirect table for middleware |
| `buildMetadata(seo, fallback)` | Next.js `Metadata` object with canonical, Open Graph, Twitter |
| `jsonLd.localBusiness()`, `jsonLd.article()`, `jsonLd.faq()` | Structured data |
| `useEnquiryForm(formKey)` | Headless form state, validation, spam check, submit, success/error |
| `useBooking(serviceKey)` | Available slots, hold, confirm |
| `useNewsletter()` | Subscribe with double opt-in |
| `<ChatbotWidget />` | Floating chat; theme from props; headless mode available |
| `<PlatformImage />` | `next/image` wrapper with the right loader and blur placeholder |

All write hooks are headless so every site can style them freely; styled defaults exist in `@platform/widgets`.

### Rendering and caching

- **SITE-001** MUST: pages are statically rendered and cached with Next.js tags: `site:<id>`, `page:<key>`, `collection:<key>`, `item:<key>:<slug>`, `settings`, `menu:<key>`.
- **SITE-002** MUST: on publish, the Platform sends a signed POST to the site's `/api/revalidate` with the affected tags; retries 5 times with backoff; failures show in the Hub.
- **SITE-003** MUST: a fallback time-based revalidation of 1 hour catches any missed webhook.
- **SITE-004** MUST: the Content API sets `Cache-Control` for CDN caching and returns `ETag`s; responses for one site never include another site's data.
- **SITE-005** MUST: performance budget per site: Lighthouse mobile Performance 90+, Accessibility 95+, SEO 100, Largest Contentful Paint under 2.5 s on 4G. CI runs Lighthouse on the preview and fails the deploy below budget (override allowed with a reason).

### Build and deploy pipeline

1. Pull request: CI type-checks, lints and builds only the changed sites (Turborepo filters), then deploys Vercel previews and posts their links on the pull request.
2. Merge to `main`: `deploy-sites.yml` deploys each changed site to production with the Vercel CLI, using the project ID read from the Hub's internal deploy-target endpoint.
3. A change in `packages/*` redeploys every dependent site in batches of 10, starting with one canary site; the rollout stops if the canary fails a health check.
4. Every deploy is reported to the Hub through Vercel webhooks (building, ready, error) and shown on the site's Deployments tab, with one-click rollback to the previous deployment.
5. The Hub's Redeploy button dispatches the same workflow for a single site.

- **DEP-001** MUST: deploy credentials live only in GitHub Actions secrets and the Platform's encrypted settings, never in site code.
- **DEP-002** MUST: a failed build of one site never blocks other sites' deploys.

## SPEC-09 Domains, SSL and DNS

Every site gets a staging address `<slug>.sites.<platform-domain>` immediately, and one or more custom domains when ready. Domains are either owned by the client and connected (default) or registered by Ujjwal for the client as a resold service (D-012). SSL is always automatic through Vercel.

### Connecting a client-owned domain

1. Operator (or client owner, from Settings → Domain) enters the domain, e.g. `acmebuilders.in`. The Platform adds both `acmebuilders.in` and `www.acmebuilders.in` to the site's Vercel project and picks one as primary (default: apex) with a permanent redirect from the other.
2. The Hub reads the required records from the Vercel domain configuration API and shows them as a copy-ready table (type, name, value), plus short registrar-specific instructions for GoDaddy, Hostinger, BigRock, Namecheap and Cloudflare.
3. If Vercel requires ownership proof (domain used elsewhere on Vercel), the TXT verification record is shown too.
4. A check job runs every 10 minutes for 72 hours, then hourly for 7 days. Status moves through Pending DNS → Verifying → Active (SSL issued) or Misconfigured (with the exact wrong record shown).
5. An email/WhatsApp-ready message with the records can be sent to the client's IT person in one click.

- **DOM-001** MUST: never ask clients to change MX, SPF, DKIM or DMARC records. The Hub warns if a client's registrar change removed their mail records (checked by reading MX before and after).
- **DOM-002** MUST: a domain can be attached to only one site at a time across the Platform.
- **DOM-003** MUST: a daily job re-checks every Active domain; a domain that stops resolving to Vercel raises a Hub alert and notifies the client owner.
- **DOM-004** MUST: removing a domain removes it from Vercel and keeps a record in the domain history.
- **DOM-005** SHOULD: support extra aliases (e.g. an old domain) that redirect to the primary with 301s, keeping SEO.

### Domains registered for clients (resold)

- **DOM-010** MUST: record registrar, registrant name (always the client's legal name), purchase date, expiry date, cost price, sale price and auto-renew flag.
- **DOM-011** MUST: renewal reminders to Ujjwal at 60, 30, 14 and 7 days before expiry, and a renewal invoice to the client 30 days before expiry.
- **DOM-012** MUST: if the client leaves, the Hub produces a transfer checklist (unlock, EPP/auth code, registrant confirmation), because the domain belongs to the client.
- **DOM-013** MAY: in a later phase, register and renew automatically through a registrar API.

### Platform domains

| Address | Purpose |
| --- | --- |
| `<platform-domain>` | Ujjwal's marketing site (can itself be a site on the Platform) |
| `hub.<platform-domain>` | Hub |
| `app.<platform-domain>` | Client Dashboard |
| `api.<platform-domain>` | Content, Public, Integration APIs |
| `*.sites.<platform-domain>` | Staging addresses for every client site |
| `status.<platform-domain>` | Public status page |

The Dashboard MAY later be offered white-labelled on the client's own subdomain (e.g. `admin.acmebuilders.in`); the routing is designed so this needs no rewrite.

## SPEC-10 Integrations and add-ons

All paid usage goes through one credit wallet per client, and all outside vendors sit behind adapters that run in `mock` mode until real vendors are chosen. So every add-on can be built, tested and demoed end to end today, and switching to a real vendor later is a config change plus one driver file.

### Vendor adapters

| Channel | Interface (in `packages/adapters`) | Drivers now | Drivers later |
| --- | --- | --- | --- |
| SMS | `send({ to, templateKey, vars, senderId }) → { providerMessageId, status }` | `mock` | MSG91 or other DLT provider |
| WhatsApp | `sendTemplate({ to, templateName, lang, vars })`, `sendText()` | `mock` | MSG91, Meta Cloud API, or BSP |
| Email | `send({ to, subject, html, text, replyTo, headers })` | `mock`, `zeptomail` | — |
| AI chat | `chat({ system, messages, maxTokens }) → { text, usage }` | `mock` | OpenAI, Google Gemini |
| Embeddings | `embed(texts[]) → vectors` | `mock` (deterministic hash vectors) | OpenAI, Google |
| Captcha | `verify(token, ip)` | `mock` (always pass) | Cloudflare Turnstile |

- **ADP-001** MUST: driver chosen per channel by env: `SMS_DRIVER`, `WHATSAPP_DRIVER`, `EMAIL_DRIVER`, `AI_DRIVER`, `EMBED_DRIVER`, `CAPTCHA_DRIVER`.
- **ADP-002** MUST: the `mock` driver sends nothing, writes the full payload to the message log, and returns static values from env: `MOCK_SMS_MESSAGE_ID`, `MOCK_SMS_STATUS` (default `delivered`), `MOCK_WHATSAPP_MESSAGE_ID`, `MOCK_WHATSAPP_STATUS`, `MOCK_AI_REPLY`, `MOCK_EMAIL_MESSAGE_ID`. Setting a status to `failed` lets testers exercise failure paths.
- **ADP-003** MUST: mock mode still consumes credits exactly like real mode, so billing is tested before vendors exist.
- **ADP-004** MUST: the Hub shows a visible "Mock" badge on any channel running the mock driver, and production refuses to start with a mock driver unless `ALLOW_MOCK_IN_PRODUCTION=true`.
- **ADP-005** MUST: every outbound message is logged with site, channel, recipient (masked in lists), template, status, provider ID, credits used and timestamps; delivery-status webhooks update it later.

### Credits

- **CRD-001** MUST: one wallet per client, shared by all its sites; every use records which site and feature spent it.
- **CRD-002** MUST: by default 1 credit = 1 call: one SMS sent, one WhatsApp message sent, one AI chatbot reply. Each action's credit weight is configurable in the Hub (e.g. set a long SMS to 2) without code.
- **CRD-003** MUST: wallet balance = plan's monthly included credits (reset each billing cycle; rollover off by default, configurable per plan) + purchased credits (never expire unless the plan says so). Included credits are spent first.
- **CRD-004** MUST: credits are recorded in an append-only ledger (grant, purchase, consume, refund, adjust, expire). The balance is derived from the ledger; consumption is atomic so two calls cannot spend the same credit.
- **CRD-005** MUST: at zero balance, paid actions degrade gracefully: chatbot switches to a "leave your details" form, SMS/WhatsApp alerts fall back to email (free). Nothing breaks on the public site.
- **CRD-006** MUST: low-balance alerts to the client owner and Hub at 20% and 5%, and at zero.
- **CRD-007** MUST: top-ups are added in the Hub when a payment is recorded (credit packs defined in the plan catalogue), and appear on the GST invoice.

### Enquiries (forms)

- **ENQ-001** MUST: forms are defined per site in the schema (fields, required, options, recipients, auto-reply), submitted through `useEnquiryForm` to the Public Write API.
- **ENQ-002** MUST: spam protection: honeypot field, captcha adapter, rate limit of 5 submissions per IP per 10 minutes per site, duplicate detection within 2 minutes.
- **ENQ-003** MUST: each enquiry stores page URL, referrer, UTM parameters, device type and consent text accepted; IP is stored hashed.
- **ENQ-004** MUST: inbox with statuses New → Contacted → Qualified → Won / Lost, assignee, internal notes, follow-up date, search, filters, CSV export (Owner/Admin only).
- **ENQ-005** MUST: notifications per form: email (free), SMS and/or WhatsApp (credits) to chosen staff; optional auto-reply to the visitor by email or WhatsApp.
- **ENQ-006** SHOULD: one-tap "Call" and "WhatsApp" buttons on each enquiry for front-desk staff on phones.

### Bookings and appointments

- **BKG-001** MUST: bookable services with duration, buffer, capacity per slot, price shown (information only), location or online, and staff/resource (e.g. a doctor, a site engineer).
- **BKG-002** MUST: weekly availability per service/resource, holidays and blackout dates, minimum notice (default 2 hours), booking window (default 60 days), all in the site's timezone.
- **BKG-003** MUST: no double booking: slot capacity enforced inside a database transaction with a unique constraint.
- **BKG-004** MUST: confirmation mode per service: instant or needs staff approval.
- **BKG-005** MUST: visitor gets confirmation with a calendar (.ics) file and a secure link to cancel or reschedule; reminders 24 hours and 2 hours before by WhatsApp/SMS (credits) or email (free).
- **BKG-006** MUST: Dashboard calendar (day/week/month) and list views, manual booking entry for phone bookings, no-show marking, CSV export.
- **BKG-007** MAY (later): online payment or deposit at booking.

### Blog and newsletter

- **BLG-001** MUST: posts with title, slug, cover image, excerpt, rich text, categories, tags, author, reading time, scheduled publishing, SEO, and RSS feed at `/rss.xml` via the SDK.
- **NWS-001** MUST: subscribers with double opt-in, source, consent timestamp, status; one-click unsubscribe with `List-Unsubscribe` headers; import CSV only with a consent declaration.
- **NWS-002** MUST: campaigns built from a post or written fresh, test send, schedule, send in batches through the email adapter, and show delivered, opened, clicked, unsubscribed.
- **NWS-003** MUST: monthly email cap per plan; newsletter emails cost 0 credits by default (weight configurable), to keep email cheap for clients.

### AI chatbot

- **BOT-001** MUST: the knowledge base is built automatically from the site's published pages, collections, FAQs and settings, plus extra Q&A pairs and uploaded PDFs added by the client. Re-indexed on every publish.
- **BOT-002** MUST: retrieval-augmented answers: content split into chunks, embedded, stored in PostgreSQL with the pgvector extension, filtered by `site_id`; top matches passed to the AI adapter.
- **BOT-003** MUST: answers only from the site's knowledge. If unsure, it says so and offers to take the visitor's name and phone number, which creates an enquiry. It never invents prices, availability, medical or legal advice.
- **BOT-004** MUST: settings: bot name, greeting, tone, suggested questions, languages (English, Hindi, Hinglish), business-hours handoff message, WhatsApp handoff link, colours via widget props.
- **BOT-005** MUST: 1 credit per AI reply; limits of 20 replies per conversation and 30 replies per IP per hour; the widget shows "AI assistant" clearly.
- **BOT-006** MUST: transcripts searchable in the Dashboard, kept 180 days, with the lead linked to its enquiry. Personal data typed by visitors is masked in logs sent to the AI vendor where possible.
- **BOT-007** MUST: a "Test chat" screen in the Dashboard that does not spend credits (capped at 50 tests a day).

### SMS and WhatsApp alerts

- **MSG-001** MUST: alert rules per site: event (new enquiry, new booking, booking cancelled, chatbot lead, low credits) → channel → recipients → template.
- **MSG-002** MUST: templates have variables (`{{name}}`, `{{phone}}`, `{{service}}`, `{{date}}`) and store the vendor references a real provider will need: DLT template ID, sender ID, WhatsApp template name and language.
- **MSG-003** MUST: visitor-facing messages respect opt-out (STOP) and quiet hours of 9 pm to 9 am IST, except instant booking confirmations.

### Analytics and tracking

- **ANL-001** MUST: Settings accept Google Analytics 4 ID, Google Tag Manager ID, Meta Pixel ID and Google Search Console verification; the starter loads them only after cookie consent.
- **ANL-002** MUST: the Dashboard Overview shows Platform-owned numbers: enquiries, bookings, chats, newsletter sign-ups by week, and top pages that produced enquiries.

## SPEC-11 Hub: clients, plans, subscriptions, billing, support

The Hub runs the business: who the clients are, what they pay for, what they owe, what they have paid, and what they need help with. Money moves outside the system (D-008), so the Hub's job is to raise correct GST invoices, record payments accurately, chase dues automatically and suspend or restore service without manual work.

### Hub screens

| Screen | Purpose |
| --- | --- |
| Home | MRR, ARR, outstanding, overdue by age, renewals in the next 30 days, sites by status, failed deploys, domain alerts, open tickets |
| Clients | List and 360° view: contacts, sites, subscriptions, invoices, payments, credits, tickets, activity, notes |
| Sites | Status, domains, deployments, schema editor, env vars, revalidation log, View as client |
| Plans and add-ons | Plan catalogue, add-ons, credit packs, credit weights, presets |
| Subscriptions | Active, due, in grace, suspended, cancelled |
| Invoices | Draft, issued, partly paid, paid, overdue, cancelled; credit notes |
| Payments | Record, allocate, receipts |
| Domains | All domains across clients, statuses, resold domains and expiries |
| Messages | Outbound message log across sites, failures, mock badge |
| Support | Ticket queue and SLAs |
| Products | Sector product licences (ePadm, hotelManagerApp) and Integration API keys |
| Reports | Revenue, GST summary, aging, credit usage, churn; CSV/Excel export |
| Settings | Business profile, GSTIN, invoice series, bank/UPI details shown on invoices, vendor drivers, email templates, staff users |
| Audit log | Every change by every user, filterable, exportable |

### Plans and subscriptions

- **PLN-001** MUST: a plan has name, price per month and per year, setup fee default, included features (flags), limits (sites, client users, storage GB, monthly emails, forms, collections), monthly included credits, credit rollover rule, support level, and status (active, hidden, retired). Plans are versioned; existing subscribers keep their version until moved.
- **PLN-002** MUST: add-ons (chatbot, messaging, bookings, newsletter, extra storage, extra site, priority support) are priced separately and switch features on.
- **PLN-003** MUST: per-client overrides: custom price, discount (% or fixed, with end date), extra credits, extra limits; each override needs a reason and is audited.
- **SUB-001** MUST: subscriptions are monthly or yearly, renew automatically (an invoice is raised; payment is still manual), with start date, next renewal date and status: Active → Due → Grace → Suspended → Cancelled.
- **SUB-002** MUST: renewal invoice is issued 7 days before the renewal date. Reminders go to the client owner and billing contact on day −7, 0, +3, +7 and +14 by email (and WhatsApp when the messaging vendor is live).
- **SUB-003** MUST: grace period default 15 days (configurable per plan and per client). After grace, linked sites move to Suspended automatically unless Ujjwal has set a "hold" with a reason and date.
- **SUB-004** MUST: recording a payment that clears the overdue invoice restores suspended sites within 1 minute.
- **SUB-005** MUST: upgrades apply immediately with a prorated invoice for the rest of the cycle; downgrades apply at the next renewal, and the Hub warns if current usage exceeds the new limits.

### GST invoices

- **INV-001** MUST: invoices follow Indian GST rules: supplier name, address and GSTIN; client name, address, state and GSTIN if any; invoice number unique per financial year and at most 16 characters (default series `WS/26-27/0001`); date; place of supply; SAC code per line; taxable value; CGST + SGST for same-state clients or IGST for other states; total in figures and words; signature block.
- **INV-002** MUST: GST can be switched off in Settings while Ujjwal is not GST-registered; invoices then show no tax and no GSTIN.
- **INV-003** MUST: default SAC codes are editable per line type (setup, subscription, add-ons, domain, credits). Proposed defaults: 998314 for design/development and 998315 for hosting — to be confirmed with Ujjwal's CA.
- **INV-004** MUST: issued invoices are immutable. Corrections use a credit note linked to the original.
- **INV-005** MUST: invoice PDF is generated server-side, stored, emailed, and downloadable by the client from the Dashboard.
- **INV-006** SHOULD: the PDF shows a UPI QR code (from the configured UPI ID and the exact amount) and bank details, so clients can pay quickly.

- **INV-007** MUST: until real business details are entered, Settings is seeded with obvious dummy values (business name `DUMMY BUSINESS NAME`, GSTIN `DUMMY-GSTIN-0000`, address `DUMMY ADDRESS`, bank and UPI `DUMMY`). While any dummy value remains: a red banner on every Hub page says "Business details are dummy values — invoices are not valid"; every invoice, receipt and credit note PDF carries a diagonal "DUMMY — NOT A VALID INVOICE" watermark and a red header strip; emails carrying them have `[DUMMY]` in the subject; and the Hub blocks emailing invoices to clients unless the Owner ticks "send anyway (test)". Each setting has an `isDummy` flag, cleared only when the field is edited.
- **INV-008** MUST: with GST registration off (INV-002), documents are titled "Invoice" with no tax lines; switching registration on requires GSTIN and effective date, and applies only to invoices issued after that date.

### Recording payments

- **PAY-001** MUST: record amount, date, mode (UPI, NEFT/IMPS/RTGS, cheque, cash, other), reference number, optional proof file, and who recorded it.
- **PAY-002** MUST: allocate one payment across several invoices, or part of an invoice; unallocated amounts stay as client advance.
- **PAY-003** MUST: record TDS deducted by the client (amount and section) so the invoice counts as settled when payment + TDS = total.
- **PAY-004** MUST: a receipt PDF is created and emailed on each recorded payment.
- **PAY-005** MUST: deleting a payment is not allowed; it can be reversed with a reason, which re-opens the invoice and is audited.

### Support and change requests

- **SUP-001** MUST: tickets with category (content help, bug, domain, billing, change request), priority, status (Open, Waiting on client, In progress, Resolved, Closed), attachments, internal notes, and email notifications both ways.
- **SUP-002** MUST: first-response targets by plan (proposed: Basic 2 working days, Growth 1 working day, Pro 4 working hours) with breach warnings in the Hub.
- **SUP-003** MUST: a change request can be quoted inside the ticket; once the client accepts, the Hub raises a one-off invoice for it.
- **SUP-004** SHOULD: saved replies and a small help centre (articles shown inside the Dashboard).

### Client exit

- **EXT-001** MUST: each client record holds its exit terms: `content_export` (always on) and `source_licence` (off, or on with a price). The default comes from Settings.
- **EXT-002** MUST: content + media export: one click in the Hub (or by the Client owner in the Dashboard) produces a ZIP with all content as JSON and CSV, all media files, enquiries, bookings and subscribers as CSV, and a README. Link valid 7 days.
- **EXT-003** MUST: source licence: when sold, the Hub raises the one-time invoice; once paid, it produces a ZIP of `sites/<slug>` with the SDK replaced by a standalone adapter that reads from the exported JSON, so the site can run anywhere without the Platform.
- **EXT-004** MUST: on exit, the Hub runs a checklist: final invoice, exports delivered, domain transfer (if resold), Vercel project and domains removed, data deleted after 90 days (PRV-004).

## SPEC-12 Sector product integration contract

ePadm, hotelManagerApp and any future product keep their own database, stack and user accounts. They plug into the Hub for one thing only: knowing whether a tenant is licensed, for which plan and features, until when. The Hub bills those licences exactly like website subscriptions, so one client can hold a website and an ePadm licence on one invoice.

### How it works

1. In the Hub, a Product is registered (e.g. `epadm`) with its plans and feature keys.
2. A client's licence links the Hub client to the product's own tenant ID (e.g. ePadm school code `IPS-MOH`).
3. The product calls the Integration API server-to-server to read the licence, and receives signed webhooks when it changes.
4. The product enforces the licence itself (e.g. ePadm makes modules read-only when lapsed, as ePadm already plans).
5. The product may report usage (students, rooms, outlets) for usage-based pricing.

### Endpoints

| Method and path | Purpose |
| --- | --- |
| `GET /v1/integrations/licences/{externalTenantId}` | Licence: status, plan, features, limits, validUntil, graceUntil |
| `GET /v1/integrations/licences?updatedSince=` | Bulk sync for products that cache licences |
| `POST /v1/integrations/usage` | Report usage figures with an idempotency key |
| `POST /v1/integrations/tenants` | Product asks the Hub to link a newly created tenant to a client (needs Owner approval in the Hub) |

Licence statuses: `active`, `grace`, `suspended`, `cancelled`, `trial`.

### Contract rules

- **INT-001** MUST: each product authenticates with its own API key (sent as a bearer token, hashed in the Hub, rotatable, scoped to that product only).
- **INT-002** MUST: webhooks to the product (`licence.updated`, `licence.suspended`, `licence.restored`) are signed with HMAC-SHA256 over the raw body plus a timestamp, retried with backoff for 24 hours, and replay-protected (reject if older than 5 minutes).
- **INT-003** MUST: products cache the licence for 15 minutes and, if the Hub is unreachable, keep the last known licence for up to 72 hours before restricting access. An outage of the Hub must never lock schools or hotels out.
- **INT-004** MUST: no personal data of the product's end users (students, guests) is sent to the Hub. Usage reports carry counts only.
- **INT-005** MUST: the API is versioned (`/v1`); breaking changes need a new version and 6 months' overlap.
- **INT-006** MAY (later): single sign-on so a client owner moves from the Dashboard into ePadm without logging in again (OpenID Connect, Hub as identity provider for client owners only).

## SPEC-13 Data model

One PostgreSQL database, managed with Prisma, holds every client's data in shared tables. Tenant isolation comes from a `site_id` or `client_id` column on every tenant table, checked in code and enforced again by PostgreSQL Row Level Security. Content records are stored as validated JSONB against the site's schema, so new fields never need a database migration.

### Conventions

- **DB-001** MUST: primary keys are UUID v7 (time-sortable); public-facing references use short prefixed IDs (`cli_`, `site_`, `inv_`).
- **DB-002** MUST: every table has `created_at`, `updated_at`; tenant tables have `client_id` and/or `site_id`, indexed first in composite indexes.
- **DB-003** MUST: money is stored as integer paise (`BigInt`), never floats; currency INR.
- **DB-004** MUST: soft delete (`deleted_at`) for clients, sites, users, content, media; hard delete only by scheduled purge jobs.
- **DB-005** MUST: Row Level Security on every tenant table. The Platform connects with a restricted role; each request sets `app.site_ids` / `app.client_id` / `app.is_staff` with `set_config` inside its transaction, and policies compare against them.
- **DB-006** MUST: secrets (vendor keys, site keys, revalidate secrets) are encrypted with AES-256-GCM using a key from env, or stored as hashes where only comparison is needed.
- **DB-007** MUST: personal data columns (phone, email in enquiries and bookings) are clearly marked in the schema with a `/// @pii` comment so exports and deletion jobs can find them.

### Entities

| Area | Entity | Key fields |
| --- | --- | --- |
| Identity | `StaffUser` | name, email, password hash, MFA secret, role, status, last login |
| Identity | `ClientUser` | client, name, email, phone, password hash, MFA, status |
| Identity | `SiteMembership` | client user, site, role |
| Identity | `Session`, `Invitation`, `PasswordReset` | token hash, expiry, user, IP, user agent |
| Business | `Client` | legal name, brand name, GSTIN, billing address, state code, owner user, status, notes |
| Business | `Contact` | client, name, role (billing, technical), email, phone |
| Business | `Site` | client, slug, name, preset, status, timezone, locale, Vercel project ID, keys (encrypted), storage used |
| Business | `Domain` | site, hostname, primary, status, records snapshot, verified at, resold flag, registrar, expiry, cost, price |
| Business | `Deployment` | site, Vercel deployment ID, commit, status, URL, started/finished, triggered by |
| Content | `ContentSchema` | site, version, definition (JSONB), published at |
| Content | `ContentEntry` | site, type key, kind (singleton/collection/free page), slug, status, data (JSONB), draft data (JSONB), SEO (JSONB), sort, publish at, locale |
| Content | `ContentVersion` | entry, version number, data snapshot, published by, at |
| Content | `Menu` | site, key, items (JSONB tree) |
| Content | `Media` | site, path, mime, size, width, height, alt, blur hash, folder, tags, uploaded by |
| Content | `Redirect` | site, from path, to path, code (301/302) |
| Engagement | `Form`, `Enquiry`, `EnquiryNote` | site, fields, data (JSONB), status, assignee, source URL, UTM, consent, hashed IP |
| Engagement | `BookingService`, `Availability`, `BlackoutDate`, `Booking` | site, duration, capacity, slot start/end, status, visitor details, manage-token hash |
| Engagement | `Subscriber`, `Campaign`, `CampaignSend` | site, email, status, consent at, campaign content, counts |
| Engagement | `KnowledgeChunk` | site, source type/ID, text, embedding `vector(1536)` |
| Engagement | `ChatConversation`, `ChatMessage` | site, visitor ID, messages, lead enquiry, credits used |
| Engagement | `AlertRule`, `MessageTemplate`, `MessageLog` | site, event, channel, recipients, vendor refs, status, provider ID, credits |
| Billing | `Plan`, `PlanVersion`, `AddOn`, `CreditPack` | prices (paise), limits (JSONB), features (JSONB), included credits |
| Billing | `Subscription`, `SubscriptionItem` | client, plan version, cycle, status, next renewal, overrides |
| Billing | `Invoice`, `InvoiceLine`, `CreditNote` | number, FY, dates, place of supply, lines with SAC, tax split, totals, status, PDF path |
| Billing | `Payment`, `PaymentAllocation` | client, amount, mode, reference, TDS, proof, allocations |
| Billing | `CreditWallet`, `CreditLedgerEntry` | client, entry type, amount, site, feature, reference |
| Products | `Product`, `ProductLicence`, `IntegrationKey`, `UsageReport` | product, client, external tenant ID, status, valid until, key hash |
| Operations | `SupportTicket`, `TicketMessage` | client, site, category, priority, status, SLA due, messages, attachments |
| Operations | `AuditLog` | actor (staff/client/system), impersonating staff, action, entity, before/after diff, IP, at |
| Operations | `Job`, `WebhookDelivery` | type, payload, status, attempts, next run, last error |
| Operations | `Setting` | key, value (JSONB, secrets encrypted) |

### Content storage detail

- **DB-010** MUST: `ContentEntry.data` is validated against the site's current `ContentSchema` with a Zod schema built from the definition, on every write (Dashboard and API).
- **DB-011** MUST: unique index on `(site_id, type_key, slug, locale)`; GIN index on `data` for filtering; partial index on published entries.
- **DB-012** MUST: `ContentSchema` changes create a new version; the Hub shows a diff and the number of records affected before publishing it.

## SPEC-14 API specification

The Platform exposes four API families with different callers and keys. The Hub and Dashboard use Next.js server actions internally and do not need a public API in v1.

| API | Caller | Auth | Rate limit |
| --- | --- | --- | --- |
| Content API `GET /v1/sites/{siteId}/…` | Client site server | `Authorization: Bearer <SITE_API_KEY>` | 600 requests/min per site |
| Public Write API `POST /v1/public/{siteId}/…` | Visitor browser via SDK hooks | `X-Site-Key: <SITE_PUBLIC_KEY>` + Origin check + captcha | Per endpoint, per IP (below) |
| Integration API `/v1/integrations/…` | Sector products | Product API key | 120 requests/min per product |
| Internal API `/v1/internal/…` | GitHub Actions, Vercel webhooks | Signed token / webhook signature | n/a |

### Content API endpoints

| Endpoint | Returns |
| --- | --- |
| `GET /settings` | Site settings, status |
| `GET /pages/{key}` | Singleton with sections |
| `GET /collections/{key}?filter[field]=x&sort=-publishedAt&limit=12&page=2` | `{ items, page, pageSize, total }` |
| `GET /collections/{key}/{slug}` | One item, references resolved one level |
| `GET /free-pages/{slug}` | Free page |
| `GET /menus/{key}` | Menu tree |
| `GET /posts`, `GET /posts/{slug}`, `GET /posts/categories` | Blog |
| `GET /redirects` | Redirect table |
| `GET /sitemap` | All published URLs with `lastModified` |
| `GET /schema/types` | Schema for type generation (developer key only) |

Draft content is returned only when the request carries a valid signed preview token.

### Public Write API endpoints

| Endpoint | Body | Limit per IP |
| --- | --- | --- |
| `POST /forms/{formKey}/submit` | fields, consent, captcha token, page URL, UTM | 5 per 10 min |
| `GET /bookings/{serviceKey}/slots?from=&to=` | — | 60 per min |
| `POST /bookings/{serviceKey}` | slot, visitor details, consent, captcha | 5 per hour |
| `POST /bookings/manage/{token}` | cancel or reschedule | 10 per hour |
| `POST /newsletter/subscribe` | email, consent | 5 per hour |
| `POST /chat/messages` | conversation ID, visitor ID, message | 30 per hour |

### API rules

- **API-001** MUST: JSON over HTTPS only; errors use one shape: `{ error: { code, message, details?, requestId } }` with correct HTTP status codes (400, 401, 403, 404, 409, 422, 429, 500).
- **API-002** MUST: every request gets a `requestId` (returned in `X-Request-Id`) that appears in logs.
- **API-003** MUST: write endpoints accept an `Idempotency-Key` header; repeats within 24 hours return the first result.
- **API-004** MUST: CORS on the Public Write API allows only the site's verified domains and staging domain.
- **API-005** MUST: input validated with Zod; unknown fields rejected; strings trimmed and length-capped.
- **API-006** MUST: an OpenAPI 3.1 document is generated from the Zod schemas and published to developers at `api.<platform-domain>/docs` (behind staff login).
- **API-007** MUST: outgoing webhooks (revalidation, product licence events) are signed with HMAC-SHA256: header `X-Signature: t=<unix>,v1=<hex>` over `<t>.<raw body>`.

## SPEC-15 Security, privacy and compliance

The Platform holds personal data of many businesses' customers, so one leak would hurt every client at once. Security is built in from P0, not added at the end, and the Platform is designed to meet India's Digital Personal Data Protection Act before its main obligations take effect on 13 May 2027.

### Authentication and sessions

- **SEC-001** MUST: email + password login for staff and client users; passwords hashed with Argon2id; minimum 10 characters; checked against a breached-password list.
- **SEC-002** MUST: MFA required for all Hub staff (authenticator app TOTP) and for Client owners/admins; optional for others. Recovery codes issued once.
- **SEC-003** MUST: sessions are HTTP-only, Secure, SameSite=Lax cookies, server-stored, 12-hour idle timeout for the Hub and 7 days for the Dashboard; users can see and revoke their sessions.
- **SEC-004** MUST: login rate limit (5 failures per 15 minutes per account and per IP), then a 15-minute lock; alert to the user on lockout and on login from a new device.
- **SEC-005** MUST: invitations and password resets use single-use tokens valid for 48 hours and 30 minutes respectively, stored hashed.

### Isolation and access

- **SEC-010** MUST: every server action and route handler resolves the user, their allowed sites, and checks the permission before any query (`requirePermission(siteId, 'content.publish')`).
- **SEC-011** MUST: Row Level Security as a second guard (DB-005). A test suite tries to read every tenant table as the wrong site and must get zero rows.
- **SEC-012** MUST: site API keys are scoped to one site and read-only; public keys can only call Public Write endpoints; all keys rotatable from the Hub with a 24-hour overlap.
- **SEC-013** MUST: media files are stored under `sites/<siteId>/…`; private files (enquiry attachments, invoices) are served only through short-lived signed URLs after a permission check.

### Application security

- **SEC-020** MUST: security headers on Platform and every site: Content-Security-Policy, Strict-Transport-Security (2 years, preload), X-Content-Type-Options, Referrer-Policy, Permissions-Policy, frame-ancestors restrictions.
- **SEC-021** MUST: rich text sanitised on save and on render (allow-list of tags); SVG uploads sanitised; no client-supplied HTML or scripts.
- **SEC-022** MUST: CSRF protection for server actions (Next.js origin checks) and for any form posts.
- **SEC-023** MUST: AI chatbot hardened against prompt injection: system prompt is not revealed, knowledge text is treated as data, tool use disabled, output length capped, and replies stripped of links not found on the site.
- **SEC-024** MUST: dependency scanning (GitHub Dependabot + `bun audit` in CI), secret scanning, and a weekly automated dependency update branch.
- **SEC-025** MUST: audit log for every change made by staff or clients, kept 2 years, never editable.

### Privacy (DPDP Act 2023 and Rules 2025)

The DPDP Rules were notified on 13 November 2025, and most operational duties (notices, security safeguards, breach reporting) apply from 13 May 2027 ([Bar & Bench](https://www.barandbench.com/view-point/meity-notifies-final-digital-personal-data-protection-rules-2025), [Legal500](https://www.legal500.com/firms/237811-saga-legal/c-india/news-and-developments/the-privacy-timer-starts-now-analysing-the-dpdp-rules-and-its-18-month-countdown)). For visitor data on client sites, each client is the data fiduciary and the Platform is their data processor; for client users and billing data, Ujjwal's business is the fiduciary.

- **PRV-001** MUST: a data processing agreement is part of every client contract, accepted in the Dashboard by the Client owner at first login (versioned, timestamped).
- **PRV-002** MUST: every form, booking and newsletter sign-up shows a short notice and an unticked consent checkbox with a link to the site's privacy policy; the consent text and time are stored with the record.
- **PRV-003** MUST: the starter kit ships a privacy policy and cookie notice page editable by the client, prefilled with the Platform's processing details.
- **PRV-004** MUST: retention defaults (configurable per site): enquiries 24 months, bookings 24 months after the appointment, chat transcripts 180 days, message logs 12 months, newsletter subscribers until unsubscribed + 30 days; a nightly job deletes or anonymises expired records.
- **PRV-005** MUST: Dashboard tools to find all records about one person (by phone or email), export them, and erase them, to answer access and erasure requests.
- **PRV-006** MUST: a breach response runbook: contain, assess, notify affected clients without delay, and support them to send the detailed report to the Data Protection Board within 72 hours.
- **PRV-007** MUST: all data stored and processed in India (Supabase Mumbai, Vercel functions in Mumbai `bom1`), except calls to AI vendors, which are disclosed in the privacy notice and processing agreement.
- **PRV-008** MUST: no data of a client is ever used to train AI models; vendor settings that allow training are turned off.

### Backups and recovery

- **BCK-001** MUST: daily database backups kept 30 days (Supabase Pro) plus a nightly logical dump to separate storage kept 90 days; storage bucket replicated nightly.
- **BCK-002** MUST: recovery targets: lose at most 24 hours of data (12 hours once point-in-time recovery is enabled), restore within 4 hours.
- **BCK-003** MUST: a restore drill every quarter, recorded in the Hub.
- **BCK-004** SHOULD: per-site export (all content as JSON + media as ZIP) available to the Client owner, so clients are never locked in, which also builds trust.

## SPEC-16 Tech stack, infrastructure, environments, monitoring

The stack reuses what ePadm already runs on, so one set of skills, vendors and runbooks covers both. Only two new pieces are proposed: a hosted Redis for rate limits and caching, and error/uptime monitoring.

### Tech stack

| Layer | Choice | Status |
| --- | --- | --- |
| Language | TypeScript (strict) everywhere | Decided |
| Framework | Next.js App Router (latest stable), React Server Components, server actions | Decided |
| Styling | Tailwind CSS; shadcn/ui for Hub and Dashboard; Framer Motion for motion | Decided |
| Monorepo | Turborepo + bun workspaces | Decided |
| Database | PostgreSQL on Supabase (Mumbai), used as plain Postgres; pgvector extension | Decided (D-009) |
| ORM | Prisma, with raw SQL migrations for RLS policies | Decided |
| File storage | Supabase Storage (Mumbai), image transformations | Decided (D-009) |
| Email | ZeptoMail behind the email adapter | Decided (D-009) |
| Jobs | Postgres job table + Vercel Cron worker (every minute) + immediate run after request via Next.js `after()` | Proposed |
| Rate limits, cache | Upstash Redis (Mumbai region) | Proposed |
| Validation | Zod; forms with React Hook Form | Proposed |
| Rich text | TipTap | Proposed |
| PDF | React-PDF on the server for invoices and receipts | Proposed |
| Tests | Vitest (unit, integration with a test database), Playwright (end to end) | Proposed |
| Errors | Sentry | Proposed |
| Uptime + status page | Better Stack | Proposed |
| Hosting | Vercel Pro, functions region `bom1` | Decided (D-002) |
| CI/CD | GitHub Actions + Vercel CLI | Decided (D-005) |

### Environments

| Environment | Platform app | Database | Vendors | Who uses it |
| --- | --- | --- | --- | --- |
| Local | `bun dev` | Supabase local (Docker) with seed data | `mock` | Developers |
| Staging | `staging-hub.` / `staging-app.` / `staging-api.<platform-domain>` | Separate Supabase project | `mock`, ZeptoMail sandbox | Testing, demos to clients |
| Production | `hub.` / `app.` / `api.<platform-domain>` | Supabase Pro project | Real or `mock` with explicit flag (ADP-004) | Everyone |

- **ENV-001** MUST: a complete `.env.example` lists every variable with a comment; the app refuses to start if a required variable is missing (validated with Zod at boot).
- **ENV-002** MUST: seed script creates a demo agency, 3 demo clients (construction, travel, clinic), their sites, content, enquiries, bookings, invoices and payments, so every screen can be shown immediately.
- **ENV-003** MUST: database migrations run in CI before deploy; destructive migrations need a manual approval step.

### Monitoring and operations

- **OPS-001** MUST: structured JSON logs with request ID, site ID, user ID (never passwords, tokens or full phone numbers).
- **OPS-002** MUST: health endpoints `/api/health` (app) and `/api/health/deep` (database, storage, Redis, queue lag) checked every minute by the uptime monitor.
- **OPS-003** MUST: alerts to Ujjwal (email + phone push) for: Platform down, error spike, job queue lag over 5 minutes, failed backups, failed deploys, domains broken, credits ledger mismatch.
- **OPS-004** MUST: the Hub shows a system page: queue depth, failed jobs with retry buttons, webhook delivery failures, vendor driver status.
- **OPS-005** SHOULD: a public status page at `status.<platform-domain>` covering Dashboard, API and client sites.

### Expected running cost at launch

Approximate monthly cost for the first 10 to 30 sites, before usage-based charges: Vercel Pro (per team seat), Supabase Pro, Upstash and Sentry/Better Stack free or entry tiers, ZeptoMail pay-as-you-go. Plan for roughly ₹5,000 to ₹8,000 a month; this should be re-checked against current vendor price pages before launch and is covered by about 3 to 5 paying clients.

## SPEC-17 Design requirements

The Hub and the Dashboard share one design system but feel different: the Hub is a dense, fast operator console; the Dashboard is calm, friendly and works one-handed on a phone, because many client users are receptionists and site owners, not marketers. Client sites have full design freedom but must meet shared quality standards.

### Shared design system (`packages/ui-app`, used only by the Platform app)

- **DS-001** MUST: design tokens as CSS variables for colour, type, radius, spacing, shadow and motion, with light and dark themes; the Hub defaults to dark, the Dashboard to light.
- **DS-002** MUST: type scale built on one sans-serif family (proposed: Geist or Inter) with tabular figures for numbers and money; one monospace for IDs and code.
- **DS-003** MUST: components from shadcn/ui, restyled with the tokens: buttons, inputs, selects, date pickers, data tables (sort, filter, column hide, bulk actions, saved views), drawers, dialogs, toasts, command palette (Ctrl/Cmd + K), tabs, badges, empty states, skeletons.
- **DS-004** MUST: status colours have fixed meanings everywhere: green live/paid, amber due/grace/pending, red failed/overdue/suspended, blue info, grey draft/archived; never colour alone, always with a label or icon.
- **DS-005** MUST: motion is short (150 to 250 ms) and purposeful; respects `prefers-reduced-motion`.

### Hub look and behaviour

- **UX-H01** MUST: left sidebar with sections from the Hub screens table, global search across clients, sites, invoices and domains, and a command palette for actions ("Record payment", "Redeploy site").
- **UX-H02** MUST: every list is a data table with filters saved per user, CSV export, and keyboard navigation.
- **UX-H03** MUST: the Client 360° page shows in one screen: status, money owed, sites and their health, credits, last activity, open tickets, and quick actions.
- **UX-H04** SHOULD: a signature "constellation" view on the Hub home showing all sites as nodes coloured by status (in the spirit of ePadm's Tenant Orbit), clickable to drill in.

### Dashboard look and behaviour

- **UX-D01** MUST: mobile-first: every screen works at 360 px width; enquiries and bookings have a bottom tab bar on phones; tap targets at least 44 px.
- **UX-D02** MUST: plain words, no jargon: "Your website", "Messages from visitors", "Appointments", not "Entries", "Payloads", "Collections". Each content type uses its own name from the schema ("Projects", "Doctors").
- **UX-D03** MUST: every form autosaves the draft every 5 seconds, shows "Saved" state, and warns before leaving with unsaved changes.
- **UX-D04** MUST: image fields show how the image will be cropped (aspect ratio from the schema) and let the user set a focal point.
- **UX-D05** MUST: helpful empty states with one clear next action; inline help text from the schema under every field.
- **UX-D06** MUST: the client's logo and brand colour appear in the Dashboard header, so it feels like their own admin.
- **UX-D07** SHOULD: Hindi interface language in a later phase; all strings go through a translation layer from day one.

### Accessibility, formats and quality

- **A11Y-001** MUST: WCAG 2.2 AA for the Hub, Dashboard, starter kit and widgets: contrast, focus rings, labels, keyboard use, screen-reader names, error messages linked to fields.
- **FMT-001** MUST: Indian formats: dates as 15 Dec 2026, times in 12-hour IST, money as ₹1,25,000.00, phone numbers stored in E.164 and shown as +91 98765 43210.

### Standards every client site must meet

Client sites are free in look and layout. Before going live, each site must pass a launch checklist in the Hub: performance budget (SITE-005), accessibility AA, valid structured data, sitemap and robots, Open Graph images, consent banner, privacy policy page, 404 and error pages, favicon set, forms tested end to end, chatbot widget placement checked on mobile, and analytics firing only after consent. A small "Website by <brand>" footer credit is on by default and can be removed on higher plans.

## SPEC-18 Pricing and packaging (proposed)

Pricing is configured in the Hub (PLN-001), so these numbers can change at any time without code. They are a proposed starting point for confirmation: a one-time setup fee for the custom design, then three subscription plans, plus credit packs for usage. Prices exclude GST.

### Setup fee (one-time, custom design and build)

| Package | What it covers | Proposed price |
| --- | --- | --- |
| Standard | Up to 6 custom pages, 2 custom collections, content loading for launch | ₹25,000 to ₹40,000 |
| Business | Up to 12 pages, 5 collections, bookings or chatbot set-up, SEO launch pack | ₹50,000 to ₹90,000 |
| Premium | Unlimited pages, advanced motion and interactions, migration of old site, copywriting support | From ₹1,00,000 (quoted) |

### Subscription plans

| Feature | Essential | Growth | Pro |
| --- | --- | --- | --- |
| Price per month | ₹1,499 | ₹2,999 | ₹5,999 |
| Price per year (2 months free) | ₹14,990 | ₹29,990 | ₹59,990 |
| Hosting, SSL, backups, security updates | Yes | Yes | Yes |
| Content Dashboard, media, SEO tools | Yes | Yes | Yes |
| Enquiries inbox with email alerts | Yes | Yes | Yes |
| Client users | 3 | 5 | 10 |
| Storage | 2 GB | 10 GB | 25 GB |
| Blog and newsletter | Add-on | Yes | Yes |
| Bookings and appointments | Add-on | Yes | Yes |
| SMS and WhatsApp alerts | Add-on | Yes | Yes |
| AI chatbot | Add-on | Add-on | Yes |
| Included credits per month | 100 | 500 | 2,000 |
| Monthly newsletter emails | — | 5,000 | 20,000 |
| Support first response | 2 working days | 1 working day | 4 working hours |
| Content edits done for the client | — | 1 hour a month | 3 hours a month |
| "Website by" footer credit | Shown | Shown | Removable |

### Add-ons and credits

| Item | Proposed price |
| --- | --- |
| AI chatbot add-on | ₹1,499 per month |
| Bookings add-on | ₹799 per month |
| Blog + newsletter add-on | ₹499 per month |
| SMS + WhatsApp alerts add-on | ₹499 per month (usage in credits) |
| Extra site for the same client | 60% of the plan price |
| Extra 10 GB storage | ₹299 per month |
| Credit pack 500 | ₹500 |
| Credit pack 2,000 | ₹1,800 |
| Credit pack 10,000 | ₹8,000 |
| Domain registration and renewal (resold) | Cost + ₹500 per year |
| Change requests (design or new features) | ₹1,500 per hour, or quoted |

Default credit weights (CRD-002): SMS 1, WhatsApp utility message 1, WhatsApp marketing message 2, AI chatbot reply 1, newsletter email 0. Weights should be reviewed against real vendor costs once vendors are chosen, so every credit keeps at least 40% margin.

As a sense check: 30 clients at an average of ₹2,500 per month gives ₹75,000 monthly recurring revenue (₹9 lakh a year) before setup fees, against roughly ₹5,000 to ₹8,000 of running costs.

## SPEC-19 Build roadmap and phases

The build runs in seven phases; each ends with a gate that must pass before the next starts. This document is the build reference itself: each phase is built directly from the sections and requirement IDs it lists, and a phase is done when every listed requirement and its gate test pass. Rough estimate for one developer: 14 to 20 weeks to P6.

> Diagram (transcribed): Build roadmap, seven phases, each closed by a testable gate.
> - P0 Foundation (monorepo, auth, RBAC, audit, design system). Gate: staff login with MFA.
> - P1 Hub core (clients, plans, GST invoices, payments). Gate: first invoice settled.
> - P2 Content (Dashboard, schema, Content API, SDK). Gate: starter site renders.
> - P3 Provisioning (Vercel, domains, SSL, revalidation). Gate: live in under 30 min.
> - P4 Engagement (forms, bookings, blog, chatbot, messaging). Gate: all add-ons metered.
> - P5 Hardening (security, backups, load test, docs). Gate: launch checklist 100%.
> - P6 First clients (move 2 to 3 existing client sites over). Gate: clients edit on their own.

### P0 Foundation (estimate 1 to 2 weeks)

- [ ] Turborepo + bun workspaces with the layout from Custom site delivery; shared tsconfig, eslint, prettier.
- [ ] Platform app with route groups `(hub)`, `(dashboard)`, `(api)`; host-based routing for `hub.`, `app.`, `api.`.
- [ ] Prisma schema for identity, clients, sites, audit, settings, jobs; RLS policies and the restricted DB role; RLS test suite (SEC-011).
- [ ] Auth for staff and client users with MFA, sessions, invitations, resets (SEC-001 to SEC-005).
- [ ] Permission system and seeded roles (RBAC-001 to RBAC-005).
- [ ] Audit log, structured logging, health endpoints, env validation, seed script.
- [ ] Design system tokens and core components; Hub and Dashboard shells with sidebar and command palette.

Gate: staff log in to the Hub with MFA, client user logs in to an empty Dashboard, RLS tests pass, CI green.

### P1 Hub core (estimate 2 to 3 weeks)

- [ ] Clients, contacts, Client 360° page.
- [ ] Plans, plan versions, add-ons, credit packs, credit weights.
- [ ] Subscriptions with lifecycle jobs (SUB-001 to SUB-005).
- [ ] Invoices with GST, numbering, PDF, credit notes (INV-001 to INV-006).
- [ ] Payments, allocations, TDS, receipts (PAY-001 to PAY-005).
- [ ] Credit wallet and ledger (CRD-001 to CRD-007).
- [ ] Reminder emails and suspension/restore automation.

Gate: create a client, raise a setup invoice, record a part payment with TDS, invoice shows settled, a forced overdue suspends and payment restores within 1 minute.

### P2 Content (estimate 3 to 4 weeks)

- [ ] Schema editor in the Hub, schema versions and diff (CMS-004, DB-012).
- [ ] Dashboard content editing driven by schema: singletons, collections, free pages, menus, drafts, versions, preview, locks (CMS-001 to CMS-008).
- [ ] Media library (MED-001 to MED-005).
- [ ] Content API and SDK with caching tags; `platform types pull` CLI.
- [ ] Starter kit with all wiring (SITE-001 to SITE-005); industry presets.

Gate: the starter site, run locally, renders every page from the API; a publish in the Dashboard updates it within 60 seconds.

### P3 Provisioning (estimate 1 to 2 weeks)

- [ ] Onboarding wizard and provisioning job with idempotent, retryable steps.
- [ ] GitHub workflows: scaffold-site, ci, deploy-sites with canary rollout (DEP-001, DEP-002).
- [ ] Vercel API integration: projects, env vars, domains, deployment webhooks, rollback.
- [ ] Domain connection, verification jobs, resold domain tracking (DOM-001 to DOM-013).
- [ ] Site lifecycle states and suspended page.

Gate: from the wizard, a new site is live on a real test domain with SSL in under 30 minutes, excluding design work.

### P4 Engagement (estimate 4 to 5 weeks)

- [ ] Vendor adapters with mock drivers (ADP-001 to ADP-005).
- [ ] Enquiries and forms (ENQ-001 to ENQ-006).
- [ ] Bookings (BKG-001 to BKG-006).
- [ ] Blog and newsletter (BLG-001, NWS-001 to NWS-003).
- [ ] AI chatbot with pgvector knowledge base (BOT-001 to BOT-007).
- [ ] SMS/WhatsApp alert rules and templates (MSG-001 to MSG-003).
- [ ] Widgets package and SDK hooks for all of the above.

Gate: on a demo site, each add-on works end to end in mock mode and every billable action appears in the credit ledger; zero balance degrades gracefully.

### P5 Hardening (estimate 1 to 2 weeks)

- [ ] Security review against SEC and PRV requirements; fix findings.
- [ ] Backups, nightly dumps, restore drill (BCK-001 to BCK-004).
- [ ] Monitoring, alerts, status page (OPS-001 to OPS-005).
- [ ] Load test: 100 sites, 50 requests per second to the Content API, 10 form submissions per second; p95 under 300 ms for cached API reads.
- [ ] Developer handbook (how to build a client site) and client help articles.

Gate: production checklist 100% complete and signed off.

### P6 First clients (estimate 2 weeks)

- [ ] Migrate 2 to 3 existing client sites (for example Ambika Suppliers, IPS Mohania) onto the Platform: content into schema, front end onto the SDK, domain cut-over with no downtime.
- [ ] Train each client owner in a 30-minute session; collect feedback.

Gate: those clients make their own content changes for 2 weeks without asking for help.

## SPEC-20 Open questions

These need an answer before the phase shown. Each answer becomes a row in the decision log.

- [ ] **Proposed tools** — approve Upstash Redis, Sentry, Better Stack, TipTap, React-PDF, Postgres job table + Vercel Cron. Needed for P0.
- [ ] **Real business details** — legal name, address, bank/UPI, GSTIN once registered; replace the dummy values (INV-007). Needed before the first real invoice.
- [ ] **Contracts** — terms of service, data processing agreement and SLA text, ideally reviewed by a lawyer. Needed before P6.
- [ ] **Real vendors (later)** — SMS/WhatsApp provider, AI provider (OpenAI or Gemini, as in ePadm), captcha (Cloudflare Turnstile). Needed before switching off mock drivers.
- [ ] **Domain registrar for resold domains** — which registrar account to use. Needed for P3.
- [ ] **First migrations** — which 2 to 3 existing client sites move first. Needed for P6.
