// Chalkboard: chalk on a blackboard. The text is written left to right, letter by letter, with a dry, broken chalk texture, and a little dust falls from where the chalk is.
// From SenUI (https://senui.app/components/chalkboard/), first published in vnlogos Studio. MIT.
import { useEffect, useId, useRef, useState, type CSSProperties } from "react"

// Letters as a reader sees them, so "ệ", "👍🏽" and "क्षि" each stay one piece.
let cutter: Intl.Segmenter | undefined
function graphemes(s: string) {
  if (typeof Intl === "undefined" || !Intl.Segmenter) return [...s]
  cutter ??= new Intl.Segmenter(undefined, { granularity: "grapheme" })
  return Array.from(cutter.segment(s), (g) => g.segment)
}


const css = `
.sen-phan-bang-c { position: relative; display: inline-block; }
.sen-phan-bang-l { display: inline-block; }
.sen-phan-bang:not([data-on]) .sen-phan-bang-l { visibility: hidden; }
.sen-phan-bang[data-on] .sen-phan-bang-l { animation: sen-phan-bang-write var(--sen-d) linear calc(var(--sen-i) * var(--sen-d)) both; }
/* The stick of chalk: it only shows on the letter being written, so it seems to walk along the line. */
.sen-phan-bang-c::before { content: ""; position: absolute; left: 0; top: .12em; width: .15em; height: .5em; border-radius: .04em; background: currentColor; transform: rotate(24deg); transform-origin: 50% 100%; opacity: 0; }
.sen-phan-bang[data-on] .sen-phan-bang-c::before { animation: sen-phan-bang-stick var(--sen-d) linear calc(var(--sen-i) * var(--sen-d)); }
/* Dust: three specks under the letter that drop and fade as it is written. */
.sen-phan-bang-c::after { content: ""; position: absolute; left: 45%; top: 82%; width: .045em; height: .045em; border-radius: 50%; background: currentColor; box-shadow: .16em .12em 0 currentColor, -.13em .26em 0 -.004em currentColor, .05em .4em 0 -.008em currentColor; opacity: 0; }
.sen-phan-bang[data-on] .sen-phan-bang-c::after { animation: sen-phan-bang-dust .95s ease-in calc(var(--sen-i) * var(--sen-d)); }
@keyframes sen-phan-bang-write { from { clip-path: inset(-.6em 100% -.6em -.15em); } to { clip-path: inset(-.6em -.2em -.6em -.15em); } }
@keyframes sen-phan-bang-stick { from { opacity: 1; left: 0; } to { opacity: 1; left: 100%; } }
@keyframes sen-phan-bang-dust { 0% { opacity: 0; transform: none; } 12% { opacity: .75; } 100% { opacity: 0; transform: translateY(1.5em); } }
@media (prefers-reduced-motion: reduce) { .sen-phan-bang .sen-phan-bang-l, .sen-phan-bang .sen-phan-bang-c::before, .sen-phan-bang .sen-phan-bang-c::after { animation: none !important; } }
`

export type ChalkboardProps = {
  /** What gets written. A line break in the text starts a new line on the board. */
  text: string
  /** Milliseconds per letter. */
  speed?: number
  /** Colour of the chalk. */
  color?: string
  /** Colour of the board. "transparent" writes on whatever is behind. */
  board?: string
  /** Colour of the wooden frame. "" for no frame. */
  frame?: string
  /** 0 writes a full, wet line; towards 1 the chalk skips more. */
  dry?: number
  /** Wipe and write again once it is done. */
  loop?: boolean
  /** Milliseconds the finished board stays before it is written again. */
  pause?: number
  className?: string
  style?: CSSProperties
}

export function Chalkboard({ text, speed = 70, color = "#f3f0e4", board = "#24382f", frame = "#7b5232", dry = 0.5, loop = false, pause = 2600, className, style }: ChalkboardProps) {
  const id = `sen-phan-bang-${useId().replace(/[^a-z0-9]/gi, "")}`
  const root = useRef<HTMLDivElement>(null)
  // 0 until the board scrolls into view; then it counts the times it has been written.
  const [run, setRun] = useState(0)
  const count = graphemes(text).length
  useEffect(() => {
    const el = root.current
    if (!el) return
    // Plays once when first seen; with loop, plays again only while on screen and the tab is in view.
    const again = loop && !matchMedia("(prefers-reduced-motion: reduce)").matches
    let timer = 0, seen = false, played = false
    const go = () => {
      const on = seen && !document.hidden
      if (on && !played) { played = true; setRun(1) }
      if (on && again && !timer) timer = window.setInterval(() => setRun((r) => r + 1), count * speed + pause)
      else if (!on && timer) { clearInterval(timer); timer = 0 }
    }
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; go() }, { threshold: 0.2 })
    io.observe(el)
    document.addEventListener("visibilitychange", go)
    return () => { io.disconnect(); clearInterval(timer); document.removeEventListener("visibilitychange", go) }
  }, [loop, count, speed, pause])

  let i = 0
  return (
    <div ref={root} className={`sen-phan-bang${className ? ` ${className}` : ""}`} data-on={run > 0 || undefined} role="img" aria-label={text}
      style={{ position: "relative", padding: "1em 1.3em .5em", color, lineHeight: 1.45, fontFamily: '"Chalkboard SE", "Segoe Print", "Comic Sans MS", cursive', border: frame ? `.3em solid ${frame}` : undefined, borderRadius: 4,
        // What the duster left behind: pale smears on the board.
        background: `radial-gradient(60% 50% at 28% 38%, rgb(255 255 255 / .06), transparent), radial-gradient(45% 60% at 78% 70%, rgb(255 255 255 / .045), transparent), ${board}`,
        boxShadow: frame ? "inset 0 0 0 1px rgb(0 0 0 / .35), inset 0 .2em .6em rgb(0 0 0 / .25)" : undefined, "--sen-d": `${speed}ms`, ...style } as CSSProperties}>
      <style href="sen-phan-bang" precedence="default">{css}</style>
      <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
        <filter id={id} x="-5%" y="-15%" width="110%" height="150%">
          {/* Fine noise does two jobs: it roughens the edge of each stroke, and it knocks out the specks the chalk skipped. */}
          <feTurbulence type="fractalNoise" baseFrequency="0.95" numOctaves="2" seed="7" result="grain" />
          <feDisplacementMap in="SourceGraphic" in2="grain" scale="2.2" xChannelSelector="R" yChannelSelector="G" result="rough" />
          <feColorMatrix in="grain" type="matrix" values={`0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -8 ${5.6 - dry * 1.5}`} result="skips" />
          <feComposite in="rough" in2="skips" operator="in" />
        </filter>
      </svg>
      <div key={`${run}:${text}`} aria-hidden="true" style={{ paddingBottom: ".8em", filter: `url(#${id})` }}>
        {text.split("\n").map((line, n) => (
          <div key={n} style={{ minHeight: "1.45em" }}>
            {line.split(/(\s+)/).map((word, w) => {
              if (/^\s*$/.test(word)) { i += graphemes(word).length; return word }
              return (
                <span key={w} style={{ display: "inline-block", whiteSpace: "nowrap" }}>
                  {graphemes(word).map((ch, c) => (
                    <span key={c} className="sen-phan-bang-c" style={{ "--sen-i": i++ } as CSSProperties}><span className="sen-phan-bang-l">{ch}</span></span>
                  ))}
                </span>
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}
