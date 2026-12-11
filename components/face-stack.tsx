// Face Stack: square faces drop in one at a time and pile into a tower; each one falls wide-eyed, lands with a bounce and a grin while the one under it looks up, a counter beside the tower goes up, and when the pile is full it sways, everybody dizzy, and starts again.
// From SenUI (https://senui.app/components/face-stack/). MIT.
import { useEffect, useRef, useState, type CSSProperties } from "react"
import { motion, useInView, useReducedMotion } from "motion/react"

export type FaceStackProps = {
  /** How many faces pile up, two to five. */
  count?: number
  /** The faces' colours, from the bottom up. */
  colors?: string[]
  /** The word under the counter. */
  joined?: string
  /** Same seed, same lean of the tower. */
  seed?: number
  /** Width in px; the height is three quarters of it. */
  size?: number
  /** Multiplies the pace. */
  speed?: number
  /** Stops after the face on screen has landed. */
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
      <g className="sen-fst-blink" style={{ animationDelay: `${-delay}s` }}>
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
const css = `.sen-fst-blink{transform-box:fill-box;transform-origin:center;animation:sen-fst-blink 3.8s infinite}.sen-fst[data-still] *{animation-play-state:paused}@keyframes sen-fst-blink{0%,93%,100%{transform:scaleY(1)}96.5%{transform:scaleY(.08)}}@media (prefers-reduced-motion:reduce){.sen-fst *{animation:none!important}}`
const hash = (a: number, b: number, c = 0) => { let h = (Math.imul(a + 1, 374761393) + Math.imul(b + 1, 668265263) + Math.imul(c + 1, 362437)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return (h ^ (h >>> 16)) >>> 0 }
const REST: FaceMood[] = ["calm", "smirk", "wink", "calm", "sideeye"]

export function FaceStack({ count = 4, colors = HUES, joined = "joined", seed = 3, size = 360, speed = 1, paused = false, label = "Square faces dropping into a pile, one by one", className, style }: FaceStackProps) {
  const ref = useRef<HTMLDivElement>(null)
  const reduce = useReducedMotion()
  const near = useInView(ref, { amount: 0.3 })
  const live = near && !paused && !reduce
  const max = mid(Math.round(count), 2, 5), S = max > 4 ? 42 : 50
  const [n, setN] = useState(0)
  const [hit, setHit] = useState(false)
  const [sway, setSway] = useState(false)
  // One timer at a time: drop the next face, or sway the full pile, or clear it.
  useEffect(() => {
    if (!live) return
    const t = sway ? setTimeout(() => { setSway(false); setN(0) }, 1700 / speed)
      : n >= max ? setTimeout(() => setSway(true), 1200 / speed)
      : setTimeout(() => { setN((v) => v + 1); setHit(true) }, (n ? 900 : 350) / speed)
    return () => clearTimeout(t)
  }, [n, sway, live, max, speed])
  useEffect(() => {
    if (!hit) return
    const t = setTimeout(() => setHit(false), 560 / speed)
    return () => clearTimeout(t)
  }, [hit, n, speed])

  const shown = reduce ? max : n
  const spring = reduce ? { duration: 0 } : { type: "spring", stiffness: 260, damping: 16 }

  return (
    <div ref={ref} role="img" aria-label={label} data-still={live ? undefined : ""} className={["sen-fst", className].filter(Boolean).join(" ")} style={{ width: size, maxWidth: "100%", ...style }}>
      <style>{css}</style>
      <svg viewBox="0 0 360 270" width="100%" style={{ display: "block", overflow: "visible", fontFamily: "inherit" }} aria-hidden="true">
        <ellipse cx={150} cy={252} rx={48} ry={6} fill="currentColor" opacity={0.1} />
        <g transform="translate(150 248)">
          <motion.g style={{ originX: 0.5, originY: 1 }} initial={false} animate={sway ? { rotate: [0, -5, 5, -7, 7, -3, 0], opacity: [1, 1, 1, 1, 1, 1, 0] } : { rotate: 0, opacity: 1 }} transition={sway ? { duration: 1.7 / speed, ease: "easeInOut" } : { duration: 0 }}>
            {Array.from({ length: shown }, (_, j) => {
              const top = j === shown - 1, x = -S / 2 + (hash(seed, j) % 11) - 5, y = -(j + 1) * S
              const look = sway ? LOOKS.dizzy : top ? (hit ? LOOKS.shock : LOOKS.glee) : hit && j === shown - 2 ? gaze(LOOKS.shock, 0, -10) : LOOKS[REST[(j + seed) % REST.length]]
              return (
                <g key={j} transform={`translate(${x} ${y})`}>
                  <motion.g initial={reduce ? false : { y: y - 120, rotate: -16 }} animate={{ y: 0, rotate: (hash(seed, j, 1) % 7) - 3 }} transition={{ type: "spring", stiffness: 230 * speed, damping: 15 }}>
                    <g transform={`scale(${S / 100})`}><Face look={look} color={colors[j % colors.length]} spring={spring} delay={j * 0.9} /></g>
                  </motion.g>
                </g>
              )
            })}
          </motion.g>
        </g>
        <g transform="translate(270 132)">
          <rect x={-48} y={-40} width={96} height={80} rx={18} fill="currentColor" fillOpacity={0.05} />
          <motion.text key={shown} y={6} fontSize={34} fontWeight={750} fill="currentColor" textAnchor="middle" initial={reduce ? false : { scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 460, damping: 14 }}>{shown}</motion.text>
          <text y={26} fontSize={11.5} fontWeight={550} fill="currentColor" opacity={0.55} textAnchor="middle">{joined}</text>
        </g>
      </svg>
    </div>
  )
}
