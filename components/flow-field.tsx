// Flow Field: hundreds of thin streamlines follow a slowly turning current, with pulses of light running along them and a whirl that follows the pointer.
// From SenUI (https://senui.app/components/flow-field/). MIT.
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react"

export type FlowFieldProps = {
  /** Colours of the lines, one picked per line. */
  colors?: string[]
  /** Colour of the ground behind them. */
  background?: string
  /** How many lines, 0.2 (sparse) to 2 (dense). */
  density?: number
  /** How long each line runs, 0.3 to 2. */
  length?: number
  /** How tightly the current curls. 2 curls twice as much. */
  curl?: number
  /** Line width in pixels. */
  width?: number
  /** The current whirls around the pointer. */
  interactive?: boolean
  /** Multiplies the speed of the pulses and the drift. 2 is twice as fast. */
  speed?: number
  /** Stops the motion at the current frame. */
  paused?: boolean
  /** A different seed starts the lines in other places. */
  seed?: number
  /** Draw exactly this moment, in seconds, and do not animate. For recording video. */
  time?: number
  /** Seconds in one cycle of the motion. A recording this long loops with no seam. */
  loop?: number
  /** Content shown in front of the lines. */
  children?: ReactNode
  className?: string
  style?: CSSProperties
}

function rng(seed: number) {
  let s = seed * 2654435761 >>> 0
  return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}

/** Seeded gradient noise, about -0.7 to 0.7. */
function makeNoise(seed: number) {
  const rnd = rng(seed + 7), a = new Uint8Array(256), p = new Uint8Array(512)
  for (let i = 0; i < 256; i++) a[i] = i
  for (let i = 255; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t }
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

const PHASES = 6

export function FlowField({ colors = ["#7aa2ff", "#c084fc", "#f0abfc"], background = "#0b0c14", density = 1, length = 1, curl = 1, width = 1, interactive = true, speed = 1, paused = false, seed = 1, time, loop = 12, children, className, style }: FlowFieldProps) {
  const host = useRef<HTMLDivElement>(null)
  const now = { colors, background, density, length, curl, width, interactive, speed, paused, seed, time, loop }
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
    let noise = makeNoise(opts.current.seed), seedK = -1, densK = 0
    let starts = new Float32Array(0), count = 0
    let raf = 0, last = 0, drawn = 0, clock = 0, seen = false, dpr = 1
    const ptr = { x: 0, y: 0, a: 0, to: 0 }

    /** Where the lines start, in 0..1 of the box, with a colour and a pulse phase each. */
    const place = (o: typeof opts.current) => {
      const area = (cv.width / dpr) * (cv.height / dpr)
      count = Math.min(2400, Math.round((area / 1400) * Math.max(0.2, Math.min(2, o.density))))
      const r = rng(o.seed)
      starts = new Float32Array(count * 4)
      for (let i = 0; i < count; i++) { starts[i * 4] = r() * 1.1 - 0.05; starts[i * 4 + 1] = r() * 1.1 - 0.05; starts[i * 4 + 2] = r(); starts[i * 4 + 3] = r() }
      seedK = o.seed; densK = o.density
    }
    const draw = () => {
      const o = opts.current, W = cv.width, H = cv.height
      if (o.seed !== seedK) { noise = makeNoise(o.seed); place(o) }
      const t = ((((o.time ?? clock) / Math.max(1, o.loop)) % 1) + 1) % 1, T = t * 6.2831853
      const k = 0.0021 / dpr, cx = Math.cos(T) * 0.5, sy = Math.sin(T) * 0.5, turn = 3.2 * o.curl
      const stepLen = 4 * dpr, steps = Math.round(34 * Math.max(0.3, Math.min(2, o.length)))
      const r2 = (180 * dpr) ** 2, pa = ptr.a
      const pal = o.colors.length ? o.colors.slice(0, 6) : ["#fff"]
      // One faint path per colour, and one bright dashed path per colour and pulse phase.
      const faint = pal.map(() => new Path2D()), bright = pal.map(() => { const l: Path2D[] = []; for (let p = 0; p < PHASES; p++) l.push(new Path2D()); return l })
      for (let n = 0; n < count; n++) {
        let x = starts[n * 4] * W, y = starts[n * 4 + 1] * H
        const ci = Math.floor(starts[n * 4 + 2] * pal.length), ph = Math.floor(starts[n * 4 + 3] * PHASES)
        const fp = faint[ci], bp = bright[ci][ph]
        fp.moveTo(x, y); bp.moveTo(x, y)
        for (let s = 0; s < steps; s++) {
          let a = (noise(x * k + cx, y * k + sy) + 0.5 * noise(x * k * 2.3 - sy + 9, y * k * 2.3 + cx)) * turn
          if (pa > 0.001) { const dx = x - ptr.x, dy = y - ptr.y; const d = Math.atan2(dy, dx) + 1.5708 - a; a += pa * 1.6 * Math.exp(-(dx * dx + dy * dy) / r2) * (d - 6.2831853 * Math.round(d / 6.2831853)) }
          x += Math.cos(a) * stepLen; y += Math.sin(a) * stepLen
          fp.lineTo(x, y); bp.lineTo(x, y)
        }
      }
      ctx.globalAlpha = 1
      ctx.fillStyle = o.background
      ctx.fillRect(0, 0, W, H)
      ctx.lineCap = "round"; ctx.lineJoin = "round"
      ctx.lineWidth = o.width * dpr
      const pulse = 26 * dpr, period = steps * stepLen * 0.9
      pal.forEach((c, i) => {
        ctx.strokeStyle = c
        ctx.setLineDash([]); ctx.globalAlpha = 0.22; ctx.stroke(faint[i])
        ctx.setLineDash([pulse, period - pulse]); ctx.globalAlpha = 0.9
        for (let p = 0; p < PHASES; p++) { ctx.lineDashOffset = -(t * 3 + p / PHASES) * period; ctx.stroke(bright[i][p]) }
      })
      ctx.setLineDash([])
    }
    const moving = () => { const o = opts.current; return !calm && !o.paused && o.time == null }
    const busy = () => Math.abs(ptr.a - ptr.to) > 0.002
    const frame = (ms: number) => {
      raf = 0
      const dt = last ? Math.min(0.1, (ms - last) / 1000) : 0
      last = ms
      if (moving()) clock += dt * opts.current.speed
      ptr.a += (ptr.to - ptr.a) * Math.min(1, dt * 3)
      if (ms - drawn > 24) { drawn = ms; draw() }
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
      place(opts.current)
      draw()
    })
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; go() })
    ro.observe(el); io.observe(el)
    addEventListener("pointermove", onMove, { passive: true })
    kick.current = () => { if (opts.current.density !== densK) place(opts.current); go() }
    return () => { kick.current = undefined; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); removeEventListener("pointermove", onMove); cv.remove() }
  }, [])
  return (
    <div className={className} style={{ position: "relative", overflow: "hidden", background, ...style }}>
      <div ref={host} aria-hidden="true" style={{ position: "absolute", inset: 0 }} />
      {children !== undefined && <div style={{ position: "relative" }}>{children}</div>}
    </div>
  )
}
