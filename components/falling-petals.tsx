// FallingPetals: a flamboyant tree in summer. Red petals turn and flutter down across the coins of sunlight that come through the leaves.
// From SenUI (https://senui.app/components/falling-petals/), first published in vnlogos Studio. MIT.
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react"

export type FallingPetalsProps = {
  /** How many petals are falling at once. */
  petals?: number
  /** Colour of the petals. */
  color?: string
  /** Colour of the sunlight on the ground. */
  light?: string
  /** How many patches of sunlight. 0 leaves only the petals. */
  spots?: number
  /** Size of a petal in px. */
  size?: number
  /** How fast they fall. 1 is a still afternoon. */
  speed?: number
  /** Sideways push of the wind. Negative blows to the left. */
  wind?: number
  /** Content shown in front. */
  children?: ReactNode
  className?: string
  style?: CSSProperties
}

export function FallingPetals({ petals = 30, color = "#e2341f", light = "#fff0b3", spots = 16, size = 11, speed = 1, wind = 0.4, children, className, style }: FallingPetalsProps) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext("2d")
    if (!canvas || !ctx) return
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches
    let w = 0, h = 0, raf = 0, seen = true, last = 0
    // Positions are kept as shares of the box, so a resize moves nothing.
    const suns = Array.from({ length: spots }, () => ({ x: Math.random(), y: Math.random(), r: 0.035 + Math.random() ** 2 * 0.1, ph: Math.random() * 6.28, sp: 0.5 + Math.random() }))
    const fall = Array.from({ length: petals }, () => ({ x: Math.random(), y: Math.random() * 1.1 - 0.05, z: 0.6 + Math.random() * 0.75, rot: Math.random() * 6.28, spin: (Math.random() - 0.5) * 2.4, ph: Math.random() * 6.28, tone: Math.floor(Math.random() * 3) }))
    const size0 = () => {
      const r = canvas.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1)
      w = r.width; h = r.height
      canvas.width = Math.round(w * d); canvas.height = Math.round(h * d)
      ctx.setTransform(d, 0, 0, d, 0, 0)
    }
    // One petal: a narrow claw at the foot opening into a broad, round blade.
    const petal = (r: number) => {
      ctx.beginPath(); ctx.moveTo(0, r)
      ctx.bezierCurveTo(-0.14 * r, 0.3 * r, -0.98 * r, 0.12 * r, -0.72 * r, -0.52 * r)
      ctx.bezierCurveTo(-0.5 * r, -1.08 * r, 0.5 * r, -1.08 * r, 0.72 * r, -0.52 * r)
      ctx.bezierCurveTo(0.98 * r, 0.12 * r, 0.14 * r, 0.3 * r, 0, r)
    }
    const draw = (now: number) => {
      const t = now / 1000, dt = Math.min(0.05, (now - last) / 1000), m = Math.min(w, h)
      last = now
      ctx.clearRect(0, 0, w, h)
      // Sunlight through leaves lands as round coins with a soft rim; they breathe as the canopy moves.
      for (const s of suns) {
        const x = (s.x + Math.sin(t * 0.4 * s.sp + s.ph) * 0.012) * w, y = (s.y + Math.cos(t * 0.33 * s.sp + s.ph) * 0.01) * h, r = s.r * m * 2.2
        const g = ctx.createRadialGradient(x, y, 0, x, y, r)
        g.addColorStop(0, light); g.addColorStop(0.62, light); g.addColorStop(1, "transparent")
        ctx.globalAlpha = 0.13 + 0.11 * Math.sin(t * 0.8 * s.sp + s.ph * 2); ctx.fillStyle = g
        ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill()
      }
      for (const p of fall) {
        if (!calm) {
          p.y += ((24 + 30 * p.z) * speed * dt) / h
          p.x += ((wind * 26 + Math.sin(t * 1.3 + p.ph) * 22) * p.z * speed * dt) / w
          p.rot += p.spin * speed * dt
          if (p.y > 1.06) { p.y = -0.06; p.x = Math.random() }
          p.x = (p.x + 1.1) % 1.1
        }
        const r = size * p.z
        ctx.save()
        ctx.translate(p.x * w - r, p.y * h); ctx.rotate(p.rot)
        // Turning over as it falls: the petal narrows to an edge and opens again.
        ctx.scale(1, 0.22 + 0.78 * Math.abs(Math.cos(t * 1.9 * speed + p.ph)))
        petal(r)
        ctx.globalAlpha = 0.95; ctx.fillStyle = color; ctx.fill()
        ctx.globalAlpha = 0.16; ctx.fillStyle = p.tone === 0 ? "#ffb347" : p.tone === 1 ? "#5a0a0a" : color; ctx.fill()
        ctx.globalAlpha = 0.28; ctx.strokeStyle = "#fff"; ctx.lineWidth = Math.max(0.5, r * 0.07); ctx.lineCap = "round"
        ctx.beginPath(); ctx.moveTo(0, r * 0.8); ctx.lineTo(0, -r * 0.5); ctx.stroke()
        ctx.restore()
      }
      ctx.globalAlpha = 1
      if (seen && !calm) raf = requestAnimationFrame(draw)
    }
    const ro = new ResizeObserver(() => { size0(); if (calm) draw(0) })
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; cancelAnimationFrame(raf); if (seen) raf = requestAnimationFrame(draw) })
    ro.observe(canvas); io.observe(canvas)
    size0()
    raf = requestAnimationFrame(draw)
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect() }
  }, [petals, color, light, spots, size, speed, wind])
  return (
    <div className={className} style={{ position: "relative", overflow: "hidden", ...style }}>
      <canvas ref={ref} aria-hidden="true" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block" }} />
      {children !== undefined && <div style={{ position: "relative" }}>{children}</div>}
    </div>
  )
}
