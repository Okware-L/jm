import React from "react";

/** Small deterministic PRNG so the artwork is identical on server and client. */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Props {
  /** Different seeds give different landscapes. */
  seed?: number;
  /** Number of nested contour lines per peak. */
  rings?: number;
  peaks?: number;
  stroke?: string;
  accentStroke?: string;
  className?: string;
  /** Every Nth line is drawn in the accent colour, like an index contour on a map. */
  indexEvery?: number;
}

/**
 * Procedurally generated topographic contour lines: nested, wobbling closed
 * curves around a few peaks. Pure SVG, no images; scales to any size.
 */
export default function ContourField({
  seed = 7,
  rings = 16,
  peaks = 3,
  stroke = "currentColor",
  accentStroke = "var(--color-brass)",
  indexEvery = 5,
  className,
}: Props) {
  const rand = mulberry32(seed);
  const W = 800;
  const H = 600;
  const paths: { d: string; accent: boolean; o: number }[] = [];

  for (let p = 0; p < peaks; p++) {
    const cx = W * (0.2 + rand() * 0.6);
    const cy = H * (0.2 + rand() * 0.6);
    const maxR = 150 + rand() * 170;
    const phases = [rand() * 6.28, rand() * 6.28, rand() * 6.28];
    const amps = [0.1 + rand() * 0.12, 0.06 + rand() * 0.08, 0.03 + rand() * 0.05];

    for (let k = 1; k <= rings; k++) {
      const base = (k / rings) * maxR;
      const pts: string[] = [];
      const steps = 120;
      for (let s = 0; s <= steps; s++) {
        const t = (s / steps) * Math.PI * 2;
        const wobble =
          1 +
          amps[0] * Math.sin(2 * t + phases[0] + k * 0.11) +
          amps[1] * Math.sin(3 * t + phases[1] - k * 0.07) +
          amps[2] * Math.sin(5 * t + phases[2] + k * 0.2);
        const r = base * wobble;
        pts.push(`${(cx + Math.cos(t) * r * 1.25).toFixed(1)} ${(cy + Math.sin(t) * r).toFixed(1)}`);
      }
      paths.push({ d: `M${pts.join("L")}Z`, accent: k % indexEvery === 0, o: 0.25 + (k / rings) * 0.55 });
    }
  }

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={className} fill="none" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      {paths.map((p, i) => (
        <path
          key={i}
          d={p.d}
          stroke={p.accent ? accentStroke : stroke}
          strokeWidth={p.accent ? 1.1 : 0.7}
          opacity={p.accent ? 0.9 : p.o}
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </svg>
  );
}
