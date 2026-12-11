// Halftone Hover: an image printed as a halftone dot screen, which turns back into the photograph wherever the pointer passes and slowly prints over again behind it.
// From SenUI (https://senui.app/components/halftone-hover/). MIT.
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react"

export type HalftoneHoverProps = {
  /** The image. Another site's image needs CORS headers, or the dots cannot be read from it. */
  src: string
  /** What the image shows, for screen readers. */
  alt?: string
  /** Distance between dots in px. */
  cell?: number
  /** Angle of the dot grid in degrees. Printers use 45 for black. */
  angle?: number
  /** One ink, sized by how dark the image is; or dots in the image's own colours, sized by how bright. */
  ink?: "mono" | "color"
  /** Colour of the dots in mono. */
  color?: string
  /** Colour of the paper behind the dots. */
  paper?: string
  /** Radius around the pointer that shows the photograph, in px. */
  radius?: number
  /** How fast the dots print back. 2 is twice as fast. */
  speed?: number
  /** How the image fills the box. */
  fit?: "cover" | "contain"
  /** Content shown in front. */
  children?: ReactNode
  className?: string
  style?: CSSProperties
}

export function HalftoneHover({ src, alt = "", cell = 8, angle = 45, ink = "mono", color = "#16130f", paper, radius = 90, speed = 1, fit = "cover", children, className, style }: HalftoneHoverProps) {
  const ref = useRef<HTMLCanvasElement>(null)
  const bg = paper ?? (ink === "color" ? "#0c0b0a" : "#f3eee3")

  useEffect(() => {
    const canvas = ref.current, ctx = canvas?.getContext("2d"), host = canvas?.parentElement
    if (!canvas || !ctx || !host || !src) return
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches
    const make = () => document.createElement("canvas")
    const half = make(), photo = make(), mask = make(), tmp = make()
    const hc = half.getContext("2d")!, pc = photo.getContext("2d")!, mc = mask.getContext("2d")!, tc = tmp.getContext("2d")!
    let W = 0, H = 0, d = 1, raf = 0, last = 0, tail = 0, ready = false, seen = true
    const at = { x: 0, y: 0, px: NaN, py: NaN, in: false }
    const img = new Image()
    if (!src.startsWith("data:")) img.crossOrigin = "anonymous"

    // Print the halftone once per size: sample the photo on a turned grid, one dot per cell.
    const build = () => {
      for (const [c, x] of [[canvas, ctx], [half, hc], [photo, pc], [mask, mc], [tmp, tc]] as const) {
        c.width = Math.round(W * d); c.height = Math.round(H * d); x.setTransform(d, 0, 0, d, 0, 0)
      }
      if (!img.naturalWidth || !half.width || !half.height) { ready = false; return } // no picture or no size yet
      const k = fit === "cover" ? Math.max(W / img.naturalWidth, H / img.naturalHeight) : Math.min(W / img.naturalWidth, H / img.naturalHeight)
      const iw = img.naturalWidth * k, ih = img.naturalHeight * k
      pc.fillStyle = bg; pc.fillRect(0, 0, W, H)
      pc.drawImage(img, (W - iw) / 2, (H - ih) / 2, iw, ih)
      const step = Math.max(1, cell / 3), sw = Math.ceil(W / step), sh = Math.ceil(H / step)
      const s = make(); s.width = sw; s.height = sh
      const sc = s.getContext("2d", { willReadFrequently: true })!
      sc.drawImage(photo, 0, 0, sw, sh)
      let px: Uint8ClampedArray
      try { px = sc.getImageData(0, 0, sw, sh).data } catch { hc.drawImage(photo, 0, 0, W, H); ready = true; return }
      hc.fillStyle = bg; hc.fillRect(0, 0, W, H)
      const a = (angle * Math.PI) / 180, cos = Math.cos(a), sin = Math.sin(a), R = Math.hypot(W, H) / 2 + cell
      hc.fillStyle = color; hc.beginPath()
      for (let u = -R; u <= R; u += cell) for (let v = -R; v <= R; v += cell) {
        const x = W / 2 + u * cos - v * sin, y = H / 2 + u * sin + v * cos
        if (x < -cell || y < -cell || x > W + cell || y > H + cell) continue
        const i = (Math.min(sh - 1, Math.max(0, Math.floor(y / step))) * sw + Math.min(sw - 1, Math.max(0, Math.floor(x / step)))) * 4
        const lum = (0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]) / 255
        // Dot area follows the tone, so the radius follows its square root.
        const r = cell * 0.56 * Math.sqrt(ink === "color" ? lum : 1 - lum)
        if (r < 0.35) continue
        if (ink === "color") { hc.fillStyle = `rgb(${px[i]},${px[i + 1]},${px[i + 2]})`; hc.beginPath(); hc.arc(x, y, r, 0, 6.3); hc.fill() }
        else { hc.moveTo(x + r, y); hc.arc(x, y, r, 0, 6.3) }
      }
      if (ink !== "color") hc.fill()
      ready = true
    }
    const paint = () => {
      ctx.clearRect(0, 0, W, H)
      ctx.drawImage(half, 0, 0, W, H)
      tc.globalCompositeOperation = "copy"; tc.drawImage(photo, 0, 0, W, H)
      tc.globalCompositeOperation = "destination-in"; tc.drawImage(mask, 0, 0, W, H)
      ctx.drawImage(tmp, 0, 0, W, H)
    }
    // The mask says where the photograph shows. It fades every frame, so the dots print back.
    const frame = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016
      last = now
      mc.globalCompositeOperation = "destination-out"
      mc.fillStyle = `rgba(0,0,0,${calm ? 1 : 1 - Math.pow(1 - 0.045 * speed, dt * 60)})`
      mc.fillRect(0, 0, W, H)
      if (at.in) {
        mc.globalCompositeOperation = "source-over"
        // Fill in between pointer events, so a fast stroke leaves no gaps.
        const fx = Number.isNaN(at.px) ? at.x : at.px, fy = Number.isNaN(at.py) ? at.y : at.py
        const n = Math.max(1, Math.ceil(Math.hypot(at.x - fx, at.y - fy) / (radius / 4)))
        for (let j = 1; j <= n; j++) {
          const x = fx + ((at.x - fx) * j) / n, y = fy + ((at.y - fy) * j) / n
          const g = mc.createRadialGradient(x, y, 0, x, y, radius)
          g.addColorStop(0, "rgba(0,0,0,.9)"); g.addColorStop(0.55, "rgba(0,0,0,.5)"); g.addColorStop(1, "rgba(0,0,0,0)")
          mc.fillStyle = g; mc.fillRect(x - radius, y - radius, radius * 2, radius * 2)
        }
        at.px = at.x; at.py = at.y
        tail = 0
      } else tail++
      // Long after the pointer left, clear what rounding keeps from fading to zero, and rest.
      if (tail > 240 / speed) mc.clearRect(0, 0, W, H)
      paint()
      raf = seen && tail <= 240 / speed ? requestAnimationFrame(frame) : 0
    }
    const wake = () => { if (!raf && ready && seen) { last = 0; raf = requestAnimationFrame(frame) } }
    const move = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(); at.x = e.clientX - r.left; at.y = e.clientY - r.top; at.in = true; wake() }
    const leave = () => { at.in = false; at.px = at.py = NaN }
    const resize = () => {
      const r = canvas.getBoundingClientRect()
      W = r.width; H = r.height; d = Math.min(2, devicePixelRatio || 1)
      build()
      if (ready) paint()
    }
    const ro = new ResizeObserver(resize)
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (!seen) { cancelAnimationFrame(raf); raf = 0 } else if (at.in) wake() })
    img.onload = resize
    img.src = src
    ro.observe(canvas); io.observe(canvas)
    host.addEventListener("pointermove", move); host.addEventListener("pointerleave", leave)
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); img.onload = null; host.removeEventListener("pointermove", move); host.removeEventListener("pointerleave", leave) }
  }, [src, cell, angle, ink, color, bg, radius, speed, fit])

  return (
    <div className={className} style={{ position: "relative", overflow: "hidden", background: bg, ...style }}>
      <canvas ref={ref} role={alt ? "img" : undefined} aria-label={alt || undefined} aria-hidden={alt ? undefined : true} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block" }} />
      {children !== undefined && <div style={{ position: "relative" }}>{children}</div>}
    </div>
  )
}
