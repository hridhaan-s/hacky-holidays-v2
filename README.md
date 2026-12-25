<p align="center">
  <img src="images/hackyholidayslogo-v2.webp" alt="Hacky Holidays v2" width="420">
</p>

# Hacky Holidays v2

The site for Hacky Holidays v2, a Hack Club program where you design a holiday PCB and get a grant to build it.

You pick a holiday, design a board for it, and track your time with [Lapse](https://lapse.hackclub.com) or a build journal. Every tracked hour is worth $5 of grant money for getting the board made: PCBs, parts and shipping. Submissions close January 6th.

Live at **https://hacky-holidays-v2.vercel.app**

## What's here

```
index.html        the main page
guide/            the KiCad guide (moved over from the v1 site)
guide/ornament/   the Lighting PCB Ornament guide (Advent Day 6, Hacky Holidays themed)
submit/           the submission form, full screen (Fillout)
style.css         styles for every page
script.js         the logo flip, the snowflake, the countdown and brain rot mode
rot/              brain rot mode: the disco ball and lights, the LED sign
images/           logo, favicon, guide screenshots, v1 boards
```

It's plain HTML, CSS and JS. No build step, no framework, no backend.

## Running it locally

Any static server works. For example:

```sh
npx live-server --port=5500
```

Then open http://127.0.0.1:5500.

## Deploying

It's on Vercel. From the project folder:

```sh
npx vercel deploy --prod
```

Pushing to GitHub doesn't redeploy by itself (yet).

## Changing things

- **Deadline:** the `data-deadline` attribute on `.countdown` in `index.html`, plus the date in the FAQ.
- **Form:** `submit/index.html` holds the Fillout embed. Swap the `data-fillout-id` to point at a different form.
- **Guide:** `guide/index.html`. The text is the original v1 guide, so the "Submissions & manufacturing" section still describes the old process.
- **Ornament guide:** `guide/ornament/index.html` (text), `ornament.css` (styles, themed with the site's navy/gold/red palette and Fredoka/Nunito Sans fonts), `ornament.js` (scroll highlight), with images in `guide/ornament/images/`. Edit the HTML directly; it's one long page with a section per `id="guide-N"`.

## Credits

Run by Seba, Hridhaan & Owais.

The raccoon logo was drawn in KiCad by Hridhaan. The hanging snowflake was made by Mohid in Hacky Holidays v1.

The light switch under the snowflake is [by Nawsome on Uiverse.io](https://uiverse.io/Nawsome/empty-snail-69), MIT License, Copyright (c) Nawsome.

The buttons are [by SelfMadeSystem on Uiverse.io](https://uiverse.io/SelfMadeSystem/tough-fireant-47), MIT License, Copyright (c) SelfMadeSystem.

Brain rot mode uses [NeoDisco](https://github.com/vikingmute/neo-disco) for the disco ball (MIT License, Copyright (c) 2026 Viking Mute) and [canvas-confetti](https://github.com/catdad/canvas-confetti) for the confetti (ISC License, Copyright (c) 2020 Kiril Vatev). Both are vendored in `vendor/` with their licenses.

The Lighting PCB Ornament guide is by @Taran the Idiot (Hack Club Advent, Day 6), adapted from a guide by @Tanuki.

A [Hack Club](https://hackclub.com) program. Questions go to [#hacky-holidays](https://hackclub.slack.com/archives/C083SK3G5D3) on Slack.
