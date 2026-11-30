import React from "react";
import Image from "next/image";
import Link from "next/link";
import ContourField from "@/components/art/ContourField";

const COLUMNS = [
  { title: "Solutions", links: [["Invest", "/Invest"], ["Markets", "/markets"], ["Acquisitions", "/Acquisitions"], ["Membership", "/membership"], ["Pharma", "/pharma"], ["Charity", "/charity"], ["Art", "/art"]] },
  { title: "Company", links: [["About us", "/About"], ["Portfolio", "/portfolio"], ["Partnership", "/partnership"], ["Careers", "/careers"], ["Petition", "/petition"], ["Contact", "/contact"]] },
  { title: "Insights", links: [["Research", "/blog"], ["Questions", "/FAQ"], ["Architecture contest", "/architecture"], ["Education programme", "https://learn.jmqafri.org"]] },
];

const SOCIALS = ["Facebook", "Instagram", "LinkedIn", "YouTube"];

export default function Footer() {
  return (
    <footer className="on-ink relative isolate overflow-hidden bg-ink text-paper">
      <ContourField seed={21} rings={12} peaks={2} stroke="#7e93bd" className="pointer-events-none absolute inset-0 -z-10 h-full w-full opacity-[0.16]" />

      <div className="container-x pb-10 pt-[clamp(64px,8vw,112px)]">
        <div className="grid gap-14 lg:grid-cols-[1.3fr_2fr]">
          <div>
            <Image src="/jmwhite.svg" alt="JM-Qafri" width={120} height={40} className="mb-8 h-14 w-auto" />
            <p className="display max-w-sm text-[clamp(1.6rem,2.4vw,2.2rem)] leading-[1.2] text-paper">
              Forward-thinking. <em className="text-brass-light">Deeply human.</em>
            </p>
            <p className="mt-6 max-w-sm text-[13px] leading-relaxed text-paper/60">
              A global wealth manager safeguarding assets through innovative solutions, from traditional markets to DeFi.
            </p>
            <ul className="mt-8 flex gap-5 text-[12px] tracking-[0.08em] text-paper/70">
              {SOCIALS.map((s) => (
                <li key={s}><Link href="/contact" aria-label={s} className="link-draw hover:text-white">{s}</Link></li>
              ))}
            </ul>
          </div>

          <div className="grid grid-cols-2 gap-10 sm:grid-cols-3">
            {COLUMNS.map((col) => (
              <nav key={col.title} aria-label={col.title}>
                <p className="eyebrow mb-5 text-brass-light">{col.title}</p>
                <ul className="space-y-3">
                  {col.links.map(([label, href]) => (
                    <li key={label}>
                      <Link
                        href={href}
                        target={href.startsWith("http") ? "_blank" : undefined}
                        rel={href.startsWith("http") ? "noreferrer" : undefined}
                        className="text-[14px] text-paper/75 transition-colors hover:text-white"
                      >
                        {label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>

        <div className="mt-16 flex flex-col gap-4 border-t border-paper/15 pt-6 text-[12px] text-paper/50 md:flex-row md:items-center md:justify-between">
          <p>© {new Date().getFullYear()} JM-Qafri Methuselah. All rights reserved.</p>
          <ul className="flex gap-6">
            {[["Legal", "/legal"], ["Privacy", "/privacy"], ["Terms", "/terms"]].map(([label, href]) => (
              <li key={href}><Link href={href} className="hover:text-white">{label}</Link></li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
