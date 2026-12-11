# Sen Design

The design skill from [SenUI](https://senui.app) for AI coding agents. It teaches your agent
to design a page the way a designer would: ask little, decide a direction and write it down, write
the words first, build with real animated components, check the result in a browser, and tell you
plainly what it did.

Free, and it works with the free SenUI components. It is one folder: instructions
(`SKILL.md`, `references/`), an index of about 400 components (`assets/bits.json`) and three small
scripts with no dependencies (`scripts/`).

## What it does

- **Builds** landing pages, company and product sites, portfolios, pricing pages.
- **Builds product screens:** dashboards, app screens, AI chat and agent interfaces, with their
  empty, loading and error states.
- **Redesigns** a page you have, keeping what works, with a before and after.
- **Reviews** a page without changing it: a score out of 40 and the three things that matter most.
- **Adds motion** to a page that feels flat, with a budget: one easing, three durations, one
  signature moment, and a still page when the visitor asks for less motion.

## Install

Needs Node 22 or newer. The browser check also needs Chrome, Edge or Chromium.

Copy the `sen-design` folder to where your agent reads skills:

| Agent | Folder |
|---|---|
| Claude Code | `~/.claude/skills/sen-design/` (every project) or `.claude/skills/sen-design/` (this project) |
| Codex, Cursor, OpenCode and others that read `SKILL.md` | `.agents/skills/sen-design/` or the folder your agent documents |

Start a new session after installing; skills are listed when a session begins.

## Calling the skill

Name it. Agents choose a skill from a one-paragraph description, and if you have several design
skills installed, the name is what settles it.

> Use the sen-design skill. Build a landing page for …

In Claude Code you can also type `/sen-design` followed by your request.

## Prompts

**A new company or product site**

> Use sen-design to build the landing page for Tally, a todo app that reads your calendar and
> tells you what will not fit this week. It is for freelancers who bill by the hour. The one
> action is "Start free", no card. We have 2,100 weekly users. Screens are in `app/screens`.
> Keep our green, #1f7a4d.

**A software product screen**

> Use sen-design to build the dashboard at `/app/overview`: an on-call engineer should see which
> service is failing and who has been paged within five seconds. Data shape is in
> `src/types/incident.ts`. Include empty, loading and error states.

**A redesign**

> Use sen-design to redesign `src/routes/pricing.tsx`. Keep the plans and prices exactly, keep the
> brand colour. It feels generic and nobody finds the annual toggle.

**A review, nothing changed**

> Use sen-design to review http://localhost:3000/ and give me the report. Do not change any file.

**Motion only**

> Use sen-design for a motion pass on the home page. Layout and copy stay as they are.

## What makes a good brief

Five things, a line each. The more of them you give, the less the agent guesses.

1. **What you offer**, in a customer's words.
2. **Who it is for**: one kind of person.
3. **The one action** the page is for.
4. **One fact only you can claim**: a number, a customer, a method, a place.
5. **What real material exists**: screenshots, photographs, a logo, colours, and where they are.

Thin: "Make a landing page for my app, make it modern."
Usable: the Tally prompt above.

If you have prices, opening hours, an address or team names, give them. Anything missing is either
left out or invented and listed for you to replace.

## What to expect

- **A few questions, at most three, in one message**, each with the agent's own guess. Reply "go"
  to accept the guesses. If your brief already answers them, there are none.
- **A direction first.** Two lines telling you the typeface, colours and the idea of the page,
  saved in `.sen-design/direction.md`. Edit that file or say "use a serif" and the page follows.
  Say "show me the direction before you build" if you want to approve it.
- **Then it builds and checks** without stopping: copy, page plan, build, motion, a browser check
  at 1440, 768 and 390px, fixes, up to three rounds.
- **It is done when** the check ends on `SEN CHECK: PASS` and the agent has looked at the
  screenshots, or when it tells you exactly what is still open and why.
- **What it leaves in your project:** your page, components in `components/sen/`, and a
  `.sen-design/` folder (direction, report, screenshots). Commit `direction.md`; the screenshots
  can be ignored.
- **A report at the end:** the verdict, what was made up and needs replacing, placeholders for
  pictures you still owe, what it assumed, and what to do next.

## Common problems

**The skill does not load.** The agent builds the page but never mentions a direction or a check.
- Check the folder: there must be a `SKILL.md` directly inside `sen-design/`, not one level deeper
  (`sen-design/sen-design/SKILL.md` is the usual mistake after unzipping).
- Start a new session; a skill added mid-session is not listed.
- Name it in the prompt: "Use the sen-design skill."
- In Claude Code, ask "which skills do you have?" and look for `sen-design`.

**Another skill ran instead.** You have more than one design skill and the agent picked a
different one, or its own habits.
- Name this one, and say so if needed: "Use sen-design, not any other design skill."
- If it keeps happening in one project, add a line to the project's `CLAUDE.md` or `AGENTS.md`:
  "For design and front-end work use the sen-design skill."

**`SEN CHECK: SETUP`.** The browser check could not start. The line says why: no Chrome, Edge or
Chromium (install one, or set `CHROME_PATH`), Node older than 22, or the dev server is not
running at that URL. The page is still built; it is reported as "not checked in a browser".

**The check fails on something that is right.** A brand palette with four colours, a legal line
that is meant to be small. Tell the agent to waive it with a reason; it is recorded in
`.sen-design/waivers.json` and in the report. Five waivers at most.

**The page still looks generic.** Nearly always the brief: no audience, no fact, no real
material. Add the one number, point at the real screens or photographs, and ask for the redesign.

**A component will not install.** Free components come from `senui.app/r`; check the network.
A component marked Pro needs your `SEN_TOKEN` and the `@sen` registry in `components.json`
(senui.app/docs). Without Pro the agent uses free components and names, once, where a Pro one
would have helped.

**It added too much animation, or too little.** Say which: "less motion: keep the hero entrance
and the pricing toggle only" or "this is a product for designers, be bolder". The motion budget is
a default, not a law.

**It is not a React project.** The skill still works for direction, copy, layout, motion and the
check; the SenUI components are React, so effects are written by hand.

## Licence

The skill is free to use and to change for your own work. SenUI components are covered by the
SenUI licence: use them in your own and client projects; do not repackage them into a competing
component library or template pack.
