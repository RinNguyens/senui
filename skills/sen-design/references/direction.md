# The direction

One page that fixes the visual system before anything is laid out. It exists for three readers:
you, so that section nine matches section one; the user, who can change a typeface here in a
minute instead of after the build; and the next session, which reads it and stays inside it.

Save it as `.sen-design/direction.md`. If the project already has a design file, tokens or a
theme, the direction records those and adds only what is missing.

## Template

```markdown
# Direction: <client>

**The page in one sentence:** <what it must make a visitor understand or do>
**The idea:** <the one thing that makes this page this client's, e.g. "the forecast chart is the
hero and every section is a reading of it">

## Type
- Display: <family, weight, tracking> — why it suits this client
- Text: <family>; mono: <family, only for code and data>
- Scale: 13 / 15 / 17 / 21 / 28 / 44 / 72 (px at 1440; the top two step down on phones)

## Colour
- Ground <hex>, ink <hex>, quiet text <hex> (contrast on ground: n:1), line <hex>
- Accent <hex>: used for <the one action and the one highlight>, nowhere else
- Meaning colours, if the product has states: good, warning, bad

## Shape and depth
- Radii: <e.g. 6 controls, 14 cards, pill for tags>
- Separation by <hairlines | tone steps | shadow on floating things only>
- Density: <airy | regular | dense>, section padding <n>px desktop, <n>px phone

## Pictures
- <What the real visuals are and where they come from>

## Motion
- Ease <cubic-bezier>, durations <fast / base / slow>
- Entrance: <what the first screen does on load>
- Signature moment: <the one piece of motion people would describe to a friend>
- Bits: <ids chosen, each with its job>

## Assumed
- <each thing you decided without being told>
```

## Choosing, not defaulting

Start from the subject, not from a library of looks. Three questions produce most of a direction:

1. **What does this client's world look like when no designer is around?** A terminal, a printed
   timetable, a workshop bench, a ledger, a kitchen pass, a lab notebook. The honest materials of
   the trade are a better source than this year's landing pages.
2. **What should the visitor feel in the first second?** Calm and in control, excited, reassured,
   curious. That sets density, contrast and how much moves.
3. **What is the one real thing the page keeps returning to?** A chart, the product screen, a
   photograph, a number. That becomes the idea.

Then make the choices pull the same way. A precise, engineered product: tight grotesque, hairlines,
small radii, fast exact motion. A warm, made-by-hand business: a serif or humanist face, generous
space, soft tone steps, slower motion with a little overshoot. Mixed signals (playful rounded type
on a compliance product) are what makes a page feel off without anyone knowing why.

## Type

- Two families at most, and often one is enough: a display cut and a text cut of the same family
  hold together without effort. Add a mono only where there is code or tabular data.
- Pick the display face for the client. If you notice you are choosing the face you used last time,
  choose again. A few pairings by character, all freely licensed:

  | Character | Display | Text |
  |---|---|---|
  | Engineered, exact | Geist, Inter Tight, Hanken Grotesk | the same family |
  | Editorial, considered | Fraunces, Newsreader, Instrument Serif | Inter, Source Sans 3 |
  | Warm, human | Bricolage Grotesque, DM Sans, Figtree | the same, or Source Serif 4 |
  | Technical, raw | JetBrains Mono, IBM Plex Mono, Space Grotesk | IBM Plex Sans |
  | Confident, loud | Archivo (expanded cuts), Anton, Unbounded | Archivo, Manrope |
  | Vietnamese or other diacritic-heavy text | Be Vietnam Pro, Lexend, Noto Serif | the same |

  Check that the face has the glyphs the copy needs before committing; stacked diacritics clipped
  by a tight line-height is a real bug.
- A scale, not sizes: six or seven steps with a ratio around 1.25 to 1.33 for text and a jump to
  display. Display type wants tight tracking (-0.02 to -0.04em) and tight leading (0.95 to 1.1);
  text wants 1.5 to 1.65 and a measure of 45 to 80 characters.
- Hierarchy by size and weight first, colour second, decoration never. If two levels are hard to
  tell apart, widen the gap; do not add a border.
- Load fonts properly: `font-display: swap`, preload the display cut, a metric-matched fallback so
  the heading does not jump. Where the project gives you no way to load a font (a single component
  file, a template with no head), name the face first in the stack with a close system fallback
  after it, look at the page in the fallback, and put the font under "Needs you" in the report.

## Colour

- Ground, ink, quiet text, line, one accent. That is a complete palette for most pages.
- The ground need not be white. An off-white, a deep ink, a paper tone or a strong brand field each
  sets a mood before a word is read. Dark is a decision, not a default for "tech".
- The accent comes from the client: the product's own colour, a material, the logo. It marks the
  one action and one kind of emphasis. Spend it rarely and it keeps its meaning; an accent on six
  things is a second ground.
- Neutrals carry a trace of the accent's hue; dead grey next to a warm accent looks unrelated.
- State colours (good, warning, bad) are a separate set and are never used as decoration.
- Check contrast when choosing, not at the end: quiet text needs 4.5:1 on the ground too, and an
  accent used for text must pass as text.
- If there are two themes, design both. An inverted light theme is not a dark theme.

## Shape and depth

- Radii in a short set: one for controls, one for cards, pill if tags or buttons want it. Nested
  radii shrink by the padding between them.
- Choose how surfaces are told apart, once: hairlines, or steps of tone, or shadow. Shadows belong
  to things that float (menus, dialogs, a lifted card). A shadow on every card flattens them all.
- Density is a brand decision. Airy reads premium and slow; dense reads capable and fast. Pick one
  and keep the section rhythm regular: the same vertical padding, with one or two deliberate
  exceptions for the loud moments.

## Staying inside it

Everything in the direction becomes a custom property or a theme value before the first component
is written. During the build, a colour, size or radius that is not in the direction is either a
mistake or a reason to amend the direction; do it there, not inline. The browser check counts
families, sizes, hues and radii for exactly this reason.
