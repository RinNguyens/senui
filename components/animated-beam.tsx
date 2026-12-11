// Animated Beam: a curved line drawn between two elements on a page, with a pulse of light running along it from one to the other.
// From SenUI (https://senui.app/components/animated-beam/). MIT.
import { useEffect, useId, useRef, useState, type CSSProperties, type RefObject } from "react"

// The pulse is three strokes of the same path with dashes of different lengths, heads together: a soft glow, a body, a bright tip.
const css = `
.sen-beam{position:absolute;left:0;top:0;pointer-events:none;overflow:visible}
.sen-beam path{fill:none;stroke-linecap:round}
.sen-beam-pulse{stroke-dasharray:var(--sen-beam-l) 9;animation:sen-beam-run var(--sen-beam-t) cubic-bezier(.45,0,.55,1) var(--sen-beam-d) infinite both}
.sen-beam-glow{filter:blur(3px);opacity:.55}
.sen-beam-still{display:none}
.sen-beam[data-stop] .sen-beam-pulse{animation-play-state:paused}
@keyframes sen-beam-run{0%{stroke-dashoffset:var(--sen-beam-l)}75%,100%{stroke-dashoffset:calc(var(--sen-beam-l) - 1 - var(--sen-beam-max))}}
@media (prefers-reduced-motion:reduce){.sen-beam-pulse{display:none}.sen-beam-still{display:inline}}
`

export type AnimatedBeamProps = {
  /** The positioned element both ends sit in; the beam is drawn over it. Put the ends above it with z-index. */
  containerRef: RefObject<HTMLElement | null>
  /** Where the beam starts. */
  fromRef: RefObject<HTMLElement | null>
  /** Where the beam ends. */
  toRef: RefObject<HTMLElement | null>
  /** How far the curve bows out from a straight line, in px. Negative bows the other way. */
  curvature?: number
  /** Send the pulse from the end back to the start. */
  reverse?: boolean
  /** Seconds before the first pulse, to stagger several beams. */
  delay?: number
  /** Multiplies the speed of the pulse. */
  speed?: number
  /** Hold the pulse where it is. */
  paused?: boolean
  /** Colour of the resting line. */
  color?: string
  /** Colours of the pulse, from its tail to its tip. */
  colors?: string[]
  /** Width of the line in px. */
  width?: number
  className?: string
  style?: CSSProperties
}

export function AnimatedBeam({ containerRef, fromRef, toRef, curvature = 0, reverse = false, delay = 0, speed = 1, paused = false, color = "currentColor", colors = ["#f5a524", "#e5484d"], width = 2, className, style }: AnimatedBeamProps) {
  const [geo, setGeo] = useState<{ w: number; h: number; d: string; a: number[]; len: number } | null>(null)
  const [off, setOff] = useState(false)
  const svg = useRef<SVGSVGElement>(null)
  const grad = `sen-beam-${useId().replace(/[^\w-]/g, "")}`

  useEffect(() => {
    const box = containerRef.current, a = fromRef.current, b = toRef.current
    if (!box || !a || !b) return
    const update = () => {
      const r = box.getBoundingClientRect(), k = r.width / (box.offsetWidth || 1) || 1 // undo any CSS scale on the way up
      const mid = (e: Element) => { const q = e.getBoundingClientRect(); return [(q.left - r.left + q.width / 2) / k, (q.top - r.top + q.height / 2) / k] }
      let [x1, y1] = mid(a), [x2, y2] = mid(b)
      if (reverse) [x1, y1, x2, y2] = [x2, y2, x1, y1]
      const dx = x2 - x1, dy = y2 - y1, chord = Math.hypot(dx, dy) || 1
      const cx = (x1 + x2) / 2 - (dy / chord) * curvature, cy = (y1 + y2) / 2 + (dx / chord) * curvature
      const len = (chord + Math.hypot(cx - x1, cy - y1) + Math.hypot(x2 - cx, y2 - cy)) / 2
      setGeo({ w: box.offsetWidth, h: box.offsetHeight, d: `M${x1},${y1} Q${cx},${cy} ${x2},${y2}`, a: [x1, y1, x2, y2], len })
    }
    update()
    const ro = new ResizeObserver(update)
    for (const el of [box, a, b]) ro.observe(el)
    return () => ro.disconnect()
  }, [containerRef, fromRef, toRef, curvature, reverse])

  useEffect(() => {
    const el = svg.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setOff(!e.isIntersecting))
    io.observe(el)
    return () => io.disconnect()
  }, [])

  // Pulse length as a share of the path: about 110 px, never more than half of it.
  const max = geo ? Math.min(0.5, 110 / Math.max(1, geo.len)) : 0.3
  const layers: [number, string, number, string?][] = [[max, colors[0], width * 3, "sen-beam-glow"], [max * 0.7, colors[0], width], [max * 0.28, colors[colors.length - 1], width]]
  return (
    <svg ref={svg} className={`sen-beam ${className ?? ""}`} aria-hidden="true" width={geo?.w ?? 0} height={geo?.h ?? 0} data-stop={paused || off || undefined}
      style={{ "--sen-beam-t": `${3.2 / speed}s`, "--sen-beam-d": `${delay}s`, "--sen-beam-max": max, ...style } as CSSProperties}>
      <style href="sen-animated-beam" precedence="default">{css}</style>
      {geo && (
        <>
          <defs>
            <linearGradient id={grad} gradientUnits="userSpaceOnUse" x1={geo.a[0]} y1={geo.a[1]} x2={geo.a[2]} y2={geo.a[3]}>
              {colors.map((c, i) => <stop key={i} offset={colors.length > 1 ? i / (colors.length - 1) : 0} stopColor={c} />)}
            </linearGradient>
          </defs>
          <path d={geo.d} stroke={color} strokeOpacity={0.16} strokeWidth={width} />
          <path className="sen-beam-still" d={geo.d} stroke={`url(#${grad})`} strokeOpacity={0.7} strokeWidth={width} />
          {layers.map(([l, c, w, cls], i) => (
            <path key={i} className={`sen-beam-pulse ${cls ?? ""}`} d={geo.d} pathLength={1} stroke={c} strokeWidth={w} style={{ "--sen-beam-l": l } as CSSProperties} />
          ))}
        </>
      )}
    </svg>
  )
}
