import { createRootRoute, Outlet } from '@tanstack/react-router';
import { useState } from 'react';

import { AppHeader } from '@/components/layout/AppHeader';
import { NotFoundState } from '@/components/layout/NotFoundState';
import { Sidebar } from '@/components/layout/Sidebar';
import { GlobalDropzone } from '@/components/upload/GlobalDropzone';

export const Route = createRootRoute({
  component: RootComponent,
  notFoundComponent: () => (
    <div className="px-4 py-6 md:px-6">
      <NotFoundState
        title="Page not found"
        description="The page you are looking for does not exist."
      />
    </div>
  ),
});

function RootComponent() {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  return (
    <div className="min-h-dvh">
      <AppHeader onOpenSidebar={() => setMobileSidebarOpen(true)} />
      <div className="flex">
        <Sidebar mobileOpen={mobileSidebarOpen} onMobileOpenChange={setMobileSidebarOpen} />
        <main id="main-content" tabIndex={-1} className="min-w-0 flex-1 outline-none">
          <Outlet />
        </main>
      </div>
      <GlobalDropzone />
    </div>
  );
}
