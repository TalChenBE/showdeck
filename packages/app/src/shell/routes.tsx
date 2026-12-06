import { createBrowserRouter, type RouteObject } from 'react-router';
import { basename, config } from './data.ts';
import { ComponentPage } from './pages/ComponentPage.tsx';
import { DevPage } from './pages/DevPage.tsx';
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
  { path: ':product', element: <ProductPage /> },
  { path: ':product/:component', element: <ComponentPage /> },
  { path: '*', element: <NotFound /> },
];

export const router = createBrowserRouter([{ path: '/', children: routes }], { basename });
