// Mood Morph: one flat square face that changes mood without a cut: its box eyes stretch and squint, the pupils slide, the brows tilt in and the mouth bends from grin to frown as the tile changes colour, with the mood's name under it.
// From SenUI (https://senui.app/components/mood-morph/). MIT.
import { useEffect, useRef, useState, type CSSProperties } from "react"
import { motion, useInView, useReducedMotion } from "motion/react"

/** One eye on a 100 by 100 tile: centre x, y, width, height, pupil shift x, y, pupil size, and the brow's tilt in degrees (left out: no brow; positive scowls). */
export type FaceEye = [x: number, y: number, w: number, h: number, px: number, py: number, p: number, brow?: number]
/** A mouth: half width, bend of the top edge, bend of the bottom edge (positive bends down), tilt in degrees, centre x, y. */
export type FaceMouth = [w: number, top: number, bottom: number, tilt?: number, x?: number, y?: number]
export type FaceLook = { l: FaceEye; r: FaceEye; m: FaceMouth }
export type FaceMood = "calm" | "glee" | "grump" | "shock" | "sideeye" | "sleepy" | "furious" | "smirk" | "dizzy" | "wink"

export const FACE_LOOKS: Record<FaceMood, FaceLook> = {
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

export type MorphMood = { name: string; look: FaceMood | FaceLook; color?: string }

export type MoodMorphProps = {
  /** The moods it goes through: a name, a look (one of the ten, or your own) and the tile's colour. */
  moods?: MorphMood[]
  /** Holds the face on this mood (its place in the list). Left out, it goes through them all. */
  at?: number
  /** Seconds on each mood. */
  hold?: number
  /** Width in px; the height is three quarters of it. */
  size?: number
  /** Multiplies the pace. */
  speed?: number
  /** Stops on the mood on screen. */
  paused?: boolean
  /** Name of the picture for screen readers; the mood's name is added to it. */
  label?: string
  className?: string
  style?: CSSProperties
}

const MOODS: MorphMood[] = [
  { name: "Calm", look: "calm", color: "#3b82f6" }, { name: "Glee", look: "glee", color: "#5fd35f" }, { name: "Side-eye", look: "sideeye", color: "#6d43e0" },
  { name: "Shock", look: "shock", color: "#f0742b" }, { name: "Furious", look: "furious", color: "#e8342a" }, { name: "Smirk", look: "smirk", color: "#ec3c85" },
  { name: "Sleepy", look: "sleepy", color: "#3b82f6" }, { name: "Wink", look: "wink", color: "#d9f24a" },
]
const INK = "#17171c"
const css = `.sen-mmo-blink{transform-box:fill-box;transform-origin:center;animation:sen-mmo-blink 3.8s infinite}.sen-mmo[data-still] *{animation-play-state:paused}@keyframes sen-mmo-blink{0%,93%,100%{transform:scaleY(1)}96.5%{transform:scaleY(.08)}}@media (prefers-reduced-motion:reduce){.sen-mmo *{animation:none!important}}`

/** The mouth as one closed shape, so any mouth can bend into any other. */
function mouth([w, a, b, tilt = 0, x = 50, y = 73]: FaceMouth) {
  const t = (tilt * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t)
  const p = (u: number, v: number) => `${(x + u * c - v * s).toFixed(1)} ${(y + u * s + v * c).toFixed(1)}`
  return `M${p(-w, 0)}Q${p(0, a * 2)} ${p(w, 0)}Q${p(0, b * 2)} ${p(-w, 0)}Z`
}
const mid = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))

/** The face, drawn on a 100 by 100 tile. Every part is animated to the look it is given. */
function Face({ look, color, spring }: { look: FaceLook; color: string; spring: object }) {
  return (
    <>
      <motion.rect width={100} height={100} rx={17} initial={false} animate={{ fill: color }} transition={{ duration: 0.35 }} />
      <g className="sen-mmo-blink">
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

export function MoodMorph({ moods = MOODS, at, hold = 1.9, size = 360, speed = 1, paused = false, label = "A square face changing mood", className, style }: MoodMorphProps) {
  const ref = useRef<HTMLDivElement>(null)
  const reduce = useReducedMotion()
  const near = useInView(ref, { amount: 0.3 })
  const live = near && !paused && !reduce
  const [i, setI] = useState(0)
  const n = Math.max(1, moods.length)
  const k = ((at ?? i) % n + n) % n
  const mood = moods[k] ?? MOODS[0]
  const look = typeof mood.look === "string" ? FACE_LOOKS[mood.look] : mood.look

  useEffect(() => {
    if (!live || at !== undefined) return
    const t = setTimeout(() => setI((v) => (v + 1) % n), (hold / speed) * 1000)
    return () => clearTimeout(t)
  }, [i, live, at, hold, speed, n])

  const spring = reduce ? { duration: 0 } : { type: "spring", stiffness: 260 * speed, damping: 17 }
  const dot = Math.min(14, 200 / n)

  return (
    <div ref={ref} role="img" aria-label={[label, mood.name].filter(Boolean).join(": ")} data-still={live ? undefined : ""} className={["sen-mmo", className].filter(Boolean).join(" ")} style={{ width: size, maxWidth: "100%", ...style }}>
      <style>{css}</style>
      <svg viewBox="0 0 360 270" width="100%" style={{ display: "block", overflow: "visible", fontFamily: "inherit" }} aria-hidden="true">
        <ellipse cx={180} cy={198} rx={62} ry={7} fill="currentColor" opacity={0.1} />
        <g transform="translate(105 30)">
          <motion.g key={k} initial={reduce ? false : { scale: 0.93, rotate: k % 2 ? 3 : -3 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 380, damping: 11 }}>
            <g transform="scale(1.5)"><Face look={look} color={mood.color ?? "#3b82f6"} spring={spring} /></g>
          </motion.g>
        </g>
        <motion.text key={k} x={180} y={231} fontSize={16} fontWeight={650} fill="currentColor" textAnchor="middle" initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>{mood.name}</motion.text>
        <g transform={`translate(${180 - ((n - 1) * dot) / 2} 252)`}>
          {moods.map((m, j) => <motion.circle key={j} cx={j * dot} r={3} fill={j === k ? m.color ?? "currentColor" : "currentColor"} initial={false} animate={{ opacity: j === k ? 1 : 0.18, scale: j === k ? 1.35 : 1 }} />)}
        </g>
      </svg>
    </div>
  )
}
