# Semihuman runtime contract

This manifest records the downloaded source packs and the strict requirements for converting them into real character anatomy. Source archives are stored under `research/semihuman/makehuman-packs/`; they are not directly loaded by the app.

No feature is equipable until it is converted, tested against the HumanForge body, and marked `runtimeReady: true`. The app must never substitute floating primitive cones, spheres or flat shapes for the final anatomy.

The current HumanForge skeleton audit reports 52 bones, one root (`mixamorig:Hips`), 34 body morph targets and six skinned primitives. The source packs were authored for MakeHuman and their target vertex indices do not match HumanForge. The conversion step must rebuild attachment weights and preserve the body morph system.

Required implementation:
- ears, horns, claws, fur and scales: body-conforming geometry or material layers with closed transitions and morph support.
- tails: a skinned chain parented to Hips/Pelvis, with natural lag and damping.
- wings: left/right chains parented to Chest/Spine, with folding and idle/locomotion response.
- eyes: iris and pupil variants on the existing eye surfaces, not floating overlays.
- all assets: PBR color/normal/roughness maps, per-asset credits, and Android offline checks.
