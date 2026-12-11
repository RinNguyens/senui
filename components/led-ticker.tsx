// LedTicker: the scrolling LED sign over a shop front. The text is drawn to a hidden canvas, sampled into a grid of round lamps and scrolled, so Vietnamese accents come out right.
// From SenUI (https://senui.app/components/led-ticker/), first published in vnlogos Studio. MIT.
import { useEffect, useRef, type CSSProperties } from "react"

const NAMED: Record<string, string> = { red: "#ff3524", amber: "#ffb000", green: "#3dff6e" }

/** Samples a line of text into lamps: one array per column, top to bottom, 1 where a lamp is lit. Browser only. */
export function ledColumns(text: string, rows: number, font = "bold 10px Arial, Helvetica, sans-serif"): Uint8Array[] {
  const S = 4 // draw four times too big and count coverage, so thin accent strokes are not lost
  const canvas = document.createElement("canvas")
  const g = canvas.getContext("2d", { willReadFrequently: true })
  if (!g || !text) return []
  // Capitals take the middle of the height; the rows above are for stacked marks (Ế), the ones below for the dot of thanh nặng.
  const face = font.replace(/\d+(\.\d+)?px/, `${rows * S * 0.72}px`)
  g.font = face
  const wide = Math.ceil(g.measureText(text).width / S) + 1
  canvas.width = wide * S; canvas.height = rows * S
  g.font = face; g.fillStyle = "#fff"; g.textBaseline = "alphabetic"
  g.fillText(text, 0, rows * S * 0.79)
  const px = g.getImageData(0, 0, canvas.width, canvas.height).data
  return Array.from({ length: wide }, (_, x) => {
    const col = new Uint8Array(rows)
    for (let y = 0; y < rows; y++) {
      let sum = 0
      for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) sum += px[((y * S + j) * canvas.width + x * S + i) * 4 + 3]
      col[y] = sum > S * S * 255 * 0.4 ? 1 : 0
    }
    return col
  })
}

export type LedTickerProps = {
  /** What the sign says. */
  text: string
  /** "red", "amber", "green", or any CSS colour. */
  color?: string
  /** Lamps the text moves per second. */
  speed?: number
  /** Distance between two lamps in px. */
  dot?: number
  /** How many lamps tall the sign is. */
  rows?: number
  /** The CSS font the text is sampled from. The size in it is ignored. */
  font?: string
  /** Colour of the housing behind the lamps. */
  ground?: string
  className?: string
  style?: CSSProperties
}

export function LedTicker({ text, color = "red", speed = 26, dot = 5, rows = 18, font = "bold 10px Arial, Helvetica, sans-serif", ground = "#0b0a0a", className, style }: LedTickerProps) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext("2d")
    if (!canvas || !ctx) return
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches
    const lit = color in NAMED ? NAMED[color] : color
    const bits = ledColumns(text, rows, font)
    // The dark lamps never change: paint them once and stamp them down every frame.
    const dark = document.createElement("canvas")
    let w = 0, cols = 0, raf = 0, seen = true, last = -1, t0 = 0
    const dots = (g: CanvasRenderingContext2D, r: number, on: (x: number, y: number) => boolean) => {
      g.beginPath()
      for (let x = 0; x < cols; x++) for (let y = 0; y < rows; y++) if (on(x, y)) { const cx = (x + 0.5) * dot, cy = (y + 0.5) * dot; g.moveTo(cx + r, cy); g.arc(cx, cy, r, 0, 6.2832) }
      g.fill()
    }
    const size = () => {
      const d = Math.min(2, devicePixelRatio || 1)
      w = canvas.getBoundingClientRect().width
      cols = Math.max(1, Math.floor(w / dot))
      for (const c of [canvas, dark]) { c.width = Math.round(w * d); c.height = Math.round(rows * dot * d) }
      ctx.setTransform(d, 0, 0, d, 0, 0)
      const g = dark.getContext("2d")
      if (g) { g.setTransform(d, 0, 0, d, 0, 0); g.fillStyle = lit; g.globalAlpha = 0.13; dots(g, dot * 0.36, () => true) }
      last = -1
    }
    const draw = (now: number) => {
      if (!dark.width || !dark.height) { if (seen && !calm) raf = requestAnimationFrame(draw); return } // no size yet
      t0 ||= now
      // A real sign moves a whole lamp at a time, never half of one.
      const shift = calm ? 0 : Math.floor(((now - t0) / 1000) * speed)
      if (shift !== last) {
        last = shift
        const period = bits.length + cols
        // The text comes in from the right edge, leaves on the left, and comes round again. Standing still it starts at the left.
        const src = (x: number) => (calm ? x - 1 : x - cols + (shift % period))
        const on = (x: number, y: number) => { const c = src(x); return c >= 0 && c < bits.length && bits[c][y] === 1 }
        ctx.clearRect(0, 0, w, rows * dot)
        ctx.drawImage(dark, 0, 0, w, rows * dot)
        ctx.fillStyle = lit
        ctx.globalAlpha = 0.2; dots(ctx, dot * 0.78, on) // the glow that spills onto the neighbours
        ctx.globalAlpha = 1; dots(ctx, dot * 0.4, on)
      }
      if (seen && !calm) raf = requestAnimationFrame(draw)
    }
    const ro = new ResizeObserver(() => { size(); if (calm) draw(0) })
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; cancelAnimationFrame(raf); if (seen) raf = requestAnimationFrame(draw) })
    ro.observe(canvas); io.observe(canvas)
    size()
    raf = requestAnimationFrame(draw)
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect() }
  }, [text, color, speed, dot, rows, font])
  return (
    <div className={className} role="img" aria-label={text} style={{ padding: dot, background: ground, borderRadius: 4, boxShadow: "inset 0 0 0 1px rgb(255 255 255 / .12), inset 0 0 0 3px rgb(0 0 0 / .6)", ...style }}>
      <canvas ref={ref} aria-hidden="true" style={{ display: "block", width: "100%", height: rows * dot }} />
    </div>
  )
}
