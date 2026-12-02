import { ArrowLeft } from 'lucide-react';
import { Link, Outlet } from 'react-router-dom';
import { BrandMark } from '@/src/components/shared/BrandMark';
import { BRAND } from '@/src/constants/brand';
import { ROUTES } from '@/src/constants/routes';

export function AuthLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <header className="border-b border-line bg-canvas/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          <BrandMark to={ROUTES.HOME} />
          <Link
            to={ROUTES.HOME}
            className="inline-flex items-center gap-2 text-sm font-medium text-ink-secondary transition-colors hover:text-ink whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Home</span>
          </Link>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-10 sm:px-6 lg:px-8 lg:py-12">
        <div className="mx-auto w-full max-w-[1200px]">
          <Outlet />
        </div>
      </main>

      <footer className="border-t border-line py-5 text-center text-xs text-ink-muted">
        {BRAND.name} · {BRAND.tagline}
      </footer>
    </div>
  );
}
