import { Loader2, Upload } from 'lucide-react';
import { useRef, type ChangeEvent } from 'react';

import { useUploadFiles } from '@/components/upload/useUploadFiles';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface UploadButtonProps {
  parentId: string | null;
  variant?: 'default' | 'outline' | 'secondary' | 'ghost';
  className?: string;
  label?: string;
}

export function UploadButton({
  parentId,
  variant = 'outline',
  className,
  label = 'Upload',
}: UploadButtonProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { uploadFiles, isUploading } = useUploadFiles(parentId);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (event.target.files?.length) {
      uploadFiles(event.target.files);
    }
    // Reset so picking the same file(s) again still fires a change event.
    event.target.value = '';
  };

  return (
    <>
      <Button
        type="button"
        variant={variant}
        className={cn('h-10 shrink-0 md:h-9 md:text-base', className)}
        onClick={() => inputRef.current?.click()}
        disabled={isUploading}
      >
        {isUploading ? (
          <Loader2 className="size-5 animate-spin" strokeWidth={1.75} />
        ) : (
          <Upload className="size-5" strokeWidth={1.75} />
        )}
        {label}
      </Button>
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,.pdf"
        multiple
        className="hidden"
        onChange={handleChange}
        aria-hidden="true"
        tabIndex={-1}
      />
    </>
  );
}
