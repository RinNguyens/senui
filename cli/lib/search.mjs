// Finds bits by what they are for ("soft tết background for a hero", "nút copy"), not only by id.
// Plain scoring over the catalogue: words in the id and title count most, then kind, tags and the
// Vietnamese id, then the English and Vietnamese descriptions. Accents are ignored, so "tet" finds
// "Tết" and "nen" finds "nền".

/** Lower case, no accents, đ as d. */
export const fold = (s) => String(s ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d")
const words = (s) => fold(s).split(/[^a-z0-9]+/).filter(Boolean)
/** A rough stem, so "shimmering", "shimmers" and "shimmer" meet. */
const stem = (w) => (w.length > 5 ? w.replace(/(ings?|ed|es|ly|er|s)$/, "") : w.length > 3 ? w.replace(/s$/, "") : w)

const STOP = new Set(("a an the for with of to in on at and or that this these my me i we want need some something like looks look page site " +
  "react component components bit bits ui use using make which can do does show shows please get add one two any " +
  "cho mot nhung cac va voi trong la cai co can minh toi kieu").split(" "))

/** What people type, and the words the catalogue uses for it. */
const ALSO = {
  bg: ["background"], backdrop: ["background"], wallpaper: ["background"], nen: ["background"], backgrounds: ["background"],
  hero: ["background", "headline", "block"], header: ["headline", "nav"], heading: ["text", "headline"], headline: ["text"], title: ["text", "headline"],
  chu: ["text"], typography: ["text"], font: ["text"], letters: ["text"],
  animation: ["motion"], animated: ["motion"], animate: ["motion"], chuyen: ["motion"], transition: ["motion"],
  loader: ["loading", "spinner", "progress"], loading: ["loader", "spinner", "skeleton", "progress"], spinner: ["loading"],
  tet: ["lunar", "lantern", "firework", "peach", "apricot"], lunar: ["tet", "moon"],
  lantern: ["den", "long"], den: ["lantern", "lamp"],
  cursor: ["pointer", "mouse"], mouse: ["cursor", "pointer"], pointer: ["cursor"],
  "3d": ["three", "webgl"], webgl: ["shader", "3d"], glsl: ["shader"], shader: ["webgl"],
  button: ["btn", "press"], btn: ["button"], modal: ["dialog", "sheet"], dialog: ["modal"], popup: ["modal", "dialog", "toast"],
  toast: ["notification"], notification: ["toast"], chart: ["graph", "plot"], graph: ["chart"],
  pay: ["payment", "checkout"], payment: ["pay", "checkout"], shop: ["cart", "product", "shopping"], ecommerce: ["cart", "product", "shopping"],
  agent: ["ai"], llm: ["ai"], chat: ["ai", "message"], ai: ["agent"],
  map: ["globe", "travel"], travel: ["map", "trip"], scroll: ["scrolling"],
  icon: ["illustration"], illustration: ["drawing"], minh: ["illustration"], hoa: ["flower", "illustration"],
}
const CAT_WORDS = { text: "text", motion: "motion", background: "background", component: "component", agent: "agent ai", block: "block", micro: "micro", illustration: "illustration", "3d": "3d" }

/** The words of one bit, by field, ready to score. Built once per bit. */
function indexOf(bit) {
  if (bit._ix) return bit._ix
  const set = (list) => new Set(list.flatMap((w) => [w, stem(w)]))
  bit._ix = {
    id: set(words(bit.id)), name: fold(bit.name), title: set(words(bit.title)), aka: set(words(bit.aka)),
    cat: set(words(bit.cat).concat(words(CAT_WORDS[bit.cat]))), tags: set((bit.tags ?? []).flatMap(words)),
    desc: set(words(bit.desc)), vi: set(words(bit.vi)), props: set((bit.props ?? []).flatMap((p) => words(p.name))),
    text: ` ${words(`${bit.title} ${bit.desc} ${bit.vi}`).join(" ")} `,
  }
  return bit._ix
}

/** How well one query word fits a set of words: 1 for the word or its stem, 0.6 for a prefix. */
function fit(set, w) {
  if (set.has(w) || set.has(stem(w))) return 1
  if (w.length >= 3) for (const x of set) if (x.startsWith(w)) return 0.6
  return 0
}
const WEIGHTS = [["id", 10], ["title", 7], ["aka", 5], ["cat", 5], ["tags", 4], ["desc", 2], ["vi", 2], ["props", 1]]

function scoreWord(ix, w) {
  let best = 0
  for (const [field, weight] of WEIGHTS) best = Math.max(best, fit(ix[field], w) * weight)
  return best
}

/**
 * Bits ranked for a query. Filters: cat (kind), tier ("free" | "pro"), tag. An empty query lists
 * the bits that pass the filters, newest first.
 */
export function search(bits, query, { cat, tier, tag, limit = 10 } = {}) {
  const pool = bits.filter((b) => (!cat || b.cat === cat) && (!tier || tier === "any" || b.tier === tier) && (!tag || (b.tags ?? []).includes(tag)))
  const qw = words(query).filter((w) => !STOP.has(w))
  if (!qw.length) return pool.slice().sort((a, b) => b.since - a.since || a.id.localeCompare(b.id)).slice(0, limit).map((bit) => ({ bit, score: 0 }))
  const phrase = qw.length > 1 ? ` ${qw.join(" ")} ` : null
  const exact = fold(query).replace(/[^a-z0-9]/g, "")
  const ranked = []
  for (const bit of pool) {
    const ix = indexOf(bit)
    let score = 0, hit = 0
    for (const w of qw) {
      let s = scoreWord(ix, w)
      for (const alt of ALSO[w] ?? []) s = Math.max(s, scoreWord(ix, alt) * 0.7)
      if (s > 0) hit++
      score += s
    }
    if (!hit) continue
    if (exact && (exact === bit.id.replace(/-/g, "") || exact === ix.name || exact === fold(bit.aka).replace(/-/g, ""))) score += 30
    if (phrase && ix.text.includes(phrase)) score += 8
    score *= hit / qw.length
    ranked.push({ bit, score })
  }
  ranked.sort((a, b) => b.score - a.score || a.bit.id.localeCompare(b.bit.id))
  // Drop the long tail that only shares a common word with the query.
  const floor = (ranked[0]?.score ?? 0) * 0.3
  return ranked.filter((r) => r.score >= floor).slice(0, limit)
}

/** A bit by id, component name or Vietnamese id ("aurora", "Aurora", "day-dien"). */
export function findBit(bits, key) {
  const k = fold(key).trim()
  const flat = k.replace(/[^a-z0-9]/g, "")
  return bits.find((b) => b.id === k) ?? bits.find((b) => fold(b.name) === flat || b.id.replace(/-/g, "") === flat || (b.aka && fold(b.aka) === k))
}

/** Ids that look like a mistyped one. */
export function nearIds(bits, key, n = 3) {
  const k = fold(key)
  const close = bits.filter((b) => b.id.includes(k) || k.includes(b.id)).map((b) => b.id)
  return (close.length ? close : search(bits, key, { limit: n }).map((r) => r.bit.id)).slice(0, n)
}
