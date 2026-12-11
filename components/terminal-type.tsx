// Terminal Type: a terminal window that types its commands with a human rhythm and prints the output line by line, with spinners that resolve and a button that copies the commands.
// From SenUI (https://senui.app/components/terminal-type/). MIT.
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react"

/** A string starting with "$ " is typed as a command; any other string is printed. */
export type TerminalLine = string | { cmd: string } | { out: string } | { spin: string; done?: string; ms?: number } | { wait: number }
type Step = { k: "cmd" | "out" | "spin" | "wait"; text: string; done?: string; ms: number }

const steps = (script: TerminalLine[]): Step[] => script.map((l) =>
  typeof l === "string" ? (l.startsWith("$ ") ? { k: "cmd", text: l.slice(2), ms: 0 } : { k: "out", text: l, ms: 0 })
    : "cmd" in l ? { k: "cmd", text: l.cmd, ms: 0 } : "out" in l ? { k: "out", text: l.out, ms: 0 }
      : "spin" in l ? { k: "spin", text: l.spin, done: l.done, ms: l.ms ?? 1400 } : { k: "wait", text: "", ms: l.wait })

// Lines are coloured by how they start, the way CLIs mark them.
const tone = (s: string) => /^[✓✔]/.test(s) ? "var(--sen-tt-ok)" : /^([✗✖×]|error)/i.test(s) ? "#ff7b72" : /^[!⚠]/.test(s) ? "#e3b341" : /^(#|\/\/)/.test(s) ? "rgb(255 255 255 / .45)" : undefined
// A key's delay from a small hash, so the rhythm is the same on every load: quick runs, a pause before a flag.
const gap = (i: number, ch: string) => { const r = ((Math.imul(i + 7, 2654435761) >>> 0) % 1000) / 1000; return (ch === " " ? 60 : ch === "-" ? 90 : 0) + 24 + r * r * 110 }

const css = `
.sen-tt { position: relative; --sen-tt-bg: #0e1116; --sen-tt-ok: var(--sen-tt-accent); display: flex; flex-direction: column; overflow: hidden; border-radius: 12px; background: var(--sen-tt-bg); color: #e6edf3; border: 1px solid rgb(255 255 255 / .1); box-shadow: 0 24px 60px -24px rgb(0 0 0 / .55); font: 13px/1.65 ui-monospace, "SF Mono", Menlo, Consolas, monospace; text-align: left; }
.sen-tt-bar { display: flex; align-items: center; gap: 8px; padding: 9px 10px 9px 14px; background: rgb(255 255 255 / .04); border-bottom: 1px solid rgb(255 255 255 / .07); font-size: 12px; color: rgb(255 255 255 / .55); }
.sen-tt-dot { width: 11px; height: 11px; border-radius: 50%; }
.sen-tt-copy { margin-left: auto; display: inline-flex; align-items: center; gap: 6px; padding: 4px 8px; border: 1px solid rgb(255 255 255 / .12); border-radius: 6px; background: none; color: inherit; font: inherit; cursor: pointer; }
.sen-tt-copy:hover { color: #fff; background: rgb(255 255 255 / .06); }
.sen-tt-copy:focus-visible { outline: 2px solid var(--sen-tt-accent); outline-offset: 2px; }
.sen-tt-body { flex: 1; overflow: auto; padding: 12px 16px 14px; margin: 0; white-space: pre-wrap; word-break: break-word; font: inherit; scrollbar-width: thin; }
.sen-tt-line { min-height: 1.65em; animation: sen-tt-in .18s ease-out; }
.sen-tt-cur { display: inline-block; width: .6em; height: 1.15em; vertical-align: -.2em; background: currentColor; animation: sen-tt-blink 1.05s steps(1) infinite; }
.sen-tt-typing .sen-tt-cur { animation: none; }
.sen-tt-spin { display: inline-block; width: .8em; height: .8em; margin-right: .6em; vertical-align: -.05em; border: 2px solid var(--sen-tt-accent); border-right-color: transparent; border-radius: 50%; animation: sen-tt-turn .7s linear infinite; }
.sen-tt-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
@keyframes sen-tt-blink { 50% { opacity: 0; } }
@keyframes sen-tt-turn { to { transform: rotate(1turn); } }
@keyframes sen-tt-in { from { opacity: 0; transform: translateY(3px); } }
@media (prefers-reduced-motion: reduce) { .sen-tt-cur, .sen-tt-line { animation: none; } }
`

export type TerminalTypeProps = {
  /** The session, top to bottom. "$ npm i" is typed; other strings print; { spin, done, ms } shows a spinner that turns into its done line; { wait } pauses. */
  script: TerminalLine[]
  /** Title in the window bar. */
  title?: string
  /** What stands before each command. */
  prompt?: string
  /** Colour of the prompt, the spinner and lines starting with ✓. */
  accent?: string
  /** Show the button that copies every command. */
  copy?: boolean
  /** Start over after a pause at the end. */
  loop?: boolean
  /** Wait until on screen to start, and start over each time it comes back into view. */
  inView?: boolean
  /** Multiplies typing and printing speed. */
  speed?: number
  className?: string
  style?: CSSProperties
}

export function TerminalType({ script, title = "zsh", prompt = "❯", accent = "#7ee0a1", copy = true, loop = false, inView = true, speed = 1, className, style }: TerminalTypeProps) {
  // Keyed by content, so a script written inline does not restart the session on every render.
  const key = JSON.stringify(script)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const list = useMemo(() => steps(script), [key])
  const end = list.length
  // at: steps finished; ch: letters of the current command typed so far. Before the page wakes up, all is done.
  const [pos, setPos] = useState({ at: end, ch: 0 })
  const [seen, setSeen] = useState(!inView)
  const [copied, setCopied] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const body = useRef<HTMLPreElement>(null)
  const calm = useRef(false)

  useLayoutEffect(() => {
    calm.current = matchMedia("(prefers-reduced-motion: reduce)").matches
    setPos({ at: calm.current ? end : 0, ch: 0 })
  }, [end, list])

  useEffect(() => {
    if (!inView || !root.current) return
    const io = new IntersectionObserver(([e]) => {
      setSeen(e.isIntersecting)
      // Back in view after it finished: play it again from the top.
      if (e.isIntersecting && !calm.current) setPos((p) => (p.at >= end ? { at: 0, ch: 0 } : p))
    }, { threshold: 0.3 })
    io.observe(root.current)
    return () => io.disconnect()
  }, [inView, end])

  useEffect(() => {
    if (!seen || calm.current) return
    const { at, ch } = pos, s = list[at]
    let wait: number, next = { at: at + 1, ch: 0 }
    if (!s) { if (!loop) return; wait = 2600; next = { at: 0, ch: 0 } }
    else if (s.k === "cmd" && ch < s.text.length) { wait = (ch ? gap(at * 97 + ch, s.text[ch]) : 450); next = { at, ch: ch + 1 } }
    else wait = s.k === "cmd" ? 420 : s.k === "out" ? (list[at - 1]?.k === "cmd" ? 160 : 55) : s.ms
    const id = setTimeout(() => setPos(next), wait / speed)
    return () => clearTimeout(id)
  }, [pos, seen, list, loop, speed])

  useEffect(() => { const b = body.current; if (b) b.scrollTop = b.scrollHeight }, [pos])
  useEffect(() => { if (!copied) return; const id = setTimeout(() => setCopied(false), 1600); return () => clearTimeout(id) }, [copied])

  const cmds = list.filter((s) => s.k === "cmd").map((s) => s.text).join("\n")
  const P = <span style={{ color: "var(--sen-tt-accent)", marginRight: ".6em" }}>{prompt}</span>
  const cur = <span className="sen-tt-cur" />
  const { at, ch } = pos
  const now = list[at]
  return (
    <div ref={root} role="group" aria-label={title} className={`sen-tt${now?.k === "cmd" && ch > 0 ? " sen-tt-typing" : ""}${className ? " " + className : ""}`} style={{ "--sen-tt-accent": accent, ...style } as CSSProperties}>
      <style href="sen-terminal-type" precedence="default">{css}</style>
      <div className="sen-tt-bar">
        <i className="sen-tt-dot" style={{ background: "#ff5f57" }} /><i className="sen-tt-dot" style={{ background: "#febc2e" }} /><i className="sen-tt-dot" style={{ background: "#28c840" }} />
        <span style={{ marginLeft: 8 }}>{title}</span>
        {copy && cmds && (
          <button type="button" className="sen-tt-copy" aria-label={copied ? "Copied" : "Copy commands"}
            onClick={() => { navigator.clipboard?.writeText(cmds).then(() => setCopied(true), () => {}) }}>
            <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              {copied ? <path d="M3 8.5l3 3 7-7" strokeLinecap="round" strokeLinejoin="round" /> : <><rect x="5.5" y="5.5" width="8" height="8" rx="1.5" /><path d="M10.5 3.5v-1h-8v8h1" /></>}
            </svg>
            {copied ? "Copied" : "Copy"}
          </button>
        )}
      </div>
      <pre ref={body} className="sen-tt-body" aria-hidden="true">
        {list.slice(0, Math.min(at + 1, end)).map((s, i) => {
          const live = i === at
          if (s.k === "wait" || (live && s.k === "out")) return null
          if (s.k === "cmd") return <div key={i} className="sen-tt-line">{P}{live ? s.text.slice(0, ch) : s.text}{live && cur}</div>
          if (s.k === "spin") return live
            ? <div key={i} className="sen-tt-line"><span className="sen-tt-spin" />{s.text}</div>
            : <div key={i} className="sen-tt-line" style={{ color: tone(s.done ?? "✓") }}>{s.done ?? `✓ ${s.text}`}</div>
          return <div key={i} className="sen-tt-line" style={{ color: tone(s.text) }}>{s.text}</div>
        })}
        {(!now || now.k === "wait") && <div className="sen-tt-line">{P}{cur}</div>}
      </pre>
      <div className="sen-tt-sr">{list.map((s) => (s.k === "cmd" ? `${prompt} ${s.text}` : s.k === "spin" ? s.done ?? s.text : s.text)).filter(Boolean).join("\n")}</div>
    </div>
  )
}
