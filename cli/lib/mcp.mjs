// "sen mcp": a Model Context Protocol server on stdin/stdout, so Claude Code, Cursor, VS Code and
// other agents can find SenUI components by what they are for, read their props, and add them to
// the project. JSON-RPC 2.0, one message per line, no dependencies.
//
// Tools: search_components, list_components, get_component, add_components.
// The project is the first root the client shares (roots/list), else the folder the server runs in;
// add_components also takes project_dir. Pro components need SEN_TOKEN (or "npx @senui/cli login").
import { existsSync, statSync } from "node:fs"
import { isAbsolute, join, resolve } from "node:path"
import { createInterface } from "node:readline"
import { fileURLToPath } from "node:url"
import { HOMEPAGE, SenError, VERSION, addBits, describe, getItem, lineOf, loadCatalog, token } from "./core.mjs"
import { findBit, nearIds, search } from "./search.mjs"

const PROTOCOLS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"]
const KINDS = ["text", "motion", "background", "component", "agent", "block", "micro", "illustration", "3d"]

const INSTRUCTIONS = `SenUI (${HOMEPAGE}) is a library of animated React components called bits: backgrounds, text effects, motion, UI components, AI agent screens, page blocks, micro-interactions, illustrations and 3D scenes, many drawn from Vietnamese culture. Each bit is one self-contained file that needs only React (a few also need motion or three) and no Tailwind.
How to use these tools:
1. search_components with what the page needs, in plain words ("soft background for a hero", "number that counts up", "nền Tết"). Narrow with kind or tier.
2. get_component on the best one or two to read the props before writing code.
3. add_components to write the file into the project (it installs motion or three when needed), then import it as the result says.
Keep the added file unchanged and set the look through props and the --sen-* CSS variables. Bits respect prefers-reduced-motion; do not stack many canvas or WebGL backgrounds on one page. Pro bits need a SenUI Pro token in SEN_TOKEN; without one, suggest a free bit or tell the user it is Pro.`

const TOOLS = [
  {
    name: "search_components",
    title: "Search SenUI components",
    description: "Find SenUI components by what they should do or look like, in English or Vietnamese. Returns ids, kinds, Free or Pro, and one-line descriptions, best match first.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: 'What the component is for, e.g. "aurora background", "split text reveal", "lunar new year lanterns", "checkout payment sheet".' },
        kind: { type: "string", enum: KINDS, description: "Only this kind." },
        tier: { type: "string", enum: ["free", "pro", "any"], description: "Free (MIT), Pro (needs a token) or any. Default any." },
        limit: { type: "integer", minimum: 1, maximum: 30, description: "How many results. Default 8." },
      },
      required: ["query"],
    },
    annotations: { readOnlyHint: true, openWorldHint: true },
  },
  {
    name: "list_components",
    title: "List SenUI components",
    description: "List SenUI components, newest first, optionally only one kind, tag or tier. Use search_components when you know what you need.",
    inputSchema: {
      type: "object",
      properties: {
        kind: { type: "string", enum: KINDS },
        tag: { type: "string", enum: ["scroll", "cursor", "shader", "canvas", "ai", "dots", "sound", "travel"] },
        tier: { type: "string", enum: ["free", "pro", "any"] },
        limit: { type: "integer", minimum: 1, maximum: 500, description: "Default 50." },
      },
    },
    annotations: { readOnlyHint: true, openWorldHint: true },
  },
  {
    name: "get_component",
    title: "Read a SenUI component",
    description: "Everything needed to use one component: description, import line, every prop with type and default, CSS variables, and the install commands. Set include_source to also get the file (Pro components need a token).",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string", description: 'The id ("aurora"), the component name ("Aurora") or the Vietnamese id.' },
        include_source: { type: "boolean", description: "Add the whole source file. Default false." },
        language: { type: "string", enum: ["ts", "js"], description: "Source language when include_source is set. Default: ts." },
      },
      required: ["id"],
    },
    annotations: { readOnlyHint: true, openWorldHint: true },
  },
  {
    name: "add_components",
    title: "Add SenUI components to the project",
    description: "Write one or more components into the project (components/sen/, or src/components/sen/ when there is a src folder) and install motion or three if they need them. Returns the files written and the import lines.",
    inputSchema: {
      type: "object",
      properties: {
        ids: { type: "array", items: { type: "string" }, minItems: 1, description: "Component ids, e.g. [\"aurora\", \"split-text\"]." },
        project_dir: { type: "string", description: "Absolute path of the project root (the folder with package.json). Default: the client's first root, else the folder the server started in." },
        dir: { type: "string", description: "Folder for the files, relative to the project root. Default components/sen or src/components/sen." },
        language: { type: "string", enum: ["ts", "js"], description: "Default: ts when the project has tsconfig.json." },
        overwrite: { type: "boolean", description: "Replace files already there. Default false." },
        install_dependencies: { type: "boolean", description: "Install motion or three with the project's package manager when a component needs them. Default true." },
      },
      required: ["ids"],
    },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: true },
  },
]

export async function serveMcp({ registry, cwd = process.cwd() }) {
  const out = (msg) => process.stdout.write(`${JSON.stringify(msg)}\n`)
  const note = (line) => process.stderr.write(`sen mcp: ${line}\n`)
  let root = null          // from the client's roots, when it shares them
  let clientRoots = false
  let nextId = 1
  const waiting = new Map() // our requests to the client, by id

  function askRoots() {
    const id = `sen-${nextId++}`
    waiting.set(id, (res) => {
      const uri = res?.roots?.find((r) => r.uri?.startsWith("file://"))?.uri
      if (uri) { root = fileURLToPath(uri); note(`project ${root}`) }
    })
    out({ jsonrpc: "2.0", id, method: "roots/list" })
  }

  /** The project folder for a call: the given one, the client's root, or the folder the server runs in. */
  function projectDir(given) {
    const dir = given ? (isAbsolute(given) ? given : resolve(root ?? cwd, given)) : root ?? cwd
    if (!existsSync(dir) || !statSync(dir).isDirectory()) throw new SenError(`${dir} is not a folder. Pass project_dir, the absolute path of the project root.`)
    if (!existsSync(join(dir, "package.json"))) throw new SenError(`${dir} has no package.json, so it does not look like the project. Pass project_dir, the absolute path of the folder that has the project's package.json.`)
    return dir
  }

  const text = (t, isError = false) => ({ content: [{ type: "text", text: t }], ...(isError ? { isError: true } : {}) })

  const tools = {
    async search_components({ query = "", kind, tier, limit = 8 }) {
      const bits = await loadCatalog(registry)
      const found = search(bits, query, { cat: kind, tier, limit: Math.min(Math.max(1, limit | 0 || 8), 30) })
      if (!found.length) return text(`Nothing matched "${query}"${kind ? ` among ${kind} components` : ""}. Try other words, or list_components${kind ? ` with kind ${kind}` : ""}.`)
      const w = Math.max(...found.map((r) => r.bit.id.length))
      return text([
        `${found.length} match${found.length === 1 ? "" : "es"} for "${query}", best first:`,
        "",
        ...found.map(({ bit }) => `${lineOf(bit, w)}${bit.deps?.length ? ` (needs ${bit.deps.join(", ")})` : ""}`),
        "",
        "Next: get_component with an id for its props, then add_components.",
        ...(found.some((r) => r.bit.tier === "pro") && !token() ? ["[pro] components need a SenUI Pro token (SEN_TOKEN); none is set here."] : []),
      ].join("\n"))
    },

    async list_components({ kind, tag, tier, limit = 50 }) {
      const bits = await loadCatalog(registry)
      const all = search(bits, "", { cat: kind, tag, tier, limit: 10_000 })
      const shown = all.slice(0, Math.min(Math.max(1, limit | 0 || 50), 500))
      const w = Math.max(4, ...shown.map((r) => r.bit.id.length))
      return text([
        `${all.length} component${all.length === 1 ? "" : "s"}${kind ? ` of kind ${kind}` : ""}${tag ? ` tagged ${tag}` : ""}${tier && tier !== "any" ? ` (${tier})` : ""}${shown.length < all.length ? `, showing the newest ${shown.length}` : ""}:`,
        "",
        ...shown.map(({ bit }) => lineOf(bit, w)),
      ].join("\n"))
    },

    async get_component({ id, include_source = false, language = "ts" }) {
      if (!id) throw new SenError("Give the id of a component.")
      const bits = await loadCatalog(registry)
      const bit = findBit(bits, id)
      if (!bit) {
        const near = nearIds(bits, id)
        return text(`No component called "${id}".${near.length ? ` Closest: ${near.join(", ")}.` : ""} Use search_components to look by what it does.`, true)
      }
      let t = describe(bit, { cwd: root ?? cwd, registry })
      if (include_source) {
        const got = await getItem(registry, bit, language === "js" ? "js" : "ts")
        t += got.item
          ? got.item.files.map((f) => `\n\n## Source: ${f.path.replace(/^sen\//, "")}\n\n\`\`\`${language === "js" ? "jsx" : "tsx"}\n${f.content}\n\`\`\``).join("")
          : `\n\n(Source not included: ${bit.id} is ${got.error})`
      }
      return text(t)
    },

    async add_components({ ids, project_dir, dir, language, overwrite = false, install_dependencies = true }) {
      if (!Array.isArray(ids) || !ids.length) throw new SenError('Give ids, e.g. ["aurora"].')
      const at = projectDir(project_dir)
      const log = []
      const r = await addBits(ids.map(String), { registry, cwd: at, dir, lang: language, force: overwrite, install: install_dependencies, quiet: true, log: (_k, line) => log.push(line) })
      const lines = [`Project: ${at}`, ...log]
      if (r.written.length) lines.push("", "Import:", ...r.imports.map((l) => `  ${l}`))
      if (r.install) {
        if (r.install.ran && r.install.ok) lines.push("", `Installed ${r.missing.join(", ")} (${r.install.command}).`)
        else if (r.install.ran) lines.push("", `Installing failed. Run: ${r.install.command}`, ...(r.install.output ? [r.install.output] : []))
        else lines.push("", `These need ${r.missing.join(" and ")}. Run: ${r.install.command}`)
      }
      if (r.skipped.length) lines.push("", "Files already there were left as they are; set overwrite to replace them.")
      if (r.written.length) lines.push("", "Keep the files unchanged; set the look through props (get_component lists them).")
      return text(lines.join("\n"), r.failed.length > 0 && !r.written.length)
    },
  }

  async function handle(msg) {
    // A response to a request of ours (roots/list).
    if (msg.id !== undefined && !msg.method) {
      const done = waiting.get(msg.id)
      waiting.delete(msg.id)
      if (done && msg.result) done(msg.result)
      return
    }
    const { id, method, params = {} } = msg
    const reply = (result) => id !== undefined && out({ jsonrpc: "2.0", id, result })
    const error = (code, message) => id !== undefined && out({ jsonrpc: "2.0", id, error: { code, message } })
    switch (method) {
      case "initialize": {
        clientRoots = !!params.capabilities?.roots
        const asked = params.protocolVersion
        return reply({
          protocolVersion: PROTOCOLS.includes(asked) ? asked : PROTOCOLS[0],
          capabilities: { tools: { listChanged: false } },
          serverInfo: { name: "senui", title: "SenUI", version: VERSION, websiteUrl: HOMEPAGE },
          instructions: INSTRUCTIONS,
        })
      }
      case "notifications/initialized":
        if (clientRoots) askRoots()
        return
      case "notifications/roots/list_changed":
        return askRoots()
      case "ping":
        return reply({})
      case "tools/list":
        return reply({ tools: TOOLS })
      case "tools/call": {
        const fn = tools[params.name]
        if (!fn) return error(-32602, `Unknown tool ${params.name}.`)
        try { return reply(await fn(params.arguments ?? {})) } catch (e) {
          if (!(e instanceof SenError)) note(e.stack ?? String(e))
          return reply(text(e instanceof SenError ? e.message : `Something went wrong: ${e.message}`, true))
        }
      }
      case "resources/list": return reply({ resources: [] })
      case "prompts/list": return reply({ prompts: [] })
      default:
        if (method?.startsWith("notifications/")) return
        return error(-32601, `Method not found: ${method}`)
    }
  }

  note(`SenUI ${VERSION}, registry ${registry}${token() ? ", Pro token set" : ""}`)
  const rl = createInterface({ input: process.stdin, crlfDelay: Infinity })
  const pending = new Set()
  rl.on("line", (line) => {
    if (!line.trim()) return
    let msg
    try { msg = JSON.parse(line) } catch { return out({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }) }
    for (const m of Array.isArray(msg) ? msg : [msg]) {
      const p = handle(m).catch((e) => note(e.stack ?? String(e)))
      pending.add(p)
      p.finally(() => pending.delete(p))
    }
  })
  await new Promise((done) => rl.on("close", done))
  await Promise.all(pending)
}
