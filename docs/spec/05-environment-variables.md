# Environment variables

Every variable the Platform app, client sites and CI need. The Platform app validates its variables with Zod at startup (`apps/platform/env.ts`) and refuses to start if a required one is missing or malformed (ENV-001). `.env.example` in each app mirrors these tables. Secrets never go in Git; locally they live in `.env.local`, in production in Vercel project settings, in CI in GitHub Actions secrets.

## 1. Platform app (`apps/platform`)

### Core

| Variable | Required | Example | Notes |
| --- | --- | --- | --- |
| `NODE_ENV` | yes | `production` | Set by Next.js |
| `APP_ENV` | yes | `local`, `staging`, `production` | Drives banners, mock guard, cookie domains |
| `PLATFORM_ROOT_DOMAIN` | yes | `atiujjwal.in` | Staging: `staging.atiujjwal.in` style hosts below |
| `HUB_URL` | yes | `https://hub.atiujjwal.in` |  |
| `APP_URL` | yes | `https://app.atiujjwal.in` | Dashboard |
| `API_URL` | yes | `https://api.atiujjwal.in` |  |
| `SITES_STAGING_DOMAIN` | yes | `sites.atiujjwal.in` | Staging hosts are `<slug>.sites.atiujjwal.in` |
| `LOG_LEVEL` | no | `info` | `debug` locally |

### Database and storage

| Variable | Required | Example | Notes |
| --- | --- | --- | --- |
| `DATABASE_URL` | yes | `postgresql://app_user:...@...pooler.supabase.com:6543/postgres?pgbouncer=true` | Pooled, restricted `app_user` role (DB-005) |
| `DIRECT_URL` | yes | `postgresql://postgres:...@db.<ref>.supabase.co:5432/postgres` | Migrations only; not set in the runtime env of production functions if avoidable |
| `SUPABASE_URL` | yes | `https://<ref>.supabase.co` | Storage only |
| `SUPABASE_SERVICE_ROLE_KEY` | yes | secret | Server only; used for storage uploads and signed URLs |
| `STORAGE_BUCKET_PUBLIC` | yes | `site-media` | Public bucket for site images |
| `STORAGE_BUCKET_PRIVATE` | yes | `private-files` | Invoices, proofs, attachments, exports |
| `REDIS_URL` | yes | `https://<id>.upstash.io` | Upstash REST URL |
| `REDIS_TOKEN` | yes | secret |  |

### Security

| Variable | Required | Example | Notes |
| --- | --- | --- | --- |
| `ENCRYPTION_KEY` | yes | 32-byte base64 | AES-256-GCM for secrets in DB (DB-006); rotate with `ENCRYPTION_KEY_PREVIOUS` |
| `ENCRYPTION_KEY_PREVIOUS` | no | 32-byte base64 | Decrypt-only during rotation |
| `SESSION_SECRET` | yes | 64 random bytes | Signs session cookies |
| `HASH_PEPPER` | yes | 32 random bytes | Added to API key, token and IP hashes |
| `PREVIEW_TOKEN_SECRET` | yes | 32 random bytes | Signs preview links (CMS-003) |
| `CRON_SECRET` | yes | 32 random bytes | Vercel Cron sends it; job worker route rejects other callers |
| `INTERNAL_API_TOKEN` | yes | 32 random bytes | GitHub Actions calls `/v1/internal/*` with it |
| `VERCEL_WEBHOOK_SECRET` | yes | secret | Verifies Vercel deployment webhooks |
| `HUB_ALLOWED_IPS` | no | `1.2.3.4,5.6.7.0/24` | Optional Hub IP allow-list |
| `BREACHED_PASSWORD_CHECK` | no | `true` | k-anonymity check against a breached-password list (SEC-001) |

### Vercel and GitHub (provisioning)

| Variable | Required | Example | Notes |
| --- | --- | --- | --- |
| `VERCEL_TOKEN` | yes | secret | Team token with project and domain scopes |
| `VERCEL_TEAM_ID` | yes | `team_xxx` |  |
| `VERCEL_SITE_REGION` | yes | `bom1` | Function region for every client site (PRV-007) |
| `GITHUB_TOKEN` | yes | fine-grained token | Repo contents + actions write on the platform repo only |
| `GITHUB_REPO` | yes | `atiujjwal/platform` |  |
| `GITHUB_DEFAULT_BRANCH` | yes | `main` |  |

### Vendor drivers (D-010)

| Variable | Required | Example | Notes |
| --- | --- | --- | --- |
| `SMS_DRIVER` | yes | `mock` | `mock` or a real driver name later |
| `WHATSAPP_DRIVER` | yes | `mock` |  |
| `EMAIL_DRIVER` | yes | `zeptomail` | `mock` locally |
| `AI_DRIVER` | yes | `mock` | later `openai` or `gemini` |
| `EMBED_DRIVER` | yes | `mock` |  |
| `CAPTCHA_DRIVER` | yes | `mock` | later `turnstile` |
| `ALLOW_MOCK_IN_PRODUCTION` | no | `true` | Must be `true` for production to start while any driver is `mock` (ADP-004) |
| `MOCK_SMS_MESSAGE_ID` | no | `MOCK-SMS-0001` | Static value returned by mock driver |
| `MOCK_SMS_STATUS` | no | `delivered` | `delivered`, `sent` or `failed` |
| `MOCK_WHATSAPP_MESSAGE_ID` | no | `MOCK-WA-0001` |  |
| `MOCK_WHATSAPP_STATUS` | no | `delivered` |  |
| `MOCK_EMAIL_MESSAGE_ID` | no | `MOCK-EMAIL-0001` |  |
| `MOCK_AI_REPLY` | no | `This is a test reply from the mock assistant.` | Returned for every chatbot message |
| `MOCK_AI_LATENCY_MS` | no | `600` | Simulates streaming delay |
| `ZEPTOMAIL_TOKEN` | if `EMAIL_DRIVER=zeptomail` | secret |  |
| `ZEPTOMAIL_FROM_EMAIL` | if zeptomail | `no-reply@atiujjwal.in` | Domain must be verified in ZeptoMail |
| `ZEPTOMAIL_FROM_NAME` | if zeptomail | `atiujjwal` |  |
| `ZEPTOMAIL_BOUNCE_ADDRESS` | if zeptomail | `bounce@bounce.atiujjwal.in` |  |
| `OPENAI_API_KEY`, `OPENAI_CHAT_MODEL`, `OPENAI_EMBED_MODEL` | when AI driver is openai | secret, model names | Decided when vendor is chosen |
| `GEMINI_API_KEY`, `GEMINI_CHAT_MODEL`, `GEMINI_EMBED_MODEL` | when AI driver is gemini | secret, model names |  |
| `TURNSTILE_SECRET_KEY` | when captcha is turnstile | secret |  |

When a real SMS/WhatsApp vendor is chosen, its variables are added here with the driver (for example `<VENDOR>_AUTH_KEY`, `<VENDOR>_SENDER_ID`). Driver credentials may instead be stored encrypted in Hub Settings → Drivers; env values win when both exist.

### Monitoring

| Variable | Required | Example | Notes |
| --- | --- | --- | --- |
| `SENTRY_DSN` | staging, production | DSN |  |
| `SENTRY_AUTH_TOKEN` | CI only | secret | Source map upload |
| `ALERT_EMAIL` | yes | `alerts@atiujjwal.in` | OPS-003 |
| `BETTERSTACK_HEARTBEAT_URL` | no | URL | Job worker pings it each run |

### Seed and test

| Variable | Required | Example | Notes |
| --- | --- | --- | --- |
| `SEED_OWNER_EMAIL` | for seed | `ujjwal@atiujjwal.in` |  |
| `SEED_OWNER_PASSWORD` | for seed | strong password | MFA must be set on first login |
| `SEED_DEMO_DATA` | no | `true` | Adds the 3 demo clients (ENV-002); always `false` in production |
| `TEST_DATABASE_URL` | tests | local Postgres URL | Integration tests run against it with RLS on |

## 2. Client site (`sites/<slug>`)

Set automatically by the provisioning job in each site's Vercel project; developers copy them into `.env.local` with `bun platform site:env <slug>` (staff login required).

| Variable | Exposed to browser | Example | Notes |
| --- | --- | --- | --- |
| `PLATFORM_API_URL` | no | `https://api.atiujjwal.in/v1` |  |
| `SITE_ID` | no | UUID |  |
| `SITE_API_KEY` | no | `sk_live_...` | Read-only, this site only (SEC-012) |
| `REVALIDATE_SECRET` | no | secret | Verifies revalidation webhooks |
| `PREVIEW_VERIFY_URL` | no | `https://api.atiujjwal.in/v1/preview/verify` | Used by draft handler |
| `NEXT_PUBLIC_PLATFORM_API_URL` | yes | `https://api.atiujjwal.in/v1` |  |
| `NEXT_PUBLIC_SITE_ID` | yes | UUID |  |
| `NEXT_PUBLIC_SITE_PUBLIC_KEY` | yes | `pk_...` | Only allows Public Write API calls from the site's own domains |
| `NEXT_PUBLIC_CAPTCHA_SITE_KEY` | yes | empty in mock mode |  |
| `NEXT_PUBLIC_MEDIA_HOST` | yes | `<ref>.supabase.co` | For the image loader |

## 3. GitHub Actions secrets and variables

| Name | Type | Used by |
| --- | --- | --- |
| `VERCEL_TOKEN` | secret | deploy-sites.yml, ci.yml previews |
| `VERCEL_ORG_ID` | variable | Vercel CLI |
| `PLATFORM_VERCEL_PROJECT_ID` | variable | Deploying the Platform app itself |
| `PLATFORM_INTERNAL_API_URL` | variable | `https://api.atiujjwal.in/v1/internal` |
| `INTERNAL_API_TOKEN` | secret | Reading site deploy targets and reporting results |
| `DIRECT_URL` | secret | Running migrations before the Platform deploy (ENV-003) |
| `SENTRY_AUTH_TOKEN` | secret | Source maps |
| `TURBO_TOKEN`, `TURBO_TEAM` | secret, variable | Remote build cache (optional) |

## 4. Rules

- **ENV-010** Staging and production never share secrets, databases, buckets or Vercel projects.
- **ENV-011** Rotating `SITE_API_KEY` (Hub → Site → Keys) updates the Vercel env and redeploys the site automatically; the old key works for 24 hours (SEC-012).
- **ENV-012** `NEXT_PUBLIC_*` variables must never hold secrets; a CI check fails the build if a value matching a secret pattern (`sk_`, `-----BEGIN`, long base64) appears in one.
- **ENV-013** Local development needs only `bun install`, `supabase start`, copying `.env.example` to `.env.local`, `bun db:migrate`, `bun db:seed` and `bun dev`; all drivers default to `mock`.
