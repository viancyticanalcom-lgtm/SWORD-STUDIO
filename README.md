# SWORD STUDIO

SWORD STUDIO is a browser-first 3D character creation workspace, being narrowed toward an offline-first Android application.


## Current product direction — Character Studio

The active workspace is intentionally focused on character creation:

- Character Creator with human male/female base bodies and appearance customization.
- Personalization, including skin, hair, facial features, tattoos and the existing makeup/anatomy workstream.
- Clothing Studio using modular wardrobe pieces and body-aware fitting.
- A lightweight, local-first SWORD AI workstream for guided automation, automatic rigging and animation adaptation.
- A local resource library containing the essential starter assets, with optional online expansion.

The World/Scene creator and user-facing manual rigging and manual animation editors are out of the active interface for now. Their legacy implementation files are retained in this cleanup branch rather than deleted, so useful import, skeleton and playback code can be reviewed and reused. Automatic rigging and animation remain planned capabilities; they must not be confused with the deferred manual editors.

### Offline requirement and current limitation

The target Android app must include its essential male/female base models, starter clothing, appearance parts, materials, rig templates and basic animation resources inside the installation. Character creation, editing and local project saving must work without a network connection. Online access is optional and only expands the library or adds optional capabilities.

**Offline readiness is partial and must be verified in the APK.** The HumanForge runtime and editor source are vendored under the upstream MIT license and bundled into a local JavaScript module during CI builds. The body mesh, morph-shape data, manifest, eye textures and 1K skin textures are packaged locally; Three.js is also local. Optional hair, facial-hair and wardrobe overlays still use remote asset routes in this revision, so those catalog items are not yet guaranteed offline.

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
- **SmartFit garment fitting:** analyzes all equipped clothing meshes, corrects penetrations and gives close elastic fabrics a stronger pull toward the body silhouette. Covered anatomy can contribute as a hidden fitting surface. This remains a geometric fitting pass, not a physical cloth solver or true compression simulation.
- Touch-first custom rigging: place proposed deformation points directly on the model, approve each point before weights are changed, drag approved points, and delete custom points while returning their influence to the parent bone. Imported skeleton bones remain protected.
- Tattoo layers support imported transparent PNG/WebP artwork, body zones, skinning, morph targets and layer protection. The provisional built-in SVG tattoo designs have been removed; only externally licensed or original high-quality art will be added.
- Runtime morph-target editor for imported models that already contain morph targets.
- Browser-local project save and portable .sword.json manifests. Model geometry remains a separate file and must be re-imported after opening a manifest.
- Mobile-oriented render defaults and selective asset loading for limited data and memory.
- GitHub Actions source validation plus a Playwright/Chromium browser smoke test. It loads the HumanForge body, checks mesh count, switches male/female body types, filters gender-specific clothing, applies and clears a top, and checks the 390px mobile layout and inspector drawer. Desktop and mobile screenshots are uploaded as short-lived CI evidence.

## Verification status

The existing 81 wardrobe assets and five facial-hair assets are committed, with static checks for licenses, unique IDs and referenced files. The build workflow is now preparing seven CC0 nail meshes and two CC0 female underwear pieces from MakeHuman Community; these nine additions will only be counted as integrated after their generated proxies, hosted files and browser tests pass. JavaScript syntax and UI selector checks are handled by the validation workflow. Anatomy XYZ controls are covered by the browser smoke test. SmartFit is an initial collision-correction prototype, not yet a full cloth simulator: large openings, missing garment panels, pattern reconstruction and body-shape-driven remeshing remain future stages and require visual validation on each asset.

A previous Chromium smoke test confirmed HumanForge loading, gender switching, wardrobe filtering and the 390px mobile layout. The current browser suite is being extended to cover touch-point approval/deletion, transparent tattoo import and the revised SmartFit path; those newer checks must pass before the current revision is considered runtime-verified.

The final male/female anatomical bases are not complete. HumanForge is the interim morphable base, not a claim that complete external anatomy has been solved. Sixteen additional CC0 hairstyles from MakeHuman Hair 01 are being prepared as a selective overlay; they are not counted as integrated until the asset build and browser test pass. The selected Underwear 01 pieces are female-only; a compatible male CC0 underwear mesh is still being sourced, so the male default must not be described as dressed in underwear yet. Makeup and lipstick need a compatible UV ink-layer pipeline; MPFB2 documents the source approach, but it is not yet wired into this browser runtime. Jewelry01, socks, body hair, a high-quality built-in tattoo library, full cloth simulation, undo/redo and final visual quality checks remain future work. Custom deformation rigging and procedural animation controls are partial implementations, not a complete DCC rigging suite. The morph editor only changes morph targets already present in imported models.

## Free asset sources

See [docs/EXTERNAL-ASSET-SOURCES.md](docs/EXTERNAL-ASSET-SOURCES.md) for newly researched CC0 sources, including MakeHuman Community asset packs, three.ws rigged characters and 3DAssets.dev GLB models. Sources listed there are candidates unless explicitly marked as integrated. Each asset must pass license, format, fit and performance checks before appearing as available in the editor.

## Run

Serve the repository root as a static website, or enable GitHub Pages. For the first publication, open repository Settings → Pages, set **Build and deployment → Source** to **GitHub Actions**, and save. This one-time setting must be enabled by a repository owner; the deployment workflow deliberately does not try to create or enable the Pages site because the connected GitHub App does not have that permission. After saving, open Actions → Deploy SWORD STUDIO to GitHub Pages and run the workflow, or push a new commit to `main`.

A modern browser with WebGL and ES module support is required. Three.js and the HumanForge runtime/editor are built into local modules. The base body package is loaded from local app assets. Optional hair, facial-hair and wardrobe overlays still use configured remote asset routes in this revision.

## Formats

Import: GLB, glTF, OBJ. Export: GLB. FBX import and full professional rigging/animation workflows are not implemented yet; the app has partial custom deformation-point editing and procedural animation controls.

## License

Application source: MIT. Third-party assets retain their original license and attribution metadata. HumanForge source code is MIT and its published human assets are CC0. SWORD STUDIO's hosted wardrobe and facial-hair overlays are CC0.


## Development update — 7 December 2026

- New rig points are created only after an explicit approval step. Touch placement itself displays a temporary marker and does not modify skin weights.
- Custom deformation points can be deleted; their weights are redirected to the parent bone. Original imported bones cannot be deleted.
- Retired the low-quality placeholder tattoo catalog and purge its design-only entries when a character configuration is normalized. Imported PNG transparency is preserved instead of rasterizing the file into a white-backed preview.
- SmartFit now uses a separate elastic-contour pass for tight/stretch garments and includes covered anatomy geometry as a hidden fitting surface, so clothing can follow the underlying silhouette without rendering the anatomy through the fabric.
- Important limitation: this does not yet simulate fabric pressure, breast/glute compression, folds, seams or large pattern gaps. Those require a more advanced garment deformation/cloth solver and visual validation on the actual wardrobe assets.


## Tattoo library

The built-in flash library currently includes original transparent SVG vector designs in blackwork and color: ornamental rose, moth, twin koi, and dagger with rose. These are embedded as SVG data textures, require no external image download, and are marked CC0-1.0. The editor also accepts transparent PNG/WebP imports. External research references include Smithsonian American Art Museum CC0 tattoo flash (https://www.si.edu/object/saam_1998.84.50B) and WolfgangBai's 40 CC0 SVG tattoo stencils (https://wolfgangbai.itch.io/free-tattoo-stencils-svg); those source packs are references, not bundled copies.


## Android test package

The Android wrapper is built with Capacitor by the GitHub Actions workflow **Build SWORD STUDIO Android APK**. It produces a debug APK artifact for device testing; it is not a signed store-release package.

The Android bundle includes the application modules, Three.js, the bundled HumanForge runtime/editor, brand files and the base body/morph/skin/eye package. Optional hair, facial-hair and wardrobe overlays still use their configured HTTPS asset routes. **The base HumanForge engine and base model are local; the entire character editor is not yet fully offline.** The deferred environment packs are excluded from the lean APK because World/Scene Studio is paused.

Android packaging expands the compressed HumanForge body and morph data into `body.glb` and `shapes.bin`, then updates the bundled manifest to those exact local paths. The Android offline smoke test checks the viewport grid, axes, character mesh, and absence of external requests.


<!-- CI refresh: semihuman local asset route validation -->
