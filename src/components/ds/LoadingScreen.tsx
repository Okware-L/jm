import React from "react";
import MeridianDial from "@/components/art/MeridianDial";

/** Full-screen loading state: a slowly turning dial on ink. */
export default function LoadingScreen({ label }: { label: string }) {
  return (
    <div className="on-ink grid min-h-screen place-items-center bg-ink text-paper" role="status" aria-live="polite">
      <div className="text-center">
        <MeridianDial className="mx-auto mb-8 h-24 w-24 text-paper/60" />
        <p className="eyebrow text-brass-light">{label}</p>
        <p className="display mt-3 text-2xl text-paper/90">JM-Qafri</p>
      </div>
    </div>
  );
}
