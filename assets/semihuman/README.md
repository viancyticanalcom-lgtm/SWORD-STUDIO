# Semihuman library and material sources

The source packs are stored separately from the Android runtime. The runtime-safe CC0 PBR maps below are included in `assets/semihuman/materials/`.

## Downloaded PBR materials

### Reptile / serpent scales

- Source: LivePBR, Smooth Iridescent Shingled Serpent Scales
- License: CC0 1.0
- Resolution: 1K
- Maps: Base Color, OpenGL Normal, Roughness, AO, Height, Coat Weight, Coat Roughness, Coat Normal, Subsurface Weight and Subsurface Color.
- Local folder: `assets/semihuman/materials/serpent-scales/`
- Original pack: `research/semihuman/material-packs/serpent-scales-1k-cc0.zip`

### Semihuman iris

- Source: LivePBR, Ocean Blue Fibrous Dual-Layer Digital Human Eye Iris
- License: CC0 1.0
- Resolution: 1K
- Maps: Base Color, OpenGL Normal, Roughness, AO, Height, Coat maps, Subsurface maps, Specular IOR and Edge Mask.
- Local folder: `assets/semihuman/materials/blue-eye-iris/`
- Original pack: `research/semihuman/material-packs/blue-eye-iris-1k-cc0.zip`

## Important integration boundary

The textures are downloaded and local, but are not yet marked runtime-ready. The scales need a body-surface mask and seamless blending into HumanForge's skin material. The iris maps need correct UV placement and a pupil system for feline slit, reptilian and other variants. Do not replace the whole eye or body with floating objects.

The MakeHuman ear/animal shape targets and body-part OBJ files remain source assets only. They need retargeting, fitting, seam closure, skin weights and movement tests before they can be equipped.
