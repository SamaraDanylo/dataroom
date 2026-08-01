import { createFileRoute } from '@tanstack/react-router';

import { FileViewerOverlay } from '@/components/viewer/FileViewerOverlay';

export const Route = createFileRoute('/file/$fileId')({
  component: RouteComponent,
});

function RouteComponent() {
  const { fileId } = Route.useParams();
  return <FileViewerOverlay fileId={fileId} />;
}
