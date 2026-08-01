import { createFileRoute } from '@tanstack/react-router';

import { FolderPage } from '@/components/layout/FolderPage';

export const Route = createFileRoute('/folder/$folderId')({
  component: RouteComponent,
});

function RouteComponent() {
  const { folderId } = Route.useParams();
  return <FolderPage folderId={folderId} />;
}
