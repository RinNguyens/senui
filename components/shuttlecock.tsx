// Shuttlecock: keeping a shuttlecock (quả cầu) in the air. Click to kick it back up and it counts the streak; left alone it bounces on the spot, which makes it a loader.
// From SenUI (https://senui.app/components/shuttlecock/), first published in vnlogos Studio. MIT.
import { useEffect, useRef, useState, type CSSProperties } from "react"

export type ShuttlecockProps = {
  /** Width in px. */
  width?: number
  /** Height in px: the room the shuttlecock has to fly. */
  height?: number
  /** Colour of the dyed feathers. */
  color?: string
  /** How fast everything happens. 1 is a lazy afternoon. */
  speed?: number
  /** Shown while nobody is kicking. Also what a screen reader says. */
  label?: string
  /** Called with the streak after every kick, and with 0 when the shuttlecock lands. */
  onStreak?: (streak: number) => void
  className?: string
  style?: CSSProperties
}

export function Shuttlecock({ width = 130, height = 200, color = "#e2457a", speed = 1, label = "Bấm để đá cầu", onStreak, className, style }: ShuttlecockProps) {
  const [streak, setStreak] = useState(0)
  const bird = useRef<HTMLSpanElement>(null)
  const shade = useRef<HTMLSpanElement>(null)
  const kick = useRef<() => void>(null)
  const told = useRef(onStreak)
  useEffect(() => { told.current = onStreak })
  const s = Math.max(0.5, Math.min(width / 130, height / 200))
  const bw = 36 * s, bh = 60 * s

  useEffect(() => {
    const el = bird.current, sh = shade.current
    if (!el || !sh) return
    let n = 0
    const count = (to: number) => { n = to; setStreak(to); told.current?.(to) }
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { kick.current = () => count(n + 1); return () => { kick.current = null } }
    const room = Math.max(30, height - bh - 40 * s), g = 2400 * speed * speed * (height / 200)
    const launch = (apex: number) => Math.sqrt(2 * g * apex)
    // y is the height above the ground; v0 is the speed it left the foot with, which times the somersault.
    let y = 0, vy = launch(room * 0.45), v0 = vy, x = 0, tx = 0, turn = 1, last = 0, raf = 0, seen = true
    kick.current = () => {
      count(n + 1)
      vy = launch(room * (0.78 + Math.random() * 0.22)); v0 = vy
      tx = (Math.random() - 0.5) * (width - bw) * 0.7; turn = -turn
    }
    const frame = (now: number) => {
      const dt = Math.min(0.034, (now - (last || now)) / 1000)
      last = now
      vy -= g * dt; y += vy * dt
      x += (tx - x) * Math.min(1, dt * 3)
      if (y <= 0) {
        // Nobody kicked: the streak is over and it goes back to bouncing on the spot.
        if (n > 0) count(0)
        y = 0; vy = launch(room * 0.45); v0 = vy; tx = 0
      }
      const spin = vy > 0 ? 360 * (1 - vy / v0) ** 1.4 * turn : (tx - x) * 0.25
      el.style.transform = `translate(${x.toFixed(1)}px, ${(-y).toFixed(1)}px) rotate(${spin.toFixed(1)}deg)`
      const k = Math.min(1, y / room)
      sh.style.transform = `translateX(${x.toFixed(1)}px) scale(${(1 - k * 0.55).toFixed(3)})`
      sh.style.opacity = (0.34 - k * 0.24).toFixed(3)
      if (seen) raf = requestAnimationFrame(frame)
    }
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; cancelAnimationFrame(raf); last = 0; if (seen) raf = requestAnimationFrame(frame) })
    io.observe(el)
    return () => { cancelAnimationFrame(raf); io.disconnect(); kick.current = null }
  }, [width, height, speed, bh, bw, s])

  const feather = "M18 43C11 31 11.5 13 18 2C24.5 13 25 31 18 43Z"
  return (
    <button type="button" className={className} onClick={() => kick.current?.()} aria-label={streak ? `${label}: ${streak}` : label}
      style={{ position: "relative", display: "block", width, height, padding: 0, border: 0, background: "none", color: "inherit", font: "inherit", cursor: "pointer", overflow: "hidden", touchAction: "manipulation", ...style }}>
      <span aria-hidden="true" style={{ position: "absolute", left: 0, right: 0, top: 6 * s, textAlign: "center", fontSize: streak ? 26 * s : Math.max(10, 11 * s), fontWeight: streak ? 800 : 500, lineHeight: `${28 * s}px`, opacity: streak ? 1 : 0.6, fontVariantNumeric: "tabular-nums" }}>{streak || label}</span>
      <span aria-hidden="true" style={{ position: "absolute", left: "18%", right: "18%", bottom: 7 * s, height: 1, background: "currentColor", opacity: 0.25 }} />
      <span ref={shade} aria-hidden="true" style={{ position: "absolute", left: "50%", bottom: 4 * s, width: bw, height: 7 * s, marginLeft: -bw / 2, borderRadius: "50%", background: "currentColor", opacity: 0.34 }} />
      <span ref={bird} aria-hidden="true" style={{ position: "absolute", left: "50%", bottom: 8 * s, width: bw, height: bh, marginLeft: -bw / 2, transformOrigin: "50% 82%", willChange: "transform" }}>
        <svg viewBox="0 0 36 60" width={bw} height={bh} style={{ display: "block", overflow: "visible" }}>
          {/* Four feathers tied into the stack of rubber discs. Two are dyed, two left white. */}
          {[-27, -9, 9, 27].map((a, i) => (
            <g key={a} transform={`rotate(${a} 18 46)`}>
              <path d={feather} fill={i % 2 ? "#f6f1e6" : color} />
              <path d="M18 43V5" stroke="rgb(0 0 0 / .28)" strokeWidth=".8" />
            </g>
          ))}
          <rect x="8" y="42" width="20" height="5" rx="2.5" fill="#e8b23a" />
          <rect x="4" y="46.5" width="28" height="6" rx="3" fill="#26221f" />
          <rect x="6.5" y="52" width="23" height="5.5" rx="2.7" fill="#c0392b" />
          <rect x="6" y="48" width="24" height="1.2" rx=".6" fill="rgb(255 255 255 / .28)" />
        </svg>
      </span>
    </button>
  )
}
