// TortoiseLattice: the tortoise-shell lattice (kim quy), hexagons within hexagons like the plates of a shell. The cells near the pointer light up and fade; with no pointer a soft light wanders across on its own.
// From SenUI (https://senui.app/components/tortoise-lattice/), first published in vnlogos Studio. MIT.
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react"

export type TortoiseLatticeProps = {
  /** Width of one hexagon from corner to corner, in px. */
  size?: number
  /** Colour of the lattice. Defaults to the text colour. */
  color?: string
  /** Colour of the cells that light up. */
  glow?: string
  /** How far from the pointer cells still light, in px. */
  reach?: number
  /** Thickness of the lines, in px. */
  weight?: number
  /** Let a light wander across while no pointer is over it. */
  idle?: boolean
  /** Content laid over the lattice. */
  children?: ReactNode
  className?: string
  style?: CSSProperties
}

export function TortoiseLattice({ size = 46, color, glow = "#e8b649", reach = 110, weight = 1, idle = true, children, className, style }: TortoiseLatticeProps) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext("2d")
    if (!canvas || !ctx) return
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches
    const R = size / 2, corners = Array.from({ length: 6 }, (_, i) => [Math.cos((i * Math.PI) / 3), Math.sin((i * Math.PI) / 3)])
    let w = 0, h = 0, raf = 0, seen = true, over = false
    let cells: { x: number; y: number; e: number }[] = []
    const mouse = { x: -9999, y: -9999 }
    const hex = (x: number, y: number, r: number) => { corners.forEach(([c, s], i) => { if (i) ctx.lineTo(x + c * r, y + s * r); else ctx.moveTo(x + c * r, y + s * r) }); ctx.closePath() }
    const size_ = () => {
      const r = canvas.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1)
      w = r.width; h = r.height
      canvas.width = Math.round(w * d); canvas.height = Math.round(h * d)
      ctx.setTransform(d, 0, 0, d, 0, 0)
      // Flat-topped hexagons: columns 1.5 R apart, every other column half a cell lower.
      cells = []
      const dy = Math.sqrt(3) * R
      for (let col = 0; col * 1.5 * R < w + R; col++) for (let row = 0; (row - 0.5) * dy < h + R; row++) cells.push({ x: col * 1.5 * R, y: row * dy + (col % 2 ? dy / 2 : 0), e: 0 })
    }
    const draw = (now: number) => {
      raf = 0
      const t = now / 1000, ink = color || getComputedStyle(canvas).color
      const wander = idle && !over && !calm
      const lx = wander ? w * (0.5 + 0.4 * Math.sin(t * 0.23)) : mouse.x, ly = wander ? h * (0.5 + 0.36 * Math.sin(t * 0.31 + 1)) : mouse.y
      ctx.clearRect(0, 0, w, h)
      // The whole lattice in one stroke: shell, inner plate, and the six seams between them.
      ctx.beginPath()
      for (const c of cells) {
        hex(c.x, c.y, R); hex(c.x, c.y, R * 0.52)
        for (const [cs, sn] of corners) { ctx.moveTo(c.x + cs * R * 0.52, c.y + sn * R * 0.52); ctx.lineTo(c.x + cs * R, c.y + sn * R) }
      }
      ctx.globalAlpha = 0.42; ctx.strokeStyle = ink; ctx.lineWidth = weight; ctx.stroke()
      let live = false
      for (const c of cells) {
        const want = Math.max(0, 1 - Math.hypot(c.x - lx, c.y - ly) / reach) ** 1.5
        // Cells take the light quickly and let it go slowly, so the pointer leaves a trail.
        c.e += (want - c.e) * (want > c.e ? 0.3 : 0.045)
        if (c.e < 0.012) continue
        live = true
        ctx.fillStyle = ctx.strokeStyle = glow
        ctx.globalAlpha = c.e * 0.16; ctx.beginPath(); hex(c.x, c.y, R); ctx.fill()
        ctx.globalAlpha = c.e * 0.8; ctx.beginPath(); hex(c.x, c.y, R * 0.52); ctx.fill()
        ctx.globalAlpha = c.e; ctx.lineWidth = weight + 0.6; ctx.beginPath(); hex(c.x, c.y, R); ctx.stroke()
      }
      ctx.globalAlpha = 1
      if (seen && !calm && (live || over || idle)) raf = requestAnimationFrame(draw)
    }
    const wake = () => { if (!raf && seen && !calm) raf = requestAnimationFrame(draw) }
    const move = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; over = true; wake() }
    const leave = () => { over = false; mouse.x = mouse.y = -9999 }
    const ro = new ResizeObserver(() => { size_(); if (!raf) draw(performance.now()) })
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); else { cancelAnimationFrame(raf); raf = 0 } })
    const host = canvas.parentElement!
    ro.observe(canvas); io.observe(canvas)
    if (!calm) { host.addEventListener("pointermove", move); host.addEventListener("pointerleave", leave) }
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); host.removeEventListener("pointermove", move); host.removeEventListener("pointerleave", leave) }
  }, [size, color, glow, reach, weight, idle])
  return (
    <div className={className} style={{ position: "relative", overflow: "hidden", ...style }}>
      <canvas ref={ref} aria-hidden="true" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block" }} />
      {children !== undefined && <div style={{ position: "relative" }}>{children}</div>}
    </div>
  )
}
