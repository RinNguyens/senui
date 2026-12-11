// RewardCard: the reward card of a Vietnamese nursery school (phiếu bé ngoan). A grid of slots, and each one earned is stamped with a red flower that presses into the paper. A loyalty card.
// From SenUI (https://senui.app/components/reward-card/), first published in vnlogos Studio. MIT.
import { useEffect, useState, type CSSProperties, type ReactNode } from "react"

const css = `
.sen-phieu-be-ngoan-hoa { position: absolute; inset: 6%; rotate: var(--sen-pbn-r); animation: sen-phieu-be-ngoan-in .42s cubic-bezier(.2, .9, .3, 1.3) both; }
.sen-phieu-be-ngoan-hoa::after { content: ""; position: absolute; inset: 0; border-radius: 50%; border: 2px solid var(--sen-pbn-ink); opacity: 0; animation: sen-phieu-be-ngoan-ring .6s ease-out both; animation-delay: inherit; }
@keyframes sen-phieu-be-ngoan-in { 0% { opacity: 0; transform: scale(1.9); } 55% { opacity: 1; transform: scale(.88); } 100% { transform: scale(1); } }
@keyframes sen-phieu-be-ngoan-ring { 0%, 40% { opacity: 0; transform: scale(.7); } 45% { opacity: .55; } 100% { opacity: 0; transform: scale(1.35); } }
@media (prefers-reduced-motion: reduce) { .sen-phieu-be-ngoan-hoa, .sen-phieu-be-ngoan-hoa::after { animation: none; } }
`
const PETALS = [0, 72, 144, 216, 288]

/** One flower stamp. It remembers the delay it was born with, so later renders do not restart it. */
function Hoa({ delay, turn, ink }: { delay: number; turn: number; ink: string }) {
  const [wait] = useState(delay)
  return (
    <svg aria-hidden="true" className="sen-phieu-be-ngoan-hoa" viewBox="-20 -20 40 40" style={{ "--sen-pbn-r": `${turn}deg`, animationDelay: `${wait}ms`, overflow: "visible" } as CSSProperties}>
      {PETALS.map((a) => <path key={a} transform={`rotate(${a})`} d="M0-3C-8-6-9-16 0-19C9-16 8-6 0-3Z" fill={ink} />)}
      {PETALS.map((a) => <path key={a} transform={`rotate(${a})`} d="M0-7V-14" stroke="rgb(255 255 255 / .35)" strokeWidth="1" strokeLinecap="round" />)}
      <circle r="4.6" fill="#f6c443" />
    </svg>
  )
}

export type RewardCardProps = {
  /** How many flowers have been earned. */
  earned?: number
  /** How many slots the card has. */
  total?: number
  /** Slots in a row. */
  columns?: number
  /** The heading. */
  title?: string
  /** Whose card it is, written on the dotted line. */
  name?: string
  /** A line under the grid: what a full card is worth. */
  children?: ReactNode
  /** Colour of the flowers, the heading and the border. */
  color?: string
  /** Colour of the card. */
  paper?: string
  /** The widest the card gets, in px. */
  width?: number
  className?: string
  style?: CSSProperties
}

export function RewardCard({ earned = 3, total = 10, columns = 5, title = "Phiếu bé ngoan", name, children, color = "#d3261c", paper = "#fff8e6", width = 280, className, style }: RewardCardProps) {
  // On first paint the flowers land one after another; one earned later lands at once.
  const [ready, setReady] = useState(false)
  useEffect(() => { setReady(true) }, [])
  const got = Math.max(0, Math.min(total, Math.round(earned)))
  const soft = `color-mix(in srgb, ${color} 45%, transparent)`
  return (
    <div className={className} role="group" aria-label={`${title}: ${got}/${total}`}
      style={{ "--sen-pbn-ink": color, boxSizing: "border-box", width: "100%", maxWidth: width, containerType: "inline-size", borderRadius: 10, background: paper, color: "#3b2a1f", border: `2px solid ${color}`, outline: `1px solid ${soft}`, outlineOffset: -7, boxShadow: "0 10px 24px -14px rgb(0 0 0 / .5)", fontFamily: "system-ui, sans-serif", ...style } as CSSProperties}>
      <style href="sen-phieu-be-ngoan" precedence="default">{css}</style>
      <div style={{ padding: "6.5cqw 7cqw 6cqw" }}>
        <div style={{ textAlign: "center", color, fontWeight: 800, fontSize: "max(11px, 6.4cqw)", letterSpacing: ".1em", textTransform: "uppercase", lineHeight: 1.1 }}>{title}</div>
        {name !== undefined && (
          <div style={{ display: "flex", gap: "1.5cqw", marginTop: "2.5cqw", fontSize: "max(9px, 4cqw)", lineHeight: 1.3 }}>
            <span style={{ opacity: 0.7 }}>Bé:</span>
            <span style={{ flex: 1, borderBottom: `1.5px dotted ${soft}`, fontWeight: 600 }}>{name}</span>
          </div>
        )}
        <div style={{ display: "grid", gridTemplateColumns: `repeat(${Math.max(1, columns)}, 1fr)`, gap: "2.4cqw", marginTop: "4cqw" }}>
          {Array.from({ length: total }, (_, i) => (
            <div key={i} style={{ position: "relative", aspectRatio: "1", borderRadius: "50%", border: `1.5px dashed ${soft}`, display: "grid", placeItems: "center", fontSize: "max(8px, 3.6cqw)", fontWeight: 600, color: soft }}>
              <span aria-hidden="true">{i + 1}</span>
              {i < got && <Hoa delay={ready ? 0 : 120 + i * 90} turn={((i * 47) % 31) - 15} ink={color} />}
            </div>
          ))}
        </div>
        {children !== undefined && <div style={{ marginTop: "4cqw", textAlign: "center", fontSize: "max(9px, 3.8cqw)", lineHeight: 1.35, opacity: 0.8 }}>{children}</div>}
      </div>
    </div>
  )
}
