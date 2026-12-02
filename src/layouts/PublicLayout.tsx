import { Outlet } from 'react-router-dom';
import { PublicFooter } from '@/src/components/layout/PublicFooter';
import { PublicHeader } from '@/src/components/layout/PublicHeader';

export function PublicLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <PublicHeader />
      <main className="flex-1">
        <Outlet />
      </main>
      <PublicFooter />
    </div>
  );
}
