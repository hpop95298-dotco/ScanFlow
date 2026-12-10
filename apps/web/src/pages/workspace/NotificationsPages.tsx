import { useState } from 'react';
import { Link } from 'react-router';
import { Bell, Settings2 } from 'lucide-react';
import { L, useLocale } from '../../lib/locale';
import { ShellSection } from '../../shells/parts';
import { Button } from '../../ui/Button';
import { Card, CardBody, CardHeader } from '../../ui/display';
import { AvailabilityBanner, EmptyState, NotConnectedNotice, PageHeader } from '../../ui/feedback';
import { SegmentedControl, Switch } from '../../ui/form';

export function NotificationsPage() {
  const { tx } = useLocale();
  const [tab, setTab] = useState<'unread' | 'all'>('unread');
  return (
    <ShellSection>
      <div className="mx-auto max-w-4xl space-y-5">
        <PageHeader
          title={tx(L('Alerts', 'التنبيهات'))}
          description={tx(
            L(
              'Low stock, expiry, discrepancies and approvals that need someone.',
              'نقص المخزون والصلاحية والفروقات والاعتمادات التي تحتاج إلى متابعة.',
            ),
          )}
          status="preview"
          actions={
            <Button size="sm" asChild>
              <Link to="/app/notifications/preferences">
                <Settings2 className="size-4" aria-hidden="true" />
                {tx(L('Preferences', 'التفضيلات'))}
              </Link>
            </Button>
          }
        />
        <AvailabilityBanner step={8} />
        <Card>
          <div className="border-b border-border p-4">
            <SegmentedControl
              label={tx(L('Filter', 'تصفية'))}
              value={tab}
              onValueChange={setTab}
              options={[
                { value: 'unread', label: tx(L('Unread', 'غير مقروءة')) },
                { value: 'all', label: tx(L('All', 'الكل')) },
              ]}
            />
          </div>
          <EmptyState
            icon={Bell}
            title={tx(L('No alerts yet', 'لا توجد تنبيهات بعد'))}
            body={tx(
              L(
                'Alert rules and background jobs arrive in Step 8. Real alerts — never sample ones — will appear here.',
                'تصل قواعد التنبيه والمهام الخلفية في الخطوة 8. ستظهر هنا التنبيهات الحقيقية — وليس عيّنات.',
              ),
            )}
          />
        </Card>
      </div>
    </ShellSection>
  );
}

const ALERTS = [
  [
    L('Low stock', 'نقص المخزون'),
    L('An item falls below its minimum.', 'ينخفض صنف عن حده الأدنى.'),
  ],
  [
    L('Expiry approaching', 'اقتراب انتهاء الصلاحية'),
    L('A lot reaches its expiry warning window.', 'تدخل دفعة فترة التنبيه بالانتهاء.'),
  ],
  [
    L('Count discrepancy', 'فرق في الجرد'),
    L('A stocktake variance exceeds the threshold.', 'يتجاوز فرق الجرد الحد المسموح.'),
  ],
  [L('Approval requested', 'طلب اعتماد'), L('Someone needs your decision.', 'شخص ما يحتاج قرارك.')],
  [L('Invitation accepted', 'قبول دعوة'), L('A new member joined.', 'انضم عضو جديد.')],
] as const;

export function NotificationPreferencesPage() {
  const { tx } = useLocale();
  const [prefs, setPrefs] = useState<Record<string, { app: boolean; email: boolean }>>(
    Object.fromEntries(
      ALERTS.map(([t]) => [t.en, { app: true, email: t.en !== 'Invitation accepted' }]),
    ),
  );
  const [saved, setSaved] = useState(false);
  return (
    <ShellSection>
      <div className="mx-auto max-w-3xl space-y-5">
        <PageHeader
          breadcrumbs={[
            { label: tx(L('Alerts', 'التنبيهات')), to: '/app/notifications' },
            { label: tx(L('Preferences', 'التفضيلات')) },
          ]}
          title={tx(L('Notification preferences', 'تفضيلات الإشعارات'))}
          status="preview"
        />
        <AvailabilityBanner step={8} />
        <Card>
          <CardHeader title={tx(L('Where should we tell you?', 'أين نُعلمك؟'))} />
          <CardBody>
            <ul className="divide-y divide-border">
              {ALERTS.map(([title, body]) => (
                <li
                  key={title.en}
                  className="grid gap-3 py-4 sm:grid-cols-[1fr_auto_auto] sm:items-center sm:gap-6"
                >
                  <div>
                    <p className="text-body-sm font-medium text-text">{tx(title)}</p>
                    <p className="text-caption text-text-muted">{tx(body)}</p>
                  </div>
                  <Switch
                    label={tx(L('In-app', 'داخل التطبيق'))}
                    checked={prefs[title.en]!.app}
                    onCheckedChange={(v) =>
                      setPrefs((p) => ({ ...p, [title.en]: { ...p[title.en]!, app: v } }))
                    }
                  />
                  <Switch
                    label={tx(L('Email', 'البريد'))}
                    checked={prefs[title.en]!.email}
                    onCheckedChange={(v) =>
                      setPrefs((p) => ({ ...p, [title.en]: { ...p[title.en]!, email: v } }))
                    }
                  />
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>
        {saved && <NotConnectedNotice step={8} />}
        <div className="flex justify-end">
          <Button variant="primary" onClick={() => setSaved(true)}>
            {tx(L('Save preferences', 'حفظ التفضيلات'))}
          </Button>
        </div>
      </div>
    </ShellSection>
  );
}
