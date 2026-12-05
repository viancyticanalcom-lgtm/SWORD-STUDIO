# SWORD STUDIO — Appearance Asset Plan

Research date: 2026-12-05

## Goal

Expand the character creator beyond a small starter set. Appearance options must be selectable, optional, compatible with the shared male/female character bases, and lightweight enough for the browser/mobile target.

## Verified source library

Primary catalog: https://static.makehumancommunity.org/assets/assetpacks.html

The MakeHuman Community catalog provides checked asset packs. The packs are not automatically production-ready for SWORD STUDIO: they need conversion/import validation, material review, attachment fitting, and mobile performance checks.

### Hair and face

- MakeHuman system assets (CC0): includes multiple hair assets such as afro, bob, braid, long, ponytail and short styles, plus eyebrows and eye assets.
- Hair 01 (CC0): mostly low-poly/stylized styles.
- Hair 02 (CC-BY): mostly high-poly hair.
- Hair 03 (CC-BY): hair adaptations and miscellaneous styles.
- Bodyparts 05 (CC0): beard and moustache set.
- Bodyparts 06 (CC-BY): additional beards and moustaches.
- Eyebrows 01 and Eyelashes 01 (CC0): high-resolution facial details.

### Wardrobe and accessories

CC0 packs include dresses, pants, shirts/tops, shoes/boots, skirts, formal suits, sci-fi/fantasy suits, female underwear, socks, gloves, glasses, hats/caps, helmets, masks, jewelry, nails and equipment.

CC-BY packs expand this with more dresses, pants, shirts, shoes, boots, skirts, swimwear/underwear, glasses, hats, helmets, masks, jewelry, equipment and additional suits. Each CC-BY asset must retain author/license attribution in the app's asset manifest.

### Skin and materials

- Skins 01: natural female skin materials (CC0).
- Skins 02: natural male skin materials (CC0).
- Skins 03: non-natural skin materials (CC0).
- System clothes and hair material packs: CC0.
- System eye material packs 03: CC-BY.

## Important compatibility rule

The MakeHuman asset pack FAQ says checked assets receive a basic inspection, but fit depends on the character body they were originally made for. Clothes may expose underlying skin or need manual correction on bodies with different proportions. Therefore SWORD STUDIO must not simply display every downloaded garment as compatible.

Every garment/hair/accessory candidate must pass:
1. License and provenance check.
2. Format conversion and successful load in the browser renderer.
3. Correct scale, orientation, attachment point and transform.
4. Fit checks on both base bodies and multiple body proportions.
5. Clipping/intersection and visible-skin checks in neutral and extreme poses.
6. Material/texture review and mobile performance budget.
7. Attribution metadata where CC-BY applies.

## Optional grooming controls

### Men's facial hair

Support independently selectable beard and moustache assets, with separate options for beard shape, moustache shape, density/length and color where the asset permits. The CC0 Bodyparts 05 pack is the first candidate library; CC-BY Bodyparts 06 is an optional expansion with attribution.

### Body hair for both body types

Provide an explicit ON/OFF control, initially OFF, for body-hair styling. It should support selectable coverage zones and density/length/color presets, rather than being permanently baked into the skin:
- chest and abdomen
- arms
- legs
- underarms
- pubic region

The same system should be available on both base body types. Coverage and style options can vary by selected preset, but the user must be able to remove it completely.

No clean, verified CC0 body-hair/pubic-hair asset pack has been confirmed in this research. Do not bundle random textures or mislabeled third-party assets. Build this as a dedicated low-cost hair-card/texture layer on the approved character topology, then validate visual quality and license any external source separately.

## Tattoos

No high-quality, clearly licensed tattoo decal collection suitable for bundling was verified in this search. Do not use unlicensed tattoo sheets or low-resolution stock textures.

Planned implementation: a tattoo/decal layer that can place, rotate, scale, recolor and remove designs on UV-mapped body regions. Start with original SWORD STUDIO designs and add imported user-provided decals later. Support mirrored placement, opacity, blend mode and per-design visibility. Tattoos must follow the body's UVs and deform with the mesh; they must not float as flat planes above the skin.

## Texture quality

Use physically based skin materials with separate albedo, normal and roughness maps where available. Avoid stretching a single low-resolution image across the body. Tattoos and body hair must be separate optional layers so skin tone/material changes do not erase them.


## Additional candidate: HumanForge

Repository: https://github.com/abdulrehman043/humanforge
Published package: https://www.jsdelivr.com/package/npm/humanforge

The inspected repository documents a browser-ready MakeHuman/MPFB2 3D human system with:
- 19 hairstyles, 28 outfits and 6 shoe styles in its 3D editor.
- 20 skin textures, 9 eye colors, 12 eyebrow styles and 4 eyelash styles.
- 11 macro and 57 detail morph controls, ARKit expression blendshapes and a Mixamo rig.
- CC0 human assets (base, targets, rig, weights, skins, hair and clothes); MIT application code.
- On-demand asset loading and 512 px / 1k / 2k texture tiers.

The inspected source confirms that its base is the MakeHuman/MPFB2 body mesh with gender morph targets. Its README, runtime and slider files do not document complete external male/female genital geometry or a genital proxy. Therefore it is a strong candidate for the shared character runtime, wardrobe, hair, skin and rig pipeline, but **it does not pass SWORD STUDIO's complete-anatomy acceptance gate yet**. Do not replace our final male/female bases with it until genital geometry, topology and deformation are visually verified and solved.

The repository also documents that its 3D wardrobe currently uses one outfit slot, rather than independent tops, bottoms and layered garments. SWORD STUDIO should retain its more ambitious modular wardrobe design rather than inherit this limitation.

### Integration approach

1. Evaluate HumanForge's MIT runtime and CC0 asset package as a reusable technical foundation; preserve its license notices and per-item provenance.
2. Keep SWORD STUDIO's own UI, project format and modular wardrobe architecture.
3. Inspect the actual base mesh and proxy topology before approving it for either production body.
4. Test hair, clothing, shoes, rig and morphs at low, medium and high quality levels.
5. Keep body hair and tattoos as separate optional UV-following layers, not baked into the skin texture.
6. Only publish resources in our in-app catalog as integrated after the actual files are hosted and loaded successfully.

HumanForge is an external candidate, not a dependency or asset currently bundled into SWORD STUDIO.



## Additional candidate reviewed: 3d-gen-TU

Repository: https://github.com/gustavtk/3d-gen-TU

The project documents 935 morph targets, 219 detail controls, 10 hairstyles, 12 outfits, 6 shoes and a 65-bone game rig, with CC0 MakeHuman-derived character assets and MIT application code. Its proxy-fitting and morph-target packing approach is technically relevant to SWORD STUDIO.

However, its README explicitly says its generated bodies are anatomically neutral and have no genital geometry. Its build script also skips genital/penis/bulge/testicle targets. Its full asset setup downloads about 420 MB and produces about 85 MB of browser assets, which is not suitable for wholesale delivery to our mobile-data target.

**Decision:** research reference only. Do not bundle its body as a final base or add its generator as a dependency. The useful ideas are selective morph-target packing, fitted proxy garments, and automated skin-weight transfer. SWORD STUDIO still needs its own approved complete male/female anatomy solution. No 3d-gen-TU files or assets are currently integrated.



## New anatomical donor source: We Are Beautiful

A male and female CC0 1.0 genital surface-mesh candidate pair has been identified on Wikimedia Commons. They are independent donor meshes, not fitted body proxies, and have not yet passed geometry or runtime inspection. Do not list them as available in the app's appearance catalog or claim that genital anatomy is integrated.

- Male: https://commons.wikimedia.org/wiki/File:We_Are_Beautiful_%E2%80%93_148876-PSNN-1_%E2%80%93_surface.stl
- Female: https://commons.wikimedia.org/wiki/File:We_Are_Beautiful_%E2%80%93_865997-VSNN-1_%E2%80%93_surface.stl

Their next stage is mesh validation, topology-aware fitting to the pelvis, skin-weight transfer, pose deformation tests and low-poly GLB export. See docs/GENITAL-PROXY-CANDIDATES.md for the full acceptance checklist.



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


## Current status

This document is a research and acceptance plan, not a claim that these assets have already been downloaded, converted, integrated or visually tested. The existing runtime morph editor still only edits morph targets present in an imported model. Wardrobe fitting, grooming, body hair, tattoo decals and the complete final male/female bases remain unimplemented.

## Sources

- MakeHuman asset pack catalog: https://static.makehumancommunity.org/assets/assetpacks.html
- Asset pack FAQ and compatibility/quality caveats: https://static.makehumancommunity.org/assets/assetpacks/faq.html
- MakeHuman system asset inventory: https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html
- CC0 beard/moustache pack: https://www.makehumancommunity.org/assets/assetpacks/bodyparts05.html
- CC0 annotated UV skin reference (not a tattoo pack): https://opengameart.org/content/annotated-skin
