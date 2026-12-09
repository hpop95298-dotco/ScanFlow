import {
  BarChart3,
  ClipboardCheck,
  Info,
  LayoutDashboard,
  Package,
  ScanLine,
  Settings,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  path: string;
  labelKey:
    | 'nav.dashboard'
    | 'nav.inventory'
    | 'nav.scanning'
    | 'nav.stocktaking'
    | 'nav.reports'
    | 'nav.settings'
    | 'nav.about';
  icon: LucideIcon;
  /** Roadmap step that implements this module; undefined = available now. */
  plannedStep?: number;
}

export const NAV_ITEMS: readonly NavItem[] = [
  { path: '/', labelKey: 'nav.dashboard', icon: LayoutDashboard },
  { path: '/inventory', labelKey: 'nav.inventory', icon: Package, plannedStep: 3 },
  { path: '/scanning', labelKey: 'nav.scanning', icon: ScanLine, plannedStep: 5 },
  { path: '/stocktaking', labelKey: 'nav.stocktaking', icon: ClipboardCheck, plannedStep: 7 },
  { path: '/reports', labelKey: 'nav.reports', icon: BarChart3, plannedStep: 8 },
  { path: '/settings', labelKey: 'nav.settings', icon: Settings, plannedStep: 1 },
  { path: '/about', labelKey: 'nav.about', icon: Info },
];
