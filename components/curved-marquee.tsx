// Curved Marquee: text that runs in a loop along a curve; drag it, or use the arrow keys, to push it along.
// From SenUI (https://senui.app/components/curved-marquee/). MIT.
import { useEffect, useId, useMemo, useRef, useState, type CSSProperties } from "react"

const css = `
.sen-cm { display: block; outline: none; touch-action: pan-y; -webkit-user-select: none; user-select: none; }
.sen-cm[data-drag] { cursor: grab; }
.sen-cm[data-drag]:active { cursor: grabbing; }
.sen-cm:focus-visible { outline: 2px solid currentColor; outline-offset: 4px; border-radius: 12px; }
.sen-cm svg { display: block; width: 100%; height: auto; overflow: visible; }
`

export type CurvedMarqueeProps = {
  /** The text that runs along the curve. */
  text: string
  /** How far the line bends: 1 sags in the middle, -1 arches, 0 is straight. */
  curve?: number
  /** Font size, in a drawing 1000 units wide that scales to fit its container. */
  size?: number
  /** Put between one copy of the text and the next. */
  separator?: string
  /** The way the text runs. */
  direction?: "left" | "right"
  /** Multiplies the pace: 2 is twice as fast. */
  speed?: number
  /** Stops the run. It can still be dragged. */
  paused?: boolean
  /** Drag with the pointer, arrow keys to push, space to stop and start. */
  draggable?: boolean
  /** Colour of the text. Defaults to the text colour. */
  color?: string
  className?: string
  style?: CSSProperties
}

export function CurvedMarquee({ text, curve = 0.5, size = 64, separator = "  ·  ", direction = "left", speed = 1, paused, draggable = true, color, className, style }: CurvedMarqueeProps) {
  const id = `sen-cm-${useId().replace(/[^\w-]/g, "")}`
  const svg = useRef<SVGSVGElement>(null), tp = useRef<SVGTextPathElement>(null), probe = useRef<SVGTextElement>(null)
  const unit = text + separator
  // Until the browser can measure, guess the length of one copy; the effect replaces the guess.
  const [len, setLen] = useState(() => Math.max(40, unit.length * size * 0.55))
  const lenRef = useRef(len)
  lenRef.current = len
  const opts = useRef({ direction, speed, paused })
  opts.current = { direction, speed, paused }
  const push = useRef<(v: number) => void>(() => {})

  // The curve: a gentle bend whose ends sit off both sides, so the text enters and leaves unseen.
  const bend = Math.max(-1, Math.min(1, curve)) * 200
  const top = Math.min(0.56 * bend, bend, 0) - size * 1.25, bottom = Math.max(0.56 * bend, bend, 0) + size * 0.45
  const d = `M -250 0 Q 500 ${2 * bend} 1250 0`
  const copies = Math.min(60, Math.ceil(1800 / len) + 1)
  const line = useMemo(() => unit.repeat(copies), [unit, copies])

  useEffect(() => {
    const measure = () => { const w = probe.current?.getComputedTextLength(); if (w) setLen(w) }
    measure()
    document.fonts?.ready.then(measure)
  }, [unit, size])

  useEffect(() => {
    const el = svg.current
    if (!el) return
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches
    let pos = 0, vel = 0, last = 0, raf = 0, seen = false, held = false, drag: { x: number; t: number } | null = null
    // A throw turns the run its way, as a belt would carry on, until the direction prop changes.
    let thrown: number | null = null, given = opts.current.direction
    const base = () => {
      const { direction: dir, paused: stop, speed: sp } = opts.current
      if (dir !== given) { given = dir; thrown = null }
      return still || held || stop ? 0 : (thrown ?? (dir === "right" ? -1 : 1)) * 70 * sp
    }
    const loop = (now: number) => {
      raf = 0
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0)
      last = now
      // After a throw the text glides back to its own pace.
      if (!drag) { vel += (base() - vel) * Math.min(1, dt * 2.5); pos += vel * dt }
      const L = lenRef.current
      tp.current?.setAttribute("startOffset", String(-(((pos % L) + L) % L)))
      if (seen && (drag || Math.abs(vel) > 0.5 || base())) raf = requestAnimationFrame(loop)
      else last = 0
    }
    const go = () => { if (!raf && seen) raf = requestAnimationFrame(loop) }
    push.current = (v: number) => { vel += v; go() }
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) go(); else { cancelAnimationFrame(raf); raf = 0; last = 0 } })
    io.observe(el)

    const scale = () => 1000 / Math.max(1, el.clientWidth)
    const down = (e: PointerEvent) => {
      if (!draggable || e.button) return
      el.setPointerCapture(e.pointerId)
      drag = { x: e.clientX, t: performance.now() }
      vel = 0
      go()
    }
    const move = (e: PointerEvent) => {
      if (!drag) return
      const now = performance.now(), du = (e.clientX - drag.x) * scale()
      pos -= du
      vel = -du / Math.max(0.008, (now - drag.t) / 1000)
      drag = { x: e.clientX, t: now }
    }
    const up = () => {
      if (!drag) return
      if (Math.abs(vel) > 40) thrown = Math.sign(vel)
      drag = null
      go()
    }
    const key = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); push.current(e.key === "ArrowLeft" ? 500 : -500) }
      else if (e.key === " " || e.key === "Enter") { e.preventDefault(); held = !held; go() }
    }
    el.addEventListener("pointerdown", down)
    el.addEventListener("pointermove", move)
    el.addEventListener("pointerup", up)
    el.addEventListener("pointercancel", up)
    const host = el.parentElement
    host?.addEventListener("keydown", key)
    return () => {
      io.disconnect(); cancelAnimationFrame(raf)
      el.removeEventListener("pointerdown", down); el.removeEventListener("pointermove", move)
      el.removeEventListener("pointerup", up); el.removeEventListener("pointercancel", up)
      host?.removeEventListener("keydown", key)
    }
  }, [draggable])

  // Paused, speed or direction changed: wake the loop so it eases to the new pace.
  useEffect(() => push.current(0), [paused, direction, speed])

  return (
    <div className={className ? `sen-cm ${className}` : "sen-cm"} data-drag={draggable || undefined} tabIndex={draggable ? 0 : undefined}
      role="marquee" aria-label={text} style={color ? { color, ...style } : style}>
      <style href="sen-curved-marquee" precedence="default">{css}</style>
      <svg ref={svg} viewBox={`0 ${top.toFixed(1)} 1000 ${(bottom - top).toFixed(1)}`} aria-hidden="true">
        <path id={id} d={d} fill="none" />
        <text ref={probe} fontSize={size} opacity="0" xmlSpace="preserve" style={{ whiteSpace: "pre" }}>{unit}</text>
        <text fontSize={size} fill="currentColor" xmlSpace="preserve" style={{ whiteSpace: "pre" }}>
          <textPath ref={tp} href={`#${id}`}>{line}</textPath>
        </text>
      </svg>
    </div>
  )
}
