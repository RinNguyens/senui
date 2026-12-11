// Monsoon Rain: slanted streaks of a Saigon afternoon downpour. Fills its parent.
import type { CSSProperties } from "react"
export type MonsoonRainProps = { density?: number; speed?: number; slant?: number; className?: string; style?: CSSProperties }

// A small integer hash, so the server render and the browser agree on every value.
const rand = (i: number, k: number) => {
  let h = Math.imul(i + 1, 374761393) ^ Math.imul(k + 1, 668265263)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return Math.round((((h ^ (h >>> 16)) >>> 0) / 4294967296) * 1000) / 1000
}

export function MonsoonRain({ density = 60, speed = 1, slant = 12, className, style }: MonsoonRainProps) {
  return (
    <div className={className} style={{ position: "absolute", inset: 0, overflow: "hidden", containerType: "size", background: "linear-gradient(#1c2a33,#2f4350)", ...style }}>
      <style>{`@keyframes sen-rain{from{transform:translate3d(0,-20cqh,0)}to{transform:translate3d(0,130cqh,0)}}
@media (prefers-reduced-motion:reduce){.sen-drop{animation-play-state:paused!important}}`}</style>
      <div style={{ position: "absolute", inset: "-20%", transform: `rotate(${slant}deg)` }}>
        {Array.from({ length: density }, (_, i) => {
          const dur = (0.5 + rand(i, 1) * 0.6) / speed
          return (
            <span
              key={i}
              className="sen-drop"
              style={{
                position: "absolute", top: 0, left: `${rand(i, 2) * 100}%`,
                width: 1, height: 18 + rand(i, 3) * 36,
                background: "linear-gradient(transparent,#cfe6f2)", opacity: 0.25 + rand(i, 4) * 0.5,
                animation: `sen-rain ${dur}s linear ${-rand(i, 5) * dur}s infinite`,
              }}
            />
          )
        })}
      </div>
    </div>
  )
}
