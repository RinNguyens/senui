// LineDraw: any stroke drawing draws itself, stroke after stroke, in the order the SVG lists them, each taking time in proportion to its length.
// From SenUI (https://senui.app/components/line-draw/), first published in vnlogos Studio. MIT.
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react"

export type LineDrawProps = {
  /** An inline <svg> made of strokes. */
  children?: ReactNode
  /** Or the SVG as text (a file you fetched). Only pass markup you trust. */
  svg?: string
  /** Seconds for the whole drawing. */
  duration?: number
  /** How much a stroke overlaps the one before it: 0 waits for it to finish, 1 starts them all together. */
  overlap?: number
  /** Start when it scrolls into view (default) or straight away. */
  inView?: boolean
  className?: string
  style?: CSSProperties
}

export function LineDraw({ children, svg, duration = 2.4, overlap = 0.2, inView = true, className, style }: LineDrawProps) {
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const host = ref.current
    if (!host || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const shapes = [...host.querySelectorAll<SVGGeometryElement>("path,circle,ellipse,line,rect,polyline,polygon")]
    const lens = shapes.map((p) => p.getTotalLength())
    const total = lens.reduce((a, b) => a + b, 0) || 1
    let runs: Animation[] = []
    // Hidden until the pen comes down.
    shapes.forEach((p, i) => { p.style.strokeDasharray = String(lens[i]); p.style.strokeDashoffset = String(lens[i]) })
    const draw = () => {
      let delay = 0
      runs = shapes.map((p, i) => {
        const ms = Math.max(120, (duration * 1000 * lens[i]) / total)
        const a = p.animate([{ strokeDashoffset: lens[i] }, { strokeDashoffset: 0 }], { duration: ms, delay, fill: "both", easing: "ease-in-out" })
        delay += ms * (1 - overlap)
        return a
      })
    }
    const io = inView ? new IntersectionObserver(([e]) => { if (e.isIntersecting) { io?.disconnect(); draw() } }, { threshold: 0.3 }) : null
    if (io) io.observe(host)
    else draw()
    return () => {
      io?.disconnect()
      runs.forEach((a) => a.cancel())
      shapes.forEach((p) => { p.style.strokeDasharray = ""; p.style.strokeDashoffset = "" })
    }
  }, [svg, children, duration, overlap, inView])
  return svg !== undefined
    ? <span ref={ref} className={className} style={{ display: "inline-block", ...style }} dangerouslySetInnerHTML={{ __html: svg }} />
    : <span ref={ref} className={className} style={{ display: "inline-block", ...style }}>{children}</span>
}
