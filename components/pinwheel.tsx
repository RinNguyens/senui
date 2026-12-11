// Pinwheel: a paper pinwheel on a stick. It turns in a light breeze, spins up with how fast the pointer sweeps across it, and coasts back down.
// From SenUI (https://senui.app/components/pinwheel/), first published in vnlogos Studio. MIT.
import { useEffect, useRef, type CSSProperties } from "react"

export type PinwheelProps = {
  /** Width in px. With the stick it is about one and a third times as tall. */
  size?: number
  /** One colour per blade, taken in turn. */
  colors?: string[]
  /** The breeze: turns per second it settles at when nobody touches it. Negative turns it the other way. */
  speed?: number
  /** How quickly it coasts down after a push. Higher stops sooner. */
  drag?: number
  /** Draw the bamboo stick. */
  stick?: boolean
  /** Colour of the stick. */
  wood?: string
  className?: string
  style?: CSSProperties
}

const PAPER = ["#e2432f", "#f2b632", "#2f9e6e", "#2b7fc4"]

export function Pinwheel({ size = 160, colors = PAPER, speed = 0.12, drag = 0.7, stick = true, wood = "#b98a4a", className, style }: PinwheelProps) {
  const root = useRef<SVGSVGElement>(null)
  const wheel = useRef<SVGGElement>(null)
  useEffect(() => {
    const el = root.current, g = wheel.current
    if (!el || !g || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const rest = speed * 360
    let w = rest, angle = 0, last = 0, raf = 0, seen = true
    let px = 0, py = 0, inside = false
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - (last || now)) / 1000)
      last = now
      // Ease back to the breeze: a real pinwheel loses a push quickly at first, then lingers.
      w += (rest - w) * (1 - Math.exp(-dt * drag))
      angle = (angle + w * dt) % 360
      g.setAttribute("transform", `rotate(${angle.toFixed(2)})`)
      if (seen) raf = requestAnimationFrame(frame)
    }
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect(), R = r.width / 2
      const x = e.clientX - r.left - R, y = e.clientY - r.top - R
      // Only the part of the movement that goes round the pin turns the wheel (r × v).
      if (inside) w = Math.max(-1800, Math.min(1800, w + ((x * (y - py) - y * (x - px)) / (R * R)) * 420))
      px = x; py = y; inside = true
    }
    const leave = () => { inside = false }
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; cancelAnimationFrame(raf); last = 0; if (seen) raf = requestAnimationFrame(frame) })
    io.observe(el)
    el.addEventListener("pointermove", move); el.addEventListener("pointerleave", leave)
    return () => { cancelAnimationFrame(raf); io.disconnect(); el.removeEventListener("pointermove", move); el.removeEventListener("pointerleave", leave) }
  }, [speed, drag])

  const tall = stick ? 266 : 200
  return (
    <svg ref={root} aria-hidden="true" className={className} viewBox={`-100 -100 200 ${tall}`} width={size} height={(size * tall) / 200} style={{ display: "block", overflow: "visible", ...style }}>
      {stick && <rect x={-3.5} y={-4} width={7} height={168} rx={3} fill={wood} />}
      {stick && <rect x={-3.5} y={-4} width={2.2} height={168} rx={1} fill="rgb(255 255 255 / .22)" />}
      <g ref={wheel} transform="rotate(12)" strokeLinejoin="round">
        {[0, 1, 2, 3].map((k) => {
          const c = colors[k % colors.length]
          return (
            <g key={k} transform={`rotate(${k * 90})`}>
              {/* The half of each quarter that stays flat, and the corner folded over to the pin, showing the paler back of the paper. */}
              <path d="M0 0V-88L88-88Z" fill={c} />
              <path d="M0 0L88-88H50Z" fill="rgb(0 0 0 / .1)" />
              <path d="M0 0C-30-10-44-52 0-88Z" fill={`color-mix(in srgb, ${c} 58%, #fff)`} />
              <path d="M0 0C-30-10-44-52 0-88" fill="none" stroke="rgb(0 0 0 / .14)" strokeWidth="1" />
            </g>
          )
        })}
        <circle r="8" fill="#f4efe4" stroke="rgb(0 0 0 / .25)" strokeWidth="1" />
        <circle r="3" fill="#8a8479" />
      </g>
    </svg>
  )
}
