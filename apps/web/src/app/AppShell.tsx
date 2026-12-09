import { useState } from 'react';
import { NavLink, Outlet } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Menu, X } from 'lucide-react';
import { PROJECT_CREDITS, isLocale } from '@scanflow/shared';
import { Logo } from '../components/Logo';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { ThemeSwitcher } from '../components/ThemeSwitcher';
import { NAV_ITEMS } from './navigation';

function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const { t } = useTranslation();
  return (
    <nav aria-label={t('nav.main')} className="flex flex-col gap-0.5">
      {NAV_ITEMS.map(({ path, labelKey, icon: Icon, plannedStep }) => (
        <NavLink
          key={path}
          to={path}
          end={path === '/'}
          onClick={onNavigate}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
              isActive
                ? 'bg-brand-soft text-brand'
                : 'text-fg-muted hover:bg-surface-muted hover:text-fg'
            }`
          }
        >
          <Icon className="size-4 shrink-0" aria-hidden="true" />
          <span className="flex-1">{t(labelKey)}</span>
          {plannedStep !== undefined && (
            <span className="text-[10px] font-medium uppercase tracking-wide text-fg-muted/70">
              {t('status.planned')}
            </span>
          )}
        </NavLink>
      ))}
    </nav>
  );
}

export function AppShell() {
  const { t, i18n } = useTranslation();
  // The drawer closes itself when a nav link is clicked (SidebarNav onNavigate).
  const [mobileOpen, setMobileOpen] = useState(false);
  const locale = isLocale(i18n.language) ? i18n.language : 'en';

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[16rem_1fr]">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2"
      >
        {t('shell.skipToContent')}
      </a>

      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh flex-col gap-6 border-e border-line bg-surface p-4 lg:flex">
        <Logo withTagline />
        <SidebarNav />
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            aria-label={t('nav.closeMenu')}
            className="absolute inset-0 bg-black/40"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="absolute inset-y-0 start-0 flex w-72 max-w-[85vw] flex-col gap-6 bg-surface p-4 shadow-xl">
            <div className="flex items-center justify-between">
              <Logo withTagline />
              <button
                type="button"
                aria-label={t('nav.closeMenu')}
                className="rounded-md p-2 text-fg-muted hover:bg-surface-muted"
                onClick={() => setMobileOpen(false)}
              >
                <X className="size-5" aria-hidden="true" />
              </button>
            </div>
            <SidebarNav onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-line bg-surface/90 px-3 backdrop-blur sm:gap-3 sm:px-6">
          <button
            type="button"
            aria-label={t('nav.openMenu')}
            aria-expanded={mobileOpen}
            className="rounded-md p-2 text-fg-muted hover:bg-surface-muted lg:hidden"
            onClick={() => setMobileOpen(true)}
          >
            <Menu className="size-5" aria-hidden="true" />
          </button>
          <div className="lg:hidden">
            <Logo />
          </div>
          {import.meta.env.DEV && (
            <span className="hidden rounded-full bg-warning-soft px-2.5 py-0.5 text-xs font-medium text-warning sm:inline">
              {t('shell.developmentBuild')}
            </span>
          )}
          <div className="ms-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
            <LanguageSwitcher />
            <ThemeSwitcher />
          </div>
        </header>

        <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:py-8">
          <Outlet />
        </main>

        <footer className="border-t border-line px-4 py-4 text-center text-xs text-fg-muted sm:px-6">
          <span dir="ltr">
            {PROJECT_CREDITS.projectName} · {PROJECT_CREDITS.tagline.en}
          </span>
          <span className="mx-2" aria-hidden="true">
            ·
          </span>
          <span>
            {t('shell.footerAttribution', { team: PROJECT_CREDITS.conceptAndDirection[locale] })}
          </span>
        </footer>
      </div>
    </div>
  );
}
