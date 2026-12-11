// Calligraphy: calligraphy. A word is wiped in by one brush stroke with ink that bleeds at the edges, optionally on a red disc of paper like the characters ông đồ writes at Tết, and it ends with a small red seal.
// From SenUI (https://senui.app/components/calligraphy/), first published in vnlogos Studio. MIT.
import { useEffect, useId, useRef, useState, type CSSProperties } from "react"

// Letters as a reader sees them, so "ệ", "👍🏽" and "क्षि" each stay one piece.
let cutter: Intl.Segmenter | undefined
function graphemes(s: string) {
  if (typeof Intl === "undefined" || !Intl.Segmenter) return [...s]
  cutter ??= new Intl.Segmenter(undefined, { granularity: "grapheme" })
  return Array.from(cutter.segment(s), (g) => g.segment)
}


const css = `
.sen-thu-phap:not([data-on]) .sen-thu-phap-w, .sen-thu-phap:not([data-on]) .sen-thu-phap-seal { visibility: hidden; }
/* The wipe is clipped before the ink filter runs, so the moving edge bleeds like the rest of the stroke. */
.sen-thu-phap[data-on] .sen-thu-phap-w { animation: sen-thu-phap-brush var(--sen-d) cubic-bezier(.5, .05, .25, 1) both; }
.sen-thu-phap[data-on] .sen-thu-phap-seal { animation: sen-thu-phap-seal .42s cubic-bezier(.2, .9, .3, 1.3) calc(var(--sen-d) + .2s) both; }
@keyframes sen-thu-phap-brush { from { clip-path: polygon(-20% -50%, -20% -50%, -45% 150%, -45% 150%); } to { clip-path: polygon(-20% -50%, 150% -50%, 125% 150%, -45% 150%); } }
@keyframes sen-thu-phap-seal { from { opacity: 0; transform: scale(1.7) rotate(-8deg); } to { opacity: 1; transform: rotate(-3deg); } }
@media (prefers-reduced-motion: reduce) { .sen-thu-phap .sen-thu-phap-w, .sen-thu-phap .sen-thu-phap-seal { animation: none !important; } }
`

export type CalligraphyProps = {
  /** The word to write. One to three syllables suit it best. */
  text: string
  /** Put it on a round sheet of red paper. */
  circle?: boolean
  /** Diameter of the paper in px. Without the paper, the size follows the font size. */
  size?: number
  /** Colour of the ink. Black on the paper, the text colour without it. */
  ink?: string
  /** Colour of the paper. */
  paper?: string
  /** One or two letters in the seal. "" leaves the seal out. */
  seal?: string
  /** Colour of the seal. */
  sealColor?: string
  /** How far the ink spreads into the paper, in px. */
  bleed?: number
  /** Milliseconds the stroke takes. */
  duration?: number
  /** Write it again once it is done. */
  loop?: boolean
  className?: string
  style?: CSSProperties
}

export function Calligraphy({ text, circle = true, size = 220, ink, paper = "#c8201a", seal = "An", sealColor = "#a3140e", bleed = 1.3, duration = 1300, loop = false, className, style }: CalligraphyProps) {
  const id = `sen-thu-phap-${useId().replace(/[^a-z0-9]/gi, "")}`
  const root = useRef<HTMLSpanElement>(null)
  const [run, setRun] = useState(0)
  useEffect(() => {
    const el = root.current
    if (!el) return
    // Plays once when first seen; with loop, plays again only while on screen and the tab is in view.
    const again = loop && !matchMedia("(prefers-reduced-motion: reduce)").matches
    let timer = 0, seen = false, played = false
    const go = () => {
      const on = seen && !document.hidden
      if (on && !played) { played = true; setRun(1) }
      if (on && again && !timer) timer = window.setInterval(() => setRun((r) => r + 1), duration + 3600)
      else if (!on && timer) { clearInterval(timer); timer = 0 }
    }
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; go() }, { threshold: 0.2 })
    io.observe(el)
    document.addEventListener("visibilitychange", go)
    return () => { io.disconnect(); clearInterval(timer); document.removeEventListener("visibilitychange", go) }
  }, [loop, duration])

  // On the disc the word is sized to fit it: a short word is written large, a longer one smaller.
  const fit = size * Math.min(0.4, 1.5 / Math.max(3, graphemes(text).length))
  const sheet: CSSProperties = circle
    ? { width: size, height: size, fontSize: fit, borderRadius: "50%", background: `radial-gradient(circle at 34% 28%, color-mix(in srgb, ${paper} 86%, #fff), ${paper} 62%)`, boxShadow: `inset 0 0 0 ${size * 0.028}px ${paper}, inset 0 0 0 ${size * 0.034}px rgb(244 206 120 / .8)` }
    : { padding: ".15em .7em .25em .1em" }
  return (
    <span ref={root} className={`sen-thu-phap${className ? ` ${className}` : ""}`} data-on={run > 0 || undefined} role="img" aria-label={text}
      style={{ position: "relative", display: "inline-grid", placeItems: "center", lineHeight: 1.1, color: ink ?? (circle ? "#17100b" : "currentColor"), fontFamily: '"Times New Roman", Times, Georgia, serif', fontStyle: "italic", fontWeight: 700, ...sheet, "--sen-d": `${duration}ms`, ...style } as CSSProperties}>
      <style href="sen-thu-phap" precedence="default">{css}</style>
      <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
        <filter id={id} x="-15%" y="-25%" width="130%" height="150%">
          {/* Slow noise pushes the outline about like a brush pressed harder and lighter; blurring and then cutting the blur back to a hard edge rounds it the way ink soaks in. */}
          <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="3" seed="5" result="hand" />
          <feDisplacementMap in="SourceGraphic" in2="hand" scale={bleed * 5} xChannelSelector="R" yChannelSelector="G" result="pressed" />
          <feGaussianBlur in="pressed" stdDeviation={bleed} result="wet" />
          <feColorMatrix in="wet" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 14 -4.6" />
        </filter>
      </svg>
      <span key={run} aria-hidden="true" style={{ gridArea: "1 / 1", filter: bleed > 0 ? `url(#${id})` : undefined, whiteSpace: "nowrap", padding: ".2em .25em" }}>
        <span className="sen-thu-phap-w" style={{ display: "inline-block" }}>{text}</span>
      </span>
      {seal !== "" && (
        <span key={`s${run}`} aria-hidden="true" className="sen-thu-phap-seal"
          style={{ position: "absolute", right: circle ? "17%" : 0, bottom: circle ? "17%" : 0, display: "grid", placeItems: "center", width: "1.9em", height: "1.9em", fontSize: circle ? size * 0.06 : "max(9px, .17em)", fontStyle: "normal", fontWeight: 700, lineHeight: 1, letterSpacing: "-.02em", color: "#fdeed2", background: sealColor, borderRadius: "14%", boxShadow: "0 0 0 1px rgb(253 238 210 / .55)", transform: "rotate(-3deg)" }}>{seal}</span>
      )}
    </span>
  )
}
