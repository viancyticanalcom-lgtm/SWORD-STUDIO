import { HumanAvatar, loadHumanPackage } from 'https://esm.sh/gh/abdulrehman043/humanforge@b629cbc9106f0565c909c4fa15cd91e5c98b38cf/src/human/runtime.ts?external=three';
import { createHumanEditor } from 'https://esm.sh/gh/abdulrehman043/humanforge@b629cbc9106f0565c909c4fa15cd91e5c98b38cf/src/human/editor.ts?external=three';

export const HUMAN_ASSET_BASE = 'https://cdn.jsdelivr.net/gh/abdulrehman043/humanforge@b629cbc9106f0565c909c4fa15cd91e5c98b38cf/assets/human';

export async function loadHumanBase({ gender = 'female', config: savedConfig = null } = {}) {
  const pkg = await loadHumanPackage(HUMAN_ASSET_BASE, {
    textureFormat: 'webp',
    fetch: async (url) => {
      const response = await fetch(url, { cache: 'force-cache' });
      if (!response.ok) throw new Error(`No se pudo descargar un recurso de personaje (${response.status}).`);
      return response.arrayBuffer();
    },
  });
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
  const makeEditor = (bodyType) => createHumanEditor(pkg, {
    gender: bodyType,
    detailRange: 0.8,
    sections: ['body', 'face', 'skin', 'eyes', 'brows', 'nose', 'mouth', 'ears', 'hair', 'outfit', 'shoes', 'hat', 'headwear'],
    labels,
  });
  let editor = makeEditor(gender);
  let config = editor.normalize(savedConfig || editor.initial);
  await avatar.setConfig(config);
  const setGender = async (nextGender) => {
    editor = makeEditor(nextGender);
    config = editor.normalize({ ...config, gender: nextGender === 'male' ? 1 : 0 });
    await avatar.setConfig(config);
    return { editor, config };
  };
  const setConfig = async (nextConfig) => {
    config = editor.normalize(nextConfig);
    await avatar.setConfig(config);
    return config;
  };
  return {
    root: avatar.group,
    avatar,
    pkg,
    manifest: pkg.manifest,
    getEditor: () => editor,
    getConfig: () => config,
    setGender,
    setConfig,
  };
}
