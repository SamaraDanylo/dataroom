import type { NodeRecord } from '@/lib/types';

// Every file row funnels the "open this file" intent through this single
// function, so task 4 only has to replace this one body with a navigation to
// the PDF viewer route instead of touching every call site.
export function openFile(_node: NodeRecord): void {
  // Viewer route lands in task 4.
}
