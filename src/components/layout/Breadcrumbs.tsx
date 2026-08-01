import { Link } from '@tanstack/react-router';
import { ChevronRight, House } from 'lucide-react';

import type { NodeRecord } from '@/lib/types';

interface BreadcrumbsProps {
  // Ancestor chain for the current folder, root-first, current folder last.
  // Empty at the data room root.
  path: NodeRecord[];
}

export function Breadcrumbs({ path }: BreadcrumbsProps) {
  const ancestors = path.slice(0, -1);
  const current = path[path.length - 1];

  return (
    <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1 text-sm md:text-base">
      <Link
        to="/"
        className="text-muted-foreground hover:text-foreground flex shrink-0 items-center gap-1 font-medium transition-colors"
      >
        <House className="size-4 shrink-0 md:size-5" strokeWidth={1.75} />
        Data Room
      </Link>

      {ancestors.length > 0 && (
        <>
          {/* Narrow screens: collapse the whole ancestor chain to an ellipsis per DESIGN.md. */}
          <span className="text-muted-foreground shrink-0 md:hidden" aria-hidden="true">
            / …
          </span>
          {ancestors.map((node) => (
            <span key={node.id} className="hidden shrink-0 items-center gap-1 md:flex">
              <ChevronRight className="text-muted-foreground size-4 shrink-0" strokeWidth={1.75} />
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
          <ChevronRight className="text-muted-foreground size-4 shrink-0" strokeWidth={1.75} />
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
