"use client";

import React from "react";
import type {
  WorkspaceChart,
  WorkspaceSection,
  WorkspaceStat,
  WorkspaceTable,
} from "@/lib/workspace-types";

interface Props {
  activeView: string;
  activeViewLabel: string;
  defaultView: string;
  stats: WorkspaceStat[];
  sections: WorkspaceSection[];
  charts: WorkspaceChart[];
  tables: WorkspaceTable[];
  busyAction?: string | null;
  onTableAction?: (tableTitle: string, action: string) => void | Promise<void>;
}

function keywordMatcher(viewLabel: string) {
  const normalized = viewLabel.toLowerCase();

  if (normalized === "overview" || normalized === "platform overview") {
    return [];
  }

  if (normalized.includes("company")) return ["company", "leadership", "record", "profile"];
  if (normalized.includes("client")) return ["client", "service", "assignment", "request"];
  if (normalized.includes("worker")) return ["worker", "assigned clients", "role", "assignment"];
  if (normalized.includes("document")) return ["document", "supporting", "request", "review"];
  if (normalized.includes("due diligence")) return ["due diligence", "diligence", "review", "checklist", "flagged"];
  if (normalized.includes("funding")) return ["funding", "yield", "wallet", "milestone", "pool"];
  if (normalized.includes("compliance")) return ["compliance", "kyc", "kyb", "review", "identity"];
  if (normalized.includes("assigned team")) return ["worker", "assigned", "company", "team"];
  if (normalized.includes("service")) return ["service", "request", "coordination", "client"];
  if (normalized.includes("my profile")) return ["profile", "record", "snapshot", "display name"];
  if (normalized.includes("wallet")) return ["wallet", "yield", "staked", "earned"];
  if (normalized.includes("yield")) return ["yield", "pool", "staked", "performance"];
  if (normalized.includes("milestone")) return ["milestone", "report", "ledger"];
  if (normalized.includes("approval")) return ["approval", "review", "diligence"];
  if (normalized.includes("escalation")) return ["escalation", "flagged", "watchlist"];
  if (normalized.includes("assignment")) return ["assignment", "worker", "client", "company"];
  if (normalized.includes("platform")) return ["platform", "governance", "oversight"];

  return [normalized];
}

function matchesKeywords(value: string, keywords: string[]) {
  if (keywords.length === 0) return true;
  const haystack = value.toLowerCase();
  return keywords.some((keyword) => haystack.includes(keyword));
}

function filterSections(items: WorkspaceSection[], keywords: string[]) {
  return items.filter((item) =>
    matchesKeywords([item.title, item.description, ...(item.items || [])].join(" "), keywords)
  );
}

function filterCharts(items: WorkspaceChart[], keywords: string[]) {
  return items.filter((item) =>
    matchesKeywords([item.title, item.description, ...item.series.map((series) => series.label)].join(" "), keywords)
  );
}

function filterTables(items: WorkspaceTable[], keywords: string[]) {
  return items.filter((item) =>
    matchesKeywords([item.title, ...item.columns, ...item.rows.flat()].join(" "), keywords)
  );
}

const STATUS_TONES: [RegExp, string][] = [
  [/^(approved|active|complete|completed|signed|accepted|connected|waived)$/i, "bg-emerald-50 text-emerald-800 ring-emerald-200"],
  [/^(rejected|flagged|declined|expired|failed|suspended|cancelled)$/i, "bg-red-50 text-red-800 ring-red-200"],
  [/^(pending|open|queued|requested|draft|collecting|inactive)$/i, "bg-amber-50 text-amber-800 ring-amber-200"],
  [/^(in review|under review|reviewing|uploaded|submitted|sent|viewed|shared)$/i, "bg-blue-50 text-blue-800 ring-blue-200"],
];

/** Known status words render as quiet pills so tables scan at a glance. */
function Cell({ value }: { value: string }) {
  const tone = STATUS_TONES.find(([re]) => re.test(value.trim()));
  if (!tone) return <>{value}</>;
  return <span className={`inline-block px-2.5 py-0.5 text-[11px] font-medium ring-1 ring-inset ${tone[1]}`}>{value}</span>;
}

function StatsGrid({ stats }: { stats: WorkspaceStat[] }) {
  return (
    <dl className="grid grid-cols-2 border border-rule bg-white xl:grid-cols-4">
      {stats.map((stat, i) => (
        <div key={stat.label} className={`relative px-6 py-6 ${i > 0 ? "xl:border-l xl:border-rule" : ""} ${i % 2 === 1 ? "border-l border-rule xl:border-l" : ""} ${i > 1 ? "border-t border-rule xl:border-t-0" : ""}`}>
          <span className="absolute left-6 top-0 h-[2px] w-8 bg-brass" />
          <dt className="eyebrow text-slate-400">{stat.label}</dt>
          <dd className="display mt-4 text-[clamp(1.9rem,2.6vw,2.6rem)] tabular-nums text-ink">{stat.value}</dd>
          {stat.hint && <p className="mt-2 text-xs leading-relaxed text-slate-500">{stat.hint}</p>}
        </div>
      ))}
    </dl>
  );
}

function SectionsGrid({ sections }: { sections: WorkspaceSection[] }) {
  if (sections.length === 0) return null;

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
      {sections.map((section) => (
        <section key={section.title} className="border border-rule bg-white p-7">
          <div className="flex items-start justify-between gap-4">
            <h3 className="display text-[1.55rem] text-ink">{section.title}</h3>
            {section.badge && (
              <span className="shrink-0 border border-rule bg-paper px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.16em] text-slate-500">
                {section.badge}
              </span>
            )}
          </div>
          <p className="mt-3 text-[13.5px] leading-relaxed text-slate-500">{section.description}</p>
          {section.items && section.items.length > 0 && (
            <ul className="mt-5">
              {section.items.map((item) => (
                <li key={item} className="flex items-start gap-3 border-t border-rule py-3 first:border-t-0 first:pt-0">
                  <span className="mt-[9px] h-px w-3 shrink-0 bg-brass" />
                  <p className="text-[14px] leading-relaxed text-slate-700">{item}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </div>
  );
}

function ChartsGrid({ charts }: { charts: WorkspaceChart[] }) {
  if (charts.length === 0) return null;

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
      {charts.map((chart) => {
        const maxValue = Math.max(...chart.series.map((item) => item.value), 1);
        return (
          <section key={chart.title} className="border border-rule bg-white p-7">
            <h3 className="display text-[1.55rem] text-ink">{chart.title}</h3>
            <p className="mt-2 text-[13.5px] text-slate-500">{chart.description}</p>
            <ul className="mt-6 space-y-4">
              {chart.series.map((item) => (
                <li key={item.label}>
                  <div className="mb-2 flex items-baseline justify-between text-[13px]">
                    <span className="text-slate-600">{item.label}</span>
                    <span className="tabular-nums text-ink">{item.displayValue}</span>
                  </div>
                  <div className="h-[3px] bg-slate-100" role="presentation">
                    <div className="h-full bg-brand" style={{ width: `${(item.value / maxValue) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function TablesStack({
  tables,
  busyAction,
  onTableAction,
}: {
  tables: WorkspaceTable[];
  busyAction?: string | null;
  onTableAction?: (tableTitle: string, action: string) => void | Promise<void>;
}) {
  if (tables.length === 0) return null;

  return (
    <div className="space-y-6">
      {tables.map((table) => (
        <section key={table.title} className="overflow-hidden border border-rule bg-white">
          <div className="flex items-center justify-between gap-4 border-b border-rule px-7 py-5">
            <div className="flex items-baseline gap-3">
              <h3 className="display text-[1.55rem] text-ink">{table.title}</h3>
              <span className="text-xs tabular-nums text-slate-400">{table.rows.length}</span>
            </div>
            {table.title.toLowerCase().includes("document") && !table.title.toLowerCase().includes("review") && !table.title.toLowerCase().includes("signature") && (
              <button
                onClick={() => void onTableAction?.(table.title, "Upload Document")}
                disabled={busyAction === "Upload Document"}
                className="inline-flex items-center gap-2 border border-brand px-3.5 py-2 text-[11px] font-medium uppercase tracking-[0.14em] text-brand transition-colors hover:bg-brand hover:text-white disabled:cursor-wait disabled:opacity-60"
              >
                {busyAction === "Upload Document" ? "Working…" : "Upload document"}
              </button>
            )}
          </div>

          {table.rows.length === 0 ? (
            <p className="px-7 py-10 text-center text-sm text-slate-400">Nothing here yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-[13.5px]">
                <thead>
                  <tr className="bg-paper">
                    {table.columns.map((column) => (
                      <th key={column} scope="col" className="px-7 py-3 text-left text-[10px] font-medium uppercase tracking-[0.18em] text-slate-500">
                        {column}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {table.rows.map((row, index) => (
                    <tr key={`${table.title}-${index}`} className="border-t border-rule transition-colors hover:bg-paper/60">
                      {row.map((cell, cellIndex) => (
                        <td key={`${table.title}-${index}-${cellIndex}`} className={`px-7 py-3.5 align-top ${cellIndex === 0 ? "font-medium text-ink" : "text-slate-600"}`}>
                          <Cell value={cell} />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ))}
    </div>
  );
}

function EmptyModuleState() {
  return (
    <section className="border border-dashed border-slate-300 bg-white px-7 py-14 text-center">
      <h3 className="display text-2xl text-ink">Nothing to show for this view yet</h3>
      <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-slate-500">
        Records will appear here as your workspace is used. Try another section in the sidebar.
      </p>
    </section>
  );
}

export default function WorkspaceModuleContent({
  activeView,
  activeViewLabel,
  defaultView,
  stats,
  sections,
  charts,
  tables,
  busyAction,
  onTableAction,
}: Props) {
  const keywords = keywordMatcher(activeViewLabel);
  const overview = activeView === defaultView;

  const visibleSections = overview ? sections : filterSections(sections, keywords);
  const visibleCharts = overview ? charts : filterCharts(charts, keywords);
  const visibleTables = overview ? tables : filterTables(tables, keywords);

  return (
    <div className="space-y-8">
      {!overview && (
        <div className="flex items-center gap-4">
          <h2 className="display text-[1.9rem] text-ink">{activeViewLabel}</h2>
          <span className="h-px flex-1 bg-rule" />
        </div>
      )}

      <StatsGrid stats={stats} />
      <SectionsGrid sections={visibleSections} />
      <ChartsGrid charts={visibleCharts} />
      <TablesStack tables={visibleTables} busyAction={busyAction} onTableAction={onTableAction} />

      {visibleSections.length === 0 && visibleCharts.length === 0 && visibleTables.length === 0 && (
        <EmptyModuleState />
      )}
    </div>
  );
}
