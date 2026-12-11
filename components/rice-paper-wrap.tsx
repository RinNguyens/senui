// RicePaperWrap: a sheet of rice paper. It rolls over whatever is inside to wrap it, or unrolls to show it, and what is wrapped shows faintly through the paper, as the shrimp do in a summer roll.
// From SenUI (https://senui.app/components/rice-paper-wrap/), first published in vnlogos Studio. MIT.
import { useState, type CSSProperties, type ReactNode } from "react"

export type RicePaperWrapProps = {
  /** What gets wrapped. */
  children: ReactNode
  /** Controlled state: true is wrapped. Leave it out and the roll keeps its own. */
  wrapped?: boolean
  /** Start wrapped. */
  defaultWrapped?: boolean
  onWrappedChange?: (wrapped: boolean) => void
  /** "hover" flips it while the pointer or the focus is inside, "click" toggles, "none" leaves it to `wrapped`. */
  trigger?: "hover" | "click" | "none"
  /** How much the paper hides: 0 is clear, 1 is opaque. */
  haze?: number
  /** How far the paper reaches past the content on every side, in px. */
  pad?: number
  /** Corner radius of the wrap in px. A large value gives the roll its round ends. */
  radius?: number
  /** Milliseconds one roll takes. */
  duration?: number
  /** Colour of the rice paper. */
  paper?: string
  /** Label of the toggle when `trigger` is "click". */
  ariaLabel?: string
  className?: string
  style?: CSSProperties
}

export function RicePaperWrap({ children, wrapped, defaultWrapped = true, onWrappedChange, trigger = "hover", haze = 0.6, pad = 8, radius = 18, duration = 750, paper = "#fbf7ea", ariaLabel = "Mở cuốn", className, style }: RicePaperWrapProps) {
  const [own, setOwn] = useState(defaultWrapped)
  const [over, setOver] = useState(false)
  const on = wrapped ?? (trigger === "hover" && over ? !own : own)
  const peek = (next: boolean) => { if (trigger !== "hover" || next === over) return; setOver(next); onWrappedChange?.(next ? !own : own) }
  const ease = `${duration}ms cubic-bezier(.45, 0, .2, 1)`
  const k = Math.max(0, Math.min(1, haze))
  // Bánh tráng keeps the criss-cross of the bamboo mat it dried on; the top is lit and the bottom shaded so the wrap reads as round.
  const weave = (deg: number) => `repeating-linear-gradient(${deg}deg, rgb(255 255 255 / .16) 0 1px, transparent 1px 6px)`
  return (
    <div className={className} style={{ position: "relative", display: "inline-block", ...style }}
      onPointerEnter={() => peek(true)} onPointerLeave={() => peek(false)} onFocus={() => peek(true)} onBlur={() => peek(false)}>
      <style href="sen-goi-cuon" precedence="default">{`@media (prefers-reduced-motion: reduce) { .sen-goicuon-move { transition: none !important; } }`}</style>
      {children}
      <div aria-hidden="true" className="sen-goicuon-move" style={{
        position: "absolute", inset: -pad, pointerEvents: "none", borderRadius: radius,
        background: `linear-gradient(180deg, rgb(255 255 255 / .5), rgb(255 255 255 / 0) 28%, rgb(60 40 10 / 0) 68%, rgb(60 40 10 / .16)), ${weave(45)}, ${weave(-45)}, color-mix(in srgb, ${paper} ${Math.round(k * 100)}%, transparent)`,
        backdropFilter: `blur(${(k * 2.5).toFixed(1)}px) saturate(${(1 - k * 0.35).toFixed(2)})`, WebkitBackdropFilter: `blur(${(k * 2.5).toFixed(1)}px) saturate(${(1 - k * 0.35).toFixed(2)})`,
        boxShadow: "inset 0 0 0 1px rgb(255 255 255 / .45), inset 0 -6px 10px -6px rgb(60 40 10 / .25)",
        clipPath: `inset(0 ${on ? 0 : 100}% 0 0 round ${radius}px)`, transition: `clip-path ${ease}`,
      }} />
      {/* The part of the sheet still rolled up. It travels with the edge and gets thinner as the paper pays out. */}
      <div aria-hidden="true" className="sen-goicuon-move" style={{
        position: "absolute", top: -pad - 2, bottom: -pad - 2, left: on ? `calc(100% + ${pad}px)` : `${-pad}px`, width: on ? 0 : Math.max(10, pad * 2), opacity: on ? 0 : 1,
        transform: "translateX(-50%)", pointerEvents: "none", borderRadius: 999,
        background: `linear-gradient(90deg, rgb(255 255 255 / .96), ${paper} 38%, color-mix(in srgb, ${paper} 62%, #6b5a3a))`,
        boxShadow: "3px 0 9px rgb(0 0 0 / .28), inset 0 0 0 1px rgb(255 255 255 / .5)",
        transition: `left ${ease}, width ${ease}, opacity ${duration * 0.3}ms linear ${on ? duration * 0.75 : 0}ms`,
      }} />
      {trigger === "click" && (
        <button type="button" aria-pressed={!on} aria-label={ariaLabel} onClick={() => { setOwn(!on); onWrappedChange?.(!on) }}
          style={{ position: "absolute", inset: -pad, width: `calc(100% + ${pad * 2}px)`, padding: 0, border: 0, borderRadius: radius, background: "none", cursor: "pointer" }} />
      )}
    </div>
  )
}
