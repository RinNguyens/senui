# The check

```bash
node <skill>/scripts/copy-lint.mjs <files or folders>
node <skill>/scripts/check.mjs <url or .html file> [--out .sen-design/check] [--widths 1440,768,390] [--no-shots]
```

`check.mjs` opens the page in a real browser at each width, walks down it once so anything that
waits to be seen has been seen, measures, and saves one screenshot per screen
(`w1440-1.png`, `w1440-2.png`, …, plus `w1440-reduced-motion.png`) and `report.json`. It ends on
one line:

| Last line | Meaning | What you do |
|---|---|---|
| `SEN CHECK: PASS` | Nothing broken was measured | Look at the screenshots, then report |
| `SEN CHECK: PASS (n to weigh)` | Only warnings | Weigh each: fix, or say why it stands |
| `SEN CHECK: FAIL (n to fix, …)` | At least one failure | Fix and rerun, up to three rounds |
| `SEN CHECK: SETUP (reason)` | It could not run | See below |

Run it against the page as a visitor gets it: the dev server URL, the exact route. Start the
server yourself if needed, and wait until it answers.

## Rules

`FAIL` rules are things a visitor would hit. `warn` rules are signs of a system not held; they
are often right and sometimes not.

| Rule | Level | What it measures | Usual fix |
|---|---|---|---|
| `overflow-x` | FAIL | The page is wider than the window | Find the named element: a fixed width, a long word, a negative margin, a 100vw inside padding |
| `contrast` | FAIL | Text under 4.5:1 (3:1 at 24px and up) against what is really behind it | Darken the text or the ground; quiet text is the usual culprit |
| `tap-target` | FAIL / warn | Controls under 24px (fail) or under 40px (warn) at 768 and 390 | Pad the control, not the icon |
| `text-small` | FAIL / warn | Text under 10px (fail) or 12px (warn) | Raise it; only chart ticks may be 11px |
| `img-alt`, `img-broken` | FAIL | Image with no `alt`, or that did not load | `alt=""` for decoration, a description otherwise; fix the path |
| `focus-ring` | FAIL | Of the first eight Tab stops, some show no change | A `:focus-visible` outline in the accent, 2px, offset 2px |
| `reduced-motion` | FAIL / warn | Text that never appears (fail) or things still moving (warn) with reduced motion on | Make the visible state the default; see `motion.md` |
| `js-error`, `request-failed` | FAIL | The page threw, or a request returned 4xx/5xx | Fix it; do not waive |
| `first-screen` | warn | The h1 or any action is below the first screen | Shorten the hero or move the action up |
| `headings` | warn | Not exactly one h1, or a level skipped | Fix the outline; style is separate from level |
| `edges` | warn | A block starts a few pixels off the page's left line, or sits unevenly between the sides | Put it on the container, or make it properly full-bleed |
| `type-families`, `type-scale` | warn | More than three families, or more than nine sizes | Return to the direction's scale |
| `accents` | warn | More than three strong hues in the interface | One accent; state colours only for state |
| `radii` | warn | More than five corner radii | Return to the direction's set |
| `line-length` | warn | A paragraph running past about 95 characters a line | `max-width: 65ch` |
| `text-clipped` | warn | A heading or button cut by its own box | Let it wrap, or shorten it |
| `input-zoom` | warn | A field under 16px at 390 (iOS zooms on focus) | 16px on phones |
| `motion-budget` | warn | More than four areas looping on the first screen | Keep one |
| `never-shown` | warn | Text still at opacity 0 after the whole page was scrolled | A reveal that never fires; fix its trigger |
| `layout-shift` | warn | The layout jumps while loading | Give images, fonts and late content their size up front |
| `img-soft` | warn | An image stretched well past its real size | A larger source |
| `console-error`, `dom-size` | warn | `console.error` output; over 4,000 elements | Read it; trim |

Contrast is measured against what is really under the text at that point. Text over a picture,
gradient, canvas or video cannot be measured and is skipped, so look at those places yourself in
the screenshots.

## Findings inside SenUI components

The counting rules (`type-families`, `type-scale`, `accents`, `radii`) leave out everything inside
a SenUI component: those sizes and radii are the library's, and the rules are there to catch
drift in the page's own system. Rules about what a visitor meets (`contrast`, `tap-target`,
`text-small`, `input-zoom`, `headings`) do count components, and say how many of the places are
inside one. For those: set the component's `--sen-` variables first (contrast nearly always yields
to its dim and faint variables); if there is no variable for it, change your copy of the file
(`bits.md`). A warning that is only about a library's chart ticks can stand, with a line in the
report.

## Looking at the screenshots

The measured rules cover perhaps a third of what makes a page good. Open the screenshots (all of
1440 and 390, a sample of 768) and go through this list, which no script can:

- First screen: do I know what this is and what to do, in three seconds, at both widths?
- Does each section have a real visual, filled and rendered (no blank canvas, no empty frame)?
- Is there one loud moment, or is everything the same volume? Do two neighbours look alike?
- Headings: any orphan word, any awkward break, any heading wrapping to four lines on a phone?
- Rows of cards: equal heights, aligned baselines, the same padding?
- Anything touching an edge, overlapping, or cut off? Text over a picture still readable?
- Does the page look like the direction file says it should?
- At 390: is anything just the desktop layout squeezed?

Screenshots are taken by scrolling the page one screen at a time, after it has been walked once,
so a pinned or scroll-driven section shows the state it has at that scroll position (a section
pinned for three screens appears in three shots). A long entrance can still be caught part-way. Before debugging a chart that looks unfinished, compare it
with `w<width>-reduced-motion.png`, which shows the resting state. Motion itself, and anything
that needs a click, a hold or a drag, the check cannot exercise: judge those from the code and,
where you have a browser tool, by using the page. Say in the report which interactions you tried.

## Waivers

A rule can be wrong about a page: an intentionally tiny legal line, a decorative marquee that is
meant to overflow inside a clipped strip, a brand palette with four hues. Record it in
`.sen-design/waivers.json`:

```json
[{ "rule": "accents", "match": "", "reason": "The brand palette has four colours by design (brand guide p. 3)." }]
```

The check reads the file given with `--waivers`, else `waivers.json` beside the `--out` folder,
else `.sen-design/waivers.json`. `match` is optional text that the finding's message or element must contain, to waive one instance
and not the rule. At most five waivers are honoured; each appears in the check's output and must
appear in the report. Never waive `js-error`, `request-failed`, `img-broken`, or a `contrast`
failure on text people need to read.

## When it cannot run

`SEN CHECK: SETUP` gives the reason:

- **No browser found:** Chrome, Edge or Chromium is not installed, or is somewhere unusual. Ask
  the user to install one or set `CHROME_PATH`.
- **Node too old:** needs Node 22 or newer.
- **Connection refused:** the dev server is not running or the URL is wrong. Start it, wait, retry.
- **Sandboxed environment:** the browser cannot start. Use the project's own browser tool if you
  have one to take screenshots at 1440 and 390, do the looking list above, and say in the report
  that the measured check did not run.

Do not report a page as checked when it was not.
