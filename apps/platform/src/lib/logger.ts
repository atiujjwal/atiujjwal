// OPS-001: structured JSON logs with request, site and user IDs. Never passwords, tokens or full
// phone numbers (D-054).
const levels = { debug: 10, info: 20, warn: 30, error: 40 } as const;
type Level = keyof typeof levels;

export interface LogContext {
  requestId?: string;
  siteId?: string;
  userId?: string;
}

const secretKey = /password|passwd|secret|token|authorization|cookie|api[-_]?key|pepper|otp/i;
const phoneKey = /phone|mobile|whatsapp|^to$/i;
// 10 to 15 digits standing alone, so that IDs such as UUIDs are left as they are.
const phoneInText = /(?<![\w-])\+?\d(?:[ -]?\d){9,14}(?![\w-])/g;
const urlPassword = /(:\/\/[^:\s/]*:)[^@\s]+@/g;

const maskPhone = (value: string) => `******${value.replace(/\D/g, '').slice(-4)}`;
const scrubText = (value: string) =>
  value.replace(urlPassword, '$1***@').replace(phoneInText, maskPhone);

function scrub(value: unknown, key = '', seen = new WeakSet<object>()): unknown {
  if (phoneKey.test(key) && (typeof value === 'number' || /\d{5}/.test(String(value)))) {
    if (typeof value === 'string' || typeof value === 'number') return maskPhone(String(value));
  }
  if (typeof value === 'string') return scrubText(value);
  if (typeof value === 'bigint') return value.toString();
  if (typeof value !== 'object' || value === null) return value;
  if (value instanceof Date) return value.toISOString();
  if (seen.has(value)) return '[circular]';
  seen.add(value);
  if (value instanceof Error) {
    return {
      name: value.name,
      message: scrubText(value.message),
      stack: value.stack && scrubText(value.stack),
    };
  }
  if (Array.isArray(value)) return value.map((item) => scrub(item, key, seen));
  return Object.fromEntries(
    Object.entries(value)
      .filter(([name]) => !secretKey.test(name))
      .map(([name, item]) => [name, scrub(item, name, seen)]),
  );
}

function write(level: Level, message: string, fields: LogContext & Record<string, unknown> = {}) {
  const minimum = levels[process.env.LOG_LEVEL as Level] ?? levels.info;
  if (levels[level] < minimum) return;
  const { requestId = null, siteId = null, userId = null, ...rest } = fields;
  const line = JSON.stringify({
    ...(scrub(rest) as object),
    time: new Date().toISOString(),
    level,
    message: scrubText(message),
    requestId,
    siteId,
    userId,
  });
  process.stdout.write(`${line}\n`);
}

type Fields = LogContext & Record<string, unknown>;

export const logger = {
  debug: (message: string, fields?: Fields) => write('debug', message, fields),
  info: (message: string, fields?: Fields) => write('info', message, fields),
  warn: (message: string, fields?: Fields) => write('warn', message, fields),
  error: (message: string, fields?: Fields) => write('error', message, fields),
};
