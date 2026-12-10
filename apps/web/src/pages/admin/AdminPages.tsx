import { useMemo, useState, type ReactNode } from 'react';
import {
  Link,
  Navigate,
  NavLink,
  Outlet,
  useLocation,
  useRoutes,
  type RouteObject,
} from 'react-router';
import {
  CheckCircle2,
  Circle,
  FileUp,
  MailPlus,
  MoreHorizontal,
  RotateCw,
  ShieldAlert,
  Trash2,
  UserMinus,
  UserRoundCog,
  XCircle,
} from 'lucide-react';
import {
  CAPABILITY_LABELS,
  PERMISSIONS,
  ROLE_LABELS,
  ROLES,
  rolesWith,
  useAccess,
  type Capability,
  type Role,
} from '../../app/access';
import { ADMIN_NAV } from '../../app/navigation';
import { cn } from '../../lib/cn';
import { formatDate, formatDateTime, formatNumber } from '../../lib/format';
import { L, useLocale } from '../../lib/locale';
import {
  SAMPLE_AUDIT,
  SAMPLE_BRANCHES,
  SAMPLE_INVITATIONS,
  SAMPLE_MEMBERS,
} from '../../sample/data';
import { ShellSection, visibleItems } from '../../shells/parts';
import { Button, IconButton } from '../../ui/Button';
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
  RadioCards,
  SearchInput,
  SegmentedControl,
  Switch,
  TextInput,
} from '../../ui/form';
import { Stepper } from '../../ui/misc';
import { ConfirmDialog, Dialog, DialogClose, Menu } from '../../ui/overlay';
import { NotFoundPage } from '../NotFoundPage';
import { PlannedPage } from '../PlannedPage';
import { INDUSTRIES } from '../shared/industries';

type LText = ReturnType<typeof L>;
type Member = (typeof SAMPLE_MEMBERS)[number];

/* ───────────────────────── Layout ───────────────────────── */

/** Organization administration: a secondary navigation inside the workspace shell. */
export function AdminLayout() {
  const { tx } = useLocale();
  const { can } = useAccess();
  const { pathname } = useLocation();
  const items = visibleItems(ADMIN_NAV, can);
  const current = ADMIN_NAV.find((i) => (i.end ? pathname === i.to : pathname.startsWith(i.to)));
  const allowed = !current || items.includes(current);
  if (items.length === 0) {
    return (
      <ShellSection>
        <PermissionState
          roles={rolesWith('org.manage')}
          what={tx(
            L('Organization administration is for Owners.', 'إدارة المؤسسة مخصصة للمالكين.'),
          )}
        />
      </ShellSection>
    );
  }
  return (
    <ShellSection>
      <div className="grid gap-6 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <nav
          aria-label={tx(L('Organization administration', 'إدارة المؤسسة'))}
          className="lg:sticky lg:top-[calc(var(--sf-header)+1.5rem)] lg:self-start"
        >
          <p className="mb-2 hidden px-3 text-overline text-text-subtle uppercase lg:block">
            {tx(L('Administration', 'الإدارة'))}
          </p>
          <ul className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0">
            {items.map((item) => (
              <li key={item.to} className="shrink-0">
                <NavLink
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    cn(
                      'flex items-center gap-2.5 whitespace-nowrap rounded-md px-3 py-2 text-body-sm',
                      isActive
                        ? 'bg-surface-selected font-medium text-text'
                        : 'text-text-muted hover:bg-surface-hover hover:text-text',
                    )
                  }
                >
                  <item.icon className="size-4 shrink-0" aria-hidden="true" />
                  {tx(item.label)}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="min-w-0 space-y-5">
          {allowed ? (
            <Outlet />
          ) : (
            <PermissionState
              roles={current?.capability ? rolesWith(current.capability) : ['owner']}
            />
          )}
        </div>
      </div>
    </ShellSection>
  );
}

function AdminHeader({
  title,
  description,
  step,
  actions,
}: {
  title: LText;
  description: LText;
  step?: number;
  actions?: ReactNode;
}) {
  const { tx } = useLocale();
  return (
    <>
      <PageHeader
        breadcrumbs={[
          { label: tx(L('Administration', 'الإدارة')), to: '/app/admin' },
          { label: tx(title) },
        ]}
        title={tx(title)}
        description={tx(description)}
        status="preview"
        actions={actions}
      />
      {step !== undefined && <AvailabilityBanner step={step} />}
    </>
  );
}

/* ───────────────────────── Overview ───────────────────────── */

function AdminOverview() {
  const { tx, locale } = useLocale();
  const checklist: [LText, boolean, string][] = [
    [L('Organization profile completed', 'استكمال ملف المؤسسة'), true, '/app/admin/profile'],
    [L('Industry template chosen', 'اختيار قالب القطاع'), true, '/app/admin/industry'],
    [L('First branch and locations created', 'إنشاء أول فرع ومواقع'), true, '/app/locations'],
    [L('Team invited', 'دعوة الفريق'), true, '/app/admin/invitations'],
    [L('Inventory rules reviewed', 'مراجعة قواعد المخزون'), false, '/app/admin/inventory'],
    [L('Items imported', 'استيراد الأصناف'), false, '/app/admin/data'],
  ];
  const done = checklist.filter((c) => c[1]).length;
  const byRole = ROLES.map((r) => ({
    role: r,
    count: SAMPLE_MEMBERS.filter((m) => m.role === r && m.status === 'active').length,
  }));
  return (
    <>
      <PageHeader
        title={tx(L('Organization administration', 'إدارة المؤسسة'))}
        description={tx(
          L(
            'Setup, people, access and rules for Al-Shifa Pharmacies.',
            'الإعداد والأشخاص والصلاحيات والقواعد لصيدليات الشفاء.',
          ),
        )}
        status="preview"
        meta={<SampleTag />}
      />
      <AvailabilityBanner step={1} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiTile
          sample
          label={tx(L('Active members', 'الأعضاء النشطون'))}
          value={formatNumber(SAMPLE_MEMBERS.filter((m) => m.status === 'active').length, locale)}
          to="/app/admin/members"
        />
        <KpiTile
          sample
          label={tx(L('Pending invitations', 'دعوات معلّقة'))}
          value={formatNumber(
            SAMPLE_INVITATIONS.filter((i) => i.status === 'pending').length,
            locale,
          )}
          to="/app/admin/invitations"
        />
        <KpiTile
          sample
          label={tx(L('Branches', 'الفروع'))}
          value={formatNumber(SAMPLE_BRANCHES.length, locale)}
          to="/app/admin/branches"
        />
        <KpiTile
          sample
          label={tx(L('Suspended accounts', 'حسابات موقوفة'))}
          value={formatNumber(
            SAMPLE_MEMBERS.filter((m) => m.status === 'suspended').length,
            locale,
          )}
          tone="warning"
        />
      </div>
      <div className="grid gap-6 xl:grid-cols-12">
        <Card className="xl:col-span-7">
          <CardHeader
            title={tx(L('Setup checklist', 'قائمة الإعداد'))}
            description={`${formatNumber(done, locale)} / ${formatNumber(checklist.length, locale)}`}
          />
          <CardBody className="space-y-4">
            <ProgressBar
              value={done}
              max={checklist.length}
              label={tx(L('Setup completeness', 'اكتمال الإعداد'))}
            />
            <ul className="divide-y divide-border">
              {checklist.map(([label, ok, to]) => (
                <li key={label.en}>
                  <Link
                    to={to}
                    className="flex items-center gap-3 py-2.5 text-body-sm hover:underline"
                  >
                    {ok ? (
                      <CheckCircle2 className="size-4 text-success" aria-hidden="true" />
                    ) : (
                      <Circle className="size-4 text-text-subtle" aria-hidden="true" />
                    )}
                    <span className={ok ? 'text-text-muted' : 'font-medium text-text'}>
                      {tx(label)}
                    </span>
                    <span className="sr-only">
                      {ok ? tx(L('(done)', '(تم)')) : tx(L('(to do)', '(مطلوب)'))}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>
        <Card className="xl:col-span-5">
          <CardHeader title={tx(L('Members by role', 'الأعضاء حسب الدور'))} />
          <CardBody>
            <ul className="space-y-3">
              {byRole.map(({ role, count }) => (
                <li key={role} className="flex items-center justify-between text-body-sm">
                  <span className="text-text">{tx(ROLE_LABELS[role])}</span>
                  <span className="tabular font-medium text-text">
                    {formatNumber(count, locale)}
                  </span>
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>
      </div>
      <Card>
        <CardHeader
          title={tx(L('Recent administrative activity', 'آخر الأنشطة الإدارية'))}
          actions={
            <Button size="sm" variant="ghost" asChild>
              <Link to="/app/admin/audit">{tx(L('Audit log', 'سجل التدقيق'))}</Link>
            </Button>
          }
        />
        <ul className="divide-y divide-border">
          {SAMPLE_AUDIT.slice(0, 3).map((a) => (
            <li
              key={a.at}
              className="flex flex-wrap items-center gap-x-3 gap-y-1 px-5 py-3 text-body-sm"
            >
              <span className="font-medium text-text">{a.actor}</span>
              <span className="text-text-muted">{tx(a.action)}</span>
              <Ltr className="text-text">{a.target}</Ltr>
              <span className="ms-auto text-caption text-text-subtle">
                {formatDateTime(a.at, locale)}
              </span>
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}

/* ───────────────────────── Profile ───────────────────────── */

function ProfilePage() {
  const { tx } = useLocale();
  const [values, setValues] = useState({
    name: 'Al-Shifa Pharmacies',
    nameAr: 'صيدليات الشفاء',
    legal: '',
    country: 'EG',
    tz: 'Africa/Cairo',
    currency: 'EGP',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);
  const set = (k: keyof typeof values) => (e: { target: { value: string } }) =>
    setValues((v) => ({ ...v, [k]: e.target.value }));
  return (
    <>
      <AdminHeader
        title={L('Organization profile', 'ملف المؤسسة')}
        description={L(
          'How your organization appears to members, on labels and on reports.',
          'كيف تظهر مؤسستك للأعضاء وعلى الملصقات والتقارير.',
        )}
        step={1}
      />
      <Card>
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            const next: Record<string, string> = {};
            if (values.name.trim().length < 2)
              next.name = tx(L('Enter the English name.', 'أدخل الاسم بالإنجليزية.'));
            if (values.nameAr.trim().length < 2)
              next.nameAr = tx(L('Enter the Arabic name.', 'أدخل الاسم بالعربية.'));
            setErrors(next);
            setSaved(Object.keys(next).length === 0);
          }}
        >
          <CardBody className="grid gap-4 pt-5 md:grid-cols-2">
            <Field
              label={tx(L('Name (English)', 'الاسم (بالإنجليزية)'))}
              required
              error={errors.name}
            >
              <TextInput dir="ltr" value={values.name} onChange={set('name')} />
            </Field>
            <Field
              label={tx(L('Name (Arabic)', 'الاسم (بالعربية)'))}
              required
              error={errors.nameAr}
            >
              <TextInput dir="rtl" lang="ar" value={values.nameAr} onChange={set('nameAr')} />
            </Field>
            <Field
              label={tx(L('Legal name', 'الاسم القانوني'))}
              hint={tx(L('Printed on exported reports.', 'يُطبع على التقارير المُصدّرة.'))}
            >
              <TextInput value={values.legal} onChange={set('legal')} />
            </Field>
            <Field label={tx(L('Country', 'الدولة'))}>
              <NativeSelect value={values.country} onChange={set('country')}>
                <option value="EG">{tx(L('Egypt', 'مصر'))}</option>
                <option value="SA">{tx(L('Saudi Arabia', 'السعودية'))}</option>
                <option value="AE">{tx(L('United Arab Emirates', 'الإمارات'))}</option>
              </NativeSelect>
            </Field>
            <Field
              label={tx(L('Time zone', 'المنطقة الزمنية'))}
              hint={tx(
                L(
                  'Used for count schedules and report periods.',
                  'تُستخدم لمواعيد الجرد وفترات التقارير.',
                ),
              )}
            >
              <NativeSelect value={values.tz} onChange={set('tz')} dir="ltr">
                <option>Africa/Cairo</option>
                <option>Asia/Riyadh</option>
                <option>Asia/Dubai</option>
              </NativeSelect>
            </Field>
            <Field
              label={tx(L('Currency', 'العملة'))}
              hint={tx(
                L(
                  'Changing currency does not convert existing values.',
                  'تغيير العملة لا يحوّل القيم الحالية.',
                ),
              )}
            >
              <NativeSelect value={values.currency} onChange={set('currency')} dir="ltr">
                <option>EGP</option>
                <option>SAR</option>
                <option>AED</option>
              </NativeSelect>
            </Field>
          </CardBody>
          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border px-5 py-4">
            {saved && (
              <div className="me-auto">
                <NotConnectedNotice step={1} />
              </div>
            )}
            <Button type="submit" variant="primary">
              {tx(L('Save changes', 'حفظ التغييرات'))}
            </Button>
          </div>
        </form>
      </Card>
    </>
  );
}

/* ───────────────────────── Members ───────────────────────── */

function RoleBadge({ role }: { role: Role }) {
  const { tx } = useLocale();
  return (
    <Badge
      tone={role === 'owner' ? 'primary' : 'neutral'}
      variant={role === 'owner' ? 'soft' : 'outline'}
    >
      {tx(ROLE_LABELS[role])}
    </Badge>
  );
}

function InviteDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const { tx } = useLocale();
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<Role>('staff');
  const [error, setError] = useState('');
  const [tried, setTried] = useState(false);
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        onOpenChange(o);
        setTried(false);
        setError('');
      }}
      title={tx(L('Invite a member', 'دعوة عضو'))}
      description={tx(
        L(
          'They receive an email link that expires in 7 days.',
          'يتلقى رابطًا عبر البريد تنتهي صلاحيته خلال 7 أيام.',
        ),
      )}
      footer={
        <>
          <DialogClose asChild>
            <Button>{tx(L('Cancel', 'إلغاء'))}</Button>
          </DialogClose>
          <Button
            variant="primary"
            icon={MailPlus}
            onClick={() => {
              const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
              setError(
                ok ? '' : tx(L('Enter a valid email address.', 'أدخل بريدًا إلكترونيًا صحيحًا.')),
              );
              setTried(ok);
            }}
          >
            {tx(L('Send invitation', 'إرسال الدعوة'))}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label={tx(L('Email', 'البريد الإلكتروني'))} required error={error}>
          <TextInput
            type="email"
            dir="ltr"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="off"
          />
        </Field>
        <Field
          label={tx(L('Role', 'الدور'))}
          hint={tx(
            L('Only Owners can invite another Owner.', 'المالكون فقط يمكنهم دعوة مالك آخر.'),
          )}
        >
          <NativeSelect value={role} onChange={(e) => setRole(e.target.value as Role)}>
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {tx(ROLE_LABELS[r])}
              </option>
            ))}
          </NativeSelect>
        </Field>
        {tried && <NotConnectedNotice step={1} />}
      </div>
    </Dialog>
  );
}

function MembersPage() {
  const { tx, locale } = useLocale();
  const unavailable = useUnavailable();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<'all' | 'active' | 'suspended'>('all');
  const [invite, setInvite] = useState(false);
  const [changing, setChanging] = useState<Member | null>(null);
  const [suspending, setSuspending] = useState<Member | null>(null);
  const owners = SAMPLE_MEMBERS.filter((m) => m.role === 'owner' && m.status === 'active').length;
  const isLastOwner = (m: Member) => m.role === 'owner' && owners <= 1;
  const lastOwnerReason = tx(
    L(
      'An organization must keep at least one active Owner.',
      'يجب أن تحتفظ المؤسسة بمالك نشط واحد على الأقل.',
    ),
  );
  const rows = SAMPLE_MEMBERS.filter(
    (m) =>
      (status === 'all' || m.status === status) &&
      (m.name.toLowerCase().includes(query.toLowerCase()) || m.email.includes(query.toLowerCase())),
  );
  const branchLabel = (b: string) =>
    b === '*'
      ? tx(L('All branches', 'كل الفروع'))
      : b
          .split(',')
          .map((id) => tx(SAMPLE_BRANCHES.find((x) => x.id === id)?.name ?? L(id, id)))
          .join('، ');
  const columns: Column<Member>[] = [
    {
      id: 'name',
      header: tx(L('Member', 'العضو')),
      sortValue: (m) => m.name,
      cell: (m) => (
        <span className="flex items-center gap-3">
          <Avatar name={m.name} size="sm" />
          <span>
            <span className="block font-medium text-text">{m.name}</span>
            <Ltr className="text-caption text-text-muted">{m.email}</Ltr>
          </span>
        </span>
      ),
    },
    {
      id: 'role',
      header: tx(L('Role', 'الدور')),
      sortValue: (m) => ROLES.indexOf(m.role),
      cell: (m) => <RoleBadge role={m.role} />,
    },
    {
      id: 'branches',
      header: tx(L('Branch access', 'صلاحية الفروع')),
      cell: (m) => <span className="text-text-muted">{branchLabel(m.branches)}</span>,
      minWidth: 'lg',
    },
    {
      id: 'status',
      header: tx(L('Status', 'الحالة')),
      sortValue: (m) => m.status,
      cell: (m) =>
        m.status === 'active' ? (
          <Badge tone="success" dot>
            {tx(L('Active', 'نشط'))}
          </Badge>
        ) : (
          <Badge tone="warning" dot>
            {tx(L('Suspended', 'موقوف'))}
          </Badge>
        ),
    },
    {
      id: 'last',
      header: tx(L('Last active', 'آخر نشاط')),
      sortValue: (m) => m.lastActive,
      cell: (m) => <span className="text-text-muted">{formatDateTime(m.lastActive, locale)}</span>,
      minWidth: 'xl',
    },
    {
      id: 'actions',
      header: '',
      align: 'end',
      cell: (m) => (
        <Menu
          label={`${tx(L('Actions for', 'إجراءات'))} ${m.name}`}
          align="end"
          trigger={
            <IconButton
              size="sm"
              variant="ghost"
              icon={MoreHorizontal}
              label={`${tx(L('Actions for', 'إجراءات'))} ${m.name}`}
              hideTooltip
            />
          }
          items={[
            {
              label: tx(L('Change role', 'تغيير الدور')),
              icon: UserRoundCog,
              onSelect: () => setChanging(m),
              disabled: isLastOwner(m),
              hint: isLastOwner(m) ? lastOwnerReason : undefined,
            },
            m.status === 'active'
              ? {
                  label: tx(L('Suspend', 'إيقاف')),
                  icon: UserMinus,
                  onSelect: () => setSuspending(m),
                  disabled: isLastOwner(m),
                  hint: isLastOwner(m) ? lastOwnerReason : undefined,
                }
              : {
                  label: tx(L('Reactivate', 'إعادة التفعيل')),
                  icon: RotateCw,
                  disabled: true,
                  hint: unavailable(1),
                },
            'separator',
            {
              label: tx(L('Remove from organization', 'إزالة من المؤسسة')),
              icon: Trash2,
              danger: true,
              disabled: true,
              hint: isLastOwner(m) ? lastOwnerReason : unavailable(1),
            },
          ]}
        />
      ),
    },
  ];
  return (
    <>
      <AdminHeader
        title={L('Members', 'الأعضاء')}
        description={L(
          'Everyone with access to this organization, their role and the branches they can act in.',
          'كل من لديه وصول إلى هذه المؤسسة، ودوره، والفروع التي يمكنه العمل فيها.',
        )}
        step={1}
        actions={
          <Button variant="primary" size="sm" icon={MailPlus} onClick={() => setInvite(true)}>
            {tx(L('Invite member', 'دعوة عضو'))}
          </Button>
        }
      />
      <Card>
        <div className="flex flex-wrap items-center gap-3 border-b border-border p-4">
          <SearchInput
            label={tx(L('Search members', 'البحث في الأعضاء'))}
            value={query}
            onChange={setQuery}
            placeholder={tx(L('Name or email', 'الاسم أو البريد'))}
            className="w-full sm:w-64"
          />
          <SegmentedControl
            label={tx(L('Status', 'الحالة'))}
            value={status}
            onValueChange={setStatus}
            options={[
              { value: 'all', label: tx(L('All', 'الكل')) },
              { value: 'active', label: tx(L('Active', 'نشط')) },
              { value: 'suspended', label: tx(L('Suspended', 'موقوف')) },
            ]}
          />
          <SampleTag className="ms-auto" />
        </div>
        <DataTable
          caption={tx(L('Members', 'الأعضاء'))}
          data={rows}
          columns={columns}
          getRowId={(m) => m.email}
          mobileCard={(m) => (
            <div className="flex items-center gap-3">
              <Avatar name={m.name} size="sm" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-body-sm font-medium">{m.name}</span>
                <span className="text-caption text-text-muted">{tx(ROLE_LABELS[m.role])}</span>
              </span>
              {m.status === 'suspended' && (
                <Badge tone="warning">{tx(L('Suspended', 'موقوف'))}</Badge>
              )}
            </div>
          )}
          empty={<EmptyState compact title={tx(L('No members match', 'لا يوجد أعضاء مطابقون'))} />}
        />
      </Card>
      <InviteDialog open={invite} onOpenChange={setInvite} />
      <Dialog
        open={changing !== null}
        onOpenChange={(o) => !o && setChanging(null)}
        title={tx(L('Change role', 'تغيير الدور'))}
        description={changing?.name}
        footer={
          <>
            <DialogClose asChild>
              <Button>{tx(L('Cancel', 'إلغاء'))}</Button>
            </DialogClose>
            <Button variant="primary" disabledReason={unavailable(1)}>
              {tx(L('Save role', 'حفظ الدور'))}
            </Button>
          </>
        }
      >
        {changing && (
          <RadioCards<Role>
            label={tx(L('Role', 'الدور'))}
            value={changing.role}
            onValueChange={(role) => setChanging({ ...changing, role })}
            columns={1}
            options={ROLES.map((r) => ({
              value: r,
              title: tx(ROLE_LABELS[r]),
              description: (Object.keys(PERMISSIONS[r]) as Capability[])
                .slice(0, 3)
                .map((c) => tx(CAPABILITY_LABELS[c]))
                .join(' · '),
            }))}
          />
        )}
      </Dialog>
      <ConfirmDialog
        open={suspending !== null}
        onOpenChange={(o) => !o && setSuspending(null)}
        title={`${tx(L('Suspend', 'إيقاف'))} ${suspending?.name ?? ''}?`}
        consequence={tx(
          L(
            'They are signed out everywhere and cannot access this organization until reactivated. Their history stays in the ledger and audit log.',
            'سيُسجَّل خروجهم من كل مكان ولن يمكنهم الوصول إلى المؤسسة حتى إعادة التفعيل. يبقى سجلهم في دفتر الحركات وسجل التدقيق.',
          ),
        )}
        confirmLabel={tx(L('Suspend member', 'إيقاف العضو'))}
        requireReason
        disabledReason={unavailable(1)}
        onConfirm={() => undefined}
      />
    </>
  );
}

/* ───────────────────────── Invitations ───────────────────────── */

function InvitationsPage() {
  const { tx, locale } = useLocale();
  const unavailable = useUnavailable();
  const [invite, setInvite] = useState(false);
  type Inv = (typeof SAMPLE_INVITATIONS)[number];
  return (
    <>
      <AdminHeader
        title={L('Invitations', 'الدعوات')}
        description={L(
          'Pending and expired invitations. Accepted ones become members.',
          'الدعوات المعلّقة والمنتهية. المقبولة تتحول إلى أعضاء.',
        )}
        step={1}
        actions={
          <Button variant="primary" size="sm" icon={MailPlus} onClick={() => setInvite(true)}>
            {tx(L('Invite member', 'دعوة عضو'))}
          </Button>
        }
      />
      <Card>
        <CardHeader title={tx(L('Invitations', 'الدعوات'))} meta={<SampleTag />} />
        <DataTable<Inv>
          caption={tx(L('Invitations', 'الدعوات'))}
          data={SAMPLE_INVITATIONS}
          getRowId={(i) => i.email}
          columns={[
            {
              id: 'email',
              header: tx(L('Email', 'البريد')),
              sortValue: (i) => i.email,
              cell: (i) => <Ltr className="font-medium">{i.email}</Ltr>,
            },
            {
              id: 'role',
              header: tx(L('Role', 'الدور')),
              cell: (i) => <RoleBadge role={i.role} />,
            },
            {
              id: 'by',
              header: tx(L('Invited by', 'دعاه')),
              cell: (i) => i.invitedBy,
              minWidth: 'lg',
            },
            {
              id: 'expires',
              header: tx(L('Expires', 'تنتهي')),
              sortValue: (i) => i.expires,
              cell: (i) => formatDate(i.expires, locale),
              minWidth: 'md',
            },
            {
              id: 'status',
              header: tx(L('Status', 'الحالة')),
              cell: (i) =>
                i.status === 'pending' ? (
                  <Badge tone="primary" dot>
                    {tx(L('Pending', 'معلّقة'))}
                  </Badge>
                ) : (
                  <Badge tone="neutral" dot>
                    {tx(L('Expired', 'منتهية'))}
                  </Badge>
                ),
            },
            {
              id: 'actions',
              header: '',
              align: 'end',
              cell: (i) => (
                <span className="inline-flex gap-1">
                  <Button size="sm" variant="ghost" icon={RotateCw} disabledReason={unavailable(1)}>
                    {tx(L('Resend', 'إعادة إرسال'))}
                  </Button>
                  {i.status === 'pending' && (
                    <Button
                      size="sm"
                      variant="ghost"
                      icon={XCircle}
                      disabledReason={unavailable(1)}
                    >
                      {tx(L('Revoke', 'إلغاء'))}
                    </Button>
                  )}
                </span>
              ),
            },
          ]}
        />
      </Card>
      <InviteDialog open={invite} onOpenChange={setInvite} />
    </>
  );
}

/* ───────────────────────── Roles & permissions ───────────────────────── */

function RolesPage() {
  const { tx } = useLocale();
  const { can } = useAccess();
  const [auditorApproves, setAuditorApproves] = useState(false);
  const [changed, setChanged] = useState(false);
  const caps = Object.keys(CAPABILITY_LABELS) as Capability[];
  const cell = (role: Role, cap: Capability) => {
    const v = PERMISSIONS[role][cap];
    if (v === 'conditional') {
      const on = auditorApproves;
      return on ? (
        <CheckCircle2
          className="mx-auto size-4 text-success"
          aria-label={tx(L('Allowed (organization option on)', 'مسموح (خيار المؤسسة مفعّل)'))}
        />
      ) : (
        <span className="text-caption text-text-subtle">{tx(L('Option', 'خيار'))}</span>
      );
    }
    if (v === 'limited')
      return <span className="text-caption text-warning">{tx(L('Limited', 'محدود'))}</span>;
    return v ? (
      <CheckCircle2
        className="mx-auto size-4 text-success"
        aria-label={tx(L('Allowed', 'مسموح'))}
      />
    ) : (
      <span className="text-text-subtle" aria-label={tx(L('Not allowed', 'غير مسموح'))}>
        —
      </span>
    );
  };
  return (
    <>
      <AdminHeader
        title={L('Roles & permissions', 'الأدوار والصلاحيات')}
        description={L(
          'Five fixed roles. This matrix is the real product policy, not sample data.',
          'خمسة أدوار ثابتة. هذه المصفوفة هي سياسة المنتج الفعلية وليست بيانات عيّنة.',
        )}
      />
      <Notice
        tone="info"
        icon={ShieldAlert}
        title={tx(L('Enforced on the server', 'تُطبّق على الخادم'))}
      >
        {tx(
          L(
            'Hiding a button here is only a convenience. The API and PostgreSQL row-level security decide what each role can do.',
            'إخفاء زر هنا مجرد تسهيل. واجهة البرمجة وأمان الصفوف في PostgreSQL هما ما يحدد صلاحيات كل دور.',
          ),
        )}
      </Notice>
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[40rem] text-body-sm">
            <caption className="sr-only">{tx(L('Permission matrix', 'مصفوفة الصلاحيات'))}</caption>
            <thead className="bg-surface-sunken">
              <tr>
                <th
                  scope="col"
                  className="h-10 px-5 text-start text-caption font-medium text-text-muted"
                >
                  {tx(L('Capability', 'الصلاحية'))}
                </th>
                {ROLES.map((r) => (
                  <th
                    key={r}
                    scope="col"
                    className="h-10 px-3 text-center text-caption font-medium text-text-muted"
                  >
                    {tx(ROLE_LABELS[r])}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {caps.map((c) => (
                <tr key={c} className="border-t border-border">
                  <th scope="row" className="h-11 px-5 text-start font-normal text-text">
                    {tx(CAPABILITY_LABELS[c])}
                  </th>
                  {ROLES.map((r) => (
                    <td key={r} className="px-3 text-center">
                      {cell(r, c)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <Card>
        <CardHeader title={tx(L('Organization options', 'خيارات المؤسسة'))} />
        <CardBody className="space-y-4">
          <Switch
            checked={auditorApproves}
            disabled={!can('org.manage')}
            onCheckedChange={(v) => {
              setAuditorApproves(v);
              setChanged(true);
            }}
            label={tx(
              L('Auditors may approve stocktake adjustments', 'يُسمح للمدققين باعتماد تسويات الجرد'),
            )}
            description={tx(
              L(
                'Off by default. Approvers can never approve their own requests.',
                'معطّل افتراضيًا. لا يمكن للمعتمِد اعتماد طلباته الخاصة أبدًا.',
              ),
            )}
          />
          {changed && <NotConnectedNotice step={1} />}
        </CardBody>
      </Card>
    </>
  );
}

/* ───────────────────────── Branch access ───────────────────────── */

function BranchesPage() {
  const { tx } = useLocale();
  const [matrix, setMatrix] = useState<Record<string, string[]>>(() =>
    Object.fromEntries(
      SAMPLE_MEMBERS.map((m) => [
        m.email,
        m.branches === '*' ? SAMPLE_BRANCHES.map((b) => b.id) : m.branches.split(','),
      ]),
    ),
  );
  const [dirty, setDirty] = useState(false);
  const [saved, setSaved] = useState(false);
  return (
    <>
      <AdminHeader
        title={L('Branch access', 'صلاحيات الفروع')}
        description={L(
          'Which branches each member can act in. Owners always have every branch.',
          'الفروع التي يمكن لكل عضو العمل فيها. للمالكين كل الفروع دائمًا.',
        )}
        step={1}
      />
      <Card>
        <CardHeader title={tx(L('Access matrix', 'مصفوفة الوصول'))} meta={<SampleTag />} />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[36rem] text-body-sm">
            <caption className="sr-only">
              {tx(L('Branch access by member', 'صلاحيات الفروع لكل عضو'))}
            </caption>
            <thead className="bg-surface-sunken">
              <tr>
                <th
                  scope="col"
                  className="h-10 px-5 text-start text-caption font-medium text-text-muted"
                >
                  {tx(L('Member', 'العضو'))}
                </th>
                {SAMPLE_BRANCHES.map((b) => (
                  <th
                    key={b.id}
                    scope="col"
                    className="h-10 px-3 text-center text-caption font-medium text-text-muted"
                  >
                    {tx(b.name)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {SAMPLE_MEMBERS.map((m) => (
                <tr key={m.email} className="border-t border-border">
                  <th scope="row" className="h-12 px-5 text-start font-normal">
                    <span className="block font-medium text-text">{m.name}</span>
                    <span className="text-caption text-text-muted">{tx(ROLE_LABELS[m.role])}</span>
                  </th>
                  {SAMPLE_BRANCHES.map((b) => {
                    const checked = matrix[m.email]!.includes(b.id);
                    return (
                      <td key={b.id} className="px-3 text-center">
                        <input
                          type="checkbox"
                          className="size-4 accent-[var(--sf-primary)]"
                          aria-label={`${m.name} — ${tx(b.name)}`}
                          checked={m.role === 'owner' || checked}
                          disabled={m.role === 'owner'}
                          onChange={(e) => {
                            setDirty(true);
                            setSaved(false);
                            setMatrix((x) => ({
                              ...x,
                              [m.email]: e.target.checked
                                ? [...x[m.email]!, b.id]
                                : x[m.email]!.filter((id) => id !== b.id),
                            }));
                          }}
                        />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border px-5 py-4">
          {saved && (
            <div className="me-auto">
              <NotConnectedNotice step={1} />
            </div>
          )}
          <Button variant="primary" disabled={!dirty} onClick={() => setSaved(true)}>
            {tx(L('Save access', 'حفظ الصلاحيات'))}
          </Button>
        </div>
      </Card>
    </>
  );
}

/* ───────────────────────── Industry & templates ───────────────────────── */

function IndustryPage() {
  const { tx } = useLocale();
  const unavailable = useUnavailable();
  const [industry, setIndustry] = useState<string>('pharmacy');
  const current = INDUSTRIES.find((i) => i.id === industry)!;
  return (
    <>
      <AdminHeader
        title={L('Industry & templates', 'القطاع والقوالب')}
        description={L(
          'The template sets vocabulary, default fields, units and tracking for your sector.',
          'يحدد القالب المصطلحات والحقول الافتراضية والوحدات وطريقة التتبع لقطاعك.',
        )}
        step={2}
      />
      <Card>
        <CardBody className="pt-5">
          <RadioCards
            label={tx(L('Industry template', 'قالب القطاع'))}
            value={industry}
            onValueChange={setIndustry}
            columns={4}
            options={INDUSTRIES.map((i) => ({
              value: i.id,
              title: tx(i.name),
              description: tx(i.short),
              icon: i.icon,
            }))}
          />
        </CardBody>
      </Card>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title={tx(L('Custom fields in this template', 'الحقول المخصصة في هذا القالب'))}
            actions={
              <Button size="sm" disabledReason={unavailable(2)}>
                {tx(L('Add field', 'إضافة حقل'))}
              </Button>
            }
          />
          <ul className="divide-y divide-border">
            {current.fields.map((f) => (
              <li key={f.en} className="flex items-center justify-between px-5 py-3 text-body-sm">
                <span className="text-text">{tx(f)}</span>
                <Badge variant="outline">{tx(L('Template', 'قالب'))}</Badge>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <CardHeader title={tx(L('Defaults', 'الافتراضيات'))} />
          <CardBody>
            <DescriptionList
              items={[
                {
                  label: tx(L('Default tracking', 'التتبع الافتراضي')),
                  value: tx(current.tracking),
                },
                { label: tx(L('Common units', 'الوحدات الشائعة')), value: tx(current.units) },
              ]}
            />
          </CardBody>
        </Card>
      </div>
      <Notice tone="neutral">
        {tx(
          L(
            'Changing the template later keeps all existing items and fields; it changes defaults for new ones.',
            'تغيير القالب لاحقًا يحتفظ بكل الأصناف والحقول الحالية؛ ويغيّر الافتراضيات للجديدة فقط.',
          ),
        )}
      </Notice>
    </>
  );
}

/* ───────────────────────── Inventory rules ───────────────────────── */

function InventoryRulesPage() {
  const { tx } = useLocale();
  const [rules, setRules] = useState({
    negative: false,
    approvalOver: '1000',
    expiryDays: '30',
    lowStock: true,
    blindDefault: true,
    transferConfirm: true,
  });
  const [error, setError] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState(false);
  return (
    <>
      <AdminHeader
        title={L('Inventory rules', 'قواعد المخزون')}
        description={L(
          'Organization-wide rules the ledger enforces for everyone.',
          'قواعد على مستوى المؤسسة يطبقها السجل على الجميع.',
        )}
        step={4}
      />
      <Card>
        <CardHeader title={tx(L('Stock movements', 'حركات المخزون'))} />
        <CardBody className="space-y-5">
          <Switch
            checked={rules.negative}
            onCheckedChange={(v) => setRules((r) => ({ ...r, negative: v }))}
            label={tx(L('Allow negative stock', 'السماح بالمخزون السالب'))}
            description={tx(
              L(
                'Off: an issue larger than the available quantity is blocked.',
                'معطّل: يُمنع الصرف بكمية أكبر من المتاح.',
              ),
            )}
          />
          <Switch
            checked={rules.transferConfirm}
            onCheckedChange={(v) => setRules((r) => ({ ...r, transferConfirm: v }))}
            label={tx(L('Receiving branch confirms transfers', 'الفرع المستلم يؤكد التحويلات'))}
            description={tx(
              L(
                'Stock is “in transit” until the receiver confirms the quantity.',
                'يبقى المخزون «قيد النقل» حتى يؤكد المستلم الكمية.',
              ),
            )}
          />
          <Field
            label={tx(
              L('Adjustments need approval above (EGP)', 'التسويات تحتاج اعتمادًا فوق (ج.م)'),
            )}
            hint={tx(
              L(
                'Use 0 to require approval for every adjustment.',
                'استخدم 0 لطلب الاعتماد لكل تسوية.',
              ),
            )}
            error={error.approvalOver}
          >
            <TextInput
              inputMode="numeric"
              dir="ltr"
              className="sm:w-48"
              value={rules.approvalOver}
              onChange={(e) => setRules((r) => ({ ...r, approvalOver: e.target.value }))}
            />
          </Field>
        </CardBody>
      </Card>
      <Card>
        <CardHeader title={tx(L('Alerts and counting', 'التنبيهات والجرد'))} />
        <CardBody className="space-y-5">
          <Field
            label={tx(L('Expiry warning window (days)', 'فترة التنبيه بالصلاحية (أيام)'))}
            error={error.expiryDays}
          >
            <TextInput
              inputMode="numeric"
              dir="ltr"
              className="sm:w-48"
              value={rules.expiryDays}
              onChange={(e) => setRules((r) => ({ ...r, expiryDays: e.target.value }))}
            />
          </Field>
          <Switch
            checked={rules.lowStock}
            onCheckedChange={(v) => setRules((r) => ({ ...r, lowStock: v }))}
            label={tx(
              L('Low-stock alerts from item minimums', 'تنبيهات النقص من الحدود الدنيا للأصناف'),
            )}
          />
          <Switch
            checked={rules.blindDefault}
            onCheckedChange={(v) => setRules((r) => ({ ...r, blindDefault: v }))}
            label={tx(
              L('New stocktakes are blind by default', 'جلسات الجرد الجديدة عمياء افتراضيًا'),
            )}
          />
        </CardBody>
      </Card>
      <div className="flex flex-wrap items-center justify-end gap-3">
        {saved && (
          <div className="me-auto">
            <NotConnectedNotice step={4} />
          </div>
        )}
        <Button
          variant="primary"
          onClick={() => {
            const e: Record<string, string> = {};
            if (!/^\d+$/.test(rules.approvalOver))
              e.approvalOver = tx(
                L('Enter a whole number, 0 or more.', 'أدخل عددًا صحيحًا، 0 أو أكثر.'),
              );
            if (
              !/^\d+$/.test(rules.expiryDays) ||
              Number(rules.expiryDays) < 1 ||
              Number(rules.expiryDays) > 365
            )
              e.expiryDays = tx(L('Enter 1 to 365 days.', 'أدخل من 1 إلى 365 يومًا.'));
            setError(e);
            setSaved(Object.keys(e).length === 0);
          }}
        >
          {tx(L('Save rules', 'حفظ القواعد'))}
        </Button>
      </div>
    </>
  );
}

/* ───────────────────────── Notification settings ───────────────────────── */

function OrgNotificationsPage() {
  const { tx } = useLocale();
  const alerts: [LText, Role[]][] = [
    [L('Low stock', 'نقص المخزون'), ['owner', 'manager']],
    [L('Expiry approaching', 'اقتراب انتهاء الصلاحية'), ['owner', 'manager', 'staff']],
    [L('Count discrepancy above threshold', 'فرق جرد فوق الحد'), ['owner', 'manager', 'auditor']],
    [L('Adjustment waiting for approval', 'تسوية بانتظار الاعتماد'), ['owner', 'manager']],
  ];
  const [state, setState] = useState(
    () => Object.fromEntries(alerts.map(([a, r]) => [a.en, r])) as Record<string, Role[]>,
  );
  const [saved, setSaved] = useState(false);
  return (
    <>
      <AdminHeader
        title={L('Notification settings', 'إعدادات الإشعارات')}
        description={L(
          'Which roles receive each alert. Members can still choose their channels.',
          'الأدوار التي تتلقى كل تنبيه. يظل بإمكان الأعضاء اختيار القنوات.',
        )}
        step={8}
      />
      <Card>
        <ul className="divide-y divide-border">
          {alerts.map(([a]) => (
            <li key={a.en} className="space-y-3 px-5 py-4">
              <p className="text-body-sm font-medium text-text">{tx(a)}</p>
              <div className="flex flex-wrap gap-x-5 gap-y-2">
                {ROLES.map((r) => (
                  <Checkbox
                    key={r}
                    label={tx(ROLE_LABELS[r])}
                    checked={state[a.en]!.includes(r)}
                    onCheckedChange={(c) =>
                      setState((s) => ({
                        ...s,
                        [a.en]: c ? [...s[a.en]!, r] : s[a.en]!.filter((x) => x !== r),
                      }))
                    }
                  />
                ))}
              </div>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border px-5 py-4">
          {saved && (
            <div className="me-auto">
              <NotConnectedNotice step={8} />
            </div>
          )}
          <Button variant="primary" onClick={() => setSaved(true)}>
            {tx(L('Save settings', 'حفظ الإعدادات'))}
          </Button>
        </div>
      </Card>
    </>
  );
}

/* ───────────────────────── Audit log ───────────────────────── */

function AuditPage() {
  const { tx, locale } = useLocale();
  const unavailable = useUnavailable();
  const [actor, setActor] = useState('all');
  const rows = SAMPLE_AUDIT.filter((a) => actor === 'all' || a.actor === actor);
  const actors = [...new Set(SAMPLE_AUDIT.map((a) => a.actor))];
  type Entry = (typeof SAMPLE_AUDIT)[number];
  return (
    <>
      <AdminHeader
        title={L('Audit log', 'سجل التدقيق')}
        description={L(
          'Append-only record of who changed what. It cannot be edited or deleted — including by Owners.',
          'سجل إلحاقي لمن غيّر ماذا. لا يمكن تعديله أو حذفه — حتى من المالكين.',
        )}
        step={1}
        actions={
          <Button size="sm" disabledReason={unavailable(8)}>
            {tx(L('Export CSV', 'تصدير CSV'))}
          </Button>
        }
      />
      <Card>
        <div className="flex flex-wrap items-end gap-3 border-b border-border p-4">
          <label className="space-y-1">
            <span className="block text-caption text-text-muted">{tx(L('Actor', 'المنفّذ'))}</span>
            <NativeSelect
              size="sm"
              value={actor}
              onChange={(e) => setActor(e.target.value)}
              className="w-48"
            >
              <option value="all">{tx(L('Everyone', 'الجميع'))}</option>
              {actors.map((a) => (
                <option key={a}>{a}</option>
              ))}
            </NativeSelect>
          </label>
          <SampleTag className="ms-auto" />
        </div>
        <DataTable<Entry>
          caption={tx(L('Audit log', 'سجل التدقيق'))}
          data={rows}
          getRowId={(a) => a.at}
          columns={[
            {
              id: 'at',
              header: tx(L('Time', 'الوقت')),
              sortValue: (a) => a.at,
              cell: (a) => (
                <span className="whitespace-nowrap text-text-muted">
                  {formatDateTime(a.at, locale)}
                </span>
              ),
            },
            {
              id: 'actor',
              header: tx(L('Actor', 'المنفّذ')),
              sortValue: (a) => a.actor,
              cell: (a) => <span className="font-medium">{a.actor}</span>,
            },
            { id: 'action', header: tx(L('Action', 'الإجراء')), cell: (a) => tx(a.action) },
            {
              id: 'target',
              header: tx(L('Target', 'الهدف')),
              cell: (a) => (
                <Ltr mono className="text-caption">
                  {a.target}
                </Ltr>
              ),
              minWidth: 'md',
            },
            {
              id: 'detail',
              header: tx(L('Detail', 'التفاصيل')),
              cell: (a) => <span className="text-text-muted">{tx(a.detail)}</span>,
              minWidth: 'lg',
            },
          ]}
        />
      </Card>
    </>
  );
}

/* ───────────────────────── Import & export ───────────────────────── */

const ITEM_FIELDS = [
  { id: 'sku', label: L('SKU', 'كود الصنف'), required: true },
  { id: 'name', label: L('Name', 'الاسم'), required: true },
  { id: 'barcode', label: L('Barcode', 'الباركود'), required: false },
  { id: 'category', label: L('Category', 'الفئة'), required: false },
  { id: 'unit', label: L('Unit', 'الوحدة'), required: true },
  { id: 'min', label: L('Minimum stock', 'الحد الأدنى'), required: false },
] as const;

/** Splits one CSV line, honouring quoted fields. */
export function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (quoted && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else quoted = !quoted;
    } else if (ch === ',' && !quoted) {
      out.push(cur.trim());
      cur = '';
    } else cur += ch;
  }
  out.push(cur.trim());
  return out;
}

function DataPage() {
  const { tx, locale } = useLocale();
  const [file, setFile] = useState<{ name: string; headers: string[]; rows: string[][] } | null>(
    null,
  );
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const step = !file ? 0 : 1;
  const issues = useMemo(() => {
    if (!file) return [];
    const list: string[] = [];
    ITEM_FIELDS.filter((f) => f.required && !mapping[f.id]).forEach((f) =>
      list.push(`${tx(f.label)}: ${tx(L('map a column', 'اربط عمودًا'))}`),
    );
    const skuCol = mapping.sku ? file.headers.indexOf(mapping.sku) : -1;
    if (skuCol >= 0) {
      const seen = new Map<string, number>();
      file.rows.forEach((r, i) => {
        const v = r[skuCol] ?? '';
        if (!v)
          list.push(`${tx(L('Row', 'الصف'))} ${i + 2}: ${tx(L('SKU is empty', 'كود الصنف فارغ'))}`);
        else if (seen.has(v))
          list.push(
            `${tx(L('Row', 'الصف'))} ${i + 2}: ${tx(L('duplicate SKU of row', 'كود مكرر مع الصف'))} ${seen.get(v)! + 2}`,
          );
        else seen.set(v, i);
      });
    }
    return list;
  }, [file, mapping, tx]);
  return (
    <>
      <AdminHeader
        title={L('Import & export', 'الاستيراد والتصدير')}
        description={L(
          'Bring items in from a spreadsheet. Every row is checked before anything is written.',
          'أدخل الأصناف من جدول بيانات. يُفحص كل صف قبل كتابة أي شيء.',
        )}
        step={3}
      />
      <Card className="p-5">
        <Stepper
          steps={[
            tx(L('Upload', 'الرفع')),
            tx(L('Map columns', 'ربط الأعمدة')),
            tx(L('Validate', 'التحقق')),
            tx(L('Import', 'الاستيراد')),
          ]}
          current={file ? (issues.length ? 1 : 2) : step}
        />
      </Card>
      <Card>
        <CardHeader
          title={tx(L('Item import (CSV)', 'استيراد الأصناف (CSV)'))}
          description={tx(
            L(
              'The file is read in your browser only. Nothing is uploaded until Step 3.',
              'يُقرأ الملف في متصفحك فقط. لا يُرفع شيء حتى الخطوة 3.',
            ),
          )}
        />
        <CardBody className="space-y-5">
          <Field
            label={tx(L('CSV file', 'ملف CSV'))}
            hint={tx(
              L(
                'UTF-8, first row is the header, up to 5,000 rows.',
                'UTF-8، الصف الأول للعناوين، حتى 5,000 صف.',
              ),
            )}
            error={error}
          >
            <input
              type="file"
              accept=".csv,text/csv"
              className="block w-full text-body-sm text-text-muted file:me-3 file:rounded-md file:border file:border-border file:bg-surface file:px-3 file:py-1.5 file:text-body-sm file:text-text hover:file:bg-surface-hover"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                if (f.size > 5 * 1024 * 1024) {
                  setError(tx(L('The file is larger than 5 MB.', 'حجم الملف أكبر من 5 ميجابايت.')));
                  return;
                }
                const raw = await f.text();
                // Strip a UTF-8 byte-order mark (U+FEFF) that spreadsheet exports often add.
                const text = raw.charCodeAt(0) === 0xfeff ? raw.slice(1) : raw;
                const lines = text.split(/\r?\n/).filter((l) => l.trim());
                if (lines.length < 2) {
                  setError(
                    tx(
                      L(
                        'The file needs a header row and at least one data row.',
                        'يحتاج الملف صف عناوين وصف بيانات واحد على الأقل.',
                      ),
                    ),
                  );
                  setFile(null);
                  return;
                }
                setError('');
                const headers = splitCsvLine(lines[0]!);
                setFile({ name: f.name, headers, rows: lines.slice(1, 5001).map(splitCsvLine) });
                setMapping(
                  Object.fromEntries(
                    ITEM_FIELDS.map((fd) => [
                      fd.id,
                      headers.find(
                        (h) =>
                          h.toLowerCase() === fd.id ||
                          h.toLowerCase() === fd.label.en.toLowerCase(),
                      ) ?? '',
                    ]),
                  ),
                );
              }}
            />
          </Field>
          {!file && (
            <EmptyState
              compact
              icon={FileUp}
              title={tx(L('Choose a CSV file to begin', 'اختر ملف CSV للبدء'))}
              body={tx(
                L(
                  'Columns are matched automatically when their names match.',
                  'تُطابق الأعمدة تلقائيًا عند تطابق أسمائها.',
                ),
              )}
            />
          )}
          {file && (
            <>
              <p className="text-body-sm text-text-muted">
                <Ltr mono>{file.name}</Ltr> · {formatNumber(file.rows.length, locale)}{' '}
                {tx(L('rows', 'صف'))}
              </p>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {ITEM_FIELDS.map((f) => (
                  <Field key={f.id} label={tx(f.label)} required={f.required}>
                    <NativeSelect
                      value={mapping[f.id] ?? ''}
                      onChange={(e) => setMapping((m) => ({ ...m, [f.id]: e.target.value }))}
                    >
                      <option value="">{tx(L('— not imported —', '— لا يُستورد —'))}</option>
                      {file.headers.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </NativeSelect>
                  </Field>
                ))}
              </div>
              {issues.length > 0 ? (
                <Notice
                  tone="danger"
                  title={`${formatNumber(issues.length, locale)} ${tx(L('issues to fix', 'مشكلة يجب إصلاحها'))}`}
                >
                  <ul className="list-disc ps-4">
                    {issues.slice(0, 8).map((i) => (
                      <li key={i}>{i}</li>
                    ))}
                  </ul>
                </Notice>
              ) : (
                <Notice tone="success" title={tx(L('Ready to import', 'جاهز للاستيراد'))}>
                  {tx(
                    L(
                      'All rows passed the checks that run in the browser. The server re-validates everything on import.',
                      'اجتازت كل الصفوف الفحوص التي تعمل في المتصفح. يعيد الخادم التحقق من كل شيء عند الاستيراد.',
                    ),
                  )}
                </Notice>
              )}
              <div className="flex justify-end">
                <Button
                  variant="primary"
                  disabledReason={
                    issues.length
                      ? tx(L('Fix the issues first', 'أصلح المشكلات أولًا'))
                      : tx(
                          L(
                            'Not connected yet — available in Step 3',
                            'غير متصل بعد — متاح في الخطوة 3',
                          ),
                        )
                  }
                >
                  {tx(L('Import items', 'استيراد الأصناف'))}
                </Button>
              </div>
            </>
          )}
        </CardBody>
      </Card>
    </>
  );
}

/* ───────────────────────── Routes ───────────────────────── */

export const ADMIN_ROUTES: RouteObject[] = [
  { index: true, element: <AdminOverview /> },
  { path: 'profile', element: <ProfilePage /> },
  { path: 'members', element: <MembersPage /> },
  { path: 'invitations', element: <InvitationsPage /> },
  { path: 'roles', element: <RolesPage /> },
  { path: 'branches', element: <BranchesPage /> },
  { path: 'industry', element: <IndustryPage /> },
  { path: 'inventory', element: <InventoryRulesPage /> },
  { path: 'units', element: <Navigate to="/app/inventory/units" replace /> },
  { path: 'notifications', element: <OrgNotificationsPage /> },
  { path: 'audit', element: <AuditPage /> },
  { path: 'data', element: <DataPage /> },
  {
    path: 'plan',
    element: (
      <PlannedPage
        breadcrumbs={[{ label: L('Administration', 'الإدارة'), to: '/app/admin' }]}
        title={L('Usage & plan', 'الاستخدام والخطة')}
        description={L(
          'Early access: no plan limits apply and nothing is billed.',
          'وصول مبكر: لا توجد حدود للخطة ولا يتم تحصيل أي رسوم.',
        )}
        phase={3}
        capabilities={[
          L('Current plan and what it includes', 'الخطة الحالية وما تتضمنه'),
          L(
            'Usage against limits: members, branches, items',
            'الاستخدام مقابل الحدود: الأعضاء والفروع والأصناف',
          ),
          L(
            'Invoices and payment method (billing, Phase 3)',
            'الفواتير وطريقة الدفع (الفوترة، المرحلة 3)',
          ),
        ]}
      />
    ),
  },
];

/** Lazily loaded sub-app for /app/admin/* (see app/routes.tsx). */
export function AdminApp() {
  return useRoutes([
    {
      element: <AdminLayout />,
      children: [...ADMIN_ROUTES, { path: '*', element: <NotFoundPage home="/app/admin" /> }],
    },
  ]);
}
