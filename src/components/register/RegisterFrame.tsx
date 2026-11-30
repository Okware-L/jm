"use client";

import React, { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth, useClerk, useUser } from "@clerk/nextjs";
import AuthShell from "@/components/ds/AuthShell";
import LoadingScreen from "@/components/ds/LoadingScreen";
import { apiFetch } from "@/lib/api-client";

export type RegisterRole = "company" | "client" | "funding";
const WORKSPACE: Record<RegisterRole, string> = { company: "/company", client: "/client", funding: "/funding" };

interface Props {
  role: RegisterRole;
  eyebrow: string;
  title: React.ReactNode;
  intro: string;
  submitLabel: string;
  /** Validate and submit. Return false to stay on the page (e.g. validation errors). */
  onSubmit: () => Promise<boolean | void>;
  children: React.ReactNode;
}

/**
 * One-screen registration shell. The visitor is already signed in by the time
 * they see it (account creation happens first, on /sign-up), so there is no
 * identity step, no bounce away mid-form, and the end of the form goes straight
 * to their workspace.
 */
export default function RegisterFrame({ role, eyebrow, title, intro, submitLabel, onSubmit, children }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const { isLoaded, isSignedIn } = useAuth();
  const { user } = useUser();
  const { signOut, openUserProfile } = useClerk();
  const [ready, setReady] = useState(false);
  const [needsEmail, setNeedsEmail] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isLoaded) return;
    if (!isSignedIn) {
      router.replace(`/sign-up?role=${role}&redirect_url=${encodeURIComponent(pathname)}`);
      return;
    }
    apiFetch<{ profile: { role?: string } | null; needsVerifiedEmail?: boolean }>("/api/me")
      .then(({ profile, needsVerifiedEmail }) => {
        if (profile) { router.replace("/dashboard"); return; }
        setNeedsEmail(Boolean(needsVerifiedEmail));
        setReady(true);
      })
      .catch(() => setReady(true));
  }, [isLoaded, isSignedIn, pathname, role, router]);

  if (!ready) return <LoadingScreen label="Preparing your registration" />;

  const email = user?.primaryEmailAddress?.emailAddress ?? "";

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const result = await onSubmit();
      if (result === false) return;
      router.replace(WORKSPACE[role]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell wide>
      <p className="eyebrow eyebrow-rule mb-4 text-slate-400">{eyebrow}</p>
      <h1 className="display text-[clamp(2rem,3.4vw,2.8rem)] text-ink">{title}</h1>
      <p className="mt-3 text-[14px] leading-relaxed text-slate-500">{intro}</p>

      <div className="mt-6 flex items-center justify-between gap-4 border border-rule bg-white px-4 py-3 text-[13px]">
        <span className="min-w-0 truncate text-slate-600">Signed in as <b className="font-medium text-ink">{email || "your account"}</b></span>
        <button type="button" onClick={() => void signOut({ redirectUrl: `/sign-up?role=${role}` })} className="shrink-0 text-brand underline">Not you?</button>
      </div>

      {needsEmail && (
        <div className="mt-4 border border-amber-200 bg-amber-50 px-4 py-3 text-[13px] leading-relaxed text-amber-900">
          Your account has no verified email yet, which we need to create a workspace.{" "}
          <button type="button" onClick={() => openUserProfile()} className="font-medium underline">Add an email</button>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-7">
        {children}
        {error && <p role="alert" className="border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700">{error}</p>}
        <button
          type="submit"
          disabled={busy || needsEmail}
          className="w-full bg-brand px-6 py-4 text-[12px] font-medium uppercase tracking-[0.16em] text-white transition-colors hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-50"
        >
          {busy ? "Creating your workspace…" : submitLabel}
        </button>
        <p className="text-center text-xs text-slate-400">You can add the remaining details later, from inside your workspace.</p>
      </form>
    </AuthShell>
  );
}
