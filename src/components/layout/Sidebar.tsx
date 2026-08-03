import { useParams } from '@tanstack/react-router';
import { X } from 'lucide-react';
import { useMemo, useState } from 'react';

import { SidebarTree } from '@/components/layout/SidebarTree';
import { Sheet, SheetClose, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { usePath } from '@/lib/queries';

interface SidebarProps {
  mobileOpen: boolean;
  onMobileOpenChange: (open: boolean) => void;
}

export function Sidebar({ mobileOpen, onMobileOpenChange }: SidebarProps) {
  const params = useParams({ strict: false }) as { folderId?: string; roomId?: string };
  // Whichever of the two id-bearing routes is active — ids are globally
  // unique, so this single value is enough to match either a room row or a
  // folder row further down the tree.
  const currentId = params.folderId ?? params.roomId ?? null;

  // Ancestors of the current room/folder are expanded by default, computed
  // fresh from the route on every render (no effect needed). Explicit user
  // toggles are tracked separately and take precedence, so a manual collapse
  // sticks even as navigation continues.
  const pathQuery = usePath(currentId ?? undefined);
  const ancestorIds = useMemo(
    () => new Set((pathQuery.data ?? []).map((node) => node.id)),
    [pathQuery.data],
  );
  const [overrides, setOverrides] = useState<Map<string, boolean>>(new Map());

  const isExpanded = (id: string) => overrides.get(id) ?? ancestorIds.has(id);

  const toggle = (id: string) => {
    setOverrides((prev) => {
      const next = new Map(prev);
      next.set(id, !isExpanded(id));
      return next;
    });
  };

  return (
    <>
      <aside className="bg-muted/40 border-border sticky top-16 hidden h-[calc(100dvh-4rem)] w-64 shrink-0 overflow-y-auto border-r md:block">
        <SidebarTree
          currentId={currentId}
          isExpanded={isExpanded}
          onToggle={toggle}
          isMobile={false}
        />
      </aside>

      <Sheet open={mobileOpen} onOpenChange={onMobileOpenChange}>
        <SheetContent side="left" className="w-64 gap-0 p-0 sm:max-w-64" showCloseButton={false}>
          <SheetHeader className="h-14 shrink-0 flex-row items-center gap-0 border-b border-border p-0 px-4">
            <SheetTitle className="text-base font-medium">Folders</SheetTitle>
          </SheetHeader>
          <SheetClose className="absolute -right-12 top-2 flex size-10 items-center justify-center rounded-lg border border-border bg-background ring-offset-background transition-opacity hover:opacity-90 focus:outline-hidden focus:ring-2 focus:ring-ring focus:ring-offset-2">
            <X className="size-5" strokeWidth={1.75} />
            <span className="sr-only">Close</span>
          </SheetClose>
          <div className="bg-muted/40 flex-1 overflow-y-auto">
            <SidebarTree
              currentId={currentId}
              isExpanded={isExpanded}
              onToggle={toggle}
              isMobile
              onNavigate={() => onMobileOpenChange(false)}
            />
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
