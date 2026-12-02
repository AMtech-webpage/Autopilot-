import { ChevronRight, LogIn, LogOut, Menu } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '@/src/components/ui';
import { BRAND } from '@/src/constants/brand';
import { ROUTE_TITLES } from '@/src/constants/navigation';
import { ROUTES } from '@/src/constants/routes';
import { useAuth } from '@/src/contexts/AuthContext';
import { useNavigation } from '@/src/contexts/NavigationContext';

export function DashboardTopbar() {
  const { openMobileMenu } = useNavigation();
  const { isAuthenticated, user, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const routeMeta = ROUTE_TITLES[location.pathname] ?? {
    title: 'Workspace',
    subtitle: '',
  };

  const handleSignOut = async () => {
    await signOut();
    navigate(ROUTES.LOGIN);
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-line bg-canvas/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={openMobileMenu}
          aria-label="Open workspace navigation"
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-line bg-card text-ink transition-colors hover:border-accent/60 lg:hidden cursor-pointer"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>

        <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 text-sm">
          <Link
            to={ROUTES.DASHBOARD}
            className="hidden sm:inline-block whitespace-nowrap text-ink-secondary transition-colors hover:text-ink"
          >
            {BRAND.name}
          </Link>
          <ChevronRight
            className="hidden h-4 w-4 shrink-0 text-ink-muted sm:inline-block"
            aria-hidden="true"
          />
          <span className="truncate font-semibold text-ink">{routeMeta.title}</span>
        </nav>
      </div>

      <div className="flex shrink-0 items-center gap-3">
        {isAuthenticated && user ? (
          <>
            <span className="hidden max-w-[180px] truncate text-xs text-ink-secondary md:inline-block">
              {user.fullName ?? user.email}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={handleSignOut}
              leftIcon={<LogOut className="h-3.5 w-3.5" />}
            >
              Sign Out
            </Button>
          </>
        ) : (
          <>
            <Link to={ROUTES.WORKFORCE} className="hidden sm:inline-flex">
              <Button variant="outline" size="sm">
                AI Workforce
              </Button>
            </Link>
            <Link to={ROUTES.LOGIN}>
              <Button variant="secondary" size="sm" leftIcon={<LogIn className="h-3.5 w-3.5" />}>
                Sign In
              </Button>
            </Link>
          </>
        )}
      </div>
    </header>
  );
}
