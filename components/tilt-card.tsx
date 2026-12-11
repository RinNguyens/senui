// Tilt Card: a card that leans in 3D toward the pointer, with a glare that slides across it, and springs back flat when the pointer leaves.
// From SenUI (https://senui.app/components/tilt-card/). MIT.
import { useEffect, useRef, type CSSProperties, type PointerEvent, type ReactNode } from "react"

// The pose lives in three CSS variables (-1..1 across, -1..1 down, 0..1 hovered), so children can
// read them too, e.g. translate a badge by calc(var(--sen-tilt-x) * 8px) for a little parallax.
const css = `
.sen-tilt { --sen-tilt-x: 0; --sen-tilt-y: 0; --sen-tilt-h: 0; position: relative; transform-style: preserve-3d;
  transform: perspective(var(--sen-tilt-p)) rotateX(calc(var(--sen-tilt-y) * var(--sen-tilt-max) * -1)) rotateY(calc(var(--sen-tilt-x) * var(--sen-tilt-max))) scale(calc(1 + var(--sen-tilt-h) * var(--sen-tilt-lift))); }
.sen-tilt-glare { position: absolute; inset: 0; border-radius: inherit; pointer-events: none; z-index: 1;
  opacity: calc(var(--sen-tilt-h) * var(--sen-tilt-g)); background: radial-gradient(circle at calc(50% + var(--sen-tilt-x) * 55%) calc(50% + var(--sen-tilt-y) * 55%), rgba(255,255,255,.55), rgba(255,255,255,.12) 35%, rgba(255,255,255,0) 65%); }
@media (prefers-reduced-motion: reduce) { .sen-tilt { transform: none; } }
`

export type TiltCardProps = {
  /** What stands on the card. */
  children?: ReactNode
  /** Largest tilt, in degrees. */
  max?: number
  /** Strength of the glare, 0 to 1. 0 turns it off. */
  glare?: number
  /** How much the card grows while the pointer is on it. 0.03 is 3%. */
  lift?: number
  /** Distance of the eye from the card in px. Smaller is more dramatic. */
  perspective?: number
  /** Speed of the spring. 2 settles twice as fast. */
  speed?: number
  className?: string
  style?: CSSProperties
}

export function TiltCard({ children, max = 12, glare = 0.6, lift = 0.03, perspective = 900, speed = 1, className, style }: TiltCardProps) {
  const ref = useRef<HTMLDivElement>(null)
  // [x, y, hover]: where it is, where it is going, how fast.
  const s = useRef({ c: [0, 0, 0], t: [0, 0, 0], v: [0, 0, 0], raf: 0, last: 0 })
  const kick = () => {
    const m = s.current
    if (m.raf) return
    m.last = 0
    const tick = (now: number) => {
      const el = ref.current
      if (!el) { m.raf = 0; return }
      const dt = Math.min(0.032, m.last ? (now - m.last) / 1000 : 0.016) * speed
      m.last = now
      let busy = false
      for (let i = 0; i < 3; i++) {
        // A spring a little under critical damping: it overshoots once, softly, then rests.
        m.v[i] += ((m.t[i] - m.c[i]) * 170 - m.v[i] * 17) * dt
        m.c[i] += m.v[i] * dt
        if (Math.abs(m.t[i] - m.c[i]) > 0.0005 || Math.abs(m.v[i]) > 0.0005) busy = true
        else { m.c[i] = m.t[i]; m.v[i] = 0 }
      }
      el.style.setProperty("--sen-tilt-x", m.c[0].toFixed(4))
      el.style.setProperty("--sen-tilt-y", m.c[1].toFixed(4))
      el.style.setProperty("--sen-tilt-h", m.c[2].toFixed(4))
      m.raf = busy ? requestAnimationFrame(tick) : 0
    }
    m.raf = requestAnimationFrame(tick)
  }
  useEffect(() => () => { cancelAnimationFrame(s.current.raf); s.current.raf = 0 }, [])
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const el = e.currentTarget, r = el.getBoundingClientRect()
    // The centre of a rotated box stays put, and offsetWidth is the size before the tilt.
    const x = (e.clientX - r.left - r.width / 2) / (el.offsetWidth / 2), y = (e.clientY - r.top - r.height / 2) / (el.offsetHeight / 2)
    s.current.t = [Math.max(-1, Math.min(1, x)), Math.max(-1, Math.min(1, y)), 1]
    kick()
  }
  const leave = () => { s.current.t = [0, 0, 0]; kick() }
  return (
    <div ref={ref} className={`sen-tilt${className ? " " + className : ""}`} onPointerMove={move} onPointerLeave={leave} onPointerCancel={leave}
      style={{ "--sen-tilt-max": `${max}deg`, "--sen-tilt-p": `${perspective}px`, "--sen-tilt-lift": lift, "--sen-tilt-g": glare, ...style } as CSSProperties}>
      <style href="sen-tilt-card" precedence="default">{css}</style>
      {children}
      {glare > 0 && <div className="sen-tilt-glare" aria-hidden="true" />}
    </div>
  )
}
