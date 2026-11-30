import { handle } from "@/lib/server/api";
import { requireIdentity, resolveProfile } from "@/lib/server/session";

export const dynamic = "force-dynamic";

/**
 * The caller's server-resolved profile (or null when registration is needed).
 * Wallets are link-only: an account with no verified email can sign in but
 * cannot hold a platform profile, so it is told to add and verify an email.
 */
export const GET = handle(async () => {
  const identity = await requireIdentity();
  const profile = await resolveProfile(identity);
  return { profile, needsVerifiedEmail: !profile && !identity.isSuperadmin && !identity.emailVerified };
});
