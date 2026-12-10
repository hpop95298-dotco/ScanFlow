import { useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Archive,
  ArrowDownToLine,
  ArrowLeftRight,
  ArrowUpFromLine,
  ChevronDown,
  ChevronRight,
  Download,
  FolderTree,
  MoreHorizontal,
  Package,
  PackagePlus,
  Pencil,
  Plus,
  Printer,
  Ruler,
  Scale,
  ScanLine,
  Tags,
  Trash2,
  Upload,
} from 'lucide-react';
import { useAccess, rolesWith } from '../../app/access';
import { cn } from '../../lib/cn';
import { formatCurrency, formatDate, formatDateTime, formatNumber } from '../../lib/format';
import { L, useLocale } from '../../lib/locale';
import {
  itemHealth,
  SAMPLE_ITEMS,
  SAMPLE_MOVEMENTS,
  SAMPLE_UNITS,
  type SampleItem,
} from '../../sample/data';
import { ShellSection } from '../../shells/parts';
import { Button, IconButton } from '../../ui/Button';
import { DataTable, type Column } from '../../ui/DataTable';
import {
  Badge,
  Card,
  CardBody,
  CardHeader,
  DescriptionList,
  Ltr,
  SampleTag,
} from '../../ui/display';
import {
  AvailabilityBanner,
  EmptyState,
  NotConnectedNotice,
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
  TextInput,
  Textarea,
} from '../../ui/form';
import { BarcodeView } from '../../ui/misc';
import { Menu, Tabs } from '../../ui/overlay';
import { HealthBadge, MovementBadge, TRACKING_LABEL } from './common';
import { NotFoundPage } from '../NotFoundPage';

/* ───────────────────────── Register ───────────────────────── */

type View = 'all' | 'low' | 'expiring' | 'out';

export function InventoryPage() {
  const { tx, locale } = useLocale();
  const { can } = useAccess();
  const unavailable = useUnavailable();
  const [params, setParams] = useSearchParams();
  const view = (['all', 'low', 'expiring', 'out'] as View[]).includes(params.get('view') as View)
    ? (params.get('view') as View)
    : 'all';
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');

  const filtered = useMemo(
    () =>
      SAMPLE_ITEMS.filter((i) => view === 'all' || itemHealth(i) === view)
        .filter((i) => category === 'all' || i.category.en === category)
        .filter((i) => {
          const q = query.trim().toLowerCase();
          return !q || `${i.name.en} ${i.name.ar} ${i.sku} ${i.barcode}`.toLowerCase().includes(q);
        }),
    [view, category, query],
  );
  const counts = useMemo(() => {
    const c = { all: SAMPLE_ITEMS.length, low: 0, expiring: 0, out: 0, ok: 0 };
    for (const i of SAMPLE_ITEMS) c[itemHealth(i)]++;
    return c;
  }, []);
  const categories = [...new Map(SAMPLE_ITEMS.map((i) => [i.category.en, i.category])).values()];

  const columns: Column<SampleItem>[] = [
    {
      id: 'name',
      header: tx(L('Item', 'الصنف')),
      sortValue: (i) => tx(i.name),
      cell: (i) => (
        <span className="flex items-center gap-3">
          <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-md bg-surface-sunken text-text-subtle">
            <Package className="size-4" aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span className="block truncate font-medium text-text">{tx(i.name)}</span>
            <Ltr mono className="text-caption text-text-subtle">
              {i.sku}
            </Ltr>
          </span>
        </span>
      ),
    },
    {
      id: 'category',
      header: tx(L('Category', 'الفئة')),
      sortValue: (i) => tx(i.category),
      cell: (i) => <span className="text-text-muted">{tx(i.category)}</span>,
      minWidth: 'lg',
    },
    {
      id: 'tracking',
      header: tx(L('Tracking', 'التتبع')),
      cell: (i) => <span className="text-text-muted">{tx(TRACKING_LABEL[i.tracking])}</span>,
      minWidth: 'xl',
    },
    {
      id: 'onHand',
      header: tx(L('On hand', 'المتاح')),
      align: 'end',
      sortValue: (i) => i.onHand,
      cell: (i) => (
        <span>
          <span className="font-medium">{formatNumber(i.onHand, locale)}</span>{' '}
          <span className="text-caption text-text-subtle">{tx(i.unit)}</span>
        </span>
      ),
    },
    {
      id: 'min',
      header: tx(L('Min.', 'الحد الأدنى')),
      align: 'end',
      sortValue: (i) => i.min,
      cell: (i) => <span className="text-text-muted">{formatNumber(i.min, locale)}</span>,
      minWidth: 'lg',
    },
    {
      id: 'health',
      header: tx(L('Status', 'الحالة')),
      sortValue: (i) => itemHealth(i),
      cell: (i) => <HealthBadge item={i} />,
    },
    {
      id: 'expiry',
      header: tx(L('Nearest expiry', 'أقرب انتهاء')),
      sortValue: (i) => i.nearestExpiry ?? '9999',
      cell: (i) =>
        i.nearestExpiry ? (
          formatDate(i.nearestExpiry, locale)
        ) : (
          <span className="text-text-subtle">—</span>
        ),
      minWidth: 'md',
    },
    {
      id: 'actions',
      header: '',
      align: 'end',
      cell: (i) => (
        <span onClick={(e) => e.stopPropagation()}>
          <Menu
            label={tx(L('Item actions', 'إجراءات الصنف'))}
            trigger={
              <IconButton
                size="sm"
                icon={MoreHorizontal}
                label={`${tx(L('Actions for', 'إجراءات'))} ${tx(i.name)}`}
                hideTooltip
              />
            }
            items={[
              {
                label: tx(L('Receive', 'استلام')),
                icon: ArrowDownToLine,
                disabled: !can('stock.move'),
                onSelect: () => undefined,
                hint: tx(L('Step 4', 'الخطوة 4')),
              },
              {
                label: tx(L('Print label', 'طباعة ملصق')),
                icon: Printer,
                disabled: true,
                hint: tx(L('Step 5', 'الخطوة 5')),
              },
              'separator',
              {
                label: tx(L('Archive', 'أرشفة')),
                icon: Archive,
                disabled: true,
                danger: true,
                hint: tx(L('Step 3', 'الخطوة 3')),
              },
            ]}
          />
        </span>
      ),
    },
  ];

  return (
    <ShellSection>
      <div className="space-y-5">
        <PageHeader
          title={tx(L('Inventory', 'المخزون'))}
          description={tx(
            L('Every item you stock, its health and where it is.', 'كل صنف تخزّنه، وحالته، ومكانه.'),
          )}
          status="preview"
          meta={
            <span className="tabular text-body-sm text-text-muted">
              {formatNumber(SAMPLE_ITEMS.length, locale)} {tx(L('items', 'صنف'))}
            </span>
          }
          actions={
            can('items.write') ? (
              <>
                <Button icon={Upload} size="sm" asChild>
                  <Link to="/app/admin/data">{tx(L('Import CSV', 'استيراد CSV'))}</Link>
                </Button>
                <Button icon={PackagePlus} variant="primary" size="sm" asChild>
                  <Link to="/app/inventory/new">
                    <PackagePlus className="size-4" aria-hidden="true" />
                    {tx(L('Add item', 'إضافة صنف'))}
                  </Link>
                </Button>
              </>
            ) : undefined
          }
        />
        <AvailabilityBanner step={3} />

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/app/inventory/categories"
            className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-body-sm text-text-muted hover:bg-surface-hover hover:text-text"
          >
            <FolderTree className="size-4" aria-hidden="true" />
            {tx(L('Categories', 'الفئات'))}
          </Link>
          <Link
            to="/app/inventory/units"
            className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-body-sm text-text-muted hover:bg-surface-hover hover:text-text"
          >
            <Ruler className="size-4" aria-hidden="true" />
            {tx(L('Units & conversions', 'الوحدات والتحويلات'))}
          </Link>
          <Link
            to="/app/inventory/labels"
            className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-body-sm text-text-muted hover:bg-surface-hover hover:text-text"
          >
            <Tags className="size-4" aria-hidden="true" />
            {tx(L('Barcodes & labels', 'الباركود والملصقات'))}
          </Link>
        </div>

        <Card>
          <div className="flex flex-wrap items-center gap-3 border-b border-border p-4">
            <SegmentedControl<View>
              label={tx(L('Saved views', 'العروض المحفوظة'))}
              value={view}
              onValueChange={(v) => {
                const next = new URLSearchParams(params);
                if (v === 'all') next.delete('view');
                else next.set('view', v);
                setParams(next, { replace: true });
              }}
              options={[
                { value: 'all', label: tx(L('All', 'الكل')), count: counts.all },
                { value: 'low', label: tx(L('Low stock', 'منخفض')), count: counts.low },
                {
                  value: 'expiring',
                  label: tx(L('Expiring', 'قرب الانتهاء')),
                  count: counts.expiring,
                },
                { value: 'out', label: tx(L('Out of stock', 'نفد')), count: counts.out },
              ]}
            />
            <div className="flex flex-1 flex-wrap items-center justify-end gap-2">
              <SearchInput
                className="w-full sm:w-64"
                label={tx(L('Search items', 'ابحث في الأصناف'))}
                placeholder={tx(L('Name, SKU or barcode', 'الاسم أو الكود أو الباركود'))}
                value={query}
                onChange={setQuery}
              />
              <NativeSelect
                size="md"
                aria-label={tx(L('Category', 'الفئة'))}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-44"
              >
                <option value="all">{tx(L('All categories', 'كل الفئات'))}</option>
                {categories.map((c) => (
                  <option key={c.en} value={c.en}>
                    {tx(c)}
                  </option>
                ))}
              </NativeSelect>
              <IconButton
                icon={Download}
                variant="secondary"
                label={tx(L('Export view (CSV)', 'تصدير العرض (CSV)'))}
                disabledReason={unavailable(8)}
              />
            </div>
          </div>
          <div className="flex items-center justify-end px-5 pt-3">
            <SampleTag />
          </div>
          <DataTable
            caption={tx(L('Inventory items', 'أصناف المخزون'))}
            columns={columns}
            data={filtered}
            getRowId={(i) => i.id}
            rowHref={(i) => `/app/inventory/${i.id}`}
            mobileCard={(i) => (
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-medium text-text">{tx(i.name)}</span>
                  <HealthBadge item={i} />
                </div>
                <div className="flex items-center justify-between text-caption text-text-muted">
                  <Ltr mono>{i.sku}</Ltr>
                  <span className="tabular">
                    {formatNumber(i.onHand, locale)} {tx(i.unit)}
                  </span>
                </div>
              </div>
            )}
            empty={
              <EmptyState
                compact
                title={tx(L('No items match these filters', 'لا توجد أصناف مطابقة لهذه المرشحات'))}
                actions={
                  <Button
                    onClick={() => {
                      setQuery('');
                      setCategory('all');
                      setParams({}, { replace: true });
                    }}
                  >
                    {tx(L('Clear filters', 'مسح المرشحات'))}
                  </Button>
                }
              />
            }
          />
        </Card>
      </div>
    </ShellSection>
  );
}

/* ───────────────────────── Item detail ───────────────────────── */

export function ItemDetailPage() {
  const { itemId } = useParams();
  const { tx, locale } = useLocale();
  const { can } = useAccess();
  const unavailable = useUnavailable();
  const item = SAMPLE_ITEMS.find((i) => i.id === itemId);
  if (!item) return <NotFoundPage home="/app/inventory" />;
  const history = SAMPLE_MOVEMENTS.filter((m) => m.item === item.id);
  const byLocation = [
    { name: L('Shelf A1', 'الرف أ1'), qty: Math.round(item.onHand * 0.6) },
    { name: L('Front counter', 'الكاونتر الأمامي'), qty: Math.round(item.onHand * 0.25) },
    {
      name: L('Central warehouse', 'المخزن المركزي'),
      qty: item.onHand - Math.round(item.onHand * 0.6) - Math.round(item.onHand * 0.25),
    },
  ].slice(0, Math.max(1, item.locations));

  return (
    <ShellSection>
      <div className="space-y-5">
        <PageHeader
          breadcrumbs={[
            { label: tx(L('Inventory', 'المخزون')), to: '/app/inventory' },
            { label: tx(item.name) },
          ]}
          title={tx(item.name)}
          status="preview"
          meta={<HealthBadge item={item} />}
          description={
            <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <Ltr mono>{item.sku}</Ltr>
              <span aria-hidden="true">·</span>
              {tx(item.category)}
              <span aria-hidden="true">·</span>
              {tx(TRACKING_LABEL[item.tracking])}
            </span>
          }
          actions={
            <>
              {can('stock.move') && (
                <Button variant="primary" size="sm" icon={ArrowDownToLine} asChild>
                  <Link to={`/app/stock/receive?item=${item.id}`}>
                    <ArrowDownToLine className="size-4" aria-hidden="true" />
                    {tx(L('Receive', 'استلام'))}
                  </Link>
                </Button>
              )}
              {can('items.write') && (
                <Button size="sm" icon={Pencil} asChild>
                  <Link to={`/app/inventory/${item.id}/edit`}>
                    <Pencil className="size-4" aria-hidden="true" />
                    {tx(L('Edit', 'تعديل'))}
                  </Link>
                </Button>
              )}
              <Menu
                label={tx(L('More actions', 'إجراءات أخرى'))}
                trigger={
                  <IconButton
                    icon={MoreHorizontal}
                    variant="secondary"
                    size="sm"
                    label={tx(L('More actions', 'إجراءات أخرى'))}
                    hideTooltip
                  />
                }
                items={[
                  {
                    label: tx(L('Issue', 'صرف')),
                    icon: ArrowUpFromLine,
                    disabled: !can('stock.move'),
                  },
                  {
                    label: tx(L('Transfer', 'تحويل')),
                    icon: ArrowLeftRight,
                    disabled: !can('stock.move'),
                  },
                  {
                    label: tx(L('Request adjustment', 'طلب تسوية')),
                    icon: Scale,
                    disabled: !can('stock.adjust'),
                  },
                  'separator',
                  {
                    label: tx(L('Print label — Step 5', 'طباعة ملصق — الخطوة 5')),
                    icon: Printer,
                    disabled: true,
                  },
                  {
                    label: tx(L('Archive — Step 3', 'أرشفة — الخطوة 3')),
                    icon: Archive,
                    disabled: true,
                    danger: true,
                  },
                ]}
              />
            </>
          }
        />
        <AvailabilityBanner step={4} />

        <div className="grid gap-6 xl:grid-cols-12">
          <div className="xl:col-span-8">
            <Tabs
              label={tx(L('Item sections', 'أقسام الصنف'))}
              tabs={[
                {
                  value: 'overview',
                  label: tx(L('Stock', 'المخزون')),
                  content: (
                    <Card>
                      <CardHeader
                        title={tx(L('Stock by location', 'المخزون حسب الموقع'))}
                        meta={<SampleTag />}
                      />
                      <CardBody>
                        <table className="w-full text-body-sm">
                          <caption className="sr-only">
                            {tx(L('Stock by location', 'المخزون حسب الموقع'))}
                          </caption>
                          <thead>
                            <tr className="border-b border-border text-caption text-text-muted">
                              <th scope="col" className="py-2 text-start font-medium">
                                {tx(L('Location', 'الموقع'))}
                              </th>
                              <th scope="col" className="py-2 text-end font-medium">
                                {tx(L('On hand', 'المتاح'))}
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {byLocation.map((row) => (
                              <tr
                                key={row.name.en}
                                className="border-b border-border last:border-0"
                              >
                                <th scope="row" className="py-2.5 text-start font-normal text-text">
                                  {tx(row.name)}
                                </th>
                                <td className="tabular py-2.5 text-end font-medium">
                                  {formatNumber(row.qty, locale)}{' '}
                                  <span className="text-caption font-normal text-text-subtle">
                                    {tx(item.unit)}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </CardBody>
                    </Card>
                  ),
                },
                {
                  value: 'history',
                  label: tx(L('History', 'السجل')),
                  count: history.length,
                  content: (
                    <Card>
                      {history.length === 0 ? (
                        <EmptyState
                          compact
                          title={tx(L('No movements yet', 'لا توجد حركات بعد'))}
                          body={tx(
                            L(
                              'Receipts, issues, transfers and adjustments for this item appear here.',
                              'تظهر هنا حركات الاستلام والصرف والتحويل والتسوية لهذا الصنف.',
                            ),
                          )}
                        />
                      ) : (
                        <ol className="divide-y divide-border">
                          {history.map((m) => (
                            <li
                              key={m.id}
                              className="flex flex-wrap items-center gap-3 px-5 py-3 text-body-sm"
                            >
                              <MovementBadge type={m.type} />
                              <Ltr mono className="text-caption text-text-muted">
                                {m.ref}
                              </Ltr>
                              <span className="flex-1 text-text-muted">{m.user}</span>
                              <span className="text-caption text-text-subtle">
                                {formatDateTime(m.at, locale)}
                              </span>
                              <bdi
                                dir="ltr"
                                className={cn(
                                  'tabular w-16 text-end font-medium',
                                  m.qty < 0 ? 'text-danger' : 'text-success',
                                )}
                              >
                                {m.qty > 0 ? '+' : '−'}
                                {Math.abs(m.qty)}
                              </bdi>
                            </li>
                          ))}
                        </ol>
                      )}
                    </Card>
                  ),
                },
                {
                  value: 'codes',
                  label: tx(L('Codes & labels', 'الأكواد والملصقات')),
                  content: (
                    <Card>
                      <CardHeader
                        title={tx(L('Barcodes', 'الباركود'))}
                        description={tx(
                          L(
                            'Any of these codes identifies this item when scanned.',
                            'أي من هذه الأكواد يحدد هذا الصنف عند مسحه.',
                          ),
                        )}
                      />
                      <CardBody className="flex flex-wrap items-end gap-6">
                        <BarcodeView
                          value={item.barcode}
                          label={`${tx(L('Barcode', 'باركود'))} ${item.barcode}`}
                        />
                        <BarcodeView
                          value={item.sku}
                          symbology="qrcode"
                          label={`${tx(L('QR code', 'رمز QR'))} ${item.sku}`}
                          className="w-28"
                        />
                        <Button icon={Printer} disabledReason={unavailable(5)}>
                          {tx(L('Print labels', 'طباعة الملصقات'))}
                        </Button>
                      </CardBody>
                    </Card>
                  ),
                },
              ]}
            />
          </div>
          <aside
            className="space-y-4 xl:col-span-4"
            aria-label={tx(L('Key facts', 'معلومات أساسية'))}
          >
            <Card>
              <CardHeader title={tx(L('Key facts', 'معلومات أساسية'))} meta={<SampleTag />} />
              <CardBody>
                <DescriptionList
                  items={[
                    {
                      label: tx(L('On hand', 'المتاح')),
                      value: `${formatNumber(item.onHand, locale)} ${tx(item.unit)}`,
                    },
                    {
                      label: tx(L('Minimum', 'الحد الأدنى')),
                      value: formatNumber(item.min, locale),
                    },
                    {
                      label: tx(L('Unit cost', 'تكلفة الوحدة')),
                      value: formatCurrency(item.unitCost, locale),
                    },
                    {
                      label: tx(L('Stock value', 'قيمة المخزون')),
                      value: formatCurrency(item.onHand * item.unitCost, locale),
                    },
                    {
                      label: tx(L('Nearest expiry', 'أقرب انتهاء')),
                      value: item.nearestExpiry ? formatDate(item.nearestExpiry, locale) : '—',
                    },
                    {
                      label: tx(L('Last updated', 'آخر تحديث')),
                      value: formatDateTime(item.updated, locale),
                    },
                  ]}
                />
              </CardBody>
            </Card>
          </aside>
        </div>
      </div>
    </ShellSection>
  );
}

/* ───────────────────────── Create / edit ───────────────────────── */

const itemSchema = z
  .object({
    nameEn: z.string().trim().min(2).max(120),
    nameAr: z.string().trim().max(120).optional(),
    sku: z
      .string()
      .trim()
      .regex(/^[A-Z0-9][A-Z0-9-]{1,31}$/),
    category: z.string().min(1),
    tracking: z.enum(['quantity', 'lot', 'serial']),
    unit: z.string().min(1),
    min: z.coerce.number().min(0),
    reorder: z.coerce.number().min(0),
    expiryDays: z.coerce.number().int().min(0).max(365).optional(),
    barcode: z
      .string()
      .trim()
      .optional()
      .refine((v) => !v || /^\d{8}$|^\d{12,14}$|^[A-Za-z0-9-]{4,40}$/.test(v)),
    notes: z.string().max(500).optional(),
  })
  .refine((v) => v.reorder >= v.min, { path: ['reorder'] });

type ItemForm = z.input<typeof itemSchema>;

export function ItemFormPage({ mode }: { mode: 'create' | 'edit' }) {
  const { itemId } = useParams();
  const { tx } = useLocale();
  const { can } = useAccess();
  const unavailable = useUnavailable();
  const existing = mode === 'edit' ? SAMPLE_ITEMS.find((i) => i.id === itemId) : undefined;
  const [submitted, setSubmitted] = useState(false);
  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors, isDirty },
  } = useForm<ItemForm>({
    resolver: zodResolver(itemSchema),
    defaultValues: existing
      ? {
          nameEn: existing.name.en,
          nameAr: existing.name.ar,
          sku: existing.sku,
          category: existing.category.en,
          tracking: existing.tracking,
          unit: existing.unit.en,
          min: existing.min,
          reorder: existing.min,
          barcode: existing.barcode,
        }
      : { tracking: 'quantity', min: 0, reorder: 0, unit: 'unit' },
  });
  const tracking = useWatch({ control, name: 'tracking' });
  if (!can('items.write')) {
    return (
      <ShellSection>
        <PermissionState roles={rolesWith('items.write')} />
      </ShellSection>
    );
  }
  if (mode === 'edit' && !existing) return <NotFoundPage home="/app/inventory" />;
  const msg = {
    nameEn: tx(L('Enter a name of 2–120 characters.', 'أدخل اسمًا من 2 إلى 120 حرفًا.')),
    sku: tx(
      L(
        'Use 2–32 capital letters, digits or hyphens, e.g. MED-PCM-500.',
        'استخدم 2–32 حرفًا كبيرًا أو أرقامًا أو شرطات، مثل MED-PCM-500.',
      ),
    ),
    category: tx(L('Choose a category.', 'اختر فئة.')),
    reorder: tx(
      L(
        'Reorder point must be at least the minimum.',
        'يجب ألا تقل نقطة إعادة الطلب عن الحد الأدنى.',
      ),
    ),
    barcode: tx(
      L(
        'Enter an EAN-8/13, UPC-12, GTIN-14 or an internal code.',
        'أدخل رمز EAN-8/13 أو UPC-12 أو GTIN-14 أو كودًا داخليًا.',
      ),
    ),
    number: tx(L('Enter 0 or more.', 'أدخل 0 أو أكثر.')),
  };
  const title =
    mode === 'create'
      ? tx(L('Add item', 'إضافة صنف'))
      : `${tx(L('Edit', 'تعديل'))} ${existing ? tx(existing.name) : ''}`;
  return (
    <ShellSection>
      <form
        noValidate
        onSubmit={handleSubmit(() => setSubmitted(true))}
        className="mx-auto max-w-[var(--sf-reading-max)] space-y-6"
      >
        <PageHeader
          breadcrumbs={[
            { label: tx(L('Inventory', 'المخزون')), to: '/app/inventory' },
            ...(existing
              ? [{ label: tx(existing.name), to: `/app/inventory/${existing.id}` }]
              : []),
            { label: title },
          ]}
          title={title}
          status="preview"
          description={tx(
            L(
              'Fields come from your industry template. Required fields are marked.',
              'الحقول مأخوذة من قالب قطاعك. الحقول المطلوبة موضحة.',
            ),
          )}
        />
        <AvailabilityBanner step={3}>
          {tx(
            L(
              'The form validates fully; saving connects with the catalog API.',
              'النموذج يتحقق بالكامل؛ الحفظ يُربط مع واجهة الكتالوج.',
            ),
          )}
        </AvailabilityBanner>

        <Card>
          <CardHeader title={tx(L('Identity', 'الهوية'))} />
          <CardBody className="grid gap-4 sm:grid-cols-2">
            <Field
              label={tx(L('Name (English)', 'الاسم (بالإنجليزية)'))}
              required
              error={errors.nameEn && msg.nameEn}
            >
              <TextInput dir="ltr" lang="en" {...register('nameEn')} />
            </Field>
            <Field
              label={tx(L('Name (Arabic)', 'الاسم (بالعربية)'))}
              hint={tx(L('Shown to Arabic users.', 'يظهر لمستخدمي العربية.'))}
            >
              <TextInput dir="rtl" lang="ar" {...register('nameAr')} />
            </Field>
            <Field label="SKU" required error={errors.sku && msg.sku}>
              <TextInput
                dir="ltr"
                className="font-mono uppercase"
                autoComplete="off"
                {...register('sku', { setValueAs: (v: string) => v.toUpperCase() })}
              />
            </Field>
            <Field
              label={tx(L('Category', 'الفئة'))}
              required
              error={errors.category && msg.category}
            >
              <NativeSelect {...register('category')} defaultValue={existing?.category.en ?? ''}>
                <option value="" disabled>
                  {tx(L('Choose…', 'اختر…'))}
                </option>
                {[...new Map(SAMPLE_ITEMS.map((i) => [i.category.en, i.category])).values()].map(
                  (c) => (
                    <option key={c.en} value={c.en}>
                      {tx(c)}
                    </option>
                  ),
                )}
              </NativeSelect>
            </Field>
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title={tx(L('Tracking', 'طريقة التتبع'))}
            description={tx(
              L(
                'How each unit of this item is identified. Changing it later affects existing stock.',
                'كيف تُعرَّف كل وحدة من هذا الصنف. تغييرها لاحقًا يؤثر على المخزون الحالي.',
              ),
            )}
          />
          <CardBody>
            <RadioCards
              label={tx(L('Tracking mode', 'طريقة التتبع'))}
              value={tracking}
              onValueChange={(v) => setValue('tracking', v, { shouldDirty: true })}
              columns={1}
              options={[
                {
                  value: 'quantity',
                  title: tx(TRACKING_LABEL.quantity),
                  description: tx(
                    L('Count only — e.g. cleaning supplies.', 'العدد فقط — مثل مواد التنظيف.'),
                  ),
                },
                {
                  value: 'lot',
                  title: tx(TRACKING_LABEL.lot),
                  description: tx(
                    L(
                      'Batches with expiry dates — e.g. medicines, food.',
                      'دفعات بتواريخ صلاحية — مثل الأدوية والأغذية.',
                    ),
                  ),
                },
                {
                  value: 'serial',
                  title: tx(TRACKING_LABEL.serial),
                  description: tx(
                    L(
                      'One record per physical unit — e.g. lab equipment.',
                      'سجل لكل وحدة فعلية — مثل أجهزة المعامل.',
                    ),
                  ),
                },
              ]}
            />
          </CardBody>
        </Card>

        <Card>
          <CardHeader title={tx(L('Units & stock rules', 'الوحدات وقواعد المخزون'))} />
          <CardBody className="grid gap-4 sm:grid-cols-3">
            <Field label={tx(L('Base unit', 'الوحدة الأساسية'))} required>
              <NativeSelect {...register('unit')}>
                {SAMPLE_UNITS.map((u) => (
                  <option key={u.en} value={u.en}>
                    {tx(u)}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field label={tx(L('Minimum stock', 'الحد الأدنى'))} error={errors.min && msg.number}>
              <TextInput type="number" inputMode="numeric" min={0} dir="ltr" {...register('min')} />
            </Field>
            <Field
              label={tx(L('Reorder point', 'نقطة إعادة الطلب'))}
              error={errors.reorder && msg.reorder}
            >
              <TextInput
                type="number"
                inputMode="numeric"
                min={0}
                dir="ltr"
                {...register('reorder')}
              />
            </Field>
            {tracking === 'lot' && (
              <Field
                label={tx(L('Expiry warning (days)', 'تنبيه الانتهاء (أيام)'))}
                className="sm:col-span-3"
                hint={tx(
                  L(
                    'Alert this many days before a lot expires.',
                    'نبّه قبل انتهاء الدفعة بهذا العدد من الأيام.',
                  ),
                )}
              >
                <TextInput
                  type="number"
                  min={0}
                  max={365}
                  dir="ltr"
                  className="sm:w-40"
                  {...register('expiryDays')}
                />
              </Field>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader title={tx(L('Codes', 'الأكواد'))} />
          <CardBody className="space-y-4">
            <Field
              label={tx(L('Barcode', 'الباركود'))}
              error={errors.barcode && msg.barcode}
              hint={tx(
                L(
                  'Scan into this field with a USB scanner, or type it.',
                  'امسحه في هذا الحقل بماسح USB أو اكتبه.',
                ),
              )}
            >
              <TextInput
                dir="ltr"
                className="font-mono"
                autoComplete="off"
                startIcon={ScanLine}
                {...register('barcode')}
              />
            </Field>
            <Field label={tx(L('Notes', 'ملاحظات'))}>
              <Textarea rows={3} {...register('notes')} />
            </Field>
          </CardBody>
        </Card>

        {submitted && <NotConnectedNotice step={3} />}

        <div className="sticky bottom-16 z-10 flex flex-wrap items-center justify-end gap-2 rounded-lg border border-border bg-surface p-3 shadow-md md:bottom-4">
          {isDirty && (
            <span className="me-auto text-caption text-text-muted">
              {tx(L('Unsaved changes', 'تغييرات غير محفوظة'))}
            </span>
          )}
          <Button asChild>
            <Link to={existing ? `/app/inventory/${existing.id}` : '/app/inventory'}>
              {tx(L('Cancel', 'إلغاء'))}
            </Link>
          </Button>
          <Button type="submit" variant="primary">
            {mode === 'create'
              ? tx(L('Save item', 'حفظ الصنف'))
              : tx(L('Save changes', 'حفظ التغييرات'))}
          </Button>
        </div>
        <p className="sr-only">{unavailable(3)}</p>
      </form>
    </ShellSection>
  );
}

/* ───────────────────────── Categories ───────────────────────── */

const CATEGORY_TREE = [
  {
    name: L('Medicines', 'أدوية'),
    count: 172,
    children: [
      L('Antibiotics', 'مضادات حيوية'),
      L('Analgesics', 'مسكنات'),
      L('Insulin & cold chain', 'إنسولين وسلسلة باردة'),
    ],
  },
  {
    name: L('Medical supplies', 'مستلزمات طبية'),
    count: 104,
    children: [L('Gloves', 'قفازات'), L('Syringes', 'سرنجات')],
  },
  { name: L('Lab equipment', 'أجهزة معامل'), count: 22, children: [] },
  { name: L('Dry food', 'مواد غذائية جافة'), count: 38, children: [] },
  { name: L('Cleaning', 'مواد تنظيف'), count: 42, children: [] },
];

export function CategoriesPage() {
  const { tx, locale } = useLocale();
  const { can } = useAccess();
  const unavailable = useUnavailable();
  const [open, setOpen] = useState<Record<string, boolean>>({ Medicines: true });
  return (
    <ShellSection>
      <div className="mx-auto max-w-4xl space-y-5">
        <PageHeader
          breadcrumbs={[
            { label: tx(L('Inventory', 'المخزون')), to: '/app/inventory' },
            { label: tx(L('Categories', 'الفئات')) },
          ]}
          title={tx(L('Categories', 'الفئات'))}
          description={tx(
            L(
              'Group items for filtering, reports and default rules. Up to 4 levels.',
              'جمّع الأصناف للتصفية والتقارير والقواعد الافتراضية. حتى 4 مستويات.',
            ),
          )}
          status="preview"
          actions={
            can('items.write') && (
              <Button variant="primary" size="sm" icon={Plus} disabledReason={unavailable(3)}>
                {tx(L('Add category', 'إضافة فئة'))}
              </Button>
            )
          }
        />
        <AvailabilityBanner step={3} />
        <Card>
          <div className="flex justify-end px-5 pt-3">
            <SampleTag />
          </div>
          <ul role="tree" aria-label={tx(L('Categories', 'الفئات'))} className="p-2">
            {CATEGORY_TREE.map((cat) => {
              const expanded = open[cat.name.en] ?? false;
              return (
                <li
                  key={cat.name.en}
                  role="treeitem"
                  aria-expanded={cat.children.length ? expanded : undefined}
                  aria-selected={false}
                >
                  <div className="flex items-center gap-2 rounded-md px-2 py-2 hover:bg-surface-hover">
                    <button
                      type="button"
                      className={cn(
                        'inline-flex size-6 items-center justify-center rounded-sm text-text-subtle',
                        !cat.children.length && 'invisible',
                      )}
                      aria-label={expanded ? tx(L('Collapse', 'طي')) : tx(L('Expand', 'توسيع'))}
                      onClick={() => setOpen((o) => ({ ...o, [cat.name.en]: !expanded }))}
                    >
                      {expanded ? (
                        <ChevronDown className="size-4" aria-hidden="true" />
                      ) : (
                        <ChevronRight className="flip-rtl size-4" aria-hidden="true" />
                      )}
                    </button>
                    <FolderTree className="size-4 text-primary" aria-hidden="true" />
                    <span className="flex-1 text-body-sm font-medium text-text">
                      {tx(cat.name)}
                    </span>
                    <span className="tabular text-caption text-text-muted">
                      {formatNumber(cat.count, locale)} {tx(L('items', 'صنف'))}
                    </span>
                    {can('items.write') && (
                      <Menu
                        label={tx(L('Category actions', 'إجراءات الفئة'))}
                        trigger={
                          <IconButton
                            size="sm"
                            icon={MoreHorizontal}
                            label={`${tx(L('Actions for', 'إجراءات'))} ${tx(cat.name)}`}
                            hideTooltip
                          />
                        }
                        items={[
                          {
                            label: tx(L('Add subcategory', 'إضافة فئة فرعية')),
                            icon: Plus,
                            disabled: true,
                            hint: tx(L('Step 3', 'الخطوة 3')),
                          },
                          { label: tx(L('Rename', 'إعادة تسمية')), icon: Pencil, disabled: true },
                          {
                            label: tx(L('Move to…', 'نقل إلى…')),
                            icon: ArrowLeftRight,
                            disabled: true,
                          },
                          'separator',
                          {
                            label: tx(
                              L('Archive (only when empty)', 'أرشفة (عندما تكون فارغة فقط)'),
                            ),
                            icon: Trash2,
                            disabled: true,
                            danger: true,
                          },
                        ]}
                      />
                    )}
                  </div>
                  {expanded && cat.children.length > 0 && (
                    <ul role="group" className="ms-8 border-s border-border ps-3">
                      {cat.children.map((child) => (
                        <li
                          key={child.en}
                          role="treeitem"
                          aria-selected={false}
                          className="rounded-md px-2 py-1.5 text-body-sm text-text-muted hover:bg-surface-hover"
                        >
                          {tx(child)}
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        </Card>
      </div>
    </ShellSection>
  );
}

/* ───────────────────────── Units ───────────────────────── */

export function UnitsPage() {
  const { tx } = useLocale();
  const { can } = useAccess();
  const unavailable = useUnavailable();
  const units = [
    { name: L('Unit', 'وحدة'), symbol: 'pc', dim: L('Count', 'عدد'), template: true },
    { name: L('Box', 'علبة'), symbol: 'box', dim: L('Count', 'عدد'), template: true },
    { name: L('Kilogram', 'كيلوجرام'), symbol: 'kg', dim: L('Mass', 'كتلة'), template: true },
    { name: L('Gram', 'جرام'), symbol: 'g', dim: L('Mass', 'كتلة'), template: true },
    { name: L('Litre', 'لتر'), symbol: 'L', dim: L('Volume', 'حجم'), template: true },
  ];
  const conversions = [
    ['kg', 'g', '1000'],
    ['box', 'pc', '20', L('Paracetamol 500 mg only', 'باراسيتامول 500 مجم فقط')],
    ['L', 'mL', '1000'],
  ] as const;
  return (
    <ShellSection>
      <div className="space-y-5">
        <PageHeader
          breadcrumbs={[
            { label: tx(L('Inventory', 'المخزون')), to: '/app/inventory' },
            { label: tx(L('Units & conversions', 'الوحدات والتحويلات')) },
          ]}
          title={tx(L('Units & conversions', 'الوحدات والتحويلات'))}
          description={tx(
            L(
              'Units you count in, and how they convert — globally or per item packaging.',
              'الوحدات التي تعدّ بها وطريقة تحويلها — عامة أو حسب تعبئة الصنف.',
            ),
          )}
          status="preview"
          actions={
            can('items.write') && (
              <Button variant="primary" size="sm" icon={Plus} disabledReason={unavailable(3)}>
                {tx(L('Add unit', 'إضافة وحدة'))}
              </Button>
            )
          }
        />
        <AvailabilityBanner step={3} />
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader title={tx(L('Units', 'الوحدات'))} meta={<SampleTag />} />
            <CardBody>
              <ul className="divide-y divide-border">
                {units.map((u) => (
                  <li key={u.symbol} className="flex items-center gap-3 py-2.5 text-body-sm">
                    <span className="flex-1 font-medium text-text">{tx(u.name)}</span>
                    <Ltr mono className="text-text-muted">
                      {u.symbol}
                    </Ltr>
                    <span className="w-20 text-text-muted">{tx(u.dim)}</span>
                    {u.template && <Badge>{tx(L('From template', 'من القالب'))}</Badge>}
                  </li>
                ))}
              </ul>
            </CardBody>
          </Card>
          <Card>
            <CardHeader title={tx(L('Conversions', 'التحويلات'))} meta={<SampleTag />} />
            <CardBody>
              <ul className="divide-y divide-border">
                {conversions.map(([from, to, factor, scope]) => (
                  <li
                    key={`${from}-${to}`}
                    className="flex flex-wrap items-center gap-3 py-2.5 text-body-sm"
                  >
                    <Ltr mono className="tabular font-medium text-text">
                      1 {from} = {factor} {to}
                    </Ltr>
                    <span className="text-caption text-text-muted">
                      {scope ? tx(scope) : tx(L('All items', 'كل الأصناف'))}
                    </span>
                  </li>
                ))}
              </ul>
            </CardBody>
          </Card>
        </div>
      </div>
    </ShellSection>
  );
}

/* ───────────────────────── Labels ───────────────────────── */

export function LabelsPage() {
  const { tx } = useLocale();
  const unavailable = useUnavailable();
  const [selected, setSelected] = useState<string[]>(['itm-001', 'itm-004']);
  const [template, setTemplate] = useState<'roll' | 'a4'>('roll');
  const [showExpiry, setShowExpiry] = useState(true);
  return (
    <ShellSection>
      <div className="space-y-5">
        <PageHeader
          breadcrumbs={[
            { label: tx(L('Inventory', 'المخزون')), to: '/app/inventory' },
            { label: tx(L('Barcodes & labels', 'الباركود والملصقات')) },
          ]}
          title={tx(L('Barcodes & labels', 'الباركود والملصقات'))}
          description={tx(
            L(
              'Choose items, a label layout, and print. Labels render locally.',
              'اختر الأصناف وتنسيق الملصق ثم اطبع. تُرسم الملصقات محليًا.',
            ),
          )}
          status="preview"
        />
        <AvailabilityBanner step={5}>
          {tx(
            L(
              'Label previews are real barcode renders. PDF generation connects in Step 5.',
              'معاينات الملصقات رسم حقيقي للباركود. إنشاء PDF يُربط في الخطوة 5.',
            ),
          )}
        </AvailabilityBanner>
        <div className="grid gap-6 xl:grid-cols-12">
          <Card className="xl:col-span-5">
            <CardHeader title={tx(L('1. Items', '1. الأصناف'))} meta={<SampleTag />} />
            <CardBody className="space-y-2.5">
              {SAMPLE_ITEMS.slice(0, 6).map((i) => (
                <Checkbox
                  key={i.id}
                  checked={selected.includes(i.id)}
                  onCheckedChange={(c) =>
                    setSelected((s) => (c ? [...s, i.id] : s.filter((x) => x !== i.id)))
                  }
                  label={tx(i.name)}
                  description={<Ltr mono>{i.sku}</Ltr>}
                />
              ))}
            </CardBody>
          </Card>
          <div className="space-y-6 xl:col-span-7">
            <Card>
              <CardHeader title={tx(L('2. Layout', '2. التنسيق'))} />
              <CardBody className="space-y-4">
                <SegmentedControl
                  label={tx(L('Label template', 'قالب الملصق'))}
                  value={template}
                  onValueChange={setTemplate}
                  options={[
                    { value: 'roll', label: tx(L('Roll 50 × 25 mm', 'لفة 50 × 25 مم')) },
                    { value: 'a4', label: tx(L('A4 sheet 3 × 8', 'ورقة A4 ‏3 × 8')) },
                  ]}
                />
                <Checkbox
                  checked={showExpiry}
                  onCheckedChange={setShowExpiry}
                  label={tx(
                    L('Show nearest expiry on lot items', 'إظهار أقرب انتهاء على أصناف الدفعات'),
                  )}
                />
              </CardBody>
            </Card>
            <Card>
              <CardHeader
                title={tx(L('3. Preview', '3. المعاينة'))}
                actions={
                  <Button
                    variant="primary"
                    size="sm"
                    icon={Printer}
                    disabledReason={unavailable(5)}
                  >
                    {tx(L('Generate PDF', 'إنشاء PDF'))}
                  </Button>
                }
              />
              <CardBody className="grid gap-3 sm:grid-cols-2">
                {selected.length === 0 && (
                  <p className="text-body-sm text-text-muted">
                    {tx(L('Select at least one item.', 'اختر صنفًا واحدًا على الأقل.'))}
                  </p>
                )}
                {selected.map((id) => {
                  const i = SAMPLE_ITEMS.find((x) => x.id === id)!;
                  return (
                    <div
                      key={id}
                      className="rounded-md border border-dashed border-border-strong bg-white p-3 text-[var(--sf-neutral-900)]"
                      dir="ltr"
                    >
                      <p className="truncate text-caption font-semibold">{i.name.en}</p>
                      <BarcodeView
                        value={i.barcode}
                        label={`${tx(L('Barcode', 'باركود'))} ${i.barcode}`}
                        className="mt-1 p-0"
                      />
                      {showExpiry && i.nearestExpiry && (
                        <p className="text-[0.6875rem]">EXP {i.nearestExpiry}</p>
                      )}
                    </div>
                  );
                })}
              </CardBody>
            </Card>
          </div>
        </div>
      </div>
    </ShellSection>
  );
}
