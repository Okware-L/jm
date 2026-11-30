import { ApiError, handle, readJson } from "@/lib/server/api";
import { rateLimit } from "@/lib/server/rate-limit";
import { SUBMIT_KINDS, createSubmission, type SubmitKind } from "@/lib/server/services/public-content";

export const dynamic = "force-dynamic";

export const POST = handle(async (req, ctx: { params: Promise<{ kind: string }> }) => {
  const { kind } = await ctx.params;
  if (!(kind in SUBMIT_KINDS)) throw new ApiError(404, "Unknown form.");
  rateLimit(req, `submit:${kind}`, 6);
  return createSubmission(kind as SubmitKind, await readJson(req));
});
