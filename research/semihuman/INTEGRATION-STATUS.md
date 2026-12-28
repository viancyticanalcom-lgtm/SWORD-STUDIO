# SWORD STUDIO semihuman and offline library integration

## Integrated in this branch

- Added the seven MakeHuman Community source archives under `research/semihuman/makehuman-packs/`, with SHA-256 checksums and a file inventory.
- Added `assets/semihuman/manifest.json` to define the anatomy and rigging contract for ears, horns, tails, wings, scales, eyes, claws and localized fur.
- Switched the modular creator's Three.js import to the repository's local Three.js copy. This removes a startup-time CDN dependency.
- Switched HumanForge hair, face-hair and wardrobe asset routes to local paths.
- Changed the Android web bundle builder to copy the complete wardrobe, hair, face-hair and semihuman folders, not only their manifests.
- Added build-time decompression of `.glb.gz` overlay meshes and rewrote their manifests to the uncompressed local GLB paths. This avoids Android asset filename normalization problems.
- Expanded the offline smoke test to load local appearance manifests, a wardrobe GLB, a wardrobe texture and a local eye texture while external requests are blocked.
- Replaced the semihuman placeholder UI with a transparent source/conversion status. Old primitive race-feature decorations are no longer restored onto new sessions.

## Confirmed inventory

- Wardrobe: 177 catalog items, 581 files, approximately 73.8 MB in the source repository.
- Hair: 16 catalog items, 55 files, approximately 7.8 MB.
- Face hair: 9 catalog items, 31 files, approximately 3.1 MB.
- Human eye textures: 9 existing local maps.
- Semihuman source archives: 7 ZIP files, approximately 42.2 MB.

## Not yet claimed as complete

The MakeHuman animal morph targets use a different base-mesh topology from HumanForge. The downloaded OBJ/target assets are therefore source material, not ready-to-equip HumanForge anatomy. The current source set still needs conversion, surface welding, morph-aware fitting, PBR material preparation, and a real rig test.

Tail and wing source meshes are not yet converted into weighted appendages with auxiliary bone chains. The new manifest specifies the required parent chains and runtime validation, but no tail/wing is marked runtime-ready. Reptile scales must be a continuous material/surface treatment, not isolated spheres. Semihuman eye variants must modify the existing eye surface and iris/pupil system.

The browser and Android workflows must pass before this branch is considered ready. Even then, desktop CI cannot replace a physical test on the Infinix X6515.
