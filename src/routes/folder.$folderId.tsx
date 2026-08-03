import { createFileRoute } from '@tanstack/react-router';

import { FolderPage } from '@/components/layout/FolderPage';

interface FolderSearch {
  // The active search query, shareable and reload-safe because it lives in
  // the URL rather than a store. Absent or blank means "show this folder".
  q?: string;
}

export const Route = createFileRoute('/folder/$folderId')({
  validateSearch: (search: Record<string, unknown>): FolderSearch => ({
    q: typeof search.q === 'string' ? search.q : undefined,
  }),
  component: RouteComponent,
});

function RouteComponent() {
  const { folderId } = Route.useParams();
  const { q } = Route.useSearch();
  return <FolderPage nodeId={folderId} query={q} kind="folder" />;
}
