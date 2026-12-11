// LacquerCard: a lacquer panel to use as a card. Deep black or cinnabar gloss, torn flakes of gold leaf, patches of crushed eggshell inlay, and a highlight that follows the pointer as light does on a polished surface.
// From SenUI (https://senui.app/components/lacquer-card/), first published in vnlogos Studio. MIT.
import { useId, useMemo, useRef, type CSSProperties, type PointerEvent, type ReactNode } from "react"

/** The three grounds of the craft: black (then), cinnabar (son) and cockroach-wing brown (cánh gián). */
export const SON_MAI_TONES = { then: "#0d0a0a", son: "#8a1c13", canhgian: "#3d1c0e" }

function rng(seed: number) {
  let a = (seed * 2654435761) >>> 0
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}

const VW = 300, VH = 200
type Chip = { points: string; opacity: number; fill?: string }

/** Where the gold flakes and the eggshell chips lie on a 300 × 200 panel, from a seed. */
export function inlay(seed: number, gold: number, eggshell: number): { leaf: Chip[]; shell: Chip[] } {
  const rand = rng(seed)
  const blob = (cx: number, cy: number, r: number, n: number, turn = 0) =>
    Array.from({ length: n }, (_, i) => { const a = turn + (i / n) * 6.283, d = r * (0.55 + rand() * 0.6); return `${(cx + Math.cos(a) * d).toFixed(1)},${(cy + Math.sin(a) * d).toFixed(1)}` }).join(" ")
  // Gold leaf is laid in a loose drift from one corner, big torn pieces with dust around them.
  const flip = rand() < 0.5
  const leaf = Array.from({ length: gold }, () => {
    const u = rand(), across = (rand() - 0.5) * (30 + u * 90), dust = rand() < 0.45
    const x = (flip ? 1 - u : u) * VW + across * 0.5, y = VH * (0.08 + u * u * 0.9) - across * 0.4
    return { points: blob(x, y, dust ? 0.8 + rand() * 1.6 : 4 + rand() * 9, dust ? 4 : 5 + Math.floor(rand() * 4), rand() * 6), opacity: 0.7 + rand() * 0.3 }
  })
  // Eggshell is pressed on in patches and cracked into small chips; the lacquer shows in the cracks.
  const shell: Chip[] = []
  for (let c = 0; c < eggshell; c++) {
    const cx = VW * (0.15 + rand() * 0.7), cy = VH * (0.2 + rand() * 0.6), R = 14 + rand() * 16, turn = rand() * 3
    for (let gy = -R; gy <= R; gy += 4.6) for (let gx = -R; gx <= R; gx += 4.6) {
      const x = gx + (rand() - 0.5) * 2, y = gy + (rand() - 0.5) * 2
      if (Math.hypot(x, y * 1.5) > R * (0.6 + rand() * 0.4)) continue
      const px = cx + x * Math.cos(turn) - y * Math.sin(turn), py = cy + x * Math.sin(turn) + y * Math.cos(turn)
      shell.push({ points: blob(px, py, 2.5, 4 + Math.floor(rand() * 2), rand() * 6), opacity: 0.82 + rand() * 0.18, fill: ["#f1e9d6", "#e6dac0", "#f6f1e4", "#dccfb4"][Math.floor(rand() * 4)] })
    }
  }
  return { leaf, shell }
}

export type LacquerCardProps = {
  /** What stands on the panel. */
  children?: ReactNode
  /** The ground: "then" (black), "son" (cinnabar), "canhgian" (brown), or any colour. */
  tone?: keyof typeof SON_MAI_TONES | (string & {})
  /** How many flakes of gold leaf. 0 for none. */
  gold?: number
  /** How many patches of eggshell inlay. 0 for none. */
  eggshell?: number
  /** A different seed scatters the inlay differently. */
  seed?: number
  /** Colour of the gold leaf. */
  leaf?: string
  /** A thin gold fillet inside the edge, as on a lacquer box. */
  border?: boolean
  /** Corner radius in px. */
  radius?: number
  className?: string
  style?: CSSProperties
}

export function LacquerCard({ children, tone = "then", gold = 26, eggshell = 2, seed = 4, leaf = "#e2b24c", border = true, radius = 10, className, style }: LacquerCardProps) {
  const id = `sen-sonmai-${useId().replace(/[^a-z0-9]/gi, "")}`
  const root = useRef<HTMLDivElement>(null)
  const ground = tone in SON_MAI_TONES ? SON_MAI_TONES[tone as keyof typeof SON_MAI_TONES] : tone
  const { leaf: flakes, shell } = useMemo(() => inlay(seed, gold, eggshell), [seed, gold, eggshell])
  // The light is moved by writing two CSS variables, so the panel never re-renders while the pointer moves.
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const el = root.current
    if (!el) return
    const r = el.getBoundingClientRect()
    el.style.setProperty("--sen-lx", `${(((e.clientX - r.left) / r.width) * 100).toFixed(1)}%`)
    el.style.setProperty("--sen-ly", `${(((e.clientY - r.top) / r.height) * 100).toFixed(1)}%`)
  }
  const cover: CSSProperties = { position: "absolute", inset: 0, borderRadius: "inherit", pointerEvents: "none" }
  const at = "var(--sen-lx, 28%) var(--sen-ly, 6%)"
  return (
    <div ref={root} className={className} onPointerMove={move}
      style={{ position: "relative", overflow: "hidden", borderRadius: radius, color: "#f0dfb8",
        // Polishing wears the top coat thin in places, so a little red-brown glows through the black.
        background: `radial-gradient(130% 100% at 20% 0%, color-mix(in srgb, ${ground} 80%, #a3321c), ${ground} 62%)`,
        boxShadow: "inset 0 1px 0 rgb(255 255 255 / .16), inset 0 -10px 24px rgb(0 0 0 / .45), 0 10px 28px rgb(0 0 0 / .35)", ...style }}>
      <svg aria-hidden="true" viewBox={`0 0 ${VW} ${VH}`} preserveAspectRatio="xMidYMid slice" style={{ ...cover, width: "100%", height: "100%" }}>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" style={{ stopColor: `color-mix(in srgb, ${leaf} 70%, #fff)` }} />
            <stop offset=".5" stopColor={leaf} />
            <stop offset="1" style={{ stopColor: `color-mix(in srgb, ${leaf} 68%, #5a2a00)` }} />
          </linearGradient>
        </defs>
        {flakes.map((f, i) => <polygon key={i} points={f.points} fill={`url(#${id})`} opacity={f.opacity} />)}
        {shell.map((s, i) => <polygon key={i} points={s.points} fill={s.fill} opacity={s.opacity} />)}
      </svg>
      {/* Colour-dodge lights the gold and the shell near the pointer and leaves the black lacquer black. */}
      <div aria-hidden="true" style={{ ...cover, background: `radial-gradient(circle at ${at}, rgb(255 226 160 / .6), transparent 34%)`, mixBlendMode: "color-dodge" }} />
      <div aria-hidden="true" style={{ ...cover, background: `radial-gradient(circle at ${at}, rgb(255 255 255 / .2), rgb(255 255 255 / .05) 22%, transparent 48%), linear-gradient(172deg, rgb(255 255 255 / .09), transparent 30%)` }} />
      {border && <div aria-hidden="true" style={{ ...cover, inset: 7, borderRadius: Math.max(0, radius - 5), border: `1px solid color-mix(in srgb, ${leaf} 60%, transparent)` }} />}
      {children !== undefined && <div style={{ position: "relative" }}>{children}</div>}
    </div>
  )
}
