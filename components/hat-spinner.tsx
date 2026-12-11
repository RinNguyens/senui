// Hat Spinner: a conical leaf hat seen from above, turning while something loads.
import type { CSSProperties } from "react"
export type HatSpinnerProps = { size?: number; speed?: number; color?: string; className?: string; style?: CSSProperties }

export function HatSpinner({ size = 72, speed = 1, color = "#b98a3e", className, style }: HatSpinnerProps) {
  return (
    <div className={className} style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", background: "#f6efe2", ...style }}>
      <style>{`@keyframes sen-spin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.sen-hat{animation-duration:8s!important}}`}</style>
      <svg role="img" aria-label="Loading" className="sen-hat" viewBox="-50 -50 100 100" width={size} height={size} style={{ animation: `sen-spin ${1.6 / speed}s linear infinite` }}>
        <circle r={46} fill="#f3dfb2" stroke={color} strokeWidth={2} />
        {[14, 24, 34].map((r) => <circle key={r} r={r} fill="none" stroke={color} strokeWidth={0.8} opacity={0.7} />)}
        {Array.from({ length: 16 }, (_, i) => (
          <line key={i} x2={46} stroke={color} strokeWidth={i === 0 ? 3 : 0.8} opacity={i === 0 ? 1 : 0.6} transform={`rotate(${i * 22.5})`} />
        ))}
        <circle r={3} fill={color} />
      </svg>
    </div>
  )
}
