// WaterPuppet: content rises out of water the way a water puppet (múa rối nước) does. It comes up from under the surface, bobs, and its reflection ripples below it.
// From SenUI (https://senui.app/components/water-puppet/), first published in vnlogos Studio. MIT.
import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react"

const css = `
.sen-puppet-ring { position: absolute; left: 50%; top: 0; width: 60%; aspect-ratio: 5 / 1; border: 1.5px solid currentColor; border-radius: 50%; opacity: 0; transform: translate(-50%, -50%) scale(.2); pointer-events: none; }
.sen-puppet[data-on] .sen-puppet-ring { animation: sen-puppet-ring 2.6s ease-out var(--d) infinite; }
@keyframes sen-puppet-ring { 0% { opacity: .5; transform: translate(-50%, -50%) scale(.2); } 100% { opacity: 0; transform: translate(-50%, -50%) scale(1.5); } }
@media (prefers-reduced-motion: reduce) { .sen-puppet .sen-puppet-ring { animation: none !important; } }
`

export type WaterPuppetProps = {
  /** What comes out of the water. It is drawn twice (the second time as the reflection), so keep it presentational. */
  children: ReactNode
  /** Seconds it takes to rise. */
  duration?: number
  /** How much of its height the reflection keeps, 0 to 1. */
  depth?: number
  /** How strongly the reflection ripples, in px. */
  ripple?: number
  /** Keep bobbing once it is up. */
  bob?: boolean
  /** Colour of the waterline and the rings. */
  water?: string
  /** Start when it scrolls into view (default) or straight away. */
  inView?: boolean
  className?: string
  style?: CSSProperties
}

export function WaterPuppet({ children, duration = 1.6, depth = 0.55, ripple = 10, bob = true, water = "currentColor", inView = true, className, style }: WaterPuppetProps) {
  const id = `sen-puppet-${useId().replace(/[^a-z0-9]/gi, "")}`
  const root = useRef<HTMLDivElement>(null)
  const body = useRef<HTMLDivElement>(null)
  const twin = useRef<HTMLDivElement>(null)
  const [h, setH] = useState(0)
  const [on, setOn] = useState(false)

  useEffect(() => {
    const el = body.current
    if (!el) return
    const ro = new ResizeObserver(() => setH(el.offsetHeight))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    const el = root.current
    if (!el || !inView) { setOn(true); return }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); io.disconnect() } }, { threshold: 0.3 })
    io.observe(el)
    return () => io.disconnect()
  }, [inView])

  useEffect(() => {
    if (!on || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const runs: Animation[] = []
    // The same move on both: the twin sits in a flipped box, so it mirrors by itself.
    for (const el of [body.current, twin.current]) {
      if (!el) continue
      runs.push(el.animate([{ transform: "translateY(104%)" }, { transform: "translateY(-3%)", offset: 0.8 }, { transform: "translateY(0)" }], { duration: duration * 1000, easing: "cubic-bezier(.2, .7, .2, 1)", fill: "backwards" }))
      if (bob) runs.push(el.animate([{ transform: "translateY(0)" }, { transform: "translateY(2.2%)" }], { duration: 1900, delay: duration * 1000, direction: "alternate", iterations: Infinity, easing: "ease-in-out" }))
    }
    return () => runs.forEach((a) => a.cancel())
  }, [on, duration, bob])

  const hidden = on ? undefined : "translateY(104%)"
  return (
    <div ref={root} className={`sen-puppet${className ? ` ${className}` : ""}`} data-on={on || undefined} style={{ display: "inline-block", ...style }}>
      <style href="sen-puppet" precedence="default">{css}</style>
      <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
        <filter id={id} x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.012 0.11" numOctaves="2" seed="4">
            <animate attributeName="baseFrequency" dur="7s" values="0.012 0.11;0.02 0.16;0.012 0.11" repeatCount="indefinite" />
          </feTurbulence>
          <feDisplacementMap in="SourceGraphic" scale={ripple} xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>
      <div style={{ overflow: "hidden" }}>
        <div ref={body} style={{ transform: hidden }}>{children}</div>
      </div>
      <div aria-hidden="true" style={{ position: "relative", height: h * depth }}>
        <div style={{ position: "absolute", left: "-12%", right: "-12%", top: 0, height: 1, background: water, opacity: 0.35 }} />
        {[0, 0.9, 1.8].map((d) => <span key={d} className="sen-puppet-ring" style={{ color: water, "--d": `${duration * 0.5 + d}s` } as CSSProperties} />)}
        <div style={{ height: "100%", overflow: "hidden", WebkitMaskImage: "linear-gradient(#000, transparent)", maskImage: "linear-gradient(#000, transparent)" }}>
          <div style={{ transform: "scaleY(-1)", opacity: 0.45, filter: ripple > 0 ? `url(#${id})` : undefined }}>
            <div ref={twin} style={{ transform: hidden }}>{children}</div>
          </div>
        </div>
      </div>
    </div>
  )
}
