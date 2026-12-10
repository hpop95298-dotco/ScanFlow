import { useState } from 'react';
import { useParams } from 'react-router';
import {
  Building2,
  ChevronDown,
  ChevronRight,
  MapPin,
  Plus,
  Printer,
  UserRoundCheck,
  Warehouse,
} from 'lucide-react';
import { useAccess } from '../../app/access';
import { cn } from '../../lib/cn';
import { formatDate, formatNumber } from '../../lib/format';
import { L, useLocale } from '../../lib/locale';
import {
  SAMPLE_ASSETS,
  SAMPLE_BRANCHES,
  SAMPLE_LOCATION_TREE,
  type LocationNode,
} from '../../sample/data';
import { ShellSection } from '../../shells/parts';
import { Button } from '../../ui/Button';
import { DataTable } from '../../ui/DataTable';
import {
  Badge,
  Card,
  CardBody,
  CardHeader,
  DescriptionList,
  Ltr,
  SampleTag,
  type Tone,
} from '../../ui/display';
import {
  AvailabilityBanner,
  EmptyState,
  NotConnectedNotice,
  PageHeader,
  useUnavailable,
} from '../../ui/feedback';
import { Field, NativeSelect, SegmentedControl, Textarea } from '../../ui/form';
import { BarcodeView } from '../../ui/misc';
import { Dialog, DialogClose, Tabs } from '../../ui/overlay';
import { NotFoundPage } from '../NotFoundPage';

type Asset = (typeof SAMPLE_ASSETS)[number];
const ASSET_STATUS: Record<Asset['status'], { tone: Tone; label: ReturnType<typeof L> }> = {
  inUse: { tone: 'success', label: L('In use', 'قيد الاستخدام') },
  storage: { tone: 'neutral', label: L('In storage', 'في المخزن') },
  repair: { tone: 'warning', label: L('Under repair', 'قيد الإصلاح') },
  retired: { tone: 'neutral', label: L('Retired', 'خارج الخدمة') },
};

function AssetStatus({ status }: { status: Asset['status'] }) {
  const { tx } = useLocale();
  return (
    <Badge tone={ASSET_STATUS[status].tone} dot>
      {tx(ASSET_STATUS[status].label)}
    </Badge>
  );
}

export function AssetsPage() {
  const { tx, locale } = useLocale();
  const { can } = useAccess();
  const unavailable = useUnavailable();
  const [status, setStatus] = useState<'all' | Asset['status']>('all');
  const rows = SAMPLE_ASSETS.filter((a) => status === 'all' || a.status === status);
  return (
    <ShellSection>
      <div className="space-y-5">
        <PageHeader
          title={tx(L('Assets', 'الأصول'))}
          description={tx(
            L(
              'Serialized equipment: who has it, where it is, and when it was last verified.',
              'المعدات ذات الأرقام التسلسلية: مع من، وأين، ومتى تم التحقق منها آخر مرة.',
            ),
          )}
          status="preview"
          actions={
            can('items.write') && (
              <Button variant="primary" size="sm" icon={Plus} disabledReason={unavailable(4)}>
                {tx(L('Add asset', 'إضافة أصل'))}
              </Button>
            )
          }
        />
        <AvailabilityBanner step={4} />
        <Card>
          <div className="flex flex-wrap items-center gap-3 border-b border-border p-4">
            <SegmentedControl<'all' | Asset['status']>
              label={tx(L('Status', 'الحالة'))}
              value={status}
              onValueChange={setStatus}
              options={[
                { value: 'all', label: tx(L('All', 'الكل')) },
                ...(Object.keys(ASSET_STATUS) as Asset['status'][]).map((s) => ({
                  value: s,
                  label: tx(ASSET_STATUS[s].label),
                })),
              ]}
            />
            <SampleTag className="ms-auto" />
          </div>
          <DataTable
            caption={tx(L('Asset register', 'سجل الأصول'))}
            data={rows}
            getRowId={(a) => a.id}
            rowHref={(a) => `/app/assets/${a.id}`}
            columns={[
              {
                id: 'tag',
                header: tx(L('Asset tag', 'رمز الأصل')),
                sortValue: (a) => a.tag,
                cell: (a) => (
                  <Ltr mono className="font-medium">
                    {a.tag}
                  </Ltr>
                ),
              },
              {
                id: 'name',
                header: tx(L('Name', 'الاسم')),
                sortValue: (a) => tx(a.name),
                cell: (a) => tx(a.name),
              },
              {
                id: 'serial',
                header: tx(L('Serial', 'الرقم التسلسلي')),
                cell: (a) => (
                  <Ltr mono className="text-text-muted">
                    {a.serial}
                  </Ltr>
                ),
                minWidth: 'lg',
              },
              {
                id: 'status',
                header: tx(L('Status', 'الحالة')),
                sortValue: (a) => a.status,
                cell: (a) => <AssetStatus status={a.status} />,
              },
              {
                id: 'location',
                header: tx(L('Location', 'الموقع')),
                cell: (a) => <span className="text-text-muted">{tx(a.location)}</span>,
                minWidth: 'md',
              },
              {
                id: 'assignee',
                header: tx(L('Assigned to', 'مُسلَّم إلى')),
                cell: (a) => a.assignee ?? <span className="text-text-subtle">—</span>,
                minWidth: 'lg',
              },
              {
                id: 'verified',
                header: tx(L('Last verified', 'آخر تحقق')),
                sortValue: (a) => a.verified,
                cell: (a) => formatDate(a.verified, locale),
                minWidth: 'xl',
              },
            ]}
            mobileCard={(a) => (
              <div className="flex items-center justify-between gap-2">
                <span className="min-w-0">
                  <span className="block truncate text-body-sm font-medium">{tx(a.name)}</span>
                  <Ltr mono className="text-caption text-text-subtle">
                    {a.tag}
                  </Ltr>
                </span>
                <AssetStatus status={a.status} />
              </div>
            )}
            empty={
              <EmptyState
                compact
                title={tx(L('No assets with this status', 'لا توجد أصول بهذه الحالة'))}
              />
            }
          />
        </Card>
      </div>
    </ShellSection>
  );
}

export function AssetDetailPage() {
  const { assetId } = useParams();
  const { tx, locale } = useLocale();
  const { can } = useAccess();
  const [assign, setAssign] = useState(false);
  const [tried, setTried] = useState(false);
  const [person, setPerson] = useState('');
  const unavailable = useUnavailable();
  const asset = SAMPLE_ASSETS.find((a) => a.id === assetId);
  if (!asset) return <NotFoundPage home="/app/assets" />;
  return (
    <ShellSection>
      <div className="space-y-5">
        <PageHeader
          breadcrumbs={[
            { label: tx(L('Assets', 'الأصول')), to: '/app/assets' },
            { label: asset.tag },
          ]}
          title={tx(asset.name)}
          status="preview"
          meta={<AssetStatus status={asset.status} />}
          description={
            <span>
              <Ltr mono>{asset.tag}</Ltr> · {tx(L('Serial', 'الرقم التسلسلي'))}{' '}
              <Ltr mono>{asset.serial}</Ltr>
            </span>
          }
          actions={
            <>
              <Button size="sm" icon={Printer} disabledReason={unavailable(5)}>
                {tx(L('Print tag', 'طباعة الرمز'))}
              </Button>
              {(can('stock.move') || can('items.write')) && asset.status !== 'retired' && (
                <Button
                  size="sm"
                  variant="primary"
                  icon={UserRoundCheck}
                  onClick={() => setAssign(true)}
                >
                  {asset.assignee
                    ? tx(L('Reassign / return', 'إعادة تسليم / إرجاع'))
                    : tx(L('Assign', 'تسليم'))}
                </Button>
              )}
            </>
          }
        />
        <AvailabilityBanner step={4} />
        <div className="grid gap-6 xl:grid-cols-12">
          <div className="xl:col-span-8">
            <Tabs
              label={tx(L('Asset sections', 'أقسام الأصل'))}
              tabs={[
                {
                  value: 'overview',
                  label: tx(L('Overview', 'نظرة عامة')),
                  content: (
                    <Card>
                      <CardHeader
                        title={tx(L('Current state', 'الحالة الحالية'))}
                        meta={<SampleTag />}
                      />
                      <CardBody>
                        <DescriptionList
                          columns={2}
                          items={[
                            { label: tx(L('Location', 'الموقع')), value: tx(asset.location) },
                            {
                              label: tx(L('Assigned to', 'مُسلَّم إلى')),
                              value: asset.assignee ?? '—',
                            },
                            {
                              label: tx(L('Last verified', 'آخر تحقق')),
                              value: formatDate(asset.verified, locale),
                            },
                            {
                              label: tx(L('Status', 'الحالة')),
                              value: tx(ASSET_STATUS[asset.status].label),
                            },
                          ]}
                        />
                      </CardBody>
                    </Card>
                  ),
                },
                {
                  value: 'history',
                  label: tx(L('Assignment history', 'سجل التسليم')),
                  content: (
                    <Card>
                      <ol className="space-y-0 p-5">
                        {[
                          [asset.verified, L('Verified in stocktake', 'تم التحقق في الجرد')],
                          ['2026-09-14', L('Assigned with handover note', 'سُلّم مع محضر تسليم')],
                          ['2025-03-02', L('Registered', 'سُجّل')],
                        ].map(([date, label], i) => (
                          <li key={i} className="relative flex gap-3 pb-5 ps-1 last:pb-0">
                            <span
                              className="relative z-[1] mt-1 size-2.5 shrink-0 rounded-full bg-primary"
                              aria-hidden="true"
                            />
                            <span className="text-body-sm text-text">
                              {tx(label as ReturnType<typeof L>)}
                              <span className="block text-caption text-text-muted">
                                {formatDate(date as string, locale)}
                              </span>
                            </span>
                          </li>
                        ))}
                      </ol>
                    </Card>
                  ),
                },
              ]}
            />
          </div>
          <Card className="xl:col-span-4">
            <CardHeader title={tx(L('Asset tag', 'رمز الأصل'))} />
            <CardBody className="flex flex-col items-center gap-3">
              <BarcodeView
                value={asset.tag}
                symbology="qrcode"
                label={`${tx(L('QR asset tag', 'رمز QR للأصل'))} ${asset.tag}`}
                className="w-36"
              />
              <Ltr mono className="text-body-sm">
                {asset.tag}
              </Ltr>
            </CardBody>
          </Card>
        </div>
      </div>
      <Dialog
        open={assign}
        onOpenChange={(o) => {
          setAssign(o);
          setTried(false);
        }}
        title={tx(L('Assign asset', 'تسليم الأصل'))}
        description={tx(asset.name)}
        footer={
          <>
            <DialogClose asChild>
              <Button>{tx(L('Cancel', 'إلغاء'))}</Button>
            </DialogClose>
            <Button variant="primary" onClick={() => setTried(true)} disabled={!person}>
              {tx(L('Assign', 'تسليم'))}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label={tx(L('Assign to', 'تسليم إلى'))} required>
            <NativeSelect value={person} onChange={(e) => setPerson(e.target.value)}>
              <option value="">{tx(L('Choose a person…', 'اختر شخصًا…'))}</option>
              <option value="return">{tx(L('Return to storage', 'إرجاع للمخزن'))}</option>
              <option>Dr. Salma Hassan</option>
              <option>Mona Adel</option>
            </NativeSelect>
          </Field>
          <Field
            label={tx(L('Handover note', 'محضر التسليم'))}
            hint={tx(
              L(
                'Condition, accessories, anything the next person should know.',
                'الحالة والملحقات وأي شيء يجب أن يعرفه المستلم.',
              ),
            )}
          >
            <Textarea rows={3} />
          </Field>
          {tried && <NotConnectedNotice step={4} />}
        </div>
      </Dialog>
    </ShellSection>
  );
}

/* ───────────────────────── Locations ───────────────────────── */

function TreeNode({
  node,
  depth,
  selected,
  onSelect,
}: {
  node: LocationNode;
  depth: number;
  selected: string;
  onSelect: (n: LocationNode) => void;
}) {
  const { tx, locale } = useLocale();
  const [open, setOpen] = useState(depth < 1);
  const hasChildren = Boolean(node.children?.length);
  return (
    <li
      role="treeitem"
      aria-expanded={hasChildren ? open : undefined}
      aria-selected={selected === node.id}
    >
      <div
        className={cn(
          'flex items-center gap-1.5 rounded-md py-1.5 pe-2',
          selected === node.id ? 'bg-surface-selected' : 'hover:bg-surface-hover',
        )}
        style={{ paddingInlineStart: `${depth * 1.25 + 0.25}rem` }}
      >
        <button
          type="button"
          aria-label={open ? tx(L('Collapse', 'طي')) : tx(L('Expand', 'توسيع'))}
          className={cn(
            'inline-flex size-6 items-center justify-center rounded-sm text-text-subtle',
            !hasChildren && 'invisible',
          )}
          onClick={() => setOpen((o) => !o)}
        >
          {open ? (
            <ChevronDown className="size-4" aria-hidden="true" />
          ) : (
            <ChevronRight className="flip-rtl size-4" aria-hidden="true" />
          )}
        </button>
        <button
          type="button"
          onClick={() => onSelect(node)}
          className="flex flex-1 items-center gap-2 text-start text-body-sm"
        >
          {node.kind === 'warehouse' ? (
            <Warehouse className="size-4 text-primary" aria-hidden="true" />
          ) : (
            <MapPin className="size-4 text-text-subtle" aria-hidden="true" />
          )}
          <span className="flex-1 font-medium text-text">{tx(node.name)}</span>
          <span className="tabular text-caption text-text-muted">
            {formatNumber(node.items, locale)}
          </span>
        </button>
      </div>
      {open && hasChildren && (
        <ul role="group">
          {node.children!.map((c) => (
            <TreeNode
              key={c.id}
              node={c}
              depth={depth + 1}
              selected={selected}
              onSelect={onSelect}
            />
          ))}
        </ul>
      )}
    </li>
  );
}

export function LocationsPage() {
  const { tx, locale } = useLocale();
  const { can } = useAccess();
  const unavailable = useUnavailable();
  const [branch, setBranch] = useState(SAMPLE_BRANCHES[0]!.id);
  const [selected, setSelected] = useState<LocationNode>(SAMPLE_LOCATION_TREE[0]!);
  const KIND = {
    warehouse: L('Warehouse', 'مخزن'),
    zone: L('Zone', 'منطقة'),
    shelf: L('Shelf', 'رف'),
    bin: L('Bin', 'خانة'),
  };
  return (
    <ShellSection>
      <div className="space-y-5">
        <PageHeader
          title={tx(L('Branches & locations', 'الفروع والمواقع'))}
          description={tx(
            L(
              'Where stock physically lives: branch → warehouse → zone → shelf → bin.',
              'أين يوجد المخزون فعليًا: فرع ← مخزن ← منطقة ← رف ← خانة.',
            ),
          )}
          status="preview"
          actions={
            can('items.write') && (
              <Button variant="primary" size="sm" icon={Plus} disabledReason={unavailable(3)}>
                {tx(L('Add location', 'إضافة موقع'))}
              </Button>
            )
          }
        />
        <AvailabilityBanner step={3} />
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-3">
            <CardHeader title={tx(L('Branches', 'الفروع'))} meta={<SampleTag />} />
            <ul className="p-2">
              {SAMPLE_BRANCHES.map((b) => (
                <li key={b.id}>
                  <button
                    type="button"
                    onClick={() => setBranch(b.id)}
                    aria-current={branch === b.id}
                    className={cn(
                      'flex w-full items-start gap-3 rounded-md px-3 py-2.5 text-start',
                      branch === b.id ? 'bg-surface-selected' : 'hover:bg-surface-hover',
                    )}
                  >
                    <Building2 className="mt-0.5 size-4 text-primary" aria-hidden="true" />
                    <span>
                      <span className="block text-body-sm font-medium text-text">{tx(b.name)}</span>
                      <span className="text-caption text-text-muted">
                        {formatNumber(b.locations, locale)} {tx(L('locations', 'موقع'))} ·{' '}
                        {tx(b.address)}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </Card>
          <Card className="lg:col-span-5">
            <CardHeader title={tx(L('Location tree', 'شجرة المواقع'))} />
            <ul role="tree" aria-label={tx(L('Location tree', 'شجرة المواقع'))} className="p-2">
              {SAMPLE_LOCATION_TREE.map((n) => (
                <TreeNode
                  key={n.id}
                  node={n}
                  depth={0}
                  selected={selected.id}
                  onSelect={setSelected}
                />
              ))}
            </ul>
          </Card>
          <Card className="lg:col-span-4">
            <CardHeader title={tx(selected.name)} description={tx(KIND[selected.kind])} />
            <CardBody className="space-y-4">
              <DescriptionList
                items={[
                  {
                    label: tx(L('Items stored', 'الأصناف المخزنة')),
                    value: formatNumber(selected.items, locale),
                  },
                  {
                    label: tx(L('Sub-locations', 'مواقع فرعية')),
                    value: formatNumber(selected.children?.length ?? 0, locale),
                  },
                ]}
              />
              <BarcodeView
                value={`LOC-${selected.id.toUpperCase()}`}
                label={tx(L('Location label', 'ملصق الموقع'))}
              />
            </CardBody>
          </Card>
        </div>
      </div>
    </ShellSection>
  );
}
