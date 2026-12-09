import { SRGBColorSpace, Color, Float32BufferAttribute, CanvasTexture, MeshStandardMaterial, Mesh, Vector3, Euler, Quaternion, DoubleSide } from 'three';
import { DecalGeometry } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/geometries/DecalGeometry.js';
import { loadIntegratedAnatomy } from './integrated-anatomy.js';

const HUMANFORGE_SOURCE='https://esm.sh/gh/abdulrehman043/humanforge@b629cbc9106f0565c909c4fa15cd91e5c98b38cf/src/human/';
let humanRuntimePromise=null;
let humanEditorPromise=null;
async function loadHumanForgeModules(){
  if(!humanRuntimePromise)humanRuntimePromise=(async()=>{
    const urls=[HUMANFORGE_SOURCE+'runtime.ts?external=three',HUMANFORGE_SOURCE+'runtime.ts?bundle&external=three'];
    let lastError;
    for(const url of urls){try{return await import(url)}catch(error){lastError=error;}}
    throw new Error('No se pudo conectar con el motor HumanForge. Comprueba la conexión y vuelve a intentarlo. Detalle: '+(lastError?.message||'módulo no disponible'));
  })();
  if(!humanEditorPromise)humanEditorPromise=(async()=>{
    const urls=[HUMANFORGE_SOURCE+'editor.ts?external=three',HUMANFORGE_SOURCE+'editor.ts?bundle&external=three'];
    let lastError;
    for(const url of urls){try{return await import(url)}catch(error){lastError=error;}}
    throw new Error('No se pudo cargar el editor de personajes: '+(lastError?.message||'módulo no disponible'));
  })();
  const [runtime,editor]=await Promise.all([humanRuntimePromise,humanEditorPromise]);
  return { ...runtime, createHumanEditor:editor.createHumanEditor };
}
import { TattooLayerManager } from './tattoo-engine.js';
import { normalizeWardrobeSelection } from './wardrobe-rules.js';
import { SmartFitEngine } from './smart-fit.js';

export const HUMAN_ASSET_BASE = 'https://cdn.jsdelivr.net/gh/abdulrehman043/humanforge@b629cbc9106f0565c909c4fa15cd91e5c98b38cf/assets/human';
export const HAIR_ASSET_BASE = 'https://cdn.jsdelivr.net/gh/viancyticanalcom-lgtm/SWORD-STUDIO@c106709ce4f28826d6d92f6fa730b8fdf8d6023b/assets/hair';
export const FACEHAIR_ASSET_BASE = 'https://cdn.jsdelivr.net/gh/viancyticanalcom-lgtm/SWORD-STUDIO@c106709ce4f28826d6d92f6fa730b8fdf8d6023b/assets/facehair';
export const WARDROBE_ASSET_BASE = 'https://cdn.jsdelivr.net/gh/viancyticanalcom-lgtm/SWORD-STUDIO@c106709ce4f28826d6d92f6fa730b8fdf8d6023b/assets/wardrobe';

const fitForId = id => /toigo_bodice-style_top/i.test(id) || /^female_|_female(?:_|$)/i.test(id) ? 'female' : /^male_|_male(?:_|$)/i.test(id) ? 'male' : 'unisex';

const WARDROBE_CATEGORY_LABELS = { corsets:'Corsés y corpiños', tops:'Camisetas y tops', pants:'Pantalones', skirts:'Faldas', dresses:'Vestidos', shoes:'Zapatos y botas', hats:'Sombreros', glasses:'Gafas', gloves:'Guantes', underwearTop:'Ropa interior superior', underwearBottom:'Ropa interior inferior', stockings:'Medias y pantimedias', garters:'Ligas y ligueros', jewelry:'Joyas y piercings', nails:'Uñas' };

const WARDROBE_LABELS = {
  punkduck_sport_bra: 'Sujetador deportivo',
  punkduck_sport_briefs: 'Braguita deportiva',
  wolgade_female_top_01: 'Top interior básico',
  wolgade_female_panties_01: 'Braguita básica',
  elvs_bow_front_bra: 'Sujetador con lazo',
  elvs_bow_bottom_panty: 'Braguita con lazo',
  elvs_crude_bootyshorts: 'Short interior',
  elvs_lace_panty: 'Braguita de encaje',
  jaldmic_stockings: 'Medias',
  punkduck_french_lingerie_bra: 'Sujetador francés de encaje',
  punkduck_french_lingerie_mini_briefs: 'Braguita francesa',
  punkduck_french_lingerie_stockings: 'Medias de liguero',
  punkduck_french_lingerie_suspender_belt: 'Cinturón de liguero',
  punkduck_french_lingerie_thong: 'Tanga de encaje',
  punkduck_teddy_erotic_lingerie: 'Body de encaje',
  punkduck_transparent_bra: 'Sujetador transparente',
  punkduck_string_2: 'Tanga de tiras 2',
  punkduck_string_4: 'Tanga de tiras 4',
  punkduck_string_5: 'Tanga de tiras 5',
  punkduck_bandeau_bikini_bra: 'Top bandeau de bikini',
  punkduck_bandeau_bikini_slip: 'Braguita bandeau de bikini',
  punkduck_bandeau_bra: 'Sujetador bandeau',
  punkduck_bikini02_bra: 'Top de bikini 02',
  punkduck_bikini02_slip: 'Braguita de bikini 02',
  punkduck_brazilian_bikini_bra: 'Top de bikini brasileño',
  punkduck_brazilian_bikini_slip: 'Braguita de bikini brasileño',
  punkduck_frill_bikini_bottom: 'Braguita de bikini con volante',
  punkduck_frill_bikini_top: 'Top de bikini con volante',
  mindfront_bikini_01: 'Bikini Mindfront',
  elvs_all_tied_up_bikini: 'Bikini de lazos',
  elvs_bandeau_swimwear_top_1: 'Top de baño bandeau',
  elvs_camisole1: 'Camisola',
  elvs_swimwear_micro_shorts: 'Short de baño',
  elvs_vintage_swimwear1_50s_strapless: 'Bañador vintage',
  joepal_plain_bra: 'Sujetador clásico',
  punkduck_shapewear: 'Faja moldeadora',
  cortu_floppy_overknee_shoes: 'Botas altas holgadas',
  cortu_t_bar: 'Zapatos T-bar',
  culturalibre_hero_boots_1: 'Botas heroicas I',
  culturalibre_hero_boots_2: 'Botas heroicas II',
  culturalibre_hero_boots_3: 'Botas heroicas III',
  culturalibre_hero_boots_4: 'Botas heroicas IV',
  culturalibre_hero_boots_5: 'Botas heroicas V',
  culturalibre_heroine_boots_1: 'Botas de heroína I',
  culturalibre_heroine_boots_2: 'Botas de heroína II',
  culturalibre_heroine_boots_3: 'Botas de heroína III',
  culturalibre_heroine_boots_4: 'Botas de heroína IV',
  culturalibre_male_boots: 'Botas masculinas',
  grinsegold_female_pirate_boots: 'Botas de pirata',
  scailman_gogo_platform_boots: 'Botas de plataforma',
  scailman_semitransparent_water_boots: 'Botas acuáticas translúcidas',
  toigo_ankle_boots_female: 'Botines femeninos',
  toigo_ankle_boots_male: 'Botines masculinos',
  toigo_ballet_flats: 'Bailarinas',
  toigo_ballet_flats_with_bows: 'Bailarinas con lazos',
  toigo_ballet_flats_with_flowers: 'Bailarinas con flores',
  toigo_flats: 'Zapatos planos',
  toigo_mj_cloth_shoes: 'Zapatos Mary Jane',
  toigo_stiletto_booties: 'Botines de tacón fino',
  punkduck_babydoll: 'Babydoll',
  punkduck_french_lingerie_bra: 'Sujetador francés de encaje',
  punkduck_french_lingerie_mini_briefs: 'Braguita francesa de encaje',
  punkduck_french_lingerie_stockings: 'Medias de liguero',
  punkduck_french_lingerie_suspender_belt: 'Cinturón de liguero',
  punkduck_french_lingerie_thong: 'Tanga de encaje',
  punkduck_teddy_erotic_lingerie: 'Body de encaje',
  punkduck_transparent_bra: 'Sujetador transparente'
};

const HAIR_LABELS = {
  cortu_shaggy_green_hair: 'Melena despeinada',
  cortu_short_messy_hair: 'Corte corto despeinado',
  cortu_strawberry_cloud_hair: 'Nube rosa',
  culturalibre_hair_05: 'Cabello largo en capas',
  culturalibre_hair_06: 'Cabello voluminoso',
  elvs_double_mh_braid: 'Dos trenzas',
  elvs_french_braid_variation: 'Trenza francesa',
  elvs_reverse_french_braid_bun: 'Moño trenzado',
  elvs_unkempt_french_braid: 'Trenza francesa suelta',
  faydaen_hair_1: 'Corte corto clásico',
  learning_anime_hair: 'Cabello estilo anime',
  littleright_bobcut_hair: 'Corte bob',
  o4saken_long01: 'Cabello largo liso',
  sonntag78_blond_with_headband: 'Rubio con diadema',
  toigo_curled_under_bob_with_bangs: 'Bob rizado con flequillo',
  toigo_inverted_bob: 'Bob invertido',
};

const FACEHAIR_LABELS = {
  culturalibre_faun_beard: 'Barba fauno',
  grinsegold_beard_sigmund_wip: 'Barba completa',
  rehmanpolanski_beard_viking: 'Barba vikinga trenzada',
  rehmanpolanski_moustache_viking: 'Bigote vikingo',
  wdg_scruffy_beard: 'Barba corta',
  culturalibre_dal_moustache: 'Bigote Dalí',
  elvs_scruffy_beard1: 'Barba desaliñada',
  grinsegold_full_beard: 'Barba completa densa',
  grinsegold_moustache: 'Bigote clásico',
};

export async function loadHumanBase({ gender = 'female', config: savedConfig = null } = {}) {
  const { HumanAvatar, loadHumanPackage, createHumanEditor, evaluateShape } = await loadHumanForgeModules();
  const pkg = await loadHumanPackage(HUMAN_ASSET_BASE, {
    textureFormat: 'webp',
    fetch: async (url) => {
      const response = await fetch(url, { cache: 'force-cache' });
      if (!response.ok) throw new Error(`No se pudo descargar un recurso de personaje (${response.status}).`);
      return response.arrayBuffer();
    },
  });
  const faceHairIds = new Set();
  const wardrobeIds = new Set();
  const hairIds = new Set();
  const overlayRoutes = [
    { base: FACEHAIR_ASSET_BASE, prefix: 'facehair/', ids: faceHairIds, label: 'facial-hair' },
    { base: HAIR_ASSET_BASE, prefix: 'hair/', ids: hairIds, label: 'hair' },
    { base: WARDROBE_ASSET_BASE, prefix: 'wardrobe/', ids: wardrobeIds, label: 'wardrobe' },
  ];
  for (const route of overlayRoutes) {
    try {
      // Prefer the bundled manifest so CDN hiccups cannot hide entire editor categories.
      const manifestUrls = ['./assets/' + route.prefix + 'manifest.json', route.base + '/manifest.json'];
      let overlay = null;
      let lastError = null;
      for (const url of manifestUrls) {
        try {
          const response = await fetch(url, { cache: 'force-cache' });
          if (!response.ok) throw new Error('HTTP ' + response.status + ' loading ' + url);
          const candidate = await response.json();
          if (Array.isArray(candidate.proxies)) { overlay = candidate; break; }
        } catch (error) { lastError = error; }
      }
      if (!overlay) throw lastError || new Error('Manifest without proxies');
      const proxies = overlay.proxies;
      for (const proxy of proxies) route.ids.add(proxy.id);
      pkg.manifest.proxies.push(...proxies);
    } catch (error) {
      console.warn('SWORD STUDIO: ' + route.label + ' pack manifest could not be loaded.', error);
    }
  }
  const originalFetchBinary = pkg.fetchBinary.bind(pkg);
  pkg.fetchBinary = (url) => {
    for (const route of overlayRoutes) {
      const marker = `/${route.prefix}`;
      if (url.includes(marker)) return originalFetchBinary(`${route.base}/${url.split(marker).pop()}`);
    }
    return originalFetchBinary(url);
  };
  const originalGetTexture = pkg.getTexture.bind(pkg);
  const neutralHairCache = new WeakMap();
  const neutralizeHairTexture = texture => {
    if (!texture?.image || typeof document === 'undefined') return texture;
    if (neutralHairCache.has(texture)) return neutralHairCache.get(texture);
    const source = texture.image;
    const width = source.width || source.videoWidth || 0;
    const height = source.height || source.videoHeight || 0;
    if (!width || !height) return texture;
    const canvas = document.createElement('canvas');
    canvas.width = width; canvas.height = height;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) return texture;
    context.drawImage(source, 0, 0, width, height);
    const pixels = context.getImageData(0, 0, width, height);
    for (let i = 0; i < pixels.data.length; i += 4) {
      const luminance = Math.round(pixels.data[i] * 0.299 + pixels.data[i + 1] * 0.587 + pixels.data[i + 2] * 0.114);
      pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = luminance;
    }
    context.putImageData(pixels, 0, 0);
    const neutral = texture.clone();
    neutral.image = canvas;
    neutral.colorSpace = SRGBColorSpace;
    neutral.needsUpdate = true;
    neutralHairCache.set(texture, neutral);
    return neutral;
  };
  pkg.getTexture = (key, tier, nativeSize) => {
    const route = overlayRoutes.find(item => key.startsWith(item.prefix));
    let request;
    if (!route) request = originalGetTexture(key, tier, nativeSize);
    else {
      const relative = key.slice(route.prefix.length);
      const url = `${route.base}/${relative}.webp`;
      let texture = pkg.textureCache.get(url);
      if (!texture) {
        texture = pkg.loadTexture(url, nativeSize).then(tex => {
          tex.colorSpace = key.endsWith('_n') ? '' : SRGBColorSpace;
          tex.flipY = false;
          tex.needsUpdate = true;
          return tex;
        });
        pkg.textureCache.set(url, texture);
        texture.catch(() => pkg.textureCache.delete(url));
      }
      request = texture;
    }
    const isHairTexture = key.startsWith('hair/') || key.startsWith('textures/hair-');
    return isHairTexture ? request.then(neutralizeHairTexture) : request;
  };
  const overlayIds = new Set([...faceHairIds, ...wardrobeIds]);
  const editorPackage = { ...pkg, manifest: { ...pkg.manifest, proxies: pkg.manifest.proxies.filter(proxy => !overlayIds.has(proxy.id)) } };
  const avatar = new HumanAvatar(pkg);
  const skinMaterial = avatar.body?.material;
  if (skinMaterial && !Array.isArray(skinMaterial)) { skinMaterial.roughness = 0.68; skinMaterial.metalness = 0; }
  let integratedAnatomy = null;
  let currentGender = gender;
  const tattooManager = new TattooLayerManager(avatar);
  const smartFitEngine = new SmartFitEngine(avatar);
  // Keep HumanForge's clothing occlusion mask. The anatomy updater removes only its own
  // seam triangles and appends the fitted anatomy to this same body geometry.
  const applyBodySurfaceMasks = () => {
    const geometry=avatar.body?.geometry;
    if(!geometry) return false;
    if (integratedAnatomy) {
      try { return integratedAnatomy.update(config, currentGender); }
      catch (error) {
        console.warn('SWORD STUDIO: fallo al actualizar la anatomía integrada; se conserva la malla base.', error);
        integratedAnatomy = null;
      }
    }
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    return true;
  };
  // Keep garment draw order consistent with the wardrobe stack. Depth testing stays
  // enabled so the order never makes hidden surfaces paint over genuinely closer ones.
  const wardrobeRenderPriority = {
    underwearBottom: 10, underwearTop: 10, stockings: 20, garters: 25, corsets: 25,
    tops: 30, pants: 30, skirts: 30, dresses: 30, outfit: 30,
    shoes: 40, gloves: 45, hats: 50, headwear: 50,
    glasses: 60, facialHair: 60, jewelry: 70, nails: 80,
  };
  const applyWardrobeRenderLayers = () => {
    const proxies=pkg.manifest.proxies||[];
    avatar.group.traverse(object=>{
      if(!object.isMesh || object===avatar.body) return;
      const tags=[object.name,object.userData?.proxyId,object.userData?.assetId,object.userData?.id]
        .filter(Boolean).map(String);
      const proxy=proxies.find(item=>tags.some(tag=>tag===item.id || tag.toLowerCase().includes(item.id.toLowerCase())));
      if(!proxy) return;
      const priority=wardrobeRenderPriority[proxy.category];
      if(priority===undefined) return;
      object.renderOrder=10+priority;
      const materials=Array.isArray(object.material)?object.material:[object.material];
      for(const material of materials){
        if(!material) continue;
        material.depthTest=true;
        material.needsUpdate=true;
      }
    });
  };
  const veryLowMemory = typeof navigator !== 'undefined' && Number(navigator.deviceMemory || 0) > 0 && Number(navigator.deviceMemory) <= 1;
  avatar.textureSize = veryLowMemory ? '512' : '1k';
  avatar.anisotropy = veryLowMemory ? 1 : 2;
  avatar.normalMaps = true;
  const labels = {
    body: 'Cuerpo', face: 'Rostro', skin: 'Piel', eyes: 'Ojos', brows: 'Cejas',
    nose: 'Nariz', mouth: 'Boca', ears: 'Orejas', hair: 'Cabello',
    outfit: 'Ropa', shoes: 'Calzado', hat: 'Sombreros', headwear: 'Accesorios de cabeza',
    age: 'Edad', weight: 'Complexión', muscle: 'Musculatura', height: 'Estatura',
    proportions: 'Proporciones', cupSize: 'Busto', firmness: 'Firmeza',
    headWidth: 'Anchura de cabeza', headHeight: 'Altura de cabeza', headDepth: 'Profundidad de cabeza',
    faceFat: 'Volumen facial', headOval: 'Rostro ovalado', headRound: 'Rostro redondeado',
    headSquare: 'Rostro cuadrado', headHeart: 'Rostro corazón', foreheadHeight: 'Altura de frente',
    foreheadSlope: 'Inclinación de frente', jaw: 'Mandíbula', chinWidth: 'Anchura de mentón',
    chinHeight: 'Altura de mentón', chinProminence: 'Proyección del mentón',
    cheekBones: 'Pómulos', cheekVolume: 'Volumen de mejillas', eyeSize: 'Tamaño de ojos',
    eyeOpening: 'Apertura de ojos', eyeSpacing: 'Separación de ojos', eyeHeight: 'Altura de ojos',
    eyeTilt: 'Inclinación de ojos', eyeFold: 'Pliegue de párpado', browHeight: 'Altura de cejas',
    browAngle: 'Ángulo de cejas', browDepth: 'Profundidad de cejas', noseWidth: 'Anchura de nariz',
    noseLength: 'Longitud de nariz', noseDepth: 'Proyección de nariz', noseBridge: 'Puente nasal',
    noseHump: 'Giba nasal', noseTip: 'Orientación de punta', noseTipWidth: 'Anchura de punta',
    nostrils: 'Anchura de fosas nasales', noseFlare: 'Apertura de fosas nasales',
    mouthWidth: 'Anchura de boca', mouthHeight: 'Altura de boca', upperLip: 'Labio superior',
    lowerLip: 'Labio inferior', cupidsBow: 'Arco de Cupido', mouthCorners: 'Comisuras',
    mouthDepth: 'Profundidad de boca', dimples: 'Hoyuelos', earSize: 'Tamaño de orejas',
    earAngle: 'Ángulo de orejas', earLobe: 'Lóbulo', earPointed: 'Orejas puntiagudas',
    neckWidth: 'Anchura de cuello', neckLength: 'Longitud de cuello', shoulders: 'Hombros',
    chest: 'Pecho', waist: 'Cintura', hips: 'Caderas', vShape: 'Forma en V',
    belly: 'Abdomen', buttocks: 'Glúteos', tone: 'Tono de piel', color: 'Color',
    style: 'Estilo', lashes: 'Pestañas', none: 'Ninguno',
  };
  const makeEditor = (bodyType) => {
    const editor = createHumanEditor(editorPackage, {
      gender: bodyType,
      detailRange: 0.8,
      sections: ['body', 'face', 'skin', 'eyes', 'brows', 'nose', 'mouth', 'ears', 'hair', 'outfit', 'hat', 'headwear'],
      labels,
    });
    const hairStyle = editor.sections.find(section => section.id === 'hair')?.controls.find(control => control.id === 'style');
    for (const option of hairStyle?.options || []) {
      const proxy = pkg.manifest.proxies.find(item => item.kind === 'hair' && item.id === option.id && hairIds.has(item.id));
      if (proxy) option.label = HAIR_LABELS[proxy.id] || option.label;
      if (proxy?.preview) {
        const relative = proxy.preview.startsWith('hair/') ? proxy.preview.slice(5) : proxy.preview;
        option.preview = `${HAIR_ASSET_BASE}/${relative}`;
      }
    }
    return editor;
  };
  const normalize = (nextConfig, activeEditor) => {
    const normalized = activeEditor.normalize(nextConfig);
    // HumanForge restores a casual outfit and shoes when clothes is empty.
    // Use the explicitly requested list so a new character can genuinely start unclothed
    // (or in the selected removable underwear) instead of silently restoring those defaults.
    const requestedClothes = Array.isArray(nextConfig.clothes) ? nextConfig.clothes : normalized.clothes;
    normalized.clothes = normalizeWardrobeSelection(requestedClothes, pkg.manifest.proxies);
    normalized.nailsColor = nextConfig.nailsColor || '#e9bfc0';
    normalized.makeup = { enabled:true, maskStyle:'natural', lipstick:'#a83e55', eyeshadow:'#76506f', eyeliner:'#25212a', blush:'#c87878', lashes:'#211d20', intensity:.78, ...(nextConfig.makeup || normalized.makeup || {}) };
    normalized.tattoos = (Array.isArray(nextConfig.tattoos) ? nextConfig.tattoos : (Array.isArray(normalized.tattoos) ? normalized.tattoos : [])).filter(layer => !!layer?.image || !!layer?.design || !!layer?.imageRef);
    return normalized;
  };
  let editor = makeEditor(gender);
  const defaultUnderwear = gender === 'female'
    ? ['punkduck_sport_bra', 'punkduck_sport_briefs'].filter(id => wardrobeIds.has(id))
    : [];
  // New female characters always receive removable underwear overlays. If a saved
  // project already has clothing, preserve it and add only missing underwear slots.
  const initialConfig = savedConfig ? { ...savedConfig } : { ...editor.initial };
  if (gender === 'female') {
    const initialClothes = Array.isArray(initialConfig.clothes) ? [...initialConfig.clothes] : [];
    const hasTop = initialClothes.some(id => pkg.manifest.proxies.find(proxy => proxy.id === id)?.category === 'underwearTop');
    const hasBottom = initialClothes.some(id => pkg.manifest.proxies.find(proxy => proxy.id === id)?.category === 'underwearBottom');
    if (!hasTop && defaultUnderwear[0]) initialClothes.push(defaultUnderwear[0]);
    if (!hasBottom && defaultUnderwear[1]) initialClothes.push(defaultUnderwear[1]);
    initialConfig.clothes = initialClothes;
  } else if (!Array.isArray(initialConfig.clothes)) {
    initialConfig.clothes = [];
  }
  let config = normalize(initialConfig, editor);
  let makeupTargetCount=0;
  let makeupMesh=null;
  const applyMakeup = () => {
    const makeup=config.makeup||{};
    const body=avatar.body;
    const geometry=body?.geometry;
    const position=geometry?.getAttribute('position');
    let matched=0;
    const enabled=makeup.enabled!==false;
    const intensity=Math.max(0,Math.min(1,Number(makeup.intensity??.78)));
    if(makeupMesh){
      avatar.group.remove(makeupMesh);
      makeupMesh.geometry?.dispose();
      makeupMesh.material?.map?.dispose();
      makeupMesh.material?.dispose();
      makeupMesh=null;
    }
    if(position&&body){
      geometry.computeBoundingBox();
      const box=geometry.boundingBox;
      if(box){
        const width=Math.max(.001,box.max.x-box.min.x);
        const height=Math.max(.001,box.max.y-box.min.y);
        const headHeight=height*.19;
        const headBottom=box.max.y-headHeight;
        const centerX=(box.min.x+box.max.x)*.5;
        const normals=geometry.getAttribute('normal')||(()=>{geometry.computeVertexNormals();return geometry.getAttribute('normal');})();
        let positiveFront=0,negativeFront=0;
        for(let i=0;i<position.count;i++){
          const y=(position.getY(i)-headBottom)/headHeight;
          const x=(position.getX(i)-centerX)/width;
          if(y<.06||y>.98||Math.abs(x)>.19)continue;
          const nz=normals.getZ(i);
          if(nz>.22)positiveFront+=nz;
          else if(nz<-.22)negativeFront-=nz;
        }
        const frontSign=positiveFront>=negativeFront?1:-1;
        const faceXs=[],faceYs=[],faceDepths=[];
        for(let i=0;i<position.count;i++){
          const y=(position.getY(i)-headBottom)/headHeight;
          const x=(position.getX(i)-centerX)/width;
          const facing=normals.getZ(i)*frontSign;
          if(y<.06||y>.98||Math.abs(x)>.19||facing<.30)continue;
          faceXs.push(position.getX(i));
          faceYs.push(position.getY(i));
          faceDepths.push(position.getZ(i)*frontSign);
        }
        const quantile=(values,q)=>{
          if(!values.length)return NaN;
          const sorted=[...values].sort((a,b)=>a-b);
          return sorted[Math.min(sorted.length-1,Math.max(0,Math.floor((sorted.length-1)*q)))];
        };
        const faceLeft=quantile(faceXs,.035),faceRight=quantile(faceXs,.965);
        const faceBottom=quantile(faceYs,.035),faceTop=quantile(faceYs,.965);
        const faceCenterX=(faceLeft+faceRight)*.5;
        const faceHeight=Math.max(.001,faceTop-faceBottom);
        const faceWidth=Math.max(.001,faceRight-faceLeft);
        const faceFront=quantile(faceDepths,.98);
        const faceReady=Number.isFinite(faceLeft)&&Number.isFinite(faceRight)&&Number.isFinite(faceBottom)&&Number.isFinite(faceTop)&&Number.isFinite(faceFront)&&faceWidth>width*.035&&faceHeight>headHeight*.25;
        const look=makeup.maskStyle||'natural';
        const looks={
          natural:{shadow:.50,liner:.58,blush:.27,lip:.70,lashes:.58,shadowWidth:.17,shadowHeight:.070,wing:.025},
          rose:{shadow:.60,liner:.62,blush:.42,lip:.86,lashes:.68,shadowWidth:.18,shadowHeight:.075,wing:.035},
          smoky:{shadow:.96,liner:.96,blush:.25,lip:.62,lashes:.96,shadowWidth:.23,shadowHeight:.105,wing:.065},
          pinup:{shadow:.36,liner:1,blush:.24,lip:1,lashes:.92,shadowWidth:.16,shadowHeight:.060,wing:.12},
          glam:{shadow:.88,liner:.90,blush:.34,lip:.90,lashes:.95,shadowWidth:.22,shadowHeight:.090,wing:.085}
        };
        const style=looks[look]||looks.natural;
        if(enabled&&faceReady){
          const canvas=document.createElement('canvas');
          canvas.width=1024;canvas.height=1024;
          const ctx=canvas.getContext('2d');
          if(ctx){
            const rgba=(hex,alpha)=>{
              const raw=String(hex||'#805060').replace('#','');
              const value=raw.length===3?raw.split('').map(x=>x+x).join(''):raw;
              const number=parseInt(value,16)||0;
              return 'rgba('+((number>>16)&255)+','+((number>>8)&255)+','+(number&255)+','+Math.max(0,Math.min(1,alpha))+')';
            };
            const mapX=x=>512+x*420;
            const mapY=y=>1024*(.93-y*.86);
            const softEllipse=(x,y,rx,ry,color,alpha)=>{
              if(alpha<=.001)return;
              const cx=mapX(x),cy=mapY(y);
              ctx.save();ctx.translate(cx,cy);ctx.scale(rx,ry);
              const gradient=ctx.createRadialGradient(0,0,.05,0,0,1);
              gradient.addColorStop(0,rgba(color,alpha));
              gradient.addColorStop(.55,rgba(color,alpha*.72));
              gradient.addColorStop(1,rgba(color,0));
              ctx.fillStyle=gradient;ctx.beginPath();ctx.arc(0,0,1,0,Math.PI*2);ctx.fill();ctx.restore();
            };
            // Soft, face-fitted cosmetic masks: the decal is projected onto the
            // detected facial surface instead of painting body-wide vertex regions.
            for(const side of [-1,1]){
              const eyeX=side*.30,eyeY=.665;
              softEllipse(eyeX,eyeY,style.shadowWidth*420,style.shadowHeight*420,makeup.eyeshadow||'#76506f',intensity*style.shadow*.76);
              const ex=mapX(eyeX),ey=mapY(.635);
              ctx.save();ctx.strokeStyle=rgba(makeup.eyeliner||'#25212a',intensity*style.liner);ctx.lineWidth=5;ctx.lineCap='round';ctx.lineJoin='round';
              ctx.beginPath();ctx.moveTo(ex-62,ey+5);ctx.bezierCurveTo(ex-30,ey-7,ex+27,ey-8,ex+62,ey+2);ctx.stroke();
              const wingLength=14+style.wing*250;
              ctx.beginPath();ctx.moveTo(ex+side*58,ey+2);ctx.lineTo(ex+side*(58+wingLength),ey-7-style.wing*38);ctx.stroke();
              ctx.strokeStyle=rgba(makeup.lashes||'#211d20',intensity*style.lashes);ctx.lineWidth=2.2;
              for(let lash=-3;lash<=3;lash++){
                const lx=ex+lash*15;
                ctx.beginPath();ctx.moveTo(lx,ey+2);ctx.quadraticCurveTo(lx+side*2,ey-5,lx+side*(5+Math.abs(lash)*1.4),ey-13-Math.max(0,3-Math.abs(lash))*2);ctx.stroke();
              }
              ctx.restore();
              softEllipse(side*.53,.425,72,56,makeup.blush||'#c87878',intensity*style.blush*.76);
            }
            // Lip silhouette with a cupid's bow and a softer lower-lip highlight.
            const lipX=mapX(0),lipY=mapY(.245);
            ctx.save();ctx.fillStyle=rgba(makeup.lipstick||'#a83e55',intensity*style.lip);
            ctx.beginPath();ctx.moveTo(lipX-82,lipY);
            ctx.bezierCurveTo(lipX-55,lipY-24,lipX-28,lipY-31,lipX-9,lipY-17);
            ctx.bezierCurveTo(lipX,lipY-11,lipX+9,lipY-17,lipX+28,lipY-31);
            ctx.bezierCurveTo(lipX+55,lipY-24,lipX+75,lipY-12,lipX+82,lipY);
            ctx.bezierCurveTo(lipX+58,lipY+28,lipX+25,lipY+31,lipX,lipY+23);
            ctx.bezierCurveTo(lipX-25,lipY+31,lipX-58,lipY+28,lipX-82,lipY);ctx.closePath();ctx.fill();
            ctx.fillStyle=rgba('#ffffff',intensity*.12);ctx.beginPath();ctx.ellipse(lipX,lipY+9,35,6,0,0,Math.PI*2);ctx.fill();ctx.restore();
            const texture=new CanvasTexture(canvas);
            texture.colorSpace=SRGBColorSpace;
            texture.anisotropy=Math.min(4,avatar.anisotropy||1);
            const material=new MeshStandardMaterial({map:texture,transparent:true,alphaTest:.003,depthWrite:false,side:DoubleSide,roughness:.82,metalness:0,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
            body.updateMatrixWorld(true);
            const localPosition=new Vector3(faceCenterX,faceBottom+faceHeight*.5,frontSign*(faceFront+.008));
            const worldPosition=body.localToWorld(localPosition);
            const bodyQuaternion=body.getWorldQuaternion(new Quaternion());
            const worldNormal=new Vector3(0,0,frontSign).applyQuaternion(bodyQuaternion).normalize();
            const worldQuaternion=new Quaternion().setFromUnitVectors(new Vector3(0,0,1),worldNormal);
            const rotation=new Euler().setFromQuaternion(worldQuaternion);
            const worldScale=body.getWorldScale(new Vector3());
            const size=new Vector3(faceWidth*1.12*worldScale.x,faceHeight*1.12*worldScale.y,Math.max(faceHeight*.55,height*.025)*worldScale.z);
            try {
              const decalGeometry=new DecalGeometry(body,worldPosition,rotation,size);
              makeupMesh=new Mesh(decalGeometry,material);
              makeupMesh.name='SWORD-FACE-MAKEUP';
              makeupMesh.renderOrder=5;
              makeupMesh.frustumCulled=false;
              makeupMesh.userData={swordStudioMakeup:true,maskStyle:look};
              avatar.group.add(makeupMesh);
              matched=5;
            } catch(error) {
              texture.dispose();
              material.dispose();
              console.warn('SWORD STUDIO: no se pudo proyectar la máscara de maquillaje sobre este rostro.',error);
            }
          }
        }
        // Breast surface detail remains independent from face makeup and follows
        // the female torso geometry even when cosmetic layers are disabled.
        if(config.gender===0||config.gender==='female'){
          const base=geometry.userData.swordStudioMakeupBaseColors||(()=>{
            const existing=geometry.getAttribute('color');
            const values=new Float32Array(position.count*3);
            for(let i=0;i<position.count;i++){
              if(existing){values[i*3]=existing.getX(i);values[i*3+1]=existing.getY(i);values[i*3+2]=existing.getZ(i);}
              else values[i*3]=values[i*3+1]=values[i*3+2]=1;
            }
            geometry.userData.swordStudioMakeupBaseColors=values;
            return values;
          })();
          const colors=new Float32Array(base);
          const areolaColor=new Color('#a66b68');
          const nippleColor=new Color('#87504e');
          const breastY=.728,breastHalfWidth=.066,areolaRadiusX=.027,areolaRadiusY=.023;
          const detailStrength=Math.max(.5,Math.min(1.4,Number(config.breastDetailIntensity??1.05)));
          for(let i=0;i<position.count;i++){
            const bodyY=(position.getY(i)-box.min.y)/height;
            if(bodyY<.665||bodyY>.795)continue;
            const bodyX=(position.getX(i)-centerX)/width;
            const facing=Math.max(0,Math.min(1,(normals.getZ(i)*frontSign-.12)/.58));
            if(facing<=.08)continue;
            let r=colors[i*3],g=colors[i*3+1],b=colors[i*3+2];
            for(const side of [-1,1]){
              const dx=(bodyX-side*breastHalfWidth)/areolaRadiusX;
              const dy=(bodyY-breastY)/areolaRadiusY;
              const radius=Math.sqrt(dx*dx+dy*dy);
              const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
              const areola=smooth(1.25,.58,radius)*.34*detailStrength*facing;
              const center=smooth(.70,.10,radius)*.44*detailStrength*facing;
              const rim=Math.max(0,1-Math.abs(radius-.86)/.24)*.055*detailStrength*facing;
              const a=Math.min(.46,areola),n=Math.min(.52,center);
              r=r*(1-a)+areolaColor.r*a;g=g*(1-a)+areolaColor.g*a;b=b*(1-a)+areolaColor.b*a;
              r=r*(1-n)+nippleColor.r*n;g=g*(1-n)+nippleColor.g*n;b=b*(1-n)+nippleColor.b*n;
              r=Math.min(1,r+rim);g=Math.min(1,g+rim*.72);b=Math.min(1,b+rim*.68);
            }
            colors[i*3]=r;colors[i*3+1]=g;colors[i*3+2]=b;
          }
          geometry.setAttribute('color',new Float32BufferAttribute(colors,3));
          const materials=Array.isArray(body.material)?body.material:[body.material];
          for(const material of materials){if(material){material.vertexColors=true;material.needsUpdate=true;}}
        }
      }
    }
    // Preserve dedicated facial materials if a future base model supplies them.
    const targets=[['lipstick',/lip|labial|mouthcolor/i],['eyeshadow',/eyeshadow|eye.?shadow/i],['eyeliner',/eyeliner|eye.?liner/i],['blush',/blush|rouge/i],['lashes',/lash|eyelash/i]];
    avatar.group.traverse(object=>{
      if(!object.isMesh||object===body||object===makeupMesh)return;
      const meshName=String(object.name||'');
      const materials=Array.isArray(object.material)?object.material:[object.material];
      for(const material of materials){
        if(!material?.color)continue;
        if(!material.userData)material.userData={};
        if(!material.userData.swordStudioMakeupBase)material.userData.swordStudioMakeupBase=material.color.clone();
        material.color.copy(material.userData.swordStudioMakeupBase);
        if(!enabled)continue;
        const target=targets.find(([key,pattern])=>pattern.test(String(material.name||'')+' '+meshName));
        if(!target)continue;
        material.color.lerp(new Color(makeup[target[0]]||'#805060'),intensity);
        material.needsUpdate=true;
        matched++;
      }
    });
    makeupTargetCount=matched;
    return matched;
  };
  const applyNailColor = () => {
    const color = config.nailsColor || '#e9bfc0';
    const activeNailIds=(config.clothes||[]).filter(id=>{
      const proxy=pkg.manifest.proxies.find(item=>item.id===id);
      return proxy?.category==='nails';
    });
    avatar.group.traverse(object => {
      if (!object.isMesh) return;
      const tags=[object.name,object.userData?.proxyId,object.userData?.assetId,object.userData?.id]
        .filter(Boolean).map(String);
      const isNailMesh=/nails?|fingernails?|toenails?/i.test(tags.join(' ')) ||
        activeNailIds.some(id=>tags.some(tag=>tag===id || tag.toLowerCase().includes(id.toLowerCase())));
      if(!isNailMesh) return;
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      for (const material of materials) {
        if (!material?.color) continue;
        material.color.set(color);
        material.needsUpdate=true;
      }
    });
  };
  await avatar.setConfig(config);
  try {
    integratedAnatomy = await loadIntegratedAnatomy({ avatar, pkg, config, gender, evaluateShape });
    applyBodySurfaceMasks();
  } catch (error) {
    integratedAnatomy = null;
    console.warn('SWORD STUDIO: no se pudo integrar la anatomía hm08; se conserva el cuerpo base.', error);
  }
  applyWardrobeRenderLayers();
  applyNailColor();
  applyMakeup();
  await tattooManager.setLayers(config.tattoos);
  const setGender = async (nextGender) => {
    editor = makeEditor(nextGender);
    const compatibleWardrobe = new Set(pkg.manifest.proxies.filter(proxy => wardrobeIds.has(proxy.id) && ((proxy.assetFit || fitForId(proxy.id)) === 'unisex' || (proxy.assetFit || fitForId(proxy.id)) === nextGender)).map(proxy => proxy.id));
    let compatibleClothes = config.clothes.filter(id => !wardrobeIds.has(id) || compatibleWardrobe.has(id));
    if (nextGender === 'female') {
      const hasUnderwearTop = compatibleClothes.some(id => pkg.manifest.proxies.find(p => p.id === id)?.category === 'underwearTop');
      const hasUnderwearBottom = compatibleClothes.some(id => pkg.manifest.proxies.find(p => p.id === id)?.category === 'underwearBottom');
      if (!hasUnderwearTop && wardrobeIds.has('wolgade_female_top_01')) compatibleClothes.push('wolgade_female_top_01');
      if (!hasUnderwearBottom && wardrobeIds.has('wolgade_female_panties_01')) compatibleClothes.push('wolgade_female_panties_01');
    }
    currentGender = nextGender;
    config = normalize({ ...config, gender: nextGender === 'male' ? 1 : 0, clothes: compatibleClothes }, editor);
    await avatar.setConfig(config);
    applyBodySurfaceMasks();
    applyWardrobeRenderLayers();
    applyNailColor();
    applyMakeup();
    await tattooManager.setLayers(config.tattoos);
    return { editor, config };
  };
  const setConfig = async (nextConfig) => {
    config = normalize(nextConfig, editor);
    await avatar.setConfig(config);
    applyBodySurfaceMasks();
    applyWardrobeRenderLayers();
    applyNailColor();
    applyMakeup();
    await tattooManager.setLayers(config.tattoos);
    return config;
  };
  return {
    root: avatar.group,
    avatar,
    pkg,
    manifest: pkg.manifest,
    getFacialHair: () => pkg.manifest.proxies.filter(proxy => faceHairIds.has(proxy.id)).map(proxy => ({ ...proxy, label: FACEHAIR_LABELS[proxy.id] || proxy.id, preview: proxy.preview ? `${FACEHAIR_ASSET_BASE}/${(proxy.preview.startsWith('facehair/') ? proxy.preview.slice(9) : proxy.preview)}` : null })),
    getWardrobe: () => pkg.manifest.proxies.filter(proxy => wardrobeIds.has(proxy.id)).map(proxy => ({ ...proxy, categoryLabel: WARDROBE_CATEGORY_LABELS[proxy.category] || 'Accesorios', label: WARDROBE_LABELS[proxy.id] || proxy.label || proxy.id, fit: proxy.assetFit || fitForId(proxy.id), preview: proxy.preview ? `${WARDROBE_ASSET_BASE}/${(proxy.preview.startsWith('wardrobe/') ? proxy.preview.slice(9) : proxy.preview)}` : null })),
    getEditor: () => editor,
    getConfig: () => config,
    getMakeupTargetCount: () => makeupTargetCount,
    smartFit: () => smartFitEngine.analyzeAndFit(config.clothes, pkg.manifest.proxies),
    resetSmartFit: () => smartFitEngine.reset(config.clothes),
    setGender,
    setConfig,
    addTattoo: async (layer) => { const next = { ...config, tattoos: [...(config.tattoos || []), { ...layer, id: layer.id || 'tattoo-' + Date.now() }] }; await setConfig(next); return config.tattoos; },
    setTattooLocked: async (id, locked) => { await setConfig({ ...config, tattoos: (config.tattoos || []).map(layer => layer.id === id ? { ...layer, locked: !!locked } : layer) }); return config.tattoos; },
    removeTattoo: async (id) => { const layer=(config.tattoos||[]).find(item=>item.id===id); if(layer?.locked) return config.tattoos; await setConfig({ ...config, tattoos: (config.tattoos || []).filter(layer => layer.id !== id) }); return config.tattoos; },
    getTattoos: () => config.tattoos || [],
  };
}
