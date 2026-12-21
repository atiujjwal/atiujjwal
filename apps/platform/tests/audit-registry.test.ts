// T-P0-10 (SEC-025): every create/update/delete operation is in the action registry and writes an audit row.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { AUDIT_ACTIONS, OPERATIONS } from '../src/lib/audit/registry';

const src = join(import.meta.dirname, '../src');

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return files(path);
    return /\.(ts|tsx)$/.test(name) ? [path] : [];
  });
}

const sources = files(src).map((path) => ({ path, text: readFileSync(path, 'utf8') }));
const withoutRegistry = sources.filter(
  (file) => !file.path.replaceAll('\\', '/').endsWith('audit/registry.ts'),
);

/** Actions passed to audit(): the quoted strings on each `action:` line of an audit() change object. */
function usedActions(): Set<string> {
  const used = new Set<string>();
  for (const { text } of withoutRegistry) {
    if (!text.includes('await audit(')) continue;
    for (const line of text.split('\n')) {
      const match = /^\s*action:\s*(.+),\s*$/.exec(line);
      if (!match?.[1]) continue;
      for (const quoted of match[1].matchAll(/'([a-z_]+\.[a-z_]+)'/g)) used.add(quoted[1]);
    }
  }
  return used;
}

describe('T-P0-10 action registry', () => {
  it('lists every exported server action', () => {
    const exported: string[] = [];
    for (const { text } of sources) {
      if (!/^['"]use server['"];?/m.test(text)) continue;
      for (const match of text.matchAll(/^export async function (\w+)/gm)) exported.push(match[1]);
    }
    expect(exported.length).toBeGreaterThan(0);
    const registered = new Set(OPERATIONS.map((operation) => operation.name));
    expect(exported.filter((name) => !registered.has(name))).toEqual([]);
  });

  it('gives every registered operation at least one audit action', () => {
    expect(OPERATIONS.filter((operation) => operation.writes.length === 0)).toEqual([]);
  });

  it('only uses registered actions in audit() calls', () => {
    const known = new Set<string>(AUDIT_ACTIONS);
    expect([...usedActions()].filter((action) => !known.has(action))).toEqual([]);
  });

  it('has no registered action that is never written', () => {
    const used = usedActions();
    expect(AUDIT_ACTIONS.filter((action) => !used.has(action))).toEqual([]);
    const claimed = new Set(OPERATIONS.flatMap((operation) => operation.writes));
    expect(AUDIT_ACTIONS.filter((action) => !claimed.has(action))).toEqual([]);
  });

  it('keeps audit() as the only writer of audit_logs', () => {
    const writers = sources
      .filter(({ text }) => /auditLog\.(create|createMany|update|upsert|delete)/.test(text))
      .map(({ path }) => path);
    expect(writers).toEqual([]);
  });
});
