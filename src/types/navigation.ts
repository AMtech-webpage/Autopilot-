import type { LucideIcon } from 'lucide-react';

export interface NavItem {
  id: string;
  label: string;
  to: string;
  icon: LucideIcon;
  section: 'core' | 'operations' | 'system';
  description?: string;
}

export interface PublicNavLink {
  label: string;
  href: string;
}
