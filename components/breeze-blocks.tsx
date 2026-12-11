// BreezeBlocks: a wall of ventilation blocks (gạch thông gió, gạch bông gió). One classic motif repeats seamlessly, and shafts of sunlight move slowly behind the holes.
// From SenUI (https://senui.app/components/breeze-blocks/), first published in vnlogos Studio. MIT.
import { useId, type CSSProperties, type ReactNode } from "react"

const css = `
.sen-gach-thong-gio-sun { position: absolute; inset: 0; background-size: 230% 230%; animation: sen-gach-thong-gio-sun var(--sen-gach-thong-gio-pace) ease-in-out infinite alternate; }
@keyframes sen-gach-thong-gio-sun { from { background-position: 0% 0%; } to { background-position: 100% 100%; } }
@media (prefers-reduced-motion: reduce) { .sen-gach-thong-gio-sun { animation: none; background-position: 40% 40%; } }
`

export type VentMotif = "tien" | "hoa" | "tron" | "quat" | "thap"
const four = (shape: string) => [0, 90, 180, 270].map((a) => `<g transform="rotate(${a} 50 50)">${shape}</g>`).join("")
// A quarter ring around the bottom left corner, for the fan.
const ring = (r1: number, r2: number) => `<path d="M${8 + r2} 92A${r2} ${r2} 0 0 0 8 ${92 - r2}V${92 - r1}A${r1} ${r1} 0 0 1 ${8 + r1} 92Z"/>`

/** The holes of one block as SVG markup on a 100 × 100 square: coin, flower, circle in a square, fan, cross. */
export function ventHoles(motif: VentMotif): string {
  if (motif === "hoa") return four(`<path d="M56 44Q60 18 88 12Q82 40 56 44Z"/><path d="M50 9L56 20L50 31L44 20Z"/>`)
  if (motif === "tron") return four(`<path d="M56 44V15.5A35 35 0 0 1 84.5 44Z"/><path d="M8 8H23A15 15 0 0 1 8 23Z"/>`)
  if (motif === "quat") return `<path d="M8 92V74A18 18 0 0 1 26 92Z"/>${ring(29, 49)}${ring(60, 84)}`
  if (motif === "thap") return `<path d="M40 10H60V40H90V60H60V90H40V60H10V40H40Z"/>${four(`<rect x="10" y="10" width="18" height="18"/>`)}`
  // The coin: four half-moons bitten out of the sides leave a curved diamond with a square hole.
  return `${four(`<path d="M16 9Q50 44 84 9Z"/>`)}<path d="M50 39L61 50L50 61L39 50Z"/>`
}

export type BreezeBlocksProps = {
  /** Which block: "tien" coin, "hoa" flower, "tron" circle in a square, "quat" fan, "thap" cross. */
  motif?: VentMotif
  /** Size of one block in px. */
  size?: number
  /** Colour of the blocks. */
  color?: string
  /** Colour of the sunlight behind the wall. */
  light?: string
  /** Colour of the shade behind the wall. */
  shade?: string
  /** Seconds for the light to cross the wall once. 0 keeps it still. */
  speed?: number
  /** Content laid over the wall. */
  children?: ReactNode
  className?: string
  style?: CSSProperties
}

export function BreezeBlocks({ motif = "tien", size = 72, color = "#cfc5b0", light = "#ffe7a8", shade = "#2b2620", speed = 14, children, className, style }: BreezeBlocksProps) {
  const id = `sen-gtg-${useId().replace(/[^a-z0-9]/gi, "")}`
  const holes = ventHoles(motif)
  const inner = `color-mix(in srgb, ${color} 55%, #000)`
  const sun = `linear-gradient(118deg, ${shade} 0%, ${shade} 8%, ${light} 20%, ${light} 27%, ${shade} 41%, ${shade} 52%, ${light} 64%, ${light} 73%, ${shade} 87%, ${shade} 100%)`
  return (
    <div className={className} style={{ position: "relative", overflow: "hidden", background: shade, "--sen-gach-thong-gio-pace": `${speed || 1}s`, ...style } as CSSProperties}>
      <style href="sen-gach-thong-gio" precedence="default">{css}</style>
      <div aria-hidden="true" className="sen-gach-thong-gio-sun" style={{ backgroundImage: sun, animationPlayState: speed > 0 ? undefined : "paused" }} />
      <svg aria-hidden="true" width="100%" height="100%" style={{ position: "absolute", inset: 0, display: "block" }}>
        <defs>
          {/* Two masks: the face of the block with its holes cut out, and the strip of the hole's own wall you see because a block is thick. */}
          <mask id={`${id}-face`} maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100">
            <rect width="100" height="100" fill="#fff" />
            <g fill="#000" dangerouslySetInnerHTML={{ __html: holes }} />
          </mask>
          <mask id={`${id}-deep`} maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100">
            <g fill="#fff" dangerouslySetInnerHTML={{ __html: holes }} />
            <g fill="#000" transform="translate(3.5 5)" dangerouslySetInnerHTML={{ __html: holes }} />
          </mask>
          <pattern id={id} width={size} height={size} patternUnits="userSpaceOnUse" viewBox="0 0 100 100">
            <rect width="100" height="100" style={{ fill: inner }} mask={`url(#${id}-deep)`} />
            <rect width="100" height="100" fill={color} mask={`url(#${id}-face)`} />
            <path d="M1 99V1H99" fill="none" stroke="rgb(255 255 255 / .3)" strokeWidth="1.4" />
            <path d="M0 0H100V100H0Z" fill="none" stroke="rgb(40 30 20 / .5)" strokeWidth="1.6" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${id})`} />
      </svg>
      {children !== undefined && <div style={{ position: "relative" }}>{children}</div>}
    </div>
  )
}
