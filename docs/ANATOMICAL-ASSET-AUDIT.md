# Anatomical asset audit

Audit date: 2026-12-05

## Decision summary

Do not bundle an asset solely because its metadata index says CC0. The file's own embedded license header and its upstream history must agree.

### Male genital assets

- **Adult Male Genitalia, XSuprem3X, asset 735**: the community metadata index labels it CC0, but the downloaded `.obj` and `.proxy` both contain an AGPL3 header attributed to MHteam. This is a direct license conflict. **Blocked from use** until the author or rights holder resolves the discrepancy in writing.
- **Adult Male Genitalia, wolgade, asset 86**: metadata labels it AGPL. **Not selected** for the current MIT application.
- **Simple penis, porky11, asset 1376**: metadata labels it CC0, but its `.proxy` file header says AGPL3. **Blocked** due to the same conflict.
- The official MakeHuman genital morph targets (length, circumference and testicle volume) are explicitly CC0, but they are vertex-delta files, not a complete genital mesh. They only work with a compatible base topology/proxy.

### Female genital assets

- **Adult Female Genitalia, wolgade, asset 85**: metadata labels it AGPL. **Not selected** for the current MIT application.
- **Female muscular with simplified genitals, asset 318**: metadata labels it CC0, but its own description says it models only the labia majora, is not anatomically correct and is not suitable for close-ups. **Rejected on quality grounds**.
- **Female generic with simplified genitals (fixed), asset 3396**: metadata and its proxy header label it CC0. Its description says it is based on wolgade's topology with a small correction to the labia. Because that history points back to the AGPL female proxy, the rights chain needs clarification before bundling. **Held for provenance review**.

## Verified reusable source material

- MakeHuman core base mesh, targets, modifiers, and core assets are CC0 under the project's asset license.
- Official genital morph target files in the MakeHuman repository explicitly state CC0.
- MakeHuman source code is AGPL, separate from the core graphical assets.

## Implementation rule

SWORD STUDIO will not ship the conflicting male proxies or the AGPL female proxy in its MIT source tree. The body system will keep anatomy as a first-class mesh/topology component, not a flat texture or a smooth placeholder. A compatible CC0 male and female solution must pass both file-header and provenance checks, then be topology-tested before it is integrated.

## Primary evidence

- MakeHuman license: https://www.makehumancommunity.org/about/license.html
- MakeHuman asset metadata index: https://files.makehumancommunity.org/sites/default/files/assets.json
- MakeHuman genital proxy FAQ: https://static.makehumancommunity.org/oldsite/faq/what_happened_to_the_special_assets_genitalia.html
- MakeHuman extra body parts guidance: https://makehumancommunity.org/assets/creatingassets/faq/how_can_i_create_extra_bodyparts.html
- MakeHuman official CC0 target example: https://github.com/makehumancommunity/makehuman/blob/master/makehuman/data/targets/genitals/penis-length-incr.target
- Developer discussion on original genital proxy and asset metadata: https://github.com/makehumancommunity/mpfb2/issues/462


## Additional candidate reviewed: CharacterCreator (2026-12-05)

Repository: https://github.com/kblood/CharacterCreator

- Its owner documents generated body, hair, clothing, morph-target and animation GLB outputs as CC0-1.0, while the generator source code is GPL-3.0-or-later. The output asset manifest lists 37 source assets, each marked CC0.
- The body build script describes a 13,380-vertex body and a 53-bone game-engine rig. The viewer supports body/face morph targets, skin tinting and hair styles; the clothing catalog includes garments and generated underwear.
- **Not accepted as the production anatomical base:** the reviewed build notes do not establish complete external male and female genital geometry. The body is based on the standard MakeHuman base mesh, whose official FAQ treats genitalia as separately added proxy/topology assets. It therefore does not satisfy SWORD STUDIO's complete-anatomy acceptance gate.
- **Decision:** use as technical research only. Do not copy GPL generator code into the MIT application. A separately licensed CC0 output may be evaluated as a temporary integration candidate only after visual inspection and explicit confirmation that it meets the full anatomy requirement. No asset is bundled by this review.

References:
- https://github.com/kblood/CharacterCreator
- https://github.com/kblood/CharacterCreator/blob/master/LICENSE-NOTES.md
- https://github.com/kblood/CharacterCreator/blob/master/blender/build_base.py
- https://github.com/makehumancommunity/makehuman/blob/master/LICENSE.md

## Additional base-mesh candidates reviewed (2026-12-05)

### Innerscene male and female rigged bases

- Male base mesh: https://www.innerscene.com/tools/library/3d-parts/male-base-mesh-3d-person-rigged-a-pose-380e6d89
- Female base mesh: https://www.innerscene.com/tools/library/3d-parts/female-base-mesh-3d-person-rigged-a-pose-dba97ed5
- Both pages describe a CC0 GLB derived from MakeHuman CC0 assets, with a 163-bone rig and skin weights.
- The public descriptions do not identify genital geometry, morph-target support, or the exact mesh topology. Because they are adapted from the standard MakeHuman base, and the official MakeHuman documentation treats genitalia as a separately added proxy/body part, these files do **not** pass the anatomy gate on documentation alone.
- Decision: research candidates only. Do not import as the production male/female bases until the actual GLBs are visually and structurally inspected and their genital anatomy and topology are confirmed.

### General 53-bone base

- https://www.innerscene.com/tools/library/3d-parts/human-base-mesh-with-editable-53-bone-rig-8e7c8ab1
- The page says the body is a repackaged MakeHuman/MPFB CC0 base with deletion masks removed. It does not establish genitalia, morph targets, or a separate male/female pair.
- Decision: not accepted as the production base.

Evidence:
- MakeHuman recommends a compatible proxy/topology for genitalia to avoid seams: https://makehumancommunity.org/assets/creatingassets/faq/how_can_i_create_extra_bodyparts.html
- Innerscene library terms: https://www.innerscene.com/tools/library/terms


## Additional generator reviewed: 3d-gen-TU (2026-12-05)

Repository: https://github.com/gustavtk/3d-gen-TU

- The project documents a MakeHuman-based CC0 human dataset, 935 morph targets, 219 detail controls, body proxies, 10 hairstyles, 12 outfits, 6 shoes and a 65-bone game rig. Its generator/application code is MIT; character assets are declared CC0 in its asset license record.
- Its README explicitly states that generated bodies are anatomically neutral and contain **no genital geometry**. The asset build script also excludes genital, penis, bulge and testicle targets from the public slider set.
- Its one-time asset setup downloads roughly 420 MB of source data and generates about 85 MB of browser assets. That is too heavy to adopt wholesale for SWORD STUDIO's mobile-data and low-end-phone target without a much smaller selective build.
- **Decision:** not accepted as either final anatomical base or a drop-in application dependency. It is a useful technical reference for morph-target packing, proxy fitting, automatic skin weights, and the CC0 MakeHuman pipeline. Do not copy or bundle its output as a complete anatomical character. Any later reuse must preserve MIT code notices and the separate CC0 asset provenance.
- No 3d-gen-TU files or assets have been added to SWORD STUDIO.

References:
- https://github.com/gustavtk/3d-gen-TU
- https://github.com/gustavtk/3d-gen-TU/blob/main/scripts/build-assets.ts
- https://github.com/gustavtk/3d-gen-TU/blob/main/scripts/ASSETS_LICENSE.txt


## New anatomical donor candidates: We Are Beautiful (2026-12-05)

Two independent genital surface meshes were found on Wikimedia Commons with CC0 1.0 metadata:

- Male: 148876-PSNN-1 surface.stl, standing male, natural arrangement, average body type, 1.35 MB.
- Female: 865997-VSNN-1 surface.stl, standing female, natural arrangement, average body type, 1.69 MB.

The file pages identify the publisher as We Are Beautiful and state CC0 1.0. These are promising donor meshes, not MakeHuman-compatible proxies. Their actual STL geometry has not yet been downloaded or inspected, so topology, scan quality, watertightness, scale, attachment boundaries and rig compatibility remain unknown.

Decision: advance both to the next inspection stage, but do not bundle or integrate them yet. They must be checked for mesh integrity, fitted to the body pelvis, joined without seams, weighted and deformation-tested. Full acceptance criteria are recorded in docs/GENITAL-PROXY-CANDIDATES.md.

Sources:
- https://commons.wikimedia.org/wiki/File:We_Are_Beautiful_%E2%80%93_148876-PSNN-1_%E2%80%93_surface.stl
- https://commons.wikimedia.org/wiki/File:We_Are_Beautiful_%E2%80%93_865997-VSNN-1_%E2%80%93_surface.stl


## Updated project decision (user-approved priority change, 2026-12-05)

Do not let the unresolved genital-proxy search block the broader character system. Preserve and evaluate usable CC0 resources even if the first working body base is anatomically incomplete. The genital donor meshes remain optional follow-up work, not a prerequisite for importing the rest of the body, morph, skin, hair, clothing, footwear and accessory resources.

HumanForge is now promoted from research-only to the **preferred integration candidate for the first working 3D character pipeline**, subject to practical integration checks. Its published asset license record identifies its human assets as CC0 1.0 and its SDK source as MIT. Its current 3D human manifest includes a shared morphable body mesh with male/female shape targets, rig/weights, skin options, eyes, brows, lashes, hair and garment proxies. The base is anatomically neutral, so it is an interim character foundation, not a claim that the final complete male/female anatomy has been solved.

Implementation rule from this point:
1. Preserve and integrate the usable HumanForge 3D resource library in stages, beginning with its shared body, skin/materials, face details and hair.
2. Add its outfit, shoes and headwear resources after confirming loading and fit. Keep SWORD STUDIO's longer-term layered wardrobe design.
3. Do not discard usable CC0 assets just because one optional body component is incomplete.
4. Keep genital donor meshes and topology work as a separate enhancement milestone.
5. Do not claim any HumanForge asset is already integrated until the files are actually hosted and loaded by SWORD STUDIO.

The separate Forge2D cartoon/fashion avatar module is not a substitute for the 3D pipeline and is not being adopted as the main character system.

## Runtime audit correction (2026-12-10)

A direct inspection of the two files currently referenced by `integrated-anatomy.js` found a release-blocking mismatch with the earlier decision above:

- `assets/anatomy/penis2.mxa` embeds license metadata identifying Manuel Bastioni and **AGPL3**. It contains 620 vertices, 604 polygon faces, 30 boundary edges, and 40 marked delete vertices.
- `assets/anatomy/vulva2.mxa` embeds the same **AGPL3** license metadata. It contains 319 vertices, 304 polygon faces, 28 boundary edges, and 27 marked delete vertices.
- Both files declare `base_mesh: hm08`, so their fitting references target the current HumanForge-compatible hm08 vertex layout. This establishes topology-reference compatibility, not a correct stitched surface.
- The runtime removes a body triangle whenever any of its three hm08 vertices is marked, then appends the triangulated donor surface. The donor meshes are not welded to the body's resulting cutout boundary. The observed dark seams and jagged gaps are therefore consistent with an unstitched open-boundary join.
- **Correction:** the earlier statement that no genital asset was bundled was inaccurate. These two AGPL3 files are present in the branch and are actively loaded by the browser app. They must not be represented as MIT assets. Do not ship them in a release until the asset licensing/distribution decision is resolved or they are replaced by approved CC0 geometry.

The We Are Beautiful male and female surface STL candidates remain separate, promising CC0 1.0 sources. Their file pages confirm the CC0 dedication, but the actual STL geometry has not yet passed local integrity, scale, fit, topology-join, or deformation tests. License metadata alone is not production approval.

