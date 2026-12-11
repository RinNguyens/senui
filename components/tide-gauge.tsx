// TideGauge: the flood tide as a gauge. The box fills with wavy brown water up to value percent, a staff gauge marks the level, and a lost sandal floats on top.
// From SenUI (https://senui.app/components/tide-gauge/), first published in vnlogos Studio. MIT.
import { type CSSProperties, type ReactNode } from "react"

const css = `
.sen-trieucuong-water { position: absolute; left: 0; right: 0; bottom: 0; transition: height 1s cubic-bezier(.3, .8, .3, 1); }
.sen-trieucuong-wave { position: absolute; left: 0; bottom: calc(100% - 1px); width: 200%; height: 12px; display: block; animation: sen-trieucuong-flow 7s linear infinite; }
.sen-trieucuong-drift { position: absolute; bottom: 100%; left: 14%; animation: sen-trieucuong-drift 17s ease-in-out infinite alternate; }
.sen-trieucuong-bob { display: block; transform: translateY(58%); animation: sen-trieucuong-bob 3.1s ease-in-out infinite alternate; }
@keyframes sen-trieucuong-flow { to { transform: translateX(-50%); } }
@keyframes sen-trieucuong-drift { to { left: 68%; } }
@keyframes sen-trieucuong-bob { from { transform: translateY(52%) rotate(-7deg); } to { transform: translateY(66%) rotate(5deg); } }
@media (prefers-reduced-motion: reduce) { .sen-trieucuong-water { transition: none; } .sen-trieucuong-wave, .sen-trieucuong-drift, .sen-trieucuong-bob { animation: none; } }
`
// Eight crests across a 200-unit strip: sliding it by half its width lands on the same picture.
const WAVE = `M0 5${Array.from({ length: 8 }, (_, i) => `Q${i * 25 + 6.25} 0 ${i * 25 + 12.5} 5T${i * 25 + 25} 5`).join("")}V10H0Z`

export type TideGaugeProps = {
  /** How high the water stands, from 0 to 100. */
  value: number
  /** Height of the box in px. */
  height?: number
  /** Colour of the water. */
  color?: string
  /** Colour of the sandal's strap. Pass "" for no sandal. */
  sandal?: string
  /** Draw the staff gauge down the left side. */
  gauge?: boolean
  /** How fast the surface moves. 0 stills it. */
  speed?: number
  /** What the gauge measures, for screen readers. */
  label?: string
  /** Content shown in front of the water. */
  children?: ReactNode
  className?: string
  style?: CSSProperties
}

export function TideGauge({ value, height = 180, color = "#8a6a45", sandal = "#2f6fb5", gauge = true, speed = 1, label = "Mực nước", children, className, style }: TideGaugeProps) {
  const v = Math.min(100, Math.max(0, value)), still = speed <= 0
  const pace = (s: number): CSSProperties => (still ? { animation: "none" } : { animationDuration: `${s / speed}s` })
  return (
    <div role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(v)} className={className}
      style={{ position: "relative", height, overflow: "hidden", borderRadius: 10, border: "1px solid color-mix(in srgb, currentColor 24%, transparent)", ...style }}>
      <style href="sen-trieucuong" precedence="default">{css}</style>
      <div className="sen-trieucuong-water" aria-hidden="true" style={{ height: `${v}%`, background: `linear-gradient(${color}, color-mix(in srgb, ${color} 62%, #1a120a))` }}>
        {/* Two surfaces sliding at different speeds: the paler one behind gives the water its chop. */}
        <svg className="sen-trieucuong-wave" viewBox="0 0 200 10" preserveAspectRatio="none" style={{ ...pace(11), animationDirection: "reverse", opacity: 0.45, height: 15 }}><path d={WAVE} fill={color} /></svg>
        {sandal !== "" && v > 0 && (
          <div className="sen-trieucuong-drift" style={pace(17)}>
            <svg className="sen-trieucuong-bob" viewBox="0 0 60 28" width={Math.max(30, height * 0.26)} style={pace(3.1)}>
              <path d="M4 18Q2 10 14 9Q30 6 46 8Q58 10 57 17Q56 23 44 23Q26 25 12 24Q5 23 4 18Z" fill="#b9ad95" />
              <path d="M4 15Q2 7 14 6Q30 3 46 5Q58 7 57 14Q56 20 44 20Q26 22 12 21Q5 20 4 15Z" fill="#efe8d6" />
              <path d="M45 11Q36 -2 23 8M45 11Q39 7 27 19" fill="none" stroke={sandal} strokeWidth="2.8" strokeLinecap="round" />
            </svg>
          </div>
        )}
        <svg className="sen-trieucuong-wave" viewBox="0 0 200 10" preserveAspectRatio="none" style={pace(7)}><path d={WAVE} fill={color} /></svg>
      </div>
      {gauge && (
        <div aria-hidden="true" style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 26, fontSize: 9, lineHeight: 1, fontVariantNumeric: "tabular-nums", opacity: 0.75 }}>
          {Array.from({ length: 21 }, (_, i) => (
            <span key={i} style={{ position: "absolute", left: 0, bottom: `${i * 5}%`, width: i % 5 ? 5 : 10, borderTop: "1px solid currentColor" }}>
              {i % 5 === 0 && i > 0 && i < 20 && <span style={{ position: "absolute", left: 13, top: -5 }}>{i * 5}</span>}
            </span>
          ))}
        </div>
      )}
      {children !== undefined && <div style={{ position: "relative", height: "100%" }}>{children}</div>}
    </div>
  )
}
