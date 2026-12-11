// Tool Juggle: a robot juggles its tools: tiles for search, code, mail and the rest fly in a loop from one hand over its head to the other and back underneath, while its eyes follow the one in the air and the bud on its antenna bounces.
// From SenUI (https://senui.app/components/tool-juggle/). MIT.
import { useRef, type CSSProperties } from "react"
import { motion, useInView, useReducedMotion } from "motion/react"

export type JuggleGlyph = "search" | "code" | "mail" | "calendar" | "chart"
export type JuggleTool = { glyph: JuggleGlyph; color?: string }

export type ToolJuggleProps = {
  /** The tools in the air, two to five. */
  tools?: JuggleTool[]
  /** Colour of the robot. Also --sen-tjg-c. */
  color?: string
  /** Colour of the lotus bud. Also --sen-tjg-a. */
  accent?: string
  /** Width in px; the height is three quarters of it. */
  size?: number
  /** Multiplies the pace. */
  speed?: number
  /** Holds every tile where it is. */
  paused?: boolean
  /** Name of the picture for screen readers. */
  label?: string
  className?: string
  style?: CSSProperties
}

const G: Record<JuggleGlyph, string> = {
  search: "M10.5 16a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11Zm4-1.5L19 19",
  code: "M9 7.5 4.5 12 9 16.5M15 7.5l4.5 4.5-4.5 4.5",
  mail: "M4 7h16v10.5H4zM4.5 7.5 12 13l7.5-5.5",
  calendar: "M5 6.5h14v12H5zM5 10.5h14M9 4.5v3M15 4.5v3",
  chart: "M5.5 19v-7M12 19V5M18.5 19v-5M3.5 19h17",
}
const TOOLS: JuggleTool[] = [{ glyph: "search", color: "#3a7bd5" }, { glyph: "code", color: "#7048e8" }, { glyph: "mail", color: "#e8590c" }]
// One trip of a tile: 62% of it in the air from the right hand to the left, the rest passed back underneath.
const css = `.sen-tjg-x{animation:sen-tjg-x var(--sen-tjg-t) linear infinite}.sen-tjg-y{animation:sen-tjg-y var(--sen-tjg-t) infinite}.sen-tjg-r{transform-box:fill-box;transform-origin:center;animation:sen-tjg-r var(--sen-tjg-t) linear infinite}.sen-tjg-eye{animation:sen-tjg-eye var(--sen-tjg-b) linear infinite}.sen-tjg-hand{animation:sen-tjg-hand var(--sen-tjg-b) ease-out infinite}.sen-tjg-bud{transform-box:fill-box;transform-origin:50% 100%;animation:sen-tjg-bud var(--sen-tjg-b) ease-in-out infinite}.sen-tjg[data-still] *{animation-play-state:paused}
@keyframes sen-tjg-x{0%,100%{transform:translateX(56px)}62%{transform:translateX(-56px)}}
@keyframes sen-tjg-y{0%{transform:translateY(0);animation-timing-function:cubic-bezier(.25,.46,.45,.94)}31%{transform:translateY(-124px);animation-timing-function:cubic-bezier(.55,.085,.68,.53)}62%{transform:translateY(0);animation-timing-function:ease-in-out}81%{transform:translateY(13px)}100%{transform:translateY(0)}}
@keyframes sen-tjg-r{0%{transform:rotate(-10deg)}62%{transform:rotate(-190deg)}100%{transform:rotate(-370deg)}}
@keyframes sen-tjg-eye{0%{transform:translate(6px,-5px)}45%{transform:translate(0,-8px)}90%,100%{transform:translate(-6px,-5px)}}
@keyframes sen-tjg-hand{0%,100%{transform:translateY(0)}12%{transform:translateY(5px)}40%{transform:translateY(-2px)}}
@keyframes sen-tjg-bud{0%,100%{transform:rotate(14deg)}50%{transform:rotate(-14deg)}}`

export function ToolJuggle({ tools = TOOLS, color = "#4c6ef5", accent = "#e64980", size = 360, speed = 1, paused = false, label = "A robot juggling its tools", className, style }: ToolJuggleProps) {
  const ref = useRef<HTMLDivElement>(null)
  const reduce = useReducedMotion()
  const near = useInView(ref, { amount: 0.3 })
  const seen = useInView(ref, { amount: 0.3, once: true })
  const live = near && !paused && !reduce
  const list = tools.slice(0, 5), n = Math.max(1, list.length)
  const T = (0.8 * Math.max(3, n)) / speed
  const C = "var(--sen-tjg-c)", A = "var(--sen-tjg-a)"
  const show = seen || !!reduce

  return (
    <div ref={ref} role="img" aria-label={label} data-still={live ? undefined : ""} className={["sen-tjg", className].filter(Boolean).join(" ")} style={{ "--sen-tjg-c": color, "--sen-tjg-a": accent, "--sen-tjg-t": T + "s", "--sen-tjg-b": T / n + "s", width: size, maxWidth: "100%", ...style } as CSSProperties}>
      <style>{css}</style>
      <svg viewBox="0 0 360 270" width="100%" style={{ display: "block", overflow: "visible" }} aria-hidden="true">
        <ellipse cx={180} cy={264} rx={40} ry={5} fill="currentColor" opacity={0.12} />
        <path d="M236 146Q180-102 124 146" fill="none" stroke="currentColor" strokeOpacity={0.1} strokeWidth={1.5} strokeDasharray="2 6" strokeLinecap="round" />
        <g transform="translate(180 190) scale(.9)">
          <path d="M-26 52q-42-10-36-80M26 52q42-10 36-80" fill="none" stroke={C} strokeWidth={9} strokeLinecap="round" />
          <rect x={-9} y={33} width={18} height={12} fill={C} /><rect x={-9} y={33} width={18} height={12} opacity={0.22} />
          <rect x={-28} y={42} width={56} height={40} rx={16} fill={C} />
          <circle cy={61} r={6.5} fill="#fff" opacity={0.92} /><circle cy={61} r={3.2} fill={A} />
          <path d="M0-37V-54" stroke={C} strokeWidth={3.5} strokeLinecap="round" />
          <path className="sen-tjg-bud" d="M0-72c6.5 5 8.5 12 0 19c-8.5-7-6.5-14 0-19Z" fill={A} />
          <rect x={-54} y={-9} width={10} height={20} rx={5} fill={C} /><rect x={44} y={-9} width={10} height={20} rx={5} fill={C} />
          <rect x={-46} y={-37} width={92} height={74} rx={26} fill={C} />
          <rect x={-33} y={-29} width={26} height={5} rx={2.5} fill="#fff" opacity={0.3} />
          <rect x={-34} y={-20} width={68} height={45} rx={17} fill="#16161d" />
          <g className="sen-tjg-eye"><rect x={-19} y={-3} width={10} height={15} rx={5} fill="#fff" /><rect x={9} y={-3} width={10} height={15} rx={5} fill="#fff" /></g>
          <path d="M-4 17a4 3.4 0 1 0 8 0a4 3.4 0 1 0-8 0" fill="#fff" />
        </g>
        {[-1, 1].map((k) => <g key={k} className="sen-tjg-hand" style={{ animationDelay: k < 0 ? `${-T * 0.38}s` : undefined }}><circle cx={180 + k * 56} cy={165} r={8} fill={C} /></g>)}
        <g transform="translate(180 146)">
          {list.map((t, i) => {
            const c = t.color ?? accent, d = { animationDelay: `${(-T * i) / n}s` }
            return (
              <g key={i} className="sen-tjg-x" style={d}>
                <g className="sen-tjg-y" style={d}>
                  <motion.g initial={{ scale: 0 }} animate={{ scale: show ? 1 : 0 }} transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 14, delay: 0.15 + i * 0.12 }}>
                    <g className="sen-tjg-r" style={d}>
                      <rect x={-16} y={-16} width={32} height={32} rx={10} fill="var(--sen-tjg-bg,Canvas)" stroke={c} strokeOpacity={0.5} strokeWidth={1.5} />
                      <rect x={-16} y={-16} width={32} height={32} rx={10} fill={c} fillOpacity={0.1} />
                      <path d={G[t.glyph]} transform="translate(-11 -11) scale(.9167)" fill="none" stroke={c} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
                    </g>
                  </motion.g>
                </g>
              </g>
            )
          })}
        </g>
      </svg>
    </div>
  )
}
