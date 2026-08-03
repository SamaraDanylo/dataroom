import { createFileRoute } from '@tanstack/react-router';

import { FolderPage } from '@/components/layout/FolderPage';

interface RoomSearch {
  // The active search query, shareable and reload-safe because it lives in
  // the URL rather than a store. Absent or blank means "show this room".
  q?: string;
}

export const Route = createFileRoute('/room/$roomId')({
  validateSearch: (search: Record<string, unknown>): RoomSearch => ({
    q: typeof search.q === 'string' ? search.q : undefined,
  }),
  component: RouteComponent,
});

function RouteComponent() {
  const { roomId } = Route.useParams();
  const { q } = Route.useSearch();
  return <FolderPage nodeId={roomId} query={q} kind="room" />;
}
