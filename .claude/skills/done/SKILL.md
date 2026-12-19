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
5. Commit: conventional message with requirement and test IDs. Ask Ujjwal, then push to origin main.
6. Report in <= 6 lines: done, tests, anything for Ujjwal to check, next task. End with: "Run /clear, then /next."
If the task is unfinished: record exact state and next step in PROGRESS.md, commit as wip(pn): ..., and say so.
