# @senui/cli

Adds [SenUI](https://senui.app) components to your project, from the terminal or from your coding
agent over MCP. Each bit is one file that only needs React (a few also need `motion` or `three`), so
the CLI writes that file and installs those two libraries when a bit uses them.

```bash
npx @senui/cli add fireflies split-text        # copy two bits into components/sen/
npx @senui/cli search soft hero background     # find bits by what they are for (English or Vietnamese)
npx @senui/cli info aurora                     # props, import line, install commands
npx @senui/cli list --kind text                # one kind; or "list scroll" for ids containing a word
npx @senui/cli mcp                             # MCP server for Claude Code, Cursor, VS Code…
npx @senui/cli login                           # keep a SenUI Pro token, so Pro bits install too
```

| Option | Meaning |
|---|---|
| `--dir <folder>` | Where the files go. Default `src/components/sen` when there is a `src/`, else `components/sen` |
| `--js`, `--ts` | JavaScript or TypeScript. Default: TypeScript when `tsconfig.json` exists |
| `--force` | Replace files already there |
| `--no-install` | Print the `motion`/`three` install command instead of running it |
| `--kind <kind>` | `search` and `list`: text, motion, background, component, agent, block, micro, illustration or 3d |
| `--free`, `--pro` | `search` and `list`: only free or only Pro bits |
| `--source` | `info`: print the source file too |
| `--registry <url or folder>` | Another registry. Default `https://senui.app/r`, or `SEN_REGISTRY` |

The Pro token is read from `SEN_TOKEN`, then from `~/.config/sen/token` (written by `npx @senui/cli login`).

## MCP server

`npx @senui/cli mcp` speaks the Model Context Protocol on stdin/stdout. Tools:

| Tool | What it does |
|---|---|
| `search_components` | Ranks bits by what they are for: "soft background for a hero", "number that counts up", "nền Tết" |
| `list_components` | One kind, tag or tier, newest first |
| `get_component` | Description, import line, props table, CSS variables, and the source when asked |
| `add_components` | Writes bits into the project and installs `motion`/`three` when needed |

It writes into the first root the client shares (the open folder), else the folder it was started
in, and only into a folder that has a `package.json`; `add_components` also takes `project_dir`.

```bash
claude mcp add senui -- npx -y @senui/cli mcp                       # Claude Code
claude mcp add senui -e SEN_TOKEN=sen_… -- npx -y @senui/cli mcp    # with SenUI Pro
```

Cursor (`.cursor/mcp.json`), Windsurf and Claude Desktop:

```json
{ "mcpServers": { "senui": { "command": "npx", "args": ["-y", "@senui/cli", "mcp"], "env": { "SEN_TOKEN": "sen_…" } } } }
```

VS Code (`.vscode/mcp.json`): `{ "servers": { "senui": { "type": "stdio", "command": "npx", "args": ["-y", "@senui/cli", "mcp"] } } }`

## Where the data comes from

`<registry>/catalog.json` lists every bit, free and Pro, with descriptions and props but no source
(written by `tools/catalog-index.mjs` from `node tools/registry.mjs`). Free sources come from
`<registry>/<id>.json` (or `js/<id>.json`), Pro sources from `<registry>/pro/<id>.json` with the token.
The same files work with shadcn: `npx shadcn@latest add https://senui.app/r/fireflies.json`.

## Trying it from this repository

Not published to npm yet: the package name is still to be checked (see ROADMAP, D-009). From this
repository: `node tools/registry.mjs`, then in another project
`node /path/to/sen/cli/sen.mjs add fireflies --registry /path/to/sen/public/r`, or for an agent
`claude mcp add senui -- node /path/to/sen/cli/sen.mjs mcp --registry /path/to/sen/public/r`.
Tests: `node tests/mcp.test.mjs` (part of `pnpm test`).
