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
