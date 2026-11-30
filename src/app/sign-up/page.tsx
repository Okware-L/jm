"use client";

import React, { Suspense } from "react";
import { SignUp } from "@clerk/nextjs";
import { useSearchParams } from "next/navigation";
import AuthShell from "@/components/ds/AuthShell";
import { clerkAppearance } from "@/lib/clerk-appearance";

const ROLE_LABEL: Record<string, string> = { company: "a company", client: "a client", funding: "a funding recipient" };

/** Only same-site relative paths are allowed as a post-sign-up destination (no open redirects). */
const safeNext = (value: string | null, fallback: string) =>
  value && value.startsWith("/") && !value.startsWith("//") ? value : fallback;

function SignUpInner() {
  const params = useSearchParams();
  const role = params.get("role");
  const known = role && role in ROLE_LABEL ? role : null;
  const next = safeNext(params.get("redirect_url"), known ? `/register/${known}` : "/register");

  return (
    <AuthShell>
      {known && (
        <div className="mb-6 border border-rule bg-white px-4 py-3 text-[13px] text-slate-600">
          Step 1 of 2: create your account. Next, one short form to set up your workspace as <b className="font-medium text-ink">{ROLE_LABEL[known]}</b>.
        </div>
      )}
      <SignUp routing="hash" signInUrl={`/signin?redirect_url=${encodeURIComponent(next)}`} forceRedirectUrl={next} appearance={clerkAppearance} />
    </AuthShell>
  );
}

export default function SignUpPage() {
  return <Suspense fallback={null}><SignUpInner /></Suspense>;
}
