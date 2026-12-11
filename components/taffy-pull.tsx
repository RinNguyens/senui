// TaffyPull: pulled taffy (kẹo kéo). Drag whatever is inside and it stretches after the pointer like warm candy, thinner the further it goes, then snaps back with a wobble.
// From SenUI (https://senui.app/components/taffy-pull/), first published in vnlogos Studio. MIT.
import { useRef, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from "react"

/** How long the candy gets for a pull of d px: it gives easily at first, then resists, and never passes 1 + stretch. */
export const taffy = (d: number, stretch = 1.2, give = 140) => 1 + (stretch * d) / (d + give)

export type TaffyPullProps = {
  /** What gets pulled: a button, a word, a picture. */
  children: ReactNode
  /** The most it can lengthen, as a share of its own size. */
  stretch?: number
  /** Pixels of pull that bring it half way there. Lower is softer. */
  give?: number
  /** How many times it wobbles on the way back. */
  bounce?: number
  /** Turn the effect off. */
  disabled?: boolean
  /** Called when it is let go, with how far it was stretched (1 is not at all). */
  onRelease?: (stretched: number) => void
  className?: string
  style?: CSSProperties
}

const shape = (angle: number, s: number) => `rotate(${angle.toFixed(3)}rad) scale(${s.toFixed(3)}, ${(1 / Math.sqrt(s)).toFixed(3)}) rotate(${(-angle).toFixed(3)}rad)`

export function TaffyPull({ children, stretch = 1.2, give = 140, bounce = 3, disabled = false, onRelease, className, style }: TaffyPullProps) {
  const ref = useRef<HTMLSpanElement>(null)
  const pull = useRef<{ id: number; x: number; y: number; angle: number; s: number } | null>(null)

  const down = (e: ReactPointerEvent<HTMLSpanElement>) => {
    const el = ref.current
    if (!el || disabled || e.button > 0) return
    el.getAnimations().forEach((a) => a.cancel())
    const r = el.getBoundingClientRect()
    // The far side from where it was grabbed stays put, as if someone else held that end.
    const gx = (e.clientX - r.left) / r.width, gy = (e.clientY - r.top) / r.height
    el.style.transformOrigin = `${((1 - gx) * 100).toFixed(1)}% ${((1 - gy) * 100).toFixed(1)}%`
    el.style.cursor = "grabbing"
    el.setPointerCapture(e.pointerId)
    pull.current = { id: e.pointerId, x: e.clientX, y: e.clientY, angle: 0, s: 1 }
  }
  const move = (e: ReactPointerEvent<HTMLSpanElement>) => {
    const el = ref.current, p = pull.current
    if (!el || p?.id !== e.pointerId) return
    const dx = e.clientX - p.x, dy = e.clientY - p.y
    p.angle = Math.atan2(dy, dx); p.s = taffy(Math.hypot(dx, dy), stretch, give)
    el.style.transform = shape(p.angle, p.s)
  }
  const up = (e: ReactPointerEvent<HTMLSpanElement>) => {
    const el = ref.current, p = pull.current
    if (!el || p?.id !== e.pointerId) return
    pull.current = null
    el.style.transform = ""; el.style.cursor = ""
    onRelease?.(p.s)
    if (p.s < 1.01 || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    // A damped swing through the rest shape: it overshoots into a squash, then settles.
    const frames = Array.from({ length: 19 }, (_, i) => { const t = i / 18; return { transform: shape(p.angle, 1 + (p.s - 1) * Math.exp(-4.5 * t) * Math.cos(t * Math.PI * 2 * bounce) * (1 - t)) } })
    el.animate(frames, { duration: 300 + bounce * 170, easing: "linear" })
  }

  return (
    <span ref={ref} className={className} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
      style={{ display: "inline-block", cursor: disabled ? undefined : "grab", touchAction: disabled ? undefined : "none", userSelect: "none", WebkitUserSelect: "none", willChange: "transform", ...style }}>
      {children}
    </span>
  )
}
