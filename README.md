# SWORD STUDIO

SWORD STUDIO is a browser-based modular 3D character creation and animation workspace.

## Current implementation

- Responsive graphite interface with a real-time Three.js viewport, orbit/pan/zoom, lighting, grid and camera presets.
- Local import of GLB and OBJ, plus glTF with companion .bin and texture files selected together.
- GLB export of the loaded scene model.
- HumanForge character runtime connected in source: shared MakeHuman-derived body, male/female morph controls, rig/skin weights and fitting-aware proxy system.
- Dedicated character editor controls for body, face, skin, eyes, brows, lashes, hair, outfits and footwear.
- Five CC0 beard/moustache proxy meshes, textures and previews hosted as an optional facial-hair overlay.
- **81 CC0 modular wardrobe items committed to the repository:** 23 shoes/boots, 13 dresses, 10 tops, 10 glasses, 9 gloves, 6 hats, 6 skirts and 4 pants.
- Wardrobe overlays load selected mesh/texture resources on demand; thumbnails use lazy loading. Full overlay is approximately 26.9 MB, not fetched as one bundle.
- Wardrobe slot rules: tops combine with pants or skirts; pants and skirts are mutually exclusive; dresses replace tops/bottoms; shoes and accessories remain independent. Clearing a slot only clears that slot.
- Runtime morph-target editor for imported models that already contain morph targets.
- Browser-local project save and portable .sword.json manifests. Model geometry remains a separate file and must be re-imported after opening a manifest.
- Mobile-oriented render defaults and selective asset loading for limited data and memory.
- GitHub Actions source validation plus a Playwright browser smoke test that attempts to load the HumanForge body, count real meshes, apply a wardrobe item and clear its slot. The browser workflow uploads a screenshot artifact when available.

## Verification status

The 81 wardrobe assets and five facial-hair assets are committed, with static checks for licenses, unique IDs and referenced files. JavaScript syntax and UI selector checks are handled by the validation workflow.

The Playwright browser test has just been added. Until its GitHub Actions run completes successfully, do not treat the HumanForge runtime, garment rendering, visual fit or CDN loading as browser-verified. A passing automated test will verify that the runtime loads and that a top can be selected and cleared; it will not replace visual review of garment clipping and fit on both body types.

The final male/female anatomical bases are not complete. HumanForge is the interim morphable base, not a claim that complete external anatomy has been solved. Body hair, UV-following tattoos, full rigging/animation tools, undo/redo and final visual quality checks remain future work. The morph editor only changes morph targets already present in imported models.

## Free asset sources

See [docs/EXTERNAL-ASSET-SOURCES.md](docs/EXTERNAL-ASSET-SOURCES.md) for newly researched CC0 sources, including MakeHuman Community asset packs, three.ws rigged characters and 3DAssets.dev GLB models. Sources listed there are candidates unless explicitly marked as integrated. Each asset must pass license, format, fit and performance checks before appearing as available in the editor.

## Run

Serve the repository root as a static website, or enable GitHub Pages. For the first publication, open repository Settings → Pages and choose GitHub Actions as the build and deployment source. The workflow cannot enable Pages itself with the current GitHub App permissions.

A modern browser with WebGL and ES module support is required. Three.js and HumanForge runtime modules are loaded from CDNs; character and selected proxy assets are fetched on demand, so an internet connection is required.

## Formats

Import: GLB, glTF, OBJ. Export: GLB. FBX import, native character mesh editing, full rigging and animation are not implemented yet.

## License

Application source: MIT. Third-party assets retain their original license and attribution metadata. HumanForge source code is MIT and its published human assets are CC0. SWORD STUDIO's hosted wardrobe and facial-hair overlays are CC0.
