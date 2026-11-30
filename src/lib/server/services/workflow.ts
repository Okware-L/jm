import "server-only";

import { z } from "zod";
import { recoverMessageAddress, type Hex } from "viem";
import { ApiError } from "../api";
import { repo } from "../repo";
import { recordAuditLog } from "./audit";
import { DOCUMENT_TYPES, createRequest } from "./mutations";
import type { Identity } from "../session";
import type { UserProfile } from "../../auth";
import type {
  ClientRecord, DocumentAccessRecord, DocumentRecord, DocumentRequestRecord, DocumentReviewRecord,
  DocumentSignatureRecord, DueDiligenceCaseRecord, DueDiligenceItemRecord, WorkerRecord,
} from "../../platform";

const id = z.string().trim().min(1).max(128);
const text = (max: number) => z.string().trim().min(1).max(max);
const now = () => new Date().toISOString();

// ── Authorization ────────────────────────────────────────────────────────────

function requireStaff(profile: UserProfile) {
  if (profile.role !== "company_admin" && profile.role !== "worker" && profile.role !== "superadmin") {
    throw new ApiError(403, "You do not have permission to do this.");
  }
}

function requireCompanyStaff(profile: UserProfile): string {
  if ((profile.role !== "company_admin" && profile.role !== "worker") || !profile.companyId) {
    throw new ApiError(403, "You do not have permission to do this.");
  }
  return profile.companyId;
}

async function getMyWorker(profile: UserProfile): Promise<WorkerRecord | null> {
  if (profile.entityId) {
    const byId = await repo.get<WorkerRecord>("workers", profile.entityId);
    if (byId && byId.companyId === profile.companyId) return byId;
  }
  const [mine] = await repo.list<WorkerRecord>("workers", [{ field: "userId", op: "==", value: profile.uid }]);
  return mine ?? null;
}

/** Company staff (or superadmin) who may review/share/route a given document. */
async function loadManagedDocument(profile: UserProfile, documentId: string): Promise<DocumentRecord> {
  requireStaff(profile);
  const doc = await repo.get<DocumentRecord>("documents", documentId);
  if (!doc) throw new ApiError(404, "Document not found.");
  if (profile.role === "superadmin") return doc;

  if (!doc.companyId || doc.companyId !== profile.companyId) {
    throw new ApiError(403, "That document is outside your company scope.");
  }
  if (profile.role === "company_admin") return doc;

  // Workers: company documents, their assigned clients' documents, or documents they are the reviewer for.
  if (doc.ownerType === "company") return doc;
  const me = await getMyWorker(profile);
  const client = doc.clientId ? await repo.get<ClientRecord>("clients", doc.clientId) : null;
  const request = doc.requestId ? await repo.get<DocumentRequestRecord>("documentRequests", doc.requestId) : null;
  const isReviewer = request?.assignedReviewerUserId === profile.uid || (me && request?.assignedReviewerUserId === me.id);
  if ((me && client?.assignedWorkerId === me.id) || isReviewer) return doc;

  throw new ApiError(403, "You are not assigned to that document.");
}

async function loadCompanyCase(profile: UserProfile, caseId: string): Promise<DueDiligenceCaseRecord> {
  const companyId = requireCompanyStaff(profile);
  const c = await repo.get<DueDiligenceCaseRecord>("dueDiligenceCases", caseId);
  if (!c || c.companyId !== companyId) throw new ApiError(404, "Case not found.");
  return c;
}

// ── Document review ──────────────────────────────────────────────────────────

export const reviewInput = z.object({
  documentId: id,
  status: z.enum(["approved", "rejected", "needs_changes", "flagged"]),
  notes: text(4000),
});

const DOC_STATUS_AFTER_REVIEW = {
  approved: "approved", rejected: "rejected", needs_changes: "requested", flagged: "in_review",
} as const;
const REQUEST_STATUS_AFTER_REVIEW = {
  approved: "approved", rejected: "rejected", needs_changes: "rejected", flagged: "under_review",
} as const;
const ITEM_STATUS_AFTER_REVIEW = {
  approved: "approved", rejected: "rejected", needs_changes: "rejected", flagged: "in_review",
} as const;

export async function submitReview(profile: UserProfile, raw: unknown) {
  const input = reviewInput.parse(raw);
  const doc = await loadManagedDocument(profile, input.documentId);

  // Separation of duties: nobody reviews their own submission.
  if (doc.uploadedByUserId === profile.uid) throw new ApiError(403, "You cannot review a document you uploaded.");
  if (!["uploaded", "in_review"].includes(doc.status)) {
    throw new ApiError(409, `A ${doc.status.replace(/_/g, " ")} document cannot be reviewed.`);
  }
  if (!doc.storagePath || !doc.sha256) {
    throw new ApiError(409, "This document has no file attached, so there is nothing to review.");
  }

  const request = doc.requestId ? await repo.get<DocumentRequestRecord>("documentRequests", doc.requestId) : null;
  const items = await repo.list<DueDiligenceItemRecord>("dueDiligenceItems", [{ field: "documentId", op: "==", value: doc.id }]);
  const item = items[0] ?? null;
  const ts = now();

  const reviewId = await repo.create("documentReviews", {
    documentId: doc.id,
    documentRequestId: request?.id ?? null,
    diligenceCaseId: item?.caseId ?? request?.caseId ?? null,
    reviewerUserId: profile.uid,
    reviewerRole: profile.role,
    status: input.status,
    notes: input.notes,
    createdAt: ts,
    updatedAt: ts,
  });

  await repo.update("documents", doc.id, { status: DOC_STATUS_AFTER_REVIEW[input.status], updatedAt: ts });
  if (request) {
    await repo.update("documentRequests", request.id, {
      status: REQUEST_STATUS_AFTER_REVIEW[input.status],
      reviewNotes: input.notes,
      updatedAt: ts,
    });
  }
  if (item) {
    await repo.update("dueDiligenceItems", item.id, { status: ITEM_STATUS_AFTER_REVIEW[input.status], updatedAt: ts });
  }

  await recordAuditLog({
    actorUserId: profile.uid,
    action: "document.reviewed",
    entityType: "document",
    entityId: doc.id,
    companyId: doc.companyId ?? null,
    metadata: { reviewId, outcome: input.status, requestId: request?.id ?? null, caseId: item?.caseId ?? null },
  });
  return { reviewId, title: doc.title, outcome: input.status };
}

// ── Due diligence cases ──────────────────────────────────────────────────────

export const CASE_TYPES = ["kyc", "kyb", "due_diligence", "funding_review", "general"] as const;

export const caseInput = z.object({
  title: text(200),
  description: text(4000),
  caseType: z.enum(CASE_TYPES),
  clientId: id.nullish().or(z.literal("")),
  assignedWorkerId: id.nullish().or(z.literal("")),
});

export async function openCase(profile: UserProfile, raw: unknown) {
  const input = caseInput.parse(raw);
  const companyId = requireCompanyStaff(profile);

  let clientId: string | null = null;
  if (input.clientId) {
    const client = await repo.get<ClientRecord>("clients", input.clientId);
    if (!client || client.companyId !== companyId) throw new ApiError(403, "That client is not in your company scope.");
    clientId = client.userId;
  }

  let assignedWorkerId: string | null = null;
  if (profile.role === "worker") {
    assignedWorkerId = (await getMyWorker(profile))?.id ?? null;
  } else if (input.assignedWorkerId) {
    const worker = await repo.get<WorkerRecord>("workers", input.assignedWorkerId);
    if (!worker || worker.companyId !== companyId) throw new ApiError(400, "That worker is not in your company.");
    assignedWorkerId = worker.id;
  }

  const ts = now();
  const caseId = await repo.create("dueDiligenceCases", {
    companyId,
    clientId,
    fundingRecipientId: null,
    assignedWorkerId,
    title: input.title,
    description: input.description,
    caseType: input.caseType,
    status: "open",
    openedByUserId: profile.uid,
    outcomeSummary: null,
    createdAt: ts,
    updatedAt: ts,
  });

  await recordAuditLog({
    actorUserId: profile.uid, action: "case.opened", entityType: "dueDiligenceCase",
    entityId: caseId, companyId, metadata: { caseType: input.caseType, clientId },
  });
  return { caseId, title: input.title };
}

export const caseItemInput = z.object({
  caseId: id,
  title: text(200),
  description: text(4000),
  priority: z.enum(["low", "medium", "high", "critical"]),
  requiredDocumentType: z.enum(DOCUMENT_TYPES).nullish().or(z.literal("")),
  requestDocument: z.boolean().optional(),
});

const OPEN_CASE_STATES = ["open", "collecting", "reviewing"];

export async function addCaseItem(profile: UserProfile, raw: unknown) {
  const input = caseItemInput.parse(raw);
  const companyId = requireCompanyStaff(profile);
  const c = await loadCompanyCase(profile, input.caseId);
  if (!OPEN_CASE_STATES.includes(c.status)) throw new ApiError(409, "This case is closed to new items.");

  const documentType = input.requiredDocumentType || null;
  const ts = now();

  // Optionally raise the matching document request in the same step.
  let documentRequestId: string | null = null;
  if (input.requestDocument) {
    if (!documentType) throw new ApiError(400, "Choose the required document type to request it.");
    const from = c.clientId ? `client::${c.clientId}` : `company::${companyId}`;
    const created = await createRequest(profile, {
      title: input.title,
      description: input.description,
      documentType,
      requestedFrom: from,
      priority: input.priority,
      assignedReviewerUserId: profile.role === "worker" ? null : undefined,
      caseId: c.id,
    });
    documentRequestId = created.requestId;
  }

  const itemId = await repo.create("dueDiligenceItems", {
    caseId: c.id,
    companyId,
    clientId: c.clientId,
    workerId: c.assignedWorkerId,
    title: input.title,
    description: input.description,
    status: documentRequestId ? "requested" : "pending",
    requiredDocumentType: documentType,
    documentRequestId,
    documentId: null,
    priority: input.priority,
    createdAt: ts,
    updatedAt: ts,
  });

  if (c.status === "open") await repo.update("dueDiligenceCases", c.id, { status: "collecting", updatedAt: ts });

  await recordAuditLog({
    actorUserId: profile.uid, action: "case.item_added", entityType: "dueDiligenceItem",
    entityId: itemId, companyId, metadata: { caseId: c.id, requested: Boolean(documentRequestId) },
  });
  return { itemId, title: input.title };
}

export const caseStatusInput = z.object({
  caseId: id,
  status: z.enum(["collecting", "reviewing", "approved", "rejected", "closed"]),
  outcomeSummary: z.string().trim().max(4000).nullish(),
});

const CASE_TRANSITIONS: Record<string, string[]> = {
  open: ["collecting", "closed"],
  collecting: ["reviewing", "closed"],
  reviewing: ["collecting", "approved", "rejected"],
  approved: ["closed"],
  rejected: ["collecting", "closed"],
  closed: [],
};

export async function updateCaseStatus(profile: UserProfile, raw: unknown) {
  const input = caseStatusInput.parse(raw);
  const companyId = requireCompanyStaff(profile);
  const c = await loadCompanyCase(profile, input.caseId);

  if (!CASE_TRANSITIONS[c.status]?.includes(input.status)) {
    throw new ApiError(409, `A ${c.status} case cannot move to ${input.status}.`);
  }
  // Final decisions are company-admin only and must be justified.
  if (["approved", "rejected"].includes(input.status)) {
    if (profile.role !== "company_admin") throw new ApiError(403, "Only a company admin can decide a case.");
    if (!input.outcomeSummary) throw new ApiError(400, "An outcome summary is required for a final decision.");
  }
  if (input.status === "approved") {
    const items = await repo.list<DueDiligenceItemRecord>("dueDiligenceItems", [{ field: "caseId", op: "==", value: c.id }]);
    const unresolved = items.filter((i) => !["approved", "waived"].includes(i.status));
    if (items.length === 0 || unresolved.length > 0) {
      throw new ApiError(409, "Every item must be approved or waived before the case can be approved.");
    }
  }

  await repo.update("dueDiligenceCases", c.id, {
    status: input.status,
    outcomeSummary: input.outcomeSummary ?? c.outcomeSummary,
    updatedAt: now(),
  });
  await recordAuditLog({
    actorUserId: profile.uid, action: "case.status_changed", entityType: "dueDiligenceCase",
    entityId: c.id, companyId, metadata: { from: c.status, to: input.status },
  });
  return { title: c.title, status: input.status };
}

// ── Secure sharing ───────────────────────────────────────────────────────────

export const shareInput = z.object({
  documentId: id,
  userId: id,
  accessRole: z.enum(["viewer", "reviewer"]),
  revoke: z.boolean().optional(),
});

/** Users a document may be shared with: its company's workers and its client. */
export async function getShareTargets(doc: DocumentRecord) {
  const targets = new Map<string, string>();
  if (doc.companyId) {
    const workers = await repo.list<WorkerRecord>("workers", [{ field: "companyId", op: "==", value: doc.companyId }]);
    for (const w of workers) if (w.userId) targets.set(w.userId, `${w.displayName} (${w.title})`);
  }
  if (doc.clientId) {
    const client = await repo.get<ClientRecord>("clients", doc.clientId);
    if (client) targets.set(client.userId, `${client.displayName} (client)`);
  }
  targets.delete(doc.uploadedByUserId ?? "");
  return targets;
}

export async function shareDocument(profile: UserProfile, raw: unknown) {
  const input = shareInput.parse(raw);
  const doc = await loadManagedDocument(profile, input.documentId);
  const targets = await getShareTargets(doc);
  if (!targets.has(input.userId)) throw new ApiError(400, "That person cannot be given access to this document.");

  const accessId = `${doc.id}_${input.userId}`;
  const ts = now();
  const existing = await repo.get<DocumentAccessRecord>("documentAccess", accessId);
  if (existing?.accessRole === "owner") throw new ApiError(409, "Owner access cannot be changed.");

  await repo.set("documentAccess", accessId, {
    id: accessId,
    documentId: doc.id,
    userId: input.userId,
    companyId: doc.companyId ?? null,
    accessRole: input.accessRole,
    status: input.revoke ? "revoked" : "active",
    grantedByUserId: profile.uid,
    createdAt: existing?.createdAt ?? ts,
    updatedAt: ts,
  });
  if (!input.revoke && doc.visibility === "private") await repo.update("documents", doc.id, { visibility: "shared", updatedAt: ts });

  await recordAuditLog({
    actorUserId: profile.uid,
    action: input.revoke ? "document.access_revoked" : "document.access_granted",
    entityType: "document", entityId: doc.id, companyId: doc.companyId ?? null,
    metadata: { targetUserId: input.userId, accessRole: input.accessRole },
  });
  return { title: doc.title, target: targets.get(input.userId) ?? "user" };
}

// ── Signature routing ────────────────────────────────────────────────────────

export const signatureRequestInput = z.object({
  documentId: id,
  signerEmails: z.array(z.string().trim().toLowerCase().email().max(254)).min(1).max(10),
});

export async function requestSignatures(profile: UserProfile, raw: unknown) {
  const input = signatureRequestInput.parse(raw);
  const doc = await loadManagedDocument(profile, input.documentId);

  if (doc.status !== "approved") throw new ApiError(409, "Only an approved document can be sent for signature.");
  if (!doc.sha256) throw new ApiError(409, "This document has no file to sign.");
  const existing = await repo.list<DocumentSignatureRecord>("documentSignatures", [{ field: "documentId", op: "==", value: doc.id }]);
  if (existing.some((s) => ["pending", "sent", "viewed"].includes(s.status))) {
    throw new ApiError(409, "This document already has a signing in progress.");
  }
  if (new Set(input.signerEmails).size !== input.signerEmails.length) throw new ApiError(400, "Each signer can appear only once.");

  // Signers must already be platform users so signing is bound to a verified account.
  const resolved: { email: string; userId: string }[] = [];
  for (const email of input.signerEmails) {
    const [user] = await repo.list<{ id: string }>("users", [{ field: "email", op: "==", value: email }]);
    if (!user) throw new ApiError(400, `${email} does not have an account on the platform yet.`);
    resolved.push({ email, userId: user.id });
  }

  const ts = now();
  for (const [index, signer] of resolved.entries()) {
    await repo.create("documentSignatures", {
      documentId: doc.id,
      signerUserId: signer.userId,
      signerEmail: signer.email,
      signingOrder: index + 1,
      status: index === 0 ? "sent" : "pending",
      signedAt: null,
      // Snapshot: the signature is bound to exactly these bytes.
      documentSha256: doc.sha256,
      signatureMethod: null,
      createdAt: ts,
      updatedAt: ts,
    });
    const accessId = `${doc.id}_${signer.userId}`;
    const current = await repo.get<DocumentAccessRecord>("documentAccess", accessId);
    if (current?.accessRole !== "owner") {
      await repo.set("documentAccess", accessId, {
        id: accessId, documentId: doc.id, userId: signer.userId, companyId: doc.companyId ?? null,
        accessRole: "signer", status: "active", grantedByUserId: profile.uid, createdAt: ts, updatedAt: ts,
      });
    }
  }
  await repo.update("documents", doc.id, { visibility: "signature", updatedAt: ts });

  await recordAuditLog({
    actorUserId: profile.uid, action: "signature.requested", entityType: "document",
    entityId: doc.id, companyId: doc.companyId ?? null, metadata: { signers: resolved.length },
  });
  return { title: doc.title, signers: resolved.length };
}

export const signInput = z.object({
  signatureId: id,
  decision: z.enum(["sign", "decline"]),
  method: z.enum(["platform", "wallet"]).default("platform"),
  walletSignature: z.string().regex(/^0x[0-9a-fA-F]{130}$/).optional(),
});

/** The exact text a wallet signs. Always rebuilt server-side, never taken from the client. */
export function buildSignatureMessage(input: { title: string; sha256: string | null; signatureId: string; signerEmail: string }) {
  return [
    "JM-Qafri document signature",
    `Document: ${input.title}`,
    `SHA-256: ${input.sha256 ?? "unavailable"}`,
    `Signature ID: ${input.signatureId}`,
    `Signer: ${input.signerEmail}`,
  ].join("\n");
}

/** Loads a signature slot only if it is the caller's, awaiting them, and in order. */
async function loadSignableSlot(identity: Identity, profile: UserProfile, signatureId: string) {
  const sig = await repo.get<DocumentSignatureRecord>("documentSignatures", signatureId);

  if (
    !sig || !identity.emailVerified ||
    sig.signerEmail.toLowerCase() !== identity.email || (sig.signerUserId && sig.signerUserId !== profile.uid)
  ) {
    throw new ApiError(404, "Signature request not found.");
  }
  if (!["sent", "viewed"].includes(sig.status)) throw new ApiError(409, "This signature is not awaiting you.");

  const doc = await repo.get<DocumentRecord>("documents", sig.documentId);
  if (!doc) throw new ApiError(404, "Document not found.");

  // The file must be exactly what the requester sent for signature.
  if (sig.documentSha256 && doc.sha256 !== sig.documentSha256) {
    throw new ApiError(409, "The document changed after it was sent for signature. Ask for a new request.");
  }

  const siblings = await repo.list<DocumentSignatureRecord>("documentSignatures", [{ field: "documentId", op: "==", value: doc.id }]);
  if (siblings.some((s) => s.signingOrder < sig.signingOrder && s.status !== "signed")) {
    throw new ApiError(409, "An earlier signer has not signed yet.");
  }
  return { sig, doc, siblings };
}

export async function getSignatureChallenge(identity: Identity, profile: UserProfile, signatureId: string) {
  const { sig, doc } = await loadSignableSlot(identity, profile, signatureId);
  return {
    message: buildSignatureMessage({ title: doc.title, sha256: sig.documentSha256 ?? doc.sha256 ?? null, signatureId: sig.id, signerEmail: identity.email }),
    wallets: identity.wallets,
  };
}

/**
 * Signing is bound to the caller's verified Clerk email AND account id. With
 * method "wallet" the signature is an EIP-191 personal_sign over the document
 * hash, recovered server-side and required to match a wallet Clerk has verified
 * for this very account, so it can be re-verified independently of this app.
 */
export async function recordSignature(identity: Identity, profile: UserProfile, raw: unknown) {
  const input = signInput.parse(raw);
  const { sig, doc, siblings } = await loadSignableSlot(identity, profile, input.signatureId);
  const ts = now();

  if (input.decision === "decline") {
    await repo.update("documentSignatures", sig.id, { status: "declined", updatedAt: ts });
    for (const s of siblings.filter((x) => x.id !== sig.id && ["pending", "sent", "viewed"].includes(x.status))) {
      await repo.update("documentSignatures", s.id, { status: "expired", updatedAt: ts });
    }
    await repo.update("documents", doc.id, { status: "rejected", updatedAt: ts });
  } else {
    const evidence: Record<string, unknown> = { signatureMethod: "platform", documentSha256: sig.documentSha256 ?? doc.sha256 ?? null };

    if (input.method === "wallet") {
      if (!input.walletSignature) throw new ApiError(400, "A wallet signature is required.");
      if (identity.wallets.length === 0) throw new ApiError(400, "Link a wallet to your account before signing with it.");
      const message = buildSignatureMessage({ title: doc.title, sha256: sig.documentSha256 ?? doc.sha256 ?? null, signatureId: sig.id, signerEmail: identity.email });

      let recovered: string;
      try {
        recovered = (await recoverMessageAddress({ message, signature: input.walletSignature as Hex })).toLowerCase();
      } catch {
        throw new ApiError(400, "That wallet signature is not valid.");
      }
      if (!identity.wallets.includes(recovered)) {
        throw new ApiError(403, "That signature was not made by a wallet verified on your account.");
      }
      Object.assign(evidence, {
        signatureMethod: "wallet", walletAddress: recovered, walletSignature: input.walletSignature, signedMessage: message,
      });
    }

    await repo.update("documentSignatures", sig.id, { status: "signed", signerUserId: profile.uid, signedAt: ts, updatedAt: ts, ...evidence });
    const next = siblings.filter((s) => s.signingOrder > sig.signingOrder).sort((a, b) => a.signingOrder - b.signingOrder)[0];
    if (next) await repo.update("documentSignatures", next.id, { status: "sent", updatedAt: ts });
    else await repo.update("documents", doc.id, { status: "signed", updatedAt: ts });
  }

  await recordAuditLog({
    actorUserId: profile.uid,
    action: input.decision === "sign" ? "signature.signed" : "signature.declined",
    entityType: "document", entityId: doc.id, companyId: doc.companyId ?? null,
    metadata: { signatureId: sig.id, signingOrder: sig.signingOrder, method: input.decision === "sign" ? input.method : null },
  });
  return { title: doc.title, decision: input.decision };
}

// ── Waiving checklist items ──────────────────────────────────────────────────

export const waiveInput = z.object({ itemId: id, reason: text(2000) });

export async function waiveItem(profile: UserProfile, raw: unknown) {
  const input = waiveInput.parse(raw);
  const companyId = requireCompanyStaff(profile);
  if (profile.role !== "company_admin") throw new ApiError(403, "Only a company admin can waive an item.");

  const item = await repo.get<DueDiligenceItemRecord>("dueDiligenceItems", input.itemId);
  if (!item || item.companyId !== companyId) throw new ApiError(404, "Item not found.");
  if (["approved", "waived"].includes(item.status)) throw new ApiError(409, `This item is already ${item.status}.`);

  const parent = await repo.get<DueDiligenceCaseRecord>("dueDiligenceCases", item.caseId);
  if (!parent || !OPEN_CASE_STATES.includes(parent.status)) throw new ApiError(409, "That case is no longer open.");

  const ts = now();
  await repo.update("dueDiligenceItems", item.id, { status: "waived", updatedAt: ts });
  // An outstanding request for a waived item is no longer needed.
  if (item.documentRequestId) {
    const req = await repo.get<DocumentRequestRecord>("documentRequests", item.documentRequestId);
    if (req && ["open", "rejected"].includes(req.status)) {
      await repo.update("documentRequests", req.id, { status: "cancelled", reviewNotes: `Waived: ${input.reason}`, updatedAt: ts });
    }
  }
  await recordAuditLog({
    actorUserId: profile.uid, action: "case.item_waived", entityType: "dueDiligenceItem",
    entityId: item.id, companyId, metadata: { caseId: item.caseId, reason: input.reason },
  });
  return { title: item.title };
}

// ── Dialog option lists (always derived from the caller's scoped bundle) ─────

export const WORKFLOW_OPTION_KINDS = ["review", "case", "caseItem", "caseStatus", "signature", "share", "sign", "waive", "download"] as const;
export type WorkflowOptionKind = (typeof WORKFLOW_OPTION_KINDS)[number];

export async function getWorkflowOptions(identity: Identity, profile: UserProfile, kind: WorkflowOptionKind) {
  const { getWorkspaceBundle } = await import("./workspace");
  const bundle = await getWorkspaceBundle(profile);
  const docLabel = (d: DocumentRecord) => `${d.title} (${d.status.replace(/_/g, " ")})`;

  switch (kind) {
    case "review":
      requireStaff(profile);
      return {
        documents: bundle.documents
          .filter((d) => ["uploaded", "in_review"].includes(d.status) && d.uploadedByUserId !== profile.uid)
          .map((d) => ({ value: d.id, label: docLabel(d) })),
      };

    case "case":
      requireCompanyStaff(profile);
      return {
        clients: [{ value: "", label: "No specific client" }, ...bundle.clients.map((c) => ({ value: c.userId, label: `${c.displayName} (${c.email})` }))],
        workers:
          profile.role === "company_admin"
            ? [{ value: "", label: "Unassigned" }, ...bundle.workers.map((w) => ({ value: w.id, label: `${w.displayName} (${w.title})` }))]
            : [{ value: "", label: "Assigned to me" }],
      };

    case "caseItem":
    case "caseStatus": {
      requireCompanyStaff(profile);
      const states = kind === "caseItem" ? OPEN_CASE_STATES : [...OPEN_CASE_STATES, "approved", "rejected"];
      return {
        cases: bundle.dueDiligenceCases
          .filter((c) => states.includes(c.status))
          .map((c) => ({ value: c.id, label: `${c.title} (${c.status})` })),
      };
    }

    case "signature": {
      requireStaff(profile);
      const active = new Set(
        bundle.documentSignatures.filter((s) => ["pending", "sent", "viewed"].includes(s.status)).map((s) => s.documentId)
      );
      return {
        documents: bundle.documents
          .filter((d) => d.status === "approved" && !active.has(d.id))
          .map((d) => ({ value: d.id, label: d.title })),
      };
    }

    case "share": {
      requireStaff(profile);
      const pairs: { value: string; label: string }[] = [];
      for (const doc of bundle.documents.filter((d) => d.visibility !== "signature")) {
        for (const [userId, label] of await getShareTargets(doc)) {
          pairs.push({ value: `${doc.id}::${userId}`, label: `${doc.title} → ${label}` });
        }
      }
      return { grants: pairs };
    }

    case "waive": {
      requireCompanyStaff(profile);
      const open = new Set(bundle.dueDiligenceCases.filter((c) => OPEN_CASE_STATES.includes(c.status)).map((c) => c.id));
      return {
        items: bundle.dueDiligenceItems
          .filter((i) => open.has(i.caseId) && !["approved", "waived"].includes(i.status))
          .map((i) => ({ value: i.id, label: `${i.title} (${bundle.dueDiligenceCases.find((c) => c.id === i.caseId)?.title ?? "case"})` })),
      };
    }

    case "download":
      return { documents: bundle.documents.filter((d) => d.storagePath).map((d) => ({ value: d.id, label: docLabel(d) })) };

    case "sign": {
      const titles = new Map(bundle.documents.map((d) => [d.id, d.title]));
      return {
        signatures: bundle.documentSignatures
          .filter(
            (s) =>
              ["sent", "viewed"].includes(s.status) &&
              s.signerEmail.toLowerCase() === identity.email &&
              (!s.signerUserId || s.signerUserId === profile.uid)
          )
          .map((s) => ({ value: s.id, label: `${titles.get(s.documentId) ?? "Document"} (signer ${s.signingOrder})` })),
      };
    }
  }
}
