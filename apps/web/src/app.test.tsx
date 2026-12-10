import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { openApp } from './test/renderApp';

function stubApi() {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      const body = url.endsWith('/health/ready')
        ? { status: 'ready', checks: { database: { status: 'up', latencyMs: 3 } } }
        : { status: 'ok', service: 'scanflow-api', version: '0.1.0', uptimeSeconds: 7260 };
      return new Response(JSON.stringify(body), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    }),
  );
}

beforeEach(() => {
  // Pages call the health endpoints; tests run without a server.
  stubApi();
  window.localStorage.removeItem('scanflow.previewRole');
});

describe('About & Credits page', () => {
  it('shows all approved project attribution', async () => {
    await openApp('/about');
    expect(screen.getByRole('heading', { level: 1, name: 'About & Credits' })).toBeInTheDocument();
    const main = screen.getByRole('main');
    expect(within(main).getAllByText('ScanFlow').length).toBeGreaterThan(0);
    expect(
      within(main).getByText('Universal Smart Inventory & Asset Management Platform'),
    ).toBeInTheDocument();
    expect(within(main).getAllByText('Scan Smarter. Manage Better.').length).toBeGreaterThan(0);
    expect(within(main).getByText('ScanFlow Project Team')).toBeInTheDocument();
  });

  it('shows placeholders instead of invented contributors', async () => {
    await openApp('/about');
    expect(screen.getByText('To be confirmed by the project owners.')).toBeInTheDocument();
    expect(screen.getAllByText('Pending confirmation')).toHaveLength(3);
  });

  it('keeps the official English wording visible in Arabic', async () => {
    const user = userEvent.setup();
    await openApp('/about');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Language' }), 'ar');
    expect(
      screen.getByRole('heading', { level: 1, name: 'حول المشروع والحقوق' }),
    ).toBeInTheDocument();
    expect(screen.getByText('فريق مشروع ScanFlow')).toBeInTheDocument();
    const originals = screen.getAllByTestId('official-wording').map((el) => el.textContent);
    expect(originals).toContain('ScanFlow Project Team');
    expect(originals).toContain('Scan Smarter. Manage Better.');
    for (const el of screen.getAllByTestId('official-wording')) {
      expect(el).toHaveAttribute('dir', 'ltr');
    }
  });
});

describe('localization and layout direction', () => {
  it('switches <html> to RTL for Arabic and back to LTR for English', async () => {
    const user = userEvent.setup();
    await openApp('/app');
    expect(document.documentElement.dir).toBe('ltr');

    await user.selectOptions(screen.getByRole('combobox', { name: 'Language' }), 'ar');
    expect(document.documentElement.dir).toBe('rtl');
    expect(document.documentElement.lang).toBe('ar');
    expect(screen.getByRole('heading', { level: 1, name: 'نظرة عامة' })).toBeInTheDocument();

    await user.selectOptions(screen.getByRole('combobox', { name: 'اللغة' }), 'en');
    expect(document.documentElement.dir).toBe('ltr');
  });

  it.each([
    '/',
    '/app/inventory',
    '/console',
    '/sign-in',
    '/app/stocktaking/st-031/count',
    '/design',
  ])('shows the attribution in the footer of %s', async (path) => {
    await openApp(path);
    const footers = await screen.findAllByRole('contentinfo');
    expect(
      footers.some((f) =>
        f.textContent?.includes('Original Project Concept and Direction: ScanFlow Project Team'),
      ),
    ).toBe(true);
  });
});

describe('every route renders', () => {
  const paths = [
    '/',
    '/product',
    '/features',
    '/solutions/pharmacies',
    '/solutions/factories',
    '/pricing',
    '/contact',
    '/legal/privacy',
    '/about',
    '/sign-in',
    '/sign-up',
    '/forgot-password',
    '/reset-password?token=x',
    '/reset-password',
    '/verify-email',
    '/invite/abc',
    '/onboarding',
    '/app',
    '/app/inventory',
    '/app/inventory/new',
    '/app/inventory/itm-001',
    '/app/inventory/itm-001/edit',
    '/app/inventory/categories',
    '/app/inventory/units',
    '/app/inventory/labels',
    '/app/stock',
    '/app/stock/receive',
    '/app/stock/issue',
    '/app/stock/transfer',
    '/app/stock/adjust',
    '/app/stock/approvals',
    '/app/scan',
    '/app/stocktaking',
    '/app/stocktaking/new',
    '/app/stocktaking/st-031',
    '/app/stocktaking/st-030/review',
    '/app/stocktaking/st-030/reconcile',
    '/app/stocktaking/st-031/count',
    '/app/assets',
    '/app/assets/as-185',
    '/app/assets/maintenance',
    '/app/locations',
    '/app/suppliers',
    '/app/purchasing',
    '/app/insights',
    '/app/insights/valuation',
    '/app/insights/expiry',
    '/app/insights/exports',
    '/app/insights/trust',
    '/app/notifications',
    '/app/notifications/preferences',
    '/app/account',
    '/app/account/security',
    '/app/account/preferences',
    '/app/admin',
    '/app/admin/profile',
    '/app/admin/members',
    '/app/admin/invitations',
    '/app/admin/roles',
    '/app/admin/branches',
    '/app/admin/industry',
    '/app/admin/inventory',
    '/app/admin/notifications',
    '/app/admin/audit',
    '/app/admin/data',
    '/app/admin/plan',
    '/console',
    '/console/organizations',
    '/console/organizations/org_01',
    '/console/users',
    '/console/users/usr_103',
    '/console/plans',
    '/console/subscriptions',
    '/console/health',
    '/console/incidents',
    '/console/audit',
    '/console/support-access',
    '/console/admins',
    '/console/config',
    '/design',
    '/design/tokens',
    '/design/components',
    '/design/patterns',
  ];
  it.each(paths)('%s has exactly one h1 and no 404', async (path) => {
    await openApp(path);
    expect(await screen.findAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.queryByRole('heading', { name: 'Page not found' })).not.toBeInTheDocument();
  });

  it('redirects legacy Step-0 routes into the workspace', async () => {
    await openApp('/stocktaking');
    expect(screen.getByRole('heading', { level: 1, name: 'Stocktaking' })).toBeInTheDocument();
  });

  it('renders a 404 page for unknown routes', async () => {
    await openApp('/nope');
    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
  });

  it('renders a 404 for unknown records', async () => {
    await openApp('/app/inventory/does-not-exist');
    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
  });
});

describe('live system status', () => {
  it('reports API and database status from /health/ready', async () => {
    await openApp('/app');
    expect(await screen.findByText(/Operational · 3 ms/)).toBeInTheDocument();
  });

  it('reports the API as unavailable when it cannot be reached', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Promise.reject(new TypeError('Failed to fetch'))),
    );
    await openApp('/app');
    expect(await screen.findByText(/API not reachable/)).toBeInTheDocument();
  });

  it('shows live version and database latency in the platform console', async () => {
    await openApp('/console/health');
    expect(await screen.findByText('0.1.0')).toBeInTheDocument();
    expect(await screen.findByText('3 ms')).toBeInTheDocument();
    expect(screen.getAllByText('Not monitored').length).toBeGreaterThan(0);
  });
});

describe('honesty: nothing pretends to be connected', () => {
  it('labels designed modules with the roadmap step that connects them', async () => {
    await openApp('/app/stocktaking');
    expect(screen.getByText(/Connects in Step 7 of the roadmap/)).toBeInTheDocument();
    expect(screen.getAllByText('Sample').length).toBeGreaterThan(0);
  });

  it('console directories show their real empty state until sample rows are requested', async () => {
    const user = userEvent.setup();
    await openApp('/console/organizations');
    expect(screen.getByText('Organization directory not connected')).toBeInTheDocument();
    await user.click(screen.getByRole('switch', { name: 'Show design sample rows' }));
    expect(screen.getAllByText('Al-Shifa Pharmacies').length).toBeGreaterThan(0);
  });

  it('console overview shows no invented tenant metrics', async () => {
    await openApp('/console');
    expect(screen.getAllByText('—').length).toBeGreaterThanOrEqual(5);
  });

  it('a valid form reports that nothing was saved', async () => {
    const user = userEvent.setup();
    await openApp('/app/admin/profile');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(screen.getByText('Not saved')).toBeInTheDocument();
  });
});

describe('roles (UX only — the API and RLS enforce)', () => {
  it('hides organization administration from a Viewer', async () => {
    window.localStorage.setItem('scanflow.previewRole', 'viewer');
    await openApp('/app/admin/members');
    expect(screen.getByText('You don’t have access to this')).toBeInTheDocument();
  });

  it('blocks stock movements for an Auditor', async () => {
    window.localStorage.setItem('scanflow.previewRole', 'auditor');
    await openApp('/app/stock/receive');
    expect(
      screen.getByText(/Requires: Owner or Inventory Manager or Warehouse Staff/),
    ).toBeInTheDocument();
  });

  it('the permission matrix explains server-side enforcement', async () => {
    await openApp('/app/admin/roles');
    expect(screen.getByText('Enforced on the server')).toBeInTheDocument();
  });
});

describe('workflows', () => {
  it('scan looks up an item by barcode and by GS1 string', async () => {
    const user = userEvent.setup();
    await openApp('/app/scan');
    const input = screen.getByRole('textbox', { name: 'Code' });
    await user.type(input, '6221025004512{enter}');
    expect(await screen.findByText('Paracetamol 500 mg')).toBeInTheDocument();
    await user.type(input, '(01)06221025004512(17)270108(10)PCM-2611-A{enter}');
    expect(await screen.findByText('PCM-2611-A')).toBeInTheDocument();
  });

  it('receiving validates location and items before anything is posted', async () => {
    const user = userEvent.setup();
    await openApp('/app/stock/receive');
    await user.click(screen.getByRole('button', { name: 'Post receipt' }));
    expect(screen.getByText('Choose a destination location.')).toBeInTheDocument();
    expect(screen.getByText('Add at least one item.')).toBeInTheDocument();
  });

  it('onboarding will not advance without required fields', async () => {
    const user = userEvent.setup();
    await openApp('/onboarding');
    await user.click(screen.getByRole('button', { name: 'Continue' }));
    expect(screen.getByText('Enter the English name.')).toBeInTheDocument();
  });

  it('support access requires a reason, ticket and scope', async () => {
    const user = userEvent.setup();
    await openApp('/console/support-access');
    await user.click(screen.getByRole('button', { name: 'Request access' }));
    await user.click(screen.getByRole('button', { name: 'Check request' }));
    expect(
      screen.getByText('Explain why access is needed (at least 20 characters).'),
    ).toBeInTheDocument();
    expect(screen.getByText('Choose at least one read scope.')).toBeInTheDocument();
  });

  it('sign-in validates the email', async () => {
    const user = userEvent.setup();
    await openApp('/sign-in');
    await user.type(screen.getByLabelText(/Email/), 'not-an-email');
    await user.click(screen.getAllByRole('button', { name: 'Sign in' })[0]!);
    expect(await screen.findByText('Enter a valid email address.')).toBeInTheDocument();
  });
});
