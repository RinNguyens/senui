// Text Cylinder: lines of text wrapped round a slowly turning glass cylinder; letters on the far side show through mirrored and faint, and you can drag it to spin it with a flick.
// From SenUI (https://senui.app/components/text-cylinder/). MIT.
import { useEffect, useMemo, useRef, type CSSProperties, type KeyboardEvent } from "react"

const graphemes = (s: string) => (typeof Intl !== "undefined" && Intl.Segmenter ? Array.from(new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(s), (g) => g.segment) : s.split(/(?:)/u))

const css = `
.sen-tc { position: relative; perspective: 1100px; touch-action: pan-y; cursor: grab; user-select: none; -webkit-user-select: none; border-radius: 12px; outline: none; }
.sen-tc:active { cursor: grabbing; }
.sen-tc:focus-visible { box-shadow: 0 0 0 2px var(--sen-tc-ring); }
.sen-tc-stage, .sen-tc-ring { position: absolute; left: 50%; top: 50%; transform-style: preserve-3d; }
.sen-tc-ring > span { position: absolute; left: 0; top: 0; text-align: center; white-space: pre; backface-visibility: visible; }
`

export type TextCylinderProps = {
  /** The text round the cylinder. Several strings make several rings, stacked, turning opposite ways. */
  text: string | string[]
  /** Put between repeats of a line, so short text still goes all the way round. */
  separator?: string
  /** Letters that fit round the cylinder at least; short text repeats to fill them. */
  fill?: number
  /** How much the cylinder leans towards you, in degrees. */
  tilt?: number
  /** Speed of the steady turn when nobody is touching it; 1 is a turn every half minute. Negative turns the other way. */
  speed?: number
  /** Stop turning on its own; dragging still works. */
  paused?: boolean
  /** How faint the letters on the far side are, from 0 (hidden) to 1 (as strong as the front). */
  back?: number
  /** Colour of the keyboard focus ring. */
  ring?: string
  className?: string
  style?: CSSProperties
}

const CH = 0.68 // the width given to one letter, in em

export function TextCylinder({ text, separator = " · ", fill = 28, tilt = -14, speed = 1, paused = false, back = 0.16, ring = "#3b82f6", className, style }: TextCylinderProps) {
  const lines = typeof text === "string" ? [text] : text
  const key = lines.join("\u0000")
  // Each ring: its letters, repeated with the separator until there are at least `fill` of them.
  const rings = useMemo(() => lines.map((l) => {
    const one = graphemes(l + separator), out: string[] = []
    while (out.length < Math.max(fill, one.length)) out.push(...one)
    return out
  }), [key, separator, fill]) // eslint-disable-line react-hooks/exhaustive-deps
  const n = Math.max(...rings.map((r) => r.length), 1)
  const radius = (n * CH) / (2 * Math.PI)
  const box = useRef<HTMLDivElement>(null)
  const nudge = useRef((_d: number) => {})
  const opt = useRef({ speed, paused, back, tilt })
  opt.current = { speed, paused, back, tilt }

  useEffect(() => {
    const el = box.current
    if (!el) return
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches
    const stage = el.firstElementChild as HTMLElement, rs = Array.from(stage.children) as HTMLElement[]
    // Start with the beginning of the first line facing you.
    let a = (-(graphemes(lines[0] ?? "").length - 1) / 2) * (360 / (rings[0]?.length || 1)), v = 0, raf = 0, seen = true, last = 0, drag: { x: number; t: number } | null = null, lean = 0, aim = 0
    const draw = () => {
      const o = opt.current
      lean += (aim - lean) * 0.08
      stage.style.transform = `rotateX(${o.tilt + lean}deg)`
      rs.forEach((r, j) => {
        const turn = j % 2 ? -a : a
        r.style.transform = `rotateY(${turn}deg)`
        const kids = r.children as HTMLCollectionOf<HTMLElement>
        for (let i = 0; i < kids.length; i++) {
          // Facing you: full strength. Round the back: faint, and seen mirrored through the glass.
          const f = Math.cos(((i * 360) / kids.length + turn) * (Math.PI / 180))
          kids[i].style.opacity = String(o.back + (1 - o.back) * Math.max(0, f) ** 1.5)
        }
      })
    }
    const frame = (now: number) => {
      const o = opt.current, dt = Math.min(0.05, (now - (last || now)) / 1000)
      last = now
      if (!drag) {
        // A flick carries on and slows down into the steady turn.
        v *= Math.exp(-dt * 1.8)
        a += (v + (o.paused || calm ? 0 : -o.speed * 12)) * dt
      }
      draw()
      if (seen) raf = requestAnimationFrame(frame)
    }
    const down = (e: PointerEvent) => { drag = { x: e.clientX, t: e.timeStamp }; v = 0; el.setPointerCapture(e.pointerId) }
    const move = (e: PointerEvent) => {
      const b = el.getBoundingClientRect()
      aim = calm ? 0 : ((e.clientY - b.top) / b.height - 0.5) * -12
      if (!drag) return
      const dx = e.clientX - drag.x, dt = Math.max(1, e.timeStamp - drag.t)
      a += dx * 0.45; v = calm ? 0 : v * 0.5 + ((dx * 0.45) / dt) * 1000 * 0.5
      drag = { x: e.clientX, t: e.timeStamp }
      if (calm) draw()
    }
    const up = () => { drag = null }
    const leave = () => { aim = 0 }
    // Arrow keys give it a push, as a flick would.
    nudge.current = (d: number) => { if (calm) { a += d * 0.25; draw() } else v += d }
    el.addEventListener("pointerdown", down); el.addEventListener("pointermove", move); el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up); el.addEventListener("pointerleave", leave)
    draw()
    const io = calm ? null : new IntersectionObserver(([e]) => { seen = e.isIntersecting; cancelAnimationFrame(raf); if (seen) { last = 0; raf = requestAnimationFrame(frame) } })
    io?.observe(el)
    return () => {
      cancelAnimationFrame(raf); io?.disconnect()
      el.removeEventListener("pointerdown", down); el.removeEventListener("pointermove", move); el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", up); el.removeEventListener("pointerleave", leave)
      nudge.current = () => {}
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rings, n])

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const d = e.key === "ArrowLeft" ? -160 : e.key === "ArrowRight" ? 160 : 0
    if (!d) return
    e.preventDefault()
    nudge.current(d)
  }

  const lh = 1.3, tall = rings.length * lh
  // Tall enough for the stack of rings plus the ellipse the tilt opens up at the top and bottom.
  const height = `${tall + 2 * radius * Math.sin((Math.abs(tilt) + 8) * (Math.PI / 180)) + 0.6}em`
  return (
    <div ref={box} className={`sen-tc${className ? " " + className : ""}`} role="img" aria-label={lines.join(". ")} aria-roledescription="rotating text" tabIndex={0} onKeyDown={onKey}
      style={{ width: `${2 * radius + 1.2}em`, height, "--sen-tc-ring": ring, ...style } as CSSProperties}>
      <style href="sen-text-cylinder" precedence="default">{css}</style>
      <div className="sen-tc-stage" aria-hidden="true">
        {rings.map((r, j) => (
          <div key={j} className="sen-tc-ring" style={{ top: `${(j - (rings.length - 1) / 2) * lh}em` }}>
            {r.map((c, i) => (
              <span key={i} style={{ width: `${CH}em`, marginLeft: `${-CH / 2}em`, marginTop: "-.6em", lineHeight: 1.2, transform: `rotateY(${(i * 360) / r.length}deg) translateZ(${radius}em)` }}>{c}</span>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}
