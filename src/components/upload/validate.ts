import { formatFileSize } from '@/components/nodes/format';

export const MAX_PDF_FILE_SIZE = 50 * 1024 * 1024;

const PDF_SIGNATURE = '%PDF-';

// Cheap content sniff: real PDFs start with the literal bytes "%PDF-", so a
// non-PDF renamed to end in .pdf still fails this even though its extension
// and MIME type both look right. Only reads the first few bytes.
async function hasPdfSignature(file: File): Promise<boolean> {
  const header = await file.slice(0, PDF_SIGNATURE.length).arrayBuffer();
  return new TextDecoder('ascii').decode(header) === PDF_SIGNATURE;
}

// Returns a human-readable rejection message naming the actual problem, or
// null when the file is an acceptable PDF.
export async function validatePdfFile(file: File): Promise<string | null> {
  const hasPdfExtension = /\.pdf$/i.test(file.name);
  const hasPdfMimeType = file.type === '' || file.type === 'application/pdf';
  if (!hasPdfExtension || !hasPdfMimeType) {
    return `"${file.name}" is not a PDF file. Only PDF files are supported.`;
  }

  if (file.size > MAX_PDF_FILE_SIZE) {
    return `"${file.name}" is ${formatFileSize(file.size)}, which is over the 50 MB limit.`;
  }

  if (!(await hasPdfSignature(file))) {
    return `"${file.name}" is not a valid PDF file.`;
  }

  return null;
}
