"use client";

import Image from "next/image";
import ContourField from "@/components/art/ContourField";

interface Props {
  kind: "error" | "empty";
  message?: string | null;
  onRetry: () => void | Promise<void>;
}

/** Shown instead of a dashboard when real data could not be loaded or does not exist yet. */
export default function WorkspaceStatus({ kind, message, onRetry }: Props) {
  const isError = kind === "error";
  return (
    <div className="on-ink relative isolate grid min-h-screen place-items-center overflow-hidden bg-ink px-6 text-paper">
      <ContourField seed={isError ? 61 : 17} rings={14} peaks={3} stroke="#7e93bd" className="pointer-events-none absolute inset-0 -z-10 h-full w-full opacity-25" />
      <div className="max-w-md text-center">
        <Image src="/jmwhite.svg" alt="JM-Qafri" width={120} height={40} className="mx-auto mb-10 h-12 w-auto" />
        <p className="eyebrow mb-4 text-brass-light">{isError ? "Could not load" : "Nothing here yet"}</p>
        <h1 className="display text-[2.2rem] text-paper">
          {isError ? "We couldn't open your workspace" : "Your workspace has no records yet"}
        </h1>
        <p className="mt-5 text-sm leading-relaxed text-paper/70">
          {isError
            ? message || "Something went wrong while loading your data. Your information is safe; please try again."
            : "We couldn't find records linked to your account. If you just registered, give it a moment and retry. Otherwise contact your administrator."}
        </p>
        <button onClick={() => void onRetry()} className="mt-9 bg-paper px-6 py-3 text-[12px] font-medium uppercase tracking-[0.14em] text-ink transition-colors hover:bg-white">
          Try again
        </button>
      </div>
    </div>
  );
}
