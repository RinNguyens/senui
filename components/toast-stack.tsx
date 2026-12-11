// Toast Stack: notifications that pile up with depth, fan out when you point at them, leave on their own after a while and can be swiped away.
// From SenUI (https://senui.app/components/toast-stack/). MIT.
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react"

const css = `
.sen-tst { --sen-tst-bg: #fff; --sen-tst-fg: #18181b; --sen-tst-line: rgb(0 0 0 / .08); --sen-tst-in: 100%; --sen-tst-ease: cubic-bezier(.2, .8, .2, 1); position: fixed; z-index: 100; width: min(var(--sen-tst-w), calc(100% - 32px)); font: 14px/1.4 ui-sans-serif, system-ui, sans-serif; }
.sen-tst[data-theme="dark"] { --sen-tst-bg: #1d1d21; --sen-tst-fg: #f4f4f5; --sen-tst-line: rgb(255 255 255 / .1); }
.sen-tst[data-inline] { position: absolute; }
.sen-tst[data-pos^="bottom"] { bottom: 16px; } .sen-tst[data-pos^="top"] { top: 16px; --sen-tst-in: -100%; }
.sen-tst[data-pos$="right"] { right: 16px; } .sen-tst[data-pos$="left"] { left: 16px; } .sen-tst[data-pos$="center"] { left: 50%; translate: -50% 0; }
.sen-tst-list { position: relative; margin: 0; padding: 0; list-style: none; transition: height .4s var(--sen-tst-ease); }
.sen-tst-toast { position: absolute; left: 0; right: 0; bottom: 0; box-sizing: border-box; overflow: hidden; border-radius: 14px; color: var(--sen-tst-fg); background: var(--sen-tst-bg); border: 1px solid var(--sen-tst-line); box-shadow: 0 8px 24px -10px rgb(0 0 0 / .28); transform-origin: 50% 100%; touch-action: pan-y; user-select: none;
  transform: translate3d(var(--sen-tst-dx, 0px), var(--sen-tst-y), 0) scale(var(--sen-tst-s));
  transition: transform .45s var(--sen-tst-ease), height .45s var(--sen-tst-ease), opacity .35s, translate .35s var(--sen-tst-ease), scale .35s; }
.sen-tst[data-pos^="top"] .sen-tst-toast { bottom: auto; top: 0; transform-origin: 50% 0; }
@starting-style { .sen-tst-toast { opacity: 0; translate: 0 var(--sen-tst-in); } }
.sen-tst-toast[data-drag] { transition: none; cursor: grabbing; }
.sen-tst-toast[data-gone], .sen-tst-toast[data-out] { opacity: 0; pointer-events: none; }
.sen-tst-toast[data-out="1"] { translate: 110% 0; } .sen-tst-toast[data-out="-1"] { translate: -110% 0; } .sen-tst-toast[data-out="0"] { scale: .92; }
.sen-tst-body { display: grid; grid-template-columns: auto minmax(0, 1fr) auto auto; align-items: start; gap: 12px; padding: 13px 12px 13px 14px; transition: opacity .3s; }
.sen-tst-toast[data-back] .sen-tst-body { opacity: 0; }
.sen-tst-text { display: grid; gap: 2px; padding-top: 1px; }
.sen-tst-title { font-weight: 600; }
.sen-tst-desc { opacity: .68; font-size: 13px; }
.sen-tst-btn { border: 0; font: inherit; cursor: pointer; color: inherit; }
.sen-tst-btn:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }
.sen-tst-act { padding: 4px 10px; border-radius: 8px; font-size: 13px; font-weight: 600; color: var(--sen-tst-bg); background: var(--sen-tst-fg); }
.sen-tst-x { display: grid; place-items: center; width: 22px; height: 22px; padding: 0; border-radius: 6px; background: none; opacity: .45; }
.sen-tst-x:hover, .sen-tst-x:focus-visible { opacity: 1; background: color-mix(in srgb, currentColor 8%, transparent); }
@media (prefers-reduced-motion: reduce) {
  .sen-tst-toast, .sen-tst-list { transition: opacity .2s; }
  .sen-tst-toast[data-out] { translate: none; scale: none; }
  @starting-style { .sen-tst-toast { translate: none; } }
}
`

export type Toast = {
  title: ReactNode
  description?: ReactNode
  /** Adds a small coloured icon. */
  tone?: "neutral" | "success" | "error" | "info"
  /** One button, such as Undo. Pressing it also closes the toast. */
  action?: { label: string; onClick: () => void }
  /** Milliseconds before it leaves. 0 keeps it until dismissed. Defaults to the stack's duration. */
  duration?: number
}
export type LiveToast = Toast & { id: number; out?: number }
export type Toaster = {
  toasts: LiveToast[]
  /** Show a toast; returns its id. */
  push: (t: Toast) => number
  /** Close one toast. way: -1 or 1 flies it off to that side. */
  dismiss: (id: number, way?: number) => void
  clear: () => void
}

/** The list of toasts and the calls that change it. Pass the result to <ToastStack toaster={...} />. */
export function useToasts(): Toaster {
  const [toasts, set] = useState<LiveToast[]>([])
  const n = useRef(0)
  const dismiss = useCallback((id: number, way = 0) => {
    set((l) => l.map((t) => (t.id === id && t.out === undefined ? { ...t, out: way } : t)))
    setTimeout(() => set((l) => l.filter((t) => t.id !== id)), 400)
  }, [])
  const push = useCallback((t: Toast) => {
    const id = ++n.current
    set((l) => [{ ...t, id }, ...l].slice(0, 24))
    return id
  }, [])
  const clear = useCallback(() => {
    set((l) => l.map((t) => ({ ...t, out: t.out ?? 0 })))
    setTimeout(() => set((l) => l.filter((t) => t.out === undefined)), 400)
  }, [])
  return useMemo(() => ({ toasts, push, dismiss, clear }), [toasts, push, dismiss, clear])
}

const ICONS = { success: ["#16a34a", "M5.4 9.4l2.3 2.3 4.9-5.2"], error: ["#dc2626", "M6.4 6.4l5.2 5.2m0-5.2l-5.2 5.2"], info: ["#2563eb", "M9 8.4v4.2M9 5.6v.1"] }
const GAP = 10, PEEK = 14

export type ToastStackProps = {
  /** What useToasts() returned. */
  toaster: Toaster
  /** Corner or edge of the window (or of the parent, when not fixed). */
  position?: "bottom-right" | "bottom-left" | "bottom-center" | "top-right" | "top-left" | "top-center"
  /** Most toasts shown at once; older ones wait behind. */
  visible?: number
  /** Milliseconds a toast stays, unless it sets its own. Pointing at the stack pauses the clock. */
  duration?: number
  /** Keep the stack fanned out instead of piled up. */
  expand?: boolean
  /** Pin to the window. Turn off to place it in a positioned parent. */
  fixed?: boolean
  /** Toast colours. */
  theme?: "light" | "dark"
  /** Width of a toast, in px. */
  width?: number
  /** What a screen reader calls the region. */
  label?: string
  /** Name of the close button. */
  dismissLabel?: string
  className?: string
  style?: CSSProperties
}

export function ToastStack({ toaster, position = "bottom-right", visible = 3, duration = 4000, expand = false, fixed = true, theme = "light", width = 356, label = "Notifications", dismissLabel = "Dismiss", className, style }: ToastStackProps) {
  const { toasts, dismiss } = toaster
  const [point, setPoint] = useState(false)
  const [focus, setFocus] = useState(false)
  const [away, setAway] = useState(false)
  const [hs, setHs] = useState<Record<number, number>>({})
  const measure = useCallback((id: number, h: number) => setHs((m) => (m[id] === h ? m : { ...m, [id]: h })), [])
  const live = toasts.filter((t) => t.out === undefined)

  useEffect(() => {
    const on = () => setAway(document.hidden)
    document.addEventListener("visibilitychange", on)
    return () => document.removeEventListener("visibilitychange", on)
  }, [])
  useEffect(() => { if (!live.length) setPoint(false) }, [live.length])

  const open = expand || point || focus
  const sign = position.startsWith("top") ? 1 : -1
  const front = live[0] ? hs[live[0].id] ?? 64 : 64
  // Each toast's depth counts only the ones still staying; a leaving toast fades where it stood.
  let depth = 0, y = 0
  const laid = toasts.map((t) => {
    const at = { t, depth, y, h: hs[t.id] }
    if (t.out === undefined) { if (depth < visible) y += (hs[t.id] ?? 64) + GAP; depth++ }
    return at
  })
  const count = Math.min(live.length, visible)
  const height = !count ? 0 : open ? y - GAP : front + PEEK * (count - 1)

  return (
    <section aria-label={label} className={`sen-tst${className ? " " + className : ""}`} data-pos={position} data-theme={theme} data-inline={!fixed || undefined} style={{ "--sen-tst-w": `${width}px`, ...style } as CSSProperties}>
      <style href="sen-toast-stack" precedence="default">{css}</style>
      <ol className="sen-tst-list" aria-live="polite" style={{ height }}
        onPointerEnter={() => setPoint(true)} onPointerLeave={() => setPoint(false)}
        onFocus={() => setFocus(true)} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setFocus(false) }}>
        {laid.map(({ t, depth: d, y: at, h }) => (
          <Item key={t.id} t={t} y={sign * (open ? at : d * PEEK)} s={open ? 1 : 1 - Math.min(d, visible) * 0.05} back={!open && d > 0} h={!open && d > 0 ? front : h}
            gone={d >= visible} z={visible - d} hold={point || focus || away || d >= visible} dur={t.duration ?? duration} dismiss={dismiss} measure={measure} x={dismissLabel} />
        ))}
      </ol>
    </section>
  )
}

type ItemProps = { t: LiveToast; y: number; s: number; back: boolean; h?: number; gone: boolean; z: number; hold: boolean; dur: number; dismiss: Toaster["dismiss"]; measure: (id: number, h: number) => void; x: string }

function Item({ t, y, s, back, h, gone, z, hold, dur, dismiss, measure, x }: ItemProps) {
  const body = useRef<HTMLDivElement>(null)
  const left = useRef(dur)
  const drag = useRef<{ x: number; t: number } | null>(null)

  useEffect(() => {
    const b = body.current
    if (!b) return
    const ro = new ResizeObserver(() => measure(t.id, b.offsetHeight + 2))
    ro.observe(b)
    return () => ro.disconnect()
  }, [t.id, measure])

  // The clock only runs while the toast is in view, nobody is pointing at the stack and the tab is in front.
  useEffect(() => {
    if (hold || t.out !== undefined || !(dur > 0)) return
    const start = Date.now(), id = setTimeout(() => dismiss(t.id), Math.max(0, left.current))
    return () => { clearTimeout(id); left.current -= Date.now() - start }
  }, [hold, t.out, t.id, dur, dismiss])

  const down = (e: PointerEvent<HTMLLIElement>) => {
    if (e.button > 0 || (e.target as HTMLElement).closest("button")) return
    drag.current = { x: e.clientX, t: performance.now() }
    e.currentTarget.setPointerCapture(e.pointerId)
    e.currentTarget.toggleAttribute("data-drag", true)
  }
  const move = (e: PointerEvent<HTMLLIElement>) => {
    if (!drag.current) return
    const dx = e.clientX - drag.current.x
    e.currentTarget.style.setProperty("--sen-tst-dx", `${dx}px`)
    e.currentTarget.style.opacity = String(Math.max(0.2, 1 - Math.abs(dx) / 240))
  }
  const up = (e: PointerEvent<HTMLLIElement>) => {
    const d = drag.current
    if (!d) return
    drag.current = null
    const el = e.currentTarget, dx = e.clientX - d.x, fast = Math.abs(dx) / (performance.now() - d.t) > 0.45
    el.removeAttribute("data-drag")
    el.style.opacity = ""
    // Far enough, or flicked: it flies off that way. Otherwise it springs back.
    if (Math.abs(dx) > 90 || (fast && Math.abs(dx) > 16)) dismiss(t.id, Math.sign(dx))
    else el.style.setProperty("--sen-tst-dx", "0px")
  }

  const icon = t.tone && t.tone !== "neutral" ? ICONS[t.tone] : null
  return (
    <li className="sen-tst-toast" data-back={back || undefined} data-gone={gone || undefined} data-out={t.out} aria-hidden={gone || undefined} inert={gone || undefined}
      style={{ "--sen-tst-y": `${y}px`, "--sen-tst-s": s, height: h, zIndex: z } as CSSProperties}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={(e) => { if (e.key === "Escape") dismiss(t.id) }}>
      <div ref={body} className="sen-tst-body">
        {icon ? <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="9" fill={icon[0]} /><path d={icon[1]} fill="none" stroke="#fff" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" /></svg> : <span />}
        <div className="sen-tst-text">
          <div className="sen-tst-title">{t.title}</div>
          {t.description && <div className="sen-tst-desc">{t.description}</div>}
        </div>
        {t.action ? <button type="button" className="sen-tst-btn sen-tst-act" onClick={() => { t.action!.onClick(); dismiss(t.id) }}>{t.action.label}</button> : <span />}
        <button type="button" className="sen-tst-btn sen-tst-x" aria-label={x} onClick={() => dismiss(t.id)}>
          <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 2.5l7 7m0-7l-7 7" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" /></svg>
        </button>
      </div>
    </li>
  )
}
