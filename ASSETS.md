# Asset sources and rights

The [MIT License](LICENSE) covers the original source code, including the generators for the geometry, procedural textures, instruments and synthesized ambient sound. The following files and dependencies have separate terms.

## Models and surface maps

| File under `public/` | Origin and contributors | Terms |
| --- | --- | --- |
| `regolith.webp`, `regolith-normal.webp` | [Moon Dusted 02](https://polyhaven.com/a/moon_dusted_02) by Greg Zaal, Rico Cilliers and Jenelle van Heerden. The 2K diffuse and OpenGL normal maps were converted to WebP. | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `wear.jpg` | [Rusty Metal 02](https://polyhaven.com/a/rusty_metal_02) by Rob Tuytel. The 1K roughness map controls surface wear and dust. | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `moon_rock_02.glb`, `moon_rock_05.glb`, `moon_rock_07.glb` | [Moon Rock 02](https://polyhaven.com/a/moon_rock_02), [05](https://polyhaven.com/a/moon_rock_05) and [07](https://polyhaven.com/a/moon_rock_07) by Greg Zaal, Rico Cilliers and Jenelle van Heerden. Scans of Earth-based [lunar simulation materials](https://blog.polyhaven.com/moon). Meshes were simplified and textures packed as WebP. | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `calathea_orbifolia_01.glb`, `fern_02.glb` | [Calathea Orbifolia 01](https://polyhaven.com/a/calathea_orbifolia_01) and [Fern 02](https://polyhaven.com/a/fern_02), scanned by Rob Tuytel and modeled by Rico Cilliers. Adapted with foliage masks, compressed textures, new colors and wind animation. | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `bark.webp`, `bark-normal.webp` | [Bark Brown 02](https://polyhaven.com/a/bark_brown_02) by Rob Tuytel. Diffuse and OpenGL normals resized and converted to WebP. | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `pebbles.webp` | [Dry River Pebbles](https://polyhaven.com/a/dry_river_pebbles) by Amal Kumar. The WebP diffuse map comes from [Sierra Water's terrain folder](https://patch.gg/rehan/sierra-water/files). | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |

[Poly Haven's asset license](https://polyhaven.com/license) permits copying, modification and redistribution of these assets, including commercial use.

## Water simulation

`sierra.js` and `pool.js` adapt the portable wave spectrum, surface shading, caustics and lake optics from [Sierra Water by Rehan](https://patch.gg/rehan/sierra-water) at commit `f154e614c21097bb628c3a3f6ab4616e44db8ed8`. Copyright © 2026 Rehan and Sierra Water contributors. The [MIT notice](public/licenses/sierra-water.txt) ships with the game.

The adaptation uses a shorter fetch, lunar gravity, a circular basin and the atrium's reflected scene. The game generates its wave textures at runtime. The original demo artwork, audio and baked data textures remain with Sierra Water under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

## Project artwork

| File under `public/` | Source |
| --- | --- |
| `alloy.jpg`, `deck.jpg` | AI-assisted material artwork created for Space Inhabitats. Used on equipment, hulls and walkways. |
| `firmament.jpg` | AI-assisted sky artwork created for Space Inhabitats. |
| `aether.png` | Aether emblem designed for this project with OpenAI ImageGen. |
| `moon-base.jpg` | Social card with the Aether emblem and a frame from the game. |
| `selene.webp`, `atrium.webp`, `gallery.webp` | In-engine captures of the walkway, atrium garden and laboratory gallery. |

The project artwork is included for running and viewing this project. The code license does not grant a separate license to reuse or redistribute this artwork. Contact [0xtrou](https://github.com/0xtrou) about other uses or substitute your own files. The CC0 assets above retain their own terms.

## Fonts and runtime libraries

The production build serves these notices under `/licenses/`.

| Component | Source | License and copyright notice |
| --- | --- | --- |
| Space Grotesk | [Fontsource](https://fontsource.org/fonts/space-grotesk) | [SIL Open Font License 1.1](public/licenses/space-grotesk.txt) |
| IBM Plex Mono | [Fontsource](https://fontsource.org/fonts/ibm-plex-mono) | [SIL Open Font License 1.1](public/licenses/ibm-plex-mono.txt) |
| Three.js and addons | [three.js](https://github.com/mrdoob/three.js) | [MIT](public/licenses/three.txt) |
| cannon-es | [cannon-es](https://github.com/pmndrs/cannon-es) | [MIT](public/licenses/cannon-es.txt) |
