import { handle, readJson } from "@/lib/server/api";
import { requireIdentity } from "@/lib/server/session";
import { registerCompany } from "@/lib/server/services/registration";

export const dynamic = "force-dynamic";

export const POST = handle(async (req) => {
  const identity = await requireIdentity();
  return registerCompany(identity, await readJson(req));
});
