// File Tree: a folder tree with icons by file type and folders that open and close smoothly, worked fully from the keyboard like a desktop file list.
// From SenUI (https://senui.app/components/file-tree/). MIT.
import { useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react"

export type FileNode = { name: string; children?: FileNode[] }
type Row = { p: string; n: FileNode; parent?: string }

// Colour and mark by extension: code gets brackets, text gets lines, pictures get a hill.
const KINDS: [RegExp, string, string][] = [
  [/\.(tsx?|mts|cts)$/, "#3178c6", "M7.2 8.6 5.8 10l1.4 1.4M9.8 8.6l1.4 1.4-1.4 1.4"],
  [/\.(jsx?|mjs|cjs)$/, "#d9a514", "M7.2 8.6 5.8 10l1.4 1.4M9.8 8.6l1.4 1.4-1.4 1.4"],
  [/\.(css|scss|sass|less)$/, "#8b5cf6", "M7.2 8.6 5.8 10l1.4 1.4M9.8 8.6l1.4 1.4-1.4 1.4"],
  [/\.(html?|vue|svelte|astro)$/, "#e2572c", "M7.2 8.6 5.8 10l1.4 1.4M9.8 8.6l1.4 1.4-1.4 1.4"],
  [/\.(py|go|rs|rb|java|kt|swift|c|cpp|php|sh)$/, "#2f9e8f", "M7.2 8.6 5.8 10l1.4 1.4M9.8 8.6l1.4 1.4-1.4 1.4"],
  [/\.(png|jpe?g|gif|webp|avif|svg|ico)$/, "#2fa36b", "M5.8 12.2 7.6 10l1.3 1.5.9-1 1.4 1.7"],
  [/\.(md|mdx|txt|pdf|docx?)$/, "#5b8def", "M6 8.6h5M6 10.4h5M6 12.2h3"],
  [/\.(json|ya?ml|toml|lock|env.*)$|^\.|config/, "#9a8f84", "M6 8.6h5M6 10.4h3"],
]

function Icon({ name, dir, open }: { name: string; dir: boolean; open: boolean }) {
  if (dir) return (
    <svg className="sen-ftree-ic" viewBox="0 0 16 16" aria-hidden="true" fill="color-mix(in srgb,#d9a03f 22%,transparent)" stroke="#d9a03f" strokeWidth="1.2" strokeLinejoin="round">
      <path d={open ? "M1.8 13.2V3.6h4l1.4 1.5h5.6v2M1.8 13.2l1.9-5.6h10.8l-1.9 5.6z" : "M1.8 3.6h4l1.4 1.5h7v8.1H1.8z"} />
    </svg>
  )
  const [, c, mark] = KINDS.find(([re]) => re.test(name.toLowerCase())) ?? [null, "#8a8580", ""]
  return (
    <svg className="sen-ftree-ic" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke={c} strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3.5 1.8h6l3 3v9.4h-9z" fill={`color-mix(in srgb,${c} 14%,transparent)`} /><path d="M9.5 1.8v3h3" />{mark && <path d={mark} />}
    </svg>
  )
}

// Every row a person can reach right now: open folders show their children.
function visible(list: FileNode[], open: Set<string>, base = "", parent?: string, out: Row[] = []) {
  for (const n of list) {
    const p = base ? `${base}/${n.name}` : n.name
    out.push({ p, n, parent })
    if (n.children && open.has(p)) visible(n.children, open, p, p, out)
  }
  return out
}

// Folders open with grid-template-rows (0fr to 1fr); a closed one is also hidden, so no key or reader reaches inside.
const css = `
.sen-ftree,.sen-ftree ul{margin:0;padding:0;list-style:none}
.sen-ftree{font-size:13.5px;line-height:1.2;user-select:none;-webkit-user-select:none}
.sen-ftree-item{outline:0}
.sen-ftree-row{position:relative;display:flex;align-items:center;gap:6px;height:28px;padding-right:10px;border-radius:7px;cursor:pointer;white-space:nowrap;transition:background-color .15s}
.sen-ftree-row:hover{background:color-mix(in srgb,currentColor 6%,transparent)}
.sen-ftree-item[aria-selected=true]>.sen-ftree-row{background:color-mix(in srgb,var(--sen-ftree-c) 18%,transparent)}
.sen-ftree-item:focus-visible>.sen-ftree-row{outline:2px solid var(--sen-ftree-c);outline-offset:-2px}
.sen-ftree-chev{width:14px;height:14px;flex:none;opacity:.5;transition:rotate var(--sen-ftree-t) cubic-bezier(.2,.8,.2,1)}
.sen-ftree-item[aria-expanded=true]>.sen-ftree-row .sen-ftree-chev{rotate:90deg}
.sen-ftree-ic{width:16px;height:16px;flex:none}
.sen-ftree-name{overflow:hidden;text-overflow:ellipsis}
.sen-ftree-grp{display:grid;grid-template-rows:0fr;visibility:hidden;transition:grid-template-rows var(--sen-ftree-t) cubic-bezier(.2,.8,.2,1),visibility 0s var(--sen-ftree-t)}
.sen-ftree-grp[data-open]{grid-template-rows:1fr;visibility:visible;transition-delay:0s}
.sen-ftree-grp>ul{position:relative;min-height:0;overflow:hidden;opacity:0;translate:0 -4px;transition:opacity var(--sen-ftree-t),translate var(--sen-ftree-t)}
.sen-ftree-grp[data-open]>ul{opacity:1;translate:0}
.sen-ftree[data-guides] .sen-ftree-grp>ul::before{content:"";position:absolute;top:2px;bottom:2px;left:var(--sen-ftree-g);width:1px;background:color-mix(in srgb,currentColor 12%,transparent)}
@media (prefers-reduced-motion:reduce){.sen-ftree *{transition:none!important}}
`

export type FileTreeProps = {
  /** The files and folders. A node with children (even an empty array) is a folder. */
  data: FileNode[]
  /** Folder paths open at the start, like "src/components". */
  defaultExpanded?: string[]
  /** The path chosen at the start. */
  defaultSelected?: string
  /** Called when a file or folder is chosen, with its path and node. */
  onSelect?: (path: string, node: FileNode) => void
  /** How far each level steps in, in px. */
  indent?: number
  /** Faint lines down each open folder. */
  guides?: boolean
  /** Colour of the chosen row and the focus ring. */
  color?: string
  /** Multiplies the speed of opening and closing. */
  speed?: number
  /** What a screen reader calls the tree. */
  label?: string
  className?: string
  style?: CSSProperties
}

export function FileTree({ data, defaultExpanded = [], defaultSelected, onSelect, indent = 16, guides = true, color = "#e0a526", speed = 1, label = "Files", className, style }: FileTreeProps) {
  const [open, setOpen] = useState(() => new Set(defaultExpanded))
  const [sel, setSel] = useState(defaultSelected)
  const [focus, setFocus] = useState(defaultSelected ?? data[0]?.name ?? "")
  const refs = useRef(new Map<string, HTMLLIElement>())
  const rows = visible(data, open)
  // The row that takes Tab: the focused one, or its nearest ancestor still showing.
  let tab = focus
  while (tab.includes("/") && !rows.some((r) => r.p === tab)) tab = tab.slice(0, tab.lastIndexOf("/"))
  if (!rows.some((r) => r.p === tab)) tab = rows[0]?.p ?? ""

  const toggle = (p: string, to?: boolean) => setOpen((o) => { const s = new Set(o); if (to ?? !s.has(p)) s.add(p); else s.delete(p); return s })
  const go = (p: string) => { setFocus(p); refs.current.get(p)?.focus() }
  const choose = (r: Row) => { setSel(r.p); setFocus(r.p); if (r.n.children) toggle(r.p); onSelect?.(r.p, r.n) }

  const key = (e: KeyboardEvent) => {
    const i = rows.findIndex((r) => r.p === tab), r = rows[i]
    if (!r) return
    const k = e.key
    if (k === "ArrowDown") { if (i < rows.length - 1) go(rows[i + 1].p) }
    else if (k === "ArrowUp") { if (i > 0) go(rows[i - 1].p) }
    else if (k === "ArrowRight") { if (r.n.children) { if (!open.has(r.p)) toggle(r.p, true); else if (r.n.children.length) go(rows[i + 1].p) } }
    else if (k === "ArrowLeft") { if (r.n.children && open.has(r.p)) toggle(r.p, false); else if (r.parent) go(r.parent) }
    else if (k === "Home") go(rows[0].p)
    else if (k === "End") go(rows[rows.length - 1].p)
    else if (k === "Enter" || k === " ") choose(r)
    else if (k === "*") rows.filter((x) => x.parent === r.parent && x.n.children).forEach((x) => toggle(x.p, true))
    else if (k.length === 1 && /\S/.test(k) && !e.metaKey && !e.ctrlKey && !e.altKey) {
      // Type a letter to jump to the next row whose name starts with it.
      const next = [...rows.slice(i + 1), ...rows.slice(0, i + 1)].find((x) => x.n.name.toLowerCase().startsWith(k.toLowerCase()))
      if (next) go(next.p)
    } else return
    e.preventDefault()
    e.stopPropagation()
  }

  const branch = (list: FileNode[], level: number, base: string): ReactNode => list.map((n, i) => {
    const p = base ? `${base}/${n.name}` : n.name, dir = !!n.children, on = open.has(p)
    return (
      <li key={p} role="treeitem" className="sen-ftree-item" aria-level={level} aria-setsize={list.length} aria-posinset={i + 1} aria-expanded={dir ? on : undefined}
        aria-selected={sel === p} tabIndex={tab === p ? 0 : -1} ref={(el) => { if (el) refs.current.set(p, el); else refs.current.delete(p) }}
        onFocus={(e) => { if (e.target === e.currentTarget) setFocus(p) }}>
        <div className="sen-ftree-row" style={{ paddingLeft: (level - 1) * indent + 6 }} onClick={() => choose({ p, n, parent: base || undefined })}>
          {dir ? <svg className="sen-ftree-chev" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 4 4 4-4 4" /></svg> : <span style={{ width: 14, flex: "none" }} />}
          <Icon name={n.name} dir={dir} open={on} />
          <span className="sen-ftree-name">{n.name}</span>
        </div>
        {dir && (
          <div className="sen-ftree-grp" data-open={on || undefined}>
            <ul role="group" style={{ "--sen-ftree-g": `${(level - 1) * indent + 13}px` } as CSSProperties}>{branch(n.children!, level + 1, p)}</ul>
          </div>
        )}
      </li>
    )
  })

  return (
    <ul role="tree" aria-label={label} className={`sen-ftree ${className ?? ""}`} data-guides={guides || undefined} onKeyDown={key}
      style={{ "--sen-ftree-c": color, "--sen-ftree-t": `${260 / speed}ms`, ...style } as CSSProperties}>
      <style href="sen-file-tree" precedence="default">{css}</style>
      {branch(data, 1, "")}
    </ul>
  )
}
