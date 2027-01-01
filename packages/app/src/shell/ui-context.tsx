import { createContext, useContext } from 'react';
import type { ShowdeckUI } from '@showdeckjs/core';

/** All shell UI goes through this context (spec rule 3). Never import a UI library directly. */
export const UIContext = createContext<ShowdeckUI | null>(null);

export function useUI(): ShowdeckUI {
  const ui = useContext(UIContext);
  if (!ui) throw new Error('useUI() must be used inside <UIContext.Provider>');
  return ui;
}
