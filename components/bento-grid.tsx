// Bento Grid: a grid of tiles in mixed sizes that drops to fewer columns as it narrows, lifts a tile under the pointer and can bring the tiles in one by one.
// From SenUI (https://senui.app/components/bento-grid/). MIT.
import { createContext, useContext, useEffect, useRef, useState, type CSSProperties, type ElementType, type HTMLAttributes, type PointerEvent, type ReactNode } from "react"

// Tiles take their place in the entrance by their position among their siblings.
const order = Array.from({ length: 16 }, (_, i) => `.sen-bento-item:nth-child(${i + 1}){--sen-bento-i:${i}}`).join("")

const css = `
.sen-bento { container: sen-bento / inline-size; }
.sen-bento-grid { display: grid; grid-template-columns: repeat(var(--sen-bento-cols), minmax(0, 1fr)); grid-auto-rows: var(--sen-bento-row); grid-auto-flow: dense; gap: var(--sen-bento-gap); }
.sen-bento-item { --sen-bento-i: 16; position: relative; overflow: hidden; box-sizing: border-box; grid-column: span var(--sen-bento-c, 1); grid-row: span var(--sen-bento-r, 1); padding: var(--sen-bento-pad, 20px); border-radius: var(--sen-bento-radius, 20px); border: 1px solid color-mix(in srgb, currentColor 11%, transparent); background: var(--sen-bento-bg, color-mix(in srgb, currentColor 3.5%, transparent)); color: inherit; text-decoration: none; transition: transform .45s cubic-bezier(.2, .8, .2, 1), box-shadow .45s, border-color .3s; }
.sen-bento-item::before { content: ""; position: absolute; inset: 0; z-index: -1; border-radius: inherit; pointer-events: none; opacity: 0; transition: opacity .35s; background: radial-gradient(420px circle at var(--sen-bento-x, 50%) var(--sen-bento-y, 0%), color-mix(in srgb, var(--sen-bento-glow) 14%, transparent), transparent 65%); }
.sen-bento-item { isolation: isolate; }
${order}
@media (hover: hover) {
  .sen-bento-item:hover { transform: translateY(-4px); border-color: color-mix(in srgb, currentColor 20%, transparent); box-shadow: 0 22px 44px -22px rgb(0 0 0 / .4); }
  .sen-bento-item:hover::before { opacity: 1; }
}
.sen-bento-item:focus-visible { outline: 2px solid currentColor; outline-offset: 3px; transform: translateY(-4px); }
.sen-bento[data-reveal]:not([data-in]) .sen-bento-item { opacity: 0; }
.sen-bento[data-in] .sen-bento-item { animation: sen-bento-in calc(.75s / var(--sen-bento-speed)) cubic-bezier(.2, .8, .2, 1) both; animation-delay: calc(var(--sen-bento-i) * 70ms / var(--sen-bento-speed)); }
@keyframes sen-bento-in { from { opacity: 0; translate: 0 22px; scale: .97; } to { opacity: 1; translate: none; scale: none; } }
@container sen-bento (max-width: 640px) {
  .sen-bento-grid { grid-template-columns: repeat(var(--sen-bento-cols-m), minmax(0, 1fr)); }
  .sen-bento-item { grid-column: span var(--sen-bento-cm, 1); }
}
@container sen-bento (max-width: 400px) {
  .sen-bento-grid { grid-template-columns: minmax(0, 1fr); }
  .sen-bento-item { grid-column: span 1; }
}
@media (prefers-reduced-motion: reduce) {
  .sen-bento-item { transition: none; }
  .sen-bento[data-in] .sen-bento-item, .sen-bento[data-reveal] .sen-bento-item { animation: none; opacity: 1; }
  .sen-bento-item:hover, .sen-bento-item:focus-visible { transform: none; }
}
`

const Cols = createContext(4)

export type BentoGridProps = {
  /** The tiles: BentoItem elements. */
  children: ReactNode
  /** Columns at full width. Below 640 px of width the grid uses two, below 400 px one. */
  columns?: number
  /** Height of one row, in px. */
  rowHeight?: number
  /** Space between tiles, in px. */
  gap?: number
  /** Bring the tiles in one after another. */
  reveal?: boolean
  /** Wait until the grid is on screen before the entrance plays. */
  inView?: boolean
  /** Speed of the entrance. 2 is twice as fast. */
  speed?: number
  /** Colour of the light that follows the pointer over a tile. */
  color?: string
  className?: string
  style?: CSSProperties
}

export function BentoGrid({ children, columns = 4, rowHeight = 180, gap = 14, reveal = true, inView = true, speed = 1, color = "currentColor", className, style }: BentoGridProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [shown, setShown] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!reveal || !el) return
    if (!inView || matchMedia("(prefers-reduced-motion: reduce)").matches) return setShown(true)
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setShown(true); io.disconnect() } }, { threshold: 0.12 })
    io.observe(el)
    return () => io.disconnect()
  }, [reveal, inView])

  // The light sits where the pointer is on the tile it is over.
  const glow = (e: PointerEvent<HTMLDivElement>) => {
    const tile = (e.target as HTMLElement).closest<HTMLElement>(".sen-bento-item")
    if (!tile) return
    const r = tile.getBoundingClientRect()
    tile.style.setProperty("--sen-bento-x", `${e.clientX - r.left}px`)
    tile.style.setProperty("--sen-bento-y", `${e.clientY - r.top}px`)
  }

  const cols = Math.max(1, Math.round(columns))
  return (
    <div ref={ref} className={`sen-bento${className ? " " + className : ""}`} data-reveal={reveal || undefined} data-in={(reveal && shown) || undefined}
      style={{ "--sen-bento-cols": cols, "--sen-bento-cols-m": Math.min(2, cols), "--sen-bento-row": `${rowHeight}px`, "--sen-bento-gap": `${gap}px`, "--sen-bento-speed": speed, "--sen-bento-glow": color, ...style } as CSSProperties}>
      <style href="sen-bento-grid" precedence="default">{css}</style>
      <div className="sen-bento-grid" onPointerMove={glow}>
        <Cols.Provider value={cols}>{children}</Cols.Provider>
      </div>
    </div>
  )
}

export type BentoItemProps = {
  /** Columns the tile spans. */
  colSpan?: number
  /** Rows the tile spans. */
  rowSpan?: number
  /** The element to render, such as "a" or "article". */
  as?: ElementType
  /** Link target, when the tile is an "a". */
  href?: string
  children?: ReactNode
  className?: string
  style?: CSSProperties
} & Omit<HTMLAttributes<HTMLElement>, "className" | "style" | "children">

export function BentoItem({ colSpan = 1, rowSpan = 1, as: Tag = "div", className, style, children, ...rest }: BentoItemProps) {
  const cols = useContext(Cols)
  const c = Math.max(1, Math.min(colSpan, cols))
  return (
    <Tag className={`sen-bento-item${className ? " " + className : ""}`} style={{ "--sen-bento-c": c, "--sen-bento-cm": Math.min(c, 2), "--sen-bento-r": Math.max(1, rowSpan), ...style } as CSSProperties} {...rest}>
      {children}
    </Tag>
  )
}
