// Citation Chips: numbered source chips inside a paragraph; hovering or focusing one shows a card with the page title, site and snippet, kept inside the screen.
// From SenUI (https://senui.app/components/citation-chips/). MIT.
import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties } from "react"

const css = `
.sen-cite{display:inline-flex;align-items:center;justify-content:center;gap:.35em;min-width:1.55em;height:1.55em;box-sizing:border-box;margin:0 .1em;padding:0 .42em;border-radius:999px;vertical-align:.14em;background:color-mix(in oklab,currentColor 9%,transparent);color:inherit;font-size:.68em;font-weight:600;line-height:1;text-decoration:none;text-indent:0;font-variant-numeric:tabular-nums;cursor:pointer;transition:background .15s,transform .2s cubic-bezier(.3,1.5,.5,1)}
.sen-cite[data-site]{max-width:14em;font-weight:500}
.sen-cite[data-site] b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:inherit}
.sen-cite:hover,.sen-cite[data-open]{background:color-mix(in oklab,var(--sen-cite-color) 24%,transparent);transform:translateY(-1px)}
.sen-cite:focus-visible{outline:2px solid currentColor;outline-offset:1px}
.sen-cite-card{position:fixed;inset:auto;margin:0;z-index:2147483000;box-sizing:border-box;width:min(300px,calc(100vw - 16px));padding:12px 14px 13px;border:1px solid color-mix(in oklab,var(--sen-cite-ink,CanvasText) 12%,transparent);border-radius:12px;background:var(--sen-cite-bg,Canvas);color:var(--sen-cite-ink,CanvasText);box-shadow:0 14px 34px -10px rgba(0,0,0,.3),0 2px 6px rgba(0,0,0,.08);font-size:13px;font-weight:400;line-height:1.45;text-align:left;overflow:visible;animation:sen-cite-in .2s cubic-bezier(.2,.8,.3,1) both}
.sen-cite-card[data-side=b]{animation-name:sen-cite-down}
.sen-cite-site{display:flex;align-items:center;gap:7px;font-size:12px;opacity:.65}
.sen-cite-fav{display:grid;place-items:center;width:18px;height:18px;border-radius:5px;background:var(--sen-cite-color);color:#fff;font-size:10px;font-weight:700;text-transform:uppercase;opacity:.9}
.sen-cite-site span:last-child{margin-left:auto;font-variant-numeric:tabular-nums}
.sen-cite-title{margin-top:7px;font-weight:600;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.sen-cite-snip{margin:5px 0 0;opacity:.72;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
@keyframes sen-cite-in{from{opacity:0;transform:translateY(5px) scale(.97)}}
@keyframes sen-cite-down{from{opacity:0;transform:translateY(-5px) scale(.97)}}
@media (prefers-reduced-motion:reduce){.sen-cite,.sen-cite-card{animation:none!important;transition:none!important}}
`

export type Source = {
  /** Title of the page. */
  title: string
  /** Where the chip links to. */
  url?: string
  /** Site name. Left out, it is taken from the url. */
  site?: string
  /** A sentence or two from the page. */
  snippet?: string
}

const host = (url?: string) => { try { return url ? new URL(url).hostname.replace(/^www\./, "") : "" } catch { return "" } }

export type CiteProps = {
  /** The number on the chip. */
  n: number
  /** The page it points to. */
  source: Source
  /** Show the number, or the site name. */
  show?: "number" | "site"
  /** Tint of the chip on hover and of the card's site badge. */
  color?: string
  className?: string
  style?: CSSProperties
}

/** One chip. Citations makes these from [1] markers; use it on its own anywhere in text. */
export function Cite({ n, source, show = "number", color = "currentColor", className, style }: CiteProps) {
  const [open, setOpen] = useState(false)
  const chip = useRef<HTMLAnchorElement>(null)
  const card = useRef<HTMLDivElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const touch = useRef(false)
  const id = "sen-cite" + useId()
  const site = source.site || host(source.url)
  const later = (v: boolean, ms: number) => { clearTimeout(timer.current); timer.current = setTimeout(() => setOpen(v), ms) }
  useEffect(() => () => clearTimeout(timer.current), [])

  // The card lives in the top layer (popover), so no overflow or stacking around the text can clip it.
  // It sits above the chip, or below when there is no room, and slides sideways to stay on screen.
  useLayoutEffect(() => {
    const c = card.current, a = chip.current
    if (!open || !c || !a) return
    try { c.showPopover() } catch { /* no popover support: it is still a fixed box */ }
    const place = () => {
      const r = a.getBoundingClientRect(), w = c.offsetWidth, h = c.offsetHeight, vw = document.documentElement.clientWidth
      const below = r.top - h - 10 < 8
      c.style.left = Math.max(8, Math.min(r.left + r.width / 2 - w / 2, vw - w - 8)) + "px"
      c.style.top = (below ? r.bottom + 8 : r.top - h - 8) + "px"
      c.dataset.side = below ? "b" : "t"
    }
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false) }
    place()
    addEventListener("scroll", place, true); addEventListener("resize", place); addEventListener("keydown", key)
    return () => { removeEventListener("scroll", place, true); removeEventListener("resize", place); removeEventListener("keydown", key) }
  }, [open])

  return (
    <>
      <a ref={chip} className={"sen-cite " + (className ?? "")} href={source.url} target={source.url ? "_blank" : undefined} rel="noreferrer" tabIndex={0}
        role={source.url ? undefined : "button"} aria-label={`Source ${n}: ${source.title}${site ? ", " + site : ""}`} aria-describedby={open ? id : undefined}
        data-open={open || undefined} data-site={show === "site" || undefined} style={{ "--sen-cite-color": color, ...style } as CSSProperties}
        onPointerDown={(e) => { touch.current = e.pointerType !== "mouse" }}
        onPointerEnter={(e) => { if (e.pointerType === "mouse") later(true, 120) }} onPointerLeave={(e) => { if (e.pointerType === "mouse") later(false, 180) }}
        onFocus={() => { clearTimeout(timer.current); setOpen(true) }} onBlur={() => later(false, 120)}
        // On a touch screen the first tap shows the card and the second follows the link.
        onClick={(e) => { if ((touch.current && !open) || !source.url) { e.preventDefault(); setOpen(true) } }}>
        <style href="sen-citation-chips" precedence="default">{css}</style>
        {show === "site" && site ? <b>{site}</b> : n}
      </a>
      {open && (
        <div ref={card} id={id} popover="manual" role="tooltip" className="sen-cite-card" style={{ "--sen-cite-color": color === "currentColor" ? "#6b6b6b" : color } as CSSProperties}
          onPointerEnter={() => clearTimeout(timer.current)} onPointerLeave={() => later(false, 180)}>
          <div className="sen-cite-site"><span className="sen-cite-fav" aria-hidden="true">{(site || source.title).slice(0, 1)}</span><span>{site}</span><span>{n}</span></div>
          <div className="sen-cite-title">{source.title}</div>
          {source.snippet && <p className="sen-cite-snip">{source.snippet}</p>}
        </div>
      )}
    </>
  )
}

export type CitationsProps = {
  /** The text, with markers like [1] or [2, 3] where the sources go. */
  text: string
  /** The sources; [1] is the first. */
  sources: Source[]
  /** Show the number, or the site name. */
  show?: "number" | "site"
  /** Tint of the chips on hover and of the card's site badge. */
  color?: string
  /** The element to render. */
  as?: "p" | "div" | "span" | "li" | "blockquote"
  className?: string
  style?: CSSProperties
}

export function Citations({ text, sources, show, color, as: Tag = "p", className, style }: CitationsProps) {
  return (
    <Tag className={className} style={style}>
      {text.split(/\[(\d+(?:\s*,\s*\d+)*)\]/).map((part, i) => i % 2 === 0 ? part
        : part.split(",").map((x) => { const k = Number(x), s = sources[k - 1]; return s ? <Cite key={i + "-" + k} n={k} source={s} show={show} color={color} /> : `[${x.trim()}]` }))}
    </Tag>
  )
}
