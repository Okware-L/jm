import "server-only";

import { repo, type Filter } from "../repo";
import { canAccessDocument } from "../../domain-access";
import type { UserProfile } from "../../auth";
import type {
  AuditLogRecord, ClientRecord, CompanyMembershipRecord, CompanyRecord, DocumentAccessRecord,
  DocumentRecord, DocumentRequestRecord, DocumentReviewRecord, DocumentSignatureRecord,
  DueDiligenceCaseRecord, DueDiligenceItemRecord, DueDiligenceTaskRecord, FirestoreBundle,
  FundingRecipientRecord, WorkerRecord,
} from "../../platform";

const eq = (field: string, value: unknown): Filter[] => [{ field, op: "==", value }];
const uniqueById = <T extends { id: string }>(items: T[]) => [...new Map(items.map((i) => [i.id, i])).values()];

const empty = (): FirestoreBundle => ({
  companies: [], companyMemberships: [], workers: [], clients: [], fundingRecipients: [],
  documents: [], documentRequests: [], dueDiligenceTasks: [], dueDiligenceCases: [],
  dueDiligenceItems: [], documentReviews: [], documentAccess: [], documentSignatures: [], auditLogs: [],
});

/** Reviews/signatures belong to documents; keep only those the caller can see. */
async function attachDocumentChildren(bundle: FirestoreBundle) {
  const ids = new Set(bundle.documents.map((d) => d.id));
  if (ids.size === 0) return;
  const [reviews, signatures] = await Promise.all([
    repo.list<DocumentReviewRecord>("documentReviews"),
    repo.list<DocumentSignatureRecord>("documentSignatures"),
  ]);
  bundle.documentReviews = reviews.filter((r) => ids.has(r.documentId));
  bundle.documentSignatures = signatures.filter((s) => ids.has(s.documentId));
}

async function loadVisibleDocuments(
  profile: UserProfile,
  candidates: DocumentRecord[],
  access: DocumentAccessRecord[],
  scope: { workers: WorkerRecord[]; clients: ClientRecord[] } = { workers: [], clients: [] }
) {
  const explicitIds = access.filter((a) => a.userId === profile.uid && a.status === "active").map((a) => a.documentId);
  const explicit = await Promise.all(explicitIds.map((id) => repo.get<DocumentRecord>("documents", id)));
  const pool = uniqueById([...candidates, ...explicit.filter((d): d is DocumentRecord => Boolean(d))]);
  const probe = { companies: [], companyMemberships: [], workers: scope.workers, clients: scope.clients, documentAccess: access };
  return pool.filter((doc) => canAccessDocument(profile, doc, probe));
}

/**
 * Returns ONLY the records the caller is entitled to see. Scoping happens here
 * on the server; the browser never receives other tenants' data.
 */
export async function getWorkspaceBundle(profile: UserProfile): Promise<FirestoreBundle> {
  const bundle = empty();

  switch (profile.role) {
    case "superadmin": {
      const [companies, companyMemberships, workers, clients, fundingRecipients, documents, documentRequests,
        dueDiligenceTasks, dueDiligenceCases, dueDiligenceItems, documentReviews, documentAccess,
        documentSignatures, auditLogs] = await Promise.all([
        repo.list<CompanyRecord>("companies"), repo.list<CompanyMembershipRecord>("companyMemberships"),
        repo.list<WorkerRecord>("workers"), repo.list<ClientRecord>("clients"),
        repo.list<FundingRecipientRecord>("fundingRecipients"), repo.list<DocumentRecord>("documents"),
        repo.list<DocumentRequestRecord>("documentRequests"), repo.list<DueDiligenceTaskRecord>("dueDiligenceTasks"),
        repo.list<DueDiligenceCaseRecord>("dueDiligenceCases"), repo.list<DueDiligenceItemRecord>("dueDiligenceItems"),
        repo.list<DocumentReviewRecord>("documentReviews"), repo.list<DocumentAccessRecord>("documentAccess"),
        repo.list<DocumentSignatureRecord>("documentSignatures"), repo.list<AuditLogRecord>("auditLogs"),
      ]);
      return { companies, companyMemberships, workers, clients, fundingRecipients, documents, documentRequests,
        dueDiligenceTasks, dueDiligenceCases, dueDiligenceItems, documentReviews, documentAccess,
        documentSignatures, auditLogs };
    }

    case "company_admin":
    case "worker": {
      const companyId = profile.companyId;
      if (!companyId) return bundle;
      const isAdmin = profile.role === "company_admin";

      const [company, memberships, workers, clients, requests, tasks, cases, items, companyAccess, myAccess, companyDocs, audit] =
        await Promise.all([
          repo.get<CompanyRecord>("companies", companyId),
          repo.list<CompanyMembershipRecord>("companyMemberships", eq("companyId", companyId)),
          repo.list<WorkerRecord>("workers", eq("companyId", companyId)),
          repo.list<ClientRecord>("clients", eq("companyId", companyId)),
          repo.list<DocumentRequestRecord>("documentRequests", eq("companyId", companyId)),
          repo.list<DueDiligenceTaskRecord>("dueDiligenceTasks", eq("companyId", companyId)),
          repo.list<DueDiligenceCaseRecord>("dueDiligenceCases", eq("companyId", companyId)),
          repo.list<DueDiligenceItemRecord>("dueDiligenceItems", eq("companyId", companyId)),
          repo.list<DocumentAccessRecord>("documentAccess", eq("companyId", companyId)),
          repo.list<DocumentAccessRecord>("documentAccess", eq("userId", profile.uid)),
          repo.list<DocumentRecord>("documents", eq("companyId", companyId)),
          isAdmin ? repo.list<AuditLogRecord>("auditLogs", eq("companyId", companyId)) : Promise.resolve([]),
        ]);

      // The company must be the caller's own. A stale companyId in a profile never widens scope.
      if (!company) return bundle;

      const me = workers.find((w) => w.userId === profile.uid || w.id === profile.entityId);
      bundle.companies = [company];
      bundle.companyMemberships = isAdmin ? memberships : memberships.filter((m) => m.userId === profile.uid);
      bundle.workers = workers;
      const visibleClients = isAdmin
        ? clients
        : clients.filter((c) => c.assignedWorkerId === me?.id || me?.assignedClientIds?.includes(c.userId));
      bundle.clients = visibleClients;
      bundle.documentRequests = requests;
      bundle.dueDiligenceTasks = tasks;
      bundle.dueDiligenceCases = cases;
      bundle.dueDiligenceItems = items;
      bundle.documentAccess = uniqueById([...companyAccess, ...myAccess]);
      bundle.documents = await loadVisibleDocuments(profile, companyDocs, bundle.documentAccess, { workers, clients });
      bundle.auditLogs = audit;
      await attachDocumentChildren(bundle);
      return bundle;
    }

    case "client": {
      const [client, requestsA, requestsB, cases, items, myAccess, docs] = await Promise.all([
        repo.get<ClientRecord>("clients", profile.uid),
        repo.list<DocumentRequestRecord>("documentRequests", eq("requestedFromId", profile.uid)),
        repo.list<DocumentRequestRecord>("documentRequests", eq("clientId", profile.uid)),
        repo.list<DueDiligenceCaseRecord>("dueDiligenceCases", eq("clientId", profile.uid)),
        repo.list<DueDiligenceItemRecord>("dueDiligenceItems", eq("clientId", profile.uid)),
        repo.list<DocumentAccessRecord>("documentAccess", eq("userId", profile.uid)),
        repo.list<DocumentRecord>("documents", eq("clientId", profile.uid)),
      ]);
      if (!client) return bundle;

      const [company, worker] = await Promise.all([
        client.companyId ? repo.get<CompanyRecord>("companies", client.companyId) : null,
        client.assignedWorkerId ? repo.get<WorkerRecord>("workers", client.assignedWorkerId) : null,
      ]);

      bundle.clients = [client];
      bundle.companies = company ? [company] : [];
      // Minimised: the client only needs the assigned worker's display identity.
      bundle.workers = worker ? [{ ...worker, email: "", userId: null, assignedClientIds: [] }] : [];
      bundle.documentRequests = uniqueById([...requestsA, ...requestsB]);
      bundle.dueDiligenceCases = cases;
      bundle.dueDiligenceItems = items;
      bundle.documentAccess = myAccess;
      bundle.documents = await loadVisibleDocuments(profile, docs, myAccess);
      await attachDocumentChildren(bundle);
      return bundle;
    }

    case "funding_recipient": {
      const [recipient, requests, myAccess, docs] = await Promise.all([
        repo.get<FundingRecipientRecord>("fundingRecipients", profile.uid),
        repo.list<DocumentRequestRecord>("documentRequests", eq("requestedFromId", profile.uid)),
        repo.list<DocumentAccessRecord>("documentAccess", eq("userId", profile.uid)),
        repo.list<DocumentRecord>("documents", eq("ownerId", profile.uid)),
      ]);
      if (!recipient) return bundle;

      bundle.fundingRecipients = [recipient];
      bundle.documentRequests = requests;
      bundle.documentAccess = myAccess;
      bundle.documents = await loadVisibleDocuments(profile, docs.filter((d) => d.ownerType === "funding"), myAccess);
      await attachDocumentChildren(bundle);
      return bundle;
    }

    default:
      return bundle;
  }
}
