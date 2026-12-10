# SWORD STUDIO — Genital proxy candidates

Research date: 2026-12-05

## Why these files matter

The current MakeHuman-derived base candidates do not include external genital geometry. The following independent anatomical meshes are published by the We Are Beautiful project on Wikimedia Commons under CC0 1.0. They are the first promising male/female donor-mesh pair found without the conflicting AGPL headers seen in earlier MakeHuman community proxies.

## Candidate pair

### Male donor mesh

- File: https://commons.wikimedia.org/wiki/File:We_Are_Beautiful_%E2%80%93_148876-PSNN-1_%E2%80%93_surface.stl
- Source model: https://wearebeautiful.info/model/148876-PSNN-1
- Described as a standing male genital surface model, natural arrangement, average body type.
- Published file size: 1.35 MB.
- Wikimedia Commons identifies the file as CC0 1.0.

### Female donor mesh

- File: https://commons.wikimedia.org/wiki/File:We_Are_Beautiful_%E2%80%93_865997-VSNN-1_%E2%80%93_surface.stl
- Source model: https://wearebeautiful.info/model/865997-VSNN-1
- Described as a standing female vulva surface model, natural arrangement, average body type.
- Published file size: 1.69 MB.
- Wikimedia Commons identifies the file as CC0 1.0.

## Current decision: promising donor geometry, not approved production assets

The license metadata and source attribution are promising, but the actual STL geometry has not yet been downloaded and inspected in this workflow. These are independent scans, not MakeHuman-compatible proxies. They cannot simply be attached to the body and called finished.

Before approval, both files must pass:

1. Download and verify the exact source files and their checksums.
2. Inspect mesh integrity: normals, non-manifold edges, holes, disconnected shells, scale and orientation.
3. Inspect actual 3D geometry and surface quality, not only the page preview.
4. Identify the attachment boundary and create a clean transition to the shared pelvis topology.
5. Fit the donor geometry to the corresponding male/female body bases without seams, floating surfaces or visible gaps.
6. Add compatible skin weights and deformation tests for hip, pelvis, thigh and leg poses.
7. Create lower-detail mobile LODs and test the GLB output in the SWORD STUDIO renderer.
8. Preserve CC0 source metadata and record any modifications in the asset manifest.

A surface scan may contain open boundaries or scan artefacts. Do not assume it is watertight or rig-ready. Do not ship either file until every gate passes.

## Implementation direction

Prefer a topology-aware genital proxy that follows the body's pelvis and morphs, rather than a separate floating object. If the donor scans cannot be joined cleanly, use them as anatomical reference only and build a new compatible proxy mesh from cleared source material.

## Status

- License metadata: CC0 1.0 shown on both Wikimedia Commons file pages.
- Source files: identified, not yet locally inspected.
- Geometry quality: pending.
- Body fit and deformation: pending.
- SWORD STUDIO integration: not done.
- The We Are Beautiful candidate assets are not integrated. Separate from these candidates, the current app branch still contains and loads legacy `penis2.mxa` and `vulva2.mxa` files whose embedded metadata declares AGPL3. See `docs/ANATOMICAL-ASSET-AUDIT.md` for the runtime correction and release block.

## Sources

- https://commons.wikimedia.org/wiki/File:We_Are_Beautiful_%E2%80%93_148876-PSNN-1_%E2%80%93_surface.stl
- https://commons.wikimedia.org/wiki/File:We_Are_Beautiful_%E2%80%93_865997-VSNN-1_%E2%80%93_surface.stl
- https://creativecommons.org/publicdomain/zero/1.0/
