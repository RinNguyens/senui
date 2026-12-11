// Dot Field: a grid of dots that sinks under the pointer like a soft surface, lifts a glowing rim around the dent and sends out ripples as it moves or clicks; left alone, a focus wanders over it by itself.
// From SenUI (https://senui.app/components/dot-field/). MIT.
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react"

export type DotFieldProps = {
  /** Two colours: the dots at rest, and the dots lifted by the rim and the ripples. "currentColor" follows the text colour. */
  colors?: string[]
  /** Pixels between dots. */
  gap?: number
  /** Radius of a dot at rest, in pixels. */
  size?: number
  /** How far the dent under the pointer reaches, in pixels. */
  radius?: number
  /** Multiplies the speed of the waves and ripples. 2 is twice as fast. */
  speed?: number
  /** Stops the idle wave and the wandering focus. The dots still answer the pointer. */
  paused?: boolean
  /** With no pointer over it, a focus wanders over the field and drops a ripple now and then. */
  auto?: boolean
  /** A different seed sends the idle wave and the wandering focus another way. */
  seed?: number
  /** Draw exactly this moment, in seconds, and do not animate. For recording video. */
  time?: number
  /** Seconds for the idle wave and the wandering focus to come round. A recording this long loops with no seam. */
  loop?: number
  /** Content shown in front of the dots. */
  children?: ReactNode
  className?: string
  style?: CSSProperties
}

type Ring = { x: number; y: number; t: number; a: number }
const TAU = 6.2832, SH = 12

export function DotField({ colors = ["currentColor", "#f2a93b"], gap = 22, size = 1.6, radius = 140, speed = 1, paused = false, auto = true, seed = 1, time, loop = 8, children, className, style }: DotFieldProps) {
  const box = useRef<HTMLDivElement>(null), ref = useRef<HTMLCanvasElement>(null)
  const now = { colors, gap, size, radius, speed, paused, auto, seed, time, loop }
  const opts = useRef(now)
  const kick = useRef<(() => void) | undefined>(undefined)
  useEffect(() => { opts.current = now; kick.current?.() })
  useEffect(() => {
    const el = box.current!, cv = ref.current!, ctx = cv.getContext("2d")
    const px = document.createElement("canvas").getContext("2d", { willReadFrequently: true })
    if (!ctx || !px) return
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches
    let w = 0, h = 0, raf = 0, last = 0, clock = 0, seen = false, key = "", fills: string[] = [], hue = [0, 0, 0]
    const ptr = { x: 0, y: 0, on: false }, at = { x: -1, y: -1, s: 0, a: 1 }, rings: Ring[] = []
    let prev = { x: -1e4, y: -1e4, t: 0 }
    const rgb = (c: string) => {
      px.clearRect(0, 0, 1, 1); px.fillStyle = "#000"
      px.fillStyle = c === "currentColor" ? getComputedStyle(cv).color : c
      px.fillRect(0, 0, 1, 1)
      return [...px.getImageData(0, 0, 1, 1).data.slice(0, 3)]
    }
    // The wandering focus: a closed figure that comes round once per loop, so a recording of `loop` seconds has no seam.
    const wander = (c: number) => {
      const o = opts.current, th = (c / Math.max(0.5, o.loop)) * TAU, p = o.seed * 1.7
      return { x: w * (0.5 + 0.3 * Math.sin(th + p) + 0.08 * Math.sin(3 * th + p * 2)), y: h * (0.5 + 0.26 * Math.sin(2 * th + p * 0.6) + 0.06 * Math.cos(3 * th - p)) }
    }
    const draw = (ms: number) => {
      const o = opts.current, c = o.time ?? clock
      const k = o.colors.join() + getComputedStyle(cv).color
      if (k !== key) {
        key = k
        const a = rgb(o.colors[0] ?? "currentColor"), b = rgb(o.colors[1] ?? o.colors[0] ?? "currentColor")
        hue = b
        // A handful of shades from rest to lifted, so the whole field is drawn in a handful of fills.
        fills = Array.from({ length: SH }, (_, i) => { const t = i / (SH - 1), e = t * (2 - t); return `rgba(${a.map((v, j) => Math.round(v + (b[j] - v) * e)).join()},${0.3 + 0.7 * t})` })
      }
      const th = (((c / Math.max(0.5, o.loop)) % 1) + 1) % 1 * TAU
      const g = Math.max(6, o.gap), R = Math.max(10, o.radius), sp = o.speed
      const dir = (o.seed * 2.39996) % TAU, kx = Math.cos(dir) * 0.0105, ky = Math.sin(dir) * 0.0105
      for (let i = rings.length - 1; i >= 0; i--) if ((ms - rings[i].t) * sp > 2600) rings.splice(i, 1)
      // The live rings, and four drops a loop from the wandering focus, worked out from the clock so a set time draws them too.
      const live = rings.map((r) => ({ x: r.x, y: r.y, age: ((ms - r.t) / 1000) * sp, a: r.a }))
      if (o.auto && !calm && at.a > 0.01) for (let q = 0; q < 4; q++) {
        const L = Math.max(0.5, o.loop), t0 = (q + 0.5) * L / 4, age = (((c - t0) % L) + L) % L
        if (age < 2.6) { const f = wander(c - age); live.push({ x: f.x, y: f.y, age, a: 0.85 * at.a }) }
      }
      const paths = fills.map(() => new Path2D())
      const nx = Math.floor(w / g) + 1, ny = Math.floor(h / g) + 1, ox = (w - (nx - 1) * g) / 2, oy = (h - (ny - 1) * g) / 2
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const x = ox + i * g, y = oy + j * g
        const idle = calm ? 0 : 0.18 * (0.5 + 0.5 * Math.sin(x * kx + y * ky - th))
        const dx = x - at.x, dy = y - at.y, dd = Math.hypot(dx, dy) || 1, u = dd / R
        // Smooth falloffs: the dent in the middle, the rim that rises around it.
        const core = at.s * Math.exp(-u * u), rim = at.s * Math.exp(-(((u - 0.92) / 0.36) ** 2))
        const push = R * 0.17 * u * core
        let lift = rim * 0.95 + core * 0.3, mx = (dx / dd) * push, my = (dy / dd) * push
        for (const r of live) {
          const rx = x - r.x, ry = y - r.y, rd = Math.hypot(rx, ry) || 1
          const q = (rd - r.age * 240) / 28
          if (q * q > 9) continue
          const e = r.a * Math.exp(-r.age * 1.4 - q * q)
          lift += e; mx += (rx / rd) * e * 6; my += (ry / rd) * e * 6
        }
        lift = Math.min(1.25, lift)
        const rad = o.size * Math.max(0.2, 1 + idle + 1.25 * lift - 0.7 * core)
        const p = paths[Math.min(SH - 1, Math.round(Math.min(1, lift + idle * 0.7) * (SH - 1)))]
        p.moveTo(x + mx + rad, y + my); p.arc(x + mx, y + my, rad, 0, TAU)
      }
      ctx.globalCompositeOperation = "source-over"
      ctx.clearRect(0, 0, w, h)
      if (at.s > 0.02) {
        // A faint glow of the lifted colour under the dent.
        const gl = ctx.createRadialGradient(at.x, at.y, 0, at.x, at.y, R * 1.5)
        gl.addColorStop(0, `rgba(${hue.join()},${0.1 * at.s})`); gl.addColorStop(1, `rgba(${hue.join()},0)`)
        ctx.fillStyle = gl; ctx.fillRect(0, 0, w, h)
      }
      paths.forEach((p, i) => { ctx.fillStyle = fills[i]; ctx.fill(p) })
      // Fade the edges, so the field sits in its box instead of being cut by it.
      const m = Math.max(w, h) * 0.75, v = ctx.createRadialGradient(w / 2, h / 2, m * 0.45, w / 2, h / 2, m)
      v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,.7)")
      ctx.globalCompositeOperation = "destination-out"; ctx.fillStyle = v; ctx.fillRect(0, 0, w, h)
    }
    const moving = () => !calm && !opts.current.paused && opts.current.time == null
    // Where the dent should be, and how deep: the pointer, or else the wandering focus.
    const aim = () => {
      const o = opts.current
      if (ptr.on) return { x: ptr.x, y: ptr.y, s: 1 }
      const f = wander(calm ? o.loop * 0.12 : o.time ?? clock)
      return { x: f.x, y: f.y, s: o.auto ? 0.85 : 0 }
    }
    const settling = () => { const t = aim(); return rings.length > 0 || Math.abs(t.s - at.s) + Math.abs((ptr.on ? 0 : 1) - at.a) > 0.01 || Math.abs(t.x - at.x) + Math.abs(t.y - at.y) > 0.5 }
    const frame = (ms: number) => {
      raf = 0
      if (last && moving()) clock += Math.min(0.1, (ms - last) / 1000) * opts.current.speed
      last = ms
      const t = aim(), snap = calm || opts.current.time != null || at.x < 0
      if (at.s < 0.02 && !ptr.on) { at.x = t.x; at.y = t.y }
      const e = snap ? 1 : ptr.on ? 0.18 : 0.06
      at.x += (t.x - at.x) * e; at.y += (t.y - at.y) * e; at.s += (t.s - at.s) * (snap ? 1 : 0.07); at.a += ((ptr.on ? 0 : 1) - at.a) * (snap ? 1 : 0.05)
      draw(ms)
      if (seen && (moving() || settling())) raf = requestAnimationFrame(frame)
      else last = 0
    }
    const go = () => { if (!raf) raf = requestAnimationFrame(frame) }
    const redraw = () => { cancelAnimationFrame(raf); frame(performance.now()) }
    // Not animating (a set time, paused, reduced motion): draw now, so a recorder can copy the frame at once.
    kick.current = () => { if (moving() || settling()) go(); else redraw() }
    const ring = (a: number) => {
      const t = performance.now()
      if (!calm) { rings.push({ x: ptr.x, y: ptr.y, t, a }); if (rings.length > 16) rings.shift() }
      prev = { x: ptr.x, y: ptr.y, t }
    }
    const where = (e: PointerEvent) => { const b = cv.getBoundingClientRect(); ptr.x = e.clientX - b.left; ptr.y = e.clientY - b.top; ptr.on = true }
    const move = (e: PointerEvent) => {
      where(e)
      if (performance.now() - prev.t > 90 && Math.hypot(ptr.x - prev.x, ptr.y - prev.y) > 40) ring(0.5)
      go()
    }
    const down = (e: PointerEvent) => { where(e); ring(1.1); go() }
    const leave = () => { ptr.on = false; go() }
    const ro = new ResizeObserver(() => {
      const b = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1)
      w = b.width; h = b.height
      cv.width = Math.round(w * d); cv.height = Math.round(h * d)
      ctx.setTransform(d, 0, 0, d, 0, 0)
      at.x = -1; redraw()
    })
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) go() })
    ro.observe(cv); io.observe(cv)
    el.addEventListener("pointermove", move); el.addEventListener("pointerdown", down); el.addEventListener("pointerleave", leave)
    return () => {
      kick.current = undefined
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect()
      el.removeEventListener("pointermove", move); el.removeEventListener("pointerdown", down); el.removeEventListener("pointerleave", leave)
    }
  }, [])
  return (
    <div ref={box} className={className} style={{ position: "relative", overflow: "hidden", ...style }}>
      <canvas ref={ref} aria-hidden="true" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block" }} />
      {children !== undefined && <div style={{ position: "relative" }}>{children}</div>}
    </div>
  )
}
