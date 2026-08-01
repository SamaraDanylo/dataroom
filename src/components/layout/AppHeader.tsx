import { Link } from '@tanstack/react-router';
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
            <span className="truncate">Data Room</span>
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

        <SearchInput mobileOpen={mobileSearchOpen} onMobileOpenChange={setMobileSearchOpen} />

        <div className={cn(mobileSearchOpen && 'hidden md:block')}>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
