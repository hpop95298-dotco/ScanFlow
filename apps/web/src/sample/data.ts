/**
 * SAMPLE DATA — illustrative only.
 *
 * Used by designed screens whose backend does not exist yet (docs/design/PAGE_INVENTORY.md 🎨).
 * Every place that renders these values shows the "Sample" tag and an AvailabilityBanner.
 * Never import this module from code that talks to the real API.
 */
import { L } from '../lib/locale';
import type { Role } from '../app/access';

export const SAMPLE_CURRENCY = 'EGP';

export type Tracking = 'quantity' | 'lot' | 'serial';
export type Health = 'ok' | 'low' | 'out' | 'expiring';

export interface SampleItem {
  id: string;
  sku: string;
  name: ReturnType<typeof L>;
  category: ReturnType<typeof L>;
  type: ReturnType<typeof L>;
  tracking: Tracking;
  unit: ReturnType<typeof L>;
  onHand: number;
  min: number;
  unitCost: number;
  locations: number;
  nearestExpiry?: string;
  barcode: string;
  updated: string;
}

const C = {
  medicines: L('Medicines', 'أدوية'),
  supplies: L('Medical supplies', 'مستلزمات طبية'),
  lab: L('Lab equipment', 'أجهزة معامل'),
  food: L('Dry food', 'مواد غذائية جافة'),
  cleaning: L('Cleaning', 'مواد تنظيف'),
};
const T = {
  consumable: L('Consumable', 'مستهلك'),
  medicine: L('Medicine', 'دواء'),
  equipment: L('Equipment', 'معدات'),
};
const U = {
  box: L('box', 'علبة'),
  pack: L('pack', 'عبوة'),
  unit: L('unit', 'وحدة'),
  kg: L('kg', 'كجم'),
  l: L('L', 'لتر'),
};

/** Base units offered by the item form (value = English symbol). */
export const SAMPLE_UNITS = [U.unit, U.box, U.pack, U.kg, U.l];

export const SAMPLE_ITEMS: SampleItem[] = [
  {
    id: 'itm-001',
    sku: 'MED-PCM-500',
    name: L('Paracetamol 500 mg', 'باراسيتامول 500 مجم'),
    category: C.medicines,
    type: T.medicine,
    tracking: 'lot',
    unit: U.box,
    onHand: 340,
    min: 120,
    unitCost: 38,
    locations: 3,
    nearestExpiry: '2027-01-08',
    barcode: '6221025004512',
    updated: '2026-12-09T14:20:00Z',
  },
  {
    id: 'itm-002',
    sku: 'MED-AMX-250',
    name: L('Amoxicillin 250 mg syrup', 'أموكسيسيلين 250 مجم شراب'),
    category: C.medicines,
    type: T.medicine,
    tracking: 'lot',
    unit: U.box,
    onHand: 42,
    min: 60,
    unitCost: 54,
    locations: 2,
    nearestExpiry: '2026-12-28',
    barcode: '6221025007711',
    updated: '2026-12-10T08:05:00Z',
  },
  {
    id: 'itm-003',
    sku: 'SUP-GLV-M',
    name: L('Nitrile gloves (M)', 'قفازات نيتريل (M)'),
    category: C.supplies,
    type: T.consumable,
    tracking: 'quantity',
    unit: U.box,
    onHand: 0,
    min: 40,
    unitCost: 95,
    locations: 1,
    barcode: '5012345678900',
    updated: '2026-12-08T11:42:00Z',
  },
  {
    id: 'itm-004',
    sku: 'SUP-SYR-5',
    name: L('Syringe 5 ml', 'سرنجة 5 مل'),
    category: C.supplies,
    type: T.consumable,
    tracking: 'lot',
    unit: U.pack,
    onHand: 1250,
    min: 400,
    unitCost: 2.5,
    locations: 4,
    nearestExpiry: '2028-03-01',
    barcode: '5012345678917',
    updated: '2026-12-07T16:30:00Z',
  },
  {
    id: 'itm-005',
    sku: 'LAB-CEN-01',
    name: L('Benchtop centrifuge', 'جهاز طرد مركزي مكتبي'),
    category: C.lab,
    type: T.equipment,
    tracking: 'serial',
    unit: U.unit,
    onHand: 4,
    min: 0,
    unitCost: 48000,
    locations: 2,
    barcode: 'AST-000184',
    updated: '2026-11-30T10:00:00Z',
  },
  {
    id: 'itm-006',
    sku: 'FOD-RIC-25',
    name: L('Basmati rice 25 kg', 'أرز بسمتي 25 كجم'),
    category: C.food,
    type: T.consumable,
    tracking: 'lot',
    unit: U.kg,
    onHand: 175,
    min: 200,
    unitCost: 62,
    locations: 1,
    nearestExpiry: '2027-06-15',
    barcode: '6224000123459',
    updated: '2026-12-10T07:15:00Z',
  },
  {
    id: 'itm-007',
    sku: 'CLN-DSF-5L',
    name: L('Surface disinfectant 5 L', 'مطهر أسطح 5 لتر'),
    category: C.cleaning,
    type: T.consumable,
    tracking: 'quantity',
    unit: U.l,
    onHand: 86,
    min: 30,
    unitCost: 140,
    locations: 3,
    barcode: '6223001987654',
    updated: '2026-12-06T13:00:00Z',
  },
  {
    id: 'itm-008',
    sku: 'MED-INS-RAP',
    name: L('Rapid-acting insulin pen', 'قلم إنسولين سريع المفعول'),
    category: C.medicines,
    type: T.medicine,
    tracking: 'lot',
    unit: U.unit,
    onHand: 24,
    min: 20,
    unitCost: 310,
    locations: 1,
    nearestExpiry: '2026-12-22',
    barcode: '6221025009920',
    updated: '2026-12-09T09:10:00Z',
  },
];

export function itemHealth(item: SampleItem, today = new Date('2026-12-10')): Health {
  if (item.onHand <= 0) return 'out';
  if (
    item.nearestExpiry &&
    (new Date(item.nearestExpiry).getTime() - today.getTime()) / 86_400_000 <= 30
  )
    return 'expiring';
  if (item.onHand < item.min) return 'low';
  return 'ok';
}

export const SAMPLE_BRANCHES = [
  {
    id: 'br-1',
    name: L('Downtown pharmacy', 'صيدلية وسط البلد'),
    address: L('Cairo', 'القاهرة'),
    locations: 14,
    members: 6,
  },
  {
    id: 'br-2',
    name: L('Nasr City branch', 'فرع مدينة نصر'),
    address: L('Cairo', 'القاهرة'),
    locations: 9,
    members: 4,
  },
  {
    id: 'br-3',
    name: L('Central warehouse', 'المخزن المركزي'),
    address: L('Giza', 'الجيزة'),
    locations: 32,
    members: 5,
  },
];

export interface LocationNode {
  id: string;
  name: ReturnType<typeof L>;
  kind: 'warehouse' | 'zone' | 'shelf' | 'bin';
  items: number;
  children?: LocationNode[];
}

export const SAMPLE_LOCATION_TREE: LocationNode[] = [
  {
    id: 'loc-1',
    name: L('Main store room', 'غرفة التخزين الرئيسية'),
    kind: 'warehouse',
    items: 186,
    children: [
      {
        id: 'loc-1a',
        name: L('Zone A — Medicines', 'المنطقة أ — أدوية'),
        kind: 'zone',
        items: 120,
        children: [
          { id: 'loc-1a1', name: L('Shelf A1', 'الرف أ1'), kind: 'shelf', items: 48 },
          { id: 'loc-1a2', name: L('Shelf A2', 'الرف أ2'), kind: 'shelf', items: 41 },
          {
            id: 'loc-1a3',
            name: L('Cold chain fridge', 'ثلاجة السلسلة الباردة'),
            kind: 'bin',
            items: 31,
          },
        ],
      },
      {
        id: 'loc-1b',
        name: L('Zone B — Supplies', 'المنطقة ب — مستلزمات'),
        kind: 'zone',
        items: 66,
        children: [{ id: 'loc-1b1', name: L('Shelf B1', 'الرف ب1'), kind: 'shelf', items: 66 }],
      },
    ],
  },
  { id: 'loc-2', name: L('Front counter', 'الكاونتر الأمامي'), kind: 'zone', items: 54 },
];

export type MovementType = 'receipt' | 'issue' | 'transfer' | 'adjustment' | 'reversal';

export const SAMPLE_MOVEMENTS = [
  {
    id: 'mv-1048',
    ref: 'RCV-2026-1048',
    type: 'receipt' as MovementType,
    item: 'itm-001',
    qty: 120,
    from: null,
    to: L('Shelf A1', 'الرف أ1'),
    lot: 'PCM-2611-A',
    user: 'Mona Adel',
    at: '2026-12-10T09:12:00Z',
    status: 'posted',
  },
  {
    id: 'mv-1047',
    ref: 'ISS-2026-0931',
    type: 'issue' as MovementType,
    item: 'itm-002',
    qty: -18,
    from: L('Shelf A2', 'الرف أ2'),
    to: null,
    lot: 'AMX-2607-C',
    user: 'Karim Fathy',
    at: '2026-12-10T08:40:00Z',
    status: 'posted',
  },
  {
    id: 'mv-1046',
    ref: 'TRF-2026-0212',
    type: 'transfer' as MovementType,
    item: 'itm-004',
    qty: 200,
    from: L('Central warehouse', 'المخزن المركزي'),
    to: L('Downtown pharmacy', 'صيدلية وسط البلد'),
    lot: 'SYR-2603-B',
    user: 'Mona Adel',
    at: '2026-12-09T15:05:00Z',
    status: 'posted',
  },
  {
    id: 'mv-1045',
    ref: 'ADJ-2026-0057',
    type: 'adjustment' as MovementType,
    item: 'itm-003',
    qty: -6,
    from: L('Shelf B1', 'الرف ب1'),
    to: null,
    lot: null,
    user: 'Hana Said',
    at: '2026-12-09T11:20:00Z',
    status: 'pending',
  },
  {
    id: 'mv-1044',
    ref: 'ISS-2026-0930',
    type: 'issue' as MovementType,
    item: 'itm-007',
    qty: -4,
    from: L('Front counter', 'الكاونتر الأمامي'),
    to: null,
    lot: null,
    user: 'Karim Fathy',
    at: '2026-12-08T17:45:00Z',
    status: 'posted',
  },
  {
    id: 'mv-1043',
    ref: 'REV-2026-0009',
    type: 'reversal' as MovementType,
    item: 'itm-006',
    qty: 25,
    from: null,
    to: L('Main store room', 'غرفة التخزين الرئيسية'),
    lot: 'RIC-2606-A',
    user: 'Omar Nabil',
    at: '2026-12-08T10:02:00Z',
    status: 'posted',
  },
];

export const SAMPLE_SESSIONS = [
  {
    id: 'st-031',
    name: L('December cycle count — Zone A', 'جرد دوري ديسمبر — المنطقة أ'),
    status: 'counting' as const,
    blind: true,
    progress: 64,
    locations: [9, 14],
    counters: ['Mona Adel', 'Karim Fathy', 'Hana Said'],
    variances: 5,
    start: '2026-12-10T07:00:00Z',
  },
  {
    id: 'st-030',
    name: L('Cold chain spot check', 'فحص مفاجئ للسلسلة الباردة'),
    status: 'review' as const,
    blind: true,
    progress: 100,
    locations: [1, 1],
    counters: ['Omar Nabil'],
    variances: 2,
    start: '2026-12-08T08:00:00Z',
  },
  {
    id: 'st-032',
    name: L('Year-end full stocktake', 'الجرد الشامل لنهاية العام'),
    status: 'scheduled' as const,
    blind: true,
    progress: 0,
    locations: [0, 55],
    counters: ['Mona Adel', 'Karim Fathy', 'Hana Said', 'Omar Nabil'],
    variances: 0,
    start: '2026-12-30T06:00:00Z',
  },
];

export const SAMPLE_SESSION_HISTORY = [
  {
    id: 'st-029',
    name: L('November cycle count', 'جرد دوري نوفمبر'),
    items: 412,
    accuracy: 0.981,
    variance: -3120,
    completed: '2026-11-28',
    by: 'Mona Adel',
  },
  {
    id: 'st-027',
    name: L('Supplies zone recount', 'إعادة جرد منطقة المستلزمات'),
    items: 96,
    accuracy: 0.958,
    variance: -880,
    completed: '2026-11-14',
    by: 'Omar Nabil',
  },
  {
    id: 'st-025',
    name: L('October cycle count', 'جرد دوري أكتوبر'),
    items: 398,
    accuracy: 0.972,
    variance: 1450,
    completed: '2026-10-30',
    by: 'Mona Adel',
  },
];

export const SAMPLE_VARIANCES = [
  {
    item: 'itm-002',
    location: L('Shelf A2', 'الرف أ2'),
    expected: 60,
    counted: 42,
    counter: 'Karim Fathy',
    movedDuring: 0,
  },
  {
    item: 'itm-008',
    location: L('Cold chain fridge', 'ثلاجة السلسلة الباردة'),
    expected: 26,
    counted: 24,
    counter: 'Hana Said',
    movedDuring: 1,
  },
  {
    item: 'itm-001',
    location: L('Shelf A1', 'الرف أ1'),
    expected: 222,
    counted: 220,
    counter: 'Mona Adel',
    movedDuring: 0,
  },
  {
    item: 'itm-004',
    location: L('Shelf A1', 'الرف أ1'),
    expected: 400,
    counted: 410,
    counter: 'Mona Adel',
    movedDuring: 0,
  },
  {
    item: 'itm-007',
    location: L('Front counter', 'الكاونتر الأمامي'),
    expected: 12,
    counted: 11,
    counter: 'Karim Fathy',
    movedDuring: 2,
  },
];

export const SAMPLE_ASSETS = [
  {
    id: 'as-184',
    tag: 'AST-000184',
    name: L('Benchtop centrifuge', 'جهاز طرد مركزي مكتبي'),
    serial: 'CF-22-81734',
    status: 'inUse' as const,
    location: L('Lab 2', 'المعمل 2'),
    assignee: 'Dr. Salma Hassan',
    verified: '2026-11-28',
  },
  {
    id: 'as-185',
    tag: 'AST-000185',
    name: L('Benchtop centrifuge', 'جهاز طرد مركزي مكتبي'),
    serial: 'CF-22-81735',
    status: 'repair' as const,
    location: L('Maintenance room', 'غرفة الصيانة'),
    assignee: null,
    verified: '2026-10-30',
  },
  {
    id: 'as-201',
    tag: 'AST-000201',
    name: L('Laptop — inventory desk', 'حاسوب محمول — مكتب المخزون'),
    serial: 'PF3KX9Z',
    status: 'inUse' as const,
    location: L('Main store room', 'غرفة التخزين الرئيسية'),
    assignee: 'Mona Adel',
    verified: '2026-11-28',
  },
  {
    id: 'as-202',
    tag: 'AST-000202',
    name: L('Handheld scanner', 'ماسح ضوئي محمول'),
    serial: 'HS-7731',
    status: 'storage' as const,
    location: L('Main store room', 'غرفة التخزين الرئيسية'),
    assignee: null,
    verified: '2026-11-28',
  },
  {
    id: 'as-150',
    tag: 'AST-000150',
    name: L('Medical refrigerator', 'ثلاجة طبية'),
    serial: 'MR-19-0042',
    status: 'retired' as const,
    location: L('Storage yard', 'ساحة التخزين'),
    assignee: null,
    verified: '2026-06-01',
  },
];

export const SAMPLE_MEMBERS: {
  name: string;
  email: string;
  role: Role;
  branches: string;
  status: 'active' | 'suspended';
  lastActive: string;
}[] = [
  {
    name: 'Nour Hamdy',
    email: 'nour@example.org',
    role: 'owner',
    branches: '*',
    status: 'active',
    lastActive: '2026-12-10T09:30:00Z',
  },
  {
    name: 'Mona Adel',
    email: 'mona@example.org',
    role: 'manager',
    branches: '*',
    status: 'active',
    lastActive: '2026-12-10T09:12:00Z',
  },
  {
    name: 'Karim Fathy',
    email: 'karim@example.org',
    role: 'staff',
    branches: 'br-1',
    status: 'active',
    lastActive: '2026-12-10T08:40:00Z',
  },
  {
    name: 'Hana Said',
    email: 'hana@example.org',
    role: 'staff',
    branches: 'br-1,br-3',
    status: 'active',
    lastActive: '2026-12-09T11:20:00Z',
  },
  {
    name: 'Omar Nabil',
    email: 'omar@example.org',
    role: 'auditor',
    branches: '*',
    status: 'active',
    lastActive: '2026-12-08T10:02:00Z',
  },
  {
    name: 'Yara Mostafa',
    email: 'yara@example.org',
    role: 'viewer',
    branches: 'br-2',
    status: 'suspended',
    lastActive: '2026-10-02T12:00:00Z',
  },
];

export const SAMPLE_INVITATIONS = [
  {
    email: 'ahmed@example.org',
    role: 'staff' as Role,
    invitedBy: 'Nour Hamdy',
    sent: '2026-12-08',
    expires: '2026-12-15',
    status: 'pending' as const,
  },
  {
    email: 'lina@example.org',
    role: 'auditor' as Role,
    invitedBy: 'Nour Hamdy',
    sent: '2026-11-20',
    expires: '2026-11-27',
    status: 'expired' as const,
  },
];

export const SAMPLE_AUDIT = [
  {
    at: '2026-12-10T09:31:00Z',
    actor: 'Nour Hamdy',
    action: L('Changed role', 'غيّر الدور'),
    target: 'Yara Mostafa',
    detail: L('Viewer → suspended', 'مشاهد ← موقوف'),
  },
  {
    at: '2026-12-09T11:21:00Z',
    actor: 'Hana Said',
    action: L('Requested adjustment', 'طلب تسوية'),
    target: 'ADJ-2026-0057',
    detail: L('−6 boxes, damaged', '−6 علب، تالفة'),
  },
  {
    at: '2026-12-08T16:02:00Z',
    actor: 'Nour Hamdy',
    action: L('Sent invitation', 'أرسل دعوة'),
    target: 'ahmed@example.org',
    detail: L('Role: Warehouse Staff', 'الدور: موظف المخزن'),
  },
  {
    at: '2026-12-07T10:15:00Z',
    actor: 'Mona Adel',
    action: L('Edited item', 'عدّل صنفًا'),
    target: 'MED-PCM-500',
    detail: L('Minimum stock 100 → 120', 'الحد الأدنى 100 ← 120'),
  },
];

/** Weekly figures for overview charts (last 14 days). */
export const SAMPLE_TREND = {
  days: ['27 Nov', '28', '29', '30', '1 Dec', '2', '3', '4', '5', '6', '7', '8', '9', '10'],
  receipts: [120, 0, 0, 340, 80, 60, 0, 220, 40, 0, 0, 160, 210, 120],
  issues: [64, 82, 40, 12, 90, 104, 77, 85, 120, 30, 18, 96, 88, 72],
};

export const SAMPLE_HEALTH_BY_CATEGORY = {
  categories: [C.medicines, C.supplies, C.lab, C.food, C.cleaning],
  ok: [148, 96, 22, 31, 40],
  low: [12, 6, 0, 4, 2],
  out: [3, 2, 0, 1, 0],
  expiring: [9, 1, 0, 2, 0],
};
