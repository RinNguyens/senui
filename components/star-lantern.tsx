// StarLantern: the five-point star lantern of Mid-Autumn. A bamboo star with coloured cellophane panels inside a tinsel ring hangs on a string, twists slowly one way and back, and its tassels swing after it.
// From SenUI (https://senui.app/components/star-lantern/), first published in vnlogos Studio. MIT.
import { useEffect, useId, useRef, type CSSProperties } from "react"

const R = 40, HANG = -72
const at = (deg: number, r: number) => [Math.cos((deg * Math.PI) / 180) * r, Math.sin((deg * Math.PI) / 180) * r]
const p = (xy: number[]) => `${xy[0].toFixed(1)} ${xy[1].toFixed(1)}`
// The five tips, and the five inner corners where the bamboo sticks cross.
const TIPS = [0, 1, 2, 3, 4].map((k) => at(-90 + k * 72, R)), INNER = [0, 1, 2, 3, 4].map((k) => at(-54 + k * 72, R * 0.382))
// Tassels hang from the bottom of the ring and from the two lower tips.
const TASSELS = [{ x: 0, y: R + 1, len: 30 }, { x: TIPS[2][0], y: TIPS[2][1], len: 22 }, { x: TIPS[3][0], y: TIPS[3][1], len: 22 }]

export type StarLanternProps = {
  /** Width in px. The lantern with its string and tassels is about one and a half times as tall. */
  size?: number
  /** The five cellophane colours, starting from the top point and going clockwise. */
  colors?: string[]
  /** Colour of the bamboo frame. */
  frame?: string
  /** Colour of the tinsel ring and of the tassels. */
  tinsel?: string
  /** How fast it twists. 0 hangs still. */
  speed?: number
  /** A candle glow in the middle. */
  lit?: boolean
  /** Say what it stands for (for example "Đang tải") and it is announced as an image. Without it the lantern is decoration. */
  label?: string
  className?: string
  style?: CSSProperties
}

export function StarLantern({ size = 140, colors = ["#e03131", "#f5c211", "#2f9e44", "#1c7ed6", "#e64980"], frame = "#ecd28f", tinsel = "#f2c94c", speed = 1, lit = true, label, className, style }: StarLanternProps) {
  const id = `sen-den-ong-sao-${useId().replace(/[^a-z0-9]/gi, "")}`
  const svg = useRef<SVGSVGElement>(null)
  useEffect(() => {
    const el = svg.current
    if (!el || speed <= 0 || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const sway = el.querySelector("[data-sway]"), turn = el.querySelector("[data-turn]"), glow = el.querySelector("[data-glow]")
    const tails = [...el.querySelectorAll("[data-tassel]")]
    // Each tassel is a small pendulum: it only knows how fast the point it hangs from is being pulled sideways.
    const state = TASSELS.map(() => ({ a: 0, v: 0, px: 0, pv: 0, fresh: true }))
    let raf = 0, last = 0, t = 0, seen = true
    const frameStep = (now: number) => {
      const dt = Math.min(0.04, (now - last) / 1000 || 0.016)
      last = now; t += dt * speed
      // A lantern on a string winds up one way, slows, and unwinds: never a full spin.
      const twist = Math.cos(1.15 * Math.sin(t * 0.9)), lean = 0.07 * Math.sin(t * 0.63 + 1)
      sway?.setAttribute("transform", `rotate(${((lean * 180) / Math.PI).toFixed(2)} 0 ${HANG})`)
      turn?.setAttribute("transform", `scale(${twist.toFixed(3)} 1)`)
      glow?.setAttribute("opacity", (0.75 + 0.15 * Math.sin(t * 9) * Math.sin(t * 5.3)).toFixed(2))
      TASSELS.forEach((k, i) => {
        const s = state[i], x = k.x * twist, dy = k.y - HANG
        const sx = x * Math.cos(lean) - dy * Math.sin(lean), sy = HANG + x * Math.sin(lean) + dy * Math.cos(lean)
        const vx = s.fresh ? 0 : (sx - s.px) / dt, ax = s.fresh ? 0 : (vx - s.pv) / dt
        s.px = sx; s.pv = vx; s.fresh = false
        s.v += (-(260 / k.len) * Math.sin(s.a) - 1.1 * s.v + ((5 * ax) / k.len) * Math.cos(s.a)) * dt
        s.a = Math.max(-1.2, Math.min(1.2, s.a + s.v * dt))
        tails[i].setAttribute("transform", `translate(${sx.toFixed(2)} ${sy.toFixed(2)}) rotate(${((s.a * 180) / Math.PI).toFixed(2)})`)
      })
      if (seen) raf = requestAnimationFrame(frameStep)
    }
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; cancelAnimationFrame(raf); if (seen) { last = performance.now(); raf = requestAnimationFrame(frameStep) } })
    io.observe(el)
    return () => { cancelAnimationFrame(raf); io.disconnect() }
  }, [speed])

  return (
    <svg ref={svg} className={className} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}
      width={size} height={(size * 172) / 120} viewBox="-60 -74 120 172" style={{ display: "block", overflow: "visible", ...style }}>
      <defs>
        <radialGradient id={id}><stop offset="0" stopColor="#fff3c4" stopOpacity=".95" /><stop offset=".45" stopColor="#ffc857" stopOpacity=".5" /><stop offset="1" stopColor="#ffb347" stopOpacity="0" /></radialGradient>
      </defs>
      <g data-sway="">
        <path d={`M0 ${HANG}V${-R}`} stroke={frame} strokeWidth={0.9} />
        <g data-turn="">
          {lit && <circle data-glow="" r={R * 1.25} fill={`url(#${id})`} opacity={0.8} />}
          {/* Tinsel is a wide stroke cut into fine dashes: each dash reads as one strand. */}
          <circle r={R + 0.5} fill="none" stroke={tinsel} strokeWidth={6} strokeDasharray="1.1 1.5" />
          <circle r={R + 0.5} fill="none" stroke="#fff" strokeOpacity={0.5} strokeWidth={3} strokeDasharray="0.6 4.6" />
          {TIPS.map((tip, k) => <path key={k} d={`M${p(tip)}L${p(INNER[k])}L${p(INNER[(k + 4) % 5])}Z`} fill={colors[k % colors.length]} fillOpacity={0.86} />)}
          <path d={`M${INNER.map(p).join("L")}Z`} fill={colors[1 % colors.length]} fillOpacity={lit ? 0.55 : 0.8} />
          {/* The frame is five sticks, each tied from one tip to the tip two along: a pentagram. */}
          <path d={TIPS.map((tip, k) => `M${p(tip)}L${p(TIPS[(k + 2) % 5])}`).join("")} fill="none" stroke={frame} strokeWidth={1.8} strokeLinecap="round" />
          <path d={TIPS.map((tip, k) => `M${p(tip)}L${p(TIPS[(k + 2) % 5])}`).join("")} fill="none" stroke="#fff" strokeOpacity={0.35} strokeWidth={0.5} />
        </g>
      </g>
      {TASSELS.map((k, i) => (
        <g key={i} data-tassel="" transform={`translate(${k.x.toFixed(2)} ${k.y.toFixed(2)})`}>
          <path d={`M0 0V${k.len - 10}`} stroke={tinsel} strokeWidth={0.9} />
          <circle cy={k.len - 11} r={2} fill={colors[i % colors.length]} />
          <path d={`M-2.2 ${k.len - 9}H2.2L3 ${k.len + 2}H-3Z`} fill={colors[i % colors.length]} />
          <path d={`M-1.5 ${k.len - 7}V${k.len + 2}M0 ${k.len - 7}V${k.len + 2}M1.5 ${k.len - 7}V${k.len + 2}`} stroke="#000" strokeOpacity={0.22} strokeWidth={0.4} />
        </g>
      ))}
    </svg>
  )
}
