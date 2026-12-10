import { createContext, useContext, useState, type ReactNode } from 'react';
import { readPreference, writePreference } from '../lib/preferences';
import { L } from '../lib/locale';

/**
 * Organization roles and capabilities — mirrors the RBAC matrix in docs/ARCHITECTURE_PLAN.md §6.
 *
 * IMPORTANT: this is presentation only. Hiding or disabling controls is UX; the API and
 * PostgreSQL row-level security enforce authorization. Never rely on this for security.
 */
export const ROLES = ['owner', 'manager', 'staff', 'auditor', 'viewer'] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABELS = {
  owner: L('Owner', 'المالك'),
  manager: L('Inventory Manager', 'مدير المخزون'),
  staff: L('Warehouse Staff', 'موظف المخزن'),
  auditor: L('Auditor', 'المدقق'),
  viewer: L('Viewer', 'مشاهد'),
} as const;

export type Capability =
  | 'org.manage'
  | 'templates.manage'
  | 'items.write'
  | 'stock.move'
  | 'stock.adjust'
  | 'stocktake.create'
  | 'stocktake.count'
  | 'stocktake.approve'
  | 'reports.full'
  | 'reports.view'
  | 'audit.view'
  | 'scan.use';

export const CAPABILITY_LABELS: Record<Capability, ReturnType<typeof L>> = {
  'org.manage': L('Organization settings, plan and members', 'إعدادات المؤسسة والخطة والأعضاء'),
  'templates.manage': L('Templates and custom fields', 'القوالب والحقول المخصصة'),
  'items.write': L('Create and edit items and locations', 'إنشاء الأصناف والمواقع وتعديلها'),
  'stock.move': L('Receive, issue and transfer stock', 'استلام المخزون وصرفه وتحويله'),
  'stock.adjust': L('Request stock adjustments', 'طلب تسويات المخزون'),
  'stocktake.create': L('Create stocktaking sessions', 'إنشاء جلسات الجرد'),
  'stocktake.count': L('Count in a session', 'العدّ داخل الجلسة'),
  'stocktake.approve': L('Approve stocktake adjustments', 'اعتماد تسويات الجرد'),
  'reports.full': L('All reports and exports', 'كل التقارير والتصدير'),
  'reports.view': L('View reports', 'عرض التقارير'),
  'audit.view': L('Activity / audit log', 'سجل النشاط والتدقيق'),
  'scan.use': L('Use the scanner', 'استخدام الماسح'),
};

/** `true` = allowed, `'conditional'` = allowed when an organization setting enables it. */
export const PERMISSIONS: Record<
  Role,
  Partial<Record<Capability, true | 'conditional' | 'limited'>>
> = {
  owner: {
    'org.manage': true,
    'templates.manage': true,
    'items.write': true,
    'stock.move': true,
    'stock.adjust': true,
    'stocktake.create': true,
    'stocktake.count': true,
    'stocktake.approve': true,
    'reports.full': true,
    'reports.view': true,
    'audit.view': true,
    'scan.use': true,
  },
  manager: {
    'templates.manage': true,
    'items.write': true,
    'stock.move': true,
    'stock.adjust': true,
    'stocktake.create': true,
    'stocktake.count': true,
    'stocktake.approve': true,
    'reports.full': true,
    'reports.view': true,
    'scan.use': true,
  },
  staff: {
    'stock.move': true,
    'stocktake.count': true,
    'reports.view': 'limited',
    'scan.use': true,
  },
  auditor: {
    'stocktake.create': true,
    'stocktake.count': true,
    'stocktake.approve': 'conditional',
    'reports.full': true,
    'reports.view': true,
    'audit.view': true,
    'scan.use': true,
  },
  viewer: {
    'reports.full': true,
    'reports.view': true,
  },
};

export function can(role: Role, capability: Capability): boolean {
  return Boolean(PERMISSIONS[role][capability]);
}

/** Roles that hold a capability — used in "requires …" explanations. */
export function rolesWith(capability: Capability): Role[] {
  return ROLES.filter((role) => PERMISSIONS[role][capability] === true);
}

const PREVIEW_ROLE_KEY = 'scanflow.previewRole';

interface AccessContextValue {
  role: Role;
  /** Design-preview only: the app has no sign-in yet (Step 1), so reviewers pick a role. */
  setPreviewRole: (role: Role) => void;
  can: (capability: Capability) => boolean;
}

const AccessContext = createContext<AccessContextValue | null>(null);

export function AccessProvider({ children }: { children: ReactNode }) {
  const [role, setRole] = useState<Role>(() => {
    const saved = readPreference(PREVIEW_ROLE_KEY);
    return (ROLES as readonly string[]).includes(saved ?? '') ? (saved as Role) : 'owner';
  });
  return (
    <AccessContext.Provider
      value={{
        role,
        setPreviewRole: (next) => {
          setRole(next);
          writePreference(PREVIEW_ROLE_KEY, next);
        },
        can: (capability) => can(role, capability),
      }}
    >
      {children}
    </AccessContext.Provider>
  );
}

export function useAccess(): AccessContextValue {
  const value = useContext(AccessContext);
  if (!value) throw new Error('useAccess must be used inside <AccessProvider>');
  return value;
}
