import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import {
  Building2,
  ChevronsUpDown,
  Grid2x2,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Settings2,
  ShieldCheck,
  User,
} from 'lucide-react';
import { BrandLogo, BrandMark } from '../brand/BrandMark';
import { BOTTOM_NAV_BY_ROLE, WORKSPACE_NAV } from '../app/navigation';
import { ROLE_LABELS, useAccess } from '../app/access';
import { cn } from '../lib/cn';
import { L, useLocale } from '../lib/locale';
import { readPreference, writePreference } from '../lib/preferences';
import { Drawer, Menu as DropMenu } from '../ui/overlay';
import { Avatar, Badge } from '../ui/display';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { ThemeSwitcher } from '../components/ThemeSwitcher';
import {
  CreditsLine,
  NotificationsButton,
  PreviewRoleSelect,
  SearchButton,
  SidebarNav,
  SkipLink,
} from './parts';

/** Organization switcher. Real memberships arrive with Step 1; until then a clearly labelled placeholder. */
function OrgSwitcher({ collapsed }: { collapsed?: boolean }) {
  const { tx } = useLocale();
  const { role } = useAccess();
  return (
    <DropMenu
      align="start"
      label={tx(L('Organization', 'المؤسسة'))}
      trigger={
        <button
          type="button"
          className={cn(
            'flex w-full items-center gap-2.5 rounded-md border border-border bg-surface p-2 text-start hover:bg-surface-hover',
            collapsed && 'justify-center border-0 bg-transparent p-1',
          )}
          aria-label={tx(L('Switch organization', 'تبديل المؤسسة'))}
        >
          <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-md bg-primary-soft text-primary-soft-fg">
            <Building2 className="size-4" aria-hidden="true" />
          </span>
          {!collapsed && (
            <>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-body-sm font-semibold text-text">
                  {tx(L('Demo organization', 'مؤسسة تجريبية'))}
                </span>
                <span className="block truncate text-caption text-text-muted">
                  {tx(ROLE_LABELS[role])}
                </span>
              </span>
              <ChevronsUpDown className="size-4 text-text-subtle" aria-hidden="true" />
            </>
          )}
        </button>
      }
      items={[
        {
          label: tx(L('Demo organization — preview', 'مؤسسة تجريبية — معاينة')),
          icon: Building2,
          disabled: true,
        },
        'separator',
        {
          label: tx(
            L(
              'Organizations load after sign-in (Step 1)',
              'تُحمَّل المؤسسات بعد تسجيل الدخول (الخطوة 1)',
            ),
          ),
          disabled: true,
        },
      ]}
    />
  );
}

function UserMenu() {
  const { t } = useTranslation();
  const { tx } = useLocale();
  const navigate = useNavigate();
  return (
    <DropMenu
      label={t('shell.account')}
      trigger={
        <button type="button" aria-label={t('shell.account')} className="rounded-full">
          <Avatar name={tx(L('Preview User', 'مستخدم المعاينة'))} />
        </button>
      }
      items={[
        {
          label: tx(L('Profile', 'الملف الشخصي')),
          icon: User,
          onSelect: () => void navigate('/app/account'),
        },
        {
          label: tx(L('Preferences', 'التفضيلات')),
          icon: Settings2,
          onSelect: () => void navigate('/app/account/preferences'),
        },
        'separator',
        {
          label: tx(L('Sign out — available after Step 1', 'تسجيل الخروج — متاح بعد الخطوة 1')),
          icon: LogOut,
          disabled: true,
        },
      ]}
    />
  );
}

const COLLAPSE_KEY = 'scanflow.sidebarCollapsed';

export function WorkspaceShell() {
  const { t } = useTranslation();
  const { tx } = useLocale();
  const { role } = useAccess();
  const [drawer, setDrawer] = useState(false);
  const [collapsed, setCollapsed] = useState(() => readPreference(COLLAPSE_KEY) === '1');
  const bottom = BOTTOM_NAV_BY_ROLE[role] ?? BOTTOM_NAV_BY_ROLE.owner!;
  const allItems = WORKSPACE_NAV.flatMap((g) => g.items);

  return (
    <div
      className={cn(
        'min-h-dvh lg:grid',
        collapsed
          ? 'lg:grid-cols-[var(--sf-sidebar-collapsed)_1fr]'
          : 'lg:grid-cols-[var(--sf-sidebar)_1fr]',
      )}
    >
      <SkipLink />

      {/* Persistent sidebar ≥ lg */}
      <aside className="sticky top-0 hidden h-dvh flex-col border-e border-border bg-surface lg:flex">
        <div
          className={cn(
            'flex h-[var(--sf-header)] items-center border-b border-border',
            collapsed ? 'justify-center' : 'px-4',
          )}
        >
          <Link to="/app" aria-label={tx(L('Overview', 'نظرة عامة'))}>
            {collapsed ? <BrandMark className="size-8" /> : <BrandLogo size="sm" />}
          </Link>
        </div>
        <div
          className={cn(
            'flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto py-4',
            collapsed ? 'px-2' : 'px-3',
          )}
        >
          <OrgSwitcher collapsed={collapsed} />
          <SidebarNav groups={WORKSPACE_NAV} collapsed={collapsed} label={t('nav.main')} />
        </div>
        <div
          className={cn(
            'border-t border-border p-2',
            !collapsed && 'flex items-center justify-between',
          )}
        >
          {!collapsed && (
            <Link
              to="/console"
              className="flex h-9 items-center gap-2 rounded-md px-2 text-body-sm text-text-muted hover:bg-surface-hover hover:text-text"
            >
              <ShieldCheck className="size-4" aria-hidden="true" />
              {t('shell.console')}
            </Link>
          )}
          <button
            type="button"
            onClick={() => {
              setCollapsed((c) => !c);
              writePreference(COLLAPSE_KEY, collapsed ? '0' : '1');
            }}
            aria-label={
              collapsed
                ? tx(L('Expand sidebar', 'توسيع الشريط الجانبي'))
                : tx(L('Collapse sidebar', 'طي الشريط الجانبي'))
            }
            aria-expanded={!collapsed}
            className="inline-flex size-9 items-center justify-center rounded-md text-text-muted hover:bg-surface-hover hover:text-text"
          >
            {collapsed ? (
              <PanelLeftOpen className="flip-rtl size-4" aria-hidden="true" />
            ) : (
              <PanelLeftClose className="flip-rtl size-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </aside>

      {/* Tablet / mobile navigation drawer (inline-start) */}
      <Drawer
        open={drawer}
        onOpenChange={setDrawer}
        side="start"
        title={t('nav.main')}
        width="max-w-72"
        hideHeader
      >
        <div className="flex flex-col gap-5 p-4">
          <BrandLogo size="sm" />
          <OrgSwitcher />
          <SidebarNav
            groups={WORKSPACE_NAV}
            onNavigate={() => setDrawer(false)}
            label={t('nav.main')}
          />
          <Link
            to="/console"
            onClick={() => setDrawer(false)}
            className="flex h-9 items-center gap-2 rounded-md px-3 text-body-sm text-text-muted hover:bg-surface-hover"
          >
            <ShieldCheck className="size-4" aria-hidden="true" />
            {t('shell.console')}
          </Link>
        </div>
      </Drawer>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex h-[var(--sf-header)] items-center gap-2 border-b border-border bg-surface px-3 sm:px-5">
          <button
            type="button"
            aria-label={t('nav.openMenu')}
            aria-expanded={drawer}
            className="hidden size-9 items-center justify-center rounded-md text-text-muted hover:bg-surface-hover md:inline-flex lg:hidden"
            onClick={() => setDrawer(true)}
          >
            <Menu className="size-5" aria-hidden="true" />
          </button>
          <Link
            to="/app"
            className="md:hidden lg:hidden"
            aria-label={tx(L('Overview', 'نظرة عامة'))}
          >
            <BrandMark className="size-8" />
          </Link>
          <Link
            to="/app"
            className="hidden md:inline-flex lg:hidden"
            aria-label={tx(L('Overview', 'نظرة عامة'))}
          >
            <BrandLogo size="sm" />
          </Link>
          <SearchButton groups={WORKSPACE_NAV} />
          <div className="ms-auto flex items-center gap-1 sm:gap-1.5">
            {import.meta.env.DEV && (
              <Badge tone="warning" className="hidden xl:inline-flex">
                {t('shell.developmentBuild')}
              </Badge>
            )}
            <PreviewRoleSelect />
            <NotificationsButton to="/app/notifications" />
            <LanguageSwitcher />
            <div className="hidden sm:block">
              <ThemeSwitcher />
            </div>
            <UserMenu />
          </div>
        </header>

        <main id="main" tabIndex={-1} className="flex-1 pb-20 outline-none md:pb-0">
          <Outlet />
        </main>

        <footer className="border-t border-border px-4 py-4 text-center text-text-subtle sm:px-6 md:pb-4">
          <CreditsLine />
        </footer>
      </div>

      {/* Mobile bottom navigation — a different structure, not a shrunk sidebar */}
      <nav
        aria-label={tx(L('Quick navigation', 'التنقل السريع'))}
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        {bottom.map((to) => {
          const item = allItems.find((i) => i.to === to)!;
          return (
            <NavLink
              key={to}
              to={to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'flex h-14 flex-col items-center justify-center gap-0.5 text-[0.6875rem] font-medium',
                  isActive ? 'text-primary' : 'text-text-muted',
                )
              }
            >
              <item.icon className="size-5" aria-hidden="true" />
              <span className="max-w-full truncate px-1">{tx(item.label)}</span>
            </NavLink>
          );
        })}
        <button
          type="button"
          onClick={() => setDrawer(true)}
          aria-expanded={drawer}
          className={cn(
            'flex h-14 flex-col items-center justify-center gap-0.5 text-[0.6875rem] font-medium text-text-muted',
            drawer && 'text-primary',
          )}
        >
          <Grid2x2 className="size-5" aria-hidden="true" />
          {tx(L('More', 'المزيد'))}
        </button>
      </nav>
    </div>
  );
}
