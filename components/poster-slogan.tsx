// PosterSlogan: a slogan block in the manner of a hand-painted public poster. Bold capitals in yellow on flat red, rays fanning out behind, a halftone corner and a blue banner, and the words slam in one at a time.
// From SenUI (https://senui.app/components/poster-slogan/), first published in vnlogos Studio. MIT.
import { useEffect, useRef, useState, type CSSProperties } from "react"

// The halftone corner, bottom right: dots on a staggered grid, biggest in the corner and shrinking away from it,
// all in one path so it costs a single element.
const DOTS = (() => {
  let d = ""
  for (let row = 0; row < 13; row++) {
    for (let col = 0; col < 18; col++) {
      const x = col * 6 + (row % 2) * 3, y = row * 5.6, k = Math.hypot((100 - x) / 100, (70 - y) / 70), r = 2.9 * (1 - k / 1.02)
      if (r > 0.25) d += `M${(x - r).toFixed(2)} ${y.toFixed(2)}a${r.toFixed(2)} ${r.toFixed(2)} 0 1 0 ${(2 * r).toFixed(2)} 0a${r.toFixed(2)} ${r.toFixed(2)} 0 1 0 ${(-2 * r).toFixed(2)} 0`
    }
  }
  return d
})()

const css = `
.sen-ap-phich { position: relative; overflow: hidden; isolation: isolate; padding: .5em .6em .55em; background: var(--sen-red); color: var(--sen-yellow); line-height: 1.02; letter-spacing: -.01em; text-transform: uppercase; }
.sen-ap-phich::after { content: ""; position: absolute; inset: .16em; border: max(2px, .035em) solid var(--sen-cream); opacity: .75; pointer-events: none; }
.sen-ap-phich-rays { position: absolute; inset: 0; z-index: -1; background: repeating-conic-gradient(from 0deg at 6% 112%, var(--sen-red) 0 4.5deg, var(--sen-ray) 4.5deg 9deg); transform-origin: 6% 112%; }
.sen-ap-phich-dots { position: absolute; right: 0; bottom: 0; width: 44%; height: 66%; z-index: -1; fill: var(--sen-yellow); opacity: .85; }
.sen-ap-phich-w { display: inline-block; text-shadow: .05em .06em 0 var(--sen-shade); }
.sen-ap-phich-band { display: inline-block; margin-top: .3em; padding: .1em .32em .04em; font-size: .6em; letter-spacing: .05em; background: var(--sen-blue); color: var(--sen-cream); box-shadow: .07em .08em 0 var(--sen-shade); transform: rotate(-1.5deg); }
.sen-ap-phich :is(.sen-ap-phich-rays, .sen-ap-phich-dots, .sen-ap-phich-w, .sen-ap-phich-band) { opacity: 0; }
.sen-ap-phich[data-on] { animation: sen-ap-phich-jolt var(--sen-g) linear calc(var(--sen-d) + 230ms) var(--sen-n) both; }
.sen-ap-phich[data-on] .sen-ap-phich-rays { animation: sen-ap-phich-burst .9s cubic-bezier(.2, .8, .3, 1) var(--sen-d) both; }
.sen-ap-phich[data-on] .sen-ap-phich-dots { animation: sen-ap-phich-print .5s ease-out calc(var(--sen-d) + 200ms) both; }
.sen-ap-phich[data-on] .sen-ap-phich-w { animation: sen-ap-phich-slam .42s cubic-bezier(.2, .9, .25, 1.2) calc(var(--sen-d) + var(--sen-i) * var(--sen-g)) both; }
.sen-ap-phich[data-on] .sen-ap-phich-band { animation: sen-ap-phich-paste .38s cubic-bezier(.3, .8, .3, 1) calc(var(--sen-d) + var(--sen-n) * var(--sen-g) + 80ms) both; }
@keyframes sen-ap-phich-slam { 0% { opacity: 0; transform: scale(2.6) rotate(-6deg); } 55% { opacity: 1; transform: scale(.92) rotate(1deg); } 75% { transform: scale(1.04); } 100% { opacity: 1; transform: none; } }
@keyframes sen-ap-phich-jolt { 0%, 24%, 100% { transform: none; } 6% { transform: translate(.02em, .035em); } 14% { transform: translate(-.015em, -.01em); } }
@keyframes sen-ap-phich-burst { from { opacity: 0; transform: scale(1.25) rotate(-4deg); } to { opacity: 1; transform: none; } }
@keyframes sen-ap-phich-print { from { opacity: 0; } to { opacity: .85; } }
@keyframes sen-ap-phich-paste { from { opacity: 1; clip-path: inset(0 100% 0 0); } to { opacity: 1; clip-path: inset(0 0 0 0); } }
@media (prefers-reduced-motion: reduce) {
  .sen-ap-phich[data-on], .sen-ap-phich[data-on] * { animation: none !important; }
  .sen-ap-phich :is(.sen-ap-phich-rays, .sen-ap-phich-w, .sen-ap-phich-band) { opacity: 1; }
  .sen-ap-phich .sen-ap-phich-dots { opacity: .85; }
}
`

export type PosterSloganProps = {
  /** The slogan. Each word slams in on its own. */
  text?: string
  /** A shorter line on the blue banner underneath. Empty leaves it out. */
  band?: string
  /** Font size in px of the slogan. Everything else scales with it. */
  size?: number
  /** The flat ground. */
  red?: string
  /** The letters and the halftone. */
  yellow?: string
  /** The banner. */
  blue?: string
  /** The frame line and the banner text. */
  cream?: string
  /** Milliseconds between one word landing and the next. */
  gap?: number
  /** Milliseconds to wait before the first word. */
  delay?: number
  /** Start when it scrolls into view (default) or straight away. */
  inView?: boolean
  /** Font family. A heavy sans that has Vietnamese accents works best. */
  fontFamily?: string
  /** Class on the root element. */
  className?: string
  /** Style on the root element. */
  style?: CSSProperties
}

export function PosterSlogan({ text = "Chung tay giữ phố phường", band = "Xanh · Sạch · Đẹp", size = 52, red = "#c8231c", yellow = "#f4c21b", blue = "#1d4f9c", cream = "#fbf0d9", gap = 240, delay = 150, inView = true, fontFamily = 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif', className, style }: PosterSloganProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [on, setOn] = useState(false)
  const words = text.split(/\s+/).filter(Boolean)
  useEffect(() => {
    const el = ref.current
    if (!el || !inView) { setOn(true); return }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); io.disconnect() } }, { threshold: 0.4 })
    io.observe(el)
    return () => io.disconnect()
  }, [inView])
  const vars = {
    "--sen-red": red, "--sen-yellow": yellow, "--sen-blue": blue, "--sen-cream": cream,
    // The rays are the ground warmed towards yellow; the hard shadow is the ground burnt dark.
    "--sen-ray": `color-mix(in srgb, ${red} 84%, ${yellow})`, "--sen-shade": `color-mix(in srgb, ${red} 50%, #1a0604)`,
    "--sen-d": `${delay}ms`, "--sen-g": `${gap}ms`, "--sen-n": words.length,
  } as CSSProperties
  return (
    <div ref={ref} className={`sen-ap-phich${className ? ` ${className}` : ""}`} data-on={on || undefined}
      style={{ ...vars, font: `900 ${size}px/1.02 ${fontFamily}`, ...style }}>
      <style href="sen-ap-phich" precedence="default">{css}</style>
      <div aria-hidden="true" className="sen-ap-phich-rays" />
      <svg aria-hidden="true" className="sen-ap-phich-dots" viewBox="0 0 100 70" preserveAspectRatio="xMaxYMax slice"><path d={DOTS} /></svg>
      <div>
        {words.map((w, i) => <span key={i}><span className="sen-ap-phich-w" style={{ "--sen-i": i } as CSSProperties}>{w}</span>{i < words.length - 1 ? " " : ""}</span>)}
      </div>
      {band && <div className="sen-ap-phich-band">{band}</div>}
    </div>
  )
}
