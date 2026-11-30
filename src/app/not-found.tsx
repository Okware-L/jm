import type { Metadata } from "next";
import ContourField from "@/components/art/ContourField";
import Button from "@/components/ds/Button";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main className="on-ink relative isolate grid min-h-[80vh] place-items-center overflow-hidden bg-ink px-6 pb-24 pt-[calc(var(--header-h)+48px)] text-paper">
      <ContourField seed={404} rings={16} peaks={3} stroke="#7e93bd" className="pointer-events-none absolute inset-0 -z-10 h-full w-full opacity-25" />
      <div className="max-w-xl text-center">
        <p className="display text-[clamp(5rem,16vw,11rem)] leading-none text-brass-light">404</p>
        <h1 className="display mt-4 text-[clamp(1.8rem,3.4vw,2.8rem)] text-paper">This page has moved, or never existed.</h1>
        <p className="mx-auto mt-5 max-w-md text-[15px] leading-relaxed text-paper/70">Let&apos;s get you back to somewhere useful.</p>
        <div className="mt-10 flex flex-wrap justify-center gap-4">
          <Button href="/" variant="light" arrow>Home</Button>
          <Button href="/contact" variant="ghost" arrow className="text-paper/90 hover:text-white">Contact us</Button>
        </div>
      </div>
    </main>
  );
}
