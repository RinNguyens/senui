// What the SenUI CLI and its MCP server share: reading the registry and the catalogue, the token,
// looking at the project, and writing bits into it. Nothing here prints: callers get results and
// a `log` callback, because in MCP mode stdout belongs to the protocol.
import { spawnSync } from "node:child_process"
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { homedir } from "node:os"
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path"
import { findBit, nearIds } from "./search.mjs"

export const VERSION = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")).version
export const DEFAULT_REGISTRY = process.env.SEN_REGISTRY?.trim() || "https://senui.app/r"
export const HOMEPAGE = "https://senui.app"

/** A failure meant for the person (or agent): the message says what to do. */
export class SenError extends Error {}

export const TOKEN_FILE = join(process.env.XDG_CONFIG_HOME || join(homedir(), ".config"), "sen", "token")
/** The SenUI Pro token: SEN_TOKEN first, then the file "npx @senui/cli login" wrote. */
export const token = () => process.env.SEN_TOKEN?.trim() || (existsSync(TOKEN_FILE) ? readFileSync(TOKEN_FILE, "utf8").trim() : "")
export const isToken = (t) => /^sen_[\w-]{20,}$/.test(t)
const isUrl = (r) => /^https?:\/\//.test(r)

/** A registry file from a URL or a folder on disk (handy to try a local build). null when it is not there. */
export async function getJSON(registry, file) {
  if (isUrl(registry)) {
    let r
    try { r = await fetch(`${registry.replace(/\/$/, "")}/${file}`, { headers: { "user-agent": `sen-cli/${VERSION}` } }) } catch (e) { throw new SenError(`Could not reach ${registry} (${e.cause?.code ?? e.message}).`) }
    if (r.status === 404) return null
    if (!r.ok) throw new SenError(`${registry} answered ${r.status} for ${file}.`)
    return r.json()
  }
  const p = join(isAbsolute(registry) ? registry : resolve(registry), file)
  return existsSync(p) ? JSON.parse(readFileSync(p, "utf8")) : null
}

const catalogs = new Map()
/**
 * Every bit with its description and props (catalog.json). An older registry without it gives the
 * free bits from registry.json, with no props. Kept for the life of the process.
 */
export function loadCatalog(registry) {
  if (!catalogs.has(registry)) {
    const p = (async () => {
      // A registry that predates catalog.json may answer 404 or an error page for it: fall back either way.
      const c = await getJSON(registry, "catalog.json").catch(() => null)
      if (c?.bits) return c.bits
      const index = await getJSON(registry, "registry.json")
      if (!index) throw new SenError(`Could not read the component list from ${registry}.`)
      return index.items.map((i) => ({ id: i.name, name: i.name.replace(/(^|-)([a-z0-9])/g, (_, _d, c) => c.toUpperCase()), title: i.title, cat: "", tier: "free", since: 0, desc: i.description, vi: "", props: [], ...(i.dependencies ? { deps: i.dependencies } : {}) }))
    })()
    p.catch(() => catalogs.delete(registry))
    catalogs.set(registry, p)
  }
  return catalogs.get(registry)
}

/**
 * The registry item of one bit, with its source: free bits from the public registry, Pro bits from
 * <registry>/pro/ with the token. Returns { item } or { error } in words.
 */
export async function getItem(registry, bit, lang) {
  if (bit.tier !== "pro") {
    const item = await getJSON(registry, lang === "js" ? `js/${bit.id}.json` : `${bit.id}.json`)
    return item ? { item } : { error: "not in the registry" }
  }
  const t = token()
  if (!t) return { error: `a Pro component. With SenUI Pro, make a token at ${HOMEPAGE}/account and run "npx @senui/cli login" (or set SEN_TOKEN).` }
  if (!isUrl(registry)) return { error: "a Pro component; a registry on disk has no Pro components" }
  let r
  try { r = await fetch(`${registry.replace(/\/$/, "")}/pro/${bit.id}${lang === "js" ? ".js" : ""}.json`, { headers: { authorization: `Bearer ${t}`, "user-agent": `sen-cli/${VERSION}` } }) } catch (e) { return { error: `could not reach ${registry} (${e.cause?.code ?? e.message})` } }
  if (r.ok) return { item: await r.json() }
  const why = await r.json().then((j) => j.error, () => "")
  return { error: why || `the registry answered ${r.status}` }
}

/** The nearest folder at or above dir that has one of the files. */
function upFind(dir, names) {
  for (let d = resolve(dir), i = 0; i < 12; i++) {
    for (const n of names) if (existsSync(join(d, n))) return { dir: d, name: n }
    const up = dirname(d)
    if (up === d) break
    d = up
  }
  return null
}
const MANAGERS = { "pnpm-lock.yaml": ["pnpm", "add"], "yarn.lock": ["yarn", "add"], "bun.lock": ["bun", "add"], "bun.lockb": ["bun", "add"], "package-lock.json": ["npm", "install"] }

/** What the project at cwd is: language, where bits go, its package manager and the packages it has. */
export function project(cwd) {
  const pkgFile = join(cwd, "package.json")
  const pkg = existsSync(pkgFile) ? JSON.parse(readFileSync(pkgFile, "utf8")) : null
  const lock = upFind(cwd, Object.keys(MANAGERS))
  const [pm, verb] = lock ? MANAGERS[lock.name] : ["npm", "install"]
  return {
    cwd,
    hasPackage: !!pkg,
    lang: existsSync(join(cwd, "tsconfig.json")) ? "ts" : "js",
    dir: existsSync(join(cwd, "src")) ? "src/components/sen" : "components/sen",
    pm, verb,
    has: new Set(Object.keys({ ...pkg?.dependencies, ...pkg?.devDependencies, ...pkg?.peerDependencies })),
  }
}
export const installLine = (p, deps) => `${p.pm} ${p.verb} ${deps.join(" ")}`

/** The import a project writes for a bit in dir: "@/components/sen/x" under src/, else a relative path. */
export function importPath(dir, id) {
  const d = dir.replace(/\\/g, "/").replace(/^\.\//, "").replace(/\/$/, "")
  return d.startsWith("src/") ? `@/${d.slice(4)}/${id}` : `./${d}/${id}`
}

/**
 * Writes bits into the project at opts.cwd. Options: registry, lang ("ts" | "js"), dir, force,
 * install (run the package manager for missing libraries), log(kind, line) for progress,
 * quiet (keep the package manager's output off stdout).
 * Returns { written, skipped, failed, deps, missing, install: { command, ran, ok, output }, imports }.
 */
export async function addBits(ids, opts) {
  const { registry, cwd, force = false, install = true, quiet = false, log = () => {} } = opts
  if (!ids.length) throw new SenError('Name at least one component, e.g. "npx @senui/cli add fireflies".')
  const p = project(cwd)
  const lang = opts.lang || p.lang
  const dir = opts.dir || p.dir
  const root = resolve(cwd, dir)
  const bits = await loadCatalog(registry)
  const res = { dir, lang, written: [], skipped: [], failed: [], deps: [], missing: [], install: null, imports: [] }
  const deps = new Set()
  for (const id of ids) {
    const bit = findBit(bits, id)
    if (!bit) {
      const near = nearIds(bits, id)
      res.failed.push({ id, error: `no such component${near.length ? `; did you mean ${near.join(", ")}?` : ""}` })
      log("fail", `✗ ${id}: no such component${near.length ? ` (did you mean ${near.join(", ")}?)` : ""}`)
      continue
    }
    const got = await getItem(registry, bit, lang)
    if (!got.item) { res.failed.push({ id: bit.id, error: got.error }); log("fail", `✗ ${bit.id}: ${got.error}`); continue }
    for (const f of got.item.files) {
      const to = resolve(root, f.path.replace(/^sen\//, ""))
      if (!to.startsWith(root + sep)) { res.failed.push({ id: bit.id, error: `refused to write outside ${dir}: ${f.path}` }); continue }
      const shown = relative(cwd, to)
      if (existsSync(to) && !force) { res.skipped.push(shown); log("skip", `· ${shown} is already there (use --force to replace it)`); continue }
      mkdirSync(dirname(to), { recursive: true })
      writeFileSync(to, f.content)
      res.written.push({ id: bit.id, path: shown, title: got.item.title })
      log("ok", `✓ ${shown}  ${got.item.title}`)
    }
    res.imports.push(`import { ${bit.name} } from "${importPath(dir, bit.id)}"`)
    for (const d of got.item.dependencies ?? bit.deps ?? []) deps.add(d)
  }
  res.deps = [...deps].sort()
  res.missing = res.deps.filter((d) => !p.has.has(d))
  if (res.missing.length) {
    const command = installLine(p, res.missing)
    res.install = { command, ran: false, ok: false }
    if (install && p.hasPackage) {
      log("info", `Installing ${res.missing.join(" and ")}: ${command}`)
      const r = spawnSync(p.pm, [p.verb, ...res.missing], { cwd, stdio: quiet ? ["ignore", "pipe", "pipe"] : "inherit", shell: process.platform === "win32", encoding: "utf8" })
      res.install.ran = true
      res.install.ok = r.status === 0
      if (quiet) res.install.output = `${r.stdout ?? ""}${r.stderr ?? ""}`.trim().split("\n").slice(-8).join("\n")
      if (!res.install.ok) log("fail", `The install did not finish${r.error ? ` (${r.error.message})` : ""}. Run it yourself: ${command}`)
    }
  }
  return res
}

/** A bit as Markdown: what it is, how to add it, how to use it, every prop. For "npx @senui/cli info" and the MCP server. */
export function describe(bit, { cwd, registry } = {}) {
  const p = cwd ? project(cwd) : null
  const dir = p?.dir ?? "components/sen"
  const pro = bit.tier === "pro"
  const lines = [
    `# ${bit.title} (\`${bit.name}\`, id \`${bit.id}\`)`,
    "",
    [bit.cat && `Kind: ${bit.cat}`, pro ? "Pro (needs a SenUI Pro token)" : "Free (MIT)", bit.tags?.length && `Tags: ${bit.tags.join(", ")}`, `Libraries: ${bit.deps?.length ? `react, ${bit.deps.join(", ")}` : "react only"}`].filter(Boolean).join(" · "),
    `Page: ${HOMEPAGE}/components/${bit.id}/`,
    "",
    bit.desc,
    ...(bit.vi ? ["", `(vi) ${bit.vi}`] : []),
    "",
    "## Add it",
    "",
    `- SenUI CLI: \`npx @senui/cli add ${bit.id}\`${pro ? " (after `npx @senui/cli login`)" : ""}`,
    pro ? `- shadcn CLI: \`npx shadcn@latest add @sen/${bit.id}\` with the @sen registry in components.json` : `- shadcn CLI: \`npx shadcn@latest add ${HOMEPAGE}/r/${bit.id}.json\``,
    `- MCP: the add_components tool with ids ["${bit.id}"]`,
    "",
    "## Use it",
    "",
    "```tsx",
    `import { ${bit.name} } from "${importPath(dir, bit.id)}"`,
    "",
    `<${bit.name} />`,
    "```",
    "",
    "The file is the whole component. Keep it as it is and change the look through props and the CSS variables below, so a later update stays easy.",
  ]
  if (bit.props?.length) {
    lines.push("", "## Props", "", "| Prop | Type | Default | What it does |", "|---|---|---|---|")
    for (const x of bit.props) lines.push(`| ${x.name} | \`${x.type.replace(/\|/g, "\\|")}\` | ${x.default ? `\`${x.default.replace(/\|/g, "\\|")}\`` : ""} | ${x.desc.replace(/\|/g, "\\|")} |`)
  }
  if (bit.vars?.length) lines.push("", "## CSS variables", "", bit.vars.map((v) => `\`${v}\``).join(", "))
  if (registry && !isUrl(registry)) lines.push("", `(Registry on disk: ${registry})`)
  return lines.join("\n")
}

/** One line per bit, for lists. */
export const lineOf = (bit, width = 0) => `${bit.id.padEnd(width)}  ${bit.tier === "pro" ? "[pro] " : ""}${bit.cat ? `${bit.cat} · ` : ""}${bit.desc.length > 110 ? `${bit.desc.slice(0, 109)}…` : bit.desc}`
