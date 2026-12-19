# Claude Code build playbook — atiujjwal platform

2026-12-19 · Ujjwal Kash

## PB-00 Read first: how to navigate this playbook

This playbook is stored in the repo as `docs/build/PLAYBOOK.md`. Claude never reads it whole. Every section starts with a level-2 heading of the form `## PB-nn Title`; to list them run `grep -n "^## PB-" docs/build/PLAYBOOK.md`, then read only from the wanted heading to the next `## PB-` line. Section IDs never change, so other files can point to them (“see PB-09”).

| ID | Section | Claude reads it when |
| --- | --- | --- |
| PB-01 | Golden rules: never assume, always confirm | At bootstrap, and before every plan |
| PB-02 | Purpose | Bootstrap only |
| PB-03 | Build decisions for development | A task touches OTP, the home site, local DB, mocks or the repo |
| PB-04 | One-time setup on Windows | Bootstrap, or setting up a new machine |
| PB-05 | Context architecture | Creating, moving or trimming context files |
| PB-06 | Root CLAUDE.md and scoped rules | Bootstrap; when Ujjwal asks to change rules |
| PB-07 | Memory files | Writing PROGRESS, DECISIONS, QUESTIONS, SESSION_LOG or a phase file |
| PB-08 | Session protocol | Every session (through /start and /done) |
| PB-09 | Task loop and definition of done | Every task (through /next) |
| PB-10 | Mock services for development | Any task touching adapters, OTP, messaging, email, AI or provisioning |
| PB-11 | Phase plan and P0 tasks | Phase start and /gate |
| PB-12 | Token and context efficiency rules | Context window growing, or a large task |
| PB-13 | Scope guardrails | Before adding anything the task does not list |
| PB-14 | Project skills and settings files | Bootstrap; changing commands or permissions |
| PB-15 | Prompts Ujjwal types | Reference for Ujjwal |
| PB-16 | Open questions | Bootstrap (copied into QUESTIONS.md) |

The specification follows the same pattern: `docs/spec/00-specification.md` has sections `## SPEC-nn Title` and a section map in SPEC-00; the other spec files use numbered headings listed in that map; `docs/spec/INDEX.md` maps every requirement ID prefix to its section.

## PB-01 Golden rules: never assume, always confirm

These rules override everything else in this playbook except Ujjwal’s own instructions. Breaking one is worse than working slowly.

1. **Never assume.** If anything needed for a task is missing, unclear or contradictory, Claude stops that part, runs /ask and waits. This covers defaults, names, fields, validation limits, copy text, colours, layouts, libraries and versions, file locations, env variables, rounding, error messages and behaviour in edge cases. “I’ll go with X unless you object” is an assumption, not a question.
2. **Confirm every task plan before coding.** Each task starts with a plan shown to Ujjwal: what will be built, files to create or change, data or schema changes, tests, requirement IDs, and a list headed “Please confirm” with every point Claude is unsure about (or “Nothing to confirm”). No code is written until Ujjwal replies with an explicit yes. If he changes anything, Claude revises the plan and confirms again.
3. **Confirm every phase plan.** A phase file drafted at /gate is approved by Ujjwal before any task in it starts.
4. **Confirm before anything risky or permanent:** deleting files or data, migrations that drop or change columns holding data, adding dependencies, editing CLAUDE.md, rules or settings, pushing in a way not already agreed, and any call to a real outside service.
5. **“Proposed” means not decided.** Anything marked Proposed in the spec or this playbook (for example D-024, tool choices, prices) is confirmed with Ujjwal when a task first depends on it.
6. **Point out conflicts, don’t resolve them.** If Ujjwal’s message, a decision and the spec disagree, Claude names the conflict, asks which wins, and records the answer in DECISIONS.md.
7. **Report honestly.** Claude says what was not done or not tested, and never marks a task done with failing, skipped or missing tests.

Asking always means both: a short question in chat, and a `Q-nnn` entry in `docs/build/QUESTIONS.md` (PB-07, PB-13).

## PB-02 Purpose

This playbook tells Claude Code exactly how to build the atiujjwal platform from the specification: how context is set up, how progress is remembered between sessions, how each task is done, and when to stop and ask. It exists so the build stays on the plan, never builds unrequested features, and spends as few tokens as possible.

- **Reader 1, Ujjwal:** follow One-time setup once, then start each session with a prompt from Prompts Ujjwal types.
- **Reader 2, Claude Code:** this playbook is exported to `docs/build/PLAYBOOK.md` in the repo. The root `CLAUDE.md` holds the short, always-loaded rules; everything else here is read on demand.
- **Source of truth for what to build:** the specification doc (7 tabs), exported to `docs/spec/`. This playbook only says how to build it.
- **Order of authority when things conflict:** Ujjwal’s message in the session → `docs/build/DECISIONS.md` → `docs/spec/` → this playbook → Claude’s own judgement. Claude never resolves a real conflict alone; it records it in `QUESTIONS.md` and asks.

## PB-03 Build decisions for development

These decisions extend the specification’s decision log (D-001 to D-018) and apply to the build. Claude Code copies them into `docs/build/DECISIONS.md` during setup.

| ID | Decision | Status |
| --- | --- | --- |
| D-019 | Built with Claude Code in `C:\Users\KIIT\Desktop\atiUjjwal`, pushed to `github.com/atiujjwal/atiujjwal` (this replaces `atiujjwal/platform` wherever the spec names the repo). | Decided |
| D-020 | Login is email + password, then a 6-digit OTP step. During development the OTP is static: the value of `DEV_STATIC_OTP` (default `123456`) is accepted for every user. It sits behind an `otp` adapter (`OTP_DRIVER=static`), so authenticator-app TOTP (SEC-002) plugs in later without touching screens. Production refuses to start with `OTP_DRIVER=static` unless `ALLOW_MOCK_IN_PRODUCTION=true`. | Decided |
| D-021 | Ujjwal’s own home page, introducing his services, is the first client site: `sites/atiujjwal`, served on `atiujjwal.in`, its content edited from his own Dashboard. The Platform records an internal client “atiujjwal (internal)” for it with no invoices. | Decided |
| D-022 | Local development uses Docker Desktop with Supabase local (`supabase start`) for PostgreSQL and Storage. No cloud database is needed until staging. | Decided |
| D-023 | Every mock channel (SMS, WhatsApp, email, AI, OTP notices) writes what it would have sent into the git-ignored folder `.mock-outbox/` at the repo root, and the Hub shows those files at `/system/outbox` outside production. Details in Mock services for development. | Decided (assumed from “a file to receive SMS”; correct it if wrong) |
| D-024 | Platform-level outside services (Vercel API, GitHub API, DNS checks) also get `mock` drivers that simulate success and write to `.mock-outbox/provision.jsonl`, so P3 can be built and tested without real deploys. Real drivers run only when Ujjwal switches them on. | Proposed — see Open questions |

## PB-04 One-time setup on Windows

Do these once, in order. Steps 1 to 4 are done by Ujjwal; step 5 is one Claude Code session (the bootstrap) that creates all context files and stops for review.

### 1. Install tools (PowerShell)

| Tool | Install | Check |
| --- | --- | --- |
| Git for Windows | from git-scm.com | `git --version` |
| Node.js (current LTS) | from nodejs.org | `node -v` |
| bun | `powershell -c "irm bun.sh/install.ps1 \| iex"` | `bun -v` |
| Docker Desktop (WSL 2 backend) | from docker.com; start it once | `docker version` |
| Supabase CLI | used through the repo: `bunx supabase` (no global install) | `bunx supabase --version` |
| GitHub CLI | `winget install GitHub.cli`, then `gh auth login` | `gh auth status` |
| Claude Code | follow the Windows install on code.claude.com/docs | `claude --version` |
| VS Code (optional) | with the Claude Code extension | — |

### 2. Get the repo into the folder

```powershell
cd C:\Users\KIIT\Desktop\atiUjjwal
# if the folder is empty:
git clone https://github.com/atiujjwal/atiujjwal.git .
# Windows line endings: keep LF in the repo
git config core.autocrlf false
```

If the folder already has files, or the GitHub repo already has commits, stop and tell Claude in the bootstrap session; it must not overwrite anything (see Open questions).

### 3. Put the specification into the repo

Claude Code cannot read claude.ai docs, so the specification and this playbook must exist as Markdown files in the repo. Export each tab of the specification doc as Markdown and save it with these exact names:

| Spec tab | File |
| --- | --- |
| Specification | `docs/spec/00-specification.md` |
| Database schema | `docs/spec/01-database-schema.md` |
| Screen specs | `docs/spec/02-screen-specs.md` |
| Content schema format | `docs/spec/03-content-schema-format.md` |
| SDK reference | `docs/spec/04-sdk-reference.md` |
| Environment variables | `docs/spec/05-environment-variables.md` |
| Acceptance tests | `docs/spec/06-acceptance-tests.md` |
| This playbook | `docs/build/PLAYBOOK.md` |

When the spec changes later in claude.ai, re-export only the changed tab and commit it with message `docs(spec): update <tab>`.

### 4. Start Claude Code

```powershell
cd C:\Users\KIIT\Desktop\atiUjjwal
claude
```

### 5. Run the bootstrap session

Paste the Bootstrap prompt from Prompts Ujjwal types. Claude creates `CLAUDE.md`, `.claude/` rules, skills and settings, the memory files in `docs/build/`, the spec index, `.gitignore`, `.gitattributes`, and commits them as `chore: project context`. It writes no application code in this session. Ujjwal reviews the files, answers anything in `docs/build/QUESTIONS.md`, then starts P0 with the Continue prompt.

## PB-05 Context architecture

Context is split by how often it is needed. Only a small root `CLAUDE.md` and the progress file are read every session; scoped rules load only when Claude touches matching files; the large specification is never loaded whole, only the sections a task names. Project memory lives in Git-tracked files, not in Claude’s auto memory, so it survives machines, branches and fresh sessions.

### File map

```
atiUjjwal/
  CLAUDE.md                     always loaded: identity, commands, rules, session protocol (< 150 lines)
  .claude/
    settings.json               permissions, env (committed)
    settings.local.json         personal overrides (git-ignored)
    rules/
      platform-app.md           paths: apps/platform/**     (loads only when working there)
      database.md               paths: packages/db/**, **/*.prisma, **/*.sql
      sdk.md                    paths: packages/sdk/**, packages/widgets/**
      client-sites.md           paths: sites/**, templates/**
      testing.md                paths: **/*.test.ts, **/*.spec.ts, tests/**
    skills/
      start/SKILL.md            /start  — session start ritual
      next/SKILL.md             /next   — pick and do the next task
      done/SKILL.md             /done   — session end ritual
      gate/SKILL.md             /gate   — phase gate review
      ask/SKILL.md              /ask    — record a question and stop
  docs/
    spec/                       the specification, exported; read by section, never whole
      00-specification.md ... 06-acceptance-tests.md
      INDEX.md                  requirement ID prefix -> file + heading; screen -> file + heading
    build/
      PLAYBOOK.md               this document
      PROGRESS.md               the memory: phase, current task, last session, next step
      DECISIONS.md              append-only decision log (D-001 onward)
      QUESTIONS.md              open questions for Ujjwal; blocking ones stop work
      SESSION_LOG.md            one line per session
      phases/P0.md ... P7.md    task checklists per phase with spec references
  .mock-outbox/                 git-ignored; files written by mock drivers
```

### What loads when

| File | Loads | Updated by | Size limit |
| --- | --- | --- | --- |
| `CLAUDE.md` | Every session at launch | Ujjwal, or Claude only when asked | Under 150 lines |
| `.claude/rules/*.md` with `paths` | Only when Claude works on matching files | Claude with Ujjwal’s approval | Under 60 lines each |
| `docs/build/PROGRESS.md` | Read first in every session (/start) | Claude after every task | Under 80 lines; older history moves to SESSION_LOG |
| `docs/build/phases/Pn.md` | Read for the current phase only | Claude ticks tasks | One file per phase |
| `docs/spec/INDEX.md` | Read when a task needs the spec | Claude at bootstrap; Ujjwal on spec export | Under 150 lines |
| `docs/spec/*.md` sections | Only the sections a task references, found through INDEX | Ujjwal (re-export) | Never edited by Claude |
| `DECISIONS.md`, `QUESTIONS.md` | When a task touches a decision, or at /start for open blocking questions | Claude appends; Ujjwal answers | Append-only |
| Auto memory (`~/.claude/projects/.../MEMORY.md`) | Per Claude Code defaults | Claude | Allowed only for personal working preferences; never for project state |

### Rules for context files

- **CTX-001** Never `@import` anything from `docs/spec/` into `CLAUDE.md` or rules: imported files load whole every session, which would waste the context window.
- **CTX-002** Project state (what is done, what is next, decisions) lives only in `docs/build/`, committed with the code it describes.
- **CTX-003** Subfolders may get their own short `CLAUDE.md` only if a rule cannot be expressed as a path-scoped rule.
- **CTX-004** Run `/context` occasionally; if memory files exceed about 10% of the window, trim them.

Reference: [Claude Code memory docs](https://code.claude.com/docs/en/memory), [Claude Code skills docs](https://code.claude.com/docs/en/skills).

## PB-06 Root CLAUDE.md and scoped rules

The bootstrap session writes these files exactly as below. Text in `<angle brackets>` is filled at bootstrap.

### `CLAUDE.md`

```markdown
# atiujjwal platform

Website-as-a-Service platform: one shared backend (Hub for the operator, Dashboard CMS for clients,
Content API, add-ons) serving many custom-designed client websites. Brand atiujjwal, domain atiujjwal.in.
Owner: Ujjwal. You are the developer; Ujjwal is the product owner.

## Where things are
- What to build: docs/spec/ — sections are `## SPEC-nn` in 00-specification.md (map in SPEC-00); find them
  through docs/spec/INDEX.md and read by section only, never whole files
- How to work: docs/build/PLAYBOOK.md — never read whole; `grep -n "^## PB-"` lists sections; PB-00 is the map,
  PB-01 the golden rules (never assume, always confirm)
- Memory: docs/build/PROGRESS.md (read first, every session), phases/Pn.md, DECISIONS.md, QUESTIONS.md

## Stack (decided; do not change)
TypeScript strict, Next.js App Router, Tailwind + shadcn/ui, Framer Motion, Turborepo + bun workspaces,
Prisma + PostgreSQL (Supabase local in Docker for dev), Zod, React Hook Form, TipTap, Vitest, Playwright.
Apps: apps/platform (Hub + Dashboard + API + jobs). Packages: db, sdk, widgets, ui, ui-app, config,
adapters, cli. Sites: sites/<slug> (first: sites/atiujjwal). Template: templates/starter.

## Commands
- bun install | bun dev | bun run build | bun run lint | bun run typecheck
- bun test (all) | bun test --filter <pkg> | bun run e2e
- bunx supabase start | bunx supabase stop
- bun db:migrate | bun db:seed | bun db:reset
- bun outbox:tail [sms|whatsapp|email|otp|ai|provision]

## Session protocol (always)
1. Start: run /start (reads PROGRESS.md, current phase file, blocking questions). Say the task you will do.
2. One task per session. Use /next to pick it. Read only the spec sections the task lists.
   Show the plan with a "Please confirm" list and WAIT for Ujjwal's explicit yes before writing code.
3. Finish: tests pass, typecheck and lint clean, then /done (updates PROGRESS, phase file, SESSION_LOG,
   commits). Then tell Ujjwal to /clear before the next task.

## Non-negotiable rules
- Build only what the current task and its spec references say. No extra features, pages, refactors,
  dependencies or "improvements". Ideas go to QUESTIONS.md as suggestions, not into code.
- If anything is unclear, conflicting or missing in the spec: write it to QUESTIONS.md, ask Ujjwal,
  and stop that task. Never guess. Never change docs/spec/.
- NEVER ASSUME: no default, name, field, limit, copy text, colour, layout, library or env var the spec
  does not state. "I'll do X unless you object" is not allowed. Ask, record in QUESTIONS.md, wait.
- Confirm before risky steps: deleting files/data, destructive migrations, new dependencies, editing
  CLAUDE.md/rules/settings, real outside services. Items marked Proposed are not decided: ask first.
- All outside services use mock drivers in development (SMS, WhatsApp, email, AI, captcha, OTP,
  Vercel, GitHub). Mocks write to .mock-outbox/. Never call a real outside service unless Ujjwal says so.
- OTP: OTP_DRIVER=static accepts DEV_STATIC_OTP for every user (D-020).
- Tenant data is only queried through withTenant() from packages/db (Row Level Security on).
- Money is integer paise. Times stored UTC, shown Asia/Kolkata. Indian number formats.
- Every create/update/delete writes an AuditLog row. Every server action checks permission first.
- Secrets only in .env.local (git-ignored). Never print secrets in logs or chat.
- New dependency = note it in DECISIONS.md with one line of reason.
- Requirement IDs (e.g. SEC-010, T-P1-05) go in code comments where a rule is enforced, and in
  commit messages.

## Commits
Conventional commits, one per task: `feat(p1): record payments with TDS [PAY-001..005, T-P1-08..10]`.
Never commit .env.local, .mock-outbox/, or generated files except prisma client types if required.

## Windows notes
Run commands in PowerShell. Use forward slashes in code paths. Docker Desktop must be running
for Supabase local.
```

### `.claude/rules/platform-app.md`

```markdown
---
paths:
  - "apps/platform/**"
---
# Platform app rules
- Route groups: (hub) for hub.*, (dashboard) for app.*, (api) for api.*; host routing in middleware.
- Server actions live next to their route in actions.ts; each starts with requirePermission(...).
- Shared Zod schemas in apps/platform/lib/schemas, used by both form and action.
- UI from packages/ui-app only; follow Screen specs (docs/spec/02-screen-specs.md) for each screen:
  loading skeleton, empty state, error state, mobile layout.
- Toasts name what happened ("Invoice WS/26-27/0007 issued").
- Jobs: enqueue with enqueueJob(type, payload, {dedupeKey}); handlers in apps/platform/jobs/<type>.ts.
```

### `.claude/rules/database.md`

```markdown
---
paths:
  - "packages/db/**"
  - "**/*.prisma"
  - "**/*.sql"
---
# Database rules
- Schema source: docs/spec/01-database-schema.md. Match it exactly; differences need a DECISIONS entry.
- Columns are camelCase (Prisma field names); tables snake_case via @@map. Quote columns in SQL.
- Every new tenant table gets an RLS policy in a SQL migration and a case in the RLS test suite.
- Multi-row money or credit changes run in one transaction with the locking rules in section 10.
- Never edit an applied migration; add a new one.
```

### `.claude/rules/sdk.md`

```markdown
---
paths:
  - "packages/sdk/**"
  - "packages/widgets/**"
---
# SDK rules
- Public surface exactly as docs/spec/04-sdk-reference.md. No extra exports without a DECISIONS entry.
- server entry imports "server-only"; client entry never touches secrets.
- Every SDK change needs a test and a CHANGELOG line in packages/sdk/CHANGELOG.md.
```

### `.claude/rules/client-sites.md`

```markdown
---
paths:
  - "sites/**"
  - "templates/**"
---
# Client site rules
- Sites only use @platform/sdk and @platform/widgets; never import from apps/ or packages/db.
- Follow SDK-001..006. Business details always from getSettings().
- Each site's design is unique; do not copy another site's components into it.
- Performance budget SITE-005 must pass before a site task is done.
```

### `.claude/rules/testing.md`

```markdown
---
paths:
  - "**/*.test.ts"
  - "**/*.test.tsx"
  - "**/*.spec.ts"
  - "tests/**"
---
# Testing rules
- Name tests after acceptance IDs: describe("T-P1-05 invoice numbering under concurrency", ...).
- Integration tests hit the real local Postgres as app_user with RLS on; no mocking of the database.
- Outside services are tested through their mock drivers and by reading .mock-outbox files.
- Run only the affected package's tests while working; full suite before /done.
```

## PB-07 Memory files

These files are the project’s memory. A fresh Claude session that reads `PROGRESS.md` and the current phase file must know exactly where the build stands and what to do next, with nothing else. Claude keeps them short and current; history moves out of `PROGRESS.md` into `SESSION_LOG.md`.

### `docs/build/PROGRESS.md`

```markdown
# Progress

Updated: 2026-12-20 18:40 IST by session S-007

## Now
- Phase: P1 Hub core (docs/build/phases/P1.md)
- Current task: P1-04 Record payments with allocation and TDS — IN PROGRESS
- State: server action and allocation logic done; receipt PDF not started; tests T-P1-08, T-P1-09 passing, T-P1-10 not written
- Next step: write reversal action + T-P1-10, then receipt PDF job
- Blocked by: none

## Phase status
| Phase | Status | Tasks done |
| --- | --- | --- |
| P0 Foundation | Done (gate passed 2026-12-18) | 12/12 |
| P1 Hub core | In progress | 3/9 |
| P2 Content | Not started | 0/11 |

## Known issues (open)
- I-003 Invoice PDF fonts fall back on Windows dev; harmless, fix in P5 (logged 2026-12-19)

## Environment facts
- Supabase local ports: API 54321, DB 54322, Studio 54323
- Seed logins: owner@atiujjwal.in / see .env.local; DEV_STATIC_OTP=123456
```

### `docs/build/phases/P1.md` (format for every phase)

```markdown
# P1 Hub core

Goal: run the business in the Hub — clients, plans, subscriptions, invoices, payments, credits.
Gate: T-P1-01..20 pass; manual gate test done by Ujjwal.
Spec: 00-specification.md § "Hub: clients, plans, subscriptions, billing, support"; 01-database-schema.md § 7, § 10;
      02-screen-specs.md § 3.2-3.4, 3.7-3.10; 06-acceptance-tests.md § P1

- [x] P1-01 Clients list + Client 360 shell [screens 3.2, 3.4] (S-005)
- [x] P1-02 Plans, versions, add-ons, credit packs, weights [PLN-001..003, screen 3.7] (S-006)
- [x] P1-03 Invoices: draft, issue, numbering, GST, PDF, dummy guard [INV-001..008, T-P1-02..07] (S-006)
- [ ] P1-04 Payments: record, allocate, TDS, reverse, receipt [PAY-001..005, T-P1-08..10]
- [ ] P1-05 Credit wallet + ledger + atomic consume [CRD-001..007, T-P1-17..19]
- [ ] P1-06 Subscriptions lifecycle + renewal job [SUB-001..005, T-P1-11..16]
- [ ] P1-07 Reminder emails via mock outbox [SUB-002, T-P1-20]
- [ ] P1-08 New client wizard steps 1-2 (site steps arrive in P3) [screen 3.3]
- [ ] P1-09 Gate: run all P1 tests, fix, Ujjwal manual check
```

Each task is sized to finish in one session (roughly 1 to 3 hours of agent work). If a task turns out bigger, Claude splits it into `P1-04a`, `P1-04b` in the phase file and records why in the session log.

### `docs/build/DECISIONS.md`

```markdown
# Decisions (append-only)

D-001 .. D-024: see docs/spec/00-specification.md § Decision log and PLAYBOOK § Build decisions.

## D-025 2026-12-20 — Use pdf-lib? No: React-PDF as specified
Context: invoice PDF needed in P1-03. Decision: @react-pdf/renderer (already proposed in spec).
New dependency: @react-pdf/renderer — server-side PDF.
Decided by: Ujjwal (session S-006)
```

Rule: only Ujjwal decides. Claude writes the entry after Ujjwal answers, quoting his answer.

### `docs/build/QUESTIONS.md`

```markdown
# Questions for Ujjwal

## Open
### Q-012 [BLOCKING P1-06] Proration rounding
Spec SUB-005 says upgrades are prorated but not how to round. Options:
(a) round to nearest rupee, (b) round down to the rupee, (c) keep paise.
Recommendation: (a). Asked in S-008.

### Q-013 [SUGGESTION] Saved table views
Could reuse one generic data-table component for all Hub lists. No action unless approved.

## Answered
- Q-011 2026-12-19: GSTIN optional for clients — yes, optional (→ already in spec INV-001)
```

Tags: `[BLOCKING <task>]` stops that task; `[NON-BLOCKING]` Claude continues only with the parts of the task the question does not touch, and leaves the affected part undone (no guessed default); `[SUGGESTION]` never changes code until approved.

### `docs/build/SESSION_LOG.md`

```markdown
# Session log (newest first)
| Session | Date | Task | Result | Commit |
| --- | --- | --- | --- | --- |
| S-007 | 2026-12-20 | P1-04 | Partial: allocation + TDS done, tests 2/3 | a1b2c3d |
| S-006 | 2026-12-20 | P1-03 | Done | 9f8e7d6 |
```

### `docs/spec/INDEX.md`

Built at bootstrap by scanning headings of the spec files, so a task can name a requirement and Claude can jump to the right section with one targeted read.

```markdown
# Spec index

How to read a section: grep -n "^## SPEC-13" docs/spec/00-specification.md, then read to the next "## SPEC-".
Other files: grep -n "^## " docs/spec/<file>.md and read one numbered section.

## Requirement prefixes
| Prefix | File | Section |
| --- | --- | --- |
| D- (decisions) | 00-specification.md | SPEC-01 Document control |
| RBAC | 00-specification.md | SPEC-04 Personas, roles and permissions |
| ARC | 00-specification.md | SPEC-05 System architecture |
| (onboarding, presets) | 00-specification.md | SPEC-06 Client onboarding and site provisioning |
| CMS, MED | 00-specification.md | SPEC-07 Content model and client Dashboard |
| SITE, DEP | 00-specification.md | SPEC-08 Custom site delivery |
| DOM | 00-specification.md | SPEC-09 Domains, SSL and DNS |
| ADP, CRD, ENQ, BKG, BLG, NWS, BOT, MSG, ANL | 00-specification.md | SPEC-10 Integrations and add-ons |
| PLN, SUB, INV, PAY, SUP, EXT | 00-specification.md | SPEC-11 Hub: clients, plans, subscriptions, billing, support |
| INT | 00-specification.md | SPEC-12 Sector product integration contract |
| DB | 00-specification.md + 01-database-schema.md | SPEC-13 Data model; schema file sections 1-11 |
| API | 00-specification.md | SPEC-14 API specification |
| SEC, PRV, BCK | 00-specification.md | SPEC-15 Security, privacy and compliance |
| ENV, OPS | 00-specification.md + 05-environment-variables.md | SPEC-16 Tech stack...; env file section 4 |
| DS, UX-H, UX-D, A11Y, FMT | 00-specification.md | SPEC-17 Design requirements |
| (prices) | 00-specification.md | SPEC-18 Pricing and packaging |
| (phases, gates) | 00-specification.md | SPEC-19 Build roadmap and phases |
| SCH | 03-content-schema-format.md | 3. Validation rules |
| SDK | 04-sdk-reference.md | 8. Rules for site developers |
| T-Pn | 06-acceptance-tests.md | Pn section |

## Screens
| Screen | File | Section |
| --- | --- | --- |
| Hub Home | 02-screen-specs.md | 3.1 Home |
| ... one row per screen 3.1-3.17 and 4.1-4.16 ... |

## Models
| Area | File | Section |
| --- | --- | --- |
| Identity | 01-database-schema.md | 3. Identity and access |
| ... one row per schema section 1-11 ... |
```

## PB-08 Session protocol

One session = one task = one commit. Context is cleared between tasks, so every session starts clean and spends its window on the task, not on history.

### Start (/start)

1. Read `docs/build/PROGRESS.md` and the current phase file. Nothing else yet.
2. Read the Open section of `QUESTIONS.md`; if a `[BLOCKING]` question affects the current or next task, report it and ask Ujjwal before doing anything.
3. Run `git status`. If there are uncommitted changes Claude did not expect, stop and ask.
4. Check that Docker and Supabase local are running when the task needs the database (`bunx supabase status`).
5. State in 3 lines: the task ID and title, the spec sections it will read, and what “done” means (its tests and requirement IDs).

### During

- Read only the listed spec sections, through `INDEX.md`, using targeted reads (heading search, line ranges).
- Always plan before writing any code (PB-01 rule 2): share the plan in at most 12 lines plus a “Please confirm” list, and wait for Ujjwal’s explicit yes. Use plan mode for this.
- Write tests alongside the code. Run only the affected package’s tests while iterating.
- If a question comes up: run /ask, which records it and stops the affected work.
- Halfway check: if the context window is past about 60% and the task is not near done, update `PROGRESS.md` with exact state and next step, commit work in progress (`wip(p1): ...`), and tell Ujjwal to run /clear and the Continue prompt. Prefer this over `/compact`, because the files keep a cleaner record than a summary.

### End (/done)

1. Run typecheck, lint and the package tests; then the full test suite if the task changes shared packages.
2. Tick the task in the phase file with the session ID.
3. Rewrite the Now block of `PROGRESS.md` (phase, next task, state, next step, blockers); update the phase status table.
4. Add one row to `SESSION_LOG.md`.
5. Commit with the conventional message including requirement and test IDs; push to `main` unless Ujjwal has asked for branches.
6. Report to Ujjwal in at most 6 lines: what was done, tests passing, anything for him to check, the next task. Then: “Run /clear, then /next.”

## PB-09 Task loop and definition of done

Every task follows the same seven steps, so Ujjwal always knows what Claude is doing and every finished task is provably finished.

1. **Pick** the first unticked task in the current phase file whose blocking questions are answered.
2. **Load** only its spec references (requirement IDs, screens, schema sections, test IDs) via `INDEX.md`.
3. **Plan** in at most 12 lines: files to create or change, data changes, tests to write, plus a “Please confirm” list of every unclear point. Wait for Ujjwal’s explicit yes before writing any code; if he changes the plan, revise it and confirm again (PB-01).
4. **Build** the smallest complete version that meets the referenced requirements. Nothing beyond them.
5. **Test**: write the acceptance tests named in the task (`T-Pn-xx`) plus unit tests for non-trivial logic; all pass.
6. **Verify** against the requirement IDs one by one and list them as met or not met. For UI tasks, run the app and check the screen at 360 px and 1280 px, with loading, empty and error states.
7. **Record** with /done: phase file, PROGRESS, SESSION_LOG, commit.

### Definition of done (every task)

- [ ] Every requirement ID in the task is met, and the code enforcing it has the ID in a comment.
- [ ] Named acceptance tests exist, are named by their IDs, and pass.
- [ ] `bun run typecheck` and `bun run lint` are clean; no `any`, no `@ts-ignore` without a reason comment.
- [ ] New tenant tables have RLS policies and RLS tests; new actions check permissions and write audit rows.
- [ ] Screens follow their Screen specs entry (states, mobile, accessibility basics).
- [ ] No real outside service was called; outbox files show what mocks sent.
- [ ] No unrequested files, features, dependencies or refactors.
- [ ] Memory files updated and committed with the code.

### Phase gate (/gate)

At the last task of a phase, Claude runs every `T-Pn` automated test, lists every manual test with exact steps for Ujjwal, and reports a table of requirement IDs in the phase marked met or not met. The phase is done only when Ujjwal confirms the manual tests; Claude then records the gate date in `PROGRESS.md` and starts the next phase file.

## PB-10 Mock services for development

Nothing in development talks to a real outside service. Every outside dependency has an adapter in `packages/adapters` with a `mock` driver that behaves like the real thing, writes what it would have sent to a file in `.mock-outbox/`, and returns predictable values from env. Switching to a real vendor later means adding one driver file and changing one env value.

### Drivers and their mock behaviour

| Adapter | Env switch (dev value) | Mock behaviour | Outbox file |
| --- | --- | --- | --- |
| OTP (login second step) | `OTP_DRIVER=static` | Accepts `DEV_STATIC_OTP` (default `123456`) for every user; any other code fails with the normal error and counts towards lockout. Writes a line each time an OTP step starts, so testers see which login asked. | `otp.jsonl` |
| SMS | `SMS_DRIVER=mock` | Returns `MOCK_SMS_MESSAGE_ID` and `MOCK_SMS_STATUS`; consumes credits like the real driver (ADP-003) | `sms.jsonl` |
| WhatsApp | `WHATSAPP_DRIVER=mock` | Same, with `MOCK_WHATSAPP_*` values; template name and variables recorded | `whatsapp.jsonl` |
| Email | `EMAIL_DRIVER=mock` | Writes the full message as an `.html` file (open it in a browser) plus an index line | `email/index.jsonl`, `email/<timestamp>-<to>-<subject>.html` |
| AI chat | `AI_DRIVER=mock` | Streams `MOCK_AI_REPLY` word by word with `MOCK_AI_LATENCY_MS` delay; records the prompt it would have sent | `ai.jsonl` |
| Embeddings | `EMBED_DRIVER=mock` | Deterministic vectors from a hash of the text, so similar searches are repeatable | none |
| Captcha | `CAPTCHA_DRIVER=mock` | Always passes; token `mock-pass` | none |
| Provisioning: Vercel, GitHub, DNS (D-024, proposed) | `PROVISION_DRIVER=mock` | Simulates project creation, env setup, PR, deploy webhooks (READY after 5 s) and DNS verification (ACTIVE after 30 s); returns fake IDs | `provision.jsonl` |
| File storage | (real) | Supabase local Storage in Docker; no mock needed | none |

### Outbox line format (all `.jsonl` files)

```json
{"at":"2026-12-20T13:02:11.512Z","channel":"sms","driver":"mock","siteId":"...","clientId":"...",
 "to":"+919876543210","template":"enquiry.alert","vars":{"name":"Ravi","phone":"+91 98765 43210"},
 "body":"New enquiry from Ravi (+91 98765 43210) on acmebuilders.in",
 "result":{"providerMessageId":"MOCK-SMS-0001","status":"delivered"},"credits":1,"messageLogId":"..."}
```

### Tools around the outbox

- **MOCK-001** `bun outbox:tail <channel>` prints new lines as they arrive (for watching SMS or OTP notices while testing in the browser).
- **MOCK-002** Hub page `/system/outbox` (staff only, hidden when `APP_ENV=production`): tabs per channel, newest first, search, open email HTML in an iframe, Clear button.
- **MOCK-003** `bun outbox:clear` empties the folder; tests call `resetOutbox()` before each case and `readOutbox(channel)` to assert what was sent.
- **MOCK-004** `bun mock:status <messageLogId> <delivered|failed|read>` simulates a delivery-status webhook, so failure handling and refunds (T-P4-07) can be tested.
- **MOCK-005** The Hub shows a "Mock" badge on every channel running a mock driver (ADP-004); production refuses to start with any mock driver or `OTP_DRIVER=static` unless `ALLOW_MOCK_IN_PRODUCTION=true`.
- **MOCK-006** `.mock-outbox/` is in `.gitignore`. Files rotate at 5 MB per channel.

### Development env block (added to `.env.example`)

```bash
APP_ENV=local
OTP_DRIVER=static
DEV_STATIC_OTP=123456
SMS_DRIVER=mock
WHATSAPP_DRIVER=mock
EMAIL_DRIVER=mock
AI_DRIVER=mock
EMBED_DRIVER=mock
CAPTCHA_DRIVER=mock
PROVISION_DRIVER=mock
MOCK_OUTBOX_DIR=.mock-outbox
MOCK_SMS_MESSAGE_ID=MOCK-SMS-0001
MOCK_SMS_STATUS=delivered
MOCK_WHATSAPP_MESSAGE_ID=MOCK-WA-0001
MOCK_WHATSAPP_STATUS=delivered
MOCK_EMAIL_MESSAGE_ID=MOCK-EMAIL-0001
MOCK_AI_REPLY=This is a test reply from the mock assistant.
MOCK_AI_LATENCY_MS=600
```

These add `OTP_DRIVER`, `DEV_STATIC_OTP`, `PROVISION_DRIVER` and `MOCK_OUTBOX_DIR` to the spec's Environment variables tab; the bootstrap session notes them in `DECISIONS.md`.

## PB-11 Phase plan and P0 tasks

The build follows the specification’s roadmap with one addition: a phase for Ujjwal’s own home site, `sites/atiujjwal`, once content, provisioning and add-ons exist. Hardening and client migrations move one place later. Only P0 is broken into tasks now; each later phase file is drafted by Claude during the previous phase’s /gate and approved by Ujjwal before work starts, which keeps planning accurate and cheap.

| Phase | Outcome | Spec source | Gate |
| --- | --- | --- | --- |
| P0 Foundation | Monorepo, database with full schema and RLS, mock adapters, auth with static OTP, RBAC, audit, shells | Roadmap P0 | T-P0 tests + Ujjwal logs in to Hub and Dashboard |
| P1 Hub core | Clients, plans, subscriptions, GST invoices (dummy-flagged), payments, credits | Roadmap P1 | T-P1 tests |
| P2 Content | Schema editor, Dashboard editing, media, Content API, SDK, starter kit | Roadmap P2 | T-P2 tests; starter renders from API |
| P3 Provisioning | Wizard, provisioning job, deploy pipeline, domains — all on mock drivers | Roadmap P3 | T-P3 automated tests on mocks; real-domain test waits for Ujjwal’s go-ahead |
| P4 Engagement | Enquiries, bookings, blog, newsletter, chatbot, SMS/WhatsApp on mocks | Roadmap P4 | T-P4 tests |
| P5 Home site | `sites/atiujjwal`: custom design introducing Ujjwal’s services, products (Fatima Hospital systems, ePadm, hotelManagerApp), pricing, contact; content in his Dashboard; enquiry form + chatbot | New (D-021) | Lighthouse budget, all content editable, enquiry lands in Dashboard |
| P6 Hardening | Security review, backups, monitoring, load test, docs | Roadmap P5 | T-P5 tests |
| P7 First clients | Migrate 2 to 3 existing client sites | Roadmap P6 | T-P6 tests |

### P0 task breakdown (`docs/build/phases/P0.md`)

The bootstrap session writes this file exactly.

```markdown
# P0 Foundation

Goal: a running, secure skeleton every later phase builds on.
Gate: T-P0-01..13 pass (T-P0-02 as amended below); Ujjwal logs in to Hub and Dashboard with DEV_STATIC_OTP.
Spec: 00 § Custom site delivery > Monorepo layout; 00 § Data model; 00 § Security (SEC-001..025);
      00 § Personas, roles and permissions; 01 § 1-11; 02 § 1-2; 05 § 1; PLAYBOOK PB-10; 06 § P0
Amendment (D-020): T-P0-02 becomes "login asks for the OTP step; DEV_STATIC_OTP accepted, any other code rejected".

- [ ] P0-01 Monorepo scaffold: Turborepo + bun workspaces, all package folders with stub index files,
      packages/config (tsconfig strict, eslint, prettier, tailwind preset), .gitignore, .gitattributes,
      root scripts, GitHub Actions ci.yml (install, lint, typecheck, test). Done: bun run build/lint/typecheck pass.
- [ ] P0-02 Database: bunx supabase init, Docker local DB, packages/db with the full Prisma schema from 01,
      first migration, migration 0002 (roles, helper functions, RLS policies, constraints, indexes).
      [DB-001..007, DB-010..012] Done: bun db:migrate on a clean DB succeeds; T-P0-11.
- [ ] P0-03 Tenant access: withTenant(), system context, lint rule banning raw Prisma imports,
      RLS test suite over every tenant table. [DB-005, SEC-010, SEC-011] Done: T-P0-07, T-P0-08.
- [ ] P0-04 Env + ops basics: Zod env validation for apps/platform, structured logger with request IDs,
      /api/health and /api/health/deep, .env.example. [ENV-001, OPS-001, OPS-002] Done: T-P0-01, T-P0-13.
- [ ] P0-05 Adapters: interfaces + mock drivers for otp, sms, whatsapp, email, ai, embed, captcha, provision;
      outbox writer, outbox:tail, outbox:clear, mock:status scripts, resetOutbox/readOutbox test helpers,
      production guard. [ADP-001..005, MOCK-001, 003..006, D-020, D-023] Done: unit tests per driver.
- [ ] P0-06 Platform app shell: Next.js app, host-based routing for hub/app/api
      (local: hub.localhost:3000, app.localhost:3000, api.localhost:3000), route groups, 403/404/error pages.
      Done: each host renders its placeholder page.
- [ ] P0-07 Authentication: staff and client login, Argon2id, sessions, OTP step via otp adapter,
      lockout, forgot/reset, invitations, /account (profile, password, sessions). [SEC-001, SEC-003..005,
      screens 2] Done: T-P0-02 (amended), T-P0-03..06.
- [ ] P0-08 Permissions: RolePermission seed from the role matrices, requirePermission(), session
      context (staff / client / scoped developer), View-as-client session skeleton with banner.
      [RBAC-001..006] Done: T-P0-09.
- [ ] P0-09 Audit: audit service, action registry check, append-only enforcement. [SEC-025] Done: T-P0-10, T-P0-11.
- [ ] P0-10 Design system + shells: packages/ui-app tokens (light/dark), core components, Hub shell
      (sidebar, command palette, global search placeholder), Dashboard shell (site switcher, mobile tab bar).
      [DS-001..005, UX-H01, UX-D01, UX-D06, A11Y-001] Done: T-P0-12.
- [ ] P0-11 Seed: owner user, roles, dummy business settings (isDummy), plans/add-ons/credit packs/weights,
      presets, invoice series, templates, internal client "atiujjwal (internal)" with site atiujjwal,
      demo clients behind SEED_DEMO_DATA. [ENV-002, INV-007, D-021] Done: bun db:reset gives a usable app.
- [ ] P0-12 Outbox viewer: Hub /system/outbox with tabs, search, email preview, clear; Mock badges.
      [MOCK-002, MOCK-005] Done: an OTP login and a test email appear there.
- [ ] P0-13 Gate: /gate — run all T-P0 tests, list manual checks for Ujjwal, draft docs/build/phases/P1.md.
```

## PB-12 Token and context efficiency rules

Most wasted tokens come from reading too much, re-reading, and long conversations that carry old work. These rules keep each session lean.

| ID | Rule |
| --- | --- |
| EFF-001 | One task per session; `/clear` between tasks. Never continue a new task in a session that already finished one. |
| EFF-002 | Never read a whole spec file. Find the heading through `INDEX.md`, then read only that section (search for the heading, read its line range). |
| EFF-003 | Read a file once per session; keep notes of what matters instead of re-reading. Prefer `grep`/search over opening files to find symbols. |
| EFF-004 | Do not paste or echo large outputs. Run tests with filters; on failure show only the failing test names and the first relevant error lines. |
| EFF-005 | Use subagents only for wide searches across many files or for an independent review at a phase gate, never for normal coding. |
| EFF-006 | Plans and reports are short: plan at most 12 lines, end-of-session report at most 6 lines. No restating the spec back. |
| EFF-007 | Generate repetitive code (similar CRUD screens, RLS policies for many tables) from one written pattern plus a small script or loop, not by writing each copy in the conversation. |
| EFF-008 | Keep `CLAUDE.md` under 150 lines, each rules file under 60, `PROGRESS.md` under 80. Trim at every /gate. |
| EFF-009 | When the context window passes about 60% mid-task: save state to `PROGRESS.md`, commit `wip`, `/clear`, continue. Use `/compact` only if there is no clean stopping point. |
| EFF-010 | Do not explore the repo at session start beyond `/start`; the memory files say where things are. |
| EFF-011 | Pick the model by task: the strongest model for architecture, security, billing and RLS tasks; a faster model is fine for repetitive UI or copy tasks if Ujjwal switches it. |
| EFF-012 | Install dependencies once per task, in one command; never try several libraries to compare. |

## PB-13 Scope guardrails

Claude builds what the spec says, in the order the phase file says, and nothing else. When the spec is silent or unclear, Claude asks; it never fills the gap with its own choice.

### Claude must stop and ask (via /ask) when

- A requirement is missing, ambiguous, or two parts of the spec disagree.
- A task seems to need something outside its references (a new table, screen, dependency, service or env variable).
- A test cannot pass without changing the spec’s expected behaviour.
- A design or UX detail is not covered by Screen specs or Design requirements (for example copy, colours, layout of a new state).
- Anything would touch a real outside service, real money, real messages, or production data.
- The repo contains unexpected files or uncommitted changes.
- The same error has been tried 3 times without progress.

### Claude must never

- Add features, pages, settings, fields, roles or options the spec does not list, even small “nice to have” ones.
- Refactor or restyle code outside the current task.
- Edit files in `docs/spec/`, or change `CLAUDE.md` and rules without Ujjwal asking.
- Skip or weaken a test to make it pass, or mark a task done with failing or missing tests.
- Choose a default when the spec gives none.
- Work on a later phase’s tasks early, even if it seems efficient.

### How to ask

/ask writes a `Q-nnn` entry to `QUESTIONS.md` with: the task, the exact spec text involved, 2 to 3 concrete options, and a recommendation with one line of reason. It then asks Ujjwal the same in chat and waits. After the answer, Claude moves the entry to Answered and, if it is a decision, adds a `D-nnn` entry to `DECISIONS.md` quoting Ujjwal.

## PB-14 Project skills and settings files

Five project skills turn the protocol into one-word commands, so Ujjwal types `/next` instead of explaining the process each time. They are set to manual-only (`disable-model-invocation: true`) so they run only when typed. The bootstrap session writes them exactly.

### `.claude/skills/start/SKILL.md`

```markdown
---
name: start
description: Session start ritual for the atiujjwal platform build
disable-model-invocation: true
---
1. Read docs/build/PROGRESS.md and the current phase file it names. Read nothing else yet.
2. Read the Open section of docs/build/QUESTIONS.md. If a [BLOCKING] item affects the current or next task, list it and stop.
3. Run git status. If there are changes you did not expect, list them and stop.
4. If the next task needs the database, run `bunx supabase status`; if it is down, ask Ujjwal to start Docker.
5. Reply in 3 lines: task ID + title; spec sections you will read; tests and requirement IDs that define done.
```

### `.claude/skills/next/SKILL.md`

```markdown
---
name: next
description: Pick and carry out the next task of the current phase
disable-model-invocation: true
---
Run the /start steps if not already done this session. Then Follow PLAYBOOK PB-09 for the first unticked
task without a blocking question: load only its references via docs/spec/INDEX.md, plan in <= 12 lines with a "Please confirm" list, then STOP and wait
for Ujjwal's explicit yes before any code (PB-01), build, test, verify each requirement ID, then run /done.
If a question arises, run /ask and stop the affected work. Never start a second task in this session.
```

### `.claude/skills/done/SKILL.md`

```markdown
---
name: done
description: Session end ritual — verify, record progress, commit
disable-model-invocation: true
---
1. Run bun run typecheck, bun run lint, and tests for affected packages (full suite if shared packages changed).
   Do not continue with failures; fix or report them.
2. Tick the task in the phase file with the session ID (S-nnn = last SESSION_LOG id + 1).
3. Rewrite the Now block and phase table in docs/build/PROGRESS.md (keep under 80 lines).
4. Add one row at the top of docs/build/SESSION_LOG.md.
5. Commit: conventional message with requirement and test IDs. Push to origin main.
6. Report in <= 6 lines: done, tests, anything for Ujjwal to check, next task. End with: "Run /clear, then /next."
If the task is unfinished: record exact state and next step in PROGRESS.md, commit as wip(pn): ..., and say so.
```

### `.claude/skills/gate/SKILL.md`

```markdown
---
name: gate
description: Phase gate review at the end of a phase
disable-model-invocation: true
---
1. Run every automated test for the phase (T-Pn-*) and the full suite. Report pass/fail counts.
2. Produce a table of every requirement ID referenced in the phase file: met / not met / where enforced.
3. List each manual test from docs/spec/06-acceptance-tests.md for this phase with exact steps for Ujjwal.
4. Trim CLAUDE.md, rules and PROGRESS.md to their size limits; remove stale lines.
5. Draft docs/build/phases/P(n+1).md from the roadmap in the spec (tasks sized to one session, each with
   requirement IDs, screens, schema sections and test IDs). Ask Ujjwal to approve it before any work.
6. Only after Ujjwal confirms the manual tests: record the gate date in PROGRESS.md and commit.
```

### `.claude/skills/ask/SKILL.md`

```markdown
---
name: ask
description: Record a question for Ujjwal and stop the affected work
disable-model-invocation: true
---
Append to docs/build/QUESTIONS.md under Open: Q-nnn [BLOCKING <task> | NON-BLOCKING | SUGGESTION], the task, the exact
spec text involved (quote, with file and heading), 2-3 concrete options, your recommendation with one line of reason.
Ask Ujjwal the same question in chat, briefly. Do not implement any option until he answers. After he answers,
move the entry to Answered with his answer, and if it is a decision add D-nnn to DECISIONS.md quoting him.
```

### `.claude/settings.json`

Pre-approves the safe, frequent commands so Claude does not stop for every test run, asks before pushing or installing, and blocks secrets and destructive commands. Both Bash and PowerShell forms are listed because Claude Code on Windows may use either.

```json
{
  "permissions": {
    "allow": [
      "Bash(bun run *)", "Bash(bun test *)", "Bash(bun db:*)", "Bash(bun outbox:*)", "Bash(bun mock:*)",
      "Bash(bunx supabase status)", "Bash(bunx supabase start)", "Bash(bunx prisma *)",
      "Bash(git status *)", "Bash(git diff *)", "Bash(git log *)", "Bash(git add *)", "Bash(git commit *)",
      "PowerShell(bun run *)", "PowerShell(bun test *)", "PowerShell(bun db:*)", "PowerShell(bun outbox:*)",
      "PowerShell(git status *)", "PowerShell(git diff *)", "PowerShell(git add *)", "PowerShell(git commit *)"
    ],
    "ask": [
      "Bash(git push *)", "Bash(bun add *)", "Bash(bun install *)", "Bash(bunx supabase db reset *)",
      "PowerShell(git push *)", "PowerShell(bun add *)"
    ],
    "deny": [
      "Read(./.env.local)", "Read(./**/.env.local)", "Read(./.env.production)",
      "Bash(git push --force *)", "Bash(rm -rf *)", "Bash(curl *)", "Bash(vercel *)",
      "PowerShell(Remove-Item -Recurse *)", "PowerShell(git push --force *)"
    ]
  }
}
```

`.env.local` is denied for reading so secrets never enter the conversation; `.env.example` carries every variable name with safe dev values. `curl` and the Vercel CLI are denied because development uses no real outside services (D-023, D-024); Ujjwal lifts this when he decides to go live.

## PB-15 Prompts Ujjwal types

After bootstrap, most sessions are just `/next`. These are the only longer prompts needed.

### Bootstrap (once, first session)

```text
You are setting up the atiujjwal platform build. In docs/build/PLAYBOOK.md read PB-00 (section map) and
PB-01 (golden rules: never assume, always confirm) first. Then read only PB-03, PB-05, PB-06, PB-07,
PB-10 (env block only), PB-11, PB-14 and PB-16. Find them with: grep -n "^## PB-" docs/build/PLAYBOOK.md
Write NO application code in this session.
0. Check the repo: list files, git status, git log. If anything exists besides docs/, stop and ask me.
1. Show me the exact list of files you will create, plus a "Please confirm" list of anything unclear.
   Wait for my explicit yes.
2. Create exactly: CLAUDE.md, .claude/rules/*.md, .claude/skills/*/SKILL.md, .claude/settings.json,
   docs/build/PROGRESS.md, DECISIONS.md (with D-019..D-024 from PB-03), QUESTIONS.md (with PB-16 as
   Q-001..Q-005), SESSION_LOG.md, docs/build/phases/P0.md (from PB-11), .gitignore (node, next, .env*.local,
   .mock-outbox/, .turbo, coverage), .gitattributes (* text=auto eol=lf).
3. Build docs/spec/INDEX.md (format in PB-07) by grepping only headings: grep -n "^#" docs/spec/*.md
4. Set PROGRESS.md: phase P0, next task P0-01, session S-001.
5. Commit "chore: project context", then ask me before pushing. Report in <= 6 lines and list open questions.
```

### Continue (every normal session)

```text
/next
```

### Resume a half-done task

```text
/start
The last session stopped mid-task (see PROGRESS.md "State" and "Next step"). Continue from exactly there, then /done.
```

### Phase gate

```text
/gate
```

### Answer a question Claude asked

```text
Answer to Q-012: option (a), round to the nearest rupee. Record it, then continue the task.
```

### Report a bug

```text
/start
Bug (not a new feature): <what I did> -> <what happened> -> <what should happen per spec ID ...>.
Write a failing test that reproduces it first, fix only that, run /done with message fix(pn): ...
```

### Spec changed in claude.ai

```text
I re-exported docs/spec/<file>.md. Diff it against the last commit, list what changed in <= 10 lines,
update docs/spec/INDEX.md if headings moved, and tell me which done or planned tasks it affects. Change no code yet.
```

## PB-16 Open questions

The bootstrap session copies these into `QUESTIONS.md` as Q-001 to Q-005. Q-001 and Q-002 must be answered before P0 ends; the others before the phase named.

- [ ] **Q-001 Provisioning mocks (D-024)** — should Vercel, GitHub and DNS steps also run on mock drivers in development, with real ones only when you switch them on? Recommendation: yes. Needed by P0-05.
- [ ] **Q-002 Outbox location (D-023)** — is `.mock-outbox/` at the repo root, with one file per channel and the Hub viewer page, what you meant by “a file to receive SMS”? Needed by P0-05.
- [ ] **Q-003 Repo state** — is `github.com/atiujjwal/atiujjwal` empty and is `C:\Users\KIIT\Desktop\atiUjjwal` empty? If either has content, what should happen to it? Needed at bootstrap.
- [ ] **Q-004 Branching** — commit straight to `main` (fastest, solo), or one branch + pull request per phase? Recommendation: `main` with a git tag at each phase gate. Needed at bootstrap.
- [ ] **Q-005 Home site timing** — the home site is planned as P5 (after add-ons, so it can use the enquiry form and chatbot). Do you want a simpler version live earlier, right after P3? Needed by the P2 gate.
