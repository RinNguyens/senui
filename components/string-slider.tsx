// StringSlider: a slider drawn as the đàn bầu, the one-string zither. Pull the string to set a value; it bends where you hold it and shivers when you let go.
// From SenUI (https://senui.app/components/string-slider/), first published in vnlogos Studio. MIT.
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react"

/** Clamp a number to a range and round it to the nearest step. */
export const snapTo = (x: number, min: number, max: number, step: number) => {
  const v = Math.round((Math.min(max, Math.max(min, x)) - min) / step) * step + min
  return Math.min(max, Math.round(v * 1e6) / 1e6)
}

export type StringSliderProps = {
  /** Controlled value. Leave it out and the slider keeps its own. */
  value?: number
  /** Starting value when uncontrolled. */
  defaultValue?: number
  /** Lowest value, at the rod end of the string. */
  min?: number
  /** Highest value, at the peg end of the string. */
  max?: number
  /** Size of one step. */
  step?: number
  /** Called with the new value while the string is pulled. */
  onChange?: (value: number) => void
  /** Height in px. The width follows the container. */
  height?: number
  /** Colour of the string and the thumb. Defaults to the text colour. */
  color?: string
  /** Colour of the lacquered body. */
  wood?: string
  /** Colour of the gourd and the inlay dots. */
  gourd?: string
  /** What a screen reader calls the slider. */
  ariaLabel?: string
  className?: string
  style?: CSSProperties
}

export function StringSlider({ value, defaultValue = 40, min = 0, max = 100, step = 1, onChange, height = 84, color = "currentColor", wood = "#4a2618", gourd = "#d39a3a", ariaLabel = "Đàn bầu", className, style }: StringSliderProps) {
  const root = useRef<HTMLDivElement>(null)
  const line = useRef<SVGPathElement>(null)
  const blur = useRef<SVGPathElement>(null)
  const raf = useRef(0)
  const [own, setOwn] = useState(defaultValue)
  const [W, setW] = useState(300)
  // How far the held point is pulled off the resting line, in px. null means nobody is holding.
  const [pull, setPull] = useState<number | null>(null)
  const v = Math.min(max, Math.max(min, value ?? own))
  const H = height

  // The string runs from the gourd on the rod down to the bridge at the far end.
  const x0 = 34, y0 = H * 0.34, x1 = W - 30, y1 = H - 27
  const at = (val: number) => { const k = max > min ? (val - min) / (max - min) : 0; return { x: x0 + k * (x1 - x0), y: y0 + k * (y1 - y0) } }
  const shape = (d: number, val: number) => { const p = at(val); return `M${x0} ${y0.toFixed(1)}L${p.x.toFixed(1)} ${(p.y + d).toFixed(1)}L${x1} ${y1.toFixed(1)}` }
  const { x: hx, y: hy } = at(v)

  useEffect(() => {
    const el = root.current
    if (!el) return
    const ro = new ResizeObserver(() => setW(Math.max(200, Math.round(el.getBoundingClientRect().width))))
    ro.observe(el)
    return () => { ro.disconnect(); cancelAnimationFrame(raf.current) }
  }, [])

  // Let go: the kink swings through the resting line and dies away, with a faint blur of where it has been.
  const shiver = (from: number, val: number) => {
    cancelAnimationFrame(raf.current)
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const start = performance.now(), p = at(val)
    const frame = (now: number) => {
      const e = (now - start) / 1000, amp = from * Math.exp(-e * 3.6)
      const still = Math.abs(amp) < 0.35
      line.current?.setAttribute("d", shape(still ? 0 : amp * Math.cos(e * 58), val))
      blur.current?.setAttribute("d", still ? "" : `${shape(amp, val)}L${p.x.toFixed(1)} ${(p.y - amp).toFixed(1)}Z`)
      if (!still) raf.current = requestAnimationFrame(frame)
    }
    raf.current = requestAnimationFrame(frame)
  }

  const set = (next: number) => { if (next !== v) { setOwn(next); onChange?.(next) } }
  const hold = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    const u = Math.min(1, Math.max(0, (e.clientX - r.left - x0) / (x1 - x0)))
    const next = snapTo(min + u * (max - min), min, max, step)
    const dy = e.clientY - r.top - at(next).y
    // A string that is held is never quite straight, even when the pointer is right on it.
    const lim = H * 0.26, d = Math.max(-lim, Math.min(lim, dy))
    setPull(Math.abs(d) < 5 ? (d < 0 ? -5 : 5) : d)
    set(next)
  }
  const down = (e: PointerEvent<HTMLDivElement>) => { cancelAnimationFrame(raf.current); blur.current?.setAttribute("d", ""); e.currentTarget.setPointerCapture(e.pointerId); hold(e) }
  const up = () => { if (pull !== null) { shiver(pull, v); setPull(null) } }
  const key = (e: KeyboardEvent) => {
    const big = Math.max(step, (max - min) / 10)
    const to = ({ ArrowRight: v + step, ArrowUp: v + step, ArrowLeft: v - step, ArrowDown: v - step, PageUp: v + big, PageDown: v - big, Home: min, End: max } as Record<string, number | undefined>)[e.key]
    if (to === undefined) return
    e.preventDefault()
    const next = snapTo(to, min, max, step)
    set(next)
    shiver(H * 0.12, next)
  }

  // The harmonic points a player touches: halves, thirds, quarters of the string, marked in mother-of-pearl.
  const nodes = [1 / 2, 1 / 3, 1 / 4, 1 / 5, 1 / 6].map((f) => x1 - f * (x1 - x0))
  return (
    <div ref={root} role="slider" tabIndex={0} aria-label={ariaLabel} aria-valuemin={min} aria-valuemax={max} aria-valuenow={v} aria-orientation="horizontal"
      className={className} onPointerDown={down} onPointerMove={(e) => { if (pull !== null) hold(e) }} onPointerUp={up} onPointerCancel={up} onKeyDown={key}
      style={{ position: "relative", width: "100%", height: H, color, cursor: pull === null ? "grab" : "grabbing", touchAction: "none", userSelect: "none", ...style }}>
      <svg aria-hidden="true" width="100%" height={H} style={{ display: "block", overflow: "visible" }} fill="none">
        {/* The body: a long shallow box, a little narrower at the rod end, on two small feet. */}
        <path d={`M12 ${H - 20}L${W - 8} ${H - 23}V${H - 7}L12 ${H - 9}Z`} fill={wood} />
        <path d={`M12 ${H - 20}L${W - 8} ${H - 23}`} stroke="#fff" strokeOpacity={0.28} strokeWidth={1} />
        <path d={`M22 ${H - 8}v6M${W - 20} ${H - 7}v5`} stroke={wood} strokeWidth={5} strokeLinecap="round" />
        {nodes.map((x) => <circle key={x} cx={x} cy={H - 15} r={1.8} fill={gourd} />)}
        {/* The bridge and the tuning peg at the far end. */}
        <path d={`M${x1 - 4} ${H - 22}L${x1} ${y1}L${x1 + 4} ${H - 22}Z`} fill={gourd} />
        <path d={`M${x1 + 12} ${H - 30}V${H - 14}`} stroke={gourd} strokeWidth={4} strokeLinecap="round" />
        {/* The rod: buffalo horn, bending away from the string, and the gourd the string passes through. */}
        <path d={`M${x0 - 6} ${H - 20}C${x0 - 6} ${H * 0.5} ${x0 - 2} ${H * 0.2} ${x0 - 22} 5`} stroke={wood} strokeWidth={3.4} strokeLinecap="round" />
        <path d={`M${x0 - 5} ${y0 - 7}c9 -1 12 5 10 9s-7 7 -12 6c-4 -1 -5 -4 -4 -8s2 -7 6 -7Z`} fill={gourd} />
        <path ref={blur} fill="currentColor" opacity={0.16} />
        <path ref={line} d={shape(pull ?? 0, v)} stroke="currentColor" strokeWidth={1.4} strokeLinejoin="round" />
        <circle cx={hx} cy={hy + (pull ?? 0)} r={pull === null ? 5 : 6.5} fill={gourd} stroke="currentColor" strokeWidth={1.4} style={{ transition: "r .15s" }} />
      </svg>
    </div>
  )
}
