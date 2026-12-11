// NotebookPaper: the paper of a Vietnamese school exercise book (vở ô ly). Big squares in violet, each split into fine ô ly rows, a red margin line on the left, and whatever you put inside is written on the lines.
// From SenUI (https://senui.app/components/notebook-paper/), first published in vnlogos Studio. MIT.
import type { CSSProperties, ReactNode } from "react"

export type NotebookPaperGrid = {
  /** Side of one big square in px. */
  cell?: number
  /** How many ô ly rows each big square is split into. */
  rows?: number
  /** Colour of the grid lines. */
  color?: string
  /** Distance from the left edge to the red margin line in px. Three squares by default. */
  margin?: number
  /** Colour of the margin line. */
  marginColor?: string
  /** Moves the horizontal lines down by this many px, to line them up with text. */
  offsetY?: number
}

/** The grid on its own, as CSS background layers you can put on any element. */
export function voOLyBackground({ cell = 24, rows = 4, color = "#8f78c4", margin = cell * 3, marginColor = "#e0525b", offsetY = 0 }: NotebookPaperGrid = {}): CSSProperties {
  // The fine rows are the same ink as the squares, only fainter, as they are printed.
  const thin = `color-mix(in srgb, ${color} 42%, transparent)`
  const y = `${((offsetY % cell) + cell) % cell}px`
  return {
    backgroundImage: [
      `linear-gradient(to right, transparent ${margin}px, ${marginColor} ${margin}px, ${marginColor} ${margin + 1.5}px, transparent ${margin + 1.5}px)`,
      `repeating-linear-gradient(to right, ${color} 0 1px, transparent 1px ${cell}px)`,
      `repeating-linear-gradient(to bottom, ${color} 0 1px, transparent 1px ${cell}px)`,
      `repeating-linear-gradient(to bottom, ${thin} 0 1px, transparent 1px ${cell / rows}px)`,
    ].join(", "),
    // The vertical lines start from the margin so the red line falls on one of them.
    backgroundPosition: `0 0, ${margin % cell}px 0, 0 ${y}, 0 ${y}`,
  }
}

export type NotebookPaperProps = NotebookPaperGrid & {
  /** Colour of the paper. */
  paper?: string
  /** Colour of the writing. */
  ink?: string
  /** How many big squares one line of text takes. Two leaves room for tall letters and tails. */
  lineSpan?: number
  /** Where the baseline sits below the middle of a text line, in font sizes. Tune it if your font sits off the line. */
  baseline?: number
  /** Text written on the page. Use elements without vertical margins so every line stays on the grid. */
  children?: ReactNode
  className?: string
  style?: CSSProperties
}

const css = `.sen-vo-o-ly-text > * { margin-block: 0; }`

export function NotebookPaper({ cell = 24, rows = 4, color = "#8f78c4", margin = cell * 3, marginColor = "#e0525b", paper = "#fdfcf6", ink = "#2c3b98", lineSpan = 2, baseline = 0.35, children, className, style }: NotebookPaperProps) {
  const pad = cell
  // Lowercase letters are two ô ly tall in a Vietnamese copybook, so the font size is one big square.
  const line = lineSpan * cell
  const offsetY = pad + line / 2 + baseline * cell
  return (
    <div className={className} style={{ position: "relative", overflow: "hidden", backgroundColor: paper, ...voOLyBackground({ cell, rows, color, margin, marginColor, offsetY }), ...style }}>
      <style href="sen-vo-o-ly" precedence="default">{css}</style>
      {children !== undefined && (
        <div className="sen-vo-o-ly-text" style={{ padding: `${pad}px ${cell}px ${pad}px ${margin + cell * 0.5}px`, color: ink, fontSize: cell, lineHeight: `${line}px` }}>
          {children}
        </div>
      )}
    </div>
  )
}
