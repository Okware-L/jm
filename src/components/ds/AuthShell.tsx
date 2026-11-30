import React from "react";
import Image from "next/image";
import Link from "next/link";
import ContourField from "@/components/art/ContourField";
import MeridianDial from "@/components/art/MeridianDial";

/** Split-screen frame shared by sign-in, sign-up and registration. */
export default function AuthShell({ children, quote = true, wide = false }: { children: React.ReactNode; quote?: boolean; wide?: boolean }) {
  return (
    <div className="flex min-h-screen bg-paper">
      <aside className="on-ink relative isolate hidden w-[44%] max-w-[640px] shrink-0 flex-col justify-between overflow-hidden bg-ink p-14 text-paper lg:flex">
        <ContourField seed={14} rings={16} peaks={3} stroke="#7e93bd" className="pointer-events-none absolute inset-0 -z-10 h-full w-full opacity-25" />
        <div className="pointer-events-none absolute -bottom-40 -right-40 -z-10 w-[560px] text-paper/50">
          <MeridianDial className="h-full w-full" />
        </div>

        <Link href="/" aria-label="JM-Qafri home"><Image src="/jmwhite.svg" alt="JM-Qafri" width={120} height={40} className="h-14 w-auto" /></Link>

        {quote && (
          <div>
            <p className="eyebrow eyebrow-rule mb-6 text-brass-light">Community Hub</p>
            <p className="display max-w-md text-[clamp(2rem,3.2vw,3rem)] text-paper">
              Forward-thinking. <em className="text-brass-light">Deeply human.</em>
            </p>
          </div>
        )}
        <p className="eyebrow text-paper/45">Connect · Fund · Grow</p>
      </aside>

      <div className="flex flex-1 flex-col justify-center px-6 py-12 sm:px-12">
        <Link href="/" className="mb-10 lg:hidden" aria-label="JM-Qafri home"><Image src="/jmlogoblack.svg" alt="JM-Qafri" width={120} height={40} className="h-12 w-auto" /></Link>
        <div className={`mx-auto w-full ${wide ? "max-w-xl" : "max-w-md"}`}>{children}</div>
      </div>
    </div>
  );
}
