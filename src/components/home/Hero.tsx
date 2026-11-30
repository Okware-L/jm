import React from "react";
import MeridianDial from "@/components/art/MeridianDial";
import ContourField from "@/components/art/ContourField";
import Button from "@/components/ds/Button";

export default function Hero() {
  return (
    <section className="on-ink relative isolate overflow-hidden bg-ink text-paper">
      <ContourField seed={11} rings={16} peaks={3} stroke="#7e93bd" className="pointer-events-none absolute inset-0 -z-10 h-full w-full opacity-[0.22]" />
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_80%_at_80%_45%,rgba(26,58,115,0.55),transparent_70%)]" />

      <div className="container-x grid min-h-[min(100svh,860px)] items-center gap-10 pb-24 pt-[calc(var(--header-h)+48px)] lg:grid-cols-[1.05fr_0.95fr]">
        <div>
          <p className="eyebrow eyebrow-rule mb-8 text-brass-light">Redefining financial futures</p>
          <h1 className="display text-[clamp(2.7rem,5.2vw,5rem)] text-paper">
            Wealth that works for people, <em className="text-brass-light">not just portfolios.</em>
          </h1>
          <p className="mt-9 max-w-xl text-[clamp(1rem,1.35vw,1.2rem)] font-light leading-[1.75] text-paper/75">
            JM-Qafri Methuselah is a global wealth manager that safeguards your assets with forward-thinking strategy, from
            traditional markets to DeFi, and keeps the human relationship at the centre.
          </p>
          <div className="mt-11 flex flex-wrap items-center gap-x-8 gap-y-4">
            <Button href="/register" variant="light" arrow>Open an account</Button>
            <Button href="/Invest" variant="ghost" arrow className="text-paper/90 hover:text-white">Explore solutions</Button>
          </div>
        </div>

        <div className="relative mx-auto aspect-square w-full max-w-[560px] text-paper/80">
          <MeridianDial className="drift h-full w-full" />
          <div className="absolute inset-0 grid place-items-center">
            <div className="text-center">
              <p className="display text-[clamp(1.4rem,2.6vw,2.2rem)] text-paper">JM-Qafri</p>
              <p className="eyebrow mt-2 text-brass-light">Methuselah</p>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-paper/15">
        <ul className="container-x grid grid-cols-2 md:grid-cols-4">
          {[
            ["Wealth planning", "Strategy for every stage of life"],
            ["Investing", "Markets, real assets and DeFi"],
            ["Financing", "Capital for people and start-ups"],
            ["Community", "Charity, health and education"],
          ].map(([t, d]) => (
            <li key={t} className="border-t border-paper/15 px-5 py-6 first:pl-0 even:border-l md:border-l md:border-t-0 md:px-8 md:first:border-l-0">
              <p className="text-[13px] font-medium tracking-[0.04em] text-paper">{t}</p>
              <p className="mt-1 text-[12px] leading-relaxed text-paper/55">{d}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
