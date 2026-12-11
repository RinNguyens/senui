// Throttle: a motorbike throttle. Drag the grip down to twist it and the rev needle climbs; let go and the grip springs back while the needle falls to idle.
// From SenUI (https://senui.app/components/throttle/), first published in vnlogos Studio. MIT.
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react"

const css = `
.sen-vanga-grip { position: relative; display: flex; align-items: center; cursor: grab; touch-action: none; user-select: none; -webkit-user-select: none; -webkit-tap-highlight-color: transparent; border-radius: 6px; }
.sen-vanga-grip:active { cursor: grabbing; }
.sen-vanga-grip:focus-visible { outline: 2px solid currentColor; outline-offset: 4px; }
.sen-vanga-needle { transform-box: view-box; transform-origin: 60px 62px; }
.sen-vanga-twist { transition: background-position .28s cubic-bezier(.3, 1.4, .5, 1), transform .28s cubic-bezier(.3, 1.4, .5, 1); }
.sen-vanga-grip[data-held] .sen-vanga-twist { transition: none; }
@media (prefers-reduced-motion: reduce) { .sen-vanga-twist { transition: none; } }
`

// A point on the dial: t runs 0 to 1 from the left end of the half circle, over the top, to the right end.
const dial = (t: number, r: number): [number, number] => [+(60 + r * Math.cos(Math.PI * (1 + t))).toFixed(1), +(62 + r * Math.sin(Math.PI * (1 + t))).toFixed(1)]
const IDLE = 0.12

/** Where the needle settles for a given twist of the grip (0 to 1): idle with the grip closed, the red line wide open. */
export const revFor = (throttle: number) => IDLE + (1 - IDLE) * Math.min(1, Math.max(0, throttle))

export type ThrottleProps = {
  /** Called with how far the grip is twisted, 0 to 1, every time it changes. */
  onChange?: (throttle: number) => void
  /** Width in px. */
  width?: number
  /** How many px of drag open the throttle fully. */
  travel?: number
  /** Colour of the dial. Defaults to the text colour. */
  color?: string
  /** Colour of the rubber grip. */
  grip?: string
  /** Colour of the needle and the red zone. */
  accent?: string
  /** What a screen reader calls the grip. */
  ariaLabel?: string
  className?: string
  style?: CSSProperties
}

export function Throttle({ onChange, width = 180, travel = 64, color = "currentColor", grip = "#1d1b19", accent = "#d2332a", ariaLabel = "Tay ga", className, style }: ThrottleProps) {
  const [throttle, setThrottle] = useState(0)
  const [held, setHeld] = useState(false)
  const needle = useRef<SVGGElement>(null)
  const sim = useRef({ goal: IDLE, rev: IDLE, raf: 0, last: 0, y0: 0 })

  // The engine lags the hand: revs climb quickly, fall more slowly, and the needle trembles while the grip is open.
  const frame = (now: number) => {
    const s = sim.current
    const dt = Math.min(0.05, (now - s.last) / 1000)
    s.last = now
    s.rev += (s.goal - s.rev) * (1 - Math.exp(-dt * (s.goal > s.rev ? 5.5 : 2.4)))
    const open = s.goal > IDLE
    if (needle.current) needle.current.style.transform = `rotate(${((s.rev + (open ? Math.sin(now / 34) * 0.012 * s.rev : 0)) * 180).toFixed(2)}deg)`
    s.raf = open || Math.abs(s.goal - s.rev) > 0.002 ? requestAnimationFrame(frame) : 0
  }
  const set = (t: number) => {
    const next = Math.min(1, Math.max(0, t))
    if (next === throttle) return
    setThrottle(next)
    onChange?.(next)
    const s = sim.current
    s.goal = revFor(next)
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      s.rev = s.goal
      if (needle.current) needle.current.style.transform = `rotate(${(s.rev * 180).toFixed(2)}deg)`
    } else if (!s.raf) { s.last = performance.now(); s.raf = requestAnimationFrame(frame) }
  }
  useEffect(() => { const s = sim.current; return () => cancelAnimationFrame(s.raf) }, [])

  const down = (e: PointerEvent<HTMLDivElement>) => { e.currentTarget.setPointerCapture(e.pointerId); sim.current.y0 = e.clientY; setHeld(true) }
  const move = (e: PointerEvent<HTMLDivElement>) => { if (held) set((e.clientY - sim.current.y0) / travel) }
  const up = () => { setHeld(false); set(0) }
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    const d = e.key === "ArrowUp" || e.key === "ArrowRight" ? 1 : e.key === "ArrowDown" || e.key === "ArrowLeft" ? -1 : 0
    if (!d) return
    e.preventDefault()
    set(throttle + d * 0.2)
  }

  const h = Math.round(width * 0.2)
  const chrome = "linear-gradient(180deg, #f4f4f2, #b9b9b6 38%, #6d6d6a 80%, #8a8a87)"
  const round = "linear-gradient(180deg, rgb(255 255 255 / .26), rgb(255 255 255 / .04) 34%, rgb(0 0 0 / .5))"
  return (
    <div className={className} style={{ display: "inline-grid", justifyItems: "center", gap: Math.round(width * 0.06), width, color, ...style }}>
      <style href="sen-vanga" precedence="default">{css}</style>
      <svg aria-hidden="true" width={width * 0.86} viewBox="0 0 120 70" fill="none" style={{ display: "block", overflow: "visible" }}>
        <path d={`M${dial(0, 50).join(" ")}A50 50 0 0 1 ${dial(1, 50).join(" ")}`} stroke="currentColor" strokeOpacity=".35" strokeWidth="1.4" />
        <path d={`M${dial(0.8, 48.5).join(" ")}A48.5 48.5 0 0 1 ${dial(1, 48.5).join(" ")}`} stroke={accent} strokeWidth="4" />
        {Array.from({ length: 21 }, (_, i) => {
          const a = dial(i / 20, 50), b = dial(i / 20, i % 2 ? 46 : 42.5)
          return <path key={i} d={`M${a.join(" ")}L${b.join(" ")}`} stroke="currentColor" strokeWidth={i % 2 ? 0.9 : 1.8} strokeLinecap="round" />
        })}
        {[0, 2, 4, 6, 8, 10].map((n) => {
          const [x, y] = dial(n / 10, 34)
          return <text key={n} x={x} y={y + 3} textAnchor="middle" fontSize="8.5" fontWeight="700" fontFamily="system-ui, sans-serif" fill={n >= 8 ? accent : "currentColor"}>{n}</text>
        })}
        <text x="60" y="48" textAnchor="middle" fontSize="5" letterSpacing=".4" fontFamily="system-ui, sans-serif" fill="currentColor" opacity=".6">×1000 v/ph</text>
        <g ref={needle} className="sen-vanga-needle" style={{ transform: `rotate(${IDLE * 180}deg)` }}>
          <path d="M66 60.4 15 62l51 1.6z" fill={accent} />
        </g>
        <circle cx="60" cy="62" r="5.2" fill="currentColor" />
        <circle cx="60" cy="62" r="1.8" fill={accent} />
      </svg>
      {/* The right-hand grip: bar, switch housing, rubber, bar end. Rubber slides down the face as the grip turns. */}
      <div className="sen-vanga-grip" role="slider" tabIndex={0} aria-label={ariaLabel} aria-orientation="vertical" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(throttle * 100)}
        data-held={held || undefined} style={{ width, height: h * 1.3 }}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={key} onKeyUp={() => set(0)} onBlur={() => set(0)}>
        <span style={{ width: "13%", height: h * 0.5, background: chrome }} />
        <span style={{ width: "9%", height: h * 1.3, borderRadius: 4, background: `${round}, color-mix(in srgb, ${grip} 82%, #fff)` }} />
        <span style={{ position: "relative", width: "68%", height: h, overflow: "hidden", borderRadius: "2px 5px 5px 2px", background: grip }}>
          <span className="sen-vanga-twist" style={{ position: "absolute", inset: 0, backgroundImage: "radial-gradient(circle, rgb(255 255 255 / .2) 1px, transparent 1.7px)", backgroundSize: "7px 7px", backgroundPosition: `0 ${(throttle * 21).toFixed(1)}px` }} />
          <span className="sen-vanga-twist" style={{ position: "absolute", left: "12%", width: "30%", top: 0, height: 3, borderRadius: 2, background: "#e9e4d8", opacity: 0.85, transform: `translateY(${(h * (0.18 + throttle * 0.6)).toFixed(1)}px)` }} />
          <span style={{ position: "absolute", inset: 0, background: round }} />
        </span>
        <span style={{ width: "10%", height: h * 0.84, borderRadius: "2px 7px 7px 2px", background: chrome }} />
      </div>
    </div>
  )
}
