# Bits: the SenUI component library

A bit is one React file: an animated component, a background, a text effect, a control, or (Pro) a
whole product block or 3D scene. It imports React and at most `motion` or `three`, carries its own
styles under a `sen-` prefix, renders on the server, and rests on a finished still frame under
reduced motion. Because each is a single owned file, you can open it, read it and change it.

There are about 400. **Never guess an id or a prop name.** Search the index that ships with this
skill, install, then read the file.

## Find

```bash
node <skill>/scripts/bits.mjs cats                              # groups and counts
node <skill>/scripts/bits.mjs find number count up --free       # words for what it does
node <skill>/scripts/bits.mjs find --cat background --tag shader --limit 20
node <skill>/scripts/bits.mjs find agent approval --pro
node <skill>/scripts/bits.mjs show number-flow                  # one entry in full
```

Groups: `text`, `motion` (entrances, scroll, marquees), `background`, `component`, `micro`
(controls and feedback), `illustration`, and, Pro only, `agent` (screens for AI agent products: threads,
approvals, plans, replays), `block` and `3d`. Tags: `cursor`, `scroll`,
`ai`, `shader`, `canvas`, `sound`, `dots`, `travel`.

Search by the job, in plain words, and try two or three phrasings. Many bits keep a name from
Vietnamese craft or street life (`lantern-rise`, `ink-reveal`, `bronze-drum`); the description says
what each does on a page, and several are general-purpose under a specific name.

## By job

Starting points; search for alternatives before settling.

| Job on the page | Free bits to look at | Pro, if the user has it |
|---|---|---|
| Heading arrives | `split-text`, `scramble-text`, `text-morph`, `variable-proximity` | |
| One changing word or number | `rotating-words`, `number-flow`, `price-toggle` | |
| Text that streams like a model's answer | `stream-text`, `terminal-type`, `thinking-indicator` | `reasoning-receipt` |
| Emphasis while reading | `scroll-highlight`, `shiny-text` | |
| Things enter as they are scrolled to | `scroll-reveal`, `ink-reveal`, `line-draw`, `pixel-dissolve` | |
| Scroll tells a story | `sticky-stack`, `horizontal-scroll`, `scroll-scrub`, `parallax-layers` | `scroll-camera`, `story-hero` |
| A strip of logos or words | `logo-marquee`, `curved-marquee`, `scroll-velocity` | |
| A calm background for one section | `mesh-gradient`, `grain-gradient`, `dither-gradient`, `topo-lines`, `flow-field`, `dot-field`, `aurora`, `light-rays` | `water-ripple`, `dot-globe`, `silk-ribbon` |
| A card that answers the pointer | `spotlight-card`, `tilt-card`, `border-beam`, `glass-surface` | `layered-glass` |
| A grid of unequal features | `bento-grid`, `filter-grid`, `card-stack` | |
| Showing connection or flow | `animated-beam`, `orbit`, `timeline`, `railway-stepper` | `agent-relay` |
| Before and after | `compare-slider`, `code-diff`, `exploded-layers` | `suggest-diff` |
| Navigation and switching | `animated-tabs`, `liquid-tabs`, `dock`, `command-menu` | `gooey-menu` |
| Feedback on a control | `magnetic`, `click-spark`, `checkbox-draw`, `elastic-slider`, `toast-stack`, `theme-reveal`, `use-sound` | `paper-confetti` |
| An AI chat or agent screen | `prompt-input`, `chat-bubbles`, `tool-steps`, `citation-chips`, `answer-card`, `thinking-indicator` | `agent-composer`, `approval-gate`, `run-inspector`, `agent-crew`, `model-picker` |
| A dashboard section | `activity-rings`, `power-meter`, `tier-bar`, `animated-list` | `metric-chart`, `smart-table`, `pulse-board`, `cohort-retention`, `conversion-funnel`, `kanban-board` |
| Pricing | `price-toggle`, `number-flow`, `spotlight-card` | `pricing-plans`, `price-calculator` |
| A 3D or scene hero | (none free: use a shader background) | `particle-morph`, `glass-blob`, `globe-3d`, `svg-extrude`, `model-viewer` |
| Spot illustration for an empty or feature cell | `integration-hub`, `layer-stack`, `chart-insight`, `doc-scan`, `vault-lock` | `empty-scenes` |

## Install

```bash
node <skill>/scripts/bits.mjs add split-text number-flow bento-grid
```

prints the command for this set, normally:

```bash
npx shadcn@latest add https://senui.app/r/split-text.json https://senui.app/r/number-flow.json
```

Files land in `components/sen/` (or `src/components/sen/`). A project without shadcn's
`components.json` can use `npx @senui/cli add <ids>` instead, which only writes the files; bits that need
`motion` or `three` say so in the index, and those packages must then be installed. JavaScript
projects use `https://senui.app/r/js/<id>.json`.

Then **open the file**. The first line says what the bit does; the exported `<Name>Props` type has
a comment on every prop. Shared prop names across the library: `className`, `style`, `children`,
`speed` (1 is normal), `paused`, `color` / `colors`, `seed`, `inView`, `as`.

If the registry cannot be reached (offline, or a locked-down machine), do not stall: build the
effect by hand in CSS for this page, and say in the report which bit you would have used.

## Theming a bit: the technique

"Theme it" means four concrete things. Do them for every bit before judging how it looks.

1. **See what it exposes.** `node <skill>/scripts/bits.mjs show <id>` lists the bit's CSS variables
   (`vars`) and its own `maxWidth` if it has one. The file itself is the full truth: read its
   `<style>` block as well as its props.
2. **Pass colours as variables through `style`,** on the bit's root:
   `style={{ "--sen-ts-color": "var(--ink)", "--sen-ts-dim": "var(--quiet)" } as React.CSSProperties}`.
   Most bits derive their quiet text from the main colour at reduced strength (variables ending
   `-dim`, `-faint`, `-muted`). That default is tuned for a white or near-black ground and often
   falls under 4.5:1 on a tinted one, so **set the dim and faint variables to the direction's quiet
   text colour** whenever the ground is not plain white or black. The browser check will tell you
   if you forgot.
3. **Fit it to your grid.** Blocks and larger components carry their own frame (padding, border,
   background, a `max-width` around 760px). Inside your own panel, override on the root:
   `style={{ maxWidth: "none" }}`, and drop the frame (`padding: 0, border: 0, background:
   "transparent"`) when your panel already draws one. Give a bit the width it needs: several lay
   out by the window's width, not their column's, so a wide component in a narrow column on a wide
   screen can crowd. Look at it at 1440 in the column you gave it.
4. **Keep your reset out of its way.** A page reset such as `.page button { color: inherit }` has
   the same weight as a bit's own single-class rule and can win, silently turning a label the same
   colour as its button. Write resets at zero weight: `:where(.page) :where(button, input) { … }`.

**When a bit still fails the check and exposes no prop or variable for it** (a control under 24px,
a hard-coded colour that misses contrast): the file is yours. Change your copy, keep the change
small, and list it in the report under "Components" so an update does not silently undo it. Do not
waive a real failure because it came from a library.

**When bits are already in the project** (a `components/sen/` folder, or another path the project
uses): import from where they are and install only what is missing. Check before installing.

## 3D and scroll bits: read these three things first

The 3D bits (Pro) and the scroll bits decide a section's layout, so learn their limits from the
file before planning around them:

- **How it sizes.** A 3D bit draws into its box with a fixed camera, so the subject usually fills
  well under the box's height; give it a tall box and check at 390. Most set `position: relative`
  themselves and want a positioned wrapper with a real height.
- **Its first and resting frame.** Under reduced motion and before it starts, a bit shows one
  still: often the first item you pass (the first shape, the first slide). Order your data so
  that frame is the best one.
- **What it takes and gives.** Some accept only image URLs (an inline SVG as a data URI works),
  some can report the current item (`onChange`) but cannot be driven from outside, some ignore
  strokes or need something behind them for a glass finish. Scroll bits may publish their progress
  to their children as a CSS variable (`horizontal-scroll` sets `--sen-hs-p` from 0 to 1), which
  is the simplest way to tie your own motion to the same scroll. A value scrubbed by scroll rests
  at its start under reduced motion, so set the finished state by hand there.

## Using a bit well

- **A job from the plan, or no bit.** The page needs "the heading arrives" or "this number changes
  when the toggle flips"; it does not need "something cool here".
- **Theme it.** A bit dropped in with its demo colours is a sticker. Pass the direction's colours
  through `color`, `colors` and the bit's `--sen-…` variables; match radii and type to the page.
- **Budget.** One background bit per page, behind one section. One text effect per screen, on a
  phrase whose meaning fits the effect. One signature moment for the whole page. Micro-interactions
  can be everywhere because they are small.
- **Respect the reader's text.** Do not run a scramble or a glitch on body copy, or on a heading
  the visitor needs in the first second unless it settles within about 600 ms.
- **Culture is not decoration.** A bit with a specific origin (a water puppet, a lunar calendar, a
  Tết envelope) belongs on a page whose subject it fits. For general pages use the general bits.
- **Weight.** A shader or 3D bit costs frames and battery. One per screen, `paused` or unmounted
  when off screen, and a still fallback on small phones if it stutters.

## Free and Pro

The index marks each bit `free` or `pro`. Free bits install with no account. Pro bits come from a
private registry and need the buyer's token:

- `SEN_TOKEN` in the environment (or `.env.local`), and the `@sen` registry in `components.json`.
  Then `npx shadcn@latest add @sen/<id>`.
- Check for the token before planning around a Pro bit: `test -n "$SEN_TOKEN"` or look for it in
  `.env.local` (do not print its value).
- **No token:** build with free bits. If a Pro bit would do a planned job clearly better, name it
  once in the report under "Would be better with". Do not write a page that needs Pro to work, do
  not nag, and do not rebuild a Pro bit from its description: the user asked for a page, and the
  free library is enough to make a good one.

Bits are licensed for use in the user's own and client projects; they may not be repackaged into a
competing component library or template pack.

## Projects that are not React

Bits are React components. In plain HTML, Vue, Svelte or an Astro project without React, the skill
works the same way through direction, copy, layout, motion and the check, and the motion is written
by hand in CSS and a little script. In Astro, a bit can run as a React island
(`client:visible`) if the project has the React integration; add it only if the user agrees.
