import { ApiError, handle } from "@/lib/server/api";
import { CONTENT_KINDS, readContent, type ContentKind } from "@/lib/server/services/public-content";

export const dynamic = "force-dynamic";

export const GET = handle(async (req, ctx: { params: Promise<{ kind: string }> }) => {
  const { kind } = await ctx.params;
  if (!(CONTENT_KINDS as readonly string[]).includes(kind)) throw new ApiError(404, "Unknown content.");
  return readContent(kind as ContentKind, new URL(req.url).searchParams);
});
