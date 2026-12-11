// Morph Dialog: a card that grows into a dialog, its picture and title moving into place, and shrinks back into the card when it closes.
// From SenUI (https://senui.app/components/morph-dialog/). MIT.
import { useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react"

type Doc = Document & { startViewTransition?: (update: () => Promise<void>) => { finished: Promise<void> } }

// The View Transitions API does the morph where it exists; the "fit" class keeps a box's picture filling it while it changes shape.
const css = `
.sen-morph-card,.sen-morph-dlg{box-sizing:border-box;border-radius:var(--sen-morph-r);background:#fff;background:light-dark(#fff,#1e1c1a);color:#1c1917;color:light-dark(#1c1917,#f4f1ec);text-align:left}
.sen-morph-card{display:flex;flex-direction:column;width:100%;padding:0;margin:0;overflow:hidden;font:inherit;cursor:pointer;border:1px solid color-mix(in srgb,currentColor 10%,transparent);box-shadow:0 1px 2px rgb(0 0 0/.06),0 10px 28px -14px rgb(0 0 0/.3);transition:translate .25s,box-shadow .25s}
.sen-morph-card:hover{translate:0 -2px;box-shadow:0 1px 2px rgb(0 0 0/.06),0 18px 36px -14px rgb(0 0 0/.35)}
.sen-morph-card:focus-visible{outline:2px solid currentColor;outline-offset:3px}
.sen-morph-card[data-open]{visibility:hidden}
.sen-morph-dlg{position:fixed;width:min(var(--sen-morph-w),calc(100vw - 32px));max-width:none;max-height:calc(100dvh - 32px);padding:0;border:0;overflow:auto;transform-origin:0 0;box-shadow:0 30px 80px -20px rgb(0 0 0/.5)}
.sen-morph-dlg::backdrop{background:rgb(12 10 8/.45);backdrop-filter:blur(4px);transition:opacity .3s}
@starting-style{.sen-morph-dlg[open]::backdrop{opacity:0}}
.sen-morph-media{display:block;height:var(--sen-morph-h);overflow:hidden}
.sen-morph-dlg .sen-morph-media{height:calc(var(--sen-morph-h)*1.7)}
.sen-morph-media>*{display:block;width:100%;height:100%;object-fit:cover}
.sen-morph-body{display:block;padding:16px 18px 18px}
.sen-morph-dlg .sen-morph-body{padding:22px 26px 26px}
.sen-morph-title{display:block;width:fit-content;margin:0;font-size:17px;font-weight:650;line-height:1.25;letter-spacing:-.01em}
.sen-morph-dlg .sen-morph-title{font-size:26px;letter-spacing:-.02em}
.sen-morph-sub{display:block;margin-top:4px;font-size:14px;opacity:.65}
.sen-morph-more{margin-top:10px;font-size:15px;line-height:1.6}
.sen-morph-x{position:absolute;z-index:1;top:12px;right:12px;display:grid;place-items:center;width:34px;height:34px;padding:0;border:0;border-radius:50%;background:rgb(0 0 0/.42);color:#fff;cursor:pointer;backdrop-filter:blur(6px)}
.sen-morph-x:focus-visible{outline:2px solid #fff;outline-offset:2px}
/* Names only during this bit's own transition, and only on the side that shows: the card when closed, the dialog when open. */
.sen-morph[data-vt] .sen-morph-card:not([data-open]),.sen-morph[data-vt] .sen-morph-dlg[open]{view-transition-name:var(--sen-morph-nb);view-transition-class:sen-morph-fit}
.sen-morph[data-vt] .sen-morph-card:not([data-open]) .sen-morph-media,.sen-morph[data-vt] .sen-morph-dlg[open] .sen-morph-media{view-transition-name:var(--sen-morph-nm);view-transition-class:sen-morph-fit}
.sen-morph[data-vt] .sen-morph-card:not([data-open]) .sen-morph-title,.sen-morph[data-vt] .sen-morph-dlg[open] .sen-morph-title{view-transition-name:var(--sen-morph-nt)}
html.sen-morph-run::view-transition-group(*){animation-duration:var(--sen-morph-t);animation-timing-function:cubic-bezier(.32,.72,0,1)}
html.sen-morph-run::view-transition-old(*),html.sen-morph-run::view-transition-new(*){animation-duration:calc(var(--sen-morph-t)*.6)}
html.sen-morph-run::view-transition-group(*.sen-morph-fit){overflow:hidden}
html.sen-morph-run::view-transition-old(*.sen-morph-fit),html.sen-morph-run::view-transition-new(*.sen-morph-fit){height:100%;object-fit:cover;object-position:top}
@media (prefers-reduced-motion:reduce){.sen-morph-card,.sen-morph-dlg::backdrop{transition:none}}
`

export type MorphDialogProps = {
  /** The heading: on the card, and as the dialog's title. */
  title: string
  /** A picture at the top of both; it grows with the card. An img or svg fills it. */
  media?: ReactNode
  /** A line or two under the title on the card only. */
  card?: ReactNode
  /** What the dialog adds below the title. */
  children?: ReactNode
  /** Height of the picture on the card in px; the dialog's is 1.7 times it. */
  mediaHeight?: number
  /** Widest the dialog gets, in px. */
  width?: number
  /** Corner radius of the card and the dialog, in px. */
  radius?: number
  /** Multiplies the speed of the morph. */
  speed?: number
  /** Label of the close button for screen readers. */
  closeLabel?: string
  className?: string
  style?: CSSProperties
}

export function MorphDialog({ title, media, card, children, mediaHeight = 150, width = 520, radius = 20, speed = 1, closeLabel = "Close", className, style }: MorphDialogProps) {
  const [open, setOpen] = useState(false)
  const vt = `sen-morph-${useId().replace(/[^\w-]/g, "")}`
  const wrap = useRef<HTMLDivElement>(null), btn = useRef<HTMLButtonElement>(null), dlg = useRef<HTMLDialogElement>(null)
  const done = useRef<() => void>(undefined), from = useRef<DOMRect | null>(null), used = useRef(false)
  const t = 480 / speed, ease = "cubic-bezier(.32,.72,0,1)"
  const flipFrom = (a: DOMRect, b: DOMRect) => `translate(${a.left - b.left}px,${a.top - b.top}px) scale(${a.width / b.width},${a.height / b.height})`

  useLayoutEffect(() => {
    const d = dlg.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) { d.close(); d.getAnimations().forEach((a) => a.cancel()) }
    const f = from.current
    from.current = null
    if (open && f) d.animate([{ transform: flipFrom(f, d.getBoundingClientRect()), opacity: 0.5 }, { transform: "none", opacity: 1 }], { duration: t, easing: ease })
    if (!open && used.current) btn.current?.focus({ preventScroll: true })
    done.current?.()
    done.current = undefined
  }, [open]) // eslint-disable-line react-hooks/exhaustive-deps

  const toggle = (next: boolean) => {
    const doc = document as Doc, root = document.documentElement
    used.current = true
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return setOpen(next)
    if (doc.startViewTransition) {
      // Names go on right before the old picture is taken and come off when it ends, so other transitions on the page never see them.
      wrap.current!.dataset.vt = ""
      root.classList.add("sen-morph-run")
      root.style.setProperty("--sen-morph-t", `${t}ms`)
      // The new picture is taken once React has drawn the change: the promise resolves in the layout effect.
      doc.startViewTransition(() => new Promise<void>((res) => { done.current = res; setOpen(next); window.setTimeout(res, 400) }))
        .finished.finally(() => { delete wrap.current?.dataset.vt; root.classList.remove("sen-morph-run"); root.style.removeProperty("--sen-morph-t") })
      return
    }
    // No View Transitions: FLIP the dialog box from the card's rectangle and back.
    if (next) { from.current = btn.current!.getBoundingClientRect(); setOpen(true); return }
    const d = dlg.current!
    d.animate([{ transform: "none", opacity: 1 }, { transform: flipFrom(btn.current!.getBoundingClientRect(), d.getBoundingClientRect()), opacity: 0 }], { duration: t * 0.8, easing: ease, fill: "forwards" })
      .finished.then(() => setOpen(false), () => {})
  }

  return (
    <div ref={wrap} className={`sen-morph ${className ?? ""}`} style={{ "--sen-morph-nb": `${vt}-b`, "--sen-morph-nm": `${vt}-m`, "--sen-morph-nt": `${vt}-t`, "--sen-morph-r": `${radius}px`, "--sen-morph-w": `${width}px`, "--sen-morph-h": `${mediaHeight}px`, ...style } as CSSProperties}>
      <style href="sen-morph-dialog" precedence="default">{css}</style>
      <button ref={btn} type="button" className="sen-morph-card" aria-haspopup="dialog" aria-expanded={open} data-open={open || undefined} onClick={() => toggle(true)}>
        {media && <span className="sen-morph-media">{media}</span>}
        <span className="sen-morph-body">
          <span className="sen-morph-title">{title}</span>
          {card && <span className="sen-morph-sub">{card}</span>}
        </span>
      </button>
      <dialog ref={dlg} className="sen-morph-dlg" aria-labelledby={`${vt}-h`}
        onCancel={(e) => { e.preventDefault(); toggle(false) }} onClick={(e) => { if (e.target === e.currentTarget) toggle(false) }}>
        <button type="button" className="sen-morph-x" aria-label={closeLabel} onClick={() => toggle(false)}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
        {media && <div className="sen-morph-media">{media}</div>}
        <div className="sen-morph-body">
          <h2 id={`${vt}-h`} className="sen-morph-title">{title}</h2>
          {children && <div className="sen-morph-more">{children}</div>}
        </div>
      </dialog>
    </div>
  )
}
