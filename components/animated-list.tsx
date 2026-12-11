// Animated List: a new item opens a space, then slides and fades into it; a removed item fades and folds shut. Give it keyed children and change them.
// From SenUI (https://senui.app/components/animated-list/). MIT.
import { Children, isValidElement, useState, type AnimationEvent, type CSSProperties, type ReactElement, type ReactNode } from "react"

type Row = { k: string; el: ReactElement; s: "in" | "enter" | "leave" }
const keyed = (c: ReactNode) => Children.toArray(c).filter(isValidElement)

// The new children in their order, plus the rows that just left, kept where they were while they fold.
function merge(old: Row[], kids: ReactElement[]): Row[] {
  const had = new Map(old.map((r) => [r.k, r])), keys = new Set(kids.map((e) => String(e.key)))
  const out: Row[] = kids.map((el) => {
    const k = String(el.key), r = had.get(k)
    return { k, el, s: r && r.s !== "leave" ? r.s : "enter" }
  })
  old.forEach((r, i) => {
    if (keys.has(r.k)) return
    let at = 0
    for (let j = i - 1; j >= 0; j--) { const p = out.findIndex((x) => x.k === old[j].k); if (p >= 0) { at = p + 1; break } }
    out.splice(at, 0, { ...r, s: "leave" })
  })
  return out
}

// Height moves with grid-template-rows (0fr to 1fr), so nothing is measured and nothing jumps.
const css = `
.sen-alist{display:flex;flex-direction:column;margin:0;padding:0;list-style:none;--sen-alist-y:-14px}
.sen-alist[data-from=bottom]{--sen-alist-y:14px}
.sen-alist-cell{display:grid;grid-template-rows:1fr}
.sen-alist-cell>div{min-height:0}
.sen-alist-cell:not([data-s=in])>div{overflow:hidden}
.sen-alist-cell[data-s=enter]{animation:sen-alist-in var(--sen-alist-t) cubic-bezier(.2,.8,.2,1) both}
.sen-alist-cell[data-s=leave]{animation:sen-alist-out calc(var(--sen-alist-t)*.8) cubic-bezier(.4,0,.2,1) both;pointer-events:none}
@keyframes sen-alist-in{0%{grid-template-rows:0fr;opacity:0;translate:0 var(--sen-alist-y);scale:.96}25%{opacity:0}}
@keyframes sen-alist-out{0%{opacity:1;grid-template-rows:1fr}45%{opacity:0;scale:.96;grid-template-rows:1fr}100%{grid-template-rows:0fr;opacity:0;scale:.96}}
@media (prefers-reduced-motion:reduce){.sen-alist-cell{animation-duration:1ms!important}}
`

export type AnimatedListProps = {
  /** The items, each with a stable key. Add, remove or reorder them and the list animates. */
  children: ReactNode
  /** The list element. */
  as?: "ul" | "ol" | "div"
  /** Which side a new item slides in from. */
  from?: "top" | "bottom"
  /** Space between items in px; it opens and closes with them. */
  gap?: number
  /** Play the entrance for the items that are there at the start, too. */
  appear?: boolean
  /** Multiplies the speed of every entrance and exit. */
  speed?: number
  className?: string
  style?: CSSProperties
}

export function AnimatedList({ children, as = "ul", from = "top", gap = 10, appear = false, speed = 1, className, style }: AnimatedListProps) {
  const [seen, setSeen] = useState(children)
  const [rows, setRows] = useState<Row[]>(() => keyed(children).map((el) => ({ k: String(el.key), el, s: appear ? "enter" : "in" })))
  if (seen !== children) { setSeen(children); setRows((r) => merge(r, keyed(children))) }

  // An entrance that finished settles; an exit that finished is dropped.
  const end = (k: string, e: AnimationEvent) => {
    if (e.target !== e.currentTarget) return
    setRows((list) => list.flatMap((r) => (r.k !== k ? [r] : r.s === "leave" ? [] : [{ ...r, s: "in" as const }])))
  }

  const List = as, Cell = as === "div" ? "div" : "li"
  return (
    <List className={`sen-alist ${className ?? ""}`} data-from={from} style={{ "--sen-alist-t": `${460 / speed}ms`, ...style } as CSSProperties}>
      <style href="sen-animated-list" precedence="default">{css}</style>
      {rows.map((r) => (
        <Cell key={r.k} className="sen-alist-cell" data-s={r.s} aria-hidden={r.s === "leave" || undefined} inert={r.s === "leave"} onAnimationEnd={(e: AnimationEvent) => end(r.k, e)}>
          <div><div style={{ paddingBottom: gap }}>{r.el}</div></div>
        </Cell>
      ))}
    </List>
  )
}
