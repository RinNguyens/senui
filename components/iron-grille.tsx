// IronGrille: the wrought-iron window grilles of old Saigon houses, as a seamless background. Four motifs bent from flat bar: a corner sunburst, curls, diamonds and waves.
// From SenUI (https://senui.app/components/iron-grille/), first published in vnlogos Studio. MIT.
import { useId, type CSSProperties, type ReactNode } from "react"

export type GrilleMotif = "nang" | "moc" | "tram" | "song"
export const GRILLE_MOTIFS: GrilleMotif[] = ["nang", "moc", "tram", "song"]

const ring = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`
// The left and top bars of the frame. The right and bottom ones belong to the next panel.
const FRAME = "M0 0V100M0 0H100"

/** One panel of a grille as SVG path data on a 100 × 100 square, to be stroked. */
export function grillePath(motif: GrilleMotif): string {
  if (motif === "nang") {
    // The sun sits in the bottom left corner and its rays run out to the far edges of the panel.
    const rays = [15, 30, 45, 60, 75].map((deg) => {
      const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), far = 100 / Math.max(c, s)
      return `M${(24 * c).toFixed(1)} ${(100 - 24 * s).toFixed(1)}L${(far * c).toFixed(1)} ${(100 - far * s).toFixed(1)}`
    })
    return `${FRAME}M24 100A24 24 0 0 0 0 76M13 100A13 13 0 0 0 0 87${rays.join("")}`
  }
  if (motif === "moc") {
    // A stem, two big scrolls that wind in on themselves, two small hooks at the foot and a ring on top.
    const scroll = "M50 64C50 34 12 30 12 52a9 9 0 0 0 18 0a6 6 0 0 0 -12 0a3.5 3.5 0 0 0 7 0M50 92C40 92 32 86 32 78a5 5 0 0 1 10 0"
    const mirror = "M50 64C50 34 88 30 88 52a9 9 0 0 1 -18 0a6 6 0 0 1 12 0a3.5 3.5 0 0 1 -7 0M50 92C60 92 68 86 68 78a5 5 0 0 0 -10 0"
    return `${FRAME}M50 100V64M50 0V14${ring(50, 21, 7)}${scroll}${mirror}${ring(50, 64, 1.2)}${ring(50, 92, 1.2)}`
  }
  if (motif === "tram") return `${FRAME}M50 0L100 50L50 100L0 50ZM50 24L76 50L50 76L24 50Z${ring(50, 50, 8)}`
  return `${FRAME}M50 0V100M25 0Q39 12.5 25 25T25 50T25 75T25 100M75 0Q61 12.5 75 25T75 50T75 75T75 100${ring(50, 50, 6)}`
}

export type IronGrilleProps = {
  /** Which grille: "nang" sunburst, "moc" curls, "tram" diamonds, "song" waves. Wins over `seed`. */
  motif?: GrilleMotif
  /** Any whole number picks a motif for you, and whether it is mirrored. */
  seed?: number
  /** Size of one panel in px. */
  size?: number
  /** Colour of the iron. Defaults to the text colour. */
  color?: string
  /** Thickness of the bar in px. */
  stroke?: number
  /** Let the grille cast a soft shadow on the wall behind it. */
  shadow?: boolean
  /** Content laid over the grille. */
  children?: ReactNode
  className?: string
  style?: CSSProperties
}

export function IronGrille({ motif, seed = 0, size = 96, color = "currentColor", stroke = 3, shadow = true, children, className, style }: IronGrilleProps) {
  const id = `sen-song-sat-${useId().replace(/[^a-z0-9]/gi, "")}`
  const pick = Math.abs(Math.round(seed))
  const d = grillePath(motif ?? GRILLE_MOTIFS[pick % 4])
  const flip = motif === undefined && Math.floor(pick / 4) % 2 === 1
  const bar = { d, fill: "none", strokeWidth: (stroke / size) * 100, strokeLinecap: "round" as const, strokeLinejoin: "round" as const }
  return (
    <div className={className} style={{ position: "relative", overflow: "hidden", ...style }}>
      <svg aria-hidden="true" width="100%" height="100%" style={{ position: "absolute", inset: 0, display: "block", color }}>
        <defs>
          <pattern id={id} width={size} height={size} patternUnits="userSpaceOnUse" viewBox="0 0 100 100" patternTransform={flip ? "scale(-1 1)" : undefined}>
            {shadow && <path {...bar} stroke="rgb(0 0 0 / .28)" transform={`translate(${(150 / size).toFixed(2)} ${(260 / size).toFixed(2)})`} />}
            <path {...bar} stroke="currentColor" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${id})`} />
      </svg>
      {children !== undefined && <div style={{ position: "relative" }}>{children}</div>}
    </div>
  )
}
