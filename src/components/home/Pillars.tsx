import React from "react";
import Link from "next/link";
import SectorIcon, { type SectorIconName } from "@/components/art/SectorIcon";
import ContourField from "@/components/art/ContourField";
import Section, { Eyebrow } from "@/components/ds/Section";
import Reveal from "@/components/ds/Reveal";
import { Arrow } from "@/components/ds/Button";

const PILLARS: { n: string; icon: SectorIconName; title: string; desc: string; href: string; seed: number }[] = [
  { n: "01", icon: "wealth", title: "Wealth Planning", desc: "Strategies designed to navigate every stage of your financial life.", href: "/membership", seed: 4 },
  { n: "02", icon: "invest", title: "Investing", desc: "From traditional markets to blockchain and DeFi protocols.", href: "/Invest", seed: 9 },
  { n: "03", icon: "finance", title: "Financing", desc: "Customised solutions for individual and start-up capital needs.", href: "/Acquisitions", seed: 15 },
  { n: "04", icon: "network", title: "Additional Services", desc: "Charity, pharma clinics, education and acquisition strategies.", href: "/partnership", seed: 27 },
];

export default function Pillars() {
  return (
    <Section tone="paper">
      <div className="grid gap-10 lg:grid-cols-[1fr_1.6fr] lg:gap-20">
        <Reveal>
          <Eyebrow className="mb-6">What we do</Eyebrow>
          <h2 className="display text-[clamp(2.2rem,4.6vw,4rem)]">
            Four ways we help you <em className="text-brand">grow and protect</em> what matters.
          </h2>
        </Reveal>
        <ul className="grid gap-px border border-rule bg-rule sm:grid-cols-2">
          {PILLARS.map((p, i) => (
            <li key={p.n} className="bg-paper">
              <Reveal delay={i * 80} className="h-full">
                <Link href={p.href} className="group relative flex h-full min-h-[260px] flex-col justify-between overflow-hidden p-8 transition-colors duration-500 hover:bg-ink">
                  <ContourField seed={p.seed} rings={9} peaks={1} stroke="#1a3a73" className="pointer-events-none absolute -right-10 -top-6 h-48 w-64 text-brand opacity-0 transition-opacity duration-700 group-hover:opacity-30" />
                  <div className="relative flex items-start justify-between">
                    <SectorIcon name={p.icon} className="h-9 w-9 text-brand transition-colors duration-500 group-hover:text-brass-light" />
                    <span className="eyebrow text-slate-400 transition-colors duration-500 group-hover:text-paper/50">{p.n}</span>
                  </div>
                  <div className="relative mt-12">
                    <h3 className="display text-[1.9rem] transition-colors duration-500 group-hover:text-paper">{p.title}</h3>
                    <p className="mt-3 max-w-[30ch] text-[14px] leading-relaxed text-slate-500 transition-colors duration-500 group-hover:text-paper/70">{p.desc}</p>
                    <span className="mt-6 inline-flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.16em] text-brand transition-colors duration-500 group-hover:text-brass-light">
                      Discover <Arrow />
                    </span>
                  </div>
                </Link>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </Section>
  );
}
