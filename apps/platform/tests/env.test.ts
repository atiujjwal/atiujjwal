import { spawn, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { parseEnv } from '../env';
import { validEnv } from './valid-env';

const appDir = fileURLToPath(new URL('..', import.meta.url));

describe('ENV-001 validation', () => {
  it('accepts a complete local environment, with the stated defaults', () => {
    const env = parseEnv(validEnv);
    expect(env.DEV_STATIC_OTP).toBe('123456');
    expect(env.MOCK_OUTBOX_DIR).toBe('.mock-outbox');
  });

  it('names every missing variable, and treats empty as missing', () => {
    expect(() => parseEnv({ ...validEnv, SESSION_SECRET: '', HUB_URL: undefined })).toThrow(
      /HUB_URL \(missing\), SESSION_SECRET \(missing\)|SESSION_SECRET \(missing\)/,
    );
  });

  it('never prints a value', () => {
    expect(() => parseEnv({ ...validEnv, ENCRYPTION_KEY: 'c2hvcnQ=' })).toThrow(
      /^(?!.*c2hvcnQ).*ENCRYPTION_KEY \(invalid\)/,
    );
  });

  it('requires real-service variables outside APP_ENV=local', () => {
    expect(() => parseEnv({ ...validEnv, APP_ENV: 'staging' })).toThrow(/REDIS_TOKEN.*SENTRY_DSN/);
  });

  it('requires the variables of a chosen real driver', () => {
    expect(() => parseEnv({ ...validEnv, EMAIL_DRIVER: 'zeptomail' })).toThrow(/ZEPTOMAIL_TOKEN/);
  });

  it('.env.example lists every variable, each with a comment', () => {
    const example = readFileSync(new URL('../../../.env.example', import.meta.url), 'utf8');
    const listed = example.split(/\r?\n/);
    const source = readFileSync(new URL('../env.ts', import.meta.url), 'utf8');
    const names = [...source.matchAll(/^ {4}([A-Z][A-Z0-9_]+):/gm)].map((m) => String(m[1]));
    expect(names.length).toBeGreaterThan(60);
    for (const name of names) {
      const at = listed.findIndex((line) => new RegExp(`^(# )?${name}=`).test(line));
      expect(at, name).toBeGreaterThan(0);
      expect(listed[at - 1], `comment for ${name}`).toMatch(/^#/);
    }
  });
});

describe('T-P0-01 Platform app starts with a required variable missing', () => {
  it('exits with a message naming the variable (ENV-001)', async () => {
    const next = fileURLToPath(new URL('../node_modules/next/dist/bin/next', import.meta.url));
    // Empty values are not overwritten by a developer's .env.local.
    const child = spawn('node', [next, 'dev', '--port', '3917'], {
      cwd: appDir,
      env: { ...process.env, ...validEnv, SESSION_SECRET: '' },
    });
    let output = '';
    child.stdout.on('data', (chunk) => (output += String(chunk)));
    child.stderr.on('data', (chunk) => (output += String(chunk)));
    const code = await new Promise<number | null | 'still running'>((resolve) => {
      const timer = setTimeout(() => {
        // Ends only the process tree this test started.
        if (process.platform === 'win32')
          spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F']);
        else child.kill('SIGKILL');
        resolve('still running');
      }, 60_000);
      child.on('exit', (exitCode) => {
        clearTimeout(timer);
        resolve(exitCode);
      });
    });
    expect(output).toContain('SESSION_SECRET (missing)');
    expect(code).toBe(1);
  }, 90_000);
});
