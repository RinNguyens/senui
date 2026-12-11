# Layout: sites and landing pages

## The plan, before any markup

One line per section. If you cannot fill in all three columns, the section is not ready.

```
1 Hero       job: say what it is, show it, offer the action     visual: live forecast chart     motion: chart draws, heading rises
2 Proof      job: one number that makes the claim believable    visual: the number, very large  motion: counts once
3 How        job: the three steps from install to first result  visual: three real screens      motion: screens pin and swap on scroll
4 Detail     job: the feature people ask about first            visual: one screen, annotated   motion: none
5 Pricing    job: let them choose and act                       visual: the plans               motion: toggle only
6 Close      job: the action again, with the objection answered visual: type only               motion: none
```

- Five to eight sections is a page. Twelve is two pages or a lot of filler.
- The order is the visitor's questions in the order they ask them: what is it, is it for me, does
  it work, what does it cost, what do I do now.
- One loud section (usually the hero or the "how"), two or three medium, the rest quiet. Mark which
  is which in the plan. The loud one gets the signature moment.
- No two neighbours with the same layout. If sections 3 and 4 are both "heading, three cards",
  change one into something that suits its content better.

## The grid and the edges

- One container and one left line for the whole page. Decide the maximum width (1120 to 1280 for
  most pages; wider for dense product pages) and the side padding (24 on phones, 40 to 64 on
  tablets, the container centring itself above that).
- Full-bleed is allowed and good; "almost full-bleed" is not. A block either sits on the grid or
  runs to both edges of the window.
- Space is the main tool. Related things close together, unrelated far apart, and the difference
  obvious: 8 / 16 / 24 / 40 / 64 / 96 / 144 covers nearly everything. Section padding the same
  top and bottom down the page, except where the loud section takes more.
- Asymmetry reads as designed: a 5/7 or 4/8 split, a heading on the left with the content starting
  further right, a picture that breaks the container on one side. Centred-everything reads as a
  template. Centre the hero only if it is one short statement.
- Align to something. Every edge on the page should share an x or a y with another edge.

## The first screen

At 1440×900 and at 390×844, with nothing scrolled, a visitor sees: what it is, the real thing, and
the action. Test it by covering the heading: does the visual alone say what kind of product this
is? Then cover the visual: does the heading alone?

Hero patterns worth having, chosen by content:

| Pattern | Use when |
|---|---|
| **Split**: words left, product right, the product bleeding off the edge | Software with a strong screen |
| **Stage**: a short centred statement over one large working demo | The product is best understood by touching it |
| **Type-led**: very large type, no picture, one accent | A studio, an essay, a strong name or claim |
| **Picture-led**: a full-bleed photograph or scene, words set on a calm part of it | A place, food, an object, an event |
| **Index**: the page starts as a list or table of the work | Portfolios, catalogues, docs |

Navigation: the name, three to five links, the action. No mega menus on a small site. On phones a
menu button of 44px, and the action still visible.

## Visuals

Every section has a real visual or is typography on purpose.

- **Software:** the product itself. Build the visual out of real interface pieces (a component from
  the app, or a faithful small rebuild): a chart with believable data, a list with real-sounding
  rows, a prompt and its answer. Straight on, large enough to read, cropped to the part that makes
  the point. Animate the interesting part, not the frame.
- **Data:** draw it properly, with axes that mean something and numbers that add up.
- **Photographs:** the client's own. When there are none yet, a marked placeholder in the right
  size and crop, and a line in the report. Give every image its dimensions so nothing jumps.
- **Illustration and backgrounds:** one family across the page. A background bit belongs behind one
  section, usually the hero, kept quiet enough that the text on it still passes contrast.
- **Icons:** one set, one weight, one size per context, and only where they help scanning. An icon
  in a tinted rounded square above every card is the best-known mark of a generated page.

## Sections that usually earn their place

- **Proof:** a real number set large, a named customer's sentence with their role, logos you may
  show. One strong proof beats a wall.
- **How it works:** steps tied to real screens; a pinned visual that changes while the text
  scrolls is worth its complexity here.
- **Feature detail:** one feature per section with its own visual beats a grid of nine. A bento
  grid works when the cells are different sizes because the contents differ in importance, and each
  cell shows the thing.
- **Comparison, pricing, FAQ:** tables that read on a phone (stack or scroll inside their own box),
  one recommended plan, questions people really ask.
- **Close:** the action again with the last objection answered next to it. Then a footer that is
  useful: real links, contact, the legal lines.

## Responsive

Design 390 and 1440 together and let 768 fall between. Per section, decide what happens, do not
let it happen: the split stacks (which half first?), the grid goes to one column or to a sideways
scroller, the table becomes cards, the large type steps down on a `clamp()`, the decorative scene
simplifies or goes. Nothing scrolls sideways unless it is a deliberate scroller with visible
overflow. Touch targets 44px. Hover effects need a touch equivalent or must not hide information.

## Finish

The last tenth is most of the impression: optical alignment of icons and text, balanced heading
wraps (`text-wrap: balance`, `pretty` for paragraphs), no orphan words in headings, consistent
card heights in a row, images that fill their frames, hanging punctuation where it shows, a favicon
and page title, the `::selection` colour, the focus ring in the accent, scroll offsets that clear
a fixed header.
