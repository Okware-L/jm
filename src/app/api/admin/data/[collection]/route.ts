import { ApiError, handle, readJson } from "@/lib/server/api";
import { repo } from "@/lib/server/repo";
import { checkSuperadmin } from "@/lib/server/require-superadmin";
import { assertAdminCollection } from "@/lib/server/services/public-content";
import { maskSecrets, stripSecretsPlaceholder } from "@/lib/server/services/admin-data";

export const dynamic = "force-dynamic";

async function guard() {
  const denial = await checkSuperadmin();
  if (denial) throw new ApiError(denial === "unauthenticated" ? 401 : 403, "Administrator access required.");
}

export const GET = handle(async (_req, ctx: { params: Promise<{ collection: string }> }) => {
  await guard();
  const collection = assertAdminCollection((await ctx.params).collection);
  const items = await repo.list<Record<string, unknown>>(collection);
  return { items: items.map((item) => maskSecrets(collection, item)) };
});

export const POST = handle(async (req, ctx: { params: Promise<{ collection: string }> }) => {
  await guard();
  const collection = assertAdminCollection((await ctx.params).collection);
  const body = stripSecretsPlaceholder(await readJson(req));
  const now = new Date().toISOString();
  const id = await repo.create(collection, { ...body, createdAt: now, updatedAt: now });
  return { id };
});
