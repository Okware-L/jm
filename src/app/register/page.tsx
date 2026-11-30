"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth, useClerk } from "@clerk/nextjs";
import SectorIcon, { type SectorIconName } from "@/components/art/SectorIcon";
import ContourField from "@/components/art/ContourField";
import { Arrow } from "@/components/ds/Button";
import { apiFetch } from "@/lib/api-client";

const ROLES: { key: "company" | "client" | "funding"; icon: SectorIconName; title: string; tagline: string; points: string[] }[] = [
  {
    key: "company", icon: "property", title: "Company", tagline: "Run a workspace for your team and clients",
    points: ["You become the company admin", "Manage workers, clients and documents", "Due diligence and signatures in one place"],
  },
  {
    key: "client", icon: "key", title: "Client", tagline: "Get matched with a dedicated account manager",
    points: ["Secure document exchange", "Track every request and service", "Sign with a verified account or wallet"],
  },
  {
    key: "funding", icon: "invest", title: "Funding recipient", tagline: "Fund growth and track your milestones",
    points: ["Link a wallet to your account", "Milestone-based funding", "A complete, auditable history"],
  },
];

export default function RegisterPage() {
  const router = useRouter();
  const { isLoaded, isSignedIn } = useAuth();
  const { openUserProfile } = useClerk();
  const [checking, setChecking] = useState(true);
  const [needsVerifiedEmail, setNeedsVerifiedEmail] = useState(false);

  // Already registered? Skip straight to the dashboard.
  useEffect(() => {
    if (!isLoaded) return;
    if (!isSignedIn) { setChecking(false); return; }
    apiFetch<{ profile: unknown; needsVerifiedEmail?: boolean }>("/api/me")
      .then((me) => {
        if (me.profile) { router.replace("/dashboard"); return; }
        setNeedsVerifiedEmail(Boolean(me.needsVerifiedEmail));
        setChecking(false);
      })
      .catch(() => setChecking(false));
  }, [isLoaded, isSignedIn, router]);

  if (checking) return <div className="grid min-h-screen place-items-center bg-paper"><div className="h-px w-8 animate-pulse bg-brand" /></div>;

  // Signed-in users go straight to the short form; others create an account first, then land on it.
  const hrefFor = (key: string) => (isSignedIn ? `/register/${key}` : `/sign-up?role=${key}&redirect_url=${encodeURIComponent(`/register/${key}`)}`);

  return (
    <div className="min-h-screen bg-paper">
      <header className="on-ink relative isolate overflow-hidden bg-ink text-paper">
        <ContourField seed={15} rings={12} peaks={2} stroke="#7e93bd" className="pointer-events-none absolute inset-0 -z-10 h-full w-full opacity-[0.22]" />
        <div className="container-x flex items-center justify-between py-6">
          <Link href="/" aria-label="JM-Qafri home"><Image src="/jmwhite.svg" alt="JM-Qafri" width={120} height={40} className="h-12 w-auto" /></Link>
          {!isSignedIn && <Link href="/signin" className="text-[13px] text-paper/80 hover:text-white">Already have an account? <span className="underline">Sign in</span></Link>}
        </div>
        <div className="container-x pb-16 pt-10 md:pb-20">
          <p className="eyebrow eyebrow-rule mb-6 text-brass-light">Open an account</p>
          <h1 className="display max-w-3xl text-[clamp(2.4rem,5vw,4.2rem)] text-paper">Who are you <em className="text-brass-light">joining as?</em></h1>
          <p className="mt-6 max-w-xl text-[15px] leading-relaxed text-paper/70">Choose one. Next you&apos;ll create your account, then a single short form puts you in your workspace. About two minutes.</p>
        </div>
      </header>

      <main className="container-x py-14">
        {needsVerifiedEmail && (
          <div className="mb-10 max-w-xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm leading-relaxed text-amber-900">
            You signed in with a wallet. Wallets are linked to an account rather than used to create one, so add and verify an email address first.{" "}
            <button type="button" onClick={() => openUserProfile()} className="font-medium underline">Add an email</button>
          </div>
        )}

        <ul className="grid gap-px border border-rule bg-rule md:grid-cols-3">
          {ROLES.map((role) => (
            <li key={role.key} className="bg-white">
              <Link href={hrefFor(role.key)} className="group flex h-full flex-col p-8 transition-colors hover:bg-ink">
                <SectorIcon name={role.icon} className="h-9 w-9 text-brand transition-colors group-hover:text-brass-light" />
                <h2 className="display mt-10 text-[1.9rem] text-ink transition-colors group-hover:text-paper">{role.title}</h2>
                <p className="mt-2 text-[14px] text-slate-500 transition-colors group-hover:text-paper/70">{role.tagline}</p>
                <ul className="mt-6 space-y-2 text-[13px] text-slate-600 transition-colors group-hover:text-paper/80">
                  {role.points.map((p) => <li key={p} className="flex gap-3"><span className="mt-[9px] h-px w-3 shrink-0 bg-brass" />{p}</li>)}
                </ul>
                <span className="mt-auto inline-flex items-center gap-3 pt-10 text-[11px] font-medium uppercase tracking-[0.16em] text-brand transition-colors group-hover:text-brass-light">Continue <Arrow /></span>
              </Link>
            </li>
          ))}
        </ul>

        <p className="mt-10 max-w-2xl text-[13px] leading-relaxed text-slate-500">
          Looking to join a company as an <b className="font-medium text-ink">account manager</b>? Your company admin adds you, and you&apos;ll get an invitation by email. Just sign in with that address.
        </p>
      </main>
    </div>
  );
}
