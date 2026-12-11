// Mod Patrol: a moderator robot with a badge watches a chat; messages arrive one by one, it scans each, ticks the good ones, and squints at the bad one until a red seal lands on it and its count of blocked messages goes up.
// From SenUI (https://senui.app/components/mod-patrol/). MIT.
import { useEffect, useRef, useState, type CSSProperties } from "react"
import { motion, useInView, useReducedMotion } from "motion/react"

export type PatrolMessage = {
  /** Who wrote it. */
  author: string
  /** The message. Keep it under about 22 characters. */
  text: string
  /** The robot blocks it. */
  bad?: boolean
  /** Colour of the author's dot. */
  color?: string
}

export type ModPatrolProps = {
  /** The messages, up to four. Each round starts one further down the list. */
  messages?: PatrolMessage[]
  /** The word on the red seal. */
  seal?: string
  /** The word after the count under the robot. */
  blocked?: string
  /** Colour of the robot. Also --sen-mpt-c. */
  color?: string
  /** Colour of the lotus bud and the badge. Also --sen-mpt-a. */
  accent?: string
  /** Width in px; the height is three quarters of it. */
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

const MSGS: PatrolMessage[] = [
  { author: "Mai", text: "Is the docs site down?" }, { author: "Tuan", text: "Back up now, thanks!" },
  { author: "x9_win", text: "FREE coins!! click here", bad: true }, { author: "Linh", text: "Shipping v2 on Friday" },
]
const HUES = ["#3a7bd5", "#2f9e6e", "#7048e8", "#d08a1e"]
const RED = "#e03131", OK = "#2f9e44", BX = 72, BY = 142, MX = 150, GAP = 1.3
const first = (s: string) => ([...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(s)][0]?.segment ?? "").toUpperCase()
const css = `.sen-mpt-blink{transform-box:fill-box;transform-origin:center;animation:sen-mpt-blink 3.4s infinite}.sen-mpt[data-still] *{animation-play-state:paused}@keyframes sen-mpt-blink{0%,90%,100%{transform:scaleY(1)}95%{transform:scaleY(.1)}}@media (prefers-reduced-motion:reduce){.sen-mpt *{animation:none!important}}`

export function ModPatrol({ messages = MSGS, seal = "SPAM", blocked = "blocked", color = "#4c6ef5", accent = "#e64980", size = 360, speed = 1, paused = false, label = "A moderator robot checking chat messages and blocking the spam", className, style }: ModPatrolProps) {
  const ref = useRef<HTMLDivElement>(null)
  const reduce = useReducedMotion()
  const near = useInView(ref, { amount: 0.3 })
  const live = near && !paused && !reduce
  const [run, setRun] = useState(0)
  const n = Math.min(4, messages.length)
  const list = Array.from({ length: n }, (_, i) => messages[(i + Math.max(0, run - 1)) % n])
  const still = reduce || run === 0
  const s = (t: number) => t / speed
  const T = (i: number) => 0.3 + i * GAP
  const end = T(n - 1) + 0.75 + 2.4

  useEffect(() => { if (live) setRun((r) => r + 1) }, [live])
  useEffect(() => {
    if (!live || !run) return
    const t = setTimeout(() => setRun((r) => r + 1), s(end) * 1000)
    return () => clearTimeout(t)
  }, [run, live])

  const at = (t: number, more: object = {}) => ({ delay: s(t), ...more })
  const ini = still ? false : undefined
  const C = "var(--sen-mpt-c)", A = "var(--sen-mpt-a)"
  // One track for the whole round: the eyes narrow and the brows drop while a bad message is being read.
  const bad = list.map((m, i) => (m.bad ? i : -1)).filter((i) => i >= 0)
  const squint = { v: [1], t: [0] }
  for (const i of bad) { const a = T(i) + 0.2; squint.v.push(1, 0.42, 0.42, 1); squint.t.push(a / end, (a + 0.12) / end, (a + 0.85) / end, (a + 1) / end) }
  squint.v.push(1); squint.t.push(1)
  const hits = bad.map((i) => T(i) + 0.75)
  const counts = still ? [bad.length] : [...hits.keys(), bad.length]
  const track = (on: number, off: number) => ({ animate: still ? {} : { opacity: squint.v.map((v) => (v < 1 ? on : off)) }, transition: { duration: s(end), times: squint.t, ease: "linear" as const } })

  return (
    <div ref={ref} role="img" aria-label={label} data-still={live ? undefined : ""} className={["sen-mpt", className].filter(Boolean).join(" ")} style={{ "--sen-mpt-c": color, "--sen-mpt-a": accent, width: size, maxWidth: "100%", ...style } as CSSProperties}>
      <style>{css}</style>
      <svg viewBox="0 0 360 270" width="100%" style={{ display: "block", overflow: "visible", fontFamily: "inherit" }} aria-hidden="true">
        <g key={run}>
          {list.map((m, i) => {
            const y = 26 + i * 56, t = T(i), c = m.color ?? HUES[i % 4]
            return (
              <g key={i}>
                <motion.path d={`M${BX + 32},${BY}C${BX + 62},${BY} ${MX - 30},${y + 22} ${MX - 3},${y + 22}`} fill="none" stroke={m.bad ? RED : C} strokeWidth={1.6} strokeDasharray="3 4" strokeLinecap="round" initial={ini ?? { opacity: 0 }} animate={{ opacity: still ? 0 : [0, 0.9, 0.9, 0] }} transition={at(t + 0.2, { duration: s(0.75), times: [0, 0.2, 0.75, 1] })} />
                <g transform={`translate(${MX} ${y})`}>
                  <motion.g initial={ini ?? { opacity: 0, x: 26 }} animate={{ opacity: 1, x: 0 }} transition={at(t, { type: "spring", stiffness: 300, damping: 24 })}>
                    <rect width={196} height={44} rx={14} fill="var(--sen-mpt-bg,Canvas)" stroke="currentColor" strokeOpacity={0.12} />
                    <motion.g initial={ini} animate={{ opacity: m.bad ? 0.32 : 1 }} transition={at(t + 0.75, { duration: 0.2 })}>
                      <circle cx={22} cy={22} r={11} fill={c} />
                      <text x={22} y={26} fontSize={10} fontWeight={700} fill="#fff" textAnchor="middle">{first(m.author)}</text>
                      <text x={41} y={18.5} fontSize={9.5} fontWeight={650} fill="currentColor" opacity={0.55}>{m.author}</text>
                      <text x={41} y={32.5} fontSize={10.5} fill="currentColor">{m.text}</text>
                    </motion.g>
                    {m.bad ? (
                      <g transform="translate(158 22)">
                        <motion.g initial={ini ?? { scale: 2.8, rotate: -34, opacity: 0 }} animate={{ scale: 1, rotate: -9, opacity: 1 }} transition={at(t + 0.75, { type: "spring", stiffness: 520, damping: 16 })}>
                          <rect x={-27} y={-11} width={54} height={22} rx={5} fill="var(--sen-mpt-bg,Canvas)" stroke={RED} strokeWidth={1.7} />
                          <rect x={-24} y={-8} width={48} height={16} rx={3} fill="none" stroke={RED} strokeWidth={0.7} />
                          <text y={3.4} fontSize={9} fontWeight={850} letterSpacing={1.1} fill={RED} textAnchor="middle">{seal}</text>
                        </motion.g>
                      </g>
                    ) : (
                      <g transform="translate(176 22)">
                        <motion.g initial={ini ?? { scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={at(t + 0.7, { type: "spring", stiffness: 520, damping: 15 })}>
                          <circle r={8.5} fill={OK} />
                          <path d="M-3.8 0l2.6 2.6 4.8-5" fill="none" stroke="#fff" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" />
                        </motion.g>
                      </g>
                    )}
                  </motion.g>
                </g>
              </g>
            )
          })}
        </g>
        <ellipse cx={BX} cy={226} rx={36} ry={5} fill="currentColor" opacity={0.12} />
        <g transform={`translate(${BX} ${BY}) scale(.84)`}>
          <motion.g key={run} initial={ini} animate={{ y: still || !bad.length ? 0 : [0, -13, 0] }} transition={at(T(bad[0] ?? 0) + 0.78, { duration: s(0.42), ease: "easeOut" })}>
            <path d="M-27 56q-16 7-14 25M27 56q16 7 14 25" fill="none" stroke={C} strokeWidth={9} strokeLinecap="round" />
            <rect x={-9} y={33} width={18} height={12} fill={C} /><rect x={-9} y={33} width={18} height={12} opacity={0.22} />
            <rect x={-28} y={42} width={56} height={40} rx={16} fill={C} />
            <path d="M0 50l11 4v8c0 7-5 11-11 14c-6-3-11-7-11-14v-8Z" fill="#fff" />
            <path d="M0 55.5l1.9 4 4.3.5-3.2 3 .9 4.3L0 65.2l-3.9 2.1.9-4.3-3.2-3 4.3-.500Z" fill={A} />
            <path d="M0-37V-54" stroke={C} strokeWidth={3.5} strokeLinecap="round" />
            <path d="M0-72c6.5 5 8.5 12 0 19c-8.5-7-6.5-14 0-19Z" fill={A} />
            <rect x={-54} y={-9} width={10} height={20} rx={5} fill={C} /><rect x={44} y={-9} width={10} height={20} rx={5} fill={C} />
            <rect x={-46} y={-37} width={92} height={74} rx={26} fill={C} />
            <rect x={-33} y={-29} width={26} height={5} rx={2.5} fill="#fff" opacity={0.3} />
            <rect x={-34} y={-20} width={68} height={45} rx={17} fill="#16161d" />
            <g className="sen-mpt-blink">
              <motion.g initial={ini} animate={still ? {} : { scaleY: squint.v }} transition={{ duration: s(end), times: squint.t, ease: "linear" }}>
                <rect x={-17} y={-5} width={10} height={16} rx={5} fill="#fff" /><rect x={11} y={-5} width={10} height={16} rx={5} fill="#fff" />
              </motion.g>
            </g>
            <motion.path d="M-22-9l13 5M26-9l-13 5" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" initial={{ opacity: 0 }} {...track(1, 0)} />
            <motion.path d="M-4 17h10" fill="none" stroke="#fff" strokeWidth={2.6} strokeLinecap="round" initial={{ opacity: 0 }} {...track(1, 0)} />
            <motion.path d="M-4 16q5 4 10 0" fill="none" stroke="#fff" strokeWidth={2.6} strokeLinecap="round" initial={false} {...track(0, 1)} />
          </motion.g>
        </g>
        <g transform={`translate(${BX} 250)`}>
          <rect x={-46} y={-12} width={92} height={24} rx={12} fill={RED} fillOpacity={0.1} />
          <path d="M-32-6l6 2v4c0 3.5-2.5 5.5-6 7c-3.5-1.5-6-3.5-6-7v-4Z" fill={RED} />
          <g key={run}>
            {counts.map((k) => {
              const from = k ? hits[k - 1] : 0, to = hits[k] ?? 0
              const v = [k ? 0 : 1], t = [0]
              if (k) { v.push(0, 1); t.push(from / end - 0.001, from / end) }
              if (to) { v.push(1, 0); t.push(to / end - 0.001, to / end) }
              v.push(to ? 0 : 1); t.push(1)
              return <motion.text key={k} x={-22} y={4} fontSize={10.5} fontWeight={700} fill={RED} initial={ini ?? { opacity: v[0] }} animate={{ opacity: still ? 1 : v }} transition={{ duration: s(end), times: t, ease: "linear" }}>{k} {blocked}</motion.text>
            })}
          </g>
        </g>
      </svg>
    </div>
  )
}
