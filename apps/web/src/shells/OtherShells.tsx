import { useState, type ReactNode } from 'react';
import { Link, NavLink, Outlet } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, LayoutDashboard, Menu, X } from 'lucide-react';
import { BrandLogo } from '../brand/BrandMark';
import { CONSOLE_NAV } from '../app/navigation';
import { cn } from '../lib/cn';
import { L, useLocale } from '../lib/locale';
import { Drawer } from '../ui/overlay';
import { Button } from '../ui/Button';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { ThemeSwitcher } from '../components/ThemeSwitcher';
import { CreditsLine, NotificationsButton, SearchButton, SidebarNav, SkipLink } from './parts';

/* ───────────────────────── Platform Console ───────────────────────── */

/** Environment chip: production must never be mistaken for development. */
function EnvironmentChip() {
  const { tx } = useLocale();
  const env = import.meta.env.DEV ? 'development' : 'production';
  return (
    <span
      className={cn(
        'inline-flex h-6 items-center gap-1.5 rounded-full border px-2.5 text-caption',
        env === 'development'
          ? 'border-console-chrome-muted/40 text-console-chrome-muted'
          : 'border-danger text-danger',
      )}
    >
      <span
        className={cn(
          'size-1.5 rounded-full',
          env === 'development' ? 'bg-console-chrome-muted' : 'bg-danger-solid',
        )}
        aria-hidden="true"
      />
      {env === 'development'
        ? tx(L('Development', 'بيئة التطوير'))
        : tx(L('Production', 'بيئة الإنتاج'))}
    </span>
  );
}

function ConsoleBrand() {
  const { t } = useTranslation();
  return (
    <Link to="/console" className="flex items-center gap-2.5" aria-label={t('shell.console')}>
      <BrandLogo size="sm" tone="reversed" />
      <span className="rounded-sm bg-console-chrome-active px-1.5 py-0.5 text-overline text-console-chrome-fg uppercase">
        {t('shell.console')}
      </span>
    </Link>
  );
}

export function ConsoleShell() {
  const { t } = useTranslation();
  const { tx } = useLocale();
  const [drawer, setDrawer] = useState(false);
  const label = tx(L('Console navigation', 'تنقل وحدة التحكم'));
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[var(--sf-sidebar)_1fr]">
      <SkipLink />
      <aside className="sticky top-0 hidden h-dvh flex-col bg-console-chrome lg:flex">
        <div className="flex h-[var(--sf-header)] items-center px-4">
          <ConsoleBrand />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-3 py-4">
          <SidebarNav groups={CONSOLE_NAV} tone="console" label={label} />
        </div>
        <div className="border-t border-white/10 p-2">
          <Link
            to="/app"
            className="flex h-9 items-center gap-2 rounded-md px-2 text-body-sm text-console-chrome-muted hover:bg-console-chrome-hover hover:text-console-chrome-fg"
          >
            <LayoutDashboard className="size-4" aria-hidden="true" />
            {tx(L('Open my workspace', 'فتح مساحة عملي'))}
          </Link>
        </div>
      </aside>

      <Drawer
        open={drawer}
        onOpenChange={setDrawer}
        side="start"
        title={label}
        width="max-w-72"
        hideHeader
        className="bg-console-chrome"
      >
        <div className="flex flex-col gap-5 p-4">
          <ConsoleBrand />
          <div className="sm:hidden">
            <EnvironmentChip />
          </div>
          <SidebarNav
            groups={CONSOLE_NAV}
            tone="console"
            onNavigate={() => setDrawer(false)}
            label={label}
          />
        </div>
      </Drawer>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex h-[var(--sf-header)] items-center gap-2 bg-console-chrome px-3 text-console-chrome-fg sm:px-5 lg:border-b lg:border-white/10">
          <button
            type="button"
            aria-label={t('nav.openMenu')}
            className="inline-flex size-9 items-center justify-center rounded-md text-console-chrome-muted hover:bg-console-chrome-hover lg:hidden"
            onClick={() => setDrawer(true)}
          >
            <Menu className="size-5" aria-hidden="true" />
          </button>
          <div className="min-w-0 overflow-hidden lg:hidden">
            <ConsoleBrand />
          </div>
          <div className="hidden sm:block">
            <SearchButton groups={CONSOLE_NAV} tone="console" />
          </div>
          <div className="ms-auto flex items-center gap-1.5">
            <div className="hidden sm:block">
              <EnvironmentChip />
            </div>
            <NotificationsButton tone="console" />
            <LanguageSwitcher tone="console" />
            <div className="hidden sm:block">
              <ThemeSwitcher tone="console" />
            </div>
          </div>
        </header>
        <main id="main" tabIndex={-1} className="flex-1 outline-none">
          <Outlet />
        </main>
        <footer className="border-t border-border px-4 py-4 text-center text-text-subtle">
          <CreditsLine />
        </footer>
      </div>
    </div>
  );
}

/* ───────────────────────── Public site ───────────────────────── */

const SITE_LINKS = [
  { to: '/product', label: L('Product', 'المنتج') },
  { to: '/features', label: L('Features', 'المزايا') },
  { to: '/solutions/pharmacies', label: L('Solutions', 'الحلول') },
  { to: '/pricing', label: L('Pricing', 'الأسعار') },
  { to: '/about', label: L('About', 'من نحن') },
];

export function SiteShell() {
  const { tx } = useLocale();
  const [open, setOpen] = useState(false);
  return (
    <div className="flex min-h-dvh flex-col bg-surface">
      <SkipLink />
      <header className="sticky top-0 z-30 border-b border-border bg-surface">
        <div className="mx-auto flex h-16 max-w-[var(--sf-content-max)] items-center gap-6 px-4 sm:px-6 lg:px-8">
          <Link to="/" aria-label={tx(L('Home', 'الرئيسية'))}>
            <BrandLogo size="md" />
          </Link>
          <nav aria-label={tx(L('Site', 'الموقع'))} className="hidden items-center gap-1 md:flex">
            {SITE_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  cn(
                    'rounded-md px-3 py-2 text-body-sm font-medium',
                    isActive ? 'text-text' : 'text-text-muted hover:text-text',
                  )
                }
              >
                {tx(link.label)}
              </NavLink>
            ))}
          </nav>
          <div className="ms-auto flex items-center gap-2">
            <LanguageSwitcher />
            <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
              <Link to="/sign-in">{tx(L('Sign in', 'تسجيل الدخول'))}</Link>
            </Button>
            <Button asChild variant="primary" size="sm" className="hidden sm:inline-flex">
              <Link to="/sign-up">{tx(L('Get started', 'ابدأ الآن'))}</Link>
            </Button>
            <button
              type="button"
              className="inline-flex size-9 items-center justify-center rounded-md text-text-muted hover:bg-surface-hover md:hidden"
              aria-label={tx(L('Open menu', 'فتح القائمة'))}
              aria-expanded={open}
              onClick={() => setOpen(true)}
            >
              <Menu className="size-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>
      <Drawer
        open={open}
        onOpenChange={setOpen}
        side="end"
        title={tx(L('Menu', 'القائمة'))}
        width="max-w-80"
      >
        <nav className="flex flex-col p-3" aria-label={tx(L('Site', 'الموقع'))}>
          {[
            ...SITE_LINKS,
            { to: '/sign-in', label: L('Sign in', 'تسجيل الدخول') },
            { to: '/sign-up', label: L('Get started', 'ابدأ الآن') },
          ].map((link) => (
            <Link
              key={link.to}
              to={link.to}
              onClick={() => setOpen(false)}
              className="rounded-md px-3 py-3 text-body font-medium text-text hover:bg-surface-hover"
            >
              {tx(link.label)}
            </Link>
          ))}
        </nav>
      </Drawer>
      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        <Outlet />
      </main>
      <SiteFooter />
    </div>
  );
}

function SiteFooter() {
  const { tx } = useLocale();
  const columns = [
    {
      title: L('Product', 'المنتج'),
      links: [
        ['/product', L('Overview', 'نظرة عامة')],
        ['/features', L('Features', 'المزايا')],
        ['/pricing', L('Pricing', 'الأسعار')],
      ],
    },
    {
      title: L('Solutions', 'الحلول'),
      links: [
        ['/solutions/restaurants', L('Restaurants', 'المطاعم')],
        ['/solutions/pharmacies', L('Pharmacies', 'الصيدليات')],
        ['/solutions/universities', L('Universities', 'الجامعات')],
        ['/solutions/factories', L('Factories', 'المصانع')],
      ],
    },
    {
      title: L('Company', 'الشركة'),
      links: [
        ['/about', L('About & Credits', 'حول المشروع والحقوق')],
        ['/contact', L('Contact', 'تواصل معنا')],
      ],
    },
    {
      title: L('Legal', 'قانوني'),
      links: [
        ['/legal/privacy', L('Privacy', 'الخصوصية')],
        ['/legal/terms', L('Terms', 'الشروط')],
      ],
    },
  ] as const;
  return (
    <footer className="bg-brand-ink text-console-chrome-muted">
      <div className="mx-auto grid max-w-[var(--sf-content-max)] gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.5fr_repeat(4,1fr)] lg:px-8">
        <div className="space-y-3">
          <BrandLogo tone="reversed" />
          <p className="max-w-xs text-body-sm">
            {tx(
              L(
                'Inventory and asset management for organizations that count what matters.',
                'إدارة المخزون والأصول للمؤسسات التي تعدّ ما يهمّها.',
              ),
            )}
          </p>
        </div>
        {columns.map((col) => (
          <div key={col.title.en}>
            <h2 className="text-overline text-console-chrome-fg uppercase">{tx(col.title)}</h2>
            <ul className="mt-3 space-y-2">
              {col.links.map(([to, label]) => (
                <li key={to}>
                  <Link to={to} className="text-body-sm hover:text-console-chrome-fg">
                    {tx(label)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/10 px-4 py-4 text-center">
        <CreditsLine />
      </div>
    </footer>
  );
}

/* ───────────────────────── Auth ───────────────────────── */

export function AuthShell() {
  const { tx } = useLocale();
  return (
    <div className="grid min-h-dvh bg-surface lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <SkipLink />
      <div className="flex flex-col px-5 py-6 sm:px-10">
        <div className="flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-body-sm text-text-muted hover:text-text"
          >
            <ArrowLeft className="flip-rtl size-4" aria-hidden="true" />
            {tx(L('Back to site', 'العودة للموقع'))}
          </Link>
          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <ThemeSwitcher />
          </div>
        </div>
        <main
          id="main"
          tabIndex={-1}
          className="mx-auto flex w-full max-w-[26rem] flex-1 flex-col justify-center py-10 outline-none"
        >
          <Outlet />
        </main>
        <footer className="text-center text-text-subtle">
          <CreditsLine />
        </footer>
      </div>
      <AuthBrandPanel />
    </div>
  );
}

function AuthBrandPanel() {
  const { tx } = useLocale();
  return (
    <aside
      aria-hidden="true"
      className="relative hidden overflow-hidden bg-brand-ink lg:flex lg:flex-col lg:justify-between lg:p-12"
    >
      <div
        className="absolute inset-0 opacity-[0.07]"
        style={{ backgroundImage: 'url(/brand/pattern-trace.svg)', backgroundSize: '96px' }}
      />
      <BrandLogo layout="vertical" tone="reversed" size="lg" className="relative self-start" />
      <div className="relative max-w-md space-y-4">
        <p className="text-display text-white">
          {tx(L('Every item, accounted for.', 'لكل صنفٍ أثر.'))}
        </p>
        <p className="text-body-lg text-console-chrome-muted">
          {tx(
            L(
              'Scan, verify and analyze stock across every branch — in Arabic and English.',
              'امسح وتحقق وحلّل المخزون في كل الفروع — بالعربية والإنجليزية.',
            ),
          )}
        </p>
      </div>
      <p className="relative text-caption text-console-chrome-muted">
        {tx(
          L(
            'Proposed brand line — awaiting owner approval.',
            'شعار مقترح — بانتظار موافقة المالكين.',
          ),
        )}
      </p>
    </aside>
  );
}

/* ───────────────────────── Focus (counting, onboarding) ───────────────────────── */

export function FocusShell({
  title,
  exitTo,
  exitLabel,
  children,
  aside,
}: {
  title: string;
  exitTo: string;
  exitLabel?: string;
  children: ReactNode;
  aside?: ReactNode;
}) {
  const { tx } = useLocale();
  return (
    <div className="flex min-h-dvh flex-col bg-bg">
      <SkipLink />
      <header className="sticky top-0 z-30 flex h-[var(--sf-header)] items-center gap-3 border-b border-border bg-surface px-3 sm:px-5">
        <Link
          to={exitTo}
          aria-label={exitLabel ?? tx(L('Exit', 'خروج'))}
          className="inline-flex size-9 items-center justify-center rounded-md text-text-muted hover:bg-surface-hover hover:text-text"
        >
          <X className="size-5" aria-hidden="true" />
        </Link>
        <h1 className="min-w-0 flex-1 truncate text-body font-semibold text-text">{title}</h1>
        {aside}
        <LanguageSwitcher />
      </header>
      <main id="main" tabIndex={-1} className="flex-1 outline-none">
        {children}
      </main>
      <footer className="border-t border-border px-4 py-3 text-center text-text-subtle">
        <CreditsLine />
      </footer>
    </div>
  );
}
