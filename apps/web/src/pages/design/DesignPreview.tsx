import { useState, type ReactNode } from 'react';
import { Link, NavLink, Route, Routes } from 'react-router';
import { Bell, Download, Package, Plus, Search, Settings2, Trash2 } from 'lucide-react';
import tokens from '../../../../../docs/design/DESIGN_TOKENS.json';
import { cn } from '../../lib/cn';
import { L, useLocale } from '../../lib/locale';
import { BrandLogo, BrandMark } from '../../brand/BrandMark';
import { FrameCorners } from '../../brand/FrameCorners';
import { LanguageSwitcher } from '../../components/LanguageSwitcher';
import { ThemeSwitcher } from '../../components/ThemeSwitcher';
import { CreditsLine, SkipLink } from '../../shells/parts';
import { Button, IconButton } from '../../ui/Button';
import { Chart } from '../../ui/charts/Chart';
import { DataTable } from '../../ui/DataTable';
import {
  Avatar,
  Badge,
  Card,
  CardBody,
  CardHeader,
  DescriptionList,
  KpiTile,
  Kbd,
  Ltr,
  ProgressBar,
  SampleTag,
  type Tone,
} from '../../ui/display';
import {
  AvailabilityBanner,
  EmptyState,
  ErrorState,
  NotConnectedNotice,
  Notice,
  PermissionState,
  SkeletonRows,
  StatusBadge,
  useUnavailable,
  type FeatureStatus,
} from '../../ui/feedback';
import {
  Checkbox,
  Field,
  NativeSelect,
  QuantityStepper,
  RadioCards,
  SearchInput,
  SegmentedControl,
  Switch,
  TextInput,
} from '../../ui/form';
import { BarcodeView, Stepper } from '../../ui/misc';
import { ConfirmDialog, Dialog, DialogClose, Drawer, Menu, Tabs } from '../../ui/overlay';

/**
 * Living design-system reference (/design). Reads DESIGN_TOKENS.json directly so the
 * documentation cannot drift from the tokens the app is built with.
 */
export default function DesignPreview() {
  const { tx } = useLocale();
  const tabs = [
    { to: '/design', label: L('Brand', 'الهوية'), end: true },
    { to: '/design/tokens', label: L('Tokens', 'المتغيرات') },
    { to: '/design/components', label: L('Components', 'المكونات') },
    { to: '/design/patterns', label: L('Patterns & pages', 'الأنماط والصفحات') },
  ];
  return (
    <div className="flex min-h-dvh flex-col bg-bg">
      <SkipLink />
      <header className="sticky top-0 z-30 border-b border-border bg-surface">
        <div className="mx-auto flex h-16 max-w-[var(--sf-content-max)] items-center gap-4 px-4 sm:px-6 lg:px-8">
          <Link to="/" aria-label={tx(L('Home', 'الرئيسية'))}>
            <BrandLogo size="sm" />
          </Link>
          <span className="hidden sm:inline-flex">
            <Badge tone="accent">{tx(L('Design system', 'نظام التصميم'))}</Badge>
          </span>
          <div className="ms-auto flex shrink-0 items-center gap-2">
            <LanguageSwitcher />
            <ThemeSwitcher />
          </div>
        </div>
        <nav
          aria-label={tx(L('Design system sections', 'أقسام نظام التصميم'))}
          className="mx-auto max-w-[var(--sf-content-max)] overflow-x-auto px-4 sm:px-6 lg:px-8"
        >
          <ul className="flex gap-1">
            {tabs.map((t) => (
              <li key={t.to}>
                <NavLink
                  to={t.to}
                  end={t.end}
                  className={({ isActive }) =>
                    cn(
                      '-mb-px inline-flex h-11 items-center whitespace-nowrap border-b-2 px-3 text-body-sm font-medium',
                      isActive
                        ? 'border-primary text-text'
                        : 'border-transparent text-text-muted hover:text-text',
                    )
                  }
                >
                  {tx(t.label)}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </header>
      <main
        id="main"
        tabIndex={-1}
        className="mx-auto w-full max-w-[var(--sf-content-max)] flex-1 space-y-10 px-4 py-8 outline-none sm:px-6 lg:px-8"
      >
        <div className="space-y-1">
          <h1 className="text-display text-text">{tx(L('Design system', 'نظام التصميم'))}</h1>
          <p className="text-body text-text-muted">
            {tx(
              L(
                'The official reference: docs/design/ holds the written specification; this page renders it from the same tokens and components the product uses.',
                'المرجع الرسمي: يحتوي docs/design/ على المواصفات المكتوبة؛ وهذه الصفحة تعرضها من المتغيرات والمكونات نفسها التي يستخدمها المنتج.',
              ),
            )}
          </p>
        </div>
        <Routes>
          <Route index element={<BrandSection />} />
          <Route path="tokens" element={<TokensSection />} />
          <Route path="components" element={<ComponentsSection />} />
          <Route path="patterns" element={<PatternsSection />} />
          <Route
            path="*"
            element={
              <EmptyState
                title={tx(L('No such section', 'لا يوجد قسم بهذا الاسم'))}
                actions={
                  <Button asChild>
                    <Link to="/design">{tx(L('Back to brand', 'العودة للهوية'))}</Link>
                  </Button>
                }
              />
            }
          />
        </Routes>
      </main>
      <footer className="border-t border-border px-4 py-4 text-center text-text-subtle">
        <CreditsLine />
      </footer>
    </div>
  );
}

function Block({
  title,
  description,
  children,
  id,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  id: string;
}) {
  return (
    <section aria-labelledby={id} className="space-y-4">
      <div>
        <h2 id={id} className="text-h1 text-text">
          {title}
        </h2>
        {description && <p className="mt-1 max-w-3xl text-body text-text-muted">{description}</p>}
      </div>
      {children}
    </section>
  );
}

function Specimen({
  label,
  children,
  className,
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <figure className={cn('overflow-hidden rounded-lg border border-border', className)}>
      <div className="flex min-h-36 items-center justify-center p-6">{children}</div>
      <figcaption
        className="border-t border-border bg-surface px-3 py-2 font-mono text-caption text-text-muted"
        dir="ltr"
      >
        {label}
      </figcaption>
    </figure>
  );
}

/* ───────────────────────── Brand ───────────────────────── */

function BrandSection() {
  const { tx } = useLocale();
  return (
    <>
      <Block
        id="logo"
        title={tx(L('Logo', 'الشعار'))}
        description={tx(
          L(
            '“Trace Frame” mark + monoline wordmark. Files are generated from src/brand/geometry.ts (pnpm brand).',
            'علامة «إطار الأثر» مع كلمة الشعار أحادية الخط. تُولَّد الملفات من src/brand/geometry.ts (pnpm brand).',
          ),
        )}
      >
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <Specimen label="brand/logo-horizontal.svg" className="bg-white">
            <img src="/brand/logo-horizontal.svg" alt="ScanFlow" className="h-10" />
          </Specimen>
          <Specimen label="brand/logo-horizontal-reversed.svg" className="bg-brand-ink">
            <img src="/brand/logo-horizontal-reversed.svg" alt="ScanFlow" className="h-10" />
          </Specimen>
          <Specimen label="brand/logo-vertical.svg" className="bg-white">
            <img src="/brand/logo-vertical.svg" alt="ScanFlow" className="h-24" />
          </Specimen>
          <Specimen label="brand/mark.svg" className="bg-white">
            <img src="/brand/mark.svg" alt="" className="size-16" />
          </Specimen>
          <Specimen label="brand/app-icon.svg" className="bg-surface-sunken">
            <img src="/brand/app-icon.svg" alt="" className="size-20" />
          </Specimen>
          <Specimen label="<BrandMark /> (theme-aware)">
            <BrandMark className="size-16" />
          </Specimen>
        </div>
      </Block>
      <Block
        id="device"
        title={tx(L('Graphic device', 'العنصر الجرافيكي'))}
        description={tx(
          L(
            'Frame corners highlight the one area that matters: the scan target, a hero visual, an empty state. Never as decoration on every card.',
            'تُبرز زوايا الإطار المنطقة الأهم فقط: هدف المسح أو الصورة الرئيسية أو الحالة الفارغة. وليس زينة على كل بطاقة.',
          ),
        )}
      >
        <div className="grid gap-4 md:grid-cols-3">
          <FrameCorners
            className="flex h-40 items-center justify-center rounded-lg bg-surface"
            size={20}
          >
            <span className="text-body-sm text-text-muted">primary</span>
          </FrameCorners>
          <FrameCorners
            tone="accent"
            className="flex h-40 items-center justify-center rounded-lg bg-surface"
            size={20}
          >
            <span className="text-body-sm text-text-muted">accent</span>
          </FrameCorners>
          <FrameCorners
            tone="inverse"
            className="flex h-40 items-center justify-center rounded-lg bg-brand-ink"
            size={20}
          >
            <span className="text-body-sm text-console-chrome-muted">inverse</span>
          </FrameCorners>
        </div>
      </Block>
      <Block
        id="concept"
        title={tx(L('Naming concept (not adopted)', 'مفهوم التسمية (غير معتمد)'))}
        description={tx(
          L(
            'The recommended name “Athar” is shown for owner review only. The product stays ScanFlow until the owners approve a change.',
            'الاسم المقترح «أثر» معروض لمراجعة المالكين فقط. يبقى المنتج باسم ScanFlow حتى يوافق المالكون على التغيير.',
          ),
        )}
      >
        <Specimen label="brand/concepts/athar-logo-horizontal.svg — concept" className="bg-white">
          <img
            src="/brand/concepts/athar-logo-horizontal.svg"
            alt={tx(L('Athar concept logo', 'شعار مفهوم أثر'))}
            className="h-10"
          />
        </Specimen>
      </Block>
    </>
  );
}

/* ───────────────────────── Tokens ───────────────────────── */

type ThemeMap = Record<string, string>;
const THEME = tokens.theme as { light: ThemeMap; dark: ThemeMap };
const SCALES = ['primary', 'accent', 'neutral', 'success', 'warning', 'danger'] as const;

function TokensSection() {
  const { tx } = useLocale();
  const roles = Object.keys(THEME.light);
  const palette = tokens.color as unknown as Record<
    string,
    Record<string, { $value?: string } | string>
  >;
  const typeScale = tokens.typography.scale as unknown as Record<
    string,
    { size: number; lineHeight: number; weight: number } | string
  >;
  return (
    <>
      <Block
        id="roles"
        title={tx(L('Color roles', 'أدوار الألوان'))}
        description={tx(
          L(
            'Components use roles, never raw hex. Swatches follow the current theme.',
            'تستخدم المكونات الأدوار وليس قيم hex الخام. تتبع العينات المظهر الحالي.',
          ),
        )}
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {roles.map((r) => (
            <div
              key={r}
              className="flex items-center gap-3 rounded-md border border-border bg-surface p-2.5"
            >
              <span
                className="size-10 shrink-0 rounded-sm border border-border"
                style={{ background: `var(--sf-${r})` }}
                aria-hidden="true"
              />
              <span className="min-w-0" dir="ltr">
                <span className="block truncate font-mono text-caption text-text">{r}</span>
                <span className="block font-mono text-caption text-text-subtle">
                  {THEME.light[r]} · {THEME.dark[r]}
                </span>
              </span>
            </div>
          ))}
        </div>
      </Block>
      <Block id="palette" title={tx(L('Palette', 'لوحة الألوان'))}>
        <div className="space-y-3">
          {SCALES.map((s) => (
            <div key={s} className="grid items-center gap-2 sm:grid-cols-[6rem_1fr]">
              <span className="font-mono text-caption text-text-muted" dir="ltr">
                {s}
              </span>
              <div className="flex overflow-hidden rounded-md border border-border" dir="ltr">
                {Object.entries(palette[s] ?? {})
                  .filter(([k, v]) => !k.startsWith('$') && typeof v === 'object' && v.$value)
                  .map(([k, v]) => (
                    <span
                      key={k}
                      title={`${s}-${k} ${(v as { $value: string }).$value}`}
                      className="h-10 flex-1"
                      style={{ background: (v as { $value: string }).$value }}
                    >
                      <span className="sr-only">{`${s}-${k}`}</span>
                    </span>
                  ))}
              </div>
            </div>
          ))}
        </div>
      </Block>
      <Block
        id="type"
        title={tx(L('Typography', 'الخطوط'))}
        description="IBM Plex Sans · IBM Plex Sans Arabic · IBM Plex Mono"
      >
        <Card>
          <ul className="divide-y divide-border">
            {Object.entries(typeScale)
              .filter(([k]) => !k.startsWith('$'))
              .map(([k, v]) => {
                const spec = v as { size: number; lineHeight: number; weight: number };
                return (
                  <li
                    key={k}
                    className="grid gap-2 px-5 py-4 md:grid-cols-[10rem_1fr_1fr] md:items-baseline"
                  >
                    <span className="font-mono text-caption text-text-muted" dir="ltr">
                      {k} · {spec.size}/{spec.weight}
                    </span>
                    <span className={`text-${k} text-text`} lang="en" dir="ltr">
                      Stock on hand 1,284
                    </span>
                    <span className={`text-${k} text-text`} lang="ar" dir="rtl">
                      المخزون المتاح 1,284
                    </span>
                  </li>
                );
              })}
          </ul>
        </Card>
      </Block>
      <Block
        id="shape"
        title={tx(L('Radius, elevation and spacing', 'الانحناء والارتفاع والمسافات'))}
      >
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="p-5">
            <h3 className="text-h3 text-text">radius</h3>
            <div className="mt-4 flex flex-wrap gap-3" dir="ltr">
              {['xs', 'sm', 'md', 'lg', 'xl'].map((r) => (
                <span
                  key={r}
                  className={`flex size-14 items-end justify-center border border-border-strong bg-surface-sunken pb-1 font-mono text-caption text-text-muted rounded-${r}`}
                >
                  {r}
                </span>
              ))}
            </div>
          </Card>
          <Card className="p-5">
            <h3 className="text-h3 text-text">shadow</h3>
            <div className="mt-4 flex flex-wrap gap-4" dir="ltr">
              {['xs', 'sm', 'md', 'lg'].map((s) => (
                <span
                  key={s}
                  className={`flex size-14 items-center justify-center rounded-md bg-surface font-mono text-caption text-text-muted shadow-${s}`}
                >
                  {s}
                </span>
              ))}
            </div>
          </Card>
          <Card className="p-5">
            <h3 className="text-h3 text-text">space (4 px grid)</h3>
            <ul className="mt-4 space-y-1.5" dir="ltr">
              {Object.entries(tokens.space)
                .filter(([k]) => !k.startsWith('$'))
                .slice(0, 12)
                .map(([k, v]) => (
                  <li
                    key={k}
                    className="flex items-center gap-3 font-mono text-caption text-text-muted"
                  >
                    <span className="w-8">{k}</span>
                    <span className="h-2 rounded-xs bg-primary" style={{ inlineSize: Number(v) }} />
                    <span>{String(v)}px</span>
                  </li>
                ))}
            </ul>
          </Card>
        </div>
      </Block>
    </>
  );
}

/* ───────────────────────── Components ───────────────────────── */

function ComponentsSection() {
  const { tx } = useLocale();
  const unavailable = useUnavailable();
  const [seg, setSeg] = useState('all');
  const [qty, setQty] = useState(12);
  const [checked, setChecked] = useState(true);
  const [on, setOn] = useState(true);
  const [radio, setRadio] = useState<string | undefined>('a');
  const [query, setQuery] = useState('');
  const [drawer, setDrawer] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const tones: Tone[] = ['neutral', 'primary', 'accent', 'success', 'warning', 'danger'];
  const statuses: FeatureStatus[] = [
    'implemented',
    'preview',
    'inProgress',
    'limited',
    'planned',
    'simulated',
  ];
  const rows = [
    { id: '1', name: 'Paracetamol 500 mg', qty: 1284 },
    { id: '2', name: 'Insulin pen 100 IU', qty: 62 },
    { id: '3', name: 'Surgical gloves (M)', qty: 0 },
  ];
  return (
    <>
      <Block
        id="buttons"
        title={tx(L('Buttons', 'الأزرار'))}
        description={tx(
          L(
            'One primary action per view. Unavailable actions stay visible with the reason on hover/focus.',
            'إجراء أساسي واحد لكل عرض. تبقى الإجراءات غير المتاحة ظاهرة مع السبب عند التمرير أو التركيز.',
          ),
        )}
      >
        <Card className="space-y-4 p-5">
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="primary">Primary</Button>
            <Button>Secondary</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="danger">Danger</Button>
            <Button variant="danger-soft">Danger soft</Button>
            <Button variant="link">Link</Button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" icon={Plus}>
              Small
            </Button>
            <Button icon={Download}>Medium</Button>
            <Button size="lg" variant="primary" icon={Package}>
              Large
            </Button>
            <Button loading>Loading</Button>
            <Button disabledReason={unavailable(4)}>Unavailable</Button>
            <IconButton icon={Settings2} label="Settings" />
            <IconButton icon={Trash2} label="Delete" variant="danger-soft" />
          </div>
        </Card>
      </Block>
      <Block id="status" title={tx(L('Badges and status', 'الشارات والحالة'))}>
        <Card className="space-y-4 p-5">
          <div className="flex flex-wrap gap-2">
            {tones.map((t) => (
              <Badge key={t} tone={t} dot>
                {t}
              </Badge>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            {statuses.map((s) => (
              <StatusBadge key={s} status={s} />
            ))}
            <SampleTag />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Avatar name="Mona Adel" />
            <Avatar name="منى عادل" size="sm" />
            <span className="text-body-sm text-text-muted">
              <Kbd>Ctrl</Kbd> + <Kbd>K</Kbd>
            </span>
            <Ltr mono>MED-PCM-500</Ltr>
          </div>
        </Card>
      </Block>
      <Block id="forms" title={tx(L('Form controls', 'عناصر النماذج'))}>
        <Card className="grid gap-5 p-5 md:grid-cols-2">
          <Field label="Text input" hint="Hint text explains the expected format.">
            <TextInput placeholder="Placeholder" />
          </Field>
          <Field label="With error" required error="Enter a name of 2–120 characters.">
            <TextInput defaultValue="A" />
          </Field>
          <Field label="Select">
            <NativeSelect defaultValue="b">
              <option value="a">Option A</option>
              <option value="b">Option B</option>
            </NativeSelect>
          </Field>
          <SearchInput
            label="Search"
            value={query}
            onChange={setQuery}
            placeholder="Search items"
          />
          <Checkbox
            label="Checkbox"
            description="With a description"
            checked={checked}
            onCheckedChange={setChecked}
          />
          <Switch
            label="Switch"
            description="Takes effect immediately"
            checked={on}
            onCheckedChange={setOn}
          />
          <SegmentedControl
            label="Segmented"
            value={seg}
            onValueChange={setSeg}
            options={[
              { value: 'all', label: 'All' },
              { value: 'low', label: 'Low', count: 4 },
              { value: 'out', label: 'Out' },
            ]}
          />
          <QuantityStepper label="Quantity" value={qty} onChange={setQty} unit="box" />
          <div className="md:col-span-2">
            <RadioCards
              label="Radio cards"
              value={radio}
              onValueChange={setRadio}
              columns={2}
              options={[
                { value: 'a', title: 'Option A', description: 'Description', icon: Package },
                { value: 'b', title: 'Option B', description: 'Description', icon: Bell },
              ]}
            />
          </div>
        </Card>
      </Block>
      <Block id="data" title={tx(L('Data display', 'عرض البيانات'))}>
        <div className="grid gap-4 md:grid-cols-3">
          <KpiTile
            label="Stock value"
            value="EGP 240,645"
            sample
            definition="Sum of on-hand × unit cost."
            delta={{ direction: 'up', text: '+4.2%', good: true }}
          />
          <KpiTile label="Low stock" value="12" tone="warning" sample />
          <Card className="p-5">
            <ProgressBar label="Locations counted" value={3} max={4} showValue="3/4" />
          </Card>
        </div>
        <Card>
          <CardHeader title="DataTable" meta={<SampleTag />} />
          <DataTable
            caption="Sample table"
            data={rows}
            getRowId={(r) => r.id}
            columns={[
              { id: 'name', header: 'Item', sortValue: (r) => r.name, cell: (r) => r.name },
              {
                id: 'qty',
                header: 'On hand',
                align: 'end',
                sortValue: (r) => r.qty,
                cell: (r) => r.qty.toLocaleString('en'),
              },
            ]}
          />
        </Card>
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader title="Chart" />
            <CardBody>
              <Chart
                sample
                type="bar"
                title="Movements"
                categories={['Mon', 'Tue', 'Wed', 'Thu', 'Fri']}
                series={[
                  { name: 'Receipts', data: [120, 40, 220, 80, 160], color: 'sf-chart-1' },
                  { name: 'Issues', data: [64, 82, 40, 90, 104], color: 'sf-chart-2' },
                ]}
                summary="Receipts peak on Wednesday."
                height={200}
              />
            </CardBody>
          </Card>
          <Card>
            <CardHeader title="Barcode, stepper, description list" />
            <CardBody className="space-y-5">
              <div className="flex flex-wrap items-center gap-6">
                <BarcodeView
                  value="6221025004512"
                  symbology="ean13"
                  label="EAN-13 6221025004512"
                  className="w-48"
                />
                <BarcodeView
                  value="AST-000185"
                  symbology="qrcode"
                  label="QR AST-000185"
                  className="w-24"
                />
              </div>
              <Stepper steps={['Draft', 'Counting', 'Review', 'Reconciled']} current={1} />
              <DescriptionList
                columns={2}
                items={[
                  { label: 'SKU', value: <Ltr mono>MED-PCM-500</Ltr> },
                  { label: 'Unit', value: 'Box' },
                ]}
              />
            </CardBody>
          </Card>
        </div>
      </Block>
      <Block id="overlays" title={tx(L('Overlays and navigation', 'الطبقات والتنقل'))}>
        <Card className="space-y-5 p-5">
          <div className="flex flex-wrap gap-2">
            <Dialog
              trigger={<Button>Dialog</Button>}
              title="Dialog title"
              description="Dialogs hold one focused task."
              footer={
                <DialogClose asChild>
                  <Button variant="primary">Done</Button>
                </DialogClose>
              }
            >
              <p className="text-body text-text-muted">
                Focus is trapped and returns to the trigger on close.
              </p>
            </Dialog>
            <Button onClick={() => setDrawer(true)}>Drawer</Button>
            <Button variant="danger-soft" onClick={() => setConfirm(true)}>
              Confirm dialog
            </Button>
            <Menu
              label="Menu"
              trigger={<Button icon={Search}>Menu</Button>}
              items={[
                { label: 'Edit' },
                { label: 'Disabled with reason', disabled: true, hint: 'Requires an Owner' },
                'separator',
                { label: 'Delete', danger: true },
              ]}
            />
          </div>
          <Tabs
            label="Tabs"
            param="demo"
            tabs={[
              {
                value: 'one',
                label: 'First',
                content: (
                  <p className="text-body-sm text-text-muted">Tab state is in the URL (?demo=).</p>
                ),
              },
              {
                value: 'two',
                label: 'Second',
                count: 3,
                content: <p className="text-body-sm text-text-muted">Second panel.</p>,
              },
            ]}
          />
        </Card>
        <Drawer
          open={drawer}
          onOpenChange={setDrawer}
          title="Drawer"
          description="Detail without leaving the list."
        >
          <div className="p-5 text-body text-text-muted">
            Opens from the inline-end side, so it mirrors in Arabic.
          </div>
        </Drawer>
        <ConfirmDialog
          open={confirm}
          onOpenChange={setConfirm}
          title="Suspend member?"
          consequence="Explains the consequence in plain words."
          confirmLabel="Suspend"
          requireReason
          typeToConfirm="suspend"
          onConfirm={() => setConfirm(false)}
        />
      </Block>
    </>
  );
}

/* ───────────────────────── Patterns & pages ───────────────────────── */

const GALLERY: [LText, [string, LText][]][] = [
  [
    L('Public site', 'الموقع العام'),
    [
      ['/', L('Landing', 'الرئيسية')],
      ['/product', L('Product', 'المنتج')],
      ['/features', L('Features', 'المزايا')],
      ['/solutions/pharmacies', L('Solutions', 'الحلول')],
      ['/pricing', L('Pricing', 'الأسعار')],
      ['/contact', L('Contact', 'تواصل')],
      ['/about', L('About & Credits', 'حول والحقوق')],
    ],
  ],
  [
    L('Authentication', 'المصادقة'),
    [
      ['/sign-in', L('Sign in', 'الدخول')],
      ['/sign-up', L('Sign up', 'التسجيل')],
      ['/forgot-password', L('Forgot password', 'نسيت كلمة المرور')],
      ['/reset-password?token=preview', L('Reset password', 'إعادة التعيين')],
      ['/verify-email', L('Verify email', 'التحقق')],
      ['/invite/preview', L('Invitation', 'الدعوة')],
      ['/onboarding', L('Onboarding', 'الإعداد')],
    ],
  ],
  [
    L('Workspace', 'مساحة العمل'),
    [
      ['/app', L('Overview', 'نظرة عامة')],
      ['/app/inventory', L('Inventory', 'المخزون')],
      ['/app/stock', L('Stock', 'الحركات')],
      ['/app/scan', L('Scan', 'المسح')],
      ['/app/stocktaking', L('Stocktaking', 'الجرد')],
      ['/app/stocktaking/st-031/count', L('Count (mobile)', 'العدّ (هاتف)')],
      ['/app/assets', L('Assets', 'الأصول')],
      ['/app/insights', L('Insights', 'التحليلات')],
    ],
  ],
  [
    L('Organization admin', 'إدارة المؤسسة'),
    [
      ['/app/admin', L('Overview', 'نظرة عامة')],
      ['/app/admin/members', L('Members', 'الأعضاء')],
      ['/app/admin/roles', L('Roles', 'الأدوار')],
      ['/app/admin/data', L('Import', 'الاستيراد')],
    ],
  ],
  [
    L('Platform console', 'وحدة تحكم المنصة'),
    [
      ['/console', L('Overview', 'نظرة عامة')],
      ['/console/organizations', L('Organizations', 'المؤسسات')],
      ['/console/health', L('Health', 'السلامة')],
      ['/console/support-access', L('Support access', 'وصول الدعم')],
      ['/console/config', L('Configuration', 'الإعدادات')],
    ],
  ],
];
type LText = ReturnType<typeof L>;

function PatternsSection() {
  const { tx } = useLocale();
  return (
    <>
      <Block
        id="honesty"
        title={tx(L('Honesty patterns', 'أنماط الصدق'))}
        description={tx(
          L(
            'How the product says what is real, what is a sample and what is not built yet.',
            'كيف يوضح المنتج ما هو حقيقي، وما هو عيّنة، وما لم يُبنَ بعد.',
          ),
        )}
      >
        <div className="space-y-3">
          <AvailabilityBanner step={4} />
          <AvailabilityBanner status="planned" phase={2} />
          <AvailabilityBanner status="limited" step={5}>
            Limited: manual entry works, camera decoding is not wired.
          </AvailabilityBanner>
          <NotConnectedNotice step={4} />
        </div>
      </Block>
      <Block id="notices" title={tx(L('Notices', 'التنبيهات'))}>
        <div className="grid gap-3 md:grid-cols-2">
          {(['info', 'success', 'warning', 'danger', 'neutral'] as const).map((t) => (
            <Notice key={t} tone={t} title={t}>
              One sentence of what happened and what to do next.
            </Notice>
          ))}
        </div>
      </Block>
      <Block id="states" title={tx(L('Page states', 'حالات الصفحة'))}>
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <EmptyState
              icon={Package}
              title="No items yet"
              body="Add your first item or import a spreadsheet."
              actions={
                <Button variant="primary" size="sm">
                  Add item
                </Button>
              }
            />
          </Card>
          <Card>
            <ErrorState
              body="The server did not respond."
              onRetry={() => undefined}
              reference="req_01HZX"
            />
          </Card>
          <Card>
            <PermissionState roles={['owner', 'manager']} />
          </Card>
          <Card className="p-4">
            <SkeletonRows rows={4} label="Loading items" />
          </Card>
        </div>
      </Block>
      <Block
        id="gallery"
        title={tx(L('Page gallery', 'معرض الصفحات'))}
        description={tx(
          L(
            'Every route is listed in docs/design/PAGE_INVENTORY.md. A selection for quick review:',
            'كل المسارات مذكورة في docs/design/PAGE_INVENTORY.md. مختارات للمراجعة السريعة:',
          ),
        )}
      >
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {GALLERY.map(([group, links]) => (
            <Card key={group.en} className="p-5">
              <h3 className="text-h3 text-text">{tx(group)}</h3>
              <ul className="mt-3 space-y-1.5">
                {links.map(([to, label]) => (
                  <li key={to}>
                    <Link
                      to={to}
                      className="flex items-center justify-between gap-3 text-body-sm text-primary hover:underline"
                    >
                      {tx(label)}
                      <Ltr mono className="text-caption text-text-subtle">
                        {to}
                      </Ltr>
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </div>
      </Block>
    </>
  );
}
