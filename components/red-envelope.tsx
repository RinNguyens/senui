// RedEnvelope: a red envelope (lì xì). Tap it and the flap lifts, then whatever you put inside slides out: a voucher, a wish, a discount code.
// From SenUI (https://senui.app/components/red-envelope/), first published in vnlogos Studio. MIT.
import { useState, type CSSProperties, type ReactNode } from "react"

export type RedEnvelopeProps = {
  /** What is inside the envelope. */
  children: ReactNode
  /** The word on the gold medallion. */
  label?: string
  /** Width in px. The envelope is a little under one and a half times as tall. */
  width?: number
  color?: string
  gold?: string
  /** Controlled state. Leave it out and the envelope keeps its own. */
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  /** What a screen reader says for the envelope. */
  ariaLabel?: string
  className?: string
  style?: CSSProperties
}

export function RedEnvelope({ children, label = "Lộc", width = 190, color = "#c8201a", gold = "#f2c462", open, defaultOpen = false, onOpenChange, ariaLabel = "Mở bao lì xì", className, style }: RedEnvelopeProps) {
  const [own, setOwn] = useState(defaultOpen)
  const isOpen = open ?? own
  const toggle = () => { setOwn(!isOpen); onOpenChange?.(!isOpen) }
  const height = Math.round(width * 1.42)
  const layer: CSSProperties = { position: "absolute", left: 0, right: 0, borderRadius: width * 0.05 }
  const ease = "cubic-bezier(.3, .8, .3, 1)"
  const calm = "(prefers-reduced-motion: reduce)"
  return (
    <div className={className} style={{ position: "relative", width, height, marginTop: height * 0.44, perspective: 900, ...style }}>
      <style href="sen-lixi" precedence="default">{`@media ${calm} { .sen-lixi-move { transition: none !important; } }`}</style>
      <div style={{ ...layer, top: 0, bottom: 0, background: `color-mix(in srgb, ${color} 72%, #000)` }} />
      {/* The flap: closed it folds down over the pocket, open it stands up behind everything. */}
      <div aria-hidden="true" className="sen-lixi-move" onClick={toggle}
        style={{ ...layer, top: 0, height: "38%", zIndex: isOpen ? 0 : 3, transformOrigin: "top", transform: `rotateX(${isOpen ? 180 : 0}deg)`, transition: `transform .45s ${ease} ${isOpen ? "0s" : ".35s"}, z-index 0s ${isOpen ? ".2s" : ".5s"}`, background: `color-mix(in srgb, ${color} 88%, #000)`, clipPath: "polygon(0 0, 100% 0, 100% 52%, 50% 100%, 0 52%)", cursor: "pointer" }} />
      <div className="sen-lixi-move" style={{ position: "absolute", left: "7%", right: "7%", top: "7%", bottom: "5%", zIndex: 1, display: "grid", placeItems: "center", padding: "8%", borderRadius: width * 0.03, background: "#fffaf0", color: "#2b1a12", boxShadow: "0 1px 0 rgb(0 0 0 / .08)", transform: `translateY(${isOpen ? -50 : 0}%)`, transition: `transform .6s ${ease} ${isOpen ? ".3s" : "0s"}` }}>
        <div style={{ alignSelf: "start", width: "100%" }}>{children}</div>
      </div>
      <button type="button" aria-expanded={isOpen} aria-label={ariaLabel} onClick={toggle}
        style={{ ...layer, top: 0, bottom: 0, width: "100%", zIndex: 2, border: 0, padding: 0, cursor: "pointer", background: `linear-gradient(160deg, color-mix(in srgb, ${color} 92%, #fff), ${color} 55%)`, clipPath: "polygon(0 20%, 50% 38%, 100% 20%, 100% 100%, 0 100%)", boxShadow: `inset 0 0 0 ${width * 0.03}px ${color}, inset 0 0 0 ${width * 0.036}px ${gold}` }}>
        <span style={{ position: "absolute", left: "50%", top: "62%", width: "42%", aspectRatio: "1", transform: "translate(-50%, -50%)", display: "grid", placeItems: "center", borderRadius: "50%", background: gold, color, boxShadow: `0 0 0 ${width * 0.016}px ${color}, 0 0 0 ${width * 0.024}px ${gold}`, font: `700 ${width * 0.15}px/1 Georgia, "Times New Roman", serif` }}>{label}</span>
      </button>
    </div>
  )
}
