"use client";

import React, { useState } from "react";
import { SignIn } from "@clerk/nextjs";
import AuthShell from "@/components/ds/AuthShell";
import { clerkAppearance } from "@/lib/clerk-appearance";
import AdminSignInModal from "./components/AdminSignInModal";

export default function SignInPage() {
  const [showAdminModal, setShowAdminModal] = useState(false);

  return (
    <AuthShell>
      <SignIn routing="hash" signUpUrl="/sign-up" fallbackRedirectUrl="/dashboard" appearance={clerkAppearance} />

      <div className="mt-6 border border-rule bg-white px-6 py-6">
        <p className="eyebrow eyebrow-rule mb-3 text-slate-400">Restricted access</p>
        <p className="mb-5 text-[13.5px] leading-relaxed text-slate-500">
          Administrators use the dedicated sign-in so server-side checks run before a session is created.
        </p>
        <button
          type="button"
          onClick={() => setShowAdminModal(true)}
          className="border border-ink px-5 py-2.5 text-[11px] font-medium uppercase tracking-[0.14em] text-ink transition-colors hover:bg-ink hover:text-paper"
        >
          Admin sign in
        </button>
      </div>

      {showAdminModal && <AdminSignInModal onClose={() => setShowAdminModal(false)} />}
    </AuthShell>
  );
}
