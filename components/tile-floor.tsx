// TileFloor: a background of encaustic cement tiles (gạch bông), the patterned floors of old Saigon and Hội An houses. Each seed lays a different tile, and every tile joins its neighbours without a seam.
// From SenUI (https://senui.app/components/tile-floor/), first published in vnlogos Studio. MIT.
import { useId, useMemo, type CSSProperties, type ReactNode } from "react"

/** Ground first, then three colours for the pattern. */
export type TileColors = [string, string, string, string]

export const TILE_PALETTES: Record<string, TileColors> = {
  saigon: ["#efe6d2", "#2f5d62", "#c0553a", "#1f2a33"],
  hoian: ["#f3e9c9", "#d9a62e", "#7a3b2e", "#2e4a3f"],
  cholon: ["#e9e2d0", "#20315c", "#b8322a", "#d7a441"],
  hue: ["#ece4d6", "#6b4a7a", "#c9a227", "#2b2b2b"],
}

// A small seeded generator (mulberry32): the same seed always lays the same tile.
function rng(seed: number) {
  let a = (seed * 2654435761) >>> 0
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}

const four = (shape: string, turn = 0) => [0, 90, 180, 270].map((a) => `<g transform="rotate(${a + turn} 50 50)">${shape}</g>`).join("")
const star = (points: number, R: number, r: number, fill: string) => {
  const pts = Array.from({ length: points * 2 }, (_, i) => { const a = (i * Math.PI) / points - Math.PI / 2, d = i % 2 ? r : R; return `${(50 + Math.cos(a) * d).toFixed(2)},${(50 + Math.sin(a) * d).toFixed(2)}` })
  return `<polygon points="${pts.join(" ")}" fill="${fill}"/>`
}
const petal = (len: number, wide: number, fill: string) => `<path d="M50 50Q${50 + wide} ${50 - len * 0.55} 50 ${50 - len}Q${50 - wide} ${50 - len * 0.55} 50 50Z" fill="${fill}"/>`

/** One tile as SVG markup, drawn on a 100 × 100 square. Every motif is symmetric, so tiles meet cleanly. */
export function tileSvg(seed: number, [ground, a, b, c]: TileColors): string {
  const rand = rng(seed)
  const pick = <T,>(list: T[]) => list[Math.floor(rand() * list.length)]
  const R = 30 + Math.floor(rand() * 4) * 4
  // Where four tiles meet: quarter shapes in each corner become one whole shape across the joint.
  const corner = pick([
    () => four(`<circle cx="0" cy="0" r="${R}" fill="${a}"/><circle cx="0" cy="0" r="${R - 9}" fill="${ground}"/><circle cx="0" cy="0" r="${R - 18}" fill="${b}"/>`),
    () => four(`<polygon points="0,0 ${R + 6},0 0,${R + 6}" fill="${a}"/><polygon points="0,0 ${R - 8},0 0,${R - 8}" fill="${c}"/>`),
    () => four(`<circle cx="0" cy="0" r="${R + 4}" fill="${c}"/><path d="M0 0L${R - 2} 0A${R - 2} ${R - 2} 0 0 1 0 ${R - 2}Z" fill="${a}"/><circle cx="0" cy="0" r="9" fill="${ground}"/>`),
    () => four(`<path d="M0 0Q${R + 14} 6 ${R + 2} ${R + 2}Q6 ${R + 14} 0 0Z" fill="${a}"/><path d="M0 0Q${R - 4} 4 ${R - 12} ${R - 12}Q4 ${R - 4} 0 0Z" fill="${b}"/>`),
  ])
  const centre = pick([
    () => star(8, 30, 15, b) + star(8, 17, 9, ground) + `<circle cx="50" cy="50" r="5" fill="${a}"/>`,
    () => four(petal(34, 13, b)) + four(petal(22, 9, c), 45) + `<circle cx="50" cy="50" r="6" fill="${ground}"/>`,
    () => star(4, 34, 14, c) + star(4, 22, 13, ground).replace("<polygon", `<polygon transform="rotate(45 50 50)"`) + `<circle cx="50" cy="50" r="7" fill="${b}"/>`,
    () => four(`<circle cx="50" cy="29" r="13" fill="${b}"/><circle cx="50" cy="29" r="6" fill="${ground}"/>`) + star(4, 16, 7, a),
    () => `<circle cx="50" cy="50" r="27" fill="${b}"/>` + star(8, 27, 16, ground) + star(8, 15, 6, c),
  ])
  // Along the edges: half shapes that close up with the tile next door.
  const edge = pick([
    () => "",
    () => four(`<circle cx="50" cy="0" r="9" fill="${c}"/><circle cx="50" cy="0" r="4" fill="${ground}"/>`),
    () => four(`<polygon points="50,-10 60,0 50,10 40,0" fill="${a}"/>`),
    () => four(`<path d="M36 0Q50 16 64 0Z" fill="${b}"/>`),
  ])
  return `<rect width="100" height="100" fill="${ground}"/>${corner()}${edge()}${centre()}`
}

/** The tile as a data URI, for `background-image` in plain CSS. */
export function tileDataUri(seed: number, colors: TileColors): string {
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${tileSvg(seed, colors)}</svg>`)}")`
}

export type TileFloorProps = {
  /** Which tile. Any whole number. */
  seed?: number
  /** Size of one tile, in px. */
  size?: number
  /** Ground and three pattern colours, or the name of a built-in palette. */
  colors?: TileColors | keyof typeof TILE_PALETTES
  /** Width of the grout line between tiles, in px. 0 for none. */
  grout?: number
  /** Seconds for the floor to slide by one tile. 0 keeps it still. */
  drift?: number
  /** Content laid over the tiles. */
  children?: ReactNode
  className?: string
  style?: CSSProperties
}

export function TileFloor({ seed = 7, size = 96, colors = "saigon", grout = 1, drift = 0, children, className, style }: TileFloorProps) {
  const id = `sen-gach-${useId().replace(/[^a-z0-9]/gi, "")}`
  const palette = typeof colors === "string" ? TILE_PALETTES[colors] : colors
  const tile = useMemo(() => tileSvg(seed, palette), [seed, palette])
  const line = (grout / size) * 100
  return (
    <div className={className} style={{ position: "relative", overflow: "hidden", ...style }}>
      <svg aria-hidden="true" width="100%" height="100%" style={{ position: "absolute", inset: 0, display: "block" }}>
        <defs>
          <pattern id={id} width={size} height={size} patternUnits="userSpaceOnUse" viewBox="0 0 100 100">
            <g dangerouslySetInnerHTML={{ __html: tile }} />
            {grout > 0 && <path d="M0 0H100V100H0Z" fill="none" stroke="rgb(30 20 10 / .28)" strokeWidth={line} />}
            {drift > 0 && <animateTransform attributeName="patternTransform" type="translate" from="0 0" to={`${size} ${size}`} dur={`${drift}s`} repeatCount="indefinite" />}
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${id})`} />
      </svg>
      {children !== undefined && <div style={{ position: "relative" }}>{children}</div>}
    </div>
  )
}
