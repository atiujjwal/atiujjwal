# Questions for Ujjwal

## Open
### Q-007 [NON-BLOCKING] Allow list in .claude/settings.json
PB-14 pre-approves commands (bun run, bun test, git add, git commit and others). Claude does not widen its own
permissions, so only the ask and deny rules were written. Paste the "allow" list from PLAYBOOK PB-14 yourself
if you want fewer prompts.
Ujjwal 2026-12-20: "yes", wants the allow list. Stays open until Ujjwal has pasted it.


### Q-008 [NON-BLOCKING, needed by the P3 gate] What the early home site contains
Q-005 was answered yes: a simpler atiujjwal home site goes live right after P3. Which pages and features
should it have, before the P5 add-ons (enquiry form, chatbot) exist?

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
