import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Direction, Popover, Tooltip } from 'radix-ui';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Bell, ChevronsUpDown, CornerDownLeft, Eye, Search } from 'lucide-react';
import { PROJECT_CREDITS } from '@scanflow/shared';
import { AccessProvider, ROLES, ROLE_LABELS, useAccess, type Role } from '../app/access';
import type { NavGroup, NavItem } from '../app/navigation';
import { cn } from '../lib/cn';
import { L, useLocale } from '../lib/locale';
import { Dialog } from '../ui/overlay';
import { Kbd } from '../ui/display';
import { EmptyState } from '../ui/feedback';
import { Outlet } from 'react-router';

/** Providers shared by every shell. */
export function RootLayout() {
  const { dir } = useLocale();
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { staleTime: 15_000, refetchOnWindowFocus: false } },
      }),
  );
  return (
    <QueryClientProvider client={client}>
      <Direction.Provider dir={dir}>
        <Tooltip.Provider delayDuration={400}>
          <AccessProvider>
            <Outlet />
          </AccessProvider>
        </Tooltip.Provider>
      </Direction.Provider>
    </QueryClientProvider>
  );
}

/** Credits attribution — rendered by every shell (attribution policy, docs/CREDITS.md). */
export function CreditsLine({ className }: { className?: string }) {
  const { t } = useTranslation();
  const { locale } = useLocale();
  return (
    <p className={cn('text-caption', className)}>
      <span dir="ltr">
        {PROJECT_CREDITS.projectName} · {PROJECT_CREDITS.tagline.en}
      </span>
      <span className="mx-2" aria-hidden="true">
        ·
      </span>
      <span>
        {t('shell.footerAttribution', { team: PROJECT_CREDITS.conceptAndDirection[locale] })}
      </span>
      <span className="mx-2" aria-hidden="true">
        ·
      </span>
      <Link to="/about" className="underline-offset-4 hover:underline">
        {t('nav.about')}
      </Link>
    </p>
  );
}

export function SkipLink() {
  const { t } = useTranslation();
  return (
    <a
      href="#main"
      className="sr-only z-[100] rounded-md bg-surface px-3 py-2 text-body-sm font-medium text-text shadow-lg focus:not-sr-only focus:fixed focus:start-4 focus:top-4"
    >
      {t('shell.skipToContent')}
    </a>
  );
}

export function visibleItems(
  items: NavItem[],
  can: (c: NonNullable<NavItem['capability']>) => boolean,
) {
  return items.filter(
    (item) =>
      (!item.capability || can(item.capability)) && (!item.anyOf || item.anyOf.some((c) => can(c))),
  );
}

export function SidebarNav({
  groups,
  tone = 'workspace',
  collapsed,
  onNavigate,
  label,
}: {
  groups: NavGroup[];
  tone?: 'workspace' | 'console';
  collapsed?: boolean;
  onNavigate?: () => void;
  label: string;
}) {
  const { tx } = useLocale();
  const { can } = useAccess();
  const consoleTone = tone === 'console';
  return (
    <nav aria-label={label} className="flex flex-col gap-5">
      {groups.map((group, gi) => {
        const items = consoleTone ? group.items : visibleItems(group.items, can);
        if (items.length === 0) return null;
        return (
          <div key={gi} className="space-y-0.5">
            {group.label && !collapsed && (
              <p
                className={cn(
                  'px-3 pb-1 text-overline uppercase',
                  consoleTone ? 'text-console-chrome-muted' : 'text-text-subtle',
                )}
              >
                {tx(group.label)}
              </p>
            )}
            {items.map(({ to, label: itemLabel, icon: Icon, end }) => {
              const link = (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    cn(
                      'relative flex h-9 items-center gap-3 rounded-md px-3 text-body-sm font-medium transition-colors',
                      collapsed && 'justify-center px-0',
                      consoleTone
                        ? isActive
                          ? 'bg-console-chrome-active text-console-chrome-fg'
                          : 'text-console-chrome-muted hover:bg-console-chrome-hover hover:text-console-chrome-fg'
                        : isActive
                          ? 'bg-surface-selected text-primary-soft-fg before:absolute before:inset-y-1.5 before:start-0 before:w-0.5 before:rounded-full before:bg-primary'
                          : 'text-text-muted hover:bg-surface-hover hover:text-text',
                    )
                  }
                >
                  <Icon className="size-[1.125rem] shrink-0" aria-hidden="true" />
                  <span className={cn('truncate', collapsed && 'sr-only')}>{tx(itemLabel)}</span>
                </NavLink>
              );
              return collapsed ? (
                <Tooltip.Root key={to}>
                  <Tooltip.Trigger asChild>{link}</Tooltip.Trigger>
                  <Tooltip.Portal>
                    <Tooltip.Content
                      side="right"
                      sideOffset={8}
                      className="z-[90] rounded-md bg-surface-inverse px-2.5 py-1.5 text-caption text-text-inverse"
                    >
                      {tx(itemLabel)}
                    </Tooltip.Content>
                  </Tooltip.Portal>
                </Tooltip.Root>
              ) : (
                link
              );
            })}
          </div>
        );
      })}
    </nav>
  );
}

/**
 * Design-preview control: the product has no sign-in yet (Step 1), so reviewers choose which
 * role's experience to see. Presentation only — authorization is enforced by the API and RLS.
 */
export function PreviewRoleSelect({ tone = 'default' }: { tone?: 'default' | 'console' }) {
  const { t } = useTranslation();
  const { tx } = useLocale();
  const { role, setPreviewRole } = useAccess();
  return (
    <label
      title={tx(
        L(
          'Design preview: shows the interface for this role. It does not grant any access.',
          'معاينة التصميم: تعرض الواجهة لهذا الدور ولا تمنح أي صلاحية.',
        ),
      )}
      className={cn(
        'relative hidden h-9 items-center gap-1.5 rounded-md border border-dashed px-2 text-body-sm sm:flex',
        tone === 'console'
          ? 'border-console-chrome-muted/40 text-console-chrome-muted'
          : 'border-border-strong text-text-muted',
      )}
    >
      <Eye className="size-4 shrink-0" aria-hidden="true" />
      <span className="hidden xl:inline">{t('shell.previewAs')}</span>
      <span className="sr-only xl:hidden">{t('shell.previewAs')}</span>
      <select
        value={role}
        onChange={(event) => setPreviewRole(event.target.value as Role)}
        className={cn(
          'cursor-pointer appearance-none bg-transparent pe-5 font-medium outline-none',
          tone === 'console' ? 'text-console-chrome-fg' : 'text-text',
        )}
      >
        {ROLES.map((r) => (
          <option key={r} value={r} className="bg-surface text-text">
            {tx(ROLE_LABELS[r])}
          </option>
        ))}
      </select>
      <ChevronsUpDown
        className="pointer-events-none absolute end-1.5 size-3.5"
        aria-hidden="true"
      />
    </label>
  );
}

/**
 * Global search: today it searches destinations (pages) — real and useful. Record search
 * (items, assets, members) joins when the catalog API exists (Step 3).
 */
export function SearchButton({
  groups,
  tone = 'default',
}: {
  groups: NavGroup[];
  tone?: 'default' | 'console';
}) {
  const { t } = useTranslation();
  const { tx } = useLocale();
  const { can } = useAccess();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const all = useMemo(
    () => groups.flatMap((g) => (tone === 'console' ? g.items : visibleItems(g.items, can))),
    [groups, can, tone],
  );
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  const results = all.filter((item) =>
    `${item.label.en} ${item.label.ar}`.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const go = (to: string) => {
    setOpen(false);
    setQuery('');
    void navigate(to);
  };
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          'flex h-9 min-w-9 items-center gap-2 rounded-md px-2.5 text-body-sm md:w-64',
          tone === 'console'
            ? 'bg-console-chrome-hover text-console-chrome-muted hover:text-console-chrome-fg'
            : 'border border-border bg-surface-sunken text-text-subtle hover:border-border-strong',
        )}
      >
        <Search className="size-4 shrink-0" aria-hidden="true" />
        <span className="hidden flex-1 text-start md:inline">{t('shell.search')}…</span>
        <span className="sr-only md:hidden">{t('shell.search')}</span>
        <span className="hidden md:inline">
          <Kbd>Ctrl K</Kbd>
        </span>
      </button>
      <Dialog open={open} onOpenChange={setOpen} title={t('shell.search')} size="md">
        <div className="space-y-3">
          <input
            autoFocus
            role="combobox"
            aria-expanded="true"
            aria-controls="search-results"
            aria-activedescendant={results[active] ? `sr-${active}` : undefined}
            aria-label={tx(L('Search pages', 'ابحث في الصفحات'))}
            placeholder={tx(L('Go to a page…', 'انتقل إلى صفحة…'))}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActive((a) => Math.min(a + 1, results.length - 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActive((a) => Math.max(a - 1, 0));
              } else if (e.key === 'Enter' && results[active]) {
                go(results[active].to);
              }
            }}
            className="h-11 w-full rounded-md border border-border-input bg-surface px-3 text-body text-text outline-none focus-visible:border-focus"
          />
          <ul id="search-results" role="listbox" className="max-h-80 overflow-y-auto">
            {results.map((item, index) => (
              <li
                key={item.to}
                id={`sr-${index}`}
                role="option"
                aria-selected={index === active}
                onMouseEnter={() => setActive(index)}
                onClick={() => go(item.to)}
                className={cn(
                  'flex cursor-pointer items-center gap-3 rounded-md px-3 py-2 text-body-sm',
                  index === active ? 'bg-surface-selected text-text' : 'text-text-muted',
                )}
              >
                <item.icon className="size-4" aria-hidden="true" />
                <span className="flex-1">{tx(item.label)}</span>
                {index === active && (
                  <CornerDownLeft className="flip-rtl size-3.5" aria-hidden="true" />
                )}
              </li>
            ))}
            {results.length === 0 && (
              <li className="px-3 py-6 text-center text-body-sm text-text-muted">
                {tx(L('No matching pages', 'لا توجد صفحات مطابقة'))}
              </li>
            )}
          </ul>
          <p className="text-caption text-text-subtle">
            {tx(
              L(
                'Searching items, assets and people becomes available with the catalog API (Step 3).',
                'يتاح البحث في الأصناف والأصول والأشخاص مع واجهة الكتالوج (الخطوة 3).',
              ),
            )}
          </p>
        </div>
      </Dialog>
    </>
  );
}

export function NotificationsButton({
  tone = 'default',
  to,
}: {
  tone?: 'default' | 'console';
  to?: string;
}) {
  const { t } = useTranslation();
  const { tx } = useLocale();
  return (
    <Popover.Root>
      <Popover.Trigger
        aria-label={t('shell.notifications')}
        className={cn(
          'inline-flex size-9 items-center justify-center rounded-md',
          tone === 'console'
            ? 'text-console-chrome-muted hover:bg-console-chrome-hover hover:text-console-chrome-fg'
            : 'text-text-muted hover:bg-surface-hover hover:text-text',
        )}
      >
        <Bell className="size-[1.125rem]" aria-hidden="true" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={8}
          className="z-[70] w-80 animate-scale-in rounded-xl border border-border bg-surface-raised shadow-lg"
        >
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <h2 className="text-h3 text-text">{t('shell.notifications')}</h2>
            {to && (
              <Popover.Close asChild>
                <Link to={to} className="text-caption text-primary hover:underline">
                  {tx(L('View all', 'عرض الكل'))}
                </Link>
              </Popover.Close>
            )}
          </div>
          <EmptyState
            compact
            framed={false}
            icon={Bell}
            title={tx(L('No notifications', 'لا توجد إشعارات'))}
            body={tx(
              L(
                'Alerts (low stock, expiry, discrepancies) are generated from Step 8.',
                'تُولَّد التنبيهات (نقص المخزون، انتهاء الصلاحية، الفروقات) بدءًا من الخطوة 8.',
              ),
            )}
          />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

export function ShellSection({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-[var(--sf-content-max)] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      {children}
    </div>
  );
}
