// HeatHaze: noon heat. Whatever is inside wavers like the air over hot asphalt, still at the top and swimming towards the bottom, with the ripples rising.
// From SenUI (https://senui.app/components/heat-haze/), first published in vnlogos Studio. MIT.
import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react"

export type HeatHazeProps = {
  /** What shimmers. It stays sharp and readable for screen readers and search. */
  children: ReactNode
  /** How far the picture wavers at the bottom edge, in px. */
  strength?: number
  /** Where the shimmer begins, as a share of the height from the top. */
  from?: number
  /** How fast the hot air rises. 1 is a still noon. */
  speed?: number
  /** Height of one ripple in px. Bigger is lazier. */
  ripple?: number
  /** A faint glare over the lower part, as the road throws back the sun. Empty for none. */
  glare?: string
  className?: string
  style?: CSSProperties
}

export function HeatHaze({ children, strength = 6, from = 0.3, speed = 1, ripple = 16, glare = "rgb(255 220 160 / .16)", className, style }: HeatHazeProps) {
  const id = `sen-nang-${useId().replace(/[^a-z0-9]/gi, "")}`
  const box = useRef<HTMLDivElement>(null)
  const shift = useRef<SVGFEOffsetElement>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [still, setStill] = useState(false)
  useEffect(() => {
    const el = box.current
    if (!el) return
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { setStill(true); return }
    const ro = new ResizeObserver(() => setSize({ w: Math.ceil(el.offsetWidth), h: Math.ceil(el.offsetHeight) }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  // The noise is one tile that repeats exactly every `tile` px down the page, so sliding it up by
  // one tile looks the same as not moving at all: the loop never jumps.
  const tile = Math.max(24, Math.round(ripple * 6))
  useEffect(() => {
    const el = box.current
    if (!el || still || !size.w) return
    let raf = 0, seen = true, start = -1
    const loop = (now: number) => {
      if (start < 0) start = now
      shift.current?.setAttribute("dy", (-(((now - start) / 1000) * 26 * speed) % tile).toFixed(2))
      if (seen) raf = requestAnimationFrame(loop)
    }
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; cancelAnimationFrame(raf); if (seen) raf = requestAnimationFrame(loop) })
    io.observe(el)
    return () => { cancelAnimationFrame(raf); io.disconnect() }
  }, [still, size.w, speed, tile])
  const { w, h } = size, pad = Math.ceil(strength * 2) + 2, on = !still && w > 0 && h > 0 && strength > 0
  // Hot air: long flat ripples, much wider than they are tall.
  const fy = 1 / ripple, fx = fy / 7
  const mid = h * (from + (1 - from) * 0.45)
  return (
    <div ref={box} className={className} style={{ position: "relative", ...style }}>
      {on && (
        <svg width="0" height="0" aria-hidden="true" style={{ position: "absolute" }}>
          <filter id={id} filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" x={-pad} y={-pad} width={w + pad * 2} height={h + tile + pad * 2} colorInterpolationFilters="sRGB">
            <feTurbulence type="fractalNoise" baseFrequency={`${fx.toFixed(4)} ${fy.toFixed(4)}`} numOctaves={1} seed={7} stitchTiles="stitch" x={-pad} y={0} width={w + pad * 2} height={tile} result="tile" />
            <feTile in="tile" result="field" />
            <feOffset ref={shift} in="field" dx={0} dy={0} result="rise" />
            {/* Mostly sideways: the air bends light left and right far more than up and down. */}
            <feColorMatrix in="rise" type="matrix" values="1 0 0 0 0  0 0.35 0 0 0.325  0 0 1 0 0  0 0 0 0 1" result="noise" />
            {/* How much it moves: nothing at the top, rising smoothly to full at the bottom. */}
            <feFlood floodColor="#000" result="black" />
            <feFlood floodColor="#fff" x={-pad} y={mid} width={w + pad * 2} height={h - mid + tile + pad * 2} result="white" />
            <feGaussianBlur in="white" stdDeviation={`0 ${Math.max(1, h * (1 - from) * 0.28).toFixed(1)}`} result="soft" />
            <feMerge result="ramp"><feMergeNode in="black" /><feMergeNode in="soft" /></feMerge>
            {/* noise × ramp, around the neutral grey 0.5 that the displacement reads as "stay put". */}
            <feComposite in="noise" in2="ramp" operator="arithmetic" k1={1} k2={0} k3={-0.5} k4={0.5} result="map" />
            <feDisplacementMap in="SourceGraphic" in2="map" scale={strength * 3} xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </svg>
      )}
      <div style={{ filter: on ? `url(#${id})` : undefined }}>{children}</div>
      {glare && (
        <div aria-hidden="true" style={{ position: "absolute", inset: 0, pointerEvents: "none", mixBlendMode: "screen", background: `linear-gradient(to bottom, transparent ${Math.round(from * 100)}%, ${glare})` }} />
      )}
    </div>
  )
}
