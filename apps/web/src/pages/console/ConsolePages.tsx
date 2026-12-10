import { useState, type ReactNode } from 'react';
import { Link, useParams, useRoutes, type RouteObject } from 'react-router';
import {
  Activity,
  Building2,
  CheckCircle2,
  CircleDashed,
  Clock,
  Copy,
  Database,
  HardDrive,
  KeyRound,
  ListChecks,
  Mail,
  Megaphone,
  PauseCircle,
  PlayCircle,
  ShieldAlert,
  ShieldCheck,
  Siren,
  UserCog,
  Users,
  XCircle,
} from 'lucide-react';
import { ApiUnreachableError } from '../../lib/api';
import { cn } from '../../lib/cn';
import { formatDate, formatNumber, formatTime } from '../../lib/format';
import { L, useLocale } from '../../lib/locale';
import { useLiveness, useReadiness } from '../../lib/queries';
import { ShellSection } from '../../shells/parts';
import { Button } from '../../ui/Button';
import { Chart } from '../../ui/charts/Chart';
import { DataTable, type Column } from '../../ui/DataTable';
import {
  Badge,
  Card,
  CardBody,
  CardHeader,
  DescriptionList,
  KpiTile,
  Ltr,
  SampleTag,
} from '../../ui/display';
import { AvailabilityBanner, EmptyState, Notice, PageHeader } from '../../ui/feedback';
import {
  Checkbox,
  Field,
  NativeSelect,
  SearchInput,
  Switch,
  TextInput,
  Textarea,
} from '../../ui/form';
import { ConfirmDialog, Dialog, DialogClose, Tabs } from '../../ui/overlay';
import { NotFoundPage } from '../NotFoundPage';
import { PlannedPage } from '../PlannedPage';
import { INDUSTRIES } from '../shared/industries';

type LText = ReturnType<typeof L>;

/* ───────────────────────── Shared pieces ───────────────────────── */

/** The console API does not exist yet (ADMIN_CONSOLE_SPEC §11). */
function useConsolePending() {
  const { tx } = useLocale();
  return tx(
    L(
      'Not connected — the console API is designed after Step 1',
      'غير متصل — تُصمَّم واجهة وحدة التحكم بعد الخطوة 1',
    ),
  );
}

function ConsoleBanner({ children }: { children?: ReactNode }) {
  const { tx } = useLocale();
  return (
    <AvailabilityBanner step={1}>
      {children ??
        tx(
          L(
            'The console API is not built yet. This screen is the final design; nothing here reads or changes tenant data. Access will be limited to platform administrators and enforced by the API.',
            'واجهة وحدة التحكم غير مبنية بعد. هذه الشاشة هي التصميم النهائي؛ لا شيء هنا يقرأ بيانات المستأجرين أو يغيّرها. سيقتصر الوصول على مسؤولي المنصة ويُطبَّق من خلال واجهة البرمجة.',
          ),
        )}
    </AvailabilityBanner>
  );
}

function ConsolePage({
  title,
  description,
  actions,
  children,
  banner = true,
  breadcrumbs,
}: {
  title: LText;
  description: LText;
  actions?: ReactNode;
  children: ReactNode;
  banner?: boolean | ReactNode;
  breadcrumbs?: { label: string; to?: string }[];
}) {
  const { tx } = useLocale();
  return (
    <ShellSection>
      <div className="space-y-5">
        <PageHeader
          title={tx(title)}
          description={tx(description)}
          status="preview"
          actions={actions}
          breadcrumbs={breadcrumbs}
        />
        {banner === true ? <ConsoleBanner /> : banner}
        {children}
      </div>
    </ShellSection>
  );
}

/** Directory tables show their real empty state by default; sample rows are opt-in and tagged. */
function SampleToggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  const { tx } = useLocale();
  return (
    <Switch
      checked={on}
      onCheckedChange={onChange}
      label={tx(L('Show design sample rows', 'عرض صفوف عيّنة للتصميم'))}
    />
  );
}

/* ───────────────────────── Sample metadata (design only) ───────────────────────── */

type OrgStatus = 'active' | 'suspended' | 'pending';
interface ConsoleOrg {
  id: string;
  name: LText;
  slug: string;
  industry: (typeof INDUSTRIES)[number]['id'];
  plan: string;
  status: OrgStatus;
  members: number;
  branches: number;
  created: string;
  lastActivity: string;
  owner: string;
}

const SAMPLE_ORGS: ConsoleOrg[] = [
  {
    id: 'org_01',
    name: L('Al-Shifa Pharmacies', 'صيدليات الشفاء'),
    slug: 'al-shifa',
    industry: 'pharmacy',
    plan: 'Early access',
    status: 'active',
    members: 6,
    branches: 3,
    created: '2026-09-02',
    lastActivity: '2026-12-10',
    owner: 'owner@al-shifa.example',
  },
  {
    id: 'org_02',
    name: L('Nile Kitchen Group', 'مجموعة مطابخ النيل'),
    slug: 'nile-kitchen',
    industry: 'restaurant',
    plan: 'Early access',
    status: 'active',
    members: 14,
    branches: 5,
    created: '2026-10-11',
    lastActivity: '2026-12-09',
    owner: 'ops@nilekitchen.example',
  },
  {
    id: 'org_03',
    name: L('Faculty of Science — Labs', 'كلية العلوم — المعامل'),
    slug: 'science-labs',
    industry: 'university',
    plan: 'Early access',
    status: 'suspended',
    members: 9,
    branches: 2,
    created: '2026-08-19',
    lastActivity: '2026-11-02',
    owner: 'labs@univ.example',
  },
  {
    id: 'org_04',
    name: L('Delta Plastics', 'دلتا للبلاستيك'),
    slug: 'delta-plastics',
    industry: 'factory',
    plan: 'Early access',
    status: 'active',
    members: 22,
    branches: 1,
    created: '2026-11-25',
    lastActivity: '2026-12-10',
    owner: 'it@deltaplastics.example',
  },
];

type UserStatus = 'active' | 'locked' | 'suspended' | 'unverified';
const SAMPLE_USERS: {
  id: string;
  name: string;
  email: string;
  status: UserStatus;
  memberships: number;
  lastSignIn: string | null;
  created: string;
  admin: boolean;
}[] = [
  {
    id: 'usr_101',
    name: 'Nour Hamdy',
    email: 'owner@al-shifa.example',
    status: 'active',
    memberships: 1,
    lastSignIn: '2026-12-10',
    created: '2026-09-02',
    admin: false,
  },
  {
    id: 'usr_102',
    name: 'Sameh Ali',
    email: 'ops@nilekitchen.example',
    status: 'active',
    memberships: 2,
    lastSignIn: '2026-12-09',
    created: '2026-10-11',
    admin: false,
  },
  {
    id: 'usr_103',
    name: 'Dr. Laila Nasser',
    email: 'labs@univ.example',
    status: 'locked',
    memberships: 1,
    lastSignIn: '2026-11-02',
    created: '2026-08-19',
    admin: false,
  },
  {
    id: 'usr_104',
    name: 'Tamer Youssef',
    email: 'new.user@example.org',
    status: 'unverified',
    memberships: 0,
    lastSignIn: null,
    created: '2026-12-08',
    admin: false,
  },
];

const ORG_STATUS: Record<OrgStatus, { tone: 'success' | 'warning' | 'neutral'; label: LText }> = {
  active: { tone: 'success', label: L('Active', 'نشطة') },
  suspended: { tone: 'warning', label: L('Suspended', 'موقوفة') },
  pending: { tone: 'neutral', label: L('Pending deletion', 'بانتظار الحذف') },
};
const USER_STATUS: Record<
  UserStatus,
  { tone: 'success' | 'warning' | 'danger' | 'neutral'; label: LText }
> = {
  active: { tone: 'success', label: L('Active', 'نشط') },
  locked: { tone: 'danger', label: L('Locked', 'مقفل') },
  suspended: { tone: 'warning', label: L('Suspended', 'موقوف') },
  unverified: { tone: 'neutral', label: L('Unverified', 'غير مُتحقق') },
};

function industryName(id: string) {
  return INDUSTRIES.find((i) => i.id === id)?.name ?? L(id, id);
}

/* ───────────────────────── Health (live) ───────────────────────── */

function useHealth(refetchInterval?: number) {
  const live = useLiveness({ refetchInterval });
  const ready = useReadiness({ refetchInterval });
  const apiUp = live.isPending ? null : !live.error;
  const dbUp = ready.isPending
    ? null
    : ready.error instanceof ApiUnreachableError || ready.error
      ? false
      : ready.data?.checks.database.status === 'up';
  return { live, ready, apiUp, dbUp };
}

function StatusLine({
  up,
  upText,
  downText,
}: {
  up: boolean | null;
  upText: string;
  downText: string;
}) {
  const { tx } = useLocale();
  const Icon = up === null ? CircleDashed : up ? CheckCircle2 : XCircle;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 text-body-sm font-medium',
        up === null ? 'text-text-muted' : up ? 'text-success' : 'text-danger',
      )}
    >
      <Icon className="size-4" aria-hidden="true" />
      {up === null ? tx(L('Checking…', 'جارٍ الفحص…')) : up ? upText : downText}
    </span>
  );
}

function HealthStrip() {
  const { tx, locale } = useLocale();
  const { ready, apiUp, dbUp } = useHealth();
  const items = [
    {
      icon: Activity,
      label: L('API', 'واجهة البرمجة'),
      node: (
        <StatusLine
          up={apiUp}
          upText={tx(L('Operational', 'يعمل'))}
          downText={tx(L('Unreachable', 'لا يمكن الوصول'))}
        />
      ),
    },
    {
      icon: Database,
      label: L('Database', 'قاعدة البيانات'),
      node: (
        <StatusLine
          up={dbUp}
          upText={`${tx(L('Operational', 'يعمل'))} · ${formatNumber(ready.data?.checks.database.latencyMs ?? 0, 'en')} ms`}
          downText={tx(L('Unavailable', 'غير متاح'))}
        />
      ),
    },
    {
      icon: HardDrive,
      label: L('Object storage', 'التخزين'),
      node: (
        <span className="text-body-sm text-text-muted">
          {tx(L('Not monitored yet', 'غير مُراقب بعد'))}
        </span>
      ),
    },
    {
      icon: ListChecks,
      label: L('Background jobs', 'المهام الخلفية'),
      node: (
        <span className="text-body-sm text-text-muted">
          {tx(L('Not built (Step 8)', 'غير مبنية (الخطوة 8)'))}
        </span>
      ),
    },
  ];
  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-3">
        <h2 className="text-h3 text-text">{tx(L('Service health', 'سلامة الخدمة'))}</h2>
        <span className="flex items-center gap-2 text-caption text-text-muted">
          <Badge tone="success" dot>
            {tx(L('Live', 'مباشر'))}
          </Badge>
          {ready.dataUpdatedAt
            ? `${tx(L('Checked', 'آخر فحص'))} ${formatTime(new Date(ready.dataUpdatedAt), locale)}`
            : null}
          <Link to="/console/health" className="text-primary hover:underline">
            {tx(L('Details', 'التفاصيل'))}
          </Link>
        </span>
      </div>
      <ul className="grid divide-y divide-border sm:grid-cols-2 sm:divide-y-0 xl:grid-cols-4">
        {items.map((i) => (
          <li key={i.label.en} className="flex items-center gap-3 px-5 py-4">
            <i.icon className="size-5 text-text-subtle" aria-hidden="true" />
            <span className="min-w-0">
              <span className="block text-caption text-text-muted">{tx(i.label)}</span>
              {i.node}
            </span>
          </li>
        ))}
      </ul>
      {apiUp === false && (
        <p className="border-t border-border bg-danger-soft px-5 py-2 text-caption text-danger-soft-fg">
          {tx(
            L(
              'API not reachable. Start it with “pnpm dev”.',
              'لا يمكن الوصول إلى واجهة البرمجة. شغّلها بالأمر «pnpm dev».',
            ),
          )}
        </p>
      )}
    </Card>
  );
}

/* ───────────────────────── Overview ───────────────────────── */

function ConsoleOverview() {
  const { tx } = useLocale();
  const pending = useConsolePending();
  const kpis: [LText, LText][] = [
    [
      L('Total organizations', 'إجمالي المؤسسات'),
      L('Rows in organizations that are not deleted.', 'صفوف المؤسسات غير المحذوفة.'),
    ],
    [
      L('Active organizations', 'المؤسسات النشطة'),
      L(
        'Status active and at least one member sign-in in the last 30 days.',
        'الحالة نشطة مع تسجيل دخول عضو واحد على الأقل خلال 30 يومًا.',
      ),
    ],
    [
      L('Suspended', 'الموقوفة'),
      L('Organizations with status suspended.', 'المؤسسات بحالة موقوفة.'),
    ],
    [L('Total users', 'إجمالي المستخدمين'), L('Rows in users.', 'صفوف المستخدمين.')],
    [
      L('Active users (30 d)', 'المستخدمون النشطون (30 يومًا)'),
      L(
        'Distinct users with a successful sign-in in the last 30 days.',
        'مستخدمون مميزون سجّلوا الدخول بنجاح خلال 30 يومًا.',
      ),
    ],
  ];
  return (
    <ConsolePage
      title={L('Platform overview', 'نظرة عامة على المنصة')}
      description={L(
        'Is the platform healthy, how is it used, and is anything risky happening?',
        'هل المنصة سليمة، وكيف تُستخدم، وهل يحدث شيء محفوف بالمخاطر؟',
      )}
      banner={
        <ConsoleBanner>
          {tx(
            L(
              'Service health below is live. Tenant and user figures need the console API and show “—” until then — no production numbers are invented. Charts are tagged Sample.',
              'سلامة الخدمة أدناه مباشرة. أرقام المستأجرين والمستخدمين تحتاج واجهة وحدة التحكم وتظهر «—» حتى ذلك الحين — لا تُختلق أرقام إنتاج. المخططات موسومة بـ«عيّنة».',
            ),
          )}
        </ConsoleBanner>
      }
    >
      <HealthStrip />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {kpis.map(([label, def]) => (
          <KpiTile
            key={label.en}
            label={tx(label)}
            value="—"
            definition={`${tx(def)} ${pending}.`}
          />
        ))}
      </div>
      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader
            title={tx(L('Organizations by industry', 'المؤسسات حسب القطاع'))}
            meta={<SampleTag />}
          />
          <CardBody>
            <Chart
              sample
              type="bar"
              horizontal
              height={220}
              title={tx(L('Organizations by industry', 'المؤسسات حسب القطاع'))}
              categories={INDUSTRIES.map((i) => tx(i.name)).concat(tx(L('Other', 'أخرى')))}
              series={[
                {
                  name: tx(L('Organizations', 'المؤسسات')),
                  data: [12, 9, 4, 6, 2],
                  color: 'sf-chart-1',
                },
              ]}
              summary={tx(
                L(
                  'Illustration only: pharmacies and restaurants lead in this sample.',
                  'توضيح فقط: الصيدليات والمطاعم في المقدمة في هذه العيّنة.',
                ),
              )}
            />
          </CardBody>
        </Card>
        <Card>
          <CardHeader
            title={tx(L('New organizations per week', 'المؤسسات الجديدة أسبوعيًا'))}
            meta={<SampleTag />}
          />
          <CardBody>
            <Chart
              sample
              type="bar"
              height={220}
              title={tx(L('New organizations per week', 'المؤسسات الجديدة أسبوعيًا'))}
              categories={[
                'W38',
                'W39',
                'W40',
                'W41',
                'W42',
                'W43',
                'W44',
                'W45',
                'W46',
                'W47',
                'W48',
                'W49',
              ]}
              series={[
                {
                  name: tx(L('New organizations', 'مؤسسات جديدة')),
                  data: [1, 0, 2, 3, 1, 2, 4, 3, 2, 5, 3, 4],
                  color: 'sf-chart-2',
                },
              ]}
              summary={tx(
                L(
                  'Illustration only: steady weekly growth in this sample.',
                  'توضيح فقط: نمو أسبوعي مستقر في هذه العيّنة.',
                ),
              )}
            />
          </CardBody>
        </Card>
      </div>
      <div className="grid gap-6 xl:grid-cols-12">
        <Card className="xl:col-span-7">
          <CardHeader title={tx(L('Security events', 'الأحداث الأمنية'))} />
          <EmptyState
            compact
            framed={false}
            icon={ShieldAlert}
            title={tx(L('No events to show', 'لا توجد أحداث لعرضها'))}
            body={tx(
              L(
                'Failed sign-in bursts, lockouts and admin grants appear once authentication events exist (Step 1).',
                'تظهر محاولات الدخول الفاشلة المتكررة والإقفال ومنح الصلاحيات بعد توفر أحداث المصادقة (الخطوة 1).',
              ),
            )}
          />
        </Card>
        <Card className="xl:col-span-5">
          <CardHeader title={tx(L('Recent admin actions', 'آخر إجراءات المسؤولين'))} />
          <EmptyState
            compact
            framed={false}
            icon={ShieldCheck}
            title={tx(L('No admin actions yet', 'لا توجد إجراءات بعد'))}
            body={tx(
              L(
                'Every console write will be listed here with its reason.',
                'سيُدرج هنا كل تغيير من وحدة التحكم مع سببه.',
              ),
            )}
          />
        </Card>
      </div>
    </ConsolePage>
  );
}

/* ───────────────────────── Organizations ───────────────────────── */

function OrganizationsPage() {
  const { tx, locale } = useLocale();
  const [sample, setSample] = useState(false);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<'all' | OrgStatus>('all');
  const rows = (sample ? SAMPLE_ORGS : []).filter(
    (o) =>
      (status === 'all' || o.status === status) &&
      (o.slug.includes(query.toLowerCase()) ||
        tx(o.name).toLowerCase().includes(query.toLowerCase()) ||
        o.owner.includes(query.toLowerCase())),
  );
  const columns: Column<ConsoleOrg>[] = [
    {
      id: 'name',
      header: tx(L('Organization', 'المؤسسة')),
      sortValue: (o) => tx(o.name),
      cell: (o) => (
        <span>
          <span className="block font-medium text-text">{tx(o.name)}</span>
          <Ltr mono className="text-caption text-text-muted">
            {o.slug}
          </Ltr>
        </span>
      ),
    },
    {
      id: 'industry',
      header: tx(L('Industry', 'القطاع')),
      sortValue: (o) => o.industry,
      cell: (o) => tx(industryName(o.industry)),
      minWidth: 'md',
    },
    { id: 'plan', header: tx(L('Plan', 'الخطة')), cell: (o) => o.plan, minWidth: 'lg' },
    {
      id: 'status',
      header: tx(L('Status', 'الحالة')),
      sortValue: (o) => o.status,
      cell: (o) => (
        <Badge tone={ORG_STATUS[o.status].tone} dot>
          {tx(ORG_STATUS[o.status].label)}
        </Badge>
      ),
    },
    {
      id: 'members',
      header: tx(L('Members', 'الأعضاء')),
      align: 'end',
      sortValue: (o) => o.members,
      cell: (o) => formatNumber(o.members, locale),
    },
    {
      id: 'branches',
      header: tx(L('Branches', 'الفروع')),
      align: 'end',
      sortValue: (o) => o.branches,
      cell: (o) => formatNumber(o.branches, locale),
      minWidth: 'lg',
    },
    {
      id: 'created',
      header: tx(L('Created', 'أُنشئت')),
      sortValue: (o) => o.created,
      cell: (o) => formatDate(o.created, locale),
      minWidth: 'xl',
    },
    {
      id: 'activity',
      header: tx(L('Last activity', 'آخر نشاط')),
      sortValue: (o) => o.lastActivity,
      cell: (o) => formatDate(o.lastActivity, locale),
      minWidth: 'xl',
    },
  ];
  return (
    <ConsolePage
      title={L('Organizations', 'المؤسسات')}
      description={L(
        'Every tenant on the platform — metadata only, never their inventory.',
        'كل المستأجرين على المنصة — بيانات وصفية فقط، وليس مخزونهم أبدًا.',
      )}
    >
      <Card>
        <div className="flex flex-wrap items-center gap-3 border-b border-border p-4">
          <SearchInput
            label={tx(L('Search organizations', 'البحث في المؤسسات'))}
            value={query}
            onChange={setQuery}
            placeholder={tx(L('Name, slug or owner email', 'الاسم أو المعرّف أو بريد المالك'))}
            className="w-full sm:w-72"
          />
          <NativeSelect
            size="sm"
            aria-label={tx(L('Status', 'الحالة'))}
            value={status}
            onChange={(e) => setStatus(e.target.value as typeof status)}
            className="w-40"
          >
            <option value="all">{tx(L('All statuses', 'كل الحالات'))}</option>
            {(Object.keys(ORG_STATUS) as OrgStatus[]).map((s) => (
              <option key={s} value={s}>
                {tx(ORG_STATUS[s].label)}
              </option>
            ))}
          </NativeSelect>
          <div className="ms-auto flex items-center gap-3">
            {sample && <SampleTag />}
            <SampleToggle on={sample} onChange={setSample} />
          </div>
        </div>
        <DataTable
          caption={tx(L('Organizations', 'المؤسسات'))}
          data={rows}
          columns={columns}
          getRowId={(o) => o.id}
          rowHref={(o) => `/console/organizations/${o.id}`}
          mobileCard={(o) => (
            <div className="flex items-center justify-between gap-2">
              <span className="min-w-0">
                <span className="block truncate text-body-sm font-medium">{tx(o.name)}</span>
                <Ltr mono className="text-caption text-text-subtle">
                  {o.slug}
                </Ltr>
              </span>
              <Badge tone={ORG_STATUS[o.status].tone} dot>
                {tx(ORG_STATUS[o.status].label)}
              </Badge>
            </div>
          )}
          empty={
            sample ? (
              <EmptyState
                compact
                title={tx(L('No organizations match', 'لا توجد مؤسسات مطابقة'))}
              />
            ) : (
              <EmptyState
                icon={Building2}
                title={tx(L('Organization directory not connected', 'دليل المؤسسات غير متصل'))}
                body={tx(
                  L(
                    'Real organizations appear here once the console API exists. Turn on sample rows to review the design.',
                    'تظهر المؤسسات الحقيقية هنا عند توفر واجهة وحدة التحكم. فعّل صفوف العيّنة لمراجعة التصميم.',
                  ),
                )}
              />
            )
          }
        />
      </Card>
    </ConsolePage>
  );
}

function SupportAccessDialog({
  open,
  onOpenChange,
  orgName,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  orgName?: string;
}) {
  const { tx } = useLocale();
  const pending = useConsolePending();
  const [org, setOrg] = useState(orgName ?? '');
  const [ticket, setTicket] = useState('');
  const [reason, setReason] = useState('');
  const [scopes, setScopes] = useState<string[]>([]);
  const [duration, setDuration] = useState('60');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [valid, setValid] = useState(false);
  const SCOPES: [string, LText][] = [
    ['config', L('Read configuration', 'قراءة الإعدادات')],
    ['catalog', L('Read inventory catalog', 'قراءة كتالوج المخزون')],
    ['ledger', L('Read stock ledger', 'قراءة سجل المخزون')],
    ['stocktake', L('Read stocktake sessions', 'قراءة جلسات الجرد')],
  ];
  const validate = () => {
    const e: Record<string, string> = {};
    if (!org.trim()) e.org = tx(L('Choose the organization.', 'اختر المؤسسة.'));
    if (!ticket.trim())
      e.ticket = tx(L('Enter the support ticket reference.', 'أدخل مرجع تذكرة الدعم.'));
    if (reason.trim().length < 20)
      e.reason = tx(
        L(
          'Explain why access is needed (at least 20 characters).',
          'اشرح سبب الحاجة للوصول (20 حرفًا على الأقل).',
        ),
      );
    if (scopes.length === 0)
      e.scopes = tx(L('Choose at least one read scope.', 'اختر نطاق قراءة واحدًا على الأقل.'));
    setErrors(e);
    setValid(Object.keys(e).length === 0);
  };
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        onOpenChange(o);
        setValid(false);
      }}
      size="lg"
      title={tx(L('Request support access', 'طلب وصول الدعم'))}
      description={tx(
        L(
          'Read-only, time-boxed and visible to the organization. The tenant Owner approves it.',
          'للقراءة فقط، محدود بوقت، ومرئي للمؤسسة. يعتمده مالك المؤسسة.',
        ),
      )}
      footer={
        <>
          <DialogClose asChild>
            <Button>{tx(L('Cancel', 'إلغاء'))}</Button>
          </DialogClose>
          {valid ? (
            <Button variant="primary" icon={KeyRound} disabledReason={pending}>
              {tx(L('Send request', 'إرسال الطلب'))}
            </Button>
          ) : (
            <Button variant="primary" icon={KeyRound} onClick={validate}>
              {tx(L('Check request', 'تحقق من الطلب'))}
            </Button>
          )}
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={tx(L('Organization', 'المؤسسة'))} required error={errors.org}>
            <TextInput value={org} onChange={(e) => setOrg(e.target.value)} />
          </Field>
          <Field label={tx(L('Ticket reference', 'مرجع التذكرة'))} required error={errors.ticket}>
            <TextInput
              dir="ltr"
              className="font-mono"
              value={ticket}
              onChange={(e) => setTicket(e.target.value)}
              placeholder="SUP-1234"
            />
          </Field>
        </div>
        <Field
          label={tx(L('Reason', 'السبب'))}
          required
          error={errors.reason}
          hint={tx(
            L(
              'Shown to the Owner who approves and kept in both audit logs.',
              'يظهر للمالك المعتمِد ويُحفظ في سجلي التدقيق.',
            ),
          )}
        >
          <Textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} />
        </Field>
        <fieldset className="space-y-2.5">
          <legend className="mb-1.5 text-body-sm font-medium text-text">
            {tx(L('Scope (read only)', 'النطاق (قراءة فقط)'))}{' '}
            <span className="text-danger">*</span>
          </legend>
          {SCOPES.map(([id, label]) => (
            <Checkbox
              key={id}
              label={tx(label)}
              checked={scopes.includes(id)}
              onCheckedChange={(c) =>
                setScopes((s) => (c ? [...s, id] : s.filter((x) => x !== id)))
              }
            />
          ))}
          {errors.scopes && <p className="text-caption text-danger">{errors.scopes}</p>}
          <p className="text-caption text-text-muted">
            {tx(
              L(
                'Write access is never part of a standard request; it requires a second administrator and the Owner.',
                'صلاحية الكتابة ليست جزءًا من الطلب العادي أبدًا؛ تتطلب مسؤولًا ثانيًا والمالك.',
              ),
            )}
          </p>
        </fieldset>
        <Field
          label={tx(L('Duration', 'المدة'))}
          hint={tx(
            L(
              'Access ends automatically. Extending needs a new request.',
              'ينتهي الوصول تلقائيًا. التمديد يحتاج طلبًا جديدًا.',
            ),
          )}
        >
          <NativeSelect
            value={duration}
            onChange={(e) => setDuration(e.target.value)}
            className="sm:w-48"
          >
            <option value="15">{tx(L('15 minutes', '15 دقيقة'))}</option>
            <option value="60">{tx(L('1 hour', 'ساعة واحدة'))}</option>
            <option value="240">{tx(L('4 hours', '4 ساعات'))}</option>
            <option value="1440">{tx(L('24 hours', '24 ساعة'))}</option>
          </NativeSelect>
        </Field>
        {valid && (
          <Notice tone="success">
            {tx(
              L(
                'The request is complete. Sending connects with the console API.',
                'الطلب مكتمل. الإرسال يُربط مع واجهة وحدة التحكم.',
              ),
            )}
          </Notice>
        )}
      </div>
    </Dialog>
  );
}

function OrganizationDetailPage() {
  const { orgId } = useParams();
  const { tx, locale } = useLocale();
  const pending = useConsolePending();
  const [suspend, setSuspend] = useState(false);
  const [support, setSupport] = useState(false);
  const org = SAMPLE_ORGS.find((o) => o.id === orgId);
  if (!org) return <NotFoundPage home="/console/organizations" />;
  return (
    <ConsolePage
      breadcrumbs={[
        { label: tx(L('Organizations', 'المؤسسات')), to: '/console/organizations' },
        { label: tx(org.name) },
      ]}
      title={org.name}
      description={L(
        'Sample organization — design preview of the detail view.',
        'مؤسسة عيّنة — معاينة تصميم صفحة التفاصيل.',
      )}
      actions={
        <>
          <Button size="sm" icon={KeyRound} onClick={() => setSupport(true)}>
            {tx(L('Request support access', 'طلب وصول الدعم'))}
          </Button>
          {org.status === 'active' ? (
            <Button
              size="sm"
              variant="danger-soft"
              icon={PauseCircle}
              onClick={() => setSuspend(true)}
            >
              {tx(L('Suspend', 'إيقاف'))}
            </Button>
          ) : (
            <Button size="sm" icon={PlayCircle} disabledReason={pending}>
              {tx(L('Reactivate', 'إعادة التفعيل'))}
            </Button>
          )}
        </>
      }
    >
      <Card className="flex flex-wrap items-center gap-x-6 gap-y-2 p-4 text-body-sm">
        <Badge tone={ORG_STATUS[org.status].tone} dot>
          {tx(ORG_STATUS[org.status].label)}
        </Badge>
        <span className="text-text-muted">{tx(industryName(org.industry))}</span>
        <span className="text-text-muted">{org.plan}</span>
        <span className="inline-flex items-center gap-1.5 text-text-muted">
          <Ltr mono>{org.id}</Ltr>
          <button
            type="button"
            className="rounded-xs p-0.5 hover:bg-surface-hover"
            aria-label={tx(L('Copy id', 'نسخ المعرّف'))}
            onClick={() => void navigator.clipboard?.writeText(org.id)}
          >
            <Copy className="size-3.5" aria-hidden="true" />
          </button>
        </span>
        <SampleTag className="ms-auto" />
      </Card>
      <Tabs
        label={tx(L('Organization sections', 'أقسام المؤسسة'))}
        tabs={[
          {
            value: 'summary',
            label: tx(L('Summary', 'الملخص')),
            content: (
              <Card>
                <CardBody className="pt-5">
                  <DescriptionList
                    columns={2}
                    items={[
                      { label: tx(L('Owner', 'المالك')), value: <Ltr>{org.owner}</Ltr> },
                      {
                        label: tx(L('Members', 'الأعضاء')),
                        value: formatNumber(org.members, locale),
                      },
                      {
                        label: tx(L('Branches', 'الفروع')),
                        value: formatNumber(org.branches, locale),
                      },
                      { label: tx(L('Created', 'أُنشئت')), value: formatDate(org.created, locale) },
                      {
                        label: tx(L('Last activity', 'آخر نشاط')),
                        value: formatDate(org.lastActivity, locale),
                      },
                      {
                        label: tx(L('Usage', 'الاستخدام')),
                        value: tx(
                          L(
                            'Counts only — never item or stock content',
                            'أعداد فقط — دون محتوى الأصناف أو المخزون',
                          ),
                        ),
                      },
                    ]}
                  />
                </CardBody>
              </Card>
            ),
          },
          {
            value: 'members',
            label: tx(L('Members', 'الأعضاء')),
            content: (
              <Card>
                <EmptyState
                  icon={Users}
                  title={tx(L('Member metadata not connected', 'بيانات الأعضاء غير متصلة'))}
                  body={pending}
                />
              </Card>
            ),
          },
          {
            value: 'subscription',
            label: tx(L('Subscription', 'الاشتراك')),
            content: (
              <Card>
                <EmptyState
                  icon={Clock}
                  title={tx(L('Billing is planned for Phase 3', 'الفوترة مخططة للمرحلة 3'))}
                  body={tx(
                    L(
                      'No payment provider is connected. Nothing is billed or simulated.',
                      'لا يوجد مزوّد دفع متصل. لا يُحصَّل أي مبلغ ولا يُحاكى.',
                    ),
                  )}
                />
              </Card>
            ),
          },
          {
            value: 'activity',
            label: tx(L('Activity', 'النشاط')),
            content: (
              <Card>
                <EmptyState
                  icon={Activity}
                  title={tx(L('No console-visible events yet', 'لا توجد أحداث بعد'))}
                  body={pending}
                />
              </Card>
            ),
          },
          {
            value: 'support',
            label: tx(L('Support access', 'وصول الدعم')),
            content: (
              <Card>
                <EmptyState
                  icon={KeyRound}
                  title={tx(L('No grants for this organization', 'لا توجد صلاحيات لهذه المؤسسة'))}
                />
              </Card>
            ),
          },
        ]}
      />
      <ConfirmDialog
        open={suspend}
        onOpenChange={setSuspend}
        title={`${tx(L('Suspend', 'إيقاف'))} ${tx(org.name)}?`}
        consequence={tx(
          L(
            'Members can no longer sign in to this organization. Data is kept and the change is reversible. Owners are notified.',
            'لن يتمكن الأعضاء من الدخول إلى هذه المؤسسة. تُحفظ البيانات والتغيير قابل للعكس. يُخطر المالكون.',
          ),
        )}
        confirmLabel={tx(L('Suspend organization', 'إيقاف المؤسسة'))}
        typeToConfirm={org.slug}
        requireReason
        disabledReason={pending}
        onConfirm={() => undefined}
      />
      <SupportAccessDialog open={support} onOpenChange={setSupport} orgName={tx(org.name)} />
    </ConsolePage>
  );
}

/* ───────────────────────── Users ───────────────────────── */

function UsersPage() {
  const { tx, locale } = useLocale();
  const [sample, setSample] = useState(false);
  const [query, setQuery] = useState('');
  type U = (typeof SAMPLE_USERS)[number];
  const rows = (sample ? SAMPLE_USERS : []).filter(
    (u) =>
      u.name.toLowerCase().includes(query.toLowerCase()) || u.email.includes(query.toLowerCase()),
  );
  return (
    <ConsolePage
      title={L('Users', 'المستخدمون')}
      description={L(
        'Every account, its status, memberships and security state.',
        'كل حساب وحالته وعضوياته ووضعه الأمني.',
      )}
    >
      <Card>
        <div className="flex flex-wrap items-center gap-3 border-b border-border p-4">
          <SearchInput
            label={tx(L('Search users', 'البحث في المستخدمين'))}
            value={query}
            onChange={setQuery}
            placeholder={tx(L('Name or email', 'الاسم أو البريد'))}
            className="w-full sm:w-72"
          />
          <div className="ms-auto flex items-center gap-3">
            {sample && <SampleTag />}
            <SampleToggle on={sample} onChange={setSample} />
          </div>
        </div>
        <DataTable<U>
          caption={tx(L('Users', 'المستخدمون'))}
          data={rows}
          getRowId={(u) => u.id}
          rowHref={(u) => `/console/users/${u.id}`}
          columns={[
            {
              id: 'name',
              header: tx(L('User', 'المستخدم')),
              sortValue: (u) => u.name,
              cell: (u) => (
                <span>
                  <span className="block font-medium text-text">{u.name}</span>
                  <Ltr className="text-caption text-text-muted">{u.email}</Ltr>
                </span>
              ),
            },
            {
              id: 'status',
              header: tx(L('Status', 'الحالة')),
              sortValue: (u) => u.status,
              cell: (u) => (
                <Badge tone={USER_STATUS[u.status].tone} dot>
                  {tx(USER_STATUS[u.status].label)}
                </Badge>
              ),
            },
            {
              id: 'memberships',
              header: tx(L('Memberships', 'العضويات')),
              align: 'end',
              sortValue: (u) => u.memberships,
              cell: (u) => formatNumber(u.memberships, locale),
              minWidth: 'md',
            },
            {
              id: 'last',
              header: tx(L('Last sign-in', 'آخر دخول')),
              sortValue: (u) => u.lastSignIn ?? '',
              cell: (u) =>
                u.lastSignIn ? (
                  formatDate(u.lastSignIn, locale)
                ) : (
                  <span className="text-text-subtle">{tx(L('Never', 'أبدًا'))}</span>
                ),
              minWidth: 'lg',
            },
            {
              id: 'created',
              header: tx(L('Created', 'أُنشئ')),
              sortValue: (u) => u.created,
              cell: (u) => formatDate(u.created, locale),
              minWidth: 'xl',
            },
          ]}
          mobileCard={(u) => (
            <div className="flex items-center justify-between gap-2">
              <span className="min-w-0 truncate text-body-sm font-medium">{u.name}</span>
              <Badge tone={USER_STATUS[u.status].tone} dot>
                {tx(USER_STATUS[u.status].label)}
              </Badge>
            </div>
          )}
          empty={
            sample ? (
              <EmptyState compact title={tx(L('No users match', 'لا يوجد مستخدمون مطابقون'))} />
            ) : (
              <EmptyState
                icon={Users}
                title={tx(L('User directory not connected', 'دليل المستخدمين غير متصل'))}
                body={tx(
                  L(
                    'Real accounts appear here once the console API exists. Turn on sample rows to review the design.',
                    'تظهر الحسابات الحقيقية هنا عند توفر واجهة وحدة التحكم. فعّل صفوف العيّنة لمراجعة التصميم.',
                  ),
                )}
              />
            )
          }
        />
      </Card>
    </ConsolePage>
  );
}

function UserDetailPage() {
  const { userId } = useParams();
  const { tx, locale } = useLocale();
  const pending = useConsolePending();
  const [suspend, setSuspend] = useState(false);
  const user = SAMPLE_USERS.find((u) => u.id === userId);
  if (!user) return <NotFoundPage home="/console/users" />;
  return (
    <ConsolePage
      breadcrumbs={[
        { label: tx(L('Users', 'المستخدمون')), to: '/console/users' },
        { label: user.name },
      ]}
      title={L(user.name, user.name)}
      description={L(
        'Sample account — design preview. Administrators can never view or set a password, or impersonate a user.',
        'حساب عيّنة — معاينة تصميم. لا يمكن للمسؤولين أبدًا رؤية كلمة مرور أو تعيينها أو انتحال هوية مستخدم.',
      )}
      actions={
        <>
          {user.status === 'locked' && (
            <Button size="sm" disabledReason={pending}>
              {tx(L('Unlock', 'فك الإقفال'))}
            </Button>
          )}
          <Button size="sm" disabledReason={pending}>
            {tx(L('Send password reset', 'إرسال إعادة تعيين كلمة المرور'))}
          </Button>
          <Button size="sm" disabledReason={pending}>
            {tx(L('Revoke sessions', 'إلغاء الجلسات'))}
          </Button>
          <Button size="sm" variant="danger-soft" onClick={() => setSuspend(true)}>
            {tx(L('Suspend account', 'إيقاف الحساب'))}
          </Button>
        </>
      }
    >
      <div className="grid gap-6 xl:grid-cols-12">
        <Card className="xl:col-span-7">
          <CardHeader title={tx(L('Profile', 'الملف'))} meta={<SampleTag />} />
          <CardBody>
            <DescriptionList
              columns={2}
              items={[
                { label: tx(L('Email', 'البريد')), value: <Ltr>{user.email}</Ltr> },
                {
                  label: tx(L('Status', 'الحالة')),
                  value: (
                    <Badge tone={USER_STATUS[user.status].tone} dot>
                      {tx(USER_STATUS[user.status].label)}
                    </Badge>
                  ),
                },
                {
                  label: tx(L('Memberships', 'العضويات')),
                  value: formatNumber(user.memberships, locale),
                },
                { label: tx(L('Created', 'أُنشئ')), value: formatDate(user.created, locale) },
                { label: tx(L('User id', 'معرّف المستخدم')), value: <Ltr mono>{user.id}</Ltr> },
              ]}
            />
          </CardBody>
        </Card>
        <Card className="xl:col-span-5">
          <CardHeader title={tx(L('Security state', 'الوضع الأمني'))} />
          <CardBody className="space-y-3">
            <DescriptionList
              items={[
                { label: tx(L('Failed attempts', 'المحاولات الفاشلة')), value: '—' },
                { label: tx(L('Locked until', 'مقفل حتى')), value: '—' },
                { label: tx(L('Password last changed', 'آخر تغيير لكلمة المرور')), value: '—' },
              ]}
            />
            <p className="text-caption text-text-muted">{pending}</p>
          </CardBody>
        </Card>
      </div>
      <Card>
        <CardHeader title={tx(L('Sessions & sign-in events', 'الجلسات وأحداث الدخول'))} />
        <EmptyState
          compact
          framed={false}
          icon={Clock}
          title={tx(L('Not connected', 'غير متصل'))}
          body={tx(
            L(
              'Sessions and authentication events arrive with Step 1.',
              'تصل الجلسات وأحداث المصادقة مع الخطوة 1.',
            ),
          )}
        />
      </Card>
      <ConfirmDialog
        open={suspend}
        onOpenChange={setSuspend}
        title={`${tx(L('Suspend', 'إيقاف'))} ${user.name}?`}
        consequence={tx(
          L(
            'The account is signed out everywhere and cannot sign in to any organization until reactivated.',
            'يُسجَّل خروج الحساب من كل مكان ولا يمكنه الدخول إلى أي مؤسسة حتى إعادة التفعيل.',
          ),
        )}
        confirmLabel={tx(L('Suspend account', 'إيقاف الحساب'))}
        typeToConfirm={user.email}
        requireReason
        disabledReason={pending}
        onConfirm={() => undefined}
      />
    </ConsolePage>
  );
}

/* ───────────────────────── Plans ───────────────────────── */

const PLANS: {
  name: LText;
  status: 'active' | 'draft';
  limits: [LText, string][];
  features: LText[];
}[] = [
  {
    name: L('Early access', 'وصول مبكر'),
    status: 'active',
    limits: [
      [L('Branches', 'الفروع'), '∞'],
      [L('Members', 'الأعضاء'), '∞'],
      [L('Items', 'الأصناف'), '∞'],
    ],
    features: [L('Everything that exists today', 'كل ما هو متاح اليوم')],
  },
  {
    name: L('Starter', 'المبتدئة'),
    status: 'draft',
    limits: [
      [L('Branches', 'الفروع'), '1'],
      [L('Members', 'الأعضاء'), '5'],
      [L('Items', 'الأصناف'), '1,000'],
    ],
    features: [L('Scanning', 'المسح'), L('Stocktaking', 'الجرد')],
  },
  {
    name: L('Team', 'الفريق'),
    status: 'draft',
    limits: [
      [L('Branches', 'الفروع'), '5'],
      [L('Members', 'الأعضاء'), '25'],
      [L('Items', 'الأصناف'), '10,000'],
    ],
    features: [L('Assets', 'الأصول'), L('Insights', 'التحليلات')],
  },
  {
    name: L('Organization', 'المؤسسة'),
    status: 'draft',
    limits: [
      [L('Branches', 'الفروع'), '∞'],
      [L('Members', 'الأعضاء'), '∞'],
      [L('Items', 'الأصناف'), '∞'],
    ],
    features: [L('API access', 'الوصول عبر API'), L('Longer history', 'سجل أطول')],
  },
];

function PlansPage() {
  const { tx } = useLocale();
  const pending = useConsolePending();
  return (
    <ConsolePage
      title={L('Plans & entitlements', 'الخطط والاستحقاقات')}
      description={L(
        'What each plan allows. Definitions only — enforcement and billing come later.',
        'ما تسمح به كل خطة. تعريفات فقط — التطبيق والفوترة لاحقًا.',
      )}
      banner={
        <AvailabilityBanner status="planned" phase={3}>
          {tx(
            L(
              'These are draft definitions for review, not live prices. No organization is limited or billed today.',
              'هذه تعريفات مسودة للمراجعة، وليست أسعارًا فعلية. لا تُقيَّد أي مؤسسة ولا يُحصَّل منها شيء اليوم.',
            ),
          )}
        </AvailabilityBanner>
      }
      actions={
        <Button size="sm" variant="primary" disabledReason={pending}>
          {tx(L('New plan', 'خطة جديدة'))}
        </Button>
      }
    >
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {PLANS.map((p) => (
          <Card key={p.name.en} className="flex flex-col p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-h3 text-text">{tx(p.name)}</h2>
              <Badge tone={p.status === 'active' ? 'success' : 'neutral'} dot>
                {p.status === 'active' ? tx(L('Active', 'نشطة')) : tx(L('Draft', 'مسودة'))}
              </Badge>
            </div>
            <dl className="mt-4 space-y-2 text-body-sm">
              {p.limits.map(([k, v]) => (
                <div key={k.en} className="flex justify-between">
                  <dt className="text-text-muted">{tx(k)}</dt>
                  <dd className="tabular font-medium text-text">{v}</dd>
                </div>
              ))}
            </dl>
            <ul className="mt-4 space-y-1 border-t border-border pt-3 text-caption text-text-muted">
              {p.features.map((f) => (
                <li key={f.en}>{tx(f)}</li>
              ))}
            </ul>
          </Card>
        ))}
      </div>
    </ConsolePage>
  );
}

/* ───────────────────────── Health ───────────────────────── */

function HealthPage() {
  const { tx, locale } = useLocale();
  const [auto, setAuto] = useState(true);
  const { live, ready, apiUp, dbUp } = useHealth(auto ? 30_000 : undefined);
  const uptime = live.data?.uptimeSeconds;
  const planned: [LText, LText][] = [
    [
      L('Object storage', 'التخزين'),
      L(
        'The API has no storage readiness check yet.',
        'لا يوجد فحص جاهزية للتخزين في واجهة البرمجة بعد.',
      ),
    ],
    [
      L('Background jobs', 'المهام الخلفية'),
      L(
        'Queue depth and failures — job system arrives in Step 8.',
        'عمق الطابور والإخفاقات — نظام المهام يصل في الخطوة 8.',
      ),
    ],
    [
      L('Error trends', 'اتجاهات الأخطاء'),
      L(
        '5xx rate and top error codes — needs a metrics pipeline.',
        'معدل أخطاء 5xx وأكثر الأكواد — يحتاج خط قياس.',
      ),
    ],
    [
      L('Performance', 'الأداء'),
      L(
        'p50/p95 latency per route group — needs a metrics pipeline.',
        'زمن الاستجابة p50/p95 — يحتاج خط قياس.',
      ),
    ],
    [
      L('Email delivery', 'إرسال البريد'),
      L('Last send status and bounce rate.', 'حالة آخر إرسال ومعدل الارتداد.'),
    ],
  ];
  return (
    <ConsolePage
      title={L('System health', 'سلامة النظام')}
      description={L(
        'Live status from the API. Shows status and latency only — never hosts, credentials or environment values.',
        'حالة مباشرة من واجهة البرمجة. تعرض الحالة وزمن الاستجابة فقط — ولا تعرض المضيفين أو بيانات الدخول أو قيم البيئة.',
      )}
      banner={false}
      actions={
        <span className="flex items-center gap-3">
          <Switch
            checked={auto}
            onCheckedChange={setAuto}
            label={tx(L('Auto-refresh (30 s)', 'تحديث تلقائي (30 ث)'))}
          />
          <Button
            size="sm"
            loading={ready.isFetching || live.isFetching}
            onClick={() => {
              void live.refetch();
              void ready.refetch();
            }}
          >
            {tx(L('Recheck', 'إعادة الفحص'))}
          </Button>
        </span>
      }
    >
      <div className="grid gap-6 lg:grid-cols-2" aria-live="polite">
        <Card>
          <CardHeader
            title={tx(L('API', 'واجهة البرمجة'))}
            description={<span className="font-mono">GET /health</span>}
            meta={
              <Badge tone="success" dot>
                {tx(L('Live', 'مباشر'))}
              </Badge>
            }
          />
          <CardBody className="space-y-3">
            <StatusLine
              up={apiUp}
              upText={tx(L('Operational', 'يعمل'))}
              downText={tx(L('Unreachable', 'لا يمكن الوصول'))}
            />
            <DescriptionList
              items={[
                {
                  label: tx(L('Version', 'الإصدار')),
                  value: live.data ? <Ltr mono>{live.data.version}</Ltr> : '—',
                },
                {
                  label: tx(L('Uptime', 'مدة التشغيل')),
                  value:
                    uptime !== undefined
                      ? `${formatNumber(Math.floor(uptime / 3600), locale)} h ${formatNumber(Math.floor((uptime % 3600) / 60), locale)} m`
                      : '—',
                },
                {
                  label: tx(L('Checked', 'آخر فحص')),
                  value: live.dataUpdatedAt
                    ? formatTime(new Date(live.dataUpdatedAt), locale)
                    : '—',
                },
              ]}
            />
          </CardBody>
        </Card>
        <Card>
          <CardHeader
            title={tx(L('Database', 'قاعدة البيانات'))}
            description={<span className="font-mono">GET /health/ready</span>}
            meta={
              <Badge tone="success" dot>
                {tx(L('Live', 'مباشر'))}
              </Badge>
            }
          />
          <CardBody className="space-y-3">
            <StatusLine
              up={dbUp}
              upText={tx(L('Operational', 'يعمل'))}
              downText={tx(L('Unavailable', 'غير متاح'))}
            />
            <DescriptionList
              items={[
                {
                  label: tx(L('Readiness', 'الجاهزية')),
                  value: ready.data
                    ? ready.data.status === 'ready'
                      ? tx(L('Ready', 'جاهز'))
                      : tx(L('Not ready', 'غير جاهز'))
                    : '—',
                },
                {
                  label: tx(L('Latency', 'زمن الاستجابة')),
                  value:
                    ready.data?.checks.database.latencyMs !== undefined
                      ? `${formatNumber(ready.data.checks.database.latencyMs, 'en')} ms`
                      : '—',
                },
                {
                  label: tx(L('Checked', 'آخر فحص')),
                  value: ready.dataUpdatedAt
                    ? formatTime(new Date(ready.dataUpdatedAt), locale)
                    : '—',
                },
              ]}
            />
          </CardBody>
        </Card>
      </div>
      {apiUp === false && (
        <Notice
          tone="danger"
          title={tx(L('API not reachable', 'لا يمكن الوصول إلى واجهة البرمجة'))}
        >
          {tx(
            L('Start it with “pnpm dev”, then recheck.', 'شغّلها بالأمر «pnpm dev» ثم أعد الفحص.'),
          )}
        </Notice>
      )}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {planned.map(([title, body]) => (
          <Card key={title.en} className="p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-h3 text-text">{tx(title)}</h2>
              <Badge>{tx(L('Not monitored', 'غير مُراقب'))}</Badge>
            </div>
            <p className="mt-2 text-body-sm text-text-muted">{tx(body)}</p>
          </Card>
        ))}
      </div>
    </ConsolePage>
  );
}

/* ───────────────────────── Incidents ───────────────────────── */

function IncidentsPage() {
  const { tx } = useLocale();
  const pending = useConsolePending();
  const [en, setEn] = useState('');
  const [ar, setAr] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [ok, setOk] = useState(false);
  return (
    <ConsolePage
      title={L('Incidents & maintenance', 'الحوادث والصيانة')}
      description={L(
        'Incident log, scheduled maintenance and status messages shown to every workspace.',
        'سجل الحوادث والصيانة المجدولة ورسائل الحالة التي تظهر لكل مساحة عمل.',
      )}
    >
      <Card>
        <CardHeader
          title={tx(L('Incidents', 'الحوادث'))}
          actions={
            <Button size="sm" icon={Siren} disabledReason={pending}>
              {tx(L('Declare incident', 'إعلان حادثة'))}
            </Button>
          }
        />
        <EmptyState
          compact
          framed={false}
          icon={Siren}
          title={tx(L('No incidents recorded', 'لا توجد حوادث مسجلة'))}
        />
      </Card>
      <Card>
        <CardHeader
          title={tx(L('Status message', 'رسالة الحالة'))}
          description={tx(
            L(
              'Shown as a banner in every workspace. Both languages are required.',
              'تظهر كشريط في كل مساحة عمل. اللغتان مطلوبتان.',
            ),
          )}
        />
        <CardBody className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Field
              label={tx(L('Message (English)', 'الرسالة (بالإنجليزية)'))}
              required
              error={errors.en}
            >
              <Textarea
                dir="ltr"
                lang="en"
                rows={3}
                value={en}
                onChange={(e) => setEn(e.target.value)}
              />
            </Field>
            <Field
              label={tx(L('Message (Arabic)', 'الرسالة (بالعربية)'))}
              required
              error={errors.ar}
            >
              <Textarea
                dir="rtl"
                lang="ar"
                rows={3}
                value={ar}
                onChange={(e) => setAr(e.target.value)}
              />
            </Field>
          </div>
          {ok && (
            <Notice tone="success">
              {tx(
                L(
                  'Both messages are valid. Publishing connects with the console API.',
                  'الرسالتان صالحتان. النشر يُربط مع واجهة وحدة التحكم.',
                ),
              )}
            </Notice>
          )}
          <div className="flex justify-end gap-2">
            <Button
              onClick={() => {
                const e: Record<string, string> = {};
                if (en.trim().length < 10)
                  e.en = tx(L('Write at least 10 characters.', 'اكتب 10 أحرف على الأقل.'));
                if (ar.trim().length < 10)
                  e.ar = tx(L('Write at least 10 characters.', 'اكتب 10 أحرف على الأقل.'));
                setErrors(e);
                setOk(Object.keys(e).length === 0);
              }}
            >
              {tx(L('Check message', 'تحقق من الرسالة'))}
            </Button>
            <Button
              variant="primary"
              icon={Megaphone}
              disabledReason={
                ok ? pending : tx(L('Check the message first', 'تحقق من الرسالة أولًا'))
              }
            >
              {tx(L('Publish', 'نشر'))}
            </Button>
          </div>
        </CardBody>
      </Card>
    </ConsolePage>
  );
}

/* ───────────────────────── Audit ───────────────────────── */

function ConsoleAuditPage() {
  const { tx } = useLocale();
  const streams: [string, LText][] = [
    ['all', L('All events', 'كل الأحداث')],
    ['admin', L('Admin actions', 'إجراءات المسؤولين')],
    ['auth', L('Authentication', 'المصادقة')],
    ['permissions', L('Permission changes', 'تغييرات الصلاحيات')],
    ['status', L('Organization status', 'حالة المؤسسات')],
    ['security', L('Security events', 'الأحداث الأمنية')],
    ['support', L('Support access', 'وصول الدعم')],
  ];
  return (
    <ConsolePage
      title={L('Audit & security', 'التدقيق والأمان')}
      description={L(
        'Append-only record of every platform-level action. There are no edit or delete controls.',
        'سجل إلحاقي لكل إجراء على مستوى المنصة. لا توجد أدوات تعديل أو حذف.',
      )}
    >
      <Notice
        tone="warning"
        icon={ShieldAlert}
        title={tx(L('MFA is not enforced yet', 'التحقق متعدد العوامل غير مُطبّق بعد'))}
      >
        {tx(
          L(
            'Console access will require MFA. Until authentication exists, nothing here is protected by sign-in.',
            'سيتطلب الوصول لوحدة التحكم التحقق متعدد العوامل. حتى تتوفر المصادقة، لا شيء هنا محمي بتسجيل الدخول.',
          ),
        )}
      </Notice>
      <Tabs
        label={tx(L('Audit streams', 'مسارات التدقيق'))}
        param="stream"
        tabs={streams.map(([value, label]) => ({
          value,
          label: tx(label),
          content: (
            <Card>
              <div className="overflow-x-auto">
                <table className="w-full text-body-sm">
                  <caption className="sr-only">{tx(label)}</caption>
                  <thead className="bg-surface-sunken">
                    <tr>
                      {[
                        L('Time (UTC)', 'الوقت (UTC)'),
                        L('Actor', 'المنفّذ'),
                        L('Action', 'الإجراء'),
                        L('Target', 'الهدف'),
                        L('Result', 'النتيجة'),
                        L('Request id', 'معرّف الطلب'),
                      ].map((h) => (
                        <th
                          key={h.en}
                          scope="col"
                          className="h-10 px-3 text-start text-caption font-medium text-text-muted first:ps-5"
                        >
                          {tx(h)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                </table>
              </div>
              <EmptyState
                compact
                framed={false}
                title={tx(
                  L(
                    'No events — audit stream not connected',
                    'لا توجد أحداث — مسار التدقيق غير متصل',
                  ),
                )}
                body={tx(
                  L(
                    'Events appear here once the console API exists. Export is itself audited.',
                    'تظهر الأحداث هنا عند توفر واجهة وحدة التحكم. التصدير نفسه يُسجَّل في التدقيق.',
                  ),
                )}
              />
            </Card>
          ),
        }))}
      />
    </ConsolePage>
  );
}

/* ───────────────────────── Support access ───────────────────────── */

function SupportAccessPage() {
  const { tx } = useLocale();
  const [open, setOpen] = useState(false);
  const rules: [LText, LText][] = [
    [
      L('Explicit authorization', 'تفويض صريح'),
      L(
        'The tenant Owner approves. Emergencies need a second administrator and an incident id; the Owner is notified immediately.',
        'يعتمده مالك المؤسسة. الطوارئ تتطلب مسؤولًا ثانيًا ورقم حادثة؛ ويُخطر المالك فورًا.',
      ),
    ],
    [
      L('Reason and scope', 'سبب ونطاق'),
      L(
        'A ticket reference, a written reason and read-only scopes.',
        'مرجع تذكرة وسبب مكتوب ونطاقات قراءة فقط.',
      ),
    ],
    [
      L('Expiry', 'انتهاء'),
      L(
        '15 minutes to 24 hours. Ends automatically; no extensions.',
        'من 15 دقيقة إلى 24 ساعة. تنتهي تلقائيًا دون تمديد.',
      ),
    ],
    [
      L('Visible and audited', 'مرئي ومُدقَّق'),
      L(
        'The organization sees a banner while access is active. Every request, approval and read is logged in both audit logs.',
        'ترى المؤسسة شريطًا أثناء فترة الوصول. يُسجَّل كل طلب واعتماد وقراءة في سجلي التدقيق.',
      ),
    ],
  ];
  return (
    <ConsolePage
      title={L('Support access', 'وصول الدعم')}
      description={L(
        'The only path from the console to tenant data — never implicit.',
        'المسار الوحيد من وحدة التحكم إلى بيانات المستأجر — ولا يكون ضمنيًا أبدًا.',
      )}
      actions={
        <Button size="sm" variant="primary" icon={KeyRound} onClick={() => setOpen(true)}>
          {tx(L('Request access', 'طلب وصول'))}
        </Button>
      }
    >
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {rules.map(([t, b]) => (
          <Card key={t.en} className="p-5">
            <h2 className="text-h3 text-text">{tx(t)}</h2>
            <p className="mt-1.5 text-body-sm text-text-muted">{tx(b)}</p>
          </Card>
        ))}
      </div>
      <Tabs
        label={tx(L('Support access', 'وصول الدعم'))}
        tabs={[
          {
            value: 'requests',
            label: tx(L('Requests', 'الطلبات')),
            content: (
              <Card>
                <EmptyState
                  icon={KeyRound}
                  title={tx(L('No pending requests', 'لا توجد طلبات معلّقة'))}
                />
              </Card>
            ),
          },
          {
            value: 'active',
            label: tx(L('Active grants', 'الصلاحيات النشطة')),
            content: (
              <Card>
                <EmptyState
                  icon={Clock}
                  title={tx(L('No active grants', 'لا توجد صلاحيات نشطة'))}
                  body={tx(
                    L(
                      'No administrator can read any organization’s data right now.',
                      'لا يستطيع أي مسؤول قراءة بيانات أي مؤسسة الآن.',
                    ),
                  )}
                />
              </Card>
            ),
          },
          {
            value: 'history',
            label: tx(L('History', 'السجل')),
            content: (
              <Card>
                <EmptyState icon={ListChecks} title={tx(L('No history yet', 'لا يوجد سجل بعد'))} />
              </Card>
            ),
          },
        ]}
      />
      <SupportAccessDialog open={open} onOpenChange={setOpen} />
    </ConsolePage>
  );
}

/* ───────────────────────── Platform admins ───────────────────────── */

function AdminsPage() {
  const { tx } = useLocale();
  const pending = useConsolePending();
  return (
    <ConsolePage
      title={L('Platform administrators', 'مسؤولو المنصة')}
      description={L(
        'Who holds platform administration. Granting needs a second administrator; the last administrator cannot be revoked.',
        'من يملك إدارة المنصة. المنح يتطلب مسؤولًا ثانيًا؛ ولا يمكن سحب صلاحية آخر مسؤول.',
      )}
      actions={
        <Button size="sm" variant="primary" icon={UserCog} disabledReason={pending}>
          {tx(L('Grant administrator', 'منح صلاحية مسؤول'))}
        </Button>
      }
    >
      <Card>
        <EmptyState
          icon={UserCog}
          title={tx(L('Administrator list not connected', 'قائمة المسؤولين غير متصلة'))}
          body={tx(
            L(
              'Administrators are accounts with users.is_platform_admin set in the database (migration 002). The list connects with the console API.',
              'المسؤولون هم الحسابات التي تحمل users.is_platform_admin في قاعدة البيانات (الترحيل 002). تُربط القائمة مع واجهة وحدة التحكم.',
            ),
          )}
        />
      </Card>
    </ConsolePage>
  );
}

/* ───────────────────────── Configuration ───────────────────────── */

function ConfigPage() {
  const { tx } = useLocale();
  const pending = useConsolePending();
  const [registration, setRegistration] = useState('invite');
  return (
    <ConsolePage
      title={L('Platform configuration', 'إعدادات المنصة')}
      description={L(
        'Global settings that apply to every organization. Every change requires a reason and is audited.',
        'إعدادات عامة تنطبق على كل المؤسسات. كل تغيير يتطلب سببًا ويُسجَّل.',
      )}
    >
      <Tabs
        label={tx(L('Configuration sections', 'أقسام الإعدادات'))}
        param="section"
        tabs={[
          {
            value: 'global',
            label: tx(L('Global', 'عام')),
            content: (
              <Card>
                <CardBody className="space-y-4 pt-5">
                  <Field label={tx(L('Registration', 'التسجيل'))}>
                    <NativeSelect
                      value={registration}
                      onChange={(e) => setRegistration(e.target.value)}
                      className="sm:w-72"
                    >
                      <option value="open">{tx(L('Open to anyone', 'مفتوح للجميع'))}</option>
                      <option value="invite">{tx(L('Invitation only', 'بالدعوة فقط'))}</option>
                    </NativeSelect>
                  </Field>
                  <Field
                    label={tx(L('Minimum password length', 'الحد الأدنى لطول كلمة المرور'))}
                    hint={tx(
                      L(
                        'The policy is decided with authentication (Step 1).',
                        'تُحدَّد السياسة مع المصادقة (الخطوة 1).',
                      ),
                    )}
                  >
                    <TextInput dir="ltr" inputMode="numeric" placeholder="—" className="sm:w-32" />
                  </Field>
                  <div className="flex justify-end">
                    <Button variant="primary" disabledReason={pending}>
                      {tx(L('Save with reason…', 'حفظ مع ذكر السبب…'))}
                    </Button>
                  </div>
                </CardBody>
              </Card>
            ),
          },
          {
            value: 'flags',
            label: tx(L('Feature flags', 'مفاتيح المزايا')),
            content: (
              <Card>
                <EmptyState
                  title={tx(L('No feature flags defined', 'لا توجد مفاتيح مزايا معرّفة'))}
                  body={pending}
                />
              </Card>
            ),
          },
          {
            value: 'industries',
            label: tx(L('Industries', 'القطاعات')),
            content: (
              <Card>
                <ul className="divide-y divide-border">
                  {INDUSTRIES.map((i) => (
                    <li key={i.id} className="flex items-center gap-3 px-5 py-3">
                      <i.icon className="size-5 text-primary" aria-hidden="true" />
                      <span className="flex-1">
                        <span className="block text-body-sm font-medium text-text">
                          {tx(i.name)}
                        </span>
                        <span className="text-caption text-text-muted">{tx(i.short)}</span>
                      </span>
                      <Badge variant="outline">{tx(L('Step 2', 'الخطوة 2'))}</Badge>
                    </li>
                  ))}
                </ul>
              </Card>
            ),
          },
          {
            value: 'email',
            label: tx(L('Email delivery', 'إرسال البريد')),
            content: (
              <Card>
                <CardBody className="space-y-3 pt-5">
                  <DescriptionList
                    items={[
                      {
                        label: tx(L('Provider', 'المزوّد')),
                        value: tx(
                          L(
                            'Not connected (Mailpit in development)',
                            'غير متصل (Mailpit في التطوير)',
                          ),
                        ),
                      },
                      {
                        label: tx(L('Credentials', 'بيانات الدخول')),
                        value: tx(L('Never displayed — status only', 'لا تُعرض أبدًا — الحالة فقط')),
                      },
                    ]}
                  />
                  <Button size="sm" icon={Mail} disabledReason={pending}>
                    {tx(L('Send test email to me', 'إرسال بريد تجريبي إليّ'))}
                  </Button>
                </CardBody>
              </Card>
            ),
          },
          {
            value: 'branding',
            label: tx(L('Branding', 'الهوية')),
            content: (
              <Card>
                <CardBody className="space-y-3 pt-5">
                  <DescriptionList
                    items={[
                      { label: tx(L('Platform name', 'اسم المنصة')), value: 'ScanFlow' },
                      {
                        label: tx(L('Naming decision', 'قرار التسمية')),
                        value: tx(L('Pending owner approval', 'بانتظار موافقة المالكين')),
                      },
                    ]}
                  />
                  <Notice tone="neutral">
                    {tx(
                      L(
                        'Credits and project attribution are locked and cannot be removed from the product.',
                        'الاعتمادات ونسبة المشروع مقفلة ولا يمكن إزالتها من المنتج.',
                      ),
                    )}
                  </Notice>
                </CardBody>
              </Card>
            ),
          },
          {
            value: 'locales',
            label: tx(L('Locales', 'اللغات')),
            content: (
              <Card>
                <CardBody className="pt-5">
                  <DescriptionList
                    items={[
                      {
                        label: 'العربية (ar)',
                        value: (
                          <Badge tone="success" dot>
                            {tx(L('Enabled · RTL', 'مفعّلة · من اليمين لليسار'))}
                          </Badge>
                        ),
                      },
                      {
                        label: 'English (en)',
                        value: (
                          <Badge tone="success" dot>
                            {tx(L('Enabled · LTR', 'مفعّلة · من اليسار لليمين'))}
                          </Badge>
                        ),
                      },
                      {
                        label: tx(L('Digits', 'الأرقام')),
                        value: tx(L('Western (0–9) in both languages', 'غربية (0–9) في اللغتين')),
                      },
                    ]}
                  />
                </CardBody>
              </Card>
            ),
          },
        ]}
      />
    </ConsolePage>
  );
}

/* ───────────────────────── Routes ───────────────────────── */

export const CONSOLE_ROUTES: RouteObject[] = [
  { index: true, element: <ConsoleOverview /> },
  { path: 'organizations', element: <OrganizationsPage /> },
  { path: 'organizations/:orgId', element: <OrganizationDetailPage /> },
  { path: 'users', element: <UsersPage /> },
  { path: 'users/:userId', element: <UserDetailPage /> },
  { path: 'plans', element: <PlansPage /> },
  {
    path: 'subscriptions',
    element: (
      <PlannedPage
        title={L('Subscriptions', 'الاشتراكات')}
        description={L(
          'Per-organization subscription status and plan changes.',
          'حالة اشتراك كل مؤسسة وتغييرات الخطط.',
        )}
        phase={3}
        reason={L(
          'Billing is planned for Phase 3. No payment provider is connected and no payments are processed or simulated.',
          'الفوترة مخططة للمرحلة 3. لا يوجد مزوّد دفع متصل ولا تتم معالجة أي مدفوعات أو محاكاتها.',
        )}
        capabilities={[
          L(
            'Subscriptions table: organization, plan, status, period, seats',
            'جدول الاشتراكات: المؤسسة والخطة والحالة والفترة والمقاعد',
          ),
          L(
            'Upgrade and downgrade with a preview of entitlement changes',
            'الترقية والتخفيض مع معاينة تغييرات الاستحقاقات',
          ),
          L('Billing overview and invoices', 'نظرة عامة على الفوترة والفواتير'),
        ]}
      />
    ),
  },
  { path: 'health', element: <HealthPage /> },
  { path: 'incidents', element: <IncidentsPage /> },
  { path: 'audit', element: <ConsoleAuditPage /> },
  { path: 'support-access', element: <SupportAccessPage /> },
  { path: 'admins', element: <AdminsPage /> },
  { path: 'config', element: <ConfigPage /> },
];

/** Lazily loaded sub-app for /console/* (see app/routes.tsx). */
export function ConsoleApp() {
  return useRoutes([...CONSOLE_ROUTES, { path: '*', element: <NotFoundPage home="/console" /> }]);
}
