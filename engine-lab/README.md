# SWORD STUDIO Engine Lab

This isolated lab compares the current Three.js baseline with Babylon.js 9 before any production engine migration.

## Run

Open `engine-lab/index.html` through a static HTTP server or GitHub Pages, then run the comparison. Both engines render the same class of synthetic test subject: a skinned sphere, 20-bone hierarchy and one morph target. Each run measures approximately five seconds on the same browser/device.

## Recorded metrics

- Average FPS and frame interval statistics.
- Bone and morph-target counts created by the engine.
- Approximate CPU-side geometry/skin/morph buffer bytes (not total GPU memory).
- WebGL backend.

The page also reports browser/device hints where the browser exposes them. It deliberately does not claim to measure true GPU memory, thermal throttling, or power consumption.

## Important limitations

- This is an initial renderer/skin/morph stress probe, not a complete production acceptance test.
- GLTF loader modules are imported to verify availability, but no representative production GLB is loaded in this first pass.
- It does not yet test retargeting fidelity, texture/material parity, cold-start network cost, offline packaging, or a real Android device.
- A browser run on desktop cannot replace the final test on the target Android phone.
- The current production app continues to use Three.js. Nothing in this lab changes the live editor.

## Decision gate

Do not migrate the production app until the candidate passes representative GLB loading, skeleton/morph compatibility, animation retargeting, visual parity, memory/performance tests on Android, and an offline bundle test. If Babylon does not produce a measurable benefit, keep Three.js and improve the current integration instead.
