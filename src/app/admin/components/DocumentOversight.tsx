"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Download, Search, Shield } from "lucide-react";
import { apiFetch } from "@/lib/api-client";
import type { DocumentRecord, FirestoreBundle } from "@/lib/platform";

const labelize = (value: string) => value.replace(/[._]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
const fmt = (iso?: string | null) => (iso ? new Date(iso).toLocaleString() : "—");
const size = (bytes?: number | null) => (bytes ? `${(bytes / 1024).toFixed(bytes > 1024 * 1024 ? 0 : 1)} KB` : "—");

export default function DocumentOversight() {
  const [bundle, setBundle] = useState<FirestoreBundle | null>(null);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [term, setTerm] = useState("");
  const [selected, setSelected] = useState<DocumentRecord | null>(null);

  useEffect(() => {
    apiFetch<{ bundle: FirestoreBundle }>("/api/workspace")
      .then((res) => setBundle(res.bundle))
      .catch((err: Error) => setError(err.message));
  }, []);

  const documents = useMemo(() => {
    const needle = term.trim().toLowerCase();
    return (bundle?.documents ?? [])
      .filter((d) => (filter === "all" ? true : d.status === filter))
      .filter((d) => !needle || [d.title, d.documentType, d.ownerType, d.sha256 ?? ""].some((v) => v.toLowerCase().includes(needle)))
      .sort((a, b) => String(b.createdAt ?? "").localeCompare(String(a.createdAt ?? "")));
  }, [bundle, filter, term]);

  const download = async (id: string) => {
    try {
      const { url } = await apiFetch<{ url: string }>(`/api/files/download-url?documentId=${encodeURIComponent(id)}`);
      window.open(url, "_blank", "noopener");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Download failed.");
    }
  };

  if (error) return <div className="border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>;
  if (!bundle) return <div className="h-24 border border-slate-200 bg-slate-50 animate-pulse" />;

  const reviews = selected ? bundle.documentReviews.filter((r) => r.documentId === selected.id) : [];
  const signatures = selected ? bundle.documentSignatures.filter((s) => s.documentId === selected.id).sort((a, b) => a.signingOrder - b.signingOrder) : [];
  const statuses = [...new Set(bundle.documents.map((d) => d.status))];

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-6">
        <p className="text-[10px] uppercase tracking-[0.22em] text-slate-400 mb-2">Document Oversight</p>
        <h2 className="font-serif text-3xl font-light text-slate-900">{bundle.documents.length} documents across all workspaces</h2>
      </div>

      <div className="flex flex-col gap-3 md:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Search title, type or SHA-256…" className="w-full pl-9 pr-3 py-2 border border-slate-200 text-sm focus:outline-none focus:border-[#1a3a73]" />
        </div>
        <select value={filter} onChange={(e) => setFilter(e.target.value)} className="px-3 py-2 border border-slate-200 text-sm">
          <option value="all">All statuses</option>
          {statuses.map((s) => <option key={s} value={s}>{labelize(s)}</option>)}
        </select>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="border border-slate-200 bg-white overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-slate-50 text-[10px] uppercase tracking-[0.18em] text-slate-400">
              <tr><th className="px-4 py-3">Document</th><th className="px-4 py-3">Owner</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Size</th></tr>
            </thead>
            <tbody>
              {documents.length === 0 && <tr><td colSpan={4} className="px-4 py-8 text-center text-slate-400">No documents match.</td></tr>}
              {documents.map((d) => (
                <tr key={d.id} onClick={() => setSelected(d)} className={`cursor-pointer border-t border-slate-100 hover:bg-slate-50 ${selected?.id === d.id ? "bg-slate-50" : ""}`}>
                  <td className="px-4 py-3 text-slate-900">{d.title}</td>
                  <td className="px-4 py-3 text-slate-600">{labelize(d.ownerType)}</td>
                  <td className="px-4 py-3 text-slate-600">{labelize(d.status)}</td>
                  <td className="px-4 py-3 text-slate-500">{size(d.sizeBytes)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="border border-slate-200 bg-white p-5 space-y-4">
          {!selected ? <p className="text-sm text-slate-400">Select a document to see its integrity record, reviews and signatures.</p> : (
            <>
              <div>
                <p className="font-medium text-slate-900">{selected.title}</p>
                <p className="text-xs text-slate-500 mt-1">{labelize(selected.documentType)} · v{selected.version} · created {fmt(selected.createdAt)}</p>
              </div>
              <div className="bg-slate-50 border border-slate-200 p-3 text-xs">
                <p className="flex items-center gap-1 font-medium text-slate-700"><Shield className="w-3 h-3" /> File integrity</p>
                {selected.sha256 ? <p className="mt-1 font-mono break-all text-slate-600">SHA-256 {selected.sha256}</p> : <p className="mt-1 text-slate-500">No file attached.</p>}
              </div>
              {selected.storagePath && (
                <button onClick={() => void download(selected.id)} className="inline-flex items-center gap-2 px-3 py-2 text-[11px] uppercase tracking-[0.18em] border border-slate-200 hover:bg-slate-50">
                  <Download className="w-4 h-4" /> Download
                </button>
              )}
              <div>
                <p className="text-[10px] uppercase tracking-[0.22em] text-slate-400 mb-2">Reviews</p>
                {reviews.length === 0 ? <p className="text-xs text-slate-400">None yet.</p> : reviews.map((r) => (
                  <p key={r.id} className="text-xs text-slate-600 mb-1"><b>{labelize(r.status)}</b> by {labelize(r.reviewerRole)} · {fmt(r.createdAt)}<br />{r.notes}</p>
                ))}
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.22em] text-slate-400 mb-2">Signatures</p>
                {signatures.length === 0 ? <p className="text-xs text-slate-400">None requested.</p> : signatures.map((s) => (
                  <p key={s.id} className="text-xs text-slate-600 mb-1">
                    {s.signingOrder}. {s.signerEmail} — <b>{labelize(s.status)}</b>
                    {s.signatureMethod === "wallet" && s.walletAddress ? ` · wallet ${s.walletAddress.slice(0, 8)}…` : s.signatureMethod === "platform" ? " · verified account" : ""}
                  </p>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
