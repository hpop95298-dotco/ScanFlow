import type { ReactNode } from 'react';
import type { LocalizedText } from '@scanflow/shared';
import { Construction } from 'lucide-react';
import { useLocale } from '../lib/locale';
import { ShellSection } from '../shells/parts';
import { Card, CardBody } from '../ui/display';
import { AvailabilityBanner, PageHeader } from '../ui/feedback';

/**
 * 📋 Planned feature: described honestly, not interactive. Used for routes whose feature is
 * outside the current roadmap phase (docs/design/PAGE_INVENTORY.md).
 */
export function PlannedPage({
  title,
  description,
  phase,
  step,
  capabilities,
  reason,
  breadcrumbs,
  children,
}: {
  title: LocalizedText;
  description: LocalizedText;
  phase?: number;
  step?: number;
  capabilities: LocalizedText[];
  reason?: LocalizedText;
  breadcrumbs?: { label: LocalizedText; to?: string }[];
  children?: ReactNode;
}) {
  const { tx } = useLocale();
  return (
    <ShellSection>
      <div className="mx-auto max-w-[var(--sf-reading-max)] space-y-6">
        <PageHeader
          title={tx(title)}
          description={tx(description)}
          status="planned"
          breadcrumbs={breadcrumbs?.map((b) => ({ label: tx(b.label), to: b.to }))}
        />
        <AvailabilityBanner status="planned" phase={phase} step={step}>
          {reason ? tx(reason) : undefined}
        </AvailabilityBanner>
        <Card>
          <CardBody className="pt-5">
            <div className="flex items-start gap-3">
              <Construction className="mt-0.5 size-5 text-text-subtle" aria-hidden="true" />
              <ul className="list-disc space-y-1.5 ps-4 text-body text-text-muted marker:text-text-subtle">
                {capabilities.map((c) => (
                  <li key={c.en}>{tx(c)}</li>
                ))}
              </ul>
            </div>
          </CardBody>
        </Card>
        {children}
      </div>
    </ShellSection>
  );
}
