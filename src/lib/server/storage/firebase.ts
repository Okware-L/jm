import "server-only";

import { getAccessToken, getServiceAccount, rsaSign, sha256Hex, toHex } from "../google-auth";
import type { FileStore } from "./types";

/**
 * Cloud Storage over its JSON API plus locally computed V4 signed URLs
 * (Web Crypto only), so it works on Node and on Cloudflare Workers.
 */
const SCOPE = "https://www.googleapis.com/auth/devstorage.full_control";
const HOST = "storage.googleapis.com";

const bucketName = () => {
  const name = process.env.FIREBASE_STORAGE_BUCKET ?? process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET;
  if (!name) throw new Error("FIREBASE_STORAGE_BUCKET is not configured.");
  return name;
};

/** RFC 3986 percent-encoding as required by V4 signing. */
const enc = (value: string) => encodeURIComponent(value).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);

const compactIso = (date: Date) => date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

interface SignOptions {
  method: "GET" | "PUT";
  path: string;
  expiresSeconds: number;
  headers?: Record<string, string>;
  query?: Record<string, string>;
  /** Injectable clock for tests. */
  now?: Date;
}

export async function createSignedUrl({ method, path, expiresSeconds, headers = {}, query = {}, now = new Date() }: SignOptions) {
  const account = getServiceAccount();
  if (!account) throw new Error("Service-account credentials are not configured.");

  const timestamp = compactIso(now);
  const scope = `${timestamp.slice(0, 8)}/auto/storage/goog4_request`;
  const allHeaders: Record<string, string> = { host: HOST };
  for (const [name, value] of Object.entries(headers)) allHeaders[name.toLowerCase()] = value;
  const signedHeaders = Object.keys(allHeaders).sort().join(";");

  const params: Record<string, string> = {
    ...query,
    "X-Goog-Algorithm": "GOOG4-RSA-SHA256",
    "X-Goog-Credential": `${account.client_email}/${scope}`,
    "X-Goog-Date": timestamp,
    "X-Goog-Expires": String(expiresSeconds),
    "X-Goog-SignedHeaders": signedHeaders,
  };
  const canonicalQuery = Object.keys(params).sort().map((key) => `${enc(key)}=${enc(params[key])}`).join("&");
  const canonicalHeaders = Object.keys(allHeaders).sort().map((name) => `${name}:${allHeaders[name].trim()}\n`).join("");
  const resource = `/${bucketName()}/${path.split("/").map(enc).join("/")}`;

  const canonicalRequest = [method, resource, canonicalQuery, canonicalHeaders, signedHeaders, "UNSIGNED-PAYLOAD"].join("\n");
  const stringToSign = ["GOOG4-RSA-SHA256", timestamp, scope, await sha256Hex(canonicalRequest)].join("\n");
  const signature = toHex(await rsaSign(stringToSign));

  return `https://${HOST}${resource}?${canonicalQuery}&X-Goog-Signature=${signature}`;
}

async function api(method: string, url: string, allow404 = false) {
  const response = await fetch(url, { method, headers: { Authorization: `Bearer ${await getAccessToken(SCOPE)}` }, cache: "no-store" });
  if (response.status === 404 && allow404) return null;
  if (!response.ok) throw new Error(`Cloud Storage ${method} failed (${response.status}).`);
  return response;
}

const objectUrl = (path: string) => `https://${HOST}/storage/v1/b/${bucketName()}/o/${encodeURIComponent(path)}`;

export const firebaseFileStore: FileStore = {
  async createUploadUrl(path, contentType, maxBytes) {
    const range = `0,${maxBytes}`;
    const url = await createSignedUrl({
      method: "PUT",
      path,
      expiresSeconds: 600,
      // GCS rejects any upload outside this range even if the client lies about its size.
      headers: { "content-type": contentType, "x-goog-content-length-range": range },
    });
    return { url, headers: { "Content-Type": contentType, "x-goog-content-length-range": range } };
  },

  async stat(path) {
    const response = await api("GET", objectUrl(path), true);
    if (!response) return null;
    const meta = (await response.json()) as { size?: string; contentType?: string };
    return { size: Number(meta.size ?? 0), contentType: String(meta.contentType ?? "") };
  },

  async sha256(path) {
    const response = await api("GET", `${objectUrl(path)}?alt=media`);
    return sha256Hex(await response!.arrayBuffer());
  },

  createDownloadUrl(path, ttlSeconds, fileName) {
    return createSignedUrl({
      method: "GET",
      path,
      expiresSeconds: ttlSeconds,
      query: { "response-content-disposition": `attachment; filename="${fileName.replace(/[^\w.\- ]/g, "_")}"` },
    });
  },

  async delete(path) {
    await api("DELETE", objectUrl(path), true);
  },
};
