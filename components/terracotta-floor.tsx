// TerracottaFloor: a floor of terracotta tiles (gạch tàu), the square red tiles of courtyards, verandas and temple yards. Tiles are laid half a step off from row to row, each fired and worn a little differently, with a sheen that follows the pointer like light on a swept floor.
// From SenUI (https://senui.app/components/terracotta-floor/), first published in vnlogos Studio. MIT.
import { useEffect, useId, useMemo, useRef, type CSSProperties, type ReactNode } from "react"

function rng(seed: number) {
  let a = (seed * 2654435761) >>> 0
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}

// The floor repeats every six tiles each way: far enough apart that the eye does not find the repeat.
const N = 6

export type TerracottaFloorProps = {
  /** Size of one tile, in px. */
  size?: number
  /** Colour of the clay. */
  color?: string
  /** Colour of the joints. */
  grout?: string
  /** Width of the joints, in px. */
  joint?: number
  /** How worn and uneven the tiles are, 0 to 1. */
  wear?: number
  /** Strength of the sheen, 0 to 1. */
  sheen?: number
  /** A different seed fires a different floor. */
  seed?: number
  /** The sheen moves towards the pointer. */
  follow?: boolean
  /** Content laid over the floor. */
  children?: ReactNode
  className?: string
  style?: CSSProperties
}

export function TerracottaFloor({ size = 60, color = "#b3522e", grout = "#4b382c", joint = 3, wear = 0.5, sheen = 0.5, seed = 2, follow = true, children, className, style }: TerracottaFloorProps) {
  const id = `sen-gach-tau-${useId().replace(/[^a-z0-9]/gi, "")}`
  const root = useRef<HTMLDivElement>(null)
  const light = useRef<HTMLDivElement>(null)
  const lit = sheen > 0
  const tiles = useMemo(() => {
    const rand = rng(seed)
    // Per tile: how dark the firing left it, how warm, where dust has settled, and whether a corner has chipped.
    return Array.from({ length: N * N }, () => ({ shade: (rand() - 0.5) * 2, warm: (rand() - 0.5) * 2, dx: 0.3 + rand() * 0.4, dy: 0.3 + rand() * 0.4, dr: 0.1 + rand() * 0.08, dust: rand(), chip: rand() < 0.16 ? Math.floor(rand() * 4) : -1 }))
  }, [seed])
  useEffect(() => {
    const el = root.current, spot = light.current
    // With reduced motion the sheen stays where it is.
    if (!el || !spot || !follow || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const move = (e: PointerEvent) => { const r = el.getBoundingClientRect(); spot.style.left = `${e.clientX - r.left}px`; spot.style.top = `${e.clientY - r.top}px` }
    const leave = () => { spot.style.left = "68%"; spot.style.top = "30%" }
    el.addEventListener("pointermove", move); el.addEventListener("pointerleave", leave)
    return () => { el.removeEventListener("pointermove", move); el.removeEventListener("pointerleave", leave) }
  }, [follow, lit])
  const s = size, g = joint, e = s - g
  const tile = (row: number, col: number) => {
    const t = tiles[row * N + ((col + N) % N)], x = col * s + (row % 2 ? s / 2 : 0) + g / 2, y = row * s + g / 2
    const k = [[0, 0, 1, 1], [e, 0, -1, 1], [e, e, -1, -1], [0, e, 1, -1]][Math.max(0, t.chip)], c = s * 0.09
    return (
      <g key={`${row}-${col}`} transform={`translate(${x} ${y})`}>
        <rect width={e} height={e} rx={1.5} fill={color} />
        <rect width={e} height={e} rx={1.5} fill={t.shade < 0 ? "#1c0d08" : "#ffd9b0"} fillOpacity={Math.abs(t.shade) * (t.shade < 0 ? 0.3 : 0.16) * wear * 2} />
        <rect width={e} height={e} rx={1.5} fill={t.warm < 0 ? "#6e2f3a" : "#e98a2b"} fillOpacity={Math.abs(t.warm) * 0.16 * wear * 2} />
        {t.dust < wear && <circle cx={e * t.dx} cy={e * t.dy} r={e * t.dr * 2.2} fill={`url(#${id}d)`} />}
        {/* Light on the top and left arris, shade on the other two: the tile sits a hair proud of the joint. */}
        <path d={`M.5 ${e}V.5H${e}`} fill="none" stroke="#fff" strokeOpacity={0.13} />
        <path d={`M${e - 0.5} 0V${e - 0.5}H0`} fill="none" stroke="#000" strokeOpacity={0.2} />
        {t.chip >= 0 && wear > 0 && <path d={`M${k[0]} ${k[1]}h${k[2] * c}l${-k[2] * c * 0.6} ${k[3] * c * 0.35}l${-k[2] * c * 0.4} ${k[3] * c * 0.65}Z`} fill={grout} />}
      </g>
    )
  }
  return (
    <div ref={root} className={className} style={{ position: "relative", overflow: "hidden", background: grout, ...style }}>
      <svg aria-hidden="true" width="100%" height="100%" style={{ position: "absolute", inset: 0, display: "block" }}>
        <defs>
          <pattern id={id} width={s * N} height={s * N} patternUnits="userSpaceOnUse">
            {Array.from({ length: N }, (_, row) => Array.from({ length: N + 1 }, (__, i) => tile(row, i - 1)))}
          </pattern>
          <radialGradient id={`${id}d`}><stop offset="0" stopColor="#f6e6d2" stopOpacity={0.11} /><stop offset="1" stopColor="#f6e6d2" stopOpacity={0} /></radialGradient>
          {/* Fine noise turned into dark specks: the grain of fired clay. */}
          <filter id={`${id}n`} x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed={seed} />
            <feColorMatrix type="matrix" values="0 0 0 0 0.12  0 0 0 0 0.05  0 0 0 0 0.03  0 0 0 -2.2 1.16" />
          </filter>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${id})`} />
        {wear > 0 && <rect width="100%" height="100%" filter={`url(#${id}n)`} opacity={0.25 + wear * 0.5} />}
      </svg>
      {lit && (
        <div ref={light} aria-hidden="true" style={{ position: "absolute", left: "68%", top: "30%", width: "110%", aspectRatio: "1.7", minWidth: 360, transform: "translate(-50%, -50%)", pointerEvents: "none", mixBlendMode: "screen", transition: "left .7s cubic-bezier(.2, .7, .2, 1), top .7s cubic-bezier(.2, .7, .2, 1)", background: `radial-gradient(closest-side, rgb(255 232 205 / ${(sheen * 0.5).toFixed(2)}), rgb(255 220 190 / ${(sheen * 0.16).toFixed(2)}) 50%, transparent)` }} />
      )}
      {children !== undefined && <div style={{ position: "relative" }}>{children}</div>}
    </div>
  )
}
