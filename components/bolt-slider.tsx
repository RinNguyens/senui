// BoltSlider: slide to confirm, as the wooden bolt of an old double door. Drag the bolt across until it clears the other leaf; the door comes ajar, light shows through the gap and onUnlock fires.
// From SenUI (https://senui.app/components/bolt-slider/), first published in vnlogos Studio. MIT.
import { useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent } from "react"

const css = `
.sen-thencua-bolt { position: absolute; padding: 0; border: 0; cursor: grab; touch-action: none; user-select: none; -webkit-user-select: none; -webkit-tap-highlight-color: transparent; transition: transform .34s cubic-bezier(.3, 1.35, .5, 1); }
.sen-thencua-bolt:active { cursor: grabbing; }
.sen-thencua-bolt[data-held] { transition: none; }
.sen-thencua-bolt:focus-visible { outline: 2px solid #fff; outline-offset: 2px; }
.sen-thencua-leaf { transition: transform .5s cubic-bezier(.3, .8, .3, 1) .12s; }
@media (prefers-reduced-motion: reduce) { .sen-thencua-bolt, .sen-thencua-leaf { transition: none; } }
`

// Shares of the width: where the two leaves meet, where the bolt sits when locked, and how far it slides.
const SEAM = 0.22, LEFT = 0.04, LONG = 0.66, SLIDE = 0.26

export type BoltSliderProps = {
  /** Called when the bolt is drawn all the way back. */
  onUnlock?: () => void
  /** Called when the bolt is pushed home again. */
  onLock?: () => void
  /** Controlled state. Leave it out and the door keeps its own. */
  unlocked?: boolean
  /** Start with the bolt drawn. */
  defaultUnlocked?: boolean
  /** Width in px. It shrinks to fit a narrower container. */
  width?: number
  /** The words on the door while it is locked. */
  label?: string
  /** The words on the door once it is open. */
  doneLabel?: string
  /** Colour of the door. */
  wood?: string
  /** Colour of the bolt. */
  bolt?: string
  /** Colour of the light behind the door. */
  light?: string
  className?: string
  style?: CSSProperties
}

export function BoltSlider({ onUnlock, onLock, unlocked, defaultUnlocked = false, width = 280, label = "Kéo then để mở", doneLabel = "Cửa đã mở", wood = "#6a4228", bolt = "#b98a54", light = "#f6cf7a", className, style }: BoltSliderProps) {
  const [own, setOwn] = useState(defaultUnlocked)
  const open = unlocked ?? own
  // While a finger is on the bolt, `drag` is how far along it is (0 locked, 1 drawn).
  const [drag, setDrag] = useState<number | null>(null)
  const grab = useRef({ x: 0, from: 0, travel: 1 })
  const at = drag ?? (open ? 1 : 0)
  const settle = (next: boolean) => { setDrag(null); if (next === open) return; setOwn(next); if (next) onUnlock?.(); else onLock?.() }

  const down = (e: PointerEvent<HTMLButtonElement>) => {
    const door = e.currentTarget.parentElement
    if (!door || e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    grab.current = { x: e.clientX, from: open ? 1 : 0, travel: door.getBoundingClientRect().width * SLIDE }
    setDrag(open ? 1 : 0)
  }
  const move = (e: PointerEvent<HTMLButtonElement>) => { if (drag !== null) setDrag(Math.min(1, Math.max(0, grab.current.from + (e.clientX - grab.current.x) / grab.current.travel))) }
  // It has to go most of the way: a bolt left half drawn slides back.
  const up = () => { if (drag !== null) settle(open ? drag > 0.25 : drag > 0.78) }
  // Enter and Space arrive as a click with no pointer behind it.
  const click = (e: MouseEvent) => { if (e.detail === 0) settle(!open) }

  const h = 0.3
  const plank = `repeating-linear-gradient(90deg, transparent 0 ${Math.round(width * 0.11) - 1}px, rgb(0 0 0 / .32) 0 ${Math.round(width * 0.11)}px), repeating-linear-gradient(90deg, rgb(255 255 255 / .04) 0 1px, transparent 1px 4px), linear-gradient(180deg, color-mix(in srgb, ${wood} 88%, #fff), ${wood} 30%, color-mix(in srgb, ${wood} 80%, #000))`
  const nail = (y: string) => `radial-gradient(circle at 50% ${y}, #17110d 0 12%, transparent 16%)`
  const bracket = (left: number, extra?: CSSProperties): CSSProperties => ({ position: "absolute", left: `${left * 100}%`, width: "5.5%", top: "9%", height: "62%", borderRadius: 2, background: `${nail("12%")}, ${nail("88%")}, linear-gradient(90deg, color-mix(in srgb, ${wood} 70%, #000), color-mix(in srgb, ${wood} 92%, #fff) 45%, color-mix(in srgb, ${wood} 62%, #000))`, boxShadow: "0 2px 3px rgb(0 0 0 / .45)", pointerEvents: "none", ...extra })
  const swing = open && drag === null ? "rotateY(-38deg)" : "none"
  return (
    <div className={className} style={{ position: "relative", width, maxWidth: "100%", aspectRatio: `1 / ${h}`, borderRadius: 4, overflow: "hidden", perspective: width * 2.2, background: `linear-gradient(180deg, ${light}, color-mix(in srgb, ${light} 70%, #b4541a))`, fontFamily: "system-ui, sans-serif", ...style }}>
      <style href="sen-thencua" precedence="default">{css}</style>
      <div aria-hidden="true" style={{ position: "absolute", left: `${SEAM * 100}%`, right: 0, top: 0, bottom: 0, background: plank, boxShadow: "inset 2px 0 0 rgb(0 0 0 / .35)" }} />
      {/* The other leaf swings in a little once nothing holds it, and the room's light shows in the gap. */}
      <div aria-hidden="true" className="sen-thencua-leaf" style={{ position: "absolute", left: 0, width: `${SEAM * 100}%`, top: 0, bottom: 0, background: plank, transformOrigin: "0 50%", transform: swing }} />
      <span role="status" style={{ position: "absolute", left: `${(SEAM + 0.03) * 100}%`, right: "3%", bottom: "7%", textAlign: "center", fontSize: `clamp(9px, ${width * 0.043}px, 15px)`, fontWeight: 600, letterSpacing: ".04em", color: open ? light : "#f3e4c8", opacity: open ? 1 : 0.72, textShadow: "0 1px 1px rgb(0 0 0 / .5)" }}>{open ? doneLabel : label}</span>
      <button type="button" aria-pressed={open} aria-label={label} className="sen-thencua-bolt" data-held={drag !== null || undefined}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onClick={click}
        style={{ left: `${LEFT * 100}%`, width: `${LONG * 100}%`, top: "24%", height: "32%", borderRadius: 3, transform: `translateX(${((at * SLIDE) / LONG) * 100}%)`, background: `repeating-linear-gradient(0deg, rgb(0 0 0 / .07) 0 1px, transparent 1px 3px), linear-gradient(180deg, color-mix(in srgb, ${bolt} 78%, #fff), ${bolt} 35%, color-mix(in srgb, ${bolt} 68%, #000))`, boxShadow: "0 2px 4px rgb(0 0 0 / .5)" }}>
        {/* The peg your thumb pushes against. */}
        <span aria-hidden="true" style={{ position: "absolute", left: "62%", top: "50%", height: "76%", aspectRatio: "1", transform: "translate(-50%, -50%)", borderRadius: "50%", background: `radial-gradient(circle at 38% 32%, color-mix(in srgb, ${wood} 60%, #fff), color-mix(in srgb, ${wood} 75%, #000) 70%)`, boxShadow: "0 2px 2px rgb(0 0 0 / .45)" }} />
      </button>
      {/* The keeper on the other leaf turns about the same hinge as the leaf it is nailed to. */}
      <span aria-hidden="true" className="sen-thencua-leaf" style={bracket(0.08, { transformOrigin: `${(-0.08 / 0.055) * 100}% 50%`, transform: swing })} />
      <span aria-hidden="true" style={bracket(0.3)} />
      <span aria-hidden="true" style={bracket(0.79)} />
    </div>
  )
}
