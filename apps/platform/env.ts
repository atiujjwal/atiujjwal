// ENV-001: the Platform's variables (05 section 1, PB-10), validated with Zod at boot.
import { z } from 'zod';

type Source = Record<string, string | undefined>;

const text = z.string();
const url = z.url();
// ENCRYPTION_KEY is "32-byte base64" (05 section 1).
const key32 = z
  .base64()
  .refine((v) => Buffer.from(v, 'base64').length === 32, 'must be 32 bytes, base64 encoded');

function schema(source: Source) {
  const local = source.APP_ENV === 'local';
  // Real-service variables are optional on a developer machine (D-049).
  const real = <T extends z.ZodType>(type: T) => (local ? type.optional() : type);
  const when = (condition: boolean) => (condition ? text : text.optional());
  const zepto = source.EMAIL_DRIVER === 'zeptomail';
  const openai = source.AI_DRIVER === 'openai';
  const gemini = source.AI_DRIVER === 'gemini';

  return z.object({
    NODE_ENV: z.enum(['development', 'production', 'test']),
    APP_ENV: z.enum(['local', 'staging', 'production']),
    PLATFORM_ROOT_DOMAIN: text,
    HUB_URL: url,
    APP_URL: url,
    API_URL: url,
    SITES_STAGING_DOMAIN: text,
    LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),

    DATABASE_URL: url,
    // Migrations only; 05 asks to keep it out of deployed functions.
    DIRECT_URL: local ? url : url.optional(),
    SUPABASE_URL: real(url),
    SUPABASE_SERVICE_ROLE_KEY: real(text),
    STORAGE_BUCKET_PUBLIC: real(text),
    STORAGE_BUCKET_PRIVATE: real(text),
    REDIS_URL: real(url),
    REDIS_TOKEN: real(text),

    ENCRYPTION_KEY: key32,
    ENCRYPTION_KEY_PREVIOUS: key32.optional(),
    SESSION_SECRET: text,
    HASH_PEPPER: text,
    PREVIEW_TOKEN_SECRET: text,
    CRON_SECRET: text,
    INTERNAL_API_TOKEN: text,
    VERCEL_WEBHOOK_SECRET: real(text),
    HUB_ALLOWED_IPS: text.optional(),
    BREACHED_PASSWORD_CHECK: z.enum(['true', 'false']).optional(),

    VERCEL_TOKEN: real(text),
    VERCEL_TEAM_ID: real(text),
    VERCEL_SITE_REGION: real(text),
    GITHUB_TOKEN: real(text),
    GITHUB_REPO: real(text),
    GITHUB_DEFAULT_BRANCH: real(text),

    OTP_DRIVER: text,
    DEV_STATIC_OTP: z
      .string()
      .regex(/^\d{6}$/, 'must be 6 digits')
      .default('123456'),
    SMS_DRIVER: text,
    WHATSAPP_DRIVER: text,
    EMAIL_DRIVER: text,
    AI_DRIVER: text,
    EMBED_DRIVER: text,
    CAPTCHA_DRIVER: text,
    PROVISION_DRIVER: text,
    ALLOW_MOCK_IN_PRODUCTION: z.enum(['true', 'false']).optional(),
    MOCK_OUTBOX_DIR: text.default('.mock-outbox'),
    MOCK_SMS_MESSAGE_ID: text.optional(),
    MOCK_SMS_STATUS: z.enum(['delivered', 'sent', 'failed']).optional(),
    MOCK_WHATSAPP_MESSAGE_ID: text.optional(),
    MOCK_WHATSAPP_STATUS: z.enum(['delivered', 'sent', 'failed']).optional(),
    MOCK_EMAIL_MESSAGE_ID: text.optional(),
    MOCK_AI_REPLY: text.optional(),
    MOCK_AI_LATENCY_MS: z.coerce.number().int().nonnegative().optional(),

    ZEPTOMAIL_TOKEN: when(zepto),
    ZEPTOMAIL_FROM_EMAIL: when(zepto),
    ZEPTOMAIL_FROM_NAME: when(zepto),
    ZEPTOMAIL_BOUNCE_ADDRESS: when(zepto),
    OPENAI_API_KEY: when(openai),
    OPENAI_CHAT_MODEL: when(openai),
    OPENAI_EMBED_MODEL: when(openai),
    GEMINI_API_KEY: when(gemini),
    GEMINI_CHAT_MODEL: when(gemini),
    GEMINI_EMBED_MODEL: when(gemini),
    TURNSTILE_SECRET_KEY: when(source.CAPTCHA_DRIVER === 'turnstile'),

    SENTRY_DSN: real(url),
    ALERT_EMAIL: z.email(),
    BETTERSTACK_HEARTBEAT_URL: url.optional(),

    SEED_OWNER_EMAIL: z.email().optional(),
    SEED_OWNER_PASSWORD: text.optional(),
    SEED_DEMO_DATA: z.enum(['true', 'false']).optional(),
    TEST_DATABASE_URL: url.optional(),
  });
}

export type Env = z.infer<ReturnType<typeof schema>>;

export function parseEnv(source: Source): Env {
  // A variable left empty in .env.local counts as missing.
  const values = Object.fromEntries(Object.entries(source).filter(([, value]) => value !== ''));
  const result = schema(values).safeParse(values);
  if (result.success) return result.data;
  // Names only: a value may be a secret.
  const problems = result.error.issues.map((issue) => {
    const name = String(issue.path[0]);
    return `${name} (${values[name] === undefined ? 'missing' : 'invalid'})`;
  });
  throw new Error(`Invalid environment variables: ${problems.join(', ')}. See .env.example.`);
}

let cached: Env | undefined;

export function env(): Env {
  cached ??= parseEnv(process.env);
  return cached;
}
