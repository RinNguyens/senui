// LotusReveal: a lotus opening, seen from above. Three rings of petals unfold around whatever you put in the middle. Give it `progress` and it is a loader that blooms as the work gets done.
// From SenUI (https://senui.app/components/lotus-reveal/), first published in vnlogos Studio. MIT.
import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react"

const css = `
.sen-sen-no-p { transition: transform var(--sen-sen-no-d) cubic-bezier(.3, .7, .2, 1) var(--sen-sen-no-w); }
.sen-sen-no-c { transition: opacity var(--sen-sen-no-d) ease var(--sen-sen-no-w); }
@media (prefers-reduced-motion: reduce) { .sen-sen-no-p, .sen-sen-no-c { transition: none; } }
`
// Outer ring first. `n` is its share of the petal count, `shut` how short a petal looks while it still stands upright.
const RINGS = [
  { n: 1, len: 68, wide: 17, shut: 0.1, turn: 0, pale: 0 },
  { n: 0.84, len: 53, wide: 15, shut: 0.13, turn: 0.5, pale: 22 },
  { n: 0.6, len: 37, wide: 12, shut: 0.2, turn: 0.25, pale: 46 },
]
const HINGE = 26
const clamp = (x: number) => Math.min(1, Math.max(0, x))

export type LotusRevealProps = {
  /** What sits in the middle of the flower: a number, an icon, a word. */
  children?: ReactNode
  /** 0 to 1. Leave it out and the flower opens by itself; give it and the flower is as open as the number says. */
  progress?: number
  /** Width and height in px. */
  size?: number
  /** Colour of the petals. */
  color?: string
  /** Colour of the seed head in the middle. */
  core?: string
  /** Petals in the outer ring. The inner rings have fewer. */
  petals?: number
  /** How long the opening takes, in ms. */
  duration?: number
  /** Wait until it scrolls into view (default) or open straight away. */
  inView?: boolean
  /** What a screen reader says while it is a loader. */
  label?: string
  className?: string
  style?: CSSProperties
}

export function LotusReveal({ children, progress, size = 220, color = "#f29bb8", core = "#f1d27c", petals = 12, duration = 1800, inView = true, label = "Đang tải", className, style }: LotusRevealProps) {
  const id = `sen-sen-no-${useId().replace(/[^a-z0-9]/gi, "")}`
  const ref = useRef<HTMLDivElement>(null)
  const [on, setOn] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || !inView) { setOn(true); return }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); io.disconnect() } }, { threshold: 0.4 })
    io.observe(el)
    return () => io.disconnect()
  }, [inView])
  const auto = progress === undefined
  const p = auto ? (on ? 1 : 0) : clamp(progress)
  // By itself the rings open one after another on a delay; as a loader each ring follows its own stretch of the progress.
  const time = auto ? duration * 0.56 : 250
  const dark = `color-mix(in srgb, ${color} 72%, #5a1030)`
  return (
    <div ref={ref} className={className} role={auto ? undefined : "progressbar"} aria-label={auto ? undefined : label} aria-valuemin={auto ? undefined : 0} aria-valuemax={auto ? undefined : 100} aria-valuenow={auto ? undefined : Math.round(p * 100)}
      style={{ position: "relative", width: size, height: size, flex: "none", ...style }}>
      <style href="sen-sen-no" precedence="default">{css}</style>
      <svg aria-hidden="true" viewBox="-100 -100 200 200" width={size} height={size} style={{ display: "block", overflow: "visible" }}>
        <defs>
          {RINGS.map((r, l) => (
            <linearGradient key={l} id={`${id}-${l}`} gradientUnits="userSpaceOnUse" x1={0} x2={r.len} y1={0} y2={0}>
              <stop offset="0" style={{ stopColor: `color-mix(in srgb, ${color} ${30 - r.pale * 0.4}%, #fff)` }} />
              <stop offset="1" style={{ stopColor: `color-mix(in srgb, ${color} ${100 - r.pale}%, #fff)` }} />
            </linearGradient>
          ))}
        </defs>
        {RINGS.map((r, l) => {
          const n = Math.max(3, Math.round(petals * r.n))
          const k = auto ? p : clamp(p * 1.5 - l * 0.25)
          const wait = `${auto ? l * duration * 0.22 : 0}ms`
          const d = `M0 0C${r.len * 0.2} ${-r.wide} ${r.len * 0.72} ${-r.wide * 0.9} ${r.len} 0C${r.len * 0.72} ${r.wide * 0.9} ${r.len * 0.2} ${r.wide} 0 0Z`
          return (
            // The whole ring also untwists a little as it opens, the way a bud does.
            <g key={l} className="sen-sen-no-p" style={{ "--sen-sen-no-d": `${time}ms`, "--sen-sen-no-w": wait, transform: `rotate(${(1 - k) * (24 + l * 10)}deg)` } as CSSProperties}>
              {Array.from({ length: n }, (_, i) => (
                <g key={i} transform={`rotate(${((i + r.turn) / n) * 360})`}>
                  {/* Seen from above, an upright petal is short; laying it flat is stretching it outwards from its hinge. */}
                  <path className="sen-sen-no-p" d={d} style={{ transform: `translateX(${HINGE}px) scaleX(${r.shut + (1 - r.shut) * k})`, fill: `url(#${id}-${l})`, stroke: dark, strokeWidth: 0.7, strokeOpacity: 0.45 }} />
                </g>
              ))}
            </g>
          )
        })}
      </svg>
      <div style={{ position: "absolute", left: "35%", top: "35%", width: "30%", height: "30%", borderRadius: "50%", display: "grid", placeItems: "center", overflow: "hidden", background: `radial-gradient(circle, color-mix(in srgb, ${core} 45%, #5b4a10) 20%, transparent 24%) 0 0 / 33.4% 33.4%, ${core}`, boxShadow: `0 0 0 ${size * 0.012}px color-mix(in srgb, ${core} 70%, #c9641a)`, color: "#3d2a08", fontSize: size * 0.09, fontWeight: 700, lineHeight: 1 }}>
        {children !== undefined && (
          <div className="sen-sen-no-c" style={{ "--sen-sen-no-d": `${time}ms`, "--sen-sen-no-w": `${auto ? duration * 0.4 : 0}ms`, gridArea: "1 / 1", display: "grid", placeItems: "center", width: "100%", height: "100%", background: core, opacity: auto ? p : 1 } as CSSProperties}>{children}</div>
        )}
      </div>
    </div>
  )
}
