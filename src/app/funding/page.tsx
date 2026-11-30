"use client";

import LoadingScreen from "@/components/ds/LoadingScreen";
import RoleWorkspaceShell from "@/components/RoleWorkspaceShell";
import WorkspaceStatus from "@/components/workspace/WorkspaceStatus";
import type { UserProfile } from "@/lib/auth";
import { useRequireRole } from "@/lib/auth";
import { useWorkspaceActions } from "@/lib/workspace-actions";
import { useWorkspaceData } from "@/lib/workspace-data";

export default function FundingPage() {
  const { state, profile } = useRequireRole(["funding_recipient"]);

  if (state === "loading" || !profile) {
    return <LoadingScreen label="Opening funding workspace" />;
  }

  return <FundingWorkspace profile={profile} />;
}

function FundingWorkspace({ profile }: { profile: UserProfile }) {
  const { workspace, loading, error, reload } = useWorkspaceData("funding_recipient", profile);
  const {
    busyAction,
    notice,
    dialog,
    closeDialog,
    submitDialog,
    updateDialogValue,
    handlePrimaryAction,
    handleTableAction,
  } = useWorkspaceActions({
    role: "funding_recipient",
    profile,
    reload,
  });

  if (loading) {
    return <LoadingScreen label="Loading live funding record" />;
  }

  if (error || !workspace) {
    return <WorkspaceStatus kind={error ? "error" : "empty"} message={error} onRetry={reload} />;
  }

  return (
    <RoleWorkspaceShell
      eyebrow={workspace.eyebrow}
      title={workspace.title}
      subtitle={workspace.subtitle}
      stats={workspace.stats}
      sections={workspace.sections}
      charts={workspace.charts}
      tables={workspace.tables}
      sidebarGroups={workspace.sidebarGroups}
      primaryActions={workspace.primaryActions}
      onPrimaryAction={handlePrimaryAction}
      onTableAction={handleTableAction}
      busyAction={busyAction}
      actionNotice={notice}
      actionDialog={dialog}
      onDialogClose={closeDialog}
      onDialogSubmit={submitDialog}
      onDialogValueChange={updateDialogValue}
    />
  );
}

