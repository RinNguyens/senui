// Answer Card: an AI answer that streams in word by word with numbered source marks, a row of the sources it read, and copy, retry and rating once it is done; a low rating asks why.
// From SenUI (https://senui.app/components/answer-card/). MIT.
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react"

const css = `
.sen-ac{--sen-ac-line:color-mix(in oklab,currentColor 12%,transparent);--sen-ac-dim:color-mix(in oklab,currentColor 58%,transparent);box-sizing:border-box;width:100%;max-width:560px;padding:20px 22px 16px;border:1px solid var(--sen-ac-line);border-radius:20px;background:var(--sen-ac-bg,transparent);font-size:15px;line-height:1.6;text-align:left;container-type:inline-size}
.sen-ac *{box-sizing:border-box}
.sen-ac-q{margin:0 0 14px;font-size:1.15em;font-weight:600;letter-spacing:-.015em;line-height:1.3}
.sen-ac-src{display:flex;gap:8px;margin:0 -22px 16px;padding:0 22px;list-style:none;overflow-x:auto;scroll-padding-inline:22px;scrollbar-width:none}
.sen-ac-src li{flex:1 0 164px;min-width:0;max-width:220px;padding:9px 11px;border:1px solid var(--sen-ac-line);border-radius:12px;font-size:12.5px;line-height:1.35;animation:sen-ac-rise .45s cubic-bezier(.16,1,.3,1) both;animation-delay:calc(var(--i) * 80ms);transition:border-color .2s,background .2s}
.sen-ac-src li[data-hot]{border-color:var(--sen-ac-accent);background:color-mix(in oklab,var(--sen-ac-accent) 7%,transparent)}
.sen-ac-site{display:flex;align-items:center;gap:6px;min-width:0;color:var(--sen-ac-dim)}
.sen-ac-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sen-ac-fav{display:grid;place-items:center;flex:none;width:16px;height:16px;border-radius:5px;background:hsl(var(--h) 55% 46%);color:#fff;font-size:9px;font-weight:700;text-transform:uppercase}
.sen-ac-site i{flex:none;margin-left:auto;font-style:normal;font-variant-numeric:tabular-nums}
.sen-ac-ttl{margin-top:4px;font-weight:550;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.sen-ac-body{margin:0;min-height:3.2em}
.sen-ac-w{animation:sen-ac-in .5s ease both}
.sen-ac-n{display:inline-grid;place-items:center;min-width:1.5em;height:1.5em;margin:0 .15em;padding:0 .35em;border:0;border-radius:999px;vertical-align:.12em;background:color-mix(in oklab,currentColor 9%,transparent);color:inherit;font:600 .68em/1 inherit;font-variant-numeric:tabular-nums;cursor:pointer;transition:background .15s,color .15s}
.sen-ac-n:hover,.sen-ac-n:focus-visible{background:var(--sen-ac-accent);color:#fff;outline:none}
.sen-ac-caret{display:inline-block;width:.5em;height:.5em;margin-left:.2em;border-radius:50%;background:var(--sen-ac-accent);vertical-align:.05em;animation:sen-ac-pulse 1s ease-in-out infinite}
.sen-ac-bar{display:flex;flex-wrap:wrap;align-items:center;gap:2px;margin-top:14px;padding-top:10px;border-top:1px solid var(--sen-ac-line);animation:sen-ac-in .4s ease both}
.sen-ac-btn{display:inline-flex;flex:none;align-items:center;gap:6px;height:32px;padding:0 10px;white-space:nowrap;border:0;border-radius:999px;background:none;color:var(--sen-ac-dim);font:500 13px/1 inherit;cursor:pointer;transition:background .15s,color .15s}
.sen-ac-btn:hover{background:color-mix(in oklab,currentColor 7%,transparent);color:inherit}
.sen-ac-btn:focus-visible{outline:2px solid var(--sen-ac-accent);outline-offset:1px}
.sen-ac-btn[aria-pressed=true]{color:var(--sen-ac-accent)}
.sen-ac-btn svg{flex:none;width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.sen-ac-sp{flex:1;min-width:0}
@container (max-width:300px){.sen-ac-btn{gap:4px;padding:0 6px;font-size:12.5px}.sen-ac-bar{gap:0}}
.sen-ac-why{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:10px;font-size:13px;animation:sen-ac-rise .35s cubic-bezier(.16,1,.3,1) both}
.sen-ac-why span{margin-right:4px;color:var(--sen-ac-dim)}
.sen-ac-chip{height:28px;padding:0 11px;border:1px solid var(--sen-ac-line);border-radius:999px;background:none;color:inherit;font:inherit;cursor:pointer;transition:border-color .15s,background .15s}
.sen-ac-chip:hover{border-color:currentColor}
.sen-ac-chip[aria-pressed=true]{border-color:var(--sen-ac-accent);background:var(--sen-ac-accent);color:#fff}
.sen-ac-thanks{color:var(--sen-ac-dim);font-size:13px}
.sen-ac-next{display:grid;gap:2px;margin:12px 0 0;padding:0;list-style:none}
.sen-ac-next button{display:flex;align-items:center;gap:10px;width:100%;padding:9px 4px;border:0;border-top:1px solid var(--sen-ac-line);background:none;color:inherit;font:inherit;font-size:14px;text-align:left;cursor:pointer;animation:sen-ac-rise .45s cubic-bezier(.16,1,.3,1) both;animation-delay:calc(var(--i) * 70ms)}
.sen-ac-next button:hover{color:var(--sen-ac-accent)}
.sen-ac-next button:focus-visible{outline:2px solid var(--sen-ac-accent);outline-offset:-2px;border-radius:8px}
.sen-ac-next svg{flex:none;width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;opacity:.5}
.sen-ac-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
@keyframes sen-ac-in{from{opacity:0;filter:blur(3px)}}
@keyframes sen-ac-rise{from{opacity:0;transform:translateY(6px)}}
@keyframes sen-ac-pulse{50%{transform:scale(.6);opacity:.5}}
@media (prefers-reduced-motion:reduce){.sen-ac *{animation:none!important;transition:none!important}}
`

export type AnswerSource = {
  /** Title of the page. */
  title: string
  /** Site name shown with its initial. */
  site: string
  /** Where the source opens. */
  url?: string
}

export type AnswerCardProps = {
  /** The question, as a heading. */
  question?: ReactNode
  /** The answer. Write [1], [2]… where a claim comes from a source; they become marks. */
  answer: string
  /** The sources, in the order of their numbers. */
  sources?: AnswerSource[]
  /** Questions offered after the answer. */
  followUps?: string[]
  /** Milliseconds per word while streaming. 0 shows the whole answer at once. */
  speed?: number
  /** Colour of the marks, the caret and the chosen rating. */
  accent?: string
  /** Reasons offered after a low rating. */
  reasons?: string[]
  /** Called with the rating and, for a low one, the reason. */
  onRate?: (rating: "up" | "down", reason?: string) => void
  /** Called when the answer is asked for again. The card streams it again. */
  onRetry?: () => void
  /** Called with a follow-up question when one is picked. */
  onFollowUp?: (question: string) => void
  /** Words of the buttons, for other languages. */
  labels?: Partial<Record<"copy" | "copied" | "retry" | "good" | "bad" | "why" | "thanks" | "sources", string>>
  className?: string
  style?: CSSProperties
}

const LABELS = { copy: "Copy", copied: "Copied", retry: "Try again", good: "Good answer", bad: "Bad answer", why: "What went wrong?", thanks: "Thanks, noted.", sources: "Sources" }
const hue = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0; return (h % 12) * 30 }
const words = (s: string) => [...new Intl.Segmenter(undefined, { granularity: "word" }).segment(s)].map((w) => w.segment)

/** The answer cut into words and source marks, in order. */
function parse(text: string) {
  const out: (string | number)[] = []
  for (const part of text.split(/(\[\d+\])/)) {
    const m = /^\[(\d+)\]$/.exec(part)
    if (m) {
      // The mark sits right against its word, like a footnote.
      if (typeof out.at(-1) === "string" && !(out.at(-1) as string).trim()) out.pop()
      out.push(Number(m[1]))
    }
    else if (part) out.push(...words(part))
  }
  return out
}

const Icon = ({ d }: { d: string }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>

export function AnswerCard({ question, answer, sources = [], followUps = [], speed = 38, accent = "#c2255c", reasons = ["Not true", "Missed the point", "Too long", "Old information"], onRate, onRetry, onFollowUp, labels, className, style }: AnswerCardProps) {
  const L = { ...LABELS, ...labels }
  const parts = useMemo(() => parse(answer), [answer])
  const [run, setRun] = useState(0)
  const [shown, setShown] = useState(speed > 0 ? 0 : parts.length)
  const [rate, setRate] = useState<"up" | "down" | null>(null)
  const [why, setWhy] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [hot, setHot] = useState<number | null>(null)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (speed <= 0 || matchMedia("(prefers-reduced-motion: reduce)").matches) { setShown(parts.length); return }
    setShown(0)
    let n = 0, t = 0, live = true, seen = false
    const tick = () => { if (!live) return; n++; setShown(n); if (n < parts.length) t = window.setTimeout(tick, speed * (0.6 + ((n * 7) % 9) / 10)) }
    // Start streaming once the card is in view, so a reader sees it arrive.
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting && !seen) { seen = true; t = window.setTimeout(tick, 300) } })
    if (ref.current) io.observe(ref.current)
    return () => { live = false; clearTimeout(t); io.disconnect() }
  }, [parts, speed, run])

  const done = shown >= parts.length
  const plain = answer.replace(/\s*\[\d+\]/g, "")
  const retry = () => { setRate(null); setWhy(null); setRun((r) => r + 1); onRetry?.() }
  const copy = () => { void navigator.clipboard?.writeText(plain).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1600) }) }
  const choose = (r: "up" | "down") => { setRate(r); setWhy(null); if (r === "up") onRate?.("up") }

  return (
    <div ref={ref} className={`sen-ac${className ? " " + className : ""}`} style={{ "--sen-ac-accent": `var(--sen-ac-a, ${accent})`, ...style } as CSSProperties}>
      <style href="sen-answer-card" precedence="default">{css}</style>
      {question ? <h3 className="sen-ac-q">{question}</h3> : null}
      {sources.length ? (
        <ol className="sen-ac-src" aria-label={L.sources}>
          {sources.map((s, i) => {
            const inner = <>
              <span className="sen-ac-site"><span className="sen-ac-fav" style={{ "--h": hue(s.site) } as CSSProperties} aria-hidden="true">{s.site.replace(/^www\./, "")[0]}</span><span className="sen-ac-name">{s.site}</span><i>{i + 1}</i></span>
              <span className="sen-ac-ttl">{s.title}</span>
            </>
            return <li key={i} data-hot={hot === i + 1 || undefined} style={{ "--i": i } as CSSProperties}>{s.url ? <a href={s.url} target="_blank" rel="noreferrer" style={{ color: "inherit", textDecoration: "none", display: "block" }}>{inner}</a> : inner}</li>
          })}
        </ol>
      ) : null}
      <p className="sen-ac-body" aria-busy={!done}>
        <span className="sen-ac-sr">{plain}</span>
        <span aria-hidden="true">
          {parts.slice(0, shown).map((p, i) => typeof p === "number"
            ? <button key={`${run}-${i}`} type="button" tabIndex={-1} className="sen-ac-n" onMouseEnter={() => setHot(p)} onMouseLeave={() => setHot(null)} onClick={() => setHot(hot === p ? null : p)}>{p}</button>
            : <span key={`${run}-${i}`} className="sen-ac-w">{p}</span>)}
          {!done ? <span className="sen-ac-caret" /> : null}
        </span>
      </p>
      {done ? (
        <>
          <div className="sen-ac-bar">
            <button type="button" className="sen-ac-btn" onClick={copy}><Icon d={copied ? "M5 12.5l4.5 4.5L19 7.5" : "M9 9h10v10H9zM5 15V5h10"} />{copied ? L.copied : L.copy}</button>
            <button type="button" className="sen-ac-btn" onClick={retry}><Icon d="M4 12a8 8 0 0 1 14-5.3M20 4v4h-4M20 12a8 8 0 0 1-14 5.3M4 20v-4h4" />{L.retry}</button>
            <span className="sen-ac-sp" />
            <button type="button" className="sen-ac-btn" aria-pressed={rate === "up"} aria-label={L.good} onClick={() => choose("up")}><Icon d="M7 11v9H4v-9zM7 11l4-8c1.7 0 2.6 1.2 2.3 2.8L12.8 9H19a2 2 0 0 1 2 2.3l-1.2 7A2 2 0 0 1 17.8 20H7" /></button>
            <button type="button" className="sen-ac-btn" aria-pressed={rate === "down"} aria-label={L.bad} onClick={() => choose("down")}><Icon d="M17 13V4h3v9zM17 13l-4 8c-1.7 0-2.6-1.2-2.3-2.8L11.2 15H5a2 2 0 0 1-2-2.3l1.2-7A2 2 0 0 1 6.2 4H17" /></button>
          </div>
          {rate === "down" ? (
            <div className="sen-ac-why" role="group" aria-label={L.why}>
              {why ? <span className="sen-ac-thanks" role="status">{L.thanks}</span> : <>
                <span>{L.why}</span>
                {reasons.map((r) => <button key={r} type="button" className="sen-ac-chip" aria-pressed={why === r} onClick={() => { setWhy(r); onRate?.("down", r) }}>{r}</button>)}
              </>}
            </div>
          ) : rate === "up" ? <div className="sen-ac-why"><span className="sen-ac-thanks" role="status">{L.thanks}</span></div> : null}
          {followUps.length ? (
            <ul className="sen-ac-next">
              {followUps.map((q, i) => <li key={q}><button type="button" style={{ "--i": i } as CSSProperties} onClick={() => onFollowUp?.(q)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5v7a4 4 0 0 0 4 4h10M15 12l4 4-4 4" /></svg>{q}</button></li>)}
            </ul>
          ) : null}
        </>
      ) : null}
    </div>
  )
}
