import { z } from "zod";
import { handle } from "@/lib/server/api";
import { requireProfile } from "@/lib/server/session";
import { getSignatureChallenge } from "@/lib/server/services/workflow";

export const dynamic = "force-dynamic";

/** The exact message a wallet must sign for one of the caller's pending signatures. */
export const GET = handle(async (req) => {
  const signatureId = z.string().trim().min(1).max(128).parse(new URL(req.url).searchParams.get("signatureId"));
  const { identity, profile } = await requireProfile();
  return getSignatureChallenge(identity, profile, signatureId);
});
