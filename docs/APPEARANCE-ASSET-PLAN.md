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

## Current status

This document is a research and acceptance plan, not a claim that these assets have already been downloaded, converted, integrated or visually tested. The existing runtime morph editor still only edits morph targets present in an imported model. Wardrobe fitting, grooming, body hair, tattoo decals and the complete final male/female bases remain unimplemented.

## Sources

- MakeHuman asset pack catalog: https://static.makehumancommunity.org/assets/assetpacks.html
- Asset pack FAQ and compatibility/quality caveats: https://static.makehumancommunity.org/assets/assetpacks/faq.html
- MakeHuman system asset inventory: https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html
- CC0 beard/moustache pack: https://www.makehumancommunity.org/assets/assetpacks/bodyparts05.html
- CC0 annotated UV skin reference (not a tattoo pack): https://opengameart.org/content/annotated-skin
