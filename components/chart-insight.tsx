// Chart Insight: a small analytics card whose bars spring up, a trend line draws across them, and a cursor glides to the tallest bar to pop a tooltip with its gain; then it settles and plays again with new numbers.
// From SenUI (https://senui.app/components/chart-insight/). MIT.
import { useEffect, useId, useRef, useState, type CSSProperties } from "react"
import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react"

export type ChartInsightProps = {
  /** How many bars, four to ten. */
  bars?: number
  /** The tooltip's big text. Default: the tallest bar's gain over the bar before it, "+38%". */
  tip?: string
  /** The small line under it. */
  caption?: string
  /** Colour of the bars, the line and the sparkle. Also --sen-ici-a. */
  accent?: string
  /** Width in px; the height is three quarters of it. */
  size?: number
  /** Multiplies the pace. */
  speed?: number
  /** Stops on the current moment. */
  paused?: boolean
  /** Seeds the first round's bars; each round after adds one. */
  seed?: number
  /** Name of the picture for screen readers. */
  label?: string
  className?: string
  style?: CSSProperties
}

/** mulberry32: the same bars on the server and in every browser. */
function rng(seed: number) {
  let a = seed >>> 0
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}
/** Bars that rise with a wobble, the tallest late but not always last. */
function heights(n: number, seed: number) {
  const r = rng(seed * 7919 + 3)
  const h = Array.from({ length: n }, (_, i) => 0.3 + 0.42 * (i / (n - 1)) + (r() - 0.5) * 0.26)
  const top = n - 2 - Math.floor(r() * 2)
  h[top] = 0.98
  h[top - 1] = 0.98 / (1.18 + r() * 0.42)
  return h.map((v, i) => (i === top ? v : Math.min(0.86, Math.max(0.16, v))))
}
// Phase lengths in seconds: grow, line, glide, tooltip held, settle.
const STEP = [0.9, 0.55, 0.75, 2.6, 0.9]
const SP = { type: "spring", stiffness: 260, damping: 20 } as const

export function ChartInsight({ bars = 7, tip, caption = "vs last week", accent = "#c2255c", size = 340, speed = 1, paused = false, seed = 1, label = "A bar chart whose tallest bar is marked with its gain", className, style }: ChartInsightProps) {
  const ref = useRef<HTMLDivElement>(null)
  const uid = "sen-ici" + useId().replace(/[^\w-]/g, "")
  const reduce = useReducedMotion()
  const near = useInView(ref, { amount: 0.3 })
  const live = near && !paused && !reduce
  const [round, setRound] = useState(0)
  const [phase, setPhase] = useState(-1)
  useEffect(() => {
    if (!live) return
    const t = setTimeout(() => {
      if (phase >= STEP.length - 1) { setRound((r) => r + 1); setPhase(0) } else setPhase(phase + 1)
    }, phase < 0 ? 150 : (STEP[phase] * 1000) / speed)
    return () => clearTimeout(t)
  }, [live, phase, speed])
  const p = reduce ? 3 : phase

  const n = Math.min(10, Math.max(4, bars))
  const h = heights(n, seed + round)
  const top = h.indexOf(Math.max(...h))
  const gain = tip ?? `+${Math.round((h[top] / h[top - 1] - 1) * 100)}%`
  const X0 = 64, X1 = 288, base = 206, H = 100, slot = (X1 - X0) / n, bw = slot * 0.56
  const cx = (i: number) => X0 + slot * (i + 0.5)
  const ty = (i: number) => base - h[i] * H
  const line = h.map((_, i) => `${i ? "L" : "M"}${cx(i).toFixed(1)},${(ty(i) - 8).toFixed(1)}`).join("")
  const grown = p >= 0 && p < 4
  const tx = Math.min(cx(top), 262), tyy = ty(top) - 14

  return (
    <div ref={ref} role="img" aria-label={label} className={["sen-ici", className].filter(Boolean).join(" ")} style={{ "--sen-ici-a": accent, width: size, maxWidth: "100%", ...style } as CSSProperties}>
      <svg viewBox="0 0 340 256" width="100%" style={{ display: "block", overflow: "visible" }} aria-hidden="true">
        <defs>
          <filter id={uid + "s"} x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="8" stdDeviation="10" floodColor="#000" floodOpacity={0.1} /></filter>
          <linearGradient id={uid + "b"} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={accent} /><stop offset="1" stopColor={accent} stopOpacity={0.55} /></linearGradient>
          <clipPath id={uid + "c"}><motion.rect x={40} y={0} height={256} initial={false} animate={{ width: p >= 1 && p < 4 ? 270 : 0 }} transition={{ duration: reduce ? 0 : p >= 4 ? 0.3 : 0.8, ease: "easeInOut" }} /></clipPath>
        </defs>
        <rect x={34} y={26} width={272} height={204} rx={18} fill="var(--sen-ici-bg,Canvas)" stroke="currentColor" strokeOpacity={0.08} filter={`url(#${uid}s)`} />
        <rect x={54} y={46} width={66} height={8} rx={4} fill="currentColor" fillOpacity={0.16} />
        <rect x={54} y={60} width={40} height={6} rx={3} fill="currentColor" fillOpacity={0.08} />
        <rect x={250} y={44} width={38} height={16} rx={8} fill={accent} fillOpacity={0.1} />
        <rect x={259} y={50} width={20} height={4} rx={2} fill={accent} fillOpacity={0.55} />
        {[0, 1, 2].map((k) => <line key={k} x1={54} x2={290} y1={base - (k * H) / 2.4} y2={base - (k * H) / 2.4} stroke="currentColor" strokeOpacity={k ? 0.07 : 0.14} strokeDasharray={k ? "2 4" : undefined} />)}
        {h.map((v, i) => (
          <motion.rect key={i} x={cx(i) - bw / 2} y={base - v * H} width={bw} height={v * H} rx={Math.min(6, bw / 3)}
            fill={p >= 3 && p < 4 && i === top ? `url(#${uid}b)` : accent} style={{ originY: 1 }}
            initial={reduce ? false : { scaleY: 0 }} animate={{ scaleY: grown ? 1 : 0, fillOpacity: p >= 3 && p < 4 ? (i === top ? 1 : 0.18) : 0.32 }}
            transition={{ scaleY: grown ? { ...SP, delay: reduce ? 0 : i * 0.055 } : { duration: 0.35, ease: "easeIn", delay: (n - i) * 0.02 }, fillOpacity: { duration: 0.35 } }} />
        ))}
        <path d={line} clipPath={`url(#${uid}c)`} fill="none" stroke={accent} strokeWidth={1.8} strokeDasharray="4 4" strokeLinecap="round" strokeLinejoin="round" />
        <AnimatePresence>
          {p === 3 && <motion.g key={"t" + round} exit={{ opacity: 0, transition: { duration: 0.25 } }}>
            <g transform={`translate(${tx.toFixed(1)} ${tyy.toFixed(1)})`}>
              <motion.g initial={reduce ? false : { scale: 0.5, opacity: 0, y: 8 }} animate={{ scale: 1, opacity: 1, y: 0 }} transition={{ type: "spring", stiffness: 480, damping: 22 }} style={{ originY: 1 }}>
                <rect x={-38} y={-36} width={76} height={36} rx={10} fill="CanvasText" />
                <path d="M-6 0h12l-6 6Z" fill="CanvasText" />
                <text y={-19} textAnchor="middle" fontSize={14} fontWeight={750} fill="Canvas" style={{ fontVariantNumeric: "tabular-nums" }}>{gain}</text>
                <text y={-7} textAnchor="middle" fontSize={8} fontWeight={500} fill="Canvas" fillOpacity={0.7}>{caption}</text>
              </motion.g>
              <g transform="translate(37 -37)">
                <motion.path d="M0-9C1-2 2-1 9 0 2 1 1 2 0 9-1 2-2 1-9 0-2-1-1-2 0-9Z" fill={accent}
                  initial={reduce ? false : { scale: 0, rotate: -45 }} animate={reduce ? { scale: 1 } : { scale: [0, 1.1, 0.55, 1, 0.7], rotate: [-45, 0, 30, 45, 60] }} transition={{ duration: 2, delay: 0.25, ease: "easeInOut" }} />
              </g>
            </g>
          </motion.g>}
        </AnimatePresence>
        {!reduce && <motion.g initial={{ x: 320, y: 250, opacity: 0 }} animate={p >= 2 && p < 4 ? { x: cx(top) + 4, y: ty(top) + 16, opacity: 1 } : { x: 320, y: 250, opacity: 0 }}
          transition={{ type: "spring", stiffness: 120, damping: 18, opacity: { duration: 0.3 } }}>
          <path d="M0 0v15.5l4-3.7 2.8 6.2 2.6-1.2-2.8-6.1 5.6-.4Z" fill="CanvasText" stroke="Canvas" strokeWidth={1.3} strokeLinejoin="round" />
        </motion.g>}
      </svg>
    </div>
  )
}
