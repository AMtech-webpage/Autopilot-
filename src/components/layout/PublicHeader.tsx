import { Menu, X } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { BrandMark } from '@/src/components/shared/BrandMark';
import { Button } from '@/src/components/ui';
import { PUBLIC_NAV_LINKS } from '@/src/constants/navigation';
import { ROUTES } from '@/src/constants/routes';
import { useDisclosure } from '@/src/hooks/useDisclosure';

export function PublicHeader() {
  const { isOpen, toggle, close } = useDisclosure(false);
  const location = useLocation();
  const navigate = useNavigate();
  const isHome = location.pathname === ROUTES.HOME;

  const handleSectionNavigation = (href: string) => {
    close();
    if (!href.startsWith('#')) return;

    const targetId = href.slice(1);
    if (isHome) {
      const element = document.getElementById(targetId);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    } else {
      navigate(`${ROUTES.HOME}${href}`);
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-canvas/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Left: AUTOPILOT AI Logo */}
        <BrandMark to={ROUTES.HOME} />

        {/* Centre: Features, Solutions, Integrations, Pricing */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-8 text-sm font-medium text-ink-secondary"
        >
          {PUBLIC_NAV_LINKS.map((item) => (
            <a
              key={item.label}
              href={isHome ? item.href : `${ROUTES.HOME}${item.href}`}
              onClick={(event) => {
                if (item.href.startsWith('#')) {
                  event.preventDefault();
                  handleSectionNavigation(item.href);
                }
              }}
              className="whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-ink"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Right: Sign In & Get Started Free + Mobile Menu Toggle */}
        <div className="flex items-center gap-3 shrink-0">
          <Link
            to={ROUTES.LOGIN}
            className="hidden md:inline-flex px-3 py-2 text-sm font-medium text-ink-secondary transition-colors duration-150 hover:text-ink whitespace-nowrap shrink-0"
          >
            Sign In
          </Link>
          <Link to={ROUTES.SIGNUP} className="hidden md:inline-flex">
            <Button variant="primary" size="sm">
              Get Started Free
            </Button>
          </Link>

          <button
            type="button"
            onClick={toggle}
            aria-expanded={isOpen}
            aria-label={isOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-line bg-card text-ink transition-colors hover:border-accent/60 md:hidden cursor-pointer"
          >
            {isOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {isOpen ? (
        <div className="border-t border-line bg-canvas px-4 py-5 md:hidden">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-2">
            {PUBLIC_NAV_LINKS.map((item) => (
              <a
                key={item.label}
                href={isHome ? item.href : `${ROUTES.HOME}${item.href}`}
                onClick={(event) => {
                  if (item.href.startsWith('#')) {
                    event.preventDefault();
                    handleSectionNavigation(item.href);
                  }
                }}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-ink-secondary transition-colors hover:bg-surface hover:text-ink"
              >
                {item.label}
              </a>
            ))}

            <div className="mt-3 flex flex-col gap-2.5 border-t border-line pt-4">
              <Link to={ROUTES.LOGIN} onClick={close}>
                <Button variant="outline" fullWidth>
                  Sign In
                </Button>
              </Link>
              <Link to={ROUTES.SIGNUP} onClick={close}>
                <Button variant="primary" fullWidth>
                  Get Started Free
                </Button>
              </Link>
            </div>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
