# SWORD STUDIO

SWORD STUDIO is a browser-based modular 3D character creation and animation workspace.

## Current implementation

- Responsive graphite interface with a real-time Three.js viewport, orbit/pan/zoom, lighting, grid and camera presets.
- Local import of GLB and OBJ, plus glTF with companion .bin and texture files selected together.
- GLB export of the loaded scene model.
- External animation import from FBX, animated GLB and BVH motion-capture files; clips are retargeted by compatible bone names when the target rig supports them. ZIP import currently extracts GLB animation files.
- HumanForge character runtime connected in source: shared MakeHuman-derived body, male/female morph controls, rig/skin weights and fitting-aware proxy system.
- Dedicated character editor controls for body, face, skin, eyes, brows, lashes, hair, outfits, footwear, removable underwear layers and nails.
- Five CC0 beard/moustache proxy meshes, textures and previews hosted as an optional facial-hair overlay.
- **81 CC0 modular wardrobe items committed to the repository:** 23 shoes/boots, 13 dresses, 10 tops, 10 glasses, 9 gloves, 6 hats, 6 skirts and 4 pants.
- Wardrobe overlays load selected mesh/texture resources on demand; thumbnails use lazy loading. Full overlay is approximately 26.9 MB, not fetched as one bundle.
- Wardrobe slot rules now normalize the actual HumanForge clothing list as well as overlays: a modular top or bottom removes a conflicting full outfit, pants and skirts replace one another, dresses replace upper/lower pieces, and shoes/accessories remain independent. Clearing a slot only clears that slot.
- Hair colour pass: hair colour textures are neutralized to grayscale before the selected tint is applied, preventing the source texture hue from leaving mismatched coloured sections.
- New-character initialization: the HumanForge casual outfit and shoes are no longer silently restored when the clothing list is empty. The model starts with only explicitly selected layers; removable female underwear is added when its proxy assets are available.
- Nail polish controls: a separate saved polish colour is applied to selected nail meshes.
- Anatomical editor controls: saved local XYZ position offsets and XYZ rotation in degrees, in addition to the existing size controls. The transform is applied relative to the rigged pelvis anchor.
- **SmartFit garment fitting:** analyzes all equipped clothing meshes, corrects penetrations and gives close elastic fabrics a stronger pull toward the body silhouette. Covered anatomy can contribute as a hidden fitting surface. This remains a geometric fitting pass, not a physical cloth solver or true compression simulation.
- Touch-first custom rigging: place proposed deformation points directly on the model, approve each point before weights are changed, drag approved points, and delete custom points while returning their influence to the parent bone. Imported skeleton bones remain protected.
- Tattoo layers support imported transparent PNG/WebP artwork, body zones, skinning, morph targets and layer protection. The provisional built-in SVG tattoo designs have been removed; only externally licensed or original high-quality art will be added.
- Runtime morph-target editor for imported models that already contain morph targets.
- Browser-local project save and portable .sword.json manifests. Model geometry remains a separate file and must be re-imported after opening a manifest.
- Mobile-oriented render defaults and selective asset loading for limited data and memory.
- GitHub Actions source validation plus a Playwright/Chromium browser smoke test. It loads the HumanForge body, checks mesh count, switches male/female body types, filters gender-specific clothing, applies and clears a top, and checks the 390px mobile layout and inspector drawer. Desktop and mobile screenshots are uploaded as short-lived CI evidence.

## Verification status

The existing 81 wardrobe assets and five facial-hair assets are committed, with static checks for licenses, unique IDs and referenced files. The build workflow is now preparing seven CC0 nail meshes and two CC0 female underwear pieces from MakeHuman Community; these nine additions will only be counted as integrated after their generated proxies, hosted files and browser tests pass. JavaScript syntax and UI selector checks are handled by the validation workflow. Anatomy XYZ controls are covered by the browser smoke test. SmartFit is an initial collision-correction prototype, not yet a full cloth simulator: large openings, missing garment panels, pattern reconstruction and body-shape-driven remeshing remain future stages and require visual validation on each asset.

A previous Chromium smoke test confirmed HumanForge loading, gender switching, wardrobe filtering and the 390px mobile layout. The current browser suite is being extended to cover touch-point approval/deletion, transparent tattoo import and the revised SmartFit path; those newer checks must pass before the current revision is considered runtime-verified.

The HumanForge morphable body remains the shared base, with an anatomical-proxy loader now wired for both body types. It fetches the MakeHuman Community CC0 Adult Male Genitalia proxy (asset 735, XSuprem3X) and Adult Female Genitalia remapped proxy (asset 880, MTKnife), maps their barycentric references to the hm08 body, transfers skin weights from the active rig, and masks the underlying body surface only while the anatomical proxy is visible. Lower-body clothing hides the anatomical layer without cutting a hole in the body. The source files are fetched from the community asset host at runtime, so CORS/availability, UV seams, morph extremes, and animation deformation still require the consolidated browser and visual verification. This loader is an integration attempt, not a verified release claim. Sixteen additional CC0 hairstyles from MakeHuman Hair 01 are being prepared as a selective overlay; they are not counted as integrated until the asset build and browser test pass. The selected Underwear 01 pieces are female-only; a compatible male CC0 underwear mesh is still being sourced, so the male default must not be described as dressed in underwear yet. Makeup and lipstick need a compatible UV ink-layer pipeline; MPFB2 documents the source approach, but it is not yet wired into this browser runtime. Jewelry01, socks, body hair, a high-quality built-in tattoo library, full cloth simulation, undo/redo and final visual quality checks remain future work. Custom deformation rigging and procedural animation controls are partial implementations, not a complete DCC rigging suite. The morph editor only changes morph targets already present in imported models.

## Free asset sources

See [docs/EXTERNAL-ASSET-SOURCES.md](docs/EXTERNAL-ASSET-SOURCES.md) for newly researched CC0 sources, including MakeHuman Community asset packs, three.ws rigged characters and 3DAssets.dev GLB models. Sources listed there are candidates unless explicitly marked as integrated. Each asset must pass license, format, fit and performance checks before appearing as available in the editor.

## Run

Serve the repository root as a static website, or enable GitHub Pages. For the first publication, open repository Settings → Pages, set **Build and deployment → Source** to **GitHub Actions**, and save. This one-time setting must be enabled by a repository owner; the deployment workflow deliberately does not try to create or enable the Pages site because the connected GitHub App does not have that permission. After saving, open Actions → Deploy SWORD STUDIO to GitHub Pages and run the workflow, or push a new commit to `main`.

A modern browser with WebGL and ES module support is required. Three.js and HumanForge runtime modules are loaded from CDNs; character and selected proxy assets are fetched on demand, so an internet connection is required.

## Formats

Import: GLB, glTF, OBJ. Export: GLB. FBX import and full professional rigging/animation workflows are not implemented yet; the app has partial custom deformation-point editing and procedural animation controls.

## License

Application source: MIT. Third-party assets retain their original license and attribution metadata. HumanForge source code is MIT and its published human assets are CC0. SWORD STUDIO's hosted wardrobe and facial-hair overlays are CC0.


## Development update — 7 December 2026

- New rig points are created only after an explicit approval step. Touch placement itself displays a temporary marker and does not modify skin weights.
- Custom deformation points can be deleted; their weights are redirected to the parent bone. Original imported bones cannot be deleted.
- Retired the low-quality placeholder tattoo catalog and purge its design-only entries when a character configuration is normalized. Imported PNG transparency is preserved instead of rasterizing the file into a white-backed preview.
- SmartFit now uses a separate elastic-contour pass for tight/stretch garments and includes covered anatomy geometry as a hidden fitting surface, so clothing can follow the underlying silhouette without rendering the anatomy through the fabric.
- Important limitation: this does not yet simulate fabric pressure, breast/glute compression, folds, seams or large pattern gaps. Those require a more advanced garment deformation/cloth solver and visual validation on the actual wardrobe assets.


## Tattoo library

The built-in flash library currently includes original transparent SVG vector designs in blackwork and color: ornamental rose, moth, twin koi, and dagger with rose. These are embedded as SVG data textures, require no external image download, and are marked CC0-1.0. The editor also accepts transparent PNG/WebP imports. External research references include Smithsonian American Art Museum CC0 tattoo flash (https://www.si.edu/object/saam_1998.84.50B) and WolfgangBai's 40 CC0 SVG tattoo stencils (https://wolfgangbai.itch.io/free-tattoo-stencils-svg); those source packs are references, not bundled copies.


## SWORD STUDIO INTEGRAL — development branch

The `sword-studio-integral` branch preserves the existing character-creation runtime while beginning the transition to the wider studio:

- The installed PWA requests landscape orientation; narrow portrait screens display a rotate-device prompt. Desktop remains responsive.
- The application title and workspace identity are updated to SWORD STUDIO INTEGRAL.
- The **Mundos** workspace reuses the existing environment library and local GLB/glTF import path. Loaded environments can be translated on X/Y/Z, rotated around Y, uniformly scaled, reset, and have those transforms saved with the local project.
- SmartFit now associates a wardrobe item with every matching mesh, so split garments (panels, lining and trim) are not reduced to a single fitted mesh. Per-garment diagnostics aggregate the affected mesh count and vertex corrections.

This branch is a work in progress. These changes have not yet passed the consolidated browser/runtime verification phase; do not treat the branch as a release build. The original `main` branch remains unchanged.


### Perfiles de renderizado

El visor incluye tres perfiles seleccionables y persistentes en el navegador:

- **Ligero:** limita la densidad de píxeles del render a 0.85 para priorizar fluidez en móviles modestos.
- **Equilibrado:** límite 1.15, perfil inicial recomendado para Android de gama baja/media.
- **Alto:** límite 1.5 para equipos con más margen gráfico.

El perfil limita el pixel ratio efectivo sin cambiar la geometría ni degradar los recursos del proyecto. El ajuste se conserva localmente en el dispositivo. Estos perfiles son controles de resolución de render, no una promesa de FPS; el rendimiento real todavía debe medirse en dispositivos físicos.


### World Studio: primera capa de construcción

El panel Mundos conserva la biblioteca de escenarios GLB y añade una capa de prototipado persistente:
- Colocación de edificios de prueba, muros, plataformas, árboles y luces.
- Selección de objetos directamente desde el visor mediante toque/clic.
- Ajuste de posición XYZ, rotación Y y escala uniforme.
- Eliminación individual o limpieza de los objetos de prototipo.
- Guardado de la lista y transformaciones en el proyecto local.

Estos elementos son herramientas de blockout para distribuir espacios y probar composición. No sustituyen todavía una biblioteca de edificios modulares de calidad final, herramientas de terreno, carreteras, vegetación avanzada ni un editor de ciudades completo.

### Selección y restauración de objetos del mundo

- El objeto seleccionado ahora recibe un contorno de ayuda verde en el visor, que se actualiza al modificar sus transformaciones.
- Al restaurar un proyecto, los objetos guardados se reconstruyen sin guardar el proyecto repetidamente durante cada objeto; se realiza un único guardado al finalizar.
- Los registros desconocidos o incompletos se omiten de forma segura en lugar de intentar crear tipos de objeto no soportados.
- Esta mejora de flujo no equivale todavía a una prueba visual en navegador o Android; permanece pendiente para la verificación consolidada.

### Custom HUD y Game Logic Studio

La rama integral incorpora dos espacios nuevos de trabajo, con configuración guardada en el proyecto local:

- **Custom HUD:** vista previa superpuesta al visor; cuatro acciones iniciales (Interactuar, Hablar, Inventario y Misiones); activar/desactivar cada botón; editar sus iconos y etiquetas; elegir cuatro estilos visuales (acero táctico, místico luminoso, minimalista y neón urbano); cambiar ubicación y escala.
- **Game Logic Studio:** construcción de reglas con tres piezas legibles: CUANDO, SI y ENTONCES. Incluye recetas para hablar con personajes, abrir puertas con llave, recoger objetos e iniciar misiones. Las piezas se pueden modificar y eliminar.
- **Asistente local de lógica:** permite describir brevemente una intención y propone una receta según palabras clave, sin conexión ni API. Es una ayuda heurística inicial, no un modelo de IA generativa.
- **Estado de integración:** el HUD es una vista previa de diseño y las reglas se guardan como recetas de proyecto. La conexión de esos botones y reglas al runtime de juego en tercera persona todavía está pendiente. No se ha realizado la verificación consolidada ni se ha generado un APK.


## Scene Studio: cámara, iluminación y atmósfera

La rama integral añade un panel Scene Studio separado del constructor de mundos. Permite elegir encuadres de tercera persona, cinematográfico, primer plano y gran angular; ajustar el campo de visión; controlar exposición, luz ambiental, luz principal y relleno; cambiar el fondo y activar niebla con color y densidad configurables. La cámara y los ajustes visuales se guardan dentro del proyecto local. Son controles de composición del visor, no un sistema de cámaras cinemáticas con keyframes ni un ciclo meteorológico. Esta capa aún no se ha probado en navegador ni en Android.


## Locomoción y salto: criterios de movimiento natural

La previsualización procedural de animación se ha refinado para evitar la marcha rígida: zancada más contenida, alternancia de piernas y brazos, flexión de rodilla durante el balanceo, articulación de tobillos, contrapeso de pelvis y torso, y oscilación vertical moderada. El salto de previsualización usa una secuencia de anticipación, ascenso, vuelo, descenso y recuperación; desplaza temporalmente la raíz del personaje con una altura limitada en función de su escala y restaura la posición al detener la animación. Esto es una mejora del ciclo de animación de muestra, no todavía la física del personaje jugable. El futuro controlador de tercera persona deberá usar velocidad vertical, gravedad, detección de suelo, impulso de salto limitado y tolerancia de aterrizaje, sin impulsos repetidos en el aire ni saltos de altura desproporcionada. No se ha probado visualmente con rigs distintos.


## Third-person Play Test: primer controlador de movimiento

Se añade una pestaña **Prueba** para controlar el personaje cargado desde una cámara de seguimiento en tercera persona. Incluye entrada de teclado (WASD/flechas), controles táctiles direccionales, botón táctil de carrera, salto con espacio/botón táctil, carrera al mantener Shift y animación procedural sincronizada entre idle, walk, run, airborne y landing. El controlador usa aceleración gravitatoria, impulso vertical calculado para una altura de salto acotada según la escala del personaje y detección de aterrizaje contra el plano de suelo del visor. El salto es por pulsación: mantener el botón no genera rebotes automáticos. La cámara sigue al personaje con suavizado y se restaura al salir de la prueba.

**Límites de esta primera capa:** ya hay colisión básica con edificios, muros y troncos, además de plataformas caminables. Aún faltan escalones reales, pendientes, plataformas móviles, navegación, combate e interacción real con el HUD. El suelo base es el plano horizontal del visor. La orientación inicial del modelo puede variar según el rig y deberá validarse con distintos GLB/FBX. No se ha ejecutado build, test automatizado ni prueba visual en Android/PC; el controlador está integrado en la rama de desarrollo y pendiente de verificación final.


### World collision and walkable platforms

The first collision pass now connects the third-person controller to the objects created in World Studio:

- Buildings and walls use world-space bounding boxes expanded by the character's horizontal clearance. Movement resolves on the X and Z axes independently, allowing the character to slide along a wall instead of sticking to corners.
- Tree collision uses a narrower trunk radius instead of treating the entire foliage canopy as a solid block.
- Collision checks account for the character's vertical span, so an obstacle does not block movement when the character is already above it.
- Platform objects provide walkable top surfaces. The controller can land on them, remain supported while inside their footprint, and begin falling after walking off an edge. Small height differences can be stepped onto; larger vertical changes remain blocked by the current movement model.
- Decorative lights do not block movement.

This is an initial lightweight collision layer, not a full physics engine. Rotated objects are approximated with axis-aligned world bounds; there is no slope solver, stair mesh navigation, moving platform support, character-to-character collision or robust capsule sweep yet. Visual and runtime testing with multiple character scales and world layouts remains pending.


## World Studio: primeras herramientas de trazado urbano

El constructor de mundos amplía su paleta con cuatro superficies editables y guardables:

- **Terreno base:** losa amplia para delimitar una zona de trabajo.
- **Calle urbana:** calzada con marcas centrales sencillas.
- **Acera:** superficie elevada para recorridos peatonales.
- **Plaza peatonal:** pavimento modular para espacios públicos.

Las cuatro superficies se registran como elementos caminables para el controlador de tercera persona. Se pueden seleccionar, mover, girar, escalar, eliminar y restaurar desde el proyecto. Son piezas de composición inicial, no un generador procedural de ciudades ni un sistema de terreno con elevación, curvas o materiales por capas. La integración sigue pendiente de pruebas visuales y de recorrido.


## Materiales visuales de World Studio

Las piezas urbanas usan materiales PBR de generación procedural local, sin descargar imágenes ni depender de servicios externos. La biblioteca reutiliza texturas en caché para limitar duplicados:

- **Asfalto:** variación granulada y acabado mate para calzadas.
- **Hormigón y piedra:** manchas sutiles y juntas para aceras, muros y plazas.
- **Ladrillo:** patrón modular para fachadas.
- **Cristal:** material físico translúcido con brillo y transmisión moderada para ventanas.
- **Vegetación:** variación de tonos y detalle superficial para terreno, copas y follaje.
- **Corteza:** vetas verticales para troncos.

Los mapas se generan en memoria a partir de canvas, con resolución moderada y anisotropía limitada. Esto aporta una primera identidad visual sin añadir paquetes pesados al repositorio. Son materiales base: todavía falta ampliar la biblioteca con variantes de fachadas (estuco, hormigón visto, metal, madera), cristales tintados, señalización, decals, mapas normales/roughness dedicados y pruebas de rendimiento en Android.


### Variantes de materiales desde el inspector

Al seleccionar terreno, calles, aceras, plazas, edificios, muros o plataformas, el inspector permite cambiar el acabado entre asfalto, hormigón, piedra, ladrillo, estuco, metal, madera y vegetación. La elección se guarda por objeto y se restaura al abrir el proyecto. Las marcas viales y los cristales quedan protegidos del cambio general de superficie. Los materiales se generan y comparten en memoria; no requieren descargar texturas externas.


### Fachadas urbanas y gestión segura de materiales

El bloque de edificio moderno ahora incluye escaparate acristalado, puerta de acceso, marcos y divisiones de ventanas, balcones compactos con barandillas, marquesina y remates de cubierta. Los detalles arquitectónicos mantienen sus acabados al cambiar el material principal de la fachada desde el inspector.

Los materiales procedurales y el cristal compartidos llevan una marca interna para que la eliminación de un objeto no libere accidentalmente materiales que siguen utilizando otros objetos de la escena. Esta protección está incorporada en la rutina general de liberación de modelos. Pendiente de validación visual y de memoria en ejecución.


### Mobiliario y detalles de calle

World Studio incorpora piezas de ambientación urbana: pasos peatonales, bordillos, farolas con luz cálida, bancos, papeleras y señales. Se pueden añadir desde la paleta de construcción, seleccionar en el visor, transformar y guardar junto al resto del mundo. Los elementos decorativos que no deben bloquear al jugador se marcan como no colisionables; bancos, papeleras y bordillos conservan colisión básica por caja. El paso peatonal es una composición de franjas geométricas ligeras, no una textura externa.


### Agua y elementos acuáticos interiores

World Studio permite colocar lagos interiores de contorno orgánico, ríos sinuosos, fuentes ornamentales y charcos. Se generan con geometría ligera y materiales de agua compartidos localmente, sin descargar texturas externas. Se guardan y restauran como elementos del mundo y no bloquean el movimiento del personaje. Esta primera etapa es una base visual estática: todavía no incluye olas, corriente animada, salpicaduras, reflejos en tiempo real ni física de natación.


El agua dispone ahora de ondulación animada ligera mediante desplazamiento de vértices en el shader compartido. Lagos y ríos usan ondas suaves; los charcos reducen la amplitud para conservar una superficie más quieta. El tiempo del efecto se actualiza desde el bucle de render y reutiliza materiales por tipo para evitar duplicaciones. No equivale a simulación de fluidos: no hay reflejos de escena en tiempo real, espuma dinámica, corrientes físicas ni salpicaduras.


### Paisaje costero y vegetación

World Studio incorpora piezas ligeras para componer costas y zonas naturales: playas y orillas de arena, grupos de rocas, palmeras, pinos y arbustos. Las piezas se colocan y transforman por separado para ajustar manualmente la transición entre agua, arena y terreno. La vegetación usa geometría de bajo coste; palmeras y pinos tienen colisión aproximada en el tronco, mientras que los arbustos son decorativos. Las superficies de playa y orilla se consideran caminables. No es todavía un generador automático de costas ni un sistema de terreno erosionado o vegetación procedural distribuida.


### Relieve y senderos naturales

World Studio añade tres piezas de terreno:
- **Colina natural:** malla de altura con elevación suave y ondulación ligera.
- **Pendiente:** rampa de terreno con transición gradual de altura.
- **Sendero natural:** camino orgánico de tierra para conectar zonas del mapa.

Las colinas y pendientes guardan su tipo y transformaciones; su malla se reconstruye al abrir el proyecto. El controlador de tercera persona consulta la altura interpolada de la superficie para mantener los pies del personaje sobre el relieve y permitir ascensos graduales. El sendero es una superficie plana decorativa y caminable. Estas piezas no sustituyen todavía a un editor de escultura libre, un sistema de erosión ni una navegación avanzada para NPC.

### Vegetación de bosque y pradera

La biblioteca de World Studio amplía la vegetación con árboles frondosos, helechos, matas de hierba, flores silvestres y macizos mixtos. Los macizos agrupan arbustos, hierba y flores en una sola pieza transformable para vestir bordes de caminos, claros y jardines sin tener que colocar cada brote por separado. Los materiales de acento se comparten para evitar duplicaciones, y los árboles frondosos usan colisión aproximada en el tronco. Estas piezas se guardan y restauran como objetos del mundo. La distribución automática sobre grandes superficies y la pintura de vegetación con pincel siguen pendientes; por ahora son piezas colocables manualmente. La integración todavía no se ha validado visualmente ni medido en Android.

### Viento y ciclo de día/noche

Scene Studio incorpora un control de fuerza del viento que anima de forma ligera los materiales compartidos de follaje mediante desplazamiento de vértices en el shader. El ajuste se aplica a copas, hojas y vegetación que utiliza el material de follaje, sin añadir esqueletos ni animaciones por objeto. También incluye iluminación por hora: se puede elegir una hora manual o activar el avance automático del tiempo, que modifica la posición y el color de la luz principal, la intensidad ambiental y el color del cielo. La velocidad del ciclo está fijada en esta primera versión y no representa un reloj real. Todavía no hay nubes, lluvia, tormentas ni simulación meteorológica; tampoco se ha validado el shader en todos los dispositivos o medido el coste en Android.


### Animation Studio: movimiento de calidad con controles sencillos

La primera mejora de Animation Studio añade un ajuste de movimiento que evita exigir edición manual de pesos de piel (skin weights) para crear o probar ciclos. El usuario selecciona un clip importado o un movimiento procedural, controla su velocidad, intensidad y suavidad de transición. Los cambios de pose se mezclan progresivamente mediante interpolación de cuaterniones, en lugar de saltar bruscamente desde la pose de reposo. La intensidad también modula los gestos faciales disponibles y la altura del salto de muestra.

El retargeting existente normaliza nombres habituales de esqueletos humanoides y adapta los canales de rotación que encuentra compatibles. Esto reduce el trabajo manual, pero no garantiza compatibilidad universal: rigs con jerarquías, ejes locales, proporciones o poses de reposo muy diferentes pueden necesitar un paso de corrección. La edición directa de pesos y la simulación física de tejidos no forman parte de este flujo simplificado. Esta integración está pendiente de la verificación consolidada y de pruebas visuales con varios modelos GLB/FBX.


La biblioteca de Animation Studio ahora permite filtrar movimientos por desplazamiento, cuerpo/gestos, interacción social, baile o clips importados; también incluye búsqueda por nombre y favoritos persistentes en el navegador. Los favoritos se guardan localmente en el dispositivo y no se sincronizan entre equipos. Los filtros organizan los clips existentes: no generan automáticamente nuevas animaciones ni sustituyen la importación de recursos. Las transiciones suaves de esta etapa se aplican a los movimientos procedurales; el crossfade avanzado entre clips importados queda pendiente.


### Manual keyframe animation editor

Animation Studio includes a manual pose-sequence editor designed around direct, simple controls rather than manual skin-weight editing. Select a rig bone, adjust local X/Y/Z rotation, or drag its visible touch handle in the viewport. Build a sequence by creating, selecting, updating, duplicating, renaming, deleting and reordering poses; set each segment duration, preview the sequence in a loop, and import/export portable JSON. Interpolation blends bone position, quaternion rotation and scale with eased transitions. The touch handle remains a direct joint-position tool, while the limb IK section provides a simpler hand/foot placement workflow. Standalone GLB animation-clip export remains pending. Runtime compatibility and visual quality still require the consolidated verification phase.


### Adaptive secondary motion

Animation Studio includes a low-cost, damped spring response layer for secondary rig bones. It detects named hair chains, garment/accessory bones, and explicit breast/glute bones when those exist in the character skeleton. It reacts to root acceleration and locomotion, with controls for global strength, damping, and each detected category. Garment response is varied by recognizable garment names: loose capes/scarves receive more swing, skirts/dresses use a medium response, and fitted jackets/trousers/shirts are stiffer. The spring integration uses bounded substeps and angular limits to reduce instability, and idle oscillation is reduced so secondary parts settle when the character is still. The system adds small local rotations after the primary animation and does not modify skin weights.

Important limits: this is bone-based secondary motion, not a full cloth or soft-body solver. It cannot animate a rigid hair/garment mesh that has no suitable weighted secondary bones, and it does not yet provide garment-body collision, cloth tearing, compression, or mesh self-collision. Breast and glute response is applied only when the imported rig explicitly contains corresponding bones; it does not assume anatomy or create missing geometry. Runtime appearance and stability still need the consolidated verification phase.


### Simple limb placement with two-segment IK

The manual animation editor includes a two-segment inverse-kinematics placement tool for recognizable humanoid arm and leg chains. Choose left/right arm or leg, set a character-local XYZ hand/foot target, and select a natural, forward, backward, left or right bend direction to guide the elbow/knee plane. A lightweight FABRIK-style positional pass preserves measured segment lengths, applies pole-vector correction, converts solved directions into local bone rotations, and clamps unreachable targets to the chain's reach. It requires recognizable hierarchical upper-arm/forearm/hand or thigh/calf/foot bones. Remaining advanced rig features include joint limits, foot orientation and ground pinning, multi-chain constraints, and universal retargeting across arbitrary skeleton hierarchies. The feature has not been runtime-tested and is included for consolidated verification only.


### Animation Logic Studio

Special and imported animations can be connected to gameplay events through a visual rule builder in the Animation module. Built-in locomotion remains automatic: idle, walk, run, jump/airborne and landing are driven by the third-person controller and its joystick/keyboard inputs, not by user-authored rules. Special rules can trigger on interact, talk, entering/leaving proximity, jump start, landing, idle, walk or run. Each rule can play a built-in procedural motion or an imported clip, or open/close a named scene object as a door. Rules support target-name matching, one-shot execution and cooldowns, are stored in the project scene data, and can be edited without scripting. Mobile play controls include Interact and Talk; keyboard equivalents are E and F. Special animation playback temporarily locks locomotion so the action is not immediately overwritten by joystick movement. World Studio objects can be marked interactable and given a target label; built-in modern buildings expose a separate hinged door pivot, while other marked objects use their own root rotation as a simple fallback. The door pivot state is saved with the scene. This is not yet a general-purpose hinge/physics interaction system. Rule execution and transitions still require consolidated runtime verification.


## Personaje persistente dentro del mundo

El visor principal comparte una sola escena para el actor activo, el entorno y los objetos construidos. El módulo Mundos incorpora un panel de acceso rápido al mismo personaje: permite volver a editarlo, centrar la cámara sobre él y abrir Animation Studio. La prueba en tercera persona utiliza esa misma instancia, de modo que los cambios de apariencia y los clips no se duplican en un avatar separado. Esta integración visual está montada en el flujo del editor, pero todavía requiere comprobarse en navegador y móvil.

## Biblioteca de recursos del proyecto

La pestaña Biblioteca separa los recursos externos de referencia de los elementos que ya se han importado al proyecto. Incluye búsqueda y filtros por personajes, animaciones, escenarios, texturas y otros recursos. El índice local conserva metadatos ligeros en el dispositivo; los archivos originales continúan en el almacenamiento del proyecto y no se duplican en el catálogo. La gestión completa de paquetes, miniaturas y reutilización entre proyectos queda pendiente.

## Ajustes de controles

Se añade una sección de sensibilidad para giro de cámara, zoom, velocidad al caminar, multiplicador de carrera y respuesta de seguimiento de la cámara en tercera persona. Los valores se guardan localmente y se aplican al visor y al controlador. La reasignación de teclas, zona muerta del joystick y curvas avanzadas de aceleración quedan para una fase posterior.

## Revisión de anatomía de modelos base

La base actual se carga desde HumanForge, que deriva de recursos MakeHuman. La documentación de MakeHuman confirma que la geometría genital no está necesariamente incluida en la malla base: históricamente se incorporaba mediante proxies/topologías adicionales, y los proxies genitales se retiraron del paquete oficial y pasaron a la sección de recursos aportados por usuarios. Por tanto, no se debe presentar el modelo actual como anatómicamente completo. La sustitución definitiva queda condicionada a descargar e inspeccionar bases masculina y femenina, comprobar la continuidad de la malla, UV, pesos, rig, licencia y ajuste de vestuario. No se cambiará por una malla candidata sin inspección, para evitar romper el creador que ya funciona.


## Biblioteca reutilizable y persistencia de escenarios

Los escenarios GLB importados desde el dispositivo se guardan en IndexedDB junto con su metadato de biblioteca. Los escenarios integrados que ya se descargaron también se registran. Al volver a abrir el proyecto, el escenario local puede restaurarse desde el almacenamiento del navegador; desde Biblioteca se puede volver a cargar sin seleccionar el archivo otra vez. Las animaciones importadas abren directamente Animation Studio y las entradas de personaje permiten centrar el actor activo en el visor. El catálogo no debe prometer restaurar archivos cuyo blob no esté presente en el dispositivo.

La biblioteca mantiene un índice ligero en localStorage y los binarios en IndexedDB. Borrar datos del navegador puede eliminar los binarios aunque el proyecto conserve metadatos; en ese caso se informa que el archivo original ya no está disponible.


### Auditoría de la base anatómica actual

La base actual procede del runtime HumanForge y sus recursos MakeHuman. El editor usa una sola base paramétrica para cambiar entre perfiles femenino y masculino. En el código se generan detalles de color para la superficie del torso femenino, pero no se carga una topología genital dedicada para ninguno de los dos perfiles. Ese detalle superficial no se considera anatomía completa y no debe confundirse con geometría real. La sustitución requiere una base femenina y otra masculina con superficie continua, pesos de piel y esqueleto compatibles, o una topología/proxy que pueda integrarse y deformarse con el mismo rig. No se deben superponer mallas sueltas como solución final.
