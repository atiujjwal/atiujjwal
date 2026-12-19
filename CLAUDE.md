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
