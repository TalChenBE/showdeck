import type { z } from 'zod';

/** Thrown when `showdeck.config.ts` is invalid. `message` is ready to print. */
export class ShowdeckConfigError extends Error {
  readonly issues: readonly string[];
  readonly configFile: string | undefined;

  constructor(issues: readonly string[], configFile?: string) {
    const where = configFile ? ` (${configFile})` : '';
    super(`Invalid Showdeck config${where}:\n${issues.map((i) => `  - ${i}`).join('\n')}`);
    this.name = 'ShowdeckConfigError';
    this.issues = issues;
    this.configFile = configFile;
  }
}

/** `['products', 1, 'id']` → `products[1].id`. */
export function formatPath(path: readonly PropertyKey[]): string {
  let out = '';
  for (const seg of path) {
    if (typeof seg === 'number') out += `[${String(seg)}]`;
    else out += out ? `.${String(seg)}` : String(seg);
  }
  return out || '(config)';
}

function distance(a: string, b: string): number {
  const dp = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0] ?? 0;
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = dp[j] ?? 0;
      dp[j] = Math.min(
        (dp[j] ?? 0) + 1,
        (dp[j - 1] ?? 0) + 1,
        prev + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
      prev = tmp;
    }
  }
  return dp[b.length] ?? 0;
}

/** Closest known key within edit distance 2, for "did you mean" hints. */
export function suggest(key: string, known: readonly string[]): string | undefined {
  let best: string | undefined;
  let bestD = 3;
  for (const k of known) {
    const d = distance(key.toLowerCase(), k.toLowerCase());
    if (d < bestD) {
      best = k;
      bestD = d;
    }
  }
  return best;
}

export type KnownKeysAt = (path: readonly PropertyKey[]) => readonly string[];

/** Turns zod issues into one readable line each. */
export function formatIssues(
  issues: readonly z.core.$ZodIssue[],
  knownKeysAt: KnownKeysAt,
): string[] {
  const lines: string[] = [];
  for (const issue of issues) {
    if (issue.code === 'unrecognized_keys') {
      const known = knownKeysAt(issue.path);
      for (const key of issue.keys) {
        const hint = suggest(key, known);
        const at = formatPath([...issue.path, key]);
        lines.push(
          hint
            ? `${at}: unknown option. Did you mean "${hint}"?`
            : `${at}: unknown option. Allowed here: ${known.join(', ')}`,
        );
      }
      continue;
    }
    if (issue.code === 'invalid_type') {
      // zod leaves `input` out of issues, so tell a missing value from a wrong one by the message:
      // "Invalid input: expected number, received string".
      const received = /received (\w+)/.exec(issue.message)?.[1];
      lines.push(
        received === undefined || received === 'undefined'
          ? `${formatPath(issue.path)}: required`
          : `${formatPath(issue.path)}: expected ${issue.expected}, got ${received}`,
      );
      continue;
    }
    lines.push(`${formatPath(issue.path)}: ${issue.message}`);
  }
  return lines;
}
