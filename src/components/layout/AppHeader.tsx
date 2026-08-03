import { Link, useLocation } from '@tanstack/react-router';
import { PanelLeft, Vault } from 'lucide-react';
import { useState } from 'react';

import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { SearchInput } from '@/components/search/SearchInput';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface AppHeaderProps {
  onOpenSidebar: () => void;
}

export function AppHeader({ onOpenSidebar }: AppHeaderProps) {
  // Owned here (not inside SearchInput) because expanding search on mobile
  // must also hide the logo/title cluster and the theme toggle — siblings
  // SearchInput has no other way to reach.
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  // Search is scoped to a room; the rooms list has no room to scope to, so
  // the field must not exist there at all rather than be present-and-broken.
  const location = useLocation();
  const showSearch = location.pathname !== '/';

  return (
    <header className="bg-background/80 border-border sticky top-0 z-20 border-b backdrop-blur">
      <div className="flex h-14 items-center gap-4 px-4 md:h-16 md:px-6">
        <div
          className={cn('min-w-0 items-center gap-3', mobileSearchOpen ? 'hidden md:flex' : 'flex')}
        >
          <Link
            to="/"
            className="flex min-w-0 shrink items-center gap-2 text-lg font-semibold md:text-xl"
          >
            <Vault className="text-primary size-5 shrink-0" strokeWidth={1.75} />
            <span className="truncate">Data Rooms</span>
          </Link>
          <span className="border-border flex shrink-0 items-center border-l pl-3 md:hidden">
            <Button
              variant="ghost"
              size="icon"
              className="size-10"
              onClick={onOpenSidebar}
              aria-label="Open folder navigation"
            >
              <PanelLeft className="size-5" strokeWidth={1.75} />
            </Button>
          </span>
        </div>

        {showSearch ? (
          <SearchInput mobileOpen={mobileSearchOpen} onMobileOpenChange={setMobileSearchOpen} />
        ) : (
          // Keeps the theme toggle pinned to the right edge even with no
          // search field to take up the space between it and the logo.
          <div aria-hidden="true" className="min-w-0 flex-1" />
        )}

        <div className={cn(mobileSearchOpen && 'hidden md:block')}>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
