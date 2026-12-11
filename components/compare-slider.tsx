// Compare Slider: two pictures of the same thing laid one over the other, with a divider you drag, click or move with the arrow keys to see before and after.
// From SenUI (https://senui.app/components/compare-slider/). MIT.
import { Children, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react"

// --sen-compare-p is registered so the divider can glide to a click; --sen-compare-n is the nudge that shows it can move.
const css = `
@property --sen-compare-p{syntax:"<percentage>";inherits:true;initial-value:50%}
@property --sen-compare-n{syntax:"<percentage>";inherits:true;initial-value:0%}
.sen-compare{--sen-compare-x:clamp(0%,calc(var(--sen-compare-p) + var(--sen-compare-n)),100%);position:relative;overflow:hidden;isolation:isolate;user-select:none;-webkit-user-select:none;touch-action:pan-y;cursor:ew-resize}
.sen-compare[data-vertical]{touch-action:pan-x;cursor:ns-resize}
.sen-compare[data-glide]{transition:--sen-compare-p var(--sen-compare-t) cubic-bezier(.2,.8,.2,1)}
.sen-compare[data-nudge]{animation:sen-compare-nudge calc(var(--sen-compare-t)*3.6) cubic-bezier(.45,0,.55,1)}
@keyframes sen-compare-nudge{30%{--sen-compare-n:-9%}68%{--sen-compare-n:6%}}
.sen-compare-a>:is(img,svg,video,canvas,picture),.sen-compare-b>:is(img,svg,video,canvas,picture){display:block;width:100%;height:100%;object-fit:cover;pointer-events:none}
.sen-compare-b{position:absolute;inset:0;clip-path:inset(0 0 0 var(--sen-compare-x))}
.sen-compare[data-vertical] .sen-compare-b{clip-path:inset(var(--sen-compare-x) 0 0 0)}
.sen-compare-line{position:absolute;z-index:2;top:0;bottom:0;left:var(--sen-compare-x);width:2px;translate:-50% 0;background:var(--sen-compare-c);box-shadow:0 0 0 .5px rgb(0 0 0/.12),0 0 14px rgb(0 0 0/.3)}
.sen-compare[data-vertical] .sen-compare-line{top:var(--sen-compare-x);bottom:auto;left:0;right:0;width:auto;height:2px;translate:0 -50%}
.sen-compare-knob{position:absolute;top:50%;left:50%;translate:-50% -50%;display:grid;place-items:center;width:40px;height:40px;border-radius:50%;background:var(--sen-compare-c);color:rgb(0 0 0/.72);box-shadow:0 2px 12px rgb(0 0 0/.28);outline:0;transition:scale .2s}
.sen-compare-knob:focus-visible{box-shadow:0 0 0 3px rgb(0 0 0/.55),0 0 0 5px var(--sen-compare-c),0 2px 12px rgb(0 0 0/.28)}
.sen-compare:active .sen-compare-knob{scale:.92}
.sen-compare-knob svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.sen-compare[data-vertical] .sen-compare-knob svg{rotate:90deg}
.sen-compare-tag{position:absolute;z-index:1;top:12px;left:12px;padding:4px 9px;border-radius:99px;background:rgb(0 0 0/.5);color:#fff;font-size:12px;font-weight:600;line-height:1.2;backdrop-filter:blur(6px);pointer-events:none}
.sen-compare-tag[data-end]{left:auto;right:12px}
.sen-compare[data-vertical] .sen-compare-tag[data-end]{top:auto;bottom:12px;left:12px;right:auto}
@media (prefers-reduced-motion:reduce){.sen-compare{transition:none!important;animation:none!important}.sen-compare-knob{transition:none}}
`

export type CompareSliderProps = {
  /** Two children: the before, then the after. They should be the same size. */
  children: ReactNode
  /** Where the divider is, 0 to 100, when you hold the state. */
  value?: number
  /** Where the divider starts, 0 to 100. */
  defaultValue?: number
  /** Called with the new position, 0 to 100. */
  onChange?: (value: number) => void
  /** Divide top from bottom instead of left from right. */
  vertical?: boolean
  /** Colour of the divider and its handle. A light colour reads best. */
  color?: string
  /** Two short labels for the corners, like ["Before", "After"]. */
  labels?: [string, string]
  /** Nudge the divider once when it first comes into view, to show it moves. */
  hint?: boolean
  /** What a screen reader calls the handle. */
  label?: string
  /** Multiplies the speed of the glide and the nudge. */
  speed?: number
  className?: string
  style?: CSSProperties
}

export function CompareSlider({ children, value, defaultValue = 50, onChange, vertical = false, color = "#ffffff", labels, hint = true, label = "Before and after", speed = 1, className, style }: CompareSliderProps) {
  const [own, setOwn] = useState(defaultValue)
  const [glide, setGlide] = useState(false)
  const [nudge, setNudge] = useState(false)
  const box = useRef<HTMLDivElement>(null), knob = useRef<HTMLDivElement>(null), held = useRef(false)
  const v = value ?? own
  const [before, after] = Children.toArray(children)
  const set = (x: number) => { x = Math.max(0, Math.min(100, x)); if (value === undefined) setOwn(x); onChange?.(x) }
  const follow = (e: { clientX: number; clientY: number }) => {
    const r = box.current!.getBoundingClientRect()
    set(vertical ? ((e.clientY - r.top) / r.height) * 100 : ((e.clientX - r.left) / r.width) * 100)
  }

  useEffect(() => {
    const el = box.current
    if (!hint || !el || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNudge(true); io.disconnect() } }, { threshold: 0.6 })
    io.observe(el)
    return () => io.disconnect()
  }, [hint])

  return (
    <div ref={box} className={`sen-compare ${className ?? ""}`} data-vertical={vertical || undefined} data-glide={glide || undefined} data-nudge={nudge || undefined}
      style={{ "--sen-compare-p": `${v}%`, "--sen-compare-c": color, "--sen-compare-t": `${420 / speed}ms`, ...style } as CSSProperties}
      onPointerDown={(e) => {
        if (e.button !== 0) return
        e.preventDefault()
        e.currentTarget.setPointerCapture(e.pointerId)
        held.current = true
        setNudge(false); setGlide(true); follow(e)
        knob.current?.focus({ preventScroll: true })
      }}
      onPointerMove={(e) => { if (held.current) { setGlide(false); follow(e) } }}
      onPointerUp={() => { held.current = false }} onPointerCancel={() => { held.current = false }}
      onAnimationEnd={(e) => { if (e.target === e.currentTarget) setNudge(false) }}>
      <style href="sen-compare-slider" precedence="default">{css}</style>
      <div className="sen-compare-a">{before}</div>
      <div className="sen-compare-b">{after}</div>
      {labels && <><span className="sen-compare-tag">{labels[0]}</span><span className="sen-compare-tag" data-end="">{labels[1]}</span></>}
      <div className="sen-compare-line">
        <div ref={knob} role="slider" tabIndex={0} className="sen-compare-knob" aria-label={label} aria-orientation={vertical ? "vertical" : "horizontal"}
          aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(v)} aria-valuetext={`${Math.round(v)}%`}
          onKeyDown={(e) => {
            const step = e.shiftKey ? 10 : 1
            const by: Record<string, number> = { ArrowLeft: -step, ArrowRight: step, ArrowUp: vertical ? -step : step, ArrowDown: vertical ? step : -step, PageUp: 10, PageDown: -10 }
            const x = e.key === "Home" ? 0 : e.key === "End" ? 100 : e.key in by ? v + by[e.key] : NaN
            if (Number.isNaN(x)) return
            e.preventDefault(); e.stopPropagation()
            setNudge(false); setGlide(true); set(x)
          }}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 7l-5 5 5 5M15 7l5 5-5 5" /></svg>
        </div>
      </div>
    </div>
  )
}
