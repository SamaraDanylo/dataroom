import { useNavigate, useParams, useSearch } from '@tanstack/react-router';
import { ArrowLeft, Search, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';

import { Button } from '@/components/ui/button';

const DEBOUNCE_MS = 300;

interface SearchInputProps {
  mobileOpen: boolean;
  onMobileOpenChange: (open: boolean) => void;
}

// The query lives in the URL (the `q` search param on `/room/$roomId` and
// `/folder/$folderId`), never duplicated into a store. The header renders
// above every route, so there is no single "from" to anchor a relative ('.')
// navigate() to — passing a fixed `from` instead of the route actually
// matched changes *where* the router resolves "." from, not just its type,
// so it would silently redirect to that fixed route on every commit. Instead
// this reads the current folderId/roomId (if any) and targets one of the two
// search-enabled routes explicitly, keeping whichever room or folder the
// user is browsing while only the `q` param changes.
export function SearchInput({ mobileOpen, onMobileOpenChange }: SearchInputProps) {
  const navigate = useNavigate();
  const { folderId, roomId } = useParams({ strict: false }) as {
    folderId?: string;
    roomId?: string;
  };
  const search = useSearch({ strict: false }) as { q?: string };
  const urlQuery = search.q ?? '';

  const [value, setValue] = useState(urlQuery);
  const mobileInputRef = useRef<HTMLInputElement>(null);

  const commit = useCallback(
    (q: string | undefined, replace: boolean) => {
      if (folderId) {
        void navigate({
          to: '/folder/$folderId',
          params: { folderId },
          search: (prev) => ({ ...prev, q }),
          replace,
        });
      } else if (roomId) {
        void navigate({
          to: '/room/$roomId',
          params: { roomId },
          search: (prev) => ({ ...prev, q }),
          replace,
        });
      } else {
        // Unreachable in practice: AppHeader never mounts this component on
        // the rooms list, the only route with neither param.
        void navigate({ to: '/', replace });
      }
    },
    [folderId, roomId, navigate],
  );

  // Reflect external changes (back/forward, a shared URL loaded cold, the
  // clear button) into the field without fighting the user's own typing.
  // `urlQuery` is derived from router state outside React's own state, so
  // this is a legitimate external-to-internal sync, not derived state.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setValue(urlQuery);
  }, [urlQuery]);

  useEffect(() => {
    const trimmed = value.trim();
    if (trimmed === urlQuery.trim()) return;
    // Only the empty-to-non-empty transition pushes a new history entry, so
    // the folder view the user searched from stays one Back press away.
    // Every commit after that — editing an already-active query, or clearing
    // it back to empty — replaces in place, so keystrokes don't pile up
    // separate entries.
    const startingFromEmpty = urlQuery.trim().length === 0;
    const handle = window.setTimeout(() => {
      commit(trimmed || undefined, !startingFromEmpty);
    }, DEBOUNCE_MS);
    return () => window.clearTimeout(handle);
    // Only re-running on `value` keeps this a pure debounce: including
    // `urlQuery`/`commit` would re-fire this effect on every navigation it
    // itself causes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const clear = () => {
    setValue('');
    commit(undefined, true);
  };

  const openMobile = () => {
    onMobileOpenChange(true);
    requestAnimationFrame(() => mobileInputRef.current?.focus());
  };

  const closeMobile = () => {
    onMobileOpenChange(false);
    clear();
  };

  return (
    <div className="flex min-w-0 flex-1 items-center gap-2">
      {/* Persistent from md: up — takes the free space left of the theme
          toggle, capped at a comfortable reading measure. */}
      <div className="relative hidden w-full max-w-sm md:block">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-muted-foreground"
          strokeWidth={1.75}
        />
        <input
          type="text"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder="Search files and folders"
          aria-label="Search files and folders"
          className="h-9 w-full rounded-lg border border-input bg-transparent py-1 pl-10 pr-9 text-sm shadow-xs outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
        />
        {value && (
          <button
            type="button"
            onClick={clear}
            aria-label="Clear search"
            className="absolute right-1.5 top-1/2 flex size-6 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="size-4" strokeWidth={1.75} />
          </button>
        )}
      </div>

      {/* Below md: a search icon button, collapsed by default. */}
      {!mobileOpen && (
        <Button
          variant="ghost"
          size="icon"
          className="ml-auto size-10 md:hidden"
          onClick={openMobile}
          aria-label="Search"
        >
          <Search className="size-5" strokeWidth={1.75} />
        </Button>
      )}

      {/* Below md, expanded: the field takes the header, displacing the logo
          and title (hidden by AppHeader while this is open). A collapse
          control is always visible alongside it. */}
      {mobileOpen && (
        <div className="flex flex-1 items-center gap-2 md:hidden">
          <button
            type="button"
            onClick={closeMobile}
            aria-label="Close search"
            className="flex size-10 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ArrowLeft className="size-5" strokeWidth={1.75} />
          </button>
          <div className="relative min-w-0 flex-1">
            <input
              ref={mobileInputRef}
              type="text"
              value={value}
              onChange={(event) => setValue(event.target.value)}
              placeholder="Search files and folders"
              aria-label="Search files and folders"
              className="h-10 w-full rounded-lg border border-input bg-transparent py-1 pl-3 pr-10 text-sm shadow-xs outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
            />
            {value && (
              // Full input height for a 40px touch target on mobile, not just
              // a visually-sized icon box.
              <button
                type="button"
                onClick={clear}
                aria-label="Clear search"
                className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="size-4" strokeWidth={1.75} />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
