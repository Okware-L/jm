import { ApiError, handle } from "@/lib/server/api";
import { repo } from "@/lib/server/repo";
import { checkSuperadmin } from "@/lib/server/require-superadmin";
import type { AuditLogRecord } from "@/lib/platform";

export const dynamic = "force-dynamic";

/** Read-only by design: there is deliberately no write or delete path for audit logs. */
export const GET = handle(async (req) => {
  const denial = await checkSuperadmin();
  if (denial) throw new ApiError(denial === "unauthenticated" ? 401 : 403, "Administrator access required.");

  const limit = Math.min(Number(new URL(req.url).searchParams.get("limit")) || 500, 1000);
  const logs = await repo.list<AuditLogRecord>("auditLogs");
  logs.sort((a, b) => String(b.createdAt ?? "").localeCompare(String(a.createdAt ?? "")));
  return { items: logs.slice(0, limit) };
});
