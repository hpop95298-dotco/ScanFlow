import type { ReactElement } from 'react';
import { L } from '../../lib/locale';
import { PlannedPage } from '../PlannedPage';

/** 📋 Workspace modules outside the current roadmap (docs/design/PAGE_INVENTORY.md). */
const PLANNED: Record<PlannedId, ReactElement> = {
  maintenance: (
    <PlannedPage
      breadcrumbs={[{ label: L('Assets', 'الأصول'), to: '/app/assets' }]}
      title={L('Maintenance', 'الصيانة')}
      description={L(
        'Schedule and record maintenance for serialized assets.',
        'جدولة وتسجيل صيانة الأصول ذات الأرقام التسلسلية.',
      )}
      phase={2}
      capabilities={[
        L('Preventive maintenance schedules per asset type', 'جداول صيانة وقائية لكل نوع أصل'),
        L('Work orders with status, cost and vendor', 'أوامر عمل بالحالة والتكلفة والمورّد'),
        L('Downtime history on each asset', 'سجل التوقف لكل أصل'),
      ]}
    />
  ),
  suppliers: (
    <PlannedPage
      title={L('Suppliers', 'الموردون')}
      description={L(
        'Who you buy from, their lead times and price history.',
        'من تشتري منهم، ومدد التوريد، وسجل الأسعار.',
      )}
      phase={2}
      capabilities={[
        L('Supplier directory with contacts and terms', 'دليل الموردين بجهات الاتصال والشروط'),
        L('Items supplied and last purchase price', 'الأصناف الموردة وآخر سعر شراء'),
        L('Lead-time tracking for reorder suggestions', 'تتبع مدد التوريد لاقتراحات إعادة الطلب'),
      ]}
    />
  ),
  purchasing: (
    <PlannedPage
      title={L('Purchasing', 'المشتريات')}
      description={L(
        'Purchase orders that turn into receipts when goods arrive.',
        'أوامر شراء تتحول إلى استلام عند وصول البضائع.',
      )}
      phase={2}
      capabilities={[
        L('Draft, approve and send purchase orders', 'إعداد أوامر الشراء واعتمادها وإرسالها'),
        L(
          'Receive against an order, including partial deliveries',
          'الاستلام مقابل أمر شراء، بما في ذلك التسليم الجزئي',
        ),
        L('Reorder suggestions from minimum stock levels', 'اقتراحات إعادة الطلب من الحدود الدنيا'),
      ]}
    />
  ),
  trust: (
    <PlannedPage
      breadcrumbs={[{ label: L('Insights', 'التحليلات'), to: '/app/insights' }]}
      title={L('Inventory trust score', 'مؤشر الثقة في المخزون')}
      description={L(
        'One explainable score for how far recorded stock can be trusted.',
        'مؤشر واحد قابل للتفسير لمدى الثقة في المخزون المسجل.',
      )}
      phase={2}
      capabilities={[
        L(
          'Built from count accuracy, adjustment rate and data freshness',
          'مبني على دقة الجرد ومعدل التسويات وحداثة البيانات',
        ),
        L('Every component shown with its definition', 'كل مكوّن معروض مع تعريفه'),
        L('Per branch, category and location', 'لكل فرع وفئة وموقع'),
      ]}
    />
  ),
};

export type PlannedId = 'maintenance' | 'suppliers' | 'purchasing' | 'trust';

export function PlannedModule({ id }: { id: PlannedId }) {
  return PLANNED[id];
}
