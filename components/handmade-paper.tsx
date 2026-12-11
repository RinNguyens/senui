// HandmadePaper: a sheet of handmade dó paper as a background. Uneven pulp, fine grain and long bark fibres lying every way, laid out from a seed. Turn on điệp and the sheet is brushed with ground shell that glints as the light or the pointer moves.
// From SenUI (https://senui.app/components/handmade-paper/), first published in vnlogos Studio. MIT.
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react"

function rng(seed: number) {
  let a = (seed * 2654435761) >>> 0
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}

export type HandmadePaperProps = {
  /** Colour of the sheet. */
  color?: string
  /** How many fibres show. 1 is an ordinary sheet, 0 a smooth one, 2 a coarse one. */
  fibres?: number
  /** Brush the sheet with điệp: streaks of ground shell that glint. */
  diep?: boolean
  /** A different seed makes a different sheet. */
  seed?: number
  /** Content written on the paper. */
  children?: ReactNode
  className?: string
  style?: CSSProperties
}

export function HandmadePaper({ color = "#e9dfc8", fibres = 1, diep = false, seed = 8, children, className, style }: HandmadePaperProps) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext("2d")
    if (!canvas || !ctx) return
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches
    // The sheet is painted once on a spare canvas; each frame only copies it and adds the glints.
    const sheet = document.createElement("canvas"), pen = sheet.getContext("2d")
    let w = 0, h = 0, raf = 0, seen = true, tilt = 0
    let glints: { x: number; y: number; r: number; ph: number; sp: number }[] = []
    const make = () => {
      const r = canvas.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1)
      w = r.width; h = r.height
      for (const c of [canvas, sheet]) { c.width = Math.round(w * d); c.height = Math.round(h * d) }
      ctx.setTransform(d, 0, 0, d, 0, 0)
      if (!pen || w < 1 || h < 1) return
      pen.setTransform(d, 0, 0, d, 0, 0)
      const rand = rng(seed), area = w * h
      pen.fillStyle = color; pen.fillRect(0, 0, w, h)
      // Pulp never settles evenly on the screen: soft lighter and darker clouds.
      for (let i = 0; i < 18 + area / 9000; i++) {
        const x = rand() * w, y = rand() * h, R = 40 + rand() * 130, g = pen.createRadialGradient(x, y, 0, x, y, R)
        g.addColorStop(0, rand() < 0.5 ? "rgb(255 252 240 / .1)" : "rgb(120 95 50 / .07)"); g.addColorStop(1, "rgb(255 255 255 / 0)")
        pen.fillStyle = g; pen.fillRect(x - R, y - R, R * 2, R * 2)
      }
      for (let i = 0; i < area / 55; i++) {
        pen.fillStyle = rand() < 0.5 ? `rgb(255 253 244 / ${0.1 + rand() * 0.25})` : `rgb(105 80 45 / ${0.05 + rand() * 0.14})`
        pen.fillRect(rand() * w, rand() * h, 0.6 + rand(), 0.6 + rand())
      }
      // Fibres of dó bark: mostly short and pale, a few long ones, now and then a dark fleck of outer bark.
      pen.lineCap = "round"
      for (let i = 0; i < (area / 1500) * fibres; i++) {
        const x = rand() * w, y = rand() * h, a = rand() * 6.283, long = rand() < 0.12, len = long ? 70 + rand() * 120 : 10 + rand() * 46, bow = (rand() - 0.5) * len * 0.7
        const ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len
        pen.strokeStyle = rand() < 0.62 ? `rgb(255 252 238 / ${0.3 + rand() * 0.4})` : `rgb(120 92 52 / ${0.12 + rand() * 0.2})`
        pen.lineWidth = long ? 0.5 + rand() * 0.5 : 0.4 + rand() * 0.9
        pen.beginPath(); pen.moveTo(x, y); pen.quadraticCurveTo((x + ex) / 2 - Math.sin(a) * bow, (y + ey) / 2 + Math.cos(a) * bow, ex, ey); pen.stroke()
        if (rand() < 0.03) { pen.fillStyle = "rgb(84 58 30 / .4)"; pen.beginPath(); pen.ellipse(ex, ey, 1 + rand() * 2.2, 0.6 + rand(), a, 0, 6.283); pen.fill() }
      }
      glints = []
      if (diep) {
        // Điệp goes on with a broom of pine needles, which leaves long parallel streaks.
        for (let i = 0; i < w / 5; i++) {
          const x = rand() * (w + h) - h, wide = 1 + rand() * 5
          pen.strokeStyle = `rgb(255 255 250 / ${0.03 + rand() * 0.08})`; pen.lineWidth = wide
          pen.beginPath(); pen.moveTo(x, -4); pen.lineTo(x + h * 0.35 + (rand() - 0.5) * 12, h + 4); pen.stroke()
        }
        glints = Array.from({ length: Math.round(area / 520) }, () => ({ x: rand() * w, y: rand() * h, r: 0.5 + rand() * 0.9, ph: rand() * 6.283, sp: 0.5 + rand() * 1.6 }))
      }
    }
    const draw = (now: number) => {
      ctx.clearRect(0, 0, w, h)
      if (sheet.width > 0 && sheet.height > 0) ctx.drawImage(sheet, 0, 0, w, h)
      const t = now / 1000
      ctx.fillStyle = "#fffef6"
      for (const g of glints) {
        // Each grain of shell faces its own way, so it only flashes for a moment.
        const s = Math.sin(t * g.sp + g.ph + tilt)
        if (s < 0.55) continue
        ctx.globalAlpha = ((s - 0.55) / 0.45) ** 2 * 0.95
        ctx.beginPath(); ctx.arc(g.x, g.y, g.r, 0, 6.283); ctx.fill()
      }
      ctx.globalAlpha = 1
      if (seen && diep && !calm) raf = requestAnimationFrame(draw)
    }
    const again = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(draw) }
    const move = (e: PointerEvent) => { tilt = (e.clientX + e.clientY) * 0.012 }
    const ro = new ResizeObserver(() => { make(); again() })
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) again(); else cancelAnimationFrame(raf) })
    const host = canvas.parentElement!
    ro.observe(canvas); io.observe(canvas)
    host.addEventListener("pointermove", move)
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); host.removeEventListener("pointermove", move) }
  }, [color, fibres, diep, seed])
  return (
    <div className={className} style={{ position: "relative", overflow: "hidden", background: color, color: "#2b2117", ...style }}>
      <canvas ref={ref} aria-hidden="true" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block" }} />
      {children !== undefined && <div style={{ position: "relative" }}>{children}</div>}
    </div>
  )
}
