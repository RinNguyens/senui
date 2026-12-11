// ChainLink: chain-link fence (lưới B40), the woven diamond wire mesh round every yard, school and building site. The wires hook over and under each other, catch a passing light, and rust in patches laid from a seed.
// From SenUI (https://senui.app/components/chain-link/), first published in vnlogos Studio. MIT.
import { useMemo, type CSSProperties, type ReactNode } from "react"

const css = `
.sen-luoi-mat-cao-light { position: absolute; inset: 0; pointer-events: none;
  -webkit-mask: linear-gradient(100deg, transparent 38%, #000 50%, transparent 62%) 50% 0 / 300% 100% no-repeat;
  mask: linear-gradient(100deg, transparent 38%, #000 50%, transparent 62%) 50% 0 / 300% 100% no-repeat;
  animation: sen-luoi-mat-cao-pass var(--sen-luoi-mat-cao-t) ease-in-out infinite; }
@keyframes sen-luoi-mat-cao-pass { 0% { -webkit-mask-position: 100% 0; mask-position: 100% 0; } 80%, 100% { -webkit-mask-position: 0% 0; mask-position: 0% 0; } }
@media (prefers-reduced-motion: reduce) { .sen-luoi-mat-cao-light { animation: none; } }
`

function rng(seed: number) {
  let a = (seed * 2654435761) >>> 0
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
const uri = (body: string) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${body}</svg>`)}")`

// Every wire is a vertical zigzag. Neighbours are half a step out of phase, so each bend hooks through the bend next door.
const HOOK = 4.5
const zigzag = (x: number, first: 1 | -1) => [-50, 0, 50, 100, 150].map((y, i) => `${x + (i % 2 ? -first : first) * (25 + HOOK)} ${y}`).join(" ")
const WIRES = [zigzag(50, 1), zigzag(0, -1), zigzag(100, -1)]
// Short pieces painted again on top, so at each hook one wire goes over and the other under.
const OVER = ["20.5 0 34 11.6", "66 38.4 79.5 50", "20.5 100 34 111.6"]

/** One repeat of the mesh (a diamond, 100 × 100) as a CSS `url()`. `mode` picks the full wire, only its glint, or a flat shape to use as a mask. */
export function meshTile(wire: number, color: string, mode: "wire" | "glint" | "mask" = "wire"): string {
  const line = (pts: string, stroke: string, width: number, shift = 0, opacity = 1) => `<polyline points="${pts}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-opacity="${opacity}" stroke-linejoin="round"${shift ? ` transform="translate(${shift} ${shift})"` : ""}/>`
  const strand = (pts: string) => mode === "mask" ? line(pts, "#000", wire + 1)
    : mode === "glint" ? line(pts, "#fff", wire * 0.55, -wire * 0.16)
    // A dark edge, the body of the wire, and a thin light line off-centre: a round wire in three strokes.
    : line(pts, "#000", wire + 1.6, 0, 0.55) + line(pts, color, wire) + line(pts, "#fff", wire * 0.3, -wire * 0.2, 0.6) + line(pts, "#000", wire * 0.25, wire * 0.28, 0.25)
  return uri([...WIRES, ...OVER].map(strand).join(""))
}

export type ChainLinkProps = {
  /** Width of one diamond, in px. */
  size?: number
  /** Thickness of the wire, in px. */
  wire?: number
  /** Colour of the wire. */
  color?: string
  /** How much of the fence has rusted, 0 to 1. */
  rust?: number
  /** A different seed rusts different places. */
  seed?: number
  /** Seconds between glints of light along the wires. 0 for none. */
  glint?: number
  /** What is behind the fence. */
  children?: ReactNode
  className?: string
  style?: CSSProperties
}

export function ChainLink({ size = 44, wire = 2.2, color = "#aab3b6", rust = 0.5, seed = 3, glint = 8, children, className, style }: ChainLinkProps) {
  const unit = (wire * 100) / size, tile = `${size}px ${size}px`
  const mesh = useMemo(() => meshTile(unit, color), [unit, color])
  const shine = useMemo(() => meshTile(unit, color, "glint"), [unit, color])
  const shape = useMemo(() => meshTile(unit, color, "mask"), [unit, color])
  // Rust is a handful of soft blotches placed by the seed, then cut to the shape of the wires.
  const blotches = useMemo(() => {
    const rand = rng(seed)
    return Array.from({ length: Math.round(rust * 9) }, () => `radial-gradient(ellipse ${(60 + rand() * 120).toFixed(0)}px ${(50 + rand() * 110).toFixed(0)}px at ${(rand() * 100).toFixed(1)}% ${(rand() * 100).toFixed(1)}%, rgb(${(150 + rand() * 30).toFixed(0)} ${(70 + rand() * 25).toFixed(0)} 30 / .95), rgb(120 60 25 / .5) 55%, transparent 100%)`).join(", ")
  }, [rust, seed])
  const layer: CSSProperties = { position: "absolute", inset: 0, pointerEvents: "none" }
  return (
    <div className={className} style={{ position: "relative", overflow: "hidden", ...style }}>
      <style href="sen-luoi-mat-cao" precedence="default">{css}</style>
      {children !== undefined && <div style={{ position: "relative" }}>{children}</div>}
      <div aria-hidden="true" style={{ ...layer, backgroundImage: mesh, backgroundSize: tile }} />
      {blotches && <div aria-hidden="true" style={{ ...layer, backgroundImage: blotches, WebkitMaskImage: shape, maskImage: shape, WebkitMaskSize: tile, maskSize: tile, mixBlendMode: "multiply" }} />}
      {glint > 0 && <div aria-hidden="true" className="sen-luoi-mat-cao-light" style={{ backgroundImage: shine, backgroundSize: tile, "--sen-luoi-mat-cao-t": `${glint}s` } as CSSProperties} />}
    </div>
  )
}
