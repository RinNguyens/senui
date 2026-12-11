// ShopSign: hand-painted shop sign lettering. Block capitals with a hard offset shadow in sign-painter colours (red on yellow, blue shadow), painted in letter by letter with a brush wipe.
// From SenUI (https://senui.app/components/shop-sign/), first published in vnlogos Studio. MIT.
import { useEffect, useId, useRef, useState, type CSSProperties } from "react"

// Letters as a reader sees them, so "ệ", "👍🏽" and "क्षि" each stay one piece.
let cutter: Intl.Segmenter | undefined
function graphemes(s: string) {
  if (typeof Intl === "undefined" || !Intl.Segmenter) return [...s]
  cutter ??= new Intl.Segmenter(undefined, { granularity: "grapheme" })
  return Array.from(cutter.segment(s), (g) => g.segment)
}


const css = `
.sen-bien-hieu-l { display: inline-block; }
.sen-bien-hieu:not([data-on]) .sen-bien-hieu-l, .sen-bien-hieu:not([data-on]) .sen-bien-hieu-sub { visibility: hidden; }
/* The brush comes down at a slant, so the edge of the wipe leans the same way. */
.sen-bien-hieu[data-on] .sen-bien-hieu-l { animation: sen-bien-hieu-paint calc(var(--sen-d) * 1.7) cubic-bezier(.3, .1, .4, 1) calc(var(--sen-i) * var(--sen-d)) both; }
.sen-bien-hieu[data-on] .sen-bien-hieu-sub { animation: sen-bien-hieu-sub .5s ease-out var(--sen-end) both; }
@keyframes sen-bien-hieu-paint { from { clip-path: polygon(-25% -40%, -25% -40%, -55% 140%, -55% 140%); } to { clip-path: polygon(-25% -40%, 190% -40%, 160% 140%, -55% 140%); } }
@keyframes sen-bien-hieu-sub { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(-20% -5% -20% -5%); } }
@media (prefers-reduced-motion: reduce) { .sen-bien-hieu .sen-bien-hieu-l, .sen-bien-hieu .sen-bien-hieu-sub { animation: none !important; } }
`

export type ShopSignProps = {
  /** The name on the sign. It is set in capitals. */
  text: string
  /** A smaller line under it: what the shop sells, the hours. */
  sub?: string
  /** Colour of the letters. */
  color?: string
  /** Colour of the hard shadow, and of the small line. */
  shadow?: string
  /** Colour of the board. "transparent" paints straight onto whatever is behind. */
  ground?: string
  /** How far the shadow is thrown, in em. */
  depth?: number
  /** Milliseconds between one letter and the next. */
  speed?: number
  /** How much the hand wavers, in px. 0 is machine-cut. */
  wobble?: number
  /** Paint it again once it is done. */
  loop?: boolean
  className?: string
  style?: CSSProperties
}

export function ShopSign({ text, sub, color = "#d3241c", shadow = "#1d4c9e", ground = "#f7cb2b", depth = 0.07, speed = 150, wobble = 1.6, loop = false, className, style }: ShopSignProps) {
  const id = `sen-bien-hieu-${useId().replace(/[^a-z0-9]/gi, "")}`
  const root = useRef<HTMLDivElement>(null)
  const [run, setRun] = useState(0)
  const count = graphemes(text).filter((c) => c.trim()).length
  useEffect(() => {
    const el = root.current
    if (!el) return
    // Plays once when first seen; with loop, plays again only while on screen and the tab is in view.
    const again = loop && !matchMedia("(prefers-reduced-motion: reduce)").matches
    let timer = 0, seen = false, played = false
    const go = () => {
      const on = seen && !document.hidden
      if (on && !played) { played = true; setRun(1) }
      if (on && again && !timer) timer = window.setInterval(() => setRun((r) => r + 1), count * speed + 3400)
      else if (!on && timer) { clearInterval(timer); timer = 0 }
    }
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; go() }, { threshold: 0.2 })
    io.observe(el)
    document.addEventListener("visibilitychange", go)
    return () => { io.disconnect(); clearInterval(timer); document.removeEventListener("visibilitychange", go) }
  }, [loop, count, speed])

  // A block shadow is the same letter repeated down a diagonal, close enough together to read as solid.
  const block = Array.from({ length: 8 }, (_, n) => `${(((n + 1) * depth) / 8).toFixed(4)}em ${(((n + 1) * depth) / 8).toFixed(4)}em 0 ${shadow}`).join(", ")
  const bare = ground === "transparent"
  let i = 0
  return (
    <div ref={root} className={`sen-bien-hieu${className ? ` ${className}` : ""}`} data-on={run > 0 || undefined} role="img" aria-label={sub ? `${text}. ${sub}` : text}
      style={{ display: "inline-block", boxSizing: "border-box", maxWidth: "100%", padding: bare ? undefined : ".5em .85em .55em", textAlign: "center", lineHeight: 1.12, fontFamily: 'system-ui, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif', fontWeight: 900,
        // A sheet of tin with a painted line run round the edge, the way a sign painter frames his work.
        background: bare ? undefined : `linear-gradient(170deg, rgb(255 255 255 / .16), transparent 40%, rgb(0 0 0 / .08)), ${ground}`, borderRadius: bare ? undefined : ".12em",
        boxShadow: bare ? undefined : `inset 0 0 0 .12em ${ground}, inset 0 0 0 .17em ${color}, 0 1px 2px rgb(0 0 0 / .3)`, "--sen-d": `${speed}ms`, "--sen-end": `${count * speed + 200}ms`, ...style } as CSSProperties}>
      <style href="sen-bien-hieu" precedence="default">{css}</style>
      {wobble > 0 && (
        <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
          <filter id={id} x="-5%" y="-10%" width="110%" height="125%">
            <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="2" seed="11" />
            <feDisplacementMap in="SourceGraphic" scale={wobble * 2} xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </svg>
      )}
      <div key={`${run}:${text}`} aria-hidden="true" style={{ filter: wobble > 0 ? `url(#${id})` : undefined }}>
        <div style={{ color, textTransform: "uppercase", letterSpacing: ".015em", textShadow: block, paddingRight: `${depth}em` }}>
          {text.split(/(\s+)/).map((word, w) => /^\s*$/.test(word) ? word : (
            <span key={w} style={{ display: "inline-block", whiteSpace: "nowrap" }}>
              {graphemes(word).map((ch, c) => <span key={c} className="sen-bien-hieu-l" style={{ "--sen-i": i++ } as CSSProperties}>{ch}</span>)}
            </span>
          ))}
        </div>
        {sub && <div className="sen-bien-hieu-sub" style={{ marginTop: ".5em", color: shadow, fontSize: "max(10px, .3em)", fontWeight: 800, letterSpacing: ".1em", textTransform: "uppercase" }}>{sub}</div>}
      </div>
    </div>
  )
}
