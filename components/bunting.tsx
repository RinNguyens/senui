// Bunting: strings of small triangular festival flags (cờ đuôi nheo) in five colours, hung across the top of a section. The strings sag and cross, and every flag flutters in the wind on its own beat.
// From SenUI (https://senui.app/components/bunting/), first published in vnlogos Studio. MIT.
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react"

const css = `
.sen-coduoinheo-flag { transform-box: fill-box; transform-origin: 50% 0; animation: sen-coduoinheo-wave 1.5s ease-in-out infinite alternate; }
/* The wind comes from one side, so a flag leans that way and flaps around the lean. */
@keyframes sen-coduoinheo-wave {
  0% { transform: skewX(calc(var(--sen-coduoinheo-w) * -4deg)); }
  55% { transform: skewX(calc(var(--sen-coduoinheo-w) * 9deg)) scaleY(.95); }
  100% { transform: skewX(calc(var(--sen-coduoinheo-w) * 17deg)) scaleY(.88) rotate(calc(var(--sen-coduoinheo-w) * 3deg)); }
}
@media (prefers-reduced-motion: reduce) { .sen-coduoinheo-flag { animation: none; } }
`
const COLORS = ["#d8261c", "#f4c20d", "#1f8a4c", "#1f5fb4", "#8a3fa0"]

export type BuntingProps = {
  /** How many strings. */
  rows?: number
  /** Flag colours, used in turn along each string. */
  colors?: string[]
  /** 0 hangs still, 1 is a breeze, 2 a windy day. */
  wind?: number
  /** Width of a flag in px. */
  size?: number
  /** How far a string dips in the middle, in px. */
  sag?: number
  /** Colour of the strings. Defaults to the text colour. */
  string?: string
  /** Content shown under the bunting. */
  children?: ReactNode
  className?: string
  style?: CSSProperties
}

export function Bunting({ rows = 2, colors = COLORS, wind = 1, size = 26, sag = 30, string = "currentColor", children, className, style }: BuntingProps) {
  const svg = useRef<SVGSVGElement>(null)
  const [W, setW] = useState(1200)
  useEffect(() => {
    const el = svg.current
    if (!el) return
    const ro = new ResizeObserver(() => setW(Math.max(200, Math.round(el.getBoundingClientRect().width))))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const palette = colors.join("|")
  const lines = useMemo(() => Array.from({ length: rows }, (_, r) => {
    const tones = palette.split("|")
    // Strings start high on one side and end high on the other in turn, so neighbours cross as they do over a village lane.
    const y0 = 5 + r * size * 0.5, y1 = 5 + (rows - 1 - r) * size * 0.5
    const cy = (y0 + y1) / 2 + 2 * sag * (0.6 + ((r * 0.618) % 1) * 0.4)
    const n = Math.max(3, Math.floor(W / (size * 1.12)))
    const flags = Array.from({ length: n }, (__, i) => {
      const u = (i + 0.5) / n, v = 1 - u
      return { x: u * W, y: v * v * y0 + 2 * u * v * cy + u * u * y1, a: (Math.atan2(2 * v * (cy - y0) + 2 * u * (y1 - cy), W) * 180) / Math.PI, c: tones[(i + r * 2) % tones.length], k: (i * 0.618 + r * 0.37) % 1 }
    })
    return { d: `M0 ${y0}Q${W / 2} ${cy} ${W} ${y1}`, flags }
  }), [rows, palette, size, sag, W])
  const H = Math.ceil(9 + (rows - 1) * size * 0.5 + sag + size * 1.45)
  const s = size / 2, drop = size * 1.4
  return (
    <div className={className} style={{ position: "relative", ...style }}>
      <style href="sen-coduoinheo" precedence="default">{css}</style>
      <svg ref={svg} aria-hidden="true" width="100%" height={H} style={{ position: "absolute", left: 0, top: 0, display: "block", overflow: "hidden", pointerEvents: "none", "--sen-coduoinheo-w": wind } as CSSProperties}>
        {lines.map((l, r) => (
          <g key={r}>
            <path d={l.d} fill="none" stroke={string} strokeWidth="1" opacity=".6" />
            {l.flags.map((f, i) => (
              <g key={i} transform={`translate(${f.x.toFixed(1)} ${f.y.toFixed(1)}) rotate(${f.a.toFixed(1)})`}>
                <g className="sen-coduoinheo-flag" style={wind > 0 ? { animationDuration: `${((1.1 + f.k * 0.9) / Math.max(0.5, wind)).toFixed(2)}s`, animationDelay: `${(-f.k * 2).toFixed(2)}s` } : { animation: "none" }}>
                  <path d={`M${-s} 0H${s}L0 ${drop}Z`} fill={f.c} />
                  <path d={`M0 0H${s}L0 ${drop}Z`} fill="#000" opacity=".13" />
                </g>
              </g>
            ))}
          </g>
        ))}
      </svg>
      {children !== undefined ? <div style={{ position: "relative" }}>{children}</div> : <div style={{ height: H }} />}
    </div>
  )
}
