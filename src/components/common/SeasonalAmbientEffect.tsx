import { useSeasonalTheme } from "@/hooks/useSeasonalTheme";
import type { ParticleShape } from "@/lib/utils/festivalThemes";
import { cn } from "@/lib/utils/cn";

interface ParticleSeed {
  id: number;
  leftPct: number;
  sizePx: number;
  durationSec: number;
  delaySec: number;
  opacity: number;
  colorIndex: 0 | 1 | 2;
}

const PARTICLE_SEEDS: ParticleSeed[] = [
  { id: 1, leftPct: 4, sizePx: 14, durationSec: 15, delaySec: -2, opacity: 0.42, colorIndex: 0 },
  { id: 2, leftPct: 11, sizePx: 10, durationSec: 19, delaySec: -9, opacity: 0.32, colorIndex: 1 },
  { id: 3, leftPct: 19, sizePx: 16, durationSec: 16, delaySec: -4, opacity: 0.36, colorIndex: 2 },
  { id: 4, leftPct: 27, sizePx: 11, durationSec: 21, delaySec: -14, opacity: 0.28, colorIndex: 0 },
  { id: 5, leftPct: 36, sizePx: 15, durationSec: 17, delaySec: -7, opacity: 0.38, colorIndex: 1 },
  { id: 6, leftPct: 44, sizePx: 10, durationSec: 22, delaySec: -11, opacity: 0.28, colorIndex: 2 },
  { id: 7, leftPct: 53, sizePx: 14, durationSec: 16, delaySec: -3, opacity: 0.35, colorIndex: 0 },
  { id: 8, leftPct: 62, sizePx: 12, durationSec: 20, delaySec: -15, opacity: 0.30, colorIndex: 1 },
  { id: 9, leftPct: 71, sizePx: 16, durationSec: 18, delaySec: -6, opacity: 0.38, colorIndex: 2 },
  { id: 10, leftPct: 79, sizePx: 11, durationSec: 23, delaySec: -12, opacity: 0.28, colorIndex: 0 },
  { id: 11, leftPct: 87, sizePx: 15, durationSec: 17, delaySec: -5, opacity: 0.36, colorIndex: 1 },
  { id: 12, leftPct: 94, sizePx: 12, durationSec: 19, delaySec: -10, opacity: 0.32, colorIndex: 2 },
];

function ParticleGlyph({
  shape,
  size,
  color,
}: {
  shape: ParticleShape;
  size: number;
  color: string;
}) {
  if (shape === "snowflake") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round">
        <path d="M12 2v20M4.93 7l14.14 10M19.07 7L4.93 17" />
        <path d="M9.5 4.5L12 7l2.5-2.5M9.5 19.5L12 17l2.5 2.5" />
      </svg>
    );
  }
  if (shape === "lantern") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
        <circle cx="12" cy="12" r="5" opacity="0.85" />
        <circle cx="12" cy="12" r="9" opacity="0.22" />
      </svg>
    );
  }
  if (shape === "petal" || shape === "tricolor") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
        <path d="M12 3C16 7 18 12 12 21C6 12 8 7 12 3Z" opacity="0.85" />
      </svg>
    );
  }
  if (shape === "kite") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
        <path d="M12 2L20 10L12 18L4 10L12 2Z" opacity="0.82" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
      <path d="M12 2L14.4 9.6L22 12L14.4 14.4L12 22L9.6 14.4L2 12L9.6 9.6L12 2Z" opacity="0.8" />
    </svg>
  );
}

export function SeasonalAmbientOverlay() {
  const { theme, festivalEffectsEnabled } = useSeasonalTheme();

  if (!festivalEffectsEnabled) return null;

  const isAcademicOnly = theme.id === "academic";
  const particles = isAcademicOnly ? PARTICLE_SEEDS.slice(0, 5) : PARTICLE_SEEDS;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-10 overflow-hidden no-print"
    >
      {particles.map((p) => {
        const color = theme.particleColors[p.colorIndex];
        return (
          <div
            key={p.id}
            style={{
              left: `${p.leftPct}%`,
              top: 0,
              opacity: isAcademicOnly ? p.opacity * 0.6 : p.opacity,
              animationDuration: `${p.durationSec}s`,
              animationDelay: `${p.delaySec}s`,
            }}
            className={cn(
              "absolute",
              theme.particleDirection === "fall" ? "animate-campus-fall" : "animate-campus-rise"
            )}
          >
            <ParticleGlyph shape={theme.particleShape} size={p.sizePx} color={color} />
          </div>
        );
      })}
    </div>
  );
}
