import type { ComponentProps } from "react";
import type { ClerkProvider } from "@clerk/nextjs";

type Appearance = NonNullable<ComponentProps<typeof ClerkProvider>["appearance"]>;

/** One Clerk theme for every widget (sign-in, sign-up, org switcher, profile). */
export const clerkAppearance: Appearance = {
  variables: {
    colorPrimary: "#1a3a73",
    colorText: "#0a1630",
    colorTextSecondary: "#565a6b",
    colorBackground: "#ffffff",
    colorInputBackground: "#ffffff",
    colorInputText: "#0a1630",
    borderRadius: "0px",
    fontFamily: "var(--font-inter), ui-sans-serif, system-ui, sans-serif",
    fontSize: "14px",
  },
  elements: {
    rootBox: "w-full",
    card: "shadow-none border border-slate-200 rounded-none w-full",
    headerTitle: "font-serif font-light text-[1.7rem] tracking-[-0.01em]",
    headerSubtitle: "text-slate-500",
    socialButtonsBlockButton: "rounded-none border-slate-300 shadow-none hover:bg-slate-50",
    formButtonPrimary: "rounded-none bg-brand hover:bg-brand-dark uppercase tracking-[0.14em] text-[12px] font-medium shadow-none",
    formFieldInput: "rounded-none border-slate-300 shadow-none",
    footerActionLink: "text-brand font-medium",
    identityPreviewEditButton: "text-brand",
  },
};
