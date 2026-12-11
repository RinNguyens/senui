// DripCoffee: phin drip coffee as a progress indicator. Drops fall from the filter into a glass that fills to `value` over a layer of condensed milk. Without a value it just keeps dripping.
// From SenUI (https://senui.app/components/drip-coffee/), first published in vnlogos Studio. MIT.
import { useId, type CSSProperties } from "react"

// A drop swells under the filter, lets go, speeds up and is gone at the surface, where a ring spreads.
// --f is the distance it falls, in drawing units, so the drop always lands on the coffee.
const css = `
.sen-phin-level { transition: transform .9s cubic-bezier(.3, .7, .3, 1); }
.sen-phin-drop { transform-box: fill-box; transform-origin: 50% 0; animation: sen-phin-drop var(--d) linear var(--dl) infinite both; }
.sen-phin-ring { transform-box: fill-box; transform-origin: 50% 50%; animation: sen-phin-ring var(--d) ease-out var(--dl) infinite both; }
@keyframes sen-phin-drop {
  0% { transform: translateY(0) scale(0); opacity: 1; }
  42% { transform: translateY(0) scale(1); opacity: 1; animation-timing-function: cubic-bezier(.55, 0, 1, .55); }
  68% { transform: translateY(calc(var(--f) * 1px)) scale(.85, 1.25); opacity: 1; }
  69%, 100% { transform: translateY(calc(var(--f) * 1px)) scale(0); opacity: 0; }
}
@keyframes sen-phin-ring { 0%, 67% { transform: scale(.12); opacity: 0; } 70% { opacity: .8; } 100% { transform: scale(1); opacity: 0; } }
@media (prefers-reduced-motion: reduce) {
  .sen-phin-level { transition: none; }
  .sen-phin-drop, .sen-phin-ring { animation: none; opacity: 0; }
}
`

export type DripCoffeeProps = {
  /** Progress from 0 to 1. Leave it out for an indeterminate drip. */
  value?: number
  /** Width in px. The drawing is a little under one and a half times as tall. */
  size?: number
  /** Colour of the coffee. */
  coffee?: string
  /** Colour of the condensed milk at the bottom. */
  milk?: string
  /** Colour of the filter. */
  metal?: string
  /** Seconds between drops. */
  pace?: number
  /** What a screen reader calls it. */
  label?: string
  className?: string
  style?: CSSProperties
}

export function DripCoffee({ value, size = 120, coffee = "#3b1e0f", milk = "#f4e4bf", metal = "#c3c7cc", pace = 1.5, label = "Cà phê đang nhỏ giọt", className, style }: DripCoffeeProps) {
  const id = `sen-phin-${useId().replace(/[^a-z0-9]/gi, "")}`
  const v = value === undefined ? 0.3 : Math.max(0, Math.min(1, value))
  // The glass holds milk up to y 145; coffee rises from there to y 102, just under the filter.
  const surface = 145 - v * 43
  const done = value !== undefined && v >= 1
  const dark = `color-mix(in srgb, ${metal} 62%, #000)`, light = `color-mix(in srgb, ${metal} 35%, #fff)`
  return (
    <svg className={className} viewBox="0 0 120 172" width={size} height={(size * 172) / 120} style={{ display: "block", overflow: "visible", ...style }}
      role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={value === undefined ? undefined : Math.round(v * 100)}>
      <style href="sen-ca-phe-phin" precedence="default">{css}</style>
      <defs>
        <linearGradient id={`${id}-m`} x1="0" x2="1">
          <stop offset="0" stopColor={dark} /><stop offset=".3" stopColor={light} /><stop offset=".55" stopColor={metal} /><stop offset="1" stopColor={dark} />
        </linearGradient>
        <linearGradient id={`${id}-b`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor={milk} /><stop offset="1" stopColor={milk} stopOpacity="0" />
        </linearGradient>
        <clipPath id={`${id}-c`}><path d="M32 94H88L82.6 159Q82.4 161 80.4 161H39.6Q37.6 161 37.4 159Z" /></clipPath>
      </defs>
      {/* Inside the glass: coffee that slides up, the milk it sits on, and the band where the two bleed together. */}
      <g clipPath={`url(#${id}-c)`}>
        <g className="sen-phin-level" style={{ transform: `translateY(${surface.toFixed(1)}px)` }}>
          <rect x="28" y="0" width="64" height="80" fill={coffee} />
          <rect x="28" y="0" width="64" height="2.2" fill="#fff" opacity=".14" />
          {!done && [0, 1].map((n) => (
            <ellipse key={n} className="sen-phin-ring" cx="60" cy="1.4" rx="13" ry="2.4" fill="none" stroke={milk} strokeWidth=".9"
              style={{ "--d": `${pace}s`, "--dl": `${(-n * pace) / 2}s` } as CSSProperties} />
          ))}
        </g>
        <rect x="28" y="145" width="64" height="20" fill={milk} />
        <rect x="28" y="136" width="64" height="9.5" fill={`url(#${id}-b)`} opacity={v > 0.04 ? 0.85 : 0} />
      </g>
      {!done && [0, 1].map((n) => (
        <path key={n} className="sen-phin-drop" d="M60 95.5c1.6 2.4 2.3 3.6 2.3 4.7a2.3 2.3 0 0 1-4.6 0c0-1.1.7-2.3 2.3-4.7Z" fill={coffee}
          style={{ "--d": `${pace}s`, "--dl": `${(-n * pace) / 2}s`, "--f": (surface - 100).toFixed(1) } as CSSProperties} />
      ))}
      {/* The glass, drawn over its contents so the rim and the highlight sit in front. */}
      <g aria-hidden="true" fill="none" stroke="currentColor">
        <path d="M30 92 36.2 160.4Q36.6 164 40.2 164H79.8Q83.4 164 83.8 160.4L90 92" strokeWidth="1.6" opacity=".55" />
        <path d="M37.5 104 41 152" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" opacity=".28" />
      </g>
      {/* The phin: lid and knob, the chamber, the wide plate that rests on the rim, the strainer that dips in. */}
      <g aria-hidden="true">
        <rect x="46" y="90" width="28" height="5.5" rx="1.5" fill={dark} />
        <rect x="20" y="85.5" width="80" height="5.5" rx="2.75" fill={`url(#${id}-m)`} />
        <path d="M41 47H79L77.5 85.5H42.5Z" fill={`url(#${id}-m)`} />
        <path d="M41.4 52.5H78.6M42.3 80.5H77.7" stroke={dark} strokeWidth=".8" opacity=".6" />
        <path d="M37 47Q37 41.5 60 41.5T83 47Q83 48.6 81 48.6H39Q37 48.6 37 47Z" fill={`url(#${id}-m)`} />
        <rect x="56" y="35" width="8" height="7" rx="2" fill={`url(#${id}-m)`} />
        <path d="M24 87.2H96" stroke="#fff" strokeWidth=".8" opacity=".5" strokeLinecap="round" />
      </g>
    </svg>
  )
}
