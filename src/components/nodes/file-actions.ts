import { useNavigate } from '@tanstack/react-router';

import type { NodeRecord } from '@/lib/types';

// Every file row funnels the "open this file" intent through this hook, so
// the single navigation to the PDF viewer route lives here instead of being
// duplicated across every row.
export function useOpenFile() {
  const navigate = useNavigate();
  return (node: NodeRecord) => {
    void navigate({ to: '/file/$fileId', params: { fileId: node.id } });
  };
}
