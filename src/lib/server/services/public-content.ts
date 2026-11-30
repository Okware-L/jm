import "server-only";

import { z } from "zod";
import { ApiError } from "../api";
import { repo } from "../repo";

/** Public create-only form collections. */
export const SUBMIT_KINDS = {
  contact: "contacts",
  jobApplication: "jobApplications",
  tenderApplication: "tenderApplications",
  airdropApplication: "airdropApplications",
  partnerApplication: "partnerApplications",
  petition: "petitions",
  testimonial: "testimonials",
  architectureApplication: "architectureApplications",
  acquisition: "acquisitionsData",
} as const;
export type SubmitKind = keyof typeof SUBMIT_KINDS;

const RESERVED = new Set(["id", "status", "timestamp", "createdAt", "updatedAt", "approved", "featured"]);

const value = z.union([z.string().max(8000), z.number(), z.boolean(), z.null(), z.array(z.string().max(500)).max(50)]);
const payload = z
  .record(z.string().regex(/^[A-Za-z][A-Za-z0-9_]{0,39}$/), value)
  .refine((o) => Object.keys(o).length <= 40, "Too many fields.");

const emailish = z.string().email().max(254);

/** Fields that must be present and valid per form. */
const REQUIRED: Partial<Record<SubmitKind, string[]>> = {
  contact: ["email"],
  petition: ["name", "email"],
  jobApplication: ["email"],
  tenderApplication: ["email"],
  partnerApplication: ["email"],
};

export function sanitizeSubmission(kind: SubmitKind, raw: unknown) {
  const parsed = payload.parse(raw);
  const clean: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(parsed)) {
    if (!RESERVED.has(key)) clean[key] = typeof val === "string" ? val.trim() : val;
  }
  for (const field of REQUIRED[kind] ?? []) {
    const val = clean[field];
    if (typeof val !== "string" || !val) throw new ApiError(400, `${field} is required.`);
    if (field === "email") emailish.parse(val);
  }
  if (typeof clean.email === "string") clean.email = clean.email.toLowerCase();
  return clean;
}

export async function createSubmission(kind: SubmitKind, raw: unknown) {
  const data = sanitizeSubmission(kind, raw);
  const now = new Date().toISOString();

  if (kind === "petition" && typeof data.email === "string") {
    const dupes = await repo.list("petitions", [{ field: "email", op: "==", value: data.email }]);
    if (dupes.length > 0) throw new ApiError(409, "This email has already signed the petition.");
  }

  const id = await repo.create(SUBMIT_KINDS[kind], {
    ...data,
    status: kind === "partnerApplication" ? "pending" : "new",
    timestamp: now,
    createdAt: now,
  });
  return { id };
}

/** Public reads. Nothing here may expose submitter PII. */
export const CONTENT_KINDS = ["blogs", "jobs", "tenders", "testimonials", "petitionCount"] as const;
export type ContentKind = (typeof CONTENT_KINDS)[number];

export async function readContent(kind: ContentKind, params: URLSearchParams) {
  switch (kind) {
    case "petitionCount": {
      const all = await repo.list("petitions");
      return { count: all.length };
    }
    case "testimonials": {
      const items = await repo.list<Record<string, unknown> & { createdAt?: string; timestamp?: string }>("testimonials");
      const limit = Math.min(Number(params.get("limit")) || 3, 20);
      const sorted = items.sort((a, b) =>
        String(b.createdAt ?? b.timestamp ?? "").localeCompare(String(a.createdAt ?? a.timestamp ?? ""))
      );
      // Strip contact fields; only display content is public.
      return { items: sorted.slice(0, limit).map(({ email: _e, phone: _p, ...safe }) => safe) };
    }
    case "blogs": {
      const slug = params.get("slug");
      const items = await repo.list<Record<string, unknown>>("blogs", slug ? [{ field: "slug", op: "==", value: slug }] : []);
      return { items };
    }
    case "jobs":
    case "tenders": {
      const id = params.get("id");
      if (id) {
        const item = await repo.get<Record<string, unknown>>(kind, id);
        if (!item) throw new ApiError(404, "Not found.");
        return { items: [item] };
      }
      return { items: await repo.list<Record<string, unknown>>(kind) };
    }
  }
}

/** Superadmin-managed collections (full CRUD). */
export const ADMIN_COLLECTIONS = [
  "contacts", "jobApplications", "tenderApplications", "airdropApplications", "partnerApplications",
  "petitions", "testimonials", "architectureApplications", "acquisitionsData",
  "blogs", "jobs", "tenders", "industries", "integrations", "transactions", "yield_pools",
] as const;
export type AdminCollection = (typeof ADMIN_COLLECTIONS)[number];

export function assertAdminCollection(name: string): AdminCollection {
  if (!(ADMIN_COLLECTIONS as readonly string[]).includes(name)) throw new ApiError(404, "Unknown collection.");
  return name as AdminCollection;
}
