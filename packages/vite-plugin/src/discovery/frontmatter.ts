import { parse } from 'yaml';
import type { DocsFrontmatter } from '@showdeckjs/core';

const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/;

const STATUSES = new Set(['stable', 'beta', 'experimental', 'deprecated']);

/** Reads YAML frontmatter from MDX source without compiling the MDX. */
export function readFrontmatter(source: string, file: string): DocsFrontmatter {
  const match = FRONTMATTER.exec(source);
  if (!match) return {};
  let data: unknown;
  try {
    data = parse(match[1] ?? '');
  } catch (e) {
    throw new Error(`${file}: invalid frontmatter: ${(e as Error).message}`);
  }
  if (data === null || data === undefined) return {};
  if (typeof data !== 'object' || Array.isArray(data)) {
    throw new Error(`${file}: frontmatter must be a YAML mapping (key: value lines)`);
  }
  const fm = data as DocsFrontmatter;
  if (fm.status !== undefined && !STATUSES.has(fm.status)) {
    throw new Error(
      `${file}: frontmatter status "${fm.status}" is not one of stable, beta, experimental, deprecated`,
    );
  }
  if (fm.tags !== undefined && !Array.isArray(fm.tags)) {
    throw new Error(`${file}: frontmatter tags must be a list, e.g. tags: [form, date]`);
  }
  return fm;
}
