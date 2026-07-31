import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/')({
  component: Index,
});

// Placeholder until the app shell lands in task 2.
function Index() {
  return (
    <main className="flex min-h-dvh items-center justify-center p-6">
      <div className="bg-card border-border rounded-xl border p-8 text-center">
        <h1 className="text-lg font-semibold">Data Room</h1>
        <p className="text-muted-foreground mt-2 text-sm">Scaffold ready. App shell in progress.</p>
      </div>
    </main>
  );
}
