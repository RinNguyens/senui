// Bot Moods: one robot face that changes with what the assistant is doing: idle, thinking with a thought bubble, happy with a hop and a glowing bud, asleep with drifting z's, and oops with crossed eyes and a shake; it goes through them all, or holds the one you give it.
// From SenUI (https://senui.app/components/bot-moods/). MIT.
import { useEffect, useRef, useState, type CSSProperties } from "react"
import { motion, useInView, useReducedMotion } from "motion/react"

export type BotMood = "idle" | "thinking" | "happy" | "sleepy" | "oops"

export type BotMoodsProps = {
  /** Holds the face on one mood. Left out, it goes through them all. */
  mood?: BotMood
  /** The moods it goes through, and the word on each chip. */
  moods?: { mood: BotMood; label: string }[]
  /** Shows the row of chips under the robot. */
  chips?: boolean
  /** Seconds on each mood. */
  hold?: number
  /** Colour of the robot. Also --sen-bmd-c. */
  color?: string
  /** Colour of the lotus bud, the cheeks and the chip in use. Also --sen-bmd-a. */
  accent?: string
  /** Width in px; the height is three quarters of it. */
  size?: number
  /** Multiplies the pace. */
  speed?: number
  /** Stops on the mood on screen. */
  paused?: boolean
  /** Name of the picture for screen readers; the mood's word is added to it. */
  label?: string
  className?: string
  style?: CSSProperties
}

const MOODS: { mood: BotMood; label: string }[] = [{ mood: "idle", label: "Idle" }, { mood: "thinking", label: "Thinking" }, { mood: "happy", label: "Done" }, { mood: "sleepy", label: "Asleep" }, { mood: "oops", label: "Oops" }]
const STAR = "M0-6.5l1.7 4.8 4.8 1.7-4.8 1.7-1.7 4.8-1.7-4.8-4.8-1.7 4.8-1.7Z"
const HEAD: Record<BotMood, object> = { idle: {}, thinking: { rotate: -5 }, happy: { y: [0, -15, 0] }, sleepy: { rotate: 7, y: 3 }, oops: { x: [0, -8, 8, -6, 6, 0] } }
const EYES: Record<BotMood, object> = { idle: {}, thinking: { x: -4, y: -5 }, happy: { opacity: 0 }, sleepy: { scaleY: 0.16, y: 4 }, oops: { opacity: 0 } }
const MOUTH: Record<BotMood, string> = { idle: "M-5 16q5 4 10 0", thinking: "M-1 17h9", happy: "M-7 14q7 8 14 0", sleepy: "M-3 17a3 3 0 1 0 6 0a3 3 0 1 0-6 0", oops: "M-8 18q4-5 8 0t8 0" }
const POP = { type: "spring", stiffness: 480, damping: 14 } as const
const css = `.sen-bmd-blink,.sen-bmd-dot,.sen-bmd-z{transform-box:fill-box;transform-origin:center}.sen-bmd-blink{animation:sen-bmd-blink 3.4s infinite}.sen-bmd-dot{animation:sen-bmd-dot 1.1s ease-in-out infinite}.sen-bmd-z{animation:sen-bmd-z 1.8s ease-out infinite}.sen-bmd[data-still] *{animation-play-state:paused}@keyframes sen-bmd-blink{0%,90%,100%{transform:scaleY(1)}95%{transform:scaleY(.1)}}@keyframes sen-bmd-dot{50%{transform:translateY(-4px)}}@keyframes sen-bmd-z{0%{transform:translate(-4px,6px);opacity:0}30%{opacity:1}100%{transform:translate(6px,-12px);opacity:0}}@media (prefers-reduced-motion:reduce){.sen-bmd *{animation:none!important}.sen-bmd-z{opacity:1}}`

export function BotMoods({ mood, moods = MOODS, chips = true, hold = 2, color = "#4c6ef5", accent = "#e64980", size = 360, speed = 1, paused = false, label = "A robot face showing how the assistant is doing", className, style }: BotMoodsProps) {
  const ref = useRef<HTMLDivElement>(null)
  const reduce = useReducedMotion()
  const near = useInView(ref, { amount: 0.3 })
  const live = near && !paused && !reduce
  const [i, setI] = useState(0)
  const n = Math.max(1, moods.length)
  // With motion off it rests on the happy face.
  const rest = Math.max(0, moods.findIndex((m) => m.mood === "happy"))
  const at = mood ? moods.findIndex((m) => m.mood === mood) : reduce ? rest : i % n
  const m: BotMood = mood ?? moods[at]?.mood ?? "idle"

  useEffect(() => {
    if (!live || mood) return
    const t = setTimeout(() => setI((k) => (k + 1) % n), (hold / speed) * 1000)
    return () => clearTimeout(t)
  }, [i, live, mood, hold, speed, n])

  const C = "var(--sen-bmd-c)", A = "var(--sen-bmd-a)"
  const move = reduce ? { duration: 0 } : { type: "spring", stiffness: 300, damping: 18 } as const
  const beat = reduce ? { duration: 0 } : { duration: 0.5 / speed, ease: "easeOut" } as const
  const ini = reduce ? false : undefined
  const w = (340 - (n - 1) * 6) / n

  return (
    <div ref={ref} role="img" aria-label={[label, moods[at]?.label].filter(Boolean).join(": ")} data-still={live ? undefined : ""} className={["sen-bmd", className].filter(Boolean).join(" ")} style={{ "--sen-bmd-c": color, "--sen-bmd-a": accent, width: size, maxWidth: "100%", ...style } as CSSProperties}>
      <style>{css}</style>
      <svg viewBox={chips ? "0 0 360 270" : "0 0 360 236"} width="100%" style={{ display: "block", overflow: "visible", fontFamily: "inherit" }} aria-hidden="true">
        <g transform="translate(180 116) scale(1.3)">
          <path d="M-27 56q-16 7-14 25M27 56q16 7 14 25" fill="none" stroke={C} strokeWidth={9} strokeLinecap="round" />
          <rect x={-9} y={33} width={18} height={12} fill={C} /><rect x={-9} y={33} width={18} height={12} opacity={0.22} />
          <rect x={-28} y={42} width={56} height={40} rx={16} fill={C} />
          <circle cy={61} r={6.5} fill="#fff" opacity={0.92} /><circle cy={61} r={3.2} fill={m === "oops" ? "#e03131" : m === "sleepy" ? "#adb5bd" : A} />
          <motion.g initial={false} animate={{ x: 0, y: 0, rotate: 0, ...HEAD[m] }} transition={m === "happy" || m === "oops" ? beat : move}>
            <path d="M0-37V-54" stroke={C} strokeWidth={3.5} strokeLinecap="round" />
            {m === "happy" && <motion.circle cy={-63} r={17} fill={A} initial={ini ?? { scale: 0, opacity: 0.5 }} animate={{ scale: 1, opacity: 0.22 }} transition={POP} />}
            <g transform="translate(0 -53)">
              <motion.g style={{ originY: 1 }} initial={false} animate={{ rotate: m === "sleepy" ? 52 : m === "thinking" ? -14 : 0, scale: m === "happy" ? 1.25 : 1 }} transition={reduce ? { duration: 0 } : POP}>
                <path d="M0-19c6.5 5 8.5 12 0 19c-8.5-7-6.5-14 0-19Z" fill={A} />
              </motion.g>
            </g>
            <rect x={-54} y={-9} width={10} height={20} rx={5} fill={C} /><rect x={44} y={-9} width={10} height={20} rx={5} fill={C} />
            <rect x={-46} y={-37} width={92} height={74} rx={26} fill={C} />
            <rect x={-33} y={-29} width={26} height={5} rx={2.5} fill="#fff" opacity={0.3} />
            <rect x={-34} y={-20} width={68} height={45} rx={17} fill="#16161d" />
            {m === "oops" && <motion.rect x={-34} y={-20} width={68} height={45} rx={17} fill="#e03131" initial={ini ?? { opacity: 0.7 }} animate={{ opacity: 0.28 }} transition={{ duration: 0.5 }} />}
            <g className="sen-bmd-blink">
              <motion.g initial={false} animate={{ x: 0, y: 0, scaleY: 1, opacity: 1, ...EYES[m] }} transition={move}>
                <rect x={-20} y={-7} width={10} height={16} rx={5} fill="#fff" /><rect x={10} y={-7} width={10} height={16} rx={5} fill="#fff" />
              </motion.g>
            </g>
            <g fill="none" stroke="#fff" strokeWidth={3.4} strokeLinecap="round">
              {m === "happy" && <path d="M-22 5q7-12 14 0M8 5q7-12 14 0" />}
              {m === "oops" && <path d="M-21-6l11 11M-10-6l-11 11M10-6l11 11M21-6l-11 11" />}
              <motion.path key={m} d={MOUTH[m]} strokeWidth={2.6} initial={ini ?? { opacity: 0, scale: 0.4 }} animate={{ opacity: 1, scale: 1 }} transition={POP} />
            </g>
            {m === "happy" && <><circle cx={-26} cy={14} r={3.4} fill={A} /><circle cx={26} cy={14} r={3.4} fill={A} /></>}
            {m === "oops" && <motion.path d="M-58-34c4 5 5 8 0 11c-5-3-4-6 0-11Z" fill="#74c0fc" initial={ini ?? { y: -8, opacity: 0 }} animate={{ y: 4, opacity: 1 }} transition={{ duration: 0.7 / speed }} />}
          </motion.g>
          {m === "thinking" && [[58, -40, 3], [70, -52, 4.6], [88, -68, 8.5]].map(([x, y, r], k) => (
            <g key={k} className="sen-bmd-dot" style={{ animationDelay: `${k * 0.16}s` }}>
              <motion.circle cx={x} cy={y} r={r} fill="currentColor" fillOpacity={0.14} initial={ini ?? { scale: 0 }} animate={{ scale: 1 }} transition={{ ...POP, delay: reduce ? 0 : (k * 0.12) / speed }} />
            </g>
          ))}
          {m === "happy" && [[-66, -46, 1], [-76, 2, 0.7], [64, -52, 0.85], [72, 0, 0.6]].map(([x, y, k], j) => (
            <g key={j} transform={`translate(${x} ${y}) scale(${k})`}><motion.path d={STAR} fill={A} initial={ini ?? { scale: 0, rotate: -60 }} animate={{ scale: 1, rotate: 0 }} transition={{ ...POP, delay: reduce ? 0 : (0.12 + j * 0.08) / speed }} /></g>
          ))}
          {m === "sleepy" && [[58, -40, 12, 0], [70, -56, 16, 0.6], [84, -74, 20, 1.2]].map(([x, y, f, d], k) => (
            <text key={k} className="sen-bmd-z" x={x} y={y} fontSize={f} fontWeight={800} fill="currentColor" fillOpacity={0.4} style={{ animationDelay: `${d}s` }}>z</text>
          ))}
        </g>
        {chips && (
          <g transform="translate(10 238)">
            {at >= 0 && <motion.rect width={w} height={26} rx={13} fill={A} fillOpacity={0.14} initial={false} animate={{ x: at * (w + 6) }} transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 32 }} />}
            {moods.map((o, k) => (
              <text key={k} x={k * (w + 6) + w / 2} y={17} fontSize={10.5} fontWeight={k === at ? 700 : 500} fill={k === at ? A : "currentColor"} fillOpacity={k === at ? 1 : 0.5} textAnchor="middle">{o.label}</text>
            ))}
          </g>
        )}
      </svg>
    </div>
  )
}
