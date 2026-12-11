// Shared Whiteboard: a picture of a whiteboard where three named cursors work at once: one drags a sticky note into place, one draws a selection round a card, one leaves a comment that pops up.
// From SenUI (https://senui.app/components/shared-whiteboard/). MIT.
import { useEffect, useId, useRef, useState, type CSSProperties } from "react"
import { motion, useInView, useReducedMotion } from "motion/react"

export type BoardPerson = { name: string; color?: string }

export type SharedWhiteboardProps = {
  /** The three people on the board: the one who drags, the one who selects, the one who comments. */
  people?: BoardPerson[]
  /** The words in the comment. */
  comment?: string
  /** The words on the sticky note. */
  note?: string
  /** Colour of the card on the board. Also --sen-wbd-a. */
  accent?: string
  /** Colour of the sticky note. */
  noteColor?: string
  /** Width in px; the height is about seven tenths of it. */
  size?: number
  /** Multiplies the pace. */
  speed?: number
  /** Stops after the round on screen. */
  paused?: boolean
  /** Name of the picture for screen readers. */
  label?: string
  className?: string
  style?: CSSProperties
}

const PEOPLE: BoardPerson[] = [{ name: "Mai", color: "#c2255c" }, { name: "Tuấn", color: "#3a7bd5" }, { name: "Linh", color: "#2f9e6e" }]
const ARROW = "M0 0V15.5L4.2 11.6 7.1 18 9.6 16.9 6.8 10.6H12.4Z"
const T = 7.2, HOLD = 2
const graphemes = (s: string) => [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(s)].length

/** One cursor with its name tag. */
function Cursor({ p, x, y, times, scale, ini, tr }: { p: Required<BoardPerson>; x: number[]; y: number[]; times: number[]; scale?: number[]; ini: false | undefined; tr: object }) {
  const w = 12 + graphemes(p.name) * 6.4
  return (
    <motion.g initial={ini ?? { x: x[0], y: y[0] }} animate={{ x, y, scale: scale ?? 1 }} transition={{ ...tr, times }}>
      <path d={ARROW} fill={p.color} stroke="#fff" strokeWidth={1.3} strokeLinejoin="round" />
      <rect x={11} y={17} width={w} height={17} rx={8.5} fill={p.color} />
      <text x={11 + w / 2} y={28.5} textAnchor="middle" fontSize={10} fontWeight={600} fill="#fff">{p.name}</text>
    </motion.g>
  )
}

export function SharedWhiteboard({ people = PEOPLE, comment = "Looks good!", note = "Ship Friday", accent = "#c2255c", noteColor = "#ffd43b", size = 360, speed = 1, paused = false, label = "Three people editing one whiteboard at the same time", className, style }: SharedWhiteboardProps) {
  const ref = useRef<HTMLDivElement>(null)
  const uid = "sen-wbd" + useId().replace(/[^\w-]/g, "")
  const reduce = useReducedMotion()
  const near = useInView(ref, { amount: 0.3 })
  const live = near && !paused && !reduce
  const [run, setRun] = useState(0)
  const still = reduce || run === 0
  const ini = still ? false : undefined
  const [a, b, c] = [0, 1, 2].map((i) => ({ name: people[i]?.name ?? PEOPLE[i].name, color: people[i]?.color ?? PEOPLE[i].color! }))
  const dur = T / speed, all = (T + HOLD) / speed
  const tr = { duration: dur, ease: "easeInOut" } as const
  const at = (t: number, more: object = {}) => ({ delay: (t * T) / speed, ...more })

  useEffect(() => { if (live) setRun((r) => r + 1) }, [live])
  useEffect(() => {
    if (!live || !run) return
    const t = setTimeout(() => setRun((r) => r + 1), all * 1000)
    return () => clearTimeout(t)
  }, [run, live, all])

  const mt = [0, 0.18, 0.25, 0.52, 0.6, 0.8]
  const cw = 18 + graphemes(comment) * 5.9

  return (
    <div ref={ref} role="img" aria-label={label} className={["sen-wbd", className].filter(Boolean).join(" ")} style={{ "--sen-wbd-a": accent, width: size, maxWidth: "100%", ...style } as CSSProperties}>
      <svg viewBox="0 0 360 250" width="100%" style={{ display: "block", overflow: "visible", fontFamily: "inherit" }} aria-hidden="true">
        <defs>
          <pattern id={uid + "d"} width={14} height={14} patternUnits="userSpaceOnUse"><circle cx={7} cy={7} r={0.9} fill="currentColor" opacity={0.16} /></pattern>
          <filter id={uid + "s"} x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="3" stdDeviation="4" floodColor="#000" floodOpacity={0.14} /></filter>
        </defs>
        <rect x={0.5} y={0.5} width={359} height={249} rx={18} fill="var(--sen-wbd-bg,Canvas)" stroke="currentColor" strokeOpacity={0.1} />
        <rect x={0.5} y={0.5} width={359} height={249} rx={18} fill={`url(#${uid}d)`} />
        <rect x={100} y={88} width={106} height={68} rx={12} fill={accent} fillOpacity={0.09} stroke={accent} strokeOpacity={0.25} />
        <circle cx={124} cy={108} r={6} fill={accent} fillOpacity={0.45} />
        <path d="M110 146l22-22 16 15 10-9 32 16Z" fill={accent} fillOpacity={0.3} />

        <motion.g key={run} initial={ini ?? { opacity: 0 }} animate={{ opacity: still ? 1 : [0, 1, 1, 0] }} transition={{ duration: all, times: [0, 0.04, 0.95, 1] }}>
          <motion.rect x={92} y={80} fill="#3a7bd5" fillOpacity={0.06} stroke={b.color} strokeWidth={1.2} strokeDasharray="4 3"
            initial={ini ?? { width: 0, height: 0 }} animate={{ width: [0, 0, 122, 122], height: [0, 0, 84, 84] }} transition={{ ...tr, times: [0, 0.16, 0.5, 1] }} />
          {[[92, 80], [214, 80], [92, 164], [214, 164]].map(([x, y], i) => (
            <g key={i} transform={`translate(${x} ${y})`}>
              <motion.rect x={-3.5} y={-3.5} width={7} height={7} rx={1.5} fill="var(--sen-wbd-bg,Canvas)" stroke={b.color} strokeWidth={1.3} initial={ini ?? { scale: 0 }} animate={{ scale: 1 }} transition={at(0.5 + i * 0.02, { type: "spring", stiffness: 600, damping: 18 })} />
            </g>
          ))}
          <g transform="translate(140 178)">
            <motion.g initial={ini ?? { opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} transition={at(0.53, { duration: 0.3 })}>
              <rect x={-30} y={-9} width={60} height={18} rx={9} fill={b.color} />
              <text y={3.5} textAnchor="middle" fontSize={9.5} fontWeight={600} fill="#fff">122 × 84</text>
            </motion.g>
          </g>

          <motion.g initial={ini ?? { x: 222, y: 172 }} animate={{ x: [222, 222, 222, 252, 252, 252], y: [172, 172, 172, 48, 48, 48], rotate: [0, 0, -3, 5, -3, -3], scale: [1, 1, 1.07, 1.07, 1, 1] }} transition={{ ...tr, times: mt }}>
            <rect width={56} height={54} rx={4} fill={noteColor} filter={`url(#${uid}s)`} />
            <rect width={56} height={9} rx={4} fill="#000" opacity={0.06} />
            <text x={7} y={26} fontSize={9.5} fontWeight={600} fill="#3b2f00">{note}</text>
            <rect x={7} y={33} width={34} height={3} rx={1.5} fill="#3b2f00" opacity={0.25} />
            <rect x={7} y={40} width={24} height={3} rx={1.5} fill="#3b2f00" opacity={0.25} />
          </motion.g>

          <g transform="translate(304 212)">
            <motion.circle fill="none" stroke={c.color} strokeWidth={1.5} initial={ini ?? { r: 2, opacity: 0 }} animate={{ r: [2, 2, 16], opacity: still ? 0 : [0, 0.8, 0] }} transition={at(0.63, { duration: 0.5, times: [0, 0.01, 1] })} />
            <motion.g initial={ini ?? { scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={at(0.66, { type: "spring", stiffness: 420, damping: 17 })} style={{ originX: 1, originY: 1 }}>
              <path d={`M-4 -4H${-cw - 30}a14 14 0 0 1-14-14v0a14 14 0 0 1 14-14H-18a14 14 0 0 1 14 14Z`} fill="var(--sen-wbd-bg,Canvas)" stroke="currentColor" strokeOpacity={0.12} filter={`url(#${uid}s)`} />
              <circle cx={-cw - 28} cy={-18} r={8} fill={c.color} />
              <text x={-cw - 28} y={-14.5} textAnchor="middle" fontSize={9} fontWeight={700} fill="#fff">{c.name.slice(0, 1)}</text>
              <text x={-cw - 15} y={-14.5} fontSize={10.5} fill="currentColor">{comment}</text>
            </motion.g>
          </g>

          <Cursor p={b} x={[34, 96, 96, 218, 218, 242]} y={[30, 84, 84, 168, 168, 138]} times={[0, 0.12, 0.16, 0.5, 0.56, 0.72]} ini={ini} tr={tr} />
          <Cursor p={a} x={[300, 248, 248, 278, 278, 312]} y={[214, 198, 198, 74, 74, 30]} times={mt} scale={[1, 1, 0.86, 0.86, 1, 1]} ini={ini} tr={tr} />
          <Cursor p={c} x={[22, 22, 306, 306]} y={[226, 226, 214, 214]} times={[0, 0.28, 0.6, 1]} ini={ini} tr={tr} />
        </motion.g>
      </svg>
    </div>
  )
}
