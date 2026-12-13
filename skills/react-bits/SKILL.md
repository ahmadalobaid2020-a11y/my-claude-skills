---
name: react-bits
description: Add animated React components from React Bits (reactbits.dev, DavidHDev/react-bits) to a React or Next.js project - text animations, scroll and cursor animations, UI components, micro-interactions and WebGL backgrounds, each in JS or TS with plain CSS or Tailwind. Use when a site looks static or generic and needs motion, or the user says "React Bits", "reactbits", "animated component", "animated background", "حركات للموقع", "خلفية متحركة", "مكونات متحركة".
---

# react-bits

React Bits is a free library of 215+ animated React components. They are not an npm package: each component
is copied into the project as source and then edited there. This skill has no code of its own; it says how to
find a component and add it.

## 1. Pick a component

`~/.claude/skills/react-bits/catalog.md` lists every free component with one line on what it does and its CLI
name (`install.sh` downloads it). If the file is missing, read
`https://raw.githubusercontent.com/DavidHDev/react-bits/main/public/llms.txt` and stop at "React Bits Pro".

Categories: Text Animations, Animations, Components, Micro, Backgrounds.

Pick few. One background, one headline effect and one or two scroll reveals carry a page; more reads as noise.

## 2. Add it

The id is `<Name>-<LANG>-<STYLE>`: `JS` or `TS`, then `CSS` or `TW` (Tailwind). Match the project: a `.tsx`
project with Tailwind takes `TS-TW`.

```bash
npx shadcn@latest add https://reactbits.dev/r/SplitText-TS-TW.json
```

The CLI writes the file under the project's components folder and installs the npm packages the component
needs (`gsap`, `motion`, `three`, `ogl`, ...). The project needs a `components.json`; `npx shadcn@latest init`
creates one.

The shadcn CLI also reads `ui.shadcn.com`. Where that host or `reactbits.dev` cannot be reached (a cloud session
with a network allowlist), take the same registry file from the GitHub repo instead. It holds the source and the
list of npm packages:

```bash
curl -fsSL https://raw.githubusercontent.com/DavidHDev/react-bits/main/public/r/SplitText-TS-TW.json | python3 -c '
import json, os, sys
item = json.load(sys.stdin)
for f in item["files"]:
    path = os.path.join("src/components", f["path"])
    os.makedirs(os.path.dirname(path), exist_ok=True)
    open(path, "w").write(f["content"])
    print("wrote", path)
print("npm install", " ".join(item.get("dependencies", [])))'
```

Then run the `npm install` line it prints. Change `src/components` to the project's components folder.

## 3. Use it

- Components are client components: in Next.js App Router the file needs `'use client'` (most have it), and a
  WebGL background is best loaded with `next/dynamic` and `ssr: false`.
- Read the props at the top of the copied file; the docs page is
  `https://www.reactbits.dev/<category-in-kebab-case>/<name-in-kebab-case>`.
- Give a background a sized, positioned parent (`position: relative; height: ...`), or it renders at zero height.
- Respect `prefers-reduced-motion`: turn off or simplify looping and pointer-driven effects.
- WebGL backgrounds cost GPU: one per page, and pause it when it is off screen.

## Works with

- `gsap-*` skills: many components run on GSAP; use them when changing the timing or scroll behaviour.
- `lenis`: smooth scroll under the scroll-driven components (sync Lenis with ScrollTrigger as that skill says).

## Licence

MIT + Commons Clause. Free in any personal or commercial site or product. Not allowed: selling or
redistributing the components themselves, alone, in a bundle or as a port. So do not publish them as a
component pack or template kit. React Bits Pro is a separate paid library; do not suggest it unless asked.
