import { LogIn, PanelLeftClose, PanelLeftOpen, User, X } from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import { BrandMark } from '@/src/components/shared/BrandMark';
import { DASHBOARD_NAV_ITEMS } from '@/src/constants/navigation';
import { ROUTES } from '@/src/constants/routes';
import { useAuth } from '@/src/contexts/AuthContext';
import { useNavigation } from '@/src/contexts/NavigationContext';
import { cn } from '@/src/lib/cn';
import type { NavItem } from '@/src/types/navigation';

const SECTION_LABELS: Record<NavItem['section'], string> = {
  core: 'Workspace',
  operations: 'Operations',
  system: 'Intelligence & Tools',
};

const SECTIONS: NavItem['section'][] = ['core', 'operations', 'system'];

function SidebarNavContent({
  collapsed,
  onNavigate,
}: {
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  const { isAuthenticated, user } = useAuth();

  return (
    <div className="flex flex-1 flex-col justify-between gap-6 overflow-y-auto px-3 py-4">
      <div className="space-y-6">
        {SECTIONS.map((section) => {
          const items = DASHBOARD_NAV_ITEMS.filter((item) => item.section === section);
          return (
            <div key={section} className="space-y-1.5">
              {!collapsed ? (
                <p className="px-3 text-xs font-medium text-ink-muted">
                  {SECTION_LABELS[section]}
                </p>
              ) : null}

              <nav aria-label={SECTION_LABELS[section]} className="space-y-1">
                {items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.id}
                      to={item.to}
                      end={item.to === ROUTES.DASHBOARD}
                      onClick={onNavigate}
                      title={collapsed ? item.label : undefined}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-150 whitespace-nowrap',
                          collapsed && 'justify-center px-2',
                          isActive
                            ? 'bg-brand-gradient text-ink border border-accent/50 shadow-accent-sm'
                            : 'text-ink-secondary border border-transparent hover:bg-card hover:text-ink'
                        )
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <Icon
                            className={cn(
                              'h-4 w-4 shrink-0',
                              isActive ? 'text-ink' : 'text-ink-secondary'
                            )}
                            aria-hidden="true"
                          />
                          {!collapsed ? (
                            <span className="truncate">{item.label}</span>
                          ) : null}
                        </>
                      )}
                    </NavLink>
                  );
                })}
              </nav>
            </div>
          );
        })}
      </div>

      <div className="border-t border-line pt-4">
        {isAuthenticated && user ? (
          <Link
            to={ROUTES.PROFILE}
            onClick={onNavigate}
            title={collapsed ? user.fullName ?? user.email : undefined}
            className={cn(
              'flex items-center gap-3 rounded-lg border border-line bg-canvas px-3 py-2.5 text-sm font-medium text-ink-secondary transition-colors hover:border-accent/50 hover:text-ink whitespace-nowrap',
              collapsed && 'justify-center px-2'
            )}
          >
            <User className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
            {!collapsed ? (
              <span className="truncate">{user.fullName ?? user.email}</span>
            ) : null}
          </Link>
        ) : (
          <Link
            to={ROUTES.LOGIN}
            onClick={onNavigate}
            title={collapsed ? 'Sign In' : undefined}
            className={cn(
              'flex items-center gap-3 rounded-lg border border-line bg-canvas px-3 py-2.5 text-sm font-medium text-ink-secondary transition-colors hover:border-accent/50 hover:text-ink whitespace-nowrap',
              collapsed && 'justify-center px-2'
            )}
          >
            <LogIn className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
            {!collapsed ? <span className="truncate">Sign In</span> : null}
          </Link>
        )}
      </div>
    </div>
  );
}

export function DashboardSidebar() {
  const {
    sidebarCollapsed,
    toggleSidebarCollapsed,
    mobileMenuOpen,
    closeMobileMenu,
  } = useNavigation();

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden lg:flex lg:flex-col lg:shrink-0 border-r border-line bg-surface transition-[width] duration-200',
          sidebarCollapsed ? 'lg:w-[72px]' : 'lg:w-[260px]'
        )}
      >
        <div
          className={cn(
            'flex h-16 items-center border-b border-line px-4',
            sidebarCollapsed ? 'justify-center' : 'justify-between gap-2'
          )}
        >
          <BrandMark to={ROUTES.HOME} compact={sidebarCollapsed} />

          {!sidebarCollapsed ? (
            <button
              type="button"
              onClick={toggleSidebarCollapsed}
              aria-label="Collapse sidebar"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-ink-secondary transition-colors hover:bg-card hover:text-ink cursor-pointer"
            >
              <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        {sidebarCollapsed ? (
          <div className="flex justify-center border-b border-line py-2">
            <button
              type="button"
              onClick={toggleSidebarCollapsed}
              aria-label="Expand sidebar"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-secondary transition-colors hover:bg-card hover:text-ink cursor-pointer"
            >
              <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ) : null}

        <SidebarNavContent collapsed={sidebarCollapsed} />
      </aside>

      {/* Mobile & Tablet Slide-over Sidebar */}
      {mobileMenuOpen ? (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Workspace navigation"
        >
          <div
            className="fixed inset-0 bg-canvas/80 backdrop-blur-sm"
            onClick={closeMobileMenu}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col border-r border-line bg-surface">
            <div className="flex h-16 items-center justify-between border-b border-line px-4">
              <BrandMark to={ROUTES.HOME} />
              <button
                type="button"
                onClick={closeMobileMenu}
                aria-label="Close navigation menu"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-ink-secondary hover:bg-card hover:text-ink cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <SidebarNavContent collapsed={false} onNavigate={closeMobileMenu} />
          </aside>
        </div>
      ) : null}
    </>
  );
}
