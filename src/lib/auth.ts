import { useEffect, useState } from "react";
import { useAuth, useClerk, useUser } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { apiFetch } from "./api-client";

export type UserRole =
  | "company_admin"
  | "worker"
  | "client"
  | "superadmin"
  | "funding_recipient"
  | null;

export type PlatformRole = "company_user" | "client" | "superadmin" | "funding_recipient" | null;
export type OrgMembershipRole = "org:admin" | "org:worker" | null;

export type UserStatus =
  | "active"
  | "registered"
  | "pending"
  | "approved"
  | "rejected"
  | "suspended"
  | null;

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  role: UserRole;
  platformRole?: PlatformRole;
  orgRole?: OrgMembershipRole;
  status: UserStatus;
  companyId?: string;
  entityId?: string;
  clerkOrganizationId?: string | null;
  /** Verified wallet addresses linked to this account (lowercase). */
  walletAddresses?: string[];
  createdAt: string | null;
  updatedAt: string | null;
  companyName?: string;
  registrationNumber?: string;
  industry?: string;
}

export type AuthState =
  | "loading"
  | "unauthenticated"
  | "no_profile"
  | "active"
  | "registered"
  | "pending"
  | "approved"
  | "rejected"
  | "suspended";

// ── Core hooks ────────────────────────────────────────────────────────────────

export function useAuthState() {
  const [state, setState] = useState<AuthState>("loading");
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const { isLoaded, isSignedIn, orgId, orgRole } = useAuth();
  const { user } = useUser();

  useEffect(() => {
    let cancelled = false;

    async function load() {
      if (!isLoaded) {
        if (!cancelled) setState("loading");
        return;
      }

      if (!isSignedIn || !user) {
        if (!cancelled) {
          setState("unauthenticated");
          setProfile(null);
        }
        return;
      }

      try {
        // The server resolves identity, roles and company scope. The browser
        // never reads or writes the user record directly.
        const { profile: resolved } = await apiFetch<{ profile: UserProfile | null }>("/api/me");
        if (cancelled) return;

        if (!resolved) {
          setState("no_profile");
          setProfile(null);
          return;
        }

        setProfile(resolved);
        setState((resolved.status as AuthState) ?? "active");
      } catch {
        if (!cancelled) {
          setState("unauthenticated");
          setProfile(null);
        }
      }
    }

    void load();

    return () => {
      cancelled = true;
    };
    // orgId/orgRole changes (switching organization) must refetch the profile.
  }, [isLoaded, isSignedIn, orgId, orgRole, user]);

  return { state, user, profile };
}

export function useRequireAuth() {
  const { state, user, profile } = useAuthState();
  const router = useRouter();

  useEffect(() => {
    if (state === "loading") return;
    if (state === "unauthenticated") { router.replace("/signin"); return; }
    if (state === "no_profile")      { router.replace("/register"); return; }
  }, [state, router]);

  return { state, user, profile };
}

export function useRequireRole(allowedRoles: NonNullable<UserRole>[]) {
  const authState = useRequireAuth();
  const router = useRouter();

  useEffect(() => {
    if (authState.state === "loading" || !authState.profile) return;
    const effectiveRole = authState.profile.role;

    if (!effectiveRole || !allowedRoles.includes(effectiveRole as NonNullable<UserRole>)) {
      router.replace("/dashboard");
    }
  }, [allowedRoles, authState.profile, authState.state, router]);

  return authState;
}

export const ROLE_LABELS: Record<NonNullable<UserRole>, string> = {
  company_admin:     "Company Admin",
  worker:            "Account Manager",
  client:            "Client",
  superadmin:        "Superadmin",
  funding_recipient: "Funding Recipient",
};

export function usePlatformSignOut() {
  const { signOut } = useClerk();

  return async () => {
    await signOut({ redirectUrl: "/signin" });
  };
}
