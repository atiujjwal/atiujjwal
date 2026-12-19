---
paths:
  - "sites/**"
  - "templates/**"
---
# Client site rules
- Sites only use @platform/sdk and @platform/widgets; never import from apps/ or packages/db.
- Follow SDK-001..006. Business details always from getSettings().
- Each site's design is unique; do not copy another site's components into it.
- Performance budget SITE-005 must pass before a site task is done.
