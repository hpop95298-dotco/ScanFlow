import { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { cn } from '../lib/cn';
import { L, useLocale } from '../lib/locale';
import { Skeleton } from './feedback';

/** Barcode / QR / DataMatrix rendered locally with bwip-js (lazy-loaded). */
export function BarcodeView({
  value,
  symbology = 'code128',
  label,
  className,
}: {
  value: string;
  symbology?: 'code128' | 'ean13' | 'qrcode' | 'datamatrix' | 'gs1datamatrix';
  label: string;
  className?: string;
}) {
  const [svg, setSvg] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let cancelled = false;
    import('bwip-js/browser')
      .then((mod) => {
        const bwip = (mod as unknown as { default?: typeof mod }).default ?? mod;
        const square = symbology === 'qrcode' || symbology.includes('datamatrix');
        const out = bwip.toSVG({
          bcid: symbology,
          text: value,
          scale: 2,
          height: square ? undefined : 12,
          includetext: !square,
          textxalign: 'center',
          paddingwidth: 2,
          paddingheight: 2,
        });
        if (!cancelled) setSvg(out);
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [value, symbology]);
  if (failed) return <span className="text-caption text-danger">{value}</span>;
  if (!svg) return <Skeleton className={cn('h-16 w-40', className)} />;
  return (
    <div
      role="img"
      aria-label={label}
      className={cn(
        'inline-block rounded-md bg-white p-2 [&_svg]:h-auto [&_svg]:max-w-full',
        className,
      )}
      // SVG markup produced locally by bwip-js from our own code value.
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}

/** Ordered progress through a multi-step flow. */
export function Stepper({ steps, current }: { steps: string[]; current: number }) {
  const { tx } = useLocale();
  return (
    <>
      <p className="text-caption text-text-muted sm:hidden">
        {tx(
          L(`Step ${current + 1} of ${steps.length}`, `الخطوة ${current + 1} من ${steps.length}`),
        )}
        : {steps[current]}
      </p>
      <ol className="hidden items-center gap-2 sm:flex">
        {steps.map((step, index) => {
          const state = index < current ? 'done' : index === current ? 'current' : 'upcoming';
          return (
            <li
              key={step}
              className="flex flex-1 items-center gap-2"
              aria-current={state === 'current' ? 'step' : undefined}
            >
              <span
                className={cn(
                  'inline-flex size-6 shrink-0 items-center justify-center rounded-full text-caption',
                  state === 'done' && 'bg-primary text-on-primary',
                  state === 'current' && 'border-2 border-primary text-primary',
                  state === 'upcoming' && 'border border-border-strong text-text-subtle',
                )}
              >
                {state === 'done' ? <Check className="size-3.5" aria-hidden="true" /> : index + 1}
              </span>
              <span
                className={cn(
                  'text-body-sm whitespace-nowrap',
                  state === 'upcoming' ? 'text-text-subtle' : 'text-text font-medium',
                )}
              >
                {step}
                {state === 'done' && (
                  <span className="sr-only"> ({tx(L('completed', 'مكتملة'))})</span>
                )}
              </span>
              {index < steps.length - 1 && (
                <span className="h-px flex-1 bg-border" aria-hidden="true" />
              )}
            </li>
          );
        })}
      </ol>
    </>
  );
}
