// StreetVendor: a street vendor in a conical hat carries a shoulder pole with two baskets along a strip as progress goes from 0 to 1, the baskets swinging with each step. Leave progress out and she follows the page scroll.
// From SenUI (https://senui.app/components/street-vendor/), first published in vnlogos Studio. MIT.
import { useEffect, useRef, useState, type CSSProperties } from "react"

/** How far an element has come through the viewport: 0 as it enters at the bottom, 1 as it leaves at the top. */
export function scrollProgress(el: Element) {
  const r = el.getBoundingClientRect(), vh = window.innerHeight
  return Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height)))
}

export type StreetVendorProps = {
  /** 0 is the start of the strip, 1 the end. Leave it out to follow the page scroll. */
  progress?: number
  /** How many steps she takes from one end to the other. */
  steps?: number
  /** Height of the strip in px. */
  height?: number
  /** Colour of the figure. Defaults to the text colour. */
  color?: string
  /** Colour of what is in the baskets. */
  load?: string
  /** Draw the line she walks on. */
  ground?: boolean
  /** Walk from right to left. */
  reverse?: boolean
  /** What a screen reader says. */
  ariaLabel?: string
  className?: string
  style?: CSSProperties
}

export function StreetVendor({ progress, steps = 14, height = 120, color = "currentColor", load = "#d9772b", ground = true, reverse = false, ariaLabel = "Người bán hàng rong gánh hàng đi dọc đường", className, style }: StreetVendorProps) {
  const root = useRef<HTMLDivElement>(null)
  const [own, setOwn] = useState(0.3)
  const [calm, setCalm] = useState(false)
  useEffect(() => {
    setCalm(matchMedia("(prefers-reduced-motion: reduce)").matches)
    const el = root.current
    if (!el || progress !== undefined) return
    let raf = 0
    const read = () => { raf = 0; setOwn(scrollProgress(el)) }
    const queue = () => { if (!raf) raf = requestAnimationFrame(read) }
    read()
    addEventListener("scroll", queue, { passive: true })
    addEventListener("resize", queue)
    return () => { cancelAnimationFrame(raf); removeEventListener("scroll", queue); removeEventListener("resize", queue) }
  }, [progress])

  const p = Math.min(1, Math.max(0, progress ?? own))
  // One step is half a turn of the legs. With reduced motion she glides in a fixed mid-stride pose.
  const ph = calm ? 0.6 : p * steps * Math.PI
  const leg = Math.sin(ph) * 24
  // The hips drop as the legs open, which is what keeps both feet on the ground.
  const drop = 36 * (1 - Math.cos((leg * Math.PI) / 180))
  // Each footfall jolts the pole: the ends dip and the baskets swing a moment later.
  const dip = calm ? 0 : Math.cos(ph * 2) * 1.8, swing = calm ? 0 : Math.sin(ph * 2 - 0.9) * 5
  const fw = (height * 240) / 130, end = 58 + dip
  const basket = (x: number, fruit: boolean) => (
    <g transform={`rotate(${swing.toFixed(2)} ${x} ${end.toFixed(2)})`}>
      <path d={`M${x} ${end}L${x - 17} 100M${x} ${end}L${x + 17} 100M${x} ${end}V100`} fill="none" strokeWidth="1" />
      {fruit
        ? <g fill={load} stroke="none"><circle cx={x - 9} cy="95" r="6.5" /><circle cx={x + 2} cy="92" r="6.5" /><circle cx={x + 11} cy="96" r="6" /></g>
        : <path d={`M${x - 18} 100Q${x - 10} 84 ${x} 88Q${x + 10} 83 ${x + 18} 100Z`} fill={load} stroke="none" opacity=".8" />}
      <path d={`M${x - 21} 99H${x + 21}L${x + 15} 113Q${x} 117 ${x - 15} 113Z`} stroke="none" />
    </g>
  )
  const limb = (a: number, o: number) => (
    <g transform={`rotate(${a.toFixed(2)} 120 86)`} opacity={o} stroke="none">
      <path d="M114 84H127L126 117H116Z" />
      <path d="M116 116H130Q133 122 128 122H116Z" />
    </g>
  )
  return (
    <div ref={root} role="img" aria-label={ariaLabel} className={className} style={{ position: "relative", height, overflow: "hidden", color, ...style }}>
      {ground && <div aria-hidden="true" style={{ position: "absolute", left: 0, right: 0, bottom: (height * 8) / 130 - 1, borderTop: "1px solid currentColor", opacity: 0.3 }} />}
      <svg aria-hidden="true" viewBox="0 0 240 130" width={fw} height={height} fill="currentColor" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round"
        style={{ position: "absolute", bottom: 0, left: `calc(${(reverse ? 1 - p : p).toFixed(4)} * (100% - ${fw.toFixed(1)}px))`, transform: reverse ? "scaleX(-1)" : undefined, overflow: "visible" }}>
        <g transform={`translate(0 ${drop.toFixed(2)})`}>
          {limb(-leg, 0.6)}
          {basket(36, false)}
          <path d="M113 56Q102 63 96 54" fill="none" strokeWidth="5" opacity=".6" />
          {limb(leg, 1)}
          <path d="M110 52Q121 45 131 52L133 88Q121 92 108 88Z" stroke="none" transform="rotate(5 120 86)" />
          <circle cx="124" cy="41" r="7" stroke="none" />
          {/* The pole bows under the load: high on the shoulder, low at both ends. */}
          <path d={`M36 ${end.toFixed(2)}Q120 ${(44 - dip).toFixed(2)} 204 ${end.toFixed(2)}`} fill="none" strokeWidth="3.2" />
          <path d="M127 56Q140 62 150 52" fill="none" strokeWidth="5" />
          <path d="M98 42L124 21L150 42Q124 48 98 42Z" stroke="none" />
          {basket(204, true)}
        </g>
      </svg>
    </div>
  )
}
