import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { dateSource } from '../src/git-dates.ts';

const COMMIT = '2025-03-04T05:06:07Z';

function repo(): string {
  const dir = mkdtempSync(join(tmpdir(), 'showdeck-dates-'));
  mkdirSync(join(dir, 'src/Button'), { recursive: true });
  writeFileSync(join(dir, 'src/Button/Button.tsx'), 'export {};\n');
  const git = (...args: string[]) =>
    execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args], {
      cwd: dir,
      env: { ...process.env, GIT_AUTHOR_DATE: COMMIT, GIT_COMMITTER_DATE: COMMIT },
    });
  git('init', '-q');
  git('add', '.');
  git('commit', '-q', '-m', 'init');
  // A fresh checkout: the file looks new on disk.
  const now = new Date();
  utimesSync(join(dir, 'src/Button/Button.tsx'), now, now);
  return dir;
}

describe('dateSource', () => {
  it('uses the last commit of a folder, not the checkout time', async () => {
    const dir = repo();
    const dates = await dateSource(dir);
    expect(new Date(await dates.newest('src/Button', [])).toISOString()).toBe(
      '2025-03-04T05:06:07.000Z',
    );
    expect(dates.warning).toBeUndefined();
  });

  it('uses the modification time of uncommitted changes', async () => {
    const dir = repo();
    const file = join(dir, 'src/Button/Button.docs.mdx');
    writeFileSync(file, '# new\n');
    const later = new Date('2026-01-02T00:00:00Z');
    utimesSync(file, later, later);
    const dates = await dateSource(dir);
    expect(new Date(await dates.newest('src/Button', [])).toISOString()).toBe(later.toISOString());
  });

  it('falls back to modification times outside git', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'showdeck-nogit-'));
    const file = join(dir, 'a.mdx');
    writeFileSync(file, '');
    const when = new Date('2024-05-06T00:00:00Z');
    utimesSync(file, when, when);
    const dates = await dateSource(dir);
    expect(new Date(await dates.newest('.', [file])).toISOString()).toBe(when.toISOString());
  });
});
