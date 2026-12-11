// CloudScrolls: a background of cloud scrolls (vân mây), the curled clouds of temple carvings and court robes. Each cloud has two spiral heads and a tapering tail, and the whole sky drifts slowly sideways.
// From SenUI (https://senui.app/components/cloud-scrolls/), first published in vnlogos Studio. MIT.
import { useId, useMemo, type CSSProperties, type ReactNode } from "react"

// The sky is one tile wider than its box and slides by exactly one tile, so the loop has no jump.
const css = `
.sen-van-may-sky { position: absolute; top: 0; left: calc(var(--sen-van-may-w) * -1); width: calc(100% + var(--sen-van-may-w)); height: 100%; display: block; animation: sen-van-may-drift var(--sen-van-may-t) linear infinite; }
@keyframes sen-van-may-drift { to { transform: translateX(var(--sen-van-may-w)); } }
@media (prefers-reduced-motion: reduce) { .sen-van-may-sky { animation: none; } }
`

// A spiral that winds outwards and arrives at the bottom of its circle. `dir` -1 mirrors it.
function spiral(cx: number, cy: number, R: number, turns: number, dir: 1 | -1) {
  const steps = Math.round(turns * 30)
  return Array.from({ length: steps + 1 }, (_, i) => {
    const k = i / steps, a = Math.PI / 2 - (1 - k) * turns * Math.PI * 2, r = R * (0.08 + 0.92 * k ** 0.85)
    return `${(cx + dir * r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`
  })
}

/** One cloud as path data, drawn in a box about 80 wide and 52 tall: a large curl, a small one facing it, and the tail. */
export function cloudScroll(): string {
  const big = spiral(60, 23, 15, 1.7, 1), small = spiral(33, 28.5, 9.5, 1.35, -1).reverse()
  // The two curls share one line: out of the big one, along the base, into the small one.
  const head = `M${big.join("L")}L${small.join("L")}`
  const tail = "M61 42.5C44 47 24 42 2 50C12 44 20 42 25.5 34.5"
  const wisp = "M66 41.5C73 43.5 79 42 84 37.5"
  return `${head}${tail}${wisp}`
}

export type CloudScrollsProps = {
  /** Colour of the line. Defaults to the text colour. */
  color?: string
  /** Width of one repeat, in px. Two clouds fit in it. */
  size?: number
  /** Thickness of the line, in px. */
  weight?: number
  /** Seconds for the sky to drift by one repeat. 0 keeps it still. */
  drift?: number
  /** Content laid over the clouds. */
  children?: ReactNode
  className?: string
  style?: CSSProperties
}

export function CloudScrolls({ color = "currentColor", size = 150, weight = 1.5, drift = 30, children, className, style }: CloudScrollsProps) {
  const id = `sen-van-may-${useId().replace(/[^a-z0-9]/gi, "")}`
  const d = useMemo(cloudScroll, [])
  // The tile is 120 × 96 units: one cloud above, one below and half a tile along, so rows interlock like brickwork.
  const vars = { "--sen-van-may-w": `${size}px`, "--sen-van-may-t": `${drift}s`, animation: drift > 0 ? undefined : "none" } as CSSProperties
  return (
    <div className={className} style={{ position: "relative", overflow: "hidden", ...style }}>
      <style href="sen-van-may" precedence="default">{css}</style>
      <svg aria-hidden="true" className="sen-van-may-sky" style={vars}>
        <defs>
          <pattern id={id} width={size} height={size * 0.8} patternUnits="userSpaceOnUse" viewBox="0 0 120 96">
            <g fill="none" stroke={color} strokeWidth={(weight * 120) / size} strokeLinecap="round" strokeLinejoin="round">
              <path d={d} transform="translate(6 -3)" />
              <path d={d} transform="translate(66 45)" />
              <path d={d} transform="translate(-54 45)" />
            </g>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${id})`} />
      </svg>
      {children !== undefined && <div style={{ position: "relative" }}>{children}</div>}
    </div>
  )
}
