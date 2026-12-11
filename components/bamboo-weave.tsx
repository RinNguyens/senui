// BambooWeave: woven bamboo as a background. Strips plaited one-over-one (nong mốt), two-over-two (nong đôi) or in the open six-sided weave (mắt cáo), each strip shaded where it dips under the next.
// From SenUI (https://senui.app/components/bamboo-weave/), first published in vnlogos Studio. MIT.
import { useId, type CSSProperties, type ReactNode } from "react"

const mod = (n: number, m: number) => ((n % m) + m) % m

export type BambooWeaveProps = {
  /** "nong-mot" is one over, one under; "nong-doi" two over, two under; "mat-cao" the open hexagonal weave. */
  weave?: "nong-mot" | "nong-doi" | "mat-cao"
  /** Width of one bamboo strip, in px. */
  size?: number
  /** Colour of the bamboo. */
  color?: string
  /** What shows between the strips. "transparent" lets the page through the open weave. */
  ground?: string
  /** Content laid over the weave. */
  children?: ReactNode
  className?: string
  style?: CSSProperties
}

export function BambooWeave({ weave = "nong-mot", size = 22, color = "#d8b676", ground = "#2a1c10", children, className, style }: BambooWeaveProps) {
  const id = `sen-dantre-${useId().replace(/[^a-z0-9]/gi, "")}`
  const dark = `color-mix(in srgb, ${color} 55%, #2e1a06)`, light = `color-mix(in srgb, ${color} 80%, #fff7dc)`
  // The strips going the other way are cut from nearer the skin of the stalk: a shade greener and darker.
  const weft = `color-mix(in srgb, ${color} 84%, #6b6a2a)`
  let w = 0, h = 0
  const marks: ReactNode[] = []
  if (weave === "mat-cao") {
    // Three families of strips, 60 degrees apart. Each goes over the next and under the one after
    // (A over B, B over C, C over A), which is what locks the open weave.
    const L = size * 4.2, H = (L * Math.sqrt(3)) / 2
    w = L; h = 2 * H
    const strip = (key: string, x1: number, y1: number, x2: number, y2: number, tone: string) => (
      <g key={key} strokeLinecap="butt">
        <line x1={x1} y1={y1} x2={x2} y2={y2} style={{ stroke: dark }} strokeWidth={size + 1.6} />
        <line x1={x1} y1={y1} x2={x2} y2={y2} style={{ stroke: tone }} strokeWidth={size - 0.6} />
        <line x1={x1} y1={y1} x2={x2} y2={y2} style={{ stroke: light }} strokeWidth={size * 0.22} opacity=".55" />
      </g>
    )
    for (let m = 0; m <= 3; m++) marks.push(strip(`c${m}`, m * L + L, -2 * H, m * L - 2 * L, 4 * H, weft))
    for (let m = -2; m <= 1; m++) marks.push(strip(`b${m}`, m * L - L, -2 * H, m * L + 2 * L, 4 * H, color))
    marks.push(strip("a0", -L, H / 2, 2 * L, H / 2, light), strip("a1", -L, 1.5 * H, 2 * L, 1.5 * H, light))
    // Drawing order alone cannot make a cycle, so C is drawn again for a short length where it crosses A.
    const r = size * 0.72
    for (const [x, y] of [[0.75 * L, H / 2], [0.25 * L, 1.5 * H]]) marks.push(strip(`p${x}`, x + r * 0.5, y - r * 0.866, x - r * 0.5, y + r * 0.866, weft))
  } else {
    // A strip stays on top for n crossings, then goes under for n; each row starts one step along.
    const n = weave === "nong-doi" ? 2 : 1, gap = Math.max(1, size * 0.08)
    w = h = 2 * n * size
    for (let k = 0; k < 2 * n; k++) for (const o of [-2 * n, 0]) {
      const x = (mod(-k, 2 * n) + o) * size, y = (mod(n - k, 2 * n) + o) * size
      for (const [fill, key] of [[`url(#${id}-h)`, "h"], [`url(#${id}-hx)`, "i"]]) marks.push(<rect key={`${key}${k}${o}`} x={x} y={k * size + gap / 2} width={n * size} height={size - gap} fill={fill} />)
      for (const [fill, key] of [[`url(#${id}-v)`, "v"], [`url(#${id}-vx)`, "w"]]) marks.push(<rect key={`${key}${k}${o}`} x={k * size + gap / 2} y={y} width={size - gap} height={n * size} fill={fill} />)
    }
  }
  // Along a strip: dark where it dives under, bright on the crown. Across it: a soft roll and a shadowed edge.
  const along = (tone: string) => [[0, dark], [0.2, tone], [0.5, light], [0.8, tone], [1, dark]].map(([at, c]) => <stop key={at} offset={at} style={{ stopColor: c as string }} />)
  const across = [[0, "rgb(40 20 0 / .3)"], [0.16, "rgb(40 20 0 / 0)"], [0.4, "rgb(255 250 220 / .16)"], [0.84, "rgb(40 20 0 / 0)"], [1, "rgb(40 20 0 / .38)"]].map(([at, c]) => <stop key={at} offset={at} style={{ stopColor: c as string }} />)
  return (
    <div className={className} style={{ position: "relative", overflow: "hidden", background: ground, ...style }}>
      <svg aria-hidden="true" width="100%" height="100%" style={{ position: "absolute", inset: 0, display: "block" }}>
        <defs>
          <linearGradient id={`${id}-h`} x1="0" y1="0" x2="1" y2="0">{along(color)}</linearGradient>
          <linearGradient id={`${id}-v`} x1="0" y1="0" x2="0" y2="1">{along(weft)}</linearGradient>
          <linearGradient id={`${id}-hx`} x1="0" y1="0" x2="0" y2="1">{across}</linearGradient>
          <linearGradient id={`${id}-vx`} x1="0" y1="0" x2="1" y2="0">{across}</linearGradient>
          <pattern id={id} width={w} height={h} patternUnits="userSpaceOnUse">{marks}</pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${id})`} />
      </svg>
      {children !== undefined && <div style={{ position: "relative" }}>{children}</div>}
    </div>
  )
}
