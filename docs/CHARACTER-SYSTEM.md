# Character system architecture

This document records the implementation contract for the SWORD STUDIO character pipeline.

## Shared character object

Every character is one persistent document with:
- identity: id, name, presentation preset, tags
- anatomy: base mesh reference, topology reference, body morph values
- appearance: skin/material IDs, hair, eyebrows, eyes and facial details
- wardrobe: garment/accessory IDs and fit settings
- rig: skeleton ID, bind pose and skinning data
- motion: animation clips, keyframes and pose library references
- scene: transforms, camera, lights and environment references

## Anatomy requirements

- Distinct male and female starting presets, both adult.
- Complete, connected human body surfaces with correct transitions at neck, shoulders, elbows, wrists, pelvis, hips, knees and ankles.
- Natural hands, feet, ears, face, chest, buttocks and external genital anatomy. No flat or featureless crotch.
- Anatomical components must be real geometry/topology, not only painted texture.
- Body proportion controls must deform the mesh coherently and update fitted garments.
- No primitive-sphere/capsule mannequin as a production base.

## Modular pipeline

1. Base topology and morph target loader.
2. Character parameter state and non-destructive morph evaluation.
3. Face and expression system.
4. Hair and garment fitting system.
5. Skeleton, skin weights and retargetable rig.
6. Pose and animation timeline.
7. Scene, camera, lighting and export.

## Asset acceptance gate

Each asset must have:
- source URL and exact author/creator record
- file-level license evidence, not only a catalogue label
- topology/base-mesh compatibility record
- scale and orientation check
- mesh integrity check (non-manifold edges, normals, seams, duplicate faces)
- mobile memory and draw-call budget

An asset that fails a gate remains a research candidate and is not shown as a usable library item.

## Target runtime

The first target is a responsive browser application. The viewport must remain usable on lower-memory Android devices, with a capped pixel ratio and progressive loading. High-detail assets should be optional rather than forced into the initial mobile load.
