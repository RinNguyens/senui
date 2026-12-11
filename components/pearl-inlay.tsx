// PearlInlay: text inlaid in mother-of-pearl. The letters are filled with a shifting iridescence, cut into small pieces like real shell, and set into dark wood grain; the colours slide as the pointer moves.
// From SenUI (https://senui.app/components/pearl-inlay/), first published in vnlogos Studio. MIT.
import { useId, useRef, type CSSProperties, type PointerEvent, type ReactNode } from "react"

/** The colours a shell turns through as it is tilted. */
export const KHAM_TRAI_PEARL = ["#f5f0e6", "#f4c6d4", "#c6e8d6", "#b6d2f2", "#f2e8b4", "#e3c2ec", "#c4efe6"]

const css = `
.sen-khamtrai-pearl { color: transparent; -webkit-text-fill-color: transparent; -webkit-background-clip: text; background-clip: text; transition: background-position .3s ease-out; }
@media (prefers-reduced-motion: reduce) { .sen-khamtrai-pearl { transition: none; } }
@media (forced-colors: active) { .sen-khamtrai-pearl { -webkit-text-fill-color: CanvasText; background: none; } }
`

export type PearlInlayProps = {
  /** The text to inlay. */
  children: ReactNode
  /** Colour of the wood. "transparent" leaves only the pearl letters. */
  wood?: string
  /** The colours of the shell, in the order they follow each other. */
  pearl?: string[]
  /** Cut the shell into small pieces with dark joints, as the craftsman has to. */
  pieces?: boolean
  /** Draw the grain of the wood. */
  grain?: boolean
  /** A different seed gives a different plank. */
  seed?: number
  className?: string
  style?: CSSProperties
}

export function PearlInlay({ children, wood = "#2a150b", pearl = KHAM_TRAI_PEARL, pieces = true, grain = true, seed = 2, className, style }: PearlInlayProps) {
  const id = `sen-khamtrai-${useId().replace(/[^a-z0-9]/gi, "")}`
  const root = useRef<HTMLSpanElement>(null)
  // Two CSS variables carry the pointer, so nothing re-renders while it moves.
  const move = (e: PointerEvent<HTMLSpanElement>) => {
    const el = root.current
    if (!el) return
    const r = el.getBoundingClientRect()
    el.style.setProperty("--sen-px", ((e.clientX - r.left) / r.width).toFixed(3))
    el.style.setProperty("--sen-py", ((e.clientY - r.top) / r.height).toFixed(3))
  }
  const joint = "rgb(24 12 6 / .6)"
  const layers = [
    // The joints between pieces of shell, two directions so the pieces come out as small lozenges.
    ...(pieces ? [`repeating-linear-gradient(108deg, transparent 0 .46em, ${joint} .46em calc(.46em + 1px))`, `repeating-linear-gradient(24deg, transparent 0 .74em, ${joint} .74em calc(.74em + 1px))`] : []),
    // The fine ridges of the shell, which is what breaks the light into colours.
    "repeating-linear-gradient(7deg, rgb(255 255 255 / .3) 0 1px, transparent 1px 4px)",
    `linear-gradient(118deg, ${[...pearl, pearl[0]].join(", ")})`,
  ]
  const still = layers.slice(0, -1).map(() => "0 0")
  return (
    <span ref={root} className={className} onPointerMove={move}
      style={{ position: "relative", display: "inline-block", overflow: "hidden", padding: ".45em .8em", borderRadius: 4, background: wood, boxShadow: wood === "transparent" ? undefined : "inset 0 0 0 1px rgb(255 255 255 / .06), inset 0 0 1.4em rgb(0 0 0 / .5)", ...style }}>
      <style href="sen-khamtrai" precedence="default">{css}</style>
      {grain && wood !== "transparent" && (
        <svg aria-hidden="true" width="100%" height="100%" style={{ position: "absolute", inset: 0 }}>
          <filter id={id} x="0" y="0" width="100%" height="100%">
            {/* Noise stretched a long way in one direction reads as grain: lighter, redder streaks in the dark wood. */}
            <feTurbulence type="fractalNoise" baseFrequency="0.004 0.19" numOctaves="3" seed={seed} />
            <feColorMatrix type="matrix" values="0 0 0 0 0.66  0 0 0 0 0.36  0 0 0 0 0.18  1.7 0 0 0 -0.62" />
          </filter>
          <rect width="100%" height="100%" filter={`url(#${id})`} />
        </svg>
      )}
      <span className="sen-khamtrai-pearl"
        style={{ position: "relative", display: "block", backgroundImage: layers.join(", "), backgroundSize: [...still.map(() => "auto"), "320% 320%"].join(", "),
          backgroundPosition: [...still, "calc(var(--sen-px, .3) * 100%) calc(var(--sen-py, .4) * 100%)"].join(", "),
          // The shell sits a hair below the wood: a dark lip above, a thin catch of light below.
          filter: "drop-shadow(0 -1px 0 rgb(0 0 0 / .75)) drop-shadow(0 1px 0 rgb(255 255 255 / .22))" }}>
        {children}
      </span>
    </span>
  )
}
