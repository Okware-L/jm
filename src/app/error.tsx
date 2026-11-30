"use client";

import { useEffect } from "react";
import Button from "@/components/ds/Button";

export default function GlobalRouteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);

  return (
    <main className="grid min-h-[70vh] place-items-center bg-paper px-6 pb-24 pt-[calc(var(--header-h)+48px)]">
      <div className="max-w-md text-center">
        <p className="eyebrow eyebrow-rule mb-5 text-slate-400">Something went wrong</p>
        <h1 className="display text-[2.4rem] text-ink">We hit an unexpected problem.</h1>
        <p className="mt-5 text-[15px] leading-relaxed text-slate-500">Your information is safe. Please try again, and contact us if it keeps happening.</p>
        {error.digest && <p className="mt-3 text-xs text-slate-400">Reference: {error.digest}</p>}
        <div className="mt-9 flex justify-center gap-4">
          <Button onClick={reset}>Try again</Button>
          <Button href="/" variant="outline">Home</Button>
        </div>
      </div>
    </main>
  );
}
