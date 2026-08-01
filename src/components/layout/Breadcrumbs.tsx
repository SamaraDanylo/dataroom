import { Link } from '@tanstack/react-router';
import { ArrowUp, ChevronRight, House, MoreHorizontal } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { NodeRecord } from '@/lib/types';

interface BreadcrumbsProps {
  // Ancestor chain for the current folder, root-first, current folder last.
  // Empty at the data room root.
  path: NodeRecord[];
}

// Single separator glyph used in every position at every width — a folder
// crumb, the collapsed-ancestors dropdown, and the current folder are all
// joined by the same chevron, never a mix of "/" and ">".
function Separator() {
  return (
    <ChevronRight
      className="text-muted-foreground size-4 shrink-0"
      strokeWidth={1.75}
      aria-hidden="true"
    />
  );
}

export function Breadcrumbs({ path }: BreadcrumbsProps) {
  const ancestors = path.slice(0, -1);
  const current = path[path.length - 1];
  const atRoot = path.length === 0;
  // The folder one level up: the last hidden/visible ancestor, or the data
  // room root itself if the current folder is already top-level.
  const parent = ancestors.length > 0 ? ancestors[ancestors.length - 1] : null;

  return (
    <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1 text-sm md:text-base">
      {atRoot ? (
        <Button
          variant="ghost"
          size="icon"
          className="-ml-1.5 size-10 shrink-0 md:size-9"
          disabled
          aria-label="Up one level"
        >
          <ArrowUp className="size-4 md:size-5" strokeWidth={1.75} />
        </Button>
      ) : (
        <Button variant="ghost" size="icon" className="-ml-1.5 size-10 shrink-0 md:size-9" asChild>
          {parent ? (
            <Link to="/folder/$folderId" params={{ folderId: parent.id }} aria-label="Up one level">
              <ArrowUp className="size-4 md:size-5" strokeWidth={1.75} />
            </Link>
          ) : (
            <Link to="/" aria-label="Up one level">
              <ArrowUp className="size-4 md:size-5" strokeWidth={1.75} />
            </Link>
          )}
        </Button>
      )}

      <Link
        to="/"
        className="text-muted-foreground hover:text-foreground flex shrink-0 items-center gap-1 font-medium transition-colors"
      >
        <House className="size-4 shrink-0 md:size-5" strokeWidth={1.75} />
        Data Room
      </Link>

      {ancestors.length > 0 && (
        <>
          {/* Narrow screens: collapse the whole ancestor chain into an interactive
              dropdown instead of listing every ancestor. */}
          <span className="flex shrink-0 items-center gap-1 md:hidden">
            <Separator />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="text-muted-foreground hover:text-foreground flex size-10 shrink-0 items-center justify-center rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  aria-label="Show hidden ancestor folders"
                >
                  <MoreHorizontal className="size-4" strokeWidth={1.75} />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                {ancestors.map((node) => (
                  <DropdownMenuItem key={node.id} asChild>
                    <Link to="/folder/$folderId" params={{ folderId: node.id }}>
                      <span className="truncate">{node.name}</span>
                    </Link>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </span>

          {ancestors.map((node) => (
            <span key={node.id} className="hidden shrink-0 items-center gap-1 md:flex">
              <Separator />
              <Link
                to="/folder/$folderId"
                params={{ folderId: node.id }}
                className="text-muted-foreground hover:text-foreground max-w-40 truncate transition-colors"
                title={node.name}
              >
                {node.name}
              </Link>
            </span>
          ))}
        </>
      )}

      {current && (
        <span className="flex min-w-0 shrink items-center gap-1">
          <Separator />
          <span
            className="text-foreground max-w-40 truncate font-medium md:max-w-xs"
            title={current.name}
          >
            {current.name}
          </span>
        </span>
      )}
    </nav>
  );
}
