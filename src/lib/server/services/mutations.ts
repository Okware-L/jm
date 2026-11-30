import "server-only";

import { z } from "zod";
import { ApiError } from "../api";
import { repo } from "../repo";
import { recordAuditLog } from "./audit";
import { verifyUpload } from "./files";
import { assertWorkerAssignment } from "../../domain-access";
import type { UserProfile, UserRole } from "../../auth";
import type {
  ClientRecord, CompanyRecord, DocumentRecord, DocumentRequestRecord, DueDiligenceCaseRecord, WorkerRecord,
} from "../../platform";

const id = z.string().trim().min(1).max(128);
const text = (max: number) => z.string().trim().min(1).max(max);

export const documentInput = z.object({
  title: text(200),
  status: z.enum(["draft", "uploaded", "in_review"]),
  requestId: id.nullish(),
  /** Set after the browser has uploaded to the signed URL from /api/files/upload-url. */
  storagePath: z.string().trim().max(400).nullish(),
  fileName: z.string().trim().max(200).nullish(),
});

export const workerInput = z.object({
  displayName: text(120),
  email: z.string().trim().toLowerCase().email().max(254),
  title: text(120),
  anonymityEnabled: z.boolean().optional(),
});

export const assignInput = z.object({ clientIdentifier: text(254), workerIdentifier: text(254) });

export const DOCUMENT_TYPES = [
  "company_business", "kyc_kyb", "due_diligence_report", "funding_application",
  "service_agreement", "nda", "contract", "other",
] as const;

export const requestInput = z.object({
  caseId: id.nullish(),
  title: text(200),
  description: text(4000),
  documentType: z.enum(DOCUMENT_TYPES),
  requestedFrom: z.string().regex(/^(company|client)::[\w-]+$/),
  priority: z.enum(["low", "medium", "high", "critical"]),
  assignedReviewerUserId: id.nullish().or(z.literal("")),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullish().or(z.literal("")),
});

function requireRole(profile: UserProfile, allowed: NonNullable<UserRole>[]) {
  if (!profile.role || !allowed.includes(profile.role)) {
    throw new ApiError(403, "You do not have permission to do this.");
  }
}

function requireCompany(profile: UserProfile): string {
  if (!profile.companyId) throw new ApiError(403, "This workspace has no company scope.");
  return profile.companyId;
}

export function documentOwner(profile: UserProfile) {
  switch (profile.role) {
    case "company_admin":
    case "worker": {
      const companyId = requireCompany(profile);
      return { ownerType: "company" as const, ownerId: companyId, companyId, clientId: null as string | null };
    }
    case "client":
      return { ownerType: "client" as const, ownerId: profile.uid, companyId: null, clientId: profile.uid };
    case "funding_recipient":
      return { ownerType: "funding" as const, ownerId: profile.uid, companyId: null, clientId: null };
    default:
      throw new ApiError(403, "This account cannot own documents.");
  }
}

export async function createDocument(profile: UserProfile, raw: unknown) {
  const input = documentInput.parse(raw);
  const owner = documentOwner(profile);
  const now = new Date().toISOString();

  let request: DocumentRequestRecord | null = null;
  if (input.requestId) {
    request = await repo.get<DocumentRequestRecord>("documentRequests", input.requestId);
    const belongs =
      request &&
      ((owner.ownerType === "company" && request.requestedFromType === "company" && request.requestedFromId === owner.ownerId) ||
        (owner.ownerType === "client" && request.requestedFromType === "client" && request.requestedFromId === profile.uid) ||
        (owner.ownerType === "funding" && request.requestedFromType === "funding_recipient" && request.requestedFromId === profile.uid));
    if (!request || !belongs || !["open", "rejected"].includes(request.status)) {
      throw new ApiError(400, "That request is not open for this workspace.");
    }
  }

  // Anything beyond a draft must have a real file behind it.
  if (!input.storagePath && input.status !== "draft") {
    throw new ApiError(400, "Attach a file to submit this document, or save it as a draft.");
  }
  const file = input.storagePath ? await verifyUpload(profile, input.storagePath) : null;

  const documentType =
    profile.role === "funding_recipient" ? "funding_supporting_document"
    : owner.ownerType === "client" ? "client_supporting_document"
    : "company_business_document";

  const documentId = await repo.create("documents", {
    title: input.title,
    documentType,
    storagePath: input.storagePath ?? null,
    fileName: input.fileName ?? null,
    contentType: file?.contentType ?? null,
    sizeBytes: file?.sizeBytes ?? null,
    sha256: file?.sha256 ?? null,
    uploadedByUserId: profile.uid,
    ownerType: owner.ownerType,
    ownerId: owner.ownerId,
    requestId: input.requestId ?? null,
    // A document that fulfils a company's request is scoped to that company so its reviewers can see it.
    companyId: owner.companyId ?? request?.companyId ?? null,
    clientId: owner.clientId,
    workerId: profile.role === "worker" ? profile.entityId ?? null : request?.workerId ?? null,
    visibility: owner.ownerType === "company" ? "company" : request ? "shared" : "private",
    version: 1,
    linkedEntityType: input.requestId ? "request" : null,
    linkedEntityId: input.requestId ?? null,
    status: input.status,
    createdAt: now,
    updatedAt: now,
  });

  await repo.set("documentAccess", `${documentId}_${profile.uid}`, {
    id: `${documentId}_${profile.uid}`,
    documentId,
    userId: profile.uid,
    companyId: owner.companyId,
    accessRole: "owner",
    status: "active",
    grantedByUserId: profile.uid,
    createdAt: now,
    updatedAt: now,
  });

  if (request) {
    const grantees = new Set(
      [request.assignedReviewerUserId, request.requestedByUserId].filter((v): v is string => Boolean(v) && v !== profile.uid)
    );
    for (const userId of grantees) {
      await repo.set("documentAccess", `${documentId}_${userId}`, {
        id: `${documentId}_${userId}`,
        documentId,
        userId,
        companyId: request.companyId,
        accessRole: userId === request.assignedReviewerUserId ? "reviewer" : "viewer",
        status: "active",
        grantedByUserId: profile.uid,
        createdAt: now,
        updatedAt: now,
      });
    }
    // Keep the diligence checklist in step: the uploaded file now backs the linked item.
    const linkedItems = await repo.list<{ id: string }>("dueDiligenceItems", [
      { field: "documentRequestId", op: "==", value: request.id },
    ]);
    for (const item of linkedItems) {
      await repo.update("dueDiligenceItems", item.id, { documentId, status: "uploaded", updatedAt: now });
    }
    await repo.update("documentRequests", request.id, {
      status: "submitted",
      fulfilledByDocumentId: documentId,
      updatedAt: now,
    });
  }

  await recordAuditLog({
    actorUserId: profile.uid,
    action: "document.created",
    entityType: "document",
    entityId: documentId,
    companyId: owner.companyId,
    metadata: { ownerType: owner.ownerType, ownerId: owner.ownerId, documentType },
  });

  return { documentId, title: input.title };
}

export async function createWorker(profile: UserProfile, raw: unknown) {
  requireRole(profile, ["company_admin"]);
  const input = workerInput.parse(raw);
  const companyId = requireCompany(profile);
  if (!profile.clerkOrganizationId) {
    throw new ApiError(400, "This company workspace does not have an active organization yet.");
  }

  const company = await repo.get<CompanyRecord>("companies", companyId);
  if (!company) throw new ApiError(404, "Company record not found for this workspace.");

  const existing = await repo.list<WorkerRecord>("workers", [
    { field: "companyId", op: "==", value: companyId },
    { field: "email", op: "==", value: input.email },
  ]);
  if (existing.length > 0) throw new ApiError(409, "A worker with that email already exists.");

  const now = new Date().toISOString();
  const workerId = await repo.create("workers", {
    membershipId: null,
    userId: null,
    companyId,
    clerkOrganizationId: profile.clerkOrganizationId,
    displayName: input.displayName,
    email: input.email,
    title: input.title,
    assignedClientIds: [],
    anonymityEnabled: Boolean(input.anonymityEnabled),
    inviteStatus: "pending",
    status: "pending",
    createdAt: now,
    updatedAt: now,
  });

  const membershipId = `${companyId}_${workerId}`;
  await repo.set("companyMemberships", membershipId, {
    id: membershipId,
    companyId,
    userId: null,
    inviteEmail: input.email,
    clerkOrganizationId: profile.clerkOrganizationId,
    orgRole: "org:worker",
    invitedByUserId: profile.uid,
    claimedAt: null,
    role: "worker",
    status: "pending",
    createdAt: now,
    updatedAt: now,
  });
  await repo.update("workers", workerId, { membershipId });
  await repo.increment("companies", companyId, "workerCount", 1);

  await recordAuditLog({
    actorUserId: profile.uid,
    action: "worker.provisioned",
    entityType: "worker",
    entityId: workerId,
    companyId,
    metadata: { email: input.email, title: input.title },
  });

  return { workerId, displayName: input.displayName };
}

export async function assignClient(profile: UserProfile, raw: unknown) {
  requireRole(profile, ["company_admin"]);
  const input = assignInput.parse(raw);
  const companyId = requireCompany(profile);

  const needle = input.clientIdentifier.toLowerCase();
  const client =
    (await repo.get<ClientRecord>("clients", input.clientIdentifier)) ||
    (await repo.list<ClientRecord>("clients", [{ field: "email", op: "==", value: needle }]))[0] ||
    null;
  if (!client) throw new ApiError(404, "No client matched that identifier.");

  const worker =
    (await repo.get<WorkerRecord>("workers", input.workerIdentifier)) ||
    (await repo.list<WorkerRecord>("workers", [
      { field: "companyId", op: "==", value: companyId },
      { field: "email", op: "==", value: input.workerIdentifier.toLowerCase() },
    ]))[0] ||
    null;
  if (!worker || worker.companyId !== companyId) {
    throw new ApiError(404, "No worker matched that identifier inside this company.");
  }
  if (client.companyId && client.companyId !== companyId) {
    throw new ApiError(403, "That client belongs to another company.");
  }

  try {
    assertWorkerAssignment(
      { companies: [], companyMemberships: [], workers: [worker], clients: [client], documentAccess: [] },
      worker.id,
      client.userId
    );
  } catch (error) {
    throw new ApiError(400, error instanceof Error ? error.message : "Invalid assignment.");
  }

  const now = new Date().toISOString();
  const previousWorkerId = client.assignedWorkerId;
  const newToCompany = client.companyId !== companyId;

  await repo.update("clients", client.userId, {
    companyId,
    assignedWorkerId: worker.id,
    status: "active",
    updatedAt: now,
  });
  await repo.arrayUnion("workers", worker.id, "assignedClientIds", client.userId);

  if (previousWorkerId && previousWorkerId !== worker.id) {
    const previous = await repo.get<WorkerRecord>("workers", previousWorkerId);
    if (previous && previous.companyId === companyId) {
      await repo.update("workers", previous.id, {
        assignedClientIds: previous.assignedClientIds.filter((item) => item !== client.userId),
        updatedAt: now,
      });
    }
  }
  if (newToCompany) await repo.increment("companies", companyId, "clientCount", 1);
  await repo.update("companies", companyId, { updatedAt: now });

  await recordAuditLog({
    actorUserId: profile.uid,
    action: "client.assigned",
    entityType: "client",
    entityId: client.userId,
    companyId,
    metadata: { workerId: worker.id, workerName: worker.displayName },
  });

  return { clientName: client.displayName, workerName: worker.displayName };
}

export async function createRequest(profile: UserProfile, raw: unknown) {
  requireRole(profile, ["company_admin", "worker"]);
  const input = requestInput.parse(raw);
  const companyId = requireCompany(profile);

  const [requestedFromType, requestedFromId] = input.requestedFrom.split("::") as ["company" | "client", string];

  if (requestedFromType === "company") {
    if (requestedFromId !== companyId) throw new ApiError(403, "Requests may only target your own company.");
  } else {
    const client = await repo.get<ClientRecord>("clients", requestedFromId);
    if (!client || client.companyId !== companyId) {
      throw new ApiError(403, "That client is not in your company scope.");
    }
  }

  // Workers can only assign themselves; admins may choose a reviewer from their own company.
  let reviewer: string | null = null;
  if (profile.role === "worker") {
    reviewer = profile.uid;
  } else if (input.assignedReviewerUserId) {
    const workers = await repo.list<WorkerRecord>("workers", [{ field: "companyId", op: "==", value: companyId }]);
    const match = workers.find((w) => w.userId === input.assignedReviewerUserId || w.id === input.assignedReviewerUserId);
    if (!match) throw new ApiError(400, "That reviewer is not in your company.");
    reviewer = match.userId || match.id;
  }

  let caseType = "general";
  if (input.caseId) {
    const diligenceCase = await repo.get<DueDiligenceCaseRecord>("dueDiligenceCases", input.caseId);
    if (!diligenceCase || diligenceCase.companyId !== companyId) {
      throw new ApiError(403, "That case is not in your company scope.");
    }
    caseType = diligenceCase.caseType;
  }

  const now = new Date().toISOString();
  const requestId = await repo.create("documentRequests", {
    documentType: input.documentType,
    title: input.title,
    description: input.description,
    requestedFromType,
    requestedFromId,
    companyId,
    clientId: requestedFromType === "client" ? requestedFromId : null,
    workerId: profile.role === "worker" ? profile.entityId ?? null : null,
    caseType,
    caseId: input.caseId ?? null,
    requestedByUserId: profile.uid,
    assignedReviewerUserId: reviewer,
    priority: input.priority,
    status: "open",
    dueAt: input.dueDate ? new Date(`${input.dueDate}T00:00:00Z`).toISOString() : null,
    fulfilledByDocumentId: null,
    reviewNotes: "",
    createdAt: now,
    updatedAt: now,
  });

  await recordAuditLog({
    actorUserId: profile.uid,
    action: "document_request.created",
    entityType: "documentRequest",
    entityId: requestId,
    companyId,
    metadata: { requestedFromType, requestedFromId, documentType: input.documentType },
  });

  return { requestId, title: input.title };
}

/** Option lists for action dialogs, scoped to the caller. */
export async function getDialogOptions(profile: UserProfile, kind: string) {
  if (kind === "document") {
    const owner = documentOwner(profile);
    const requests = await repo.list<DocumentRequestRecord>("documentRequests", [
      { field: "requestedFromId", op: "==", value: owner.ownerId },
    ]);
    const typeFor = owner.ownerType === "funding" ? "funding_recipient" : owner.ownerType;
    return {
      requests: requests
        .filter((r) => r.requestedFromType === typeFor && ["open", "rejected"].includes(r.status))
        .map((r) => ({ value: r.id, label: `${r.title} (${r.status})` })),
    };
  }

  requireRole(profile, ["company_admin", "worker"]);
  const companyId = requireCompany(profile);
  const workers = await repo.list<WorkerRecord>("workers", [{ field: "companyId", op: "==", value: companyId }]);

  if (kind === "assignment") {
    requireRole(profile, ["company_admin"]);
    // Own clients plus the unassigned pool (name/email only, company admins only).
    const [own, unassigned] = await Promise.all([
      repo.list<ClientRecord>("clients", [{ field: "companyId", op: "==", value: companyId }]),
      repo.list<ClientRecord>("clients", [{ field: "companyId", op: "==", value: null }]),
    ]);
    const clients = [...own, ...unassigned];
    return {
      clients: clients.map((c) => ({ value: c.userId, label: `${c.displayName} (${c.email})` })),
      workers: workers.map((w) => ({ value: w.id, label: `${w.displayName} (${w.title})` })),
    };
  }

  if (kind === "request") {
    const clients = await repo.list<ClientRecord>("clients", [{ field: "companyId", op: "==", value: companyId }]);
    return {
      targets: [
        { label: "Company Document Library", value: `company::${companyId}` },
        ...clients.map((c) => ({ label: `${c.displayName} (${c.email})`, value: `client::${c.userId}` })),
      ],
      reviewers:
        profile.role === "company_admin"
          ? [
              { label: "No reviewer assigned yet", value: "" },
              ...workers.map((w) => ({
                label: `${w.displayName} (${w.title}${w.userId ? "" : ", pending invite"})`,
                value: w.userId || w.id,
              })),
            ]
          : [{ label: "Assigned to me", value: profile.uid }],
    };
  }

  throw new ApiError(400, "Unknown option set.");
}

export type { DocumentRecord };

/**
 * Fills in the optional details skipped at sign-up. Each role may only change
 * its own record: a client their own, a funding recipient their own, a company
 * admin their own company. Only non-empty values are written.
 */
export async function completeProfile(profile: UserProfile, raw: unknown) {
  const { profileDetails } = await import("./registration");
  const now = new Date().toISOString();

  let collection: string;
  let id: string;
  let schema;
  if (profile.role === "client") { collection = "clients"; id = profile.uid; schema = profileDetails.client; }
  else if (profile.role === "funding_recipient") { collection = "fundingRecipients"; id = profile.uid; schema = profileDetails.funding; }
  else if (profile.role === "company_admin") { collection = "companies"; id = requireCompany(profile); schema = profileDetails.company; }
  else throw new ApiError(403, "This account has no profile details to complete.");

  const parsed = schema.parse(raw) as Record<string, string>;
  const patch = Object.fromEntries(Object.entries(parsed).filter(([, v]) => typeof v === "string" && v.trim() !== ""));
  if (Object.keys(patch).length === 0) throw new ApiError(400, "Enter at least one detail to save.");

  await repo.update(collection, id, { ...patch, updatedAt: now });
  await recordAuditLog({
    actorUserId: profile.uid, action: "profile.updated", entityType: collection.replace(/s$/, ""),
    entityId: id, companyId: profile.companyId ?? null, metadata: { fields: Object.keys(patch).join(",") },
  });
  return { updated: Object.keys(patch).length };
}
