// Integration Hub: app tiles set round a lotus hub; one after another a pulse runs from a tile into the hub, the hub answers, and a pulse runs out to light another tile.
// From SenUI (https://senui.app/components/integration-hub/). MIT.
import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react"
import { motion, useInView, useReducedMotion } from "motion/react"

export type HubGlyph = "chat" | "mail" | "calendar" | "data" | "chart" | "folder" | "bell" | "card"
export type HubItem = { label: string; glyph?: HubGlyph; icon?: ReactNode; color?: string }

export type IntegrationHubProps = {
  /** The tiles round the hub, three to eight. Each has a label for screen readers, and a glyph or your own icon. */
  items?: HubItem[]
  /** What sits in the hub. Default: a lotus. */
  hub?: ReactNode
  /** Colour of the pulses, the hub and a lit tile. Also --sen-ihb-a. */
  accent?: string
  /** Width in px; the height is three quarters of it. */
  size?: number
  /** Multiplies the pace. */
  speed?: number
  /** Stops the pulses where they are. */
  paused?: boolean
  /** Name of the picture for screen readers. */
  label?: string
  className?: string
  style?: CSSProperties
}

const G: Record<HubGlyph, string> = {
  chat: "M5 6.5h14a1.5 1.5 0 0 1 1.5 1.5v7a1.5 1.5 0 0 1-1.5 1.5h-7l-4 3v-3H5A1.5 1.5 0 0 1 3.5 15V8A1.5 1.5 0 0 1 5 6.5Z",
  mail: "M4 6.5h16v11H4zM4.5 7l7.5 6 7.5-6",
  calendar: "M4.5 6.5h15v13h-15zM4.5 10.5h15M9 4.5v4M15 4.5v4",
  data: "M5 7c0-1.4 3.1-2.5 7-2.5S19 5.6 19 7s-3.1 2.5-7 2.5S5 8.4 5 7Zm0 0v10c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5V7M5 12c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5",
  chart: "M5 19.5h14M7.5 16v-5M12 16V7M16.5 16v-7.5",
  folder: "M3.5 7.5a1.5 1.5 0 0 1 1.5-1.5h4l2 2h8a1.5 1.5 0 0 1 1.5 1.5V17a1.5 1.5 0 0 1-1.5 1.5H5A1.5 1.5 0 0 1 3.5 17Z",
  bell: "M7 16.5V11a5 5 0 0 1 10 0v5.5l1.5 1.5h-13Zm3.5 3h3",
  card: "M3.5 7h17v10.5h-17zM3.5 10.5h17M7 14.5h4",
}
const ITEMS: HubItem[] = [
  { label: "Chat", glyph: "chat", color: "#3a7bd5" }, { label: "Calendar", glyph: "calendar", color: "#e8590c" }, { label: "Database", glyph: "data", color: "#2f9e6e" },
  { label: "Mail", glyph: "mail", color: "#7048e8" }, { label: "Reports", glyph: "chart", color: "#d08a1e" }, { label: "Files", glyph: "folder", color: "#0c8599" },
]
/** A pulse: a dash that grows, runs along the beam and fades under the tile or hub it reaches. Its ends start and stop under a tile, where the dash pattern wraps unseen. */
const RUN = { pathLength: [0, 0.3, 0.12], pathOffset: [0, 0.42, 0.88], opacity: [1, 1, 0] }
/** The order tiles take turns in: not round the ring, so the eye does not just walk the circle. */
const ORDER = [0, 3, 1, 4, 2, 5, 7, 6]

const Lotus = ({ c }: { c: string }) => (
  <g fill={c} stroke="none" transform="scale(1.4) translate(0 1)">
    <path d="M0 6C-3-1-1-8 0-11 1-8 3-1 0 6Z" />
    <path d="M0 6C-6 3-9-3-9-7-5-5-2-1 0 6Z" opacity={0.75} />
    <path d="M0 6C6 3 9-3 9-7 5-5 2-1 0 6Z" opacity={0.75} />
    <path d="M-12 1C-8 6-3 7 0 6-4 3-8 1-12 1Z M12 1C8 6 3 7 0 6 4 3 8 1 12 1Z" opacity={0.45} />
  </g>
)

export function IntegrationHub({ items = ITEMS, hub, accent = "#c2255c", size = 340, speed = 1, paused = false, label = "Apps connected through one hub", className, style }: IntegrationHubProps) {
  const ref = useRef<HTMLDivElement>(null)
  const uid = "sen-ihb" + useId().replace(/[^\w-]/g, "")
  const reduce = useReducedMotion()
  const near = useInView(ref, { amount: 0.2 })
  const live = near && !paused && !reduce
  const [beat, setBeat] = useState(0)
  const n = Math.min(8, Math.max(3, items.length))
  const step = 1.7 / speed
  useEffect(() => {
    if (!live) return
    const t = setTimeout(() => setBeat((b) => b + 1), step * 1000)
    return () => clearTimeout(t)
  }, [live, beat, step])

  const cx = 170, cy = 128
  const pts = Array.from({ length: n }, (_, i) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / n + Math.PI / n
    return [cx + 128 * Math.cos(a), cy + 86 * Math.sin(a)]
  })
  /** A gentle arc from a tile to the hub (or back), bowed to one side. */
  const arc = (i: number, out = false) => {
    const [x, y] = pts[i], mx = (x + cx) / 2, my = (y + cy) / 2, k = 0.22
    const qx = mx - (cy - y) * k, qy = my + (cx - x) * k
    return out ? `M${cx},${cy}Q${qx.toFixed(1)},${qy.toFixed(1)} ${x.toFixed(1)},${y.toFixed(1)}` : `M${x.toFixed(1)},${y.toFixed(1)}Q${qx.toFixed(1)},${qy.toFixed(1)} ${cx},${cy}`
  }
  const order = ORDER.filter((i) => i < n)
  const src = order[beat % n], dst = order[(beat + Math.ceil(n / 2)) % n]
  const go = step * 0.42

  return (
    <div ref={ref} role="img" aria-label={label} className={["sen-ihb", className].filter(Boolean).join(" ")} style={{ "--sen-ihb-a": accent, width: size, maxWidth: "100%", ...style } as CSSProperties}>
      <svg viewBox="0 0 340 256" width="100%" style={{ display: "block", overflow: "visible" }} aria-hidden="true">
        <defs>
          <radialGradient id={uid + "h"}><stop offset="0" stopColor={accent} stopOpacity={0.28} /><stop offset="1" stopColor={accent} stopOpacity={0} /></radialGradient>
          <filter id={uid + "s"} x="-40%" y="-40%" width="180%" height="180%"><feDropShadow dx="0" dy="3" stdDeviation="4" floodColor="#000" floodOpacity={0.12} /></filter>
        </defs>
        <ellipse cx={cx} cy={cy} rx={128} ry={86} fill="none" stroke="currentColor" strokeOpacity={0.08} strokeDasharray="2 5" />
        {pts.map((_, i) => <path key={i} d={arc(i)} fill="none" stroke="currentColor" strokeOpacity={reduce ? 0.22 : 0.12} strokeWidth={1.2} />)}
        {live && <g key={beat} fill="none" strokeLinecap="round" strokeWidth={2.6} stroke={accent}>
          <motion.path d={arc(src)} initial={{ pathLength: 0, pathOffset: 0, opacity: 1 }} animate={RUN} transition={{ duration: go, ease: "easeIn" }} />
          <motion.path d={arc(dst, true)} initial={{ pathLength: 0, pathOffset: 0, opacity: 1 }} animate={RUN} transition={{ duration: go, delay: go + 0.12, ease: "easeOut" }} />
        </g>}
        <circle cx={cx} cy={cy} r={58} fill={`url(#${uid}h)`} />
        {live && [0, 1].map((k) => <motion.circle key={k} cx={cx} cy={cy} fill="none" stroke={accent} initial={{ r: 30, opacity: 0.5 }} animate={{ r: 58, opacity: 0 }} transition={{ duration: 2.4 / speed, delay: (k * 1.2) / speed, repeat: Infinity, ease: "easeOut" }} />)}
        <motion.g key={"h" + beat} initial={false} animate={live ? { scale: [1, 1.1, 1] } : undefined} transition={{ delay: go, duration: 0.5, ease: "easeOut" }} style={{ x: cx, y: cy }}>
          <rect x={-29} y={-29} width={58} height={58} rx={17} fill="var(--sen-ihb-bg,Canvas)" stroke={accent} strokeOpacity={0.35} filter={`url(#${uid}s)`} />
          {hub ?? <Lotus c={accent} />}
        </motion.g>
        {pts.map(([x, y], i) => {
          const it = items[i], c = it.color ?? accent, on = live && (i === src || i === dst)
          return (
            <g key={i} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
              <motion.g initial={false} animate={{ scale: on ? 1.1 : 1 }} transition={{ type: "spring", stiffness: 420, damping: 18, delay: on && i === dst ? go * 2 : 0 }}>
                <rect x={-21} y={-21} width={42} height={42} rx={12} fill="var(--sen-ihb-bg,Canvas)" stroke={on ? c : "currentColor"} strokeOpacity={on ? 0.9 : 0.14} filter={`url(#${uid}s)`} />
                <rect x={-21} y={-21} width={42} height={42} rx={12} fill={c} fillOpacity={0.08} />
                {it.icon ? <foreignObject x={-11} y={-11} width={22} height={22}>{it.icon}</foreignObject>
                  : <path d={G[it.glyph ?? "chat"]} transform="translate(-12 -12)" fill="none" stroke={c} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />}
              </motion.g>
              {live && i === dst && <motion.g initial={{ scale: 0, opacity: 0 }} animate={{ scale: [0, 1.2, 1], opacity: [0, 1, 1, 0] }} transition={{ delay: go * 2 + 0.1, duration: step - go * 2, times: [0, 0.2, 0.3, 1] }}>
                <circle cx={16} cy={-16} r={7} fill={accent} />
                <path d="M12.8-16l2.2 2.2 4-4.2" fill="none" stroke="#fff" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
              </motion.g>}
            </g>
          )
        })}
      </svg>
    </div>
  )
}
