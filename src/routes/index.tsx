import { createFileRoute } from '@tanstack/react-router';

import { RoomsListPage } from '@/components/rooms/RoomsListPage';

export const Route = createFileRoute('/')({
  component: RoomsListPage,
});
