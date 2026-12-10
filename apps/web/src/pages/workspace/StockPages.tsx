import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import {
  ArrowDownToLine,
  ArrowLeftRight,
  ArrowUpFromLine,
  Check,
  Download,
  Package,
  Scale,
  ScanLine,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import { rolesWith, useAccess } from '../../app/access';
import { cn } from '../../lib/cn';
import { formatDateTime, formatNumber } from '../../lib/format';
import { L, useLocale } from '../../lib/locale';
import {
  SAMPLE_ITEMS,
  SAMPLE_MOVEMENTS,
  type MovementType,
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
  Notice,
  PageHeader,
  PermissionState,
  useUnavailable,
} from '../../ui/feedback';
import {
  Field,
  NativeSelect,
  QuantityStepper,
  SegmentedControl,
  TextInput,
  Textarea,
} from '../../ui/form';
import { ConfirmDialog, Drawer } from '../../ui/overlay';
import { itemById, MovementBadge, MOVEMENT_META } from './common';

type Movement = (typeof SAMPLE_MOVEMENTS)[number];

/* ───────────────────────── Ledger ───────────────────────── */

export function StockMovementsPage() {
  const { tx, locale } = useLocale();
  const { can } = useAccess();
  const unavailable = useUnavailable();
  const [type, setType] = useState<'all' | MovementType>('all');
  const [selected, setSelected] = useState<Movement | null>(null);
  const [reverse, setReverse] = useState(false);
  const rows = SAMPLE_MOVEMENTS.filter((m) => type === 'all' || m.type === type);

  const columns: Column<Movement>[] = [
    {
      id: 'time',
      header: tx(L('Time', 'الوقت')),
      sortValue: (m) => m.at,
      cell: (m) => (
        <span className="whitespace-nowrap text-text-muted">{formatDateTime(m.at, locale)}</span>
      ),
    },
    {
      id: 'ref',
      header: tx(L('Reference', 'المرجع')),
      sortValue: (m) => m.ref,
      cell: (m) => (
        <Ltr mono className="text-text">
          {m.ref}
        </Ltr>
      ),
    },
    {
      id: 'type',
      header: tx(L('Type', 'النوع')),
      sortValue: (m) => m.type,
      cell: (m) => <MovementBadge type={m.type} />,
    },
    {
      id: 'item',
      header: tx(L('Item', 'الصنف')),
      sortValue: (m) => tx(itemById(m.item)!.name),
      cell: (m) => <span className="font-medium">{tx(itemById(m.item)!.name)}</span>,
    },
    {
      id: 'qty',
      header: tx(L('Quantity', 'الكمية')),
      align: 'end',
      sortValue: (m) => m.qty,
      cell: (m) => (
        <bdi dir="ltr" className={cn('font-medium', m.qty < 0 ? 'text-danger' : 'text-success')}>
          {m.qty > 0 ? '+' : '−'}
          {formatNumber(Math.abs(m.qty), locale)}
        </bdi>
      ),
    },
    {
      id: 'route',
      header: tx(L('From → To', 'من ← إلى')),
      minWidth: 'xl',
      cell: (m) => (
        <span className="text-text-muted">
          {m.from ? tx(m.from) : '—'}
          <span aria-hidden="true">{locale === 'ar' ? '←' : '→'}</span> {m.to ? tx(m.to) : '—'}
        </span>
      ),
    },
    {
      id: 'user',
      header: tx(L('By', 'بواسطة')),
      minWidth: 'lg',
      sortValue: (m) => m.user,
      cell: (m) => <span className="text-text-muted">{m.user}</span>,
    },
    {
      id: 'status',
      header: tx(L('Status', 'الحالة')),
      cell: (m) =>
        m.status === 'pending' ? (
          <Badge tone="warning" dot>
            {tx(L('Pending approval', 'بانتظار الاعتماد'))}
          </Badge>
        ) : (
          <Badge tone="success" dot>
            {tx(L('Posted', 'مُرحّل'))}
          </Badge>
        ),
    },
  ];

  return (
    <ShellSection>
      <div className="space-y-5">
        <PageHeader
          title={tx(L('Stock movements', 'حركات المخزون'))}
          description={tx(
            L(
              'The immutable ledger: every receipt, issue, transfer and adjustment. Corrections are new entries, never edits.',
              'السجل غير القابل للتعديل: كل استلام وصرف وتحويل وتسوية. التصحيح يتم بقيد جديد، لا بالتعديل.',
            ),
          )}
          status="preview"
          actions={
            can('stock.move') && (
              <>
                <Button size="sm" asChild>
                  <Link to="/app/stock/issue">
                    <ArrowUpFromLine className="size-4" aria-hidden="true" />
                    {tx(L('Issue', 'صرف'))}
                  </Link>
                </Button>
                <Button size="sm" asChild>
                  <Link to="/app/stock/transfer">
                    <ArrowLeftRight className="size-4" aria-hidden="true" />
                    {tx(L('Transfer', 'تحويل'))}
                  </Link>
                </Button>
                {can('stock.adjust') && (
                  <Button size="sm" asChild>
                    <Link to="/app/stock/adjust">
                      <Scale className="size-4" aria-hidden="true" />
                      {tx(L('Adjust', 'تسوية'))}
                    </Link>
                  </Button>
                )}
                <Button size="sm" variant="primary" asChild>
                  <Link to="/app/stock/receive">
                    <ArrowDownToLine className="size-4" aria-hidden="true" />
                    {tx(L('Receive', 'استلام'))}
                  </Link>
                </Button>
              </>
            )
          }
        />
        <AvailabilityBanner step={4} />
        <Card>
          <div className="flex flex-wrap items-center gap-3 border-b border-border p-4">
            <SegmentedControl<'all' | MovementType>
              label={tx(L('Movement type', 'نوع الحركة'))}
              value={type}
              onValueChange={setType}
              options={[
                { value: 'all', label: tx(L('All', 'الكل')) },
                ...(
                  ['receipt', 'issue', 'transfer', 'adjustment', 'reversal'] as MovementType[]
                ).map((t) => ({ value: t, label: tx(MOVEMENT_META[t].label) })),
              ]}
            />
            <div className="ms-auto flex items-center gap-2">
              <SampleTag />
              {can('stocktake.approve') ? (
                <Button size="sm" variant="ghost" asChild>
                  <Link to="/app/stock/approvals">{tx(L('Approvals', 'الاعتمادات'))}</Link>
                </Button>
              ) : null}
              <IconButton
                icon={Download}
                variant="secondary"
                label={tx(L('Export (CSV)', 'تصدير (CSV)'))}
                disabledReason={unavailable(8)}
              />
            </div>
          </div>
          <DataTable
            caption={tx(L('Stock movements', 'حركات المخزون'))}
            columns={columns}
            data={rows}
            getRowId={(m) => m.id}
            onRowClick={setSelected}
            mobileCard={(m) => (
              <div className="flex items-center gap-3">
                <MovementBadge type={m.type} />
                <span className="min-w-0 flex-1 truncate text-body-sm font-medium">
                  {tx(itemById(m.item)!.name)}
                </span>
                <bdi
                  dir="ltr"
                  className={cn('tabular font-medium', m.qty < 0 ? 'text-danger' : 'text-success')}
                >
                  {m.qty > 0 ? '+' : '−'}
                  {Math.abs(m.qty)}
                </bdi>
              </div>
            )}
            empty={
              <EmptyState
                compact
                title={tx(L('No movements of this type', 'لا توجد حركات من هذا النوع'))}
              />
            }
          />
        </Card>
      </div>

      <Drawer
        open={selected !== null}
        onOpenChange={(open) => !open && setSelected(null)}
        title={selected?.ref ?? ''}
        description={selected ? tx(MOVEMENT_META[selected.type].label) : undefined}
        footer={
          selected &&
          can('stock.adjust') &&
          selected.type !== 'reversal' && (
            <Button variant="danger-soft" icon={Undo2} onClick={() => setReverse(true)}>
              {tx(L('Reverse', 'عكس القيد'))}
            </Button>
          )
        }
      >
        {selected && (
          <div className="space-y-4 p-5">
            <SampleTag />
            <DescriptionList
              items={[
                { label: tx(L('Item', 'الصنف')), value: tx(itemById(selected.item)!.name) },
                { label: tx(L('Quantity', 'الكمية')), value: <bdi dir="ltr">{selected.qty}</bdi> },
                { label: tx(L('From', 'من')), value: selected.from ? tx(selected.from) : '—' },
                { label: tx(L('To', 'إلى')), value: selected.to ? tx(selected.to) : '—' },
                {
                  label: tx(L('Lot', 'الدفعة')),
                  value: selected.lot ? <Ltr mono>{selected.lot}</Ltr> : '—',
                },
                { label: tx(L('Recorded by', 'سجّلها')), value: selected.user },
                { label: tx(L('Time', 'الوقت')), value: formatDateTime(selected.at, locale) },
              ]}
            />
            <Notice tone="neutral">
              {tx(
                L(
                  'Ledger entries cannot be edited or deleted. A reversal creates a new, linked entry.',
                  'لا يمكن تعديل قيود السجل أو حذفها. عكس القيد ينشئ قيدًا جديدًا مرتبطًا.',
                ),
              )}
            </Notice>
          </div>
        )}
      </Drawer>
      <ConfirmDialog
        open={reverse}
        onOpenChange={setReverse}
        title={tx(L('Reverse this movement?', 'عكس هذه الحركة؟'))}
        consequence={tx(
          L(
            'A new entry with the opposite quantity will be posted and linked to the original. The original stays in the ledger.',
            'سيُرحّل قيد جديد بالكمية المعاكسة ومرتبط بالأصل. يبقى القيد الأصلي في السجل.',
          ),
        )}
        confirmLabel={tx(L('Post reversal', 'ترحيل العكس'))}
        requireReason
        disabledReason={unavailable(4)}
        onConfirm={() => undefined}
      />
    </ShellSection>
  );
}

/* ───────────────────────── Movement forms ───────────────────────── */

type Kind = 'receive' | 'issue' | 'transfer' | 'adjust';

const KIND_META: Record<
  Kind,
  {
    title: ReturnType<typeof L>;
    description: ReturnType<typeof L>;
    submit: ReturnType<typeof L>;
    icon: typeof Scale;
  }
> = {
  receive: {
    title: L('Receive stock', 'استلام مخزون'),
    description: L('Record goods arriving into a location.', 'سجّل البضائع الواردة إلى موقع.'),
    submit: L('Post receipt', 'ترحيل الاستلام'),
    icon: ArrowDownToLine,
  },
  issue: {
    title: L('Issue stock', 'صرف مخزون'),
    description: L(
      'Record stock consumed, sold, wasted or damaged.',
      'سجّل المخزون المستهلك أو المباع أو الهالك أو التالف.',
    ),
    submit: L('Post issue', 'ترحيل الصرف'),
    icon: ArrowUpFromLine,
  },
  transfer: {
    title: L('Transfer stock', 'تحويل مخزون'),
    description: L(
      'Move stock between locations or branches. The receiving side confirms arrival.',
      'انقل المخزون بين المواقع أو الفروع. يؤكد الطرف المستلم الوصول.',
    ),
    submit: L('Send transfer', 'إرسال التحويل'),
    icon: ArrowLeftRight,
  },
  adjust: {
    title: L('Request adjustment', 'طلب تسوية'),
    description: L(
      'Correct a quantity with a reason. Adjustments go to approval before they reach the ledger.',
      'صحّح كمية مع ذكر السبب. تمر التسويات بالاعتماد قبل وصولها للسجل.',
    ),
    submit: L('Submit for approval', 'إرسال للاعتماد'),
    icon: Scale,
  },
};

interface Line {
  item: SampleItem;
  qty: number;
  lot: string;
  expiry: string;
}

export function MovementFormPage({ kind }: { kind: Kind }) {
  const { tx, locale } = useLocale();
  const { can } = useAccess();
  const [params] = useSearchParams();
  const meta = KIND_META[kind];
  const initial = SAMPLE_ITEMS.find((i) => i.id === params.get('item'));
  const [lines, setLines] = useState<Line[]>(
    initial ? [{ item: initial, qty: 1, lot: '', expiry: '' }] : [],
  );
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState('');
  const [location, setLocation] = useState('');
  const [to, setTo] = useState('');
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState<string[]>([]);
  const [submitted, setSubmitted] = useState(false);
  const [announce, setAnnounce] = useState('');
  const capability = kind === 'adjust' ? 'stock.adjust' : 'stock.move';

  const totalUnits = useMemo(
    () => lines.reduce((s, l) => s + (Number.isFinite(l.qty) ? l.qty : 0), 0),
    [lines],
  );
  if (!can(capability)) {
    return (
      <ShellSection>
        <PermissionState roles={rolesWith(capability)} />
      </ShellSection>
    );
  }

  const addByCode = () => {
    const value = code.trim();
    if (!value) return;
    const item = SAMPLE_ITEMS.find(
      (i) =>
        i.barcode === value ||
        i.sku.toLowerCase() === value.toLowerCase() ||
        i.name.en.toLowerCase().includes(value.toLowerCase()) ||
        i.name.ar.includes(value),
    );
    if (!item) {
      setCodeError(
        tx(
          L(
            'No item with this code in the sample catalog.',
            'لا يوجد صنف بهذا الكود في كتالوج العيّنة.',
          ),
        ),
      );
      return;
    }
    setCodeError('');
    setLines((ls) => {
      const existing = ls.find((l) => l.item.id === item.id);
      return existing
        ? ls.map((l) => (l.item.id === item.id ? { ...l, qty: l.qty + 1 } : l))
        : [...ls, { item, qty: 1, lot: '', expiry: '' }];
    });
    setAnnounce(`${tx(L('Added', 'أُضيف'))} ${tx(item.name)}`);
    setCode('');
  };

  const validate = () => {
    const e: string[] = [];
    if (!location)
      e.push(
        kind === 'receive'
          ? tx(L('Choose a destination location.', 'اختر موقع الاستلام.'))
          : tx(L('Choose a source location.', 'اختر الموقع المصدر.')),
      );
    if (kind === 'transfer' && (!to || to === location))
      e.push(
        tx(L('Choose a destination different from the source.', 'اختر وجهة مختلفة عن المصدر.')),
      );
    if (lines.length === 0) e.push(tx(L('Add at least one item.', 'أضف صنفًا واحدًا على الأقل.')));
    lines.forEach((l) => {
      if (!(l.qty > 0))
        e.push(
          `${tx(l.item.name)}: ${tx(L('quantity must be more than 0.', 'يجب أن تكون الكمية أكبر من 0.'))}`,
        );
      if ((kind === 'issue' || kind === 'transfer') && l.qty > l.item.onHand)
        e.push(
          `${tx(l.item.name)}: ${tx(L(`only ${l.item.onHand} available.`, `المتاح ${l.item.onHand} فقط.`))}`,
        );
      if (kind === 'receive' && l.item.tracking === 'lot' && (!l.lot || !l.expiry))
        e.push(
          `${tx(l.item.name)}: ${tx(L('lot number and expiry date are required.', 'رقم الدفعة وتاريخ الصلاحية مطلوبان.'))}`,
        );
    });
    if ((kind === 'issue' || kind === 'adjust') && !reason)
      e.push(tx(L('Choose a reason.', 'اختر سببًا.')));
    if (kind === 'adjust' && note.trim().length < 10)
      e.push(
        tx(
          L(
            'Explain the adjustment (at least 10 characters).',
            'اشرح التسوية (10 أحرف على الأقل).',
          ),
        ),
      );
    setErrors(e);
    setSubmitted(e.length === 0);
  };

  const locations = [
    L('Shelf A1', 'الرف أ1'),
    L('Shelf A2', 'الرف أ2'),
    L('Cold chain fridge', 'ثلاجة السلسلة الباردة'),
    L('Front counter', 'الكاونتر الأمامي'),
    L('Central warehouse', 'المخزن المركزي'),
  ];

  return (
    <ShellSection>
      <div className="space-y-5">
        <PageHeader
          breadcrumbs={[
            { label: tx(L('Stock movements', 'حركات المخزون')), to: '/app/stock' },
            { label: tx(meta.title) },
          ]}
          title={tx(meta.title)}
          description={tx(meta.description)}
          status="preview"
        />
        <AvailabilityBanner step={4}>
          {tx(
            L(
              'Scanning and validation work against the Sample catalog. Posting connects with the stock ledger.',
              'المسح والتحقق يعملان على كتالوج العيّنة. الترحيل يُربط مع سجل المخزون.',
            ),
          )}
        </AvailabilityBanner>
        <div className="grid gap-6 xl:grid-cols-12">
          <div className="space-y-6 xl:col-span-8">
            <Card>
              <CardHeader title={tx(L('Where', 'المكان'))} />
              <CardBody className="grid gap-4 sm:grid-cols-2">
                <Field
                  label={
                    kind === 'receive'
                      ? tx(L('Destination', 'موقع الاستلام'))
                      : tx(L('Source location', 'الموقع المصدر'))
                  }
                  required
                >
                  <NativeSelect value={location} onChange={(e) => setLocation(e.target.value)}>
                    <option value="">{tx(L('Choose…', 'اختر…'))}</option>
                    {locations.map((l) => (
                      <option key={l.en} value={l.en}>
                        {tx(l)}
                      </option>
                    ))}
                  </NativeSelect>
                </Field>
                {kind === 'transfer' && (
                  <Field label={tx(L('Destination', 'الوجهة'))} required>
                    <NativeSelect value={to} onChange={(e) => setTo(e.target.value)}>
                      <option value="">{tx(L('Choose…', 'اختر…'))}</option>
                      {locations.map((l) => (
                        <option key={l.en} value={l.en}>
                          {tx(l)}
                        </option>
                      ))}
                    </NativeSelect>
                  </Field>
                )}
                {(kind === 'issue' || kind === 'adjust') && (
                  <Field label={tx(L('Reason', 'السبب'))} required>
                    <NativeSelect value={reason} onChange={(e) => setReason(e.target.value)}>
                      <option value="">{tx(L('Choose…', 'اختر…'))}</option>
                      {(kind === 'issue'
                        ? [
                            L('Consumption', 'استهلاك'),
                            L('Sale / dispensing', 'بيع / صرف'),
                            L('Waste', 'هالك'),
                            L('Damage', 'تلف'),
                            L('Other', 'أخرى'),
                          ]
                        : [
                            L('Count correction', 'تصحيح عدّ'),
                            L('Damage found', 'اكتشاف تلف'),
                            L('Expired', 'منتهي الصلاحية'),
                            L('Data entry error', 'خطأ إدخال'),
                            L('Other', 'أخرى'),
                          ]
                      ).map((r) => (
                        <option key={r.en} value={r.en}>
                          {tx(r)}
                        </option>
                      ))}
                    </NativeSelect>
                  </Field>
                )}
              </CardBody>
            </Card>

            <Card>
              <CardHeader
                title={tx(L('Items', 'الأصناف'))}
                description={tx(
                  L(
                    'Scan with a camera or USB scanner, or type a code or name and press Enter.',
                    'امسح بالكاميرا أو بماسح USB، أو اكتب كودًا أو اسمًا واضغط Enter.',
                  ),
                )}
                meta={<SampleTag />}
              />
              <CardBody className="space-y-4">
                <form
                  className="flex gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    addByCode();
                  }}
                >
                  <div className="flex-1">
                    <Field
                      label={tx(L('Scan or search', 'امسح أو ابحث'))}
                      labelHidden
                      error={codeError}
                    >
                      <TextInput
                        startIcon={ScanLine}
                        value={code}
                        onChange={(e) => setCode(e.target.value)}
                        placeholder={tx(
                          L(
                            'Barcode, SKU or name — try 6221025004512',
                            'باركود أو كود أو اسم — جرّب 6221025004512',
                          ),
                        )}
                        autoComplete="off"
                      />
                    </Field>
                  </div>
                  <Button type="submit">{tx(L('Add', 'إضافة'))}</Button>
                </form>
                <p className="sr-only" aria-live="polite">
                  {announce}
                </p>
                {lines.length === 0 ? (
                  <EmptyState
                    compact
                    framed={false}
                    icon={Package}
                    title={tx(L('No items yet', 'لا توجد أصناف بعد'))}
                    body={tx(
                      L(
                        'Scanned items appear here. Scanning the same code again adds one.',
                        'تظهر الأصناف الممسوحة هنا. مسح الكود نفسه مرة أخرى يضيف واحدًا.',
                      ),
                    )}
                  />
                ) : (
                  <ul className="divide-y divide-border rounded-md border border-border">
                    {lines.map((line, index) => (
                      <li key={line.item.id} className="flex flex-wrap items-center gap-4 p-3">
                        <div className="min-w-40 flex-1">
                          <p className="text-body-sm font-medium text-text">{tx(line.item.name)}</p>
                          <p className="text-caption text-text-subtle">
                            <Ltr mono>{line.item.sku}</Ltr> · {tx(L('Available', 'المتاح'))}{' '}
                            {formatNumber(line.item.onHand, locale)} {tx(line.item.unit)}
                          </p>
                        </div>
                        <QuantityStepper
                          label={`${tx(L('Quantity for', 'كمية'))} ${tx(line.item.name)}`}
                          value={line.qty}
                          min={0}
                          unit={tx(line.item.unit)}
                          onChange={(qty) =>
                            setLines((ls) => ls.map((l, i) => (i === index ? { ...l, qty } : l)))
                          }
                        />
                        {kind === 'receive' && line.item.tracking === 'lot' && (
                          <div className="flex w-full gap-2 sm:w-auto">
                            <TextInput
                              size="sm"
                              aria-label={tx(L('Lot number', 'رقم الدفعة'))}
                              placeholder={tx(L('Lot', 'الدفعة'))}
                              dir="ltr"
                              className="w-28 font-mono"
                              value={line.lot}
                              onChange={(e) =>
                                setLines((ls) =>
                                  ls.map((l, i) =>
                                    i === index ? { ...l, lot: e.target.value } : l,
                                  ),
                                )
                              }
                            />
                            <TextInput
                              size="sm"
                              type="date"
                              aria-label={tx(L('Expiry date', 'تاريخ الصلاحية'))}
                              className="w-40"
                              value={line.expiry}
                              onChange={(e) =>
                                setLines((ls) =>
                                  ls.map((l, i) =>
                                    i === index ? { ...l, expiry: e.target.value } : l,
                                  ),
                                )
                              }
                            />
                          </div>
                        )}
                        <IconButton
                          size="sm"
                          icon={Trash2}
                          label={`${tx(L('Remove', 'إزالة'))} ${tx(line.item.name)}`}
                          onClick={() => setLines((ls) => ls.filter((_, i) => i !== index))}
                        />
                      </li>
                    ))}
                  </ul>
                )}
                {kind === 'adjust' && (
                  <Field
                    label={tx(L('Explanation', 'التوضيح'))}
                    required
                    hint={tx(
                      L('Approvers see this with your request.', 'يرى المعتمدون هذا مع طلبك.'),
                    )}
                  >
                    <Textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
                  </Field>
                )}
              </CardBody>
            </Card>
          </div>

          <aside className="xl:col-span-4">
            <Card className="xl:sticky xl:top-[calc(var(--sf-header)+1.5rem)]">
              <CardHeader title={tx(L('Summary', 'الملخص'))} />
              <CardBody className="space-y-4">
                <DescriptionList
                  items={[
                    { label: tx(L('Lines', 'البنود')), value: formatNumber(lines.length, locale) },
                    {
                      label: tx(L('Total units', 'إجمالي الوحدات')),
                      value: formatNumber(totalUnits, locale),
                    },
                  ]}
                />
                {errors.length > 0 && (
                  <Notice
                    tone="danger"
                    title={tx(L('Fix these before posting', 'صحّح ما يلي قبل الترحيل'))}
                  >
                    <ul className="list-disc ps-4">
                      {errors.map((e) => (
                        <li key={e}>{e}</li>
                      ))}
                    </ul>
                  </Notice>
                )}
                {submitted && <NotConnectedNotice step={4} />}
                <Button variant="primary" className="w-full" icon={meta.icon} onClick={validate}>
                  {tx(meta.submit)}
                </Button>
                <p className="text-caption text-text-subtle">
                  {tx(
                    L(
                      'Checks run now; posting is not available until Step 4.',
                      'تُجرى الفحوص الآن؛ الترحيل غير متاح حتى الخطوة 4.',
                    ),
                  )}
                </p>
              </CardBody>
            </Card>
          </aside>
        </div>
      </div>
    </ShellSection>
  );
}

/* ───────────────────────── Approvals ───────────────────────── */

export function ApprovalsPage() {
  const { tx, locale } = useLocale();
  const { can } = useAccess();
  const unavailable = useUnavailable();
  const requests = SAMPLE_MOVEMENTS.filter((m) => m.status === 'pending');
  const [current, setCurrent] = useState(requests[0]?.id);
  if (!can('stocktake.approve')) {
    return (
      <ShellSection>
        <PermissionState
          roles={rolesWith('stocktake.approve')}
          what={tx(L('Approving adjustments is restricted.', 'اعتماد التسويات مقيّد.'))}
        />
      </ShellSection>
    );
  }
  const req = requests.find((r) => r.id === current);
  const item = req ? itemById(req.item)! : undefined;
  return (
    <ShellSection>
      <div className="space-y-5">
        <PageHeader
          breadcrumbs={[
            { label: tx(L('Stock movements', 'حركات المخزون')), to: '/app/stock' },
            { label: tx(L('Approvals', 'الاعتمادات')) },
          ]}
          title={tx(L('Approvals', 'الاعتمادات'))}
          description={tx(
            L(
              'Adjustments and stocktake results waiting for a decision.',
              'التسويات ونتائج الجرد بانتظار القرار.',
            ),
          )}
          status="preview"
        />
        <AvailabilityBanner step={4} />
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-5">
            <CardHeader title={tx(L('Waiting', 'بالانتظار'))} meta={<SampleTag />} />
            <ul className="p-2">
              {requests.map((r) => (
                <li key={r.id}>
                  <button
                    type="button"
                    onClick={() => setCurrent(r.id)}
                    aria-current={r.id === current}
                    className={cn(
                      'flex w-full items-center gap-3 rounded-md px-3 py-3 text-start',
                      r.id === current ? 'bg-surface-selected' : 'hover:bg-surface-hover',
                    )}
                  >
                    <MovementBadge type={r.type} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-body-sm font-medium text-text">
                        {tx(itemById(r.item)!.name)}
                      </span>
                      <span className="text-caption text-text-muted">
                        {r.user} · {formatDateTime(r.at, locale)}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </Card>
          {req && item && (
            <Card className="lg:col-span-7">
              <CardHeader
                title={<Ltr mono>{req.ref}</Ltr>}
                description={`${tx(L('Requested by', 'طلبها'))} ${req.user}`}
                meta={<SampleTag />}
              />
              <CardBody className="space-y-4">
                <DescriptionList
                  columns={2}
                  items={[
                    { label: tx(L('Item', 'الصنف')), value: tx(item.name) },
                    { label: tx(L('Location', 'الموقع')), value: req.from ? tx(req.from) : '—' },
                    { label: tx(L('Before', 'قبل')), value: formatNumber(item.onHand, locale) },
                    {
                      label: tx(L('After', 'بعد')),
                      value: formatNumber(item.onHand + req.qty, locale),
                    },
                    { label: tx(L('Reason', 'السبب')), value: tx(L('Damage found', 'اكتشاف تلف')) },
                    {
                      label: tx(L('Value impact', 'الأثر المالي')),
                      value: <bdi dir="ltr">{formatNumber(req.qty * item.unitCost, locale)}</bdi>,
                    },
                  ]}
                />
                <Notice tone="neutral">
                  {tx(
                    L(
                      'You cannot approve a request you made yourself.',
                      'لا يمكنك اعتماد طلب قدّمته بنفسك.',
                    ),
                  )}
                </Notice>
                <div className="flex flex-wrap justify-end gap-2">
                  <Button icon={X} disabledReason={unavailable(4)}>
                    {tx(L('Reject', 'رفض'))}
                  </Button>
                  <Button variant="primary" icon={Check} disabledReason={unavailable(4)}>
                    {tx(L('Approve', 'اعتماد'))}
                  </Button>
                </div>
              </CardBody>
            </Card>
          )}
        </div>
      </div>
    </ShellSection>
  );
}
