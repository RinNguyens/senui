// Command Menu: a ⌘K palette that finds commands as you type, letters in order with gaps allowed and Vietnamese marks ignored, in groups, all from the keyboard.
// From SenUI (https://senui.app/components/command-menu/). MIT.
import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react"

export type CommandItem = {
  /** Shown in the list, and what the search reads. */
  label: string
  /** The heading it sits under. */
  group?: string
  /** More words that find it; they are searched but not shown. */
  keywords?: string[]
  /** A shortcut or a note on the right, like "⌘ N". */
  hint?: string
  /** A small icon before the label. */
  icon?: ReactNode
  /** Runs when the item is chosen. */
  onSelect?: () => void
  /** A stable key, when two labels are the same. */
  id?: string
}

// Letters as a reader sees them, so "ệ" is one letter to highlight, not three.
let cutter: Intl.Segmenter | undefined
function graphemes(s: string) {
  if (typeof Intl === "undefined" || !Intl.Segmenter) return Array.from(s)
  cutter ??= new Intl.Segmenter(undefined, { granularity: "grapheme" })
  return Array.from(cutter.segment(s), (g) => g.segment)
}
// "Phở", "PHO" and "pho" read the same to the search: marks off, đ to d, lower case.
const fold = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").replace(/[đĐ]/g, "d").toLowerCase()

/** The query's letters in order anywhere in the text. Runs of letters and word starts score higher. */
function fuzzy(text: string, q: string) {
  const parts = graphemes(text), map: number[] = []
  let flat = ""
  parts.forEach((g, i) => { const f = fold(g); for (let k = 0; k < f.length; k++) { flat += f[k]; map.push(i) } })
  let best: { score: number; hits: number[] } | null = null
  for (let s = flat.indexOf(q[0]); s >= 0; s = flat.indexOf(q[0], s + 1)) {
    let score = 0, last = -2, j = 0
    const hits: number[] = []
    for (let i = s; i < flat.length && j < q.length; i++) {
      if (flat[i] !== q[j]) continue
      score += 1 + (i === last + 1 ? 3 : 0) + (i === 0 || !/[\p{L}\p{N}]/u.test(flat[i - 1]) ? 2 : 0)
      last = i; hits.push(map[i]); j++
    }
    if (j < q.length) break
    score -= s * 0.04 + (last - s - q.length + 1) * 0.1
    if (!best || score > best.score) best = { score, hits }
  }
  return best
}

function Marked({ text, hits }: { text: string; hits: number[] }) {
  if (!hits.length) return text
  const on = new Set(hits), out: ReactNode[] = []
  let run = "", lit = false
  const flush = (k: number) => { if (run) out.push(lit ? <mark key={k}>{run}</mark> : run); run = "" }
  graphemes(text).forEach((g, i) => { if (on.has(i) !== lit) { flush(i); lit = !lit } run += g })
  flush(-1)
  return out
}

const css = `
.sen-cmdk{box-sizing:border-box;display:flex;flex-direction:column;width:min(560px,calc(100vw - 32px));max-height:min(440px,72vh);padding:0;overflow:hidden;border:1px solid color-mix(in srgb,currentColor 12%,transparent);border-radius:14px;background:var(--sen-cmdk-bg,#fff);color:#1c1917;box-shadow:0 1px 2px rgb(0 0 0/.06),0 24px 64px -16px rgb(0 0 0/.35);font-size:14px;line-height:1.3;text-align:left}
@supports (color:light-dark(#000,#fff)){.sen-cmdk{background:var(--sen-cmdk-bg,light-dark(#fff,#1c1b19));color:light-dark(#1c1917,#f4f1ec)}}
dialog.sen-cmdk{margin:12vh auto auto;opacity:0;translate:0 -8px;scale:.98;transition:opacity var(--sen-cmdk-t),translate var(--sen-cmdk-t),scale var(--sen-cmdk-t),overlay var(--sen-cmdk-t) allow-discrete,display var(--sen-cmdk-t) allow-discrete}
dialog.sen-cmdk[open]{opacity:1;translate:0;scale:1}
@starting-style{dialog.sen-cmdk[open]{opacity:0;translate:0 -8px;scale:.98}}
dialog.sen-cmdk::backdrop{background:rgb(12 10 8/.42);backdrop-filter:blur(3px);opacity:0;transition:opacity .18s,overlay .18s allow-discrete,display .18s allow-discrete}
dialog.sen-cmdk[open]::backdrop{opacity:1}
@starting-style{dialog.sen-cmdk[open]::backdrop{opacity:0}}
.sen-cmdk-bar{display:flex;align-items:center;gap:10px;padding:0 14px;border-bottom:1px solid color-mix(in srgb,currentColor 10%,transparent)}
.sen-cmdk-bar:focus-within{box-shadow:inset 0 -2px var(--sen-cmdk-a)}
.sen-cmdk-bar>svg{flex:none;opacity:.45}
.sen-cmdk-in{flex:1;min-width:0;height:50px;border:0;outline:0;background:none;color:inherit;font:inherit;font-size:15px}
.sen-cmdk-in::placeholder{color:inherit;opacity:.45}
.sen-cmdk-list{position:relative;flex:1;overflow-y:auto;overscroll-behavior:contain;padding:6px;scroll-padding:30px 0 6px}
.sen-cmdk-head{padding:10px 10px 5px;font-size:11.5px;font-weight:600;letter-spacing:.03em;opacity:.5}
.sen-cmdk-opt{position:relative;display:flex;align-items:center;gap:10px;height:40px;padding:0 10px;border-radius:9px;cursor:pointer;transition:background-color var(--sen-cmdk-t)}
.sen-cmdk-opt[data-active]{background:color-mix(in srgb,currentColor 7%,transparent)}
.sen-cmdk-opt[data-active]::before{content:"";position:absolute;left:0;top:11px;bottom:11px;width:3px;border-radius:3px;background:var(--sen-cmdk-a)}
.sen-cmdk-ic{display:grid;place-items:center;width:18px;flex:none;opacity:.7}
.sen-cmdk-lb{flex:1;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.sen-cmdk mark{color:inherit;font-weight:650;background:color-mix(in srgb,var(--sen-cmdk-a) 26%,transparent);border-radius:3px}
.sen-cmdk kbd{font:500 11px/1 ui-monospace,SFMono-Regular,Menlo,monospace;padding:3px 5px;border-radius:5px;border:1px solid color-mix(in srgb,currentColor 16%,transparent);opacity:.65}
.sen-cmdk-empty:not(:empty){padding:30px 16px;text-align:center;opacity:.55}
.sen-cmdk-foot{display:flex;gap:16px;padding:9px 14px;font-size:12px;border-top:1px solid color-mix(in srgb,currentColor 10%,transparent)}
.sen-cmdk-foot span{display:flex;align-items:center;gap:4px;opacity:.6}
@media (prefers-reduced-motion:reduce){.sen-cmdk,.sen-cmdk::backdrop,.sen-cmdk-opt{transition:none}}
`

export type CommandMenuProps = {
  /** Everything the menu can find. */
  items: CommandItem[]
  /** Open or closed, when you hold the state. */
  open?: boolean
  /** Open at the start, when the menu holds its own state. */
  defaultOpen?: boolean
  /** Called when the menu opens or closes. */
  onOpenChange?: (open: boolean) => void
  /** Called with the item that was chosen, after its own onSelect. */
  onSelect?: (item: CommandItem) => void
  /** The letter that opens it with ⌘ or Ctrl. false turns the shortcut off. */
  hotkey?: string | false
  /** Show the menu in the page instead of as a dialog. */
  inline?: boolean
  /** Text in the empty search field. */
  placeholder?: string
  /** Shown when nothing matches. */
  empty?: ReactNode
  /** What a screen reader calls the menu. */
  label?: string
  /** Show the keys at the bottom. Pass three words to say them in another language: ["move", "open", "close"]. */
  footer?: boolean | readonly [move: string, open: string, close: string]
  /** Accent: the bar on the active row and the tint behind matched letters. */
  color?: string
  /** Multiplies the speed of the open and close. */
  speed?: number
  className?: string
  style?: CSSProperties
}

export function CommandMenu({ items, open, defaultOpen = false, onOpenChange, onSelect, hotkey = "k", inline = false, placeholder = "Search or jump to…", empty = "Nothing found.", label = "Command menu", footer = true, color = "#e0a526", speed = 1, className, style }: CommandMenuProps) {
  const words = Array.isArray(footer) ? footer : ["move", "open", "close"]
  const [own, setOwn] = useState(defaultOpen)
  const shown = inline || (open ?? own)
  const [query, setQuery] = useState("")
  const [at, setAt] = useState(0)
  const box = useRef<HTMLDialogElement>(null), input = useRef<HTMLInputElement>(null), list = useRef<HTMLDivElement>(null), back = useRef<Element | null>(null)
  const id = useId()
  const set = (v: boolean) => { if (open === undefined) setOwn(v); onOpenChange?.(v); if (!v) { setQuery(""); setAt(0) } }
  const live = useRef({ shown, set })
  useEffect(() => { live.current = { shown, set } })

  const groups = useMemo(() => {
    const q = fold(query).replace(/\s+/g, ""), out = new Map<string, { item: CommandItem; score: number; hits: number[] }[]>()
    for (const item of items) {
      let m = q ? fuzzy(item.label, q) : { score: 0, hits: [] }
      if (!m && q) for (const w of item.keywords ?? []) { const k = fuzzy(w, q); if (k && (!m || k.score * 0.6 > m.score)) m = { score: k.score * 0.6, hits: [] } }
      if (!m) continue
      const g = item.group ?? ""
      if (!out.has(g)) out.set(g, [])
      out.get(g)!.push({ item, ...m })
    }
    return Array.from(out, ([name, rows]) => ({ name, rows: q ? rows.sort((a, b) => b.score - a.score) : rows }))
  }, [items, query])
  const flat = groups.flatMap((g) => g.rows), n = flat.length, cur = Math.min(at, n - 1)

  // A real modal dialog: the page behind goes inert, Escape closes, and focus goes back where it was.
  useEffect(() => {
    const d = box.current
    if (inline || !d) return
    if (shown && !d.open) { back.current = document.activeElement; d.showModal(); input.current?.focus() }
    else if (!shown && d.open) { d.close(); (back.current as HTMLElement | null)?.focus?.() }
  }, [shown, inline])

  useEffect(() => {
    if (!hotkey) return
    const on = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== hotkey.toLowerCase()) return
      e.preventDefault()
      if (inline) input.current?.focus()
      else live.current.set(!live.current.shown)
    }
    addEventListener("keydown", on)
    return () => removeEventListener("keydown", on)
  }, [hotkey, inline])

  // Keep the active row in view, scrolling only the list, never the page.
  useEffect(() => {
    const l = list.current, el = l?.querySelector<HTMLElement>("[data-active]")
    if (!l || !el) return
    const top = el.offsetTop - 30, bottom = el.offsetTop + el.offsetHeight + 6
    if (top < l.scrollTop) l.scrollTop = top
    else if (bottom > l.scrollTop + l.clientHeight) l.scrollTop = bottom - l.clientHeight
  }, [cur, query])

  const choose = (item: CommandItem) => { item.onSelect?.(); onSelect?.(item); if (!inline) set(false) }
  const Shell = (inline ? "div" : "dialog") as "dialog"
  let k = -1

  return (
    <Shell ref={box} className={`sen-cmdk ${className ?? ""}`} aria-label={label}
      style={{ "--sen-cmdk-a": color, "--sen-cmdk-t": `${180 / speed}ms`, ...style } as CSSProperties}
      onCancel={(e) => { e.preventDefault(); set(false) }} onClose={() => { if (live.current.shown && !inline) set(false) }}
      onClick={(e) => { if (e.target === e.currentTarget && !inline) set(false) }}>
      <style href="sen-command-menu" precedence="default">{css}</style>
      <div className="sen-cmdk-bar">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
        <input ref={input} className="sen-cmdk-in" role="combobox" aria-expanded="true" aria-controls={`${id}l`} aria-autocomplete="list" aria-label={label}
          aria-activedescendant={n ? `${id}o${cur}` : undefined} placeholder={placeholder} value={query} spellCheck={false} autoComplete="off"
          onChange={(e) => { setQuery(e.target.value); setAt(0) }}
          onKeyDown={(e) => {
            if ((e.key === "ArrowDown" || e.key === "ArrowUp") && n) { e.preventDefault(); setAt((cur + (e.key === "ArrowDown" ? 1 : -1) + n) % n) }
            else if (e.key === "Enter" && n) { e.preventDefault(); choose(flat[cur].item) }
            else if (e.key === "Escape" && inline) setQuery("")
          }} />
        {!inline && <kbd>esc</kbd>}
      </div>
      <div ref={list} id={`${id}l`} role="listbox" aria-label={label} className="sen-cmdk-list">
        {groups.map((g, gi) => (
          <div key={g.name} role="group" aria-labelledby={g.name ? `${id}g${gi}` : undefined}>
            {g.name && <div id={`${id}g${gi}`} role="presentation" className="sen-cmdk-head">{g.name}</div>}
            {g.rows.map(({ item, hits }) => {
              const i = ++k
              return (
                <div key={item.id ?? item.label} id={`${id}o${i}`} role="option" aria-selected={i === cur} data-active={i === cur || undefined} className="sen-cmdk-opt"
                  onPointerMove={() => { if (i !== at) setAt(i) }} onMouseDown={(e) => e.preventDefault()} onClick={() => choose(item)}>
                  {item.icon && <span className="sen-cmdk-ic" aria-hidden="true">{item.icon}</span>}
                  <span className="sen-cmdk-lb"><Marked text={item.label} hits={hits} /></span>
                  {item.hint && <kbd>{item.hint}</kbd>}
                </div>
              )
            })}
          </div>
        ))}
      </div>
      <div role="status" className="sen-cmdk-empty">{n ? "" : empty}</div>
      {footer && (
        <div className="sen-cmdk-foot" aria-hidden="true">
          <span><kbd>↑</kbd><kbd>↓</kbd> {words[0]}</span><span><kbd>↵</kbd> {words[1]}</span>{!inline && <span><kbd>esc</kbd> {words[2]}</span>}
        </div>
      )}
    </Shell>
  )
}
