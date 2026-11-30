import "server-only";

/**
 * Google service-account auth using only Web Crypto + fetch, so it runs on
 * Node AND on Cloudflare Workers (the Firebase Admin SDK relies on eval and
 * gRPC, which Workers do not allow).
 */
interface ServiceAccount {
  client_email: string;
  private_key: string;
  project_id?: string;
}

export function getServiceAccount(): ServiceAccount | null {
  const json = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (json) {
    const parsed = JSON.parse(json) as ServiceAccount;
    return { client_email: parsed.client_email, private_key: parsed.private_key, project_id: parsed.project_id };
  }
  if (process.env.FIREBASE_PRIVATE_KEY && process.env.FIREBASE_CLIENT_EMAIL) {
    return {
      client_email: process.env.FIREBASE_CLIENT_EMAIL,
      private_key: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n"),
      project_id: process.env.FIREBASE_PROJECT_ID,
    };
  }
  return null;
}

export function getProjectId(): string {
  const id =
    getServiceAccount()?.project_id ?? process.env.FIREBASE_PROJECT_ID ?? process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if (!id) throw new Error("Firebase project id is not configured.");
  return id;
}

const encoder = new TextEncoder();

export function base64Url(input: ArrayBuffer | Uint8Array | string): string {
  const bytes = typeof input === "string" ? encoder.encode(input) : new Uint8Array(input);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export const toHex = (buffer: ArrayBuffer) =>
  Array.from(new Uint8Array(buffer), (byte) => byte.toString(16).padStart(2, "0")).join("");

export async function sha256Hex(data: string | ArrayBuffer | Uint8Array): Promise<string> {
  const bytes = typeof data === "string" ? encoder.encode(data) : data;
  return toHex(await crypto.subtle.digest("SHA-256", bytes as BufferSource));
}

let keyPromise: Promise<CryptoKey> | null = null;
let keySource = "";

function signingKey(pem: string): Promise<CryptoKey> {
  if (!keyPromise || keySource !== pem) {
    keySource = pem;
    const der = Uint8Array.from(atob(pem.replace(/-----[^-]+-----/g, "").replace(/\s+/g, "")), (c) => c.charCodeAt(0));
    keyPromise = crypto.subtle.importKey("pkcs8", der, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  }
  return keyPromise;
}

/** RSASSA-PKCS1-v1_5 / SHA-256 signature with the service-account key. */
export async function rsaSign(data: string): Promise<ArrayBuffer> {
  const account = getServiceAccount();
  if (!account) throw new Error("Service-account credentials are not configured.");
  return crypto.subtle.sign("RSASSA-PKCS1-v1_5", await signingKey(account.private_key), encoder.encode(data));
}

const tokens = new Map<string, { token: string; expiresAt: number }>();
const inflight = new Map<string, Promise<string>>();

/** OAuth2 access token for the given scope (cached until shortly before expiry). */
export async function getAccessToken(scope: string): Promise<string> {
  const cached = tokens.get(scope);
  if (cached && cached.expiresAt > Date.now() + 60_000) return cached.token;
  const pending = inflight.get(scope);
  if (pending) return pending;

  const request = (async () => {
    const account = getServiceAccount();
    if (!account) throw new Error("Service-account credentials are not configured.");

    const iat = Math.floor(Date.now() / 1000);
    const header = base64Url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
    const claims = base64Url(
      JSON.stringify({ iss: account.client_email, scope, aud: "https://oauth2.googleapis.com/token", iat, exp: iat + 3600 })
    );
    const unsigned = `${header}.${claims}`;
    const assertion = `${unsigned}.${base64Url(await rsaSign(unsigned))}`;

    const response = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion }),
      cache: "no-store",
    });
    if (!response.ok) throw new Error(`Google auth failed (${response.status}).`);
    const data = (await response.json()) as { access_token: string; expires_in: number };
    tokens.set(scope, { token: data.access_token, expiresAt: Date.now() + data.expires_in * 1000 });
    return data.access_token;
  })().finally(() => inflight.delete(scope));

  inflight.set(scope, request);
  return request;
}
