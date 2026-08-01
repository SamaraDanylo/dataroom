import { AlertCircle } from 'lucide-react';

import { Button } from '@/components/ui/button';

interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
  retrying?: boolean;
}

export function ErrorState({
  title = 'Something went wrong',
  message,
  onRetry,
  retrying,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="border-border flex flex-col items-center gap-3 rounded-lg border px-4 py-10 text-center"
    >
      <AlertCircle className="text-destructive size-10 md:size-12" strokeWidth={1.75} />
      <div className="space-y-1">
        <h2 className="text-lg font-medium md:text-xl">{title}</h2>
        {message && <p className="text-muted-foreground text-sm md:text-base">{message}</p>}
      </div>
      {onRetry && (
        <Button variant="secondary" onClick={onRetry} disabled={retrying}>
          Try again
        </Button>
      )}
    </div>
  );
}
