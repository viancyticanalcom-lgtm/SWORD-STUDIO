import { SRGBColorSpace, Color, DoubleSide, Float32BufferAttribute, Mesh, MeshBasicMaterial, Object3D, Vector3, Matrix4, Matrix3, Quaternion } from 'three';

import { HumanAvatar, loadHumanPackage, createHumanEditor, gunzipAssetBytes } from './assets/vendor/humanforge/humanforge.js';
import { TattooLayerManager } from './tattoo-engine.js';
import { normalizeWardrobeSelection } from './wardrobe-rules.js';
import { SmartFitEngine } from './smart-fit.js';
import { validateAnatomyModuleManifest } from './anatomy-modules.js';
import { AnatomicalSecondaryMotion, classifySecondaryMotionAction } from './anatomical-secondary-motion.js';
import { createAnatomicalSurfaceBinding } from './anatomical-surface-binding.js';
import { createAnatomicalClothingBinding } from './anatomical-clothing-binding.js';

export const HUMAN_ASSET_BASE = './assets/human';
export const HUMAN_FEMALE_ASSET_BASE = './assets/human-female';
export const HAIR_ASSET_BASE = './assets/hair';
export const FACEHAIR_ASSET_BASE = './assets/facehair';
export const WARDROBE_ASSET_BASE = './assets/wardrobe';
export const ANATOMY_MODULE_MANIFEST = './assets/anatomy/manifest.json';

const fitForId = id => /^female_|_female(?:_|$)/i.test(id) ? 'female' : /^male_|_male(?:_|$)/i.test(id) ? 'male' : 'unisex';

const WARDROBE_CATEGORY_LABELS = { tops:'Camisetas y tops', pants:'Pantalones', skirts:'Faldas', dresses:'Vestidos', shoes:'Zapatos y botas', hats:'Sombreros', glasses:'Gafas', gloves:'Guantes', underwearTop:'Ropa interior superior', underwearBottom:'Ropa interior inferior', stockings:'Medias y pantimedias', garters:'Ligas y ligueros', jewelry:'Joyas y piercings', nails:'Uñas' };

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

function validateHumanPackage(pkg, expectedGender = 'female') {
  const manifest = pkg?.manifest;
  const bones = manifest?.bones;
  const morphs = manifest?.shapes?.morphs;
  const body = manifest?.body;
  if (!Array.isArray(bones) || bones.length < 50) {
    throw new Error('La base humanoide necesita un esqueleto completo de al menos 50 huesos.');
  }
  if (!Array.isArray(morphs) || morphs.length < 150) {
    throw new Error('La base humanoide no contiene suficientes deformaciones anatómicas.');
  }
  if (manifest.baseGender !== expectedGender) {
    throw new Error('La base cargada no corresponde al cuerpo ' + expectedGender + '.');
  }
  // Each package already contains its own sex-specific shape as the neutral mesh.
  // Only the opposite-sex morph must remain available for deliberate gender switching.
  const alternateMorph = expectedGender === 'female' ? 'macro/sexM' : 'macro/sexF';
  const morphNames = new Set(morphs.map(morph => morph.name));
  if (!morphNames.has(alternateMorph) || !pkg.morphs.has(alternateMorph)) {
    throw new Error('Falta la deformación alternativa requerida: ' + alternateMorph + '.');
  }
  if (!Number.isFinite(body?.vertexCount) || body.vertexCount < 10000) {
    throw new Error('La malla base no alcanza el nivel mínimo de detalle esperado.');
  }
  const names = new Set();
  let roots = 0;
  bones.forEach((bone, index) => {
    if (!bone?.name || names.has(bone.name)) throw new Error('El esqueleto contiene nombres de hueso vacíos o duplicados.');
    names.add(bone.name);
    if (bone.parent === -1) roots++;
    else if (!Number.isInteger(bone.parent) || bone.parent < 0 || bone.parent >= index) {
      throw new Error('La jerarquía del esqueleto contiene un padre inválido en ' + bone.name + '.');
    }
  });
  if (roots !== 1) throw new Error('El esqueleto debe tener una única raíz.');
  const required = ['mixamorig:Hips', 'mixamorig:Spine', 'mixamorig:Head', 'mixamorig:LeftArm', 'mixamorig:RightArm', 'mixamorig:LeftUpLeg', 'mixamorig:RightUpLeg'];
  const missing = required.filter(name => !names.has(name));
  if (missing.length) throw new Error('Faltan huesos esenciales: ' + missing.join(', '));
  return { bones: bones.length, morphs: morphs.length, vertices: body.vertexCount, roots };
}

export async function loadHumanBase({ gender = 'female', config: savedConfig = null } = {}) {
  const selectedHumanAssetBase = gender === 'female' ? HUMAN_FEMALE_ASSET_BASE : HUMAN_ASSET_BASE;
  const pkg = await loadHumanPackage(selectedHumanAssetBase, {
    textureFormat: 'webp',
    fetch: async (url) => {
      const response = await fetch(url, { cache: 'force-cache' });
      if (!response.ok) throw new Error(`No se pudo cargar un recurso de personaje (${response.status}): ${url}`);
      return response.arrayBuffer();
    },
  });
  const baseAudit = validateHumanPackage(pkg, gender);
  // HumanForge bakes the female and male sex morphs into separate base vertex sets at first reshape.
  // They share topology and rig data for safe clothing and animation compatibility, but never fall back to a neutral body.
  // Genital anatomy remains a separate, gender-filtered module set.
  let anatomyModuleStatus = { available: false, modules: [], errors: ['Todavía no hay módulos anatómicos instalados.'] };
  try {
    const response = await fetch(ANATOMY_MODULE_MANIFEST, { cache: 'force-cache' });
    if (response.ok) {
      const validation = validateAnatomyModuleManifest(await response.json());
      anatomyModuleStatus = { available: validation.valid && validation.modules.length > 0, modules: validation.valid ? validation.modules : [], errors: validation.errors };
    }
  } catch (error) {
    anatomyModuleStatus = { available: false, modules: [], errors: [error?.message || 'No se pudo leer el manifiesto anatómico.'] };
  }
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
  pkg.fetchBinary = async (url) => {
    for (const route of overlayRoutes) {
      const prefix = route.prefix.replace(/^\/+|\/+$/g, '');
      const marker = `/${prefix}/`;
      const relative = url.includes(marker) ? url.split(marker).pop() : (url.startsWith(`${prefix}/`) ? url.slice(prefix.length + 1) : null);
      if (relative === null) continue;
      const target = `${route.base}/${relative.replace(/^\/+/, '')}`;
      const response = await fetch(target, { cache: 'force-cache' });
      if (!response.ok) throw new Error(`No se pudo cargar un recurso local (${response.status}): ${target}`);
      const bytes = new Uint8Array(await response.arrayBuffer());
      const isGzip = bytes[0] === 0x1f && bytes[1] === 0x8b;
      const raw = isGzip ? gunzipAssetBytes(bytes) : bytes;
      if(raw[0]!==0x67||raw[1]!==0x6c||raw[2]!==0x54||raw[3]!==0x46)throw new Error(`Recurso de vestuario no es GLB: ${target}; gzip=${isGzip}; bytes=${bytes.length}; inflated=${raw.length}; magic=${Array.from(raw.subarray(0,4)).map(x=>x.toString(16)).join(' ')}`);
      return raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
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
    // The app bundles the 1K skin set only. Force that tier even if the upstream
    // avatar runtime asks for 2K during its initial config pass.
    const selectedTier = key.startsWith('skins/') ? '1k' : tier;
    if (!route) request = originalGetTexture(key, selectedTier, nativeSize);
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
  // Keep the original eye proxy alongside the bundled body and eye maps. Hair, face-hair
  // and wardrobe meshes continue to use their separately managed local overlay catalogs.
  // Keep the native eye surface proxy: without it the body shows only the warm eye socket base,
  // which looks like solid orange eyes even though iris textures are bundled locally.
  const bundledOverlayIds = new Set([...faceHairIds, ...hairIds, ...wardrobeIds, 'high-poly']);
  pkg.manifest.proxies = pkg.manifest.proxies.filter(proxy => bundledOverlayIds.has(proxy.id));
  const overlayIds = new Set([...faceHairIds, ...wardrobeIds]);
  const editorPackage = { ...pkg, manifest: { ...pkg.manifest, proxies: pkg.manifest.proxies.filter(proxy => !overlayIds.has(proxy.id)) } };
  const avatar = new HumanAvatar(pkg);
  avatar.textureSize = '1k';
  avatar.anisotropy = 4;
  // A package can pass manifest checks while its body mesh is still missing,
  // hidden, or detached from its skin rig. Fail the load instead of showing
  // an apparently successful empty female character.
  const assertRenderableBody = (stage = 'carga') => {
    const body = avatar.body;
    if (!body?.isMesh || !body.geometry?.attributes?.position) {
      throw new Error('La base ' + gender + ' no creó una malla corporal visible durante la ' + stage + '.');
    }
    const vertexCount = body.geometry.attributes.position.count;
    if (vertexCount < 10000) {
      throw new Error('La malla corporal ' + gender + ' está incompleta (' + vertexCount + ' vértices).');
    }
    const fullTriangleCount = (avatar.fullIndex?.length || 0) / 3;
    const expectedTriangleCount = Number(pkg.manifest.body?.triangles) || 0;
    if (expectedTriangleCount && fullTriangleCount < expectedTriangleCount * 0.98) {
      throw new Error('La geometría ' + gender + ' está incompleta: se cargaron ' + fullTriangleCount + ' de ' + expectedTriangleCount + ' triángulos. Se rechazó una malla parcial.');
    }
    if (!body.skeleton?.bones || body.skeleton.bones.length < 50) {
      throw new Error('La malla corporal ' + gender + ' no quedó conectada a su esqueleto.');
    }
    body.visible = true;
    body.frustumCulled = false;
    const materials = Array.isArray(body.material) ? body.material : [body.material];
    for (const material of materials) {
      if (material) {
        material.visible = true;
        // Imported HumanForge body winding can vary across source gender bases.
        // Double-sided skin prevents an otherwise valid skinned body from being
        // completely culled when a source surface arrives with reversed faces.
        material.side = DoubleSide;
        material.needsUpdate = true;
      }
    }
    body.geometry.computeBoundingBox();
    body.geometry.computeBoundingSphere();
    avatar.group.visible = true;
    avatar.group.updateMatrixWorld(true);
    if (!body.parent || !body.matrixWorld) {
      throw new Error('La malla corporal ' + gender + ' no está conectada a la escena 3D.');
    }
    return { vertices: vertexCount, bones: body.skeleton.bones.length, triangles: fullTriangleCount, expectedTriangles: expectedTriangleCount };
  };
  const getBodyStatus = () => {
    const body = avatar.body;
    const geometry = body?.geometry;
    if (!geometry?.attributes?.position) return { mesh: false, visible: false, vertices: 0, triangles: 0, expectedTriangles: Number(pkg.manifest.body?.triangles) || 0, height: 0, skinnedHeight: 0 };
    geometry.computeBoundingBox();
    const bounds = geometry.boundingBox;
    const position = geometry.attributes.position;
    const skinIndex = geometry.getAttribute('skinIndex');
    const skinWeight = geometry.getAttribute('skinWeight');
    avatar.group.updateMatrixWorld(true);
    body.skeleton?.update?.();
    const step = Math.max(1, Math.floor(position.count / 768));
    const skinnedMin = new Vector3(Infinity, Infinity, Infinity);
    const skinnedMax = new Vector3(-Infinity, -Infinity, -Infinity);
    const worldMin = new Vector3(Infinity, Infinity, Infinity);
    const worldMax = new Vector3(-Infinity, -Infinity, -Infinity);
    const sample = new Vector3();
    const worldSample = new Vector3();
    let skinnedSamples = 0, invalidSkinnedSamples = 0, positiveWeightSamples = 0;
    for (let i = 0; i < position.count; i += step) {
      sample.fromBufferAttribute(position, i);
      if (typeof body.applyBoneTransform === 'function') body.applyBoneTransform(i, sample);
      if (![sample.x, sample.y, sample.z].every(Number.isFinite)) { invalidSkinnedSamples++; continue; }
      skinnedMin.min(sample); skinnedMax.max(sample);
      worldSample.copy(sample); body.localToWorld(worldSample);
      worldMin.min(worldSample); worldMax.max(worldSample);
      skinnedSamples++;
      if (skinWeight && skinWeight.getX(i) + skinWeight.getY(i) + skinWeight.getZ(i) + skinWeight.getW(i) > 0.98) positiveWeightSamples++;
    }
    const materials = Array.isArray(body.material) ? body.material : [body.material];
    const material = materials.find(Boolean);
    const mapImage = material?.map?.image;
    const indexCount = geometry.index?.count || 0;
    const indexArray = geometry.index?.array;
    if (geometry.userData.swordStudioIndexAudit?.indexArray !== indexArray) {
      const referenced = new Uint8Array(position.count);
      let outOfRange = 0, maxReferencedIndex = 0;
      if (indexArray) for (let i = 0; i < indexArray.length; i++) {
        const vertexIndex = Number(indexArray[i]);
        if (!Number.isInteger(vertexIndex) || vertexIndex < 0 || vertexIndex >= position.count) { outOfRange++; continue; }
        referenced[vertexIndex] = 1;
        if (vertexIndex > maxReferencedIndex) maxReferencedIndex = vertexIndex;
      }
      const refMin = new Vector3(Infinity, Infinity, Infinity);
      const refMax = new Vector3(-Infinity, -Infinity, -Infinity);
      let referencedVertexCount = 0;
      for (let i = 0; i < referenced.length; i++) if (referenced[i]) {
        sample.fromBufferAttribute(position, i);
        refMin.min(sample); refMax.max(sample); referencedVertexCount++;
      }
      geometry.userData.swordStudioIndexAudit = {
        indexArray, referencedVertexCount, outOfRange, maxReferencedIndex,
        referencedHeight: referencedVertexCount ? refMax.y - refMin.y : 0,
        referencedWidth: referencedVertexCount ? refMax.x - refMin.x : 0,
        referencedDepth: referencedVertexCount ? refMax.z - refMin.z : 0,
      };
    }
    const indexAudit = geometry.userData.swordStudioIndexAudit;
    const mh = avatar.mh;
    if (!geometry.userData.swordStudioMhAudit) {
      const mhUnique = new Set(mh || []);
      geometry.userData.swordStudioMhAudit = {
        mhUniqueCount: mhUnique.size,
        mhMin: mh?.length ? Math.min(...mh) : 0,
        mhMax: mh?.length ? Math.max(...mh) : 0,
        mhSamples: mh ? [0,1,2,3,4,100,101,102,1000,1001,5000,10000,mh.length-1].filter(i => i >= 0 && i < mh.length).map(i => [i, mh[i]]) : [],
      };
    }
    if (!geometry.userData.swordStudioPositionSamples) {
      geometry.userData.swordStudioPositionSamples = [0,1,2,3,4,100,101,102,1000,1001,5000,10000,position.count-1]
        .filter(i => i >= 0 && i < position.count)
        .map(i => [i, position.getX(i), position.getY(i), position.getZ(i)]);
    }
    const mhAudit = geometry.userData.swordStudioMhAudit;
    const positionSamples = geometry.userData.swordStudioPositionSamples;
    const normal = geometry.getAttribute('normal');
    let normalMagnitudeSamples = 0;
    if (normal) {
      for (let i = 0; i < normal.count; i += Math.max(1, Math.floor(normal.count / 512))) {
        const length = Math.hypot(normal.getX(i), normal.getY(i), normal.getZ(i));
        if (Number.isFinite(length) && length > 0.5) normalMagnitudeSamples++;
      }
    }
    return {
      mesh: body.isMesh === true,
      visible: body.visible === true && avatar.group.visible !== false,
      vertices: position.count,
      mhUniqueCount: mhAudit.mhUniqueCount,
      mhMin: mhAudit.mhMin,
      mhMax: mhAudit.mhMax,
      mhSamples: mhAudit.mhSamples,
      positionSamples,
      triangles: (avatar.fullIndex?.length || 0) / 3,
      drawTriangles: indexCount / 3,
      drawRangeCount: geometry.drawRange?.count ?? 0,
      referencedVertexCount: indexAudit.referencedVertexCount,
      outOfRangeIndices: indexAudit.outOfRange,
      maxReferencedIndex: indexAudit.maxReferencedIndex,
      referencedHeight: indexAudit.referencedHeight,
      referencedWidth: indexAudit.referencedWidth,
      referencedDepth: indexAudit.referencedDepth,
      normalCount: normal?.count || 0,
      normalMagnitudeSamples,
      materialColor: material?.color?.getHexString?.() || null,
      expectedTriangles: Number(pkg.manifest.body?.triangles) || 0,
      height: bounds ? bounds.max.y - bounds.min.y : 0,
      width: bounds ? bounds.max.x - bounds.min.x : 0,
      depth: bounds ? bounds.max.z - bounds.min.z : 0,
      rawMinX: bounds?.min.x ?? 0,
      rawMaxX: bounds?.max.x ?? 0,
      rawMinY: bounds?.min.y ?? 0,
      rawMaxY: bounds?.max.y ?? 0,
      rawMinZ: bounds?.min.z ?? 0,
      rawMaxZ: bounds?.max.z ?? 0,
      bindMatrix: body.bindMatrix?.elements ? Array.from(body.bindMatrix.elements) : [],
      bindMatrixInverse: body.bindMatrixInverse?.elements ? Array.from(body.bindMatrixInverse.elements) : [],
      bodyMatrixWorld: body.matrixWorld?.elements ? Array.from(body.matrixWorld.elements) : [],
      bodyScale: body.scale ? [body.scale.x, body.scale.y, body.scale.z] : [],
      bodyQuaternion: body.quaternion ? [body.quaternion.x, body.quaternion.y, body.quaternion.z, body.quaternion.w] : [],
      boneMatrixCount: body.skeleton?.boneMatrices?.length || 0,
      hasBoneTexture: !!body.skeleton?.boneTexture,
      boneTextureSize: body.skeleton?.boneTexture?.image ? [body.skeleton.boneTexture.image.width, body.skeleton.boneTexture.image.height] : [],
      skinnedHeight: skinnedSamples ? skinnedMax.y - skinnedMin.y : 0,
      skinnedWidth: skinnedSamples ? skinnedMax.x - skinnedMin.x : 0,
      skinnedDepth: skinnedSamples ? skinnedMax.z - skinnedMin.z : 0,
      skinnedMinX: skinnedSamples ? skinnedMin.x : 0,
      skinnedMaxX: skinnedSamples ? skinnedMax.x : 0,
      skinnedMinY: skinnedSamples ? skinnedMin.y : 0,
      skinnedMaxY: skinnedSamples ? skinnedMax.y : 0,
      skinnedMinZ: skinnedSamples ? skinnedMin.z : 0,
      skinnedMaxZ: skinnedSamples ? skinnedMax.z : 0,
      worldMinX: skinnedSamples ? worldMin.x : 0,
      worldMaxX: skinnedSamples ? worldMax.x : 0,
      worldMinY: skinnedSamples ? worldMin.y : 0,
      worldMaxY: skinnedSamples ? worldMax.y : 0,
      worldMinZ: skinnedSamples ? worldMin.z : 0,
      worldMaxZ: skinnedSamples ? worldMax.z : 0,
      bodyPositionY: body.position.y,
      groupPositionY: avatar.group.position.y,
      groupChildren: avatar.group.children.map(child => ({
        name: child.name || child.type,
        mesh: child.isMesh === true,
        visible: child.visible !== false,
        vertices: child.geometry?.attributes?.position?.count || 0,
      })),
      lastReshape: body.userData?.swordStudioLastReshape || null,
      skinnedSamples,
      invalidSkinnedSamples,
      positiveWeightSamples,
      skinIndexCount: skinIndex?.count || 0,
      skinWeightCount: skinWeight?.count || 0,
      bones: body.skeleton?.bones?.length || 0,
      materialVisible: material?.visible !== false,
      materialOpacity: Number(material?.opacity ?? 0),
      materialTransparent: material?.transparent === true,
      materialSide: material?.side ?? null,
      materialDepthTest: material?.depthTest !== false,
      materialDepthWrite: material?.depthWrite !== false,
      materialColorWrite: material?.colorWrite !== false,
      materialAlphaTest: Number(material?.alphaTest ?? 0),
      renderOrder: body.renderOrder,
      layersMask: body.layers?.mask ?? 0,
      renderCount: bodyRenderCount,
      materialColor: material?.color?.getHexString?.() || null,
      skinTextureReady: !!mapImage && (mapImage.width || mapImage.videoWidth || 0) > 0 && (mapImage.height || mapImage.videoHeight || 0) > 0,
      frustumCulled: body.frustumCulled === true,
    };
  };
  const syncCustomGarmentMorphs = () => {
    const body = avatar.body;
    if (!body?.morphTargetDictionary || !body?.morphTargetInfluences) return 0;
    let synced = 0;
    avatar.group.traverse(object => {
      if (!object.isSkinnedMesh || object === body || !object.userData?.swordStudioCustomAsset || !object.morphTargetDictionary || !object.morphTargetInfluences) return;
      for (const [name, sourceIndex] of Object.entries(body.morphTargetDictionary)) {
        const targetIndex = object.morphTargetDictionary[name];
        if (targetIndex !== undefined) object.morphTargetInfluences[targetIndex] = body.morphTargetInfluences[sourceIndex] || 0;
      }
      synced++;
    });
    return synced;
  };
  const secondaryMotion = new AnatomicalSecondaryMotion();
  const secondaryAnchors = { available: false, breastLeft: null, breastRight: null, gluteLeft: null, gluteRight: null };
  if (secondaryMotion) {
    const bones = new Map();
    avatar.group.traverse(node => { if (node.isBone) bones.set(node.name.toLowerCase(), node); });
    const chest = [...bones.entries()].find(([name]) => /spine2|spine3|chest|upperchest/.test(name))?.[1]
      || [...bones.entries()].find(([name]) => /spine1|spine/.test(name))?.[1];
    const pelvis = [...bones.entries()].find(([name]) => /hips|pelvis/.test(name))?.[1];
    const makeAnchor = (name, parent, position) => {
      if (!parent) return null;
      const anchor = new Object3D();
      anchor.name = 'sword_aux_' + name;
      anchor.userData.swordStudioSecondaryMotion = { zone: name, weightedSkinBinding: false };
      anchor.position.set(...position);
      parent.add(anchor);
      return anchor;
    };
    secondaryAnchors.breastLeft = makeAnchor('breastLeft', chest, [-0.075, 0.015, 0.055]);
    secondaryAnchors.breastRight = makeAnchor('breastRight', chest, [0.075, 0.015, 0.055]);
    secondaryAnchors.gluteLeft = makeAnchor('gluteLeft', pelvis, [-0.075, -0.055, -0.045]);
    secondaryAnchors.gluteRight = makeAnchor('gluteRight', pelvis, [0.075, -0.055, -0.045]);
    secondaryAnchors.available = Object.values(secondaryAnchors).filter(Boolean).length === 4;
  }
  const rigMotionHistory = new Map();
  const sampleBoneDynamics = (bone, delta) => {
    if (!bone || !Number.isFinite(delta) || delta <= 0) return null;
    const dt = Math.max(1 / 240, Math.min(delta, 0.05));
    avatar.group.updateMatrixWorld(true);
    const position = bone.getWorldPosition(new Vector3());
    avatar.group.worldToLocal(position);
    const rootRotation = avatar.group.getWorldQuaternion(new Quaternion()).invert();
    const rotation = rootRotation.multiply(bone.getWorldQuaternion(new Quaternion())).normalize();
    const previous = rigMotionHistory.get(bone.uuid);
    if (!previous) {
      rigMotionHistory.set(bone.uuid, { position: position.clone(), rotation: rotation.clone(), velocity: new Vector3(), angularVelocity: new Vector3() });
      return null;
    }
    const velocity = position.clone().sub(previous.position).multiplyScalar(1 / dt);
    const acceleration = velocity.clone().sub(previous.velocity).multiplyScalar(1 / dt);
    const deltaRotation = previous.rotation.clone().invert().multiply(rotation).normalize();
    if (deltaRotation.w < 0) {
      deltaRotation.x *= -1; deltaRotation.y *= -1; deltaRotation.z *= -1; deltaRotation.w *= -1;
    }
    const angle = 2 * Math.acos(Math.max(-1, Math.min(1, deltaRotation.w)));
    const sinHalf = Math.sqrt(Math.max(0, 1 - deltaRotation.w * deltaRotation.w));
    const angularVelocity = sinHalf > 1e-5
      ? new Vector3(deltaRotation.x, deltaRotation.y, deltaRotation.z).multiplyScalar(angle / (sinHalf * dt))
      : new Vector3();
    const angularAcceleration = angularVelocity.clone().sub(previous.angularVelocity).multiplyScalar(1 / dt);
    rigMotionHistory.set(bone.uuid, { position: position.clone(), rotation: rotation.clone(), velocity, angularVelocity });
    return { acceleration, angularVelocity, angularAcceleration };
  };
  const crossVector = (a, b) => new Vector3().crossVectors(a, b);
  const secondarySurface = secondaryAnchors.available && avatar.body?.geometry
    ? createAnatomicalSurfaceBinding({ Vector3, Matrix4, Matrix3 }, avatar.group, avatar.body, secondaryAnchors)
    : { available: false, reason: 'La malla corporal no expone una geometría deformable.' };
  const mobileViewport = typeof window !== 'undefined' && window.matchMedia?.('(max-width: 760px)').matches;
  console.info('SWORD STUDIO: base humanoide validada.', baseAudit);
  const tattooManager = new TattooLayerManager(avatar);
  const smartFitEngine = new SmartFitEngine(avatar);
  // HumanForge deletes skin triangles under worn proxies. Keep the complete body
  // surface so imperfect garments cannot expose artificial holes in the skin.
  const restoreFullBodySurface = () => {
    const geometry=avatar.body?.geometry;
    const fullIndex=avatar.fullIndex;
    if(!geometry || !fullIndex?.length) return false;
    geometry.setIndex(Array.from(fullIndex));
    geometry.computeVertexNormals();
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    return true;
  };
  // Keep garment draw order consistent with the wardrobe stack. Depth testing stays
  // enabled so the order never makes hidden surfaces paint over genuinely closer ones.
  const wardrobeRenderPriority = {
    underwearBottom: 10, underwearTop: 10, stockings: 20, garters: 25,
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
  const lowMemoryDevice = mobileViewport || (typeof navigator !== 'undefined' && Number(navigator.deviceMemory) > 0 && Number(navigator.deviceMemory) <= 4);
  avatar.textureSize = lowMemoryDevice ? '1k' : '2k';
  avatar.anisotropy = lowMemoryDevice ? 4 : 8;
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
    normalized.makeup = { enabled:true, lipstick:'#a83e55', eyeshadow:'#76506f', eyeliner:'#25212a', blush:'#c87878', lashes:'#211d20', intensity:.72, ...(nextConfig.makeup || normalized.makeup || {}) };
    normalized.tattoos = (Array.isArray(nextConfig.tattoos) ? nextConfig.tattoos : (Array.isArray(normalized.tattoos) ? normalized.tattoos : [])).filter(layer => !!layer?.image || !!layer?.design || !!layer?.imageRef);
    return normalized;
  };
  let editor = makeEditor(gender);
  // A new character must reveal its actual body base before any clothing is
  // equipped. Underwear remains available in the wardrobe, but is never forced
  // onto the female model where a misfitted proxy could obscure the anatomy.
  // Saved projects keep the clothing selections they explicitly stored.
  const initialConfig = { ...(savedConfig || editor.initial), gender: gender === 'male' ? 1 : 0 };
  if (gender === 'female') {
    initialConfig.clothes = Array.isArray(initialConfig.clothes) ? [...initialConfig.clothes] : [];
  } else if (!Array.isArray(initialConfig.clothes)) {
    initialConfig.clothes = [];
  }
  let config = normalize(initialConfig, editor);
  const clothingSurface = createAnatomicalClothingBinding(
    { Vector3, Matrix4, Matrix3 },
    avatar.group,
    secondaryAnchors,
    () => {
      const equipped = new Set(config.clothes || []);
      if (!equipped.size) return [];
      const meshes = [];
      avatar.group.traverse(object => {
        if (!object.isMesh || object === avatar.body || !object.geometry?.attributes?.position) return;
        const tags = [object.name, object.userData?.proxyId, object.userData?.assetId, object.userData?.id]
          .filter(Boolean).map(String);
        if ([...equipped].some(id => tags.some(tag => tag === id || tag.toLowerCase().includes(id.toLowerCase())))) meshes.push(object);
      });
      return meshes;
    }
  );
  let makeupTargetCount=0;
  const applyMakeup = () => {
    const makeup=config.makeup||{};
    const body=avatar.body;
    const geometry=body?.geometry;
    const position=geometry?.getAttribute('position');
    let matched=0;
    const enabled=makeup.enabled!==false;
    const intensity=Math.max(0,Math.min(1,Number(makeup.intensity??.72)));
    if(position){
      geometry.computeBoundingBox();
      const box=geometry.boundingBox;
      if(box){
        const base=geometry.userData.swordStudioMakeupBaseColors
          || (()=>{const existing=geometry.getAttribute('color');const values=new Float32Array(position.count*3);for(let i=0;i<position.count;i++){if(existing){values[i*3]=existing.getX(i);values[i*3+1]=existing.getY(i);values[i*3+2]=existing.getZ(i);}else values[i*3]=values[i*3+1]=values[i*3+2]=1;}geometry.userData.swordStudioMakeupBaseColors=values;return values;})();
        const colors=new Float32Array(base);
        const width=Math.max(.001,box.max.x-box.min.x);
        const height=Math.max(.001,box.max.y-box.min.y);
        const headHeight=height*.16;
        const headBottom=box.max.y-headHeight;
        const halfFaceWidth=width*.16;
        const centerX=(box.min.x+box.max.x)*.5;
        const faceNormals=geometry.getAttribute('normal')||(()=>{geometry.computeVertexNormals();return geometry.getAttribute('normal');})();
        let positiveFront=0,negativeFront=0;
        for(let i=0;i<position.count;i++){
          const y=(position.getY(i)-headBottom)/headHeight;
          const x=(position.getX(i)-centerX)/halfFaceWidth;
          if(y<.08||y>.94||Math.abs(x)>1.15)continue;
          const nz=faceNormals.getZ(i);
          if(nz>.2)positiveFront+=nz;
          else if(nz<-.2)negativeFront-=nz;
        }
        const frontSign=positiveFront>=negativeFront?1:-1;
        let faceFrontExtent=-Infinity,faceBackExtent=Infinity;
        for(let i=0;i<position.count;i++){
          const y=(position.getY(i)-headBottom)/headHeight;
          const x=(position.getX(i)-centerX)/halfFaceWidth;
          if(y<.08||y>.94||Math.abs(x)>1.15)continue;
          if(faceNormals.getZ(i)*frontSign<=.15)continue;
          const z=position.getZ(i)*frontSign;
          faceFrontExtent=Math.max(faceFrontExtent,z);
          faceBackExtent=Math.min(faceBackExtent,z);
        }
        if(!Number.isFinite(faceFrontExtent)||!Number.isFinite(faceBackExtent)){makeupTargetCount=0;return 0;}
        const faceDepth=Math.max(.001,faceFrontExtent-faceBackExtent);
        const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
        const gaussian=(v,center,spread)=>Math.exp(-Math.pow((v-center)/spread,2)*1.8);
        const products=[
          // Tight masks keep color on the lips, eyelids and cheeks instead of washing
          // across the whole face when the head proportions change.
          ['lipstick',makeup.lipstick||'#a83e55',(x,y)=>gaussian(x,0,.20)*gaussian(y,.25,.045)*.88],
          ['eyeshadow',makeup.eyeshadow||'#76506f',(x,y)=>Math.max(gaussian(x,-.34,.17),gaussian(x,.34,.17))*gaussian(y,.65,.075)*.72],
          ['eyeliner',makeup.eyeliner||'#25212a',(x,y)=>Math.max(gaussian(x,-.34,.17),gaussian(x,.34,.17))*gaussian(y,.60,.022)*.82],
          ['blush',makeup.blush||'#c87878',(x,y)=>Math.max(gaussian(x,-.53,.14),gaussian(x,.53,.14))*gaussian(y,.43,.09)*.38],
          ['lashes',makeup.lashes||'#211d20',(x,y)=>Math.max(gaussian(x,-.34,.16),gaussian(x,.34,.16))*gaussian(y,.68,.025)*.78],
        ];
        const productColors=products.map(([key,hex])=>[key,new Color(hex)]);
        if(enabled){
          for(let i=0;i<position.count;i++){
            const x=(position.getX(i)-centerX)/halfFaceWidth;
            const y=(position.getY(i)-headBottom)/headHeight;
            if(y<.08||y>.94||Math.abs(x)>1.15)continue;
            const z=position.getZ(i)*frontSign;
            const front=smooth(faceFrontExtent-faceDepth*.32,faceFrontExtent-faceDepth*.10,z);
            if(front<.05)continue;
            let r=colors[i*3],g=colors[i*3+1],b=colors[i*3+2];
            for(let p=0;p<products.length;p++){
              const [key,,mask]=products[p];
              const alpha=Math.min(.94,mask(x,y)*front*intensity);
              if(alpha<=.002)continue;
              const tint=productColors[p][1];
              r=r*(1-alpha)+tint.r*alpha;
              g=g*(1-alpha)+tint.g*alpha;
              b=b*(1-alpha)+tint.b*alpha;
            }
            colors[i*3]=r;colors[i*3+1]=g;colors[i*3+2]=b;
            matched++;
          }
        }
        // Breast surface detail is independent from facial makeup. The previous
        // implementation placed this mask inside the face-only vertex loop, so its
        // body-space coordinates were rejected by the face bounds and it vanished
        // whenever makeup was disabled. Keep the areola and nipple shading on the
        // existing torso surface, where it follows the model and its lighting.
        if(config.gender===0){
          const areolaColor=new Color('#a66b68');
          const nippleColor=new Color('#87504e');
          const breastY=.728;
          const breastHalfWidth=.066;
          const areolaRadiusX=.025;
          const areolaRadiusY=.021;
          const detailStrength=Math.max(.35,Math.min(1.25,Number(config.breastDetailIntensity??.95)));
          for(let i=0;i<position.count;i++){
            const bodyY=(position.getY(i)-box.min.y)/height;
            if(bodyY<.665||bodyY>.795)continue;
            const bodyX=(position.getX(i)-centerX)/width;
            const facing=Math.max(0,Math.min(1,(faceNormals.getZ(i)*frontSign-.12)/.58));
            if(facing<=.08)continue;
            let r=colors[i*3],g=colors[i*3+1],b=colors[i*3+2];
            for(const side of [-1,1]){
              const dx=(bodyX-side*breastHalfWidth)/areolaRadiusX;
              const dy=(bodyY-breastY)/areolaRadiusY;
              const radius=Math.sqrt(dx*dx+dy*dy);
              const areola=smooth(1.28,.62,radius)*.31*detailStrength*facing;
              const center=smooth(.66,.12,radius)*.40*detailStrength*facing;
              const rim=Math.max(0,1-Math.abs(radius-.88)/.22)*.045*detailStrength*facing;
              const a=Math.min(.42,areola),n=Math.min(.48,center);
              r=r*(1-a)+areolaColor.r*a;
              g=g*(1-a)+areolaColor.g*a;
              b=b*(1-a)+areolaColor.b*a;
              r=r*(1-n)+nippleColor.r*n;
              g=g*(1-n)+nippleColor.g*n;
              b=b*(1-n)+nippleColor.b*n;
              r=Math.min(1,r+rim);g=Math.min(1,g+rim*.72);b=Math.min(1,b+rim*.68);
            }
            colors[i*3]=r;colors[i*3+1]=g;colors[i*3+2]=b;
          }
        }
        geometry.setAttribute('color',new Float32BufferAttribute(colors,3));
        const materials=Array.isArray(body.material)?body.material:[body.material];
        for(const material of materials){if(material){material.vertexColors=true;material.needsUpdate=true;}}
      }
    }
    // Preserve any dedicated facial materials supplied by imported base models.
    const targets=[['lipstick',/lip|labial|mouthcolor/i],['eyeshadow',/eyeshadow|eye.?shadow/i],['eyeliner',/eyeliner|eye.?liner/i],['blush',/blush|rouge/i],['lashes',/lash|eyelash/i]];
    avatar.group.traverse(object=>{
      if(!object.isMesh||object===body)return;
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
  // Temporary static-mesh probe: render the already-deformed body positions
  // without the GPU skinning path to isolate skeleton/shader issues.
  if (gender === 'female') {
    const staticProbe = new Mesh(avatar.body.geometry, new MeshBasicMaterial({
      color: new Color('#ff00ff'),
      side: DoubleSide,
      depthTest: false,
      depthWrite: false,
      wireframe: false,
    }));
    staticProbe.name = 'body-static-debug-probe';
    staticProbe.position.copy(avatar.body.position);
    staticProbe.quaternion.copy(avatar.body.quaternion);
    staticProbe.scale.copy(avatar.body.scale);
    staticProbe.renderOrder = 999;
    staticProbe.frustumCulled = false;
    avatar.group.add(staticProbe);
  }
  let bodyRenderCount = 0;
  const bodyRenderHost = typeof document !== 'undefined' ? document.getElementById('humanEditorControls') : null;
  avatar.body.onBeforeRender = () => {
    bodyRenderCount++;
    if (bodyRenderHost) bodyRenderHost.dataset.bodyRenderCount = String(bodyRenderCount);
  };
  // Diagnostic fallback: isolate body geometry/skinning from PBR lighting and
  // normal-dependent shading. Keep the same skin atlas and vertex colors.
  if (gender === 'female') {
    const sourceMaterial = avatar.skinMat;
    const diagnosticMaterial = new MeshBasicMaterial({
      // Deliberately remove every texture/light dependency for one isolation run.
      map: null,
      color: new Color('#ff00ff'),
      vertexColors: false,
      side: DoubleSide,
      transparent: false,
      depthTest: false,
      depthWrite: false,
      wireframe: false,
    });
    avatar.skinMat = diagnosticMaterial;
    avatar.body.material = diagnosticMaterial;
    sourceMaterial.dispose();
  }
  const bodyAudit = assertRenderableBody('inicialización');
  console.info('SWORD STUDIO: malla corporal renderizable.', { gender, ...bodyAudit });
  syncCustomGarmentMorphs();
  restoreFullBodySurface();
  clothingSurface.refresh();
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
    config = normalize({ ...config, gender: nextGender === 'male' ? 1 : 0, clothes: compatibleClothes }, editor);
    await avatar.setConfig(config);
    assertRenderableBody('actualización de apariencia');
    syncCustomGarmentMorphs();
    restoreFullBodySurface();
    clothingSurface.refresh();
    applyWardrobeRenderLayers();
    applyNailColor();
    applyMakeup();
    await tattooManager.setLayers(config.tattoos);
    return { editor, config };
  };
  const setConfig = async (nextConfig) => {
    config = normalize(nextConfig, editor);
    await avatar.setConfig(config);
    syncCustomGarmentMorphs();
    restoreFullBodySurface();
    clothingSurface.refresh();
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
    getAnatomyModules: () => anatomyModuleStatus.modules.filter(module => module.gender === 'unisex' || module.gender === (config.gender === 1 ? 'male' : 'female')),
    getAnatomyModuleStatus: () => ({ available: anatomyModuleStatus.available, count: anatomyModuleStatus.modules.length, errors: [...anatomyModuleStatus.errors] }),
    getSecondaryMotionStatus: () => ({ enabled: config.gender === 0, anchorsAvailable: secondaryAnchors.available, anchors: Object.values(secondaryAnchors).filter(Boolean).length, skinDeformationBound: !!secondarySurface.available, vertices: secondarySurface.vertexCount || 0, clothing: clothingSurface.getStatus(), note: secondarySurface.available ? 'La piel y las prendas equipadas reciben desplazamientos localizados de las cuatro zonas anatómicas.' : (secondarySurface.reason || 'La malla corporal no está conectada a la simulación.') }),
    updateSecondaryMotion: (delta, motionState = {}) => {
      if (!secondaryMotion || config.gender !== 0) return null;
      const action = classifySecondaryMotionAction(motionState.action || 'idle');
      const chestBone = secondaryAnchors.breastLeft?.parent;
      const pelvisBone = secondaryAnchors.gluteLeft?.parent;
      const chestDynamics = sampleBoneDynamics(chestBone, delta);
      const pelvisDynamics = sampleBoneDynamics(pelvisBone, delta);
      const zoneAccelerations = {};
      for (const name of secondaryMotion.getZoneNames()) {
        const breast = name.startsWith('breast');
        const dynamics = breast ? chestDynamics : pelvisDynamics;
        const base = name.startsWith('breast')
          ? (name.endsWith('Left') ? [-0.075, 0.015, 0.055] : [0.075, 0.015, 0.055])
          : (name.endsWith('Left') ? [-0.075, -0.055, -0.045] : [0.075, -0.055, -0.045]);
        const radius = new Vector3(...base);
        const rotational = dynamics
          ? crossVector(dynamics.angularAcceleration, radius).add(
              crossVector(dynamics.angularVelocity, crossVector(dynamics.angularVelocity, radius))
            )
          : new Vector3();
        const translation = dynamics?.acceleration || new Vector3();
        zoneAccelerations[name] = dynamics ? {
          x: translation.x + rotational.x,
          y: translation.y + rotational.y,
          z: translation.z + rotational.z
        } : null;
      }
      const offsets = secondaryMotion.step({
        action,
        phase: Number(motionState.phase) || 0,
        breathing: motionState.breathing !== false,
        impact: Number(motionState.impact) || 0,
        dt: delta,
        acceleration: motionState.acceleration || { x: 0, y: 0, z: 0 },
        zoneAccelerations,
        motionSourceAvailable: !!(chestDynamics || pelvisDynamics),
        poseMotion: motionState.poseMotion || { x: 0, y: 0, z: 0 }
      });
      for (const name of secondaryMotion.getZoneNames()) {
        const anchor = secondaryAnchors[name];
        if (!anchor) continue;
        const base = name.startsWith('breast')
          ? (name.endsWith('Left') ? [-0.075, 0.015, 0.055] : [0.075, 0.015, 0.055])
          : (name.endsWith('Left') ? [-0.075, -0.055, -0.045] : [0.075, -0.055, -0.045]);
        const offset = offsets[name];
        anchor.position.set(base[0] + offset.x, base[1] + offset.y, base[2] + offset.z);
      }
      secondarySurface.update?.(delta);
      clothingSurface.update?.(delta);
      return offsets;
    },
    getFacialHair: () => pkg.manifest.proxies.filter(proxy => faceHairIds.has(proxy.id)).map(proxy => ({ ...proxy, label: FACEHAIR_LABELS[proxy.id] || proxy.id, preview: proxy.preview ? `${FACEHAIR_ASSET_BASE}/${(proxy.preview.startsWith('facehair/') ? proxy.preview.slice(9) : proxy.preview)}` : null })),
    getBodyStatus,
    getEyeStatus: () => {
      const mesh = avatar.group.getObjectByName('eyes-high-poly');
      const materials = mesh ? (Array.isArray(mesh.material) ? mesh.material : [mesh.material]) : [];
      const material = materials.find(item => item?.map) || materials[0] || null;
      const image = material?.map?.image;
      return {
        meshFound: !!mesh,
        textureReady: !!image && (image.width || image.videoWidth || 0) > 0 && (image.height || image.videoHeight || 0) > 0,
        textureWidth: image?.width || image?.videoWidth || 0,
        textureHeight: image?.height || image?.videoHeight || 0,
        neutralTint: material?.color?.getHexString?.() === 'ffffff',
        vertexColorsDisabled: material?.vertexColors === false,
      };
    },
    getBaseGender: () => gender,
    getWardrobe: () => pkg.manifest.proxies.filter(proxy => wardrobeIds.has(proxy.id)).map(proxy => ({ ...proxy, categoryLabel: WARDROBE_CATEGORY_LABELS[proxy.category] || 'Accesorios', label: WARDROBE_LABELS[proxy.id] || proxy.label || proxy.id, fit: proxy.assetFit || fitForId(proxy.id), preview: proxy.preview ? `${WARDROBE_ASSET_BASE}/${(proxy.preview.startsWith('wardrobe/') ? proxy.preview.slice(9) : proxy.preview)}` : null })).filter(item => item.fit === 'unisex' || item.fit === gender),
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
