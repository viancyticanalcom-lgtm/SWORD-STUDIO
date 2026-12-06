# SWORD STUDIO

SWORD STUDIO is a browser-based modular 3D character creation and animation workspace.

## Current implementation

- Responsive graphite interface with main module navigation.
- Three.js real-time viewport with orbit, pan, zoom, lighting, grid and camera presets.
- Local import of GLB and OBJ, plus glTF with its companion `.bin` and texture files selected together.
- GLB export of an imported scene model.
- HumanForge 3D character runtime connected in code through a pinned ESM source build: MakeHuman-derived CC0 body, compressed shape/morph data, skeleton and proxy-fitting pipeline.
- Dedicated character editor with male/female body presets, body and face sliders, skin and eye choices, hair and brow styles/colors, lashes, outfits, shoes and headwear. Choices use HumanForge's actual preview thumbnails when available.
- Hair, clothes and face proxies are loaded with their fitting references, texture maps and body-surface hiding rules; assets are requested on demand instead of copying the complete library into this repository.
- Five additional CC0 beard/moustache proxies from MakeHuman Community Bodyparts 05 are hosted as a compact SWORD overlay, with their own preview thumbnails in a dedicated facial-hair editor category.
- Modular wardrobe controls are wired for independent tops, trousers, skirts, dresses, shoes, hats, glasses and gloves. The 81-item CC0 wardrobe overlay is being compiled and will only be counted as integrated once its generated proxy files and manifest are committed.
- Mobile-friendly quality defaults: 512 px textures, anisotropy 1 and normal maps disabled. Higher texture tiers can be exposed later for stronger devices.
- Correct mesh/unique-geometry statistics, resource cleanup when replacing a model, and safer download URL handling.
- Browser-local project save and portable `.sword.json` project manifests (model geometry remains a separate file and must be re-imported after opening a manifest).
- Runtime morph-target editor for imported GLB/glTF characters: discovers real morphs, exposes filtered sliders, and persists their values in the project; available on desktop and through the mobile inspector drawer.
- Appearance resource browser in Personalización and Vestuario: searchable source catalog for hair, beards, skin, eyes, tattoos, body hair, clothes, shoes and accessories, with license/source labels. This separate catalog still includes research candidates that are not yet applied.
- Static web app structure. No paid app builder or paid API is required.
- GitHub Actions validation for JavaScript syntax and HTML selector/local-module consistency.

## Important status

A complete final male/female anatomical solution is not included yet; the current HumanForge body uses its gender morph system and serves as the working base. The HumanForge runtime, shape data, skeleton and fitting-aware appearance proxies are wired to a new SWORD character editor. Five CC0 beard/moustache meshes and their textures have also been built and committed as a compact optional overlay. The editor's controls and asset-loading flow are implemented in source, but the browser runtime, CDN module transformation and final visual fit have not yet been verified in a live browser. The SWORD editor now has independent wardrobe slots and conflict rules so tops can combine with trousers or skirts, dresses replace those layers, and shoes/accessories remain independent. The corresponding 81-item CC0 proxy overlay is still in the build pipeline and is not yet available in the app. Facial hair is integrated; body hair and UV-following tattoo decals remain future asset integrations. Do not treat a successful source check as visual QA.

## Appearance asset research

The HumanForge runtime and asset delivery details are documented in [docs/HUMANFORGE-INTEGRATION.md](docs/HUMANFORGE-INTEGRATION.md). The expanded asset research and acceptance rules are documented in [docs/APPEARANCE-ASSET-PLAN.md](docs/APPEARANCE-ASSET-PLAN.md). It covers hair, beards, wardrobe, accessories, skin materials, optional body hair for both body types, tattoo decals, licensing and fitting requirements. The app now exposes a searchable resource catalog in Personalización and Vestuario. HumanForge is the current asset source: SDK code is MIT and the human asset package is declared CC0. SWORD loads the body, shape data, textures and selected proxies remotely on demand; it does not bundle the full 26 MB package. The integration uses a pinned HumanForge source revision and its CC0 asset package. Additional beard styles, body hair, tattoos and other external assets remain future integrations.

## Roadmap

1. Verify the HumanForge runtime and visual quality in a live browser, then refine the male/female base presets.
2. Expand body proportions, face controls, skin and appearance options.
3. Finish and visually verify the 81-item modular wardrobe overlay, then extend the library with additional hair and accessories.
4. Add optional grooming layers such as body hair and UV-following tattoo decals.
5. Skeletons, skin weights, IK/FK and pose tools.
6. Timeline, keyframes, motion library, cameras and cinematic scenes.
7. Performance tiers and testing on lower-memory Android devices.

## Run

Serve the repository root as a static website, or enable GitHub Pages. A deployment workflow is included at .github/workflows/pages.yml. For the first publication, open Settings → Pages in the repository and choose GitHub Actions as the build and deployment source. The workflow cannot enable Pages itself with the current GitHub App permissions. A modern browser with WebGL and ES module support is required. Three.js and the HumanForge runtime are loaded from CDNs; body, morph, texture and proxy assets are fetched on demand, so an internet connection is required.

## Formats

Import: GLB, glTF, OBJ. Export: GLB. FBX, native character editing, rigging and animation are not implemented yet.

## License

Application source: MIT. Third-party libraries retain their own licenses. Character assets and their licenses are documented separately in the integration records.
