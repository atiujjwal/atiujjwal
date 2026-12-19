---
name: next
description: Pick and carry out the next task of the current phase
disable-model-invocation: true
---
Run the /start steps if not already done this session. Then Follow PLAYBOOK PB-09 for the first unticked
task without a blocking question: load only its references via docs/spec/INDEX.md, plan in <= 12 lines with a "Please confirm" list, then STOP and wait
for Ujjwal's explicit yes before any code (PB-01), build, test, verify each requirement ID, then run /done.
If a question arises, run /ask and stop the affected work. Never start a second task in this session.
