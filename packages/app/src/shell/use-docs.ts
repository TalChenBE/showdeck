import { useEffect, useState } from 'react';
import { docs, type DocsModule } from 'virtual:showdeck/docs';

export type DocsContent = DocsModule['default'];

/** Loads a docs or guide page's compiled MDX by key (`<product>/<component>` or `pages/<slug>`). */
export function useDocs(key: string): { key: string; Content?: DocsContent; error?: string } {
  const [state, setState] = useState<{ key: string; Content?: DocsContent; error?: string }>({
    key,
  });
  useEffect(() => {
    const load = docs[key];
    if (!load) return;
    let live = true;
    load().then(
      (mod) => {
        if (live) setState({ key, Content: mod.default });
      },
      (e: unknown) => {
        if (live) setState({ key, error: e instanceof Error ? e.message : String(e) });
      },
    );
    return () => {
      live = false;
    };
  }, [key]);
  return state.key === key ? state : { key };
}
