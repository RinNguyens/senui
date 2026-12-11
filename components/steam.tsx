// Steam: steam. Thin curls rise from the top edge of whatever is inside (a bowl, a cup, a card), drift sideways and fade.
// From SenUI (https://senui.app/components/steam/), first published in vnlogos Studio. MIT.
import { useMemo, type CSSProperties, type ReactNode } from "react"

function rng(seed: number) {
  let a = (seed * 2654435761) >>> 0
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}

// A wisp rises, widens and thins out; the path inside it leans left and right on its own, slower clock,
// so no two passes look the same. Reduced motion keeps a still, faint curl.
const css = `
.sen-hoinong { position: relative; display: inline-block; }
.sen-hoinong-air { position: absolute; left: 0; right: 0; bottom: 100%; pointer-events: none; }
.sen-hoinong-w { position: absolute; bottom: 0; opacity: 0; overflow: visible; transform-origin: 50% 100%; filter: blur(var(--b)); animation: sen-hoinong-rise var(--d) linear var(--dl) infinite; -webkit-mask-image: linear-gradient(to top, transparent, #000 22%, #000 55%, transparent); mask-image: linear-gradient(to top, transparent, #000 22%, #000 55%, transparent); }
.sen-hoinong-w path { transform-box: fill-box; transform-origin: 50% 100%; animation: sen-hoinong-sway calc(var(--d) * .62) ease-in-out var(--dl) infinite alternate; }
@keyframes sen-hoinong-rise {
  0% { opacity: 0; transform: translateY(22%) scale(.5, .45); }
  25% { opacity: var(--o); }
  100% { opacity: 0; transform: translate(var(--dx), -38%) scale(1.4, 1.12); }
}
@keyframes sen-hoinong-sway { from { transform: skewX(-10deg); } to { transform: skewX(10deg); } }
@media (prefers-reduced-motion: reduce) {
  .sen-hoinong-w { animation: none; opacity: calc(var(--o) * .75); }
  .sen-hoinong-w path { animation: none; }
}
`

// Two hand-drawn curls; every other wisp uses the mirrored one.
const CURLS = ["M12 100C3 84 21 72 12 56S3 30 12 16 17 5 13 0", "M12 100C21 86 4 74 12 58S20 32 11 18 8 6 12 0"]

export type SteamProps = {
  /** What the steam rises from. */
  children: ReactNode
  /** 0 is cold, 1 is just off the stove. Sets how many wisps there are and how dense they look. */
  intensity?: number
  /** How high the steam climbs above the top edge, in px. */
  height?: number
  /** 1 is a calm kitchen; higher is faster. */
  speed?: number
  /** Colour of the steam. Defaults to the text colour. */
  color?: string
  /** A different seed places the wisps differently. */
  seed?: number
  className?: string
  style?: CSSProperties
}

export function Steam({ children, intensity = 0.6, height = 56, speed = 1, color = "currentColor", seed = 7, className, style }: SteamProps) {
  const k = Math.max(0, Math.min(1, intensity))
  const wisps = useMemo(() => {
    const rand = rng(seed), n = k === 0 ? 0 : Math.max(1, Math.round(k * 7))
    return Array.from({ length: n }, (_, i) => {
      const d = (2.6 + rand() * 1.8) / Math.max(0.1, speed)
      return {
        // Spread across the middle of the top edge: steam does not rise from the rim.
        left: 14 + ((i + 0.5) / n) * 72 + (rand() - 0.5) * (40 / n),
        w: 0.26 + rand() * 0.14, h: 0.7 + rand() * 0.3,
        d, dl: -rand() * d, dx: (rand() - 0.5) * 26, o: (0.3 + 0.5 * k) * (0.7 + rand() * 0.3), sw: 2 + rand() * 1.6,
      }
    })
  }, [k, seed, speed])
  return (
    <div className={`sen-hoinong${className ? ` ${className}` : ""}`} style={style}>
      <style href="sen-hoi-nong" precedence="default">{css}</style>
      <span aria-hidden="true" className="sen-hoinong-air" style={{ height, color }}>
        {wisps.map((w, i) => (
          <svg key={i} className="sen-hoinong-w" viewBox="0 0 24 100" preserveAspectRatio="none" width={height * w.w} height={height * w.h} fill="none"
            style={{ left: `${w.left.toFixed(1)}%`, marginLeft: -(height * w.w) / 2, "--d": `${w.d.toFixed(2)}s`, "--dl": `${w.dl.toFixed(2)}s`, "--dx": `${w.dx.toFixed(0)}px`, "--o": w.o.toFixed(2), "--b": `${(height / 60).toFixed(2)}px` } as CSSProperties}>
            <path d={CURLS[i % 2]} stroke="currentColor" strokeWidth={w.sw.toFixed(1)} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          </svg>
        ))}
      </span>
      {children}
    </div>
  )
}
