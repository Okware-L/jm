import "server-only";

import { ApiError } from "../api";

const MASK = "••••••••";

/** Never send stored third-party secrets back to the browser in full. */
export function maskSecrets(collection: string, item: Record<string, unknown>) {
  if (collection === "integrations" && typeof item.apiKey === "string" && item.apiKey) {
    return { ...item, apiKey: `${MASK}${item.apiKey.slice(-4)}` };
  }
  return item;
}

/** A masked placeholder echoed back by the UI must never overwrite the real secret. */
export function stripSecretsPlaceholder(raw: unknown): Record<string, unknown> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new ApiError(400, "Body must be an object.");
  const body = { ...(raw as Record<string, unknown>) };
  if (typeof body.apiKey === "string" && body.apiKey.startsWith(MASK)) delete body.apiKey;
  return body;
}
