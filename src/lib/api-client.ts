/** Thin fetch wrapper for the app's own API. Surfaces server error messages. */
export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
    cache: "no-store",
  });

  const data = (await response.json().catch(() => ({}))) as { error?: string } & T;
  if (!response.ok) {
    throw new Error(data.error || `Request failed (${response.status}).`);
  }
  return data;
}

/** Registers the signed-in user. Identity comes from the session, never the payload. */
export function registerAccount(kind: "company" | "client" | "funding", payload: object) {
  return apiFetch(`/api/register/${kind}`, { method: "POST", body: JSON.stringify(payload) });
}

export type PublicForm =
  | "contact" | "jobApplication" | "tenderApplication" | "airdropApplication" | "partnerApplication"
  | "petition" | "testimonial" | "architectureApplication" | "acquisition";

/** Public form submission. The server adds status/timestamps and validates the payload. */
export function submitForm(kind: PublicForm, data: object) {
  return apiFetch<{ id: string }>(`/api/public/submit/${kind}`, { method: "POST", body: JSON.stringify(data) });
}

export async function readContent<T = Record<string, unknown>>(
  kind: "blogs" | "jobs" | "tenders" | "testimonials",
  params: Record<string, string> = {}
) {
  const qs = new URLSearchParams(params).toString();
  const { items } = await apiFetch<{ items: T[] }>(`/api/public/content/${kind}${qs ? `?${qs}` : ""}`);
  return items;
}

/** Superadmin data access (server enforces role + IP on every call). */
export const adminData = {
  list: async <T = Record<string, unknown> & { id: string }>(collection: string) =>
    (await apiFetch<{ items: T[] }>(`/api/admin/data/${collection}`)).items,
  create: (collection: string, data: object) =>
    apiFetch<{ id: string }>(`/api/admin/data/${collection}`, { method: "POST", body: JSON.stringify(data) }),
  update: (collection: string, id: string, data: object) =>
    apiFetch(`/api/admin/data/${collection}/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify(data) }),
  remove: (collection: string, id: string) =>
    apiFetch(`/api/admin/data/${collection}/${encodeURIComponent(id)}`, { method: "DELETE" }),
};
