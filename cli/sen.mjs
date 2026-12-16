#!/usr/bin/env node
// sen: copies SenUI components into your project, and serves them to coding agents over MCP.
//
//   npx @senui/cli add fireflies split-text     copy two bits into components/sen/ (and install motion/three if needed)
//   npx @senui/cli search soft hero background  find bits by what they are for
//   npx @senui/cli info aurora                  props, import line and install commands of one bit
//   npx @senui/cli list [word]                  what there is (optionally only names containing word)
//   npx @senui/cli mcp                          MCP server for Claude Code, Cursor, VS Code…
//   npx @senui/cli login [token]                keep a SenUI Pro token, so Pro bits install too
//   npx @senui/cli logout                       forget it
//
// No dependencies; Node 18 or newer. Shared code in lib/ (core.mjs, search.mjs, mcp.mjs).
import { chmodSync, mkdirSync, rmSync, writeFileSync } from "node:fs"
import { dirname } from "node:path"
import { createInterface } from "node:readline/promises"
import { DEFAULT_REGISTRY, SenError, TOKEN_FILE, VERSION, addBits, describe, getItem, isToken, lineOf, loadCatalog } from "./lib/core.mjs"
import { findBit, nearIds, search } from "./lib/search.mjs"

const HELP = `@senui/cli ${VERSION}: SenUI components for your project and your coding agent

Run with npx @senui/cli <command>, or sen <command> once installed (npm i -g @senui/cli).

  sen add <id> [<id> …]    copy components into the project (see senui.app/components)
  sen search <words>       find components by what they are for ("soft hero background")
  sen info <id>            props, import line and install commands of one component
  sen list [word]          list the components, or those whose id or title contains word
  sen mcp                  run the MCP server, for Claude Code, Cursor, VS Code and other agents
  sen login [token]        keep your SenUI Pro token (make one at senui.app/account)
  sen logout               forget the token

  --dir <folder>           where to put them (default: components/sen, or src/components/sen if src/ exists)
  --js | --ts              force JavaScript or TypeScript (default: TypeScript when tsconfig.json exists)
  --force                  overwrite files that are already there
  --no-install             do not install motion or three; print the command instead
  --kind <kind>            search and list: only text, motion, background, component, agent, block, micro, illustration or 3d
  --free | --pro           search and list: only free or only Pro components
  --source                 info: print the source file too
  --registry <url|path>    another registry (default: https://senui.app/r, or SEN_REGISTRY)

The token is read from SEN_TOKEN first, then from ~/.config/sen/token.
Add the MCP server to Claude Code:  claude mcp add senui -- npx -y @senui/cli mcp
`

function parse(argv) {
  const o = { _: [], force: false, install: true, lang: "", dir: "", kind: "", tier: "", source: false, registry: DEFAULT_REGISTRY }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === "--force" || a === "-f") o.force = true
    else if (a === "--no-install") o.install = false
    else if (a === "--js" || a === "--ts") o.lang = a.slice(2)
    else if (a === "--free" || a === "--pro") o.tier = a.slice(2)
    else if (a === "--source") o.source = true
    else if (a === "--dir") o.dir = argv[++i] ?? ""
    else if (a === "--kind") o.kind = argv[++i] ?? ""
    else if (a === "--registry") o.registry = argv[++i] ?? o.registry
    else if (a === "--help" || a === "-h") o._.unshift("help")
    else if (a === "--version" || a === "-v") o._.unshift("version")
    else if (a.startsWith("-")) throw new SenError(`Unknown option ${a}. Run "npx @senui/cli help".`)
    else o._.push(a)
  }
  return o
}

async function login(given) {
  let t = given
  if (!t) {
    const rl = createInterface({ input: process.stdin, output: process.stdout })
    t = (await rl.question("Paste your SenUI token (from senui.app/account): ")).trim()
    rl.close()
  }
  if (!isToken(t)) throw new SenError("That does not look like a SenUI token (it starts with sen_).")
  mkdirSync(dirname(TOKEN_FILE), { recursive: true })
  writeFileSync(TOKEN_FILE, t + "\n", { mode: 0o600 })
  chmodSync(TOKEN_FILE, 0o600)
  console.log(`Saved to ${TOKEN_FILE}. Pro components will install with "npx @senui/cli add" and through "npx @senui/cli mcp".`)
}

async function add(ids, o) {
  const r = await addBits(ids, {
    registry: o.registry, cwd: process.cwd(), lang: o.lang, dir: o.dir, force: o.force, install: o.install,
    log: (kind, line) => (kind === "fail" || kind === "skip" ? console.error : console.log)(`  ${line}`),
  })
  if (r.install && !r.install.ran) console.log(`\nThese components use ${r.missing.join(" and ")}. Install with: ${r.install.command}`)
  if (r.written.length) console.log(`\n${r.imports.join("\n")}`)
  if (r.failed.length) process.exitCode = 1
}

const KINDS = ["text", "motion", "background", "component", "agent", "block", "micro", "illustration", "3d"]
function checkKind(kind) {
  if (kind && !KINDS.includes(kind)) throw new SenError(`--kind is one of ${KINDS.join(", ")}.`)
}

async function find(query, o) {
  if (!query) throw new SenError('Say what you are looking for, e.g. "npx @senui/cli search soft hero background".')
  checkKind(o.kind)
  const found = search(await loadCatalog(o.registry), query, { cat: o.kind, tier: o.tier, limit: 12 })
  if (!found.length) { console.log(`Nothing matched "${query}".`); process.exitCode = 1; return }
  const w = Math.max(...found.map((r) => r.bit.id.length))
  for (const { bit } of found) console.log(lineOf(bit, w))
  console.log(`\n"npx @senui/cli info <id>" shows the props; "npx @senui/cli add <id>" adds it.`)
}

async function info(id, o) {
  if (!id) throw new SenError('Name a component, e.g. "npx @senui/cli info aurora".')
  const bits = await loadCatalog(o.registry)
  const bit = findBit(bits, id)
  if (!bit) {
    const near = nearIds(bits, id)
    throw new SenError(`No component called "${id}".${near.length ? ` Did you mean ${near.join(", ")}?` : ""}`)
  }
  console.log(describe(bit, { cwd: process.cwd(), registry: o.registry }))
  if (o.source) {
    const lang = o.lang || "ts"
    const got = await getItem(o.registry, bit, lang)
    if (!got.item) throw new SenError(`${bit.id}: ${got.error}`)
    for (const f of got.item.files) console.log(`\n## Source: ${f.path.replace(/^sen\//, "")}\n\n${f.content}`)
  }
}

async function list(word, o) {
  checkKind(o.kind)
  const w = (word ?? "").toLowerCase()
  const items = (await loadCatalog(o.registry))
    .filter((b) => (!w || b.id.includes(w) || b.title.toLowerCase().includes(w)) && (!o.kind || b.cat === o.kind) && (!o.tier || b.tier === o.tier))
  const width = Math.max(4, ...items.map((i) => i.id.length))
  for (const b of items) console.log(lineOf(b, width))
  const pro = items.filter((b) => b.tier === "pro").length
  console.log(`\n${items.length} component${items.length === 1 ? "" : "s"}${pro ? ` (${pro} Pro)` : ""}`)
}

try {
  const o = parse(process.argv.slice(2))
  const [cmd, ...rest] = o._
  if (!cmd || cmd === "help") console.log(HELP)
  else if (cmd === "version") console.log(VERSION)
  else if (cmd === "add" || cmd === "a") await add(rest, o)
  else if (cmd === "search" || cmd === "s" || cmd === "find") await find(rest.join(" "), o)
  else if (cmd === "info" || cmd === "show") await info(rest[0], o)
  else if (cmd === "list" || cmd === "ls") await list(rest[0], o)
  else if (cmd === "mcp") await (await import("./lib/mcp.mjs")).serveMcp({ registry: o.registry })
  else if (cmd === "login") await login(rest[0])
  else if (cmd === "logout") { rmSync(TOKEN_FILE, { force: true }); console.log("Token forgotten.") }
  else throw new SenError(`Unknown command "${cmd}". Run "npx @senui/cli help".`)
} catch (e) {
  if (!(e instanceof SenError)) throw e
  console.error(`sen: ${e.message}`)
  process.exitCode = 1
}
