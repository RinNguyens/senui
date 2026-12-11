// DuckweedPond: a pond covered in duckweed. Thousands of tiny leaves part where the pointer passes, pile up along the edge of the open water, and slowly close over it again.
// From SenUI (https://senui.app/components/duckweed-pond/), first published in vnlogos Studio. MIT.
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react"

export type DuckweedPondProps = {
  /** How thickly the pond is covered. 1 leaves hardly any water showing. */
  density?: number
  /** Colour of the leaves. */
  color?: string
  /** Colour of the water underneath. */
  water?: string
  /** How wide a gap the pointer opens, in px. */
  radius?: number
  /** How fast the leaves drift back. 1 closes a gap in a few seconds. */
  heal?: number
  /** While the pointer is away, a fish swims under the leaves and parts them. */
  fish?: boolean
  /** Content shown in front of the pond. */
  children?: ReactNode
  className?: string
  style?: CSSProperties
}

export function DuckweedPond({ density = 1, color = "#86b83c", water = "#0f271f", radius = 52, heal = 1, fish = true, children, className, style }: DuckweedPondProps) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext("2d")
    if (!canvas || !ctx) return
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches
    let w = 0, h = 0, raf = 0, seen = true, last = 0, n = 0
    // Per leaf: home x, home y, pushed-away x, pushed-away y, size, turn.
    let leaf = new Float32Array(0)
    const mouse = { x: -9999, y: -9999 }
    const size = () => {
      const r = canvas.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1)
      w = r.width; h = r.height
      canvas.width = Math.round(w * d); canvas.height = Math.round(h * d)
      ctx.setTransform(d, 0, 0, d, 0, 0)
      n = Math.min(5200, Math.round(((w * h) / 62) * density))
      leaf = new Float32Array(n * 6)
      for (let i = 0; i < n; i++) leaf.set([Math.random() * w, Math.random() * h, 0, 0, 2.4 + Math.random() ** 2 * 3.2, Math.random() * 6.28], i * 6)
    }
    const draw = (now: number) => {
      const t = now / 1000, dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const back = Math.exp(-dt * 0.55 * heal)
      const away = mouse.x < -999
      const push = [{ x: mouse.x, y: mouse.y, r: radius }]
      if (fish && away && !calm) push[0] = { x: w * (0.5 + 0.4 * Math.sin(t * 0.23)), y: h * (0.5 + 0.36 * Math.sin(t * 0.31 + 1)), r: Math.min(radius, Math.min(w, h) * 0.16) * 0.62 }
      ctx.globalAlpha = 1; ctx.fillStyle = water; ctx.fillRect(0, 0, w, h)
      const sheen = ctx.createLinearGradient(0, 0, w, h)
      sheen.addColorStop(0, "rgb(255 255 255 / .07)"); sheen.addColorStop(1, "rgb(255 255 255 / 0)")
      ctx.fillStyle = sheen; ctx.fillRect(0, 0, w, h)
      // Three shades of the one green; each shade is one path, so the whole pond is a handful of fills.
      const paths = [new Path2D(), new Path2D(), new Path2D()]
      for (let i = 0; i < n; i++) {
        const o = i * 6
        for (const p of push) {
          const dx = leaf[o] + leaf[o + 2] - p.x, dy = leaf[o + 1] + leaf[o + 3] - p.y, d2 = dx * dx + dy * dy
          if (d2 < p.r * p.r) { const d = Math.sqrt(d2) || 1, f = ((p.r - d) * 0.35) / d; leaf[o + 2] += dx * f; leaf[o + 3] += dy * f }
        }
        leaf[o + 2] *= back; leaf[o + 3] *= back
        const r = leaf[o + 4], a = leaf[o + 5] + Math.sin(t * 0.4 + i) * 0.12, cos = Math.cos(a), sin = Math.sin(a)
        const x = leaf[o] + leaf[o + 2] + Math.sin(t * 0.5 + i * 1.7) * 0.7, y = leaf[o + 1] + leaf[o + 3] + Math.cos(t * 0.43 + i) * 0.7
        const path = paths[i % 3]
        path.moveTo(x + r * cos, y + r * sin); path.ellipse(x, y, r, r * 0.74, a, 0, 6.2832)
        // Duckweed grows by budding: most leaves carry a smaller one at the side.
        if (i % 4) { const bx = x + r * 1.05 * cos, by = y + r * 1.05 * sin, br = r * 0.58; path.moveTo(bx + br * cos, by + br * sin); path.ellipse(bx, by, br, br * 0.78, a, 0, 6.2832) }
      }
      paths.forEach((p, i) => {
        ctx.globalAlpha = 1; ctx.fillStyle = color; ctx.fill(p)
        if (i) { ctx.globalAlpha = 0.2; ctx.fillStyle = i === 1 ? "#f4f7c0" : "#06140c"; ctx.fill(p) }
      })
      ctx.globalAlpha = 1
      if (seen && !calm) raf = requestAnimationFrame(draw)
    }
    const move = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top }
    const leave = () => { mouse.x = mouse.y = -9999 }
    const ro = new ResizeObserver(() => { size(); if (calm) draw(0) })
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; cancelAnimationFrame(raf); if (seen) raf = requestAnimationFrame(draw) })
    const host = canvas.parentElement!
    ro.observe(canvas); io.observe(canvas)
    host.addEventListener("pointermove", move); host.addEventListener("pointerleave", leave)
    size()
    raf = requestAnimationFrame(draw)
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); host.removeEventListener("pointermove", move); host.removeEventListener("pointerleave", leave) }
  }, [density, color, water, radius, heal, fish])
  return (
    <div className={className} style={{ position: "relative", overflow: "hidden", ...style }}>
      <canvas ref={ref} aria-hidden="true" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block" }} />
      {children !== undefined && <div style={{ position: "relative" }}>{children}</div>}
    </div>
  )
}
