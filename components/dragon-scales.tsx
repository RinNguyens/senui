// DragonScales: a background of dragon scales. Rows of overlapping scales, each with a ridge and a bright rim, and a band of light that runs across them as if the body underneath were moving.
// From SenUI (https://senui.app/components/dragon-scales/), first published in vnlogos Studio. MIT.
import { useMemo, type CSSProperties, type ReactNode } from "react"

// The lit scales are a second layer, shown only through a slanted band that slides across.
const css = `
.sen-vay-rong-light { position: absolute; inset: 0; pointer-events: none;
  -webkit-mask: linear-gradient(112deg, transparent 36%, #000 47%, #000 53%, transparent 64%) 50% 0 / 300% 100% no-repeat;
  mask: linear-gradient(112deg, transparent 36%, #000 47%, #000 53%, transparent 64%) 50% 0 / 300% 100% no-repeat;
  animation: sen-vay-rong-run var(--sen-vay-rong-t) cubic-bezier(.45, .05, .55, .95) infinite; }
@keyframes sen-vay-rong-run { from { -webkit-mask-position: 100% 0; mask-position: 100% 0; } to { -webkit-mask-position: 0% 0; mask-position: 0% 0; } }
@media (prefers-reduced-motion: reduce) { .sen-vay-rong-light { animation: none; } }
`

const uri = (body: string) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${body}</svg>`)}")`
// A scale hangs from y: straight shoulders, then a taper to a blunt point.
const outline = (cx: number, y: number) => `M${cx - 50} ${y}C${cx - 50} ${y + 52} ${cx - 20} ${y + 82} ${cx} ${y + 95}C${cx + 20} ${y + 82} ${cx + 50} ${y + 52} ${cx + 50} ${y}Z`
const rimPath = (cx: number, y: number) => `M${cx - 30} ${y + 62}C${cx - 18} ${y + 76} ${cx - 8} ${y + 84} ${cx} ${y + 89}C${cx + 8} ${y + 84} ${cx + 18} ${y + 76} ${cx + 30} ${y + 62}`

/** The two tiles as CSS `url()` values: the scales, and the same scales with their rims lit. Rows are painted bottom first, so each scale lies over the two below it, as on a roof. */
export function scaleTiles(color: string, rimColor: string): [base: string, lit: string] {
  let base = `<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".62"/><stop offset=".55" stop-color="#000" stop-opacity=".14"/><stop offset="1" stop-color="#fff" stop-opacity=".2"/></linearGradient></defs>`
  let lit = ""
  for (let row = 1; row >= -2; row--) {
    for (const cx of row % 2 ? [0, 100] : [-50, 50, 150]) {
      const y = row * 50, d = outline(cx, y)
      base += `<path d="${d}" fill="${color}"/><path d="${d}" fill="url(#g)" stroke="#000" stroke-opacity=".6" stroke-width="2.2"/>`
        + `<path d="M${cx} ${y + 52}V${y + 88}" stroke="#000" stroke-opacity=".28" stroke-width="2"/>`
        + `<path d="${rimPath(cx, y)}" fill="none" stroke="${rimColor}" stroke-opacity=".5" stroke-width="2.4" stroke-linecap="round"/>`
      lit += `<path d="${rimPath(cx, y)}" fill="none" stroke="${rimColor}" stroke-width="4.5" stroke-linecap="round"/>`
        + `<path d="M${cx - 2.5} ${y + 56}V${y + 82}" stroke="#fff" stroke-opacity=".5" stroke-width="1.6" stroke-linecap="round"/>`
    }
  }
  return [uri(base), uri(lit)]
}

export type DragonScalesProps = {
  /** Width of one scale, in px. */
  size?: number
  /** Colour of the scales. */
  color?: string
  /** Colour of the rim of each scale, and of the light. */
  rim?: string
  /** Seconds for the light to cross. 0 leaves the scales unlit. */
  speed?: number
  /** Content laid over the scales. */
  children?: ReactNode
  className?: string
  style?: CSSProperties
}

export function DragonScales({ size = 46, color = "#12614f", rim = "#f2cf74", speed = 7, children, className, style }: DragonScalesProps) {
  const [base, lit] = useMemo(() => scaleTiles(color, rim), [color, rim])
  return (
    <div className={className} style={{ position: "relative", overflow: "hidden", backgroundColor: color, backgroundImage: base, backgroundSize: `${size}px ${size}px`, ...style }}>
      <style href="sen-vay-rong" precedence="default">{css}</style>
      {speed > 0 && <div aria-hidden="true" className="sen-vay-rong-light" style={{ backgroundColor: "rgb(255 255 255 / .1)", backgroundImage: lit, backgroundSize: `${size}px ${size}px`, "--sen-vay-rong-t": `${speed}s` } as CSSProperties} />}
      {children !== undefined && <div style={{ position: "relative" }}>{children}</div>}
    </div>
  )
}
