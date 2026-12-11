<p align="center">
  <a href="https://senui.app"><img src="assets/icon.svg" width="64" height="64" alt="SenUI" /></a>
</p>

<h1 align="center">SenUI</h1>

<p align="center">
  <b>Animated React components you copy and own.</b> Rooted in Vietnamese craft, made for everyone.
</p>

<p align="center">
  <a href="https://senui.app"><img alt="senui.app" src="https://img.shields.io/badge/senui.app-visit-ec4899?style=for-the-badge" /></a>
  <a href="components"><img alt="223 free components" src="https://img.shields.io/badge/free_components-223-17171c?style=for-the-badge" /></a>
  <a href="LICENSE"><img alt="MIT licence" src="https://img.shields.io/badge/licence-MIT-3b82f6?style=for-the-badge" /></a>
</p>

<p align="center">
  <img src="assets/hero.svg" width="100%" alt="A lotus pond drawn in dots" />
</p>

This repository holds the 223 free SenUI components, the `@senui/cli` client and the Sen Design
skill. Each one runs live, with controls, on [senui.app/components](https://senui.app/components).

## Install a component

Each component is one React file in [`components/`](components). Add one with the shadcn CLI:

```bash
npx shadcn@latest add https://senui.app/r/aurora.json
```

or with the SenUI CLI in [`cli/`](cli), which can also search the catalogue:

```bash
node cli/sen.mjs add aurora
```

Or copy the file from `components/` into your project. A component imports React and nothing else;
the few that need springs use `motion`, and the 3D ones use `three`.

## What is here

| | |
| --- | --- |
| [`components/`](components) | 223 free components: component 76, background 39, micro 27, text 26, motion 26, illustration 18, other 11. |
| [`cli/`](cli) | `@senui/cli`: add components from the terminal, or let a coding agent search and add them over MCP. |
| [`skills/sen-design/`](skills/sen-design) | Sen Design, a skill that helps a coding agent design pages with these components. |

SenUI Pro adds more components and whole page templates, for one payment: [senui.app/pricing](https://senui.app/pricing).
They are not in this repository.

## Contributing

Found a bug in a component? Open an issue with the component's name and what you saw. The site itself is
developed in a separate repository; changes made here are copied over by hand.

## Licence

MIT for the code in this repository. The SenUI name and logo are not covered by it: see [LICENSE](LICENSE).
