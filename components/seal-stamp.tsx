// SealStamp: whatever is inside comes down like a rubber stamp. It lands hard, overshoots, settles at a tilt, the ink spreads in a ring and prints unevenly, as a real seal does.
// From SenUI (https://senui.app/components/seal-stamp/), first published in vnlogos Studio. MIT.
import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react"

const css = `
.sen-stamp { position: relative; display: inline-block; transform: rotate(var(--sen-tilt)); opacity: 0; }
.sen-stamp[data-on] { opacity: 1; animation: sen-stamp-down .5s cubic-bezier(.2, .9, .3, 1.25) both; }
.sen-stamp[data-on]::after { content: ""; position: absolute; inset: 4%; border-radius: var(--sen-round); border: 2px solid var(--sen-ink); pointer-events: none; animation: sen-stamp-ink .7s ease-out .18s both; }
@keyframes sen-stamp-down {
  0% { opacity: 0; transform: translateY(-46px) scale(1.7) rotate(calc(var(--sen-tilt) - 10deg)); }
  55% { opacity: 1; transform: translateY(0) scale(.94) rotate(calc(var(--sen-tilt) - 1deg)); }
  100% { transform: scale(1) rotate(var(--sen-tilt)); }
}
@keyframes sen-stamp-ink { from { opacity: .7; transform: scale(.92); } to { opacity: 0; transform: scale(1.3); } }
@media (prefers-reduced-motion: reduce) { .sen-stamp, .sen-stamp[data-on] { opacity: 1; animation: none; } .sen-stamp[data-on]::after { display: none; } }
`

export type SealStampProps = {
  /** The seal: an <img>, an <svg>, text in a ring, anything. */
  children: ReactNode
  /** Degrees it rests at. Nobody stamps perfectly straight. */
  tilt?: number
  /** 0 prints solid; towards 1 the ink misses more of the paper. */
  wear?: number
  /** Colour of the ring of ink that spreads on landing. */
  ink?: string
  /** Radius of that ring: "50%" for a round seal, "8px" for a square one. */
  round?: string
  /** Print with multiply, so the paper shows through like real ink. */
  multiply?: boolean
  /** Start when it scrolls into view (default) or straight away. */
  inView?: boolean
  className?: string
  style?: CSSProperties
}

export function SealStamp({ children, tilt = -6, wear = 0.35, ink = "rgb(170 40 28 / .55)", round = "50%", multiply = true, inView = true, className, style }: SealStampProps) {
  const id = `sen-stamp-${useId().replace(/[^a-z0-9]/gi, "")}`
  const ref = useRef<HTMLSpanElement>(null)
  const [on, setOn] = useState(false)
  // No two prints wear the same way.
  const [seed, setSeed] = useState(1)
  useEffect(() => {
    setSeed(1 + Math.floor(Math.random() * 900))
    const el = ref.current
    if (!el || !inView) { setOn(true); return }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); io.disconnect() } }, { threshold: 0.4 })
    io.observe(el)
    return () => io.disconnect()
  }, [inView])
  return (
    <span ref={ref} className={`sen-stamp${className ? ` ${className}` : ""}`} data-on={on || undefined}
      style={{ "--sen-tilt": `${tilt}deg`, "--sen-ink": ink, "--sen-round": round, ...style } as CSSProperties}>
      <style href="sen-stamp" precedence="default">{css}</style>
      {wear > 0 && (
        <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
          <filter id={id} x="0" y="0" width="100%" height="100%">
            {/* Coarse noise for the patches a tired stamp misses, fine noise for the grain of the paper. */}
            <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed={seed} result="patch" />
            <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="1" seed={seed + 7} result="grain" />
            <feComposite in="patch" in2="grain" operator="arithmetic" k1="0" k2="0.7" k3="0.3" k4="0" />
            <feColorMatrix type="matrix" values={`0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 ${-9} ${9 * (1 - wear * 0.62)}`} />
            <feComposite in="SourceGraphic" operator="in" />
          </filter>
        </svg>
      )}
      <span style={{ display: "block", filter: wear > 0 ? `url(#${id})` : undefined, mixBlendMode: multiply ? "multiply" : undefined }}>{children}</span>
    </span>
  )
}
