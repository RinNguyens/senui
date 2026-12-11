// Drizzle: the fine drizzle of a northern spring. Mist drifts, the rain is almost too thin to see, and beads gather on the pane until one grows heavy and slides down, drinking the others on its way.
// From SenUI (https://senui.app/components/drizzle/), first published in vnlogos Studio. MIT.
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react"

export type DrizzleProps = {
  /** Colour of the water and the mist. Defaults to the text colour of the element. */
  color?: string
  /** How crowded the pane is with beads. 1 is a pane left alone for an hour. */
  beads?: number
  /** How thick the mist is, 0 to 1. */
  mist?: number
  /** How fast beads grow and run. */
  speed?: number
  /** Slant of the drizzle. Negative leans to the left. */
  wind?: number
  /** Content shown behind the pane. */
  children?: ReactNode
  className?: string
  style?: CSSProperties
}

type Bead = { x: number; y: number; r: number; v: number }

export function Drizzle({ color, beads = 1, mist = 0.5, speed = 1, wind = 0.3, children, className, style }: DrizzleProps) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext("2d")
    if (!canvas || !ctx) return
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches
    let w = 0, h = 0, raf = 0, seen = true, last = 0, room = 0
    let pane: Bead[] = []
    const rain = Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random(), l: 5 + Math.random() * 7, sp: 90 + Math.random() * 80 }))
    const size = () => {
      const r = canvas.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1)
      const first = w === 0
      w = r.width; h = r.height
      canvas.width = Math.round(w * d); canvas.height = Math.round(h * d)
      ctx.setTransform(d, 0, 0, d, 0, 0)
      room = Math.min(520, Math.round(((w * h) / 800) * beads))
      // The pane is already wet when the page opens: mostly fine beads, a few fat ones.
      if (first) pane = Array.from({ length: Math.round(room * 0.8) }, () => ({ x: Math.random() * w, y: Math.random() * h, r: 0.6 + Math.random() ** 3 * 4.4, v: 0 }))
    }
    const step = (dt: number) => {
      if (pane.length < room) pane.push({ x: Math.random() * w, y: Math.random() * h, r: 0.5, v: 0 })
      for (const b of pane) {
        if (b.v === 0) {
          b.r += dt * Math.random() * 0.3 * speed
          if (b.r > 5.2) b.v = 6
          continue
        }
        // Too heavy to hold: it runs, swallows what it touches, and leaves a broken trail behind.
        const top = b.y - b.r
        b.v = Math.min(240, b.v + 170 * dt * speed); b.y += b.v * dt; b.x += Math.sin(b.y * 0.06 + b.r * 9) * 0.3
        for (const o of pane) {
          if (o === b || o.v !== 0 || o.r === 0 || Math.abs(o.x - b.x) > b.r + o.r || o.y < top || o.y > b.y + b.r + o.r) continue
          b.r = Math.min(7.5, Math.sqrt(b.r * b.r + o.r * o.r * 0.5)); o.r = 0
        }
        if (Math.random() < dt * 16) { pane.push({ x: b.x + (Math.random() - 0.5) * 2, y: top, r: 0.6 + Math.random() * 0.9, v: 0 }); b.r -= 0.05 }
        if (b.r < 2.6) b.v = 0
      }
      pane = pane.filter((b) => b.r > 0 && b.y < h + 12)
    }
    const draw = (now: number) => {
      const t = now / 1000, dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (!calm) step(dt)
      const ink = color || getComputedStyle(canvas).color
      ctx.clearRect(0, 0, w, h)
      // Mist: a few very wide, very soft banks sliding sideways.
      for (let i = 0; i < 5; i++) {
        const r = Math.max(w, h) * (0.4 + (i % 3) * 0.12), x = ((i * 0.27 + t * 0.012 * (1 + (i % 2)) * (wind < 0 ? -1 : 1)) % 1.4 + 1.4) % 1.4 * w - w * 0.2, y = h * (0.2 + ((i * 0.37) % 1) * 0.7)
        const g = ctx.createRadialGradient(x, y, 0, x, y, r)
        g.addColorStop(0, ink); g.addColorStop(1, "transparent")
        ctx.globalAlpha = mist * 0.22; ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2)
      }
      // The drizzle itself: short, thin, slow. It falls behind the glass.
      ctx.strokeStyle = ink; ctx.fillStyle = ink; ctx.lineCap = "round"
      ctx.globalAlpha = 0.24; ctx.lineWidth = 0.6; ctx.beginPath()
      for (const d of rain) {
        if (!calm) { d.y += (d.sp * speed * dt) / h; d.x += (wind * d.sp * 0.4 * speed * dt) / w; if (d.y > 1) { d.y = -0.03; d.x = Math.random() } d.x = (d.x + 1) % 1 }
        ctx.moveTo(d.x * w, d.y * h); ctx.lineTo(d.x * w + wind * d.l * 0.4, d.y * h + d.l)
      }
      ctx.stroke()
      // Beads in three passes: the body, the bright lower rim where the light bends, and a glint.
      ctx.globalAlpha = 0.13; ctx.beginPath()
      for (const b of pane) { ctx.moveTo(b.x + b.r, b.y); ctx.ellipse(b.x, b.y, b.r, b.v ? b.r * 1.25 : b.r, 0, 0, 6.2832) }
      ctx.fill()
      ctx.globalAlpha = 0.55; ctx.lineWidth = 1; ctx.beginPath()
      for (const b of pane) { if (b.r < 1.7) continue; ctx.moveTo(b.x + (b.r - 0.6) * Math.cos(0.35), b.y + (b.r - 0.6) * Math.sin(0.35)); ctx.arc(b.x, b.y, b.r - 0.6, 0.35, 2.8) }
      ctx.stroke()
      ctx.globalAlpha = 0.85; ctx.beginPath()
      for (const b of pane) { const g = b.r < 1.7 ? 0.45 : b.r * 0.2; ctx.moveTo(b.x - b.r * 0.35 + g, b.y - b.r * 0.4); ctx.arc(b.x - b.r * 0.35, b.y - b.r * 0.4, g, 0, 6.2832) }
      ctx.fill()
      ctx.globalAlpha = 1
      if (seen && !calm) raf = requestAnimationFrame(draw)
    }
    const ro = new ResizeObserver(() => { size(); if (calm) draw(0) })
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; cancelAnimationFrame(raf); if (seen) raf = requestAnimationFrame(draw) })
    ro.observe(canvas); io.observe(canvas)
    size()
    raf = requestAnimationFrame(draw)
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect() }
  }, [color, beads, mist, speed, wind])
  return (
    <div className={className} style={{ position: "relative", overflow: "hidden", ...style }}>
      {children !== undefined && <div style={{ position: "relative" }}>{children}</div>}
      <canvas ref={ref} aria-hidden="true" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block", pointerEvents: "none" }} />
    </div>
  )
}
