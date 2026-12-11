---
name: sen-design
description: >-
  Sen Design, the design skill from SenUI (senui.app) for AI coding agents. It designs and
  builds web pages and product screens that look made for one client: a short brief, a written
  direction (type, colour, shape, motion), copy before layout, real animated components from the
  SenUI library chosen from a bundled index of 400, a motion pass with a budget, and a browser
  check at three widths that ends in a report. Use it whenever the user names sen-design, Sen
  Design or SenUI, and whenever they ask to build, design, redesign, restyle, polish, animate or
  review a landing page, company or product site, portfolio, pricing page, dashboard, app screen,
  AI chat or agent interface in a React, Next.js, Vite, TanStack, Remix or Astro project (plain
  HTML/CSS works without the components), or say a page looks generic, flat, templated,
  "AI-made", or "needs motion". Also use it for a design review that should end in a scored
  report with nothing changed.
---

# Sen Design

Make the page this client would have made with a good designer and a week: it says plainly what is
offered, shows the real thing, holds one visual system from the first screen to the footer, and
moves where movement tells the reader something.

`<skill>` below is this folder. The scripts need Node 22+; the browser check also needs Chrome, Edge
or Chromium. Nothing is installed from npm.

## What kind of job is this

Decide before anything else, and say which in your first line to the user.

| Job | The user says | What you do | Read |
|---|---|---|---|
| **Build** | "make a landing page / site for…" | Steps 1 to 8 | `references/layout.md` |
| **Product UI** | "a dashboard / app screen / chat or agent interface" | Steps 1 to 8; density and states matter more than spectacle | `references/product-ui.md` |
| **Redesign** | "redo / restyle / make this look better" | Audit what exists first, keep what works, then steps 2 to 8 | `references/review.md` |
| **Review** | "review / critique / audit this page" | Look, measure, score, report. Change no file | `references/review.md` |
| **Motion pass** | "add animation / it feels flat / make it feel alive" | Keep layout and copy; steps 6 to 8 only | `references/motion.md` |

A project that already has `.sen-design/direction.md` has been through this skill: read it and stay
inside it. A later session that picks a new typeface because it did not look is how a site ends up
with three visual systems.

## The eight steps

### 1. Read the project, then the brief
Look at the stack, the existing tokens or theme, the components already there, any `DESIGN.md` or
brand file. Existing decisions outrank your preferences: a project with a type scale and a palette
gets pages in that scale and palette.

Then take the brief (`references/brief.md`). You need five things: what is offered, to whom, the one
action the page is for, one fact only this client can claim, and what real material exists (product
screens, photographs, a logo, numbers). Ask only for what you cannot find and cannot sensibly
assume, **three questions at most, in one message**. Everything else you assume, and you write the
assumption down so the user can correct it at the end. A page built on a stated guess is useful
today; ten questions are a meeting.

### 2. Write the direction
One page, `.sen-design/direction.md`, before any layout (`references/direction.md` has the
template and how to choose). It fixes: the idea of the page in one sentence, type (families, a
scale), colour (ground, ink, one accent, what each is for), shape (radii, lines or shadows), density,
what the pictures are, and the character of the motion. Choose from the brief, not from habit: the
direction for a law firm, a synth plugin and a noodle shop should not be interchangeable. If two
directions would both suit, pick the less expected one that still fits the client.

Do not stop to ask for approval unless the user asked to see the direction first. Tell them in two
lines what you chose and carry on.

### 3. Write the copy
All of it, before any layout, in the direction file or a scratch file (`references/copy.md`). The
heading says what the thing is. Every claim has a number, a name or an example behind it. If you
invent a fact (a price, a customer, a statistic) to fill a slot, mark it in your notes: it goes in
the report under "made up, replace". A demo or template has no real client: invent one whole,
consistent fictional client and list it the same way.

### 4. Plan the page as screens
A list, one line per section: its one job, its one visual, its motion if any. Two sections with the
same job become one. A section whose visual you cannot name gets cut or gets a real visual. The
plan is where a page is fixed cheaply (`references/layout.md`).

### 5. Build it, tokens first
Put the direction into custom properties (or the project's theme) before the first component, and
use only those. Build mobile and desktop together; 390px is not a later pass. Real states: hover,
focus, pressed, empty, loading, error wherever a control exists.

**Pick components from the index, never from memory.** The library has about 400 bits and their
names are not guessable:

```bash
node <skill>/scripts/bits.mjs find pricing toggle --free     # search by what it does
node <skill>/scripts/bits.mjs find --cat background --tag shader
node <skill>/scripts/bits.mjs add split-text border-beam     # prints the install commands
```

Each bit is one file that lands in `components/sen/`; open it and read its `Props` type before use.
A bit must do a job the plan names; "it looks impressive" is not a job. Free and Pro, what to do
without a licence, and what to do in a project that is not React: `references/bits.md`.

### 6. Motion pass
After the page stands still and reads well, not before (`references/motion.md`). One easing and
three durations for the whole page, an entrance for the first screen, one signature moment, quiet
feedback on everything clickable, and a still, complete page under `prefers-reduced-motion`. Motion
that does not show order, cause or state is removed.

### 7. Check, look, fix
```bash
node <skill>/scripts/copy-lint.mjs src/            # or the files you wrote
node <skill>/scripts/check.mjs http://localhost:3000/your-page
```
Start the project's dev server yourself if it is not running. The check measures the page at
1440, 768 and 390px (sideways scroll, contrast, tap targets, focus rings, edges, type and colour
count, reduced motion, errors) and saves a screenshot of every screen in `.sen-design/check/`.

**Then open the screenshots and look at them.** The check finds what is broken; only looking finds
what is weak: a first screen with no picture, a heading that wraps to an orphan, a card grid where
one card is taller, a section that looks like the one before it. Compare what you see with the
direction file. Fix, rerun, at most three rounds. A rule that is wrong about this page can be
waived with a reason (`references/check.md`); a waiver is not a way to finish early.

If the check says `SEN CHECK: SETUP`, the browser or Node is missing: tell the user what to
install, finish with the copy lint and a careful read of your own CSS at the three widths, and say
in the report that the page was not checked in a browser.

### 8. Report
End with the report in `references/report.md`, in that order, and save it as
`.sen-design/report.md`. Verdict first. Then what was assumed, what was made up and must be
replaced, what was waived, and what would be better with material the client has not given yet.
Short: the user reads this instead of the diff.

## What makes a page look generated

These are habits, not crimes, and each has a reason it reads as nobody's work. When you catch
yourself reaching for one, make the decision instead of the default.

- **A purple-to-blue gradient on white, or a dark page with a glowing blob.** The accent was not
  chosen. Take it from the client: their product, material, place or logo. Dark with emitted light
  is right when that is the client's real medium (a render studio, a game, a night venue); then
  the light is their work, shown, and the direction says so.
- **Everything centred, top to bottom.** Centre is for one short statement. A page needs a left
  line to hang things on.
- **A pill badge above the heading** ("✨ New", "Introducing"). It delays the one sentence that
  matters. Cut it unless it carries news with a date.
- **Three cards in a row, each an icon in a tinted square, a two-word title and one sentence.** It
  shows that there are three things, not what any of them is. Show the thing: a screen, a number, a
  before and after.
- **The same fade-up on every element.** Motion with no order says nothing. See the motion pass.
- **Gradient text, glass cards, a soft shadow on everything.** Decoration doing the work of
  hierarchy. Size, weight and space come first.
- **Made-up logos under "Trusted by", five-star quotes from nobody.** A reader who spots one
  invented proof distrusts the rest. No proof beats fake proof; a real number beats both.
- **A dashboard screenshot tilted in perspective.** It hides the product. Show one real part of it,
  straight on, large enough to read.
- **Sections of equal weight.** A page has one loud moment, two or three medium ones and quiet
  connective tissue. Equal volume everywhere is noise.

## The standing rules

1. One system: two type families at most (plus a mono for code), one scale, one accent, three or
   four radii, one easing. Written in the direction, held to the footer.
2. The first screen says what it is, shows it, and offers the one action, at 1440 and at 390.
3. Every section has a real visual or is typography on purpose. No empty tinted box standing in for
   a picture, no caption explaining a decoration.
4. One left line down the page; equal space left and right. Near misses read as mistakes.
5. Text meets 4.5:1 (3:1 at 24px and up); controls are 44px on touch, never under 24; focus is
   visible; the page works from the keyboard.
6. Under reduced motion the page is complete and still.
7. Nothing invented is presented as fact about a real company. Placeholders are named as such in
   the report.

## Where things are

| File | When to read it |
|---|---|
| `references/brief.md` | Step 1: what to find, what to ask, what to assume |
| `references/direction.md` | Step 2: choosing type, colour, shape, density; the file's template |
| `references/copy.md` | Step 3, and whenever words are written or reviewed |
| `references/layout.md` | Steps 4 and 5 for sites and landing pages |
| `references/product-ui.md` | Steps 4 and 5 for dashboards, app screens, AI and agent interfaces |
| `references/bits.md` | Before installing any component; Pro; non-React projects |
| `references/motion.md` | Step 6, and every motion-pass job |
| `references/check.md` | Step 7: each rule, what a finding means, waivers |
| `references/review.md` | Redesign and review jobs: the audit and the scorecard |
| `references/report.md` | Step 8: the report's exact shape |
| `README.md` | For people, not for you: install, prompts, common problems |
