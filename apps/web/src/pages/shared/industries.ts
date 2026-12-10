import { Factory, GraduationCap, Pill, UtensilsCrossed, type LucideIcon } from 'lucide-react';
import type { LocalizedText } from '@scanflow/shared';
import { L } from '../../lib/locale';

/**
 * The four industry templates (docs/ARCHITECTURE_PLAN.md — industry templates, Step 2).
 * Shared by onboarding, organization admin and the public solutions pages so the
 * description of each template never drifts between them.
 */
export interface Industry {
  id: 'pharmacy' | 'restaurant' | 'university' | 'factory';
  slug: string;
  icon: LucideIcon;
  name: LocalizedText;
  short: LocalizedText;
  pain: LocalizedText;
  fields: LocalizedText[];
  tracking: LocalizedText;
  units: LocalizedText;
  workflows: LocalizedText[];
}

export const INDUSTRIES: Industry[] = [
  {
    id: 'pharmacy',
    slug: 'pharmacies',
    icon: Pill,
    name: L('Pharmacies', 'الصيدليات'),
    short: L('Lots, expiry and controlled items', 'الدفعات والصلاحية والأصناف الخاضعة للرقابة'),
    pain: L(
      'Expired stock and unexplained shortages cost money and trust.',
      'المخزون منتهي الصلاحية والعجز غير المبرر يكلّفان المال والثقة.',
    ),
    fields: [
      L('Active ingredient', 'المادة الفعالة'),
      L('Strength', 'التركيز'),
      L('Dosage form', 'الشكل الدوائي'),
      L('Storage temperature', 'درجة حرارة التخزين'),
    ],
    tracking: L('By lot with expiry (FEFO)', 'بالدفعة مع الصلاحية (الأقرب انتهاءً أولًا)'),
    units: L('Box, strip, bottle, pen', 'علبة، شريط، زجاجة، قلم'),
    workflows: [
      L(
        'Receive with lot and expiry from GS1 barcodes',
        'الاستلام بالدفعة والصلاحية من باركود GS1',
      ),
      L('Expiry alerts by window', 'تنبيهات الصلاحية حسب الفترة'),
      L('Blind cycle counts per shelf', 'جرد دوري أعمى لكل رف'),
    ],
  },
  {
    id: 'restaurant',
    slug: 'restaurants',
    icon: UtensilsCrossed,
    name: L('Restaurants', 'المطاعم'),
    short: L('Ingredients, waste and daily counts', 'المكونات والهالك والجرد اليومي'),
    pain: L(
      'Waste and over-ordering hide in the walk-in fridge.',
      'الهالك والطلب الزائد يختبئان في غرفة التبريد.',
    ),
    fields: [
      L('Storage zone', 'منطقة التخزين'),
      L('Allergen', 'مسبب الحساسية'),
      L('Supplier', 'المورّد'),
    ],
    tracking: L('By quantity, lots for perishables', 'بالكمية، والدفعات للمواد سريعة التلف'),
    units: L('Kg, litre, piece, crate', 'كجم، لتر، قطعة، صندوق'),
    workflows: [
      L('Issue with reason: prep, waste, staff meal', 'الصرف بسبب: تحضير، هالك، وجبة موظفين'),
      L('Quick nightly counts on a phone', 'جرد ليلي سريع على الهاتف'),
      L('Transfers between kitchens', 'التحويل بين المطابخ'),
    ],
  },
  {
    id: 'university',
    slug: 'universities',
    icon: GraduationCap,
    name: L('Universities', 'الجامعات'),
    short: L('Lab equipment and custody', 'أجهزة المعامل والعهدة'),
    pain: L(
      'Equipment moves between labs and nobody knows who has it.',
      'الأجهزة تنتقل بين المعامل ولا أحد يعرف مع من.',
    ),
    fields: [L('Department', 'القسم'), L('Lab', 'المعمل'), L('Funding source', 'مصدر التمويل')],
    tracking: L('Serialized assets with assignee', 'أصول بأرقام تسلسلية مع المستلم'),
    units: L('Piece, set, pack', 'قطعة، طقم، عبوة'),
    workflows: [
      L('Assign and return with handover notes', 'التسليم والإرجاع مع محضر'),
      L('Annual verification by QR tag', 'التحقق السنوي برمز QR'),
      L('Consumables per lab', 'المستهلكات لكل معمل'),
    ],
  },
  {
    id: 'factory',
    slug: 'factories',
    icon: Factory,
    name: L('Factories', 'المصانع'),
    short: L('Raw materials, spares and WIP', 'المواد الخام وقطع الغيار والإنتاج'),
    pain: L('A missing spare part stops a production line.', 'قطعة غيار ناقصة توقف خط إنتاج.'),
    fields: [L('Part number', 'رقم القطعة'), L('Machine', 'الماكينة'), L('Bin', 'الخانة')],
    tracking: L(
      'By quantity and lot, serials for tools',
      'بالكمية والدفعة، وأرقام تسلسلية للأدوات',
    ),
    units: L('Piece, kg, metre, roll', 'قطعة، كجم، متر، لفة'),
    workflows: [
      L('Bin-level locations and labels', 'مواقع وملصقات على مستوى الخانة'),
      L('Minimum levels for critical spares', 'حدود دنيا لقطع الغيار الحرجة'),
      L('Issue to work orders', 'الصرف لأوامر العمل'),
    ],
  },
];
