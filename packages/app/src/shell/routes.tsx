import { createBrowserRouter, Outlet, ScrollRestoration, type RouteObject } from 'react-router';
import { basename, config } from './data.ts';
import { ComponentPage } from './pages/ComponentPage.tsx';
import { DevPage } from './pages/DevPage.tsx';
import { GuidePage } from './pages/GuidePage.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { NotFound } from './pages/NotFound.tsx';
import { ProductPage } from './pages/ProductPage.tsx';

const routes: RouteObject[] = [
  { index: true, element: <HomePage /> },
  ...(config.devRoutes
    ? [
        { path: 'dev', element: <DevPage /> },
        { path: 'dev/:product/:component/:deck', element: <DevPage /> },
      ]
    : []),
  { path: 'pages/*', element: <GuidePage /> },
  { path: ':product', element: <ProductPage /> },
  { path: ':product/:component', element: <ComponentPage /> },
  { path: '*', element: <NotFound /> },
];

/** New pages start at the top; Back returns to where the reader was. */
function Root() {
  return (
    <>
      <Outlet />
      <ScrollRestoration />
    </>
  );
}

export const router = createBrowserRouter([{ path: '/', element: <Root />, children: routes }], {
  basename,
});
