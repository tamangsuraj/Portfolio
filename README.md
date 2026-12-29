# Suraj Tamang, portfolio

A pre-rendered React site. The home page is one 3D scene: a career road climbing
from the Tarai to the Himalaya, driven by scroll.

    npm install
    npm run dev
    npm run build        # static site in dist/
    npm run seo:audit    # metadata, headings, alt text, schema

## Where things are

    src/data/content.ts      all copy: jobs, projects, services, FAQs
    src/seo/                 titles, descriptions, structured data
    src/index.css            design system
    src/three/machines.ts    every 3D model, built in code
    src/three/road.ts        the home page world
    src/three/turntable.ts   the brand turntable
    src/three/exhibits.ts    the four playable project scenes
    src/three/logos.ts       employer signs, traced by scripts/trace-logos.py
    src/three/suraj.ts       the cartoon portrait
    src/sections/            home page sections

## Common edits

- **New CV:** replace `public/Suraj_Tamang_CV.pdf`, and copy it over
  `public/Resume.pdf` so old links keep working.
- **New job:** add it to the top of `experience` in `content.ts`. The road has
  five stops, so also update `STOPS_X` and the props in `road.ts`.
- **Changed a model:** re-render the pictures with `scripts/render-stills.mjs`
  (instructions at the top of the file).

Visitors without WebGL, or who prefer reduced motion, get a still picture of the
road with the same text.
