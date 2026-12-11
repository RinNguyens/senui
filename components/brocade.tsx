// Brocade: highland brocade (thổ cẩm) as a background. Bands of diamonds, zigzags, saw-teeth, hooks and flowers are woven cell by cell from a seed and a palette, the way a back-strap loom builds a cloth row by row.
// From SenUI (https://senui.app/components/brocade/), first published in vnlogos Studio. MIT.
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react"

/** Ground first, then the pattern threads. */
export const THO_CAM_PALETTES: Record<string, string[]> = {
  taynguyen: ["#17120f", "#c5281c", "#f1ead8", "#e0a526", "#2c6e49"],
  taybac: ["#1a1f3d", "#e0457b", "#f3c623", "#3aa76d", "#f4efe2"],
  cham: ["#5a1420", "#e3b23c", "#f5ecd7", "#171313", "#c9482b"],
}

function rng(seed: number) {
  let a = (seed * 2654435761) >>> 0
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}

/** One band of the cloth: how many rows tall, and which thread (0 is the ground) lies at a cell. */
export type Band = { rows: number; at: (x: number, y: number) => number }

const mod = (n: number, m: number) => ((n % m) + m) % m
// Small motifs are kept as pictures: "1" and "2" are the two threads of the band.
const HOOK = ["11111.", "....1.", ".11.1.", ".1..1.", ".1111.", "......"]
const FLOWER = ["...1....", "..111...", ".1.2.1..", "1122211.", ".1.2.1..", "..111...", "...1...."]
const tile = (rows: string[], a: number, b: number): Band => ({ rows: rows.length, at: (x, y) => { const c = rows[y][mod(x, rows[0].length)]; return c === "1" ? a : c === "2" ? b : 0 } })

/** The bands of one cloth, top to bottom, from a seed. The list repeats down the cloth. */
export function brocade(seed: number, threads = 4): Band[] {
  const rand = rng(seed)
  const thread = () => 1 + Math.floor(rand() * threads)
  const line = (c: number, rows = 1): Band => ({ rows, at: () => c })
  const gap = line(0)
  const dots = (c: number): Band => ({ rows: 1, at: (x) => (mod(x, 2) ? c : 0) })
  const saw = (c: number, n: number, up: boolean): Band => ({ rows: n, at: (x, y) => (Math.abs(mod(x, 2 * n) - n) <= (up ? y : n - 1 - y) ? c : 0) })
  const zigzag = (a: number, b: number): Band => ({ rows: 8, at: (x, y) => { const v = mod(y - Math.abs(mod(x, 10) - 5), 4); return v === 0 ? a : v === 1 ? b : 0 } })
  const diamond = (a: number, b: number, c: number, r: number): Band => ({ rows: 2 * r + 1, at: (x, y) => {
    const d = Math.abs(mod(x, 2 * r + 2) - r - 1) + Math.abs(y - r)
    return d > r ? 0 : d >= r - 1 ? a : d === r - 3 ? b : d <= 1 ? c : 0
  } })
  const bands: Band[] = []
  for (let n = 0; n < 4; n++) {
    // Each main band sits between a mirrored pair of borders, as on a real skirt or blanket.
    const a = thread(), b = thread(), c = thread(), teeth = 3 + Math.floor(rand() * 3)
    const main = [() => diamond(a, b, c, 5 + Math.floor(rand() * 3)), () => zigzag(a, b), () => tile(HOOK, a, b), () => tile(FLOWER, a, c)][Math.floor(rand() * 4)]()
    const edge = rand() < 0.5 ? [line(b, 2), gap, dots(c), gap] : [line(c), gap, line(b), gap]
    bands.push(...edge, saw(b, teeth, true), gap, main, gap, saw(b, teeth, false), ...[...edge].reverse(), line(a, 1 + Math.floor(rand() * 3)), gap)
  }
  return bands
}

export type BrocadeProps = {
  /** A different seed weaves a different cloth. */
  seed?: number
  /** Size of one woven cell, in px. */
  cell?: number
  /** Ground and pattern threads, or the name of a built-in palette. */
  colors?: string[] | keyof typeof THO_CAM_PALETTES
  /** Content laid over the cloth. */
  children?: ReactNode
  className?: string
  style?: CSSProperties
}

export function Brocade({ seed = 3, cell = 6, colors = "taynguyen", children, className, style }: BrocadeProps) {
  const ref = useRef<HTMLCanvasElement>(null)
  const palette = typeof colors === "string" ? THO_CAM_PALETTES[colors] : colors
  const key = palette.join()
  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext("2d")
    if (!canvas || !ctx) return
    const inks = key.split(","), bands = brocade(seed, Math.max(1, inks.length - 1))
    const total = bands.reduce((n, b) => n + b.rows, 0)
    const draw = () => {
      const r = canvas.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1)
      canvas.width = Math.round(r.width * d); canvas.height = Math.round(r.height * d)
      ctx.setTransform(d, 0, 0, d, 0, 0)
      ctx.fillStyle = inks[0]; ctx.fillRect(0, 0, r.width, r.height)
      const cols = Math.ceil(r.width / cell), rows = Math.ceil(r.height / cell), mid = Math.floor(cols / 2)
      for (let y = 0; y < rows; y++) {
        let row = y % total, band = bands[0]
        for (const b of bands) { if (row < b.rows) { band = b; break } row -= b.rows }
        // Neighbouring cells of one thread are painted as one run: far fewer rectangles.
        for (let x = 0, from = 0, last = -1; x <= cols; x++) {
          const c = x < cols ? band.at(x - mid, row) : -1
          if (c === last) continue
          if (last > 0) { ctx.fillStyle = inks[last % inks.length]; ctx.fillRect(from * cell, y * cell, (x - from) * cell, cell) }
          from = x; last = c
        }
      }
      // The weave itself: a dark line between warp threads, a fainter one between rows.
      ctx.fillStyle = "rgb(0 0 0 / .2)"
      for (let x = 0; x < cols; x++) ctx.fillRect(x * cell, 0, Math.max(0.5, cell * 0.14), r.height)
      ctx.fillStyle = "rgb(0 0 0 / .12)"
      for (let y = 0; y < rows; y++) ctx.fillRect(0, y * cell, r.width, Math.max(0.5, cell * 0.1))
    }
    const ro = new ResizeObserver(draw)
    ro.observe(canvas)
    return () => ro.disconnect()
  }, [seed, cell, key])
  return (
    <div className={className} style={{ position: "relative", overflow: "hidden", background: palette[0], ...style }}>
      <canvas ref={ref} aria-hidden="true" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block" }} />
      {children !== undefined && <div style={{ position: "relative" }}>{children}</div>}
    </div>
  )
}
