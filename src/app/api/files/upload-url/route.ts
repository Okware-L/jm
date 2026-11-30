import { handle, readJson } from "@/lib/server/api";
import { rateLimit } from "@/lib/server/rate-limit";
import { requireProfile } from "@/lib/server/session";
import { createUploadTicket } from "@/lib/server/services/files";

export const dynamic = "force-dynamic";

export const POST = handle(async (req) => {
  rateLimit(req, "upload-url", 20);
  const { profile } = await requireProfile();
  return createUploadTicket(profile, await readJson(req));
});
