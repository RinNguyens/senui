// Face Peek: square faces peek over a ledge and follow a buzzing fly with their eyes, or your pointer when it is over the picture; the one it comes close to gapes, and now and then one ducks down and pops back up.
// From SenUI (https://senui.app/components/face-peek/). MIT.
import { useEffect, useId, useRef, useState, type CSSProperties, type PointerEvent } from "react"
import { motion, useInView, useReducedMotion } from "motion/react"

export type FacePeekProps = {
  /** How many faces peek, two to four. */
  count?: number
  /** The faces' colours. */
  colors?: string[]
  /** The eyes follow the pointer while it is over the picture. */
  follow?: boolean
  /** Colour of the fly. Also --sen-fpk-a. */
  accent?: string
  /** Width in px; the height is three quarters of it. */
  size?: number
  /** Multiplies the pace. */
  speed?: number
  /** Stops the fly where it is. */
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
      <g className="sen-fpk-blink" style={{ animationDelay: `${-delay}s` }}>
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
const css = `.sen-fpk-blink{transform-box:fill-box;transform-origin:center;animation:sen-fpk-blink 3.8s infinite}.sen-fpk[data-still] *{animation-play-state:paused}@keyframes sen-fpk-blink{0%,93%,100%{transform:scaleY(1)}96.5%{transform:scaleY(.08)}}.sen-fpk-wing{transform-box:fill-box;transform-origin:50% 100%;animation:sen-fpk-wing .16s ease-in-out infinite alternate}@keyframes sen-fpk-wing{to{transform:scaleY(.35)}}@media (prefers-reduced-motion:reduce){.sen-fpk *{animation:none!important}}`

export function FacePeek({ count = 3, colors = HUES, follow = true, accent = "#17171c", size = 360, speed = 1, paused = false, label = "Square faces peeking over a ledge, watching a fly", className, style }: FacePeekProps) {
  const ref = useRef<HTMLDivElement>(null)
  const uid = "sen-fpk" + useId().replace(/[^\w-]/g, "")
  const reduce = useReducedMotion()
  const near = useInView(ref, { amount: 0.3 })
  const live = near && !paused && !reduce
  const [t, setT] = useState(8)
  const [ptr, setPtr] = useState<[number, number] | null>(null)
  // Ten small steps a second; the springs on the eyes and the fly make them one movement.
  useEffect(() => {
    if (!live) return
    const id = setTimeout(() => setT((v) => v + 1), 110)
    return () => clearTimeout(id)
  }, [t, live])

  const n = mid(Math.round(count), 2, 4), S = n > 3 ? 64 : 76
  const a = t * 0.11 * speed
  const fly: [number, number] = [180 + 134 * Math.sin(a * 1.1), 78 + 48 * Math.sin(a * 2.3 + 1)]
  const dot = ptr ?? fly
  const onMove = (e: PointerEvent<SVGSVGElement>) => {
    if (!follow || reduce) return
    const r = e.currentTarget.getBoundingClientRect()
    setPtr([((e.clientX - r.left) / r.width) * 360, ((e.clientY - r.top) / r.height) * 270])
  }
  const spring = reduce ? { duration: 0 } : { type: "spring" as const, stiffness: 210, damping: 17 }

  return (
    <div ref={ref} role="img" aria-label={label} data-still={live ? undefined : ""} className={["sen-fpk", className].filter(Boolean).join(" ")} style={{ "--sen-fpk-a": accent, width: size, maxWidth: "100%", ...style } as CSSProperties}>
      <style>{css}</style>
      <svg viewBox="0 0 360 270" width="100%" style={{ display: "block", overflow: "visible", touchAction: "pan-y" }} aria-hidden="true" onPointerMove={onMove} onPointerLeave={() => setPtr(null)}>
        <defs><clipPath id={uid}><rect x={0} y={-40} width={360} height={262} /></clipPath></defs>
        <g clipPath={`url(#${uid})`}>
          {Array.from({ length: n }, (_, j) => {
            const cx = (360 / (n + 1)) * (j + 1) + (j - (n - 1) / 2) * 14
            const down = !ptr && live && (t + j * 13) % 46 > 38
            const top = down ? 206 : 148 - (j % 2) * 12
            const dx = dot[0] - cx, dy = dot[1] - (top + S * 0.4), d = Math.hypot(dx, dy) || 1
            const look = gaze(d < 66 ? LOOKS.shock : d < 120 ? LOOKS.glee : LOOKS.calm, (dx / d) * 10, (dy / d) * 10)
            return (
              <g key={j} transform={`translate(${cx - S / 2} 0)`}>
                <motion.g initial={false} animate={{ y: top }} transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 260, damping: 15 }}>
                  <g transform={`scale(${S / 100})`}><Face look={look} color={colors[j % colors.length]} spring={spring} delay={j * 1.3} /></g>
                </motion.g>
              </g>
            )
          })}
        </g>
        <rect x={14} y={206} width={332} height={50} rx={14} fill="var(--sen-fpk-bg,Canvas)" />
        <rect x={14} y={206} width={332} height={50} rx={14} fill="currentColor" fillOpacity={0.06} stroke="currentColor" strokeOpacity={0.12} />
        <rect x={30} y={222} width={90} height={6} rx={3} fill="currentColor" opacity={0.14} /><rect x={30} y={234} width={54} height={6} rx={3} fill="currentColor" opacity={0.09} />
        <motion.g initial={false} animate={{ x: fly[0], y: fly[1], opacity: ptr ? 0 : 1 }} transition={spring}>
          <ellipse className="sen-fpk-wing" cx={-5} cy={-7} rx={4.5} ry={7} fill="currentColor" opacity={0.25} transform="rotate(-24 -5 -7)" />
          <ellipse className="sen-fpk-wing" cx={5} cy={-7} rx={4.5} ry={7} fill="currentColor" opacity={0.25} transform="rotate(24 5 -7)" />
          <circle r={5} fill="var(--sen-fpk-a)" />
        </motion.g>
      </svg>
    </div>
  )
}
