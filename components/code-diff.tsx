// Code Diff: the line-by-line difference between two versions of a text, unified or side by side, with changed words marked and long unchanged stretches folded away.
// From SenUI (https://senui.app/components/code-diff/). MIT.
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react"

const css = `
.sen-cd{--sen-cd-line:color-mix(in oklab,currentColor 12%,transparent);border:1px solid var(--sen-cd-line);border-radius:12px;overflow:hidden;font:12.5px/1.65 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}
.sen-cd-head{display:flex;align-items:center;gap:12px;padding:6px 6px 6px 14px;border-bottom:1px solid var(--sen-cd-line);background:color-mix(in oklab,currentColor 3%,transparent)}
.sen-cd-file{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600}
.sen-cd-stat{display:flex;gap:6px;margin-right:auto;font-variant-numeric:tabular-nums}
.sen-cd-stat span:first-child{color:var(--sen-cd-add)}
.sen-cd-stat span:last-child{color:var(--sen-cd-del)}
.sen-cd-copy{display:flex;align-items:center;gap:6px;padding:5px 9px;border:0;border-radius:7px;background:none;color:inherit;font:inherit;font-family:system-ui,sans-serif;font-size:12px;opacity:.75;cursor:pointer;transition:background .15s,opacity .15s}
.sen-cd-copy:hover{opacity:1;background:color-mix(in oklab,currentColor 8%,transparent)}
.sen-cd-copy:focus-visible,.sen-cd-gap:focus-visible{outline:2px solid currentColor;outline-offset:-2px}
.sen-cd-copy svg{animation:sen-cd-pop .3s cubic-bezier(.3,1.6,.5,1)}
.sen-cd-scroll{overflow-x:auto;scrollbar-width:thin}
.sen-cd table{width:100%;border-collapse:collapse}
.sen-cd[data-split] table{table-layout:fixed}
.sen-cd td{padding:0;vertical-align:top}
.sen-cd .sen-cd-n{width:3.6em;box-sizing:border-box;padding:0 8px 0 4px;text-align:right;color:color-mix(in oklab,currentColor 38%,transparent);user-select:none;font-variant-numeric:tabular-nums}
.sen-cd .sen-cd-c{padding-right:14px;white-space:pre}
.sen-cd[data-wrap] .sen-cd-c{white-space:pre-wrap;overflow-wrap:anywhere}
.sen-cd-c ins,.sen-cd-c del{text-decoration:none}
.sen-cd-sg{display:inline-block;width:1.6em;text-align:center;opacity:.6;user-select:none}
.sen-cd td[data-t]{--sen-cd-bg:color-mix(in oklab,var(--sen-cd-add) 13%,transparent);background:linear-gradient(var(--sen-cd-bg),var(--sen-cd-bg)) no-repeat 0 0/100% 100%;animation:sen-cd-sweep .55s cubic-bezier(.6,0,.2,1) both}
.sen-cd td[data-t=del]{--sen-cd-bg:color-mix(in oklab,var(--sen-cd-del) 13%,transparent)}
.sen-cd td[data-t] .sen-cd-sg{opacity:1;color:var(--sen-cd-add)}
.sen-cd td[data-t=del] .sen-cd-sg{color:var(--sen-cd-del)}
.sen-cd mark{border-radius:3px;color:inherit;background:color-mix(in oklab,var(--sen-cd-add) 32%,transparent)}
.sen-cd td[data-t=del] mark{background:color-mix(in oklab,var(--sen-cd-del) 32%,transparent)}
.sen-cd[data-split] .sen-cd-n+.sen-cd-c+.sen-cd-n{border-left:1px solid var(--sen-cd-line)}
.sen-cd-gap{display:flex;align-items:center;gap:8px;width:100%;padding:3px 12px;border:0;background:color-mix(in oklab,currentColor 4%,transparent);color:color-mix(in oklab,currentColor 60%,transparent);font:inherit;font-family:system-ui,sans-serif;font-size:12px;cursor:pointer;transition:background .15s}
.sen-cd-gap:hover{background:color-mix(in oklab,currentColor 8%,transparent);color:inherit}
.sen-cd-new{animation:sen-cd-in .35s cubic-bezier(.2,.8,.3,1) both}
@keyframes sen-cd-sweep{from{background-size:0 100%}}
@keyframes sen-cd-in{from{opacity:0;transform:translateY(-4px)}}
@keyframes sen-cd-pop{from{transform:scale(.5)}}
@media (prefers-reduced-motion:reduce){.sen-cd *{animation:none!important;transition:none!important}}
`

type Line = { t: 0 | 1 | 2; s: string; a: number; b: number; h?: [number, number] }

// Lines in common found by a longest-common-subsequence table, after trimming what both ends share.
function diff(before: string, after: string): Line[] {
  const x = before.split("\n"), y = after.split("\n")
  let p = 0, e = 0
  while (p < x.length && p < y.length && x[p] === y[p]) p++
  while (e < x.length - p && e < y.length - p && x[x.length - 1 - e] === y[y.length - 1 - e]) e++
  const A = x.slice(p, x.length - e), B = y.slice(p, y.length - e), n = A.length, m = B.length, w = m + 1
  const ops: [0 | 1 | 2, string][] = x.slice(0, p).map((s) => [0, s])
  if (n * m > 2.5e6) { A.forEach((s) => ops.push([1, s])); B.forEach((s) => ops.push([2, s])) }
  else {
    const L = new Uint32Array((n + 1) * w)
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i * w + j] = A[i] === B[j] ? L[(i + 1) * w + j + 1] + 1 : Math.max(L[(i + 1) * w + j], L[i * w + j + 1])
    let i = 0, j = 0
    while (i < n || j < m) {
      if (i < n && j < m && A[i] === B[j]) { ops.push([0, A[i]]); i++; j++ }
      else if (i < n && (j >= m || L[(i + 1) * w + j] >= L[i * w + j + 1])) ops.push([1, A[i++]])
      else ops.push([2, B[j++]])
    }
  }
  x.slice(x.length - e).forEach((s) => ops.push([0, s]))
  let a = 0, b = 0
  const out: Line[] = ops.map(([t, s]) => ({ t, s, a: t === 2 ? 0 : ++a, b: t === 1 ? 0 : ++b }))
  // A removed line followed by its replacement: mark only the part that changed.
  for (let k = 0; k < out.length; k++) {
    if (out[k].t !== 1) continue
    let d = k; while (d < out.length && out[d].t === 1) d++
    let q = d; while (q < out.length && out[q].t === 2) q++
    for (let r = 0; r < Math.min(d - k, q - d); r++) {
      const o = out[k + r], u = out[d + r]
      let f = 0, z = 0
      while (f < o.s.length && f < u.s.length && o.s[f] === u.s[f]) f++
      while (z < o.s.length - f && z < u.s.length - f && o.s[o.s.length - 1 - z] === u.s[u.s.length - 1 - z]) z++
      if (f + z > 0 && f + z > Math.min(o.s.length, u.s.length) * 0.3) { o.h = [f, o.s.length - z]; u.h = [f, u.s.length - z] }
    }
    k = q - 1
  }
  return out
}

const kind = ["", "del", "add"] as const
function code(l: Line | undefined) {
  if (!l) return null
  const body: ReactNode = l.h ? <>{l.s.slice(0, l.h[0])}<mark>{l.s.slice(l.h[0], l.h[1])}</mark>{l.s.slice(l.h[1])}</> : l.s
  return <><span className="sen-cd-sg" aria-hidden="true">{" -+"[l.t]}</span>{l.t === 1 ? <del>{body}</del> : l.t === 2 ? <ins>{body}</ins> : body}</>
}

export type CodeDiffProps = {
  /** The old text. */
  before: string
  /** The new text. */
  after: string
  /** One column with both versions interleaved, or old and new side by side. */
  mode?: "unified" | "split"
  /** Unchanged lines kept around each change; longer stretches fold into a button. */
  context?: number
  /** File name shown in the header. */
  filename?: string
  /** Wrap long lines instead of scrolling sideways. Split view always wraps. */
  wrap?: boolean
  /** Colours of added and removed lines. */
  colors?: [added: string, removed: string]
  /** Show the copy button, which copies the new text. */
  copy?: boolean
  className?: string
  style?: CSSProperties
}

export function CodeDiff({ before, after, mode = "unified", context = 3, filename, wrap = false, colors = ["#2da44e", "#e5534b"], copy = true, className, style }: CodeDiffProps) {
  const lines = useMemo(() => diff(before, after), [before, after])
  const [open, setOpen] = useState<Set<number>>(() => new Set())
  const [copied, setCopied] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  // Runs of lines: changes with their context, and the folds in between.
  const runs = useMemo(() => {
    const near = lines.map(() => false)
    lines.forEach((l, k) => { if (l.t) for (let d = Math.max(0, k - context); d <= Math.min(lines.length - 1, k + context); d++) near[d] = true })
    const out: { k: number; fold: boolean; rows: Line[] }[] = []
    lines.forEach((l, k) => {
      const last = out[out.length - 1]
      if (last && last.fold === !near[k]) last.rows.push(l)
      else out.push({ k, fold: !near[k], rows: [l] })
    })
    return out.map((r) => (r.fold && r.rows.length < 4 ? { ...r, fold: false } : r))
  }, [lines, context])
  const added = lines.filter((l) => l.t === 2).length, removed = lines.filter((l) => l.t === 1).length
  const split = mode === "split"

  const rows = (list: Line[], fresh: boolean, key: number) => {
    if (!split) return list.map((l, i) => (
      <tr key={key + "-" + i} className={fresh ? "sen-cd-new" : undefined}>
        <td className="sen-cd-n">{l.a || ""}</td><td className="sen-cd-n">{l.b || ""}</td><td className="sen-cd-c" data-t={kind[l.t] || undefined}>{code(l)}</td>
      </tr>
    ))
    // Side by side: removed lines pair up with the lines that replaced them.
    const pairs: [Line | undefined, Line | undefined][] = []
    for (let i = 0; i < list.length;) {
      if (!list[i].t) { pairs.push([list[i], list[i]]); i++; continue }
      const dels: Line[] = [], adds: Line[] = []
      while (i < list.length && list[i].t === 1) dels.push(list[i++])
      while (i < list.length && list[i].t === 2) adds.push(list[i++])
      for (let r = 0; r < Math.max(dels.length, adds.length); r++) pairs.push([dels[r], adds[r]])
    }
    return pairs.map(([o, u], i) => (
      <tr key={key + "-" + i} className={fresh ? "sen-cd-new" : undefined}>
        <td className="sen-cd-n">{o?.a || ""}</td><td className="sen-cd-c" data-t={o?.t ? "del" : undefined}>{code(o)}</td>
        <td className="sen-cd-n">{u?.b || ""}</td><td className="sen-cd-c" data-t={u?.t ? "add" : undefined}>{code(u)}</td>
      </tr>
    ))
  }

  return (
    <div className={"sen-cd " + (className ?? "")} data-split={split || undefined} data-wrap={split || wrap || undefined} style={{ "--sen-cd-add": colors[0], "--sen-cd-del": colors[1], ...style } as CSSProperties}>
      <style href="sen-code-diff" precedence="default">{css}</style>
      <div className="sen-cd-head">
        {filename && <span className="sen-cd-file">{filename}</span>}
        <span className="sen-cd-stat" aria-label={`${added} added, ${removed} removed`}><span>+{added}</span><span>−{removed}</span></span>
        {copy && (
          <button type="button" className="sen-cd-copy" aria-label={copied ? "Copied" : "Copy the new version"}
            onClick={() => navigator.clipboard?.writeText(after).then(() => { setCopied(true); clearTimeout(timer.current); timer.current = setTimeout(() => setCopied(false), 1600) }, () => {})}>
            <svg key={String(copied)} width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{copied ? <path d="M3 8.5l3 3L13 4.5" /> : <><rect x="5.5" y="5.5" width="8" height="8" rx="1.5" /><path d="M10.5 3.5v-.5a1.5 1.5 0 00-1.5-1.5H4A1.5 1.5 0 002.5 3v5A1.5 1.5 0 004 9.5h.5" /></>}</svg>
            {copied ? "Copied" : "Copy"}
          </button>
        )}
      </div>
      <div className="sen-cd-scroll">
        <table aria-label={filename ? "Changes in " + filename : "Changes"}>
          <colgroup>{(split ? [1, 0, 1, 0] : [1, 1, 0]).map((n, i) => <col key={i} style={n ? { width: "3.6em" } : undefined} />)}</colgroup>
          <tbody>
            {runs.map((r) => r.fold && !open.has(r.k) ? (
              <tr key={"f" + r.k}><td colSpan={split ? 4 : 3} style={{ padding: 0 }}>
                <button type="button" className="sen-cd-gap" onClick={() => setOpen((o) => new Set(o).add(r.k))}>
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3.5 4.5L6 2l2.5 2.5M3.5 7.5L6 10l2.5-2.5" /></svg>
                  Show {r.rows.length} unchanged lines
                </button>
              </td></tr>
            ) : rows(r.rows, r.fold, r.k))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
