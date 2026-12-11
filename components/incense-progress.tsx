// IncenseProgress: progress as an incense stick. It burns down as value rises, with an ember at the tip, a thread of smoke, and a curl of ash that grows and drops off now and then.
// From SenUI (https://senui.app/components/incense-progress/), first published in vnlogos Studio. MIT.
import { useEffect, useId, useRef, useState, type CSSProperties } from "react"

const css = `
.sen-nennhang-move { transition: transform .5s cubic-bezier(.3, .7, .3, 1); }
.sen-nennhang-coat { transform-box: fill-box; transform-origin: 50% 100%; }
.sen-nennhang-ember { transform-box: fill-box; transform-origin: center; animation: sen-nennhang-glow 1.7s ease-in-out infinite; }
.sen-nennhang-smoke { stroke-dasharray: 14 10; animation: sen-nennhang-rise 2.6s linear infinite; }
.sen-nennhang-fall { transform-box: fill-box; transform-origin: 50% 100%; animation: sen-nennhang-drop .9s cubic-bezier(.5, 0, .9, .5) both; }
@keyframes sen-nennhang-glow { 0%, 100% { opacity: .7; transform: scale(.88); } 50% { opacity: 1; transform: scale(1.15); } }
@keyframes sen-nennhang-rise { to { stroke-dashoffset: -48; } }
@keyframes sen-nennhang-drop { 0% { opacity: 1; } 25% { transform: translate(2px, 3px) rotate(24deg); opacity: 1; } 100% { transform: translate(7px, var(--sen-nennhang-fall)) rotate(80deg); opacity: 0; } }
@media (prefers-reduced-motion: reduce) {
  .sen-nennhang-move { transition: none; }
  .sen-nennhang-ember, .sen-nennhang-smoke { animation: none; }
  .sen-nennhang-fall { display: none; }
}
`

/** How far along a value is, from 0 to 1. */
export const burnt = (value: number, max = 100) => (max > 0 ? Math.min(1, Math.max(0, value / max)) : 0)

export type IncenseProgressProps = {
  /** How much is done, from 0 to max. */
  value: number
  /** The value at which the stick has burnt down to its red foot. */
  max?: number
  /** Height in px. The stick is always 48 px wide. */
  height?: number
  /** Colour of the incense coat. */
  color?: string
  /** Colour of the dyed bamboo foot. */
  foot?: string
  /** Colour of the ember. */
  ember?: string
  /** How many px of ash build up before the curl drops off. */
  ash?: number
  /** Draw the thread of smoke. */
  smoke?: boolean
  /** What a screen reader calls this progress bar. */
  ariaLabel?: string
  className?: string
  style?: CSSProperties
}

export function IncenseProgress({ value, max = 100, height = 200, color = "#b08a4a", foot = "#c22a4f", ember = "#ff7a2e", ash = 18, smoke = true, ariaLabel = "Tiến độ", className, style }: IncenseProgressProps) {
  const id = `sen-nennhang-${useId().replace(/[^a-z0-9]/gi, "")}`
  const H = height, x = 24
  // From the bottom: a bare foot, the coat that burns, and room above for the smoke.
  const footTop = H * 0.76, coat = H * 0.54, top = footTop - coat
  const k = burnt(value, max), gone = k * coat
  const lit = k > 0 && k < 1
  const step = Math.max(6, ash)
  const piles = Math.floor(gone / step)
  const a = k >= 1 ? 3 : gone - piles * step
  const curl = (len: number) => `M0 0q${(len * 0.08).toFixed(1)} ${(-len * 0.6).toFixed(1)} ${(len * 0.42).toFixed(1)} ${(-len * 0.86).toFixed(1)}`

  // Every time another length of ash is complete, the old curl lets go.
  const [drops, setDrops] = useState(0)
  const before = useRef(piles)
  useEffect(() => {
    if (piles > before.current) setDrops((d) => d + 1)
    before.current = piles
  }, [piles])

  return (
    <svg className={className} role="progressbar" aria-label={ariaLabel} aria-valuemin={0} aria-valuemax={max} aria-valuenow={Math.round(k * max)}
      width={48} height={H} viewBox={`0 0 48 ${H}`} style={{ display: "block", overflow: "visible", ...style }} fill="none" strokeLinecap="round">
      <style href="sen-nennhang" precedence="default">{css}</style>
      <defs>
        <radialGradient id={`${id}-g`}><stop offset="0" stopColor={ember} stopOpacity=".9" /><stop offset="1" stopColor={ember} stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}-s`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={-H * 0.2}><stop offset="0" stopColor="currentColor" stopOpacity=".5" /><stop offset="1" stopColor="currentColor" stopOpacity="0" /></linearGradient>
      </defs>
      <rect x={x - 0.9} y={footTop - 1} width={1.8} height={H - footTop} rx={0.9} fill={foot} />
      <rect className="sen-nennhang-move sen-nennhang-coat" x={x - 1.9} y={top} width={3.8} height={coat} fill={color} style={{ transform: `scaleY(${(1 - k).toFixed(4)})` }} />
      <g className="sen-nennhang-move" style={{ transform: `translate(${x}px, ${(top + gone).toFixed(1)}px)` }}>
        {smoke && lit && <path className="sen-nennhang-smoke" d={`M0 ${-a - 3}c-4 ${-H * 0.03} 4 ${-H * 0.06} 0 ${-H * 0.09}s5 ${-H * 0.06} 2 ${-H * 0.1}`} stroke={`url(#${id}-s)`} strokeWidth={1.4} />}
        {drops > 0 && <path key={drops} className="sen-nennhang-fall" d={curl(step)} stroke="#a8a29a" strokeWidth={3} style={{ "--sen-nennhang-fall": `${Math.round(H - top - gone)}px` } as CSSProperties} />}
        {a > 0.5 && <path d={curl(a)} stroke="#a8a29a" strokeWidth={3} />}
        {lit && (
          <g className="sen-nennhang-ember">
            <circle r={8} fill={`url(#${id}-g)`} />
            <circle r={2.3} fill={ember} />
            <circle r={1} cy={-0.4} fill="#ffe2b0" />
          </g>
        )}
      </g>
    </svg>
  )
}
