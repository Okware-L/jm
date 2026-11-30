"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { ThirdwebProvider } from "thirdweb/react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Toaster } from "@/components/ui/sonner";

/** Routes that are full-bleed app surfaces and bring their own chrome. */
const BARE_PREFIXES = ["/register", "/signin", "/sign-up", "/admin", "/dashboard", "/company", "/worker", "/client", "/funding"];

/**
 * Renders the site header and footer exactly once, for public pages.
 * Pages must not render their own Navbar/Footer.
 */
export default function AppChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const bare = BARE_PREFIXES.some((route) => pathname.startsWith(route));

  return (
    <ThirdwebProvider>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:bg-ink focus:px-4 focus:py-2 focus:text-paper">
        Skip to content
      </a>
      <Navbar />
      <div id="main">{children}</div>
      {!bare && <Footer />}
      <Toaster />
    </ThirdwebProvider>
  );
}
