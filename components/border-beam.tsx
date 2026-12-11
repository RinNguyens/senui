// Border Beam: a short bright beam runs around the border of its container, following every rounded corner.
// From SenUI (https://senui.app/components/border-beam/). MIT.
import { useEffect, useRef, type CSSProperties } from "react"

const css = `
.sen-bb { position: absolute; inset: 0; border-radius: inherit; pointer-events: none; border: var(--sen-bb-w) solid transparent;
  -webkit-mask: linear-gradient(#000 0 0) padding-box, linear-gradient(#000 0 0); -webkit-mask-composite: xor; mask: linear-gradient(#000 0 0) padding-box exclude, linear-gradient(#000 0 0); }
.sen-bb-dot { position: absolute; left: 0; top: 0; width: var(--sen-bb-size); height: calc(var(--sen-bb-w) * 2 + 10px); border-radius: 999px; visibility: hidden;
  background: linear-gradient(to left, var(--sen-bb-colors), transparent); offset-anchor: 50% 50%; offset-rotate: auto; offset-distance: var(--sen-bb-at);
  animation: sen-bb-run var(--sen-bb-d, 6s) linear infinite; animation-delay: calc(var(--sen-bb-d, 6s) * var(--sen-bb-at-n) * -1); }
.sen-bb[data-ready] .sen-bb-dot { visibility: visible; }
.sen-bb[data-reverse] .sen-bb-dot { offset-rotate: reverse; animation-direction: reverse; }
.sen-bb[data-paused] .sen-bb-dot { animation-play-state: paused; }
@keyframes sen-bb-run { from { offset-distance: 0%; } to { offset-distance: 100%; } }
@media (prefers-reduced-motion: reduce) { .sen-bb-dot { animation: none; } }
`

// The outline of a box with four rounded corners, traced along the middle of the border.
function outline(w: number, h: number, b: number, radii: number[]) {
  const x0 = -b / 2, y0 = -b / 2, x1 = w - 2 * b + b / 2, y1 = h - 2 * b + b / 2
  const m = Math.min(x1 - x0, y1 - y0) / 2
  const [a, c, d, e] = radii.map((r) => Math.max(0, Math.min(m, r - b / 2)))
  const f = (n: number) => +n.toFixed(2)
  const arc = (r: number, x: number, y: number) => `A${f(r)} ${f(r)} 0 0 1 ${f(x)} ${f(y)}`
  const path = `M${f(x0 + a)} ${f(y0)}H${f(x1 - c)}${arc(c, x1, y0 + c)}V${f(y1 - d)}${arc(d, x1 - d, y1)}H${f(x0 + e)}${arc(e, x0, y1 - e)}V${f(y0 + a)}${arc(a, x0 + a, y0)}Z`
  const length = 2 * (x1 - x0 + y1 - y0) + (a + c + d + e) * (Math.PI / 2 - 2)
  return { path, length }
}

export type BorderBeamProps = {
  /** Length of the beam in px. */
  size?: number
  /** Thickness of the border it runs along, in px. */
  width?: number
  /** The beam from its head to its tail, as CSS colours. */
  colors?: string[]
  /** 2 runs twice as fast. At 1 the beam covers about 150 px a second, whatever the size of the box. */
  speed?: number
  /** How many beams, spaced evenly around the border. */
  beams?: number
  /** Run anticlockwise. */
  reverse?: boolean
  /** Hold the beam where it is. */
  paused?: boolean
  /** Where the beam starts, 0 to 1 of the way round. Also where it rests with reduced motion. */
  start?: number
  className?: string
  style?: CSSProperties
}

/** Put it inside a box with position: relative. It takes that box's border-radius. */
export function BorderBeam({ size = 90, width = 1.5, colors = ["#ffd29a", "#ff6aa2"], speed = 1, beams = 1, reverse = false, paused = false, start = 0.12, className, style }: BorderBeamProps) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const draw = () => {
      const cs = getComputedStyle(el), w = el.offsetWidth, h = el.offsetHeight
      // Corner radii may be in % of the box; a second value (elliptical corners) is read as the first.
      const radii = [cs.borderTopLeftRadius, cs.borderTopRightRadius, cs.borderBottomRightRadius, cs.borderBottomLeftRadius].map((v) => (v.trim().endsWith("%") ? (parseFloat(v) / 100) * Math.min(w, h) : parseFloat(v) || 0))
      const { path, length } = outline(w, h, width, radii)
      el.style.setProperty("--sen-bb-d", `${Math.max(1.2, length / (150 * Math.max(0.05, speed)))}s`)
      el.querySelectorAll<HTMLElement>(".sen-bb-dot").forEach((dot) => dot.style.setProperty("offset-path", `path("${path}")`))
      el.toggleAttribute("data-ready", w > 2 * width && h > 2 * width)
    }
    const ro = new ResizeObserver(draw)
    // Nothing to run while it is off screen.
    const io = new IntersectionObserver(([e]) => el.toggleAttribute("data-paused", paused || !e.isIntersecting))
    ro.observe(el); io.observe(el)
    draw()
    return () => { ro.disconnect(); io.disconnect() }
  }, [width, speed, beams, paused])
  return (
    <div ref={ref} className={`sen-bb${className ? " " + className : ""}`} aria-hidden="true" data-reverse={reverse || undefined} data-paused={paused || undefined}
      style={{ "--sen-bb-w": `${width}px`, "--sen-bb-size": `${size}px`, "--sen-bb-colors": colors.join(", "), ...style } as CSSProperties}>
      <style href="sen-border-beam" precedence="default">{css}</style>
      {Array.from({ length: Math.max(1, beams) }, (_, i) => {
        const at = (((start + i / Math.max(1, beams)) % 1) + 1) % 1
        return <div key={i} className="sen-bb-dot" style={{ "--sen-bb-at": `${at * 100}%`, "--sen-bb-at-n": at } as CSSProperties} />
      })}
    </div>
  )
}
