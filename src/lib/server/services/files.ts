import "server-only";

import { randomUUID } from "node:crypto";
import { z } from "zod";
import { ApiError } from "../api";
import { repo } from "../repo";
import { files } from "../storage";
import { recordAuditLog } from "./audit";
import { documentOwner } from "./mutations";
import { getWorkspaceBundle } from "./workspace";
import { ALLOWED_UPLOAD_TYPES, MAX_UPLOAD_BYTES, type DocumentRecord } from "../../platform";
import type { UserProfile } from "../../auth";

/** A caller may only write under their own owner prefix. */
export function uploadPrefix(profile: UserProfile) {
  const owner = documentOwner(profile);
  return `documents/${owner.ownerType}/${owner.ownerId}/`;
}

export const uploadTicketInput = z.object({
  fileName: z.string().trim().min(1).max(200),
  contentType: z.enum(ALLOWED_UPLOAD_TYPES),
  size: z.number().int().positive().max(MAX_UPLOAD_BYTES),
});

export async function createUploadTicket(profile: UserProfile, raw: unknown) {
  const input = uploadTicketInput.parse(raw);
  const safeName = input.fileName.replace(/[^\w.\- ]/g, "_").slice(-120);
  const path = `${uploadPrefix(profile)}${randomUUID()}-${safeName}`;
  const upload = await files.createUploadUrl(path, input.contentType, MAX_UPLOAD_BYTES);
  return { path, ...upload };
}

/**
 * Confirms the object really exists under the caller's prefix, is an allowed
 * type and size, and has not been attached to another document. The hash is
 * computed here from the stored bytes, never accepted from the client.
 */
export async function verifyUpload(profile: UserProfile, storagePath: string) {
  if (!storagePath.startsWith(uploadPrefix(profile)) || storagePath.includes("..")) {
    throw new ApiError(403, "That file does not belong to your workspace.");
  }
  const meta = await files.stat(storagePath);
  if (!meta) throw new ApiError(400, "The uploaded file could not be found. Please upload it again.");

  if (meta.size > MAX_UPLOAD_BYTES || !(ALLOWED_UPLOAD_TYPES as readonly string[]).includes(meta.contentType)) {
    await files.delete(storagePath);
    throw new ApiError(400, "That file type or size is not allowed.");
  }
  const inUse = await repo.list("documents", [{ field: "storagePath", op: "==", value: storagePath }]);
  if (inUse.length > 0) throw new ApiError(409, "That file is already attached to a document.");

  return { sizeBytes: meta.size, contentType: meta.contentType, sha256: await files.sha256(storagePath) };
}

export async function getDownloadUrl(profile: UserProfile, documentId: string) {
  // Authorization IS the scoped bundle: if the caller cannot see the document, it is simply not there.
  const bundle = await getWorkspaceBundle(profile);
  const doc: DocumentRecord | undefined = bundle.documents.find((d) => d.id === documentId);
  if (!doc) throw new ApiError(404, "Document not found.");
  if (!doc.storagePath) throw new ApiError(404, "This document has no file attached.");

  const url = await files.createDownloadUrl(doc.storagePath, 60, doc.fileName || doc.title);
  await recordAuditLog({
    actorUserId: profile.uid, action: "document.downloaded", entityType: "document",
    entityId: doc.id, companyId: doc.companyId ?? null, metadata: { sha256: doc.sha256 ?? null },
  });
  return { url, fileName: doc.fileName ?? doc.title, sha256: doc.sha256 ?? null };
}
