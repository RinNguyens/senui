// YellowWall: the weathered yellow lime-wash wall of Hội An and of colonial buildings, as a background. Uneven wash, rain streaks, patches where the paint has come off and a damp line near the ground, all drawn by SVG filters.
// From SenUI (https://senui.app/components/yellow-wall/), first published in vnlogos Studio. MIT.
import { useId, type CSSProperties, type ReactNode } from "react"

/** The three yellows: turmeric of Hội An, the paler cream of colonial offices, and an earthy ochre. */
export const WALL_TONES = { "hoi-an": "#e3a72f", "dong-duong": "#e8c873", dat: "#cf9a3c" } as const

// A filter primitive that turns one channel of noise into a flat colour with a noisy alpha: alpha = gain × noise + lift.
const ink = (r: number, g: number, b: number, gain: number, lift: number) => `0 0 0 0 ${r}  0 0 0 0 ${g}  0 0 0 0 ${b}  ${gain.toFixed(3)} 0 0 0 ${lift.toFixed(3)}`

export type YellowWallProps = {
  /** Which yellow. */
  tone?: keyof typeof WALL_TONES
  /** Your own wall colour, instead of a tone. */
  color?: string
  /** 0 is freshly painted, 1 has not been painted for decades. */
  age?: number
  /** How high the damp has risen, as a share of the height. 0 for a dry wall. */
  damp?: number
  /** Colour of the plaster under the paint. */
  under?: string
  /** A different seed stains and peels the wall differently. */
  seed?: number
  /** Content laid over the wall. */
  children?: ReactNode
  className?: string
  style?: CSSProperties
}

export function YellowWall({ tone = "hoi-an", color, age = 0.6, damp = 0.22, under = "#cdc6b6", seed = 4, children, className, style }: YellowWallProps) {
  const id = `sen-tuong-vang-${useId().replace(/[^a-z0-9]/gi, "")}`
  const wall = color ?? WALL_TONES[tone]
  // The filter needs the plaster colour as three numbers; anything that is not #rrggbb falls back to a light grey.
  const [r, g, b] = [1, 3, 5].map((i) => { const n = parseInt(under.slice(i, i + 2), 16); return Number.isNaN(n) ? 0.8 : n / 255 })
  const whole = { x: "0", y: "0", width: "100%", height: "100%", colorInterpolationFilters: "sRGB" as const }
  const cover = { width: "100%", height: "100%" }
  return (
    <div className={className} style={{ position: "relative", overflow: "hidden", background: wall, ...style }}>
      <svg aria-hidden="true" width="100%" height="100%" style={{ position: "absolute", inset: 0, display: "block" }}>
        <defs>
          {/* Lime wash never dries evenly: broad paler clouds. */}
          <filter id={`${id}-wash`} {...whole}>
            <feTurbulence type="fractalNoise" baseFrequency="0.006 0.009" numOctaves="3" seed={seed} />
            <feColorMatrix values={ink(1, 0.96, 0.8, 1.7 * age, -0.66 * age)} />
          </filter>
          {/* Rain: the noise is stretched tall, so the dirt runs down the wall in streaks. */}
          <filter id={`${id}-rain`} {...whole}>
            <feTurbulence type="fractalNoise" baseFrequency="0.02 0.0035" numOctaves="3" seed={seed + 3} />
            <feColorMatrix values={ink(0.3, 0.2, 0.09, 2.4 * age, -1.08 * age)} />
          </filter>
          <filter id={`${id}-grain`} {...whole}>
            <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed={seed + 5} />
            <feColorMatrix values={ink(0.2, 0.12, 0.04, 0.6, -0.2)} />
          </filter>
          {/* Peeling: the noise is cut off hard, so only its peaks become patches of bare plaster, each with a shadowed lip of paint on its upper left. */}
          <filter id={`${id}-peel`} {...whole}>
            <feTurbulence type="fractalNoise" baseFrequency="0.012 0.016" numOctaves="4" seed={seed + 9} />
            <feColorMatrix values={ink(r, g, b, 40, -40 * (0.71 - age * 0.13))} result="bare" />
            <feOffset in="bare" dx="1.5" dy="2" result="moved" />
            <feComposite in="bare" in2="moved" operator="out" />
            <feColorMatrix values="0 0 0 0 .2  0 0 0 0 .14  0 0 0 0 .08  0 0 0 .6 0" result="lip" />
            <feMerge><feMergeNode in="bare" /><feMergeNode in="lip" /></feMerge>
          </filter>
          {/* The straight top of the damp band is pushed about by noise into a tide line. */}
          <filter id={`${id}-damp`} x="-5%" y="-40%" width="110%" height="180%">
            <feTurbulence type="fractalNoise" baseFrequency="0.012 0.03" numOctaves="2" seed={seed + 13} />
            <feDisplacementMap in="SourceGraphic" scale="44" xChannelSelector="R" yChannelSelector="G" />
          </filter>
          <linearGradient id={`${id}-wet`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#4b4526" stopOpacity="0.46" />
            <stop offset="0.14" stopColor="#5a5230" stopOpacity="0.2" />
            <stop offset="0.6" stopColor="#474a2c" stopOpacity="0.42" />
            <stop offset="1" stopColor="#2c3322" stopOpacity="0.78" />
          </linearGradient>
          <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0.1" />
            <stop offset="1" stopColor="#3a2408" stopOpacity="0.16" />
          </linearGradient>
        </defs>
        <rect {...cover} fill={wall} />
        {age > 0 && <rect {...cover} filter={`url(#${id}-wash)`} />}
        {age > 0 && <rect {...cover} filter={`url(#${id}-rain)`} />}
        <rect {...cover} fill={`url(#${id}-sky)`} />
        {damp > 0 && <rect x="-5%" y={`${(1 - damp) * 100}%`} width="110%" height={`${damp * 100 + 10}%`} fill={`url(#${id}-wet)`} filter={`url(#${id}-damp)`} />}
        {age > 0 && <rect {...cover} filter={`url(#${id}-peel)`} />}
        <rect {...cover} filter={`url(#${id}-grain)`} />
      </svg>
      {children !== undefined && <div style={{ position: "relative" }}>{children}</div>}
    </div>
  )
}
