// Neon Sign: a street-shop sign that buzzes and flickers.
import type { CSSProperties } from "react"
export type NeonSignProps = { text?: string; color?: string; flicker?: number; className?: string; style?: CSSProperties }

export function NeonSign({ text = "PHỞ · CÀ PHÊ", color = "#ff4d5e", flicker = 1, className, style }: NeonSignProps) {
  return (
    <div className={className} style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", background: "radial-gradient(#231a18,#0f0b0a)", padding: 24, containerType: "size", ...style }}>
      <style>{`@keyframes sen-neon{0%,18%,22%,62%,66%,100%{opacity:1}20%,64%{opacity:.35}}
@media (prefers-reduced-motion:reduce){.sen-neon{animation:none!important}}`}</style>
      <span
        className="sen-neon"
        style={{
          // One framed block, never a frame per line: the type follows the box the sign sits in (its
          // width and its height), and a long text wraps into balanced lines inside the tube.
          display: "inline-block", maxWidth: "100%", boxSizing: "border-box", textAlign: "center", textWrap: "balance",
          color: "#fff5f5", padding: "0.3em 0.7em", border: `3px solid ${color}`, borderRadius: 14,
          font: "700 clamp(16px,min(9cqw,18cqh),64px)/1.15 'Be Vietnam Pro',system-ui,sans-serif", letterSpacing: "0.04em",
          textShadow: `0 0 6px ${color},0 0 18px ${color},0 0 42px ${color}`,
          boxShadow: `0 0 12px ${color},inset 0 0 12px ${color}`,
          animation: flicker > 0 ? `sen-neon ${4 / flicker}s linear infinite` : "none",
        }}
      >
        {text}
      </span>
    </div>
  )
}
