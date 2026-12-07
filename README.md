# SWORD STUDIO

SWORD STUDIO is a browser-based modular 3D character creation and animation workspace.

## Current implementation

- Responsive graphite interface with a real-time Three.js viewport, orbit/pan/zoom, lighting, grid and camera presets.
- Local import of GLB and OBJ, plus glTF with companion .bin and texture files selected together.
- GLB export of the loaded scene model.
- HumanForge character runtime connected in source: shared MakeHuman-derived body, male/female morph controls, rig/skin weights and fitting-aware proxy system.
- Dedicated character editor controls for body, face, skin, eyes, brows, lashes, hair, outfits, footwear, removable underwear layers and nails.
- Five CC0 beard/moustache proxy meshes, textures and previews hosted as an optional facial-hair overlay.
- **81 CC0 modular wardrobe items committed to the repository:** 23 shoes/boots, 13 dresses, 10 tops, 10 glasses, 9 gloves, 6 hats, 6 skirts and 4 pants.
- Wardrobe overlays load selected mesh/texture resources on demand; thumbnails use lazy loading. Full overlay is approximately 26.9 MB, not fetched as one bundle.
- Wardrobe slot rules now normalize the actual HumanForge clothing list as well as overlays: a modular top or bottom removes a conflicting full outfit, pants and skirts replace one another, dresses replace upper/lower pieces, and shoes/accessories remain independent. Clearing a slot only clears that slot.
- Hair colour pass: hair colour textures are neutralized to grayscale before the selected tint is applied, preventing the source texture hue from leaving mismatched coloured sections.
- New-character initialization: the HumanForge casual outfit and shoes are no longer silently restored when the clothing list is empty. The model starts with only explicitly selected layers; removable female underwear is added when its proxy assets are available.
- Nail polish controls: a separate saved polish colour is applied to selected nail meshes.
- Anatomical editor controls: saved local XYZ position offsets and XYZ rotation in degrees, in addition to the existing size controls. The transform is applied relative to the rigged pelvis anchor.
- **SmartFit first prototype:** a lightweight local geometry pass for equipped wardrobe meshes. It identifies garment meshes by catalog ID, compares their vertices against the body surface and conservatively pushes small penetrations outward while preserving UVs, materials and skin-weight attributes. It reports missing mesh associations rather than guessing.
- Runtime morph-target editor for imported models that already contain morph targets.
- Browser-local project save and portable .sword.json manifests. Model geometry remains a separate file and must be re-imported after opening a manifest.
- Mobile-oriented render defaults and selective asset loading for limited data and memory.
- GitHub Actions source validation plus a Playwright/Chromium browser smoke test. It loads the HumanForge body, checks mesh count, switches male/female body types, filters gender-specific clothing, applies and clears a top, and checks the 390px mobile layout and inspector drawer. Desktop and mobile screenshots are uploaded as short-lived CI evidence.

## Verification status

The existing 81 wardrobe assets and five facial-hair assets are committed, with static checks for licenses, unique IDs and referenced files. The build workflow is now preparing seven CC0 nail meshes and two CC0 female underwear pieces from MakeHuman Community; these nine additions will only be counted as integrated after their generated proxies, hosted files and browser tests pass. JavaScript syntax and UI selector checks are handled by the validation workflow. Anatomy XYZ controls are covered by the browser smoke test. SmartFit is an initial collision-correction prototype, not yet a full cloth simulator: large openings, missing garment panels, pattern reconstruction and body-shape-driven remeshing remain future stages and require visual validation on each asset.

Chromium browser smoke test passed on GitHub Actions: HumanForge loaded 10 mesh objects with no failed requests; the female editor exposed 16 compatible built-in hairstyles and eight compatible tops; male/female switching and clothing filters passed; a top could be applied and cleared; the 390px mobile layout had no horizontal overflow and its inspector drawer opened. This verifies runtime loading and core selection behavior, not the visual quality of every garment or fit across all body morphs. Visual review of clipping, textures and fit is still required.

The final male/female anatomical bases are not complete. HumanForge is the interim morphable base, not a claim that complete external anatomy has been solved. Sixteen additional CC0 hairstyles from MakeHuman Hair 01 are being prepared as a selective overlay; they are not counted as integrated until the asset build and browser test pass. The selected Underwear 01 pieces are female-only; a compatible male CC0 underwear mesh is still being sourced, so the male default must not be described as dressed in underwear yet. Makeup and lipstick need a compatible UV ink-layer pipeline; MPFB2 documents the source approach, but it is not yet wired into this browser runtime. Jewelry01, socks, body hair, UV-following tattoos, full rigging/animation tools, undo/redo and final visual quality checks remain future work. The morph editor only changes morph targets already present in imported models.

## Free asset sources

See [docs/EXTERNAL-ASSET-SOURCES.md](docs/EXTERNAL-ASSET-SOURCES.md) for newly researched CC0 sources, including MakeHuman Community asset packs, three.ws rigged characters and 3DAssets.dev GLB models. Sources listed there are candidates unless explicitly marked as integrated. Each asset must pass license, format, fit and performance checks before appearing as available in the editor.

## Run

Serve the repository root as a static website, or enable GitHub Pages. For the first publication, open repository Settings → Pages, set **Build and deployment → Source** to **GitHub Actions**, and save. This one-time setting must be enabled by a repository owner; the deployment workflow deliberately does not try to create or enable the Pages site because the connected GitHub App does not have that permission. After saving, open Actions → Deploy SWORD STUDIO to GitHub Pages and run the workflow, or push a new commit to `main`.

A modern browser with WebGL and ES module support is required. Three.js and HumanForge runtime modules are loaded from CDNs; character and selected proxy assets are fetched on demand, so an internet connection is required.

## Formats

Import: GLB, glTF, OBJ. Export: GLB. FBX import, native character mesh editing, full rigging and animation are not implemented yet.

## License

Application source: MIT. Third-party assets retain their original license and attribution metadata. HumanForge source code is MIT and its published human assets are CC0. SWORD STUDIO's hosted wardrobe and facial-hair overlays are CC0.
