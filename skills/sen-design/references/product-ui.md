# Product UI: dashboards, app screens, AI and agent interfaces

A marketing page is read once. A product screen is used every day, so the order of priorities
flips: the task and the data first, density and clarity second, character third, spectacle last.
The direction still applies (one type system, one accent, one set of radii), and the motion budget
is smaller.

## Start from the task

Before layout, write the screen's job as a sentence with a person in it: "An on-call engineer
sees which service is failing and who has been paged, within five seconds." That sentence decides
what is biggest, what is first, and what can be cut. Then list the states the screen will be in:

| State | What the screen shows |
|---|---|
| First use, empty | What this is for and the one action that fills it; never a blank table |
| Loading | A skeleton in the shape of what is coming; no spinner in the middle of nothing |
| Partial, stale or offline | What is known, when it was last true, how to refresh |
| Ideal | Realistic data: long names, zero, negative, very large, one item, a thousand items |
| Error | What failed, in plain words, and what to do; the rest of the screen still works |
| Busy with the user's own action | The control that was pressed shows progress; nothing else jumps |

Build at least empty, loading, ideal and error. A screen that only exists in its ideal state is a
picture of a product.

How far to take states depends on the job. In an app wired to real data, build all six. In a
demo, a prototype or a template that shows one scripted moment, build the ideal state, make two or
three others reachable by using the screen (clear a filter to reach empty, deny an action to reach
error, a notice for stale data), and name the ones you left out in the report.

## A screen built from blocks

SenUI blocks and the larger components are whole panels with their own type sizes, radii,
padding and controls. On a screen made mostly of them, they are most of what the visitor sees, so:

- **Read the blocks before writing the direction.** Open the two or three you will use most and
  note their radii, text sizes and control heights. Take the screen's shape and scale from them and
  spend your own decisions on what they leave open: ground, ink, accent, type family, the frame,
  the grid, and the words. A direction that fights the blocks gives two systems on one screen.
- **Theme every block the same way** (`bits.md`, "Theming a bit"): the same ink, quiet text,
  accent and state colours into each one's variables, so they read as one product.
- **Do not let two blocks do the same job.** Some overlap (a crew list that has its own Approve
  button next to an approval panel). Pick one place for each action and switch the other off or
  keep the two in step.
- **Give the panels real headings.** Blocks often draw their titles as plain text. Put your own
  `h2` on each panel, or an `aria-label` on its region, so the screen has an outline.
- **Their sample data is not yours.** Feed every block the same invented or real dataset, so the
  number in one panel agrees with the chart in the next.

## Structure

- One frame for the app: navigation (a rail or sidebar for five or more places, tabs for fewer), a
  header that says where you are and holds the page's main action, then content. The frame does
  not move between screens.
- One primary action per screen, in the accent. Everything else is quieter.
- Group by the user's question, not by the database. Titles of panels are the question answered
  ("Revenue this month"), not the table name.
- Tables for comparing many things across attributes, cards for few things with mixed content,
  lists for one-dimensional things. A grid of cards holding one number each is a table that has
  forgotten how to be compared.
- Detail opens next to the list (a side panel) when people go back and forth, on its own page when
  it is a place to work.

## Density and type

- Text 13 to 14px, labels 12 to 13, numbers that matter 20 to 32. Row height 36 to 44 with a
  pointer; 44 and up on touch. Tighter than a marketing page, but with the same clear steps.
- Numbers in tabular figures, right-aligned in columns, with units and consistent precision.
  Abbreviate honestly (12.4k), and give the exact value on hover or in the detail.
- Hairlines and space separate; boxes inside boxes inside boxes do not. Remove every border that
  the spacing already implies.
- Colour carries meaning here, so it must be rare: the accent for the action and the selection;
  green, amber and red only for state, always with a second signal (an icon, a word) so it works
  without colour.

## Charts

- Pick the chart for the question: change over time is a line, comparing categories is bars, part
  of a whole is one stacked bar (rarely a pie), distribution is a histogram, relation is a scatter.
- Label directly where you can instead of a legend. Axes start at zero for bars. Gridlines
  lighter than data. One highlighted series, the rest neutral.
- Say the conclusion in the title ("Signups up 12% since the redesign") and let the chart be the
  evidence.
- Make it survive: no data, one point, a spike, a gap. On hover or focus, the exact value.
- If the project has a data-visualisation skill or chart library already, follow it.

## AI and agent interfaces

The visitor is watching something work on their behalf, so the interface must make three things
visible: what it is doing, why, and what it will cost or change.

- **Streaming:** text appears at reading speed with a steady cursor; the layout does not jump as
  it grows; scrolling stays where the reader put it.
- **Thinking and tools:** show steps as they happen, named in the user's terms ("Reading 3
  files", not "tool_call"), each expandable to its input and result, each with a state (running,
  done, failed). Collapse them when the answer arrives.
- **Sources and confidence:** citations sit next to the claim they support and open the source.
  Say when the model is unsure rather than styling everything as fact.
- **Control:** stop is always reachable; anything irreversible waits for an explicit approval that
  says exactly what will happen; edits and retries keep the earlier attempt.
- **Cost and limits:** tokens, time or credits where the user decides whether to continue.
- **The input:** grows with the text, shows attachments and the chosen model, sends on Enter,
  newline on Shift+Enter, and is never blocked by an animation.
- **Empty:** a few real example prompts for this product, not a centred logo and "How can I help?".

Bits for these: free `prompt-input`, `chat-bubbles`, `stream-text`, `thinking-indicator`,
`tool-steps`, `citation-chips`, `answer-card`, `code-diff`; Pro `agent-composer`, `approval-gate`,
`run-inspector`, `agent-crew`, `agent-relay`, `reasoning-receipt`, `model-picker`,
`confidence-gate`, `source-trail`. Search `--tag ai` for the rest.

## Motion in product UI

The marketing-page steps change here: there is no hero entrance and no reveal on scroll. The
signature moment, if the screen has one, is the product's most important interaction done well (an
approval that visibly releases the work it was holding, a filter that redraws every panel
together), not a set piece.

- Layer 1 (feedback) fully. Layout changes animate so the eye can follow what moved (a row
  reorders, a panel opens), 160 to 240 ms.
- No entrance choreography on a screen people open twenty times a day. No reveals on scroll.
- Numbers that change may roll once. Live data updates quietly: a brief highlight, not a bounce.
- A skeleton does not shimmer forever; after a few seconds say what is taking so long.

## Accessibility is part of the product

Everything reachable and operable by keyboard in a sensible order; visible focus; labels on every
control and icon button; live regions for streamed or updated content; dialogs that trap and
return focus; no information by colour alone; targets 24px at least with a pointer and 44 on touch.
