// RollerShutter: a roller shutter (cửa cuốn). The slats run up into the box above the door with a small bounce at the top and show what is behind; they come down with a thud.
// From SenUI (https://senui.app/components/roller-shutter/), first published in vnlogos Studio. MIT.
import { useState, type CSSProperties, type ReactNode } from "react"

// Going up the motor overshoots and settles. Coming down it gathers speed and bounces once on the floor.
const css = `
.sen-cua-cuon-door { position: absolute; inset: 0; display: flex; flex-direction: column; width: 100%; padding: 0; border: 0; background: none; font: inherit; cursor: pointer; outline-offset: -4px;
  transition: transform .8s cubic-bezier(.55, 0, .85, .5); transition-timing-function: linear(0, .1 25%, .42 55%, 1 80%, .972 87%, 1 94%, .992 97%, 1); }
.sen-cua-cuon-door[data-open] { transform: translateY(calc(-100% + var(--sen-cua-cuon-rest))); transition: transform .95s cubic-bezier(.3, 1.22, .5, 1); }
@media (prefers-reduced-motion: reduce) { .sen-cua-cuon-door, .sen-cua-cuon-door[data-open] { transition: none; } }
`

export type RollerShutterProps = {
  /** What is behind the shutter. */
  children?: ReactNode
  /** Controlled state. Leave it out and the shutter rolls on click. */
  open?: boolean
  /** Start rolled up. */
  defaultOpen?: boolean
  /** Called when the shutter goes up or comes down. */
  onOpenChange?: (open: boolean) => void
  /** Colour of the slats. */
  color?: string
  /** Height of one slat in px. */
  slat?: number
  /** Words stencilled on the shutter, as people do. */
  label?: string
  /** Colour of those words. */
  ink?: string
  /** What a screen reader says for the shutter. */
  ariaLabel?: string
  className?: string
  style?: CSSProperties
}

export function RollerShutter({ children, open, defaultOpen = false, onOpenChange, color = "#aab6b9", slat = 16, label, ink = "#a3231c", ariaLabel = "Cửa cuốn", className, style }: RollerShutterProps) {
  const [own, setOwn] = useState(defaultOpen)
  const isOpen = open ?? own
  const toggle = () => { setOwn(!isOpen); onOpenChange?.(!isOpen) }
  const mix = (share: number, to: string) => `color-mix(in srgb, ${color} ${share}%, ${to})`
  const box = Math.round(slat * 1.35), bar = Math.round(slat * 0.8)
  // One slat: a lit lip, the curved face, then the dark groove where it hooks into the next.
  const face = `linear-gradient(180deg, ${mix(72, "#fff")} 0, ${color} 24%, ${color} 56%, ${mix(74, "#000")} 84%, ${mix(42, "#000")} 93%, ${mix(42, "#000")} 100%)`
  const slot: CSSProperties = { width: "9%", minWidth: 14, height: "34%", borderRadius: 99, background: mix(35, "#000"), boxShadow: "inset 0 1px 1px rgb(0 0 0 / .5)" }
  return (
    <div className={className} style={{ position: "relative", overflow: "hidden", minHeight: 120, "--sen-cua-cuon-rest": `${box + bar}px`, ...style } as CSSProperties}>
      <style href="sen-cua-cuon" precedence="default">{css}</style>
      {children}
      <button type="button" className="sen-cua-cuon-door" data-open={isOpen || undefined} aria-expanded={isOpen} aria-label={ariaLabel} onClick={toggle}>
        <span style={{ flex: 1, display: "grid", placeItems: "center", background: `${face} 0 100% / 100% ${slat}px`, boxShadow: "inset 0 0 40px rgb(0 0 0 / .12)" }}>
          {label && <span style={{ maxWidth: "86%", color: ink, opacity: 0.78, mixBlendMode: "multiply", font: `800 ${slat * 1.5}px/${slat * 2}px "Arial Narrow", "Helvetica Neue", Arial, sans-serif`, letterSpacing: ".08em", textTransform: "uppercase", textAlign: "center" }}>{label}</span>}
        </span>
        {/* The bottom bar: two finger slots, the lock in the middle, a rubber seal underneath. */}
        <span aria-hidden="true" style={{ height: bar, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 18%", background: `linear-gradient(180deg, ${mix(80, "#fff")}, ${mix(70, "#000")})`, borderBottom: "2px solid #1b1b1b" }}>
          <span style={slot} />
          <span style={{ width: bar * 0.42, height: bar * 0.42, borderRadius: "50%", background: "#1b1b1b", boxShadow: `0 0 0 1.5px ${mix(60, "#fff")}` }} />
          <span style={slot} />
        </span>
      </button>
      {/* The guide rails at the sides and the box the shutter rolls into. */}
      {(["left", "right"] as const).map((s) => <div key={s} aria-hidden="true" style={{ position: "absolute", top: 0, bottom: 0, [s]: 0, width: 5, background: mix(52, "#000"), pointerEvents: "none" }} />)}
      <div aria-hidden="true" style={{ position: "absolute", left: 0, right: 0, top: 0, height: box, background: `linear-gradient(180deg, ${mix(70, "#000")}, ${mix(88, "#000")} 60%, ${mix(60, "#000")})`, boxShadow: "0 2px 4px rgb(0 0 0 / .45)", pointerEvents: "none" }} />
    </div>
  )
}
