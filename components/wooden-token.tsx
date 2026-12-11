// WoodenToken: a round wooden token like a cờ tướng piece, with an engraved ring and a word in the middle, in red or black. Click it and it turns over to show its back. For avatars, badges and face-down cards.
// From SenUI (https://senui.app/components/wooden-token/), first published in vnlogos Studio. MIT.
import { useState, type CSSProperties, type ReactNode } from "react"

// Letters as a reader sees them, so "ệ", "👍🏽" and "क्षि" each stay one piece.
let cutter: Intl.Segmenter | undefined
function graphemes(s: string) {
  if (typeof Intl === "undefined" || !Intl.Segmenter) return [...s]
  cutter ??= new Intl.Segmenter(undefined, { granularity: "grapheme" })
  return Array.from(cutter.segment(s), (g) => g.segment)
}


const css = `
.sen-quan-co { position: relative; display: inline-block; padding: 0; border: 0; border-radius: 50%; background: none; font: inherit; cursor: pointer; perspective: 600px; -webkit-tap-highlight-color: transparent; }
.sen-quan-co-turn { position: absolute; inset: 0; transform-style: preserve-3d; transition: transform .55s cubic-bezier(.3, .7, .2, 1.15); }
.sen-quan-co[aria-pressed="true"] .sen-quan-co-turn { transform: rotateY(180deg); }
.sen-quan-co:active .sen-quan-co-turn { transition-duration: .12s; translate: 0 3%; }
.sen-quan-co-face { position: absolute; inset: 0; display: grid; place-items: center; border-radius: 50%; backface-visibility: hidden; -webkit-backface-visibility: hidden; overflow: hidden; }
@media (prefers-reduced-motion: reduce) { .sen-quan-co-turn { transition: none; } }
`

export type WoodenTokenProps = {
  /** The word engraved on the front: "Tướng", "Sĩ", "Mã", or initials. */
  label?: string
  /** Which army it belongs to: red ink or black. */
  side?: "red" | "black"
  /** Diameter in px. */
  size?: number
  /** Colour of the wood. */
  wood?: string
  /** What the back shows. Left out, it is plain wood with the ring. */
  back?: ReactNode
  /** Controlled state: true shows the back. Leave it out and the piece keeps its own. */
  flipped?: boolean
  /** Start face down. */
  defaultFlipped?: boolean
  /** Called when it is turned over. */
  onFlip?: (flipped: boolean) => void
  /** What a screen reader says. Defaults to the label. */
  ariaLabel?: string
  className?: string
  style?: CSSProperties
}

export function WoodenToken({ label = "Tướng", side = "red", size = 76, wood = "#e9cf9c", back, flipped, defaultFlipped = false, onFlip, ariaLabel, className, style }: WoodenTokenProps) {
  const [own, setOwn] = useState(defaultFlipped)
  const down = flipped ?? own
  const ink = side === "red" ? "#b3211a" : "#1d1a17"
  const letters = graphemes(label).length
  // Lathe-turned wood: a soft light from the upper left over faint growth rings.
  const grain = `radial-gradient(circle at 32% 26%, rgb(255 255 255 / .5), transparent 58%), repeating-radial-gradient(circle at 62% 70%, transparent 0 ${size * 0.045}px, rgb(110 70 20 / .09) ${size * 0.045}px ${size * 0.06}px), ${wood}`
  // Cut into the wood: dark on the upper lip of the groove, light on the lower one.
  const carved = `inset 0 ${size * 0.012}px ${size * 0.015}px rgb(0 0 0 / .4), 0 ${size * 0.012}px 0 rgb(255 255 255 / .55)`
  const ring = (colour: string): CSSProperties => ({ position: "absolute", inset: "9%", borderRadius: "50%", border: `${Math.max(1.5, size * 0.034)}px solid ${colour}`, boxShadow: carved })
  return (
    <button type="button" aria-pressed={down} aria-label={ariaLabel ?? label} className={`sen-quan-co${className ? ` ${className}` : ""}`}
      onClick={() => { setOwn(!down); onFlip?.(!down) }} style={{ width: size, height: size, marginBottom: size * 0.07, ...style }}>
      <style href="sen-quan-co" precedence="default">{css}</style>
      {/* The thickness of the piece: the same disc again, lower and darker, and the shadow it throws. */}
      <span aria-hidden="true" style={{ position: "absolute", inset: 0, top: "7%", bottom: "-7%", borderRadius: "50%", background: `color-mix(in srgb, ${wood} 62%, #3a2408)`, boxShadow: `0 ${size * 0.05}px ${size * 0.09}px rgb(0 0 0 / .35)` }} />
      <span className="sen-quan-co-turn">
        <span className="sen-quan-co-face" style={{ background: grain }}>
          <span aria-hidden="true" style={ring(ink)} />
          <span style={{ position: "relative", color: ink, font: `700 ${size * Math.min(0.4, 1.08 / Math.max(1, letters))}px/1 Georgia, "Times New Roman", serif`, textShadow: `0 ${size * 0.012}px 0 rgb(255 255 255 / .5)`, whiteSpace: "nowrap" }}>{label}</span>
        </span>
        <span className="sen-quan-co-face" aria-hidden={!down} style={{ background: grain, transform: "rotateY(180deg)" }}>
          <span aria-hidden="true" style={ring(`color-mix(in srgb, ${wood} 55%, #5a3a10)`)} />
          {back !== undefined && <span style={{ position: "relative", display: "grid", placeItems: "center", width: "70%", height: "70%", color: ink }}>{back}</span>}
        </span>
      </span>
    </button>
  )
}
