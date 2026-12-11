// Waveform: audio drawn as bars or a line, either live from analyser levels or as a recording's peaks with its playback progress, which you can seek by pointer or keys.
// From SenUI (https://senui.app/components/waveform/). MIT.
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react"

type Levels = ArrayLike<number>

export type WaveformProps = {
  /** A recording's loudness, 0 to 1, as many values as you like. Drawn still, with progress. */
  peaks?: number[]
  /** Live levels, such as an AnalyserNode's frequency data (0 to 1, or 0 to 255 bytes). A function is read every frame. */
  levels?: Levels | (() => Levels)
  /** How much has played, 0 to 1. Leave it out to let the waveform keep its own. */
  progress?: number
  /** Called with 0 to 1 when the reader clicks, drags or uses the keys. */
  onSeek?: (progress: number) => void
  /** Length in seconds: arrow keys then move 5 seconds and the time is read out. */
  duration?: number
  /** Separate bars, or one smooth shape. */
  variant?: "bars" | "line"
  /** Width of a bar in px. */
  bar?: number
  /** Space between bars in px. */
  gap?: number
  /** Colour of what has played, and of live levels. */
  color?: string
  /** Colour of what has not played yet. Defaults to the colour, faded. */
  track?: string
  /** What a screen reader calls the seek bar. */
  label?: string
  className?: string
  style?: CSSProperties
}

const clock = (s: number) => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0")

export function Waveform({ peaks, levels, progress, onSeek, duration, variant = "bars", bar = 3, gap = 2, color = "currentColor", track, label = "Seek", className, style }: WaveformProps) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [own, setOwn] = useState(0)
  const p = Math.max(0, Math.min(1, progress ?? own))
  const live = !!levels
  const st = useRef({ p, hover: -1, levels, peaks })
  st.current.p = p; st.current.levels = levels; st.current.peaks = peaks
  // Redraw when the peaks change, not whenever a new array with the same values is passed.
  const same = peaks ? peaks.length + ":" + peaks.reduce((a, b) => a + b, 0).toFixed(4) : ""
  const redraw = useRef<() => void>(undefined)

  useEffect(() => {
    const canvas = ref.current, ctx = canvas?.getContext("2d")
    if (!canvas || !ctx) return
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches
    const ink = color === "currentColor" ? getComputedStyle(canvas).color : color
    let W = 0, H = 0, n = 1, raf = 0, seen = true, born = 0, growing = !calm && !live
    let cur = new Float32Array(1)
    const resize = () => {
      const r = canvas.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1)
      W = r.width; H = r.height
      canvas.width = Math.round(W * d); canvas.height = Math.round(H * d)
      ctx.setTransform(d, 0, 0, d, 0, 0)
      n = Math.max(2, Math.floor((W + gap) / (bar + gap)))
      if (cur.length !== n) cur = new Float32Array(n)
      if (!live) {
        // Each bar takes the loudest peak in its slice.
        const src = st.current.peaks ?? [], len = src.length
        for (let i = 0; i < n; i++) {
          let m = 0
          for (let j = Math.floor((i * len) / n); j < Math.max(Math.floor((i * len) / n) + 1, Math.floor(((i + 1) * len) / n)); j++) m = Math.max(m, src[j] ?? 0)
          cur[i] = Math.min(1, m)
        }
      }
    }
    const shape = (grow: (i: number) => number) => {
      ctx.beginPath()
      if (variant === "line") {
        const step = W / (n - 1), y = (i: number) => (H / 2) * (1 - Math.max(0.02, cur[i] * grow(i)))
        ctx.moveTo(0, y(0))
        for (let i = 1; i < n; i++) ctx.quadraticCurveTo((i - 0.5) * step, y(i - 1), i * step, y(i))
        for (let i = n - 1; i >= 0; i--) ctx.lineTo(i * step, H - y(i))
        ctx.closePath()
        return
      }
      for (let i = 0; i < n; i++) {
        const h = Math.max(bar, cur[i] * grow(i) * H), x = i * (bar + gap)
        if (ctx.roundRect) ctx.roundRect(x, (H - h) / 2, bar, h, bar / 2); else ctx.rect(x, (H - h) / 2, bar, h)
      }
    }
    const draw = (grow: (i: number) => number = () => 1) => {
      ctx.clearRect(0, 0, W, H)
      const { p, hover } = st.current
      ctx.globalAlpha = live || track ? 1 : 0.28
      ctx.fillStyle = live ? ink : track ?? ink
      shape(grow); ctx.fill()
      if (live) return
      ctx.globalAlpha = 1; ctx.fillStyle = ink
      // What has played, and, while hovering, a lighter preview up to the pointer.
      for (const [from, to, a] of [[0, p * W, 1], [p * W, hover, 0.45]]) {
        if (to <= from) continue
        ctx.save(); ctx.beginPath(); ctx.rect(from, 0, to - from, H); ctx.clip()
        ctx.globalAlpha = a; shape(grow); ctx.fill(); ctx.restore()
      }
    }
    const frame = () => {
      const l = st.current.levels, src = typeof l === "function" ? l() : l
      const len = src?.length ?? 0, c = (n - 1) / 2
      // Low frequencies in the middle, higher ones to both sides: speech then looks like a voice.
      for (let i = 0; i < n; i++) {
        const raw = len ? src![Math.floor((Math.abs(i - c) / c) * (len - 1) * 0.7)] : 0, v = Math.min(1, raw > 1 ? raw / 255 : raw)
        cur[i] += (v - cur[i]) * (v > cur[i] ? 0.5 : 0.12)
      }
      draw()
      if (seen) raf = requestAnimationFrame(frame)
    }
    // The bars rise from the middle, left to right, when the recording first appears.
    const intro = (now: number) => {
      born ||= now
      const e = now - born
      draw((i) => { const k = Math.max(0, Math.min(1, (e - i * 6) / 420)); return 1 - (1 - k) ** 3 })
      if (e < n * 6 + 420) raf = requestAnimationFrame(intro)
      else growing = false
    }
    redraw.current = () => { if (!live && !growing) draw() }
    const ro = new ResizeObserver(() => { resize(); redraw.current?.() })
    // Live levels run only on screen; a recording grows in the first time it is seen.
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting
      if (live) { cancelAnimationFrame(raf); if (seen) raf = requestAnimationFrame(frame) }
      else if (seen && growing && !born && !raf) raf = requestAnimationFrame(intro)
    })
    ro.observe(canvas); io.observe(canvas)
    resize()
    if (calm && !live) draw()
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); redraw.current = undefined }
  }, [same, live, variant, bar, gap, color, track])

  useEffect(() => { redraw.current?.() }, [p])

  const seek = (x: number) => { const v = Math.max(0, Math.min(1, x)); if (progress === undefined) setOwn(v); onSeek?.(v) }
  const at = (e: PointerEvent<HTMLDivElement>) => { const r = e.currentTarget.getBoundingClientRect(); return (e.clientX - r.left) / r.width }
  const key = (e: KeyboardEvent) => {
    const step = duration ? 5 / duration : 0.05
    const to = ({ ArrowRight: p + step, ArrowUp: p + step, ArrowLeft: p - step, ArrowDown: p - step, PageUp: p + 0.1, PageDown: p - 0.1, Home: 0, End: 1 } as Record<string, number>)[e.key]
    if (to !== undefined) { e.preventDefault(); seek(to) }
  }
  const hover = (x: number) => { st.current.hover = x; redraw.current?.() }

  const canvas = <canvas ref={ref} aria-hidden="true" style={{ width: "100%", height: "100%", display: "block" }} />
  const box: CSSProperties = { position: "relative", height: 64, touchAction: "none", outlineOffset: 3, borderRadius: 4, ...style }
  if (live) return <div className={className} style={box} role="img" aria-label="Live audio level">{canvas}</div>
  return (
    <div className={className} style={{ cursor: "pointer", ...box }} role="slider" tabIndex={0} aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(p * 100)}
      aria-valuetext={duration ? `${clock(p * duration)} of ${clock(duration)}` : Math.round(p * 100) + "%"} onKeyDown={key}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); seek(at(e)) }}
      onPointerMove={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) seek(at(e)); else if (e.pointerType === "mouse") hover(at(e) * e.currentTarget.clientWidth) }}
      onPointerLeave={() => hover(-1)}>
      {canvas}
    </div>
  )
}
