import { HumanAvatar, loadHumanPackage } from 'https://esm.sh/gh/abdulrehman043/humanforge@b629cbc9106f0565c909c4fa15cd91e5c98b38cf/src/human/runtime.ts?external=three';
import { createHumanEditor } from 'https://esm.sh/gh/abdulrehman043/humanforge@b629cbc9106f0565c909c4fa15cd91e5c98b38cf/src/human/editor.ts?external=three';

export const HUMAN_ASSET_BASE = 'https://cdn.jsdelivr.net/gh/abdulrehman043/humanforge@b629cbc9106f0565c909c4fa15cd91e5c98b38cf/assets/human';
export const FACEHAIR_ASSET_BASE = 'https://cdn.jsdelivr.net/gh/viancyticanalcom-lgtm/SWORD-STUDIO@main/assets/facehair';

const FACEHAIR_LABELS = {
  culturalibre_faun_beard: 'Barba fauno',
  grinsegold_beard_sigmund_wip: 'Barba completa',
  rehmanpolanski_beard_viking: 'Barba vikinga trenzada',
  rehmanpolanski_moustache_viking: 'Bigote vikingo',
  wdg_scruffy_beard: 'Barba corta',
};

export async function loadHumanBase({ gender = 'female', config: savedConfig = null } = {}) {
  const pkg = await loadHumanPackage(HUMAN_ASSET_BASE, {
    textureFormat: 'webp',
    fetch: async (url) => {
      const response = await fetch(url, { cache: 'force-cache' });
      if (!response.ok) throw new Error(`No se pudo descargar un recurso de personaje (${response.status}).`);
      return response.arrayBuffer();
    },
  });
  let faceHairIds = new Set();
  try {
    const response = await fetch(`${FACEHAIR_ASSET_BASE}/manifest.json`, { cache: 'force-cache' });
    if (response.ok) {
      const overlay = await response.json();
      const proxies = Array.isArray(overlay.proxies) ? overlay.proxies : [];
      faceHairIds = new Set(proxies.map(proxy => proxy.id));
      pkg.manifest.proxies.push(...proxies);
      const originalFetchBinary = pkg.fetchBinary.bind(pkg);
      pkg.fetchBinary = (url) => {
        const marker = '/facehair/';
        if (url.includes(marker)) return originalFetchBinary(`${FACEHAIR_ASSET_BASE}/${url.split(marker).pop()}`);
        return originalFetchBinary(url);
      };
      const originalGetTexture = pkg.getTexture.bind(pkg);
      pkg.getTexture = (key, tier, nativeSize) => {
        if (!key.startsWith('facehair/')) return originalGetTexture(key, tier, nativeSize);
        const relative = key.slice('facehair/'.length);
        const url = `${FACEHAIR_ASSET_BASE}/${relative}.webp`;
        let texture = pkg.textureCache.get(url);
        if (!texture) {
          texture = pkg.loadTexture(url, nativeSize).then(tex => {
            tex.colorSpace = key.endsWith('_n') ? '' : 'srgb';
            tex.flipY = false;
            tex.needsUpdate = true;
            return tex;
          });
          pkg.textureCache.set(url, texture);
          texture.catch(() => pkg.textureCache.delete(url));
        }
        return texture;
      };
    }
  } catch (error) {
    console.warn('SWORD STUDIO: optional facial-hair pack not available yet.', error);
  }
  const editorPackage = { ...pkg, manifest: { ...pkg.manifest, proxies: pkg.manifest.proxies.filter(proxy => !faceHairIds.has(proxy.id)) } };
  const avatar = new HumanAvatar(pkg);
  avatar.textureSize = '512';
  avatar.anisotropy = 1;
  avatar.normalMaps = false;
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
  const makeEditor = (bodyType) => createHumanEditor(editorPackage, {
    gender: bodyType,
    detailRange: 0.8,
    sections: ['body', 'face', 'skin', 'eyes', 'brows', 'nose', 'mouth', 'ears', 'hair', 'outfit', 'shoes', 'hat', 'headwear'],
    labels,
  });
  const normalize = (nextConfig, activeEditor) => {
    const selected = (nextConfig.clothes || []).filter(id => faceHairIds.has(id)).slice(0, 1);
    const normalized = activeEditor.normalize(nextConfig);
    normalized.clothes = [...normalized.clothes.filter(id => !faceHairIds.has(id)), ...selected];
    return normalized;
  };
  let editor = makeEditor(gender);
  let config = normalize(savedConfig || editor.initial, editor);
  await avatar.setConfig(config);
  const setGender = async (nextGender) => {
    editor = makeEditor(nextGender);
    config = normalize({ ...config, gender: nextGender === 'male' ? 1 : 0 }, editor);
    await avatar.setConfig(config);
    return { editor, config };
  };
  const setConfig = async (nextConfig) => {
    config = normalize(nextConfig, editor);
    await avatar.setConfig(config);
    return config;
  };
  return {
    root: avatar.group,
    avatar,
    pkg,
    manifest: pkg.manifest,
    getFacialHair: () => pkg.manifest.proxies.filter(proxy => faceHairIds.has(proxy.id)).map(proxy => ({ ...proxy, label: FACEHAIR_LABELS[proxy.id] || proxy.id, preview: proxy.preview ? `${FACEHAIR_ASSET_BASE}/${(proxy.preview.startsWith('facehair/') ? proxy.preview.slice(9) : proxy.preview)}` : null })),
    getEditor: () => editor,
    getConfig: () => config,
    setGender,
    setConfig,
  };
}
