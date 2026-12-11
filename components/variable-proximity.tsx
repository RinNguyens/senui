// Variable Proximity: each letter grows heavier as the pointer comes near it, on any variable font.
// From SenUI (https://senui.app/components/variable-proximity/). MIT.
import { useEffect, useMemo, useRef, type CSSProperties, type ElementType } from "react"

// Letters as a reader sees them, so "ệ" and "क्षि" swell as one piece.
const cutters: Partial<Record<"grapheme" | "word", Intl.Segmenter>> = {}
function cut(s: string, by: "grapheme" | "word") {
  if (typeof Intl === "undefined" || !Intl.Segmenter) return by === "word" ? s.split(/(\s+)/).filter(Boolean) : Array.from(s)
  return Array.from((cutters[by] ??= new Intl.Segmenter(undefined, { granularity: by })).segment(s), (x) => x.segment)
}

type Axes = Record<string, number>
const FROM: Axes = { wght: 300 }, TO: Axes = { wght: 900 }

/** The font settings at pull t (0 far, 1 under the pointer). `wght` also goes to font-weight, so a
 *  font with fixed weights still steps through the ones it has. */
function look(from: Axes, to: Axes, t: number) {
  const keys = Object.keys(to), at = (k: string) => (from[k] ?? to[k]) + (to[k] - (from[k] ?? to[k])) * t
  const fvs = keys.map((k) => `"${k}" ${at(k).toFixed(1)}`).join(", ")
  return "wght" in to ? { fontVariationSettings: fvs, fontWeight: String(Math.round(at("wght"))) } : { fontVariationSettings: fvs }
}

const css = `
.sen-vp-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.sen-vp-w { white-space: nowrap; }
`

export type VariableProximityProps = {
  /** The text. */
  text: string
  /** Font axes far from the pointer, e.g. { wght: 300 }. */
  from?: Axes
  /** Font axes right under the pointer, e.g. { wght: 900, opsz: 40 }. */
  to?: Axes
  /** Pixels around the pointer that feel its pull. */
  radius?: number
  /** How the pull fades with distance. */
  falloff?: "linear" | "smooth" | "gaussian"
  /** The element to render. */
  as?: ElementType
  className?: string
  style?: CSSProperties
}

export function VariableProximity({ text, from = FROM, to = TO, radius = 140, falloff = "smooth", as: Tag = "span", className, style }: VariableProximityProps) {
  const ref = useRef<HTMLElement>(null)
  const opts = useRef({ from, to, radius, falloff })
  opts.current = { from, to, radius, falloff }
  const toks = useMemo(() => cut(text, "word").map((w) => (/^\s+$/.test(w) ? w : cut(w, "grapheme"))), [text])
  const rest = look(from, to, 0)

  useEffect(() => {
    const el = ref.current
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const letters = Array.from(el.querySelectorAll<HTMLElement>(".sen-vp-l"))
    const pull = letters.map(() => 0)
    let px = -1e5, py = -1e5, raf = 0
    const tick = () => {
      raf = 0
      const { from: f, to: t, radius: r, falloff: fo } = opts.current
      // Read every position first, then write: one layout per frame however many letters.
      const boxes = letters.map((l) => l.getBoundingClientRect())
      let busy = false
      boxes.forEach((b, i) => {
        const d = Math.hypot(px - b.left - b.width / 2, py - b.top - b.height / 2) / r
        const lin = Math.max(0, 1 - d)
        const goal = fo === "linear" ? lin : fo === "gaussian" ? Math.exp(-4 * d * d) : lin * lin * (3 - 2 * lin)
        const v = pull[i] + (goal - pull[i]) * 0.22
        pull[i] = Math.abs(goal - v) < 0.002 ? goal : v
        if (pull[i] !== goal) busy = true
      })
      letters.forEach((l, i) => Object.assign(l.style, look(f, t, pull[i])))
      if (busy) raf = requestAnimationFrame(tick)
    }
    const go = () => { if (!raf) raf = requestAnimationFrame(tick) }
    const move = (e: PointerEvent) => { px = e.clientX; py = e.clientY; go() }
    // A finger lifts and the letters settle back, so on touch the text always ends up readable.
    const away = (e: PointerEvent) => { if (e.type === "pointerout" ? !e.relatedTarget : e.pointerType !== "mouse") { px = py = -1e5; go() } }
    const on = () => {
      addEventListener("pointermove", move, { passive: true }); addEventListener("pointerdown", move, { passive: true })
      addEventListener("pointerup", away); addEventListener("pointercancel", away); addEventListener("pointerout", away); addEventListener("scroll", go, { passive: true })
    }
    const off = () => {
      removeEventListener("pointermove", move); removeEventListener("pointerdown", move)
      removeEventListener("pointerup", away); removeEventListener("pointercancel", away); removeEventListener("pointerout", away); removeEventListener("scroll", go)
    }
    const io = new IntersectionObserver(([e]) => { off(); if (e.isIntersecting) on() })
    io.observe(el)
    return () => { io.disconnect(); off(); cancelAnimationFrame(raf) }
  }, [toks])

  let k = 0
  return (
    <Tag ref={ref} className={className} style={style}>
      <style href="sen-variable-proximity" precedence="default">{css}</style>
      <span className="sen-vp-sr">{text}</span>
      <span aria-hidden="true">
        {toks.map((w, i) => typeof w === "string" ? w : (
          <span key={i} className="sen-vp-w">{w.map((g) => <span key={k++} className="sen-vp-l" style={rest}>{g}</span>)}</span>
        ))}
      </span>
    </Tag>
  )
}
