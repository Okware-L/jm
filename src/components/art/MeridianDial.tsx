import React from "react";

const LABELS = ["Wealth Planning", "DeFi", "Pharma", "Agriculture", "Blockchain", "AI Medicine", "Real Estate", "Acquisitions"];

/**
 * A precision-instrument motif: graduated bezel, concentric scales, sector
 * labels around the rim and a slowly turning brass sweep. Decorative only.
 */
export default function MeridianDial({ className }: { className?: string }) {
  const ticks = Array.from({ length: 120 }, (_, i) => {
    const a = (i * 3 * Math.PI) / 180;
    const major = i % 5 === 0;
    const r1 = 286;
    const r2 = major ? 270 : 278;
    return (
      <line
        key={i}
        x1={300 + Math.sin(a) * r1}
        y1={300 - Math.cos(a) * r1}
        x2={300 + Math.sin(a) * r2}
        y2={300 - Math.cos(a) * r2}
        strokeWidth={major ? 1.2 : 0.6}
        opacity={major ? 0.9 : 0.5}
      />
    );
  });

  return (
    <svg viewBox="0 0 600 600" className={className} fill="none" stroke="currentColor" aria-hidden="true">
      <circle cx="300" cy="300" r="296" strokeWidth="0.8" opacity="0.6" />
      {ticks}

      {/* sector labels on the rim */}
      <g stroke="none" fill="currentColor" fontSize="9.5" letterSpacing="2.4" textAnchor="middle" opacity="0.75" style={{ fontFamily: "var(--font-sans)" }}>
        {LABELS.map((label, i) => (
          <text key={label} x="300" y="56" transform={`rotate(${i * 45 + 22.5} 300 300)`}>
            {label.toUpperCase()}
          </text>
        ))}
      </g>

      <circle cx="300" cy="300" r="232" strokeWidth="0.8" opacity="0.7" />
      <circle cx="300" cy="300" r="176" strokeWidth="0.6" opacity="0.5" strokeDasharray="2 5" />
      <circle cx="300" cy="300" r="120" strokeWidth="0.8" opacity="0.7" />
      <circle cx="300" cy="300" r="64" strokeWidth="0.6" opacity="0.5" />

      {/* radial hairlines */}
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i * 45 * Math.PI) / 180;
        return (
          <line key={i} x1={300 + Math.sin(a) * 64} y1={300 - Math.cos(a) * 64} x2={300 + Math.sin(a) * 232} y2={300 - Math.cos(a) * 232} strokeWidth="0.5" opacity="0.4" />
        );
      })}

      {/* brass sweep */}
      <g className="dial-sweep" style={{ color: "var(--color-brass-light)" }}>
        <path d="M300 68 A232 232 0 0 1 532 300" stroke="currentColor" strokeWidth="1.6" />
        <line x1="300" y1="300" x2="300" y2="68" stroke="currentColor" strokeWidth="0.8" opacity="0.7" />
        <circle cx="300" cy="68" r="4.5" fill="currentColor" stroke="none" />
      </g>
      <circle cx="300" cy="300" r="3" fill="currentColor" stroke="none" />
    </svg>
  );
}
