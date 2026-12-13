/**
 * When each component folder last changed, from git: a fresh checkout (CI) sets every file's
 * modification time to "now", but the commit history keeps the real dates.
 */
import { execFile } from 'node:child_process';
import { stat } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';

const run = promisify(execFile);

async function git(cwd: string, args: string[]): Promise<string | undefined> {
  try {
    const { stdout } = await run('git', args, { cwd, maxBuffer: 16 * 1024 * 1024 });
    return stdout;
  } catch {
    return undefined;
  }
}

async function mtime(file: string): Promise<number> {
  try {
    return (await stat(file)).mtimeMs;
  } catch {
    return 0;
  }
}

export interface DateSource {
  /** Newest change of the folder (relative to root) or, without git, of the given files. */
  newest(dir: string, files: string[]): Promise<number>;
  /** Set when git dates are unreliable (a shallow clone): say how to fix it. */
  warning?: string;
}

/**
 * Committed files: the date of the last commit that touched the folder. Files with uncommitted
 * changes (and new files): their modification time, so edits show up in dev. No git: mtimes.
 */
export async function dateSource(root: string): Promise<DateSource> {
  const top = (await git(root, ['rev-parse', '--show-toplevel']))?.trim();
  if (!top) {
    return { newest: async (_dir, files) => Math.max(0, ...(await Promise.all(files.map(mtime)))) };
  }
  // Paths in `git status` are relative to the repository's top folder.
  const status = (await git(root, ['status', '--porcelain', '-z', '--untracked-files=all'])) ?? '';
  const dirty = status
    .split('\0')
    .filter((entry) => entry.length > 3)
    .map((entry) => join(top, entry.slice(3)));
  const shallow = (await git(root, ['rev-parse', '--is-shallow-repository']))?.trim() === 'true';

  const source: DateSource = {
    async newest(dir) {
      const abs = join(root, dir);
      const committed = (await git(root, ['log', '-1', '--format=%cI', '--', dir]))?.trim();
      const times = committed ? [Date.parse(committed)] : [];
      for (const file of dirty) if (file.startsWith(`${abs}/`)) times.push(await mtime(file));
      return Math.max(0, ...times.filter((t) => !Number.isNaN(t)));
    },
  };
  if (shallow)
    source.warning =
      'Showdeck: this is a shallow git clone, so "Recently updated" dates show the latest commit for every component. Fetch the full history in CI (actions/checkout: fetch-depth: 0).';
  return source;
}
