import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';
import {
  CalendarClock,
  Check,
  ClipboardCheck,
  EyeOff,
  History,
  MapPin,
  Plus,
  RotateCcw,
  ScanLine,
  Search,
  Users,
} from 'lucide-react';
import { rolesWith, useAccess } from '../../app/access';
import { cn } from '../../lib/cn';
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  formatNumber,
  formatPercent,
} from '../../lib/format';
import { L, useLocale } from '../../lib/locale';
import {
  SAMPLE_BRANCHES,
  SAMPLE_ITEMS,
  SAMPLE_MEMBERS,
  SAMPLE_SESSIONS,
  SAMPLE_SESSION_HISTORY,
  SAMPLE_VARIANCES,
} from '../../sample/data';
import { FocusShell } from '../../shells/OtherShells';
import { ShellSection } from '../../shells/parts';
import { Button } from '../../ui/Button';
import { Chart } from '../../ui/charts/Chart';
import { DataTable, type Column } from '../../ui/DataTable';
import {
  Avatar,
  Badge,
  Card,
  CardBody,
  CardHeader,
  DescriptionList,
  KpiTile,
  Ltr,
  ProgressBar,
  SampleTag,
} from '../../ui/display';
import {
  AvailabilityBanner,
  EmptyState,
  NotConnectedNotice,
  Notice,
  PageHeader,
  PermissionState,
  useUnavailable,
} from '../../ui/feedback';
import {
  Checkbox,
  Field,
  NativeSelect,
  QuantityStepper,
  SegmentedControl,
  Switch,
  TextInput,
} from '../../ui/form';
import { Stepper } from '../../ui/misc';
import { itemById } from './common';
import { NotFoundPage } from '../NotFoundPage';

type Session = (typeof SAMPLE_SESSIONS)[number];
const STAGES = [
  L('Draft', 'مسودة'),
  L('Counting', 'العدّ'),
  L('Review', 'المراجعة'),
  L('Reconciled', 'مُسوّى'),
];
const stageIndex = (s: Session['status']) => ({ scheduled: 0, counting: 1, review: 2 })[s];

function SessionStatus({ status }: { status: Session['status'] }) {
  const { tx } = useLocale();
  const meta = {
    counting: { tone: 'primary' as const, label: L('Counting', 'جارٍ العدّ') },
    review: { tone: 'warning' as const, label: L('In review', 'قيد المراجعة') },
    scheduled: { tone: 'neutral' as const, label: L('Scheduled', 'مجدولة') },
  }[status];
  return (
    <Badge tone={meta.tone} dot>
      {tx(meta.label)}
    </Badge>
  );
}

/* ───────────────────────── Sessions ───────────────────────── */

export function StocktakingPage() {
  const { tx, locale } = useLocale();
  const { can } = useAccess();
  if (!can('stocktake.count') && !can('reports.view'))
    return (
      <ShellSection>
        <PermissionState roles={rolesWith('stocktake.count')} />
      </ShellSection>
    );
  return (
    <ShellSection>
      <div className="space-y-6">
        <PageHeader
          title={tx(L('Stocktaking', 'الجرد'))}
          description={tx(
            L(
              'Plan counts, run them on phones, review differences and reconcile the ledger.',
              'خطّط للجرد، ونفّذه على الهواتف، وراجع الفروقات، وسوِّ السجل.',
            ),
          )}
          status="preview"
          actions={
            can('stocktake.create') && (
              <Button variant="primary" size="sm" asChild>
                <Link to="/app/stocktaking/new">
                  <Plus className="size-4" aria-hidden="true" />
                  {tx(L('New session', 'جلسة جديدة'))}
                </Link>
              </Button>
            )
          }
        />
        <AvailabilityBanner step={7} />

        <section aria-labelledby="active" className="space-y-3">
          <div className="flex items-center gap-2">
            <h2 id="active" className="text-h2 text-text">
              {tx(L('Active and upcoming', 'الجلسات النشطة والقادمة'))}
            </h2>
            <SampleTag />
          </div>
          <div className="grid gap-4 lg:grid-cols-3">
            {SAMPLE_SESSIONS.map((s) => (
              <Link
                key={s.id}
                to={`/app/stocktaking/${s.id}`}
                className="group block rounded-lg border border-border bg-surface p-5 shadow-xs hover:border-border-strong"
              >
                <div className="flex items-start justify-between gap-3">
                  <SessionStatus status={s.status} />
                  {s.blind && (
                    <span className="inline-flex items-center gap-1 text-caption text-text-muted">
                      <EyeOff className="size-3.5" aria-hidden="true" />
                      {tx(L('Blind', 'أعمى'))}
                    </span>
                  )}
                </div>
                <h3 className="mt-3 text-h3 text-text group-hover:underline">{tx(s.name)}</h3>
                <p className="mt-1 flex items-center gap-1.5 text-caption text-text-muted">
                  <CalendarClock className="size-3.5" aria-hidden="true" />
                  {formatDateTime(s.start, locale)}
                </p>
                <ProgressBar
                  className="mt-4"
                  value={s.progress}
                  label={tx(L('Locations counted', 'المواقع المعدودة'))}
                  showValue={`${s.locations[0]}/${s.locations[1]}`}
                  tone={s.status === 'review' ? 'warning' : 'primary'}
                />
                <div className="mt-4 flex items-center justify-between">
                  <div className="flex -space-x-2 rtl:space-x-reverse">
                    {s.counters.slice(0, 4).map((c) => (
                      <Avatar key={c} name={c} size="sm" className="ring-2 ring-surface" />
                    ))}
                  </div>
                  {s.variances > 0 && (
                    <span className="text-caption text-warning">
                      {formatNumber(s.variances, locale)} {tx(L('variances', 'فروقات'))}
                    </span>
                  )}
                </div>
              </Link>
            ))}
          </div>
        </section>

        <Card aria-labelledby="history">
          <CardHeader
            titleId="history"
            title={tx(L('Completed sessions', 'الجلسات المكتملة'))}
            meta={<SampleTag />}
          />
          <DataTable
            caption={tx(L('Completed sessions', 'الجلسات المكتملة'))}
            data={SAMPLE_SESSION_HISTORY}
            getRowId={(r) => r.id}
            columns={[
              {
                id: 'name',
                header: tx(L('Session', 'الجلسة')),
                sortValue: (r) => tx(r.name),
                cell: (r) => <span className="font-medium">{tx(r.name)}</span>,
              },
              {
                id: 'items',
                header: tx(L('Items', 'الأصناف')),
                align: 'end',
                sortValue: (r) => r.items,
                cell: (r) => formatNumber(r.items, locale),
              },
              {
                id: 'accuracy',
                header: tx(L('Accuracy', 'الدقة')),
                align: 'end',
                sortValue: (r) => r.accuracy,
                cell: (r) => (
                  <span className={r.accuracy >= 0.97 ? 'text-success' : 'text-warning'}>
                    {formatPercent(r.accuracy, locale)}
                  </span>
                ),
              },
              {
                id: 'variance',
                header: tx(L('Net variance', 'صافي الفرق')),
                align: 'end',
                sortValue: (r) => r.variance,
                cell: (r) => <bdi dir="ltr">{formatCurrency(r.variance, locale)}</bdi>,
                minWidth: 'md',
              },
              {
                id: 'completed',
                header: tx(L('Completed', 'اكتملت')),
                sortValue: (r) => r.completed,
                cell: (r) => formatDate(r.completed, locale),
                minWidth: 'md',
              },
              {
                id: 'by',
                header: tx(L('Approved by', 'اعتمدها')),
                cell: (r) => r.by,
                minWidth: 'lg',
              },
            ]}
            mobileCard={(r) => (
              <div className="flex items-center justify-between gap-2 text-body-sm">
                <span className="font-medium">{tx(r.name)}</span>
                <span className="tabular">{formatPercent(r.accuracy, locale)}</span>
              </div>
            )}
          />
        </Card>
      </div>
    </ShellSection>
  );
}

/* ───────────────────────── New session ───────────────────────── */

export function NewSessionPage() {
  const { tx, locale } = useLocale();
  const { can } = useAccess();
  const [name, setName] = useState('');
  const [branch, setBranch] = useState('br-1');
  const [zones, setZones] = useState<string[]>(['A']);
  const [blind, setBlind] = useState(true);
  const [counters, setCounters] = useState<string[]>(['Karim Fathy']);
  const [start, setStart] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  if (!can('stocktake.create'))
    return (
      <ShellSection>
        <PermissionState roles={rolesWith('stocktake.create')} />
      </ShellSection>
    );
  const zoneOptions = [
    {
      id: 'A',
      label: L('Zone A — Medicines (120 items)', 'المنطقة أ — أدوية (120 صنفًا)'),
      items: 120,
    },
    {
      id: 'B',
      label: L('Zone B — Supplies (66 items)', 'المنطقة ب — مستلزمات (66 صنفًا)'),
      items: 66,
    },
    { id: 'C', label: L('Front counter (54 items)', 'الكاونتر الأمامي (54 صنفًا)'), items: 54 },
  ];
  const estimated = zoneOptions
    .filter((z) => zones.includes(z.id))
    .reduce((s, z) => s + z.items, 0);
  const validate = () => {
    const e: Record<string, string> = {};
    if (name.trim().length < 3)
      e.name = tx(
        L('Enter a session name (at least 3 characters).', 'أدخل اسمًا للجلسة (3 أحرف على الأقل).'),
      );
    if (zones.length === 0)
      e.zones = tx(L('Choose at least one location.', 'اختر موقعًا واحدًا على الأقل.'));
    if (counters.length === 0)
      e.counters = tx(L('Assign at least one counter.', 'عيّن عادًّا واحدًا على الأقل.'));
    if (start && new Date(start) < new Date())
      e.start = tx(L('Start time must be in the future.', 'يجب أن يكون وقت البدء في المستقبل.'));
    setErrors(e);
    setSubmitted(Object.keys(e).length === 0);
  };
  return (
    <ShellSection>
      <div className="space-y-5">
        <PageHeader
          breadcrumbs={[
            { label: tx(L('Stocktaking', 'الجرد')), to: '/app/stocktaking' },
            { label: tx(L('New session', 'جلسة جديدة')) },
          ]}
          title={tx(L('New stocktaking session', 'جلسة جرد جديدة'))}
          status="preview"
        />
        <AvailabilityBanner step={7} />
        <div className="grid gap-6 xl:grid-cols-12">
          <div className="space-y-6 xl:col-span-8">
            <Card>
              <CardHeader title={tx(L('Scope', 'النطاق'))} />
              <CardBody className="space-y-4">
                <Field label={tx(L('Session name', 'اسم الجلسة'))} required error={errors.name}>
                  <TextInput
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={tx(
                      L('e.g. January cycle count — Zone A', 'مثال: جرد دوري يناير — المنطقة أ'),
                    )}
                  />
                </Field>
                <Field label={tx(L('Branch', 'الفرع'))} required>
                  <NativeSelect value={branch} onChange={(e) => setBranch(e.target.value)}>
                    {SAMPLE_BRANCHES.map((b) => (
                      <option key={b.id} value={b.id}>
                        {tx(b.name)}
                      </option>
                    ))}
                  </NativeSelect>
                </Field>
                <fieldset className="space-y-2.5">
                  <legend className="mb-1.5 text-body-sm font-medium text-text">
                    {tx(L('Locations to count', 'المواقع المطلوب جردها'))}
                  </legend>
                  {zoneOptions.map((z) => (
                    <Checkbox
                      key={z.id}
                      checked={zones.includes(z.id)}
                      onCheckedChange={(c) =>
                        setZones((s) => (c ? [...s, z.id] : s.filter((x) => x !== z.id)))
                      }
                      label={tx(z.label)}
                    />
                  ))}
                  {errors.zones && <p className="text-caption text-danger">{errors.zones}</p>}
                </fieldset>
              </CardBody>
            </Card>
            <Card>
              <CardHeader title={tx(L('Method', 'الطريقة'))} />
              <CardBody>
                <Switch
                  checked={blind}
                  onCheckedChange={setBlind}
                  label={tx(L('Blind counting', 'العدّ الأعمى'))}
                  description={tx(
                    L(
                      'Counters never see expected quantities, which removes confirmation bias. Recommended.',
                      'لا يرى العادّون الكميات المتوقعة، مما يزيل تحيّز التأكيد. موصى به.',
                    ),
                  )}
                />
              </CardBody>
            </Card>
            <Card>
              <CardHeader title={tx(L('Team & schedule', 'الفريق والموعد'))} />
              <CardBody className="space-y-4">
                <fieldset className="space-y-2.5">
                  <legend className="mb-1.5 text-body-sm font-medium text-text">
                    {tx(L('Counters', 'العادّون'))}
                  </legend>
                  {SAMPLE_MEMBERS.filter((m) => m.status === 'active' && m.role !== 'viewer').map(
                    (m) => (
                      <Checkbox
                        key={m.email}
                        checked={counters.includes(m.name)}
                        onCheckedChange={(c) =>
                          setCounters((s) => (c ? [...s, m.name] : s.filter((x) => x !== m.name)))
                        }
                        label={m.name}
                      />
                    ),
                  )}
                  {errors.counters && <p className="text-caption text-danger">{errors.counters}</p>}
                </fieldset>
                <Field
                  label={tx(L('Start', 'البدء'))}
                  hint={tx(
                    L(
                      'Leave empty to start manually. Expected quantities are snapshotted at the start.',
                      'اتركه فارغًا للبدء يدويًا. تُلتقط الكميات المتوقعة لحظة البدء.',
                    ),
                  )}
                  error={errors.start}
                >
                  <TextInput
                    type="datetime-local"
                    value={start}
                    onChange={(e) => setStart(e.target.value)}
                    className="sm:w-64"
                  />
                </Field>
              </CardBody>
            </Card>
          </div>
          <aside className="xl:col-span-4">
            <Card className="xl:sticky xl:top-[calc(var(--sf-header)+1.5rem)]">
              <CardHeader title={tx(L('Session summary', 'ملخص الجلسة'))} />
              <CardBody className="space-y-4">
                <DescriptionList
                  items={[
                    {
                      label: tx(L('Locations', 'المواقع')),
                      value: formatNumber(zones.length, locale),
                    },
                    {
                      label: tx(L('Estimated items', 'الأصناف التقديرية')),
                      value: formatNumber(estimated, locale),
                    },
                    {
                      label: tx(L('Counters', 'العادّون')),
                      value: formatNumber(counters.length, locale),
                    },
                    {
                      label: tx(L('Mode', 'الوضع')),
                      value: blind ? tx(L('Blind', 'أعمى')) : tx(L('Visible', 'مرئي')),
                    },
                  ]}
                />
                {submitted && <NotConnectedNotice step={7} />}
                <Button
                  variant="primary"
                  className="w-full"
                  icon={ClipboardCheck}
                  onClick={validate}
                >
                  {tx(L('Create session', 'إنشاء الجلسة'))}
                </Button>
              </CardBody>
            </Card>
          </aside>
        </div>
      </div>
    </ShellSection>
  );
}

/* ───────────────────────── Session overview ───────────────────────── */

function useSession() {
  const { sessionId } = useParams();
  return SAMPLE_SESSIONS.find((s) => s.id === sessionId);
}

export function SessionPage() {
  const { tx, locale } = useLocale();
  const { can } = useAccess();
  const unavailable = useUnavailable();
  const session = useSession();
  if (!session) return <NotFoundPage home="/app/stocktaking" />;
  const locations = [
    { name: L('Shelf A1', 'الرف أ1'), done: 48, total: 48, counter: 'Mona Adel' },
    { name: L('Shelf A2', 'الرف أ2'), done: 41, total: 41, counter: 'Karim Fathy' },
    {
      name: L('Cold chain fridge', 'ثلاجة السلسلة الباردة'),
      done: 12,
      total: 31,
      counter: 'Hana Said',
    },
    { name: L('Shelf A3', 'الرف أ3'), done: 0, total: 22, counter: '—' },
  ];
  return (
    <ShellSection>
      <div className="space-y-5">
        <PageHeader
          breadcrumbs={[
            { label: tx(L('Stocktaking', 'الجرد')), to: '/app/stocktaking' },
            { label: tx(session.name) },
          ]}
          title={tx(session.name)}
          status="preview"
          meta={<SessionStatus status={session.status} />}
          actions={
            <>
              {can('stocktake.count') && session.status === 'counting' && (
                <Button size="sm" asChild>
                  <Link to={`/app/stocktaking/${session.id}/count`}>
                    <ScanLine className="size-4" aria-hidden="true" />
                    {tx(L('Count now', 'ابدأ العدّ'))}
                  </Link>
                </Button>
              )}
              {can('stocktake.create') && session.status === 'counting' && (
                <Button size="sm" variant="primary" disabledReason={unavailable(7)}>
                  {tx(L('Close counting', 'إغلاق العدّ'))}
                </Button>
              )}
              {session.status === 'review' && (
                <Button size="sm" variant="primary" asChild>
                  <Link to={`/app/stocktaking/${session.id}/review`}>
                    {tx(L('Review discrepancies', 'مراجعة الفروقات'))}
                  </Link>
                </Button>
              )}
            </>
          }
        />
        <AvailabilityBanner step={7} />
        <Card className="p-5">
          <Stepper steps={STAGES.map((s) => tx(s))} current={stageIndex(session.status)} />
        </Card>
        <div className="grid gap-6 xl:grid-cols-12">
          <Card className="xl:col-span-8">
            <CardHeader
              title={tx(L('Progress by location', 'التقدم حسب الموقع'))}
              meta={<SampleTag />}
            />
            <CardBody>
              <ul className="divide-y divide-border">
                {locations.map((l) => (
                  <li
                    key={l.name.en}
                    className="grid items-center gap-2 py-3 sm:grid-cols-[1fr_12rem_8rem]"
                  >
                    <span className="flex items-center gap-2 text-body-sm font-medium text-text">
                      <MapPin className="size-4 text-text-subtle" aria-hidden="true" />
                      {tx(l.name)}
                    </span>
                    <ProgressBar
                      value={l.done}
                      max={l.total}
                      label={tx(l.name)}
                      showValue={`${l.done}/${l.total}`}
                      tone={l.done === l.total ? 'success' : 'primary'}
                    />
                    <span className="text-caption text-text-muted sm:text-end">{l.counter}</span>
                  </li>
                ))}
              </ul>
            </CardBody>
          </Card>
          <div className="space-y-6 xl:col-span-4">
            <Card>
              <CardHeader title={tx(L('Details', 'التفاصيل'))} />
              <CardBody>
                <DescriptionList
                  items={[
                    {
                      label: tx(L('Started', 'بدأت')),
                      value: formatDateTime(session.start, locale),
                    },
                    {
                      label: tx(L('Mode', 'الوضع')),
                      value: session.blind ? tx(L('Blind', 'أعمى')) : tx(L('Visible', 'مرئي')),
                    },
                    {
                      label: tx(L('Counters', 'العادّون')),
                      value: formatNumber(session.counters.length, locale),
                    },
                  ]}
                />
              </CardBody>
            </Card>
            <Notice
              tone="info"
              icon={History}
              title={tx(L('Movements during the count', 'حركات أثناء الجرد'))}
            >
              {tx(
                L(
                  '3 movements were posted in counted locations since the snapshot. Reconciliation accounts for them automatically.',
                  'رُحّلت 3 حركات في مواقع معدودة منذ اللقطة. تحتسبها التسوية تلقائيًا.',
                ),
              )}
            </Notice>
          </div>
        </div>
      </div>
    </ShellSection>
  );
}

/* ───────────────────────── Count (focus shell, mobile-first) ───────────────────────── */

export function CountPage() {
  const { tx, locale } = useLocale();
  const { can } = useAccess();
  const session = useSession();
  const [query, setQuery] = useState('');
  const [current, setCurrent] = useState<string | null>(null);
  const [qty, setQty] = useState(0);
  const [counted, setCounted] = useState<{ id: string; qty: number }[]>([]);
  const [announce, setAnnounce] = useState('');
  const toCount = useMemo(
    () => SAMPLE_ITEMS.filter((i) => i.tracking !== 'serial').slice(0, 6),
    [],
  );
  const title = session ? tx(session.name) : tx(L('Count', 'العدّ'));
  if (!session) {
    return (
      <FocusShell title={title} exitTo="/app/stocktaking">
        <NotFoundPage home="/app/stocktaking" />
      </FocusShell>
    );
  }
  if (!can('stocktake.count')) {
    return (
      <FocusShell title={title} exitTo="/app/stocktaking">
        <PermissionState roles={rolesWith('stocktake.count')} />
      </FocusShell>
    );
  }
  const item = toCount.find((i) => i.id === current);
  const pick = (value: string) => {
    const v = value.trim().toLowerCase();
    const found = toCount.find(
      (i) =>
        i.barcode === v ||
        i.sku.toLowerCase() === v ||
        i.name.en.toLowerCase().includes(v) ||
        i.name.ar.includes(value.trim()),
    );
    if (found) {
      setCurrent(found.id);
      setQty(counted.find((c) => c.id === found.id)?.qty ?? 0);
      setQuery('');
    } else setAnnounce(tx(L('Not found in this location’s list', 'غير موجود في قائمة هذا الموقع')));
  };
  return (
    <FocusShell
      title={title}
      exitTo={`/app/stocktaking/${session.id}`}
      exitLabel={tx(L('Exit counting', 'الخروج من العدّ'))}
      aside={
        <Badge tone="primary">
          {formatNumber(counted.length, locale)}/{formatNumber(toCount.length, locale)}
        </Badge>
      }
    >
      <div className="mx-auto w-full max-w-[30rem] space-y-4 p-4">
        <AvailabilityBanner step={7}>
          {tx(
            L(
              'Counts are kept on this device only until Step 7 connects the count API.',
              'تُحفظ الأعداد على هذا الجهاز فقط حتى تربط الخطوة 7 واجهة الجرد.',
            ),
          )}
        </AvailabilityBanner>
        <div className="flex items-center justify-between">
          <p className="flex items-center gap-2 text-body-sm font-medium text-text">
            <MapPin className="size-4 text-primary" aria-hidden="true" />
            {tx(L('Cold chain fridge', 'ثلاجة السلسلة الباردة'))}
          </p>
          {session.blind && <Badge icon={EyeOff}>{tx(L('Blind count', 'عدّ أعمى'))}</Badge>}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            pick(query);
          }}
          className="flex gap-2"
        >
          <TextInput
            size="lg"
            startIcon={Search}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label={tx(L('Scan or search an item', 'امسح أو ابحث عن صنف'))}
            placeholder={tx(L('Scan or search', 'امسح أو ابحث'))}
            autoComplete="off"
          />
          <Button
            type="submit"
            size="lg"
            variant="primary"
            icon={ScanLine}
            aria-label={tx(L('Find', 'بحث'))}
          />
        </form>
        <p className="sr-only" aria-live="polite">
          {announce}
        </p>

        {item ? (
          <Card className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-h2 text-text">{tx(item.name)}</p>
                <p className="text-caption text-text-muted">
                  <Ltr mono>{item.sku}</Ltr> · {tx(item.unit)}
                </p>
              </div>
              <SampleTag />
            </div>
            <p className="mt-4 text-body-sm text-text-muted">
              {tx(L('How many do you see?', 'كم تَعُدّ؟'))}
            </p>
            <div className="mt-2">
              <QuantityStepper
                value={qty}
                onChange={setQty}
                label={`${tx(L('Counted quantity of', 'الكمية المعدودة من'))} ${tx(item.name)}`}
                unit={tx(item.unit)}
              />
            </div>
            <div className="mt-5 flex gap-2">
              <Button className="flex-1" size="lg" onClick={() => setCurrent(null)}>
                {tx(L('Skip', 'تخطٍّ'))}
              </Button>
              <Button
                className="flex-1"
                size="lg"
                variant="primary"
                icon={Check}
                disabled={!(qty >= 0) || Number.isNaN(qty)}
                onClick={() => {
                  setCounted((c) => [...c.filter((x) => x.id !== item.id), { id: item.id, qty }]);
                  setAnnounce(
                    `${tx(L('Counted', 'تم عدّ'))} ${formatNumber(qty, locale)} ${tx(item.unit)} — ${tx(item.name)}`,
                  );
                  setCurrent(null);
                }}
              >
                {tx(L('Save count', 'حفظ العدد'))}
              </Button>
            </div>
          </Card>
        ) : (
          <Card>
            <ul className="divide-y divide-border">
              {toCount.map((i) => {
                const done = counted.find((c) => c.id === i.id);
                return (
                  <li key={i.id}>
                    <button
                      type="button"
                      onClick={() => pick(i.sku)}
                      className="flex min-h-14 w-full items-center gap-3 px-4 text-start hover:bg-surface-hover"
                    >
                      <span
                        className={cn(
                          'inline-flex size-6 items-center justify-center rounded-full border',
                          done
                            ? 'border-success bg-success-solid text-on-primary'
                            : 'border-border-strong',
                        )}
                      >
                        {done && <Check className="size-3.5" aria-hidden="true" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-body-sm font-medium text-text">
                          {tx(i.name)}
                        </span>
                        <Ltr mono className="text-caption text-text-subtle">
                          {i.sku}
                        </Ltr>
                      </span>
                      {done && (
                        <span className="tabular text-body-sm font-medium text-text">
                          {formatNumber(done.qty, locale)}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </Card>
        )}
        <Button
          variant="primary"
          size="lg"
          className="w-full"
          disabled={counted.length === 0}
          onClick={() =>
            setAnnounce(
              tx(
                L(
                  'Location submitted on this device. It will sync when Step 7 is connected.',
                  'أُرسل الموقع على هذا الجهاز. سيُزامن عند ربط الخطوة 7.',
                ),
              ),
            )
          }
        >
          {tx(L('Submit location', 'إرسال الموقع'))}
        </Button>
        {announce && <Notice tone="neutral">{announce}</Notice>}
      </div>
    </FocusShell>
  );
}

/* ───────────────────────── Review ───────────────────────── */

type Variance = (typeof SAMPLE_VARIANCES)[number];

export function ReviewPage() {
  const { tx, locale } = useLocale();
  const { can } = useAccess();
  const unavailable = useUnavailable();
  const session = useSession();
  const [filter, setFilter] = useState<'all' | 'over' | 'under'>('all');
  if (!session) return <NotFoundPage home="/app/stocktaking" />;
  if (!can('stocktake.create'))
    return (
      <ShellSection>
        <PermissionState roles={rolesWith('stocktake.create')} />
      </ShellSection>
    );
  const rows = SAMPLE_VARIANCES.map((v) => ({
    ...v,
    diff: v.counted - v.expected,
    value: (v.counted - v.expected) * itemById(v.item)!.unitCost,
  }))
    .filter((v) => filter === 'all' || (filter === 'over' ? v.diff > 0 : v.diff < 0))
    .sort((a, b) => Math.abs(b.value) - Math.abs(a.value));
  const columns: Column<Variance & { diff: number; value: number }>[] = [
    {
      id: 'item',
      header: tx(L('Item', 'الصنف')),
      sortValue: (v) => tx(itemById(v.item)!.name),
      cell: (v) => <span className="font-medium">{tx(itemById(v.item)!.name)}</span>,
    },
    {
      id: 'loc',
      header: tx(L('Location', 'الموقع')),
      cell: (v) => <span className="text-text-muted">{tx(v.location)}</span>,
      minWidth: 'lg',
    },
    {
      id: 'expected',
      header: tx(L('Expected', 'المتوقع')),
      align: 'end',
      sortValue: (v) => v.expected,
      cell: (v) => formatNumber(v.expected, locale),
    },
    {
      id: 'counted',
      header: tx(L('Counted', 'المعدود')),
      align: 'end',
      sortValue: (v) => v.counted,
      cell: (v) => formatNumber(v.counted, locale),
    },
    {
      id: 'diff',
      header: tx(L('Difference', 'الفرق')),
      align: 'end',
      sortValue: (v) => v.diff,
      cell: (v) => (
        <bdi dir="ltr" className={cn('font-medium', v.diff < 0 ? 'text-danger' : 'text-warning')}>
          {v.diff > 0 ? '+' : '−'}
          {Math.abs(v.diff)}
        </bdi>
      ),
    },
    {
      id: 'value',
      header: tx(L('Value impact', 'الأثر المالي')),
      align: 'end',
      sortValue: (v) => Math.abs(v.value),
      cell: (v) => <bdi dir="ltr">{formatCurrency(v.value, locale)}</bdi>,
      minWidth: 'md',
    },
    {
      id: 'moved',
      header: tx(L('Moved during count', 'تحرك أثناء الجرد')),
      align: 'end',
      cell: (v) => (v.movedDuring ? <Badge tone="accent">{v.movedDuring}</Badge> : '—'),
      minWidth: 'xl',
    },
    {
      id: 'actions',
      header: '',
      align: 'end',
      cell: () => (
        <span className="inline-flex gap-1">
          <Button size="sm" variant="ghost" icon={RotateCcw} disabledReason={unavailable(7)}>
            {tx(L('Recount', 'إعادة العدّ'))}
          </Button>
          <Button size="sm" variant="ghost" icon={Check} disabledReason={unavailable(7)}>
            {tx(L('Accept', 'قبول'))}
          </Button>
        </span>
      ),
    },
  ];
  const cats = [
    L('Medicines', 'أدوية'),
    L('Medical supplies', 'مستلزمات طبية'),
    L('Cleaning', 'مواد تنظيف'),
  ].map((c) => tx(c));
  return (
    <ShellSection>
      <div className="space-y-5">
        <PageHeader
          breadcrumbs={[
            { label: tx(L('Stocktaking', 'الجرد')), to: '/app/stocktaking' },
            { label: tx(session.name), to: `/app/stocktaking/${session.id}` },
            { label: tx(L('Review', 'المراجعة')) },
          ]}
          title={tx(L('Review discrepancies', 'مراجعة الفروقات'))}
          description={tx(
            L(
              'Sorted by value impact. Recounts go to a different counter.',
              'مرتبة حسب الأثر المالي. تُسند إعادة العدّ إلى عادٍّ مختلف.',
            ),
          )}
          status="preview"
          actions={
            <Button variant="primary" size="sm" asChild>
              <Link to={`/app/stocktaking/${session.id}/reconcile`}>
                {tx(L('Continue to reconciliation', 'المتابعة إلى التسوية'))}
              </Link>
            </Button>
          }
        />
        <AvailabilityBanner step={7} />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <KpiTile
            sample
            label={tx(L('Lines counted', 'البنود المعدودة'))}
            value={formatNumber(112, locale)}
          />
          <KpiTile
            sample
            label={tx(L('Matching', 'مطابقة'))}
            value={formatPercent(107 / 112, locale)}
            tone="success"
          />
          <KpiTile
            sample
            label={tx(L('Variances', 'الفروقات'))}
            value={formatNumber(5, locale)}
            tone="warning"
          />
          <KpiTile
            sample
            label={tx(L('Net value impact', 'صافي الأثر المالي'))}
            value={formatCurrency(-1594, locale)}
            tone="danger"
          />
        </div>
        {/* Seven numeric columns need the full width; the summary chart sits below. */}
        <div className="grid gap-6">
          <Card>
            <div className="flex flex-wrap items-center gap-3 border-b border-border p-4">
              <SegmentedControl
                label={tx(L('Variance direction', 'اتجاه الفرق'))}
                value={filter}
                onValueChange={setFilter}
                options={[
                  { value: 'all', label: tx(L('All', 'الكل')) },
                  { value: 'under', label: tx(L('Shortages', 'عجز')) },
                  { value: 'over', label: tx(L('Overages', 'زيادة')) },
                ]}
              />
              <SampleTag className="ms-auto" />
            </div>
            <DataTable
              caption={tx(L('Variances', 'الفروقات'))}
              data={rows}
              columns={columns}
              getRowId={(v) => `${v.item}-${v.location.en}`}
              empty={
                <EmptyState
                  compact
                  title={tx(L('No variances in this view', 'لا توجد فروقات في هذا العرض'))}
                />
              }
            />
          </Card>
          <Card>
            <CardHeader
              title={tx(L('Variance by category', 'الفروقات حسب الفئة'))}
              description={tx(L('Value impact', 'الأثر المالي'))}
            />
            <CardBody>
              <Chart
                sample
                type="bar"
                horizontal
                height={200}
                title={tx(L('Variance by category', 'الفروقات حسب الفئة'))}
                categories={cats}
                series={[
                  {
                    name: tx(L('Value impact', 'الأثر المالي')),
                    data: [-1592, 25, -140],
                    color: 'sf-danger-solid',
                  },
                ]}
                summary={tx(
                  L(
                    'Medicines carry almost all of the negative value impact.',
                    'الأدوية تحمل تقريبًا كل الأثر المالي السلبي.',
                  ),
                )}
              />
            </CardBody>
          </Card>
        </div>
      </div>
    </ShellSection>
  );
}

/* ───────────────────────── Reconcile ───────────────────────── */

export function ReconcilePage() {
  const { tx, locale } = useLocale();
  const { can, role } = useAccess();
  const unavailable = useUnavailable();
  const session = useSession();
  if (!session) return <NotFoundPage home="/app/stocktaking" />;
  const canApprove = can('stocktake.approve');
  return (
    <ShellSection>
      <div className="mx-auto max-w-4xl space-y-5">
        <PageHeader
          breadcrumbs={[
            { label: tx(L('Stocktaking', 'الجرد')), to: '/app/stocktaking' },
            { label: tx(session.name), to: `/app/stocktaking/${session.id}` },
            { label: tx(L('Reconcile', 'التسوية')) },
          ]}
          title={tx(L('Final reconciliation', 'التسوية النهائية'))}
          description={tx(
            L(
              'Approving posts one adjustment per variance to the ledger. This cannot be undone — only reversed.',
              'الاعتماد يرحّل تسوية لكل فرق إلى السجل. لا يمكن التراجع عنه — يمكن عكسه فقط.',
            ),
          )}
          status="preview"
        />
        <AvailabilityBanner step={7} />
        <Card>
          <CardHeader
            title={tx(L('Adjustments to post', 'التسويات المطلوب ترحيلها'))}
            meta={<SampleTag />}
          />
          <CardBody>
            <ul className="divide-y divide-border">
              {SAMPLE_VARIANCES.map((v) => {
                const item = itemById(v.item)!;
                const diff = v.counted - v.expected;
                return (
                  <li
                    key={`${v.item}-${v.location.en}`}
                    className="flex items-center gap-3 py-2.5 text-body-sm"
                  >
                    <span className="flex-1 font-medium text-text">{tx(item.name)}</span>
                    <span className="text-text-muted">{tx(v.location)}</span>
                    <bdi
                      dir="ltr"
                      className={cn(
                        'tabular w-14 text-end font-medium',
                        diff < 0 ? 'text-danger' : 'text-warning',
                      )}
                    >
                      {diff > 0 ? '+' : '−'}
                      {Math.abs(diff)}
                    </bdi>
                  </li>
                );
              })}
            </ul>
          </CardBody>
        </Card>
        {!canApprove && (
          <Notice tone="neutral" icon={Users}>
            {role === 'auditor'
              ? tx(
                  L(
                    'Auditors can approve only if the organization allows it (Administration → Roles & permissions).',
                    'يمكن للمدقق الاعتماد فقط إذا سمحت المؤسسة بذلك (الإدارة ← الأدوار والصلاحيات).',
                  ),
                )
              : tx(
                  L(
                    'Approval requires an Owner or Inventory Manager.',
                    'يتطلب الاعتماد المالك أو مدير المخزون.',
                  ),
                )}
          </Notice>
        )}
        <div className="flex justify-end gap-2">
          <Button asChild>
            <Link to={`/app/stocktaking/${session.id}/review`}>
              {tx(L('Back to review', 'العودة للمراجعة'))}
            </Link>
          </Button>
          <Button
            variant="primary"
            icon={Check}
            disabledReason={
              !canApprove ? tx(L('Requires an approver role', 'يتطلب دور معتمِد')) : unavailable(7)
            }
          >
            {tx(L('Approve and post', 'اعتماد وترحيل'))} (
            {formatNumber(SAMPLE_VARIANCES.length, locale)})
          </Button>
        </div>
      </div>
    </ShellSection>
  );
}
