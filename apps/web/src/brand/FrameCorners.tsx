import type { ReactNode } from 'react';
import { cn } from '../lib/cn';

/**
 * The brand's graphic device: four corner brackets around a key area
 * (hero visuals, scanner viewfinder, empty states). See BRAND_GUIDELINES §7.
 */
export function FrameCorners({
  children,
  className,
  tone = 'primary',
  size = 14,
}: {
  children?: ReactNode;
  className?: string;
  tone?: 'primary' | 'inverse' | 'accent';
  size?: number;
}) {
  const color = { primary: 'border-primary', inverse: 'border-white/80', accent: 'border-accent' }[
    tone
  ];
  const corner = cn('pointer-events-none absolute border-[2.5px]', color);
  const s = { inlineSize: size, blockSize: size };
  return (
    <div className={cn('relative', className)}>
      <span
        aria-hidden="true"
        className={cn(corner, 'start-0 top-0 rounded-ss-md border-e-0 border-b-0')}
        style={s}
      />
      <span
        aria-hidden="true"
        className={cn(corner, 'end-0 top-0 rounded-se-md border-s-0 border-b-0')}
        style={s}
      />
      <span
        aria-hidden="true"
        className={cn(corner, 'start-0 bottom-0 rounded-es-md border-e-0 border-t-0')}
        style={s}
      />
      <span
        aria-hidden="true"
        className={cn(corner, 'end-0 bottom-0 rounded-ee-md border-s-0 border-t-0')}
        style={s}
      />
      {children}
    </div>
  );
}
