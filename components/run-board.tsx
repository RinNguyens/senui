// Run Board: the jobs an AI agent is working through, one row each with a status that carries its colour, a live clock on what is running, and the ones that need you pulled to the top.
// From SenUI (https://senui.app/components/run-board/). MIT.
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react"

const css = `
.sen-rb{--sen-rb-line:color-mix(in oklab,currentColor 11%,transparent);--sen-rb-dim:color-mix(in oklab,currentColor 56%,transparent);box-sizing:border-box;width:100%;max-width:520px;border:1px solid var(--sen-rb-line);border-radius:20px;overflow:hidden;font-size:14px;line-height:1.4;text-align:left}
.sen-rb *{box-sizing:border-box}
.sen-rb-head{display:flex;align-items:center;gap:10px;padding:14px 16px 12px}
.sen-rb-head h3{margin:0;font-size:13px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;opacity:.7}
.sen-rb-count{font-variant-numeric:tabular-nums;color:var(--sen-rb-dim);font-size:13px}
.sen-rb-sp{flex:1}
.sen-rb-tabs{display:flex;gap:2px;padding:2px;border-radius:999px;background:color-mix(in oklab,currentColor 6%,transparent)}
.sen-rb-tab{display:inline-flex;align-items:center;gap:6px;height:26px;padding:0 10px;border:0;border-radius:999px;background:none;color:var(--sen-rb-dim);font:500 12.5px/1 inherit;cursor:pointer;transition:background .2s,color .2s}
.sen-rb-tab[aria-pressed=true]{background:var(--sen-rb-bg,Canvas);color:inherit;box-shadow:0 1px 3px rgba(0,0,0,.12)}
.sen-rb-tab:focus-visible{outline:2px solid currentColor;outline-offset:1px}
.sen-rb-bubble{display:inline-grid;place-items:center;min-width:18px;height:18px;padding:0 5px;border-radius:999px;background:var(--c-wait);color:#fff;font-size:10.5px;font-weight:700;font-variant-numeric:tabular-nums}
.sen-rb-list{margin:0;padding:0;list-style:none}
.sen-rb-row{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:12px;padding:11px 16px;border-top:1px solid var(--sen-rb-line);animation:sen-rb-in .45s cubic-bezier(.16,1,.3,1) both;animation-delay:calc(var(--i) * 55ms);transition:background .15s}
.sen-rb-row[data-click]{cursor:pointer}
.sen-rb-row[data-click]:hover{background:color-mix(in oklab,currentColor 4%,transparent)}
.sen-rb-row:focus-visible{outline:2px solid var(--c);outline-offset:-2px}
.sen-rb-rail{position:relative;width:8px;height:30px;border-radius:4px;background:color-mix(in oklab,var(--c) 22%,transparent);overflow:hidden}
.sen-rb-rail::after{content:"";position:absolute;inset:auto 0 0;height:var(--p,100%);border-radius:4px;background:var(--c);transition:height .6s cubic-bezier(.16,1,.3,1)}
.sen-rb-row[data-s=running] .sen-rb-rail::after{height:45%;animation:sen-rb-fill 1.6s ease-in-out infinite}
.sen-rb-title{font-weight:550;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sen-rb-meta{margin-top:2px;color:var(--sen-rb-dim);font-size:12.5px;font-variant-numeric:tabular-nums;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sen-rb-pill{display:inline-flex;align-items:center;gap:6px;height:24px;padding:0 10px 0 8px;border-radius:999px;background:color-mix(in oklab,var(--c) 13%,transparent);color:color-mix(in oklab,var(--c) 78%,currentColor);font-size:12px;font-weight:600;white-space:nowrap}
.sen-rb-dot{position:relative;width:7px;height:7px;border-radius:50%;background:var(--c)}
.sen-rb-row[data-s=running] .sen-rb-dot::after,.sen-rb-row[data-s=wait] .sen-rb-dot::after{content:"";position:absolute;inset:0;border-radius:50%;background:var(--c);animation:sen-rb-ping 1.4s cubic-bezier(0,0,.2,1) infinite}
.sen-rb-empty{padding:28px 16px;border-top:1px solid var(--sen-rb-line);color:var(--sen-rb-dim);text-align:center}
@keyframes sen-rb-in{from{opacity:0;transform:translateY(6px)}}
@keyframes sen-rb-ping{75%,100%{transform:scale(2.6);opacity:0}}
@keyframes sen-rb-fill{0%{height:15%}50%{height:80%}100%{height:15%}}
@media (prefers-reduced-motion:reduce){.sen-rb *,.sen-rb *::after{animation:none!important;transition:none!important}}
`

export type RunStatus = "running" | "wait" | "done" | "failed" | "scheduled" | "paused"

export type Run = {
  id: string
  title: string
  status: RunStatus
  /** Quiet line under the title: why it failed, when it runs. */
  note?: string
  /** For running jobs: when they started (ms since epoch). The row counts up from it. */
  startedAt?: number
  /** 0 to 1, drawn in the rail. Running jobs without it show a moving rail. */
  progress?: number
}

export type RunBoardProps = {
  runs: Run[]
  /** Heading of the board. */
  title?: ReactNode
  /** Called with a run when its row is clicked or chosen with Enter. */
  onOpen?: (run: Run) => void
  /** Colours of each status. */
  colors?: Partial<Record<RunStatus, string>>
  /** Words of each status and of the tabs, for other languages. */
  labels?: Partial<Record<RunStatus | "all" | "needs" | "none" | "runs", string>>
  /** Put jobs that wait for you first. */
  needsFirst?: boolean
  className?: string
  style?: CSSProperties
}

const COLORS: Record<RunStatus, string> = { running: "#2f6feb", wait: "#d9480f", done: "#2b8a3e", failed: "#c92a2a", scheduled: "#7048e8", paused: "#868e96" }
const LABELS = { running: "Running", wait: "Needs you", done: "Done", failed: "Failed", scheduled: "Scheduled", paused: "Paused", all: "All", needs: "Needs you", none: "Nothing waits for you.", runs: "Runs" }
const ORDER: RunStatus[] = ["wait", "failed", "running", "scheduled", "paused", "done"]
const clock = (ms: number) => { const s = Math.max(0, Math.floor(ms / 1000)); const m = Math.floor(s / 60); return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}:${String(s % 60).padStart(2, "0")}` }

export function RunBoard({ runs, title, onOpen, colors, labels, needsFirst = true, className, style }: RunBoardProps) {
  const C = { ...COLORS, ...colors }
  const L = { ...LABELS, ...labels }
  const [only, setOnly] = useState(false)
  const [now, setNow] = useState<number | null>(null)
  const ref = useRef<HTMLDivElement>(null)
  const ticking = runs.some((r) => r.status === "running" && r.startedAt)

  // One clock for every running row: stops off screen and in a hidden tab.
  useEffect(() => {
    setNow(Date.now())
    if (!ticking || !ref.current) return
    let t = 0
    const start = () => { if (!t) t = window.setInterval(() => { if (!document.hidden) setNow(Date.now()) }, 1000) }
    const stop = () => { clearInterval(t); t = 0 }
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop()))
    io.observe(ref.current)
    return () => { stop(); io.disconnect() }
  }, [ticking])

  const waiting = runs.filter((r) => r.status === "wait").length
  const list = (only ? runs.filter((r) => r.status === "wait") : runs).slice().sort((a, b) => (needsFirst ? ORDER.indexOf(a.status) - ORDER.indexOf(b.status) : 0))

  return (
    <div ref={ref} className={`sen-rb${className ? " " + className : ""}`} style={{ "--c-wait": C.wait, ...style } as CSSProperties}>
      <style href="sen-run-board" precedence="default">{css}</style>
      <div className="sen-rb-head">
        <h3>{title ?? L.runs}</h3>
        <span className="sen-rb-count">{runs.length}</span>
        <span className="sen-rb-sp" />
        <div className="sen-rb-tabs">
          <button type="button" className="sen-rb-tab" aria-pressed={!only} onClick={() => setOnly(false)}>{L.all}</button>
          <button type="button" className="sen-rb-tab" aria-pressed={only} onClick={() => setOnly(true)}>{L.needs}{waiting ? <span className="sen-rb-bubble">{waiting > 99 ? "99+" : waiting}</span> : null}</button>
        </div>
      </div>
      <ul className="sen-rb-list" key={String(only)}>
        {list.length === 0 ? <li className="sen-rb-empty">{L.none}</li> : list.map((r, i) => {
          const live = r.status === "running" && r.startedAt && now ? clock(now - r.startedAt) : null
          return (
            <li key={r.id} className="sen-rb-row" data-s={r.status} data-click={onOpen ? "" : undefined} tabIndex={onOpen ? 0 : undefined}
              onClick={onOpen && (() => onOpen(r))} onKeyDown={onOpen && ((e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onOpen(r) } })}
              style={{ "--c": C[r.status], "--i": i, "--p": r.progress != null ? `${Math.round(r.progress * 100)}%` : undefined } as CSSProperties}>
              <span className="sen-rb-rail" aria-hidden="true" style={r.status === "running" && r.progress != null ? { animation: "none" } : undefined} />
              <span style={{ minWidth: 0 }}>
                <div className="sen-rb-title">{r.title}</div>
                {r.note || live ? <div className="sen-rb-meta">{live ? `${live}${r.note ? " · " + r.note : ""}` : r.note}</div> : null}
              </span>
              <span className="sen-rb-pill"><span className="sen-rb-dot" />{L[r.status]}</span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
