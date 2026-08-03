import { Link } from '@tanstack/react-router';
import { CompassIcon } from 'lucide-react';

import { Button } from '@/components/ui/button';

interface NotFoundStateProps {
  title?: string;
  description?: string;
}

export function NotFoundState({
  title = 'Folder not found',
  description = 'This folder does not exist, or it may have been deleted.',
}: NotFoundStateProps) {
  return (
    <div className="flex flex-col items-center gap-3 px-4 py-16 text-center">
      <CompassIcon className="text-muted-foreground size-10 md:size-12" strokeWidth={1.75} />
      <div className="space-y-1">
        <h2 className="text-lg font-medium md:text-xl">{title}</h2>
        <p className="text-muted-foreground text-sm md:text-base">{description}</p>
      </div>
      <Button asChild variant="secondary" className="mt-2">
        <Link to="/">Back to Data Rooms</Link>
      </Button>
    </div>
  );
}
