/**
 * `showdeck test`: open every deck's preview in a headless browser, fail on render errors, and
 * run axe on what it renders. Playwright and axe-core are optional peer dependencies: loaded here
 * only, so `dev` and `build` never need them.
 */
import type { Browser, BrowserType } from 'playwright';
import { previewUrl, type Manifest, type ResolvedConfig } from '@showdeckjs/core';

export const IMPACTS = ['minor', 'moderate', 'serious', 'critical'] as const;
export type Impact = (typeof IMPACTS)[number];

export interface TestTarget {
  /** `<product>/<component>/<deck>:<kind>`, plus the theme when there are several. */
  name: string;
  /** Path of the preview under the server's origin. */
  url: string;
}

/** One preview per deck variant and preview theme (dark themes fail contrast on their own). */
export function testTargets(
  manifest: Manifest,
  config: Pick<ResolvedConfig, 'base' | 'preview'>,
): TestTarget[] {
  const themes = config.preview.themes;
  return Object.values(manifest.examples).flatMap((deck) =>
    deck.variants.flatMap((variant) =>
      themes.map((theme) => ({
        name: themes.length > 1 ? `${variant.key} (${theme})` : variant.key,
        url: previewUrl(config.base, {
          product: deck.product,
          component: deck.component,
          deck: deck.id,
          variant: variant.kind,
          theme,
          ...(deck.layout && deck.layout !== 'padded' ? { layout: deck.layout } : {}),
        }),
      })),
    ),
  );
}

export interface AxeViolation {
  id: string;
  impact?: string | null;
  help: string;
  helpUrl: string;
  nodes: { target: unknown[] }[];
}

/** Violations at `level` or worse, one readable line each. */
export function violationLines(violations: AxeViolation[], level: Impact): string[] {
  const min = IMPACTS.indexOf(level);
  return violations
    .filter((v) => IMPACTS.indexOf((v.impact ?? 'minor') as Impact) >= min)
    .map(
      (v) =>
        `${v.id} (${v.impact ?? 'minor'}): ${v.help}. ${v.nodes.map((n) => n.target.join(' ')).join(', ')} ${v.helpUrl}`,
    );
}

export interface TargetResult {
  name: string;
  problems: string[];
}

/** The report printed at the end; `failed` is the number of targets with problems. */
export function report(results: TargetResult[]): { text: string; failed: number } {
  const lines: string[] = [];
  let failed = 0;
  for (const r of results) {
    if (r.problems.length === 0) {
      lines.push(`  ✓ ${r.name}`);
      continue;
    }
    failed++;
    lines.push(`  ✗ ${r.name}`);
    for (const p of r.problems) lines.push(`      ${p.replaceAll('\n', '\n      ')}`);
  }
  const passed = results.length - failed;
  lines.push('', `${String(passed)} passed, ${String(failed)} failed`);
  return { text: lines.join('\n'), failed };
}

const MISSING = `showdeck test needs Playwright and axe-core. Install them:

  npm install -D playwright axe-core
  npx playwright install chromium`;

async function load(): Promise<{ chromium: BrowserType; axeSource: string }> {
  try {
    const [{ chromium }, axe] = await Promise.all([
      import('playwright'),
      import('axe-core') as Promise<{ default: { source: string } }>,
    ]);
    return { chromium, axeSource: axe.default.source };
  } catch {
    throw new Error(MISSING);
  }
}

/** Opens one preview; returns what went wrong (nothing when it rendered and passed axe). */
async function check(
  browser: Browser,
  origin: string,
  target: TestTarget,
  options: { axeSource: string; a11y: Impact | false; timeout: number },
): Promise<string[]> {
  const page = await browser.newPage();
  const problems: string[] = [];
  page.on('pageerror', (e) => problems.push(`error: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') problems.push(`console: ${m.text()}`);
  });
  try {
    await page.goto(origin + target.url);
    const state = await page
      .waitForSelector('html[data-showdeck-state="ready"], html[data-showdeck-state="error"]', {
        timeout: options.timeout,
      })
      .then((el) => el.getAttribute('data-showdeck-state'))
      .catch(() => 'timeout');
    if (state === 'timeout') {
      problems.push(`did not render within ${String(options.timeout)} ms`);
    } else if (state === 'error') {
      const text = await page.locator('.sd-preview-error').first().textContent();
      problems.push(`render failed: ${text?.trim() ?? ''}`);
    } else if (options.a11y) {
      await page.addScriptTag({ content: options.axeSource });
      const violations = await page.evaluate(async () => {
        const axe = (window as unknown as { axe: { run: (c: string) => Promise<unknown> } }).axe;
        const result = (await axe.run('#root')) as { violations: AxeViolation[] };
        return result.violations;
      });
      problems.push(...violationLines(violations, options.a11y));
    }
  } finally {
    await page.close();
  }
  return problems;
}

export interface RunOptions {
  /** The server's origin, e.g. `http://localhost:5173`. */
  origin: string;
  targets: TestTarget[];
  /** Fail on axe violations at this impact or worse; `false` skips axe. */
  a11y: Impact | false;
  /** Previews checked at the same time. */
  concurrency: number;
  timeout: number;
}

export async function runTests(options: RunOptions): Promise<TargetResult[]> {
  const { chromium, axeSource } = await load();
  const browser = await chromium.launch();
  try {
    const results: TargetResult[] = new Array<TargetResult>(options.targets.length);
    let next = 0;
    const worker = async () => {
      while (next < options.targets.length) {
        const i = next++;
        const target = options.targets[i];
        if (!target) continue;
        const problems = await check(browser, options.origin, target, {
          axeSource,
          a11y: options.a11y,
          timeout: options.timeout,
        });
        results[i] = { name: target.name, problems };
      }
    };
    await Promise.all(Array.from({ length: Math.max(1, options.concurrency) }, worker));
    return results;
  } finally {
    await browser.close();
  }
}
