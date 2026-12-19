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
