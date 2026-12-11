// Tone Split Text: letters rise in one by one, and accented letters stay whole.
import type { CSSProperties } from "react"
// Splits by grapheme, so "ế" or "ữ" never lose their marks the way a per-character split does.
export type ToneSplitTextProps = { text?: string; stagger?: number; duration?: number; color?: string; className?: string; style?: CSSProperties }

export function ToneSplitText({ text = "Xin chào, thế giới", stagger = 45, duration = 600, color = "#f6efe2", className, style }: ToneSplitTextProps) {
  // Words, each cut into graphemes. A word stays on one line; lines only break between words.
  const graphemes = new Intl.Segmenter(undefined, { granularity: "grapheme" })
  const words = text.normalize("NFC").split(/(\s+)/).filter(Boolean).map((w) => Array.from(graphemes.segment(w), (s) => s.segment))
  let n = 0
  return (
    <div className={className} style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", background: "#191512", padding: 24, containerType: "size", ...style }}>
      <style>{`@keyframes sen-up{from{opacity:0;transform:translateY(.6em) rotate(6deg)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.sen-glyph{animation:none!important}}`}</style>
      <p aria-label={text} style={{ margin: 0, color, font: "600 clamp(18px,min(8.5cqw,17cqh),64px)/1.25 'Be Vietnam Pro',system-ui,sans-serif", textAlign: "center", textWrap: "balance", maxWidth: "100%" }}>
        {words.map((w, wi) => /^\s/.test(w[0]) ? " " : (
          <span key={wi} aria-hidden="true" style={{ display: "inline-block", whiteSpace: "nowrap" }}>
            {w.map((g) => {
              const i = n++
              return <span key={i} className="sen-glyph" style={{ display: "inline-block", whiteSpace: "pre", animation: `sen-up ${duration}ms cubic-bezier(.2,.8,.2,1) ${i * stagger}ms both` }}>{g}</span>
            })}
          </span>
        ))}
      </p>
    </div>
  )
}
