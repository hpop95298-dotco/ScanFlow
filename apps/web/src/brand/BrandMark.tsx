import { PROJECT_CREDITS } from '@scanflow/shared';
import { cn } from '../lib/cn';
import {
  BRAND_COLORS,
  MARK_FRAME_PATHS,
  MARK_ROWS,
  MARK_STROKE,
  MARK_TRACE,
  MARK_TRACE_POINT,
  WORDMARK_PATHS,
  WORDMARK_STROKE,
  WORDMARK_VIEWBOX,
} from './geometry';

/**
 * Brand components render from src/brand/geometry.ts — the same source as the static SVGs in
 * public/brand/. Colours follow the theme through CSS variables; `tone` forces a version.
 * The mark is never mirrored in RTL (BRAND_GUIDELINES §3).
 */
type MarkTone = 'auto' | 'reversed' | 'mono';

const markColors: Record<MarkTone, { frame: string; rows: string; trace: string }> = {
  auto: {
    frame: 'var(--sf-brand-frame)',
    rows: 'var(--sf-brand-rows)',
    trace: 'var(--sf-brand-trace)',
  },
  reversed: {
    frame: BRAND_COLORS.cobaltLight,
    rows: BRAND_COLORS.white,
    trace: BRAND_COLORS.traceLight,
  },
  mono: { frame: 'currentColor', rows: 'currentColor', trace: 'currentColor' },
};

export function BrandMark({
  className,
  tone = 'auto',
  title,
}: {
  className?: string;
  tone?: MarkTone;
  title?: string;
}) {
  const c = markColors[tone];
  return (
    <svg
      viewBox="0 0 48 48"
      className={cn('shrink-0', className)}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      style={{ direction: 'ltr' }}
    >
      <g
        fill="none"
        stroke={c.frame}
        strokeWidth={MARK_STROKE}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {MARK_FRAME_PATHS.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
      {MARK_ROWS.map((b) => (
        <rect
          key={b.y}
          x={b.x}
          y={b.y}
          width={b.width}
          height={b.height}
          rx={b.height / 2}
          fill={c.rows}
        />
      ))}
      <rect
        x={MARK_TRACE.x}
        y={MARK_TRACE.y}
        width={MARK_TRACE.width}
        height={MARK_TRACE.height}
        rx={MARK_TRACE.height / 2}
        fill={c.trace}
      />
      <circle
        cx={MARK_TRACE_POINT.cx}
        cy={MARK_TRACE_POINT.cy}
        r={MARK_TRACE_POINT.r}
        fill={c.trace}
      />
    </svg>
  );
}

export function Wordmark({ className, tone = 'auto' }: { className?: string; tone?: MarkTone }) {
  const vb = WORDMARK_VIEWBOX;
  const color =
    tone === 'reversed'
      ? BRAND_COLORS.white
      : tone === 'mono'
        ? 'currentColor'
        : 'var(--sf-brand-rows)';
  return (
    <svg
      viewBox={`${vb.x} ${vb.y} ${vb.width} ${vb.height}`}
      className={cn('shrink-0', className)}
      aria-hidden="true"
      style={{ direction: 'ltr' }}
    >
      <g
        fill="none"
        stroke={color}
        strokeWidth={WORDMARK_STROKE}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {WORDMARK_PATHS.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
    </svg>
  );
}

/** Horizontal (primary) or vertical (secondary) lockup. Accessible name: the product name. */
export function BrandLogo({
  layout = 'horizontal',
  tone = 'auto',
  className,
  size = 'md',
}: {
  layout?: 'horizontal' | 'vertical';
  tone?: MarkTone;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const name = PROJECT_CREDITS.projectName;
  if (layout === 'vertical') {
    return (
      <span
        role="img"
        aria-label={name}
        className={cn('inline-flex flex-col items-center gap-3', className)}
        dir="ltr"
      >
        <BrandMark tone={tone} className={size === 'lg' ? 'size-16' : 'size-12'} />
        <Wordmark tone={tone} className={size === 'lg' ? 'h-7' : 'h-5'} />
      </span>
    );
  }
  const mark = { sm: 'size-7', md: 'size-8', lg: 'size-10' }[size];
  const word = { sm: 'h-[0.9rem]', md: 'h-4', lg: 'h-5' }[size];
  return (
    <span
      role="img"
      aria-label={name}
      className={cn('inline-flex items-center gap-2.5', className)}
      dir="ltr"
    >
      <BrandMark tone={tone} className={mark} />
      <Wordmark tone={tone} className={word} />
    </span>
  );
}
