const groups = [
  {
    title: 'Bases humanas',
    items: [
      {name:'Female Base Mesh · Rigged A-pose · 163 huesos',source:'Innerscene 3D Parts Library',license:'CC0',format:'GLB · 4.3 MB · ~109k triángulos',detail:'Malla femenina adulta sin ropa ni cabello, con skin weights, dedos y huesos faciales. La ficha la describe como superficie anatómica, pero no documenta expresamente la geometría genital: inspección visual obligatoria. Deriva de MakeHuman CC0, por lo que no cuenta como fuente independiente.',url:'https://www.innerscene.com/tools/library/3d-parts/female-base-mesh-3d-person-rigged-a-pose-dba97ed5',status:'Candidata técnica · anatomía por verificar'},
      {name:'Male Base Mesh · Rigged A-pose · 163 huesos',source:'Innerscene 3D Parts Library',license:'CC0',format:'GLB · 4.3 MB · ~109k triángulos',detail:'Malla masculina adulta sin ropa ni cabello, con skin weights, dedos y huesos faciales. La ficha la describe como superficie anatómica, pero no documenta expresamente la geometría genital: inspección visual obligatoria. Deriva de MakeHuman CC0, por lo que no cuenta como fuente independiente.',url:'https://www.innerscene.com/tools/library/3d-parts/male-base-mesh-3d-person-rigged-a-pose-380e6d89',status:'Candidata técnica · anatomía por verificar'},
      {name:'Human Base Mesh · rig editable de 53 huesos',source:'Innerscene · original',license:'CC0',format:'GLB · 4.8 MB · 53 huesos',detail:'Base anatómica con pesos y esqueleto de 53 huesos, cuerpo completo y límites locales de codo/rodilla en el proyecto Blender. No incluye animaciones y la geometría genital no está descrita expresamente. El editor de límites de Blender no viaja como restricciones runtime en GLB.',url:'https://www.innerscene.com/tools/library/3d-parts/human-base-mesh-with-editable-53-bone-rig-8e7c8ab1',status:'Rig alternativo · anatomía por verificar'},
      {name:'Man Base Mesh · Rigged Walk / Run',source:'Grab3D',license:'CC0 1.0',format:'GLB / FBX · versión ligera 4 MB · rigged 11 MB',detail:'Base masculina externa con versiones riggeadas y ciclos de caminar/correr. La versión publicada lleva camiseta y pantalones cortos, así que no cumple como cuerpo anatómico desnudo; sí sirve para probar retarget y calidad de animación. La malla de alta calidad supera 260k triángulos: usar la ligera en móvil.',url:'https://grab3d.com/models/characters/man-base-character/',status:'Referencia externa rig + animaciones'},
      {name:'Woman Base Mesh · Rigged Walk / Run',source:'Grab3D',license:'CC0 1.0',format:'GLB / FBX · versión ligera 4.6 MB · rigged 12 MB',detail:'Base femenina externa con versiones riggeadas y ciclos de caminar/correr. La versión publicada lleva top deportivo y shorts, así que no cumple como cuerpo anatómico desnudo; sí sirve para probar retarget y calidad de animación. La malla de alta calidad supera 300k triángulos: usar la ligera en móvil.',url:'https://grab3d.com/models/characters/woman-base-character/',status:'Referencia externa rig + animaciones'},
      {name:'Human Models Set · Male / Female',source:'Sketchfab · lzyassoul',license:'CC BY',format:'GLB / glTF',detail:'81k triángulos; versiones rigged, low-poly y high-poly. No confirma expresamente genitales integrados: queda como candidato para inspección.',url:'https://sketchfab.com/3d-models/human-models-set-malefemale-rigged-7311fcfdc03e4234900eeced42a1e669',status:'Por verificar'},
      {name:'Human Male/Female Basemesh Rigged',source:'Sketchfab · Niclas',license:'CC BY',format:'Modelo humanoide rigged',detail:'37.3k triángulos; T-pose y ambos sexos. El anuncio no documenta los genitales, así que no se acepta como base definitiva sin revisar la malla.',url:'https://sketchfab.com/3d-models/human-malefemale-basemesh-rigged-96fa14a5a3f0413e98b605e3f65e447c',status:'Por verificar'},
      {name:'Lowpoly Basemeshes 2026',source:'Sketchfab · Seifert',license:'CC BY',format:'FBX',detail:'26.5k triángulos; tres bases, cuerpos masculino y femenino con rigs y topología pensada para deformación. No confirma genitales explícitos.',url:'https://sketchfab.com/3d-models/lowpoly-basemeshes-2026-fbx-514ca15af30446ebbacbb56628e26744',status:'Por verificar'},
      {name:'Bases masculina y femenina · 163 huesos',source:'Innerscene',license:'CC0',format:'GLB',detail:'Mallas adultas con pesos de piel, dedos y huesos faciales. Derivan de MakeHuman, por eso son una referencia técnica y no una fuente independiente.',url:'https://www.innerscene.com/tools/library/3d-parts/male-base-mesh-3d-person-rigged-a-pose-380e6d89',status:'Compatible por revisar'},
      {name:'Free Humanoid Base Meshes · Male / Female',source:'ArtStation · Blue Spirit',license:'Standard License gratuita · un proyecto comercial',format:'RAR 6.3 MB · rig UE5 · contenido interno por verificar',detail:'Dos bases masculina y femenina con UV, topología, materiales, normales y pesos revisados. Es la candidata más prometedora por su esqueleto UE5; genitales integrados aún sin confirmar. La licencia Standard permite un proyecto comercial, no redistribuir el archivo original.',url:'https://www.artstation.com/marketplace/p/BBLXD/free-humanoid-base-meshes-male-female-rigged',status:'Candidata prioritaria'},

      {name:'Free Pack · Male Base Mesh',source:'Sketchfab · PolyOne Studio',license:'CC BY',format:'FBX / GLB · 8.8k triángulos',detail:'Base masculina ligera, 100% quads, UV y T-pose. No está riggeada y la ficha no confirma genitales; Mixamo puede crearle un rig automático.',url:'https://sketchfab.com/3d-models/free-pack-male-base-mesh-44b8e235695442fab39b4439a1588618',status:'Base geométrica, anatomía por verificar'},
      {name:'Free Pack · Female Base Mesh',source:'Sketchfab · PolyOne Studio',license:'CC BY',format:'FBX / GLB · 13k triángulos',detail:'Base femenina ligera, 100% quads, UV y T-pose. No está riggeada y la ficha no confirma genitales; Mixamo puede crearle un rig automático.',url:'https://sketchfab.com/3d-models/free-pack-female-base-mesh-9f531dd8102c4fb195e4310f21557c1a',status:'Base geométrica, anatomía por verificar'},
      {name:'Basic Human Male',source:'Sketchfab · DNC44',license:'CC BY',format:'Modelo rigged · 15.1k triángulos',detail:'Base masculina completamente riggeada, 7.5k vértices. La ficha enlaza su contraparte femenina, pero no confirma genitales integrados.',url:'https://sketchfab.com/3d-models/basic-human-male-598d1d1866df48f999fabadb017429d1',status:'Candidata prioritaria'},
      {name:'Basic Human Female',source:'Sketchfab · DNC44',license:'CC BY',format:'Modelo rigged · 19.1k triángulos',detail:'Contraparte femenina del modelo masculino, completamente riggeada y con 9.6k vértices. Genitales integrados no confirmados.',url:'https://sketchfab.com/3d-models/basic-human-female-aa64062267dc4324a04dfdd15f2d2c42',status:'Candidata prioritaria'},
      {name:'Free Human Body Base Mesh Female',source:'Sketchfab · ferrumiron6',license:'CC BY',format:'FBX / OBJ / GLB · 14.8k triángulos',detail:'Malla femenina de 7.4k vértices, limpia y ligera. No trae UV ni texturas y no declara rig; la anatomía genital debe revisarse en la geometría.',url:'https://sketchfab.com/3d-models/free-human-body-base-mesh-female-35f25ce675594c0caf611f8c0617aaf1',status:'Candidata de geometría'},
      {name:'Female Lite Uncensored',source:'BlendKit · Harrison Costa',license:'Royalty Free',format:'Blend · 27 MB · 24,374 polígonos',detail:'La ficha confirma que la región anatómica está incluida en la malla y puede mostrarse cambiando el material de censura por piel. No trae rig y el autor la describe como malla básica de baja calidad; sirve como donante anatómico, no como base final.',url:'https://www.blendkit.com/asset-gallery-detail/c00ea730-c656-4fb8-8a25-b09cf8e5f9fe/',status:'Donante anatómico femenino'},
      {name:'Female Body Base for RPG #2',source:'Sketchfab · Ilya Anchouz Danilov',license:'CC BY',format:'Modelo rigged',detail:'12k triángulos; el bikini es una malla separada. El propio autor advierte problemas de topología y ajuste, así que solo sirve como referencia, no como base final.',url:'https://sketchfab.com/3d-models/female-body-base-for-rpg-2-aa2b270ddf45446da819a59d1206498b',status:'Solo referencia'}
    ]
  },
  {
    title: 'Ropa y accesorios',
    items: [
      {name:'Modular Character Outfits · Fantasy',source:'Quaternius',license:'CC0',format:'FBX / glTF / Blend',detail:'12 conjuntos, 62 piezas modulares y tres variantes de textura. Rig humanoide y retarget; estilo fantasía estilizado y descarga grande (280 MB).',url:'https://quaternius.com/packs/modularcharacteroutfitsfantasy.html',status:'Fuente externa'},
      {name:'Ropa y accesorios realistas',source:'Mint',license:'CC0',format:'GLB',detail:'Catálogo de 245 modelos. Son piezas independientes, no prendas ya ajustadas a nuestros cuerpos; sirven sobre todo para accesorios y para adaptar prendas seleccionadas.',url:'https://mint.gg/free-3d-models/style/realistic/clothing',status:'Fuente externa'},
      {name:'Female Bodysuit · FBX + UV + texturas',source:'ArtStation · Olena Shavarska',license:'Standard License gratuita · un proyecto comercial',format:'FBX 2.2 MB + texturas 2.6 MB',detail:'Prenda de alta densidad en A-pose, quad mesh, UV y proyecto CLO/Marvelous. Creada para Genesis 8; no tiene retopología. El FBX puede abrirse para inspección, pero aún requiere transferencia de pesos y ajuste antes de ser equipable. No redistribuir el archivo original.',url:'https://www.artstation.com/marketplace/p/7aBX0/female-bodysuit-marvelous-designer-clo3d-project-file-obj-fbx',status:'Referencia, no equipable'},
      {name:'Historical Outfit · ropa y zapatos medievales',source:'ArtStation / CGTrader · Faezeh',license:'Royalty Free',format:'FBX 5.06 MB + texturas 2K',detail:'Conjunto con malla quad, autorretopología y materiales PBR 2K. Ajustado originalmente a Genesis 8; no está riggeado. Puede abrirse como referencia FBX, pero necesita transferencia de pesos y ajuste antes de ser equipable.',url:'https://www.cgtrader.com/free-3d-models/character/clothing/free-3d-medieval-clothes-and-shoes-historical-outfit',status:'Importación de prueba'}
    ]
  },
  {
    title: 'Animaciones',
    items: [
      {name:'KayKit Character Animations 1.1',source:'Kay Lousberg · KayKit',license:'CC0',format:'FBX / glTF · 14 MB',detail:'Hasta 161 movimientos humanoides entre caminar, correr, combate, herramientas, interacción, pesca, trabajo y gestos. Usa rigs Medium y Large; Sword Studio intentará retargetearlos al esqueleto activo.',url:'https://kaylousberg.itch.io/kaykit-character-animations',status:'Fuente prioritaria'},
      {name:'Mixamo · auto-rig y biblioteca de movimientos',source:'Adobe',license:'Gratis con Adobe ID; uso royalty-free con restricciones de redistribución',format:'FBX',detail:'Gratis con Adobe ID, sin suscripción. Sube un humanoide limpio en pose neutra, centrado y sin piezas separadas; coloca marcadores en muñecas, codos, rodillas y entrepierna y Mixamo crea el rig. Admite humanoides bípedos, no animales. Permite usar personajes y animaciones en proyectos personales y comerciales; evita redistribuir los FBX originales como archivos sueltos.',url:'https://www.mixamo.com/',status:'Opción prioritaria para rig automático'},
      {name:'Guía oficial · subir y riggear un personaje',source:'Adobe Help',license:'Documentación oficial',format:'Tutorial web',detail:'Explica cómo preparar el FBX, colocar los marcadores y descargar el modelo riggeado. La guía confirma que el flujo usa muñecas, codos, rodillas y entrepierna.',url:'https://helpx.adobe.com/creative-cloud/help/mixamo-rigging-animation.html',status:'Leer antes de subir el modelo'},
      {name:'Universal Animation Library · Standard',source:'Quaternius',license:'CC0',format:'FBX / GLB · 15 MB',detail:'La edición gratuita Standard contiene 45 clips. Locomoción, natación, combate, armas, saltos, sentarse y gestos. Las ediciones Pro/Source son de pago y no se incluyen.',url:'https://quaternius.itch.io/universal-animation-library',status:'Fuente prioritaria'},
      {name:'Universal Animation Library 2 · Standard',source:'Quaternius',license:'CC0',format:'FBX / GLB · aprox. 19 MB',detail:'Pack complementario con 43 clips Standard gratuitos: parkour, combos, pesca, agricultura y movimientos adicionales. Las versiones completas Pro/Source son de pago.',url:'https://quaternius.itch.io/universal-animation-library-2',status:'Fuente prioritaria'},
      {name:'Free Game Animations',source:'KinemIQ',license:'CC0 para el pack gratuito',format:'FBX / GLB',detail:'35 animaciones CC0 descargables; catálogo ampliado de 460 movimientos con licencias mixtas CC0/CC BY.',url:'https://github.com/Kinemiq/free-game-animations',status:'Fuente externa'},
      {name:'41 personajes · 1,249 animaciones',source:'MarrowRig',license:'Uso comercial gratuito según el sitio',format:'GLB',detail:'Biblioteca extensa para probar retargeting y extraer movimientos. Los personajes de ejemplo llevan ropa interior, no son bases anatómicas desnudas; revisar condiciones de cada recurso.',url:'https://marrowrig.com/characters/',status:'Exploratoria'}
    ]
  },
  {
    title: 'Tatuajes',
    items: [
      {name:'PNGCUBE · tatuajes PNG',source:'PNGCUBE',license:'Uso comercial gratuito según su FAQ',format:'PNG transparente · hasta 4K',detail:'Catálogo amplio con PNG de 4K y transparencia real, sin registro. Uso personal/comercial permitido por su licencia, pero no se pueden redistribuir los PNG originales como archivos sueltos; se importan al proyecto local.',url:'https://pngcube.com/',status:'Fuente prioritaria'},
      {name:'Dragon and Vertical Dagger · blackwork',source:'PNGCUBE',license:'Gratis personal y comercial; no redistribuir el PNG original',format:'PNG transparente · 4096 px · 2.73 MB',detail:'Dragón enrollado alrededor de una daga, con líneas y sombras de tatuaje tradicional. Transparencia real y sin marca de agua.',url:'https://pngcube.com/product/dragon-and-vertical-dagger/',status:'Diseño listo para importar'},
      {name:'Terrifying Skull and Dragon · black & white',source:'PNGCUBE',license:'Gratis personal y comercial; no redistribuir el PNG original',format:'PNG transparente · 4096 px · 3.4 MB',detail:'Composición detallada de calavera, flores y dragón, en blanco y negro con sombras. Transparencia real.',url:'https://pngcube.com/product/terrifying-dark-skull-and-dragon-black-and-white/',status:'Diseño listo para importar'},
      {name:'Japanese Traditional Dragon',source:'PNGCUBE',license:'Free Copyright License según la ficha',format:'PNG transparente · 3461 px · 4 MB',detail:'Diseño tradicional japonés con dragón, preparado como PNG transparente de alta resolución.',url:'https://pngcube.com/product/japanese-tattoo/',status:'Diseño listo para importar'},
      {name:'Winged Grim Reaper',source:'PNGCUBE',license:'Gratis personal y comercial; no redistribuir el PNG original',format:'PNG transparente · 4096 px · 645 KB',detail:'Figura alada de la Parca con calaveras y huesos, alto contraste y textura de tinta.',url:'https://pngcube.com/product/winged-figure-grim-reaper-tattoo-png/',status:'Diseño listo para importar'},
      {name:'Skull with Horns',source:'PNGCUBE',license:'Gratis personal y comercial; no redistribuir el PNG original',format:'PNG transparente · 4096 px · 690 KB',detail:'Calavera con cuernos, sombras negras y detalle fino, lista para aplicar como tatuaje.',url:'https://pngcube.com/product/skull-with-horns-tattoo-png/',status:'Diseño listo para importar'},
      {name:'Tattoo Flash · 24 diseños vectoriales',source:'InfySVG',license:'Uso personal y comercial gratuito · no redistribuir archivos fuente',format:'SVG + PNG transparente',detail:'Colección con Medusa, fénix, escorpión, pulpo, tigre, cuervo, búho, segador y otros motivos. Descarga directa sin cuenta ni correo. Se puede usar en trabajos terminados, pero no revender ni redistribuir los archivos de diseño: Sword Studio debe enlazar la fuente, no empaquetarlos.',url:'https://infysvg.com/free-svg/tattoo-design',status:'Fuente externa · importación individual'},
      {name:'Tattoo Flash · 11 diseños clásicos',source:'InfySVG',license:'Uso personal y comercial gratuito · no redistribuir archivos fuente',format:'SVG + PNG transparente',detail:'Cobra, escarabajo, calavera con rosa, serpiente y daga, entre otros. Incluye PNG transparente y SVG editable; buena fuente para motivos más detallados que los iconos repetidos. Se enlaza para descarga individual, sin incorporar los archivos originales al paquete.',url:'https://infysvg.com/free-svg/tattoo-flash',status:'Fuente externa · importación individual'},
      {name:'Tattoo Flash Line-Art Pack',source:'Lena Hart · itch.io',license:'CC BY 4.0',format:'PNG transparente 1500×1500 / SVG',detail:'12 diseños con transparencia real. Son motivos lineales, no tatuajes fotográficos ni realistas; requieren atribución.',url:'https://lenahart.itch.io/tattoo-flash-line-art-pack',status:'Complementario'},
      {name:'40 plantillas de tatuaje',source:'WolfgangBai · itch.io',license:'CC0',format:'SVG',detail:'20 motivos con variantes enmarcadas. Arte vectorial tipo stencil, útil para formas limpias, no para realismo fotográfico.',url:'https://wolfgangbai.itch.io/free-tattoo-stencils-svg',status:'Complementario'}
    ]
  }
];

export function renderResourceLibrary(host) {
  host.replaceChildren();
  const intro=document.createElement('p');
  intro.className='human-section-note';
  intro.textContent='Fuentes nuevas fuera del catálogo actual. Los modelos marcados “Por verificar” no se incorporan hasta comprobar anatomía, esqueleto, UV, materiales y licencia.';
  host.append(intro);
  for(const group of groups){
    const heading=document.createElement('h3');
    heading.className='resource-group-title';
    heading.textContent=group.title;
    host.append(heading);
    for(const item of group.items){
      const card=document.createElement('article');
      card.className='resource-card';
      const title=document.createElement('strong');
      title.textContent=item.name;
      const meta=document.createElement('p');
      meta.className='resource-meta';
      meta.textContent=item.source+' · '+item.license+' · '+item.format;
      const detail=document.createElement('p');
      detail.className='resource-detail';
      detail.textContent=item.detail;
      const status=document.createElement('span');
      status.className='resource-status';
      status.textContent=item.status;
      const link=document.createElement('a');
      link.href=item.url;
      link.target='_blank';
      link.rel='noopener noreferrer';
      link.textContent='Abrir fuente';
      card.append(title,meta,detail,status,link);
      host.append(card);
    }
  }
}
