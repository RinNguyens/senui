# The report

The last thing you write, shown to the user and saved as `.sen-design/report.md`. The user reads
this instead of the diff, so it is short, ordered by what they must act on, and exact about what
was not done. Leave out any heading that has nothing under it.

## After a build, a redesign or a motion pass

```markdown
# Sen Design report: <page> (<date>)

**Verdict:** <Ready | Ready with open items | Not checked in a browser> — <one sentence>
**Check:** SEN CHECK: PASS (2 to weigh) at 1440, 768, 390 · copy lint: PASS
**Where:** <route or file> · <files added or changed, as links>

## What it is
<Two or three sentences: the idea, the direction in a phrase (type, colour, the signature
moment), the sections in order.>

## Needs you
- **Made up, replace:** <each invented fact with file:line — prices, names, numbers, quotes>
- **Placeholders:** <each picture standing in for a real one, with the size and crop needed>
- **Assumed:** <audience, action, tone — anything decided without being told>

## Left open
- <each warning that stands, with why>
- **Waived:** <rule — reason> (only if any)

## Components
<Bits used, each with its job: `split-text` (hero heading), `number-flow` (pricing toggle)…>
**Would be better with:** <at most two Pro bits and the job each would do> (only if relevant)

## Next
<One or two things worth doing next, most valuable first. Not a list of everything possible.>
```

For a redesign add, right under the verdict: `**Before → after:** 19/40 → 33/40`, the scorecard
as a two-column table, and two or three paired screenshots.

## After a review (nothing was changed)

```markdown
# Sen Design review: <page> (<date>)

**Score:** 23/40 — <one sentence that says what kind of problem this page has>
**Check:** SEN CHECK: FAIL (3 to fix, 7 to weigh) · copy lint: 9 to weigh

| Clarity | Specificity | Hierarchy | System | Visuals | Motion | Responsive | Access & craft |
|---|---|---|---|---|---|---|---|
| 2 | 2 | 3 | 3 | 2 | 3 | 4 | 4 |

## The three that matter most
1. **<Finding>** — <where> · <what the visitor loses> · <the fix>
2. …
3. …

## The rest, by area
<Short bullets, each with a place (file:line or screenshot) and a fix.>

## Keep
<What already works and should survive any redesign.>

## If you want it fixed
<The order you would do it in, in two or three steps.>
```

## Rules for both

- **Verdict first, and honest.** "Ready" means the check passed and you looked at the
  screenshots. If the browser check did not run, the verdict says so.
- **Nothing hidden in the middle.** Invented facts and placeholders go under "Needs you" every
  time, even when there is only one.
- **Say what you did not do.** A section cut for lack of material, a state not built, a width not
  looked at.
- **No self-praise** ("stunning", "polished"). Describe; the page speaks for itself.
- **Under a screen long** for a build. A review may run to two.

## What this skill leaves in the project

```
.sen-design/
  direction.md      the system; read it first next time
  report.md         the latest report
  check/            report.json and screenshots from the latest check
  before/           the first check of a redesign or review
  waivers.json      only if a rule was waived
```

Suggest once that `.sen-design/check/` and `.sen-design/before/` go in `.gitignore` (screenshots),
and that `direction.md` is committed. Do not edit `.gitignore` unless asked.
