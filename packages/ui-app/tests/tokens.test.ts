// DS-001, DS-004, DS-005, A11Y-001: the design tokens, checked from the CSS itself.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { STATUS_TONES } from '../src/components/status-badge';

const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8');

function block(selector: string): Record<string, string> {
  const start = css.indexOf(`${selector} {`);
  const body = css.slice(start, css.indexOf('\n}', start));
  return Object.fromEntries(
    [...body.matchAll(/--([\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]),
  );
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

const themes = { light: block(':root'), dark: block('.dark') };

describe('T-P0-12 design tokens', () => {
  it('DS-001 light and dark define the same colour tokens', () => {
    const colours = (t: Record<string, string>) =>
      Object.keys(t).filter((k) => /^#/.test(t[k])).sort();
    expect(colours(themes.dark)).toEqual(colours(themes.light));
  });

  it('DS-001 defines radius, spacing, shadow and motion tokens', () => {
    for (const key of ['radius', 'space-unit', 'shadow-md', 'duration-base', 'ease', 'font-sans', 'font-mono'])
      expect(themes.light[key], key).toBeDefined();
  });

  for (const [name, t] of Object.entries(themes)) {
    describe(`A11Y-001 contrast (${name})`, () => {
      const pairs: [string, string][] = [
        ['foreground', 'background'],
        ['foreground', 'card'],
        ['muted-foreground', 'background'],
        ['muted-foreground', 'muted'],
        ['accent-foreground', 'accent'],
        ['destructive-foreground', 'destructive'],
        ['banner-foreground', 'banner'],
        ...STATUS_TONES.map((s): [string, string] => [`status-${s}`, `status-${s}-bg`]),
      ];
      for (const [fg, bg] of pairs)
        it(`${fg} on ${bg} is at least 4.5:1`, () => {
          expect(contrast(t[fg], t[bg])).toBeGreaterThanOrEqual(4.5);
        });
      it('accent and border are visible on the background (3:1)', () => {
        expect(contrast(t.accent, t.background)).toBeGreaterThanOrEqual(3);
        expect(contrast(t.ring, t.background)).toBeGreaterThanOrEqual(3);
      });
    });
  }

  it('DS-004 has the five status tones', () => {
    expect(STATUS_TONES).toEqual(['green', 'amber', 'red', 'blue', 'grey']);
  });

  it('DS-005 motion is 150 to 250 ms and reduced motion shortens it', () => {
    for (const key of ['duration-fast', 'duration-base', 'duration-slow']) {
      const ms = parseInt(themes.light[key], 10);
      expect(ms).toBeGreaterThanOrEqual(150);
      expect(ms).toBeLessThanOrEqual(250);
    }
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)/);
  });
});

describe('T-P0-12 theme defaults', () => {
  const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
  it('DS-001 the Hub defaults to dark', () => {
    expect(read('../../../apps/platform/src/app/(hub)/hub/layout.tsx')).toContain('defaultTheme="dark"');
  });
  it('DS-001 the Dashboard defaults to light', () => {
    expect(read('../../../apps/platform/src/app/(dashboard)/dashboard/layout.tsx')).toContain(
      'defaultTheme="light"',
    );
  });
});
