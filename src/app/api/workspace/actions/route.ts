import { z } from "zod";
import { ApiError, handle, readJson } from "@/lib/server/api";
import { requireProfile } from "@/lib/server/session";
import { assignClient, completeProfile, createDocument, createRequest, createWorker } from "@/lib/server/services/mutations";
import {
  addCaseItem, openCase, recordSignature, requestSignatures, shareDocument, submitReview, updateCaseStatus, waiveItem,
} from "@/lib/server/services/workflow";

export const dynamic = "force-dynamic";

const envelope = z.object({
  action: z.enum([
    "document.create", "worker.create", "client.assign", "request.create",
    "review.submit", "case.open", "case.item.add", "case.status",
    "document.share", "signature.request", "signature.sign", "case.item.waive", "profile.complete",
  ]),
  payload: z.unknown(),
});

export const POST = handle(async (req) => {
  const { action, payload } = envelope.parse(await readJson(req));
  const { identity, profile } = await requireProfile();

  switch (action) {
    case "document.create": return createDocument(profile, payload);
    case "worker.create":   return createWorker(profile, payload);
    case "client.assign":   return assignClient(profile, payload);
    case "request.create":  return createRequest(profile, payload);
    case "review.submit":   return submitReview(profile, payload);
    case "case.open":       return openCase(profile, payload);
    case "case.item.add":   return addCaseItem(profile, payload);
    case "case.status":     return updateCaseStatus(profile, payload);
    case "document.share":  return shareDocument(profile, payload);
    case "signature.request": return requestSignatures(profile, payload);
    case "case.item.waive": return waiveItem(profile, payload);
    case "profile.complete": return completeProfile(profile, payload);
    case "signature.sign":  return recordSignature(identity, profile, payload);
    default: throw new ApiError(400, "Unknown action.");
  }
});
