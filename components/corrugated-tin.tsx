// CorrugatedTin: a sheet of corrugated tin (tôn sóng), the roof and wall of half the country. Ridges with a highlight on each crest, a seam with nail heads, rust that streaks down from the nails, and rain running in the grooves if you ask for it.
// From SenUI (https://senui.app/components/corrugated-tin/), first published in vnlogos Studio. MIT.
import { useMemo, type CSSProperties, type ReactNode } from "react"

const css = `
.sen-ton-song-rain { position: absolute; inset: 0; pointer-events: none; animation: sen-ton-song-run var(--sen-ton-song-t) linear infinite; }
@keyframes sen-ton-song-run { from { background-position: var(--sen-ton-song-x) 0; } to { background-position: var(--sen-ton-song-x) var(--sen-ton-song-h); } }
@media (prefers-reduced-motion: reduce) { .sen-ton-song-rain { animation: none; } }
`

function rng(seed: number) {
  let a = (seed * 2654435761) >>> 0
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}

/** The shading of the ridges as a CSS gradient: groove, the lit side of the crest, and the side turned from the light. `ridge` is the distance from groove to groove in px. */
export function ridges(ridge: number): string {
  const at = (k: number) => `${(ridge * k).toFixed(2)}px`
  return `repeating-linear-gradient(90deg, rgb(0 0 0 / .46) 0, rgb(0 0 0 / .16) ${at(0.2)}, rgb(255 255 255 / .5) ${at(0.4)}, rgb(255 255 255 / .16) ${at(0.56)}, rgb(0 0 0 / .2) ${at(0.8)}, rgb(0 0 0 / .4) ${at(1)})`
}

const svgUri = (w: number, h: number, body: string, extra = "") => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"${extra}>${body}</svg>`)}")`

// Drops for one layer of rain: a tile several ridges wide, each drop sitting exactly in a groove.
function drops(ridge: number, span: number, tall: number, seed: number) {
  const rand = rng(seed)
  const body = Array.from({ length: Math.max(2, Math.round((span * tall) / 900)) }, () => {
    // A wet trail that fades out behind the drop, and the drop itself with a point of light in it.
    const x = Math.floor(rand() * (span - 1)) * ridge + ridge, len = 18 + rand() * 34, y = rand() * (tall - len - 4)
    return `<rect x="${x - 0.9}" y="${y.toFixed(1)}" width="1.8" height="${len.toFixed(1)}" rx=".9" fill="url(#w)"/><circle cx="${x}" cy="${(y + len).toFixed(1)}" r="1.9" fill="#fff" fill-opacity=".55"/><circle cx="${x - 0.5}" cy="${(y + len - 0.6).toFixed(1)}" r=".7" fill="#fff"/>`
  }).join("")
  return svgUri(span * ridge, tall, `<defs><linearGradient id="w" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".5"/></linearGradient></defs>${body}`)
}

// Rust run down from the nails, as a strip `cols` nails wide that repeats along the sheet. The height is in % of the sheet.
function streaks(ridge: number, cols: number, count: number, seam: number, rand: () => number) {
  const P = cols * 4 * ridge
  const body = Array.from({ length: count }, () => {
    const x = (Math.floor(rand() * cols) * 4 + 2.42) * ridge, wide = ridge * (0.22 + rand() * 0.32), top = rand() < 0.3 ? 2 : seam
    return `<rect x="${(x - wide / 2).toFixed(1)}" y="${top.toFixed(1)}" width="${wide.toFixed(1)}" height="${(14 + rand() * 40).toFixed(1)}" rx="${(wide / 2).toFixed(1)}" ry="1" fill="url(#r)" fill-opacity="${(0.45 + rand() * 0.4).toFixed(2)}"/>`
  }).join("")
  const grad = `<defs><linearGradient id="r" x2="0" y2="1"><stop offset="0" stop-color="#7e3412"/><stop offset=".45" stop-color="#964c1e" stop-opacity=".5"/><stop offset="1" stop-color="#964c1e" stop-opacity="0"/></linearGradient></defs>`
  return `${svgUri(P, 100, grad + body, ' preserveAspectRatio="none"')} 0 0 / ${P}px 100% repeat-x`
}

export type CorrugatedTinProps = {
  /** Distance from one groove to the next, in px. */
  ridge?: number
  /** Colour of the sheet: bare zinc, or paint. */
  color?: string
  /** How rusty, 0 to 1. */
  rust?: number
  /** A different seed puts the seam and the rust elsewhere. */
  seed?: number
  /** Rain runs down the grooves. */
  rain?: boolean
  /** Content laid over the sheet. */
  children?: ReactNode
  className?: string
  style?: CSSProperties
}

export function CorrugatedTin({ ridge = 18, color = "#8f9ba1", rust = 0.5, seed = 4, rain = false, children, className, style }: CorrugatedTinProps) {
  const plan = useMemo(() => {
    const rand = rng(seed)
    // Where one sheet laps over the next. Nails go through every fourth crest along it.
    const seam = 38 + rand() * 20
    // Two strips, 7 and 11 nails wide: laid over each other they only repeat every 77 nails.
    const n = Math.round(rust * 14), few = Math.round(n * 0.4)
    const runs = n ? [streaks(ridge, 7, few, seam, rand), streaks(ridge, 11, n - few, seam, rand)].join(", ") : ""
    const stains = Array.from({ length: Math.round(rust * 7) }, () => `radial-gradient(ellipse ${(40 + rand() * 90).toFixed(0)}px ${(20 + rand() * 50).toFixed(0)}px at ${(rand() * 100).toFixed(1)}% ${(88 + rand() * 14).toFixed(1)}%, rgb(134 62 24 / .8), transparent 100%)`)
    return { seam, runs, stains }
  }, [seed, rust, ridge])
  const layer: CSSProperties = { position: "absolute", inset: 0, pointerEvents: "none" }
  const nails = (top: string): CSSProperties => ({
    position: "absolute", left: 0, right: 0, top, height: 9, pointerEvents: "none",
    background: `radial-gradient(circle at ${(ridge * 2.42).toFixed(1)}px 4.5px, #eef2f3 0 1px, #7c868b 2.4px, rgb(0 0 0 / .5) 3.3px, transparent 4.2px) 0 0 / ${ridge * 4}px 9px repeat-x`,
  })
  return (
    <div className={className} style={{ position: "relative", overflow: "hidden", backgroundColor: color, ...style }}>
      <style href="sen-ton-song" precedence="default">{css}</style>
      <div aria-hidden="true" style={layer}>
        {/* Weather first, ridges over it: rust lies in the metal, so it takes the same light and shade. */}
        <div style={{ ...layer, background: [...plan.stains, `linear-gradient(to bottom, rgb(255 255 255 / .08), transparent 35%, rgb(96 48 20 / ${(rust * 0.4).toFixed(2)}) 100%)`].join(", ") }} />
        {plan.runs && <div style={{ ...layer, background: plan.runs, filter: "blur(1px)" }} />}
        <div style={{ ...layer, background: ridges(ridge) }} />
        <div style={{ ...layer, top: `${plan.seam}%`, height: 14, background: "linear-gradient(to bottom, rgb(255 255 255 / .22) 0 1px, rgb(0 0 0 / .5) 1px, rgb(0 0 0 / .16) 4px, transparent)" }} />
        <div style={nails(`calc(${plan.seam}% - 12px)`)} />
        <div style={nails("5px")} />
        {rain && [[11, 260, 1.5], [13, 330, 1.8], [17, 410, 2.6]].map(([span, tall, t], i) => (
          <div key={i} className="sen-ton-song-rain" style={{ backgroundImage: drops(ridge, span, tall, seed + i * 7), "--sen-ton-song-t": `${t}s`, "--sen-ton-song-h": `${tall}px`, "--sen-ton-song-x": `${i * ridge}px` } as CSSProperties} />
        ))}
      </div>
      {children !== undefined && <div style={{ position: "relative" }}>{children}</div>}
    </div>
  )
}
