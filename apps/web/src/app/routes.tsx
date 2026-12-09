import type { RouteObject } from 'react-router';
import { AppShell } from './AppShell';
import { NAV_ITEMS } from './navigation';
import { DashboardPage } from '../pages/DashboardPage';
import { AboutCreditsPage } from '../pages/AboutCreditsPage';
import { PlannedModulePage } from '../pages/PlannedModulePage';
import { NotFoundPage } from '../pages/NotFoundPage';

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'about', element: <AboutCreditsPage /> },
      ...NAV_ITEMS.filter((item) => item.plannedStep !== undefined).map((item) => ({
        path: item.path.slice(1),
        element: <PlannedModulePage item={item} />,
      })),
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];
