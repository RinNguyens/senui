#!/usr/bin/env node
// check: open a page in a real browser at three widths, measure what can be measured, and save
// screenshots for the things that have to be looked at.
//   node check.mjs <url or .html file> [--out .sen-design/check] [--widths 1440,768,390] [--waivers file] [--no-shots]
// Needs Node 22+ and Chrome, Edge or Chromium (set CHROME_PATH if it is somewhere unusual).
// No npm packages: it speaks the DevTools protocol over Node's own WebSocket.
// Last line: "SEN CHECK: PASS", "SEN CHECK: FAIL (…)" or "SEN CHECK: SETUP (…)". Exit 0, 1, 2.
// Rules and how to waive a false one: references/check.md.
import { spawn } from "node:child_process"
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import { pathToFileURL } from "node:url"

const args = process.argv.slice(2)
const opt = (name, fallback) => { const i = args.indexOf(`--${name}`); return i < 0 ? fallback : args[i + 1] }
const target = args.find((a, i) => !a.startsWith("--") && !args[i - 1]?.match(/^--(out|widths|waivers)$/))
const setup = (why) => { console.log(`SEN CHECK: SETUP (${why})`); process.exit(2) }
if (!target) setup("give a URL or an .html file: node check.mjs http://localhost:3000/")
if (typeof WebSocket === "undefined") setup(`Node ${process.versions.node} has no WebSocket; use Node 22 or newer`)
const url = /^https?:|^file:/.test(target) ? target : existsSync(target) ? pathToFileURL(resolve(target)).href : setup(`no such file: ${target}`)
const outDir = resolve(opt("out", ".sen-design/check"))
const widths = opt("widths", "1440,768,390").split(",").map(Number).filter(Boolean)
const shots = !args.includes("--no-shots")

const chrome = [
  process.env.CHROME_PATH,
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
  "/Applications/Chromium.app/Contents/MacOS/Chromium",
  "/usr/bin/google-chrome", "/usr/bin/google-chrome-stable", "/usr/bin/chromium", "/usr/bin/chromium-browser", "/snap/bin/chromium", "/usr/bin/microsoft-edge",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
].find((p) => p && existsSync(p))
if (!chrome) setup("no Chrome, Edge or Chromium found; install one or set CHROME_PATH")

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const profile = mkdtempSync(join(tmpdir(), "sen-check-"))
const proc = spawn(chrome, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--no-first-run", "--no-default-browser-check", "--hide-scrollbars", "--mute-audio", "--enable-unsafe-swiftshader", "about:blank"], { stdio: ["ignore", "ignore", "pipe"] })
const quit = () => { try { proc.kill() } catch {} try { rmSync(profile, { recursive: true, force: true }) } catch {} }
process.on("exit", quit)

const wsUrl = await new Promise((ok, no) => {
  let buf = ""
  const t = setTimeout(() => no(new Error("the browser did not start in 20 s")), 20000)
  proc.stderr.on("data", (d) => { buf += d; const m = buf.match(/DevTools listening on (ws:\/\/\S+)/); if (m) { clearTimeout(t); ok(m[1]) } })
  proc.on("exit", () => no(new Error("the browser closed while starting")))
}).catch((e) => setup(e.message))

const ws = new WebSocket(wsUrl)
await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = () => no(new Error("could not connect to the browser")) }).catch((e) => setup(e.message))
let seq = 0
const waiting = new Map(), listeners = new Set()
ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data)
  if (m.id && waiting.has(m.id)) { const [ok, no] = waiting.get(m.id); waiting.delete(m.id); m.error ? no(new Error(m.error.message)) : ok(m.result) }
  else for (const l of listeners) l(m)
}
let sessionId
const send = (method, params = {}) => new Promise((ok, no) => { const id = ++seq; waiting.set(id, [ok, no]); ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) })) })
const once = (method, ms) => new Promise((ok) => { const t = setTimeout(() => { listeners.delete(l); ok(null) }, ms); const l = (m) => { if (m.method === method) { clearTimeout(t); listeners.delete(l); ok(m.params) } }; listeners.add(l) })
const evaluate = async (expression) => {
  const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true })
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text)
  return r.result.value
}

const { targetId } = await send("Target.createTarget", { url: "about:blank" })
sessionId = (await send("Target.attachToTarget", { targetId, flatten: true })).sessionId
await Promise.all([send("Page.enable"), send("Runtime.enable"), send("Network.enable"), send("Log.enable")])
await send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__senCLS = 0; try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__senCLS += e.value }).observe({ type: "layout-shift", buffered: true }) } catch {}` })

// What the page says while it loads: thrown errors, console.error, requests that failed.
let page = { errors: [], console: [], requests: [] }
listeners.add((m) => {
  if (m.method === "Runtime.exceptionThrown") page.errors.push((m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text).split("\n")[0])
  if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") page.console.push(m.params.args.map((a) => a.value ?? a.description ?? "").join(" ").slice(0, 200))
  if (m.method === "Network.responseReceived" && m.params.response.status >= 400 && !/favicon/.test(m.params.response.url)) page.requests.push(`${m.params.response.status} ${m.params.response.url.slice(0, 120)}`)
})

async function open(width, height) {
  page = { errors: [], console: [], requests: [] }
  await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 600 })
  const loaded = once("Page.loadEventFired", 30000)
  const nav = await send("Page.navigate", { url })
  if (nav.errorText) throw new Error(`${nav.errorText} at ${url}. Is the dev server running?`)
  await loaded
  await evaluate("document.fonts.ready.then(() => 1)")
  await sleep(1200)
}
// Walk the page once so anything that waits to be seen has been seen, then come back to the top.
const walk = () => evaluate(`(async () => {
  document.documentElement.style.scrollBehavior = "auto"
  const h = () => document.documentElement.scrollHeight
  for (let y = 0; y < h() && y < 40000; y += Math.round(innerHeight * 0.6)) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 140)) }
  scrollTo(0, h()); await new Promise((r) => setTimeout(r, 300)); scrollTo(0, 0); await new Promise((r) => setTimeout(r, 400)); return h()
})()`)

// Runs inside the page. Returns a list of { rule, level, msg, where }.
function audit({ first }) {
  const out = []
  const vw = innerWidth, vh = innerHeight
  const label = (el) => {
    if (!el || !el.tagName) return ""
    const cls = typeof el.className === "string" && el.className.trim() ? "." + el.className.trim().split(/\s+/).slice(0, 2).join(".") : ""
    const text = (el.innerText || el.getAttribute("aria-label") || el.getAttribute("alt") || "").trim().replace(/\s+/g, " ").slice(0, 40)
    return `<${el.tagName.toLowerCase()}${el.id ? "#" + el.id : ""}${cls}>${text ? ` "${text}"` : ""}`
  }
  const add = (rule, level, msg, el) => out.push({ rule, level, msg, where: el ? label(el) : undefined })
  // On the page for the eye: has a size (a 1px screen-reader label does not count), not hidden, not transparent.
  const shown = (el) => { const r = el.getBoundingClientRect(); return r.width > 1.5 && r.height > 1.5 && el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) }
  const all = [...document.body.querySelectorAll("*")].filter((el) => !el.closest("svg, script, style, noscript, template") || el.tagName === "svg")
  // Inside a SenUI component: its own sizes and radii are the library's, not this page's system.
  const inBit = (el) => !!el.closest('[class^="sen-"], [class*=" sen-"]')
  const split = (list) => { const lib = list.filter(inBit).length; return lib ? (lib === list.length ? " (all inside SenUI components: set their --sen- variables or edit your copy of the file)" : ` (${lib} of them inside SenUI components)`) : "" }
  const cs = new Map(); const style = (el) => cs.get(el) ?? (cs.set(el, getComputedStyle(el)), cs.get(el))

  // Any CSS colour (oklch, color-mix, named) to [r, g, b, a], through a canvas.
  const ctx = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true })
  const rgbaCache = new Map()
  const rgba = (c) => {
    if (rgbaCache.has(c)) return rgbaCache.get(c)
    ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = "#000"; ctx.fillStyle = c; ctx.fillRect(0, 0, 1, 1)
    const d = ctx.getImageData(0, 0, 1, 1).data; const v = [d[0], d[1], d[2], d[3] / 255]
    rgbaCache.set(c, v); return v
  }
  const over = (top, under) => { const a = top[3]; return [0, 1, 2].map((i) => top[i] * a + under[i] * (1 - a)).concat(1) }
  const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b) }
  const ratio = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05) }
  const hex = (c) => "#" + c.slice(0, 3).map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")

  // Elements that hold text of their own.
  const textEls = []
  const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  const seen = new Set()
  for (let n; (n = tw.nextNode()); ) {
    if (!n.nodeValue.trim()) continue
    const el = n.parentElement
    if (!el || seen.has(el) || el.closest("script, style, noscript, template, svg, [aria-hidden='true']")) continue
    seen.add(el); if (shown(el)) textEls.push(el)
  }

  // 1. Sideways scroll.
  if (document.documentElement.scrollWidth > vw + 1) {
    const clipped = (el) => { for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) if (/hidden|clip|auto|scroll/.test(style(p).overflowX)) return true; return false }
    const worst = all.filter((el) => shown(el) && el.getBoundingClientRect().right > vw + 1 && !clipped(el)).sort((a, b) => b.getBoundingClientRect().right - a.getBoundingClientRect().right)[0]
    add("overflow-x", "fail", `the page scrolls sideways: it is ${document.documentElement.scrollWidth}px wide in a ${vw}px window`, worst)
  }

  // 2. First screen (only on the first, unscrolled pass).
  if (first) {
    const h1 = document.querySelector("h1")
    if (h1 && h1.getBoundingClientRect().top > vh) add("first-screen", "warn", "the main heading is below the first screen", h1)
    const act = [...document.querySelectorAll("a[href], button")].some((el) => !el.closest("header, nav") && shown(el) && el.getBoundingClientRect().bottom <= vh && el.getBoundingClientRect().top >= 0)
    if (!act) add("first-screen", "warn", "no link or button outside the navigation on the first screen: the reader has nothing to do next")
  }

  // 3. Headings.
  const hs = [...document.querySelectorAll("h1, h2, h3, h4, h5, h6")].filter(shown)
  const h1s = hs.filter((h) => h.tagName === "H1")
  if (h1s.length !== 1) add("headings", "warn", `${h1s.length} h1 elements; a page has one`, h1s[1])
  hs.reduce((prev, h) => { const l = +h.tagName[1]; if (prev && l > prev + 1) add("headings", "warn", `heading level jumps from h${prev} to h${l}`, h); return l }, 0)

  // 4. Images.
  for (const img of document.querySelectorAll("img")) {
    if (!img.hasAttribute("alt")) add("img-alt", "fail", "image without an alt attribute (use alt=\"\" when it is decoration)", img)
    if (img.complete && img.naturalWidth === 0 && img.getAttribute("src")) add("img-broken", "fail", `image did not load: ${img.getAttribute("src").slice(0, 80)}`, img)
    else if (shown(img) && img.naturalWidth && !/\.svg/.test(img.currentSrc) && img.getBoundingClientRect().width > img.naturalWidth * 1.4) add("img-soft", "warn", `image shown at ${Math.round(img.getBoundingClientRect().width)}px but is only ${img.naturalWidth}px wide`, img)
  }

  // 5. Text: size, contrast, line length. Contrast needs the element on screen, so scroll to each.
  const tiny = textEls.filter((el) => parseFloat(style(el).fontSize) < 10)
  const small = textEls.filter((el) => { const v = parseFloat(style(el).fontSize); return v >= 10 && v < 12 })
  if (tiny.length) add("text-small", "fail", `${tiny.length} piece(s) of text under 10px${split(tiny)}`, tiny.find((e) => !inBit(e)) ?? tiny[0])
  if (small.length) add("text-small", "warn", `${small.length} piece(s) of text under 12px: fine for a tick label inside a chart, too small for anything to be read${split(small)}`, small.find((e) => !inBit(e)) ?? small[0])
  const pairs = new Map()
  for (const el of textEls.slice(0, 1500)) {
    const s = style(el)
    if (s.backgroundClip === "text" || s.webkitBackgroundClip === "text" || s.webkitTextFillColor === "rgba(0, 0, 0, 0)") continue
    let faded = false
    for (let p = el; p && p !== document.documentElement; p = p.parentElement) { const ps = style(p); if (+ps.opacity < 1 || ps.mixBlendMode !== "normal" || ps.filter !== "none") { faded = true; break } }
    if (faded) continue
    const range = document.createRange(); range.selectNodeContents(el)
    let r = [...range.getClientRects()].find((q) => q.width > 2 && q.height > 2); if (!r) continue
    if (r.top < 0 || r.bottom > vh) { scrollTo(0, scrollY + r.top - vh / 2); r = [...range.getClientRects()].find((q) => q.width > 2 && q.height > 2); if (!r) continue }
    const stack = document.elementsFromPoint(Math.min(vw - 1, Math.max(0, r.left + r.width / 2)), r.top + r.height / 2)
    const at = stack.indexOf(el); if (at < 0) continue
    let bg = null, unknown = false
    const layers = []
    for (const under of stack.slice(at)) {
      const us = style(under)
      if (under !== el && /^(IMG|CANVAS|VIDEO|svg|PICTURE|IFRAME)$/.test(under.tagName)) { unknown = true; break }
      if (us.backgroundImage !== "none") { unknown = true; break }
      const c = rgba(us.backgroundColor); if (c[3] > 0) { layers.push(c); if (c[3] === 1) break }
    }
    if (unknown) continue
    bg = layers.reduceRight((acc, c) => over(c, acc), [255, 255, 255, 1])
    const fg = over(rgba(s.color), bg)
    const size = parseFloat(s.fontSize), big = size >= 24 || (size >= 18.66 && +s.fontWeight >= 700)
    const cr = ratio(fg, bg)
    if (cr < (big ? 3 : 4.5)) { const key = `${hex(fg)} on ${hex(bg)}`; const p = pairs.get(key) ?? { n: 0, el, cr, big }; p.n++; pairs.set(key, p) }
  }
  for (const [key, p] of [...pairs].sort((a, b) => a[1].cr - b[1].cr).slice(0, 8)) add("contrast", "fail", `${key} is ${p.cr.toFixed(1)}:1, needs ${p.big ? 3 : 4.5}:1 (${p.n} place${p.n > 1 ? "s" : ""})`, p.el)
  scrollTo(0, 0)
  for (const p of document.querySelectorAll("p")) {
    if (!shown(p) || p.innerText.length < 220) continue
    const s = style(p), lh = parseFloat(s.lineHeight) || parseFloat(s.fontSize) * 1.4
    const lines = Math.max(1, Math.round(p.getBoundingClientRect().height / lh)), cpl = p.innerText.length / lines
    if (lines >= 3 && cpl > 95) { add("line-length", "warn", `about ${Math.round(cpl)} characters a line; 45 to 80 reads best`, p); break }
  }
  for (const h of document.querySelectorAll("h1, h2, h3, button, a")) {
    if (shown(h) && h.scrollWidth > h.clientWidth + 2 && /hidden|clip/.test(style(h).overflowX) && style(h).textOverflow !== "ellipsis" && h.children.length === 0) { add("text-clipped", "warn", "text is cut off by its own box", h); break }
  }

  // 6. One system: families, sizes, accent hues, corner radii.
  const fams = new Map(), sizes = new Map()
  for (const el of textEls) { if (inBit(el)) continue; const s = style(el); const f = s.fontFamily.split(",")[0].replace(/["']/g, "").trim(); fams.set(f, (fams.get(f) ?? 0) + 1); sizes.set(s.fontSize, (sizes.get(s.fontSize) ?? 0) + 1) }
  if (fams.size > 3) add("type-families", "warn", `${fams.size} font families (${[...fams.keys()].join(", ")}); two, plus a mono for code, is a system`)
  const realSizes = [...sizes].filter(([, n]) => n >= 2).map(([s]) => s)
  if (realSizes.length > 9) add("type-scale", "warn", `${realSizes.length} font sizes in use (${realSizes.sort((a, b) => parseFloat(a) - parseFloat(b)).join(" ")}); pick a scale of six or seven`)
  const hues = new Map(), radii = new Map()
  for (const el of all) {
    if (el.closest("svg, canvas, pre, code") || inBit(el) || !shown(el)) continue
    const s = style(el), r = el.getBoundingClientRect()
    for (const c of [s.color, s.backgroundColor, s.borderTopColor]) {
      if (c === s.borderTopColor && parseFloat(s.borderTopWidth) === 0) continue
      const [R, G, B, A] = rgba(c); if (A < 0.5) continue
      const mx = Math.max(R, G, B) / 255, mn = Math.min(R, G, B) / 255, l = (mx + mn) / 2, d = mx - mn
      if (d < 0.25 || l < 0.18 || l > 0.9 || d / (1 - Math.abs(2 * l - 1)) < 0.45) continue
      let h = mx === R / 255 ? ((G - B) / 255 / d) % 6 : mx === G / 255 ? (B - R) / 255 / d + 2 : (R - G) / 255 / d + 4
      const bucket = (Math.round(((h * 60 + 360) % 360) / 40) * 40) % 360
      const e = hues.get(bucket) ?? { n: 0, sample: hex([R, G, B]) }; e.n++; hues.set(bucket, e)
    }
    const boxed = rgba(s.backgroundColor)[3] > 0.02 || parseFloat(s.borderTopWidth) > 0
    if (boxed && r.width > 48 && r.height > 24) { const v = parseFloat(s.borderTopLeftRadius); const key = v >= Math.min(r.width, r.height) / 2 - 1 ? "pill" : `${Math.round(v)}px`; radii.set(key, (radii.get(key) ?? 0) + 1) }
  }
  const accents = [...hues].filter(([, e]) => e.n >= 3)
  if (accents.length > 3) add("accents", "warn", `${accents.length} strong hues in the interface (${accents.map(([, e]) => e.sample).join(" ")}); one accent, plus colours that carry meaning, reads as designed`)
  const realRadii = [...radii].filter(([k, n]) => n >= 2 && k !== "0px").map(([k]) => k)
  if (realRadii.length > 5) add("radii", "warn", `${realRadii.length} corner radii in use (${realRadii.join(" ")}); three or four is a system`)

  // 7. Edges: the blocks of the page should share one left line, and sit evenly between the sides.
  let root = document.body
  for (let kids; (kids = [...root.children].filter((c) => !/^(SCRIPT|STYLE|NOSCRIPT|LINK|TEMPLATE)$/.test(c.tagName) && shown(c))).length === 1; ) root = kids[0]
  const blocks = [...root.children].flatMap((c) => (c.tagName === "MAIN" ? [...c.children] : [c])).filter((c) => shown(c) && c.getBoundingClientRect().height > 120 && style(c).position !== "fixed")
  const edges = []
  for (const b of blocks) {
    let left = Infinity, right = -Infinity, solidRight = -Infinity
    for (const el of textEls) { if (!b.contains(el)) continue; const range = document.createRange(); range.selectNodeContents(el); for (const q of range.getClientRects()) { if (q.width < 2 || q.right < 0 || q.left > vw) continue; left = Math.min(left, q.left); right = Math.max(right, q.right) } }
    for (const el of b.querySelectorAll("*")) {
      if (el.closest("svg") && el.tagName !== "svg") continue
      const s = style(el), solid = /^(IMG|VIDEO|CANVAS|BUTTON|INPUT|svg)$/.test(el.tagName) || parseFloat(s.borderLeftWidth) > 0 || rgba(s.backgroundColor)[3] > 0.02 || s.backgroundImage !== "none"
      if (!solid || !shown(el)) continue
      const q = el.getBoundingClientRect(); if ((q.left < 1 && q.right > vw - 1) || q.right < 0 || q.left > vw || q.width < 24) continue
      left = Math.min(left, q.left); right = Math.max(right, q.right); solidRight = Math.max(solidRight, q.right)
    }
    // Left-aligned text rarely reaches the right line, so the right side is judged only where a box or picture does.
    if (left < Infinity && left >= 0 && right <= vw + 1) edges.push({ b, left: Math.round(left), right: Math.round(vw - right), even: solidRight >= right - 1 })
  }
  if (edges.length >= 3) {
    const count = new Map(); for (const e of edges) { const k = Math.round(e.left / 4) * 4; count.set(k, (count.get(k) ?? 0) + 1) }
    const [line] = [...count].sort((a, b) => b[1] - a[1])[0]
    const off = edges.filter((e) => Math.abs(e.left - line) > 6 && Math.abs(e.left - line) < 56)
    if (off.length) add("edges", "warn", `${off.length} block(s) start ${off.map((e) => e.left + "px").join(", ")} from the left while the page's line is at ${line}px: a near miss looks like a mistake`, off[0].b)
    const lop = edges.filter((e) => e.even && e.left < vw * 0.2 && e.right < vw * 0.2 && e.left > 2 && e.right > 2 && Math.abs(e.left - e.right) > 12)
    if (lop.length) add("edges", "warn", `${lop.length} block(s) sit unevenly: ${lop[0].left}px from the left, ${lop[0].right}px from the right`, lop[0].b)
  }

  // 8. Touch: targets and inputs, on narrow screens.
  if (vw <= 820) {
    const targets = [...document.querySelectorAll("a[href], button, input:not([type=hidden]), select, textarea, [role=button], [role=tab], summary")].filter(shown)
      .filter((el) => !(style(el).display === "inline" && el.closest("p, li, td, figcaption, label")))
    const tinyT = targets.filter((el) => { const r = el.getBoundingClientRect(); return Math.min(r.width, r.height) < 24 })
    const tight = targets.filter((el) => { const r = el.getBoundingClientRect(); return Math.min(r.width, r.height) < 40 && Math.min(r.width, r.height) >= 24 })
    if (tinyT.length) add("tap-target", "fail", `${tinyT.length} control(s) smaller than 24px on a touch screen${split(tinyT)}`, tinyT.find((e) => !inBit(e)) ?? tinyT[0])
    if (tight.length > 2) add("tap-target", "warn", `${tight.length} control(s) under 40px; 44px is comfortable for a thumb${split(tight)}`, tight.find((e) => !inBit(e)) ?? tight[0])
    const zoom = [...document.querySelectorAll("input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=range]), textarea, select")].filter((el) => shown(el) && parseFloat(style(el).fontSize) < 16)
    if (zoom.length && vw <= 480) add("input-zoom", "warn", `${zoom.length} field(s) with text under 16px: iOS zooms the page when they get focus`, zoom[0])
  }

  // 9. Motion now, and content that never showed up.
  const running = document.getAnimations().filter((a) => a.playState === "running" && a.effect?.target && a.effect.getComputedTiming().iterations === Infinity)
  const onScreen = running.filter((a) => { const r = a.effect.target.getBoundingClientRect(); return r.bottom > 0 && r.top < vh && r.width > 0 })
  const movers = new Set(onScreen.map((a) => a.effect.target.closest("section, header, main > *, article") ?? a.effect.target))
  if (first && movers.size > 4) add("motion-budget", "warn", `${movers.size} separate areas loop at once on the first screen; the eye can follow one`, [...movers][0])
  const lost = [...seen].filter((el) => !shown(el) && el.getBoundingClientRect().width > 0 && el.innerText?.trim().length > 12 && !el.closest("[hidden], [inert], dialog, [role=dialog], [role=menu], [role=tooltip], [role=tabpanel], details:not([open]), [data-state=closed], [aria-hidden=true]") && (() => { for (let p = el; p && p !== document.body; p = p.parentElement) if (+style(p).opacity < 0.05) return true; return false })())
  if (!first && lost.length) add("never-shown", "warn", `${lost.length} piece(s) of text are still at opacity 0 after the whole page was scrolled`, lost[0])

  if (document.body.querySelectorAll("*").length > 4000) add("dom-size", "warn", `${document.body.querySelectorAll("*").length} elements on the page`)
  return out
}

const findings = [] // { rule, level, msg, where, width }
const note = (width, list) => { for (const f of list) findings.push({ ...f, width }) }
mkdirSync(outDir, { recursive: true })
const saved = []
const shoot = async (name, clip) => {
  const r = await send("Page.captureScreenshot", { format: "png", ...(clip ? { clip: { ...clip, scale: 1 }, captureBeyondViewport: true } : {}) })
  writeFileSync(join(outDir, name), Buffer.from(r.data, "base64")); saved.push(name)
}

try {
  for (const width of widths) {
    const height = width < 600 ? 844 : 900
    await open(width, height)
    note(width, await evaluate(`(${audit})({ first: true })`).then((l) => l.filter((f) => /first-screen|motion-budget/.test(f.rule))))
    if (shots) { await sleep(1300); await shoot(`w${width}-1.png`) } // after the entrance, not during it
    const pageHeight = await walk()
    await sleep(1500) // let entrances that the walk started finish, so screenshots show settled frames
    note(width, await evaluate(`(${audit})({ first: false })`))
    await evaluate("scrollTo(0, 0)"); await sleep(250)
    const cls = await evaluate("window.__senCLS")
    if (cls > 0.1) note(width, [{ rule: "layout-shift", level: "warn", msg: `the layout jumps while loading (shift score ${cls.toFixed(2)}; under 0.1 is steady). Reserve the size of images, fonts and late content` }])
    for (const e of new Set(page.errors)) note(width, [{ rule: "js-error", level: "fail", msg: `the page threw: ${e}` }])
    for (const e of new Set(page.console)) note(width, [{ rule: "console-error", level: "warn", msg: `console.error: ${e}` }])
    for (const e of new Set(page.requests)) note(width, [{ rule: "request-failed", level: "fail", msg: `a request failed: ${e}` }])
    // Scroll for real, one screen at a time: a pinned or scroll-driven section only shows its true state that way.
    if (shots) {
      for (let i = 1; i < 14 && i * height < pageHeight; i++) { await evaluate(`scrollTo(0, ${Math.min(i * height, pageHeight - height)})`); await sleep(450); await shoot(`w${width}-${i + 1}.png`) }
      await evaluate("scrollTo(0, 0)"); await sleep(250)
    }

    if (width === widths[0]) {
      // Keyboard: the first few stops must show where focus is.
      const before = `(() => { window.__senFocus = new Map(); for (const el of document.querySelectorAll("a[href], button, input, select, textarea, [tabindex]")) { const s = getComputedStyle(el); window.__senFocus.set(el, s.boxShadow + s.backgroundColor + s.borderColor + s.textDecorationLine) } })()`
      await evaluate(before)
      const blind = []
      for (let i = 0; i < 8; i++) {
        await send("Input.dispatchKeyEvent", { type: "keyDown", key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 }); await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 }); await sleep(60)
        const r = await evaluate(`(() => { const el = document.activeElement; if (!el || el === document.body) return null; const s = getComputedStyle(el); const ring = (s.outlineStyle !== "none" && parseFloat(s.outlineWidth) > 0) || (window.__senFocus.get(el) ?? "") !== s.boxShadow + s.backgroundColor + s.borderColor + s.textDecorationLine; return ring ? null : "<" + el.tagName.toLowerCase() + '> "' + (el.innerText || el.getAttribute("aria-label") || el.name || "").trim().slice(0, 30) + '"' })()`)
        if (r) blind.push(r)
      }
      if (blind.length) note(width, [{ rule: "focus-ring", level: "fail", msg: `${blind.length} of the first 8 keyboard stops show no focus ring`, where: blind[0] }])

      // Reduced motion: the page must rest, and must still show everything.
      await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] })
      await open(width, height); await walk(); await sleep(1500)
      const still = await evaluate(`(() => { const label = (el) => "<" + el.tagName.toLowerCase() + (typeof el.className === "string" && el.className ? "." + el.className.trim().split(/\\s+/)[0] : "") + ">"
        const moving = document.getAnimations().filter((a) => a.playState === "running" && a.effect?.target && a.effect.target.getBoundingClientRect().width > 0 && (a.effect.getComputedTiming().iterations === Infinity || a.effect.getComputedTiming().duration > 1500))
        const hidden = [...document.querySelectorAll("h1, h2, h3, p, li, a, button")].filter((el) => el.innerText?.trim().length > 8 && el.getBoundingClientRect().width > 0 && !el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) && !el.closest("[hidden], [inert], dialog, [role=dialog], [role=menu], [role=tooltip], [role=tabpanel], details:not([open]), [data-state=closed], [aria-hidden=true]"))
        return { moving: [...new Set(moving.map((a) => label(a.effect.target)))], hidden: hidden.map(label) } })()`)
      if (still.moving.length) note(width, [{ rule: "reduced-motion", level: "warn", msg: `${still.moving.length} thing(s) keep moving when the visitor asked for less motion: ${still.moving.slice(0, 5).join(" ")}` }])
      if (still.hidden.length) note(width, [{ rule: "reduced-motion", level: "fail", msg: `${still.hidden.length} piece(s) of text never appear under reduced motion (the entrance was removed but the hidden start state was kept)`, where: still.hidden[0] }])
      if (shots) await shoot(`w${width}-reduced-motion.png`)
      await send("Emulation.setEmulatedMedia", { features: [] })
    }
  }
} catch (e) { ws.close(); quit(); setup(e.message) }
ws.close(); quit()

// Waivers: a rule that is wrong about this page, with the reason. At most five are honoured.
let waivers = []
// Read from --waivers, else waivers.json beside the --out folder, else .sen-design/waivers.json.
for (const f of [opt("waivers"), join(outDir, "..", "waivers.json"), ".sen-design/waivers.json"]) {
  if (!f || !existsSync(resolve(f))) continue
  try { waivers = JSON.parse(readFileSync(resolve(f), "utf8")).slice(0, 5) } catch { console.log(`Could not read ${f}: not valid JSON`) }
  break
}
const waived = []
const kept = findings.filter((f) => { const w = waivers.find((w) => w.rule === f.rule && (!w.match || `${f.msg} ${f.where ?? ""}`.includes(w.match)) && w.reason); if (w) waived.push({ ...f, reason: w.reason }); return !w })

// The same finding at several widths is one line.
const merged = new Map()
for (const f of kept) { const k = `${f.rule}|${f.level}|${f.msg.replace(/\d+(\.\d+)?/g, "#")}`; const m = merged.get(k) ?? { ...f, widths: [] }; m.widths.push(f.width); merged.set(k, m) }
const list = [...merged.values()].sort((a, b) => (a.level === b.level ? a.rule.localeCompare(b.rule) : a.level === "fail" ? -1 : 1))
const fails = list.filter((f) => f.level === "fail").length, warns = list.length - fails
writeFileSync(join(outDir, "report.json"), JSON.stringify({ url, widths, at: new Date().toISOString(), verdict: fails ? "FAIL" : "PASS", fails, warns, findings: list, waived: [...new Map(waived.map((w) => [w.rule + w.msg, w])).values()], shots: saved }, null, 2))

console.log(`Checked ${url} at ${widths.join(", ")}px.`)
for (const f of list) console.log(`${f.level === "fail" ? "FAIL" : "warn"}  ${f.rule.padEnd(15)} @${[...new Set(f.widths)].join(",")}  ${f.msg}${f.where ? `\n      at ${f.where}` : ""}`)
if (waived.length) console.log(`Waived: ${[...new Set(waived.map((w) => `${w.rule} (${w.reason})`))].join("; ")}`)
if (shots) console.log(`\nScreenshots, one per screen of the page, in ${outDir}: ${saved.length} files (w<width>-<screen>.png). Open them: the checker cannot see whether the page is good, only whether it is broken.`)
console.log(`SEN CHECK: ${fails ? `FAIL (${fails} to fix, ${warns} to weigh)` : `PASS${warns ? ` (${warns} to weigh)` : ""}`}`)
process.exit(fails ? 1 : 0)
