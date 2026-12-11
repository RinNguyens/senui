// Magnetic: wraps any element so it leans toward the pointer when the pointer comes near, and springs back when it leaves.
// From SenUI (https://senui.app/components/magnetic/). MIT.
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react"

export type MagneticProps = {
  /** The element that gets pulled: a button, an icon, a link. */
  children?: ReactNode
  /** How far it follows the pointer, as a share of the distance. 0.35 goes a third of the way. */
  strength?: number
  /** How far outside its own edge, in px, the pull starts. */
  radius?: number
  /** Speed of the spring. 2 settles twice as fast. */
  speed?: number
  /** Turn the pull off. */
  disabled?: boolean
  className?: string
  style?: CSSProperties
}

export function Magnetic({ children, strength = 0.35, radius = 60, speed = 1, disabled = false, className, style }: MagneticProps) {
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const el = ref.current
    // Only a mouse or a pen can hover; on touch and with reduced motion nothing moves.
    if (!el || disabled || !matchMedia("(hover: hover) and (pointer: fine)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const c = [0, 0], t = [0, 0], v = [0, 0]
    let raf = 0, last = 0
    const tick = (now: number) => {
      const dt = Math.min(0.032, last ? (now - last) / 1000 : 0.016) * speed
      last = now
      let busy = false
      for (let i = 0; i < 2; i++) {
        v[i] += ((t[i] - c[i]) * 210 - v[i] * 19) * dt
        c[i] += v[i] * dt
        if (Math.abs(t[i] - c[i]) > 0.02 || Math.abs(v[i]) > 0.02) busy = true
        else { c[i] = t[i]; v[i] = 0 }
      }
      el.style.transform = c[0] || c[1] ? `translate3d(${c[0].toFixed(2)}px, ${c[1].toFixed(2)}px, 0)` : ""
      raf = busy ? requestAnimationFrame(tick) : 0
      if (!raf) last = 0
    }
    const aim = (x: number, y: number) => {
      if (x === t[0] && y === t[1]) return
      t[0] = x; t[1] = y
      if (!raf) raf = requestAnimationFrame(tick)
    }
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      // Measure from where it would stand without the pull.
      const dx = e.clientX - (r.left + r.width / 2 - c[0]), dy = e.clientY - (r.top + r.height / 2 - c[1])
      const ex = Math.max(0, Math.abs(dx) - r.width / 2), ey = Math.max(0, Math.abs(dy) - r.height / 2)
      const d = Math.hypot(ex, ey)
      if (d >= radius) return aim(0, 0)
      // Full pull over the element, easing to nothing at the edge of the field.
      const f = 1 - d / radius, k = f * f * (3 - 2 * f) * strength
      aim(dx * k, dy * k)
    }
    const away = () => aim(0, 0)
    addEventListener("pointermove", move, { passive: true })
    document.documentElement.addEventListener("pointerleave", away)
    addEventListener("blur", away)
    return () => {
      cancelAnimationFrame(raf)
      removeEventListener("pointermove", move)
      document.documentElement.removeEventListener("pointerleave", away)
      removeEventListener("blur", away)
      el.style.transform = ""
    }
  }, [strength, radius, speed, disabled])
  return <span ref={ref} className={className} style={{ display: "inline-block", willChange: "transform", ...style }}>{children}</span>
}
