# Space Inhabitats · Moon Base

[Explore Selene Basin](https://opensource.solo.engineer/inhabitats/) in a desktop browser with WebGL 2, a keyboard and a mouse or trackpad.

[![The walkway to the three illuminated domes of Selene Basin](public/selene.webp)](https://opensource.solo.engineer/inhabitats/)

Walk through the atrium and follow the pool around to the glass labs. The west dome houses the growing bays and the east dome has the crew quarters. You can carry cargo, watch the train in the gallery windows or take off to see the solar field from above. There are no missions or timers.

The [illustrated field guide](https://opensource.solo.engineer/inhabitats/guide/) is also available without WebGL or JavaScript.

## Controls

| Input | Action |
| --- | --- |
| Drag or click, then move the mouse | Look around |
| Click or tap the water | Make ripples in the atrium pool. With the pointer locked, aim at the centre of the screen. |
| Esc | Release the mouse or close help |
| W A S D · Shift | Move · Move faster |
| Space | Jump or ascend in flight |
| Q or Ctrl | Descend in flight |
| F | Switch between walking and flight |
| E · G | Pick up or throw cargo · Drop it |
| Scroll | Zoom |
| H · R | Hide the interface · Return to the landing site |

## Run locally

Use Node.js 22.12+ with npm. No accounts or runtime environment variables are required.

```sh
npm ci
npm run dev
```

`npm test` covers cargo collisions, terrain and buoyancy. Run `npx playwright install chromium` once and then `npm run test:reflection` to check the gallery and pool in WebGL. Set `CHROME_PATH` to use an existing Chromium installation.

`npm run build` produces a static site in `dist/`. Serve it at the domain root. The production deployment uploads this directory and the cache rules in `vercel.json` manually.

## How the scene works

Three.js renders the structures, plants, train and terrain as geometry. The sky uses a distant image. Walking and cannon-es cargo physics share a heightfield. The pool and nearby lab glass use planar reflections. A rotating cubemap updates reflections on other surfaces over several frames. Secondary views reuse simpler geometry to reduce GPU work.

The atrium uses an adaptation of [Sierra Water by Rehan](https://patch.gg/rehan/sierra-water). Two bands of wind waves drive the surface, refracted view of the pebble bed and moving light patterns. Taps and falling cargo send rings across the water.

## License

The original source code is available under the [MIT License](LICENSE). See [Asset sources and rights](ASSETS.md) for artwork, textures, fonts and dependency notices.

### Optional PhysZ cargo experiment

Copy the built PhysZ SDK JavaScript files, LICENSE and THIRD_PARTY_NOTICES into `public/physz/`. Run `node --test cargo.test.mjs thermal.test.mjs` and open the game with `?lab=thermal`. The readout follows six cases in spawn order. Each case exchanges heat with a separate ideal support sample while touching a static collider. A contact observed after a Cannon step affects the following thermal tick. Cannon retains sole authority over motion and gravity. Omit the query to run without the SDK.
