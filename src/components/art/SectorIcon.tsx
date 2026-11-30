import React from "react";

export type SectorIconName =
  | "wealth" | "invest" | "finance" | "pharma" | "health" | "agriculture" | "tech" | "blockchain"
  | "charity" | "art" | "property" | "ai" | "network" | "shield" | "document" | "key";

const PATHS: Record<SectorIconName, React.ReactNode> = {
  wealth: <path d="M3 10l9-6 9 6M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18" />,
  invest: <path d="M3 17l5-5 4 3 8-9M15 6h5v5" />,
  finance: (<><ellipse cx="12" cy="7" rx="7" ry="3" /><path d="M5 7v5c0 1.7 3.1 3 7 3s7-1.3 7-3V7M5 12v5c0 1.7 3.1 3 7 3s7-1.3 7-3v-5" /></>),
  pharma: (<><rect x="3" y="9" width="18" height="6" rx="3" transform="rotate(-45 12 12)" /><path d="M9.5 9.5l5 5" /></>),
  health: <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.6-7 10-7 10zM12 9v5M9.5 11.5h5" />,
  agriculture: <path d="M12 21v-9M12 12c0-4 2.5-6.5 7-6.5 0 4-2.7 6.5-7 6.5zM12 15c0-3-2-5-6-5 0 3 2 5 6 5z" />,
  tech: (<><rect x="7" y="7" width="10" height="10" rx="1" /><path d="M9 3v4M12 3v4M15 3v4M9 17v4M12 17v4M15 17v4M3 9h4M3 12h4M3 15h4M17 9h4M17 12h4M17 15h4" /></>),
  blockchain: <path d="M12 3l7 4v8l-7 4-7-4V7zM12 11l7-4M12 11L5 7M12 11v8" />,
  charity: <path d="M4 14l4-1 3 1h3a1.5 1.5 0 0 1 0 3h-3M11 17l5-1.5 4-2.5a1.4 1.4 0 0 0-1.6-2.3L15 13M12 4.5c1-1.4 3.5-.9 3.5 1 0 1.6-3.5 3.5-3.5 3.5S8.5 7.1 8.5 5.5c0-1.9 2.5-2.4 3.5-1z" />,
  art: (<><rect x="4" y="4" width="16" height="16" /><circle cx="9" cy="9" r="1.5" /><path d="M4 17l5-5 4 4 3-3 4 4" /></>),
  property: <path d="M5 21V4h9v17M14 9h5v12M9 8h1M9 12h1M9 16h1M17 13h.5M3 21h18" />,
  ai: (<><circle cx="12" cy="12" r="3" /><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M18 6l-2.5 2.5M8.5 15.5L6 18" /></>),
  network: (<><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" /></>),
  shield: <path d="M12 3l8 3v6c0 4.5-3.2 7.8-8 9-4.8-1.2-8-4.5-8-9V6zM9 12l2 2 4-4" />,
  document: <path d="M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6" />,
  key: (<><circle cx="8" cy="15" r="4" /><path d="M11 12l9-9M16 7l3 3M14 9l2 2" /></>),
};

/** 24px line icons drawn on a single grid so they sit together as one family. */
export default function SectorIcon({ name, className, strokeWidth = 1.2 }: { name: SectorIconName; className?: string; strokeWidth?: number }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {PATHS[name]}
    </svg>
  );
}
