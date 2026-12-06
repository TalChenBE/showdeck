import { createContext, useContext } from 'react';

/** The component whose docs page is rendering, so `<Example id="basic" />` resolves relative to it. */
export const ComponentScope = createContext<{ product: string; component: string } | null>(null);

export function useComponentScope() {
  return useContext(ComponentScope);
}
