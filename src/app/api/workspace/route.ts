import { handle } from "@/lib/server/api";
import { requireProfile } from "@/lib/server/session";
import { getWorkspaceBundle } from "@/lib/server/services/workspace";

export const dynamic = "force-dynamic";

export const GET = handle(async () => {
  const { profile } = await requireProfile();
  return { bundle: await getWorkspaceBundle(profile) };
});
