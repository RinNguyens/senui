// DiamondLattice: the lemon-flower lattice (hoa chanh) of temple doors and altar screens. Diagonal slats cross in diamonds, and a four-petal flower sits on every crossing.
// From SenUI (https://senui.app/components/diamond-lattice/), first published in vnlogos Studio. MIT.
import { useId, type CSSProperties, type ReactNode } from "react"

// One pointed petal from the centre of a flower towards the top; the other three are turns of it.
const PETAL = "M0 -5C7.5 -11 8 -20 0 -31C-8 -20 -7.5 -11 0 -5Z"

export type DiamondLatticeProps = {
  /** Size of one diamond of the lattice, in px. */
  scale?: number
  /** Colour of the slats. */
  color?: string
  /** Colour of the flowers. */
  petal?: string
  /** What shows through the openings. */
  ground?: string
  /** Width of a slat, as a share of the diamond. */
  bar?: number
  /** Content laid over the lattice. */
  children?: ReactNode
  className?: string
  style?: CSSProperties
}

export function DiamondLattice({ scale = 64, color = "#9a3324", petal = "#d9a640", ground = "#1a0d09", bar = 0.1, children, className, style }: DiamondLatticeProps) {
  const id = `sen-hoa-chanh-${useId().replace(/[^a-z0-9]/gi, "")}`
  const w = bar * 100
  // The tile is 100 × 100 with slats on both diagonals. Lines run past the corners so the joints close.
  const slats = "M-10 -10L110 110M110 -10L-10 110"
  const flower = (x: number, y: number) => (
    <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
      {[0, 90, 180, 270].map((a) => (
        <g key={a} transform={`rotate(${a})`}>
          <path d={PETAL} fill="rgb(0 0 0 / .45)" transform="translate(1.6 2.2)" />
          <path d={PETAL} fill={petal} />
          {/* The side away from the light, and the crease down the middle of the petal. */}
          <path d="M0 -5C7.5 -11 8 -20 0 -31Z" fill="rgb(0 0 0 / .16)" />
          <path d="M0 -9V-26" stroke="rgb(0 0 0 / .3)" strokeWidth={1} />
        </g>
      ))}
      <circle r={6.5} fill={petal} stroke="rgb(0 0 0 / .35)" strokeWidth={1} />
      <circle r={2.6} fill="rgb(0 0 0 / .3)" />
      <circle cx={-1.6} cy={-1.8} r={1.5} fill="rgb(255 255 255 / .45)" />
    </g>
  )
  return (
    <div className={className} style={{ position: "relative", overflow: "hidden", background: ground, ...style }}>
      <svg aria-hidden="true" width="100%" height="100%" style={{ position: "absolute", inset: 0, display: "block" }}>
        <defs>
          <pattern id={id} width={scale} height={scale} patternUnits="userSpaceOnUse" viewBox="0 0 100 100">
            {/* Shadow, slat, a lit edge and the groove carved along the middle: enough to read as wood, not as a drawn line. */}
            <path d={slats} stroke="rgb(0 0 0 / .5)" strokeWidth={w} transform="translate(2 3)" />
            <path d={slats} stroke={color} strokeWidth={w} />
            <path d={slats} stroke="rgb(255 255 255 / .16)" strokeWidth={w * 0.16} transform={`translate(0 ${-w * 0.52})`} />
            <path d={slats} stroke="rgb(0 0 0 / .32)" strokeWidth={w * 0.14} />
            {[[50, 50], [0, 0], [100, 0], [0, 100], [100, 100]].map(([x, y]) => flower(x, y))}
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${id})`} />
      </svg>
      {children !== undefined && <div style={{ position: "relative" }}>{children}</div>}
    </div>
  )
}
