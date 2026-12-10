import type { ReactNode } from 'react';
import { Navigate, type RouteObject } from 'react-router';
import { RootLayout } from '../shells/parts';
import { WorkspaceShell } from '../shells/WorkspaceShell';
import { AuthShell, ConsoleShell, SiteShell } from '../shells/OtherShells';
import { AboutCreditsPage } from '../pages/AboutCreditsPage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { SITE_ROUTES } from '../pages/site/SitePages';

/*
 * Code splitting: the public site and the shells load eagerly (first visit); authentication,
 * every workspace module, organization admin, the Platform Console and the design
 * preview load on demand, so the landing page does not download the whole product.
 */
type Module = Record<string, unknown>;
const page =
  <M extends Module>(load: () => Promise<M>, render: (m: M) => ReactNode) =>
  async () => ({ element: render(await load()) });

const inventory = () => import('../pages/workspace/InventoryPages');
const stock = () => import('../pages/workspace/StockPages');
const stocktaking = () => import('../pages/workspace/StocktakingPages');
const catalog = () => import('../pages/workspace/CatalogPages');
const insights = () => import('../pages/workspace/InsightsPages');
const notifications = () => import('../pages/workspace/NotificationsPages');
const account = () => import('../pages/workspace/AccountPages');
const planned = () => import('../pages/workspace/planned');
const auth = () => import('../pages/auth/AuthPages');

export const routes: RouteObject[] = [
  {
    element: <RootLayout />,
    hydrateFallbackElement: <div aria-busy="true" className="min-h-dvh bg-bg" />,
    children: [
      /* Public site */
      {
        element: <SiteShell />,
        children: [
          ...SITE_ROUTES,
          { path: 'about', element: <AboutCreditsPage /> },
          { path: 'about/credits', element: <Navigate to="/about" replace /> },
        ],
      },

      /* Authentication */
      {
        element: <AuthShell />,
        children: [
          { path: 'sign-in', lazy: page(auth, (m) => <m.SignInPage />) },
          { path: 'sign-up', lazy: page(auth, (m) => <m.SignUpPage />) },
          { path: 'forgot-password', lazy: page(auth, (m) => <m.ForgotPasswordPage />) },
          { path: 'reset-password', lazy: page(auth, (m) => <m.ResetPasswordPage />) },
          { path: 'verify-email', lazy: page(auth, (m) => <m.VerifyEmailPage />) },
          { path: 'invite/:token', lazy: page(auth, (m) => <m.InvitePage />) },
        ],
      },
      { path: 'onboarding', lazy: page(auth, (m) => <m.OnboardingPage />) },

      /* Workspace */
      { path: 'app/stocktaking/:sessionId/count', lazy: page(stocktaking, (m) => <m.CountPage />) },
      {
        path: 'app',
        element: <WorkspaceShell />,
        children: [
          {
            index: true,
            lazy: page(
              () => import('../pages/workspace/OverviewPage'),
              (m) => <m.OverviewPage />,
            ),
          },
          { path: 'inventory', lazy: page(inventory, (m) => <m.InventoryPage />) },
          { path: 'inventory/new', lazy: page(inventory, (m) => <m.ItemFormPage mode="create" />) },
          { path: 'inventory/categories', lazy: page(inventory, (m) => <m.CategoriesPage />) },
          { path: 'inventory/units', lazy: page(inventory, (m) => <m.UnitsPage />) },
          { path: 'inventory/labels', lazy: page(inventory, (m) => <m.LabelsPage />) },
          { path: 'inventory/:itemId', lazy: page(inventory, (m) => <m.ItemDetailPage />) },
          {
            path: 'inventory/:itemId/edit',
            lazy: page(inventory, (m) => <m.ItemFormPage mode="edit" />),
          },
          {
            path: 'inventory/:itemId/history',
            element: <Navigate to="../?tab=history" relative="path" replace />,
          },
          { path: 'stock', lazy: page(stock, (m) => <m.StockMovementsPage />) },
          {
            path: 'stock/receive',
            lazy: page(stock, (m) => <m.MovementFormPage kind="receive" />),
          },
          { path: 'stock/issue', lazy: page(stock, (m) => <m.MovementFormPage kind="issue" />) },
          {
            path: 'stock/transfer',
            lazy: page(stock, (m) => <m.MovementFormPage kind="transfer" />),
          },
          { path: 'stock/adjust', lazy: page(stock, (m) => <m.MovementFormPage kind="adjust" />) },
          { path: 'stock/approvals', lazy: page(stock, (m) => <m.ApprovalsPage />) },
          {
            path: 'scan',
            lazy: page(
              () => import('../pages/workspace/ScanPage'),
              (m) => <m.ScanPage />,
            ),
          },
          { path: 'stocktaking', lazy: page(stocktaking, (m) => <m.StocktakingPage />) },
          { path: 'stocktaking/new', lazy: page(stocktaking, (m) => <m.NewSessionPage />) },
          { path: 'stocktaking/:sessionId', lazy: page(stocktaking, (m) => <m.SessionPage />) },
          {
            path: 'stocktaking/:sessionId/review',
            lazy: page(stocktaking, (m) => <m.ReviewPage />),
          },
          {
            path: 'stocktaking/:sessionId/reconcile',
            lazy: page(stocktaking, (m) => <m.ReconcilePage />),
          },
          { path: 'assets', lazy: page(catalog, (m) => <m.AssetsPage />) },
          { path: 'assets/:assetId', lazy: page(catalog, (m) => <m.AssetDetailPage />) },
          { path: 'locations', lazy: page(catalog, (m) => <m.LocationsPage />) },
          { path: 'insights', lazy: page(insights, (m) => <m.InsightsPage />) },
          { path: 'insights/exports', lazy: page(insights, (m) => <m.ExportsPage />) },
          { path: 'insights/:report', lazy: page(insights, (m) => <m.ReportPage />) },
          { path: 'notifications', lazy: page(notifications, (m) => <m.NotificationsPage />) },
          {
            path: 'notifications/preferences',
            lazy: page(notifications, (m) => <m.NotificationPreferencesPage />),
          },
          { path: 'account', lazy: page(account, (m) => <m.AccountPage section="profile" />) },
          {
            path: 'account/security',
            lazy: page(account, (m) => <m.AccountPage section="security" />),
          },
          {
            path: 'account/preferences',
            lazy: page(account, (m) => <m.AccountPage section="preferences" />),
          },
          /* Planned modules, organization admin: sub-apps with their own route tables. */
          {
            path: 'assets/maintenance',
            lazy: page(planned, (m) => <m.PlannedModule id="maintenance" />),
          },
          { path: 'suppliers', lazy: page(planned, (m) => <m.PlannedModule id="suppliers" />) },
          { path: 'purchasing', lazy: page(planned, (m) => <m.PlannedModule id="purchasing" />) },
          { path: 'insights/trust', lazy: page(planned, (m) => <m.PlannedModule id="trust" />) },
          {
            path: 'admin/*',
            lazy: page(
              () => import('../pages/admin/AdminPages'),
              (m) => <m.AdminApp />,
            ),
          },
          { path: '*', element: <NotFoundPage home="/app" /> },
        ],
      },

      /* Platform Console — a separate product with its own shell */
      {
        path: 'console',
        element: <ConsoleShell />,
        children: [
          {
            index: true,
            lazy: page(
              () => import('../pages/console/ConsolePages'),
              (m) => <m.ConsoleApp />,
            ),
          },
          {
            path: '*',
            lazy: page(
              () => import('../pages/console/ConsolePages'),
              (m) => <m.ConsoleApp />,
            ),
          },
        ],
      },

      /* Design system reference */
      {
        path: 'design/*',
        lazy: page(
          () => import('../pages/design/DesignPreview'),
          (m) => <m.default />,
        ),
      },

      /* Legacy Step-0 routes */
      { path: 'inventory', element: <Navigate to="/app/inventory" replace /> },
      { path: 'scanning', element: <Navigate to="/app/scan" replace /> },
      { path: 'stocktaking', element: <Navigate to="/app/stocktaking" replace /> },
      { path: 'reports', element: <Navigate to="/app/insights" replace /> },
      { path: 'settings', element: <Navigate to="/app/admin" replace /> },

      { element: <SiteShell />, children: [{ path: '*', element: <NotFoundPage /> }] },
    ],
  },
];
