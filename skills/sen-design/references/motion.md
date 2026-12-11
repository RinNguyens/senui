# Motion

Motion is for three things: **order** (what to read first), **cause** (this happened because you
did that) and **state** (this is loading, open, selected, done). Movement that does none of these
is decoration, and a page can afford one piece of decoration: the signature moment.

Do the motion pass after the page stands still and reads well. Motion cannot rescue a weak layout,
and a page designed around its animations is unreadable to the visitors who never see them.

## The system: decide once, in the direction

```css
:root {
  --ease: cubic-bezier(.16, 1, .3, 1);      /* arriving: fast start, long settle */
  --ease-in-out: cubic-bezier(.65, 0, .35, 1); /* moving between two places */
  --t-fast: 160ms;   /* hover, press, small state changes */
  --t-base: 320ms;   /* panels, menus, cards */
  --t-slow: 720ms;   /* entrances, the signature moment */
}
```

- One easing for things that arrive, one for things that travel. Never `linear` except for a
  continuous loop or a scrubbed value; never the browser default `ease` for anything large.
- Exits are faster than entrances (about two thirds) and may be plainer.
- Distance matches size: a button moves 1 to 2px, a card 8 to 16, a section 24 to 40. A whole
  section sliding in from 100px is the look of a slide deck.
- Springs for things the visitor drags or flicks; curves for things that play by themselves.
- The character follows the brand: exact products move short and fast with no overshoot; warm ones
  slower with a little.

## The five layers

Work through them in this order and stop when the page has enough.

### 1. Feedback (everywhere, always)
Everything clickable answers: hover (colour or a 1 to 2px move, `--t-fast`), press (scale .97 to
.98 or 1px down, faster than hover), focus (a visible ring, no animation needed). State changes
show: a toggle slides, a checkbox draws, a copied button says "Copied" for a second and a half.
This layer is the cheapest and the one people feel most. On touch there is no hover, so nothing
may depend on it.

### 2. The entrance (first screen, once)
On load the first screen assembles in an order that matches reading: heading, supporting line,
action, then the visual, over 600 to 900 ms in total with 60 to 90 ms between steps. Choose the
entrance by content: words rise by line out of a mask, a picture wipes open with `clip-path`, a
product visual draws or fills its data. Start from a state that is nearly there (opacity and 12 to
24px), never from far off screen. Content must be readable within one second.

### 3. Reveals on scroll (sparingly)
Sections further down may arrive as they come into view, but not all the same way and not every
element. Reveal the block, or stagger a list of like things, once; do not re-run on scrolling back.
A long page where everything fades up at the same speed is worse than one where nothing moves.
Prefer CSS scroll-driven animation (`animation-timeline: view()`) where supported, with the
finished state as the fallback; otherwise one IntersectionObserver for the page.

### 4. The signature moment (one)
One place where motion carries the idea of the page, in the loud section of the plan:
a pinned product visual that changes with the scroll while the text passes; a number that counts
because a toggle was flipped; a diagram whose lines draw as the steps are explained; a scene that
the camera moves through. It should show how the product behaves or what the claim means. If you
cannot say what it explains, it is not the signature moment, it is a screensaver.

### 5. Ambient (at most one, quiet)
A background that drifts, a loop in the product visual. Slow (8 s and up), low contrast, and never
behind long text. More than one loop on a screen competes with the words; the browser check warns
when several areas loop at once.

## Scroll-linked motion

- Tie to scroll only what is about position or progress: a pinned visual, a progress line, a
  parallax of a few pixels. Never hijack the scroll speed or direction.
- Pin for at most two or three screens, and make sure the section still makes sense if the pin
  fails (mobile browsers, reduced motion): the steps simply stack.
- Animate `transform`, `opacity`, `clip-path` and `filter` only. Animating layout properties
  stutters on real phones. Add `will-change` just before, remove it after.

## Reduced motion

Under `prefers-reduced-motion: reduce` the page is complete and still: everything visible in its
final state, no loops, no parallax, no pinning. Short opacity changes and instant state changes are
fine. The common bug is removing the animation but leaving the hidden starting state, so content
never appears; the browser check fails a page for that. Write the visible state as the default and
the hidden start inside `@media (prefers-reduced-motion: no-preference)`.

```css
.rise { opacity: 1; transform: none; }
@media (prefers-reduced-motion: no-preference) {
  .rise { animation: rise var(--t-slow) var(--ease) both; }
  @keyframes rise { from { opacity: 0; transform: translateY(16px); } }
}
```

## With bits

Most layers have a bit that does them properly (`references/bits.md`, "By job"): `split-text` for
a heading's entrance, `scroll-reveal` and `sticky-stack` for scroll, `number-flow` for changing
numbers, `magnetic` and `click-spark` for feedback, a shader background for ambient. Give every
bit on the page the same easing and speed where it takes them (`speed`, CSS variables), so the page
moves as one thing, and count bits against the budget above like any other motion.

## A motion-pass job

When the user asks only for animation on an existing page:

1. Read the page and write down the reading order and the one loud section. Do not change layout,
   copy or colour beyond what a motion needs; if the layout itself is the problem, say so.
2. Add the system variables. Find and remove motion that conflicts (mixed easings, `transition:
   all`, the same fade on everything).
3. Layer 1 across the page, layer 2 on the first screen, then one signature moment, then stop and
   look.
4. Check with reduced motion, on a phone width, and with the keyboard.

## Before you call it done

- Can you say, for each animation, whether it shows order, cause or state?
- Does anything move while the visitor is trying to read the thing it is on?
- Is the first screen readable within a second?
- Does every animation use the system's easing and one of its three durations?
- Does it hold 60 frames a second while scrolling at 390px?
- Is the page complete with reduced motion on?
