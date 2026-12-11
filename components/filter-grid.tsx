// Filter Grid: a grid of cards with filter chips; when the filter changes, the cards that stay glide to their new places and the rest shrink away.
// From SenUI (https://senui.app/components/filter-grid/). MIT. Needs motion.
import { useId, useState, type CSSProperties, type ReactNode } from "react"
import { AnimatePresence, LayoutGroup, MotionConfig, motion } from "motion/react"

export type FilterItem = {
  /** Stays the same while the item is on screen. */
  id: string
  /** The filters this item belongs to. */
  tags: string[]
  children: ReactNode
}

export type FilterGridProps = {
  items: FilterItem[]
  /** The chips, in order. Left out: every tag the items use, in the order they first appear. */
  filters?: string[]
  /** The chip that shows everything. Set to "" to leave it out. */
  all?: string
  /** The chip selected at the start. */
  initial?: string
  /** Narrowest a column may get, in pixels. */
  min?: number
  /** Called with the chip that was picked. */
  onChange?: (filter: string) => void
  className?: string
  style?: CSSProperties
}

const CSS = `
.sen-fgrid-chips{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 16px;padding:0;list-style:none}
.sen-fgrid-chip{position:relative;height:34px;padding:0 14px;border:0;border-radius:999px;background:var(--sen-fgrid-chip,rgb(0 0 0/.05));color:inherit;font:500 14px system-ui,sans-serif;cursor:pointer;isolation:isolate}
.sen-fgrid-chip[aria-pressed=true]{color:var(--sen-fgrid-on-text,#fff)}
.sen-fgrid-chip:focus-visible{outline:2px solid var(--sen-fgrid-ring,#e8452c);outline-offset:2px}
.sen-fgrid-pill{position:absolute;inset:0;z-index:-1;border-radius:inherit;background:var(--sen-fgrid-on,#1a1a1a)}
.sen-fgrid-list{display:grid;gap:12px;margin:0;padding:0;list-style:none}
`

export function FilterGrid({ items, filters, all = "All", initial, min = 160, onChange, className, style }: FilterGridProps) {
  const chips = [...(all ? [all] : []), ...(filters ?? [...new Set(items.flatMap((i) => i.tags))])]
  const [on, setOn] = useState(initial ?? chips[0] ?? "")
  const group = useId()
  const shown = items.filter((i) => (all && on === all) || i.tags.includes(on))
  const pick = (c: string) => { setOn(c); onChange?.(c) }
  return (
    <MotionConfig reducedMotion="user" transition={{ type: "spring", stiffness: 420, damping: 38 }}>
      <LayoutGroup id={group}>
        <div className={className} style={style}>
          <style>{CSS}</style>
          <ul className="sen-fgrid-chips" aria-label="Filter">
            {chips.map((c) => (
              <li key={c}>
                <button type="button" className="sen-fgrid-chip" aria-pressed={on === c} onClick={() => pick(c)}>
                  {on === c && <motion.span layoutId="sen-fgrid-pill" className="sen-fgrid-pill" />}
                  {c}
                </button>
              </li>
            ))}
          </ul>
          <motion.ul layout className="sen-fgrid-list" style={{ gridTemplateColumns: `repeat(auto-fill, minmax(min(${min}px, 100%), 1fr))` }} aria-live="polite">
            <AnimatePresence mode="popLayout" initial={false}>
              {shown.map((i) => (
                <motion.li key={i.id} layout initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.85 }}>
                  {i.children}
                </motion.li>
              ))}
            </AnimatePresence>
          </motion.ul>
        </div>
      </LayoutGroup>
    </MotionConfig>
  )
}
