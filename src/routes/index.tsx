import { createFileRoute } from '@tanstack/react-router';

import { FolderPage } from '@/components/layout/FolderPage';

export const Route = createFileRoute('/')({
  component: () => <FolderPage folderId={null} />,
});
