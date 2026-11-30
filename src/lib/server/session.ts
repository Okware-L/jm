import "server-only";

import { auth, clerkClient } from "@clerk/nextjs/server";
import { ApiError } from "./api";
import { isSuperadminIdentity } from "./admin-access";
import { repo } from "./repo";
import {
  deriveEffectiveUserRole,
  normalizeOrgRole,
  normalizePlatformRole,
  type OrgMembershipRole,
  type PlatformRole,
} from "../domain-access";
import type { CompanyMembershipRecord, CompanyRecord, WorkerRecord } from "../platform";
import type { UserProfile, UserRole } from "../auth";

/** Verified identity from Clerk. Nothing here comes from the request body. */
export interface Identity {
  userId: string;
  email: string;
  emailVerified: boolean;
  displayName: string;
  imageUrl: string | null;
  orgId: string | null;
  orgRole: string | null;
  isSuperadmin: boolean;
  /** Wallets Clerk has verified by signature, lowercase 0x addresses. */
  wallets: string[];
}

export async function requireIdentity(): Promise<Identity> {
  const { userId, orgId, orgRole } = await auth();
  if (!userId) throw new ApiError(401, "Sign in required.");

  const client = await clerkClient();
  const user = await client.users.getUser(userId);
  const primary = user.emailAddresses.find((item) => item.id === user.primaryEmailAddressId);
  const email = (primary?.emailAddress ?? "").toLowerCase();
  const emailVerified = primary?.verification?.status === "verified";

  return {
    userId,
    email,
    emailVerified,
    displayName: [user.firstName, user.lastName].filter(Boolean).join(" ") || user.username || email.split("@")[0] || "User",
    imageUrl: user.imageUrl ?? null,
    orgId: orgId ?? null,
    orgRole: orgRole ?? null,
    wallets: user.web3Wallets
      .filter((wallet) => wallet.verification?.status === "verified")
      .map((wallet) => wallet.web3Wallet.toLowerCase()),
    isSuperadmin: isSuperadminIdentity({
      publicMetadata: user.publicMetadata as Record<string, unknown>,
      primaryEmail: email,
      primaryEmailVerified: emailVerified,
    }),
  };
}

interface StoredUser {
  id: string;
  email?: string;
  displayName?: string;
  platformRole?: string | null;
  orgRole?: string | null;
  role?: string | null;
  status?: UserProfile["status"];
  companyId?: string | null;
  entityId?: string | null;
  clerkOrganizationId?: string | null;
  photoURL?: string | null;
  walletAddress?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
  companyName?: string;
  registrationNumber?: string;
  industry?: string;
}

async function claimInvitation(identity: Identity): Promise<StoredUser | null> {
  // Only a Clerk-verified email may claim an invitation.
  if (!identity.emailVerified || !identity.email) return null;

  const invites = await repo.list<CompanyMembershipRecord>("companyMemberships", [
    { field: "inviteEmail", op: "==", value: identity.email },
    { field: "status", op: "==", value: "pending" },
  ]);
  const invite = invites.find((item) => !item.userId);
  if (!invite) return null;

  const orgRole: OrgMembershipRole =
    normalizeOrgRole(invite.orgRole) ?? (invite.role === "company_admin" ? "org:admin" : "org:worker");
  const now = new Date().toISOString();

  const stored: StoredUser = {
    id: identity.userId,
    email: identity.email,
    displayName: identity.displayName,
    platformRole: "company_user",
    orgRole,
    role: orgRole === "org:admin" ? "company_admin" : "worker",
    status: "active",
    companyId: invite.companyId,
    clerkOrganizationId: invite.clerkOrganizationId ?? null,
    photoURL: identity.imageUrl,
    createdAt: now,
    updatedAt: now,
  };

  await repo.set("users", identity.userId, { ...stored, lastLoginAt: now });
  await repo.update("companyMemberships", invite.id, {
    userId: identity.userId,
    status: "active",
    claimedAt: now,
    updatedAt: now,
  });

  const workers = await repo.list<WorkerRecord>("workers", [
    { field: "companyId", op: "==", value: invite.companyId },
    { field: "email", op: "==", value: invite.inviteEmail },
  ]);
  if (workers[0]) {
    await repo.update("workers", workers[0].id, {
      userId: identity.userId,
      status: "active",
      inviteStatus: "accepted",
      clerkOrganizationId: invite.clerkOrganizationId ?? null,
      updatedAt: now,
    });
  }

  return stored;
}

/**
 * Resolves the caller's platform profile entirely server-side.
 * Superadmin is NEVER read from a stored document: it comes from the verified
 * Clerk identity only, so a stale or tampered `users` doc cannot grant it.
 */
export async function resolveProfile(identity: Identity): Promise<UserProfile | null> {
  let stored = await repo.get<StoredUser>("users", identity.userId);

  if (!stored && !identity.isSuperadmin) {
    stored = await claimInvitation(identity);
  }

  if (!stored && !identity.isSuperadmin) return null;

  const storedRole = normalizePlatformRole(stored?.platformRole ?? stored?.role);
  const platformRole: PlatformRole = identity.isSuperadmin
    ? "superadmin"
    : storedRole === "superadmin"
      ? null // stored superadmin without a verified identity is revoked
      : storedRole;

  const orgRole = identity.isSuperadmin
    ? null
    : normalizeOrgRole(identity.orgRole) ?? normalizeOrgRole(stored?.orgRole ?? stored?.role);

  let companyId = stored?.companyId ?? undefined;
  if (identity.orgId) {
    const companies = await repo.list<CompanyRecord>("companies", [
      { field: "clerkOrganizationId", op: "==", value: identity.orgId },
    ]);
    companyId = companies[0]?.id ?? companyId;
  }

  const role: UserRole = deriveEffectiveUserRole(platformRole, orgRole);

  // Mirror the verified wallet onto our records so other features can read it without calling Clerk.
  const primaryWallet = identity.wallets[0] ?? null;
  const walletPatch = { lastLoginAt: new Date().toISOString(), ...(stored && (stored.walletAddress ?? null) !== primaryWallet ? { walletAddress: primaryWallet } : {}) };
  await repo.set("users", identity.userId, walletPatch, { merge: true }).catch(() => undefined);
  if (primaryWallet && platformRole === "funding_recipient") {
    await repo.update("fundingRecipients", identity.userId, { walletAddress: primaryWallet, updatedAt: new Date().toISOString() }).catch(() => undefined);
  }

  return {
    uid: identity.userId,
    email: stored?.email || identity.email,
    displayName: stored?.displayName || identity.displayName,
    photoURL: stored?.photoURL || identity.imageUrl || undefined,
    role,
    platformRole,
    orgRole,
    status: stored?.status ?? "active",
    companyId,
    entityId: stored?.entityId ?? undefined,
    clerkOrganizationId: identity.orgId ?? stored?.clerkOrganizationId ?? null,
    walletAddresses: identity.wallets,
    createdAt: stored?.createdAt ?? null,
    updatedAt: stored?.updatedAt ?? null,
    companyName: stored?.companyName,
    registrationNumber: stored?.registrationNumber,
    industry: stored?.industry,
  };
}

/** Requires an active, role-bearing profile. */
export async function requireProfile(allowed?: NonNullable<UserRole>[]): Promise<{ identity: Identity; profile: UserProfile }> {
  const identity = await requireIdentity();
  const profile = await resolveProfile(identity);

  if (!profile) throw new ApiError(403, "No platform profile. Complete registration first.");
  if (profile.status === "suspended" || profile.status === "rejected") {
    throw new ApiError(403, "This account is not active.");
  }
  if (allowed && (!profile.role || !allowed.includes(profile.role))) {
    throw new ApiError(403, "You do not have permission to do this.");
  }
  return { identity, profile };
}
