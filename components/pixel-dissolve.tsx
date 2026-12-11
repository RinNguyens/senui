// Pixel Dissolve: one view turns into another pixel by pixel, in the ordered pattern of a Bayer dither, with a faint glow on the pixels that have just turned.
// From SenUI (https://senui.app/components/pixel-dissolve/). MIT.
import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react"

// Rank of a cell in the 8 by 8 Bayer matrix, 0 to 63: the bits of (x xor y, y), interleaved and reversed.
// Neighbouring ranks land far apart, so any share of the cells is spread evenly over the surface.
const bayer = (x: number, y: number) => {
  let v = 0
  for (let i = 0; i < 3; i++) v = (v << 2) | ((((x ^ y) >> i) & 1) << 1) | ((y >> i) & 1)
  return v
}
const ease = (t: number) => t * t * (3 - 2 * t)

export type PixelDissolveProps = {
  /** What shows first. */
  children: ReactNode
  /** What it dissolves into. */
  to: ReactNode
  /** Show `to`. Leave it out and hover or keyboard focus shows it. */
  show?: boolean
  /** Size of a pixel in px. */
  cell?: number
  /** 0 is a pure dither all over at once; 1 is a straight wipe. In between, a dither that travels. */
  sweep?: number
  /** Direction the dither travels in degrees, 0 is left to right, 90 top to bottom. */
  angle?: number
  /** Colour of the pixels that have just turned. "transparent" for none. */
  glow?: string
  /** Milliseconds for the whole change. */
  duration?: number
  /** Multiplies the pace: 2 is twice as fast. */
  speed?: number
  className?: string
  style?: CSSProperties
}

const FULL = "M0 0h1v1h-1z"

export function PixelDissolve({ children, to, show, cell = 10, sweep = 0.4, angle = 45, glow = "rgb(255 255 255 / .55)", duration = 900, speed = 1, className, style }: PixelDissolveProps) {
  const uid = useId().replace(/[^\w-]/g, "")
  const [hover, setHover] = useState(false)
  const on = show ?? hover
  const [settled, setSettled] = useState(on)
  const box = useRef<HTMLDivElement>(null)
  const top = useRef<SVGPathElement>(null)
  const edge = useRef<SVGPathElement>(null)
  const grid = useRef({ cols: 1, rows: 1, rank: new Int32Array(1), p: on ? 1 : 0, t: on ? 1 : 0, go: (_t: number) => {} })

  useLayoutEffect(() => {
    const el = box.current, g = grid.current
    if (!el) return
    // Draw the cells whose rank is below k, as one path of runs per row, and the glow band just under k.
    const draw = (p: number, moving: boolean) => {
      const n = g.cols * g.rows, k = Math.round(ease(p) * n), band = Math.max(1, n * 0.07)
      let a = "", b = ""
      for (let y = 0; y < g.rows; y++) {
        let ra = -1, rb = -1
        for (let x = 0; x <= g.cols; x++) {
          const r = x < g.cols ? g.rank[y * g.cols + x] : n
          const inA = r < k, inB = moving && r < k && r >= k - band
          if (inA && ra < 0) ra = x
          if (!inA && ra >= 0) { a += `M${ra} ${y}h${x - ra}v1h${ra - x}z`; ra = -1 }
          if (inB && rb < 0) rb = x
          if (!inB && rb >= 0) { b += `M${rb} ${y}h${x - rb}v1h${rb - x}z`; rb = -1 }
        }
      }
      const s = `scale(${1 / g.cols} ${1 / g.rows})`
      top.current?.setAttribute("d", a); top.current?.setAttribute("transform", s)
      edge.current?.setAttribute("d", b); edge.current?.setAttribute("transform", s)
    }
    const layout = () => {
      const w = el.offsetWidth, h = el.offsetHeight, cols = Math.max(1, Math.ceil(w / cell)), rows = Math.max(1, Math.ceil(h / cell))
      // Order every cell by its dither rank, mixed with how far along the sweep direction it lies.
      const t = (angle * Math.PI) / 180, cx = Math.cos(t), cy = Math.sin(t)
      const span = Math.abs(cx) * cols + Math.abs(cy) * rows || 1, lo = Math.min(0, cx * cols) + Math.min(0, cy * rows)
      const key = new Float64Array(cols * rows), idx = Array.from({ length: cols * rows }, (_, i) => i)
      for (let i = 0; i < key.length; i++) { const x = i % cols, y = (i / cols) | 0; key[i] = (1 - sweep) * ((bayer(x & 7, y & 7) + 0.5) / 64) + sweep * ((cx * (x + 0.5) + cy * (y + 0.5) - lo) / span) }
      idx.sort((p, q) => key[p] - key[q])
      const rank = new Int32Array(key.length)
      idx.forEach((c, r) => (rank[c] = r))
      Object.assign(g, { cols, rows, rank })
      draw(g.p, false)
    }
    let raf = 0, last = 0
    const frame = (now: number) => {
      const dt = now - (last || now)
      last = now
      const stepBy = (dt * speed) / Math.max(1, duration)
      g.p = g.t > g.p ? Math.min(g.t, g.p + stepBy) : Math.max(g.t, g.p - stepBy)
      const moving = g.p !== g.t
      draw(g.p, moving)
      if (moving) raf = requestAnimationFrame(frame)
      else { raf = 0; setSettled(g.t === 1) }
    }
    g.go = (t: number) => {
      g.t = t
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) { g.p = t; draw(t, false); setSettled(t === 1); return }
      if (!raf && g.p !== t) { last = 0; raf = requestAnimationFrame(frame) }
    }
    const ro = new ResizeObserver(layout)
    ro.observe(el)
    layout()
    // Picked up again after a prop change: carry on towards where it was going.
    g.go(g.t)
    return () => { cancelAnimationFrame(raf); ro.disconnect() }
  }, [cell, sweep, angle, duration, speed])

  useEffect(() => { grid.current.go(on ? 1 : 0) }, [on])

  const layer: CSSProperties = { gridArea: "1 / 1", minWidth: 0 }
  return (
    <div ref={box} className={className} style={{ display: "grid", position: "relative", ...style }}
      onPointerEnter={() => setHover(true)} onPointerLeave={() => setHover(false)}
      onFocus={() => setHover(true)} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setHover(false) }}>
      <div style={layer} aria-hidden={settled || undefined}>{children}</div>
      <div style={{ ...layer, clipPath: `url(#sen-pd-a${uid})` }} aria-hidden={!settled || undefined}>{to}</div>
      <div aria-hidden="true" style={{ ...layer, background: glow, clipPath: `url(#sen-pd-b${uid})`, pointerEvents: "none" }} />
      <svg aria-hidden="true" width="0" height="0" style={{ position: "absolute" }}>
        <clipPath id={`sen-pd-a${uid}`} clipPathUnits="objectBoundingBox"><path ref={top} d={on ? FULL : ""} /></clipPath>
        <clipPath id={`sen-pd-b${uid}`} clipPathUnits="objectBoundingBox"><path ref={edge} d="" /></clipPath>
      </svg>
    </div>
  )
}
