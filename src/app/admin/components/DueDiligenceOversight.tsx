"use client";

import React, { useEffect, useMemo, useState } from "react";
import { apiFetch } from "@/lib/api-client";
import type { DueDiligenceCaseRecord, FirestoreBundle } from "@/lib/platform";

const labelize = (value: string) => value.replace(/[._]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

export default function DueDiligenceOversight() {
  const [bundle, setBundle] = useState<FirestoreBundle | null>(null);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [selected, setSelected] = useState<DueDiligenceCaseRecord | null>(null);

  useEffect(() => {
    apiFetch<{ bundle: FirestoreBundle }>("/api/workspace")
      .then((res) => setBundle(res.bundle))
      .catch((err: Error) => setError(err.message));
  }, []);

  const cases = useMemo(
    () => (bundle?.dueDiligenceCases ?? [])
      .filter((c) => filter === "all" || c.status === filter)
      .sort((a, b) => String(b.createdAt ?? "").localeCompare(String(a.createdAt ?? ""))),
    [bundle, filter]
  );

  if (error) return <div className="border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>;
  if (!bundle) return <div className="h-24 border border-slate-200 bg-slate-50 animate-pulse" />;

  const progress = (caseId: string) => {
    const items = bundle.dueDiligenceItems.filter((i) => i.caseId === caseId);
    const cleared = items.filter((i) => ["approved", "waived"].includes(i.status)).length;
    return { total: items.length, cleared, pct: items.length ? Math.round((cleared / items.length) * 100) : 0 };
  };
  const companyName = (id: string) => bundle.companies.find((c) => c.id === id)?.name ?? id;
  const flagged = bundle.documentReviews.filter((r) => r.status === "flagged").length;
  const open = bundle.dueDiligenceCases.filter((c) => ["open", "collecting", "reviewing"].includes(c.status)).length;
  const statuses = [...new Set(bundle.dueDiligenceCases.map((c) => c.status))];
  const items = selected ? bundle.dueDiligenceItems.filter((i) => i.caseId === selected.id) : [];

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-6">
        <p className="text-[10px] uppercase tracking-[0.22em] text-slate-400 mb-2">Due Diligence Oversight</p>
        <h2 className="font-serif text-3xl font-light text-slate-900">{open} open cases · {flagged} flagged reviews</h2>
      </div>

      <select value={filter} onChange={(e) => setFilter(e.target.value)} className="px-3 py-2 border border-slate-200 text-sm">
        <option value="all">All statuses</option>
        {statuses.map((s) => <option key={s} value={s}>{labelize(s)}</option>)}
      </select>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-2">
          {cases.length === 0 && <div className="border border-dashed border-slate-200 p-8 text-center text-sm text-slate-400">No cases yet.</div>}
          {cases.map((c) => {
            const p = progress(c.id);
            return (
              <button key={c.id} onClick={() => setSelected(c)} className={`w-full text-left border bg-white p-4 hover:bg-slate-50 ${selected?.id === c.id ? "border-[#1a3a73]" : "border-slate-200"}`}>
                <div className="flex items-center justify-between gap-3">
                  <p className="font-medium text-slate-900">{c.title}</p>
                  <span className="text-[10px] uppercase tracking-[0.18em] text-slate-500">{labelize(c.status)}</span>
                </div>
                <p className="text-xs text-slate-500 mt-1">{companyName(c.companyId)} · {labelize(c.caseType)}</p>
                <div className="mt-3 h-1 bg-slate-100"><div className="h-1 bg-[#1a3a73]" style={{ width: `${p.pct}%` }} /></div>
                <p className="text-[11px] text-slate-400 mt-1">{p.cleared} of {p.total} items cleared</p>
              </button>
            );
          })}
        </div>

        <div className="border border-slate-200 bg-white p-5 space-y-3">
          {!selected ? <p className="text-sm text-slate-400">Select a case to see its checklist and outcome.</p> : (
            <>
              <p className="font-medium text-slate-900">{selected.title}</p>
              <p className="text-xs text-slate-600">{selected.description}</p>
              {selected.outcomeSummary && <p className="text-xs bg-slate-50 border border-slate-200 p-3 text-slate-700"><b>Outcome:</b> {selected.outcomeSummary}</p>}
              {items.length === 0 ? <p className="text-xs text-slate-400">No checklist items.</p> : items.map((i) => (
                <div key={i.id} className="border-t border-slate-100 pt-2 text-xs">
                  <p className="text-slate-800">{i.title} <span className="text-slate-400">· {labelize(i.priority)}</span></p>
                  <p className="text-slate-500">{labelize(i.status)}{i.requiredDocumentType ? ` · needs ${labelize(i.requiredDocumentType)}` : ""}</p>
                </div>
              ))}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
