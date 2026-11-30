"use client";

import React from "react";
import Link from "next/link";

export const INPUT =
  "w-full border-0 border-b border-slate-300 bg-transparent pb-2 text-[15px] text-ink outline-none transition-colors placeholder:text-slate-400 focus:border-brand";

export function Field({ label, error, hint, children }: { label: string; error?: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="eyebrow mb-2 block text-slate-500">{label}</label>
      {children}
      {hint && !error && <p className="mt-1.5 text-xs text-slate-400">{hint}</p>}
      {error && <p role="alert" className="mt-1.5 text-xs text-red-600">{error}</p>}
    </div>
  );
}

/** Multi-select toggle chips (keyboard accessible). */
export function Chips({ options, value, onChange }: { options: string[]; value: string[]; onChange: (next: string[]) => void }) {
  const toggle = (option: string) => onChange(value.includes(option) ? value.filter((v) => v !== option) : [...value, option]);
  return (
    <div className="flex flex-wrap gap-2" role="group">
      {options.map((option) => {
        const on = value.includes(option);
        return (
          <button
            key={option}
            type="button"
            aria-pressed={on}
            onClick={() => toggle(option)}
            className={`border px-3.5 py-2 text-[13px] transition-colors ${on ? "border-brand bg-brand text-white" : "border-slate-300 text-slate-600 hover:border-ink"}`}
          >
            {option}
          </button>
        );
      })}
    </div>
  );
}

export function TermsCheckbox({ checked, onChange, error }: { checked: boolean; onChange: (v: boolean) => void; error?: string }) {
  return (
    <div>
      <label className="flex cursor-pointer items-start gap-3 text-[13px] leading-relaxed text-slate-600">
        <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-1 h-4 w-4 accent-[#1a3a73]" />
        <span>
          I agree to the <Link href="/terms" target="_blank" className="text-brand underline">Terms of Service</Link> and{" "}
          <Link href="/privacy" target="_blank" className="text-brand underline">Privacy Policy</Link>.
        </span>
      </label>
      {error && <p role="alert" className="mt-1.5 text-xs text-red-600">{error}</p>}
    </div>
  );
}
