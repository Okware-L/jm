import { z } from "zod";
import { handle } from "@/lib/server/api";
import { rateLimit } from "@/lib/server/rate-limit";
import { requireProfile } from "@/lib/server/session";
import { getDownloadUrl } from "@/lib/server/services/files";

export const dynamic = "force-dynamic";

export const GET = handle(async (req) => {
  rateLimit(req, "download-url", 30);
  const documentId = z.string().trim().min(1).max(128).parse(new URL(req.url).searchParams.get("documentId"));
  const { profile } = await requireProfile();
  return getDownloadUrl(profile, documentId);
});
