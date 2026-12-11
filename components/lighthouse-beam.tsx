// LighthouseBeam: a lighthouse beam sweeping across its container. Whatever you put inside stays in the dark and is lit only while the beam passes over it.
// From SenUI (https://senui.app/components/lighthouse-beam/), first published in vnlogos Studio. MIT.
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react"

export type LighthouseBeamProps = {
  /** The content the beam lights. */
  children?: ReactNode
  /** Seconds for one full turn of the lamp. */
  period?: number
  /** How many beams the lamp throws, evenly spaced round it. */
  beams?: number
  /** Width of each beam, in degrees. */
  spread?: number
  /** How much of the content still shows in the dark, from 0 to 1. */
  dim?: number
  /** Colour of the light. */
  color?: string
  /** Where the lamp stands across the container, from 0 (left) to 1 (right). */
  x?: number
  /** Where the lamp stands down the container, from 0 (top) to 1 (bottom). */
  y?: number
  /** Draw the white tower under the lamp. */
  tower?: boolean
  className?: string
  style?: CSSProperties
}

const START = -70

export function LighthouseBeam({ children, period = 10, beams = 2, spread = 26, dim = 0.14, color = "#ffe6a3", x = 0.5, y = 0.9, tower = true, className, style }: LighthouseBeamProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [calm, setCalm] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { setCalm(true); return }
    let raf = 0
    const t0 = performance.now()
    // The angle comes from the clock, not from frame counts, so the turn keeps an even pace on any screen.
    const frame = (now: number) => {
      el.style.setProperty("--sen-hai-dang-a", `${(START + ((now - t0) / 1000 / period) * 360) % 360}deg`)
      raf = requestAnimationFrame(frame)
    }
    const io = new IntersectionObserver(([e]) => { cancelAnimationFrame(raf); if (e.isIntersecting) raf = requestAnimationFrame(frame) })
    io.observe(el)
    return () => { cancelAnimationFrame(raf); io.disconnect() }
  }, [period])

  const n = Math.max(1, Math.round(beams)), at = `${x * 100}% ${y * 100}%`
  // One wedge per beam, soft at both edges like real light through a lens, repeated round the lamp.
  const wedge = (lit: string, dark: string) =>
    `repeating-conic-gradient(from calc(var(--sen-hai-dang-a) - ${spread / 2}deg) at ${at}, ${dark} 0deg, ${lit} ${spread * 0.38}deg, ${lit} ${spread * 0.62}deg, ${dark} ${spread}deg, ${dark} ${360 / n}deg)`
  const hide = calm ? undefined : wedge("#000", `rgb(0 0 0 / ${dim})`)
  // The light thins out with distance from the lamp.
  const fade = `radial-gradient(circle at ${at}, #000 0, #000 12%, rgb(0 0 0 / .35) 55%, transparent 95%)`
  return (
    <div ref={ref} className={className} style={{ position: "relative", overflow: "hidden", "--sen-hai-dang-a": `${START}deg`, ...style } as CSSProperties}>
      <div style={{ position: "relative", height: "100%", maskImage: hide, WebkitMaskImage: hide }}>{children}</div>
      <div aria-hidden="true" style={{ position: "absolute", inset: 0, pointerEvents: "none", mixBlendMode: "screen", maskImage: fade, WebkitMaskImage: fade,
        background: `radial-gradient(circle at ${at}, ${color}, color-mix(in srgb, ${color} 40%, transparent) 14px, transparent 60px), ${wedge(`color-mix(in srgb, ${color} 42%, transparent)`, "transparent")}` }} />
      {tower && (
        <svg aria-hidden="true" width="30" height="100" viewBox="0 0 24 80" style={{ position: "absolute", left: `${x * 100}%`, top: `${y * 100}%`, transform: "translate(-50%, -9.25px)", overflow: "visible", pointerEvents: "none" }}>
          {/* Tower, gallery, lamp room and dome: white like most lighthouses on the Vietnamese coast. */}
          <path d="M8.2 12.5h7.6l2.8 67.5H5.4z" fill="#ece6d8" />
          <path d="M12 12.5h3.8l2.8 67.5H12z" fill="rgb(0 0 0 / .16)" />
          <path d="M10.6 30h2.8v4.4h-2.8zM10.6 50h2.8v4.4h-2.8zM10.2 70h3.6v10h-3.6z" fill="#2a2a2e" />
          <rect x="5.6" y="10.6" width="12.8" height="2.2" rx=".6" fill="#2a2a2e" />
          <rect x="8.4" y="4" width="7.2" height="6.8" fill={color} />
          <path d="M8.4 4v6.8M12 4v6.8M15.6 4v6.8" stroke="#2a2a2e" strokeWidth=".7" />
          <path d="M7.6 4.4Q12-1.4 16.4 4.4z" fill="#b3241c" />
          <path d="M12 0.2v-1.8" stroke="#2a2a2e" strokeWidth=".8" />
        </svg>
      )}
    </div>
  )
}
