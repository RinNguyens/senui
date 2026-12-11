// Image Lens: a round magnifying glass that follows the pointer over an image, and can be dragged with a finger or moved with the arrow keys.
// From SenUI (https://senui.app/components/image-lens/). MIT.
import { useEffect, useRef, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react"

const css = `
.sen-lens { position: relative; display: inline-block; line-height: 0; touch-action: none; border-radius: var(--sen-lens-radius, 12px); outline: none; }
.sen-lens img { display: block; width: 100%; height: auto; border-radius: inherit; user-select: none; -webkit-user-select: none; -webkit-user-drag: none; }
.sen-lens:focus-visible { box-shadow: 0 0 0 2px var(--sen-lens-ring, #5b8def); }
.sen-lens[data-on][data-mouse] { cursor: none; }
.sen-lens-glass { position: absolute; left: 0; top: 0; width: var(--sen-lens-s); height: var(--sen-lens-s); border-radius: var(--sen-lens-shape); pointer-events: none; opacity: 0; scale: .5;
  translate: calc(var(--sen-lens-x) - var(--sen-lens-s) / 2) calc(var(--sen-lens-y) - var(--sen-lens-s) / 2 + var(--sen-lens-dy, 0px));
  background-repeat: no-repeat; background-color: #fff; background-size: calc(var(--sen-lens-w) * var(--sen-lens-z)) calc(var(--sen-lens-h) * var(--sen-lens-z));
  background-position: calc(var(--sen-lens-s) / 2 - var(--sen-lens-x) * var(--sen-lens-z)) calc(var(--sen-lens-s) / 2 - var(--sen-lens-y) * var(--sen-lens-z));
  box-shadow: 0 0 0 1.5px rgba(255,255,255,.9), 0 0 0 3px rgba(0,0,0,.16), 0 14px 30px -8px rgba(0,0,0,.5), inset 0 0 16px rgba(0,0,0,.28);
  transition: opacity .18s ease, scale .28s cubic-bezier(.3,1.5,.5,1); }
.sen-lens-glass::after { content: ""; position: absolute; inset: 0; border-radius: inherit; background: radial-gradient(60% 45% at 32% 22%, rgba(255,255,255,.4), rgba(255,255,255,0) 70%); }
.sen-lens[data-on] .sen-lens-glass { opacity: 1; scale: 1; }
.sen-lens[data-ease] .sen-lens-glass { transition: opacity .18s ease, scale .28s cubic-bezier(.3,1.5,.5,1), translate .25s ease, background-position .25s ease; }
@media (prefers-reduced-motion: reduce) { .sen-lens-glass, .sen-lens[data-ease] .sen-lens-glass { transition: opacity .15s linear; } }
`

export type ImageLensProps = {
  /** The image. Any URL, including a data: URL. */
  src: string
  /** What the image shows, for screen readers. */
  alt: string
  /** Magnification. 2.5 shows things two and a half times as large. */
  zoom?: number
  /** Diameter of the lens in px. */
  size?: number
  /** A round lens or a square one with soft corners. */
  shape?: "circle" | "square"
  /** Where the lens rests when nobody is using it, as fractions of the image ([0.5, 0.5] is the middle). Leave out and it hides. */
  rest?: [number, number]
  className?: string
  style?: CSSProperties
}

export function ImageLens({ src, alt, zoom = 2.5, size = 150, shape = "circle", rest, className, style }: ImageLensProps) {
  const ref = useRef<HTMLDivElement>(null)
  // Where the lens is, as fractions of the image, so it stays put when the image is resized.
  const at = useRef<[number, number]>(rest ?? [0.5, 0.5])
  const place = (fx: number, fy: number, on: boolean, ease = false) => {
    const el = ref.current
    if (!el) return
    at.current = [Math.max(0, Math.min(1, fx)), Math.max(0, Math.min(1, fy))]
    el.style.setProperty("--sen-lens-x", `${(at.current[0] * el.offsetWidth).toFixed(1)}px`)
    el.style.setProperty("--sen-lens-y", `${(at.current[1] * el.offsetHeight).toFixed(1)}px`)
    el.toggleAttribute("data-on", on)
    el.toggleAttribute("data-ease", ease)
  }
  const home = () => (rest ? place(rest[0], rest[1], true, true) : ref.current?.toggleAttribute("data-on", false))
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(() => {
      el.style.setProperty("--sen-lens-w", `${el.offsetWidth}px`)
      el.style.setProperty("--sen-lens-h", `${el.offsetHeight}px`)
      place(at.current[0], at.current[1], el.hasAttribute("data-on") || !!rest)
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [rest?.[0], rest?.[1]])
  const follow = (e: PointerEvent<HTMLDivElement>) => {
    const el = e.currentTarget, r = el.getBoundingClientRect()
    const touch = e.pointerType !== "mouse"
    el.toggleAttribute("data-mouse", !touch)
    // On a touch screen the lens floats above the finger, so the finger does not cover it.
    el.style.setProperty("--sen-lens-dy", touch ? `${-size * 0.7}px` : "0px")
    place((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, true)
  }
  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse") return
    e.currentTarget.setPointerCapture(e.pointerId)
    follow(e)
  }
  const move = (e: PointerEvent<HTMLDivElement>) => { if (e.pointerType === "mouse" || e.currentTarget.hasPointerCapture(e.pointerId)) follow(e) }
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 0.12 : 0.04
    const d: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }
    if (e.key === "Escape") return e.currentTarget.toggleAttribute("data-on", false)
    if (e.key === "Home") { e.preventDefault(); return place(0.5, 0.5, true, true) }
    if (!d[e.key]) return
    e.preventDefault()
    e.currentTarget.style.setProperty("--sen-lens-dy", "0px")
    place(at.current[0] + d[e.key][0], at.current[1] + d[e.key][1], true, true)
  }
  return (
    <div ref={ref} className={`sen-lens${className ? " " + className : ""}`} tabIndex={0} role="group" aria-roledescription="magnifier"
      aria-label={`${alt}. Move the magnifier with the arrow keys.`}
      onPointerMove={move} onPointerDown={down} onPointerLeave={(e) => { if (e.pointerType === "mouse") home() }} onPointerUp={(e) => { if (e.pointerType !== "mouse") home() }} onPointerCancel={home}
      onKeyDown={key} onFocus={() => place(at.current[0], at.current[1], true, true)} onBlur={home}
      style={{ "--sen-lens-s": `${size}px`, "--sen-lens-z": zoom, "--sen-lens-shape": shape === "circle" ? "50%" : "18%", ...style } as CSSProperties}>
      <style href="sen-image-lens" precedence="default">{css}</style>
      <img src={src} alt={alt} draggable={false} />
      <div className="sen-lens-glass" aria-hidden="true" style={{ backgroundImage: `url("${src.replace(/"/g, "%22")}")` }} />
    </div>
  )
}
