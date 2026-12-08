const groups = [
  {
    title: 'Bases humanas',
    items: [
      {name:'Human Models Set · Male / Female',source:'Sketchfab · lzyassoul',license:'CC BY',format:'GLB / glTF',detail:'81k triángulos; versiones rigged, low-poly y high-poly. No confirma expresamente genitales integrados: queda como candidato para inspección.',url:'https://sketchfab.com/3d-models/human-models-set-malefemale-rigged-7311fcfdc03e4234900eeced42a1e669',status:'Por verificar'},
      {name:'Human Male/Female Basemesh Rigged',source:'Sketchfab · Niclas',license:'CC BY',format:'Modelo humanoide rigged',detail:'37.3k triángulos; T-pose y ambos sexos. El anuncio no documenta los genitales, así que no se acepta como base definitiva sin revisar la malla.',url:'https://sketchfab.com/3d-models/human-malefemale-basemesh-rigged-96fa14a5a3f0413e98b605e3f65e447c',status:'Por verificar'},
      {name:'Lowpoly Basemeshes 2026',source:'Sketchfab · Seifert',license:'CC BY',format:'FBX',detail:'26.5k triángulos; tres bases, cuerpos masculino y femenino con rigs y topología pensada para deformación. No confirma genitales explícitos.',url:'https://sketchfab.com/3d-models/lowpoly-basemeshes-2026-fbx-514ca15af30446ebbacbb56628e26744',status:'Por verificar'},
      {name:'Bases masculina y femenina · 163 huesos',source:'Innerscene',license:'CC0',format:'GLB',detail:'Mallas adultas con pesos de piel, dedos y huesos faciales. Derivan de MakeHuman, por eso son una referencia técnica y no una fuente independiente.',url:'https://www.innerscene.com/tools/library/3d-parts/male-base-mesh-3d-person-rigged-a-pose-380e6d89',status:'Compatible por revisar'}
    ]
  },
  {
    title: 'Ropa y accesorios',
    items: [
      {name:'Modular Character Outfits · Fantasy',source:'Quaternius',license:'CC0',format:'FBX / glTF / Blend',detail:'12 conjuntos, 62 piezas modulares y tres variantes de textura. Rig humanoide y retarget; estilo fantasía estilizado y descarga grande (280 MB).',url:'https://quaternius.com/packs/modularcharacteroutfitsfantasy.html',status:'Fuente externa'},
      {name:'Ropa y accesorios realistas',source:'Mint',license:'CC0',format:'GLB',detail:'Catálogo de 245 modelos. Son piezas independientes, no prendas ya ajustadas a nuestros cuerpos; sirven sobre todo para accesorios y para adaptar prendas seleccionadas.',url:'https://mint.gg/free-3d-models/style/realistic/clothing',status:'Fuente externa'}
    ]
  },
  {
    title: 'Animaciones',
    items: [
      {name:'Universal Animation Library 1 y 2',source:'Quaternius',license:'CC0',format:'FBX / glTF / GLB',detail:'Más de 250 clips humanoides entre locomoción, combate, natación, parkour y gestos. El esqueleto de origen debe retargetearse y probarse.',url:'https://quaternius.com/',status:'Fuente prioritaria'},
      {name:'Free Game Animations',source:'KinemIQ',license:'CC0 para el pack gratuito',format:'FBX / GLB',detail:'35 animaciones CC0 descargables; catálogo ampliado de 460 movimientos con licencias mixtas CC0/CC BY.',url:'https://github.com/Kinemiq/free-game-animations',status:'Fuente prioritaria'},
      {name:'41 personajes · 1,249 animaciones',source:'MarrowRig',license:'Uso comercial gratuito según el sitio',format:'GLB',detail:'Gran biblioteca para probar retargeting y extraer movimientos. Los personajes de ejemplo llevan ropa interior, no son bases anatómicas desnudas.',url:'https://marrowrig.com/characters/',status:'Fuente externa'}
    ]
  },
  {
    title: 'Tatuajes',
    items: [
      {name:'PNGCUBE · tatuajes PNG',source:'PNGCUBE',license:'Uso comercial gratuito según su FAQ',format:'PNG transparente · hasta 4K',detail:'Catálogo amplio con archivos de fondo transparente. Revisar las condiciones de cada diseño antes de incorporarlo de forma permanente al paquete.',url:'https://pngcube.com/',status:'Fuente prioritaria'},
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
