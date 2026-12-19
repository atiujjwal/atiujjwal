# Questions for Ujjwal

## Open
### Q-001 [BLOCKING P0-05] Provisioning mocks (D-024)
Should the Vercel, GitHub and DNS steps also run on mock drivers in development, with real ones only when you
switch them on? Recommendation: yes.

### Q-002 [BLOCKING P0-05] Outbox location (D-023)
Is .mock-outbox/ at the repo root, with one file per channel and the Hub viewer page, what you meant by
"a file to receive SMS"?

### Q-005 [NON-BLOCKING, needed by the P2 gate] Home site timing
The home site is planned as P5 (after add-ons, so it can use the enquiry form and chatbot). Do you want a
simpler version live earlier, right after P3?

### Q-006 [BLOCKING P0] Proposed tools
00-specification.md, SPEC-20: "approve Upstash Redis, Sentry, Better Stack, TipTap, React-PDF, Postgres job
table + Vercel Cron. Needed for P0." Options: (a) approve all, (b) approve some, (c) decide when a task first
needs one. Recommendation: (c), as PB-01 confirms Proposed items when a task first depends on them.

### Q-007 [NON-BLOCKING] Allow list in .claude/settings.json
PB-14 pre-approves commands (bun run, bun test, git add, git commit and others). Claude does not widen its own
permissions, so only the ask and deny rules were written. Paste the "allow" list from PLAYBOOK PB-14 yourself
if you want fewer prompts.

## Answered
- Q-003 2026-12-19 Repo state: the local folder was empty; the GitHub repo is the public profile repo.
  Answer: "use this existing repo: https://github.com/atiujjwal/atiujjwal.git" (D-026)
- Q-004 2026-12-19 Branching: "Main, ask before push" (D-025)
