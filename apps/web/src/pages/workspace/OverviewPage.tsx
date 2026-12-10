import { useMemo } from 'react';
import { Link } from 'react-router';
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  CalendarClock,
  CheckCircle2,
  CircleDashed,
  ClipboardCheck,
  PackagePlus,
  PackageX,
  ScanLine,
  Scale,
  XCircle,
  type LucideIcon,
} from 'lucide-react';
import { useAccess } from '../../app/access';
import { ApiUnreachableError } from '../../lib/api';
import { cn } from '../../lib/cn';
import {
  formatCurrency,
  formatDateTime,
  formatNumber,
  formatPercent,
  formatTime,
} from '../../lib/format';
import { L, useLocale } from '../../lib/locale';
import { useReadiness } from '../../lib/queries';
import {
  SAMPLE_HEALTH_BY_CATEGORY,
  SAMPLE_MOVEMENTS,
  SAMPLE_TREND,
  SAMPLE_ITEMS,
} from '../../sample/data';
import { ShellSection } from '../../shells/parts';
import { Button } from '../../ui/Button';
import { Chart } from '../../ui/charts/Chart';
import { Card, CardBody, CardHeader, KpiTile, SampleTag } from '../../ui/display';
import { AvailabilityBanner, PageHeader } from '../../ui/feedback';
import { NativeSelect } from '../../ui/form';

/** Live: GET /health/ready. The one real operational signal available today. */
export function SystemStatusCard() {
  const { tx, locale } = useLocale();
  const { data, error, isPending, dataUpdatedAt, refetch, isFetching } = useReadiness();
  const unreachable = error instanceof ApiUnreachableError || Boolean(error);
  const apiUp = isPending ? null : !unreachable;
  const db = data?.checks.database;
  const dbUp = isPending ? null : db?.status === 'up';
  const rows: { label: string; up: boolean | null; detail: string }[] = [
    {
      label: tx(L('API', 'واجهة البرمجة (API)')),
      up: apiUp,
      detail:
        apiUp === null
          ? tx(L('Checking…', 'جارٍ الفحص…'))
          : apiUp
            ? tx(L('Operational', 'يعمل'))
            : tx(L('Unavailable', 'غير متاح')),
    },
    {
      label: tx(L('Database', 'قاعدة البيانات')),
      up: dbUp,
      detail:
        dbUp === null
          ? tx(L('Checking…', 'جارٍ الفحص…'))
          : dbUp
            ? `${tx(L('Operational', 'يعمل'))} · ${formatNumber(db?.latencyMs ?? 0, 'en')} ms`
            : tx(L('Unavailable', 'غير متاح')),
    },
  ];
  return (
    <Card aria-labelledby="sys-status">
      <CardHeader
        titleId="sys-status"
        title={tx(L('System status', 'حالة النظام'))}
        description={
          dataUpdatedAt
            ? `${tx(L('Live · checked', 'مباشر · آخر فحص'))} ${formatTime(new Date(dataUpdatedAt), locale)}`
            : tx(L('Live readiness check', 'فحص جاهزية مباشر'))
        }
        actions={
          <Button size="sm" variant="ghost" loading={isFetching} onClick={() => void refetch()}>
            {tx(L('Recheck', 'إعادة الفحص'))}
          </Button>
        }
      />
      <CardBody>
        <ul className="divide-y divide-border">
          {rows.map(({ label, up, detail }) => {
            const Icon = up === null ? CircleDashed : up ? CheckCircle2 : XCircle;
            return (
              <li key={label} className="flex items-center justify-between gap-4 py-2.5">
                <span className="text-body-sm font-medium text-text">{label}</span>
                <span
                  className={cn(
                    'flex items-center gap-1.5 text-body-sm',
                    up === null ? 'text-text-muted' : up ? 'text-success' : 'text-danger',
                  )}
                >
                  <Icon className="size-4" aria-hidden="true" />
                  {detail}
                </span>
              </li>
            );
          })}
        </ul>
        {unreachable && (
          <p className="mt-3 rounded-md bg-danger-soft px-3 py-2 text-caption text-danger-soft-fg">
            {tx(
              L(
                'API not reachable. Start it with “pnpm dev”.',
                'لا يمكن الوصول إلى واجهة البرمجة. شغّلها بالأمر «pnpm dev».',
              ),
            )}
          </p>
        )}
      </CardBody>
    </Card>
  );
}

function AttentionRow({
  icon: Icon,
  tone,
  count,
  label,
  to,
}: {
  icon: LucideIcon;
  tone: string;
  count: number;
  label: string;
  to: string;
}) {
  return (
    <li>
      <Link
        to={to}
        className="flex items-center gap-3 rounded-md px-2 py-2.5 hover:bg-surface-hover"
      >
        <span className={cn('inline-flex size-8 items-center justify-center rounded-md', tone)}>
          <Icon className="size-4" aria-hidden="true" />
        </span>
        <span className="flex-1 text-body-sm text-text">{label}</span>
        <span className="tabular text-h3 text-text">{count}</span>
      </Link>
    </li>
  );
}

export function OverviewPage() {
  const { tx, locale } = useLocale();
  const { can, role } = useAccess();

  const trendSeries = useMemo(
    () => [
      { name: tx(L('Received', 'وارد')), data: SAMPLE_TREND.receipts, color: 'sf-chart-1' },
      { name: tx(L('Issued', 'منصرف')), data: SAMPLE_TREND.issues, color: 'sf-chart-2' },
    ],
    [tx],
  );
  const healthCats = useMemo(() => SAMPLE_HEALTH_BY_CATEGORY.categories.map((c) => tx(c)), [tx]);
  const healthSeries = useMemo(
    () => [
      {
        name: tx(L('In stock', 'متوفر')),
        data: SAMPLE_HEALTH_BY_CATEGORY.ok,
        color: 'sf-success-solid',
      },
      {
        name: tx(L('Low', 'منخفض')),
        data: SAMPLE_HEALTH_BY_CATEGORY.low,
        color: 'sf-warning-solid',
      },
      {
        name: tx(L('Expiring ≤ 30 d', 'ينتهي خلال 30 يومًا')),
        data: SAMPLE_HEALTH_BY_CATEGORY.expiring,
        color: 'sf-accent',
      },
      { name: tx(L('Out', 'نفد')), data: SAMPLE_HEALTH_BY_CATEGORY.out, color: 'sf-danger-solid' },
    ],
    [tx],
  );

  const value = SAMPLE_ITEMS.reduce((sum, i) => sum + i.onHand * i.unitCost, 0);
  const itemName = (id: string) => tx(SAMPLE_ITEMS.find((i) => i.id === id)!.name);

  const quick = [
    can('stock.move') && {
      label: tx(L('Receive stock', 'استلام مخزون')),
      icon: ArrowDownToLine,
      to: '/app/stock/receive',
      primary: true,
    },
    can('stock.move') && {
      label: tx(L('Issue stock', 'صرف مخزون')),
      icon: ArrowUpFromLine,
      to: '/app/stock/issue',
    },
    can('stocktake.create') && {
      label: tx(L('Start a count', 'بدء جرد')),
      icon: ClipboardCheck,
      to: '/app/stocktaking/new',
    },
    can('items.write') && {
      label: tx(L('Add item', 'إضافة صنف')),
      icon: PackagePlus,
      to: '/app/inventory/new',
    },
    can('scan.use') && { label: tx(L('Scan', 'مسح')), icon: ScanLine, to: '/app/scan' },
  ].filter(Boolean) as { label: string; icon: LucideIcon; to: string; primary?: boolean }[];
  const primary = quick[0];

  return (
    <ShellSection>
      <div className="space-y-6">
        <PageHeader
          title={tx(L('Overview', 'نظرة عامة'))}
          description={tx(
            L(
              'Stock health and what needs your attention today.',
              'صحة المخزون وما يحتاج انتباهك اليوم.',
            ),
          )}
          status="preview"
          actions={
            <>
              <NativeSelect
                size="sm"
                aria-label={tx(L('Branch scope', 'نطاق الفرع'))}
                defaultValue="all"
                className="w-48"
              >
                <option value="all">{tx(L('All branches', 'كل الفروع'))}</option>
                <option value="br-1">{tx(L('Downtown pharmacy', 'صيدلية وسط البلد'))}</option>
              </NativeSelect>
              {primary && (
                <Button asChild variant="primary" size="sm">
                  <Link to={primary.to}>
                    <primary.icon className="size-4" aria-hidden="true" />
                    {primary.label}
                  </Link>
                </Button>
              )}
            </>
          }
        />

        <AvailabilityBanner step={8}>
          {tx(
            L(
              'Inventory figures on this page are Sample data until the stock ledger (Step 4) and dashboard (Step 8) are connected. System status is live.',
              'أرقام المخزون في هذه الصفحة بيانات «عيّنة» حتى يُربط سجل الحركات (الخطوة 4) ولوحة المتابعة (الخطوة 8). حالة النظام مباشرة.',
            ),
          )}
        </AvailabilityBanner>

        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
          <KpiTile
            sample
            label={tx(L('Stock value', 'قيمة المخزون'))}
            value={formatCurrency(value, locale)}
            delta={{ direction: 'up', text: tx(L('+4.2% vs last month', '+4.2% عن الشهر الماضي')) }}
            definition={tx(
              L(
                'Σ on-hand quantity × current unit cost, all branches.',
                'مجموع الكمية المتاحة × تكلفة الوحدة الحالية، كل الفروع.',
              ),
            )}
            to="/app/insights/valuation"
          />
          <KpiTile
            sample
            tone="warning"
            label={tx(L('Below minimum', 'أقل من الحد الأدنى'))}
            value={formatNumber(3, locale)}
            unit={tx(L('items', 'أصناف'))}
            delta={{
              direction: 'down',
              text: tx(L('2 fewer than last week', 'أقل بصنفين من الأسبوع الماضي')),
              good: true,
            }}
            to="/app/inventory?view=low"
          />
          <KpiTile
            sample
            tone="success"
            label={tx(L('Last count accuracy', 'دقة آخر جرد'))}
            value={formatPercent(0.981, locale)}
            delta={{ direction: 'up', text: tx(L('+0.9 pts', '+0.9 نقطة')), good: true }}
            definition={tx(
              L(
                'Share of counted lines matching expected quantity, last completed session.',
                'نسبة البنود المعدودة المطابقة للكمية المتوقعة في آخر جلسة مكتملة.',
              ),
            )}
            to="/app/stocktaking"
          />
          <KpiTile
            sample
            label={tx(L('Movements this week', 'الحركات هذا الأسبوع'))}
            value={formatNumber(214, locale)}
            delta={{ direction: 'flat', text: tx(L('Same as last week', 'مثل الأسبوع الماضي')) }}
            to="/app/stock"
          />
        </div>

        <div className="grid gap-6 xl:grid-cols-12">
          <Card className="xl:col-span-8" aria-labelledby="trend">
            <CardHeader
              titleId="trend"
              title={tx(L('Stock movement trend', 'اتجاه حركة المخزون'))}
              description={tx(
                L(
                  'Units received vs issued, last 14 days',
                  'الوحدات الواردة مقابل المنصرفة، آخر 14 يومًا',
                ),
              )}
            />
            <CardBody>
              <Chart
                sample
                type="line"
                title={tx(L('Stock movement trend', 'اتجاه حركة المخزون'))}
                categories={SAMPLE_TREND.days}
                series={trendSeries}
                unit={tx(L('units', 'وحدة'))}
                summary={tx(
                  L(
                    'Issues are steady at 70–120 units a day; receipts arrive in batches, the largest 340 units on 30 Nov.',
                    'الصرف ثابت بين 70 و120 وحدة يوميًا؛ الوارد يصل على دفعات أكبرها 340 وحدة في 30 نوفمبر.',
                  ),
                )}
              />
            </CardBody>
          </Card>

          <Card className="xl:col-span-4" aria-labelledby="attention">
            <CardHeader
              titleId="attention"
              title={tx(L('Needs attention', 'يحتاج انتباهك'))}
              meta={<SampleTag />}
            />
            <CardBody className="pt-1">
              <ul>
                <AttentionRow
                  icon={PackageX}
                  tone="bg-danger-soft text-danger-soft-fg"
                  count={1}
                  label={tx(L('Out of stock', 'نفد من المخزون'))}
                  to="/app/inventory?view=out"
                />
                <AttentionRow
                  icon={AlertTriangle}
                  tone="bg-warning-soft text-warning-soft-fg"
                  count={3}
                  label={tx(L('Below minimum stock', 'أقل من الحد الأدنى'))}
                  to="/app/inventory?view=low"
                />
                <AttentionRow
                  icon={CalendarClock}
                  tone="bg-accent-soft text-accent-soft-fg"
                  count={12}
                  label={tx(L('Lots expiring within 30 days', 'دفعات تنتهي خلال 30 يومًا'))}
                  to="/app/insights/expiry"
                />
                <AttentionRow
                  icon={Scale}
                  tone="bg-primary-soft text-primary-soft-fg"
                  count={5}
                  label={tx(L('Count discrepancies to review', 'فروقات جرد للمراجعة'))}
                  to="/app/stocktaking/st-030/review"
                />
                {(can('stocktake.approve') || role === 'owner') && (
                  <AttentionRow
                    icon={ClipboardCheck}
                    tone="bg-surface-sunken text-text-muted"
                    count={1}
                    label={tx(L('Adjustments awaiting approval', 'تسويات بانتظار الاعتماد'))}
                    to="/app/stock/approvals"
                  />
                )}
              </ul>
            </CardBody>
          </Card>

          <Card className="xl:col-span-8" aria-labelledby="health">
            <CardHeader
              titleId="health"
              title={tx(L('Inventory health by category', 'صحة المخزون حسب الفئة'))}
              description={tx(L('Number of items in each state', 'عدد الأصناف في كل حالة'))}
            />
            <CardBody>
              <Chart
                sample
                type="bar"
                horizontal
                stacked
                height={260}
                title={tx(L('Inventory health by category', 'صحة المخزون حسب الفئة'))}
                categories={healthCats}
                series={healthSeries}
                unit={tx(L('items', 'صنف'))}
                summary={tx(
                  L(
                    'Medicines hold most low, out-of-stock and expiring items: 12 low, 3 out, 9 expiring of 172.',
                    'الأدوية تضم معظم الأصناف المنخفضة والنافدة والقريبة من الانتهاء: 12 منخفضة و3 نافدة و9 قريبة الانتهاء من 172.',
                  ),
                )}
              />
            </CardBody>
          </Card>

          <div className="space-y-6 xl:col-span-4">
            <SystemStatusCard />
            {quick.length > 0 && (
              <Card aria-labelledby="quick">
                <CardHeader titleId="quick" title={tx(L('Quick actions', 'إجراءات سريعة'))} />
                <CardBody className="grid grid-cols-2 gap-2">
                  {quick.map(({ label, icon: Icon, to }) => (
                    <Link
                      key={to}
                      to={to}
                      className="flex flex-col items-start gap-2 rounded-md border border-border p-3 text-body-sm font-medium text-text hover:border-border-strong hover:bg-surface-hover"
                    >
                      <Icon className="size-[1.125rem] text-primary" aria-hidden="true" />
                      {label}
                    </Link>
                  ))}
                </CardBody>
              </Card>
            )}
          </div>

          <Card className="xl:col-span-12" aria-labelledby="activity">
            <CardHeader
              titleId="activity"
              title={tx(L('Recent activity', 'النشاط الأخير'))}
              meta={<SampleTag />}
              actions={
                <Button asChild variant="ghost" size="sm">
                  <Link to="/app/stock">{tx(L('All movements', 'كل الحركات'))}</Link>
                </Button>
              }
            />
            <CardBody className="pt-1">
              <ol className="divide-y divide-border">
                {SAMPLE_MOVEMENTS.slice(0, 5).map((m) => (
                  <li
                    key={m.id}
                    className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5 text-body-sm"
                  >
                    <span className="w-28 shrink-0 text-caption text-text-subtle">
                      {formatDateTime(m.at, locale)}
                    </span>
                    <span className="min-w-0 flex-1 text-text">
                      <span className="font-medium">{m.user}</span>{' '}
                      {tx(
                        {
                          receipt: L('received', 'استلم'),
                          issue: L('issued', 'صرف'),
                          transfer: L('transferred', 'حوّل'),
                          adjustment: L('requested an adjustment of', 'طلب تسوية لـ'),
                          reversal: L('reversed', 'عكس'),
                        }[m.type],
                      )}{' '}
                      <span className="font-medium">{itemName(m.item)}</span>
                    </span>
                    <bdi
                      dir="ltr"
                      className={cn(
                        'tabular font-medium',
                        m.qty < 0 ? 'text-danger' : 'text-success',
                      )}
                    >
                      {m.qty > 0 ? '+' : '−'}
                      {formatNumber(Math.abs(m.qty), locale)}
                    </bdi>
                  </li>
                ))}
              </ol>
            </CardBody>
          </Card>
        </div>
      </div>
    </ShellSection>
  );
}
