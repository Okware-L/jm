import React from "react";
import Section from "@/components/ds/Section";
import Reveal from "@/components/ds/Reveal";
import Button from "@/components/ds/Button";
import MeridianDial from "@/components/art/MeridianDial";

export default function Cta() {
  return (
    <Section tone="paper" className="overflow-hidden">
      <Reveal className="relative grid items-center gap-10 border border-rule bg-white p-8 md:grid-cols-[1.4fr_1fr] md:p-16">
        <div>
          <p className="eyebrow eyebrow-rule mb-6 text-slate-400">Begin</p>
          <h2 className="display text-[clamp(2.2rem,4.6vw,4rem)]">
            Let&apos;s talk about <em className="text-brand">your next chapter.</em>
          </h2>
          <p className="mt-6 max-w-lg text-[15px] leading-[1.8] text-slate-600">
            Open an account in minutes, or speak with our team about wealth planning, investing and financing.
          </p>
          <div className="mt-9 flex flex-wrap gap-4">
            <Button href="/register" arrow>Open an account</Button>
            <Button href="/contact" variant="outline">Speak to us</Button>
          </div>
        </div>
        <MeridianDial className="mx-auto hidden w-full max-w-[320px] text-brand/70 md:block" />
      </Reveal>
    </Section>
  );
}
