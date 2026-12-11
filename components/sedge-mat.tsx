// SedgeMat: a woven sedge mat (chiếu cói) as a background. Sedge strands go over and under the jute warp, and the two ends carry the dyed stripes and the row of diamonds every such mat has.
// From SenUI (https://senui.app/components/sedge-mat/), first published in vnlogos Studio. MIT.
import { useId, useMemo, type CSSProperties, type ReactNode } from "react"

function rng(seed: number) {
  let a = (seed * 2654435761) >>> 0
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}

export type SedgeMatProps = {
  /** Colour of the dry sedge. */
  color?: string
  /** The two dyes of the border: the broad stripes and diamonds, then the thin lines. */
  stripes?: [string, string]
  /** Thickness of one sedge strand in px. */
  strand?: number
  /** Distance between two warp threads in px. */
  warp?: number
  /** Weave the border at the top and bottom ends. */
  border?: boolean
  /** A different seed tints different strands. */
  seed?: number
  /** Content laid on the mat. */
  children?: ReactNode
  className?: string
  style?: CSSProperties
}

export function SedgeMat({ color = "#d8c48e", stripes = ["#b3332b", "#2e7a55"], strand = 4, warp = 16, border = true, seed = 1, children, className, style }: SedgeMatProps) {
  const id = `sen-chieu-coi-${useId().replace(/[^a-z0-9]/gi, "")}`
  const u = strand, [red, green] = stripes
  // No two strands of sedge dry to the same colour: a tall tile tints some of them.
  const odd = useMemo(() => { const rand = rng(seed); return Array.from({ length: 12 }, () => ({ row: Math.floor(rand() * 29), dark: rand() < 0.6, a: 0.05 + rand() * 0.1 })) }, [seed])
  // One end of the mat, from the edge inwards. The other end is the same thing mirrored.
  const end = (key: string) => (
    <g key={key} fillOpacity={0.92}>
      <rect y={3 * u} width="100%" height={2 * u} fill={red} />
      <rect y={6 * u} width="100%" height={u} fill={green} />
      <rect y={8 * u} width="100%" height={5 * u} fill={`url(#${id}-tram)`} />
      <rect y={14 * u} width="100%" height={u} fill={green} />
      <rect y={16 * u} width="100%" height={2 * u} fill={red} />
    </g>
  )
  return (
    <div className={className} style={{ position: "relative", overflow: "hidden", background: color, ...style }}>
      <svg aria-hidden="true" width="100%" height="100%" style={{ position: "absolute", inset: 0, display: "block" }}>
        <defs>
          {/* Two strands make one repeat: each has a lit top and a shaded bottom, and the warp thread crosses over them in turn. */}
          <pattern id={`${id}-dan`} width={warp * 2} height={u * 2} patternUnits="userSpaceOnUse">
            {[0, 1].map((r) => (
              <g key={r}>
                <rect y={r * u} width={warp * 2} height={Math.max(0.6, u * 0.22)} fill="#fff" fillOpacity={0.22} />
                <rect y={(r + 1) * u - Math.max(0.6, u * 0.25)} width={warp * 2} height={Math.max(0.6, u * 0.25)} fill="#000" fillOpacity={0.24} />
                <rect x={r * warp + warp / 2 - 4} y={r * u} width={8} height={u} fill="#000" fillOpacity={0.09} />
                <rect x={r * warp + warp / 2 - 1.25} y={r * u} width={2.5} height={u} rx={1} fill="#6b4f2c" fillOpacity={0.7} />
              </g>
            ))}
          </pattern>
          <pattern id={`${id}-soi`} width={warp * 7} height={u * 29} patternUnits="userSpaceOnUse">
            {odd.map((s, i) => <rect key={i} y={s.row * u} width={warp * 7} height={u} fill={s.dark ? "#5a3d12" : "#fff"} fillOpacity={s.a} />)}
          </pattern>
          <pattern id={`${id}-tram`} y={8 * u} width={6 * u} height={5 * u} patternUnits="userSpaceOnUse">
            <path d={`M${0.5 * u} ${2.5 * u}L${3 * u} 0L${5.5 * u} ${2.5 * u}L${3 * u} ${5 * u}Z`} fill={red} />
            <path d={`M${2 * u} ${2.5 * u}L${3 * u} ${1.5 * u}L${4 * u} ${2.5 * u}L${3 * u} ${3.5 * u}Z`} fill={color} />
            <rect x={-0.5 * u} y={2 * u} width={u} height={u} fill={green} />
            <rect x={5.5 * u} y={2 * u} width={u} height={u} fill={green} />
          </pattern>
        </defs>
        {border && end("top")}
        {border && <svg y="100%" overflow="visible"><g transform="scale(1 -1)">{end("bottom")}</g></svg>}
        <rect width="100%" height="100%" fill={`url(#${id}-soi)`} />
        <rect width="100%" height="100%" fill={`url(#${id}-dan)`} />
      </svg>
      {children !== undefined && <div style={{ position: "relative" }}>{children}</div>}
    </div>
  )
}
