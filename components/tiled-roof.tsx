// TiledRoof: a tiled roof as a background. Rows of fish-scale tiles (ngói vảy cá) or the ridges and channels of yin-yang tiles (ngói âm dương), each tile weathered a little differently, with moss if you ask for it.
// From SenUI (https://senui.app/components/tiled-roof/), first published in vnlogos Studio. MIT.
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react"

function rng(seed: number) {
  let a = (seed * 2654435761) >>> 0
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}

export type TiledRoofProps = {
  /** "vay-ca" for fish-scale tiles, "am-duong" for yin-yang tiles. */
  kind?: "vay-ca" | "am-duong"
  /** Width of one tile in px. */
  size?: number
  /** Colour of fired clay. */
  color?: string
  /** 0 is a new roof, 1 one that has seen many rainy seasons. */
  age?: number
  /** How much moss, 0 to 1. */
  moss?: number
  /** A different seed weathers the roof differently. */
  seed?: number
  /** Content laid over the roof. */
  children?: ReactNode
  className?: string
  style?: CSSProperties
}

export function TiledRoof({ kind = "vay-ca", size = 34, color = "#b5573c", age = 0.6, moss = 0, seed = 1, children, className, style }: TiledRoofProps) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext("2d")
    if (!canvas || !ctx) return
    const paint = () => {
      const box = canvas.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1), w = box.width, h = box.height, s = size
      canvas.width = Math.round(w * d); canvas.height = Math.round(h * d)
      ctx.setTransform(d, 0, 0, d, 0, 0)
      const rand = rng(seed)
      const tint = (alpha: number, white = false) => { ctx.fillStyle = white ? "#fff" : "#000"; ctx.globalAlpha = Math.max(0, Math.min(1, alpha)) }
      // What the years do to one tile: its own shade, now and then a dark run of rain, and moss where water sits.
      const weather = (x: number, y: number, tw: number, th: number, damp: number) => {
        const shade = (rand() - 0.45) * 0.75 * age
        tint(Math.abs(shade) * (shade > 0 ? 1 : 0.5), shade < 0); ctx.fillRect(x, y, tw, th)
        if (rand() < 0.3 * age) { tint(0.1 + rand() * 0.16); ctx.fillRect(x + rand() * tw * 0.7, y, tw * (0.12 + rand() * 0.2), th) }
        if (rand() < moss * damp) {
          for (let k = 0, n = 2 + Math.floor(rand() * 5); k < n; k++) {
            ctx.fillStyle = rand() < 0.5 ? "#5d7332" : "#8a9a45"; ctx.globalAlpha = 0.45 + rand() * 0.4
            ctx.beginPath(); ctx.ellipse(x + rand() * tw, y + th * (0.55 + rand() * 0.45), tw * (0.06 + rand() * 0.14), tw * (0.04 + rand() * 0.08), 0, 0, 7); ctx.fill()
          }
        }
      }
      ctx.globalAlpha = 1; ctx.fillStyle = color; ctx.fillRect(0, 0, w, h)
      if (kind === "vay-ca") {
        // Courses from the eaves up, so every higher course lies over the one below, as on a roof.
        const step = s * 0.62
        for (let r = Math.ceil(h / step); r >= -1; r--) {
          for (let c = -1; c * s < w; c++) {
            const x = c * s + (r % 2 ? s / 2 : 0), y = r * step
            const scale = new Path2D()
            scale.moveTo(x + 0.5, y); scale.lineTo(x + 0.5, y + step * 0.7); scale.ellipse(x + s / 2, y + step * 0.7, s / 2 - 0.5, step * 0.86, 0, Math.PI, 0, true); scale.lineTo(x + s - 0.5, y); scale.closePath()
            ctx.save(); ctx.translate(0, s * 0.09); tint(0.4); ctx.fill(scale); ctx.restore()
            ctx.globalAlpha = 1; ctx.fillStyle = color; ctx.fill(scale)
            ctx.save(); ctx.clip(scale); weather(x, y, s, step * 1.6, 0.8); ctx.restore()
            ctx.globalAlpha = 0.35; ctx.strokeStyle = "#000"; ctx.lineWidth = 1; ctx.stroke(scale)
          }
        }
      } else {
        // Channels first (the tiles that lie on their backs), then the ridges that cover the joints between them.
        const ridge = s * 0.56, len = s * 0.95
        const round = (x: number, tw: number, hollow: boolean) => {
          const g = ctx.createLinearGradient(x, 0, x + tw, 0)
          if (hollow) { g.addColorStop(0, "rgb(0 0 0 / .5)"); g.addColorStop(0.5, "rgb(0 0 0 / .12)"); g.addColorStop(1, "rgb(0 0 0 / .42)") }
          else { g.addColorStop(0, "rgb(0 0 0 / .3)"); g.addColorStop(0.32, "rgb(255 255 255 / .2)"); g.addColorStop(0.6, "rgb(0 0 0 / 0)"); g.addColorStop(1, "rgb(0 0 0 / .42)") }
          ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.fillRect(x, 0, tw, h)
        }
        for (const hollow of [true, false]) {
          for (let c = -1; c * s < w; c++) {
            const x = c * s + (hollow ? ridge : 0), tw = hollow ? s - ridge : ridge, slip = rand() * len
            for (let y = slip - len; y < h; y += len) {
              ctx.save(); ctx.beginPath(); ctx.rect(x, y, tw, len); ctx.clip(); weather(x, y, tw, len, hollow ? 1.5 : 0.5); ctx.restore()
              // The lip of each tile shows as a shallow curve with a shadow under it.
              ctx.globalAlpha = 0.5; ctx.strokeStyle = "#000"; ctx.lineWidth = hollow ? 1 : 1.6
              ctx.beginPath(); ctx.moveTo(x, y + len - s * 0.1); ctx.quadraticCurveTo(x + tw / 2, y + len + s * 0.1, x + tw, y + len - s * 0.1); ctx.stroke()
            }
            round(x, tw, hollow)
          }
        }
      }
      ctx.globalAlpha = 1
    }
    const ro = new ResizeObserver(paint)
    ro.observe(canvas)
    paint()
    return () => ro.disconnect()
  }, [kind, size, color, age, moss, seed])
  return (
    <div className={className} style={{ position: "relative", overflow: "hidden", background: color, ...style }}>
      <canvas ref={ref} aria-hidden="true" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block" }} />
      {children !== undefined && <div style={{ position: "relative" }}>{children}</div>}
    </div>
  )
}
