import React from "react";
import Link from "next/link";

type Variant = "primary" | "outline" | "light" | "ghost";

const BASE =
  "group inline-flex items-center justify-center gap-3 font-sans text-[12px] font-medium tracking-[0.14em] uppercase transition-colors duration-300 disabled:opacity-50";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-brand text-white px-7 py-3.5 hover:bg-brand-dark",
  outline: "border border-ink/80 text-ink px-7 py-3.5 hover:bg-ink hover:text-paper",
  light: "bg-paper text-ink px-7 py-3.5 hover:bg-white",
  ghost: "text-current px-0 py-2",
};

export function Arrow({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 8" className={`h-2 w-6 transition-transform duration-300 group-hover:translate-x-1 ${className}`} fill="none" stroke="currentColor" aria-hidden="true">
      <path d="M0 4h22M18 1l4 3-4 3" strokeWidth="1" />
    </svg>
  );
}

interface Props {
  href?: string;
  variant?: Variant;
  arrow?: boolean;
  className?: string;
  children: React.ReactNode;
}

/** Link-or-button with consistent styling. Pass `href` for navigation. */
export default function Button({ href, variant = "primary", arrow = false, className = "", children, ...rest }: Props & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  const cls = `${BASE} ${VARIANTS[variant]} ${className}`;
  const inner = (<>{children}{arrow && <Arrow />}</>);
  if (href) return <Link href={href} className={cls}>{inner}</Link>;
  return <button className={cls} {...rest}>{inner}</button>;
}
