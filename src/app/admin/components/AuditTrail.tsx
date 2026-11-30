"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Calendar, Download, Search, Shield, User } from "lucide-react";
import { apiFetch } from "@/lib/api-client";
import type { AuditLogRecord } from "@/lib/platform";

const labelize = (value: string) => value.replace(/[._]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

export default function AuditTrail() {
  const [logs, setLogs] = useState<AuditLogRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [entityType, setEntityType] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    apiFetch<{ items: AuditLogRecord[] }>("/api/admin/audit")
      .then(({ items }) => setLogs(items))
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const entityTypes = useMemo(() => [...new Set(logs.map((l) => l.entityType))].sort(), [logs]);

  const filtered = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    const from = startDate ? new Date(`${startDate}T00:00:00`).getTime() : null;
    const to = endDate ? new Date(`${endDate}T23:59:59`).getTime() : null;

    return logs.filter((log) => {
      const at = log.createdAt ? new Date(log.createdAt).getTime() : 0;
      if (from !== null && at < from) return false;
      if (to !== null && at > to) return false;
      if (entityType !== "all" && log.entityType !== entityType) return false;
      if (!term) return true;
      return [log.action, log.entityType, log.entityId, log.actorUserId ?? "", log.companyId ?? ""]
        .some((value) => value.toLowerCase().includes(term));
    });
  }, [logs, startDate, endDate, entityType, searchTerm]);

  const exportCsv = () => {
    const escape = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const rows = filtered.map((l) =>
      [l.createdAt ?? "", l.action, l.entityType, l.entityId, l.actorUserId ?? "", l.companyId ?? "", JSON.stringify(l.metadata ?? {})]
        .map(String).map(escape).join(",")
    );
    const csv = ["timestamp,action,entityType,entityId,actor,companyId,metadata", ...rows].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `audit-trail-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (loading) return <div className="h-24 border border-slate-200 bg-slate-50 animate-pulse" />;
  if (error) return <div className="border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>;

  const input = "w-full pl-9 pr-3 py-2 border border-slate-200 text-sm focus:outline-none focus:border-[#1a3a73]";

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between border-b border-slate-200 pb-6">
        <div>
          <p className="text-[10px] uppercase tracking-[0.22em] text-slate-400 mb-2">Audit Trail</p>
          <h2 className="font-serif text-3xl font-light text-slate-900">Platform activity</h2>
          <p className="text-sm text-slate-500 mt-1">Append-only log of workflow actions. Showing the most recent {logs.length} events.</p>
        </div>
        <button
          onClick={exportCsv}
          disabled={filtered.length === 0}
          className="inline-flex items-center gap-2 px-4 py-2 text-[11px] uppercase tracking-[0.18em] border border-slate-200 hover:bg-slate-50 disabled:opacity-40"
        >
          <Download className="w-4 h-4" /> Export CSV
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="relative">
          <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className={input} aria-label="Start date" />
        </div>
        <div className="relative">
          <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className={input} aria-label="End date" />
        </div>
        <select value={entityType} onChange={(e) => setEntityType(e.target.value)} className="px-3 py-2 border border-slate-200 text-sm focus:outline-none focus:border-[#1a3a73]">
          <option value="all">All entities</option>
          {entityTypes.map((type) => <option key={type} value={type}>{labelize(type)}</option>)}
        </select>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input type="text" placeholder="Search action, entity, actor..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className={input} />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="border border-dashed border-slate-200 p-8 text-center text-sm text-slate-400">No events match these filters.</div>
      ) : (
        <div className="space-y-2">
          {filtered.map((log) => (
            <div key={log.id} className="bg-white border border-slate-200 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-medium text-slate-900">{labelize(log.action)}</p>
                <p className="text-xs text-slate-500">{log.createdAt ? new Date(log.createdAt).toLocaleString() : "Unknown time"}</p>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-4 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1"><User className="w-3 h-3" />{log.actorUserId ?? "System"}</span>
                <span className="inline-flex items-center gap-1"><Shield className="w-3 h-3" />{labelize(log.entityType)} · {log.entityId}</span>
                {log.companyId && <span>Company {log.companyId}</span>}
              </div>
              {Object.keys(log.metadata ?? {}).length > 0 && (
                <pre className="mt-2 p-2 bg-slate-50 border border-slate-200 text-[11px] text-slate-600 whitespace-pre-wrap">
                  {JSON.stringify(log.metadata, null, 2)}
                </pre>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
