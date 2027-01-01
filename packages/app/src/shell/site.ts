import { useEffect, useState } from 'react';
import type { SiteData } from '@showdeckjs/core';

let loading: Promise<SiteData> | undefined;

/** Dates and the search index (`virtual:showdeck/site`), loaded on first use. */
export function loadSite(): Promise<SiteData> {
  loading ??= import('virtual:showdeck/site').then((m) => m.default);
  return loading;
}

export function useSite(): SiteData | undefined {
  const [site, setSite] = useState<SiteData>();
  useEffect(() => {
    let live = true;
    void loadSite().then((data) => {
      if (live) setSite(data);
    });
    return () => {
      live = false;
    };
  }, []);
  return site;
}
