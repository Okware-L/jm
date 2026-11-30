"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { OrganizationSwitcher, useAuth } from "@clerk/nextjs";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { WorkspaceChart, WorkspaceSection, WorkspaceStat, WorkspaceTable } from "@/lib/workspace-types";
import type { WorkspaceActionDialog } from "@/lib/workspace-actions";
import WorkspaceModuleContent from "@/components/workspace/WorkspaceModuleContent";
import { usePlatformSignOut } from "@/lib/auth";

/** Primary actions rendered as buttons; the rest live in the "More" menu. */
const VISIBLE_ACTIONS = 2;

function ActionIcon({ action }: { action: string }) {
  const a = action.toLowerCase();
  const d =
    a.includes("profile") ? "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0"
    : a.includes("upload") ? "M12 16V4M7 9l5-5 5 5M5 20h14"
    : a.includes("download") ? "M12 4v12M7 11l5 5 5-5M5 20h14"
    : a.includes("sign") || a.includes("signature") ? "M4 20h16M6 16l8-8 3 3-8 8H6zM14 8l2-2 3 3-2 2"
    : a.includes("wallet") ? "M4 7h15a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM4 7l12-3v3M16 13h2"
    : a.includes("review") ? "M5 12l4 4 10-10"
    : a.includes("share") ? "M8 12a3 3 0 1 0 0 .01M18 6a3 3 0 1 0 0 .01M18 18a3 3 0 1 0 0 .01M10.7 10.6l5-3M10.7 13.4l5 3"
    : a.includes("case") || a.includes("diligence") ? "M3 7h7l2 2h9v10H3z"
    : "M12 5v14M5 12h14";
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

export default function RoleWorkspaceShell({
  eyebrow, title, subtitle, stats, sections, charts, tables, sidebarGroups, primaryActions,
  onPrimaryAction, onTableAction, busyAction, actionNotice, actionDialog,
  onDialogClose, onDialogSubmit, onDialogValueChange, showOrganizationSwitcher = false,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  stats: WorkspaceStat[];
  sections: WorkspaceSection[];
  charts: WorkspaceChart[];
  tables: WorkspaceTable[];
  sidebarGroups: { label: string; items: string[] }[];
  primaryActions: string[];
  onPrimaryAction?: (action: string) => void | Promise<void>;
  onTableAction?: (tableTitle: string, action: string) => void | Promise<void>;
  busyAction?: string | null;
  actionNotice?: { tone: "success" | "error"; text: string } | null;
  actionDialog?: WorkspaceActionDialog | null;
  onDialogClose?: () => void;
  onDialogSubmit?: () => void | Promise<void>;
  onDialogValueChange?: (name: string, value: string | boolean | File | null) => void;
  showOrganizationSwitcher?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { orgId } = useAuth();
  const handleSignOut = usePlatformSignOut();
  const [drawer, setDrawer] = useState(false);
  const [more, setMore] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  const slugify = (value: string) => value.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  const firstSidebarItem = sidebarGroups[0]?.items[0] || "Overview";
  const activeView = searchParams.get("view") || slugify(firstSidebarItem);
  const activeViewLabel = sidebarGroups.flatMap((g) => g.items).find((item) => slugify(item) === activeView) || firstSidebarItem;

  const navigate = (item: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("view", slugify(item));
    router.push(`${pathname}?${params.toString()}`);
    setDrawer(false);
  };

  // Close menus on outside click / Escape; manage dialog focus + Escape.
  useEffect(() => {
    const onDown = (e: MouseEvent) => { if (moreRef.current && !moreRef.current.contains(e.target as Node)) setMore(false); };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (actionDialog) onDialogClose?.();
      setMore(false); setDrawer(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [actionDialog, onDialogClose]);

  useEffect(() => {
    if (actionDialog) dialogRef.current?.querySelector<HTMLElement>("input, select, textarea, button")?.focus();
  }, [actionDialog]);

  const visible = primaryActions.slice(0, VISIBLE_ACTIONS);
  const overflow = primaryActions.slice(VISIBLE_ACTIONS);
  const actionBtn = (action: string, primary: boolean) => (
    <button
      key={action}
      onClick={() => void onPrimaryAction?.(action)}
      disabled={busyAction === action}
      className={`inline-flex items-center gap-2 px-4 py-2.5 text-[11px] font-medium uppercase tracking-[0.14em] transition-colors disabled:cursor-wait disabled:opacity-60 ${
        primary ? "bg-brand text-white hover:bg-brand-dark" : "border border-slate-300 bg-white text-ink hover:border-ink"
      }`}
    >
      <ActionIcon action={action} />
      {busyAction === action ? "Working…" : action}
    </button>
  );

  const sidebar = (
    <div className="on-ink flex h-full flex-col bg-ink text-paper">
      <div className="border-b border-paper/10 px-6 pb-6 pt-7">
        <Link href="/" aria-label="JM-Qafri home"><Image src="/jmwhite.svg" alt="JM-Qafri" width={120} height={40} className="mb-7 h-12 w-auto" /></Link>
        <p className="eyebrow mb-2 text-brass-light">{eyebrow}</p>
        <h1 className="display text-[1.7rem] leading-[1.15] text-paper">{title}</h1>
        {showOrganizationSwitcher && (
          <div className="mt-5">
            <p className="eyebrow mb-2 text-paper/45">Active organisation</p>
            {orgId ? (
              <OrganizationSwitcher
                hidePersonal
                afterSelectOrganizationUrl={pathname}
                afterLeaveOrganizationUrl="/dashboard"
                appearance={{ elements: { organizationSwitcherTrigger: "w-full justify-between rounded-none border border-paper/20 bg-paper/5 px-3 py-2.5 text-sm text-paper shadow-none hover:bg-paper/10" } }}
              />
            ) : (
              <p className="border border-amber-300/40 bg-amber-400/10 px-3 py-3 text-xs leading-relaxed text-amber-200">
                No active organisation is selected. Choose one before managing company records.
              </p>
            )}
          </div>
        )}
      </div>

      <nav aria-label="Workspace" className="flex-1 space-y-7 overflow-y-auto px-4 py-7">
        {sidebarGroups.map((group) => (
          <div key={group.label}>
            <p className="eyebrow mb-3 px-2 text-paper/45">{group.label}</p>
            <ul>
              {group.items.map((item) => {
                const active = slugify(item) === activeView;
                return (
                  <li key={item}>
                    <button
                      onClick={() => navigate(item)}
                      aria-current={active ? "page" : undefined}
                      className={`relative w-full px-3 py-2.5 text-left text-[13.5px] transition-colors ${active ? "bg-paper/10 text-white" : "text-paper/65 hover:bg-paper/5 hover:text-paper"}`}
                    >
                      {active && <span className="absolute inset-y-1.5 left-0 w-[2px] bg-brass-light" />}
                      {item}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-paper/10 px-6 py-5">
        <button onClick={handleSignOut} className="w-full border border-paper/20 px-5 py-2.5 text-[11px] font-medium uppercase tracking-[0.16em] text-paper/80 transition-colors hover:border-paper/50 hover:text-white">
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-paper" style={{ fontFamily: "var(--font-sans)" }}>
      {/* mobile top bar */}
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-rule bg-paper px-5 py-3 lg:hidden">
        <p className="display truncate text-lg">{title}</p>
        <button onClick={() => setDrawer(true)} aria-label="Open navigation" className="border border-slate-300 px-3 py-2 text-[11px] font-medium uppercase tracking-[0.14em]">Menu</button>
      </div>
      {drawer && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation">
          <div className="absolute inset-0 bg-ink/50" onClick={() => setDrawer(false)} />
          <div className="absolute inset-y-0 left-0 w-[290px] max-w-[86vw]">{sidebar}</div>
        </div>
      )}

      <div className="flex min-h-screen">
        <aside className="sticky top-0 hidden h-screen w-[290px] shrink-0 lg:block">{sidebar}</aside>

        <main id="workspace-main" className="min-w-0 flex-1">
          <header className="border-b border-rule bg-white">
            <div className="mx-auto flex max-w-[1280px] flex-col gap-6 px-6 py-8 md:px-10 xl:flex-row xl:items-end xl:justify-between">
              <div className="min-w-0">
                <p className="eyebrow eyebrow-rule mb-4 text-slate-400">{activeViewLabel}</p>
                <h2 className="display text-[clamp(1.9rem,3.2vw,2.8rem)] text-ink">{title}</h2>
                <p className="mt-3 max-w-2xl text-[14px] leading-relaxed text-slate-500">{subtitle}</p>
                {actionNotice && (
                  <div
                    role="status"
                    className={`mt-5 inline-flex items-start gap-3 border px-4 py-3 text-[13px] ${
                      actionNotice.tone === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-red-200 bg-red-50 text-red-800"
                    }`}
                  >
                    <span className="font-medium">{actionNotice.tone === "success" ? "Done" : "Error"}</span>
                    <span>{actionNotice.text}</span>
                  </div>
                )}
              </div>

              {primaryActions.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  {visible.map((a, i) => actionBtn(a, i === 0))}
                  {overflow.length > 0 && (
                    <div className="relative" ref={moreRef}>
                      <button
                        onClick={() => setMore((v) => !v)}
                        aria-expanded={more}
                        aria-haspopup="menu"
                        className="inline-flex items-center gap-2 border border-slate-300 bg-white px-4 py-2.5 text-[11px] font-medium uppercase tracking-[0.14em] text-ink hover:border-ink"
                      >
                        More actions
                        <svg viewBox="0 0 12 8" className={`h-2 w-3 transition-transform ${more ? "rotate-180" : ""}`} fill="none" stroke="currentColor" aria-hidden="true"><path d="M1 1.5l5 5 5-5" /></svg>
                      </button>
                      {more && (
                        <ul role="menu" className="absolute right-0 z-20 mt-2 w-72 border border-rule bg-white py-2 shadow-[0_24px_48px_-20px_rgba(10,22,48,0.3)]">
                          {overflow.map((action) => (
                            <li key={action} role="none">
                              <button
                                role="menuitem"
                                onClick={() => { setMore(false); void onPrimaryAction?.(action); }}
                                disabled={busyAction === action}
                                className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-[13px] text-ink hover:bg-paper disabled:opacity-60"
                              >
                                <span className="text-brand"><ActionIcon action={action} /></span>
                                {busyAction === action ? "Working…" : action}
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </header>

          <div className="mx-auto max-w-[1280px] space-y-8 px-6 py-10 md:px-10">
            <WorkspaceModuleContent
              activeView={activeView}
              activeViewLabel={activeViewLabel}
              defaultView={slugify(firstSidebarItem)}
              stats={stats}
              sections={sections}
              charts={charts}
              tables={tables}
              busyAction={busyAction}
              onTableAction={onTableAction}
            />
          </div>
        </main>
      </div>

      {actionDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 px-4 py-6 backdrop-blur-[2px]">
          <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="dlg-title" className="flex max-h-full w-full max-w-xl flex-col bg-white shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-rule px-7 py-6">
              <div>
                <p className="eyebrow eyebrow-rule mb-3 text-slate-400">Workspace action</p>
                <h2 id="dlg-title" className="display text-[1.9rem] text-ink">{actionDialog.title}</h2>
                <p className="mt-2 text-[13.5px] leading-relaxed text-slate-500">{actionDialog.description}</p>
              </div>
              <button onClick={onDialogClose} aria-label="Close" className="text-slate-400 hover:text-ink">
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
              </button>
            </div>

            <form
              className="space-y-5 overflow-y-auto px-7 py-6"
              onSubmit={(e) => { e.preventDefault(); void onDialogSubmit?.(); }}
              id="action-form"
            >
              {actionDialog.fields.map((field) => {
                const value = actionDialog.values[field.name];
                const control = "w-full border border-slate-300 bg-white px-4 py-3 text-[14px] text-ink outline-none transition-colors focus:border-brand";
                const id = `f-${field.name}`;
                return (
                  <div key={field.name}>
                    {field.type !== "checkbox" && (
                      <label htmlFor={id} className="eyebrow mb-2 block text-slate-500">
                        {field.label}{field.required && <span className="ml-1 text-brass">*</span>}
                      </label>
                    )}
                    {field.type === "select" && (
                      <select id={id} value={String(value ?? "")} onChange={(e) => onDialogValueChange?.(field.name, e.target.value)} className={control}>
                        {(field.options || []).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                      </select>
                    )}
                    {(field.type === "text" || field.type === "email") && (
                      <input id={id} type={field.type} value={String(value ?? "")} onChange={(e) => onDialogValueChange?.(field.name, e.target.value)} placeholder={field.placeholder} className={control} />
                    )}
                    {field.type === "date" && (
                      <input id={id} type="date" value={String(value ?? "")} onChange={(e) => onDialogValueChange?.(field.name, e.target.value)} className={control} />
                    )}
                    {field.type === "textarea" && (
                      <textarea id={id} value={String(value ?? "")} onChange={(e) => onDialogValueChange?.(field.name, e.target.value)} placeholder={field.placeholder} rows={4} className={`${control} resize-none`} />
                    )}
                    {field.type === "file" && (
                      <input
                        id={id}
                        type="file"
                        accept=".pdf,.png,.jpg,.jpeg,.doc,.docx,application/pdf,image/png,image/jpeg"
                        onChange={(e) => onDialogValueChange?.(field.name, e.target.files?.[0] ?? null)}
                        className={`${control} file:mr-4 file:border-0 file:bg-paper-2 file:px-3 file:py-1.5 file:text-xs`}
                      />
                    )}
                    {field.type === "checkbox" && (
                      <label className="inline-flex cursor-pointer items-center gap-3 border border-slate-300 px-4 py-3 text-[14px] text-ink">
                        <input type="checkbox" checked={Boolean(value)} onChange={(e) => onDialogValueChange?.(field.name, e.target.checked)} className="h-4 w-4 accent-[#1a3a73]" />
                        {field.label}
                      </label>
                    )}
                  </div>
                );
              })}
            </form>

            <div className="flex items-center justify-end gap-3 border-t border-rule px-7 py-5">
              <button type="button" onClick={onDialogClose} className="border border-slate-300 px-5 py-2.5 text-[11px] font-medium uppercase tracking-[0.14em] text-slate-600 hover:border-ink hover:text-ink">Cancel</button>
              <button
                type="submit"
                form="action-form"
                disabled={busyAction === actionDialog.action}
                className="bg-brand px-5 py-2.5 text-[11px] font-medium uppercase tracking-[0.14em] text-white hover:bg-brand-dark disabled:cursor-wait disabled:opacity-60"
              >
                {busyAction === actionDialog.action ? "Saving…" : actionDialog.submitLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
