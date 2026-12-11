// Lantern Rise: paper lanterns drifting up a night sky. Fills its parent.
import type { CSSProperties } from "react"
export type LanternRiseProps = { count?: number; speed?: number; color?: string; className?: string; style?: CSSProperties }

// A small integer hash, so the server render and the browser agree on every value.
const rand = (i: number, k: number) => {
  let h = Math.imul(i + 1, 374761393) ^ Math.imul(k + 1, 668265263)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return Math.round((((h ^ (h >>> 16)) >>> 0) / 4294967296) * 1000) / 1000
}

export function LanternRise({ count = 14, speed = 1, color = "#ff8a3d", className, style }: LanternRiseProps) {
  return (
    <div className={className} style={{ position: "absolute", inset: 0, overflow: "hidden", containerType: "size", background: "linear-gradient(#0a1020,#14233b 62%,#3a2a20)", ...style }}>
      <style>{`@keyframes sen-rise{from{transform:translate3d(0,0,0)}to{transform:translate3d(var(--dx),-135cqh,0)}}
@media (prefers-reduced-motion:reduce){.sen-lantern{animation-play-state:paused!important}}`}</style>
      {Array.from({ length: count }, (_, i) => {
        const size = 10 + rand(i, 1) * 18
        const dur = (14 + rand(i, 2) * 14) / speed
        return (
          <span
            key={i}
            className="sen-lantern"
            style={{
              position: "absolute", top: "105%", left: `${rand(i, 3) * 96}%`,
              width: size, height: size * 1.3, borderRadius: "42% 42% 30% 30%",
              background: `radial-gradient(circle at 50% 75%, #fff3c4, ${color} 55%, transparent 100%)`,
              boxShadow: `0 0 ${size}px ${color}`, opacity: 0.45 + rand(i, 4) * 0.55,
              ["--dx" as string]: `${(rand(i, 5) - 0.5) * 80}px`,
              animation: `sen-rise ${dur}s linear ${-rand(i, 6) * dur}s infinite`,
            }}
          />
        )
      })}
    </div>
  )
}
