import "server-only";

import { repo } from "../repo";
import type { AuditLogInput } from "../../platform";

export async function recordAuditLog(input: AuditLogInput) {
  await repo.create("auditLogs", {
    actorUserId: input.actorUserId,
    action: input.action,
    entityType: input.entityType,
    entityId: input.entityId,
    companyId: input.companyId ?? null,
    metadata: input.metadata ?? {},
    createdAt: new Date().toISOString(),
  });
}
