// LouvreShutters: a pair of louvred shutter doors (cửa chớp) in colonial green. Shut, the sun comes through the louvres in stripes; click and the two leaves swing away from you to show what is behind.
// From SenUI (https://senui.app/components/louvre-shutters/), first published in vnlogos Studio. MIT.
import { useState, type CSSProperties, type ReactNode } from "react"

// The leaves open away from the viewer, as from inside a room, so they never swing out over the page around them.
const css = `
.sen-cua-chop-leaf { position: absolute; top: 0; bottom: 0; width: 50%; display: flex; flex-direction: column; gap: 4%; padding: 8% 6%; border: 0; font: inherit; cursor: pointer; outline-offset: -4px; transition: transform 1s cubic-bezier(.3, .7, .2, 1.04), filter 1s; }
.sen-cua-chop-leaf[data-side="left"] { left: 0; transform-origin: 0 50%; }
.sen-cua-chop-leaf[data-side="right"] { right: 0; transform-origin: 100% 50%; transition-delay: .09s; }
.sen-cua-chop-leaf[data-open] { filter: brightness(.72); }
.sen-cua-chop-leaf[data-open][data-side="left"] { transform: rotateY(var(--sen-cua-chop-turn)); }
.sen-cua-chop-leaf[data-open][data-side="right"] { transform: rotateY(calc(-1 * var(--sen-cua-chop-turn))); }
.sen-cua-chop-sun { position: absolute; inset: 0; filter: blur(2.5px); mix-blend-mode: screen; transition: opacity .5s; animation: sen-cua-chop-sun 4.5s ease-in-out infinite alternate; }
.sen-cua-chop-leaf[data-open] .sen-cua-chop-sun { opacity: 0; animation: none; }
@keyframes sen-cua-chop-sun { 0% { opacity: .5; } 60% { opacity: .95; } 100% { opacity: .7; } }
@media (prefers-reduced-motion: reduce) { .sen-cua-chop-leaf { transition: none; } .sen-cua-chop-sun { animation: none; } }
`

export type LouvreShuttersProps = {
  /** What is behind the doors. */
  children?: ReactNode
  /** Controlled state. Leave it out and the doors open and shut on click. */
  open?: boolean
  /** Start with the doors open. */
  defaultOpen?: boolean
  /** Called when the doors open or shut. */
  onOpenChange?: (open: boolean) => void
  /** Colour of the paint. */
  color?: string
  /** Colour of the daylight in the gaps. */
  light?: string
  /** Height of one louvre in px. */
  slat?: number
  /** How far each leaf swings, in degrees. */
  angle?: number
  /** What a screen reader says for the doors. */
  ariaLabel?: string
  className?: string
  style?: CSSProperties
}

export function LouvreShutters({ children, open, defaultOpen = false, onOpenChange, color = "#3b7562", light = "#ffe2a3", slat = 11, angle = 76, ariaLabel = "Cửa chớp", className, style }: LouvreShuttersProps) {
  const [own, setOwn] = useState(defaultOpen)
  const isOpen = open ?? own
  const toggle = () => { setOwn(!isOpen); onOpenChange?.(!isOpen) }
  const mix = (share: number, to: string) => `color-mix(in srgb, ${color} ${share}%, ${to})`
  // One louvre from the top: the gap with the light in it, the shadow under the blade above, then the tilted blade.
  const blades = `linear-gradient(180deg, ${light} 0 15%, ${mix(35, "#000")} 15% 27%, ${mix(80, "#fff")} 27%, ${color} 58%, ${mix(68, "#000")} 100%) 0 0 / 100% ${slat}px`
  const rays = `linear-gradient(180deg, ${light} 0 15%, transparent 15%) 0 0 / 100% ${slat}px`
  const panel = (grow: number) => (
    <span style={{ position: "relative", flex: grow, display: "block", background: blades, boxShadow: `0 0 0 1px ${mix(60, "#000")}, inset 2px 3px 4px rgb(0 0 0 / .4)` }}>
      <span className="sen-cua-chop-sun" style={{ background: rays }} />
    </span>
  )
  const iron: CSSProperties = { position: "absolute", background: "#1f2623", borderRadius: 1 }
  return (
    <div className={className} style={{ position: "relative", overflow: "hidden", minHeight: 140, perspective: 900, "--sen-cua-chop-turn": `${angle}deg`, ...style } as CSSProperties}>
      <style href="sen-cua-chop" precedence="default">{css}</style>
      {children}
      {(["left", "right"] as const).map((side, i) => (
        <button key={side} type="button" className="sen-cua-chop-leaf" data-side={side} data-open={isOpen || undefined} aria-expanded={isOpen} aria-label={`${ariaLabel} ${i + 1}`} onClick={toggle}
          style={{ background: `linear-gradient(180deg, ${mix(92, "#fff")}, ${color} 30%, ${mix(86, "#000")})`, boxShadow: `inset 1px 0 0 ${mix(70, "#fff")}, inset -1px 0 0 ${mix(55, "#000")}, inset 0 0 0 1px ${mix(70, "#000")}` }}>
          {panel(3)}
          {panel(2)}
          {/* Two hinges on the wall side; the right leaf carries the bolt that holds the pair shut. */}
          {[14, 80].map((top) => <span key={top} aria-hidden="true" style={{ ...iron, [side]: 0, top: `${top}%`, width: 5, height: "6%" }} />)}
          {i === 1 && <span aria-hidden="true" style={{ ...iron, left: 2, top: "30%", width: 3, height: "40%", boxShadow: "3px 0 0 -1px rgb(0 0 0 / .25)" }} />}
          {i === 1 && <span aria-hidden="true" style={{ ...iron, left: 0, top: "calc(50% - 5px)", width: 7, height: 10, borderRadius: 3 }} />}
        </button>
      ))}
    </div>
  )
}
