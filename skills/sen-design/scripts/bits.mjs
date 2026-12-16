#!/usr/bin/env node
// bits: search the SenUI index that ships with this skill, and print the install command.
//   node bits.mjs find <words…> [--cat text|motion|background|component|agent|micro|block|3d|illustration]
//                               [--free | --pro] [--tag cursor|scroll|ai|shader|canvas|sound] [--limit 12]
//   node bits.mjs show <id…>      one bit in full
//   node bits.mjs add <id…>       the commands that install them (it prints, it does not run them)
//   node bits.mjs cats            how many bits each group holds
import { readFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const here = dirname(fileURLToPath(import.meta.url))
const { registry, bits } = JSON.parse(readFileSync(join(here, "../assets/bits.json"), "utf8"))
const [cmd, ...rest] = process.argv.slice(2)
const flags = {}, words = []
for (let i = 0; i < rest.length; i++) {
  const a = rest[i]
  if (a === "--free" || a === "--pro") flags.tier = a.slice(2)
  else if (a.startsWith("--")) flags[a.slice(2)] = rest[++i]
  else words.push(a.toLowerCase())
}
const line = (b) => `${b.id.padEnd(22)} ${b.cat.padEnd(12)} ${b.tier.padEnd(4)} ${(b.deps ?? []).join("+").padEnd(6)} ${b.title}: ${b.desc}`
const head = `${"id".padEnd(22)} ${"group".padEnd(12)} tier libs   what it is`

if (cmd === "cats") {
  const n = {}
  for (const b of bits) { n[b.cat] ??= { free: 0, pro: 0 }; n[b.cat][b.tier]++ }
  for (const [c, v] of Object.entries(n)) console.log(`${c.padEnd(13)} ${String(v.free).padStart(3)} free  ${String(v.pro).padStart(3)} pro`)
} else if (cmd === "find") {
  const pool = bits.filter((b) => (!flags.cat || b.cat === flags.cat) && (!flags.tier || b.tier === flags.tier) && (!flags.tag || b.tags?.includes(flags.tag)))
  const score = (b) => words.reduce((s, w) => {
    const stem = w.replace(/(ing|s)$/, "")
    return s + (b.id.includes(stem) ? 5 : 0) + (b.title.toLowerCase().includes(stem) ? 4 : 0) + (b.tags?.some((t) => t.includes(stem)) ? 3 : 0) + (b.desc.toLowerCase().includes(stem) ? 1 : 0)
  }, 0)
  const hits = pool.map((b) => [words.length ? score(b) : 1, b]).filter(([s]) => s > 0).sort((a, b) => b[0] - a[0]).slice(0, Number(flags.limit ?? 12))
  if (!hits.length) { console.log("No bit matches. Try fewer or plainer words (what it does, not what it is called), or drop --cat."); process.exit(0) }
  console.log(head); for (const [, b] of hits) console.log(line(b))
  console.log(`\n${hits.length} of ${pool.length} in scope. Pro bits need the buyer's SEN_TOKEN; see references/bits.md.`)
} else if (cmd === "show" || cmd === "add") {
  const picked = words.map((id) => bits.find((b) => b.id === id) ?? id)
  const missing = picked.filter((b) => typeof b === "string")
  if (missing.length) { console.error(`Not in the index: ${missing.join(", ")}. Run "find" first; never guess an id.`); process.exit(1) }
  if (cmd === "show") for (const b of picked) console.log(JSON.stringify(b, null, 2))
  else {
    const free = picked.filter((b) => b.tier === "free"), pro = picked.filter((b) => b.tier === "pro")
    const deps = [...new Set(picked.flatMap((b) => b.deps ?? []))]
    if (free.length) console.log(`npx shadcn@latest add ${free.map((b) => `${registry}/${b.id}.json`).join(" ")}`)
    if (pro.length) console.log(`npx shadcn@latest add ${pro.map((b) => `@sen/${b.id}`).join(" ")}   # Pro: needs SEN_TOKEN and the @sen registry in components.json`)
    console.log(`# files land in components/sen/ (or src/components/sen/). Import: ${picked.map((b) => `import { ${b.name} } from "@/components/sen/${b.id}"`).join("; ")}`)
    if (deps.length) console.log(`# libraries these use (shadcn installs them): ${deps.join(", ")}`)
  }
} else {
  console.log(readFileSync(fileURLToPath(import.meta.url), "utf8").split("\n").slice(1, 8).map((l) => l.replace(/^\/\/ ?/, "")).join("\n"))
}
