#!/usr/bin/env node
// copy-lint: find the phrases that make a page read as written by nobody.
//   node copy-lint.mjs <file or folder…>
// Reads .tsx .jsx .ts .js .html .vue .svelte .astro .md .mdx. Prints file:line, the phrase and why.
// Exit 1 when a "fail" is found (placeholder text left in). Everything else is a warning to weigh.
import { readFileSync, readdirSync, statSync } from "node:fs"
import { join, extname } from "node:path"

const EXT = new Set([".tsx", ".jsx", ".ts", ".js", ".html", ".vue", ".svelte", ".astro", ".md", ".mdx"])
const SKIP = new Set(["node_modules", ".git", "dist", "build", ".next", ".output", ".sen-design", "coverage"])

const RULES = [
  ["fail", /lorem ipsum|dolor sit amet/i, "placeholder text left in"],
  ["fail", /\b(your (headline|tagline|text|title|company) here|insert [a-z ]+ here|TODO: copy)\b/i, "placeholder text left in"],
  ["fail", /\b(John|Jane) (Doe|Smith)\b|\bAcme (Inc|Corp|Co)\b/, "stock name: invent one that fits this client, or use the real one"],
  ["warn", /\b(seamless(ly)?|effortless(ly)?|supercharge[sd]?|revolutioni[sz](e|ing)|game[- ]chang(er|ing)|cutting[- ]edge|next[- ]gen(eration)?|world[- ]class|best[- ]in[- ]class|state[- ]of[- ]the[- ]art|blazing(ly)? fast|lightning[- ]fast)\b/i, "sales adjective: say what it does, with a number or a noun"],
  ["warn", /\b(unlock|unleash|harness) (the )?(full |true )?(power|potential)\b/i, "stock phrase: name the thing the reader can now do"],
  ["warn", /\b(elevate|empower|transform|reimagine|streamline) your\b/i, "stock opener: start with what the product is"],
  ["warn", /\btake your [a-z ]+ to the next level\b/i, "stock phrase"],
  ["warn", /\bin today'?s (fast[- ]paced|digital|modern|ever[- ]changing)\b/i, "stock opener: cut it, start at the point"],
  ["warn", /\b(isn'?t|is not|not) just (a|an|about)?[^.]{0,40}[,;:—-]+ ?(it'?s|but)\b/i, "\"not just X, it's Y\": say Y"],
  ["warn", /\b(delve|tapestry|testament to|ever[- ]evolving|robust and scalable|a wide range of)\b/i, "filler word"],
  ["warn", /\b(trusted by|loved by|join) (thousands|millions|\d+[k+,]* )[a-z ]*\b/i, "social proof: use only with a real, sourced number"],
  ["warn", /\b(all[- ]in[- ]one|one[- ]stop) (platform|solution|shop)\b/i, "says nothing: name the two or three things it replaces"],
  ["warn", /\bsolutions?\b(?! (architect|engineer))/i, "\"solution\": name the product"],
  ["warn", /[!]{1}["'<]/, "exclamation mark in interface copy"],
  ["warn", /(✨|🚀|⚡|🔥|💡|🎉|✅|👉)/u, "emoji used as an icon: draw or pick a real icon, or use none"],
  ["warn", /—[^—\n]{3,80}—/, "a pair of dashes: use commas or two sentences"],
]

function* walk(p) {
  const s = statSync(p)
  if (s.isFile()) { if (EXT.has(extname(p))) yield p; return }
  for (const f of readdirSync(p)) if (!SKIP.has(f) && !f.startsWith(".")) yield* walk(join(p, f))
}

const targets = process.argv.slice(2)
if (!targets.length) { console.log("usage: node copy-lint.mjs <file or folder…>"); process.exit(0) }
let fails = 0, warns = 0
for (const t of targets) for (const file of walk(t)) {
  const lines = readFileSync(file, "utf8").split("\n")
  lines.forEach((text, i) => {
    const t = text.trim()
    if (/^(import|export \{|\/\/|\*|\/\*|<!--)/.test(t) || /copy-lint-ignore/.test(text)) return
    for (const [level, re, why] of RULES) {
      const m = text.match(re)
      if (!m) continue
      level === "fail" ? fails++ : warns++
      console.log(`${level.toUpperCase()} ${file}:${i + 1}  "${m[0].trim()}"  ${why}`)
    }
  })
}
console.log(`\nCOPY: ${fails ? "FAIL" : "PASS"} (${fails} fail, ${warns} to weigh). A warning is a question, not a ban: keep the phrase only if it is literally true here.`)
process.exit(fails ? 1 : 0)
