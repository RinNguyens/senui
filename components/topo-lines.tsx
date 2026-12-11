// Topo Lines: a contour map that slowly reshapes itself, with every fifth line drawn heavier, and a hill that rises under the pointer.
// From SenUI (https://senui.app/components/topo-lines/). MIT.
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react"

export type TopoLinesProps = {
  /** Colour of the contour lines. */
  color?: string
  /** Colour of the ground behind them. */
  background?: string
  /** How many contour levels are drawn, 4 to 40. */
  lines?: number
  /** Line width in pixels. Every fifth line is drawn about twice as heavy. */
  width?: number
  /** Size of the hills. 2 is twice as large. */
  scale?: number
  /** A hill rises under the pointer. */
  interactive?: boolean
  /** Multiplies the speed of the drift. 2 is twice as fast. */
  speed?: number
  /** Stops the drift at the current frame. */
  paused?: boolean
  /** A different seed draws a different landscape. */
  seed?: number
  /** Draw exactly this moment, in seconds, and do not animate. For recording video. */
  time?: number
  /** Seconds in one cycle of the drift. A recording this long loops with no seam. */
  loop?: number
  /** Content shown in front of the map. */
  children?: ReactNode
  className?: string
  style?: CSSProperties
}

/** Seeded gradient noise, about -0.7 to 0.7. */
function makeNoise(seed: number) {
  let s = seed * 2654435761 >>> 0
  const rnd = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
  const a = new Uint8Array(256)
  for (let i = 0; i < 256; i++) a[i] = i
  for (let i = 255; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t }
  const p = new Uint8Array(512)
  for (let i = 0; i < 512; i++) p[i] = a[i & 255]
  const gx = new Float32Array(16), gy = new Float32Array(16)
  for (let i = 0; i < 16; i++) { gx[i] = Math.cos(i * 0.3927 + 0.2); gy[i] = Math.sin(i * 0.3927 + 0.2) }
  const f = (t: number) => t * t * t * (t * (t * 6 - 15) + 10)
  return (x: number, y: number) => {
    const X = Math.floor(x), Y = Math.floor(y)
    x -= X; y -= Y
    const i = X & 255, j = Y & 255, u = f(x), v = f(y)
    const g = (di: number, dj: number, dx: number, dy: number) => { const k = p[p[i + di] + j + dj] & 15; return gx[k] * dx + gy[k] * dy }
    const a0 = g(0, 0, x, y), b0 = g(1, 0, x - 1, y), a1 = g(0, 1, x, y - 1), b1 = g(1, 1, x - 1, y - 1)
    const top = a0 + (b0 - a0) * u
    return top + (a1 + (b1 - a1) * u - top) * v
  }
}

// Marching squares: for each of the 16 corner patterns, the cell edges a line crosses (0 top, 1 right, 2 bottom, 3 left), two per segment.
const CASES = ["", "32", "21", "31", "01", "0132", "02", "30", "30", "02", "0312", "01", "31", "12", "32", ""]

export function TopoLines({ color = "#8fd6c2", background = "#10151a", lines = 16, width = 1, scale = 1, interactive = true, speed = 1, paused = false, seed = 1, time, loop = 24, children, className, style }: TopoLinesProps) {
  const host = useRef<HTMLDivElement>(null)
  const now = { color, background, lines, width, scale, interactive, speed, paused, seed, time, loop }
  const opts = useRef(now)
  const kick = useRef<(() => void) | undefined>(undefined)
  useEffect(() => { opts.current = now; kick.current?.() })
  useEffect(() => {
    const el = host.current!
    const cv = document.createElement("canvas")
    cv.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block"
    el.appendChild(cv)
    const ctx = cv.getContext("2d")!
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches
    let noise = makeNoise(opts.current.seed), seedK = opts.current.seed
    let field = new Float32Array(0)
    let raf = 0, last = 0, drawn = 0, clock = 0, seen = false, dpr = 1
    const ptr = { x: 0, y: 0, a: 0, to: 0 }

    const draw = () => {
      const o = opts.current, W = cv.width, H = cv.height
      if (o.seed !== seedK) { noise = makeNoise(o.seed); seedK = o.seed }
      const T = ((((o.time ?? clock) / Math.max(1, o.loop)) % 1) + 1) % 1 * 6.2831853
      const step = 7 * dpr, cols = Math.ceil(W / step) + 1, rows = Math.ceil(H / step) + 1
      if (field.length < cols * rows) field = new Float32Array(cols * rows)
      const k = 0.0036 / Math.max(0.2, o.scale) / dpr, cx = Math.cos(T) * 0.8, sy = Math.sin(T) * 0.8
      const r2 = (150 * dpr) ** 2, pa = ptr.a * 0.5
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const X = i * step * k, Y = j * step * k
        let v = noise(X + cx, Y + sy) * 0.62 + noise(X * 2.1 - sy + 5.2, Y * 2.1 + cx + 1.3) * 0.26 + noise(X * 4.6 + 11, Y * 4.6 - cx) * 0.1
        if (pa > 0.001) { const dx = i * step - ptr.x, dy = j * step - ptr.y; v += pa * Math.exp(-(dx * dx + dy * dy) / r2) }
        field[j * cols + i] = v
      }
      const L = Math.max(4, Math.min(40, Math.round(o.lines))), lo = -0.62, span = 1.24 / L
      const thin = new Path2D(), bold = new Path2D()
      const xy = [0, 0, 0, 0, 0, 0, 0, 0]
      for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols - 1; i++) {
        const a = field[j * cols + i], b = field[j * cols + i + 1], c = field[(j + 1) * cols + i + 1], d = field[(j + 1) * cols + i]
        const mn = Math.min(a, b, c, d), mx = Math.max(a, b, c, d)
        const x0 = i * step, y0 = j * step
        for (let l = Math.max(0, Math.ceil((mn - lo) / span - 0.5)); l < L; l++) {
          const lv = lo + (l + 0.5) * span
          if (lv > mx) break
          const seg = CASES[(a > lv ? 8 : 0) | (b > lv ? 4 : 0) | (c > lv ? 2 : 0) | (d > lv ? 1 : 0)]
          if (!seg) continue
          xy[0] = x0 + (lv - a) / (b - a) * step; xy[1] = y0
          xy[2] = x0 + step; xy[3] = y0 + (lv - b) / (c - b) * step
          xy[4] = x0 + (lv - d) / (c - d) * step; xy[5] = y0 + step
          xy[6] = x0; xy[7] = y0 + (lv - a) / (d - a) * step
          const path = l % 5 === 2 ? bold : thin
          for (let s = 0; s < seg.length; s += 2) {
            const e = +seg[s] * 2, f = +seg[s + 1] * 2
            path.moveTo(xy[e], xy[e + 1]); path.lineTo(xy[f], xy[f + 1])
          }
        }
      }
      ctx.globalAlpha = 1
      ctx.fillStyle = o.background
      ctx.fillRect(0, 0, W, H)
      ctx.strokeStyle = o.color
      ctx.lineCap = "round"
      ctx.globalAlpha = 0.5; ctx.lineWidth = o.width * dpr; ctx.stroke(thin)
      ctx.globalAlpha = 0.95; ctx.lineWidth = o.width * dpr * 1.9; ctx.stroke(bold)
    }
    const moving = () => { const o = opts.current; return !calm && !o.paused && o.time == null }
    const busy = () => Math.abs(ptr.a - ptr.to) > 0.002
    const frame = (ms: number) => {
      raf = 0
      const dt = last ? Math.min(0.1, (ms - last) / 1000) : 0
      last = ms
      if (moving()) clock += dt * opts.current.speed
      ptr.a += (ptr.to - ptr.a) * Math.min(1, dt * 4)
      // Thirty frames a second is plenty for a drift this slow.
      if (ms - drawn > 32) { drawn = ms; draw() }
      if (seen && (moving() || busy())) raf = requestAnimationFrame(frame)
      else { last = 0; draw() }
    }
    const go = () => {
      if (!seen) return
      if (moving() || busy()) { if (!raf) raf = requestAnimationFrame(frame) }
      else { cancelAnimationFrame(raf); raf = 0; draw() }
    }
    const onMove = (e: PointerEvent) => {
      if (calm || !opts.current.interactive) return
      const r = el.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top
      const inside = x >= 0 && y >= 0 && x <= r.width && y <= r.height
      ptr.to = inside ? 1 : 0
      if (inside) { ptr.x = x * dpr; ptr.y = y * dpr }
      go()
    }
    const ro = new ResizeObserver(() => {
      dpr = Math.min(2, devicePixelRatio || 1)
      cv.width = Math.max(1, Math.round(el.clientWidth * dpr)); cv.height = Math.max(1, Math.round(el.clientHeight * dpr))
      draw()
    })
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; go() })
    ro.observe(el); io.observe(el)
    addEventListener("pointermove", onMove, { passive: true })
    kick.current = go
    return () => { kick.current = undefined; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); removeEventListener("pointermove", onMove); cv.remove() }
  }, [])
  return (
    <div className={className} style={{ position: "relative", overflow: "hidden", background, ...style }}>
      <div ref={host} aria-hidden="true" style={{ position: "absolute", inset: 0 }} />
      {children !== undefined && <div style={{ position: "relative" }}>{children}</div>}
    </div>
  )
}
