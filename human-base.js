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
import { BagAccessoryManager } from './bag-accessories.js';
import { WardrobeOcclusionEngine } from './wardrobe-occlusion.js';

export const HUMAN_ASSET_BASE = 'https://cdn.jsdelivr.net/gh/abdulrehman043/humanforge@b629cbc9106f0565c909c4fa15cd91e5c98b38cf/assets/human';
export const HAIR_ASSET_BASE = './assets/hair';
export const FACEHAIR_ASSET_BASE = './assets/facehair';
export const WARDROBE_ASSET_BASE = './assets/wardrobe';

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
  let bagCatalog=[];
  try{
    const response=await fetch('./assets/accessories/manifest.json',{cache:'force-cache'});
    if(response.ok){
      const accessoryManifest=await response.json();
      if(Array.isArray(accessoryManifest.proxies))bagCatalog=accessoryManifest.proxies;
    }
  }catch(error){console.warn('SWORD STUDIO: no se pudo cargar el catálogo de bolsos.',error);}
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
    if (texture.userData?.swordStudioNeutralHair) return texture;
    if (neutralHairCache.has(texture)) return neutralHairCache.get(texture);
    const source = texture.image;
    const width = source.width || source.videoWidth || 0;
    const height = source.height || source.videoHeight || 0;
    if (!width || !height) return texture;
    const canvas = document.createElement('canvas');
    canvas.width = width; canvas.height = height;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) return texture;
    try{
      context.drawImage(source, 0, 0, width, height);
      const pixels = context.getImageData(0, 0, width, height);
      for (let i = 0; i < pixels.data.length; i += 4) {
        const luminance = pixels.data[i] * 0.299 + pixels.data[i + 1] * 0.587 + pixels.data[i + 2] * 0.114;
        const neutralValue=Math.round((.72+(luminance/255)*.28)*255);
        pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = neutralValue;
      }
      context.putImageData(pixels, 0, 0);
    }catch(error){console.warn('SWORD STUDIO: no se pudo neutralizar la textura del cabello.',error);return texture;}
    const neutral = texture.clone();
    neutral.image = canvas;
    neutral.userData={...(texture.userData||{}),swordStudioNeutralHair:true};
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
    const isHairTexture = /hair|cabello/i.test(key);
    // Never grayscale-normalize a normal map: doing so destroys its RGB tangent directions and flattens hair relief.
    return isHairTexture && !/_n(?:\.|$)/i.test(key) ? request.then(neutralizeHairTexture) : request;
  };
  const overlayIds = new Set([...faceHairIds, ...wardrobeIds]);
  const editorPackage = { ...pkg, manifest: { ...pkg.manifest, proxies: pkg.manifest.proxies.filter(proxy => !overlayIds.has(proxy.id)) } };
  const avatar = new HumanAvatar(pkg);
  const bagManager = new BagAccessoryManager(avatar, bagCatalog);
  const skinMaterials = (Array.isArray(avatar.body?.material) ? avatar.body.material : [avatar.body?.material]).filter(Boolean);
  // Subtle procedural micro-relief: fine, irregular pores and low-amplitude grain.
  // It deliberately avoids large/high-contrast dots so the skin never reads as
  // strawberry texture. The small 256px map is cheap enough for mobile previews.
  const makeSkinMicrodetail = () => {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 256;
    const context = canvas.getContext('2d');
    if (!context) return null;
    const image = context.createImageData(256, 256);
    let seed = 0x51a7;
    const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    for (let i = 0; i < image.data.length; i += 4) {
      const grain = Math.round((random() - .5) * 7);
      const value = 128 + grain;
      image.data[i] = image.data[i + 1] = image.data[i + 2] = value;
      image.data[i + 3] = 255;
    }
    context.putImageData(image, 0, 0);
    // Sparse, tiny pore depressions with softened edges, not polka-dot spots.
    for (let i = 0; i < 520; i++) {
      const x = random() * 256, y = random() * 256;
      const radius = .35 + random() * .65;
      const shade = 119 + Math.round(random() * 8);
      const gradient = context.createRadialGradient(x, y, 0, x, y, radius * 1.8);
      gradient.addColorStop(0, `rgba(${shade},${shade},${shade},.42)`);
      gradient.addColorStop(1, `rgba(128,128,128,0)`);
      context.fillStyle = gradient;
      context.beginPath(); context.arc(x, y, radius * 1.8, 0, Math.PI * 2); context.fill();
    }
    const texture = new CanvasTexture(canvas);
    texture.wrapS = texture.wrapT = 1000;
    texture.repeat.set(3, 3);
    texture.generateMipmaps = true;
    texture.needsUpdate = true;
    return texture;
  };
  const skinMicrodetail = makeSkinMicrodetail();
  for (const material of skinMaterials) {
    material.roughness = Math.max(Number(material.roughness) || 0, .74);
    material.metalness = 0;
    if (skinMicrodetail && !material.bumpMap) {
      material.bumpMap = skinMicrodetail;
      material.bumpScale = .0018;
    }
    material.needsUpdate = true;
  }
  let integratedAnatomy = null;
  let anatomyDiagnostics = null;
  let currentGender = gender;
  const tattooManager = new TattooLayerManager(avatar);
  const smartFitEngine = new SmartFitEngine(avatar);
  const occlusionEngine = new WardrobeOcclusionEngine(avatar, tattooManager, bagManager);
  const applyWardrobeOcclusion = () => occlusionEngine.apply(config.clothes, pkg.manifest.proxies);
  // The anatomy updater edits only its seam triangles and appends fitted anatomy
  // to the body geometry. Garment occlusion is handled separately by WardrobeOcclusionEngine.
  const applyBodySurfaceMasks = () => {
    const geometry=avatar.body?.geometry;
    if(!geometry) return false;
    if (integratedAnatomy) {
      try {
        anatomyDiagnostics = integratedAnatomy.update(config, currentGender);
        if (location.hostname === '127.0.0.1' || location.hostname === 'localhost') {
          console.info('SWORD_ANATOMY_DIAG', JSON.stringify({ ...anatomyDiagnostics, bodyIndexCount: geometry.index?.count || 0, vertexCount: geometry.getAttribute('position')?.count || 0 }));
        }
        return anatomyDiagnostics;
      }
      catch (error) {
        console.warn('SWORD STUDIO: fallo al actualizar la anatomía integrada; se conserva la malla base.', error);
        integratedAnatomy = null;
        anatomyDiagnostics = { error: error?.message || String(error) };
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
        // A small layer-dependent polygon offset prevents underwear and hosiery
        // from z-fighting through outer fabric where two garment surfaces nearly coincide.
        material.polygonOffset=true;
        material.polygonOffsetFactor=-Math.max(1,priority/12);
        material.polygonOffsetUnits=-1;
        // Blended fabrics must not write a solid depth layer: otherwise the bust
        // and skin behind sheer cloth vanish even while the garment is transparent.
        // Keep depth writing for opaque and alpha-tested cutout materials only.
        const blended = material.transparent === true || Number(material.opacity ?? 1) < .999 || Number(material.transmission || 0) > 0;
        material.depthWrite = blended ? false : true;
        // Do not force alphaTest on blended fabric: it destroys soft transparency.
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
    normalized.hairColor = typeof nextConfig.hairColor === 'string' ? nextConfig.hairColor : (typeof normalized.hairColor === 'string' ? normalized.hairColor : '#3b2a1e');
    normalized.hairColorMode = ['solid','bicolor','multicolor'].includes(nextConfig.hairColorMode) ? nextConfig.hairColorMode : 'solid';
    normalized.hairColorSecondary = nextConfig.hairColorSecondary || '#d16f9b';
    normalized.hairColorAccent = nextConfig.hairColorAccent || '#7650a8';
    normalized.accessories = Array.isArray(nextConfig.accessories) ? [...new Set(nextConfig.accessories)] : [];
    normalized.makeup = { enabled:true, maskStyle:'natural', lipstick:'#a83e55', eyeshadow:'#76506f', eyeliner:'#25212a', blush:'#c87878', lashes:'#211d20', intensity:.78, ...(nextConfig.makeup || normalized.makeup || {}) };
    normalized.anatomyMode = ['female','male','none'].includes(nextConfig.anatomyMode) ? nextConfig.anatomyMode : ((nextConfig.gender === 1 || nextConfig.gender === 'male') ? 'male' : 'female');
    const tattooIds = new Set();
    normalized.tattoos = (Array.isArray(nextConfig.tattoos) ? nextConfig.tattoos : (Array.isArray(normalized.tattoos) ? normalized.tattoos : []))
      .filter(layer => !!layer?.image || !!layer?.design || !!layer?.imageRef)
      .map((layer,index) => {
        let id=String(layer.id||'').trim();
        if(!id || tattooIds.has(id)) id='tattoo-'+Date.now()+'-'+index+'-'+Math.random().toString(36).slice(2);
        tattooIds.add(id);
        return {...layer,id};
      });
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
  let makeupLandmarks=null;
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
        // Exclude the appended genital vertex blocks from facial and breast
        // landmark detection. They share this BufferGeometry but are not torso skin.
        const surfaceVertexCount=integratedAnatomy?.bodyVertexCount||position.count;
        const width=Math.max(.001,box.max.x-box.min.x);
        const height=Math.max(.001,box.max.y-box.min.y);
        const headHeight=height*.19;
        const headBottom=box.max.y-headHeight;
        const centerX=(box.min.x+box.max.x)*.5;
        const normals=geometry.getAttribute('normal')||(()=>{geometry.computeVertexNormals();return geometry.getAttribute('normal');})();
        let positiveFront=0,negativeFront=0;
        for(let i=0;i<surfaceVertexCount;i++){
          const y=(position.getY(i)-headBottom)/headHeight;
          const x=(position.getX(i)-centerX)/width;
          if(y<.06||y>.98||Math.abs(x)>.19)continue;
          const nz=normals.getZ(i);
          if(nz>.22)positiveFront+=nz;
          else if(nz<-.22)negativeFront-=nz;
        }
        const frontSign=positiveFront>=negativeFront?1:-1;
        const faceXs=[],faceYs=[];
        for(let i=0;i<surfaceVertexCount;i++){
          const y=(position.getY(i)-headBottom)/headHeight;
          const x=(position.getX(i)-centerX)/width;
          const facing=normals.getZ(i)*frontSign;
          if(y<.06||y>.98||Math.abs(x)>.19||facing<.30)continue;
          faceXs.push(position.getX(i));
          faceYs.push(position.getY(i));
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
        const faceReady=Number.isFinite(faceLeft)&&Number.isFinite(faceRight)&&Number.isFinite(faceBottom)&&Number.isFinite(faceTop)&&faceWidth>width*.035&&faceHeight>headHeight*.25;
        const base=geometry.userData.swordStudioMakeupBaseColors||(()=>{
          const existing=geometry.getAttribute('color');
          const values=new Float32Array(position.count*3);
          // Anatomy vertices are appended to this geometry after the original body.
          // Initialize their vertex-color multiplier to white; zero-filled entries
          // turn the integrated skin completely black whenever makeup enables vertexColors.
          values.fill(1);
          for(let i=0;i<surfaceVertexCount;i++){
            if(existing){values[i*3]=existing.getX(i);values[i*3+1]=existing.getY(i);values[i*3+2]=existing.getZ(i);}
            else values[i*3]=values[i*3+1]=values[i*3+2]=1;
          }
          geometry.userData.swordStudioMakeupBaseColors=values;
          return values;
        })();
        const colors=new Float32Array(base);
        const blend=(index,color,alpha)=>{
          const a=Math.max(0,Math.min(.82,alpha));
          if(a<=.001)return;
          const offset=index*3;
          colors[offset]=colors[offset]*(1-a)+color.r*a;
          colors[offset+1]=colors[offset+1]*(1-a)+color.g*a;
          colors[offset+2]=colors[offset+2]*(1-a)+color.b*a;
        };
        const lipstickColor=new Color(makeup.lipstick||'#a83e55');
        const eyeshadowColor=new Color(makeup.eyeshadow||'#76506f');
        const eyelinerColor=new Color(makeup.eyeliner||'#25212a');
        const blushColor=new Color(makeup.blush||'#c87878');
        const lashesColor=new Color(makeup.lashes||'#211d20');
        const breastCenters=[[],[]];
        // Keep lipstick inside the lower vermilion zone. A "most forward vertex"
        // search is unreliable on stylized heads because the nose tip can be the
        // deepest point in the lower-face window. Use a stable lower-face landmark
        // and a narrow mask instead of allowing the nose to win the depth test.
        const mouthCenterY=.285;
        if(faceReady){
          makeupLandmarks={noseY:null,mouthY:mouthCenterY,centerX:faceCenterX,width:faceWidth,height:faceHeight,method:'fixed-lower-lip-zone'};
        }else makeupLandmarks=null;
        if(faceReady&&enabled){
          for(let i=0;i<surfaceVertexCount;i++){
            const facing=Math.max(0,Math.min(1,(normals.getZ(i)*frontSign-.12)/.58));
            if(facing<.08)continue;
            const x=(position.getX(i)-faceCenterX)/(faceWidth*.5);
            const y=(position.getY(i)-faceBottom)/faceHeight;
            if(y<.08||y>.96||Math.abs(x)>.88)continue;
            const falloff=(dx,dy,rx,ry)=>Math.exp(-1.7*((dx/rx)**2+(dy/ry)**2));
            for(const side of [-1,1]){
              const eye=falloff(x-side*.30,y-.665,.19,.085);
              blend(i,eyeshadowColor,eye*intensity*.58*facing);
              const eyeLine=Math.exp(-1.9*(((Math.abs(x)-.30)/.17)**2+((y-.635)/.018)**2));
              blend(i,eyelinerColor,eyeLine*intensity*.74*facing);
              const lashes=Math.exp(-1.8*(((Math.abs(x)-.30)/.18)**2+((y-.612)/.025)**2));
              blend(i,lashesColor,lashes*intensity*.56*facing);
              const cheek=falloff(x-side*.53,y-.425,.19,.13);
              blend(i,blushColor,cheek*intensity*.38*facing);
            }
            // Restrict color to the vermilion zone, away from the philtrum.
            const lip=falloff(x,y-mouthCenterY,.095,.018);
            blend(i,lipstickColor,lip*intensity*.82*facing);
          }
          matched=5;
        }
        // Find the forward-most breast surface on each side instead of assuming
        // one fixed vertical coordinate for every body shape and bust setting.
        if(config.gender===0||config.gender==='female'){
          for(let i=0;i<surfaceVertexCount;i++){
            const bodyY=(position.getY(i)-box.min.y)/height;
            const bodyX=(position.getX(i)-centerX)/width;
            const facing=Math.max(0,Math.min(1,(normals.getZ(i)*frontSign-.12)/.58));
            if(bodyY<.68||bodyY>.84||facing<.35)continue;
            for(let sideIndex=0;sideIndex<2;sideIndex++){
              const side=sideIndex===0?-1:1;
              if(side*bodyX<.025||side*bodyX>.145)continue;
              breastCenters[sideIndex].push({x:bodyX,y:bodyY,depth:position.getZ(i)*frontSign});
            }
          }
          const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
          const areolaColor=new Color('#a66b68');
          const nippleColor=new Color('#87504e');
          const detailStrength=Math.max(.5,Math.min(1.4,Number(config.breastDetailIntensity??1.05)));
          const centers=breastCenters.map((samples,index)=>{
            if(!samples.length)return {x:(index===0?-1:1)*.066,y:.765};
            samples.sort((a,b)=>b.depth-a.depth);
            const count=Math.max(3,Math.ceil(samples.length*.025));
            const top=samples.slice(0,count);
            return {x:top.reduce((sum,p)=>sum+p.x,0)/count,y:top.reduce((sum,p)=>sum+p.y,0)/count};
          });
          for(let i=0;i<surfaceVertexCount;i++){
            const bodyY=(position.getY(i)-box.min.y)/height;
            if(bodyY<.665||bodyY>.86)continue;
            const bodyX=(position.getX(i)-centerX)/width;
            const facing=Math.max(0,Math.min(1,(normals.getZ(i)*frontSign-.12)/.58));
            if(facing<=.08)continue;
            for(let sideIndex=0;sideIndex<2;sideIndex++){
              const center=centers[sideIndex];
              const dx=(bodyX-center.x)/.034;
              const dy=(bodyY-center.y)/.030;
              const radius=Math.sqrt(dx*dx+dy*dy);
              const areola=smooth(1.25,.58,radius)*.40*detailStrength*facing;
              const centerShade=smooth(.70,.10,radius)*.50*detailStrength*facing;
              const rim=Math.max(0,1-Math.abs(radius-.86)/.24)*.065*detailStrength*facing;
              blend(i,areolaColor,areola);
              blend(i,nippleColor,centerShade);
              const offset=i*3;
              colors[offset]=Math.min(1,colors[offset]+rim);
              colors[offset+1]=Math.min(1,colors[offset+1]+rim*.72);
              colors[offset+2]=Math.min(1,colors[offset+2]+rim*.68);
            }
          }
        }
        const anatomySkinSources=geometry.userData.swordStudioAnatomySkinSource;
        if(anatomySkinSources){
          for(let i=surfaceVertexCount;i<position.count;i++){
            const source=anatomySkinSources[i];
            if(source<surfaceVertexCount){
              colors[i*3]=colors[source*3];
              colors[i*3+1]=colors[source*3+1];
              colors[i*3+2]=colors[source*3+2];
            }
          }
        }
        geometry.setAttribute('color',new Float32BufferAttribute(colors,3));
        const materials=Array.isArray(body.material)?body.material:[body.material];
        for(const material of materials){if(material){material.vertexColors=true;material.needsUpdate=true;}}
      }
    }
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
  // Fine directional strand relief adds hair texture without changing the
  // silhouette, splitting the mesh, or disturbing the authored hairstyle.
  let hairStrandTexture = null;
  const getHairStrandTexture = () => {
    if (hairStrandTexture || typeof document === 'undefined') return hairStrandTexture;
    const canvas = document.createElement('canvas');
    canvas.width = 512; canvas.height = 512;
    const context = canvas.getContext('2d');
    if (!context) return null;
    const image = context.createImageData(512, 512);
    let seed = 0x7a31;
    const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    // Layer broad, gently curved hair clumps with finer irregular fibers.
    // Unlike the old evenly spaced sine ribs, each band has its own drift,
    // frequency and phase so the surface reads as layered strands, not a shell.
    const phaseA = Array.from({length: 18}, () => random() * Math.PI * 2);
    const driftA = Array.from({length: 18}, () => .012 + random() * .025);
    for (let y = 0; y < 512; y++) {
      const flow = Math.sin(y * .018) * 5 + Math.sin(y * .0067) * 8;
      for (let x = 0; x < 512; x++) {
        const broad = Math.sin((x + flow) * .105 + Math.sin(y * .012) * .8) * 3.8;
        const mid = Math.sin((x + Math.sin(y * .031) * 7) * .34 + Math.sin(y * .009) * 1.1) * 2.1;
        let clumps = 0;
        for (let k = 0; k < phaseA.length; k++) {
          const curve = x * driftA[k] + Math.sin(y * (.008 + k * .0007) + phaseA[k]) * 1.7;
          clumps += Math.exp(-Math.pow(Math.sin(curve) * 5.5, 2)) * (k % 3 === 0 ? 1.1 : .55);
        }
        const fiber = Math.sin(x * 1.17 + Math.sin(y * .043) * 2.4) * 1.15;
        const grain = (random() - .5) * 3.5;
        const value = Math.max(0, Math.min(255, Math.round(128 + broad + mid + clumps * .65 + fiber + grain)));
        const offset = (y * 512 + x) * 4;
        image.data[offset] = image.data[offset + 1] = image.data[offset + 2] = value;
        image.data[offset + 3] = 255;
      }
    }
    context.putImageData(image, 0, 0);
    hairStrandTexture = new CanvasTexture(canvas);
    hairStrandTexture.wrapS = hairStrandTexture.wrapT = 1000;
    hairStrandTexture.repeat.set(.85, .85);
    hairStrandTexture.generateMipmaps = true;
    hairStrandTexture.needsUpdate = true;
    return hairStrandTexture;
  };
  const applyHairAppearance = () => {
    const primary = new Color(config.hairColor || '#3b2a1e');
    const secondary = new Color(config.hairColorSecondary || '#d16f9b');
    const accent = new Color(config.hairColorAccent || '#7650a8');
    const mode = ['solid','bicolor','multicolor'].includes(config.hairColorMode) ? config.hairColorMode : 'solid';
    let matched=0;
    const samples=[];
    avatar.group.traverse(object => {
      if(!object.isMesh)return;
      const tags=[object.name,object.userData?.proxyId,object.userData?.assetId,object.userData?.id]
        .filter(Boolean).map(String);
      const isHair=tags.some(tag=>hairIds.has(tag)||/hair|cabello/i.test(tag));
      if(!isHair)return;
      if(!object.userData.swordStudioHairGeometryClone){
        object.geometry=object.geometry.clone();
        object.userData.swordStudioHairGeometryClone=true;
      }
      const geometry=object.geometry;
      const position=geometry.getAttribute('position');
      if(position && mode!=='solid'){
        geometry.computeBoundingBox();
        const box=geometry.boundingBox;
        const range=Math.max(.0001,box.max.y-box.min.y);
        const centerX=(box.min.x+box.max.x)*.5;
        const centerZ=(box.min.z+box.max.z)*.5;
        const values=new Float32Array(position.count*3);
        const color=new Color();
        const directionalSamples=[];
        for(let i=0;i<position.count;i++){
          const t=Math.max(0,Math.min(1,(position.getY(i)-box.min.y)/range));
          // Distribute dye around the full scalp perimeter, not just along the
          // vertical axis/front camera. The angular wave follows the local XZ
          // footprint, so streaks remain visible when the character turns.
          const angle=Math.atan2(position.getZ(i)-centerZ,position.getX(i)-centerX);
          const around=(angle+Math.PI)/(Math.PI*2);
          const wave=.5+.5*Math.sin(angle*2.0+t*1.35);
          if(i%Math.max(1,Math.floor(position.count/12))===0)directionalSamples.push({around:Number(around.toFixed(3)),wave:Number(wave.toFixed(3))});
          if(mode==='bicolor'){
            const blend=Math.max(0,Math.min(1,(wave-.40)/.20));
            color.copy(secondary).lerp(primary,blend);
          }else{
            const palette=Math.max(0,Math.min(1,(wave*.72+t*.28)));
            if(palette<.5)color.copy(secondary).lerp(accent,palette*2);
            else color.copy(accent).lerp(primary,(palette-.5)*2);
          }
          values[i*3]=color.r;values[i*3+1]=color.g;values[i*3+2]=color.b;
        }
        geometry.setAttribute('color',new Float32BufferAttribute(values,3));
        geometry.getAttribute('color').needsUpdate=true;
        geometry.userData.swordStudioHairColorDistribution={mode,directionalSamples};
      }
      const materials=Array.isArray(object.material)?object.material:[object.material];
      for(const material of materials){
        if(!material)continue;
        // Hair cards and thin strand shells are often single-sided assets. Render
        // both faces so the groom does not vanish when the head turns, while
        // preserving each asset's original alpha/transparency settings.
        material.side=DoubleSide;
        if(material.map)material.map=neutralizeHairTexture(material.map);
        // Preserve the original groom and strand flow. Add only a restrained
        // directional bump so broad hair shells gain fine texture, not spikes.
        material.roughness=Math.max(Number(material.roughness)||0,.72);
        material.metalness=0;
        if(!material.bumpMap){
          const strand=getHairStrandTexture();
          if(strand){material.bumpMap=strand;material.bumpScale=.0024;}
        }
        material.vertexColors=mode!=='solid';
        if(material.color)material.color.copy(mode==='solid'?primary:new Color('#ffffff'));
        material.needsUpdate=true;
        matched++;
        if(samples.length<6)samples.push({mesh:object.name,color:material.color?.getHexString?.()||null,mapNeutral:!!material.map?.userData?.swordStudioNeutralHair,vertexColors:!!material.vertexColors,mode,soft:!!object.userData?.softPass,transparent:!!material.transparent,depthWrite:!!material.depthWrite,directionalSamples:geometry.userData.swordStudioHairColorDistribution?.directionalSamples||[]});
      }
    });
    if(location.hostname==='127.0.0.1'||location.hostname==='localhost')console.info('SWORD_HAIR_DIAG',JSON.stringify({configColor:config.hairColor,avatarColor:avatar.getConfig?.().hairColor,mode,secondary:config.hairColorSecondary,accent:config.hairColorAccent,matched,samples}));
  };
  await avatar.setConfig(config);
  try {
    integratedAnatomy = await loadIntegratedAnatomy({ avatar, pkg, config, gender, evaluateShape });
    applyBodySurfaceMasks();
  } catch (error) {
    integratedAnatomy = null;
    console.warn('SWORD STUDIO: no se pudo integrar la anatomía hm08; se conserva el cuerpo base.', error);
  }
  await bagManager.setAccessories(config.accessories);
  applyWardrobeRenderLayers();
  applyNailColor();
  applyHairAppearance();
  applyMakeup();
  await tattooManager.setLayers(config.tattoos);
  applyWardrobeOcclusion();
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
    config = normalize({ ...config, gender: nextGender === 'male' ? 1 : 0, anatomyMode: nextGender === 'male' ? 'male' : 'female', clothes: compatibleClothes }, editor);
    await avatar.setConfig(config);
    applyBodySurfaceMasks();
    await bagManager.setAccessories(config.accessories);
    applyWardrobeRenderLayers();
    applyNailColor();
    applyHairAppearance();
    applyMakeup();
    await tattooManager.setLayers(config.tattoos);
    applyWardrobeOcclusion();
    return { editor, config };
  };
  const setAnatomyMode = async (mode) => {
    if (!['female','male','none'].includes(mode)) throw new Error('Modo de anatomía no válido.');
    config = normalize({ ...config, anatomyMode: mode }, editor);
    applyBodySurfaceMasks();
    return config;
  };
  const setConfig = async (nextConfig) => {
    config = normalize(nextConfig, editor);
    await avatar.setConfig(config);
    applyBodySurfaceMasks();
    await bagManager.setAccessories(config.accessories);
    applyWardrobeRenderLayers();
    applyNailColor();
    applyHairAppearance();
    applyMakeup();
    await tattooManager.setLayers(config.tattoos);
    applyWardrobeOcclusion();
    return config;
  };
  return {
    root: avatar.group,
    avatar,
    pkg,
    manifest: pkg.manifest,
    getFacialHair: () => pkg.manifest.proxies.filter(proxy => faceHairIds.has(proxy.id)).map(proxy => ({ ...proxy, label: FACEHAIR_LABELS[proxy.id] || proxy.id, preview: proxy.preview ? `${FACEHAIR_ASSET_BASE}/${(proxy.preview.startsWith('facehair/') ? proxy.preview.slice(9) : proxy.preview)}` : null })),
    getWardrobe: () => {
      const newPackPriority = new Map([['shirts02',0],['shirts03',1],['pants02',0],['pants03',1],['shoes02',0],['shoes03',1],['dress02',0],['skirts02',0],['underwear04',0]]);
      return pkg.manifest.proxies.filter(proxy => wardrobeIds.has(proxy.id)).map(proxy => ({ ...proxy, categoryLabel: WARDROBE_CATEGORY_LABELS[proxy.category] || 'Accesorios', label: WARDROBE_LABELS[proxy.id] || proxy.label || proxy.id, fit: proxy.assetFit || fitForId(proxy.id), preview: proxy.preview ? `${WARDROBE_ASSET_BASE}/${(proxy.preview.startsWith('wardrobe/') ? proxy.preview.slice(9) : proxy.preview)}` : null }))
        .sort((a,b)=>(newPackPriority.get(a.assetPack)??100)-(newPackPriority.get(b.assetPack)??100));
    },
    getBagCatalog: () => bagCatalog.map(item => ({...item})),
    getEditor: () => editor,
    getConfig: () => config,
    getMakeupTargetCount: () => makeupTargetCount,
    getMakeupLandmarks: () => makeupLandmarks ? {...makeupLandmarks} : null,
    getAnatomyDiagnostics: () => anatomyDiagnostics,
    smartFit: () => smartFitEngine.analyzeAndFit(config.clothes, pkg.manifest.proxies),
    resetSmartFit: () => smartFitEngine.reset(config.clothes),
    setGender,
    setAnatomyMode,
    setConfig,
    addTattoo: async (layer) => { const id=layer.id || ('tattoo-'+(globalThis.crypto?.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2))); if((config.tattoos||[]).some(item=>item.id===id)) throw new Error('Ya existe un tatuaje con ese identificador.'); const next={...config,tattoos:[...(config.tattoos||[]),{...layer,id}]}; await setConfig(next); if(!(config.tattoos||[]).some(item=>item.id===id)) throw new Error('El tatuaje no quedó guardado en la configuración.'); return config.tattoos.map(item=>({...item})); },
    moveTattooPreview: (id, delta) => tattooManager.movePreview(id, delta),
    setTattooPosition: async (id, positionX, positionY, positionZ, normalX, normalY, normalZ, side) => { await setConfig({ ...config, tattoos: (config.tattoos || []).map(layer => layer.id === id ? { ...layer, positionX, positionY, positionZ, normalX, normalY, normalZ, side } : layer) }); return config.tattoos; },
    setTattooLocked: async (id, locked) => { await setConfig({ ...config, tattoos: (config.tattoos || []).map(layer => layer.id === id ? { ...layer, locked: !!locked } : layer) }); return config.tattoos; },
    updateTattoo: async (id, patch={}) => { await setConfig({ ...config, tattoos: (config.tattoos || []).map(layer => layer.id === id ? { ...layer, ...patch, id: layer.id } : layer) }); return config.tattoos; },
    removeTattoo: async (id) => { if(!id) throw new Error('No se recibió el identificador del tatuaje.'); const before=config.tattoos||[]; if(!before.some(layer=>layer.id===id)) throw new Error('No se encontró ese tatuaje en la lista.'); await setConfig({...config,tattoos:before.filter(layer=>layer.id!==id)}); if((config.tattoos||[]).some(layer=>layer.id===id)) throw new Error('No se pudo retirar el tatuaje de la configuración.'); return config.tattoos.map(item=>({...item})); },
    getTattoos: () => config.tattoos || [],
    getTattooDiagnostics: () => tattooManager.getDiagnostics(),
    getOcclusionDiagnostics: () => occlusionEngine.getDiagnostics(),
    getTattooDiagnostics: () => tattooManager.getDiagnostics(),
  };
}
