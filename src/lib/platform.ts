// Shared platform record types and constants (safe for client and server).
// All dates cross the API boundary as ISO-8601 strings.
type Timestamp = string;


export const INDUSTRY_OPTIONS = [
  "Agriculture",
  "Healthcare",
  "Technology",
  "Finance",
  "Construction",
  "Education",
  "Manufacturing",
  "Retail",
  "Transportation",
  "Energy",
  "Hospitality",
  "Creative",
  "Other",
] as const;

export interface CompanyRegistrationInput {
  uid: string;
  email: string;
  displayName: string;
  clerkOrganizationId: string;
  companyName: string;
  registrationNumber: string;
  industry: string;
  description: string;
  employees: string;
  founded: string;
  phone: string;
  website: string;
  address: string;
  city: string;
  country: string;
  fundingNeeds: string;
  fundingAmount: string;
}

export interface ClientRegistrationInput {
  uid: string;
  email: string;
  displayName: string;
  firstName: string;
  lastName: string;
  phone: string;
  city: string;
  country: string;
  serviceNeeds: string[];
  description: string;
}

export interface FundingRegistrationInput {
  uid: string;
  email: string;
  displayName: string;
  firstName: string;
  lastName: string;
  phone: string;
  city: string;
  country: string;
  idType: string;
  idNumber: string;
  investmentBackground: string;
  yieldPreference: string;
  fundingSectors: string[];
  initialStakeAmount: string;
  sourceOfFunds: string;
}

export interface CompanyRecord {
  id: string;
  clerkOrganizationId: string | null;
  name: string;
  registrationNumber: string;
  industry: string;
  description: string;
  employees: string;
  founded: string;
  email: string;
  phone: string;
  website: string;
  address: string;
  city: string;
  country: string;
  fundingNeeds: string;
  fundingAmount: string;
  status: "active" | "inactive" | "archived";
  companyAdminId: string | null;
  workerCount: number;
  clientCount: number;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface CompanyMembershipRecord {
  id: string;
  companyId: string;
  userId: string | null;
  inviteEmail: string | null;
  clerkOrganizationId: string | null;
  orgRole: "org:admin" | "org:worker";
  invitedByUserId?: string | null;
  claimedAt?: Timestamp | null;
  role: "company_admin" | "worker";
  status: "active" | "inactive" | "pending";
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface WorkerRecord {
  id: string;
  membershipId?: string | null;
  userId: string | null;
  companyId: string;
  clerkOrganizationId: string | null;
  displayName: string;
  email: string;
  title: string;
  assignedClientIds: string[];
  anonymityEnabled: boolean;
  inviteStatus: "pending" | "accepted";
  status: "active" | "inactive" | "pending";
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ClientRecord {
  userId: string;
  firstName: string;
  lastName: string;
  displayName: string;
  email: string;
  phone: string;
  city: string;
  country: string;
  serviceNeeds: string[];
  description: string;
  companyId: string | null;
  assignedWorkerId: string | null;
  status: "active" | "inactive" | "pending";
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface FundingRecipientRecord {
  userId: string;
  firstName: string;
  lastName: string;
  displayName: string;
  email: string;
  phone: string;
  city: string;
  country: string;
  idType: string;
  idNumber: string;
  investmentBackground: string;
  yieldPreference: string;
  fundingSectors: string[];
  initialStakeAmount: string;
  sourceOfFunds: string;
  walletAddress: string | null;
  stakedAmount: number;
  totalEarned: number;
  status: "active" | "inactive" | "pending";
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface DocumentRecord {
  id: string;
  title: string;
  documentType: string;
  storagePath: string | null;
  uploadedByUserId: string | null;
  ownerType: "company" | "client" | "funding";
  ownerId: string;
  requestId?: string | null;
  companyId?: string | null;
  clientId?: string | null;
  workerId?: string | null;
  visibility: "private" | "company" | "shared" | "signature";
  version: number;
  linkedEntityType?: "company" | "client" | "funding_recipient" | "request" | "diligence_case" | "diligence_item" | null;
  linkedEntityId?: string | null;
  status: "draft" | "requested" | "uploaded" | "in_review" | "approved" | "rejected" | "signed" | "archived" | "completed";
  /** File metadata. sha256 is computed server-side from the stored bytes. */
  fileName?: string | null;
  contentType?: string | null;
  sizeBytes?: number | null;
  sha256?: string | null;
  updatedAt?: Timestamp;
  createdAt?: Timestamp;
}

export interface DocumentRequestRecord {
  id: string;
  documentType: string;
  title: string;
  description: string;
  requestedFromType: "company" | "client" | "funding_recipient";
  requestedFromId: string;
  companyId: string | null;
  clientId: string | null;
  workerId: string | null;
  caseType: string;
  caseId: string | null;
  requestedByUserId: string;
  assignedReviewerUserId: string | null;
  priority: "low" | "medium" | "high" | "critical";
  status: "open" | "submitted" | "under_review" | "approved" | "rejected" | "cancelled";
  dueAt?: Timestamp | null;
  fulfilledByDocumentId: string | null;
  reviewNotes: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface DueDiligenceTaskRecord {
  id: string;
  companyId: string;
  ownerWorkerId: string;
  task: string;
  priority: "low" | "medium" | "high";
  status: "queued" | "in_review" | "flagged" | "complete";
  dueLabel?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface DueDiligenceCaseRecord {
  id: string;
  companyId: string;
  clientId: string | null;
  fundingRecipientId: string | null;
  assignedWorkerId: string | null;
  title: string;
  description: string;
  caseType: string;
  status: "open" | "collecting" | "reviewing" | "approved" | "rejected" | "closed";
  openedByUserId: string;
  outcomeSummary: string | null;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface DueDiligenceItemRecord {
  id: string;
  caseId: string;
  companyId: string;
  clientId: string | null;
  workerId: string | null;
  title: string;
  description: string;
  status: "pending" | "requested" | "uploaded" | "in_review" | "approved" | "rejected" | "waived";
  requiredDocumentType: string | null;
  documentRequestId: string | null;
  documentId: string | null;
  priority: "low" | "medium" | "high" | "critical";
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface DocumentReviewRecord {
  id: string;
  documentId: string;
  documentRequestId: string | null;
  diligenceCaseId: string | null;
  reviewerUserId: string;
  reviewerRole: "worker" | "company_admin" | "superadmin";
  status: "approved" | "rejected" | "needs_changes" | "flagged";
  notes: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface DocumentAccessRecord {
  id: string;
  documentId: string;
  userId: string | null;
  companyId: string | null;
  accessRole: "owner" | "viewer" | "reviewer" | "signer";
  status: "active" | "revoked";
  grantedByUserId: string | null;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface DocumentSignatureRecord {
  id: string;
  documentId: string;
  signerUserId: string | null;
  signerEmail: string;
  signingOrder: number;
  status: "pending" | "sent" | "viewed" | "signed" | "declined" | "expired";
  signedAt?: Timestamp | null;
  /** Evidence captured at signing time. "wallet" means an EIP-191 signature verified server-side. */
  signatureMethod?: "platform" | "wallet" | null;
  documentSha256?: string | null;
  walletAddress?: string | null;
  walletSignature?: string | null;
  signedMessage?: string | null;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface AuditLogRecord {
  id: string;
  actorUserId: string | null;
  action: string;
  entityType: string;
  entityId: string;
  companyId: string | null;
  metadata: Record<string, string | number | boolean | null>;
  createdAt?: Timestamp;
}

export const ALLOWED_UPLOAD_TYPES = [
  "application/pdf",
  "image/png",
  "image/jpeg",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
] as const;
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

export interface CreateDocumentInput {
  title: string;
  documentType?: string;
  storagePath?: string | null;
  uploadedByUserId?: string | null;
  ownerType: "company" | "client" | "funding";
  ownerId: string;
  requestId?: string | null;
  companyId?: string | null;
  clientId?: string | null;
  workerId?: string | null;
  visibility?: DocumentRecord["visibility"];
  linkedEntityType?: DocumentRecord["linkedEntityType"];
  linkedEntityId?: string | null;
  status?: DocumentRecord["status"];
}

export interface CreateDocumentRequestInput {
  title: string;
  description: string;
  documentType: string;
  requestedFromType: "company" | "client" | "funding_recipient";
  requestedFromId: string;
  companyId: string | null;
  clientId: string | null;
  workerId: string | null;
  caseType: string;
  caseId?: string | null;
  requestedByUserId: string;
  assignedReviewerUserId?: string | null;
  priority: "low" | "medium" | "high" | "critical";
  dueAt?: Timestamp | null;
}

export interface CreateWorkerInput {
  companyId: string;
  clerkOrganizationId: string | null;
  displayName: string;
  email: string;
  title: string;
  anonymityEnabled?: boolean;
}

export interface AssignClientInput {
  companyId: string;
  clientIdentifier: string;
  workerIdentifier: string;
}

export interface AuditLogInput {
  actorUserId: string | null;
  action: string;
  entityType: string;
  entityId: string;
  companyId?: string | null;
  metadata?: Record<string, string | number | boolean | null>;
}

export interface FirestoreBundle {
  companies: CompanyRecord[];
  companyMemberships: CompanyMembershipRecord[];
  workers: WorkerRecord[];
  clients: ClientRecord[];
  fundingRecipients: FundingRecipientRecord[];
  documents: DocumentRecord[];
  documentRequests: DocumentRequestRecord[];
  dueDiligenceTasks: DueDiligenceTaskRecord[];
  dueDiligenceCases: DueDiligenceCaseRecord[];
  dueDiligenceItems: DueDiligenceItemRecord[];
  documentReviews: DocumentReviewRecord[];
  documentAccess: DocumentAccessRecord[];
  documentSignatures: DocumentSignatureRecord[];
  auditLogs: AuditLogRecord[];
}
