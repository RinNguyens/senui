// IncenseSmoke: incense smoke. Thin ribbons rise straight from each stick, then loosen and curl, and they bend away from the pointer. A quiet background for a page that should feel still.
// From SenUI (https://senui.app/components/incense-smoke/), first published in vnlogos Studio. MIT.
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react"

export type IncenseSmokeProps = {
  /** How many incense sticks. */
  sticks?: number
  /** Colour of the smoke. Defaults to the text colour of the element. */
  color?: string
  /** How fast the smoke rises. 1 is calm. */
  speed?: number
  /** How wide the curls get, as a share of the width. */
  spread?: number
  /** Draw the sticks and their glowing tips. */
  ember?: boolean
  /** Content shown in front of the smoke. */
  children?: ReactNode
  className?: string
  style?: CSSProperties
}

export function IncenseSmoke({ sticks = 3, color, speed = 1, spread = 0.12, ember = true, children, className, style }: IncenseSmokeProps) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext("2d")
    if (!canvas || !ctx) return
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches
    let w = 0, h = 0, raf = 0, seen = true
    const mouse = { x: -9999, y: -9999 }
    // Each stick gets a few strands with their own rhythm, so the plume reads as a ribbon.
    const plumes = Array.from({ length: sticks }, (_, i) => ({
      at: sticks === 1 ? 0.5 : 0.5 + ((i - (sticks - 1) / 2) / sticks) * 0.34,
      lean: (i - (sticks - 1) / 2) * 0.03,
      strands: Array.from({ length: 4 }, (__, s) => ({ p1: i * 2.1 + s * 0.55, p2: i * 1.3 + s * 0.9, f1: 0.011 + s * 0.0012, f2: 0.023 + i * 0.002, v: 0.8 + s * 0.12 })),
    }))
    const size = () => {
      const r = canvas.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1)
      w = r.width; h = r.height
      canvas.width = Math.round(w * d); canvas.height = Math.round(h * d)
      ctx.setTransform(d, 0, 0, d, 0, 0)
    }
    const draw = (now: number) => {
      const t = (now / 1000) * speed
      const ink = color || getComputedStyle(canvas).color
      ctx.clearRect(0, 0, w, h)
      const foot = h * (ember ? 0.86 : 1), top = foot, step = 6
      for (const p of plumes) {
        const x0 = w * p.at
        if (ember) {
          ctx.globalAlpha = 0.5; ctx.strokeStyle = ink; ctx.lineWidth = 1.5
          ctx.beginPath(); ctx.moveTo(x0, foot); ctx.lineTo(x0 + p.lean * 40, h); ctx.stroke()
          const glow = ctx.createRadialGradient(x0, foot, 0, x0, foot, 7)
          glow.addColorStop(0, "rgb(255 150 70 / .95)"); glow.addColorStop(1, "rgb(255 120 40 / 0)")
          ctx.globalAlpha = 0.75 + 0.25 * Math.sin(t * 3 + p.at * 9); ctx.fillStyle = glow
          ctx.beginPath(); ctx.arc(x0, foot, 7, 0, Math.PI * 2); ctx.fill()
        }
        ctx.strokeStyle = ink; ctx.lineCap = "butt"
        for (const s of p.strands) {
          let px = x0, py = foot
          for (let y = step; y < top; y += step) {
            const k = y / top
            // Straight near the tip, then the curl grows with height.
            const amp = w * spread * k ** 1.6
            let x = x0 + p.lean * y + amp * (0.62 * Math.sin(y * s.f1 - t * s.v + s.p1) + 0.38 * Math.sin(y * s.f2 - t * s.v * 1.7 + s.p2))
            const yy = foot - y, dx = x - mouse.x, dy = yy - mouse.y
            x += Math.sign(dx || 1) * 46 * Math.exp(-(dx * dx + dy * dy) / 5200)
            ctx.globalAlpha = 0.34 * (1 - k) ** 0.9
            ctx.lineWidth = 0.7 + k * 5
            ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(x, yy); ctx.stroke()
            px = x; py = yy
          }
        }
      }
      ctx.globalAlpha = 1
      if (seen && !calm) raf = requestAnimationFrame(draw)
    }
    const move = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top }
    const leave = () => { mouse.x = mouse.y = -9999 }
    const ro = new ResizeObserver(() => { size(); if (calm) draw(0) })
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; cancelAnimationFrame(raf); if (seen) raf = requestAnimationFrame(draw) })
    const host = canvas.parentElement!
    ro.observe(canvas); io.observe(canvas)
    host.addEventListener("pointermove", move); host.addEventListener("pointerleave", leave)
    size()
    raf = requestAnimationFrame(draw)
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); host.removeEventListener("pointermove", move); host.removeEventListener("pointerleave", leave) }
  }, [sticks, color, speed, spread, ember])
  return (
    <div className={className} style={{ position: "relative", overflow: "hidden", ...style }}>
      <canvas ref={ref} aria-hidden="true" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block" }} />
      {children !== undefined && <div style={{ position: "relative" }}>{children}</div>}
    </div>
  )
}
