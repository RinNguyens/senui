// PartySpeaker: the portable party speaker of every Vietnamese street party. The cone pumps to a bpm, the LED ring cycles through its colours, and whatever stands beside it shakes with the bass.
// From SenUI (https://senui.app/components/party-speaker/), first published in vnlogos Studio. MIT.
import { useId, type CSSProperties, type ReactNode } from "react"

const css = `
.sen-loa-keo-cone, .sen-loa-keo-led { transform-box: fill-box; transform-origin: center; }
.sen-loa-keo[data-on] .sen-loa-keo-cone { animation: sen-loa-keo-pump var(--sen-beat) cubic-bezier(.1, .7, .3, 1) infinite; }
.sen-loa-keo[data-on] .sen-loa-keo-led { animation: sen-loa-keo-hue calc(var(--sen-beat) * 8) linear infinite, sen-loa-keo-flash var(--sen-beat) ease-out infinite; }
.sen-loa-keo[data-on] .sen-loa-keo-box { animation: sen-loa-keo-thump var(--sen-beat) cubic-bezier(.1, .7, .3, 1) infinite; transform-origin: 50% 100%; }
.sen-loa-keo[data-on] .sen-loa-keo-shake { animation: sen-loa-keo-shake var(--sen-beat) cubic-bezier(.1, .7, .3, 1) infinite; }
.sen-loa-keo[data-on] .sen-loa-keo-bar { animation: sen-loa-keo-bar calc(var(--sen-beat) * 2) ease-in-out infinite; transform-box: fill-box; transform-origin: 50% 100%; }
@keyframes sen-loa-keo-pump { 0% { transform: scale(1.12); } 45%, 100% { transform: scale(1); } }
@keyframes sen-loa-keo-thump { 0% { transform: scale(1.012, .988); } 40%, 100% { transform: none; } }
@keyframes sen-loa-keo-hue { to { filter: hue-rotate(360deg); } }
@keyframes sen-loa-keo-flash { 0% { opacity: 1; } 70%, 100% { opacity: .62; } }
@keyframes sen-loa-keo-shake { 0% { transform: translate(-1.5px, -3px) rotate(-.7deg); } 14% { transform: translate(1.2px, 1px) rotate(.5deg); } 28% { transform: translate(-.6px, -.5px) rotate(-.2deg); } 45%, 100% { transform: none; } }
@keyframes sen-loa-keo-bar { 0%, 100% { transform: scaleY(.35); } 50% { transform: scaleY(1); } }
@media (prefers-reduced-motion: reduce) { .sen-loa-keo[data-on] :is(.sen-loa-keo-cone, .sen-loa-keo-led, .sen-loa-keo-box, .sen-loa-keo-shake, .sen-loa-keo-bar) { animation: none; } }
`

export type PartySpeakerProps = {
  /** Beats per minute of the bass. */
  bpm?: number
  /** Height of the speaker in px. */
  size?: number
  /** Colour of the cabinet. */
  color?: string
  /** Set to false to switch it off. */
  playing?: boolean
  /** Whatever stands beside the speaker and shakes with it. */
  children?: ReactNode
  /** What a screen reader says for the drawing. */
  label?: string
  className?: string
  style?: CSSProperties
}

const LEDS = 20

export function PartySpeaker({ bpm = 128, size = 170, color = "#1c1c22", playing = true, children, label = "Loa kéo", className, style }: PartySpeakerProps) {
  const id = `sen-loa-keo-${useId().replace(/[^a-z0-9]/gi, "")}`
  const trim = `color-mix(in srgb, ${color} 70%, #9aa0b0)`
  const cone = (cx: number, cy: number, r: number) => (
    <g>
      <circle cx={cx} cy={cy} r={r} fill="#08080a" />
      <g className="sen-loa-keo-cone">
        <circle cx={cx} cy={cy} r={r * 0.84} fill={`url(#${id})`} />
        <circle cx={cx} cy={cy} r={r * 0.84} fill="none" stroke="#000" strokeOpacity={0.5} strokeWidth={r * 0.1} />
        <circle cx={cx} cy={cy} r={r * 0.3} fill="#17171c" stroke="#4a4a55" strokeWidth={0.6} />
        <path d={`M${cx - r * 0.16} ${cy - r * 0.12}a${r * 0.2} ${r * 0.2} 0 0 1 ${r * 0.2} -${r * 0.1}`} fill="none" stroke="#fff" strokeOpacity={0.5} strokeWidth={0.7} strokeLinecap="round" />
      </g>
    </g>
  )
  return (
    <div className={`sen-loa-keo${className ? ` ${className}` : ""}`} data-on={playing || undefined}
      style={{ display: "inline-flex", alignItems: "flex-end", gap: size * 0.1, "--sen-beat": `${(60 / Math.max(30, bpm)).toFixed(3)}s`, ...style } as CSSProperties}>
      <style href="sen-loa-keo" precedence="default">{css}</style>
      <svg role="img" aria-label={label} viewBox="0 0 100 170" width={size * (100 / 170)} height={size} style={{ display: "block", flex: "none", overflow: "visible" }}>
        <defs>
          <radialGradient id={id} cx="42%" cy="38%" r="70%"><stop offset="0" stopColor="#5a5a66" /><stop offset=".6" stopColor="#2b2b33" /><stop offset="1" stopColor="#121216" /></radialGradient>
        </defs>
        {/* The pull handle, the wheels it rolls on, then the cabinet. */}
        <path d="M36 24V5Q36 2 39 2H61Q64 2 64 5V24" fill="none" stroke={trim} strokeWidth={3} />
        <circle cx={23} cy={160} r={8} fill="#0c0c0e" /><circle cx={77} cy={160} r={8} fill="#0c0c0e" />
        <circle cx={23} cy={160} r={3} fill={trim} /><circle cx={77} cy={160} r={3} fill={trim} />
        <g className="sen-loa-keo-box">
          <rect x={13} y={20} width={74} height={140} rx={7} fill={color} />
          <rect x={13.6} y={20.6} width={72.8} height={138.8} rx={6.4} fill="none" stroke="#fff" strokeOpacity={0.14} strokeWidth={1.2} />
          <path d="M13 96h-3v22h3M87 96h3v22h-3" fill="none" stroke={trim} strokeWidth={2} />
          {/* The panel: a small lit display with level bars, and the knobs nobody leaves alone. */}
          <rect x={22} y={27} width={56} height={15} rx={2.5} fill="#0a0a0d" />
          <rect x={25} y={30} width={22} height={9} rx={1} fill="#10261c" />
          {[0, 1, 2, 3, 4].map((i) => <rect key={i} className="sen-loa-keo-bar" x={27 + i * 3.8} y={31.5} width={2.4} height={6} fill="#4dffa6" style={{ animationDelay: `${-i * 0.37}s` }} />)}
          {[55, 63.5, 72].map((x) => <g key={x}><circle cx={x} cy={34.5} r={3} fill="#2a2a32" stroke={trim} strokeWidth={0.7} /><path d={`M${x} 34.5v-2.4`} stroke="#ff5a4d" strokeWidth={0.9} strokeLinecap="round" /></g>)}
          {cone(50, 60, 11)}
          {cone(50, 113, 31)}
          <g className="sen-loa-keo-led">
            {Array.from({ length: LEDS }, (_, i) => {
              const a = (i / LEDS) * Math.PI * 2
              return <circle key={i} cx={(50 + Math.cos(a) * 34.5).toFixed(2)} cy={(113 + Math.sin(a) * 34.5).toFixed(2)} r={1.7} fill={`hsl(${Math.round((i / LEDS) * 360)} 100% 62%)`} />
            })}
          </g>
        </g>
      </svg>
      {children !== undefined && <div className="sen-loa-keo-shake">{children}</div>}
    </div>
  )
}
