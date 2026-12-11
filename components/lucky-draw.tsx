// LuckyDraw: a lucky draw. Press the box and it shakes, a folded slip of paper comes up through the hole and unfolds to show one of your slips, picked at random.
// From SenUI (https://senui.app/components/lucky-draw/), first published in vnlogos Studio. MIT.
import { useEffect, useRef, useState, type CSSProperties } from "react"

const css = `
.sen-boctham-box { position: absolute; left: 0; right: 0; bottom: 0; padding: 0; border: 0; background: none; font: inherit; cursor: pointer; transform-origin: 50% 100%; -webkit-tap-highlight-color: transparent; }
.sen-boctham-box:focus-visible { outline: 2px solid currentColor; outline-offset: 4px; border-radius: 4px; }
[data-sen-boctham="shake"] .sen-boctham-box { animation: sen-boctham-shake .6s cubic-bezier(.4, 0, .4, 1); }
.sen-boctham-slip { transform: translateY(106%); transition: transform .16s ease-in; }
.sen-boctham-flap { transform: rotateX(-180deg); filter: brightness(.88); }
.sen-boctham-text { opacity: 0; }
[data-sen-boctham="out"] .sen-boctham-slip { transform: translateY(2%); transition: transform .42s cubic-bezier(.2, 1.35, .4, 1); }
[data-sen-boctham="out"] .sen-boctham-flap { transform: rotateX(0deg); filter: none; transition: transform .46s cubic-bezier(.3, .8, .3, 1) .4s, filter .46s .4s; }
[data-sen-boctham="out"] .sen-boctham-text { opacity: 1; transition: opacity .22s .62s; }
@keyframes sen-boctham-shake {
  0%, 100% { transform: none; } 15% { transform: translate(-3%, -2%) rotate(-5deg); } 32% { transform: translate(3%, 0) rotate(5deg); }
  50% { transform: translate(-2%, -3%) rotate(-4deg); } 68% { transform: translate(2%, 0) rotate(3deg); } 85% { transform: translate(-1%, 0) rotate(-1.5deg); }
}
@media (prefers-reduced-motion: reduce) { .sen-boctham-box { animation: none !important; } .sen-boctham-slip, .sen-boctham-flap, .sen-boctham-text { transition: none !important; } }
`

/** Picks the index of a slip at random, avoiding the one drawn last when there is a choice. */
export function pickSlip(count: number, last = -1, random: () => number = Math.random) {
  if (count < 2) return 0
  const i = Math.floor(random() * (last >= 0 && last < count ? count - 1 : count))
  return last >= 0 && last < count && i >= last ? i + 1 : i
}

export type LuckyDrawProps = {
  /** What is written on the slips in the box. */
  slips: string[]
  /** Called with the slip that came out and its index. */
  onDraw?: (slip: string, index: number) => void
  /** The words on the front of the box. */
  label?: string
  /** Width in px. The whole thing is a little taller than wide. */
  width?: number
  /** Colour of the box. */
  color?: string
  /** Colour of the lettering and the trim. */
  gold?: string
  /** Colour of the slip of paper. */
  paper?: string
  className?: string
  style?: CSSProperties
}

export function LuckyDraw({ slips, onDraw, label = "BỐC THĂM", width = 180, color = "#c8201a", gold = "#f2c462", paper = "#fffaf0", className, style }: LuckyDrawProps) {
  const [phase, setPhase] = useState<"idle" | "shake" | "out">("idle")
  const [drawn, setDrawn] = useState(-1)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  const draw = () => {
    if (phase === "shake" || slips.length === 0) return
    const i = pickSlip(slips.length, drawn)
    const show = () => { setDrawn(i); setPhase("out"); onDraw?.(slips[i], i) }
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return show()
    // The old slip drops back in, the box is shaken, then the new one comes up.
    setPhase("shake")
    timer.current = setTimeout(show, 640)
  }

  const W = width, top = W * 0.15, front = W * 0.5, slip = W * 0.48
  const half: CSSProperties = { position: "absolute", left: 0, right: 0, height: "50%", background: paper }
  return (
    <div className={className} data-sen-boctham={phase} style={{ position: "relative", width: W, height: slip + top / 2 + top / 2 + front, fontFamily: "system-ui, sans-serif", ...style }}>
      <style href="sen-boctham" precedence="default">{css}</style>
      <button type="button" className="sen-boctham-box" onClick={draw} style={{ height: top + front }}>
        {/* The lid, seen from a little above, with the hole a hand goes into. */}
        <span aria-hidden="true" style={{ position: "absolute", left: 0, right: 0, top: 0, height: top, background: `color-mix(in srgb, ${color} 68%, #000)`, clipPath: "polygon(9% 0, 91% 0, 100% 100%, 0 100%)" }}>
          <span style={{ position: "absolute", left: "19%", right: "19%", top: "20%", bottom: "20%", borderRadius: "50%", background: "#160907", boxShadow: `0 0 0 ${W * 0.012}px color-mix(in srgb, ${color} 45%, #000)` }} />
        </span>
        <span style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: front, display: "grid", placeItems: "center", borderRadius: `0 0 ${W * 0.03}px ${W * 0.03}px`, background: `linear-gradient(165deg, color-mix(in srgb, ${color} 90%, #fff), ${color} 50%, color-mix(in srgb, ${color} 84%, #000))`, boxShadow: `inset 0 0 0 ${W * 0.035}px ${color}, inset 0 0 0 ${W * 0.043}px ${gold}`, color: gold, fontSize: W * 0.115, fontWeight: 800, letterSpacing: ".06em", lineHeight: 1.15, padding: "0 12%", textAlign: "center" }}>{label}</span>
      </button>
      {/* The slip is cut off at the middle of the hole, so it seems to rise out of it. */}
      <div aria-live="polite" style={{ position: "absolute", left: 0, right: 0, top: 0, height: slip + top / 2, overflow: "hidden", pointerEvents: "none" }}>
        <div className="sen-boctham-slip" style={{ position: "absolute", left: "25%", width: "50%", bottom: 0, height: slip, perspective: W * 2.5, filter: "drop-shadow(0 1px 2px rgb(0 0 0 / .3))" }}>
          <span style={{ ...half, top: "50%", borderTop: "1px solid rgb(0 0 0 / .07)", boxSizing: "border-box" }} />
          <span className="sen-boctham-flap" style={{ ...half, top: 0, transformOrigin: "50% 100%" }} />
          <span className="sen-boctham-text" style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", padding: "8%", textAlign: "center", color: "#2a1a12", fontSize: W * 0.085, fontWeight: 700, lineHeight: 1.2, overflowWrap: "anywhere" }}>{drawn >= 0 && drawn < slips.length ? slips[drawn] : ""}</span>
        </div>
      </div>
    </div>
  )
}
