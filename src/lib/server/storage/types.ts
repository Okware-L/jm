/**
 * Storage-agnostic file contract. Backed by Cloud Storage today (firebase.ts);
 * the Supabase migration adds a Supabase Storage adapter and flips ./index.ts.
 * Files are never publicly readable: access is by short-lived signed URL only,
 * issued after a server-side authorization check.
 */
export interface FileStore {
  createUploadUrl(path: string, contentType: string, maxBytes: number): Promise<{ url: string; headers: Record<string, string> }>;
  stat(path: string): Promise<{ size: number; contentType: string } | null>;
  /** Hex SHA-256 of the stored bytes, computed by streaming. */
  sha256(path: string): Promise<string>;
  createDownloadUrl(path: string, ttlSeconds: number, fileName: string): Promise<string>;
  delete(path: string): Promise<void>;
}
