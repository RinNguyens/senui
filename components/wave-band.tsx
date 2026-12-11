// WaveBand: the wave motif (thủy ba) from the hem of court robes. Tiers of banded arc scales rise from the bottom edge with curling crests on top, and a slow tide lifts each tier in turn.
// From SenUI (https://senui.app/components/wave-band/), first published in vnlogos Studio. MIT.
import { useId, type CSSProperties, type ReactNode } from "react"

// Each tier heaves a little later than the one below it, so the swell travels up through the hem.
const css = `
.sen-thuy-ba-tier { animation: sen-thuy-ba-heave var(--sen-thuy-ba-t) ease-in-out infinite; animation-delay: calc(var(--sen-thuy-ba-i) * var(--sen-thuy-ba-t) / -10); }
@keyframes sen-thuy-ba-heave { 0%, 100% { transform: translate(0, 0); } 50% { transform: translate(var(--sen-thuy-ba-x), var(--sen-thuy-ba-y)); } }
@media (prefers-reduced-motion: reduce) { .sen-thuy-ba-tier { animation: none; } }
`

export type WaveBandProps = {
  /** Width of one scale, in px. */
  size?: number
  /** How many tiers of scales stand on the bottom edge. */
  tiers?: number
  /** The bands of one scale, from the outer rim to the centre. */
  colors?: string[]
  /** The cloth behind the waves, also the fine line between bands. */
  ground?: string
  /** Draw the curling crests above the top tier. */
  crests?: boolean
  /** Seconds for one swell. 0 keeps the water still. */
  tide?: number
  /** Content laid over the cloth. */
  children?: ReactNode
  className?: string
  style?: CSSProperties
}

export function WaveBand({ size = 56, tiers = 7, colors = ["#f1e6c8", "#2f7f8f", "#e3b341", "#c2412d"], ground = "#16335a", crests = true, tide = 6, children, className, style }: WaveBandProps) {
  const id = `sen-thuy-ba-${useId().replace(/[^a-z0-9]/gi, "")}`
  const r = size / 2, n = colors.length
  // One scale: discs of shrinking radius, so only a band of each colour shows.
  const scale = (cx: number) => colors.map((c, i) => <circle key={`${cx}-${i}`} cx={cx} cy={r} r={r * (1 - i / (n + 0.6)) - 0.5} fill={c} stroke={ground} strokeWidth={1} />)
  const tier = (i: number, body: ReactNode) => (
    <g key={i} transform={`translate(0 ${-(i * r) / 2 - r})`}>
      <g className={tide > 0 ? "sen-thuy-ba-tier" : undefined} style={{ "--sen-thuy-ba-i": i } as CSSProperties}>{body}</g>
    </g>
  )
  const vars = { "--sen-thuy-ba-t": `${tide}s`, "--sen-thuy-ba-x": `${(r * 0.1).toFixed(1)}px`, "--sen-thuy-ba-y": `${(-r * 0.26).toFixed(1)}px` } as CSSProperties
  return (
    <div className={className} style={{ position: "relative", overflow: "hidden", background: ground, ...style }}>
      <style href="sen-thuy-ba" precedence="default">{css}</style>
      <svg aria-hidden="true" width="100%" height="100%" style={{ position: "absolute", inset: 0, display: "block", ...vars }}>
        <defs>
          {/* Even tiers have a scale in the middle of the tile, odd tiers one on each seam: that is the half step between rows. */}
          <pattern id={`${id}a`} width={size} height={r * 1.5} patternUnits="userSpaceOnUse">{scale(r)}</pattern>
          <pattern id={`${id}b`} width={size} height={r * 1.5} patternUnits="userSpaceOnUse">{scale(0)}{scale(size)}</pattern>
          <pattern id={`${id}c`} width={size * 2} height={r * 1.5} patternUnits="userSpaceOnUse" viewBox="0 0 80 30">
            <g fill="none" stroke={colors[0]} strokeWidth={1.7} strokeLinecap="round">
              {/* The crest: a swell that climbs, curls over and winds into itself, with a second line inside it. */}
              <path d="M2 30C14 28 20 17 28 10C35 4 46 6 46 14C46 20 37 21 36 15C35.5 12 39 10.5 41 12.5" />
              <path d="M14 30C21 26 25 19 30 14.5" opacity={0.7} />
              <path d="M52 30C56 27 57 23 55 19" opacity={0.7} />
            </g>
            <g fill={colors[0]}>
              <circle cx={52} cy={8} r={1.8} /><circle cx={58} cy={13} r={1.3} /><circle cx={49.5} cy={2.5} r={1.1} />
            </g>
          </pattern>
        </defs>
        {/* Everything hangs from the bottom edge. Tiers are painted top first, so each one overlaps the one behind. */}
        <svg y="100%" overflow="visible">
          {crests && tier(tiers + 1, <rect width="100%" height={r * 1.5} fill={`url(#${id}c)`} />)}
          {Array.from({ length: tiers }, (_, k) => tiers - 1 - k).map((i) => tier(i, <rect width="100%" height={r * 1.5} fill={`url(#${id}${i % 2 ? "b" : "a"})`} />))}
        </svg>
      </svg>
      {children !== undefined && <div style={{ position: "relative" }}>{children}</div>}
    </div>
  )
}
