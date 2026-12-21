// P0-10: the sidebar sections. Hub: 00 SPEC-11 "Hub screens" table plus System (02 section 3.17).
// Dashboard: 02 sections 4.1-4.16. Items whose screens are not built open the "coming soon" page.
import {
  Activity,
  BarChart3,
  Bell,
  Bot,
  Boxes,
  CalendarCheck,
  CreditCard,
  FileText,
  Files,
  Globe,
  Home,
  Image as ImageIcon,
  Inbox,
  LayoutList,
  LifeBuoy,
  Mail,
  Menu as MenuIcon,
  MessageSquare,
  Package,
  Receipt,
  Repeat,
  ScrollText,
  Search,
  Send,
  Server,
  Settings,
  Users,
  Wallet,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

export const HUB_NAV: NavItem[] = [
  { label: 'Home', href: '/', icon: Home },
  { label: 'Clients', href: '/clients', icon: Users },
  { label: 'Sites', href: '/sites', icon: Globe },
  { label: 'Plans and add-ons', href: '/plans', icon: Boxes },
  { label: 'Subscriptions', href: '/subscriptions', icon: Repeat },
  { label: 'Invoices', href: '/invoices', icon: FileText },
  { label: 'Payments', href: '/payments', icon: Wallet },
  { label: 'Domains', href: '/domains', icon: Server },
  { label: 'Messages', href: '/messages', icon: MessageSquare },
  { label: 'Support', href: '/support', icon: LifeBuoy },
  { label: 'Products', href: '/products', icon: Package },
  { label: 'Reports', href: '/reports', icon: BarChart3 },
  { label: 'Settings', href: '/settings', icon: Settings },
  { label: 'Audit log', href: '/audit', icon: ScrollText },
  { label: 'System', href: '/system', icon: Activity },
];

/** MOCK-002: shown only outside production. */
export const OUTBOX_NAV: NavItem = { label: 'Mock outbox', href: '/system/outbox', icon: Send };

// Plain words for clients (UX-D02). Site slug routing is not built yet (Q-056).
export const DASHBOARD_NAV: NavItem[] = [
  { label: 'Overview', href: '/', icon: Home },
  { label: 'Pages', href: '/pages', icon: Files },
  { label: 'Collections', href: '/collections', icon: LayoutList },
  { label: 'Media', href: '/media', icon: ImageIcon },
  { label: 'Menus', href: '/menus', icon: MenuIcon },
  { label: 'Enquiries', href: '/enquiries', icon: Inbox },
  { label: 'Bookings', href: '/bookings', icon: CalendarCheck },
  { label: 'Newsletter', href: '/newsletter', icon: Mail },
  { label: 'Chatbot', href: '/chatbot', icon: Bot },
  { label: 'Messaging', href: '/messaging', icon: Bell },
  { label: 'SEO', href: '/seo', icon: Search },
  { label: 'Settings', href: '/settings', icon: Settings },
  { label: 'Users', href: '/users', icon: Users },
  { label: 'Billing', href: '/billing', icon: CreditCard },
  { label: 'Support', href: '/support', icon: LifeBuoy },
  { label: 'Activity', href: '/activity', icon: Receipt },
];

/** UX-D01: the phone bottom bar. */
export const DASHBOARD_TABS = ['/', '/enquiries', '/bookings', '/chatbot'] as const;

/** Paths of built screens, so they are not caught by the coming-soon page. */
export function navLabel(items: NavItem[], path: string): string | null {
  return items.find((i) => i.href === path)?.label ?? null;
}
