# SWORD STUDIO

SWORD STUDIO is a browser-based modular 3D character creation and animation workspace.

## Current implementation

- Responsive graphite interface with main module navigation.
- Three.js real-time viewport with orbit, pan, zoom, lighting, grid and camera presets.
- Local import of GLB and OBJ, plus glTF with its companion `.bin` and texture files selected together.
- GLB export of an imported scene model.
- First real human asset connected: the character starter downloads HumanForge's compressed CC0 body GLB and manifest on demand from jsDelivr, decompresses it in the browser and places the rigged base in the Three.js viewport. The compressed body file is approximately 303 KB; it is not copied into the SWORD repository.
- Correct mesh/unique-geometry statistics, resource cleanup when replacing a model, and safer download URL handling.
- Browser-local project save and portable `.sword.json` project manifests (model geometry remains a separate file and must be re-imported after opening a manifest).
- Runtime morph-target editor for imported GLB/glTF characters: discovers real morphs, exposes filtered sliders, and persists their values in the project; available on desktop and through the mobile inspector drawer.
- Appearance resource browser in Personalización and Vestuario: searchable source catalog for hair, beards, skin, eyes, tattoos, body hair, clothes, shoes and accessories, with license/source labels. The catalog still contains research candidates that are not applied. HumanForge's base body is now loaded in the viewport, but its hair, clothing, skin textures, morph-shape data and accessory proxies are not yet connected to SWORD controls.
- Static web app structure. No paid app builder or paid API is required.
- GitHub Actions validation for JavaScript syntax and HTML selector/local-module consistency.

## Important status

A complete final male/female anatomical solution is not included yet. The first HumanForge CC0 body asset is now connected to the character starter and loads on demand from jsDelivr. It is an interim anatomically neutral base, not yet a gender-customized character. The existing imported-model morph editor remains separate; HumanForge shape data and appearance proxies still need to be connected to SWORD controls. The base loader has passed source-level validation, but browser runtime loading and visual quality have not yet been verified.

## Appearance asset research

The expanded asset research and acceptance rules are documented in [docs/APPEARANCE-ASSET-PLAN.md](docs/APPEARANCE-ASSET-PLAN.md). It covers hair, beards, wardrobe, accessories, skin materials, optional body hair for both body types, tattoo decals, licensing and fitting requirements. The app now exposes a searchable resource catalog in Personalización and Vestuario. HumanForge is the current asset source: SDK code is MIT and the human asset package is declared CC0. SWORD loads the shared body asset remotely; it does not bundle the full 26 MB package. Hair, outfits, shoes, skin textures and morph data remain staged for subsequent integration.

## Roadmap

1. Complete male and female base meshes with coherent anatomy and clean topology.
2. Non-destructive body proportions, face controls and materials.
3. Hair, clothing, footwear and accessory library with fit rules.
4. Optional grooming layers: facial hair, body hair and UV-following tattoo decals.
5. Skeletons, skin weights, IK/FK and pose tools.
6. Timeline, keyframes, motion library, cameras and cinematic scenes.
7. Performance tiers and testing on lower-memory Android devices.

## Run

Serve the repository root as a static website, or enable GitHub Pages. A deployment workflow is included at .github/workflows/pages.yml. For the first publication, open Settings → Pages in the repository and choose GitHub Actions as the build and deployment source. The workflow cannot enable Pages itself with the current GitHub App permissions. A modern browser with WebGL, ES module support and `DecompressionStream` gzip support is required. Three.js modules and the first HumanForge body asset are loaded from jsDelivr, so an internet connection is needed when first requested.

## Formats

Import: GLB, glTF, OBJ. Export: GLB. FBX, native character editing, rigging and animation are not implemented yet.

## License

Application source: MIT. Third-party libraries retain their own licenses. Character assets will be separately documented before bundling.
