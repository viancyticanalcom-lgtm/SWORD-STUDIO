# Semihuman source asset research

This directory is a source archive, not a runtime asset folder. Nothing here is copied into the Android bundle automatically.

## Acquisition set

The acquisition workflow downloads the following official MakeHuman Community asset packs from the file host named by the community website configuration:

| Pack | License | Intended material |
|---|---|---|
| `ears01_cc0.zip` | CC0 | Ear shape targets and details |
| `bodyparts01_cc0.zip` | CC0 | Faun, minotaur, quetzalcoatl and houndoom horn meshes |
| `bodyparts03_cc-by.zip` | CC-BY | Tails and wings, including feline/fluffy/devil tails and several wing styles |
| `animal01_cc0.zip` | CC0 | Faun face and cat-girl ear shape targets |
| `animal02_cc-by.zip` | CC-BY | Rabbit, canine and feline ear shape targets; animal muzzle details |
| `animal03_cc-by.zip` | CC-BY | Feline, wolf, fox, rabbit and other head shape targets |
| `animal04_cc-by.zip` | CC-BY | Animal full-body shape targets |

Original pack descriptions and per-asset authors/licenses:
- https://static.makehumancommunity.org/assets/assetpacks/ears01.html
- https://static.makehumancommunity.org/assets/assetpacks/bodyparts01.html
- https://static.makehumancommunity.org/assets/assetpacks/bodyparts03.html
- https://static.makehumancommunity.org/assets/assetpacks/animal01.html
- https://static.makehumancommunity.org/assets/assetpacks/animal02.html
- https://static.makehumancommunity.org/assets/assetpacks/animal03.html
- https://static.makehumancommunity.org/assets/assetpacks/animal04.html

## Compatibility warning

These are MakeHuman/MPFB source assets. The ear and animal packs contain topology-dependent morph targets for the MakeHuman base mesh. They are **not directly compatible** with SWORD STUDIO's current HumanForge body (14,517 vertices), and must not be wired into its morph controls as-is.

The horn, tail and wing packs contain MakeHuman clothing/body-part assets. They are promising sources for conversion into separate GLB accessories, but their placement, scale, materials, pivots and attachment points must be checked against the HumanForge skeleton before they can be enabled in the character creator.

The target direction remains a human-based semi-human system: keep the human skeleton/body as the foundation and add compatible ears, tails, horns, wings, claws, scales and localized fur. Do not replace the base with animal-shaped biped bodies.

## Attribution

- CC0 assets may be used and modified without attribution, though retaining the original authors and source URLs is good practice.
- CC-BY assets require attribution to their original creators and a link to the applicable license. Preserve the pack's own credits and include author-level credits in any redistributed converted assets.

The acquisition workflow also writes `inventory.json` and `SHA256SUMS.txt` beside the archives to record the downloaded files and their contents.
