import "server-only";

import { auth, currentUser } from "@clerk/nextjs/server";
import { headers } from "next/headers";
import { isIpAllowed, isSuperadminIdentity } from "./admin-access";

export type AdminDenial = "unauthenticated" | "ip" | "role";

/** Resolves to null when access is granted, otherwise the denial reason. */
export async function checkSuperadmin(): Promise<AdminDenial | null> {
  const { userId } = await auth();
  if (!userId) return "unauthenticated";

  if (!isIpAllowed(await headers())) return "ip";

  const user = await currentUser();
  const primary = user?.emailAddresses.find(
    (email) => email.id === user.primaryEmailAddressId
  );

  const allowed = isSuperadminIdentity({
    publicMetadata: user?.publicMetadata as Record<string, unknown> | undefined,
    primaryEmail: primary?.emailAddress,
    primaryEmailVerified: primary?.verification?.status === "verified",
  });

  return allowed ? null : "role";
}
