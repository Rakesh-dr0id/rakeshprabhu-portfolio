# Rakesh Prabhu, 3D portfolio

Next.js (App Router, static export), TypeScript and Three.js. One pile of small pieces rebuilds itself into every project. The opening is a small street in Tamil Nadu at dusk, and everything on it answers a tap.

## Run it

```
npm install
npm run dev      # http://localhost:3000
npm run build    # plain files in ./out, ready for Vercel or any static host
```

On Vercel: import the repo as a Next.js project. No settings or keys are needed.

## Add a project

Add one entry to `entries` in `src/data/site.ts`: name, area (`professional` or `personal`), status, headline, story, colours. It gets its own scene, a link in the bar and a place in the plain view. With no `object`, the pieces build the first letter of its name.

To give it its own shape, add a function to `src/world/objects.ts` that says which colour is at each point in space, and name it in the entry. `tick` makes it move, `groups` move many pieces as one body, and `hit` says what a tap does.

## Where things are

- `src/data/site.ts`: every word on the site.
- `src/components/Site.tsx`: the page itself, real HTML that works without 3D.
- `src/world/world.ts`: the pieces, their springs, light, camera and touch.
- `src/world/rail.ts`: the road, its stops, and the sky's hours from sunset to sunrise. `land.ts`: fields, trees, houses, signs. `heavens.ts`: sky and fireworks.
- `src/world/scenes/`: one file for each stop's small game. `set.ts` turns finished models into props that blocks can build. They are generators: each `yield` is a place where building may pause, so scrolling never waits.
- `src/world/models/`: every model, made in code.
- `src/world/objects.ts`: which shape belongs to which stop. `src/world/road.ts`: Aftershock's road, suspension and bump rules.
- `src/world/street.ts`: the opening street. `src/world/props.ts`: coconut tree, tea stall, milestone and kite, ready to use in other scenes.
- `src/play/buttons.ts`: how each kind of button comes apart. `src/play/paint.ts`: how each one is painted. A new button is `<button className="btn" data-btn="lorry"><span data-split="">Words</span></button>`.
- `src/play/hunt.ts`: the kolam hunt. Its nine things and their words are `hunt` in `site.ts`; they are remembered in the visitor's own browser.
- `src/play/sound.ts`: every sound, made in code, silent until switched on.
- `src/world/start.ts`: joins the page and the world; turns scrolling into driving, and lowers the sharpness for a moment when a phone falls behind. Tap the marigold count five times (or add `#speed` to the address) for a readout of frame times.
- `tools/auto/`: the auto-rickshaw. `python3 art.py` draws its signs, `python3 bake.py 2048` models it and bakes its paint, dust and wear in Blender (`pip install bpy`), and `ship.sh` puts the result in `public/auto/`. Everything in it is original; Anek Latin is under the SIL Open Font License.
- `public/Rakesh-Prabhu-Resume.pdf`: the resume. Swap the file and keep the name.
- `tools/preview.mjs`: builds the same thing as one small folder that runs without a server.

## Going public on Vercel

1. Import the project (framework: Next.js, nothing to set). `vercel.json` holds the caching.
2. Search engines are kept out until the site is built with `SEARCH_ENGINES=on`. Add that variable for Production and deploy again when it should show up in search.
3. The link preview uses `public/preview.jpg` and the address Vercel gives the project. Set `SITE_URL` only for a domain of your own.

The typeface is Anek Latin by Ek Type, under the Open Font License (`src/app/fonts/OFL.txt`).
