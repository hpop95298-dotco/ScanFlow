import { useMemo } from 'react';
import { Link, useParams } from 'react-router';
import {
  Activity,
  ArrowLeftRight,
  Boxes,
  CalendarClock,
  ChevronRight,
  Download,
  FileDown,
  Scale,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import { rolesWith, useAccess } from '../../app/access';
import { formatCurrency, formatNumber, formatPercent } from '../../lib/format';
import { L, useLocale } from '../../lib/locale';
import { SAMPLE_ITEMS } from '../../sample/data';
import { ShellSection } from '../../shells/parts';
import { Button } from '../../ui/Button';
import { Chart, type ChartSeries } from '../../ui/charts/Chart';
import { Card, CardBody, CardHeader, KpiTile, SampleTag } from '../../ui/display';
import {
  AvailabilityBanner,
  EmptyState,
  PageHeader,
  PermissionState,
  useUnavailable,
} from '../../ui/feedback';
import { NativeSelect } from '../../ui/form';
import { NotFoundPage } from '../NotFoundPage';

type LText = ReturnType<typeof L>;

interface ReportDef {
  id: string;
  group: LText;
  icon: LucideIcon;
  title: LText;
  question: LText;
  staff?: boolean;
  step: number;
  kpis: {
    label: LText;
    value: (locale: 'en' | 'ar') => string;
    tone?: 'success' | 'warning' | 'danger';
  }[];
  chart: {
    type: 'bar' | 'line';
    horizontal?: boolean;
    stacked?: boolean;
    categories: LText[];
    series: { name: LText; data: number[]; color: string }[];
    summary: LText;
    unit?: LText;
  };
  table: { columns: LText[]; rows: (locale: 'en' | 'ar', tx: (t: LText) => string) => string[][] };
}

const STOCK = L('Stock', 'المخزون');
const COUNT = L('Counting', 'الجرد');
const ASSETS = L('Assets', 'الأصول');
const ACTIVITY = L('Activity', 'النشاط');

const REPORTS: ReportDef[] = [
  {
    id: 'valuation',
    group: STOCK,
    icon: Wallet,
    step: 8,
    title: L('Inventory valuation', 'تقييم المخزون'),
    question: L(
      'What is my stock worth, and where is the value concentrated?',
      'كم تساوي قيمة مخزوني، وأين تتركز القيمة؟',
    ),
    kpis: [
      {
        label: L('Total value', 'القيمة الإجمالية'),
        value: (l) =>
          formatCurrency(
            SAMPLE_ITEMS.reduce((s, i) => s + i.onHand * i.unitCost, 0),
            l,
          ),
      },
      {
        label: L('Items valued', 'الأصناف المقيّمة'),
        value: (l) => formatNumber(SAMPLE_ITEMS.length, l),
      },
      { label: L('Top category share', 'حصة الفئة الأكبر'), value: (l) => formatPercent(0.85, l) },
    ],
    chart: {
      type: 'bar',
      horizontal: true,
      categories: [
        L('Lab equipment', 'أجهزة معامل'),
        L('Medicines', 'أدوية'),
        L('Cleaning', 'مواد تنظيف'),
        L('Dry food', 'مواد غذائية'),
        L('Medical supplies', 'مستلزمات طبية'),
      ],
      series: [
        {
          name: L('Value', 'القيمة'),
          data: [192000, 22630, 12040, 10850, 3125],
          color: 'sf-chart-1',
        },
      ],
      summary: L(
        'Lab equipment holds most of the value; consumables are a small share.',
        'أجهزة المعامل تحمل معظم القيمة؛ المستهلكات حصة صغيرة.',
      ),
      unit: L('EGP', 'ج.م'),
    },
    table: {
      columns: [
        L('Item', 'الصنف'),
        L('On hand', 'المتاح'),
        L('Unit cost', 'تكلفة الوحدة'),
        L('Value', 'القيمة'),
      ],
      rows: (l, tx) =>
        SAMPLE_ITEMS.map((i) => [
          tx(i.name),
          formatNumber(i.onHand, l),
          formatCurrency(i.unitCost, l),
          formatCurrency(i.onHand * i.unitCost, l),
        ]),
    },
  },
  {
    id: 'movements',
    group: STOCK,
    icon: ArrowLeftRight,
    step: 8,
    staff: true,
    title: L('Stock movements', 'حركات المخزون'),
    question: L(
      'How much stock moved, by type, each week?',
      'كم تحرك من المخزون أسبوعيًا حسب النوع؟',
    ),
    kpis: [
      { label: L('Movements (4 weeks)', 'الحركات (4 أسابيع)'), value: (l) => formatNumber(862, l) },
      { label: L('Units received', 'الوحدات الواردة'), value: (l) => formatNumber(3140, l) },
      { label: L('Units issued', 'الوحدات المنصرفة'), value: (l) => formatNumber(2775, l) },
    ],
    chart: {
      type: 'bar',
      stacked: true,
      categories: [L('W46', 'أ46'), L('W47', 'أ47'), L('W48', 'أ48'), L('W49', 'أ49')],
      series: [
        { name: L('Receipts', 'استلام'), data: [820, 640, 910, 770], color: 'sf-chart-1' },
        { name: L('Issues', 'صرف'), data: [700, 690, 650, 735], color: 'sf-chart-2' },
        { name: L('Transfers', 'تحويل'), data: [120, 90, 200, 140], color: 'sf-chart-3' },
        { name: L('Adjustments', 'تسوية'), data: [12, 4, 9, 6], color: 'sf-chart-5' },
      ],
      summary: L(
        'Receipts and issues stay balanced week to week; adjustments are under 1%.',
        'الوارد والمنصرف متوازنان أسبوعيًا؛ التسويات أقل من 1%.',
      ),
      unit: L('units', 'وحدة'),
    },
    table: {
      columns: [
        L('Week', 'الأسبوع'),
        L('Receipts', 'استلام'),
        L('Issues', 'صرف'),
        L('Transfers', 'تحويل'),
      ],
      rows: (l) =>
        [
          ['W46', '820', '700', '120'],
          ['W47', '640', '690', '90'],
          ['W48', '910', '650', '200'],
          ['W49', '770', '735', '140'],
        ].map((r) => [r[0]!, ...r.slice(1).map((n) => formatNumber(Number(n), l))]),
    },
  },
  {
    id: 'variance',
    group: COUNT,
    icon: Scale,
    step: 8,
    title: L('Variance & accuracy', 'الفروقات والدقة'),
    question: L('Are our counts getting more accurate over time?', 'هل يتحسن جردنا بمرور الوقت؟'),
    kpis: [
      {
        label: L('Latest accuracy', 'أحدث دقة'),
        value: (l) => formatPercent(0.981, l),
        tone: 'success',
      },
      { label: L('Sessions (90 days)', 'الجلسات (90 يومًا)'), value: (l) => formatNumber(6, l) },
      {
        label: L('Net variance (90 days)', 'صافي الفروقات (90 يومًا)'),
        value: (l) => formatCurrency(-2550, l),
        tone: 'danger',
      },
    ],
    chart: {
      type: 'line',
      categories: [
        L('Jul', 'يوليو'),
        L('Aug', 'أغسطس'),
        L('Sep', 'سبتمبر'),
        L('Oct', 'أكتوبر'),
        L('Nov', 'نوفمبر'),
        L('Dec', 'ديسمبر'),
      ],
      series: [
        {
          name: L('Accuracy %', 'الدقة %'),
          data: [93.8, 95.1, 95.6, 97.2, 95.8, 98.1],
          color: 'sf-chart-1',
        },
      ],
      summary: L(
        'Accuracy rose from 93.8% in July to 98.1% in December.',
        'ارتفعت الدقة من 93.8% في يوليو إلى 98.1% في ديسمبر.',
      ),
      unit: '%' as unknown as LText,
    },
    table: {
      columns: [L('Session', 'الجلسة'), L('Accuracy', 'الدقة')],
      rows: (l) =>
        [
          ['Oct', 0.972],
          ['Nov', 0.958],
          ['Dec', 0.981],
        ].map(([m, a]) => [String(m), formatPercent(Number(a), l)]),
    },
  },
  {
    id: 'expiry',
    group: STOCK,
    icon: CalendarClock,
    step: 8,
    staff: true,
    title: L('Expiry', 'الصلاحية'),
    question: L(
      'Which lots expire soon, and how much value is at risk?',
      'أي الدفعات ستنتهي قريبًا، وما القيمة المعرّضة للخطر؟',
    ),
    kpis: [
      {
        label: L('Lots ≤ 30 days', 'دفعات ≤ 30 يومًا'),
        value: (l) => formatNumber(12, l),
        tone: 'warning',
      },
      {
        label: L('Value at risk', 'القيمة المعرّضة'),
        value: (l) => formatCurrency(9708, l),
        tone: 'danger',
      },
      {
        label: L('Expired, still on hand', 'منتهية وما زالت بالمخزون'),
        value: (l) => formatNumber(0, l),
        tone: 'success',
      },
    ],
    chart: {
      type: 'bar',
      categories: [
        L('≤ 7 d', '≤ 7 أيام'),
        L('8–14 d', '8–14 يومًا'),
        L('15–30 d', '15–30 يومًا'),
        L('31–60 d', '31–60 يومًا'),
        L('61–90 d', '61–90 يومًا'),
      ],
      series: [
        {
          name: L('Value at risk', 'القيمة المعرّضة'),
          data: [0, 7440, 2268, 12920, 4100],
          color: 'sf-warning-solid',
        },
      ],
      summary: L(
        'Most value at risk expires in 8–14 days (insulin pens) and 31–60 days (paracetamol).',
        'معظم القيمة المعرّضة تنتهي خلال 8–14 يومًا (أقلام الإنسولين) و31–60 يومًا (الباراسيتامول).',
      ),
      unit: L('EGP', 'ج.م'),
    },
    table: {
      columns: [L('Item', 'الصنف'), L('Nearest expiry', 'أقرب انتهاء'), L('On hand', 'المتاح')],
      rows: (l, tx) =>
        SAMPLE_ITEMS.filter((i) => i.nearestExpiry).map((i) => [
          tx(i.name),
          i.nearestExpiry!,
          formatNumber(i.onHand, l),
        ]),
    },
  },
  {
    id: 'assets',
    group: ASSETS,
    icon: Boxes,
    step: 8,
    title: L('Asset status', 'حالة الأصول'),
    question: L('Where are our assets and what state are they in?', 'أين أصولنا وما حالتها؟'),
    kpis: [
      { label: L('Assets', 'الأصول'), value: (l) => formatNumber(5, l) },
      {
        label: L('Not verified in 90 days', 'لم يُتحقق منها منذ 90 يومًا'),
        value: (l) => formatNumber(1, l),
        tone: 'warning',
      },
    ],
    chart: {
      type: 'bar',
      stacked: true,
      categories: [
        L('Lab 2', 'المعمل 2'),
        L('Main store room', 'غرفة التخزين'),
        L('Maintenance', 'الصيانة'),
      ],
      series: [
        { name: L('In use', 'قيد الاستخدام'), data: [1, 1, 0], color: 'sf-success-solid' },
        { name: L('In storage', 'في المخزن'), data: [0, 1, 0], color: 'sf-chart-5' },
        { name: L('Under repair', 'قيد الإصلاح'), data: [0, 0, 1], color: 'sf-warning-solid' },
      ],
      summary: L(
        'One centrifuge is under repair; all others are in use or stored.',
        'جهاز طرد مركزي واحد قيد الإصلاح؛ والباقي قيد الاستخدام أو في المخزن.',
      ),
      unit: L('assets', 'أصل'),
    },
    table: {
      columns: [L('Location', 'الموقع'), L('Assets', 'الأصول')],
      rows: (l) =>
        [
          ['Lab 2', 1],
          ['Main store room', 2],
          ['Maintenance', 1],
        ].map(([a, b]) => [String(a), formatNumber(Number(b), l)]),
    },
  },
  {
    id: 'activity',
    group: ACTIVITY,
    icon: Activity,
    step: 8,
    title: L('Activity analytics', 'تحليلات النشاط'),
    question: L(
      'Who is doing the work, and how is activity trending?',
      'من يقوم بالعمل، وكيف يتجه النشاط؟',
    ),
    kpis: [
      {
        label: L('Active members (30 d)', 'الأعضاء النشطون (30 يومًا)'),
        value: (l) => formatNumber(5, l),
      },
      { label: L('Actions (30 d)', 'الإجراءات (30 يومًا)'), value: (l) => formatNumber(1284, l) },
    ],
    chart: {
      type: 'bar',
      horizontal: true,
      categories: [
        L('Mona Adel', 'منى عادل'),
        L('Karim Fathy', 'كريم فتحي'),
        L('Hana Said', 'هنا سعيد'),
        L('Omar Nabil', 'عمر نبيل'),
      ],
      series: [{ name: L('Actions', 'الإجراءات'), data: [512, 388, 297, 87], color: 'sf-chart-1' }],
      summary: L(
        'Mona Adel performs about 40% of all actions.',
        'تقوم منى عادل بنحو 40% من كل الإجراءات.',
      ),
    },
    table: {
      columns: [L('Member', 'العضو'), L('Actions', 'الإجراءات')],
      rows: (l) =>
        [
          ['Mona Adel', 512],
          ['Karim Fathy', 388],
          ['Hana Said', 297],
          ['Omar Nabil', 87],
        ].map(([a, b]) => [String(a), formatNumber(Number(b), l)]),
    },
  },
];

export function InsightsPage() {
  const { tx } = useLocale();
  const { can, role } = useAccess();
  if (!can('reports.view'))
    return (
      <ShellSection>
        <PermissionState roles={rolesWith('reports.view')} />
      </ShellSection>
    );
  const visible = REPORTS.filter((r) => role !== 'staff' || r.staff);
  const groups = [STOCK, COUNT, ASSETS, ACTIVITY].filter((g) => visible.some((r) => r.group === g));
  return (
    <ShellSection>
      <div className="space-y-6">
        <PageHeader
          title={tx(L('Insights & reports', 'التحليلات والتقارير'))}
          description={tx(
            L(
              'Each report answers one question, with definitions, charts and exportable tables.',
              'كل تقرير يجيب عن سؤال واحد، مع تعريفات ومخططات وجداول قابلة للتصدير.',
            ),
          )}
          status="preview"
          actions={
            <Button size="sm" asChild>
              <Link to="/app/insights/exports">
                <FileDown className="size-4" aria-hidden="true" />
                {tx(L('Export center', 'مركز التصدير'))}
              </Link>
            </Button>
          }
        />
        <AvailabilityBanner step={8} />
        {groups.map((g) => (
          <section key={g.en} aria-labelledby={`g-${g.en}`} className="space-y-3">
            <h2 id={`g-${g.en}`} className="text-overline text-text-subtle uppercase">
              {tx(g)}
            </h2>
            <Card>
              <ul className="divide-y divide-border">
                {visible
                  .filter((r) => r.group === g)
                  .map((r) => (
                    <li key={r.id}>
                      <Link
                        to={`/app/insights/${r.id}`}
                        className="flex items-center gap-4 px-5 py-4 hover:bg-surface-hover"
                      >
                        <span className="inline-flex size-10 items-center justify-center rounded-md bg-primary-soft text-primary-soft-fg">
                          <r.icon className="size-5" aria-hidden="true" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-body font-semibold text-text">
                            {tx(r.title)}
                          </span>
                          <span className="block text-body-sm text-text-muted">
                            {tx(r.question)}
                          </span>
                        </span>
                        <ChevronRight
                          className="flip-rtl size-4 text-text-subtle"
                          aria-hidden="true"
                        />
                      </Link>
                    </li>
                  ))}
              </ul>
            </Card>
          </section>
        ))}
        {role === 'staff' && (
          <p className="text-caption text-text-muted">
            {tx(
              L(
                'Warehouse Staff see operational reports only.',
                'يرى موظفو المخزن التقارير التشغيلية فقط.',
              ),
            )}
          </p>
        )}
      </div>
    </ShellSection>
  );
}

export function ReportPage() {
  const { report } = useParams();
  const { tx, locale } = useLocale();
  const { can, role } = useAccess();
  const unavailable = useUnavailable();
  const def = REPORTS.find((r) => r.id === report);
  const series: ChartSeries[] = useMemo(
    () =>
      def ? def.chart.series.map((s) => ({ name: tx(s.name), data: s.data, color: s.color })) : [],
    [def, tx],
  );
  const categories = useMemo(() => (def ? def.chart.categories.map((c) => tx(c)) : []), [def, tx]);
  if (!def) return <NotFoundPage home="/app/insights" />;
  if (!can('reports.view') || (role === 'staff' && !def.staff))
    return (
      <ShellSection>
        <PermissionState roles={rolesWith('reports.full')} />
      </ShellSection>
    );
  const rows = def.table.rows(locale, tx);
  return (
    <ShellSection>
      <div className="space-y-5">
        <PageHeader
          breadcrumbs={[
            { label: tx(L('Insights', 'التحليلات')), to: '/app/insights' },
            { label: tx(def.title) },
          ]}
          title={tx(def.title)}
          description={tx(def.question)}
          status="preview"
          actions={
            <>
              <Button size="sm" icon={Download} disabledReason={unavailable(def.step)}>
                CSV
              </Button>
              <Button size="sm" icon={Download} disabledReason={unavailable(def.step)}>
                PDF
              </Button>
            </>
          }
        />
        <AvailabilityBanner step={def.step} />
        <Card className="flex flex-wrap items-end gap-3 p-4">
          <label className="space-y-1">
            <span className="block text-caption text-text-muted">{tx(L('Period', 'الفترة'))}</span>
            <NativeSelect size="sm" defaultValue="90" className="w-40">
              <option value="30">{tx(L('Last 30 days', 'آخر 30 يومًا'))}</option>
              <option value="90">{tx(L('Last 90 days', 'آخر 90 يومًا'))}</option>
              <option value="365">{tx(L('Last 12 months', 'آخر 12 شهرًا'))}</option>
            </NativeSelect>
          </label>
          <label className="space-y-1">
            <span className="block text-caption text-text-muted">{tx(L('Branch', 'الفرع'))}</span>
            <NativeSelect size="sm" defaultValue="all" className="w-48">
              <option value="all">{tx(L('All branches', 'كل الفروع'))}</option>
            </NativeSelect>
          </label>
          <SampleTag className="ms-auto" />
        </Card>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {def.kpis.map((k) => (
            <KpiTile
              key={k.label.en}
              sample
              label={tx(k.label)}
              value={k.value(locale)}
              tone={k.tone}
            />
          ))}
        </div>
        <Card>
          <CardHeader title={tx(def.question)} />
          <CardBody>
            <Chart
              sample
              type={def.chart.type}
              horizontal={def.chart.horizontal}
              stacked={def.chart.stacked}
              height={280}
              title={tx(def.title)}
              categories={categories}
              series={series}
              summary={tx(def.chart.summary)}
              unit={
                typeof def.chart.unit === 'string'
                  ? def.chart.unit
                  : def.chart.unit
                    ? tx(def.chart.unit)
                    : undefined
              }
            />
          </CardBody>
        </Card>
        <Card>
          <CardHeader title={tx(L('Detail', 'التفاصيل'))} />
          <div className="overflow-x-auto">
            <table className="w-full text-body-sm">
              <caption className="sr-only">{tx(def.title)}</caption>
              <thead className="bg-surface-sunken">
                <tr>
                  {def.table.columns.map((c, i) => (
                    <th
                      key={c.en}
                      scope="col"
                      className={`h-9 px-3 text-caption font-medium text-text-muted first:ps-5 last:pe-5 ${i === 0 ? 'text-start' : 'text-end'}`}
                    >
                      {tx(c)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r, ri) => (
                  <tr key={ri} className="border-t border-border">
                    {r.map((cell, ci) =>
                      ci === 0 ? (
                        <th
                          key={ci}
                          scope="row"
                          className="h-11 px-3 ps-5 text-start font-normal text-text"
                        >
                          {cell}
                        </th>
                      ) : (
                        <td key={ci} className="tabular h-11 px-3 text-end text-text last:pe-5">
                          {cell}
                        </td>
                      ),
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </ShellSection>
  );
}

export function ExportsPage() {
  const { tx } = useLocale();
  return (
    <ShellSection>
      <div className="space-y-5">
        <PageHeader
          breadcrumbs={[
            { label: tx(L('Insights', 'التحليلات')), to: '/app/insights' },
            { label: tx(L('Export center', 'مركز التصدير')) },
          ]}
          title={tx(L('Export center', 'مركز التصدير'))}
          description={tx(
            L(
              'Exports you requested, with status and download links. Files expire after 7 days.',
              'عمليات التصدير التي طلبتها مع حالتها وروابط التنزيل. تنتهي صلاحية الملفات بعد 7 أيام.',
            ),
          )}
          status="preview"
        />
        <AvailabilityBanner step={8} />
        <Card>
          <EmptyState
            icon={FileDown}
            title={tx(L('No exports yet', 'لا توجد عمليات تصدير بعد'))}
            body={tx(
              L(
                'Exports run as background jobs from Step 8. Requested exports appear here with their status.',
                'تعمل عمليات التصدير كمهام خلفية بدءًا من الخطوة 8. تظهر هنا مع حالتها.',
              ),
            )}
          />
        </Card>
      </div>
    </ShellSection>
  );
}
