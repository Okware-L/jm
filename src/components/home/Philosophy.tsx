import React from "react";
import ContourField from "@/components/art/ContourField";
import Section, { Eyebrow } from "@/components/ds/Section";
import Reveal from "@/components/ds/Reveal";
import Button from "@/components/ds/Button";

const FIGURES = [
  ["5+", "Countries"],
  ["6", "Sectors"],
  ["1", "Platform for every role"],
];

export default function Philosophy() {
  return (
    <Section tone="white">
      <div className="grid items-center gap-14 lg:grid-cols-2 lg:gap-24">
        <Reveal className="relative aspect-[4/3] overflow-hidden bg-ink text-paper">
          <ContourField seed={5} rings={18} peaks={3} stroke="#7e93bd" className="absolute inset-0 h-full w-full opacity-60" />
          <div className="absolute inset-0 bg-gradient-to-tr from-ink/60 via-transparent to-transparent" />
          <div className="absolute inset-x-0 bottom-0 grid grid-cols-3 divide-x divide-paper/15 border-t border-paper/15 bg-ink/70 backdrop-blur-sm">
            {FIGURES.map(([v, l]) => (
              <div key={l} className="px-5 py-5">
                <p className="display text-[clamp(1.8rem,3.4vw,2.8rem)] text-paper">{v}</p>
                <p className="eyebrow mt-1 text-brass-light">{l}</p>
              </div>
            ))}
          </div>
        </Reveal>

        <Reveal delay={120}>
          <Eyebrow className="mb-6">About JM-Qafri Methuselah</Eyebrow>
          <h2 className="display text-[clamp(2.4rem,5vw,4.4rem)]">
            Forward-thinking. <em className="text-brand">Deeply human.</em>
          </h2>
          <div className="mt-8 space-y-5 text-[clamp(1rem,1.2vw,1.1rem)] leading-[1.85] text-slate-600">
            <p>
              As a global wealth manager, we recognise the significance of your financial objectives and take a forward-thinking
              approach to safeguarding your assets. Whether you are starting a venture, planning for retirement, or securing your
              family&apos;s future, our team identifies tailored solutions that resonate with you.
            </p>
            <p>
              In today&apos;s rapidly evolving landscape, our commitment to understanding your needs, and to using innovative
              tools including DeFi, keeps us equipped to guide you toward your goals.
            </p>
          </div>
          <div className="mt-10"><Button href="/About" variant="outline" arrow>Our story</Button></div>
        </Reveal>
      </div>
    </Section>
  );
}
