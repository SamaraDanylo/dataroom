import { Vault } from 'lucide-react';

import { Breadcrumbs } from '@/components/layout/Breadcrumbs';
import { NodeList } from '@/components/nodes/NodeList';
import { CreateRoomDialog } from '@/components/rooms/CreateRoomDialog';
import { Button } from '@/components/ui/button';

// The entry screen: a list of data rooms, not a folder. Reuses NodeList (and
// thus NodeRow) rather than a parallel table — `parentId: null` is exactly
// the rooms list, since only rooms may sit at the top level (the storage
// invariant from task 13). No Upload or New folder here: there is nowhere to
// put a file until a room exists.
export function RoomsListPage() {
  return (
    <div className="px-4 py-6 md:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Breadcrumbs path={[]} />
        <CreateRoomDialog
          trigger={
            <Button className="h-10 shrink-0 md:h-9 md:text-base">
              <Vault className="size-5" strokeWidth={1.75} />
              New room
            </Button>
          }
        />
      </div>
      <div className="mt-6">
        <NodeList parentId={null} />
      </div>
    </div>
  );
}
