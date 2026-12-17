# hola Granola

A 3D granola configurator: eight ingredient stations around a ceramic bowl on a sunlit kitchen table. Click a dish, watch the pieces fall in, and the pouch you check out is printed with the blend you actually built.

![hola Granola running in the browser](docs/screenshot.png)

## What it does

The whole kitchen is drawn in code. The bowl, the spoons, the jars, the dishes, the table, the window light, the contact shadows and the packaging are all modelled and textured procedurally in Three.js. There is no GLB or GLTF to download and no image files in the scene.

- **Drop ingredients.** Click a dish and a serving falls into the bowl. Pieces land, settle and stay where they fall. Honey arrives as a ribbon and pools. Each station has its own maximum servings, so the bowl can only get so greedy.
- **Read before you add.** Hovering a dish shows that ingredient's card: what it is, its benefits, its per-serving calories, protein, carbs, fiber, fat, sugar and price.
- **Live maths.** The top bar tracks the blend as you build it: total kcal, total price, servings, net weight. The nutrition drawer breaks the same numbers down per ingredient, with each one's contribution to the batch.
- **Inspect the bowl.** Click the bowl and the camera moves in so you can see what you have actually built, then click back out.
- **The checkout is an animation, not a form.** Continue to Checkout stirs the mix, brings a pouch into frame, pours the blend in, seals it and sets it down. The pouch label is generated from the mix: a blend title (`THE CLASSIC`, `THE CACAO`, `THE ULTIMATE`, `CUSTOM BLEND`), your name printed as you type it, the net weight, the ingredient list and the nutrition line. Then the order form hands you an order number. Nothing is charged and nothing is sent anywhere.
- **Sound is synthesised too.** Web Audio, keyed to what is being dropped: dry clusters, honey, hard chunks. Pour, seal, stir and a coffee sip each have their own voice. The mug on the table is clickable, which is either a feature or a distraction depending on your view.
- **Mobile.** Tap to drop, and "Enable Tilt View" uses `DeviceOrientationEvent` to look around the table by tilting the phone.

## Run it locally

```bash
npm install          # or: bun install (bun.lock is committed)
npm run dev          # http://localhost:3000
npm run build        # static build in dist/
npm run lint         # tsc --noEmit
```

One caveat on npm: the dependency set has a peer conflict, so a plain `npm install` stops with `ERESOLVE`. `npm install --legacy-peer-deps` installs cleanly and builds, which is how the build above was produced. `bun install` uses the committed lockfile.

No environment variables are needed. The app pulls four Google Fonts (Caveat, Fraunces, JetBrains Mono, Plus Jakarta Sans) from `fonts.googleapis.com`; everything else it draws itself.

## Tech stack

- React 19 + TypeScript
- Three.js 0.187, driven by a hand-written scene manager (no react-three-fiber)
- Vite 8, Tailwind 4, lucide-react icons
- Web Audio API for all sound

About 6,000 lines of TypeScript and TSX. The scene manager is the bulk of it at roughly 2,000 lines: drop physics, bowl settling, the pour and seal sequence, the procedural models and the packaging label.

`package.json` still carries dependencies from the AI Studio template it started as: `@google/genai`, `express`, `dotenv` and `motion` are not imported anywhere in `src/`. `metadata.json` and `.env.example` are template leftovers too. Pruning them is on the list below.

## What I would do next

- **Make it work without a pointer.** Every station is a raycast target, so the app is mouse and touch only. Keyboard focus on the dishes and number keys for servings would open it up.
- **A real order.** Right now the order number is generated in the browser and thrown away. A small backend that takes the blend, prices it and sends a confirmation is the obvious next step, and it is the only thing standing between this and a working storefront.
- **Shareable blends.** Encode the selection in the URL so a mix can be sent to someone. The whole state is eight small integers, so it fits in a query string.
- **Deploy it.** It is a static build; there is no hosted demo yet. Any static host will do.
- **Prune the template.** Drop the unused dependencies and rename the package from `react-example`.
