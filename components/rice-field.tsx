// RiceField: a rice field. Thousands of blades bend as gusts of wind travel across it, pale where the wind lays them over, and the pointer starts a gust of its own.
// From SenUI (https://senui.app/components/rice-field/), first published in vnlogos Studio. MIT.
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react"

// A small seeded generator (mulberry32): the same seed always plants the same field.
function rng(seed: number) {
  let a = (seed * 2654435761) >>> 0
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}

type Blade = { x: number; y: number; s: number; len: number; lean: number; ph: number }

export type RiceFieldProps = {
  /** Colour of the blades. */
  color?: string
  /** Colour of a blade when the wind lays it over and it catches the light. */
  light?: string
  /** How thickly the field is planted. 1 is about 3,000 blades on a wide screen. */
  density?: number
  /** Strength of the wind. 0 is a still afternoon. */
  wind?: number
  /** A different seed plants the field differently. */
  seed?: number
  /** Content shown in front of the field. */
  children?: ReactNode
  className?: string
  style?: CSSProperties
}

export function RiceField({ color = "#6ea63f", light = "#d9eb9c", density = 1, wind = 1, seed = 7, children, className, style }: RiceFieldProps) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext("2d")
    if (!canvas || !ctx) return
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches
    let w = 0, h = 0, raf = 0, seen = true, lastGust = -9
    let blades: Blade[] = []
    const gusts: { x: number; y: number; t: number }[] = []
    const size = () => {
      const r = canvas.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1)
      w = r.width; h = r.height
      canvas.width = Math.round(w * d); canvas.height = Math.round(h * d)
      ctx.setTransform(d, 0, 0, d, 0, 0)
      const rand = rng(seed), tall = Math.min(1.2, Math.max(0.5, h / 400))
      // Far blades are small and crowded near the top; near ones are tall and run off the bottom edge.
      blades = Array.from({ length: Math.min(5000, Math.round(((w * h) / 110) * density)) }, () => {
        const y = h * (0.06 + 1.02 * rand() ** 1.5), s = Math.min(1, y / Math.max(h, 1))
        return { x: rand() * w * 1.1 - w * 0.05, y, s, len: (7 + 62 * s ** 1.4) * (0.7 + rand() * 0.6) * tall, lean: (rand() - 0.5) * 0.3, ph: rand() * 6.28 }
      }).sort((a, b) => a.y - b.y)
    }
    const draw = (now: number) => {
      const t = calm ? 8 : now / 1000
      while (gusts.length && t - gusts[0].t > 5) gusts.shift()
      ctx.clearRect(0, 0, w, h)
      // Four depths, each in two tones: upright, and laid over by the wind.
      const paths = Array.from({ length: 8 }, () => new Path2D())
      for (const b of blades) {
        const k = 0.3 + b.s
        // Slow waves that cross the whole field, tighter in the distance, plus each blade's own tremble.
        let f = wind * (0.16 + 0.6 * (0.5 + 0.5 * Math.sin((b.x * 0.007) / k - t * 1.3 + b.y * 0.02)) ** 3 + 0.06 * Math.sin(t * 2.7 + b.ph))
        for (const g of gusts) {
          const age = t - g.t, gx = g.x + age * 260 * k
          f += 1.1 * Math.exp(-(((b.x - gx) / (70 * k)) ** 2) - ((b.y - g.y) / (h * 0.22)) ** 2 - age * 0.9)
        }
        const a = b.lean + Math.min(1.25, f)
        const p = paths[Math.min(3, Math.floor(b.s * 4)) * 2 + (f > 0.5 ? 1 : 0)]
        p.moveTo(b.x, b.y)
        p.quadraticCurveTo(b.x + b.len * 0.45 * Math.sin(a * 0.3), b.y - b.len * 0.5, b.x + b.len * Math.sin(a), b.y - b.len * Math.cos(a))
      }
      ctx.lineCap = "round"
      paths.forEach((p, i) => {
        const depth = i >> 1
        ctx.lineWidth = 0.6 + depth * 0.45
        ctx.globalAlpha = 0.45 + depth * 0.18
        ctx.strokeStyle = i % 2 ? light : color
        ctx.stroke(p)
      })
      ctx.globalAlpha = 1
      if (seen && !calm) raf = requestAnimationFrame(draw)
    }
    // A moving pointer is a hand run through the field: it sends a gust off downwind.
    const move = (e: PointerEvent) => {
      const t = performance.now() / 1000
      if (t - lastGust < 0.3) return
      const r = canvas.getBoundingClientRect()
      lastGust = t
      gusts.push({ x: e.clientX - r.left - 40, y: e.clientY - r.top, t })
      if (gusts.length > 7) gusts.shift()
    }
    const ro = new ResizeObserver(() => { size(); if (calm) draw(0) })
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; cancelAnimationFrame(raf); if (seen) raf = requestAnimationFrame(draw) })
    const host = canvas.parentElement!
    ro.observe(canvas); io.observe(canvas)
    if (!calm) host.addEventListener("pointermove", move)
    size()
    raf = requestAnimationFrame(draw)
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); host.removeEventListener("pointermove", move) }
  }, [color, light, density, wind, seed])
  return (
    <div className={className} style={{ position: "relative", overflow: "hidden", ...style }}>
      <canvas ref={ref} aria-hidden="true" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block" }} />
      {children !== undefined && <div style={{ position: "relative" }}>{children}</div>}
    </div>
  )
}
