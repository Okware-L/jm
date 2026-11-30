import "server-only";

/**
 * Server-only admin access helpers.
 *
 * Superadmin is determined ONLY on the server, from either:
 *   1. Clerk `publicMetadata.platformRole === "superadmin"` (set via the Clerk
 *      dashboard / backend API — users cannot edit publicMetadata), or
 *   2. A verified primary email listed in the server-only ADMIN_EMAILS env var
 *      (bootstrap path for the first admin).
 *
 * Optionally, ADMIN_IP_ALLOWLIST restricts the admin surface to listed IPs.
 */

function csv(value: string | undefined): string[] {
  return (value ?? "")
    .split(",")
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
}

export function getAdminEmails(): string[] {
  return csv(process.env.ADMIN_EMAILS);
}

export function getAdminIpAllowlist(): string[] {
  return csv(process.env.ADMIN_IP_ALLOWLIST);
}

/**
 * Only trust headers set by the hosting platform's edge. A raw first
 * x-forwarded-for entry can be spoofed by the client, so it is a last resort.
 */
export function getClientIp(headers: Headers): string {
  return (
    headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() ||
    headers.get("cf-connecting-ip") ||
    headers.get("x-real-ip") ||
    headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown"
  ).toLowerCase();
}

/** Fails closed only when an allowlist is configured; open when none is set. */
export function isIpAllowed(headers: Headers): boolean {
  const allowlist = getAdminIpAllowlist();
  if (allowlist.length === 0) return true;
  return allowlist.includes(getClientIp(headers));
}

export function isSuperadminIdentity(input: {
  publicMetadata?: Record<string, unknown> | null;
  primaryEmail?: string | null;
  primaryEmailVerified?: boolean;
}): boolean {
  if (input.publicMetadata?.platformRole === "superadmin") return true;

  const email = input.primaryEmail?.toLowerCase();
  return Boolean(
    email && input.primaryEmailVerified && getAdminEmails().includes(email)
  );
}
