import { api } from './api';

interface PresignResponse {
  key: string;
  uploadUrl: string;
  publicUrl: string | null;
}

/**
 * Presign with the API, then PUT the file straight to R2. The PUT must NOT
 * carry our auth header and its Content-Type must match what was signed.
 */
export async function uploadFile(
  file: File,
  kind: 'photo' | 'selfie',
): Promise<{ key: string; publicUrl: string | null }> {
  const { key, uploadUrl, publicUrl } = await api<PresignResponse>('/uploads/presign', {
    method: 'POST',
    body: JSON.stringify({ kind, contentType: file.type }),
  });

  const res = await fetch(uploadUrl, {
    method: 'PUT',
    body: file,
    headers: { 'Content-Type': file.type },
  });
  if (!res.ok) throw new Error('Upload failed');

  return { key, publicUrl };
}
