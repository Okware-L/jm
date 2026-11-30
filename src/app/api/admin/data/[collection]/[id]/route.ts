import { ApiError, handle, readJson } from "@/lib/server/api";
import { repo } from "@/lib/server/repo";
import { checkSuperadmin } from "@/lib/server/require-superadmin";
import { assertAdminCollection } from "@/lib/server/services/public-content";
import { stripSecretsPlaceholder } from "@/lib/server/services/admin-data";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ collection: string; id: string }> };

async function guard() {
  const denial = await checkSuperadmin();
  if (denial) throw new ApiError(denial === "unauthenticated" ? 401 : 403, "Administrator access required.");
}

export const PATCH = handle(async (req, ctx: Ctx) => {
  await guard();
  const { collection, id } = await ctx.params;
  const name = assertAdminCollection(collection);
  const body = stripSecretsPlaceholder(await readJson(req));
  delete (body as Record<string, unknown>).id;
  // set+merge so settings docs (e.g. integrations) can be created on first save.
  await repo.set(name, id, { ...body, updatedAt: new Date().toISOString() }, { merge: true });
  return { ok: true };
});

export const DELETE = handle(async (_req, ctx: Ctx) => {
  await guard();
  const { collection, id } = await ctx.params;
  await repo.delete(assertAdminCollection(collection), id);
  return { ok: true };
});
