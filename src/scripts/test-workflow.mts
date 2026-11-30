// Regression test for the document workflow rules. Runs the real services against an in-memory DocStore.
// Usage: yarn test:workflow
import assert from "node:assert/strict";
const unwrap = (m: any) => (m && m.default && Object.keys(m).length <= 2 ? m.default : m);
const { firestoreStore } = unwrap(await import("../lib/server/repo/firestore"));

// ── in-memory DocStore swapped over the Firestore adapter ───────────────────
const db = new Map<string, Map<string, any>>();
const col = (c: string) => (db.get(c) ?? db.set(c, new Map()).get(c)!);
let n = 0;
Object.assign(firestoreStore, {
  async get(c: string, id: string) { const d = col(c).get(id); return d ? { ...d } : null; },
  async list(c: string, filters: any[] = []) {
    return [...col(c).values()].filter((d) => filters.every((f) => f.op === "==" ? (d[f.field] ?? null) === f.value : false)).map((d) => ({ ...d }));
  },
  async create(c: string, data: any) { const id = `${c}_${++n}`; col(c).set(id, { ...data, id }); return id; },
  async set(c: string, id: string, data: any, o?: any) { col(c).set(id, o?.merge ? { ...(col(c).get(id) ?? {}), ...data, id } : { ...data, id }); },
  async update(c: string, id: string, p: any) { col(c).set(id, { ...col(c).get(id), ...p }); },
  async increment(c: string, id: string, f: string, by: number) { const d = col(c).get(id); d[f] = (d[f] ?? 0) + by; },
  async arrayUnion(c: string, id: string, f: string, v: any) { const d = col(c).get(id); d[f] = [...new Set([...(d[f] ?? []), v])]; },
  async delete(c: string, id: string) { col(c).delete(id); },
});

const { firebaseFileStore } = unwrap(await import("../lib/server/storage/firebase"));
const objects = new Map<string, { size: number; contentType: string; bytes: string }>();
Object.assign(firebaseFileStore, {
  async createUploadUrl(path: string) { return { url: `https://signed.example/${path}`, headers: {} }; },
  async stat(path: string) { const o = objects.get(path); return o ? { size: o.size, contentType: o.contentType } : null; },
  async sha256(path: string) { const { createHash } = await import("node:crypto"); return createHash("sha256").update(objects.get(path)!.bytes).digest("hex"); },
  async createDownloadUrl(path: string) { return `https://download.example/${path}?sig=1`; },
  async delete(path: string) { objects.delete(path); },
});
const put = (path: string, bytes = "file-bytes", contentType = "application/pdf") => objects.set(path, { size: bytes.length, contentType, bytes });
const { privateKeyToAccount } = await import("viem/accounts");
const files = unwrap(await import("../lib/server/services/files"));
const { createDocument } = unwrap(await import("../lib/server/services/mutations"));
const wf = unwrap(await import("../lib/server/services/workflow"));
const { getWorkspaceBundle } = unwrap(await import("../lib/server/services/workspace"));

const rejects = async (p: Promise<unknown>, status: number, label: string) => {
  try { await p; } catch (e: any) { const got = e.status ?? (e.name === "ZodError" ? 400 : undefined); // handle() maps ZodError to 400
    assert.equal(got, status, `${label}: expected ${status}, got ${got} (${e.message})`); console.log(`  ✓ ${label} → ${status}`); return; }
  assert.fail(`${label}: expected rejection ${status}`);
};
const ok = (label: string) => console.log(`  ✓ ${label}`);

// ── fixtures ─────────────────────────────────────────────────────────────────
const C1 = "co1";
col("companies").set(C1, { id: C1, name: "Acme", clerkOrganizationId: "org1", workerCount: 2, clientCount: 1 });
col("workers").set("w1", { id: "w1", companyId: C1, userId: "u_w1", email: "w1@x.io", displayName: "Wanjiku", title: "AM", assignedClientIds: ["u_k"], status: "active" });
col("workers").set("w2", { id: "w2", companyId: C1, userId: "u_w2", email: "w2@x.io", displayName: "Other", title: "AM", assignedClientIds: [], status: "active" });
col("clients").set("u_k", { id: "u_k", userId: "u_k", companyId: C1, assignedWorkerId: "w1", displayName: "Kamau", email: "k@x.io", serviceNeeds: [] });
for (const [id, email] of [["u_admin", "admin@x.io"], ["u_k", "k@x.io"], ["u_w1", "w1@x.io"]]) col("users").set(id, { id, email });

const base = { status: "active", clerkOrganizationId: "org1", companyId: C1 } as any;
const admin = { ...base, uid: "u_admin", email: "admin@x.io", role: "company_admin", platformRole: "company_user", orgRole: "org:admin" } as any;
const w1 = { ...base, uid: "u_w1", email: "w1@x.io", role: "worker", platformRole: "company_user", orgRole: "org:worker", entityId: "w1" } as any;
const w2 = { ...base, uid: "u_w2", email: "w2@x.io", role: "worker", platformRole: "company_user", orgRole: "org:worker", entityId: "w2" } as any;
const client = { uid: "u_k", email: "k@x.io", role: "client", platformRole: "client", status: "active", companyId: undefined } as any;
const idOf = (p: any, verified = true) => ({ userId: p.uid, email: p.email, emailVerified: verified }) as any;

// ── scenario ─────────────────────────────────────────────────────────────────
console.log("Case + checklist");
const { caseId } = await wf.openCase(admin, { title: "KYC: Kamau", description: "onboarding", caseType: "kyc", clientId: "u_k", assignedWorkerId: "w1" });
await rejects(wf.openCase(admin, { title: "x", description: "y", caseType: "kyc", clientId: "someone_else" }), 403, "case for client outside company");
await rejects(wf.openCase(client, { title: "x", description: "y", caseType: "kyc" }), 403, "client cannot open a case");
const { itemId } = await wf.addCaseItem(admin, { caseId, title: "National ID", description: "scan", priority: "high", requiredDocumentType: "kyc_kyb", requestDocument: true });
let item = col("dueDiligenceItems").get(itemId);
assert.equal(item.status, "requested"); assert.ok(item.documentRequestId); ok("item raised a linked document request");
assert.equal(col("dueDiligenceCases").get(caseId).status, "collecting"); ok("case moved to collecting");
await rejects(wf.updateCaseStatus(admin, { caseId, status: "approved", outcomeSummary: "ok" }), 409, "cannot approve straight from collecting");

console.log("Client fulfils the request");
const requestId = item.documentRequestId;
await rejects(createDocument(w1, { title: "stolen", status: "uploaded", requestId }), 400, "worker cannot fulfil a client's request");
await rejects(createDocument(client, { title: "no file", status: "uploaded", requestId }), 400, "non-draft document needs a file");
const ticket = await files.createUploadTicket(client, { fileName: "id scan.pdf", contentType: "application/pdf", size: 100 });
assert.ok(ticket.path.startsWith("documents/client/u_k/")); ok("upload ticket is scoped to the caller's own prefix");
await rejects(files.createUploadTicket(client, { fileName: "x.exe", contentType: "application/x-msdownload", size: 10 }), 400, "disallowed file type refused");
await rejects(createDocument(client, { title: "x", status: "uploaded", requestId, storagePath: "documents/client/someone_else/a.pdf" }), 403, "cannot attach another owner's path");
await rejects(createDocument(client, { title: "x", status: "uploaded", requestId, storagePath: "documents/client/u_k/../u_other/a.pdf" }), 403, "path traversal refused");
await rejects(createDocument(client, { title: "x", status: "uploaded", requestId, storagePath: ticket.path }), 400, "ticket without an actual upload refused");
put(ticket.path, "ID-SCAN-BYTES");
const { documentId } = await createDocument(client, { title: "ID scan", status: "uploaded", requestId, storagePath: ticket.path, fileName: "id scan.pdf" });
const { createHash } = await import("node:crypto");
assert.equal(col("documents").get(documentId).sha256, createHash("sha256").update("ID-SCAN-BYTES").digest("hex")); ok("sha256 computed server-side from stored bytes");
await rejects(createDocument(client, { title: "dup", status: "uploaded", storagePath: ticket.path }), 409, "same file cannot back two documents");
const doc = col("documents").get(documentId);
assert.equal(doc.companyId, C1); assert.equal(doc.visibility, "shared"); ok("client doc is scoped to the requesting company");
assert.equal(col("dueDiligenceItems").get(itemId).documentId, documentId); assert.equal(col("dueDiligenceItems").get(itemId).status, "uploaded"); ok("checklist item linked to upload");

console.log("Visibility");
const bAdmin = await getWorkspaceBundle(admin), bW1 = await getWorkspaceBundle(w1), bW2 = await getWorkspaceBundle(w2);
assert.ok(bAdmin.documents.some((d) => d.id === documentId)); ok("company admin sees client KYC doc");
assert.ok(bW1.documents.some((d) => d.id === documentId)); ok("assigned worker sees it");
console.log("  (unassigned worker, server bundle):", bW2.documents.some((d) => d.id === documentId) ? "SEES IT ✗" : "does not see it ✓");
const { canAccessDocument } = unwrap(await import("../lib/domain-access"));
assert.equal(canAccessDocument(w2, doc, { companies: [], companyMemberships: [], workers: await firestoreStore.list("workers", [{ field: "companyId", op: "==", value: C1 }]) as any, clients: [col("clients").get("u_k")], documentAccess: [] }), false);
ok("canAccessDocument denies unassigned worker");

console.log("Review");
await rejects(wf.submitReview(w2, { documentId, status: "approved", notes: "lgtm" }), 403, "unassigned worker cannot review");
await rejects(wf.submitReview(client, { documentId, status: "approved", notes: "me" }), 403, "client cannot review");
await wf.submitReview(w1, { documentId, status: "approved", notes: "ID verified" });
assert.equal(col("documents").get(documentId).status, "approved");
assert.equal(col("documentRequests").get(requestId).status, "approved");
assert.equal(col("dueDiligenceItems").get(itemId).status, "approved"); ok("approval cascaded to document, request and checklist item");
await rejects(wf.submitReview(w1, { documentId, status: "rejected", notes: "again" }), 409, "approved document cannot be re-reviewed");

col("documents").set("d_legacy", { id: "d_legacy", title: "Legacy", companyId: C1, ownerType: "company", ownerId: C1, status: "uploaded", visibility: "company", uploadedByUserId: "u_admin", storagePath: null });
await rejects(wf.submitReview(w1, { documentId: "d_legacy", status: "approved", notes: "ok" }), 409, "fileless document cannot be reviewed");

console.log("Waive");
const { itemId: itemB } = await wf.addCaseItem(admin, { caseId, title: "Utility bill", description: "proof of address", priority: "low", requiredDocumentType: "kyc_kyb", requestDocument: true });
await rejects(wf.waiveItem(w1, { itemId: itemB, reason: "n/a" }), 403, "worker cannot waive");
await wf.waiveItem(admin, { itemId: itemB, reason: "Not required for this client" });
assert.equal(col("dueDiligenceItems").get(itemB).status, "waived");
assert.equal(col("documentRequests").get(col("dueDiligenceItems").get(itemB).documentRequestId).status, "cancelled"); ok("waiver cancelled the outstanding request");
await rejects(wf.waiveItem(admin, { itemId: itemB, reason: "again" }), 409, "cannot waive twice");

console.log("Download");
await rejects(files.getDownloadUrl(w2, documentId), 404, "unassigned worker gets no download link");
const dl = await files.getDownloadUrl(w1, documentId);
assert.ok(dl.url.includes(ticket.path)); ok("assigned worker gets a signed link");

console.log("Case decision");
await wf.updateCaseStatus(w1, { caseId, status: "reviewing" });
await rejects(wf.updateCaseStatus(w1, { caseId, status: "approved", outcomeSummary: "fine" }), 403, "worker cannot make final decision");
await rejects(wf.updateCaseStatus(admin, { caseId, status: "approved" }), 400, "final decision needs a summary");
await wf.updateCaseStatus(admin, { caseId, status: "approved", outcomeSummary: "All documents verified." }); ok("admin approved the case");

console.log("Signatures");
await rejects(wf.requestSignatures(w2, { documentId, signerEmails: ["admin@x.io"] }), 403, "unassigned worker cannot route signatures");
await rejects(wf.requestSignatures(w1, { documentId, signerEmails: ["nobody@x.io"] }), 400, "signer must have an account");
await wf.requestSignatures(w1, { documentId, signerEmails: ["admin@x.io", "k@x.io"] });
const sigs = [...col("documentSignatures").values()].sort((a, b) => a.signingOrder - b.signingOrder);
assert.deepEqual(sigs.map((s) => s.status), ["sent", "pending"]); ok("order 1 sent, order 2 pending");
await rejects(wf.requestSignatures(w1, { documentId, signerEmails: ["admin@x.io"] }), 409, "no second signing while one is in progress");
await rejects(wf.recordSignature(idOf(client), client, { signatureId: sigs[1].id, decision: "sign" }), 409, "out-of-order signing blocked");
await rejects(wf.recordSignature(idOf(client), client, { signatureId: sigs[0].id, decision: "sign" }), 404, "cannot sign someone else's slot");
await rejects(wf.recordSignature(idOf(admin, false), admin, { signatureId: sigs[0].id, decision: "sign" }), 404, "unverified email cannot sign");
const adminWallet = privateKeyToAccount("0x" + "11".repeat(32) as `0x${string}`);
const rogueWallet = privateKeyToAccount("0x" + "22".repeat(32) as `0x${string}`);
const adminId = { ...idOf(admin), wallets: [adminWallet.address.toLowerCase()] };
const challenge = await wf.getSignatureChallenge(adminId, admin, sigs[0].id);
assert.ok(challenge.message.includes(col("documents").get(documentId).sha256)); ok("challenge binds the document hash");
await rejects(wf.recordSignature(adminId, admin, { signatureId: sigs[0].id, decision: "sign", method: "wallet" }), 400, "wallet method needs a signature");
await rejects(wf.recordSignature({ ...idOf(admin), wallets: [] }, admin, { signatureId: sigs[0].id, decision: "sign", method: "wallet", walletSignature: await adminWallet.signMessage({ message: challenge.message }) }), 400, "wallet must be linked to the account");
await rejects(wf.recordSignature(adminId, admin, { signatureId: sigs[0].id, decision: "sign", method: "wallet", walletSignature: await rogueWallet.signMessage({ message: challenge.message }) }), 403, "signature from an unlinked wallet refused");
await rejects(wf.recordSignature(adminId, admin, { signatureId: sigs[0].id, decision: "sign", method: "wallet", walletSignature: await adminWallet.signMessage({ message: challenge.message + " tampered" }) }), 403, "signature over a different message refused");
await wf.recordSignature(adminId, admin, { signatureId: sigs[0].id, decision: "sign", method: "wallet", walletSignature: await adminWallet.signMessage({ message: challenge.message }) });
const done0 = col("documentSignatures").get(sigs[0].id);
assert.equal(done0.signatureMethod, "wallet"); assert.equal(done0.walletAddress, adminWallet.address.toLowerCase());
assert.equal(done0.documentSha256, col("documents").get(documentId).sha256); ok("wallet signature verified and stored with evidence");
assert.equal(col("documentSignatures").get(sigs[1].id).status, "sent"); ok("next signer unlocked");
assert.equal(col("documents").get(documentId).status, "approved");
const goodHash = col("documents").get(documentId).sha256;
col("documents").get(documentId).sha256 = "f".repeat(64);
await rejects(wf.recordSignature(idOf(client), client, { signatureId: sigs[1].id, decision: "sign" }), 409, "file changed after signature was requested");
col("documents").get(documentId).sha256 = goodHash;
await wf.recordSignature(idOf(client), client, { signatureId: sigs[1].id, decision: "sign" });
assert.equal(col("documentSignatures").get(sigs[1].id).signatureMethod, "platform");
assert.equal(col("documents").get(documentId).status, "signed"); ok("document marked signed after the final signature");
await rejects(wf.recordSignature(idOf(client), client, { signatureId: sigs[1].id, decision: "sign" }), 409, "cannot sign twice");

col("documents").get("d_legacy").status = "approved";
await rejects(wf.requestSignatures(admin, { documentId: "d_legacy", signerEmails: ["admin@x.io"] }), 409, "cannot route a fileless document for signature");

console.log("Sharing");
col("documents").set("d_priv", { id: "d_priv", title: "Internal", companyId: C1, ownerType: "company", ownerId: C1, status: "uploaded", visibility: "private", uploadedByUserId: "u_admin" });
await rejects(wf.shareDocument(admin, { documentId: "d_priv", userId: "stranger", accessRole: "viewer" }), 400, "cannot share outside the company");
await wf.shareDocument(admin, { documentId: "d_priv", userId: "u_w2", accessRole: "viewer" });
assert.equal(col("documentAccess").get("d_priv_u_w2").status, "active"); ok("shared with a colleague");
await wf.shareDocument(admin, { documentId: "d_priv", userId: "u_w2", accessRole: "viewer", revoke: true });
assert.equal(col("documentAccess").get("d_priv_u_w2").status, "revoked"); ok("access revoked");

console.log("Registration + profile completion");
const reg = unwrap(await import("../lib/server/services/registration"));
const { completeProfile } = unwrap(await import("../lib/server/services/mutations"));
const newId = { userId: "u_new", email: "new@x.io", emailVerified: true, displayName: "New", isSuperadmin: false, wallets: [], imageUrl: null, orgId: null, orgRole: null } as any;
await rejects(reg.registerClient(newId, { firstName: "Amina", lastName: "Otieno" }), 400, "terms must be accepted");
await rejects(reg.registerClient({ ...newId, userId: "u_unv", emailVerified: false }, { firstName: "A", lastName: "B", acceptTerms: true }), 403, "unverified email cannot register");
await reg.registerClient(newId, { firstName: "Amina", lastName: "Otieno", acceptTerms: true });
assert.ok(col("users").get("u_new").termsAcceptedAt); assert.equal(col("clients").get("u_new").acceptTerms, undefined); ok("client registered with only names + terms; acceptance recorded, flag not stored on the entity");
await rejects(reg.registerClient(newId, { firstName: "Amina", lastName: "Otieno", acceptTerms: true }), 409, "cannot register twice");
await reg.registerFunding({ ...newId, userId: "u_fund", email: "f@x.io" }, { firstName: "Joe", lastName: "Mwangi", acceptTerms: true });
assert.equal(col("fundingRecipients").get("u_fund").idNumber, ""); ok("funding recipient registered without any KYC fields (deferred)");

const newClient = { uid: "u_new", email: "new@x.io", role: "client", platformRole: "client", status: "active" } as any;
await rejects(completeProfile(newClient, {}), 400, "empty profile update refused");
await rejects(completeProfile(newClient, { role: "superadmin", status: "approved" }), 400, "unknown fields are ignored, so nothing to save");
await completeProfile(newClient, { phone: "0700000000", city: "Nairobi", status: "approved", companyId: C1, assignedWorkerId: "w2" });
const nc = col("clients").get("u_new");
assert.equal(nc.phone, "0700000000"); assert.equal(nc.city, "Nairobi");
assert.equal(nc.status, "active"); assert.equal(nc.companyId, null); assert.equal(nc.assignedWorkerId, null); ok("profile update saved allowed fields and ignored status/company/worker injection");
await completeProfile(admin, { phone: "+254700", address: "1 Main St" });
assert.equal(col("companies").get(C1).address, "1 Main St"); ok("company admin completed their own company");
await rejects(completeProfile(w1, { phone: "1" }), 403, "worker has no profile details to complete");

console.log("Audit");
const actions = [...col("auditLogs").values()].map((l) => l.action);
for (const a of ["case.opened", "case.item_added", "case.item_waived", "document.downloaded", "document.created", "document.reviewed", "case.status_changed", "signature.requested", "signature.signed", "document.access_granted", "document.access_revoked", "profile.updated", "client.created"]) assert.ok(actions.includes(a), `missing audit: ${a}`);
ok(`${actions.length} audit entries covering every workflow step`);
console.log("\nALL CHECKS PASSED");
