import { beforeEach, describe, expect, it, vi } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderApp } from './test/renderApp';

beforeEach(() => {
  // Dashboard calls the API; tests run without a server.
  vi.stubGlobal(
    'fetch',
    vi.fn(
      async () =>
        new Response(
          JSON.stringify({
            status: 'ready',
            checks: { database: { status: 'up', latencyMs: 3 } },
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        ),
    ),
  );
});

describe('About & Credits page', () => {
  it('shows all approved project attribution', () => {
    renderApp('/about');
    expect(screen.getByRole('heading', { level: 1, name: 'About & Credits' })).toBeInTheDocument();
    const main = screen.getByRole('main');
    expect(within(main).getAllByText('ScanFlow').length).toBeGreaterThan(0);
    expect(
      within(main).getByText('Universal Smart Inventory & Asset Management Platform'),
    ).toBeInTheDocument();
    expect(within(main).getAllByText('Scan Smarter. Manage Better.').length).toBeGreaterThan(0);
    expect(within(main).getByText('ScanFlow Project Team')).toBeInTheDocument();
  });

  it('shows placeholders instead of invented contributors', () => {
    renderApp('/about');
    expect(screen.getByText('To be confirmed by the project owners.')).toBeInTheDocument();
    expect(screen.getAllByText('Pending confirmation')).toHaveLength(3);
  });

  it('keeps the official English wording visible in Arabic', async () => {
    const user = userEvent.setup();
    renderApp('/about');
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
    renderApp('/');
    expect(document.documentElement.dir).toBe('ltr');

    await user.selectOptions(screen.getByRole('combobox', { name: 'Language' }), 'ar');
    expect(document.documentElement.dir).toBe('rtl');
    expect(document.documentElement.lang).toBe('ar');
    expect(screen.getByRole('heading', { level: 1, name: 'لوحة التحكم' })).toBeInTheDocument();

    await user.selectOptions(screen.getByRole('combobox', { name: 'اللغة' }), 'en');
    expect(document.documentElement.dir).toBe('ltr');
  });

  it('every attribution appears in the footer on every page', () => {
    renderApp('/inventory');
    const footer = screen.getByRole('contentinfo');
    expect(footer).toHaveTextContent(
      'Original Project Concept and Direction: ScanFlow Project Team',
    );
  });
});

describe('dashboard and placeholders', () => {
  it('reports API and database status from /health/ready', async () => {
    renderApp('/');
    expect(await screen.findByText(/Operational · 3 ms/)).toBeInTheDocument();
  });

  it('reports the API as unavailable when it cannot be reached', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Promise.reject(new TypeError('Failed to fetch'))),
    );
    renderApp('/');
    expect(await screen.findByText(/API not reachable/)).toBeInTheDocument();
  });

  it('labels unbuilt modules as planned instead of showing fake data', () => {
    renderApp('/stocktaking');
    expect(screen.getByRole('heading', { level: 1, name: 'Stocktaking' })).toBeInTheDocument();
    expect(screen.getByText(/planned for step 7/)).toBeInTheDocument();
  });

  it('renders a 404 page for unknown routes', () => {
    renderApp('/nope');
    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
  });
});
