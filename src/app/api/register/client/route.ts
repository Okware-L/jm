import { handle, readJson } from "@/lib/server/api";
import { requireIdentity } from "@/lib/server/session";
import { registerClient } from "@/lib/server/services/registration";

export const dynamic = "force-dynamic";

export const POST = handle(async (req) => {
  const identity = await requireIdentity();
  return registerClient(identity, await readJson(req));
});
