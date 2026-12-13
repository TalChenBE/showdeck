import { StrictMode, version } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router';
import ui, { brand } from 'virtual:showdeck/ui';
import { router } from './routes.tsx';
import { UIContext } from './ui-context.tsx';
import './shell.css';

const root = document.getElementById('root');
if (!root) throw new Error('Showdeck: #root is missing from index.html');
// The shell runs its own React, whatever the project uses. Exposed for tests and bug reports.
document.documentElement.dataset['showdeckReact'] = version;
if (brand.favicon) document.querySelector('link[rel="icon"]')?.setAttribute('href', brand.favicon);

createRoot(root).render(
  <StrictMode>
    <UIContext.Provider value={ui}>
      <RouterProvider router={router} />
    </UIContext.Provider>
  </StrictMode>,
);
