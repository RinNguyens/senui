// Layer Stack: an isometric stack of lacquer slabs, one for each layer of a system; in turn each lifts out in its own colour with a gold rim while the rest close the gap, and pointing at a name in the list picks that layer.
// From SenUI (https://senui.app/components/layer-stack/). MIT.
import { useEffect, useId, useRef, useState, type CSSProperties } from "react"
import { motion, useInView, useReducedMotion } from "motion/react"

const css = `
.sen-lys{--sen-lys-line:color-mix(in oklab,currentColor 16%,transparent);display:grid;grid-template-columns:1.35fr 1fr;align-items:center;gap:8px;max-width:100%;font-size:13px;line-height:1.3;text-align:left}
.sen-lys-svg{display:block;width:100%;overflow:visible}
.sen-lys-top{fill:var(--sen-lys-bg,Canvas);stroke:var(--sen-lys-line);stroke-width:1;stroke-linejoin:round}
.sen-lys-side{fill:color-mix(in oklab,currentColor 9%,var(--sen-lys-bg,Canvas));stroke:var(--sen-lys-line);stroke-width:1;stroke-linejoin:round}
.sen-lys-list{display:grid;gap:2px;margin:0;padding:0;list-style:none}
.sen-lys-item{display:flex;align-items:center;gap:9px;width:100%;padding:7px 10px;border:0;border-radius:10px;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer;opacity:.55;transition:opacity .25s,background-color .25s}
.sen-lys-item[aria-pressed=true]{opacity:1;background:color-mix(in oklab,var(--c) 10%,transparent)}
.sen-lys-item:focus-visible{outline:2px solid var(--sen-lys-a);outline-offset:1px}
.sen-lys-dot{flex:none;width:9px;height:9px;border-radius:3px;background:var(--c);transform:rotate(45deg)}
.sen-lys-name{font-weight:600}
.sen-lys-note{display:block;color:color-mix(in oklab,currentColor 55%,transparent);font-size:11.5px}
@media (prefers-reduced-motion:reduce){.sen-lys-item{transition:none}}
`

export type StackLayer = { label: string; note?: string; color?: string }

export type LayerStackProps = {
  /** The layers from top to bottom, two to six. */
  layers?: StackLayer[]
  /** Colour of focus rings, and of a layer with no colour of its own. Also --sen-lys-a. */
  accent?: string
  /** Colour of the rim round the lifted slab. */
  edge?: string
  /** Width in px. */
  size?: number
  /** Multiplies the pace of the cycle. */
  speed?: number
  /** Holds the layer that is out. */
  paused?: boolean
  /** Called when a layer lifts out, by the cycle or by the pointer. */
  onActiveChange?: (index: number) => void
  /** Name of the picture for screen readers. */
  label?: string
  className?: string
  style?: CSSProperties
}

const LAYERS: StackLayer[] = [
  { label: "Interface", note: "Pages and components", color: "#c2255c" },
  { label: "API", note: "Routes and auth", color: "#3a7bd5" },
  { label: "Workers", note: "Queues and jobs", color: "#d08a1e" },
  { label: "Data", note: "Tables and search", color: "#2f9e6e" },
  { label: "Edge", note: "Cache and CDN", color: "#7048e8" },
]
const A = 74, B = 37, T = 9, GAP = 24
const TOP = `M${-A},0L0,${-B}L${A},0L0,${B}Z`
const LEFT = `M${-A},0L0,${B}L0,${B + T}L${-A},${T}Z`
const RIGHT = `M${A},0L0,${B}L0,${B + T}L${A},${T}Z`
const SPRING = { type: "spring", stiffness: 210, damping: 24 } as const

export function LayerStack({ layers = LAYERS, accent = "#c2255c", edge = "#c9a24a", size = 440, speed = 1, paused = false, onActiveChange, label = "The layers of a system, one lifted out", className, style }: LayerStackProps) {
  const ref = useRef<HTMLDivElement>(null)
  const uid = "sen-lys" + useId().replace(/[^\w-]/g, "")
  const reduce = useReducedMotion()
  const near = useInView(ref, { amount: 0.25 })
  const [k, setK] = useState(0)
  const [held, setHeld] = useState(false)
  const n = Math.min(6, Math.max(2, layers.length))
  const live = near && !paused && !held && !reduce
  const pick = (i: number) => { setK(i); onActiveChange?.(i) }
  useEffect(() => {
    if (!live) return
    const t = setTimeout(() => pick((k + 1) % n), 2400 / speed)
    return () => clearTimeout(t)
  })

  const c = layers[k]?.color ?? accent
  const y0 = 118 - ((n - 2) * GAP) / 2
  const order = Array.from({ length: n }, (_, i) => n - 1 - i).filter((i) => i !== k).concat(k)

  return (
    <div ref={ref} role="group" aria-label={label} className={["sen-lys", className].filter(Boolean).join(" ")} style={{ "--sen-lys-a": accent, width: size, ...style } as CSSProperties}>
      <style>{css}</style>
      <svg className="sen-lys-svg" viewBox="0 0 250 250" aria-hidden="true">
        <defs>
          <linearGradient id={uid + "g"} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={c} />
            <stop offset="1" stopColor={c} stopOpacity={0.78} />
          </linearGradient>
          <linearGradient id={uid + "s"} x1="0" x2="1"><stop offset="0" stopColor="#fff" stopOpacity={0} /><stop offset=".5" stopColor="#fff" stopOpacity={0.55} /><stop offset="1" stopColor="#fff" stopOpacity={0} /></linearGradient>
          <clipPath id={uid + "c"}><path d={TOP} /></clipPath>
          <filter id={uid + "f"} x="-30%" y="-30%" width="160%" height="190%"><feDropShadow dx="0" dy="10" stdDeviation="8" floodColor="#000" floodOpacity={0.18} /></filter>
        </defs>
        <ellipse cx={102} cy={y0 + (n - 2) * GAP + 14 + B + T + 8} rx={70} ry={14} fill="currentColor" opacity={0.06} />
        {order.map((i) => {
          const on = i === k
          const slot = i < k ? i : i - 1
          return (
            <g key={i} transform={`translate(102 ${y0})`}>
              <motion.g initial={false} animate={on ? { x: 30, y: -34, opacity: 1 } : { x: 0, y: slot * GAP + 14, opacity: 0.8 }} transition={reduce ? { duration: 0 } : SPRING}>
                <g filter={on ? `url(#${uid}f)` : undefined}>
                  <path d={LEFT} className="sen-lys-side" style={on ? { fill: c, stroke: c } : undefined} />
                  <path d={RIGHT} className="sen-lys-side" style={on ? { fill: c, stroke: c } : undefined} />
                  {on && <path d={`${LEFT}${RIGHT}`} fill="#000" opacity={0.28} />}
                  {on && <path d={RIGHT} fill="#000" opacity={0.14} />}
                  <path d={TOP} className="sen-lys-top" style={on ? { fill: `url(#${uid}g)`, stroke: c } : undefined} />
                </g>
                {on && <>
                  <path d={`M${-A + 7},0L0,${-B + 3.5}L${A - 7},0L0,${B - 3.5}Z`} fill="none" stroke={edge} strokeWidth={1.3} strokeLinejoin="round" />
                  <path d={`M${-A},${T / 2}L0,${B + T / 2}L${A},${T / 2}`} fill="none" stroke={edge} strokeWidth={0.9} opacity={0.8} />
                  {!reduce && <g clipPath={`url(#${uid}c)`}>
                    <motion.rect key={k} y={-B} width={44} height={B * 2} fill={`url(#${uid}s)`} initial={{ x: -A - 50 }} animate={{ x: A + 10 }} transition={{ duration: 1.1, delay: 0.35, ease: [0.4, 0, 0.2, 1] }} />
                  </g>}
                </>}
              </motion.g>
            </g>
          )
        })}
      </svg>
      <ul className="sen-lys-list" onPointerLeave={() => setHeld(false)}>
        {layers.slice(0, n).map((l, i) => (
          <li key={i}>
            <button type="button" className="sen-lys-item" aria-pressed={i === k} style={{ "--c": l.color ?? accent } as CSSProperties}
              onPointerEnter={() => { setHeld(true); pick(i) }} onFocus={() => { setHeld(true); pick(i) }} onBlur={() => setHeld(false)} onClick={() => pick(i)}>
              <i className="sen-lys-dot" />
              <span><span className="sen-lys-name">{l.label}</span>{l.note && <span className="sen-lys-note">{l.note}</span>}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
