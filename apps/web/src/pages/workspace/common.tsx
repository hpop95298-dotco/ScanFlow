import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowLeftRight,
  ArrowUpFromLine,
  CalendarClock,
  CheckCircle2,
  PackageX,
  Scale,
  Undo2,
} from 'lucide-react';
import { L, useLocale } from '../../lib/locale';
import {
  itemHealth,
  SAMPLE_ITEMS,
  type Health,
  type MovementType,
  type SampleItem,
} from '../../sample/data';
import { Badge, type Tone } from '../../ui/display';

export const HEALTH_META: Record<
  Health,
  { tone: Tone; label: ReturnType<typeof L>; icon: typeof CheckCircle2 }
> = {
  ok: { tone: 'success', label: L('In stock', 'متوفر'), icon: CheckCircle2 },
  low: { tone: 'warning', label: L('Low stock', 'مخزون منخفض'), icon: AlertTriangle },
  out: { tone: 'danger', label: L('Out of stock', 'نفد'), icon: PackageX },
  expiring: {
    tone: 'accent',
    label: L('Expiring soon', 'قرب انتهاء الصلاحية'),
    icon: CalendarClock,
  },
};

export function HealthBadge({ item }: { item: SampleItem }) {
  const { tx } = useLocale();
  const meta = HEALTH_META[itemHealth(item)];
  return (
    <Badge tone={meta.tone} icon={meta.icon}>
      {tx(meta.label)}
    </Badge>
  );
}

export const MOVEMENT_META: Record<
  MovementType,
  { tone: Tone; label: ReturnType<typeof L>; icon: typeof Scale }
> = {
  receipt: { tone: 'success', label: L('Receipt', 'استلام'), icon: ArrowDownToLine },
  issue: { tone: 'primary', label: L('Issue', 'صرف'), icon: ArrowUpFromLine },
  transfer: { tone: 'accent', label: L('Transfer', 'تحويل'), icon: ArrowLeftRight },
  adjustment: { tone: 'warning', label: L('Adjustment', 'تسوية'), icon: Scale },
  reversal: { tone: 'neutral', label: L('Reversal', 'عكس قيد'), icon: Undo2 },
};

export function MovementBadge({ type }: { type: MovementType }) {
  const { tx } = useLocale();
  const meta = MOVEMENT_META[type];
  return (
    <Badge tone={meta.tone} icon={meta.icon}>
      {tx(meta.label)}
    </Badge>
  );
}

export const itemById = (id: string) => SAMPLE_ITEMS.find((i) => i.id === id);

export const TRACKING_LABEL = {
  quantity: L('Quantity', 'بالكمية'),
  lot: L('Lot & expiry', 'دفعة وصلاحية'),
  serial: L('Serial number', 'رقم تسلسلي'),
};
