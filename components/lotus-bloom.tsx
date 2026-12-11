// Lotus Bloom: petals open from the centre, hold, and close again.
import type { CSSProperties } from "react"
export type LotusBloomProps = { petals?: number; speed?: number; color?: string; className?: string; style?: CSSProperties }

export function LotusBloom({ petals = 12, speed = 1, color = "#e8588a", className, style }: LotusBloomProps) {
  return (
    <div className={className} style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", background: "#f6efe2", ...style }}>
      <style>{`@keyframes sen-bloom{0%,10%{transform:rotate(var(--a)) scale(.15);opacity:0}45%,80%{transform:rotate(var(--a)) scale(1);opacity:.9}100%{transform:rotate(var(--a)) scale(.15);opacity:0}}
@media (prefers-reduced-motion:reduce){.sen-petal{animation:none!important;transform:rotate(var(--a))!important;opacity:.9}}`}</style>
      <svg viewBox="-100 -100 200 200" style={{ height: "78%", maxWidth: "78%" }} aria-hidden="true">
        {Array.from({ length: petals }, (_, i) => (
          <path
            key={i}
            className="sen-petal"
            d="M0 0C-22 -30 -18 -66 0 -88C18 -66 22 -30 0 0Z"
            fill={color}
            stroke="#fff"
            strokeWidth={1}
            style={{ ["--a" as string]: `${(360 / petals) * i}deg`, transformOrigin: "0 0", animation: `sen-bloom ${5 / speed}s ease-in-out ${(i * 0.08) / speed}s infinite` }}
          />
        ))}
        <circle r={9} fill="#f2b632" />
      </svg>
    </div>
  )
}
