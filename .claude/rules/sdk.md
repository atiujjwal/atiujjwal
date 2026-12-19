---
paths:
  - "packages/sdk/**"
  - "packages/widgets/**"
---
# SDK rules
- Public surface exactly as docs/spec/04-sdk-reference.md. No extra exports without a DECISIONS entry.
- server entry imports "server-only"; client entry never touches secrets.
- Every SDK change needs a test and a CHANGELOG line in packages/sdk/CHANGELOG.md.
