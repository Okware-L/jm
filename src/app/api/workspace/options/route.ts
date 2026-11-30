import { z } from "zod";
import { handle } from "@/lib/server/api";
import { requireProfile } from "@/lib/server/session";
import { getDialogOptions } from "@/lib/server/services/mutations";
import { WORKFLOW_OPTION_KINDS, getWorkflowOptions, type WorkflowOptionKind } from "@/lib/server/services/workflow";

export const dynamic = "force-dynamic";

export const GET = handle(async (req) => {
  const kind = z
    .enum(["document", "assignment", "request", ...WORKFLOW_OPTION_KINDS])
    .parse(new URL(req.url).searchParams.get("kind"));
  const { identity, profile } = await requireProfile();

  if ((WORKFLOW_OPTION_KINDS as readonly string[]).includes(kind)) {
    return getWorkflowOptions(identity, profile, kind as WorkflowOptionKind);
  }
  return getDialogOptions(profile, kind);
});
