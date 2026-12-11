// LotusDivider: a band of lotus petals (cánh sen), the row of pointed petals carved round the base of pedestals and pillars, used as a divider. The petals draw themselves one after another across the width.
// From SenUI (https://senui.app/components/lotus-divider/), first published in vnlogos Studio. MIT.
import { useEffect, useRef, useState, type CSSProperties } from "react"

const css = `
.sen-canh-sen-line { stroke-dasharray: 1 2; stroke-dashoffset: 1.01; transition: stroke-dashoffset var(--sen-canh-sen-t, .6s) ease-out var(--sen-canh-sen-d, 0s); }
[data-on] > .sen-canh-sen-line { stroke-dashoffset: 0; }
@media (prefers-reduced-motion: reduce) { .sen-canh-sen-line { transition: none; stroke-dashoffset: 0; } }
`

/** Path data for one petal p wide and h tall, standing on y = h with its tip at the top. `k` below 1 gives the smaller petal drawn inside it. */
export function lotusPetal(p: number, h: number, k = 1): string {
  const x = (v: number) => (p / 2 + (v - 0.5) * p * k).toFixed(2), y = (v: number) => (h - (1 - v) * h * k).toFixed(2)
  // Plump sides that swell out to touch the next petal, then close in to a short point.
  const c = (...v: number[]) => `C${x(v[0])} ${y(v[1])} ${x(v[2])} ${y(v[3])} ${x(v[4])} ${y(v[5])}`
  return `M${x(0.1)} ${y(1)}${c(-0.02, 0.75, -0.02, 0.45, 0.12, 0.3)}${c(0.26, 0.16, 0.44, 0.12, 0.5, 0)}${c(0.56, 0.12, 0.74, 0.16, 0.88, 0.3)}${c(1.02, 0.45, 1.02, 0.75, 0.9, 1)}`
}

export type LotusDividerProps = {
  /** Colour of the line. Defaults to the text colour. */
  color?: string
  /** Height of the band, in px. The petals are sized from it. */
  height?: number
  /** Thickness of the line, in px. */
  thickness?: number
  /** Seconds for the row to finish drawing. */
  duration?: number
  /** Petals point down instead of up, as on the lower half of a pedestal. */
  flip?: boolean
  /** Start drawing when it scrolls into view (default) or straight away. */
  inView?: boolean
  className?: string
  style?: CSSProperties
}

export function LotusDivider({ color = "currentColor", height = 30, thickness = 1.5, duration = 1.6, flip = false, inView = true, className, style }: LotusDividerProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [w, setW] = useState(0)
  const [seen, setSeen] = useState(false)
  const [on, setOn] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(() => setW(Math.round(el.getBoundingClientRect().width)))
    ro.observe(el)
    if (!inView) { setSeen(true); return () => ro.disconnect() }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect() } }, { threshold: 0.5 })
    io.observe(el)
    return () => { ro.disconnect(); io.disconnect() }
  }, [inView])
  // The petals must be on screen, undrawn, for one frame before they are switched on, or there is nothing to animate from.
  useEffect(() => {
    if (!seen || !w || on) return
    let second = 0
    const first = requestAnimationFrame(() => { second = requestAnimationFrame(() => setOn(true)) })
    return () => { cancelAnimationFrame(first); cancelAnimationFrame(second) }
  }, [seen, w, on])
  // Two rails under the petals; the petals stand on the upper one.
  const rail = height - thickness / 2, h = rail - 4 - thickness / 2
  const n = Math.max(3, Math.round(w / (h * 0.92))), p = w / n
  const delay = (i: number) => ({ "--sen-canh-sen-d": `${((i / n) * duration * 0.8).toFixed(2)}s` }) as CSSProperties
  return (
    <div ref={ref} role="separator" className={className} style={{ height, color, ...style }}>
      <style href="sen-canh-sen" precedence="default">{css}</style>
      {w > 0 && (
        <svg aria-hidden="true" width={w} height={height} style={{ display: "block", overflow: "visible" }} fill="none" stroke="currentColor" strokeWidth={thickness} strokeLinecap="round" strokeLinejoin="round">
          <g data-on={on || undefined} transform={flip ? `translate(0 ${height}) scale(1 -1)` : undefined}>
            <path className="sen-canh-sen-line" pathLength={1} d={`M0 ${rail}H${w}`} style={{ "--sen-canh-sen-t": `${duration}s` } as CSSProperties} />
            <path className="sen-canh-sen-line" pathLength={1} d={`M0 ${rail - 4}H${w}`} style={{ "--sen-canh-sen-t": `${duration}s` } as CSSProperties} />
            {/* Behind each joint the tip of a petal from the back row shows, ending where it meets the front ones. */}
            {Array.from({ length: n - 1 }, (_, i) => (
              <path key={`b${i}`} className="sen-canh-sen-line" pathLength={1} opacity={0.7} style={delay(i + 0.8)} transform={`translate(${((i + 1) * p).toFixed(2)} ${thickness / 2})`}
                d={`M${(-0.095 * p).toFixed(2)} ${(0.33 * h).toFixed(2)}Q${(-0.035 * p).toFixed(2)} ${(0.2 * h).toFixed(2)} 0 ${(0.08 * h).toFixed(2)}Q${(0.035 * p).toFixed(2)} ${(0.2 * h).toFixed(2)} ${(0.095 * p).toFixed(2)} ${(0.33 * h).toFixed(2)}`} />
            ))}
            {Array.from({ length: n }, (_, i) => (
              <g key={i} data-on={on || undefined} transform={`translate(${(i * p).toFixed(2)} ${thickness / 2})`}>
                <path className="sen-canh-sen-line" pathLength={1} style={delay(i)} d={lotusPetal(p, h)} />
                <path className="sen-canh-sen-line" pathLength={1} style={delay(i + 0.5)} opacity={0.7} d={lotusPetal(p, h, 0.58)} />
              </g>
            ))}
          </g>
        </svg>
      )}
    </div>
  )
}
