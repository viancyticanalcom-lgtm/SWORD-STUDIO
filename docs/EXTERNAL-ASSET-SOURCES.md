# External asset sources for SWORD STUDIO

Research date: 2026-12-06

This register separates usable sources from research candidates. Nothing is considered integrated until SWORD STUDIO has downloaded or hosted the actual file, verified its license and format, loaded it in the browser, and passed visual fit/performance checks.

## Character appearance and modular parts

### MakeHuman Community asset packs

- Catalog: https://static.makehumancommunity.org/assets/assetpacks.html
- System assets inventory: https://download.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html
- License: the catalog explicitly marks the relevant system assets and listed packs as CC0.
- Useful categories: hair, eyebrows, eyelashes, eyes, skin materials, poses, beards, dresses, tops, pants, shoes, skirts, glasses, gloves, hats, helmets, masks, jewelry and accessories.
- Compatibility: MakeHuman/MPFB asset formats and proxy-fitting metadata need conversion or HumanForge-compatible loading. The full system archive is 267 MB, so do not download or bundle it wholesale. Select individual assets and convert them into compressed GLB overlays, with lazy previews.
- Priority: high for more hairstyles, eye/brow/lash choices, skin materials and pose resources.

### Additional MakeHuman Community CC0 expansion

- Hair 01 pack: https://www.makehumancommunity.org/assets/assetpacks/hair01.html
- The published inventory lists 25 named hair assets in the visible catalog, including shaggy, short messy, straight bangs, braids, buns, bob cuts and long styles. The pack is 217 MB as a whole; select individual proxies and textures only.
- System assets inventory: https://download.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html
- It lists CC0 hair such as afro, bob and braid styles, eye colors, 12 eyebrow styles and four eyelash styles. The full archive is 267 MB, so do not pull it wholesale into SWORD STUDIO.
- Pose packs: https://static.makehumancommunity.org/assets/assetpacks/index.html
- Poses 01-05 are listed as CC0. The three newer packs (standing, dramatic/fantasy and fighting) were announced with 59 new poses in total. Useful for the future pose library and animation preview, but the source rig and pose format need conversion/retargeting tests.
- Hair 01 and the system asset pack contain useful additional options, but they are not yet integrated into SWORD STUDIO. The source's CC0 listing is a license lead; still inspect each archive's item headers before conversion.

### CC0 fantasy and sci-fi clothing

- Suits 02: https://www.makehumancommunity.org/assets/assetpacks/suits02.html
  - The catalog lists 20 CC0 themed pieces, including original hero suits, monk robes, a cyborg suit, sci-fi armor, a Viking tunic and pants, and a galactic-warrior uniform.
  - The full pack is about 183 MB. Only selected proxies and textures should be built and hosted; never bundle the full archive.
- Suits 05: https://www.makehumancommunity.org/assets/assetpacks/suits05.html
  - Three CC0 Culturalibre heroine suits, about 1.2 MB total.
- Integration note: these are the strongest next candidates for a more distinctive wardrobe. They are not installed yet. Each piece needs its own fit check on both bodies, plus body-morph and pose checks, before it is exposed in the editor.

### CC0 jewelry and underwear packs

- Jewelry 01: https://www.makehumancommunity.org/assets/assetpacks/jewelry01.html
  - 14 listed items: rings, bracelets, piercings, hoop earrings, pearl earrings/necklace, choker and small decorative pieces
  - The pack is about 10 MB and its listed assets are CC0
- Bodyparts 04: https://www.makehumancommunity.org/assets/assetpacks/bodyparts04.html
  - Seven listed CC0 nail meshes: natural, short, medium, long, toe and decorative options.
  - The pack is about 4 MB; seven selected variants are being added to the compact wardrobe overlay.
- Underwear 01: https://www.makehumancommunity.org/assets/assetpacks/underwear01.html
  - 19 listed items, including panties, pantyhose, stockings, fishnet stockings and arm sleeves.
  - The pack is about 57 MB; its listed assets are CC0 and are primarily female underwear. Two basic pieces (top and panties) are being added as separate removable slots. A compatible male CC0 underwear mesh has not yet been verified.
- Underwear 04: https://www.makehumancommunity.org/assets/assetpacks/underwear04.html
  - Four listed CC0 sock and leg-warmer styles, about 5 MB
- Integration note: the existing 81-item overlay remains the verified baseline while the build workflow adds seven nail variants and two female underwear pieces. The new items will only be counted as integrated after the generated proxies, hosted files and browser checks pass. Jewelry and socks remain future additions.

### Lingerie, tattoos, clothing removal and secondary motion research

- Underwear 01 is CC0 and includes `punkduck_strappy_lace_thong`, pantyhose and stockings. Source: https://www.makehumancommunity.org/assets/assetpacks/underwear01.html
- Underwear 02 is CC-BY and includes `punkduck_babydoll`, lace panties, a bow-front bra, bikini and stockings. Source: https://www.makehumancommunity.org/assets/assetpacks/underwear02.html
- Underwear 03 is CC-BY and includes swimwear, camisoles, a plain bra and one-piece garments. Source: https://www.makehumancommunity.org/assets/assetpacks/underwear03.html
- Underwear 04 is CC0 and includes four sock/leg-warmer assets. Source: https://www.makehumancommunity.org/assets/assetpacks/underwear04.html
- No dedicated independent garter mesh with a verified license and compatible fit has been confirmed yet. A custom modular belt plus thigh straps is a practical fallback.
- Tattoo research: no ready-made CC0 human tattoo set with confirmed UV fit was found in the searched MakeHuman packs. The CC0 Annotated Skin is a UV reference, not a tattoo sheet: https://opengameart.org/content/annotated-skin. Recommended solution is a UV decal layer with zone, scale, rotation, color, opacity, mirror and remove controls; individual tattoo artwork still needs license review.
- Clothing removal and deformation: the MPFB ClothesService documentation describes barycentric fitting to the body mesh, hiding covered body faces via delete groups/masks, and transferring bone weights to clothing. This is the correct target architecture for clean undressing and animated garments: https://github.com/makehumancommunity/mpfb2/blob/master/docs/services/clothesservice.md
- Natural secondary motion: Three.js supports skeletal bone tracks and morph-target tracks through its AnimationMixer: https://threejs.org/manual/pages/animation-system.html. For chest and glute motion, add low-amplitude spring-damped secondary controls to a rig with dedicated chest/glute bones or validated morph targets, driven by pelvis/torso acceleration during a walk cycle. Do not add a fake wobble to an unrigged mesh.
- UI behavior: sliders should update the 3D model while dragging, not only after release. On mobile, the editor should be a bottom drawer so the viewport remains visible above it.

### Anatomical genital proxies (runtime loader connected; verification pending)

- MakeHuman Community's live asset index: https://files.makehumancommunity.org/sites/default/files/assets.json
- The official JSON index identifies **Adult Male Genitalia** by XSuprem3X (asset 735) as **CC0**, with an OBJ mesh and `.proxy` topology file. The Integral branch now has a browser loader that reads both files, validates hm08 references, transfers skin weights from the active HumanForge body, and applies the topology mask. It has not yet passed browser or visual verification.
- The official JSON index identifies **Adult Female Genitalia remapped** by MTKnife (asset 880) as **CC0**, with OBJ and `.proxy` files. The same runtime loader is wired for this asset. Its own description warns of UV stretching and colour-boundary seams, so skin matching and close visual inspection remain mandatory.
- Other older female entries in the same index are marked AGPL, not CC0. Do not bundle those in the CC0 asset pipeline.
- MakeHuman's support team confirmed in October 2026 that the original male XSuprem3X proxy is still reachable through the JSON index, and that proxies can be adapted through the MakeClothes pipeline. For genital deformation, vertices should use the helper-genitals vertex group; alternatively a fitted clothing-style mesh can use a sub-rig, at the cost of a possible seam.
- Recommended SWORD STUDIO design: a separate **Anatomía** section with independent visibility toggles for male/female anatomical components, only exposing the component matching the selected body type. Keep it disabled by default, save the selection in the character project, and allow it to be hidden before clothing is applied.
- Integration gate: the source index confirms CC0 for assets 735 and 880. The loader maps proxy refs to the HumanForge hm08 base and inherits skin weights from the active skeleton. Remaining gates: source-host CORS/availability, UV and material match, morph extremes, leg/hip poses, clothing overlap, and seam/clipping review. Do not call the anatomy visually approved until those checks pass.

### HumanForge

- Repository: https://github.com/abdulrehman043/humanforge
- Asset license: CC0; application/runtime code: MIT, according to the source's published license records.
- Useful features: shared male/female morphable body, rig and skin weights, face/body morphs, skin, eyes, brows, lashes, hair and outfit proxies.
- Integration status: the runtime and manifests are connected in SWORD STUDIO source. A real browser smoke test is being added to verify actual load and wardrobe application. Do not call the garment fit visually approved until that test passes and a human checks screenshots.



### External CC0 wearable accessory kits and garter

- **FreeGameUI Casual Wear collection**: https://3d.freegameui.net/en/models/scene/casual-wear
  - The catalog lists 25 CC0 models, downloadable as FBX package or GLB. Relevant individual kits include an **Accessory Thigh Belt Garter Kit** (listed at 6.3 MB), belt, anklet, armband, armlet, bracelet, choker, eyewear, eyepatch, gloves, goggles, hair ornament, hat, handbag, nail tips, pendant, ring, suspenders, wristwatch and room shoes.
  - The garter entry is a promising independent mesh, but fit, topology, UV, actual GLB availability and license metadata must be checked on the downloaded asset before it is accepted. It is not yet integrated.
- **FreeGameUI Formal Wear collection**: https://3d.freegameui.net/en/models/scene/formal-wear
  - The catalog lists 18 CC0 models, including tiara/crown, monocle, choker, earrings, eyewear, gloves, handbag, hat, nail tips, pendant, tie, suspenders, ring, wristwatch and room shoes.
  - Keep these under wearable accessories/formal accessories, not the clothing-body slots. Verify per-model format and size.
- **Mint jewelry and accessory GLBs**: https://mint.gg/free-3d-models/collection/jewelry-and-accessories
  - Ten individual GLBs published as CC0 1.0, approximately 18.7k–19.8k triangles each. Listed examples include aviator sunglasses, bow tie, leather belt, engagement ring, bracelet, hoop earring and pearl necklace.
  - Suitable for accessory prototypes; check scale, pivot and attachment points. Not integrated yet.

### Additional anime character pack with native GLB

- **Cyber-Fantasy Avatar Pack #1**: https://sdesharches.itch.io/cyber-fantasy-avatar-pack-1
  - The pack page advertises four CC0 humanoid avatars in both VRM and Godot-ready GLB, 15 facial expressions, humanoid skeletons and SpringBones. Individual models range from about 27.6k to 38.2k triangles and 129–162 bones; the full ZIP is listed at 55 MB.
  - Unlike VRM-only libraries, its GLB files are candidates for the current SWORD STUDIO import path without an intermediate VRM conversion. Still test blend-shape retention, skeleton mapping, spring-bone loss, materials, texture memory and mobile frame time. Prefer extracting one character at a time rather than bundling the 55 MB archive.
  - License is stated by the pack publisher as CC0; retain the source and inspect the included license/readme before redistribution.

### Anime and semi-realistic face resources

- **Mint Anime Head Base Mesh**: https://mint.gg/free-3d-models/anime-head-base-mesh
  - Published as a CC0 1.0 GLB, approximately 19,452 triangles and 1.1 MB.
  - It is a bald head-and-neck base with stylized eye sockets and facial features, not a complete rigged character. Treat it as a sculpting/shape reference and test topology, UVs, eye placement, neck seam and facial deformation before considering integration.
- **Broadside anime VRM collection**: https://broadside2037.com/free-3d-anime-characters
  - The publisher advertises 1,754 anime/stylized humanoids in VRM 0.x, a shared humanoid rig, around 10,400 triangles, 17 facial expressions and spring bones for hair/clothes. The page states CC0 for characters specifically marked CC0.
  - This is a source claim, not blanket approval of every item. Verify the individual character's CC0 label and preserve its source record. VRM is not currently accepted by SWORD STUDIO's file picker; conversion to GLB/glTF (for example through a validated VRM-to-glTF pipeline) is required. Expressions and spring-bone behavior must be checked after conversion.
- **Official VRoid CC0 samples**: https://vroid.pixiv.help/hc/en-us/articles/4402614652569-Do-VRoid-Studio-s-sample-models-come-with-conditions-of-use
  - VRoid explicitly lists HairSample_Male, HairSample_Female and β Ver AvatarSample_1–4 as CC0. Other sample models may have different conditions, so do not treat the whole sample library as CC0.
  - These are complete editable models/hair samples, not a modular face-only pack. Their facial expressions can be edited and are retained as VRM expressions on export: https://vroid.pixiv.help/hc/en-us/articles/4408150140825-How-to-use-the-Expression-Editor
- **Anime-realism implementation direction**:
  - Keep the existing human base and provide a separate face-style preset family: Human, Semi-realistic, Anime-realistic. Style controls should adjust eye proportions, eyelid shape, nose bridge/tip, mouth, cheek/jaw silhouette and skin shading without replacing the whole body.
  - Use a face mesh with compatible topology and dedicated morph targets where possible. Eye geometry, iris/pupil layers, eyelids, brows and lashes should remain separate editable components.
  - A complete VRM/GLB character is a reference or optional imported preset, not proof that its head can be detached cleanly. Check skeleton, blend shapes, UVs, material count, texture sizes and neck seam before extracting anything.
  - Current SWORD STUDIO import accepts GLB, glTF and OBJ; VRM is not directly supported. Do not label these resources as integrated until a real model is downloaded, converted if needed, loaded in the browser and tested on both body bases.

## Rigged characters and animation references

### three.ws Character Library

- Documentation: https://github.com/nirholas/three.ws/blob/main/docs/character-library.md
- Library: https://three.ws/character-library
- API: https://three.ws/api/avatars/library
- License: the library documentation describes its published humanoid characters as CC0.
- Format: web-ready GLB with skeleton, skin weights and textures.
- Useful for: sample rigged characters, testing retargeting, comparing skeleton conventions and later reusable motion clips.
- Important limitation: these are ready-made character assets, not an editable human-body generator. Import only individual GLBs whose manifest entry confirms CC0 and whose size/rig passes SWORD STUDIO checks.

### three.ws CC0 motion library

- Documentation: https://github.com/nirholas/three.ws/blob/main/docs/animations.md
- Gallery: https://three.ws/animations
- The current documentation describes a library of more than 200 CC0 motion clips (about 219 at the time of its latest documented count), sourced from Quaternius Universal Animation Library 2 and Mesh2Motion CC0 packs.
- Useful for: idle, walk, run, gestures, dance, poses and later timeline/animation presets.
- Compatibility: the source pipeline retargets clips to its own Avaturn reference rig. SWORD STUDIO uses the HumanForge Mixamo-style skeleton, so clips are promising source material but are **not drop-in compatible until retargeting and joint/axis tests pass**. Keep source and license metadata for every clip.

## Props, equipment and future scene assets

### three.ws CC0 object library

- Documentation: https://github.com/nirholas/three.ws/blob/main/docs/object-library.md
- The published library describes several hundred ready-to-use CC0 GLB props, including furniture, lighting, electronics, containers, tools and decor.
- Each item carries its own source/license metadata. The catalog includes Poly Haven and Kenney CC0 objects plus NVIDIA SimReady CC-BY assets, so check each entry rather than assuming every item is CC0.
- Useful for: later environment/cinematic scene-building and studio props; not a replacement for wearable character assets.

### 3DAssets.dev

- Website: https://3dassets.dev/
- Catalog/docs: https://3dassets.dev/docs
- License and format: site currently describes its catalog as CC0, self-contained GLB, compatible with Three.js, Blender, Godot and Unity. It advertises more than 22,000 assets and CORS-enabled CDN hosting.
- Useful categories for SWORD STUDIO: wearable accessories, props, tools, furniture, environment pieces and scene-building kits. Its Characters & Creatures category may provide supplemental examples, but must not replace the custom human base.
- Mobile rule: select only small, optimized models and load on demand. Avoid importing entire scene packs into the character editor.

## Gaps that still need original work

- Makeup and lipstick: MPFB2 documents an “ink layer” system for eyeshadow, blush and lip colour. These are transparent texture layers composited over the base skin using dedicated UV focus maps (including a face-focused UV layout): https://static.makehumancommunity.org/mpfb/docs/assets/makeup.html. This is the right technical route, but HumanForge's current browser runtime does not expose the MPFB ink-layer loader or focus maps. Do not show lipstick/makeup controls as functional until a compatible UV-layer pipeline and visual tests are in place.
- No trustworthy, clearly licensed CC0 UV tattoo collection was confirmed in this search. Do not import random tattoo PNGs as if they were skin-ready. The right route is an original decal/layer system mapped to the body's UVs, with adjustable opacity, placement, rotation and mirroring.
- The confirmed facial-hair resources are beards and moustaches, not full body-hair maps. Chest, arm, leg, underarm and pubic hair should be separate optional texture/geometry layers; no compatible CC0 pack has been approved yet.
- The MakeHuman CC0 asset catalog explicitly distinguishes CC0 from CC-BY packs. Do not silently mix the latter into a CC0-only bundle.

### Mesh2Motion browser animation library

- Website: https://mesh2motion.org/
- Free, open source and browser-based; the site describes more than 170 animations and support for GLB, glTF, DAE and FBX import/export.
- It provides pre-rigged human animation workflows and says its source models/animations are CC0.
- Useful for: testing the future animation module and studying retarget/export workflows without a paid account.
- Compatibility: HumanForge uses a Mixamo-style skeleton; Mesh2Motion rigs and clips must be retargeted and tested before they can be used directly in SWORD STUDIO.

## Acceptance checklist

1. Record exact source URL, author, item ID, license and license evidence.
2. Prefer CC0. CC-BY is acceptable only when attribution is stored with the asset and displayed in the project credits.
3. Reject assets with unclear provenance, incompatible or conflicting license headers, or redistribution restrictions.
4. Confirm GLB/glTF or build a tested conversion pipeline for MakeHuman proxy assets.
5. Check scale, orientation, topology, normals, UVs, materials, texture sizes and triangle count.
6. For clothing and hair, test fit on both base body types and across body morph extremes and poses.
7. Load only selected files and thumbnails on demand; preserve a low-data mode.
8. Add the asset to the app catalog only after it is hosted and successfully loaded. Mark fit as verified only after visual QA.

## Current exclusions

- No paid libraries, subscriptions, API keys or hosted GPU services.
- No bulk 267 MB MakeHuman archive on the user's phone or as an app dependency.
- No Mixamo character redistribution; three.ws documentation explicitly excludes Mixamo-sourced standalone downloads.
- No unverified tattoo sheets or body-hair textures. Build those as UV-following layers or accept only assets with clear CC0/CC-BY provenance.
- No claims that a source catalog equals assets already installed in SWORD STUDIO.


## External sources beyond MakeHuman

### Quaternius: modular humanoid outfits and base characters

- Modular Character Outfits - Fantasy: https://quaternius.com/packs/modularcharacteroutfitsfantasy.html
  - Official page lists 12 outfits, 62 separate modular parts, three texture variants, humanoid rig, FBX/OBJ/Blend/glTF and CC0.
  - Standard download is 280 MB. Do not bundle the full archive in SWORD STUDIO. Select only the useful pieces and optimize them.
  - Compatibility: the pack targets Quaternius Universal Base Characters. The rig is humanoid, but that does not make its garments automatically fit HumanForge bodies. Retarget bones, remap weights, fit the mesh, check clipping across body morphs and poses, then export compact GLB pieces.
- Universal Base Characters: https://quaternius.com/packs/universalbasecharacters.html
  - Six optimized male/female humanoid bases across three proportions, humanoid rig, 20 hairstyles, FBX/OBJ/Blend/glTF, CC0 and approximately 13k triangles per base.
  - Use as a rig/retarget and hairstyle reference or optional source of convertible pieces. Do not replace the current consolidated male/female base models without explicit visual and anatomy comparison.

### Open museum fashion collection

- MyGen3D Open Collection, fashion: https://mygen3d.com/hs_collection.php?cat=fashion
  - 24 CC0 fashion/accessory models sourced from museum open-access collections and Poly Haven, including two-piece skirts, shirtwaist blouses, one-piece dresses, aprons and hats.
  - These are historical display meshes, not skinned garments ready for a human avatar. Treat them as pattern/shape references or retopology candidates; verify the originating record and rights metadata for each selected item.

### PBR fabric and surface libraries

- ambientCG: https://ambientcg.com/list?type=Material
  - Its official license page states all downloadable assets are CC0: https://docs.ambientcg.com/license/
  - Useful cloth, denim, cotton, satin and leather surface materials. Apply to existing fitted garments rather than adding loose props. Use 1K/2K maps, compressed textures and lazy loading for mobile.
- Poly Haven models and materials: https://polyhaven.com/models and https://polyhaven.com/textures
  - All assets are CC0 according to its official license page: https://polyhaven.com/license
  - Strong source for fabric/leather material maps and accessory props; most models are not fitted garments.

### Sketchfab downloadable models

- Search: https://sketchfab.com/3d-models?features=downloadable&q=clothing
- Downloadable models are available under multiple Creative Commons licenses. Filter each result individually: accept CC0 or compatible CC-BY only; reject NC, ND, and unclear rights. CC-BY must preserve creator name, source link and license information in the app's credits.
- Sketchfab Download API documentation says model downloads require user authentication and downloaded formats include glTF/GLB. This makes it a manual research/source route, not a silent unauthenticated bulk-import source: https://sketchfab.com/developers/download-api
- No Sketchfab model is approved or integrated merely by appearing in search results.

## External asset acceptance checklist

1. Record the original asset page, creator, exact license and required attribution.
2. Confirm downloadable source files and inspect geometry, UVs, textures, scale, axes and skeleton.
3. For clothing, fit to both SWORD STUDIO body bases; transfer/remap weights and test body-shape changes, walking poses and garment removal.
4. For accessories, define stable attachment points and collision/visibility rules.
5. Reduce polygons and texture sizes, compress textures, split optional pieces and lazy-load previews/assets.
6. Only then mark an item as integrated. Catalog entries marked as sources/candidates are not installed assets.

## Anatomía, deformación, tatuajes y piercings

- **Anatomía genital masculina:** proxy Adult Male Genitalia de XSuprem3X, declarado CC0 en el índice comunitario. No integrado todavía. Antes de usarlo: validar malla, UV, escala, transición con el cuerpo, pesos y morph targets de proporción.
- **Anatomía genital femenina:** proxy Adult Female Genitalia remapped de MTKnife, declarado CC0. La ficha advierte posibles costuras de color y estiramiento UV. No integrado todavía; requiere revisión de topología, UV y ajuste.
- **Puntos de deformación:** no crear sliders desconectados. Cada control debe apuntar a morph targets existentes o a huesos auxiliares con pesos validados. Zonas previstas: clavículas, hombros, pecho, abdomen, cintura, caderas, glúteos, muslos y articulaciones.
- **Movimiento secundario:** pecho y glúteos con respuesta amortiguada y de baja amplitud, ligada al movimiento del torso/pelvis. Depende de un rig y pesos adecuados; no aplicar deformación procedural a ciegas.
- **Tatuajes:** sistema de decals UV por zonas con posición, escala, giro, espejo, color, opacidad, capas y borrado. Annotated Skin es una referencia de UV, no una colección de tatuajes.
- **Piercings:** joyería CC0 localizada en MakeHuman Community. Cada pieza necesita anclaje independiente, transformaciones locales y validación de penetración con la piel.

Estos elementos están clasificados en el catálogo de Sword Studio como fuentes/especificaciones pendientes. No deben anunciarse como integrados hasta que los modelos, controles y pruebas estén dentro del editor.

El panel **Escena** de Sword Studio permite cargar fondos GLB remotos cuando el servidor ofrece CORS y también importar archivos GLB/glTF descargados al dispositivo. Los escenarios locales se cargan en una capa independiente del personaje; el proyecto guarda la referencia del escenario remoto, mientras que un archivo local debe volver a seleccionarse tras recargar el navegador.


## Escenarios 3D integrados y guardados en el repositorio

Los seis GLB siguientes ya están descargados en `assets/environments/`, comprobados como archivos GLB 2.0 y clasificados en `assets/environments/ASSET-LICENSES.md`. El panel Escena los carga desde el propio sitio y los guarda en IndexedDB después de la primera carga.

| Categoría | Recurso | Archivo local | Licencia |
|---|---|---|---|
| Dormitorios | Grab3D Bedroom | `assets/environments/bedroom.glb` | CC0 1.0 |
| Baños | Grab3D Bathroom | `assets/environments/bathroom.glb` | CC0 1.0 |
| Salas | Grab3D Living Room | `assets/environments/living-room.glb` | CC0 1.0 |
| Cocinas | Grab3D Kitchen | `assets/environments/kitchen.glb` | CC0 1.0 |
| Dormitorios juveniles | Grab3D Teen Bedroom | `assets/environments/teen-bedroom.glb` | CC0 1.0 |
| Clubes nocturnos | 3DAssets Nightclub and DJ Booth | `assets/environments/nightclub-and-dj-booth.glb` | CC0 1.0 |

Las cinco habitaciones Grab3D usan la variante ligera de 1K texturas y entre 21.419 y 25.698 triángulos cada una. El club nocturno es una escena modular de 56 modelos y 125.192 triángulos. Las licencias y enlaces de origen se conservan junto a los binarios.

## Escenarios 3D y animación

### Escenarios cargables desde el panel Escena
- **Furnished Apartment Room (tevy):** GLB LOD1, 8,116 triángulos, 481 KB, CC0 1.0. Sala amueblada abierta al frente, escala real, cortinas y persianas móviles. URL: `https://tevy.dev/models/apartment-room/v2/lod1.glb`. LOD2 (3,248 tris / 168 KB) para móviles modestos.
- **Nightclub and DJ Booth (3DAssets.dev):** escena starter GLB con pista, cabina DJ, paneles LED, barras, altavoces, iluminación y booths; 125,192 triángulos, 4.9 MB para el pack completo, CC0 1.0. URL de escena: `https://cdn.3dassets.dev/assets/34142/v1/model.glb`. Es una escena pesada; usar como opción de calidad alta y ofrecer reducción de carga más adelante.
- **Bedroom / Bathroom / Living Room (Grab3D Cozy Isometric Rooms Kit):** GLB ligeros CC0, con versiones low-res: dormitorio 24,449 tris, baño 21,419 tris, sala 23,815 tris. URLs directas: `https://grab3d.com/dl/bedroom/bedroom-light.glb`, `https://grab3d.com/dl/bathroom/bathroom-light.glb`, `https://grab3d.com/dl/living-room/living-room-light.glb`. Las versiones full usan 2K PBR y rondan 42–47k tris. Fuentes: `https://grab3d.com/models/furniture/bedroom/`, `https://grab3d.com/models/furniture/bathroom/`, `https://grab3d.com/models/furniture/living-room/`.
- **Cozy Home Interiors:** kit modular CC0 de 129 piezas, 70,908 tris en el pack. Su starter scene es una prueba de conexiones de paredes, no un dormitorio terminado. URL: `https://cdn.3dassets.dev/assets/17236/v1/model.glb`. No describirla como habitación completa.

### Catálogo externo de habitaciones
- **Vinish.Dev Isometric Rooms:** 12 GLB/glTF bajo CC BY 4.0, 2,359–11,487 tris y 136–836 KB. Incluye dormitorio, baño, sala, cocina, gamer room, cafetería, biblioteca, playroom, estudio musical, estudio de arte y lavandería. Requiere atribución al autor. Catálogo: `https://vinish.dev/free-3d-models/isometric-rooms`.
- **3DAssets.dev Cozy Home Interiors:** kit modular CC0 con paredes, sala, cocina, dormitorio y baño; piezas individuales y CDN en su manifiesto: `https://3dassets.dev/api/v1/packs/cozy-home-interiors`.
- **Nightclub and DJ Booth:** kit CC0 de 56 modelos y escena ensamblada; ficha: `https://3dassets.dev/packs/nightclub-and-dj-booth`.

### Animación de referencia
- **Four-bar club phrase - Dancing 3D Person:** GLB de 19.7 MB, CC0, personaje humanoide con rig de 53 huesos y un clip de baile en bucle de 8 segundos. Fuente: `https://www.innerscene.com/tools/library/3d-parts/four-bar-club-phrase-dancing-3d-person-animated-86561105`. Es un personaje completo de referencia para probar importación de clips y compatibilidad de nombres; no afirmar que su clip se retargetea al avatar HumanForge hasta validar esa operación.
- El módulo Rigging expone huesos detectados, visualización de esqueleto y pose manual por rotación. El módulo Animación reproduce clips glTF incluidos en modelos importados y ciclos procedurales básicos solo cuando encuentra nombres de huesos compatibles. No es un sustituto de un rig autoral con pesos revisados ni de retargeting entre esqueletos distintos.
