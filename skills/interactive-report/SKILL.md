---
name: interactive-report
description: Build an interactive annual report or business presentation as one self-contained HTML file - a clickable 3D region map (Saudi Arabia by default, any country on request), one slide per branch with animated numbers, comparison table, charts, timeline and a funding slide, in Arabic RTL or English. Use for "تقرير سنوي تفاعلي", "عرض تفاعلي", "تقرير الفروع", "خريطة تفاعلية", "interactive report", "annual report deck", "dashboard presentation".
---

# interactive-report

A report people click through instead of a PDF: one HTML file, no build step, no libraries. One map stays on
screen and moves between slides (overview, zoom on a region, expansion plan), which is what makes it feel like
an app. Opens in any browser, presents full screen, works offline.

`template/index.html` is a finished 17-slide example with sample data. A new report is that file with the
data replaced.

## Steps

1. **Get the numbers.** Ask for what is missing, never invent real figures: company name, year, currency unit,
   and per branch: region, city, revenue, target, spend, budget, staff, 12 monthly values. Optional: departments,
   three finance figures, timeline, goals, funding request. From Excel/CSV/PDF, read the file and map its
   columns to the fields below. If the user only wants a demo, keep the sample data and say it is sample data.
2. **Copy** `template/index.html` to the user's folder (e.g. `report/index.html`).
3. **Edit only `const REPORT = {...}`** at the top of the script. Every total, percentage, rank, status tag and
   sentence with a number is computed from it, so do not type derived numbers by hand. Each branch's `region`
   must be an `id` from `MAP.regions` (Saudi ids are listed in the comment above `branches`).
4. **Headlines say the finding**, not the topic: "الدمام يحقق 108% بصرف 92%", not "أداء الفروع". Rewrite the
   static `<h1>` texts in the slide list to match the real data when the computed ones do not fit.
5. **Other country or city-level map:** `python3 scripts/make_map.py EGY > map.json` (ISO alpha-3 code; first run
   downloads 40 MB of Natural Earth boundaries, public domain), then replace the object after `const MAP =`.
6. **Check it in a browser before handing over.** Open the file with Playwright at 1920x1080, step through every
   slide with `go(i)`, screenshot, and look: no text overflow, no region label on top of another, bars and
   rings filled, map click opens the branch. Report console errors.
7. **Deliver** the HTML file. To share by link, publish it as an artifact or deploy the folder to any static host.
   For a video of it (reel, like the reference), screen-record the deck or capture it with Playwright
   `recordVideo` and edit with the video skills.

## Slides in the template

cover, overview KPIs, map of all branches, one slide per branch (sorted by revenue), branch comparison table,
revenue by department, monthly revenue line, finance indicators, timeline, goals, funding and impact, closing.
Remove a slide by deleting its `add(...)` call; add one by calling `add({mode}, html)`.

Map modes for a slide: `hidden`, `ghost` (faint backdrop), `overview` (all branches pinned),
`focus` with `region` (zoom and highlight one region), `plan` (current branches plus planned ones).

## Controls

Arrow keys, space, Page Up/Down, Home/End, `F` for full screen, swipe on touch, click a region or a table row to
jump to that branch. In RTL the left arrow goes forward. `#7` in the URL opens slide 7.

## Design rules

- The deck is drawn at 1920x1080 and scaled to the window: size things in px against that canvas.
- Change the look through the CSS variables in `:root` (`--acc` accent, `--land` map, `--bg`). Use the client's
  brand colours when given. `REPORT.background` takes a photo to sit behind everything.
- Numbers are Western digits, left-to-right, one decimal at most. Units next to the number, small.
- Keep each slide to one idea and at most six figures. A branch slide has six stats and one chart: do not add more.
- Animation is entrance only (count-up, bars, rings, map move) and replays each time a slide opens.
- Font: IBM Plex Sans Arabic from Google Fonts with system fallbacks, so it still renders offline.
- English report: set `lang="en" dir="ltr"` on `<html>`, translate the strings, swap the two arrow-key groups.
