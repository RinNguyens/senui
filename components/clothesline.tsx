// Clothesline: a clothesline. The children hang from a sagging line by wooden pegs, sway in the wind and swing when the pointer brushes past them. For tags, photos, or anything worth hanging out.
// From SenUI (https://senui.app/components/clothesline/), first published in vnlogos Studio. MIT.
import { Children, useEffect, useRef, type CSSProperties, type ReactNode } from "react"

export type ClotheslineProps = {
  /** The things on the line, one per child. */
  children: ReactNode
  /** How far the line dips in the middle, in px. */
  sag?: number
  /** 0 is a still day, 1 a breeze, 2 a gusty afternoon. */
  wind?: number
  /** Space between neighbours in px. */
  gap?: number
  /** Colour of the line. Defaults to the text colour. */
  line?: string
  /** Colour of the pegs. */
  peg?: string
  className?: string
  style?: CSSProperties
}

export function Clothesline({ children, sag = 26, wind = 1, gap = 16, line = "currentColor", peg = "#c9a15f", className, style }: ClotheslineProps) {
  const root = useRef<HTMLDivElement>(null)
  const items = Children.toArray(children), n = items.length
  useEffect(() => {
    const el = root.current
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const hung = [...el.querySelectorAll<HTMLElement>("[data-sen-hung]")]
    const state = hung.map((_, i) => ({ a: 0, v: 0, ph: i * 1.7 }))
    let raf = 0, seen = true, last = 0
    const frame = (now: number) => {
      const dt = Math.min(0.04, (now - last) / 1000), t = now / 1000
      last = now
      hung.forEach((h, i) => {
        const s = state[i]
        // Each piece is a pendulum on a spring: the wind sets where it wants to hang, a brush of the pointer kicks it.
        const gust = wind * (2.4 * Math.sin(t * 0.9 + s.ph) + 1.3 * Math.sin(t * 2.3 + s.ph * 2.1))
        s.v += ((gust - s.a) * 30 - s.v * 2.6) * dt
        s.a += s.v * dt
        h.style.transform = `rotate(${s.a.toFixed(2)}deg)`
      })
      if (seen) raf = requestAnimationFrame(frame)
    }
    const brush = (e: PointerEvent) => {
      const i = hung.indexOf(e.currentTarget as HTMLElement)
      if (i >= 0) state[i].v = Math.max(-190, Math.min(190, state[i].v - e.movementX * 7))
    }
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; cancelAnimationFrame(raf); if (seen) raf = requestAnimationFrame(frame) })
    io.observe(el)
    hung.forEach((h) => h.addEventListener("pointermove", brush))
    return () => { cancelAnimationFrame(raf); io.disconnect(); hung.forEach((h) => { h.removeEventListener("pointermove", brush); h.style.transform = "" }) }
  }, [n, wind])

  const pin = (side: "left" | "right"): CSSProperties => ({ position: "absolute", top: -8, [side]: "18%", width: 6, height: 17, borderRadius: 1.5, background: `linear-gradient(${peg} 42%, rgb(0 0 0 / .35) 42% 52%, ${peg} 52%)`, boxShadow: "0 1px 1px rgb(0 0 0 / .3)" })
  return (
    <div ref={root} className={className} style={{ position: "relative", display: "flex", alignItems: "flex-start", paddingTop: 10, ...style }}>
      {/* The line is a parabola one unit deep, stretched to the width and to `sag` px: the same curve the items are dropped along below. */}
      <svg aria-hidden="true" width="100%" height={Math.max(1, sag)} viewBox="0 0 100 1" preserveAspectRatio="none" style={{ position: "absolute", left: 0, top: 10, overflow: "visible", pointerEvents: "none" }}>
        <path d="M0 0Q50 2 100 0" fill="none" stroke={line} strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
      </svg>
      {items.map((child, i) => {
        const u = (i + 0.5) / n
        return (
          <div key={i} style={{ flex: "1 1 0", minWidth: 0, display: "flex", justifyContent: "center", padding: `0 ${gap / 2}px`, marginTop: sag * 4 * u * (1 - u) }}>
            <div data-sen-hung="" style={{ position: "relative", maxWidth: "100%", paddingTop: 5, transformOrigin: "50% 0", willChange: "transform" }}>
              {child}
              <span aria-hidden="true" style={pin("left")} />
              <span aria-hidden="true" style={pin("right")} />
            </div>
          </div>
        )
      })}
    </div>
  )
}
