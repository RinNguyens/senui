// Ink Trail: the pointer writes with a brush on a canvas, thick where the hand slows and thin where it hurries, and the ink sinks into the paper and fades.
// From SenUI (https://senui.app/components/ink-trail/). MIT.
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react"

type Seg = { a: number; b: number; c: number; d: number; w0: number; w1: number; t: number }

export type InkTrailProps = {
  /** Colour of the ink. A --sen-ink-color set from CSS wins over it. */
  color?: string
  /** Widest stroke in px, when the brush moves slowly. */
  size?: number
  /** Seconds before a stroke has dried away completely. */
  fade?: number
  /** Angle of the brush tip in degrees: strokes across it are broad, strokes along it are thin. */
  angle?: number
  /** How much the angle matters, 0 (round brush) to 1 (flat nib). */
  nib?: number
  /** When nobody is drawing, a brush writes loops on its own. */
  auto?: boolean
  /** Speed of drying and of the brush that writes on its own. */
  speed?: number
  /** A different seed sends that brush along a different path. */
  seed?: number
  /** Content shown in front of the paper. */
  children?: ReactNode
  className?: string
  style?: CSSProperties
}

export function InkTrail({ color = "#1d1a16", size = 16, fade = 2.6, angle = 35, nib = 0.55, auto = true, speed = 1, seed = 3, children, className, style }: InkTrailProps) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current, ctx = canvas?.getContext("2d")
    if (!canvas || !ctx) return
    const host = canvas.parentElement!
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches
    const ink = getComputedStyle(canvas).getPropertyValue("--sen-ink-color").trim() || color
    const tip = (angle * Math.PI) / 180, TAU = Math.PI * 2, B = 18
    let W = 0, H = 0, raf = 0, seen = true, last = 0, clock = 0, idle = -1, u = seed * 1.7
    let segs: Seg[] = []
    const brush = { x: 0, y: 0, tx: 0, ty: 0, w: 0, down: false, ghost: false, since: 0 }
    const penDown = (x: number, y: number, ghost: boolean) => Object.assign(brush, { x, y, tx: x, ty: y, w: size * 0.2, down: true, ghost, since: clock })
    const resize = () => {
      const r = canvas.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1)
      W = r.width; H = r.height
      canvas.width = Math.round(W * d); canvas.height = Math.round(H * d)
      ctx.setTransform(d, 0, 0, d, 0, 0)
    }
    const step = (dt: number, write: boolean) => {
      if (write && clock - idle > 1.4) {
        // The brush on its own: long loops across the sheet, lifted for a moment between strokes.
        u += dt * 1.15
        const x = W * (0.5 + 0.36 * Math.sin(0.83 * u + seed) * Math.cos(0.29 * u)), y = H * (0.5 + 0.3 * Math.sin(1.57 * u + 0.7 + seed * 0.3))
        if (u % 4.6 < 3.6) { if (!brush.down || !brush.ghost) penDown(x, y, true); brush.tx = x; brush.ty = y } else brush.down = false
      }
      if (!brush.down || dt <= 0) return
      const px = brush.x, py = brush.y, k = 1 - Math.exp(-dt * 26)
      brush.x += (brush.tx - px) * k; brush.y += (brush.ty - py) * k
      const dx = brush.x - px, dy = brush.y - py, dist = Math.hypot(dx, dy)
      if (dist < 0.25) return
      // Slow is thick, fast is thin; the tip is broad across its angle; a new stroke starts thin.
      const pace = Math.max(0.22, Math.min(1.25, 1.25 - dist / dt / 900))
      const across = 1 - nib + nib * Math.abs(Math.sin(Math.atan2(dy, dx) - tip))
      const touch = Math.min(1, (clock - brush.since) / 0.12)
      const w0 = brush.w
      brush.w += (size * pace * across * (0.35 + 0.65 * touch) - w0) * Math.min(1, dt * 14)
      segs.push({ a: px, b: py, c: brush.x, d: brush.y, w0, w1: brush.w, t: clock })
    }
    // Segments the same age are filled as one shape, so where they overlap the ink does not double up.
    const shape = (s: Seg, grow: number) => {
      const dx = s.c - s.a, dy = s.d - s.b, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l
      const h0 = s.w0 * grow / 2, h1 = s.w1 * grow / 2
      ctx.moveTo(s.a + nx * h0, s.b + ny * h0); ctx.lineTo(s.c + nx * h1, s.d + ny * h1); ctx.lineTo(s.c - nx * h1, s.d - ny * h1); ctx.lineTo(s.a - nx * h0, s.b - ny * h0); ctx.closePath()
      ctx.moveTo(s.c + h1, s.d); ctx.arc(s.c, s.d, h1, 0, TAU, true)
    }
    const draw = () => {
      const life = Math.max(0.2, fade)
      segs = segs.filter((s) => s.t === Infinity || clock - s.t < life)
      ctx.clearRect(0, 0, W, H)
      ctx.fillStyle = ink
      // Two passes: the bleed, a pale rim that widens as the ink sinks into the fibres, then the ink itself.
      for (const pass of [0, 1]) {
        let i = 0
        while (i < segs.length) {
          const age = (s: Seg) => (s.t === Infinity ? 0.1 : Math.min(B - 1, Math.floor(((clock - s.t) / life) * B)))
          const band = age(segs[i]), k = (band + 0.5) / B
          ctx.beginPath()
          for (; i < segs.length && age(segs[i]) === band; i++) shape(segs[i], pass ? 1 : 1.5 + 1.2 * k)
          ctx.globalAlpha = pass ? (k < 0.12 ? 1 : Math.pow(1 - (k - 0.12) / 0.88, 1.6)) : 0.13 * (1 - k) * Math.min(1, k * 5)
          ctx.fill()
        }
      }
      ctx.globalAlpha = 1
    }
    const frame = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) * speed : 0
      last = now; clock += dt
      step(dt, auto && !calm)
      draw()
      raf = seen && (segs.some((s) => s.t !== Infinity) || brush.down || (auto && !calm)) ? requestAnimationFrame(frame) : 0
    }
    const wake = () => { if (!raf && seen) { last = 0; raf = requestAnimationFrame(frame) } }
    const at = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] }
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" && !e.buttons) return
      const [x, y] = at(e)
      if (!brush.down || brush.ghost) penDown(x, y, false)
      brush.tx = x; brush.ty = y; idle = clock
      wake()
    }
    const lift = () => { if (!brush.ghost) brush.down = false; idle = clock }
    const ro = new ResizeObserver(() => { resize(); if (!raf) draw() })
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; cancelAnimationFrame(raf); raf = 0; wake() })
    resize()
    if (calm && auto) {
      // Reduced motion: one finished stroke rests on the paper instead of a brush that keeps writing.
      idle = -9
      for (let n = 0; n < 200; n++) { clock += 1 / 60; step(1 / 60, true) }
      segs.forEach((s) => (s.t = Infinity))
      brush.down = false
    }
    ro.observe(canvas); io.observe(canvas)
    host.addEventListener("pointermove", move); host.addEventListener("pointerdown", move)
    host.addEventListener("pointerleave", lift); host.addEventListener("pointerup", lift); host.addEventListener("pointercancel", lift)
    draw(); wake()
    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect()
      host.removeEventListener("pointermove", move); host.removeEventListener("pointerdown", move)
      host.removeEventListener("pointerleave", lift); host.removeEventListener("pointerup", lift); host.removeEventListener("pointercancel", lift)
    }
  }, [color, size, fade, angle, nib, auto, speed, seed])
  return (
    <div className={className} style={{ position: "relative", overflow: "hidden", ...style }}>
      <canvas ref={ref} aria-hidden="true" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block" }} />
      {children !== undefined && <div style={{ position: "relative", height: "100%" }}>{children}</div>}
    </div>
  )
}
