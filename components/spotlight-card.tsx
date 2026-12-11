// Spotlight Card: a card lit by a soft light that follows the pointer, with its border glowing brighter where the light falls.
// From SenUI (https://senui.app/components/spotlight-card/). MIT.
import { useRef, type CSSProperties, type FocusEvent, type PointerEvent, type ReactNode } from "react"

const css = `
@property --sen-spot-x { syntax: "<length-percentage>"; inherits: true; initial-value: 50%; }
@property --sen-spot-y { syntax: "<length-percentage>"; inherits: true; initial-value: 50%; }
.sen-spot { position: relative; isolation: isolate; border-radius: var(--sen-spot-radius, 16px); border: 1px solid var(--sen-spot-line, rgba(128,128,128,.22)); background: var(--sen-spot-bg, rgba(128,128,128,.06)); }
.sen-spot[data-ease] { transition: --sen-spot-x .7s cubic-bezier(.3,.7,.2,1), --sen-spot-y .7s cubic-bezier(.3,.7,.2,1); }
.sen-spot::before, .sen-spot::after { content: ""; position: absolute; pointer-events: none; border-radius: inherit; opacity: var(--sen-spot-o, 0); transition: opacity .4s ease; }
.sen-spot::before { inset: 0; z-index: -1; background: radial-gradient(calc(var(--sen-spot-size) / 2) circle at var(--sen-spot-x) var(--sen-spot-y), color-mix(in srgb, var(--sen-spot-color) var(--sen-spot-fill), transparent), transparent 100%); }
.sen-spot[data-border]::after { inset: -1px; padding: 1px; background: radial-gradient(calc(var(--sen-spot-size) / 3) circle at calc(var(--sen-spot-x) + 1px) calc(var(--sen-spot-y) + 1px), var(--sen-spot-color), transparent 100%);
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); -webkit-mask-composite: xor; mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0); }
@media (prefers-reduced-motion: reduce) { .sen-spot, .sen-spot[data-ease], .sen-spot::before, .sen-spot::after { transition: none; } }
`

export type SpotlightCardProps = {
  /** What stands on the card. */
  children?: ReactNode
  /** Colour of the light. A --sen-spot-light set from CSS wins over it. */
  color?: string
  /** Diameter of the light in px. */
  size?: number
  /** How strong the light on the face of the card is, 0 to 1. */
  strength?: number
  /** Light up the border where the light falls. */
  border?: boolean
  /** Where the light rests when the pointer is away, as fractions of the card ([0.5, 0] is top centre). Leave out and it fades. */
  rest?: [number, number]
  className?: string
  style?: CSSProperties
}

export function SpotlightCard({ children, color = "#9db4ff", size = 360, strength = 0.16, border = true, rest, className, style }: SpotlightCardProps) {
  const ref = useRef<HTMLDivElement>(null)
  const set = (x: string, y: string, on: boolean, ease = false) => {
    const el = ref.current
    if (!el) return
    el.toggleAttribute("data-ease", ease)
    el.style.setProperty("--sen-spot-x", x)
    el.style.setProperty("--sen-spot-y", y)
    el.style.setProperty("--sen-spot-o", on ? "1" : "0")
  }
  const home = () => (rest ? set(`${rest[0] * 100}%`, `${rest[1] * 100}%`, true, true) : set("50%", "50%", false))
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    set(`${e.clientX - r.left}px`, `${e.clientY - r.top}px`, true)
  }
  // A keyboard user gets the light on whatever inside the card has focus.
  const focus = (e: FocusEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) return set("50%", "50%", true, true)
    const r = e.currentTarget.getBoundingClientRect(), t = e.target.getBoundingClientRect()
    set(`${t.left - r.left + t.width / 2}px`, `${t.top - r.top + t.height / 2}px`, true, true)
  }
  const blur = (e: FocusEvent<HTMLDivElement>) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) home() }
  return (
    <div ref={ref} className={`sen-spot${className ? " " + className : ""}`} data-border={border || undefined}
      onPointerMove={move} onPointerLeave={home} onFocus={focus} onBlur={blur}
      style={{
        "--sen-spot-color": `var(--sen-spot-light, ${color})`, "--sen-spot-size": `${size}px`, "--sen-spot-fill": `${Math.round(Math.max(0, Math.min(1, strength)) * 100)}%`,
        "--sen-spot-x": rest ? `${rest[0] * 100}%` : "50%", "--sen-spot-y": rest ? `${rest[1] * 100}%` : "50%", "--sen-spot-o": rest ? 1 : 0, ...style,
      } as CSSProperties}>
      <style href="sen-spotlight-card" precedence="default">{css}</style>
      {children}
    </div>
  )
}
