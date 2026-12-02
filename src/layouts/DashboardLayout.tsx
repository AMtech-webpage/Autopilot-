import { Outlet } from 'react-router-dom';
import { DashboardSidebar } from '@/src/components/layout/DashboardSidebar';
import { DashboardTopbar } from '@/src/components/layout/DashboardTopbar';

export function DashboardLayout() {
  return (
    <div className="flex min-h-screen w-full overflow-x-hidden bg-canvas text-ink">
      <DashboardSidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <DashboardTopbar />
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto w-full max-w-[1280px] space-y-6">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
