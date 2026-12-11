// Bot Hello: a small robot with a lotus bud on its antenna hovers, blinks, hops and waves, and a speech bubble pops out of it and types a greeting; when the line is done it smiles and sparkles, then the next greeting comes.
// From SenUI (https://senui.app/components/bot-hello/). MIT.
import { useEffect, useId, useRef, useState, type CSSProperties } from "react"
import { animate, motion, useInView, useReducedMotion } from "motion/react"

export type BotHelloProps = {
  /** What it says, one line per round. Keep each under about 22 characters. */
  greetings?: string[]
  /** Colour of the robot. Also --sen-bhl-c. */
  color?: string
  /** Colour of the lotus bud, the cheeks and the sparkles. Also --sen-bhl-a. */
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

const HI = ["Hi, I'm Sen!", "How can I help?", "Ask me anything."]
const STAR = "M0-6.5l1.7 4.8 4.8 1.7-4.8 1.7-1.7 4.8-1.7-4.8-4.8-1.7 4.8-1.7Z"
const SPARKS = [[-64, -44, 1], [-74, 4, 0.7], [52, -66, 0.8]]
const graphemes = (s: string) => [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(s)].map((g) => g.segment)
const css = `.sen-bhl-bob{animation:sen-bhl-bob calc(3.2s/var(--sen-bhl-sp,1)) ease-in-out infinite}.sen-bhl-sh,.sen-bhl-blink{transform-box:fill-box;transform-origin:center}.sen-bhl-sh{animation:sen-bhl-sh calc(3.2s/var(--sen-bhl-sp,1)) ease-in-out infinite}.sen-bhl-blink{animation:sen-bhl-blink calc(3.6s/var(--sen-bhl-sp,1)) infinite}.sen-bhl-caret{animation:sen-bhl-caret 1s steps(1) infinite}.sen-bhl[data-still] *{animation-play-state:paused}@keyframes sen-bhl-bob{50%{transform:translateY(-7px)}}@keyframes sen-bhl-sh{50%{transform:scaleX(.82)}}@keyframes sen-bhl-blink{0%,91%,100%{transform:scaleY(1)}95%{transform:scaleY(.1)}}@keyframes sen-bhl-caret{50%{opacity:0}}@media (prefers-reduced-motion:reduce){.sen-bhl *{animation:none!important}}`

export function BotHello({ greetings = HI, color = "#4c6ef5", accent = "#e64980", size = 360, speed = 1, paused = false, label = "A small robot waving hello", className, style }: BotHelloProps) {
  const ref = useRef<HTMLDivElement>(null)
  const txt = useRef<SVGTSpanElement>(null)
  const uid = "sen-bhl" + useId().replace(/[^\w-]/g, "")
  const reduce = useReducedMotion()
  const near = useInView(ref, { amount: 0.3 })
  const live = near && !paused && !reduce
  const [run, setRun] = useState(0)
  const text = greetings[Math.max(0, run - 1) % greetings.length] ?? ""
  const still = reduce || run === 0
  const s = (t: number) => t / speed
  const typed = graphemes(text).length * 0.055
  const say = 0.55, type = say + 0.3, glad = type + typed + 0.15, end = glad + 2.6

  useEffect(() => { if (live) setRun((r) => r + 1) }, [live])
  useEffect(() => {
    if (!live || !run) return
    const g = graphemes(text)
    const a = animate(0, g.length, { delay: s(type), duration: s(typed), ease: "linear", onUpdate: (v) => { if (txt.current) txt.current.textContent = g.slice(0, Math.round(v)).join("") } })
    const t = setTimeout(() => setRun((r) => r + 1), s(end) * 1000)
    return () => { a.stop(); clearTimeout(t) }
  }, [run, live])

  const at = (t: number, more: object = {}) => ({ delay: s(t), ...more })
  const ini = still ? false : undefined
  const C = "var(--sen-bhl-c)", A = "var(--sen-bhl-a)"

  return (
    <div ref={ref} role="img" aria-label={label} data-still={live ? undefined : ""} className={["sen-bhl", className].filter(Boolean).join(" ")} style={{ "--sen-bhl-c": color, "--sen-bhl-a": accent, "--sen-bhl-sp": speed, width: size, maxWidth: "100%", ...style } as CSSProperties}>
      <style>{css}</style>
      <svg viewBox="0 0 360 270" width="100%" style={{ display: "block", overflow: "visible", fontFamily: "inherit" }} aria-hidden="true">
        <defs><filter id={uid + "s"} x="-30%" y="-40%" width="160%" height="200%"><feDropShadow dx="0" dy="5" stdDeviation="6" floodColor="#000" floodOpacity={0.13} /></filter></defs>
        <ellipse className="sen-bhl-sh" cx={100} cy={252} rx={42} ry={6} fill="currentColor" opacity={0.12} />
        <g transform="translate(100 156)">
          <g className="sen-bhl-bob">
            <motion.g key={run} initial={ini} animate={{ y: still ? 0 : [0, -18, 0] }} transition={{ duration: s(0.55), times: [0, 0.42, 1], ease: "easeOut" }}>
              <path d="M-27 56q-16 7-14 25" fill="none" stroke={C} strokeWidth={9} strokeLinecap="round" />
              <g transform="translate(27 56)">
                <motion.g style={{ originX: 0, originY: 1 }} initial={ini} animate={{ rotate: still ? 0 : [0, -22, 16, -22, 16, -22, 0] }} transition={at(0.25, { duration: s(1.6), ease: "easeInOut" })}>
                  <path d="M0 0q17-3 21-27" fill="none" stroke={C} strokeWidth={9} strokeLinecap="round" />
                  <circle cx={21} cy={-29} r={7.5} fill={C} />
                </motion.g>
              </g>
              <rect x={-9} y={33} width={18} height={12} fill={C} /><rect x={-9} y={33} width={18} height={12} opacity={0.22} />
              <rect x={-28} y={42} width={56} height={40} rx={16} fill={C} />
              <circle cy={61} r={6.5} fill="#fff" opacity={0.92} /><circle cy={61} r={3.2} fill={A} />
              <path d="M0-37V-54" stroke={C} strokeWidth={3.5} strokeLinecap="round" />
              <g transform="translate(0 -53)">
                <motion.g style={{ originY: 1 }} initial={ini} animate={{ rotate: still ? 0 : [0, -26, 20, -14, 8, 0] }} transition={at(0.1, { duration: s(1.1), ease: "easeOut" })}>
                  <path d="M0-19c6.5 5 8.5 12 0 19c-8.5-7-6.5-14 0-19Z" fill={A} />
                </motion.g>
              </g>
              <rect x={-54} y={-9} width={10} height={20} rx={5} fill={C} /><rect x={44} y={-9} width={10} height={20} rx={5} fill={C} />
              <rect x={-46} y={-37} width={92} height={74} rx={26} fill={C} />
              <rect x={-33} y={-29} width={26} height={5} rx={2.5} fill="#fff" opacity={0.3} />
              <rect x={-34} y={-20} width={68} height={45} rx={17} fill="#16161d" />
              <motion.g initial={ini ?? { opacity: 1 }} animate={{ opacity: 0 }} transition={at(glad, { duration: 0.01 })}>
                <g className="sen-bhl-blink"><rect x={-19} y={-7} width={10} height={16} rx={5} fill="#fff" /><rect x={9} y={-7} width={10} height={16} rx={5} fill="#fff" /></g>
              </motion.g>
              <motion.g initial={ini ?? { opacity: 0 }} animate={{ opacity: 1 }} transition={at(glad, { duration: 0.01 })}>
                <path d="M-21 5q7-12 14 0M7 5q7-12 14 0M-5 13q5 5 10 0" fill="none" stroke="#fff" strokeWidth={3.4} strokeLinecap="round" />
                <circle cx={-26} cy={13} r={3.4} fill={A} /><circle cx={26} cy={13} r={3.4} fill={A} />
              </motion.g>
              {SPARKS.map(([x, y, k], i) => (
                <g key={i} transform={`translate(${x} ${y}) scale(${k})`}>
                  <motion.path d={STAR} fill={A} initial={ini ?? { scale: 0, rotate: -60 }} animate={{ scale: 1, rotate: 0 }} transition={at(glad + i * 0.1, { type: "spring", stiffness: 480, damping: 12 })} />
                </g>
              ))}
            </motion.g>
          </g>
        </g>
        <g transform="translate(158 116)">
          <motion.g key={run} style={{ originX: 0, originY: 1 }} initial={ini ?? { scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={at(say, { type: "spring", stiffness: 420, damping: 22 })}>
            <path d="M26-62h146a18 18 0 0 1 18 18v16a18 18 0 0 1-18 18H40L4 2l8-18a18 18 0 0 1-4-12v-16a18 18 0 0 1 18-18Z" fill="var(--sen-bhl-bg,Canvas)" stroke="currentColor" strokeOpacity={0.12} filter={`url(#${uid}s)`} />
            <text x={25} y={-31.5} fontSize={12.5} fontWeight={600} fill="currentColor">{still ? <tspan>{text}</tspan> : <tspan ref={txt} />}<tspan className="sen-bhl-caret" fill={A}>|</tspan></text>
          </motion.g>
        </g>
      </svg>
    </div>
  )
}
