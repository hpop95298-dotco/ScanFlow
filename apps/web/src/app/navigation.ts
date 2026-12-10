import {
  Activity,
  BarChart3,
  Bell,
  Boxes,
  Building2,
  ClipboardCheck,
  Cog,
  CreditCard,
  FileClock,
  Gauge,
  KeyRound,
  LayoutDashboard,
  MapPin,
  Package,
  ScanLine,
  ShieldCheck,
  Siren,
  UserCog,
  Users,
  ArrowLeftRight,
  type LucideIcon,
} from 'lucide-react';
import type { LocalizedText } from '@scanflow/shared';
import { L } from '../lib/locale';
import type { Capability } from './access';

export interface NavItem {
  to: string;
  label: LocalizedText;
  icon: LucideIcon;
  /** Shown only to roles holding this capability (UX only — the API enforces). */
  capability?: Capability;
  /** Visible if the role holds any of these capabilities. */
  anyOf?: Capability[];
  end?: boolean;
}

export interface NavGroup {
  label?: LocalizedText;
  items: NavItem[];
}

/** Workspace navigation — grouped by job (UI_UX_BLUEPRINT §2.1). */
export const WORKSPACE_NAV: NavGroup[] = [
  { items: [{ to: '/app', label: L('Overview', 'نظرة عامة'), icon: LayoutDashboard, end: true }] },
  {
    label: L('Operate', 'التشغيل'),
    items: [
      { to: '/app/scan', label: L('Scan', 'المسح'), icon: ScanLine, capability: 'scan.use' },
      {
        to: '/app/stock',
        label: L('Stock movements', 'حركات المخزون'),
        icon: ArrowLeftRight,
        anyOf: ['stock.move', 'reports.view'],
      },
      {
        to: '/app/stocktaking',
        label: L('Stocktaking', 'الجرد'),
        icon: ClipboardCheck,
        capability: 'stocktake.count',
      },
    ],
  },
  {
    label: L('Catalog', 'الكتالوج'),
    items: [
      { to: '/app/inventory', label: L('Inventory', 'المخزون'), icon: Package },
      { to: '/app/assets', label: L('Assets', 'الأصول'), icon: Boxes },
      { to: '/app/locations', label: L('Locations', 'المواقع'), icon: MapPin },
    ],
  },
  {
    label: L('Analyze', 'التحليل'),
    items: [
      {
        to: '/app/insights',
        label: L('Insights', 'التقارير والتحليلات'),
        icon: BarChart3,
        capability: 'reports.view',
      },
      { to: '/app/notifications', label: L('Alerts', 'التنبيهات'), icon: Bell },
    ],
  },
  {
    label: L('Organization', 'المؤسسة'),
    items: [
      {
        to: '/app/admin',
        label: L('Administration', 'إدارة المؤسسة'),
        icon: Building2,
        anyOf: ['org.manage', 'templates.manage', 'audit.view'],
      },
    ],
  },
];

/** Mobile bottom bar: four most frequent destinations per role, plus "More". */
export const BOTTOM_NAV_BY_ROLE: Record<string, string[]> = {
  owner: ['/app', '/app/inventory', '/app/scan', '/app/stocktaking'],
  manager: ['/app', '/app/inventory', '/app/scan', '/app/stocktaking'],
  staff: ['/app/scan', '/app/stock', '/app/stocktaking', '/app/inventory'],
  auditor: ['/app', '/app/stocktaking', '/app/insights', '/app/inventory'],
  viewer: ['/app', '/app/inventory', '/app/insights', '/app/notifications'],
};

/** Organization admin secondary navigation. */
export const ADMIN_NAV: NavItem[] = [
  {
    to: '/app/admin',
    label: L('Overview', 'نظرة عامة'),
    icon: LayoutDashboard,
    capability: 'org.manage',
    end: true,
  },
  {
    to: '/app/admin/profile',
    label: L('Organization profile', 'ملف المؤسسة'),
    icon: Building2,
    capability: 'org.manage',
  },
  {
    to: '/app/admin/members',
    label: L('Members', 'الأعضاء'),
    icon: Users,
    capability: 'org.manage',
  },
  {
    to: '/app/admin/invitations',
    label: L('Invitations', 'الدعوات'),
    icon: UserCog,
    capability: 'org.manage',
  },
  {
    to: '/app/admin/roles',
    label: L('Roles & permissions', 'الأدوار والصلاحيات'),
    icon: KeyRound,
    anyOf: ['org.manage', 'templates.manage', 'audit.view'],
  },
  {
    to: '/app/admin/branches',
    label: L('Branch access', 'صلاحيات الفروع'),
    icon: MapPin,
    capability: 'org.manage',
  },
  {
    to: '/app/admin/industry',
    label: L('Industry & templates', 'القطاع والقوالب'),
    icon: Package,
    capability: 'templates.manage',
  },
  {
    to: '/app/admin/inventory',
    label: L('Inventory rules', 'قواعد المخزون'),
    icon: Cog,
    capability: 'templates.manage',
  },
  {
    to: '/app/admin/notifications',
    label: L('Notification settings', 'إعدادات الإشعارات'),
    icon: Bell,
    capability: 'org.manage',
  },
  {
    to: '/app/admin/audit',
    label: L('Audit log', 'سجل التدقيق'),
    icon: FileClock,
    capability: 'audit.view',
  },
  {
    to: '/app/admin/data',
    label: L('Import & export', 'الاستيراد والتصدير'),
    icon: ArrowLeftRight,
    capability: 'templates.manage',
  },
  {
    to: '/app/admin/plan',
    label: L('Usage & plan', 'الاستخدام والخطة'),
    icon: CreditCard,
    capability: 'org.manage',
  },
];

/** Platform Console navigation (ADMIN_CONSOLE_SPEC §3). */
export const CONSOLE_NAV: NavGroup[] = [
  { items: [{ to: '/console', label: L('Overview', 'نظرة عامة'), icon: Gauge, end: true }] },
  {
    label: L('Tenants', 'المستأجرون'),
    items: [
      { to: '/console/organizations', label: L('Organizations', 'المؤسسات'), icon: Building2 },
      { to: '/console/users', label: L('Users', 'المستخدمون'), icon: Users },
    ],
  },
  {
    label: L('Commercial', 'التجاري'),
    items: [
      {
        to: '/console/plans',
        label: L('Plans & entitlements', 'الخطط والاستحقاقات'),
        icon: Package,
      },
      { to: '/console/subscriptions', label: L('Subscriptions', 'الاشتراكات'), icon: CreditCard },
    ],
  },
  {
    label: L('Operations', 'العمليات'),
    items: [
      { to: '/console/health', label: L('System health', 'سلامة النظام'), icon: Activity },
      { to: '/console/incidents', label: L('Incidents', 'الحوادث'), icon: Siren },
    ],
  },
  {
    label: L('Trust', 'الثقة والأمان'),
    items: [
      { to: '/console/audit', label: L('Audit & security', 'التدقيق والأمان'), icon: ShieldCheck },
      { to: '/console/support-access', label: L('Support access', 'وصول الدعم'), icon: KeyRound },
      { to: '/console/admins', label: L('Platform admins', 'مسؤولو المنصة'), icon: UserCog },
    ],
  },
  {
    label: L('Configuration', 'الإعدادات'),
    items: [
      { to: '/console/config', label: L('Platform configuration', 'إعدادات المنصة'), icon: Cog },
    ],
  },
];
