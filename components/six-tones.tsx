// SixTones: one syllable cycles through the six Vietnamese tones. A small line above it draws the pitch contour of the tone being said, and the tone's name shows underneath.
// From SenUI (https://senui.app/components/six-tones/), first published in vnlogos Studio. MIT.
import { useEffect, useRef, useState, type CSSProperties } from "react"

/** Calls `tick` every `ms` while `el` is on screen and the page is visible. `wake` runs each time it starts again. */
function every(el: Element, ms: number, tick: () => void, wake?: () => void) {
  let id = 0, seen = false
  const go = () => {
    const on = seen && !document.hidden
    if (on && !id) { wake?.(); id = window.setInterval(tick, ms) }
    else if (!on && id) { clearInterval(id); id = 0 }
  }
  const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; go() })
  io.observe(el)
  document.addEventListener("visibilitychange", go)
  return () => { clearInterval(id); io.disconnect(); document.removeEventListener("visibilitychange", go) }
}


export type Tone = {
  /** What the tone is called. */
  name: string
  /** The pitch contour as SVG path data in a 100 × 40 box, high pitch at the top. Two strokes when the voice breaks. */
  strokes: string[]
  /** Where the voice is cut short (the full stop of thanh nặng). */
  stop?: [x: number, y: number]
}

/** The six tones in schoolbook order, as they are heard in the North. */
export const TONES: Tone[] = [
  { name: "ngang", strokes: ["M8 14H92"] },
  { name: "sắc", strokes: ["M8 25C40 24 62 17 92 4"] },
  { name: "huyền", strokes: ["M8 21C38 22 66 27 92 35"] },
  { name: "hỏi", strokes: ["M8 19C28 20 40 36 54 35S80 22 92 11"] },
  // Ngã starts like hỏi, the throat closes for an instant, and it comes back higher.
  { name: "ngã", strokes: ["M8 20C20 19 30 20 38 26", "M54 17C68 13 82 8 92 3"] },
  { name: "nặng", strokes: ["M8 19C22 19 35 25 43 34"], stop: [45, 36] },
]

const FORMS = ["ma", "má", "mà", "mả", "mã", "mạ"]

const css = `
.sen-sau-thanh-line { stroke-dasharray: 1; animation: sen-sau-thanh-draw var(--sen-d) cubic-bezier(.4, 0, .3, 1) var(--sen-w) both; }
.sen-sau-thanh-stop { animation: sen-sau-thanh-pop .18s ease-out var(--sen-w) both; }
.sen-sau-thanh-word { animation: sen-sau-thanh-in .28s ease-out both; }
@keyframes sen-sau-thanh-draw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
@keyframes sen-sau-thanh-pop { from { opacity: 0; transform: scale(0); } to { opacity: 1; transform: scale(1); } }
@keyframes sen-sau-thanh-in { from { opacity: 0; transform: translateY(.06em); } to { opacity: 1; transform: none; } }
@media (prefers-reduced-motion: reduce) { .sen-sau-thanh-line, .sen-sau-thanh-stop, .sen-sau-thanh-word { animation: none; } }
`

export type SixTonesProps = {
  /** The syllable in its six tones: ngang, sắc, huyền, hỏi, ngã, nặng. */
  forms?: string[]
  /** Milliseconds each tone stays. 0 stops the cycle. */
  interval?: number
  /** Show one tone (0 to 5) and do not cycle. */
  tone?: number
  /** Colour of the contour line. */
  accent?: string
  /** Colour of the syllable. Defaults to the text colour. */
  color?: string
  /** Show the tone's name under the syllable. */
  names?: boolean
  className?: string
  style?: CSSProperties
}

export function SixTones({ forms = FORMS, interval = 1400, tone, accent = "#d4452c", color = "currentColor", names = true, className, style }: SixTonesProps) {
  const box = useRef<HTMLSpanElement>(null)
  const [own, setOwn] = useState(0)
  const i = (((tone ?? own) % 6) + 6) % 6
  const t = TONES[i]
  const word = forms.length ? forms[i % forms.length] : ""

  useEffect(() => {
    const el = box.current
    if (tone !== undefined || interval <= 0 || !el || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    return every(el, interval, () => setOwn((o) => (o + 1) % 6))
  }, [tone, interval])

  // The line takes about as long to draw as the syllable takes to say.
  const say = Math.min(520, Math.max(160, interval * 0.4 || 400)) * (t.stop ? 0.55 : 1)
  const each = say / t.strokes.length
  return (
    <span ref={box} className={className} role="img" aria-label={`${word}, thanh ${t.name}`} style={{ display: "inline-grid", justifyItems: "center", lineHeight: 1, color, ...style }}>
      <style href="sen-sau-thanh" precedence="default">{css}</style>
      <svg key={i} aria-hidden="true" viewBox="0 0 100 40" style={{ width: "1.5em", height: ".6em", overflow: "visible", marginBottom: ".12em" }} fill="none">
        {/* The middle of the voice, to read the contour against. */}
        <path d="M2 20H98" stroke="currentColor" strokeWidth="1" strokeDasharray="1 5" strokeLinecap="round" opacity=".35" />
        {t.strokes.map((d, n) => (
          <path key={n} className="sen-sau-thanh-line" d={d} pathLength={1} stroke={accent} strokeWidth="4.5" strokeLinecap="round"
            style={{ "--sen-d": `${each}ms`, "--sen-w": `${n * each * 1.25}ms` } as CSSProperties} />
        ))}
        {t.stop && <circle className="sen-sau-thanh-stop" cx={t.stop[0]} cy={t.stop[1]} r="4.2" fill={accent} style={{ transformOrigin: `${t.stop[0]}px ${t.stop[1]}px`, "--sen-w": `${say}ms` } as CSSProperties} />}
      </svg>
      {/* All six forms hold the width, so the line under it does not shift from tone to tone. */}
      <span aria-hidden="true" style={{ display: "inline-grid" }}>
        {forms.map((f, n) => <span key={n} style={{ gridArea: "1 / 1", visibility: "hidden" }}>{f}</span>)}
        <span key={i} className="sen-sau-thanh-word" style={{ gridArea: "1 / 1", textAlign: "center" }}>{word}</span>
      </span>
      {names && (
        <span aria-hidden="true" style={{ marginTop: ".5em", fontSize: "max(11px, .2em)", letterSpacing: ".06em", fontWeight: 500, opacity: 0.65, whiteSpace: "nowrap" }}>
          thanh <span style={{ color: accent, opacity: 1, fontWeight: 700 }}>{t.name}</span>
        </span>
      )}
    </span>
  )
}
