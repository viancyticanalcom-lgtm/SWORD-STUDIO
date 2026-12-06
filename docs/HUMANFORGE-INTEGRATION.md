# HumanForge integration record

## Source and revision

- Source project: https://github.com/abdulrehman043/humanforge
- Runtime source revision: `b629cbc9106f0565c909c4fa15cd91e5c98b38cf`
- Runtime source license: MIT
- Human asset package license: declared CC0-1.0 by HumanForge / MakeHuman / MPFB2.
- Asset base: the matching `assets/human/` directory at the same pinned revision.
- Runtime delivery: ESM transformation through esm.sh; asset delivery through jsDelivr.
- SWORD does not copy the full HumanForge package into this repository.

## What SWORD requests

On demand, the character starter requests:
1. `manifest.json`
2. `body.glb.gz` for the rigged base mesh and skin weights
3. `shapes.bin.gz` for the macro and detail shape targets
4. The selected look's proxy meshes and texture maps, including hair, eyes, brows, lashes, teeth, tongue, outfit and shoes
5. Skin and eye textures for the chosen appearance

The runtime decodes the compressed body/shape data in the browser. The HumanForge avatar runtime handles body reshaping, skeleton setup, proxy fitting, garment surface hiding and texture assignment.

## SWORD editor controls currently wired

- Male/female body presets
- Age, weight, muscle, height and body-proportion controls
- Body and face detail sliders
- Skin tone and eye color choices
- Hair style and hair color
- Eyebrow style and color, plus eyelashes
- Main outfit, shoes, hat and headwear choices
- Preview thumbnails when the manifest provides them
- Project persistence for the HumanForge character configuration

Mobile quality defaults are set to 512 px textures, anisotropy 1 and no normal maps to reduce GPU and memory pressure.

## CC0 facial-hair overlay integrated

The five assets from MakeHuman Community's `bodyparts05` pack have now been rebuilt as HumanForge fitting-aware clothes proxies and stored in `assets/facehair/`. SWORD's loader merges this overlay into the HumanForge package and routes its mesh and texture requests to the compact SWORD asset folder. The character editor exposes a separate `Barba y bigote` category when the overlay manifest is available. The overlay includes the five original CC0 models, their processed textures and five focused head-preview thumbnails. The editor displays these previews in the facial-hair choice grid.

Included IDs: `culturalibre_faun_beard`, `grinsegold_beard_sigmund_wip`, `rehmanpolanski_beard_viking`, `rehmanpolanski_moustache_viking` and `wdg_scruffy_beard`.

Source: https://www.makehumancommunity.org/assets/assetpacks/bodyparts05.html

## Current limits

- The current source editor offers one main outfit slot, plus shoes and headwear. Independent tops, bottoms and arbitrary clothing layers still need a separate SWORD wardrobe system.
- HumanForge's current manifest does not provide a complete beard/body-hair/tattoo library. Those remain separate asset integrations.
- The final external genital anatomy solution remains a separate optional task and does not block the character editor.
- The source and asset URLs are pinned, but successful live-browser CDN loading and final visual fit have not yet been verified. GitHub Actions source validation is not a substitute for browser QA.
