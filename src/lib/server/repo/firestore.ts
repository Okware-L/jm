import "server-only";

import { getAccessToken, getProjectId } from "../google-auth";
import type { DocStore, Filter } from "./types";

/**
 * Firestore over its REST API (fetch only). The Firebase Admin SDK cannot run
 * on Cloudflare Workers (it uses eval/gRPC), so this adapter works everywhere.
 * Dates are returned as ISO strings; known date fields are stored as Timestamps.
 */
const SCOPE = "https://www.googleapis.com/auth/datastore";
const DATE_FIELDS = new Set(["createdAt", "updatedAt", "claimedAt", "dueAt", "signedAt", "lastLoginAt", "initializedAt"]);

type FirestoreValue = Record<string, unknown>;

// ── value codec ──────────────────────────────────────────────────────────────
export function encodeValue(value: unknown): FirestoreValue {
  if (value === null || value === undefined) return { nullValue: null };
  if (typeof value === "string") return { stringValue: value };
  if (typeof value === "boolean") return { booleanValue: value };
  if (typeof value === "number") return Number.isInteger(value) ? { integerValue: String(value) } : { doubleValue: value };
  if (value instanceof Date) return { timestampValue: value.toISOString() };
  if (Array.isArray(value)) return { arrayValue: { values: value.map(encodeValue) } };
  if (typeof value === "object") return { mapValue: { fields: encodeFields(value as Record<string, unknown>) } };
  throw new Error(`Unsupported Firestore value type: ${typeof value}`);
}

export function encodeFields(data: Record<string, unknown>): Record<string, FirestoreValue> {
  const fields: Record<string, FirestoreValue> = {};
  for (const [key, value] of Object.entries(data)) {
    if (value !== undefined) fields[key] = encodeValue(value);
  }
  return fields;
}

export function decodeValue(value: FirestoreValue): unknown {
  if ("nullValue" in value) return null;
  if ("stringValue" in value) return value.stringValue;
  if ("booleanValue" in value) return value.booleanValue;
  if ("integerValue" in value) return Number(value.integerValue);
  if ("doubleValue" in value) return Number(value.doubleValue);
  if ("timestampValue" in value) return new Date(String(value.timestampValue)).toISOString();
  if ("arrayValue" in value) return ((value.arrayValue as { values?: FirestoreValue[] }).values ?? []).map(decodeValue);
  if ("mapValue" in value) return decodeFields((value.mapValue as { fields?: Record<string, FirestoreValue> }).fields ?? {});
  if ("geoPointValue" in value) return value.geoPointValue;
  return value.referenceValue ?? value.bytesValue ?? null;
}

export function decodeFields(fields: Record<string, FirestoreValue>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, decodeValue(value)]));
}

/** Known date fields arrive as ISO strings; store them as real Timestamps. */
function denormalize(data: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(data).map(([key, value]) => {
      if (DATE_FIELDS.has(key) && typeof value === "string") {
        const parsed = new Date(value);
        return [key, Number.isNaN(parsed.getTime()) ? value : parsed];
      }
      return [key, value];
    })
  );
}

const fieldPath = (key: string) => (/^[A-Za-z_][A-Za-z0-9_]*$/.test(key) ? key : `\`${key.replace(/`/g, "\\`")}\``);

const AUTO_ID_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
function autoId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(20));
  return Array.from(bytes, (b) => AUTO_ID_CHARS[b % AUTO_ID_CHARS.length]).join("");
}

// ── transport ────────────────────────────────────────────────────────────────
const emulator = () => process.env.FIRESTORE_EMULATOR_HOST;
const apiRoot = () => (emulator() ? `http://${emulator()}/v1` : "https://firestore.googleapis.com/v1");
const dbPath = () => `projects/${getProjectId()}/databases/(default)/documents`;
const docName = (collection: string, id: string) => `${dbPath()}/${collection}/${id}`;

export class FirestoreError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function call(method: string, path: string, body?: unknown, options: { allow404?: boolean } = {}) {
  const token = emulator() ? "owner" : await getAccessToken(SCOPE);
  const response = await fetch(`${apiRoot()}/${path}`, {
    method,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });
  if (response.status === 404 && options.allow404) return null;
  if (!response.ok) {
    const detail = ((await response.json().catch(() => null)) as { error?: { message?: string } } | null)?.error?.message;
    throw new FirestoreError(response.status, `Firestore ${method} failed (${response.status}): ${detail ?? "unknown error"}`);
  }
  return response.json().catch(() => ({}));
}

const commit = (writes: unknown[]) => call("POST", `${dbPath()}:commit`, { writes });

const OPS = { "==": "EQUAL", in: "IN", "array-contains": "ARRAY_CONTAINS" } as const;

function filterToQuery(filter: Filter) {
  const value =
    filter.op === "in" ? { arrayValue: { values: (filter.value as unknown[]).map(encodeValue) } } : encodeValue(filter.value);
  return { fieldFilter: { field: { fieldPath: filter.field }, op: OPS[filter.op], value } };
}

const toDoc = <T>(doc: { name: string; fields?: Record<string, FirestoreValue> }) =>
  ({ id: doc.name.split("/").pop() as string, ...decodeFields(doc.fields ?? {}) }) as T;

export const firestoreStore: DocStore = {
  async get<T>(collection: string, id: string) {
    const doc = await call("GET", `${dbPath()}/${collection}/${encodeURIComponent(id)}`, undefined, { allow404: true });
    return doc ? toDoc<T>(doc) : null;
  },

  async list<T>(collection: string, filters: Filter[] = []) {
    const where =
      filters.length === 0
        ? undefined
        : filters.length === 1
          ? filterToQuery(filters[0])
          : { compositeFilter: { op: "AND", filters: filters.map(filterToQuery) } };
    const rows = (await call("POST", `${dbPath()}:runQuery`, {
      structuredQuery: { from: [{ collectionId: collection }], ...(where ? { where } : {}) },
    })) as { document?: { name: string; fields?: Record<string, FirestoreValue> } }[];
    return rows.filter((row) => row.document).map((row) => toDoc<T>(row.document!));
  },

  async create(collection, data) {
    const id = autoId();
    await call("POST", `${dbPath()}/${collection}?documentId=${id}`, { fields: encodeFields({ ...denormalize(data), id }) });
    return id;
  },

  async set(collection, id, data, options) {
    const fields = encodeFields(denormalize(data));
    await commit([
      {
        update: { name: docName(collection, id), fields },
        // Without a mask the document is replaced; with one, only the listed fields change (and it is created if missing).
        ...(options?.merge ? { updateMask: { fieldPaths: Object.keys(fields).map(fieldPath) } } : {}),
      },
    ]);
  },

  async update(collection, id, patch) {
    const fields = encodeFields(denormalize(patch));
    await commit([
      {
        update: { name: docName(collection, id), fields },
        updateMask: { fieldPaths: Object.keys(fields).map(fieldPath) },
        currentDocument: { exists: true },
      },
    ]);
  },

  async increment(collection, id, field, by) {
    await commit([
      {
        update: { name: docName(collection, id) },
        updateMask: { fieldPaths: [] },
        updateTransforms: [{ fieldPath: fieldPath(field), increment: { integerValue: String(by) } }],
        currentDocument: { exists: true },
      },
    ]);
  },

  async arrayUnion(collection, id, field, value) {
    await commit([
      {
        update: { name: docName(collection, id) },
        updateMask: { fieldPaths: [] },
        updateTransforms: [{ fieldPath: fieldPath(field), appendMissingElements: { values: [encodeValue(value)] } }],
        currentDocument: { exists: true },
      },
    ]);
  },

  async delete(collection, id) {
    await call("DELETE", `${dbPath()}/${collection}/${encodeURIComponent(id)}`);
  },
};
