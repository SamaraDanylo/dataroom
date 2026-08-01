import { createFileRoute } from '@tanstack/react-router';

import { FileViewerOverlay } from '@/components/viewer/FileViewerOverlay';

interface FileViewerSearch {
  // Parent folder the file was opened from, so the viewer can return there
  // even while the file's own record (and thus its real parentId) is still
  // loading. Absent when the route is reached without that context (a bare
  // URL, a refresh) — the viewer falls back to the data room root then.
  from?: string;
}

export const Route = createFileRoute('/file/$fileId')({
  validateSearch: (search: Record<string, unknown>): FileViewerSearch => ({
    from: typeof search.from === 'string' ? search.from : undefined,
  }),
  component: RouteComponent,
});

function RouteComponent() {
  const { fileId } = Route.useParams();
  const { from } = Route.useSearch();
  return <FileViewerOverlay fileId={fileId} fromFolderId={from ?? null} />;
}
