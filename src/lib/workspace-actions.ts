"use client";

import { useState } from "react";
import type { UserProfile, UserRole } from "./auth";
import { useUser } from "@clerk/nextjs";
import { apiFetch } from "./api-client";
import { getInjectedProvider, linkWalletToAccount, personalSign, requestAccount } from "./wallet";

type WorkspaceRole = Exclude<UserRole, null>;

interface NoticeState {
  tone: "success" | "error";
  text: string;
}

export interface WorkspaceActionFieldOption {
  label: string;
  value: string;
}

export interface WorkspaceActionField {
  name: string;
  label: string;
  type: "text" | "email" | "select" | "checkbox" | "textarea" | "date" | "file";
  placeholder?: string;
  required?: boolean;
  options?: WorkspaceActionFieldOption[];
}

export interface WorkspaceActionDialog {
  action: string;
  title: string;
  description: string;
  submitLabel: string;
  fields: WorkspaceActionField[];
  values: Record<string, string | boolean | File | null>;
}

interface WorkspaceActionsConfig {
  role: WorkspaceRole;
  profile: UserProfile;
  reload: () => Promise<void>;
}

function getDefaultValues(fields: WorkspaceActionField[]) {
  return fields.reduce<Record<string, string | boolean | File | null>>((accumulator, field) => {
    if (field.type === "checkbox") {
      accumulator[field.name] = false;
      return accumulator;
    }

    if (field.type === "file") {
      accumulator[field.name] = null;
      return accumulator;
    }

    if (field.type === "select") {
      accumulator[field.name] = field.options?.[0]?.value || "";
      return accumulator;
    }

    accumulator[field.name] = "";
    return accumulator;
  }, {});
}

export function useWorkspaceActions({
  role,
  profile,
  reload,
}: WorkspaceActionsConfig) {
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [notice, setNotice] = useState<NoticeState | null>(null);
  const [dialog, setDialog] = useState<WorkspaceActionDialog | null>(null);
  const { user } = useUser();

  const openDialog = (config: Omit<WorkspaceActionDialog, "values">) => {
    setDialog({
      ...config,
      values: getDefaultValues(config.fields),
    });
  };

  const buildDocumentDialog = async (action: string) => {
    const requestOptions: WorkspaceActionFieldOption[] = [{ label: "Not linked to a request", value: "" }];

    const { requests } = await apiFetch<{ requests: WorkspaceActionFieldOption[] }>(
      "/api/workspace/options?kind=document"
    );
    requestOptions.push(...requests);

    openDialog({
      action,
      title: action === "Upload Report" ? "Upload Report" : "Upload Document",
      description: "Capture the core metadata now, then save the record to the workspace.",
      submitLabel: action === "Upload Report" ? "Save Report" : "Save Document",
      fields: [
        {
          name: "title",
          label: "Title",
          type: "text",
          placeholder: "e.g. Board approval pack",
          required: true,
        },
        {
          name: "status",
          label: "Initial Status",
          type: "select",
          required: true,
          options: [
            { label: "Uploaded", value: "uploaded" },
            { label: "Draft", value: "draft" },
            { label: "In Review", value: "in_review" },
          ],
        },
        {
          name: "file",
          label: "File (PDF, image or Word, max 10 MB). Required unless saved as a draft",
          type: "file",
        },
        {
          name: "requestId",
          label: "Linked Request",
          type: "select",
          options: requestOptions,
        },
      ],
    });
  };

  const buildWorkerDialog = () => {
    openDialog({
      action: "Add Worker",
      title: "Add Worker",
      description: "Provision a pending worker seat for the active Clerk organization and save the operational worker record.",
      submitLabel: "Provision Worker",
      fields: [
        {
          name: "displayName",
          label: "Full Name",
          type: "text",
          placeholder: "e.g. Jane Wanjiku",
          required: true,
        },
        {
          name: "email",
          label: "Email Address",
          type: "email",
          placeholder: "jane@company.com",
          required: true,
        },
        {
          name: "title",
          label: "Role Title",
          type: "text",
          placeholder: "Account Manager",
          required: true,
        },
        {
          name: "anonymityEnabled",
          label: "Enable Anonymous Mode",
          type: "checkbox",
        },
      ],
    });
  };

  const buildAssignmentDialog = async () => {
    if (!profile.companyId) {
      throw new Error("This company workspace is missing its company ID.");
    }

    const { clients: clientOptions, workers: workerOptions } = await apiFetch<{
      clients: WorkspaceActionFieldOption[];
      workers: WorkspaceActionFieldOption[];
    }>("/api/workspace/options?kind=assignment");

    if (clientOptions.length === 0) {
      throw new Error("There are no assignable clients yet.");
    }

    if (workerOptions.length === 0) {
      throw new Error("There are no workers in this company yet.");
    }

    openDialog({
      action: "Assign Client",
      title: "Assign Client",
      description: "Link a client to a worker inside the current company scope.",
      submitLabel: "Save Assignment",
      fields: [
        {
          name: "clientIdentifier",
          label: "Client",
          type: "select",
          required: true,
          options: clientOptions,
        },
        {
          name: "workerIdentifier",
          label: "Worker",
          type: "select",
          required: true,
          options: workerOptions,
        },
      ],
    });
  };

  const buildRequestDialog = async () => {
    if (!profile.companyId) {
      throw new Error("This workspace is missing its company ID.");
    }

    const { targets: requestTargets, reviewers: reviewerOptions } = await apiFetch<{
      targets: WorkspaceActionFieldOption[];
      reviewers: WorkspaceActionFieldOption[];
    }>("/api/workspace/options?kind=request");

    openDialog({
      action: "Request Document",
      title: "Request Document",
      description: "Create a live document request that can later be fulfilled and reviewed inside the workflow.",
      submitLabel: "Create Request",
      fields: [
        {
          name: "title",
          label: "Request Title",
          type: "text",
          placeholder: "e.g. Tax compliance certificate",
          required: true,
        },
        {
          name: "documentType",
          label: "Document Type",
          type: "select",
          required: true,
          options: [
            { label: "Company Business Document", value: "company_business" },
            { label: "KYC/KYB Document", value: "kyc_kyb" },
            { label: "Due Diligence Report", value: "due_diligence_report" },
            { label: "Funding Application", value: "funding_application" },
            { label: "Service Agreement", value: "service_agreement" },
            { label: "NDA", value: "nda" },
            { label: "Contract", value: "contract" },
            { label: "Other", value: "other" },
          ],
        },
        {
          name: "requestedFrom",
          label: "Requested From",
          type: "select",
          required: true,
          options: requestTargets,
        },
        {
          name: "priority",
          label: "Priority",
          type: "select",
          required: true,
          options: [
            { label: "Low", value: "low" },
            { label: "Medium", value: "medium" },
            { label: "High", value: "high" },
            { label: "Critical", value: "critical" },
          ],
        },
        {
          name: "assignedReviewerUserId",
          label: "Assigned Reviewer",
          type: "select",
          options: reviewerOptions,
        },
        {
          name: "dueDate",
          label: "Due Date",
          type: "date",
        },
        {
          name: "description",
          label: "Request Description",
          type: "textarea",
          placeholder: "Explain exactly what should be uploaded and why it is needed.",
          required: true,
        },
      ],
    });
  };


  const DOC_TYPE_OPTIONS: WorkspaceActionFieldOption[] = [
    { label: "None", value: "" },
    { label: "Company Business Document", value: "company_business" },
    { label: "KYC/KYB Document", value: "kyc_kyb" },
    { label: "Due Diligence Report", value: "due_diligence_report" },
    { label: "Funding Application", value: "funding_application" },
    { label: "Service Agreement", value: "service_agreement" },
    { label: "NDA", value: "nda" },
    { label: "Contract", value: "contract" },
    { label: "Other", value: "other" },
  ];

  const need = (list: WorkspaceActionFieldOption[] | undefined, message: string) => {
    if (!list || list.length === 0) throw new Error(message);
    return list;
  };

  // Workflow dialogs. Every option list comes from the server, scoped to the caller.
  const buildWorkflowDialog = async (action: string) => {
    type Opts = Record<string, WorkspaceActionFieldOption[]>;
    const fetchOptions = (kind: string) => apiFetch<Opts>(`/api/workspace/options?kind=${kind}`);

    if (action === "Review Document") {
      const { documents } = await fetchOptions("review");
      openDialog({
        action, title: "Review Document", submitLabel: "Record Review",
        description: "Record a decision on a submitted document. You cannot review your own uploads.",
        fields: [
          { name: "documentId", label: "Document", type: "select", required: true, options: need(documents, "No documents are awaiting your review.") },
          { name: "status", label: "Decision", type: "select", required: true, options: [
            { label: "Approve", value: "approved" },
            { label: "Needs changes (request re-upload)", value: "needs_changes" },
            { label: "Reject", value: "rejected" },
            { label: "Flag for escalation", value: "flagged" },
          ] },
          { name: "notes", label: "Review Notes", type: "textarea", required: true, placeholder: "What did you check, and why this decision?" },
        ],
      });
    } else if (action === "Open Diligence Case") {
      const { clients, workers } = await fetchOptions("case");
      openDialog({
        action, title: "Open Diligence Case", submitLabel: "Open Case",
        description: "Start a due diligence or KYC/KYB case. Add checklist items to it next.",
        fields: [
          { name: "title", label: "Case Title", type: "text", required: true, placeholder: "e.g. KYB onboarding: Acme Ltd" },
          { name: "caseType", label: "Case Type", type: "select", required: true, options: [
            { label: "KYC (individual)", value: "kyc" }, { label: "KYB (business)", value: "kyb" },
            { label: "Due diligence", value: "due_diligence" }, { label: "Funding review", value: "funding_review" },
            { label: "General", value: "general" },
          ] },
          { name: "clientId", label: "Client", type: "select", options: clients },
          { name: "assignedWorkerId", label: "Assigned Worker", type: "select", options: workers },
          { name: "description", label: "Description", type: "textarea", required: true },
        ],
      });
    } else if (action === "Add Case Item") {
      const { cases } = await fetchOptions("caseItem");
      openDialog({
        action, title: "Add Case Item", submitLabel: "Add Item",
        description: "Add a checklist item. Tick the box to raise the matching document request automatically.",
        fields: [
          { name: "caseId", label: "Case", type: "select", required: true, options: need(cases, "There are no open cases. Open one first.") },
          { name: "title", label: "Item Title", type: "text", required: true },
          { name: "priority", label: "Priority", type: "select", required: true, options: [
            { label: "Low", value: "low" }, { label: "Medium", value: "medium" },
            { label: "High", value: "high" }, { label: "Critical", value: "critical" },
          ] },
          { name: "requiredDocumentType", label: "Required Document", type: "select", options: DOC_TYPE_OPTIONS },
          { name: "requestDocument", label: "Request this document now", type: "checkbox" },
          { name: "description", label: "What is needed", type: "textarea", required: true },
        ],
      });
    } else if (action === "Update Case") {
      const { cases } = await fetchOptions("caseStatus");
      openDialog({
        action, title: "Update Case", submitLabel: "Update Case",
        description: "Move a case forward. Approval needs every item approved or waived, and a company admin.",
        fields: [
          { name: "caseId", label: "Case", type: "select", required: true, options: need(cases, "There are no active cases.") },
          { name: "status", label: "New Status", type: "select", required: true, options: [
            { label: "Collecting", value: "collecting" }, { label: "Reviewing", value: "reviewing" },
            { label: "Approved", value: "approved" }, { label: "Rejected", value: "rejected" }, { label: "Closed", value: "closed" },
          ] },
          { name: "outcomeSummary", label: "Outcome Summary (required for approve/reject)", type: "textarea" },
        ],
      });
    } else if (action === "Request Signatures") {
      const { documents } = await fetchOptions("signature");
      openDialog({
        action, title: "Request Signatures", submitLabel: "Send for Signature",
        description: "Route an approved document to signers in order. Each signer must already have an account.",
        fields: [
          { name: "documentId", label: "Approved Document", type: "select", required: true, options: need(documents, "No approved documents are ready for signature.") },
          { name: "signerEmails", label: "Signer emails, one per line, in signing order", type: "textarea", required: true },
        ],
      });
    } else if (action === "Share Document") {
      const { grants } = await fetchOptions("share");
      openDialog({
        action, title: "Share Document", submitLabel: "Save Access",
        description: "Grant or revoke access for a colleague or the document's client.",
        fields: [
          { name: "grant", label: "Document → Person", type: "select", required: true, options: need(grants, "There is nothing to share yet.") },
          { name: "accessRole", label: "Access", type: "select", required: true, options: [
            { label: "Viewer", value: "viewer" }, { label: "Reviewer", value: "reviewer" },
          ] },
          { name: "revoke", label: "Revoke this access instead", type: "checkbox" },
        ],
      });
    } else if (action === "Complete Profile") {
      const text = (name: string, label: string, placeholder?: string): WorkspaceActionField => ({ name, label, type: "text", placeholder });
      const area = (name: string, label: string): WorkspaceActionField => ({ name, label, type: "textarea" });
      const pick = (name: string, label: string, options: string[]): WorkspaceActionField => ({
        name, label, type: "select", options: [{ label: "Choose…", value: "" }, ...options.map((o) => ({ label: o, value: o }))],
      });
      const fields: WorkspaceActionField[] =
        role === "client"
          ? [text("phone", "Phone"), text("city", "City"), text("country", "Country"), area("description", "Anything we should know?")]
          : role === "funding_recipient"
            ? [
                text("phone", "Phone"), text("city", "City"), text("country", "Country"),
                pick("idType", "ID type", ["National ID", "Passport", "Driver's License"]),
                text("idNumber", "ID number"),
                pick("yieldPreference", "Yield preference", ["Conservative (5–8% APY)", "Balanced (8–12% APY)", "Growth (12–18% APY)", "Aggressive (18%+ APY)"]),
                text("initialStakeAmount", "Initial stake amount"),
                text("sourceOfFunds", "Source of funds"),
                area("investmentBackground", "Investment background"),
              ]
            : [
                text("phone", "Company phone"), text("website", "Website"), text("address", "Address"),
                text("city", "City"), text("country", "Country"), text("employees", "Number of employees"),
                text("founded", "Year founded"), text("fundingNeeds", "What do you need funding for?"),
                text("fundingAmount", "Funding amount sought"), area("description", "About the company"),
              ];
      openDialog({
        action, title: "Complete Profile", submitLabel: "Save Details",
        description: "Add the details we skipped at sign-up. Fill in only what you have; you can come back any time.",
        fields,
      });
    } else if (action === "Waive Case Item") {
      const { items } = await fetchOptions("waive");
      openDialog({
        action, title: "Waive Case Item", submitLabel: "Waive Item",
        description: "Waive a checklist item that is not needed. Any open request for it is cancelled. Company admins only.",
        fields: [
          { name: "itemId", label: "Item", type: "select", required: true, options: need(items, "There are no items to waive.") },
          { name: "reason", label: "Reason", type: "textarea", required: true },
        ],
      });
    } else if (action === "Download Document") {
      const { documents } = await fetchOptions("download");
      openDialog({
        action, title: "Download Document", submitLabel: "Download",
        description: "Opens a link that expires in 60 seconds. The download is recorded in the audit trail.",
        fields: [
          { name: "documentId", label: "Document", type: "select", required: true, options: need(documents, "There are no downloadable documents.") },
        ],
      });
    } else if (action === "Sign Document") {
      const { signatures } = await fetchOptions("sign");
      openDialog({
        action, title: "Sign Document", submitLabel: "Submit Decision",
        description: "Your signature is bound to your verified email and recorded in the audit trail.",
        fields: [
          { name: "signatureId", label: "Document", type: "select", required: true, options: need(signatures, "Nothing is awaiting your signature.") },
          { name: "decision", label: "Decision", type: "select", required: true, options: [
            { label: "Sign", value: "sign" }, { label: "Decline", value: "decline" },
          ] },
          { name: "method", label: "Signature method", type: "select", required: true, options: [
            { label: "Verified account (email)", value: "platform" },
            { label: "Wallet signature (cryptographic, independently verifiable)", value: "wallet" },
          ] },
        ],
      });
    }
  };

  const WORKFLOW_ACTIONS = [
    "Complete Profile", "Waive Case Item", "Download Document", "Review Document", "Open Diligence Case", "Add Case Item", "Update Case",
    "Request Signatures", "Share Document", "Sign Document",
  ];

  const handlePrimaryAction = async (action: string) => {
    setNotice(null);

    try {
      if (action === "Upload Document" || action === "Upload Report") {
        await buildDocumentDialog(action);
        return;
      }

      if (action === "Add Worker") {
        buildWorkerDialog();
        return;
      }

      if (action === "Assign Client") {
        setBusyAction(action);
        await buildAssignmentDialog();
        return;
      }

      if (action === "Request Document") {
        setBusyAction(action);
        await buildRequestDialog();
        return;
      }

      if (action === "Link Wallet") {
        if (!user) throw new Error("Your session is still loading. Try again in a moment.");
        setBusyAction(action);
        const address = await linkWalletToAccount(user);
        setNotice({ tone: "success", text: `Wallet ${address.slice(0, 6)}…${address.slice(-4)} is linked and verified. Refreshing…` });
        setTimeout(() => window.location.reload(), 1200);
        return;
      }

      if (WORKFLOW_ACTIONS.includes(action)) {
        setBusyAction(action);
        await buildWorkflowDialog(action);
        return;
      }

      setNotice({
        tone: "error",
        text: `${action} is not available yet.`,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "The action failed.";
      setNotice({ tone: "error", text: message });
    } finally {
      setBusyAction(null);
    }
  };

  const handleSubmit = async () => {
    if (!dialog) return;

    for (const field of dialog.fields) {
      if (!field.required) continue;
      const value = dialog.values[field.name];

      if (field.type === "checkbox") continue;
      if (!String(value || "").trim()) {
        setNotice({ tone: "error", text: `${field.label} is required.` });
        return;
      }
    }

    setBusyAction(dialog.action);
    setNotice(null);

    try {
      const values = dialog.values;
      const str = (name: string) => String(values[name] ?? "").trim();

      const post = (actionName: string, payload: object) =>
        apiFetch<Record<string, string>>("/api/workspace/actions", {
          method: "POST",
          body: JSON.stringify({ action: actionName, payload }),
        });
      const done = async (text: string) => {
        await reload();
        setNotice({ tone: "success", text });
        setDialog(null);
      };

      if (dialog.action === "Review Document") {
        const result = await post("review.submit", { documentId: str("documentId"), status: str("status"), notes: str("notes") });
        await done(`Review recorded for "${result.title}".`);
        return;
      }
      if (dialog.action === "Open Diligence Case") {
        await post("case.open", {
          title: str("title"), description: str("description"), caseType: str("caseType"),
          clientId: str("clientId") || null, assignedWorkerId: str("assignedWorkerId") || null,
        });
        await done(`Case "${str("title")}" is open.`);
        return;
      }
      if (dialog.action === "Add Case Item") {
        await post("case.item.add", {
          caseId: str("caseId"), title: str("title"), description: str("description"), priority: str("priority"),
          requiredDocumentType: str("requiredDocumentType") || null, requestDocument: Boolean(values.requestDocument),
        });
        await done(`"${str("title")}" was added to the case.`);
        return;
      }
      if (dialog.action === "Update Case") {
        const result = await post("case.status", {
          caseId: str("caseId"), status: str("status"), outcomeSummary: str("outcomeSummary") || null,
        });
        await done(`"${result.title}" is now ${result.status}.`);
        return;
      }
      if (dialog.action === "Request Signatures") {
        const signerEmails = str("signerEmails").split(/[\n,;]+/).map((e) => e.trim()).filter(Boolean);
        const result = await post("signature.request", { documentId: str("documentId"), signerEmails });
        await done(`"${result.title}" was sent to ${result.signers} signer(s).`);
        return;
      }
      if (dialog.action === "Share Document") {
        const [documentId, userId] = str("grant").split("::");
        const result = await post("document.share", {
          documentId, userId, accessRole: str("accessRole"), revoke: Boolean(values.revoke),
        });
        await done(`${values.revoke ? "Revoked" : "Saved"} access to "${result.title}" for ${result.target}.`);
        return;
      }
      if (dialog.action === "Complete Profile") {
        const details = Object.fromEntries(
          dialog.fields.map((f) => [f.name, str(f.name)]).filter(([, v]) => v !== "")
        );
        const result = await post("profile.complete", details);
        await done(`Saved ${result.updated} detail${Number(result.updated) === 1 ? "" : "s"} to your profile.`);
        return;
      }
      if (dialog.action === "Waive Case Item") {
        const result = await post("case.item.waive", { itemId: str("itemId"), reason: str("reason") });
        await done(`"${result.title}" was waived.`);
        return;
      }
      if (dialog.action === "Download Document") {
        const { url } = await apiFetch<{ url: string }>(`/api/files/download-url?documentId=${encodeURIComponent(str("documentId"))}`);
        window.open(url, "_blank", "noopener");
        setNotice({ tone: "success", text: "Your download has started." });
        setDialog(null);
        return;
      }
      if (dialog.action === "Sign Document") {
        let walletSignature: string | undefined;
        if (str("decision") === "sign" && str("method") === "wallet") {
          // The server builds the exact message; the wallet signs it; the server re-verifies the recovered address.
          const challenge = await apiFetch<{ message: string; wallets: string[] }>(
            `/api/workspace/sign-challenge?signatureId=${encodeURIComponent(str("signatureId"))}`
          );
          if (challenge.wallets.length === 0) throw new Error('Link a wallet first using "Link Wallet", then sign with it.');
          const provider = getInjectedProvider();
          const account = (await requestAccount(provider)).toLowerCase();
          if (!challenge.wallets.includes(account)) {
            throw new Error("The connected wallet is not one linked to your account. Switch accounts in your wallet.");
          }
          walletSignature = await personalSign(provider, challenge.message, account);
        }
        const result = await post("signature.sign", {
          signatureId: str("signatureId"), decision: str("decision"),
          method: str("method") || "platform", walletSignature,
        });
        await done(`You ${result.decision === "sign" ? "signed" : "declined"} "${result.title}".`);
        return;
      }

      if (dialog.action === "Upload Document" || dialog.action === "Upload Report") {
        // Ownership, scope and document type are derived server-side from the session.
        const file = values.file instanceof File ? values.file : null;
        let storagePath: string | null = null;

        if (file) {
          // 1) get a short-lived signed URL, 2) send the bytes straight to storage, 3) let the server verify + hash them.
          const ticket = await apiFetch<{ path: string; url: string; headers: Record<string, string> }>("/api/files/upload-url", {
            method: "POST",
            body: JSON.stringify({ fileName: file.name, contentType: file.type, size: file.size }),
          });
          const put = await fetch(ticket.url, { method: "PUT", headers: ticket.headers, body: file });
          if (!put.ok) throw new Error("The file upload failed. Please try again.");
          storagePath = ticket.path;
        }

        await apiFetch("/api/workspace/actions", {
          method: "POST",
          body: JSON.stringify({
            action: "document.create",
            payload: {
              title: str("title"), status: str("status"), requestId: str("requestId") || null,
              storagePath, fileName: file?.name ?? null,
            },
          }),
        });
        await reload();
        setNotice({ tone: "success", text: `"${str("title")}" was added.` });
        setDialog(null);
        return;
      }

      if (dialog.action === "Add Worker") {
        await apiFetch("/api/workspace/actions", {
          method: "POST",
          body: JSON.stringify({
            action: "worker.create",
            payload: {
              displayName: str("displayName"),
              email: str("email"),
              title: str("title"),
              anonymityEnabled: Boolean(values.anonymityEnabled),
            },
          }),
        });
        await reload();
        setNotice({
          tone: "success",
          text: `${str("displayName")} was provisioned as a pending worker under the active organization.`,
        });
        setDialog(null);
        return;
      }

      if (dialog.action === "Assign Client") {
        const result = await apiFetch<{ clientName: string; workerName: string }>("/api/workspace/actions", {
          method: "POST",
          body: JSON.stringify({
            action: "client.assign",
            payload: { clientIdentifier: str("clientIdentifier"), workerIdentifier: str("workerIdentifier") },
          }),
        });
        await reload();
        setNotice({ tone: "success", text: `${result.clientName} is now assigned to ${result.workerName}.` });
        setDialog(null);
        return;
      }

      if (dialog.action === "Request Document") {
        await apiFetch("/api/workspace/actions", {
          method: "POST",
          body: JSON.stringify({
            action: "request.create",
            payload: {
              title: str("title"),
              description: str("description"),
              documentType: str("documentType"),
              requestedFrom: str("requestedFrom"),
              priority: str("priority"),
              assignedReviewerUserId: str("assignedReviewerUserId") || null,
              dueDate: str("dueDate") || null,
            },
          }),
        });
        await reload();
        setNotice({ tone: "success", text: `"${str("title")}" was added to the request queue.` });
        setDialog(null);
        return;
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "The action failed.";
      setNotice({ tone: "error", text: message });
    } finally {
      setBusyAction(null);
    }
  };

  const updateDialogValue = (name: string, value: string | boolean | File | null) => {
    setDialog((current) => {
      if (!current) return current;
      return {
        ...current,
        values: {
          ...current.values,
          [name]: value,
        },
      };
    });
  };

  return {
    busyAction,
    notice,
    dialog,
    clearNotice: () => setNotice(null),
    closeDialog: () => setDialog(null),
    updateDialogValue,
    submitDialog: handleSubmit,
    handlePrimaryAction,
    handleTableAction: (_tableTitle: string, action: string) => handlePrimaryAction(action),
  };
}
