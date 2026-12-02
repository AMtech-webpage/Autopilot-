import {
  Bell,
  Bot,
  CreditCard,
  FlaskConical,
  FolderKanban,
  GitBranch,
  HardDrive,
  HelpCircle,
  Inbox,
  LayoutDashboard,
  Lightbulb,
  MapPin,
  Plug,
  Settings,
  Share2,
  Store,
  UserCircle,
  Users,
  UsersRound,
  Workflow,
} from 'lucide-react';
import { ROUTES } from './routes';
import type { NavItem, PublicNavLink } from '@/src/types/navigation';

export const PUBLIC_NAV_LINKS: PublicNavLink[] = [
  { label: 'Features', href: '#features' },
  { label: 'Solutions', href: '#solutions' },
  { label: 'Integrations', href: '#integrations' },
  { label: 'Pricing', href: '#pricing' },
];

export const DASHBOARD_NAV_ITEMS: NavItem[] = [
  {
    id: 'overview',
    label: 'Overview',
    to: ROUTES.DASHBOARD,
    icon: LayoutDashboard,
    section: 'core',
  },
  {
    id: 'workforce',
    label: 'AI Workforce',
    to: ROUTES.WORKFORCE,
    icon: Bot,
    section: 'core',
  },
  {
    id: 'inbox',
    label: 'Unified Inbox',
    to: ROUTES.INBOX,
    icon: Inbox,
    section: 'core',
  },
  {
    id: 'clients',
    label: 'Clients CRM',
    to: ROUTES.CLIENTS,
    icon: Users,
    section: 'core',
  },
  {
    id: 'notifications',
    label: 'Notifications',
    to: ROUTES.NOTIFICATIONS,
    icon: Bell,
    section: 'core',
  },
  {
    id: 'automations',
    label: 'Automations',
    to: ROUTES.AUTOMATIONS,
    icon: Workflow,
    section: 'operations',
  },
  {
    id: 'workflow-builder',
    label: 'Workflow Builder',
    to: ROUTES.WORKFLOW_BUILDER,
    icon: GitBranch,
    section: 'operations',
  },
  {
    id: 'projects',
    label: 'Projects & Tasks',
    to: ROUTES.PROJECTS,
    icon: FolderKanban,
    section: 'operations',
  },
  {
    id: 'social',
    label: 'Social Publisher',
    to: ROUTES.SOCIAL,
    icon: Share2,
    section: 'operations',
  },
  {
    id: 'files',
    label: 'Files',
    to: ROUTES.FILES,
    icon: HardDrive,
    section: 'operations',
  },
  {
    id: 'maps',
    label: 'Location & Maps',
    to: ROUTES.MAPS,
    icon: MapPin,
    section: 'operations',
  },
  {
    id: 'marketplace',
    label: 'AI Marketplace',
    to: ROUTES.MARKETPLACE,
    icon: Store,
    section: 'system',
  },
  {
    id: 'integrations',
    label: 'Integrations',
    to: ROUTES.INTEGRATIONS,
    icon: Plug,
    section: 'system',
  },
  {
    id: 'insights',
    label: 'AUTOPILOT INSIGHTS',
    to: ROUTES.INSIGHTS,
    icon: Lightbulb,
    section: 'system',
  },
  {
    id: 'lab',
    label: 'AUTOPILOT LAB',
    to: ROUTES.LAB,
    icon: FlaskConical,
    section: 'system',
  },
  {
    id: 'team',
    label: 'Team & Workspace',
    to: ROUTES.TEAM,
    icon: UsersRound,
    section: 'system',
  },
  {
    id: 'billing',
    label: 'Plans & Billing',
    to: ROUTES.BILLING,
    icon: CreditCard,
    section: 'system',
  },
  {
    id: 'profile',
    label: 'Profile & Account',
    to: ROUTES.PROFILE,
    icon: UserCircle,
    section: 'system',
  },
  {
    id: 'help',
    label: 'Help & Support',
    to: ROUTES.HELP,
    icon: HelpCircle,
    section: 'system',
  },
  {
    id: 'settings',
    label: 'Settings',
    to: ROUTES.SETTINGS,
    icon: Settings,
    section: 'system',
  },
];

export const ROUTE_TITLES: Record<string, { title: string; subtitle: string }> = {
  [ROUTES.DASHBOARD]: {
    title: 'Overview',
    subtitle: 'Your daily command centre across clients, tasks, and assistants.',
  },
  [ROUTES.WORKFORCE]: {
    title: 'AI Workforce',
    subtitle: 'Manage specialised AI assistants and approval preferences.',
  },
  [ROUTES.INBOX]: {
    title: 'Unified Inbox',
    subtitle: 'Manage client conversations and review prepared reply drafts.',
  },
  [ROUTES.CLIENTS]: {
    title: 'Client CRM',
    subtitle: 'Manage client profiles, verified communications, projects, and follow-ups.',
  },
  [ROUTES.NOTIFICATIONS]: {
    title: 'Notifications Centre',
    subtitle: 'Stay alert on approvals, deadlines, billing notices, and integration health.',
  },
  [ROUTES.AUTOMATIONS]: {
    title: 'Automations',
    subtitle: 'Configure recurring workflows with clear approval controls.',
  },
  [ROUTES.WORKFLOW_BUILDER]: {
    title: 'Workflow Builder',
    subtitle: 'Design multi-step automations from plain English with approval safeguards.',
  },
  [ROUTES.PROJECTS]: {
    title: 'Projects & Tasks',
    subtitle: 'Track client deliverables, tasks, and upcoming deadlines.',
  },
  [ROUTES.SOCIAL]: {
    title: 'Social Publisher',
    subtitle: 'Plan, review, and schedule posts across connected channels.',
  },
  [ROUTES.FILES]: {
    title: 'Files',
    subtitle: 'Organise workspace documents, briefs, and monitored folders.',
  },
  [ROUTES.MAPS]: {
    title: 'Location & Route Planner',
    subtitle: 'Search client meeting venues, preview offices, and estimate travel routes.',
  },
  [ROUTES.MARKETPLACE]: {
    title: 'AI Workforce Marketplace',
    subtitle: 'Discover, install, and configure specialised AI agents for your business.',
  },
  [ROUTES.INTEGRATIONS]: {
    title: 'Integrations Centre',
    subtitle: 'Connect Google Workspace, social channels, AI providers, and business apps.',
  },
  [ROUTES.INSIGHTS]: {
    title: 'AUTOPILOT INSIGHTS',
    subtitle: 'Actionable recommendations tailored to your workspace activity.',
  },
  [ROUTES.LAB]: {
    title: 'AUTOPILOT LAB',
    subtitle: 'Submit feature requests, suggest integrations, and vote on upcoming improvements.',
  },
  [ROUTES.TEAM]: {
    title: 'Team & Workspace',
    subtitle: 'Manage team members, invitations, roles, and shared workspace assets.',
  },
  [ROUTES.ANALYTICS]: {
    title: 'Analytics',
    subtitle: 'Workspace activity and operational throughput.',
  },
  [ROUTES.BILLING]: {
    title: 'Plans & Billing',
    subtitle: 'Manage your subscription plan, AI credits, usage, and invoices.',
  },
  [ROUTES.PROFILE]: {
    title: 'Profile & Account',
    subtitle: 'Manage personal details, security credentials, timezone, and preferences.',
  },
  [ROUTES.HELP]: {
    title: 'Help & Support',
    subtitle: 'Documentation, integration setup guides, FAQs, and direct support.',
  },
  [ROUTES.SETTINGS]: {
    title: 'Settings',
    subtitle: 'Workspace preferences, security, and backend configuration.',
  },
};
