// View-model types shared by the workspace builders and the workspace shell.

export interface WorkspaceStat {
  label: string;
  value: string;
  hint?: string;
}

export interface WorkspaceSection {
  title: string;
  description: string;
  items?: string[];
  badge?: string;
}

export interface WorkspaceChartDatum {
  label: string;
  value: number;
  displayValue: string;
}

export interface WorkspaceChart {
  title: string;
  description: string;
  series: WorkspaceChartDatum[];
}

export interface WorkspaceTable {
  title: string;
  columns: string[];
  rows: string[][];
}

export interface WorkspaceView {
  eyebrow: string;
  title: string;
  subtitle: string;
  stats: WorkspaceStat[];
  sections: WorkspaceSection[];
  charts: WorkspaceChart[];
  tables: WorkspaceTable[];
  sidebarGroups: {
    label: string;
    items: string[];
  }[];
  primaryActions: string[];
}
