// Verifies the fetch-based Firestore + Cloud Storage adapters (the ones that run on Cloudflare Workers).
// Usage: yarn test:rest
import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";

const ok = (label: string) => console.log(`  ✓ ${label}`);
const unwrap = (m: any) => (m && m.default && Object.keys(m).length <= 2 ? m.default : m);

// Throwaway credentials: never touches a real project.
const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048, privateKeyEncoding: { type: "pkcs8", format: "pem" }, publicKeyEncoding: { type: "spki", format: "pem" } });
process.env.FIREBASE_SERVICE_ACCOUNT_JSON = JSON.stringify({ client_email: "tester@test-proj.iam.gserviceaccount.com", private_key: privateKey, project_id: "test-proj" });
process.env.FIREBASE_STORAGE_BUCKET = "test-bucket";
process.env.FIRESTORE_EMULATOR_HOST = "localhost:8080"; // skips OAuth in the transport; requests are captured below

const fs = unwrap(await import("../lib/server/repo/firestore"));
const { firestoreStore: db, encodeValue, decodeValue } = fs;

console.log("Value codec");
const sample = { s: "a", n: 3, d: 1.5, b: true, z: null, arr: [1, "x", { k: 2 }], map: { deep: { v: false } }, when: new Date("2026-11-30T12:00:00.123Z") };
const decoded = decodeValue(encodeValue(sample)) as any;
assert.deepEqual(decoded, { ...sample, when: "2026-11-30T12:00:00.123Z" }); ok("round trip (int/double/bool/null/array/map; Timestamp -> ISO string)");
assert.deepEqual(encodeValue(7), { integerValue: "7" }); assert.deepEqual(encodeValue(7.25), { doubleValue: 7.25 }); ok("integers are sent as strings, doubles as numbers");
assert.deepEqual(decodeValue({ timestampValue: "2026-01-02T03:04:05.678912Z" }), "2026-01-02T03:04:05.678Z"); ok("microsecond timestamps are normalised to ms ISO");

console.log("Firestore request shapes (captured fetch)");
type Call = { method: string; url: string; body: any };
const calls: Call[] = [];
let respond: (c: Call) => { status?: number; json?: unknown } = () => ({ json: {} });
globalThis.fetch = (async (url: any, init: any) => {
  const call = { method: init?.method ?? "GET", url: String(url), body: init?.body ? JSON.parse(init.body) : undefined };
  calls.push(call);
  const r = respond(call);
  return new Response(JSON.stringify(r.json ?? {}), { status: r.status ?? 200, headers: { "content-type": "application/json" } });
}) as typeof fetch;
const last = () => calls[calls.length - 1];
const DB = "projects/test-proj/databases/(default)/documents";

respond = () => ({ status: 404, json: { error: { message: "NOT_FOUND" } } });
assert.equal(await db.get("users", "u1"), null); assert.equal(last().url, `http://localhost:8080/v1/${DB}/users/u1`); ok("get: 404 -> null");

respond = () => ({ json: { name: `${DB}/users/u1`, fields: { email: { stringValue: "a@x.io" }, n: { integerValue: "4" }, createdAt: { timestampValue: "2026-11-30T10:00:00Z" } } } });
assert.deepEqual(await db.get("users", "u1"), { id: "u1", email: "a@x.io", n: 4, createdAt: "2026-11-30T10:00:00.000Z" }); ok("get: decodes document, id from the path");

respond = () => ({ json: {} });
const id = await db.create("companies", { name: "Acme", createdAt: "2026-11-30T10:00:00.000Z", workerCount: 0, tags: ["a"] });
assert.equal(id.length, 20); assert.match(last().url, new RegExp(`/documents/companies\\?documentId=${id}$`));
assert.equal(last().body.fields.id.stringValue, id); assert.equal(last().body.fields.createdAt.timestampValue, "2026-11-30T10:00:00.000Z"); ok("create: client-generated 20-char id, stored as `id`, date fields become Timestamps");

respond = () => ({ json: [{ document: { name: `${DB}/workers/w1`, fields: { companyId: { stringValue: "c1" } } } }, { readTime: "x" }] });
const rows = await db.list("workers", [{ field: "companyId", op: "==", value: "c1" }, { field: "userId", op: "==", value: null }]);
assert.deepEqual(rows, [{ id: "w1", companyId: "c1" }]);
const q = last().body.structuredQuery; assert.equal(last().url, `http://localhost:8080/v1/${DB}:runQuery`);
assert.deepEqual(q.from, [{ collectionId: "workers" }]); assert.equal(q.where.compositeFilter.op, "AND");
assert.deepEqual(q.where.compositeFilter.filters[1].fieldFilter.value, { nullValue: null }); ok("list: AND of filters, null equality, rows without a document are skipped");
await db.list("users", [{ field: "email", op: "==", value: "a@x.io" }]); assert.equal(last().body.structuredQuery.where.fieldFilter.op, "EQUAL"); ok("list: single filter is not wrapped");
await db.list("blogs"); assert.equal(last().body.structuredQuery.where, undefined); ok("list: no filters -> whole collection");

await db.set("users", "u1", { role: "x" });
let w = last().body.writes[0]; assert.equal(w.update.name, `${DB}/users/u1`); assert.equal(w.updateMask, undefined); ok("set: no mask = replace the whole document");
await db.set("users", "u1", { lastLoginAt: "2026-11-30T10:00:00.000Z", walletAddress: null }, { merge: true });
w = last().body.writes[0]; assert.deepEqual(w.updateMask.fieldPaths, ["lastLoginAt", "walletAddress"]); assert.equal(w.currentDocument, undefined); ok("set merge: field mask, creates if missing");

await db.update("clients", "k1", { status: "active", updatedAt: "2026-11-30T10:00:00.000Z" });
w = last().body.writes[0]; assert.deepEqual(w.currentDocument, { exists: true }); assert.deepEqual(w.updateMask.fieldPaths, ["status", "updatedAt"]); ok("update: must exist, only listed fields change");

await db.increment("companies", "c1", "workerCount", 1);
w = last().body.writes[0]; assert.deepEqual(w.updateTransforms, [{ fieldPath: "workerCount", increment: { integerValue: "1" } }]); assert.deepEqual(w.currentDocument, { exists: true }); ok("increment: server-side atomic transform");
await db.arrayUnion("workers", "w1", "assignedClientIds", "u_k");
w = last().body.writes[0]; assert.deepEqual(w.updateTransforms[0].appendMissingElements, { values: [{ stringValue: "u_k" }] }); ok("arrayUnion: appendMissingElements");

await db.delete("users", "u1"); assert.equal(last().method, "DELETE"); ok("delete");

respond = () => ({ status: 403, json: { error: { message: "Missing or insufficient permissions." } } });
await assert.rejects(db.update("users", "u1", { a: 1 }), /Firestore POST failed \(403\): Missing or insufficient permissions/); ok("errors surface status and Google's message");

console.log("Cloud Storage signed URLs vs the official library (frozen clock)");
const { createSignedUrl } = unwrap(await import("../lib/server/storage/firebase"));
const { Storage } = unwrap(await import("@google-cloud/storage"));
const storage = new Storage({ projectId: "test-proj", credentials: { client_email: "tester@test-proj.iam.gserviceaccount.com", private_key: privateKey } });
const file = storage.bucket("test-bucket").file("documents/client/u k/üñí cøde (1).pdf");
const now = new Date("2027-03-01T12:34:56.000Z");

const mineUpload = await createSignedUrl({ method: "PUT", path: "documents/client/u k/üñí cøde (1).pdf", expiresSeconds: 600, now, headers: { "content-type": "application/pdf", "x-goog-content-length-range": "0,10485760" } });
const [theirsUpload] = await file.getSignedUrl({ version: "v4", action: "write", accessibleAt: now, expires: new Date(now.getTime() + 600_000), contentType: "application/pdf", extensionHeaders: { "x-goog-content-length-range": "0,10485760" } });
assert.equal(mineUpload, theirsUpload); ok("PUT (upload) URL is byte-identical to the official library's");

const disposition = `attachment; filename="my report.pdf"`;
const mineDownload = await createSignedUrl({ method: "GET", path: "documents/client/u k/üñí cøde (1).pdf", expiresSeconds: 60, now, query: { "response-content-disposition": disposition } });
const [theirsDownload] = await file.getSignedUrl({ version: "v4", action: "read", accessibleAt: now, expires: new Date(now.getTime() + 60_000), responseDisposition: disposition });
assert.equal(mineDownload, theirsDownload); ok("GET (download) URL with content-disposition is byte-identical");

console.log("\nALL REST ADAPTER CHECKS PASSED");
