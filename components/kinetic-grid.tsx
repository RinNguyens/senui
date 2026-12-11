// Kinetic Grid: a grid of letters that does the stadium wave, rows rising and sitting down in turn; letters near the pointer swell and grow bold, and a click starts a new wave from that spot.
// From SenUI (https://senui.app/components/kinetic-grid/). MIT.
import { useEffect, useMemo, useRef, type CSSProperties } from "react"

// Letters as a reader sees them, so "ệ" and emoji stay one piece.
const graphemes = (s: string) => (typeof Intl !== "undefined" && Intl.Segmenter ? Array.from(new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(s), (g) => g.segment) : s.split(/(?:)/u))

export type KineticGridProps = {
  /** The letters, repeated to fill the grid. */
  text?: string
  /** Letters across. */
  cols?: number
  /** Rows of letters. */
  rows?: number
  /** Colour of a letter sitting down. */
  color?: string
  /** Colour of a letter standing up at the crest of a wave. */
  accent?: string
  /** How high the wave lifts the letters, 0 for none. */
  wave?: number
  /** How far the pointer reaches, in letters. */
  reach?: number
  /** Speed of the wave. */
  speed?: number
  /** Stop the wave where it is. */
  paused?: boolean
  className?: string
  style?: CSSProperties
}

export function KineticGrid({ text = "SENUI·", cols = 16, rows = 7, color = "currentColor", accent = "#ff4d2e", wave = 1, reach = 2.5, speed = 1, paused = false, className, style }: KineticGridProps) {
  const cells = useMemo(() => { const g = graphemes(text).map((c) => (c === " " ? " " : c)); return g.length ? Array.from({ length: cols * rows }, (_, i) => g[i % g.length]) : [] }, [text, cols, rows])
  const box = useRef<HTMLDivElement>(null)
  const opt = useRef({ wave, reach, speed, paused, color, accent })
  opt.current = { wave, reach, speed, paused, color, accent }

  useEffect(() => {
    const el = box.current
    if (!el) return
    const spans = Array.from(el.children) as HTMLElement[]
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches
    const ptr = { x: -99, y: -99 }, rings: { x: number; y: number; t: number }[] = []
    let raf = 0, seen = true, last = 0, t = 0.9
    const draw = () => {
      const o = opt.current
      for (let i = 0; i < spans.length; i++) {
        const c = i % cols, r = (i / cols) | 0
        // The stadium wave: a narrow crest that sweeps across, each row a little behind the one above.
        const ph = t * 0.42 - c * 0.075 - r * 0.03, f = ph - Math.floor(ph) - 0.5
        let lift = Math.exp(-f * f * 60) * o.wave
        // A wave started by a click: a ring that grows from the spot and fades as it goes.
        for (const g of rings) { const d = Math.hypot(c + 0.5 - g.x, (r + 0.5 - g.y) * 1.6), a = t - g.t, q = d - a * 9; lift = Math.max(lift, Math.exp(-q * q * 0.9) * Math.exp(-a * 0.9)) }
        const dx = c + 0.5 - ptr.x, dy = (r + 0.5 - ptr.y) * 1.6, near = Math.exp(-(dx * dx + dy * dy) / (o.reach * o.reach))
        const s = spans[i].style, k = Math.max(lift, near)
        s.transform = `translateY(${(-lift * 0.34).toFixed(3)}em) scale(${(1 + lift * 0.22 + near * 0.55).toFixed(3)})`
        s.fontWeight = String(Math.round(300 + 600 * k))
        s.color = lift > 0.04 ? `color-mix(in oklab, ${o.accent} ${Math.round(Math.min(1, lift * 1.2) * 100)}%, ${o.color})` : ""
      }
    }
    const frame = (now: number) => {
      const o = opt.current, dt = Math.min(0.05, (now - (last || now)) / 1000)
      last = now
      if (!o.paused) t += dt * o.speed
      while (rings.length && t - rings[0].t > 4) rings.shift()
      draw()
      if (seen) raf = requestAnimationFrame(frame)
    }
    const cell = (e: PointerEvent) => { const b = el.getBoundingClientRect(); return [((e.clientX - b.left) / b.width) * cols, ((e.clientY - b.top) / b.height) * rows] }
    const move = (e: PointerEvent) => { [ptr.x, ptr.y] = cell(e) }
    const leave = () => { ptr.x = ptr.y = -99 }
    const down = (e: PointerEvent) => { const [x, y] = cell(e); rings.push({ x, y, t }) }
    if (calm) { draw(); return }
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; cancelAnimationFrame(raf); if (seen) { last = 0; raf = requestAnimationFrame(frame) } })
    io.observe(el)
    el.addEventListener("pointermove", move); el.addEventListener("pointerleave", leave); el.addEventListener("pointerdown", down)
    return () => { cancelAnimationFrame(raf); io.disconnect(); el.removeEventListener("pointermove", move); el.removeEventListener("pointerleave", leave); el.removeEventListener("pointerdown", down) }
  }, [cells, cols, rows])

  return (
    <div ref={box} role="img" aria-label={text} className={className}
      style={{ display: "grid", gridTemplateColumns: `repeat(${cols}, 1fr)`, color, fontWeight: 300, lineHeight: 1.15, textAlign: "center", userSelect: "none", touchAction: "manipulation", ...style }}>
      {cells.map((c, i) => <span key={i} aria-hidden="true" style={{ display: "block", transformOrigin: "50% 80%", willChange: "transform" }}>{c}</span>)}
    </div>
  )
}
