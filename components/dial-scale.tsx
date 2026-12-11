// DialScale: the round dial scale of a wet market, used as a gauge. The needle swings to the value, overshoots and settles like the spring inside the real thing, and the pan dips with the weight.
// From SenUI (https://senui.app/components/dial-scale/), first published in vnlogos Studio. MIT.
import { useEffect, useRef, type CSSProperties } from "react"

const CX = 100, CY = 132
const at = (deg: number, r: number) => { const a = ((deg - 90) * Math.PI) / 180; return [CX + Math.cos(a) * r, CY + Math.sin(a) * r] as const }
const comma = (x: number, digits = 2) => String(+x.toFixed(digits)).replace(".", ",")

export type DialScaleProps = {
  /** What is on the pan. */
  value: number
  /** One full turn of the dial. */
  max?: number
  /** The unit printed on the face. */
  unit?: string
  /** Width in px. The scale is a little taller than it is wide. */
  size?: number
  /** Colour of the housing. */
  color?: string
  /** Colour of the dial face. */
  face?: string
  /** Colour of the needle. */
  needle?: string
  /** Print the value under the needle. */
  readout?: boolean
  /** What a screen reader says. Defaults to the value and the unit. */
  ariaLabel?: string
  className?: string
  style?: CSSProperties
}

export function DialScale({ value, max = 5, unit = "kg", size = 200, color = "#2f7f6d", face = "#fbf7ea", needle = "#d3271f", readout = true, ariaLabel, className, style }: DialScaleProps) {
  const svg = useRef<SVGSVGElement>(null)
  const hand = useRef<SVGGElement>(null)
  const pan = useRef<SVGGElement>(null)
  // Where the needle is now, in degrees. It is kept between values so a new weight swings on from the old one.
  const now = useRef(0)
  const target = Math.max(0, Math.min(1, value / max)) * 360

  useEffect(() => {
    const el = svg.current, h = hand.current, p = pan.current
    if (!el || !h || !p) return
    const set = (a: number) => { h.setAttribute("transform", `translate(${CX} ${CY}) rotate(${a.toFixed(2)})`); p.setAttribute("transform", `translate(0 ${((a / 360) * 5).toFixed(2)})`) }
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { now.current = target; set(target); return }
    let raf = 0, last = 0, vel = 0
    // A spring with too little damping: it passes the mark, comes back, and stops after a couple of swings.
    const step = (t: number) => {
      const dt = Math.min(0.032, (t - last) / 1000)
      last = t
      vel += ((target - now.current) * 90 - vel * 7) * dt
      now.current += vel * dt
      if (Math.abs(target - now.current) > 0.05 || Math.abs(vel) > 0.5) raf = requestAnimationFrame(step)
      else now.current = target
      set(now.current)
    }
    // It only swings while it is on screen, so the first swing is seen.
    const io = new IntersectionObserver(([e]) => { cancelAnimationFrame(raf); if (e.isIntersecting) { last = performance.now(); raf = requestAnimationFrame(step) } }, { threshold: 0.3 })
    io.observe(el)
    return () => { cancelAnimationFrame(raf); io.disconnect() }
  }, [target])

  // Ten small marks to each numbered one, as on a real dial.
  const parts = Number.isInteger(max) && max <= 10 ? max : 10
  const marks = Array.from({ length: parts * 10 }, (_, i) => i)
  return (
    <svg ref={svg} className={className} style={{ display: "block", ...style }} width={size} height={size * 1.17} viewBox="0 0 200 234" role="img" aria-label={ariaLabel ?? `${comma(value)} ${unit}`}>
      <g ref={pan}>
        <path d="M34 13h132l-13 13H47z" fill="#c9cdd2" stroke="#8d9299" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M30 12.5h140" stroke="#eef0f2" strokeWidth="3" strokeLinecap="round" />
        <rect x="91" y="26" width="18" height="18" fill="#9aa0a7" />
      </g>
      <rect x="38" y="206" width="124" height="24" rx="6" fill={`color-mix(in srgb, ${color} 72%, #000)`} />
      <circle cx={CX} cy={CY} r="94" fill={color} />
      <circle cx={CX} cy={CY} r="94" fill="none" stroke="#fff" strokeOpacity=".22" strokeWidth="2" strokeDasharray="150 500" strokeDashoffset="-330" strokeLinecap="round" />
      <circle cx={CX} cy={CY} r="80" fill={face} stroke="#c9c1ac" strokeWidth="3" />
      <g stroke="#1d1a16" strokeLinecap="butt">
        {marks.map((i) => {
          const big = i % 10 === 0, mid = i % 5 === 0
          const [x1, y1] = at((i / marks.length) * 360, 76), [x2, y2] = at((i / marks.length) * 360, big ? 64 : mid ? 68 : 71)
          return <line key={i} x1={x1.toFixed(2)} y1={y1.toFixed(2)} x2={x2.toFixed(2)} y2={y2.toFixed(2)} strokeWidth={big ? 2 : mid ? 1.3 : 0.8} />
        })}
      </g>
      <g fill="#1d1a16" fontFamily="system-ui, sans-serif" fontWeight="700" textAnchor="middle">
        {Array.from({ length: parts }, (_, i) => {
          const [x, y] = at((i / parts) * 360, 53)
          return <text key={i} x={x.toFixed(1)} y={(y + 5).toFixed(1)} fontSize={parts > 6 ? 13 : 15}>{comma((i * max) / parts, 1)}</text>
        })}
        <text x={CX} y={CY - 20} fontSize="11" fontWeight="600" opacity=".7">{unit}</text>
        {readout && <text x={CX} y={CY + 33} fontSize="13" style={{ fontVariantNumeric: "tabular-nums" }}>{comma(value)} {unit}</text>}
      </g>
      <g ref={hand} transform={`translate(${CX} ${CY}) rotate(0)`}>
        <path d="M-2.4 16L0-72 2.4 16z" fill={needle} />
      </g>
      <circle cx={CX} cy={CY} r="7" fill="#2a2622" />
      <circle cx={CX} cy={CY} r="2.4" fill="#c9c1ac" />
    </svg>
  )
}
