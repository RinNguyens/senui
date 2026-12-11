// Elastic Slider: a slider that stretches like a rubber band when you drag past either end, thinning as it goes, and snaps back with a wobble when you let go.
// From SenUI (https://senui.app/components/elastic-slider/). MIT.
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react"

const css = `
.sen-es{display:flex;align-items:center;gap:12px;user-select:none;-webkit-user-select:none}
.sen-es-hit{position:relative;flex:1;min-width:80px;height:32px;display:flex;align-items:center;cursor:grab;touch-action:none;border-radius:99px;outline:none}
.sen-es-hit[data-drag]{cursor:grabbing}
.sen-es-hit:focus-visible{box-shadow:0 0 0 2px color-mix(in oklab,var(--sen-es-c) 55%,transparent)}
.sen-es-track{position:relative;width:100%;height:var(--sen-es-h);border-radius:99px;overflow:hidden;background:color-mix(in oklab,currentColor 13%,transparent);transition:height .25s cubic-bezier(.3,.7,.3,1)}
.sen-es-hit:hover .sen-es-track,.sen-es-hit[data-drag] .sen-es-track,.sen-es-hit:focus-visible .sen-es-track{height:calc(var(--sen-es-h)*1.75)}
.sen-es-fill{position:absolute;inset:0 auto 0 0;background:var(--sen-es-c)}
.sen-es-hit:not([data-drag]) .sen-es-fill{transition:width .22s cubic-bezier(.3,.7,.3,1)}
.sen-es-icon{display:grid;place-items:center;flex:none;opacity:.55;transition:opacity .2s}
.sen-es:hover .sen-es-icon{opacity:.85}
.sen-es-icon svg{display:block}
.sen-es-val{min-width:3ch;text-align:right;font-variant-numeric:tabular-nums;font-size:.875em;opacity:.7}
@media (prefers-reduced-motion:reduce){.sen-es *{transition:none!important}}
`

export type ElasticSliderProps = {
  /** Controlled value. Leave it out and the slider keeps its own. */
  value?: number
  /** Starting value when uncontrolled. */
  defaultValue?: number
  /** Lowest value. */
  min?: number
  /** Highest value. */
  max?: number
  /** Size of one step. */
  step?: number
  /** Called with the new value while dragging or pressing keys. */
  onChange?: (value: number) => void
  /** How far in px the track can stretch past an end. */
  stretch?: number
  /** Thickness of the track at rest in px. It thickens under the pointer. */
  thickness?: number
  /** Colour of the filled part. Defaults to the text colour. */
  color?: string
  /** Shown before the track, e.g. a quiet speaker. It is pulled along when the track stretches that way. */
  startIcon?: ReactNode
  /** Shown after the track, e.g. a loud speaker. */
  endIcon?: ReactNode
  /** Show the value after the track. */
  showValue?: boolean
  /** Turns the value into the text shown and read out, e.g. (v) => v + "%". */
  format?: (value: number) => string
  /** What a screen reader calls the slider. */
  ariaLabel?: string
  /** Multiplies the speed of the snap back. */
  speed?: number
  className?: string
  style?: CSSProperties
}

export function ElasticSlider({ value, defaultValue = 50, min = 0, max = 100, step = 1, onChange, stretch = 48, thickness = 8, color = "currentColor", startIcon, endIcon, showValue = true, format, ariaLabel = "Value", speed = 1, className, style }: ElasticSliderProps) {
  const [own, setOwn] = useState(defaultValue)
  const [drag, setDrag] = useState(false)
  const hit = useRef<HTMLDivElement>(null)
  const bar = useRef<HTMLDivElement>(null)
  const ic0 = useRef<HTMLSpanElement>(null)
  const ic1 = useRef<HTMLSpanElement>(null)
  const over = useRef(0)
  const raf = useRef(0)
  const v = Math.min(max, Math.max(min, value ?? own))
  const text = format ? format(v) : String(v)
  const M = Math.max(1, stretch)

  useEffect(() => () => cancelAnimationFrame(raf.current), [])

  const set = (x: number) => {
    const next = Math.min(max, Math.max(min, Math.round((x - min) / step) * step + min))
    const r = Math.round(next * 1e6) / 1e6
    if (r !== v) { setOwn(r); onChange?.(r) }
  }
  // Paint the stretch: longer on the side being pulled, thinner as it goes, the icon on that side dragged along.
  const paint = (o: number) => {
    over.current = o
    const W = hit.current?.offsetWidth || 1, k = Math.min(1, Math.abs(o) / M), b = bar.current
    if (b) {
      b.style.transformOrigin = o < 0 ? "right" : "left"
      b.style.transform = o ? `scaleX(${1 + Math.abs(o) / W}) scaleY(${1 - 0.38 * k})` : ""
    }
    const lead = o < 0 ? ic0.current : ic1.current, rest = o < 0 ? ic1.current : ic0.current
    if (lead) lead.style.transform = o ? `translateX(${o}px) scale(${1 + 0.22 * k})` : ""
    if (rest) rest.style.transform = ""
  }
  // A damped spring from where it was let go, so it overshoots once or twice and settles.
  const spring = (o0: number, v0: number) => {
    cancelAnimationFrame(raf.current)
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return paint(0)
    const w = 24 * speed, z = 0.32, wd = w * Math.sqrt(1 - z * z), t0 = performance.now()
    const frame = (now: number) => {
      const t = (now - t0) / 1000, e = Math.exp(-z * w * t)
      const o = e * (o0 * Math.cos(wd * t) + ((v0 + z * w * o0) / wd) * Math.sin(wd * t))
      const done = e * (Math.abs(o0) + Math.abs(v0) / w) < 0.25
      paint(done ? 0 : o)
      if (!done) raf.current = requestAnimationFrame(frame)
    }
    raf.current = requestAnimationFrame(frame)
  }
  const pick = (x: number) => {
    const r = hit.current!.getBoundingClientRect()
    set(min + ((x - r.left) / r.width) * (max - min))
    const d = x < r.left ? x - r.left : x > r.right ? x - r.right : 0
    // Rubber: the further you pull, the less it gives, and it never passes `stretch`.
    paint(Math.sign(d) * M * (1 - Math.exp(-Math.abs(d) / M)))
  }

  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button) return
    cancelAnimationFrame(raf.current)
    e.currentTarget.setPointerCapture(e.pointerId)
    setDrag(true)
    pick(e.clientX)
  }
  const up = () => { if (drag) { setDrag(false); spring(over.current, 0) } }
  const key = (e: KeyboardEvent) => {
    const big = Math.max(step, Math.round((max - min) / 10 / step) * step)
    const to = { ArrowRight: v + step, ArrowUp: v + step, ArrowLeft: v - step, ArrowDown: v - step, PageUp: v + big, PageDown: v - big, Home: min, End: max }[e.key]
    if (to === undefined) return
    e.preventDefault()
    // Pressing on against an end gives it a small kick, so the keyboard feels the rubber too.
    if ((to > max && v >= max) || (to < min && v <= min)) spring(over.current, Math.sign(to - v) * M * 9)
    set(to)
  }

  return (
    <div className={className ? `sen-es ${className}` : "sen-es"} style={{ "--sen-es-c": `var(--sen-es-color, ${color})`, "--sen-es-h": `${thickness}px`, ...style } as CSSProperties}>
      <style href="sen-elastic-slider" precedence="default">{css}</style>
      {startIcon && <span ref={ic0} className="sen-es-icon" aria-hidden="true">{startIcon}</span>}
      <div ref={hit} className="sen-es-hit" role="slider" tabIndex={0} aria-label={ariaLabel} aria-valuemin={min} aria-valuemax={max} aria-valuenow={v} aria-valuetext={text} aria-orientation="horizontal"
        data-drag={drag ? "" : undefined} onPointerDown={down} onPointerMove={(e) => drag && pick(e.clientX)} onPointerUp={up} onPointerCancel={up} onKeyDown={key}>
        <div ref={bar} className="sen-es-track">
          <div className="sen-es-fill" style={{ width: `${max > min ? ((v - min) / (max - min)) * 100 : 0}%` }} />
        </div>
      </div>
      {endIcon && <span ref={ic1} className="sen-es-icon" aria-hidden="true">{endIcon}</span>}
      {showValue && <span className="sen-es-val" aria-hidden="true">{text}</span>}
    </div>
  )
}
