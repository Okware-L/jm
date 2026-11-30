import React from "react";

type Tone = "paper" | "white" | "paper2" | "ink";

const TONES: Record<Tone, string> = {
  paper: "bg-paper text-ink",
  white: "bg-white text-ink",
  paper2: "bg-paper-2 text-ink",
  ink: "on-ink bg-ink text-paper",
};

export function Eyebrow({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <p className={`eyebrow eyebrow-rule text-slate-400 ${className}`}>{children}</p>;
}

export default function Section({ tone = "paper", className = "", id, children }: { tone?: Tone; className?: string; id?: string; children: React.ReactNode }) {
  return (
    <section id={id} className={`${TONES[tone]} py-[var(--section-y)] ${className}`}>
      <div className="container-x">{children}</div>
    </section>
  );
}
