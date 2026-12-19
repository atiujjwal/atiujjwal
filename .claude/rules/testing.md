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
