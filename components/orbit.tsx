// Orbit: things set on one or more rings around a centre, each ring turning at its own speed while everything on it stays upright.
// From SenUI (https://senui.app/components/orbit/). MIT.
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react"

// A ring turns one way and each thing on it turns back the same amount, so it travels without tipping over.
const css = `
.sen-orbit{position:relative;flex:none}
.sen-orbit-ring{position:absolute;left:50%;top:50%;width:calc(var(--sen-orbit-r)*2);height:calc(var(--sen-orbit-r)*2);margin:calc(var(--sen-orbit-r)*-1);border-radius:50%;animation:sen-orbit-turn var(--sen-orbit-d) linear infinite}
.sen-orbit-ring[data-line]{box-shadow:inset 0 0 0 1px var(--sen-orbit-c)}
.sen-orbit-slot{position:absolute;left:50%;top:50%;width:0;height:0}
.sen-orbit-item{position:absolute;translate:-50% -50%;animation:sen-orbit-turn var(--sen-orbit-d) linear infinite reverse}
.sen-orbit-ring[data-back]{animation-direction:reverse}
.sen-orbit-ring[data-back] .sen-orbit-item{animation-direction:normal}
.sen-orbit[data-stop] :is(.sen-orbit-ring,.sen-orbit-item),.sen-orbit[data-hover]:hover :is(.sen-orbit-ring,.sen-orbit-item){animation-play-state:paused}
.sen-orbit-core{position:absolute;left:50%;top:50%;translate:-50% -50%}
@keyframes sen-orbit-turn{to{transform:rotate(1turn)}}
@media (prefers-reduced-motion:reduce){.sen-orbit-ring,.sen-orbit-item{animation:none}}
`

export type OrbitProps = {
  /** What travels: one array per ring, innermost first. */
  rings: ReactNode[][]
  /** What sits in the middle. */
  children?: ReactNode
  /** Radius of the innermost ring in px. */
  radius?: number
  /** Space between one ring and the next in px. */
  gap?: number
  /** Seconds the innermost ring takes to go round once; each ring further out is slower. */
  duration?: number
  /** Every other ring turns the other way. */
  alternate?: boolean
  /** Draw the rings as thin lines. */
  lines?: boolean
  /** Colour of the ring lines. */
  color?: string
  /** Multiplies the speed of every ring. */
  speed?: number
  /** Hold every ring where it is. */
  paused?: boolean
  /** Hold while the pointer is over it. */
  pauseOnHover?: boolean
  className?: string
  style?: CSSProperties
}

export function Orbit({ rings, children, radius = 80, gap = 56, duration = 24, alternate = true, lines = true, color = "color-mix(in srgb, currentColor 14%, transparent)", speed = 1, paused = false, pauseOnHover = false, className, style }: OrbitProps) {
  const box = useRef<HTMLDivElement>(null)
  const [off, setOff] = useState(false)
  useEffect(() => {
    const el = box.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setOff(!e.isIntersecting))
    io.observe(el)
    return () => io.disconnect()
  }, [])

  const outer = radius + Math.max(0, rings.length - 1) * gap
  return (
    <div ref={box} className={`sen-orbit ${className ?? ""}`} data-stop={paused || off || undefined} data-hover={pauseOnHover || undefined}
      style={{ width: outer * 2, height: outer * 2, ...style }}>
      <style href="sen-orbit" precedence="default">{css}</style>
      {rings.map((items, i) => {
        // Rings further out are slower, and each starts a little turned so things do not line up.
        const r = radius + i * gap, start = i * 37
        return (
          <div key={i} className="sen-orbit-ring" data-line={lines || undefined} data-back={(alternate && i % 2 === 1) || undefined}
            style={{ "--sen-orbit-r": `${r}px`, "--sen-orbit-d": `${(duration * (1 + i * 0.55)) / speed}s`, "--sen-orbit-c": color } as CSSProperties}>
            {items.map((item, j) => {
              const a = start + (360 * j) / items.length
              return (
                <div key={j} className="sen-orbit-slot" style={{ transform: `rotate(${a}deg) translateX(${r}px) rotate(${-a}deg)` }}>
                  <div className="sen-orbit-item">{item}</div>
                </div>
              )
            })}
          </div>
        )
      })}
      {children != null && <div className="sen-orbit-core">{children}</div>}
    </div>
  )
}
