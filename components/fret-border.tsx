// FretBorder: a meander border (hồi văn), the key-fret line that frames altars, door panels and old book covers. One unbroken line draws itself around whatever you put inside.
// From SenUI (https://senui.app/components/fret-border/), first published in vnlogos Studio. MIT.
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react"

const css = `
.sen-hoi-van-line { stroke-dasharray: 1; stroke-dashoffset: 1; transition: stroke-dashoffset var(--sen-hoi-van-t) cubic-bezier(.55, .1, .3, 1); }
.sen-hoi-van-line[data-on] { stroke-dashoffset: 0; }
@media (prefers-reduced-motion: reduce) { .sen-hoi-van-line { transition: none; stroke-dashoffset: 0; } }
`

// One key on a grid 5 wide and 4 deep (0 is the outer edge): in, round, into the middle and out again.
const KEY = [[0, 4], [0, 0], [4, 0], [4, 3], [2, 3], [2, 2], [3, 2], [3, 1], [1, 1], [1, 4], [5, 4]]
// The square that fills each corner.
const CORNER = [[0, 4], [0, 1], [3, 1], [3, 4], [0, 4]]

/** Path data for a key-fret frame of w × h px, as one closed line. `cell` is the length of one key; keys stretch a little so a whole number fits each side. */
export function fretPath(w: number, h: number, cell: number): string {
  const s = cell / 5, c = s * 4
  if (w < c * 2 + cell * 0.6 || h < c * 2 + cell * 0.6) return ""
  // Each side is written as (distance along it, depth from the outer edge), then turned into place.
  const place = [
    (a: number, d: number) => [c + a, d],
    (a: number, d: number) => [w - d, c + a],
    (a: number, d: number) => [w - c - a, h - d],
    (a: number, d: number) => [d, h - c - a],
  ]
  const out: string[] = []
  place.forEach((at, side) => {
    const run = (side % 2 ? h : w) - c * 2, n = Math.max(1, Math.round(run / cell)), step = run / (n * 5)
    for (let i = 0; i < n; i++) for (const [x, y] of KEY) out.push(at((i * 5 + x) * step, y * s).map((v) => v.toFixed(1)).join(" "))
    for (const [x, y] of CORNER) out.push(at(run + x * s, y * s).map((v) => v.toFixed(1)).join(" "))
  })
  return `M${out.join("L")}Z`
}

export type FretBorderProps = {
  /** What the border goes around. */
  children?: ReactNode
  /** Colour of the line. Defaults to the text colour. */
  color?: string
  /** Thickness of the line, in px. */
  thickness?: number
  /** Length of one key, in px. The band is four fifths of this deep. */
  cell?: number
  /** Space between the border and the content, in px. */
  gap?: number
  /** Seconds the line takes to go all the way round. */
  duration?: number
  /** Start drawing when it scrolls into view (default) or straight away. */
  inView?: boolean
  className?: string
  style?: CSSProperties
}

export function FretBorder({ children, color = "currentColor", thickness = 2, cell = 20, gap = 14, duration = 2.4, inView = true, className, style }: FretBorderProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [box, setBox] = useState<[number, number]>([0, 0])
  const [on, setOn] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(() => { const r = el.getBoundingClientRect(); setBox([Math.round(r.width), Math.round(r.height)]) })
    ro.observe(el)
    if (!inView) { setOn(true); return () => ro.disconnect() }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); io.disconnect() } }, { threshold: 0.3 })
    io.observe(el)
    return () => { ro.disconnect(); io.disconnect() }
  }, [inView])
  // The line is inset by half its thickness so the outer edge is not cut off.
  const d = fretPath(box[0] - thickness, box[1] - thickness, cell)
  return (
    <div ref={ref} className={className} style={{ position: "relative", padding: cell * 0.8 + thickness + gap, ...style }}>
      <style href="sen-hoi-van" precedence="default">{css}</style>
      {d && (
        <svg aria-hidden="true" width={box[0]} height={box[1]} style={{ position: "absolute", inset: 0, display: "block", pointerEvents: "none" }}>
          <path className="sen-hoi-van-line" data-on={on || undefined} d={d} pathLength={1} transform={`translate(${thickness / 2} ${thickness / 2})`}
            fill="none" stroke={color} strokeWidth={thickness} strokeLinejoin="miter" style={{ "--sen-hoi-van-t": `${duration}s` } as CSSProperties} />
        </svg>
      )}
      {children}
    </div>
  )
}
