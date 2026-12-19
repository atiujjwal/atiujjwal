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
