import React from "react";
import type { Metadata, Viewport } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import "./globals.css";
import { inter, newsreader } from "@/lib/Fonts";
import AppChrome from "@/components/AppChrome";
import { clerkAppearance } from "@/lib/clerk-appearance";

export const metadata: Metadata = {
  // Absolute base for social-share image URLs. Set NEXT_PUBLIC_SITE_URL to the production origin.
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: "JM-Qafri Methuselah", template: "%s · JM-Qafri" },
  description:
    "JM-Qafri Methuselah is a forward-thinking global wealth manager committed to safeguarding your assets through innovative solutions.",
  icons: { icon: "/jmwhite.svg" },
};

export const viewport: Viewport = { themeColor: "#0a1630" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${newsreader.variable} ${inter.variable}`}>
      <body>
        <ClerkProvider appearance={clerkAppearance}>
          <AppChrome>{children}</AppChrome>
        </ClerkProvider>
      </body>
    </html>
  );
}
