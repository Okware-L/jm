import type { Metadata } from "next";
import Hero from "@/components/home/Hero";
import Pillars from "@/components/home/Pillars";
import Philosophy from "@/components/home/Philosophy";
import Platform from "@/components/home/Platform";
import Insights from "@/components/home/Insights";
import Cta from "@/components/home/Cta";

export const metadata: Metadata = { title: { absolute: "JM-Qafri Methuselah · Wealth, markets and community" } };

export default function HomePage() {
  return (
    <main>
      <Hero />
      <Pillars />
      <Philosophy />
      <Platform />
      <Insights />
      <Cta />
    </main>
  );
}
