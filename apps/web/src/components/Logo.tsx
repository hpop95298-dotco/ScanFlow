import { PROJECT_CREDITS } from '@scanflow/shared';

export function Logo({ withTagline = false }: { withTagline?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <svg viewBox="0 0 32 32" className="size-8 shrink-0" aria-hidden="true">
        <rect width="32" height="32" rx="8" fill="var(--sf-brand)" />
        <path d="M9 8h3v16H9zM14 8h1.5v16H14zM17.5 8h3v16h-3zM22.5 8H24v16h-1.5z" fill="#fff" />
        <path d="M6 16h20" stroke="#5eead4" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <div className="leading-tight">
        {/* The product name is a brand and is never translated. */}
        <div className="text-base font-semibold tracking-tight" dir="ltr">
          {PROJECT_CREDITS.projectName}
        </div>
        {withTagline && (
          <div className="text-xs text-fg-muted" dir="ltr">
            {PROJECT_CREDITS.tagline.en}
          </div>
        )}
      </div>
    </div>
  );
}
