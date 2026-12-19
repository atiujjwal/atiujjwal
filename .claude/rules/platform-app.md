---
paths:
  - "apps/platform/**"
---
# Platform app rules
- Route groups: (hub) for hub.*, (dashboard) for app.*, (api) for api.*; host routing in middleware.
- Server actions live next to their route in actions.ts; each starts with requirePermission(...).
- Shared Zod schemas in apps/platform/lib/schemas, used by both form and action.
- UI from packages/ui-app only; follow Screen specs (docs/spec/02-screen-specs.md) for each screen:
  loading skeleton, empty state, error state, mobile layout.
- Toasts name what happened ("Invoice WS/26-27/0007 issued").
- Jobs: enqueue with enqueueJob(type, payload, {dedupeKey}); handlers in apps/platform/jobs/<type>.ts.
