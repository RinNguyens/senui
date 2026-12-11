// Scroll Scrub: pins a canvas while you scroll and plays a sequence of frames, images or drawn ones, in step with the scroll.
// From SenUI (https://senui.app/components/scroll-scrub/). MIT.
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react"

const css = `
.sen-scrub { position: relative; height: calc(var(--sen-scrub-h, 100vh) * var(--sen-scrub-len)); }
.sen-scrub-pin { position: sticky; top: 0; height: var(--sen-scrub-h, 100vh); overflow: hidden; }
.sen-scrub-pin > canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
.sen-scrub-over { position: relative; height: 100%; }
@media (prefers-reduced-motion: reduce) {
  .sen-scrub { height: auto; }
  .sen-scrub-pin { position: relative; }
}
`

function scrollerOf(el: HTMLElement) {
  for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowY)) return p
  return null
}

export type ScrollScrubProps = {
  /** Image URLs, one per frame, in order. */
  frames?: string[]
  /** Or draw each moment yourself: gets the 2D context, progress from 0 to 1, and the size in CSS px. */
  draw?: (ctx: CanvasRenderingContext2D, progress: number, width: number, height: number) => void
  /** How long the section scrolls, in screen heights. 3 pins it for two screens of scrolling. */
  length?: number
  /** How softly the picture catches up with the scroll, from 0 (at once) to 0.95. */
  smooth?: number
  /** How an image fills the canvas. */
  fit?: "cover" | "contain"
  /** The moment shown under reduced motion, when the section stops pinning. */
  still?: number
  /** What a screen reader hears. Leave it out and the canvas is hidden from it. */
  label?: string
  /** Laid over the canvas. It can read --sen-scrub-p, from 0 to 1, to fade or move with the scroll. */
  children?: ReactNode
  className?: string
  style?: CSSProperties
}

export function ScrollScrub({ frames, draw, length = 3, smooth = 0.8, fit = "cover", still = 1, label, children, className, style }: ScrollScrubProps) {
  const ref = useRef<HTMLDivElement>(null)
  const cv = useRef<HTMLCanvasElement>(null)
  const painter = useRef(draw)
  const repaint = useRef<() => void>(undefined)
  // A new draw function shows at once, without waiting for the next scroll.
  useEffect(() => { painter.current = draw; repaint.current?.() }, [draw])
  const key = frames?.join("\n") ?? ""

  useEffect(() => {
    const root = ref.current, canvas = cv.current, ctx = canvas?.getContext("2d")
    if (!root || !canvas || !ctx) return
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches
    const sc = scrollerOf(root)
    const soft = Math.min(0.95, Math.max(0, smooth))
    let w = 0, h = 0, cur = -1, want = 0, raf = 0, last = 0
    const imgs = (key ? key.split("\n") : []).map((src) => {
      const im = new Image()
      im.decoding = "async"
      im.onload = () => paint(Math.max(0, cur))
      im.src = src
      return im
    })
    const ready = (im?: HTMLImageElement) => !!im && im.complete && im.naturalWidth > 0
    const paint = (p: number) => {
      root.style.setProperty("--sen-scrub-p", p.toFixed(4))
      if (!w || !h) return
      ctx.clearRect(0, 0, w, h)
      if (painter.current) { ctx.save(); painter.current(ctx, p, w, h); ctx.restore(); return }
      // The frame for this moment, or the nearest one that has loaded.
      const at = Math.round(p * (imgs.length - 1))
      for (let k = 0; k < imgs.length; k++) {
        const im = ready(imgs[at - k]) ? imgs[at - k] : ready(imgs[at + k]) ? imgs[at + k] : null
        if (!im) continue
        const s = (fit === "cover" ? Math.max : Math.min)(w / im.naturalWidth, h / im.naturalHeight)
        const dw = im.naturalWidth * s, dh = im.naturalHeight * s
        ctx.drawImage(im, (w - dw) / 2, (h - dh) / 2, dw, dh)
        return
      }
    }
    const goal = () => {
      if (calm) return Math.min(1, Math.max(0, still))
      const top = root.getBoundingClientRect().top - (sc ? sc.getBoundingClientRect().top + sc.clientTop : 0)
      const span = root.offsetHeight - (sc ? sc.clientHeight : innerHeight)
      return span > 0 ? Math.min(1, Math.max(0, -top / span)) : 0
    }
    const tick = (now: number) => {
      raf = 0
      const dt = last ? Math.min(64, now - last) : 16
      last = now
      cur = cur < 0 ? want : cur + (want - cur) * (1 - Math.pow(soft, dt / 16.7))
      if (Math.abs(want - cur) < 0.0008) cur = want
      paint(cur)
      if (cur !== want) raf = requestAnimationFrame(tick)
      else last = 0
    }
    const onScroll = () => { want = goal(); if (!raf) raf = requestAnimationFrame(tick) }
    const resize = () => {
      root.style.setProperty("--sen-scrub-h", `${sc ? sc.clientHeight : innerHeight}px`)
      const r = canvas.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1)
      w = r.width; h = r.height
      canvas.width = Math.round(w * d); canvas.height = Math.round(h * d)
      ctx.setTransform(d, 0, 0, d, 0, 0)
      want = goal()
      paint(cur < 0 ? (cur = want) : cur)
      if (cur !== want && !raf) raf = requestAnimationFrame(tick)
    }
    repaint.current = () => paint(Math.max(0, cur))
    const ro = new ResizeObserver(resize)
    ro.observe(canvas)
    if (sc) ro.observe(sc)
    const on = sc ?? window
    if (!calm) on.addEventListener("scroll", onScroll, { passive: true })
    addEventListener("resize", resize)
    resize()
    return () => {
      cancelAnimationFrame(raf); ro.disconnect()
      on.removeEventListener("scroll", onScroll); removeEventListener("resize", resize)
      for (const im of imgs) im.onload = null
      repaint.current = undefined
    }
  }, [key, smooth, fit, still])

  return (
    <div ref={ref} className={`sen-scrub${className ? " " + className : ""}`} style={{ "--sen-scrub-len": Math.max(1, length), ...style } as CSSProperties}>
      <style href="sen-scroll-scrub" precedence="default">{css}</style>
      <div className="sen-scrub-pin">
        <canvas ref={cv} {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })} />
        {children !== undefined && <div className="sen-scrub-over">{children}</div>}
      </div>
    </div>
  )
}
