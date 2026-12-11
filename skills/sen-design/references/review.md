# Redesign and review

Both start the same way: look at what exists, measure it, and say what is true about it. A review
stops there and changes no file. A redesign goes on to fix it.

## The audit (both jobs)

1. **Run it.** Start the app, open the page, run `check.mjs` on it as it stands, and save that
   first result as `.sen-design/before/` (`--out .sen-design/before`). The screenshots are the
   "before"; the user will want them.
2. **Read the first screen cold.** Before reading any code: what is this, who is it for, what am I
   meant to do? Write down what you understood in three seconds. Where that differs from what the
   client meant is the most important finding.
3. **Extract the system that is actually there:** families and sizes in use, colours, radii,
   spacing values, easings. The check's `type-families`, `type-scale`, `accents` and `radii`
   findings give you the counts. Often the finding is that there is no system.
4. **Walk the page as the visitor:** does the order answer their questions, does each section have
   one job, where does attention drop, what is said twice, what is missing (price, proof, the
   next step)?
5. **Read the words** with `copy-lint.mjs` and with `copy.md` in mind.
6. **Try it:** keyboard only, 390px, reduced motion, slow connection if you can.

## The scorecard

Score each of the eight from 0 to 5, with one sentence of evidence each. Be exact and unkind in
the useful way: a 3 everywhere tells the user nothing.

| | Area | 5 means | 1 means |
|---|---|---|---|
| 1 | **Clarity** | A stranger knows what it is and what to do within three seconds | You have to scroll or guess |
| 2 | **Specificity** | Could only be this client's page: real product, real facts | Any company's name would fit |
| 3 | **Hierarchy** | One loud moment, clear levels, an obvious reading order | Everything the same weight |
| 4 | **System** | Type, colour, shape and spacing hold from top to footer | Each section styled on its own |
| 5 | **Visuals** | Every section shows a real thing, well cropped and rendered | Icon cards, empty boxes, stock |
| 6 | **Motion** | Shows order, cause and state; one signature; rests when asked | None, or the same fade on everything |
| 7 | **Responsive** | Designed at 390 as much as at 1440 | The desktop page, squeezed |
| 8 | **Access and craft** | Contrast, keyboard, focus, targets, no errors, finished details | Fails the measured check |

Total out of 40. Roughly: 34 and up is ready, 26 to 33 is good with named gaps, under 26 needs
the redesign. Do not round up to be pleasant.

## A review's report

A review ends with the report in `report.md` using the "Review" shape: the score, the three
findings that matter most (each with where, why it hurts, and the fix), then the rest grouped by
area, then what is already good and should be kept. Findings point to a file and line or to a
screenshot. No file is changed; offer to make the fixes as a next step, in order of value.

Rank by what a visitor loses, not by how easy the fix is: an unclear first screen outranks forty
contrast nits.

## A redesign

- **Keep what works.** List it explicitly before changing anything: the brand colour, a good
  headline, the routing, the components the team maintains. A redesign that discards working
  things to look new is a new set of bugs.
- **Stay in the project's stack and conventions:** its styling method, its component library, its
  file layout. Do not introduce a second system next to the first.
- **Write the direction** from what exists plus what is missing (`direction.md`). If the brand is
  fixed, the direction records it and the redesign is about hierarchy, layout, copy, visuals and
  motion.
- **Fix in order of the scorecard:** clarity and specificity first (usually copy and the first
  screen), then hierarchy and system, then visuals, then motion. Polishing motion on an unclear
  page is wasted.
- **Change tokens before components**, so the whole site moves together.
- **Show before and after:** rerun the check into `.sen-design/check/`, and put the two scores
  and the paired screenshots in the report.
- If the page is one of several that share a layout, say what the change does to the others, and
  check at least one of them.
