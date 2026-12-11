// Notification Stack: new notifications drop in at the top and push the older ones into a tidy pile behind, the unread count rolls like an odometer, and the pile fans out now and then, or while you hover or focus it.
// From SenUI (https://senui.app/components/notify-stack/). MIT.
import { useEffect, useRef, useState, type CSSProperties } from "react"
import { AnimatePresence, motion, useInView, useReducedMotion, type Transition } from "motion/react"

const css = `
.sen-nst{position:relative;box-sizing:border-box;padding:14px;border:1px solid color-mix(in oklab,currentColor 9%,transparent);border-radius:20px;background:var(--sen-nst-bg,Canvas);font-size:13px;line-height:1.3;text-align:left;outline:none;box-shadow:0 18px 40px -28px rgba(0,0,0,.35)}
.sen-nst:focus-visible{outline:2px solid var(--sen-nst-a);outline-offset:3px}
.sen-nst *{box-sizing:border-box}
.sen-nst-head{display:flex;align-items:center;gap:8px;margin:0 2px 12px;font-size:13.5px;font-weight:650}
.sen-nst-badge{display:inline-flex;align-items:center;height:20px;padding:0 7px;border-radius:999px;background:var(--sen-nst-a);color:#fff;font-size:11.5px;font-weight:700;font-variant-numeric:tabular-nums}
.sen-nst-dg{display:inline-block;height:1em;overflow:hidden;line-height:1}
.sen-nst-dg>span{display:flex;flex-direction:column}
.sen-nst-deck{position:relative}
.sen-nst-card{position:absolute;top:0;left:0;right:0;display:flex;align-items:center;gap:10px;height:58px;padding:0 12px;border:1px solid color-mix(in oklab,currentColor 9%,transparent);border-radius:14px;background:var(--sen-nst-bg,Canvas);box-shadow:0 10px 22px -14px rgba(0,0,0,.32)}
.sen-nst-av{flex:none;display:grid;place-items:center;width:32px;height:32px;border-radius:50%;background:color-mix(in oklab,var(--sen-nst-c) 15%,transparent);color:var(--sen-nst-c);font-size:13px;font-weight:700}
.sen-nst-txt{display:grid;flex:1;min-width:0}
.sen-nst-txt b,.sen-nst-txt span{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.sen-nst-txt b{font-weight:600}
.sen-nst-txt span{color:color-mix(in oklab,currentColor 58%,transparent);font-size:12.5px}
.sen-nst-time{align-self:flex-start;margin-top:12px;color:color-mix(in oklab,currentColor 45%,transparent);font-size:11px;white-space:nowrap}
.sen-nst-card[data-new] .sen-nst-time::before{content:"";display:inline-block;width:6px;height:6px;margin-right:5px;border-radius:50%;background:var(--sen-nst-a);vertical-align:1px}
`

export type NotifyItem = { title: string; text: string; mark?: string; color?: string }

export type NotifyStackProps = {
  /** The notifications that take turns arriving, oldest first. */
  items?: NotifyItem[]
  /** The unread count before the first arrival; it goes up by one with each. */
  unread?: number
  /** How many cards the pile holds. */
  visible?: number
  /** Colour of the badge and the new dot. Also --sen-nst-a. */
  accent?: string
  /** Width in px. */
  size?: number
  /** Multiplies the pace. */
  speed?: number
  /** Stops new arrivals. */
  paused?: boolean
  /** Name of the picture for screen readers. */
  label?: string
  /** Words, for other languages. {n} is minutes. */
  labels?: Partial<Record<"title" | "now" | "ago", string>>
  className?: string
  style?: CSSProperties
}

const ITEMS: NotifyItem[] = [
  { title: "Maya commented", text: "“Love the new header, ship it.”", mark: "M", color: "#3a7bd5" },
  { title: "Deploy finished", text: "Production is on v2.4.1", mark: "✓", color: "#2f9e6e" },
  { title: "New sign-up", text: "A team of 12 joined from Hà Nội", mark: "+", color: "#e8590c" },
  { title: "Invoice paid", text: "$1,284.00 from Lotus Print Co.", mark: "$", color: "#7048e8" },
  { title: "Linh mentioned you", text: "@you can you check the copy?", mark: "L", color: "#c2255c" },
]
const LABELS = { title: "Notifications", now: "now", ago: "{n}m" }

/** A count whose digits roll on a drum instead of being swapped. */
function Odo({ value, t }: { value: number; t: Transition }) {
  const ds: number[] = []
  let v = Math.max(0, Math.floor(value))
  do { ds.unshift(v % 10); v = Math.floor(v / 10) } while (v > 0)
  return <>{ds.map((d, i) => (
    <span key={ds.length - i} className="sen-nst-dg">
      <motion.span initial={false} animate={{ y: `${-d}em` }} transition={t}>{[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => <span key={k}>{k}</span>)}</motion.span>
    </span>
  ))}</>
}

export function NotifyStack({ items = ITEMS, unread = 3, visible = 4, accent = "#c2255c", size = 320, speed = 1, paused = false, label = "New notifications arriving in a stack", labels, className, style }: NotifyStackProps) {
  const L = { ...LABELS, ...labels }
  const ref = useRef<HTMLDivElement>(null)
  const reduce = useReducedMotion()
  const near = useInView(ref, { amount: 0.3 })
  const [hold, setHold] = useState(false)
  const [beat, setBeat] = useState(0)
  const n = items.length, k = Math.max(1, Math.min(visible, n))
  const step = 2.2 / speed
  const live = near && !paused && !reduce && !hold
  useEffect(() => {
    if (!live) return
    const t = setTimeout(() => setBeat((b) => b + 1), step * 1000)
    return () => clearTimeout(t)
  }, [live, beat, step])

  const fan = hold || !!reduce || beat % 4 === 3
  const H = 58, gap = 8
  const T: Transition = reduce ? { duration: 0 } : { type: "spring", stiffness: 320, damping: 30 }
  const cards = n ? Array.from({ length: k }, (_, d) => ({ d, id: beat - d, it: items[(((beat - d) % n) + n) % n] })) : []

  return (
    <div ref={ref} role="img" aria-label={label} tabIndex={0} className={["sen-nst", className].filter(Boolean).join(" ")}
      onPointerEnter={() => setHold(true)} onPointerLeave={() => setHold(false)} onFocus={() => setHold(true)} onBlur={() => setHold(false)}
      style={{ "--sen-nst-a": accent, width: size, maxWidth: "100%", ...style } as CSSProperties}>
      <style>{css}</style>
      <div className="sen-nst-head" aria-hidden="true">{L.title}<span className="sen-nst-badge"><Odo value={unread + beat} t={T} /></span></div>
      <motion.div className="sen-nst-deck" aria-hidden="true" initial={false} animate={{ height: fan ? k * (H + gap) - gap : H + Math.min(k - 1, 2) * 9 }} transition={T}>
        <AnimatePresence initial={false}>
          {cards.map(({ d, id, it }) => (
            <motion.div key={id} className="sen-nst-card" data-new={d === 0 ? "" : undefined} style={{ zIndex: 20 - d, originY: 0, "--sen-nst-c": it.color ?? accent } as CSSProperties}
              initial={{ y: -34, opacity: 0, scale: 0.92 }}
              animate={fan ? { y: d * (H + gap), scale: 1, opacity: 1 } : { y: d * 9, scale: 1 - d * 0.05, opacity: d > 2 ? 0 : 1 - d * 0.2 }}
              exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.25 } }} transition={T}>
              <span className="sen-nst-av">{it.mark ?? it.title.slice(0, 1)}</span>
              <span className="sen-nst-txt"><b>{it.title}</b><span>{it.text}</span></span>
              <span className="sen-nst-time">{d === 0 ? L.now : L.ago.replace("{n}", String(d * 3))}</span>
            </motion.div>
          ))}
        </AnimatePresence>
      </motion.div>
    </div>
  )
}
