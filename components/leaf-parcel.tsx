// LeafParcel: a reveal. A square green parcel of dong leaves tied with four bamboo strings. Tap it, the strings slip off, the four leaves fold back flat and whatever you put inside is on the table.
// From SenUI (https://senui.app/components/leaf-parcel/), first published in vnlogos Studio. MIT.
import { useState, type CSSProperties, type ReactNode } from "react"

// The parcel is four triangular leaves meeting in the middle. Each one hinges on its outer edge and
// turns towards the viewer, so open it lies flat outside the square with its paler underside up.
const LEAVES: { box: CSSProperties; clip: string; origin: string; turn: string; veins: number }[] = [
  { box: { top: 0, left: 0, right: 0, height: "50%" }, clip: "polygon(0 0, 100% 0, 50% 100%)", origin: "50% 0", turn: "rotateX(180deg)", veins: 90 },
  { box: { top: 0, bottom: 0, right: 0, width: "50%" }, clip: "polygon(100% 0, 100% 100%, 0 50%)", origin: "100% 50%", turn: "rotateY(180deg)", veins: 0 },
  { box: { bottom: 0, left: 0, right: 0, height: "50%" }, clip: "polygon(50% 0, 100% 100%, 0 100%)", origin: "50% 100%", turn: "rotateX(-180deg)", veins: 90 },
  { box: { top: 0, bottom: 0, left: 0, width: "50%" }, clip: "polygon(0 0, 100% 50%, 0 100%)", origin: "0 50%", turn: "rotateY(-180deg)", veins: 0 },
]
// The four strings (lạt) make a # on the parcel. Each slips off its own way.
const STRINGS = [
  { at: 31, upright: true, off: "translateY(-150%)" },
  { at: 69, upright: true, off: "translateY(150%)" },
  { at: 31, upright: false, off: "translateX(150%)" },
  { at: 69, upright: false, off: "translateX(-150%)" },
]

export type LeafParcelProps = {
  /** What is inside the parcel. */
  children: ReactNode
  /** Side of the parcel in px. Open, the leaves lie half that far out on every side. */
  size?: number
  /** Controlled state. Leave it out and the parcel keeps its own. */
  open?: boolean
  /** Start unwrapped. */
  defaultOpen?: boolean
  /** Called when it is unwrapped or wrapped again. */
  onOpenChange?: (open: boolean) => void
  /** Colour of the dong leaves. */
  leaf?: string
  /** Colour of the bamboo strings. */
  string?: string
  /** Background behind the children. */
  inside?: string
  /** What a screen reader says for the parcel. */
  ariaLabel?: string
  className?: string
  style?: CSSProperties
}

export function LeafParcel({ children, size = 180, open, defaultOpen = false, onOpenChange, leaf = "#2f6b2a", string = "#dcc88e", inside = "#f6f1dc", ariaLabel = "Bóc bánh chưng", className, style }: LeafParcelProps) {
  const [own, setOwn] = useState(defaultOpen)
  const isOpen = open ?? own
  const toggle = () => { setOwn(!isOpen); onOpenChange?.(!isOpen) }
  const ease = "cubic-bezier(.45, .05, .2, 1)"
  const thick = Math.max(3, size * 0.032)
  return (
    <div className={className} style={{ position: "relative", width: size, height: size, perspective: size * 5, ...style }}>
      <style href="sen-banh-chung" precedence="default">{`@media (prefers-reduced-motion: reduce) { .sen-banh-chung-move { transition: none !important; } }`}</style>
      <div className="sen-banh-chung-move" inert={!isOpen} style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", overflow: "hidden", borderRadius: size * 0.03, background: inside, color: "#2b2118", boxShadow: "0 10px 24px -14px rgb(0 0 0 / .5)", transform: `scale(${isOpen ? 1 : 0.94})`, transition: `transform .6s ${ease} ${isOpen ? ".45s" : "0s"}` }}>
        {children}
      </div>
      {/* One button holds the leaves and the strings. Open, only the leaves themselves still take the click, so the content can be used. */}
      <button type="button" aria-expanded={isOpen} aria-label={ariaLabel} onClick={toggle}
        style={{ position: "absolute", inset: 0, width: "100%", padding: 0, border: 0, background: "none", cursor: "pointer", transformStyle: "preserve-3d", pointerEvents: isOpen ? "none" : "auto" }}>
        {LEAVES.map((l, i) => (
          <span key={i} aria-hidden="true" className="sen-banh-chung-move"
            style={{ position: "absolute", ...l.box, clipPath: l.clip, transformOrigin: l.origin, pointerEvents: "auto", transform: isOpen ? l.turn : "none", filter: isOpen ? "brightness(.8) saturate(.75)" : "none",
              transition: `transform .75s ${ease} ${isOpen ? 0.32 + i * 0.09 : (3 - i) * 0.07}s, filter .4s linear ${isOpen ? 0.5 + i * 0.09 : (3 - i) * 0.07 + 0.2}s`,
              // Fine parallel veins, running the way the leaf was laid, over a soft sheen.
              background: `repeating-linear-gradient(${l.veins}deg, transparent 0 ${size * 0.028}px, rgb(0 0 0 / .14) ${size * 0.028}px ${size * 0.034}px), linear-gradient(${l.veins + 90}deg, rgb(255 255 255 / .1), transparent 45%, rgb(0 0 0 / .16)), ${leaf}` }} />
        ))}
        {STRINGS.map((s, i) => (
          <span key={i} aria-hidden="true" className="sen-banh-chung-move"
            style={{ position: "absolute", ...(s.upright ? { left: `calc(${s.at}% - ${thick / 2}px)`, top: "-1.5%", bottom: "-1.5%", width: thick } : { top: `calc(${s.at}% - ${thick / 2}px)`, left: "-1.5%", right: "-1.5%", height: thick }),
              borderRadius: thick, background: `linear-gradient(${s.upright ? 90 : 180}deg, rgb(255 255 255 / .35), transparent 40%, rgb(0 0 0 / .28)), ${string}`, boxShadow: "0 1px 2px rgb(0 0 0 / .35)",
              transform: isOpen ? s.off : "translateZ(1px)", opacity: isOpen ? 0 : 1,
              transition: `transform .45s ${ease} ${isOpen ? i * 0.07 : 0.6 + i * 0.05}s, opacity .3s linear ${isOpen ? 0.12 + i * 0.07 : 0.6 + i * 0.05}s` }} />
        ))}
      </button>
    </div>
  )
}
