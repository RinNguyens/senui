// TelexText: text that types itself the way Vietnamese is typed in Telex. "Việt" appears as V, Vi, Vie, Viê, Viêt, Việt, with the keys pressed shown underneath.
// From SenUI (https://senui.app/components/telex-text/), first published in vnlogos Studio. MIT.
import { useEffect, useMemo, useState, type CSSProperties } from "react"

// The key that adds each mark. A circumflex is typed by doubling the letter (aa, ee, oo).
const SHAPE: Record<string, string> = { "̂": "", "̆": "w", "̛": "w" }
const TONE: Record<string, string> = { "́": "s", "̀": "f", "̉": "r", "̃": "x", "̣": "j" }

export type TelexFrame = { text: string; keys: string }

/** Every state one word passes through while it is typed, with the keys pressed so far. */
export function telexFrames(word: string): TelexFrame[] {
  const frames: TelexFrame[] = []
  const out: string[] = []
  let keys = "", tone = "", toneAt = -1
  const push = () => frames.push({ text: out.join(""), keys })
  for (const ch of word.normalize("NFC")) {
    if (ch === "đ" || ch === "Đ") {
      out.push(ch === "đ" ? "d" : "D"); keys += out[out.length - 1]; push()
      out[out.length - 1] = ch; keys += "d"; push()
      continue
    }
    const [base, ...marks] = ch.normalize("NFD")
    out.push(base); keys += base; push()
    for (const m of marks) {
      if (m in TONE) { tone = m; toneAt = out.length - 1 }
      else if (m in SHAPE) { out[out.length - 1] = (out[out.length - 1] + m).normalize("NFC"); keys += SHAPE[m] || base.toLowerCase(); push() }
    }
  }
  // The tone key comes last, as most people type it.
  if (tone) { out[toneAt] = (out[toneAt].normalize("NFD") + tone).normalize("NFC"); keys += TONE[tone]; push() }
  return frames
}

function framesOf(text: string): TelexFrame[] {
  const frames: TelexFrame[] = [{ text: "", keys: "" }]
  let done = ""
  for (const part of text.split(/(\s+)/)) {
    if (!part) continue
    if (/^\s+$/.test(part)) { done += part; frames.push({ text: done, keys: "" }); continue }
    for (const f of telexFrames(part)) frames.push({ text: done + f.text, keys: f.keys })
    done += part
  }
  return frames
}

const css = `
.sen-telex-caret { display: inline-block; width: .06em; height: 1em; margin-left: .04em; vertical-align: -.12em; background: currentColor; animation: sen-telex-blink 1s steps(1) infinite; }
@keyframes sen-telex-blink { 50% { opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .sen-telex-caret { animation: none; opacity: 0; } }
`

export type TelexTextProps = {
  /** What gets typed. Any Vietnamese text. */
  text: string
  /** Milliseconds per key, on average. */
  speed?: number
  /** Milliseconds the finished line stays before it starts over. */
  pause?: number
  loop?: boolean
  /** Show the keys pressed for the word being typed. */
  keys?: boolean
  caret?: boolean
  className?: string
  style?: CSSProperties
}

export function TelexText({ text, speed = 110, pause = 1800, loop = true, keys = true, caret = true, className, style }: TelexTextProps) {
  const frames = useMemo(() => framesOf(text), [text])
  // Before the page wakes up (and for anyone who asked for less motion) the whole line is there.
  const [i, setI] = useState(frames.length - 1)
  const [live, setLive] = useState(false)

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { setI(frames.length - 1); return }
    setLive(true)
    setI(0)
  }, [frames])

  useEffect(() => {
    if (!live) return
    const last = i >= frames.length - 1
    if (last && !loop) return
    // A person does not type evenly: a little faster, a little slower, a breath after each word.
    const wait = last ? pause : speed * (0.55 + Math.random() * 0.9) + (frames[i].keys === "" && i > 0 ? speed * 1.2 : 0)
    const id = setTimeout(() => setI(last ? 0 : i + 1), wait)
    return () => clearTimeout(id)
  }, [i, live, frames, loop, pause, speed])

  const f = frames[Math.min(i, frames.length - 1)]
  return (
    <span className={className} style={{ display: "inline-grid", ...style }} aria-label={text} role="img">
      <style href="sen-telex" precedence="default">{css}</style>
      {/* The finished line holds the space, so nothing below it jumps. */}
      <span aria-hidden="true" style={{ gridArea: "1 / 1", visibility: "hidden" }}>{text}</span>
      <span aria-hidden="true" style={{ gridArea: "1 / 1" }}>
        {f.text}
        {caret && <span className="sen-telex-caret" />}
      </span>
      {keys && (
        <span aria-hidden="true" style={{ display: "flex", gap: ".3em", minHeight: "1.9em", marginTop: ".5em", fontSize: "max(11px, .28em)", fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace", fontWeight: 500, letterSpacing: 0, lineHeight: 1 }}>
          {[...f.keys].map((k, n) => (
            <span key={n} style={{ minWidth: "1.7em", padding: ".4em .3em", textAlign: "center", borderRadius: ".4em", border: "1px solid color-mix(in srgb, currentColor 28%, transparent)", borderBottomWidth: 2, opacity: n === f.keys.length - 1 ? 1 : 0.55 }}>{k}</span>
          ))}
        </span>
      )}
    </span>
  )
}
