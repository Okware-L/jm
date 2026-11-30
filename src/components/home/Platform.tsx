import React from "react";
import Link from "next/link";
import SectorIcon, { type SectorIconName } from "@/components/art/SectorIcon";
import Section, { Eyebrow } from "@/components/ds/Section";
import Reveal from "@/components/ds/Reveal";
import { Arrow } from "@/components/ds/Button";

const ROLES: { icon: SectorIconName; title: string; desc: string; href: string }[] = [
  { icon: "property", title: "Companies", desc: "Run your team, clients, document requests and due diligence in one workspace.", href: "/register/company" },
  { icon: "key", title: "Clients", desc: "Share documents securely, track requests and sign with a verified account or wallet.", href: "/register/client" },
  { icon: "invest", title: "Funding recipients", desc: "Link a wallet, report progress and keep supporting documents in order.", href: "/register/funding" },
];

export default function Platform() {
  return (
    <Section tone="ink">
      <div className="grid gap-14 lg:grid-cols-[1fr_1.5fr] lg:gap-20">
        <Reveal>
          <Eyebrow className="mb-6 !text-brass-light">The platform</Eyebrow>
          <h2 className="display text-[clamp(2.2rem,4.6vw,4rem)] text-paper">
            One secure workspace, <em className="text-brass-light">built around your role.</em>
          </h2>
          <p className="mt-7 max-w-md text-[15px] leading-[1.85] text-paper/65">
            Every document is hashed and audited. Every approval, signature and download leaves a record. Access follows the
            relationship, never the other way round.
          </p>
          <ul className="mt-9 space-y-3 text-[13px] text-paper/80">
            {["Verified-email and wallet-backed signatures", "Document integrity you can independently check", "A complete, append-only audit trail"].map((t) => (
              <li key={t} className="flex items-center gap-3"><SectorIcon name="shield" className="h-5 w-5 text-brass-light" />{t}</li>
            ))}
          </ul>
        </Reveal>

        <ul className="grid gap-px self-start bg-paper/15 sm:grid-cols-3">
          {ROLES.map((r, i) => (
            <li key={r.title} className="bg-ink">
              <Reveal delay={i * 90} className="h-full">
                <Link href={r.href} className="group flex h-full flex-col justify-between p-7 transition-colors hover:bg-ink-2">
                  <SectorIcon name={r.icon} className="h-8 w-8 text-brass-light" />
                  <div className="mt-14">
                    <h3 className="display text-[1.6rem] text-paper">{r.title}</h3>
                    <p className="mt-3 text-[13px] leading-relaxed text-paper/60">{r.desc}</p>
                    <span className="mt-6 inline-flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.16em] text-brass-light">Register <Arrow /></span>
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
