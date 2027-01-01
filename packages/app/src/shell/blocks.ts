import type { SiteBlocks } from '@showdeckjs/core';
import { Example } from './mdx/Example.tsx';
import { Code } from './mdx/components.tsx';

/** What layout slots get, so a custom home page or footer can look like the rest of the site. */
export const siteBlocks: SiteBlocks = { Code, Example };
