"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import SectorIcon, { type SectorIconName } from "@/components/art/SectorIcon";
import { Arrow } from "@/components/ds/Button";

interface Item { href: string; label: string; blurb: string; icon: SectorIconName }
interface Group { key: string; label: string; intro: string; items: Item[] }

const GROUPS: Group[] = [
  {
    key: "solutions",
    label: "Solutions",
    intro: "Wealth, markets and ventures, under one roof.",
    items: [
      { href: "/Invest", label: "Invest", blurb: "Equities, real assets and DeFi, managed with care.", icon: "invest" },
      { href: "/markets", label: "Markets", blurb: "Sector markets and liquidity you can follow.", icon: "finance" },
      { href: "/Acquisitions", label: "Acquisitions", blurb: "Valuation and capital for growing businesses.", icon: "property" },
      { href: "/membership", label: "Membership", blurb: "Join the network of business leaders.", icon: "network" },
      { href: "/pharma", label: "Pharma", blurb: "Clinics and healthcare that reach further.", icon: "pharma" },
      { href: "/charity", label: "Charity", blurb: "Giving that is accountable and visible.", icon: "charity" },
      { href: "/art", label: "Art", blurb: "Artists, contests and collectors.", icon: "art" },
      { href: "/architecture", label: "Architecture", blurb: "A contest for the next generation.", icon: "tech" },
    ],
  },
  {
    key: "company",
    label: "Company",
    intro: "Who we are, and who we build with.",
    items: [
      { href: "/About", label: "About us", blurb: "Our network, philosophy and purpose.", icon: "wealth" },
      { href: "/portfolio", label: "Portfolio", blurb: "What we back and why.", icon: "blockchain" },
      { href: "/partnership", label: "Partnership", blurb: "Work with us as a solution partner.", icon: "key" },
      { href: "/careers", label: "Careers", blurb: "Roles and open tenders.", icon: "ai" },
      { href: "/petition", label: "Petition", blurb: "Add your name to our cause.", icon: "document" },
      { href: "/contact", label: "Contact", blurb: "Speak with our team.", icon: "agriculture" },
    ],
  },
  {
    key: "insights",
    label: "Insights",
    intro: "Research and answers, in plain language.",
    items: [
      { href: "/blog", label: "Research", blurb: "Our latest thinking on markets and sectors.", icon: "document" },
      { href: "/FAQ", label: "Questions", blurb: "How accounts, custody and access work.", icon: "shield" },
      { href: "/legal", label: "Legal", blurb: "Disclaimers and important information.", icon: "shield" },
    ],
  },
];

const BARE_ROUTES = ["/register", "/signin", "/sign-up", "/admin", "/dashboard", "/company", "/worker", "/client", "/funding"];

export default function Navbar() {
  const pathname = usePathname();
  const { isSignedIn } = useAuth();
  const [open, setOpen] = useState<string | null>(null);
  const [mobile, setMobile] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const hide = BARE_ROUTES.some((r) => pathname.startsWith(r));

  useEffect(() => { setOpen(null); setMobile(false); }, [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(null); setMobile(false); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobile ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [mobile]);

  const hoverOpen = useCallback((key: string) => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setOpen(key);
  }, []);
  const hoverClose = useCallback(() => {
    closeTimer.current = setTimeout(() => setOpen(null), 140);
  }, []);

  if (hide) return null;

  const active = GROUPS.find((g) => g.key === open) ?? null;

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 bg-paper transition-shadow duration-300 ${scrolled ? "shadow-[0_1px_0_var(--color-rule)]" : ""}`}
      onMouseLeave={hoverClose}
    >
      {/* utility strip */}
      <div className="on-ink hidden bg-ink text-paper/70 lg:block">
        <div className="container-x flex h-9 items-center justify-between text-[11px] tracking-[0.06em]">
          <p className="text-paper/55">Wealth, markets and community. Built on trust.</p>
          <nav aria-label="Utility" className="flex items-center gap-6">
            <Link href="/contact" className="hover:text-white">Contact</Link>
            <Link href="/FAQ" className="hover:text-white">FAQ</Link>
            <Link href="/legal" className="hover:text-white">Legal</Link>
          </nav>
        </div>
      </div>

      {/* main bar */}
      <div className="container-x flex h-[68px] items-center justify-between lg:h-[76px]">
        <Link href="/" aria-label="JM-Qafri home" className="shrink-0">
          <Image src="/jmlogoblack.svg" alt="JM-Qafri" width={120} height={40} priority className="h-12 w-auto lg:h-16" />
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
          {GROUPS.map((g) => (
            <button
              key={g.key}
              type="button"
              aria-expanded={open === g.key}
              aria-haspopup="true"
              onMouseEnter={() => hoverOpen(g.key)}
              onFocus={() => hoverOpen(g.key)}
              onClick={() => setOpen(open === g.key ? null : g.key)}
              className={`relative px-4 py-2 text-[13px] font-medium tracking-[0.04em] transition-colors ${open === g.key ? "text-brand" : "text-ink hover:text-brand"}`}
            >
              {g.label}
              <span className={`absolute inset-x-4 -bottom-0.5 h-px bg-brass transition-transform duration-300 ${open === g.key ? "scale-x-100" : "scale-x-0"}`} />
            </button>
          ))}
        </nav>

        <div className="hidden items-center gap-5 lg:flex">
          {isSignedIn ? (
            <Link href="/dashboard" className="bg-brand px-6 py-2.5 text-[12px] font-medium uppercase tracking-[0.14em] text-white transition-colors hover:bg-brand-dark">
              Dashboard
            </Link>
          ) : (
            <>
              <Link href="/signin" className="link-draw text-[13px] font-medium text-ink">Sign in</Link>
              <Link href="/register" className="bg-brand px-6 py-2.5 text-[12px] font-medium uppercase tracking-[0.14em] text-white transition-colors hover:bg-brand-dark">
                Open an account
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="relative h-10 w-10 lg:hidden"
          aria-label={mobile ? "Close menu" : "Open menu"}
          aria-expanded={mobile}
          onClick={() => setMobile((v) => !v)}
        >
          <span className={`absolute left-2 top-[15px] h-px w-6 bg-ink transition-transform duration-300 ${mobile ? "translate-y-[5px] rotate-45" : ""}`} />
          <span className={`absolute left-2 top-[25px] h-px w-6 bg-ink transition-transform duration-300 ${mobile ? "-translate-y-[5px] -rotate-45" : ""}`} />
        </button>
      </div>

      {/* mega menu */}
      {active && (
        <div className="absolute inset-x-0 top-full hidden border-t border-rule bg-paper shadow-[0_24px_48px_-24px_rgba(10,22,48,0.25)] lg:block" onMouseEnter={() => closeTimer.current && clearTimeout(closeTimer.current)}>
          <div className="container-x grid grid-cols-[280px_1fr] gap-16 py-12">
            <div>
              <p className="eyebrow eyebrow-rule mb-5 text-slate-400">{active.label}</p>
              <p className="display text-[1.9rem] leading-[1.15] text-ink">{active.intro}</p>
            </div>
            <ul className="grid grid-cols-2 gap-x-10 gap-y-1 xl:grid-cols-3">
              {active.items.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="group flex gap-4 border-t border-rule py-5 hover:border-brass">
                    <SectorIcon name={item.icon} className="mt-0.5 h-6 w-6 shrink-0 text-brand" />
                    <span>
                      <span className="flex items-center gap-2 text-[15px] font-medium text-ink">
                        {item.label}
                        <Arrow className="text-brass opacity-0 transition-opacity group-hover:opacity-100" />
                      </span>
                      <span className="mt-1 block text-[13px] leading-relaxed text-slate-500">{item.blurb}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* mobile sheet */}
      {mobile && (
        <div className="fixed inset-x-0 bottom-0 top-[68px] overflow-y-auto bg-paper lg:hidden">
          <div className="container-x py-8">
            {GROUPS.map((g) => (
              <div key={g.key} className="mb-8">
                <p className="eyebrow eyebrow-rule mb-3 text-slate-400">{g.label}</p>
                <ul>
                  {g.items.map((item) => (
                    <li key={item.href}>
                      <Link href={item.href} className="flex items-center justify-between border-t border-rule py-4 text-[17px] text-ink">
                        {item.label}
                        <Arrow className="text-brass" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            <div className="flex flex-col gap-3 pt-2">
              {isSignedIn ? (
                <Link href="/dashboard" className="bg-brand py-4 text-center text-[12px] font-medium uppercase tracking-[0.14em] text-white">Dashboard</Link>
              ) : (
                <>
                  <Link href="/register" className="bg-brand py-4 text-center text-[12px] font-medium uppercase tracking-[0.14em] text-white">Open an account</Link>
                  <Link href="/signin" className="border border-ink py-4 text-center text-[12px] font-medium uppercase tracking-[0.14em] text-ink">Sign in</Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
