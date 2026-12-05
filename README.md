# SWORD STUDIO

SWORD STUDIO is a browser-based modular 3D character creation and animation workspace.

## Current implementation

- Responsive graphite interface with main module navigation.
- Three.js real-time viewport with orbit, pan, zoom, lighting, grid and camera presets.
- Local import of GLB and OBJ, plus glTF with its companion `.bin` and texture files selected together.
- GLB export of an imported scene model.
- Correct mesh/unique-geometry statistics, resource cleanup when replacing a model, and safer download URL handling.
- Browser-local project save and portable `.sword.json` project manifests (model geometry remains a separate file and must be re-imported after opening a manifest).
- Runtime morph-target editor for imported GLB/glTF characters: discovers real morphs, exposes filtered sliders, and persists their values in the project; available on desktop and through the mobile inspector drawer.
- Appearance resource browser in Personalización and Vestuario: searchable source catalog for hair, beards, skin, eyes, tattoos, body hair, clothes, shoes and accessories, with license/source labels. External resources are research candidates and are not yet applied to the 3D model.
- Static web app structure. No paid app builder or paid API is required.
- GitHub Actions validation for JavaScript syntax and HTML selector/local-module consistency.

## Important status

A complete final male/female anatomical solution is not included yet. However, the project will not wait for that one component: HumanForge's MIT runtime and CC0 3D human asset library are now the preferred candidate for the first working character pipeline. Its shared morphable base is anatomically neutral, so it can serve as an interim foundation while the optional genital proxy and final anatomy are developed separately. The next milestone is to integrate and test the shared body, morphs, skin, hair and wardrobe assets in stages. The current imported-model morph editor remains separate and only edits morphs already present on imported models.

## Appearance asset research

The expanded asset research and acceptance rules are documented in [docs/APPEARANCE-ASSET-PLAN.md](docs/APPEARANCE-ASSET-PLAN.md). It covers hair, beards, wardrobe, accessories, skin materials, optional body hair for both body types, tattoo decals, licensing and fitting requirements. The app now exposes a searchable resource catalog in Personalización and Vestuario. HumanForge is the preferred integration candidate for the first working 3D character pipeline: its SDK code is MIT and its human asset package is declared CC0. Its base is anatomically neutral, so it is an interim foundation while the optional complete-anatomy enhancement remains separate. No HumanForge assets are yet bundled or loaded by this project.

## Roadmap

1. Complete male and female base meshes with coherent anatomy and clean topology.
2. Non-destructive body proportions, face controls and materials.
3. Hair, clothing, footwear and accessory library with fit rules.
4. Optional grooming layers: facial hair, body hair and UV-following tattoo decals.
5. Skeletons, skin weights, IK/FK and pose tools.
6. Timeline, keyframes, motion library, cameras and cinematic scenes.
7. Performance tiers and testing on lower-memory Android devices.

## Run

Serve the repository root as a static website, or enable GitHub Pages. A deployment workflow is included at .github/workflows/pages.yml. For the first publication, open Settings → Pages in the repository and choose GitHub Actions as the build and deployment source. The workflow cannot enable Pages itself with the current GitHub App permissions. A modern browser with WebGL and ES module support is required. Three.js modules are loaded from jsDelivr, so an internet connection is needed on first load.

## Formats

Import: GLB, glTF, OBJ. Export: GLB. FBX, native character editing, rigging and animation are not implemented yet.

## License

Application source: MIT. Third-party libraries retain their own licenses. Character assets will be separately documented before bundling.
