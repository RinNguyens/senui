// Fireflies: a summer night on a Mekong canal, where fireflies crowd a bần tree over the water, drift over the grass and spark along the far bank; each blinks in its own time until, flash by flash, they fall into step, and the water gives their light back. The pointer scatters them and they start again.
// From SenUI (https://senui.app/components/fireflies/), first published in vnlogos Studio. MIT.
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react"

// A small seeded generator (mulberry32), so the night and the swarm start the same way every time.
function rng(seed: number) {
  let a = (seed * 2654435761) >>> 0
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}

// kind: 0 in the tree, 1 on the far bank, 2 over the water and grass, 3 so close it is out of focus.
type Fly = { kind: number; hx: number; hy: number; ax: number; ay: number; kx: number; ky: number; px: number; py: number; z: number; o: number; ph: number; rate: number; lit: number; ox: number; oy: number; near: boolean }

export type FirefliesProps = {
  /** How many fireflies. */
  count?: number
  /** Colour of the light. */
  color?: string
  /** How strongly one flash pulls the others towards it. 0 and they never agree; 1 takes about half a minute. */
  sync?: number
  /** Speed of flight and of blinking. */
  speed?: number
  /** Size of the lights. 1 is a few pixels. */
  size?: number
  /** A different seed grows a different tree and starts the swarm differently. */
  seed?: number
  /** Stops the motion at the current frame. */
  paused?: boolean
  /** Draw exactly this moment, in seconds, and do not animate. For stills and recordings. */
  time?: number
  /** Seconds in one cycle of the flight paths. A recording this long loops with no seam. */
  loop?: number
  /** Content shown in front of the night. */
  children?: ReactNode
  className?: string
  style?: CSSProperties
}

export function Fireflies({ count = 90, color = "#d8f56a", sync = 1, speed = 1, size = 1, seed = 5, paused = false, time, loop = 16, children, className, style }: FirefliesProps) {
  const ref = useRef<HTMLCanvasElement>(null)
  const now = { speed, paused, time, loop }
  const opts = useRef(now)
  const kick = useRef<(() => void) | undefined>(undefined)
  useEffect(() => { opts.current = now; kick.current?.() })
  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext("2d")
    if (!canvas || !ctx) return
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches
    // Two halos, painted once in the light's colour: a glow with a hot centre, and a hollow out-of-focus disc.
    const sprite = (stops: number[][]) => {
      const c = document.createElement("canvas"), x = c.getContext("2d")
      c.width = c.height = 64
      if (x) {
        x.fillStyle = color; x.fillRect(0, 0, 64, 64)
        const g = x.createRadialGradient(32, 32, 0, 32, 32, 32)
        for (const [at, a] of stops) g.addColorStop(at, `rgba(0,0,0,${a})`)
        x.globalCompositeOperation = "destination-in"; x.fillStyle = g; x.fillRect(0, 0, 64, 64)
      }
      return c
    }
    const glow = sprite([[0, 1], [0.14, 0.55], [0.45, 0.12], [1, 0]]), bokeh = sprite([[0, 0.3], [0.72, 0.42], [0.86, 0.5], [1, 0]])
    let w = 0, h = 0, by = 0, raf = 0, seen = true, last = 0, clock = 0, c0 = 0
    let flies: Fly[] = [], back: HTMLCanvasElement | null = null, crown = new Path2D(), blades: number[][] = [], reeds: number[][] = [], glints: number[][] = []
    let X = new Float32Array(0), Y = new Float32Array(0), B = new Float32Array(0)
    const mouse = { x: -1e4, y: -1e4 }

    const build = () => {
      const r = canvas.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1)
      w = r.width; h = r.height
      if (!w || !h) return
      canvas.width = Math.round(w * d); canvas.height = Math.round(h * d)
      ctx.setTransform(d, 0, 0, d, 0, 0)
      const rand = rng(seed)
      by = h * 0.6
      const cx = w * 0.79, cy = h * 0.29, rx = Math.min(w * 0.27, h * 0.66), ry = h * 0.2
      // The bần crown: a broad dome of leafy clumps that droops at the sides, with branchlets hanging towards the water.
      crown = new Path2D()
      const blob = (x: number, y: number, a: number, b: number, r = 0) => { crown.moveTo(x + a * Math.cos(r), y + a * Math.sin(r)); crown.ellipse(x, y, a, b, r, 0, 6.2832) }
      const hang: number[][] = []
      for (let i = 0; i < 56; i++) {
        const u = rand() * 2 - 1, v = rand(), s = ry * (0.12 + rand() * 0.22) * (1 - 0.3 * Math.abs(u))
        const x = cx + u * rx * 0.9, y = cy - ry * (0.75 - 0.55 * u * u) + v * ry * (1.15 - 0.3 * Math.abs(u))
        for (let j = 0; j < 7; j++) {
          const an = rand() * 6.2832, m = s * (0.45 + rand() * 0.4), ex = x + Math.cos(an) * s * 0.75, ey = y + Math.sin(an) * s * 0.55
          blob(ex, ey, m * 1.3, m, rand())
          // Single leaves stand proud of the clump, so its edge is ragged, not round.
          for (let k = 0; k < 3; k++) { const b = rand() * 6.2832; blob(ex + Math.cos(b) * m * 1.15, ey + Math.sin(b) * m * 0.95, m * 0.3, m * 0.13, b) }
        }
        if (v > 0.6 && rand() < 0.5) hang.push([x + (rand() - 0.5) * s, y + s * 0.6, (by - y) * (0.12 + rand() * 0.3)])
      }
      // Weeping branchlets: small narrow leaves along a thread, turned this way and that.
      for (const [x, y0, len] of hang) for (let k = 0; k < 1; k += 0.07) { const sd = k * 14 % 2 < 1 ? 1 : -1; blob(x + k * 5 + sd * 1.6, y0 + len * k, 2.4 * (1 - k * 0.4), 0.8, 1.57 + sd * 0.7) }

      // Everything above the waterline goes on its own sheet first, so the canal can mirror it.
      const sheet = () => { const c = document.createElement("canvas"); c.width = canvas.width; c.height = canvas.height; const x = c.getContext("2d")!; x.setTransform(d, 0, 0, d, 0, 0); return [c, x] as const }
      const [up, u] = sheet()
      const ridge = (y0: number, hg: number, col: string) => {
        // Tree crowns of every size standing shoulder to shoulder, with a ragged leafy edge.
        const tops = Array.from({ length: Math.ceil(w / (hg * 0.9)) + 2 }, (_, i) => [(i + rand() - 0.5) * hg * 0.9, hg * (0.35 + rand() * 0.65)])
        u.fillStyle = col; u.beginPath(); u.moveTo(0, by + 1)
        for (let x = 0; x <= w + 2; x += 2) {
          let y = hg * 0.25
          for (const [tx, r] of tops) { const dx = (x - tx) / r; if (dx * dx < 1) y = Math.max(y, r * Math.sqrt(1 - dx * dx)) }
          u.lineTo(x, y0 - y - Math.sin(x * 1.3 + y) * 0.8)
        }
        u.lineTo(w, by + 1); u.fill()
      }
      ridge(by - h * 0.03, h * 0.075, "#0c2226")
      // Coconut palms lean out of the far bank: a thin curved trunk and a burst of drooping fronds.
      u.strokeStyle = "#081a1c"; u.lineCap = "round"
      for (let i = 0; i < 4; i++) {
        const x0 = w * (0.06 + i * 0.16 + rand() * 0.08), ht = h * (0.13 + rand() * 0.08), lean = (rand() - 0.4) * ht * 0.5, tx = x0 + lean, ty = by - ht
        u.lineWidth = 1.6; u.beginPath(); u.moveTo(x0, by); u.quadraticCurveTo(x0 + lean * 0.1, by - ht * 0.6, tx, ty); u.stroke()
        u.lineWidth = 1.2
        for (let k = 0; k < 7; k++) { const an = -2.9 + k * 0.45 + rand() * 0.2, L = ht * (0.3 + rand() * 0.12); u.beginPath(); u.moveTo(tx, ty); u.quadraticCurveTo(tx + Math.cos(an) * L * 0.6, ty + Math.sin(an) * L * 0.6 - L * 0.15, tx + Math.cos(an) * L, ty + Math.sin(an) * L * 0.4 + L * 0.35); u.stroke() }
      }
      ridge(by, h * 0.045, "#06141a")
      // The trunk leans from the far bank and splits into branches under the crown.
      u.fillStyle = u.strokeStyle = "#030a0b"
      const tb = w * 0.88, tw = Math.max(4, w * 0.012)
      u.beginPath(); u.moveTo(tb - tw, by + 1); u.quadraticCurveTo(tb - tw * 1.5, by - (by - cy) * 0.5, cx + rx * 0.05, cy + ry * 0.4); u.lineTo(cx + rx * 0.2, cy + ry * 0.4); u.quadraticCurveTo(tb + tw * 0.4, by - (by - cy) * 0.45, tb + tw * 1.4, by + 1); u.fill()
      for (let i = 0; i < 6; i++) { u.lineWidth = 1 + rand() * 2.2; u.beginPath(); u.moveTo(cx + rx * 0.12, cy + ry * 0.5); u.quadraticCurveTo(cx + rx * (rand() - 0.5), cy + ry * 0.2, cx + rx * (rand() * 1.6 - 0.8), cy - ry * rand() * 0.3); u.stroke() }
      u.lineWidth = 0.7
      for (const [x, y0, len] of hang) { u.beginPath(); u.moveTo(x, y0 - 4); u.quadraticCurveTo(x + 2, y0 + len * 0.5, x + 5, y0 + len); u.stroke() }
      u.fill(crown)
      // Breathing roots stand up out of the mud around the foot of the tree.
      for (let i = 0; i < 24; i++) { const x = tb + (rand() - 0.5) * rx * 0.9, ht = 2 + rand() * 5; u.fillRect(x, by - ht + 1, 1, ht) }

      back = sheet()[0]
      const b = back.getContext("2d")!
      b.setTransform(d, 0, 0, d, 0, 0)
      let g = b.createLinearGradient(0, 0, 0, by)
      g.addColorStop(0, "#040a15"); g.addColorStop(0.5, "#0a1d27"); g.addColorStop(1, "#1a3a33")
      b.fillStyle = g; b.fillRect(0, 0, w, by)
      // The last light lies low over the bank on the far side from the tree.
      b.save(); b.translate(w * 0.3, by); b.scale(1, 0.32)
      g = b.createRadialGradient(0, 0, 0, 0, 0, w * 0.55); g.addColorStop(0, "rgb(96 150 112 / .26)"); g.addColorStop(1, "rgb(96 150 112 / 0)")
      b.fillStyle = g; b.fillRect(-w, -w, w * 2, w * 2); b.restore()
      for (let i = 0, n = (w * by) / 1500; i < n; i++) { const y = rand() ** 1.5 * by * 0.8, s = rand() < 0.1 ? 1.4 : 0.8; b.fillStyle = `rgb(220 235 240 / ${(0.12 + rand() * 0.5) * (1 - y / by)})`; b.fillRect(rand() * w, y, s, s) }
      g = b.createLinearGradient(0, by, 0, h)
      g.addColorStop(0, "#0d2326"); g.addColorStop(0.3, "#12302f"); g.addColorStop(1, "#071419")
      b.fillStyle = g; b.fillRect(0, by, w, h - by)
      // The canal mirrors the bank and the tree, broken into bands by the current.
      b.save(); b.beginPath(); b.rect(0, by, w, h); b.clip()
      b.globalAlpha = 0.55; b.translate(0, by * 2); b.scale(1, -1); b.drawImage(up, 0, 0, w, h); b.restore()
      b.fillStyle = "#12302f"
      for (let y = by + 2; y < h; y += 2 + rand() * 6) { b.globalAlpha = 0.15 + rand() * 0.3; b.fillRect(0, y, w, 0.6 + rand()) }
      b.globalAlpha = 1
      b.drawImage(up, 0, 0, w, h)
      g = b.createLinearGradient(0, by - h * 0.05, 0, by + h * 0.05)
      g.addColorStop(0, "rgb(110 160 140 / 0)"); g.addColorStop(0.5, "rgb(110 160 140 / .14)"); g.addColorStop(1, "rgb(110 160 140 / 0)")
      b.fillStyle = g; b.fillRect(0, by - h * 0.05, w, h * 0.1)

      glints = Array.from({ length: Math.round((w * (h - by)) / 2600) }, () => [rand(), by + 3 + rand() ** 1.4 * (h - by), 4 + rand() * 18, 1 + Math.floor(rand() * 2), rand() * 6.28])
      // Grass on the near bank: tall in the left corner, low across the middle, a clump on the right.
      blades = []
      for (let x = -4; x < w + 4; x += 2 + rand() * 3) {
        const l = Math.max(0, 1 - x / (w * 0.3)) ** 1.4, rr = Math.max(0, (x - w * 0.82) / (w * 0.18)) ** 1.6
        blades.push([x, h * (0.035 + 0.34 * l + 0.16 * rr) * (0.45 + rand() * 0.75), (rand() - 0.45) * (0.5 + l * 0.9), 0.8 + rand() * 1.4, rand() * 6.28])
      }
      // Reeds in flower rise out of the grass at both ends.
      reeds = Array.from({ length: 7 }, (_, i) => [i < 5 ? w * (0.01 + i * 0.045 + rand() * 0.03) : w * (0.93 + rand() * 0.06), h * (0.32 + rand() * 0.2), (i < 5 ? 1 : -1) * (0.1 + rand() * 0.25), rand() * 6.28])

      c0 = rand()
      const pull = Math.min(1, sync)
      flies = Array.from({ length: count }, (_, i) => {
        const k = (i + 0.5) / count, kind = k < 0.48 ? 0 : k < 0.66 ? 1 : k < 0.95 ? 2 : 3
        const an = rand() * 6.2832, q = Math.sqrt(rand()), own = rand(), sc = Math.min(1.6, Math.max(0.5, w / 700))
        const onHang = kind === 0 && rand() < 0.3 ? hang[Math.floor(rand() * hang.length)] : null
        const [hx, hy] = kind === 0 ? (onHang ? [onHang[0] + 4 * rand(), onHang[1] + onHang[2] * rand()] : [cx + Math.cos(an) * rx * q * 0.95, cy + ry * 0.15 + Math.sin(an) * ry * q * 0.95])
          : kind === 1 ? [rand() * w, by - 2 - rand() * h * 0.07]
          : kind === 2 ? [rand() * w, h * (0.4 + rand() * 0.5)] : [rand() * w, h * (0.5 + rand() * 0.55)]
        const amp = [6, 10, 70, 80][kind] * (kind > 1 ? sc : 1) * (0.5 + rand())
        const together = kind === 0 ? pull * 0.9 : pull * 0.55
        return {
          kind, hx, hy, ax: amp, ay: amp * (kind > 1 ? 0.35 : 0.5), kx: 1 + Math.floor(rand() * 2), ky: 1 + Math.floor(rand() * 2), px: rand() * 6.28, py: rand() * 6.28,
          z: [0.55 + rand() * 0.3, 0.25 + rand() * 0.12, 0.75 + rand() * 0.4, 1.9 + rand() * 0.9][kind],
          o: own + ((c0 + (rand() - 0.5) * 0.08 - own) * together), ph: rand(), rate: 0.5 * (0.96 + rand() * 0.08), lit: 9, ox: 0, oy: 0, near: false,
        }
      })
      X = new Float32Array(count); Y = new Float32Array(count); B = new Float32Array(count)
    }

    const step = (dt: number) => {
      clock += dt
      const tau = clock / Math.max(2, opts.current.loop)
      let fired = 0
      flies.forEach((f, i) => {
        place(f, i, tau, true)
        const dx = X[i] - mouse.x, dy = Y[i] - mouse.y, d2 = dx * dx + dy * dy
        if (d2 < 6400) {
          // Disturbed: it backs off and loses the beat.
          if (!f.near) { f.near = true; f.ph = (f.ph + 0.3 + f.px / 9) % 1 }
          const d = Math.sqrt(d2) || 1
          f.ox += (dx / d) * 60 * dt; f.oy += (dy / d) * 60 * dt
        } else f.near = false
        f.ox *= Math.exp(-dt * 0.4); f.oy *= Math.exp(-dt * 0.4)
        f.ph += dt * f.rate; f.lit += dt
        if (f.ph >= 1) { f.ph = 0; f.lit = 0; fired++ }
      })
      // Every flash nudges the others' clocks forward, more the closer they already are to flashing.
      // That alone is enough to bring a whole tree into step.
      if (fired && sync > 0) for (const f of flies) if (f.lit > 0) f.ph = Math.min(1, f.ph * (1 + 0.006 * sync * fired))
    }
    // Each path is a sum of waves that come round a whole number of times per loop, so a loop has no seam.
    const place = (f: Fly, i: number, tau: number, live: boolean) => {
      const a = tau * 6.2832
      X[i] = f.hx + f.ax * Math.sin(a * f.kx + f.px) + f.ax * 0.25 * Math.sin(a * (f.kx + 3) + f.py) + (live ? f.ox : 0)
      Y[i] = f.hy + f.ay * Math.sin(a * f.ky + f.py) + f.ay * 0.3 * Math.cos(a * (f.ky + 4) + f.px) + (live ? f.oy : 0)
    }

    const draw = () => {
      if (!back) return
      const o = opts.current, L = Math.max(2, o.loop), set = calm || o.time != null
      // Reduced motion rests on the moment just after the tree has flashed together.
      const R = Math.max(1, Math.round(L * 0.5)), t = o.time ?? (calm ? (((1.04 - c0) % 1) / R) * L : clock), tau = t / L, a = tau * 6.2832
      ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1
      ctx.drawImage(back, 0, 0, w, h)
      ctx.globalCompositeOperation = "lighter"
      for (const [gx, gy, gl, k, gp] of glints) {
        ctx.fillStyle = `rgb(150 205 190 / ${0.04 + 0.06 * Math.sin(a * 3 + gp) ** 2})`
        ctx.fillRect(((gx + tau * k * 0.2) % 1) * (w + 40) - 20, gy, gl, 1)
      }
      flies.forEach((f, i) => {
        // A set moment has no history, so each light keeps its own fixed place in the beat.
        const lit = set ? ((((tau * R + f.o) % 1) + 1) % 1) * (L / R) : f.lit
        place(f, i, tau, !set)
        // A quick rise, a slower fade, and a faint glow left between flashes.
        B[i] = Math.max(0.1, lit < 0.07 ? lit / 0.07 : Math.exp(-(lit - 0.07) / 0.32))
      })
      // Flashes in the tree light up the leaves around them.
      ctx.save(); ctx.clip(crown)
      flies.forEach((f, i) => { if (f.kind) return; const r = size * (24 + 40 * B[i]); ctx.globalAlpha = 0.45 * B[i]; ctx.drawImage(glow, X[i] - r, Y[i] - r, r * 2, r * 2) })
      ctx.restore()
      flies.forEach((f, i) => {
        if (f.kind === 3) return
        const x = X[i], y = Y[i], b = B[i], r = size * f.z * (7 + 19 * b)
        // The reflection: the same light below the waterline, stretched and wavering.
        const ry = by * 2 - y
        if (y < by && ry < h + r) {
          ctx.globalAlpha = 0.3 * b * (1 - (ry - by) / (h - by) * 0.6)
          ctx.drawImage(glow, x - r * 0.8 + Math.sin(a * 5 + ry * 0.2) * 2, ry - r * 1.8, r * 1.6, r * 3.6)
        }
        ctx.globalAlpha = 0.15 + 0.85 * b
        ctx.drawImage(glow, x - r, y - r, r * 2, r * 2)
        ctx.globalAlpha = b; ctx.fillStyle = "#fffbe6"
        ctx.beginPath(); ctx.arc(x, y, size * f.z * 1.3, 0, 6.2832); ctx.fill()
      })
      ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1
      ctx.fillStyle = ctx.strokeStyle = "#010605"
      const gp = new Path2D()
      for (const [x, hg, lean, wd, ph] of blades) {
        const s = lean * hg + Math.sin(a * 2 + ph) * hg * 0.06, tx = x + s
        // A long blade arches over and its tip droops, so it ends lower than it rises.
        const ty = h - hg * (1 - 0.35 * lean * lean)
        gp.moveTo(x - wd, h + 1); gp.quadraticCurveTo(x + s * 0.25, h - hg * 1.05, tx, ty); gp.quadraticCurveTo(x + s * 0.25 + wd * 0.6, h - hg, x + wd, h + 1)
      }
      ctx.fill(gp)
      ctx.lineCap = "round"
      for (const [x, hg, lean, ph] of reeds) {
        const sw = Math.sin(a * 2 + ph) * hg * 0.03, tx = x + lean * hg * 0.5 + sw, ty = h - hg
        ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(x, h + 2); ctx.quadraticCurveTo(x + lean * hg * 0.1, h - hg * 0.6, tx, ty); ctx.stroke()
        // The plume: fine hairs hanging from a nodding head.
        ctx.lineWidth = 0.6; ctx.beginPath()
        for (let k = 0; k < 1; k += 0.07) {
          const px = tx + Math.sign(lean) * k * hg * 0.1 + sw * k, py = ty + k * k * hg * 0.14, ll = hg * 0.06 * (1 - k * 0.5)
          for (const sd of [-0.7, 0.7]) { ctx.moveTo(px, py); ctx.lineTo(px + Math.sin(sd) * ll + Math.sign(lean) * ll * 0.4, py + Math.cos(sd) * ll) }
        }
        ctx.stroke()
      }
      // Out-of-focus fireflies right in front of the lens, over everything else.
      ctx.globalCompositeOperation = "lighter"
      flies.forEach((f, i) => { if (f.kind !== 3) return; const r = size * f.z * (9 + 7 * B[i]); ctx.globalAlpha = 0.02 + 0.45 * B[i] ** 1.5; ctx.drawImage(bokeh, X[i] - r, Y[i] - r, r * 2, r * 2) })
      ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1
    }

    const moving = () => !calm && !opts.current.paused && opts.current.time == null
    const frame = (ms: number) => {
      raf = 0
      if (moving()) step(last ? Math.min(0.05, (ms - last) / 1000) * opts.current.speed : 0)
      last = ms
      draw()
      if (seen && moving()) raf = requestAnimationFrame(frame)
      else last = 0
    }
    const go = () => { if (!raf) raf = requestAnimationFrame(frame) }
    // Not animating (a set time, paused, reduced motion): draw now, so a recorder can copy the frame at once.
    kick.current = () => { if (moving()) { if (seen) go() } else draw() }
    const move = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top }
    const leave = () => { mouse.x = mouse.y = -1e4 }
    const ro = new ResizeObserver(() => { build(); draw() })
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && moving()) go() })
    const host = canvas.parentElement!
    ro.observe(canvas); io.observe(canvas)
    host.addEventListener("pointermove", move); host.addEventListener("pointerleave", leave)
    build(); draw(); kick.current()
    return () => { kick.current = undefined; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); host.removeEventListener("pointermove", move); host.removeEventListener("pointerleave", leave) }
  }, [count, color, sync, size, seed])
  return (
    <div className={className} style={{ position: "relative", overflow: "hidden", background: "#06121a", ...style }}>
      <canvas ref={ref} aria-hidden="true" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block" }} />
      {children !== undefined && <div style={{ position: "relative" }}>{children}</div>}
    </div>
  )
}
