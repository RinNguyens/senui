// Face Chat: two square faces talk it out: a speech bubble pops over the one speaking and types its line while its mouth moves, and when the line lands the other one reacts with a gasp, a frown, a side-eye or a grin.
// From SenUI (https://senui.app/components/face-chat/). MIT.
import { useEffect, useRef, useState, type CSSProperties } from "react"
import { animate, motion, useInView, useReducedMotion } from "motion/react"

export type ChatLine = {
  /** Who says it: 0 is the face on the left, 1 the one on the right. */
  who: 0 | 1
  /** The line. Keep it under about 24 characters. */
  text: string
  /** The speaker's face while saying it. */
  look?: FaceMood
  /** The listener's face once it has been said. */
  react?: FaceMood
}

export type FaceChatProps = {
  /** The conversation; it starts again after the last line. */
  lines?: ChatLine[]
  /** The two names under the faces. */
  names?: [string, string]
  /** The two faces' colours. */
  colors?: [string, string]
  /** Width in px; the height is three quarters of it. */
  size?: number
  /** Multiplies the pace. */
  speed?: number
  /** Stops after the line on screen. */
  paused?: boolean
  /** Name of the picture for screen readers. */
  label?: string
  className?: string
  style?: CSSProperties
}

type Eye = [x: number, y: number, w: number, h: number, px: number, py: number, p: number, brow?: number]
type Mouth = [w: number, top: number, bottom: number, tilt?: number, x?: number, y?: number]
type Look = { l: Eye; r: Eye; m: Mouth }
/** The looks a face can take. Each is the same few numbers, so a face slides from any one to any other. */
export type FaceMood = "calm" | "glee" | "grump" | "shock" | "sideeye" | "sleepy" | "furious" | "smirk" | "dizzy" | "wink"
const LOOKS: Record<FaceMood, Look> = {
  calm: { l: [33, 41, 27, 29, 2, 3, 12], r: [67, 41, 27, 29, 2, 3, 12], m: [13, 5, 5, 0, 50, 76] },
  glee: { l: [32, 38, 31, 33, 3, 4, 15], r: [69, 36, 25, 25, 0, 2, 12], m: [16, 0, 13, -6, 50, 76] },
  grump: { l: [33, 43, 28, 12, 0, 0, 9, 0], r: [67, 41, 28, 12, 0, 0, 9, 0], m: [15, -7, -7, 0, 50, 78] },
  shock: { l: [33, 36, 28, 36, 0, -2, 10], r: [67, 38, 23, 29, 0, -1, 8], m: [5, -6, 8, 0, 50, 79] },
  sideeye: { l: [33, 40, 27, 16, 8, 1, 10, 0], r: [67, 40, 27, 16, 8, 1, 10, 0], m: [9, 2, 2, 12, 58, 74] },
  sleepy: { l: [33, 44, 28, 9, 0, 0, 9], r: [67, 48, 28, 9, 0, 0, 9], m: [4, -5, 6, 0, 57, 76] },
  furious: { l: [33, 44, 26, 18, 4, 2, 10, 22], r: [67, 44, 26, 18, -4, 2, 10, 22], m: [15, -10, -3, 0, 50, 80] },
  smirk: { l: [33, 40, 26, 23, -4, 2, 10, -12], r: [67, 38, 26, 13, -4, 0, 9, 8], m: [12, 3, 3, -14, 50, 75] },
  dizzy: { l: [31, 40, 32, 34, -5, 6, 15], r: [69, 33, 19, 19, 4, -4, 7], m: [13, 5, -5, 6, 50, 77] },
  wink: { l: [33, 38, 28, 30, 2, 3, 13], r: [68, 41, 26, 8, 0, 0, 8, -14], m: [15, 1, 11, -8, 50, 76] },
}
const HUES = ["#3b82f6", "#ec3c85", "#5fd35f", "#f0742b", "#6d43e0", "#d9f24a", "#e8342a"]
const INK = "#17171c"
/** The mouth as one closed shape, so any mouth can bend into any other. */
function mouth([w, a, b, tilt = 0, x = 50, y = 76]: Mouth) {
  const t = (tilt * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t)
  const p = (u: number, v: number) => `${(x + u * c - v * s).toFixed(1)} ${(y + u * s + v * c).toFixed(1)}`
  return `M${p(-w, 0)}Q${p(0, a * 2)} ${p(w, 0)}Q${p(0, b * 2)} ${p(-w, 0)}Z`
}
const mid = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))
/** The same look with both pupils pushed towards dx, dy. */
const gaze = (k: Look, dx: number, dy: number): Look => ({ ...k, l: [k.l[0], k.l[1], k.l[2], k.l[3], dx, dy, k.l[6], k.l[7]], r: [k.r[0], k.r[1], k.r[2], k.r[3], dx, dy, k.r[6], k.r[7]] })

/** The face, drawn on a 100 by 100 tile. Every part is animated to the look it is given. */
function Face({ look, color, spring, delay = 0 }: { look: Look; color: string; spring: object; delay?: number }) {
  return (
    <>
      <motion.rect width={100} height={100} rx={17} initial={false} animate={{ fill: color }} transition={{ duration: 0.35 }} />
      <g className="sen-fch-blink" style={{ animationDelay: `${-delay}s` }}>
        {[look.l, look.r].map(([x, y, w, h, px, py, p], i) => {
          // A pupil in a squinting eye flattens into a dash instead of poking out.
          const ph = Math.min(p, h - 3), pw = p + (p - ph) * 0.9
          const cx = mid(x + px, x - w / 2 + pw / 2 + 1.5, x + w / 2 - pw / 2 - 1.5), cy = mid(y + py, y - h / 2 + ph / 2 + 1.5, y + h / 2 - ph / 2 - 1.5)
          return (
            <g key={i}>
              <motion.rect fill="#fff" initial={false} animate={{ attrX: x - w / 2, attrY: y - h / 2, width: w, height: h, rx: Math.min(w, h) * 0.26 }} transition={spring} />
              <motion.rect fill={INK} initial={false} animate={{ attrX: cx - pw / 2, attrY: cy - ph / 2, width: pw, height: ph, rx: Math.min(pw, ph) * 0.28 }} transition={spring} />
            </g>
          )
        })}
      </g>
      {[look.l, look.r].map(([x, y, w, h, , , , brow], i) => {
        const half = w / 2 + 3, by = y - h / 2 - 6, dy = Math.tan(((brow ?? 0) * Math.PI) / 180) * half * (i ? -1 : 1)
        return <motion.line key={i} stroke={INK} strokeWidth={5.5} strokeLinecap="round" initial={false} animate={{ x1: x - half, y1: by - dy, x2: x + half, y2: by + dy, opacity: brow === undefined ? 0 : 1 }} transition={spring} />
      })}
      <motion.path fill={INK} stroke={INK} strokeWidth={5} strokeLinejoin="round" initial={false} animate={{ d: mouth(look.m) }} transition={spring} />
    </>
  )
}
const css = `.sen-fch-blink{transform-box:fill-box;transform-origin:center;animation:sen-fch-blink 3.8s infinite}.sen-fch[data-still] *{animation-play-state:paused}@keyframes sen-fch-blink{0%,93%,100%{transform:scaleY(1)}96.5%{transform:scaleY(.08)}}.sen-fch-caret{animation:sen-fch-caret 1s steps(1) infinite}@keyframes sen-fch-caret{50%{opacity:0}}@media (prefers-reduced-motion:reduce){.sen-fch *{animation:none!important}}`
const LINES: ChatLine[] = [
  { who: 0, text: "Can we ship on Friday?", look: "calm", react: "shock" },
  { who: 1, text: "Two tests are red.", look: "grump", react: "shock" },
  { who: 0, text: "Fixed them. Look!", look: "smirk", react: "sideeye" },
  { who: 1, text: "Fine. Ship it!", look: "glee", react: "glee" },
]
const graphemes = (s: string) => [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(s)].map((g) => g.segment)
const BUBBLE = ["M18-58h164a16 16 0 0 1 16 16v20a16 16 0 0 1-16 16H52L34 12l-2-18H18a16 16 0 0 1-16-16v-20a16 16 0 0 1 16-16Z", "M-18-58h-164a16 16 0 0 0-16 16v20a16 16 0 0 0 16 16h130L-34 12l2-18h14a16 16 0 0 0 16-16v-20a16 16 0 0 0-16-16Z"]

export function FaceChat({ lines = LINES, names = ["Mai", "Sen"], colors = [HUES[0], HUES[1]], size = 360, speed = 1, paused = false, label = "Two square faces talking to each other", className, style }: FaceChatProps) {
  const ref = useRef<HTMLDivElement>(null)
  const reduce = useReducedMotion()
  const near = useInView(ref, { amount: 0.3 })
  const live = near && !paused && !reduce
  const [i, setI] = useState(0)
  const line = lines[i % Math.max(1, lines.length)] ?? LINES[0]
  const g = graphemes(line.text)
  const [typed, setTyped] = useState(g.length)
  const [began, setBegan] = useState(false)

  useEffect(() => {
    if (!live) return
    setBegan(true)
    setTyped(0)
    const d = (g.length * 0.06) / speed
    const a = animate(0, g.length, { delay: 0.3 / speed, duration: d, ease: "linear", onUpdate: (v) => setTyped(Math.round(v)) })
    const t = setTimeout(() => setI((v) => (v + 1) % Math.max(1, lines.length)), (0.3 / speed + d + 1.5 / speed) * 1000)
    return () => { a.stop(); clearTimeout(t) }
  }, [i, live])

  const still = reduce || !began
  const said = still || typed >= g.length
  const spring = reduce ? { duration: 0 } : { type: "spring", stiffness: 300, damping: 17 }
  const SP = LOOKS[line.look ?? "calm"]
  // While the line is being typed the speaker's mouth opens on every other letter.
  const talking: Look = !said && typed % 2 ? { ...SP, m: [7, -4, 8, 0, SP.m[4], SP.m[5]] } : SP
  const face = (who: 0 | 1) => gaze(who === line.who ? talking : said ? LOOKS[line.react ?? "calm"] : LOOKS.calm, who ? -7 : 7, 1)

  return (
    <div ref={ref} role="img" aria-label={label} data-still={live ? undefined : ""} className={["sen-fch", className].filter(Boolean).join(" ")} style={{ width: size, maxWidth: "100%", ...style }}>
      <style>{css}</style>
      <svg viewBox="0 0 360 270" width="100%" style={{ display: "block", overflow: "visible", fontFamily: "inherit" }} aria-hidden="true">
        {([0, 1] as const).map((who) => (
          <g key={who} transform={`translate(${who ? 232 : 36} 132)`}>
            <ellipse cx={46} cy={100} rx={36} ry={5} fill="currentColor" opacity={0.1} />
            <motion.g key={who === line.who ? i : -1} initial={false} animate={{ y: who === line.who && !still ? [0, -9, 0] : 0 }} transition={{ duration: 0.4 / speed, ease: "easeOut" }}>
              <g transform="scale(.92)"><Face look={face(who)} color={colors[who]} spring={spring} delay={who * 1.7} /></g>
            </motion.g>
            <text x={46} y={122} fontSize={11.5} fontWeight={600} fill="currentColor" opacity={0.6} textAnchor="middle">{names[who]}</text>
          </g>
        ))}
        <g transform={`translate(${line.who ? 316 : 44} 112)`}>
          <motion.g key={i} style={{ originX: line.who ? 1 : 0, originY: 1 }} initial={still ? false : { scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 420, damping: 22 }}>
            <path d={BUBBLE[line.who]} fill="var(--sen-fch-bg,Canvas)" stroke="currentColor" strokeOpacity={0.14} />
            <text x={line.who ? -182 : 18} y={-27.5} fontSize={12.5} fontWeight={600} fill="currentColor">{g.slice(0, still ? g.length : typed).join("")}<tspan className="sen-fch-caret" fill={colors[line.who]}>|</tspan></text>
          </motion.g>
        </g>
      </svg>
    </div>
  )
}
