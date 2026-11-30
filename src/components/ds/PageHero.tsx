import React from "react";
import ContourField from "@/components/art/ContourField";

interface Props {
  eyebrow: string;
  title: React.ReactNode;
  lede?: React.ReactNode;
  /** Contour artwork seed: each page gets its own landscape. */
  seed?: number;
  /** Extra class on the <h1> (older pages target it with scripts). */
  titleClass?: string;
  children?: React.ReactNode;
}

/** Shared page header: deep ink panel, contour artwork, eyebrow, large serif title. */
export default function PageHero({ eyebrow, title, lede, seed = 3, titleClass = "", children }: Props) {
  return (
    <header className="on-ink relative isolate overflow-hidden bg-ink text-paper">
      <ContourField seed={seed} rings={14} peaks={3} stroke="#7e93bd" className="pointer-events-none absolute inset-0 -z-10 h-full w-full opacity-[0.28]" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-ink via-ink/80 to-transparent" />
      <div className="container-x pb-[clamp(56px,8vw,112px)] pt-[calc(var(--header-h)+clamp(56px,8vw,120px))]">
        <p className="eyebrow eyebrow-rule mb-7 text-brass-light">{eyebrow}</p>
        <h1 className={`display max-w-4xl text-[clamp(2.5rem,5.6vw,5rem)] text-paper [&_em]:italic [&_em]:text-brass-light ${titleClass}`}>{title}</h1>
        {lede && <p className="mt-8 max-w-2xl text-[clamp(1rem,1.35vw,1.2rem)] font-light leading-[1.75] text-paper/75">{lede}</p>}
        {children && <div className="mt-10">{children}</div>}
      </div>
      <div className="h-px w-full bg-gradient-to-r from-brass/70 via-brass/20 to-transparent" />
    </header>
  );
}
