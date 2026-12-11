// Prompt Fan-out: a prompt types itself, branches out to three agents that work at their own pace and tick off one by one, and their threads meet again in an answer card that rises with a check.
// From SenUI (https://senui.app/components/prompt-fanout/). MIT.
import { useEffect, useId, useRef, useState, type CSSProperties } from "react"
import { animate, motion, useInView, useReducedMotion } from "motion/react"

export type FanoutGlyph = "search" | "code" | "table" | "doc"
export type FanoutAgent = { label: string; glyph?: FanoutGlyph; color?: string }

export type PromptFanoutProps = {
  /** The prompts it types, one per round. */
  prompts?: string[]
  /** The three agents. */
  agents?: FanoutAgent[]
  /** The words on the answer card. */
  answer?: string
  /** Colour of the prompt mark, the answer and its check. Also --sen-pfo-a. */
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

const G: Record<FanoutGlyph, string> = {
  search: "M10.5 16a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11Zm4-1.5L19 19",
  code: "M9 7.5 4.5 12 9 16.5M15 7.5l4.5 4.5-4.5 4.5",
  table: "M4.5 6h15v12h-15zM4.5 10h15M10 10v8",
  doc: "M7 4h7l4 4v12H7zM14 4v4h4M9.5 13h6M9.5 16h4",
}
const AGENTS: FanoutAgent[] = [{ label: "Research", glyph: "search", color: "#3a7bd5" }, { label: "Code", glyph: "code", color: "#7048e8" }, { label: "Data", glyph: "table", color: "#2f9e6e" }]
const PROMPTS = ["Compare our Q3 churn with Q2", "Find why checkout got slower", "Draft Friday's launch email"]
const X = [64, 180, 296], WORK = [1.5, 2.3, 1.85]
const graphemes = (s: string) => [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(s)].map((g) => g.segment)
const css = `.sen-pfo-caret{animation:sen-pfo-blink 1s steps(1) infinite}@keyframes sen-pfo-blink{50%{opacity:0}}@media (prefers-reduced-motion:reduce){.sen-pfo-caret{animation:none}}`

export function PromptFanout({ prompts = PROMPTS, agents = AGENTS, answer = "Answer ready", accent = "#c2255c", size = 360, speed = 1, paused = false, label = "A prompt split between three agents, then joined into one answer", className, style }: PromptFanoutProps) {
  const ref = useRef<HTMLDivElement>(null)
  const txt = useRef<SVGTSpanElement>(null)
  const uid = "sen-pfo" + useId().replace(/[^\w-]/g, "")
  const reduce = useReducedMotion()
  const near = useInView(ref, { amount: 0.3 })
  const live = near && !paused && !reduce
  const [run, setRun] = useState(0)
  const prompt = prompts[Math.max(0, run - 1) % prompts.length] ?? ""
  const still = reduce || run === 0
  const s = (t: number) => t / speed
  const typed = graphemes(prompt).length * 0.045
  const fan = typed + 0.35, work = fan + 0.75, done = work + Math.max(...WORK) + 0.35, end = done + 2.4

  useEffect(() => { if (live) setRun((r) => r + 1) }, [live])
  useEffect(() => {
    if (!live || !run) return
    const g = graphemes(prompt)
    const a = animate(0, g.length, { duration: s(typed), ease: "linear", onUpdate: (v) => { if (txt.current) txt.current.textContent = g.slice(0, Math.round(v)).join("") } })
    const t = setTimeout(() => setRun((r) => r + 1), s(end) * 1000)
    return () => { a.stop(); clearTimeout(t) }
  }, [run, live])

  const at = (t: number, more: object = {}) => ({ delay: s(t), ...more })
  const ini = still ? false : undefined

  return (
    <div ref={ref} role="img" aria-label={label} className={["sen-pfo", className].filter(Boolean).join(" ")} style={{ "--sen-pfo-a": accent, width: size, maxWidth: "100%", ...style } as CSSProperties}>
      <style>{css}</style>
      <svg viewBox="0 0 360 270" width="100%" style={{ display: "block", overflow: "visible", fontFamily: "inherit" }} aria-hidden="true">
        <defs><filter id={uid + "s"} x="-30%" y="-40%" width="160%" height="200%"><feDropShadow dx="0" dy="4" stdDeviation="5" floodColor="#000" floodOpacity={0.12} /></filter></defs>
        <rect x={42} y={12} width={276} height={38} rx={19} fill="var(--sen-pfo-bg,Canvas)" stroke="currentColor" strokeOpacity={0.12} filter={`url(#${uid}s)`} />
        <path d="M66 22.5l1.6 4.4 4.4 1.6-4.4 1.6-1.6 4.4-1.6-4.4-4.4-1.6 4.4-1.6Z" fill={accent} />
        <text x={80} y={35} fontSize={12} fill="currentColor">{still ? <tspan>{prompt}</tspan> : <tspan ref={txt} />}<tspan className="sen-pfo-caret" fill={accent}>|</tspan></text>
        <circle cx={300} cy={31} r={12} fill={accent} />
        <path d="M300 36.5v-11M295.5 30l4.5-4.5 4.5 4.5" fill="none" stroke="#fff" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />

        <motion.g key={run} initial={ini} animate={{ opacity: still ? 1 : [1, 1, 0] }} transition={{ duration: s(end), times: [0, (end - 0.45) / end, 1] }}>
          {agents.slice(0, 3).map((ag, i) => {
            const c = ag.color ?? accent, x = X[i], fin = work + WORK[i]
            return (
              <g key={i}>
                <motion.path d={`M180,50C180,76 ${x},66 ${x},96`} fill="none" stroke={c} strokeOpacity={0.45} strokeWidth={1.5} initial={ini ?? { pathLength: 0 }} animate={{ pathLength: 1 }} transition={at(fan + i * 0.08, { duration: s(0.5) })} />
                <motion.path d={`M${x},150C${x},178 180,170 180,202`} fill="none" stroke={c} strokeOpacity={0.45} strokeWidth={1.5} initial={ini ?? { pathLength: 0 }} animate={{ pathLength: 1 }} transition={at(fin, { duration: s(0.45) })} />
                <g transform={`translate(${x} 123)`}>
                  <motion.g initial={ini ?? { opacity: 0, scale: 0.6, y: -12 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={at(fan + 0.25 + i * 0.1, { type: "spring", stiffness: 380, damping: 20 })}>
                    <rect x={-50} y={-27} width={100} height={54} rx={13} fill="var(--sen-pfo-bg,Canvas)" stroke="currentColor" strokeOpacity={0.12} filter={`url(#${uid}s)`} />
                    <rect x={-41} y={-18} width={22} height={22} rx={7} fill={c} fillOpacity={0.12} />
                    <path d={G[ag.glyph ?? "search"]} transform="translate(-41 -18) scale(.9167)" fill="none" stroke={c} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" />
                    <text x={-13} y={-3} fontSize={10.5} fontWeight={600} fill="currentColor">{ag.label}</text>
                    <rect x={-41} y={12} width={82} height={4} rx={2} fill="currentColor" opacity={0.1} />
                    <motion.rect x={-41} y={12} height={4} rx={2} fill={c} initial={ini ?? { width: 0 }} animate={{ width: 82 }} transition={at(work, { duration: s(WORK[i]), ease: [0.45, 0, 0.3, 1] })} />
                    <motion.g initial={ini ?? { scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={at(fin, { type: "spring", stiffness: 520, damping: 15 })}>
                      <g transform="translate(38 -16)">
                        <circle r={7} fill={c} />
                        <path d="M-3.2 0l2.2 2.2 4-4.2" fill="none" stroke="#fff" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" />
                      </g>
                    </motion.g>
                  </motion.g>
                </g>
              </g>
            )
          })}
          <g transform="translate(180 226)">
            <motion.g initial={ini ?? { opacity: 0, y: 16, scale: 0.94 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={at(done, { type: "spring", stiffness: 260, damping: 20 })}>
              <rect x={-84} y={-24} width={168} height={48} rx={14} fill="var(--sen-pfo-bg,Canvas)" stroke={accent} strokeOpacity={0.4} filter={`url(#${uid}s)`} />
              <motion.g initial={ini ?? { scale: 0, rotate: -40 }} animate={{ scale: 1, rotate: 0 }} transition={at(done + 0.2, { type: "spring", stiffness: 500, damping: 14 })}>
                <g transform="translate(-60 0)">
                  <circle r={11} fill={accent} />
                  <path d="M-4.8 0l3.2 3.2 6-6.2" fill="none" stroke="#fff" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
                </g>
              </motion.g>
              <text x={-41} y={-3} fontSize={11.5} fontWeight={650} fill="currentColor">{answer}</text>
              {[0, 1].map((k) => <motion.rect key={k} x={-41} y={5 + k * 7} height={3.5} rx={1.75} fill="currentColor" opacity={0.14} initial={ini ?? { width: 0 }} animate={{ width: k ? 62 : 104 }} transition={at(done + 0.35 + k * 0.12, { duration: s(0.5), ease: "easeOut" })} />)}
            </motion.g>
          </g>
        </motion.g>
      </svg>
    </div>
  )
}
