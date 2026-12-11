# The brief

A page can only be specific if you know specific things. This file says what to find, what to ask,
and what to assume when nobody answers.

## The five things

| | What you need | Where it usually is |
|---|---|---|
| 1 | **What is offered**, in the words a customer would use | README, existing home page, the prompt |
| 2 | **To whom**: one kind of person, and what they were doing a minute before they arrived | the prompt, pricing, docs |
| 3 | **The one action** this page exists for (start a trial, book a table, read the docs, buy) | existing buttons, the route structure |
| 4 | **One fact only this client can claim**: a number, a method, a place, a year, a named customer | changelog, about page, the product itself |
| 5 | **Real material**: product screens, photographs, a logo, colours, data | `public/`, `assets/`, the running app |

Look before you ask. Read the README and the package name, open the existing pages, list
`public/`. In a product repository the best visual is nearly always the product: run it, or read
its components, and show a true part of it.

## What to ask

Ask only when the answer changes the design and you cannot find or guess it. Three questions at
most, in one message, each answerable in a few words, with your default stated so "ok" is a full
reply:

> Three things before I start (say "go" to take my guesses):
> 1. Who is this for? My guess: engineering managers at companies of 50 to 500.
> 2. Is there one number or customer you can put your name to? If not I will leave proof out.
> 3. Do you have product screenshots, or should I build the product visuals from the app's own components?

Good questions are about facts the client holds: audience, proof, material, the one action. Never
ask about taste ("modern or classic?", "which colour do you prefer?"): choosing is the job, and the
direction file is where the user can overrule you cheaply.

Do not ask at all when the user said to just build it, when the project already answers the five
things, or when this is a motion pass or a review.

## What to assume, and how

When something is missing and not worth a question, decide and write it down under **Assumed** in
`.sen-design/direction.md`:

- No audience given: the most likely buyer of this kind of thing, named specifically.
- No proof: none shown. Do not invent customers, logos, ratings or user counts. A section that
  needs proof to exist is cut.
- No pictures: for software, build the product visual from real or realistic interface pieces
  (see `layout.md`, "Visuals"); for a place, a maker or food, use plainly marked placeholders sized
  and cropped as the real photograph will be, and list every one in the report. A stock-feeling
  stand-in presented as the client's own place is a lie the visitor will meet at the door.
- No brand: derive one from the subject (`direction.md`).
- Prices, hours, addresses, team names: use what exists; otherwise write obviously provisional
  values and list them under "made up, replace".

## A thin brief and a usable one

Thin: "Make a landing page for my app, it's a todo app with AI, make it look modern."

Usable: "Landing page for Tally, a todo app that reads your calendar and tells you what will not
fit this week. For freelancers who bill by the hour. The one action is 'Start free' (no card).
We have 2,100 weekly users and the screens are in `/app/screens`. Keep our green, `#1f7a4d`."

The second gives you the heading (what it does), the audience (whose week), the proof (2,100), the
visual (real screens) and a colour. With the first, you would ask who it is for and whether screens
exist, and assume the rest.

## Kinds of client, and what each page must show

| Kind | The visitor wants to know | The real thing to show |
|---|---|---|
| Software, developer tool, AI product | What it does, with my stack, for how much | The interface or the code, working |
| Agency, studio, freelancer | Have you done work like mine, and is it good | The work itself, large |
| Shop, product, hardware | What exactly it is, what it costs, when it arrives | The object, from more than one side |
| Place (cafe, hotel, clinic, venue) | Where, when, what it is like, how to book | Photographs of the place; the menu or the rooms |
| Event, launch, campaign | When, where, who, how to get in | The date, the line-up, the ticket |
| Internal tool, dashboard | Can I do my task quickly and trust the numbers | The data, dense and legible |

The kind sets the register. A local bakery gets photographs and opening hours, not a shader and a
bento grid; a developer tool can carry a live demo and denser motion because its visitor came to
see how it behaves.
