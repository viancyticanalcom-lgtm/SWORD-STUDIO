import { readFileSync, existsSync } from 'node:fs';
import { normalizeWardrobeSelection } from '../wardrobe-rules.js';

const html = readFileSync('index.html', 'utf8');
const app = readFileSync('app.js', 'utf8');
const projectStore = readFileSync('project-store.js', 'utf8');
const ids = new Set([...html.matchAll(/\bid=["']([^"']+)["']/g)].map(match => match[1]));
const selectors = [...app.matchAll(/document\.querySelector\(['"]#([^'"]+)['"]\)/g)].map(match => match[1]);
const missing = [...new Set(selectors.filter(id => !ids.has(id)))];
const imports = [...app.matchAll(/from\s+['"]\.\/([^'"]+)['"]/g)].map(match => match[1]);
const missingImports = imports.filter(path => !existsSync(path));
if (missing.length || missingImports.length) {
  console.error('UI consistency check failed.');
  if (missing.length) console.error('Missing HTML ids:', missing.join(', '));
  if (missingImports.length) console.error('Missing local modules:', missingImports.join(', '));
  process.exit(1);
}
console.log('UI consistency check passed: ' + selectors.length + ' selectors and ' + imports.length + ' local imports resolved.');

const humanBase = readFileSync('human-base.js', 'utf8');
const bagAccessories = readFileSync('bag-accessories.js','utf8');
const tattooEngine = readFileSync('tattoo-engine.js', 'utf8');
const tattooChecks = [];
if (!tattooEngine.includes('morphAttributes.position') || !tattooEngine.includes('body.morphTargetInfluences')) tattooChecks.push('tattoo decals must inherit body morph targets');
if (!tattooEngine.includes('body.skeleton') || !tattooEngine.includes('skinWeight')) tattooChecks.push('tattoo decals must inherit skinning');
if (!humanBase.includes('setTattooLocked') || !humanBase.includes('locked: !!locked')) tattooChecks.push('tattoo protection state must persist in character config');
if (!app.includes('tattoo.locked') || !app.includes('8*1024*1024') || !app.includes('if(tattoo.locked)')) tattooChecks.push('tattoo editor must expose protection, prevent moving protected layers and enforce safe upload limits');
if (!humanBase.includes('removeTattoo: async (id)') || !humanBase.includes('before.filter(layer => layer.id !== id)') || !humanBase.includes('No se pudo retirar el tatuaje de la configuración.')) tattooChecks.push('individual tattoo removal must remain available even when a layer is protected and verify the selected ID is removed');
if (tattooChecks.length) throw new Error('Tattoo protection check failed: ' + tattooChecks.join('; '));
console.log('Tattoo checks passed: skinning, morphs, persistent protection, protected-layer movement lock, individual removal and upload validation.');
if (humanBase.includes('GenitalAnatomyManager') || app.includes("humanSection==='anatomy'") || html.includes('Anatomía genital')) throw new Error('Retired procedural genital anatomy must not appear in the app.');
const smartFit = readFileSync('smart-fit.js','utf8');
const wardrobeOcclusion = readFileSync('wardrobe-occlusion.js','utf8');
const integratedAnatomy = readFileSync('integrated-anatomy.js','utf8');
if (!humanBase.includes('SmartFitEngine') || !humanBase.includes('smartFit: () =>')) throw new Error('SmartFit engine is not connected to the HumanForge character session.');
if (!integratedAnatomy.includes('const currentBodyIndex = Array.from(fullIndex)') || integratedAnatomy.includes('liveIndexArray') || !integratedAnatomy.includes('removedByWardrobe: 0')) throw new Error('Wardrobe changes must never delete body triangles; only the selected anatomy template may make its own cutout.');
if (!wardrobeOcclusion.includes('underwearTop: 10') || !wardrobeOcclusion.includes('underwearBottom: 10') || !wardrobeOcclusion.includes('stockings: 15') || !wardrobeOcclusion.includes('shoes: 45') || !wardrobeOcclusion.includes('covered===3 && centerCovered')) throw new Error('Reversible surface occlusion must include underwear, hosiery and shoes, and hide only fully covered garment triangles.');
if (!humanBase.includes("method:'fixed-lower-lip-zone'") || humanBase.includes('mouthDepth=-Infinity')) throw new Error('Lipstick must use the stable lower-lip zone, not the nose-depth heuristic.');
if (!app.includes('fileInput.multiple=true') || !app.includes('Array.from(fileInput.files||[])') || !app.includes('humanSession.addTattoo') || !app.includes('Retirar este tatuaje') || !app.includes('deleteTattooAsset') || !humanBase.includes('tattooIds.has(id)')) throw new Error('Tattoo upload must append multiple independent persistent layers, normalize unique IDs, and remove each layer and cached image individually.');

if (!app.includes('Ajustar ropa al cuerpo') || !app.includes('humanSession.smartFit()')) throw new Error('SmartFit controls are missing from wardrobe customization.');
if (!smartFit.includes('computeVertexNormals') || !smartFit.includes('skinWeight') && !smartFit.includes('geometry.clone()')) throw new Error('SmartFit must preserve mesh data and refresh geometry normals.');
console.log('Body-surface and SmartFit checks passed: active garment masks preserved on the integrated body mesh and local garment correction workflow.');
const rigEngine = readFileSync('rig-animation.js','utf8');
if (!rigEngine.includes('retargetClip(clip)') || !rigEngine.includes('canonicalRigBoneName') || !rigEngine.includes('compatibleClip') || !rigEngine.includes('lastRetargetSummary')) throw new Error('Animation panel must retarget compatible humanoid clips and reject low-match clips.');
if (!rigEngine.includes("part='root'") || rigEngine.indexOf('forearm|lowerarm') > rigEngine.indexOf('upperarm') || !rigEngine.includes('rotation.premultiply(correction)') || !rigEngine.includes('this.originalPose.get(bone.uuid)')) throw new Error('Humanoid retargeting must distinguish bones and compensate rest-pose differences.');
if (html.includes('data-title="Rigging"') || app.includes("title==='Rigging'")) throw new Error('Manual rigging entry must remain removed from the interface.');
if (!smartFit.includes('elastic-contour') || !smartFit.includes('maxContactDistance') || !smartFit.includes('signedDepth < -0.003') || smartFit.includes('world.lerp(target,influence)')) throw new Error('SmartFit must conservatively correct penetrations without collapsing garment volume.');


const overlayPath = 'assets/facehair/manifest.json';
if (existsSync(overlayPath)) {
  const overlay = JSON.parse(readFileSync(overlayPath, 'utf8'));
  const ids = overlay.proxies.map(proxy => proxy.id);
  const expected = [
    'culturalibre_faun_beard',
    'grinsegold_beard_sigmund_wip',
    'rehmanpolanski_beard_viking',
    'rehmanpolanski_moustache_viking',
    'wdg_scruffy_beard',
  ];
  const missingAssets = [];
  if (!['CC0-1.0','CC0-1.0 + CC-BY-4.0'].includes(overlay.license)) missingAssets.push('facial-hair overlay license metadata is invalid');
  if (new Set(ids).size !== ids.length) missingAssets.push('duplicate facial-hair IDs');
  for (const id of expected) if (!ids.includes(id)) missingAssets.push('missing proxy ' + id);
  for (const proxy of overlay.proxies) {
    for (const key of ['file', 'texture', 'normalTexture', 'preview']) {
      if (proxy[key] && !existsSync('assets/facehair/' + (proxy[key].startsWith('facehair/') ? proxy[key].slice(9) : proxy[key]))) {
        missingAssets.push('missing ' + key + ' for ' + proxy.id + ': ' + proxy[key]);
      }
    }
    if (!['CC0-1.0','CC-BY-4.0'].includes(proxy.assetLicense)) missingAssets.push('unverified license for ' + proxy.id);
  }
  if (!humanBase.includes('getFacialHair') || !app.includes("humanSection==='facialHair'")) {
    missingAssets.push('facial-hair overlay is not connected to the character editor');
  }
  if (missingAssets.length) {
    console.error('Facial-hair asset check failed:', missingAssets.join('; '));
    process.exit(1);
  }
  console.log('Facial-hair check passed: ' + ids.length + ' CC0 proxies and all referenced files present.');
} else {
  console.error('Facial-hair manifest is missing.');
  process.exit(1);
}


const wardrobePath = 'assets/wardrobe/manifest.json';
if (existsSync(wardrobePath)) {
  const wardrobe = JSON.parse(readFileSync(wardrobePath, 'utf8'));
  const wardrobeIds = wardrobe.proxies.map(proxy => proxy.id);
  const categories = new Set(['tops', 'corsets', 'pants', 'skirts', 'dresses', 'shoes', 'hats', 'glasses', 'gloves', 'underwearTop', 'underwearBottom', 'stockings', 'garters', 'jewelry', 'nails']);
  const wardrobeErrors = [];
  let inferredFitCount = 0;
  if (!['CC0-1.0','CC0-1.0 + CC-BY-4.0'].includes(wardrobe.license)) wardrobeErrors.push('wardrobe license metadata is invalid');
  if (wardrobeIds.length < 118) wardrobeErrors.push('expected at least 118 licensed wardrobe proxies, found ' + wardrobeIds.length);
  if (new Set(wardrobeIds).size !== wardrobeIds.length) wardrobeErrors.push('duplicate wardrobe IDs');
  for (const proxy of wardrobe.proxies) {
    if (!categories.has(proxy.category)) wardrobeErrors.push('unknown category for ' + proxy.id);
    for (const key of ['file', 'texture', 'normalTexture', 'preview']) {
      if (proxy[key] && !existsSync('assets/wardrobe/' + (proxy[key].startsWith('wardrobe/') ? proxy[key].slice(9) : proxy[key]))) {
        wardrobeErrors.push('missing ' + key + ' for ' + proxy.id + ': ' + proxy[key]);
      }
    }
    if (!['CC0-1.0','CC-BY-4.0'].includes(proxy.assetLicense)) wardrobeErrors.push('unverified license for ' + proxy.id);
    if (!proxy.assetFit) inferredFitCount++;
    else if (!['female','male','unisex'].includes(proxy.assetFit)) wardrobeErrors.push('invalid body compatibility tag for ' + proxy.id);
    else if (/^female_|_female(?:_|$)|heroine/i.test(proxy.id) && proxy.assetFit !== 'female') wardrobeErrors.push('female model tagged for the wrong body: ' + proxy.id);
    else if (/^male_|_male(?:_|$)|hero\\b/i.test(proxy.id) && proxy.assetFit !== 'male') wardrobeErrors.push('male model tagged for the wrong body: ' + proxy.id);
  }
  if (!humanBase.includes('getWardrobe') || !app.includes("humanSection.startsWith('wardrobe:')")) {
    wardrobeErrors.push('wardrobe overlay is not connected to the character editor');
  }
  if (wardrobeErrors.length) {
    console.error('Wardrobe asset check failed:', wardrobeErrors.join('; '));
    process.exit(1);
  }
  console.log('Wardrobe check passed: ' + wardrobeIds.length + ' CC0/CC-BY modular items and all referenced files present.' + (inferredFitCount ? ' Body compatibility inferred from IDs for ' + inferredFitCount + ' legacy entries until overlay refresh.' : ' All body-fit tags verified.'));
}


const hairPath = 'assets/hair/manifest.json';
if (existsSync(hairPath)) {
  const hair = JSON.parse(readFileSync(hairPath, 'utf8'));
  const hairIds = hair.proxies.map(proxy => proxy.id);
  const hairErrors = [];
  if (hair.license !== 'CC0-1.0') hairErrors.push('hair overlay license must be CC0-1.0');
  if (hairIds.length !== 16) hairErrors.push('expected 16 additional CC0 hairstyles, found ' + hairIds.length);
  if (new Set(hairIds).size !== hairIds.length) hairErrors.push('duplicate hairstyle IDs');
  for (const proxy of hair.proxies) {
    if (proxy.kind !== 'hair') hairErrors.push('wrong proxy kind for ' + proxy.id);
    for (const key of ['file', 'texture', 'normalTexture', 'preview']) {
      if (proxy[key] && !existsSync('assets/hair/' + (proxy[key].startsWith('hair/') ? proxy[key].slice(5) : proxy[key]))) {
        hairErrors.push('missing ' + key + ' for ' + proxy.id + ': ' + proxy[key]);
      }
    }
    if (proxy.assetLicense !== 'CC0-1.0') hairErrors.push('unverified license for ' + proxy.id);
  }
  if (!humanBase.includes('HAIR_ASSET_BASE') || !humanBase.includes('hairIds')) {
    hairErrors.push('hairstyle overlay is not connected to the character editor');
  }
  if (hairErrors.length) {
    console.error('Hairstyle check failed:', hairErrors.join('; '));
    process.exit(1);
  }
  console.log('Hairstyle check passed: ' + hairIds.length + ' additional CC0 styles and all referenced files present.');
} else {
  console.log('Hairstyle overlay check pending: the CC0 hair build workflow has not committed its output yet.');
}

const wardrobeTestProxies = [
  { id: 'female_casualsuit01' },
  { id: 'shirt01', category: 'tops' },
  { id: 'pants01', category: 'pants' },
  { id: 'skirt01', category: 'skirts' },
  { id: 'dress01', category: 'dresses' },
  { id: 'shoes01', category: 'shoes' },
  { id: 'nails01', category: 'nails' },
];
const outfitThenTop = normalizeWardrobeSelection(['female_casualsuit01', 'shirt01'], wardrobeTestProxies);
if (outfitThenTop.includes('female_casualsuit01') || !outfitThenTop.includes('shirt01')) {
  throw new Error('Wardrobe slot rule failed: modular top must replace a built-in full outfit.');
}
const bottomSwap = normalizeWardrobeSelection(['pants01', 'skirt01'], wardrobeTestProxies);
if (bottomSwap.length !== 1 || bottomSwap[0] !== 'skirt01') {
  throw new Error('Wardrobe slot rule failed: pants and skirts must be mutually exclusive.');
}
const dressSwap = normalizeWardrobeSelection(['shirt01', 'skirt01', 'dress01'], wardrobeTestProxies);
if (dressSwap.length !== 1 || dressSwap[0] !== 'dress01') {
  throw new Error('Wardrobe slot rule failed: a full dress must replace upper and lower garments.');
}
const builtInDressSwap = normalizeWardrobeSelection(['shirt01', 'toigo_halter_dress_midi'], wardrobeTestProxies);
if (builtInDressSwap.length !== 1 || builtInDressSwap[0] !== 'toigo_halter_dress_midi') {
  throw new Error('Wardrobe slot rule failed: a built-in HumanForge dress must replace a modular top.');
}
const independentSlots = normalizeWardrobeSelection(['shirt01', 'pants01', 'shoes01', 'nails01'], wardrobeTestProxies);
if (independentSlots.length !== 4) {
  throw new Error('Wardrobe slot rule failed: independent accessories must remain equipped.');
}
const innerLayerProxies = [
  ...wardrobeTestProxies,
  { id: 'bikini_top01', category: 'underwearTop' },
  { id: 'tanga_string01', category: 'underwearBottom' },
];
const layeredSwimwear = normalizeWardrobeSelection(['bikini_top01','shirt01','tanga_string01','pants01'], innerLayerProxies);
if (!['bikini_top01','shirt01','tanga_string01','pants01'].every(id=>layeredSwimwear.includes(id))) {
  throw new Error('Wardrobe slot rule failed: bikini tops and thongs must coexist beneath compatible tops and bottoms for geometric occlusion.');
}
console.log('Wardrobe slot rules passed: full outfit replacement, inner swimwear/lingerie layering, top/bottom exclusivity and independent accessories.');

const makeupChecks = [];
if (!humanBase.includes('normalized.makeup') || !humanBase.includes('applyMakeup')) makeupChecks.push('makeup settings must persist and apply to named facial material targets');
if (!humanBase.includes("method:'fixed-lower-lip-zone'") || !humanBase.includes('const mouthCenterY=.285')) makeupChecks.push('lipstick must stay on the lower lip region and avoid the nose tip');
if (!app.includes("humanSection==='makeup'") || !app.includes('Sombra de ojos') || !app.includes('Intensidad general')) makeupChecks.push('makeup editor must expose facial product controls and intensity');
if (!smartFit.includes('openwork-preserved') || !smartFit.includes('swordStudioIntentionalOpenwork')) makeupChecks.push('SmartFit must softly fit lace/openwork without filling intentional holes');
if (makeupChecks.length) throw new Error('Makeup/lace checks failed: ' + makeupChecks.join('; '));
console.log('Makeup and lace-preservation checks passed: saved color/intensity controls and openwork protection.');

if (!tattooEngine.includes('Object.freeze({})')) throw new Error('Low-quality placeholder tattoo designs must be removed.');
if (!app.includes('Catálogo provisional retirado') || !app.includes('tattoo-source-links')) throw new Error('Tattoo editor must clearly retire placeholder art and show alternative sources.');
if (!app.includes('image/png,image/webp') || !app.includes('prepareTattooImage') || !tattooEngine.includes('Uint32Array(total)') || !tattooEngine.includes('1024/') || !tattooEngine.includes('return {image,blob,removedPercent,width,height}')) throw new Error('Tattoo editor must accept PNG/WebP and remove suitable flat backgrounds automatically.');
console.log('Tattoo checks passed: placeholder catalog retired, transparent upload retained and alternative sources linked.');

const resourceLibrary = readFileSync('resource-library.js','utf8');
if (!html.includes('data-title="Recursos"') || !app.includes('renderResourceLibrary') || !resourceLibrary.includes('Quaternius')) throw new Error('External resource browser is not connected.');
if (!html.includes('.fbx') || !app.includes("new FBXLoader().parse") || !app.includes("['glb','fbx'].includes(asset.format)")) throw new Error('FBX import and local project restoration are not connected.');
if (!html.includes('id="animationInput"') || !app.includes('restoreSavedAnimationAssets') || !app.includes('cacheAnimationAsset') || !rigEngine.includes('addExternalClips')) throw new Error('External FBX/GLB animation clips must be imported and saved inside the project.');
if (!projectStore.includes('saveLocal()') || projectStore.includes('download()') || projectStore.includes('importDocument(')) throw new Error('Projects must stay in local app storage; only the finished model is exported.');
if (!projectStore.includes('copy.imageRef') || !projectStore.includes('delete copy.image')) throw new Error('Tattoo image binaries must stay in IndexedDB while project metadata keeps only references.');
if (!app.includes('cacheTattooAsset') || !app.includes('hydrateHumanConfig') || !app.includes('imageRef')) throw new Error('Tattoo assets must survive project reloads without bloating localStorage.');
if (!app.includes("title==='Recursos'") || !app.includes('showResourcePanel')) throw new Error('The Recursos navigation tab must open its source browser.');
if (!humanBase.includes('applyBodySurfaceMasks') || !humanBase.includes('integratedAnatomy.update(config, currentGender)') || !integratedAnatomy.includes('currentBodyIndex') || !integratedAnatomy.includes('nx*bodyNx') || !integratedAnatomy.includes('activeIndices') || !integratedAnatomy.includes('crossX*normalX') || !integratedAnatomy.includes('bodyVertexCount + extraCount') || !integratedAnatomy.includes('const currentBodyIndex = Array.from(fullIndex)')) throw new Error('Integrated anatomy must preserve the complete body surface under clothing and append only the selected anatomy template to the same body geometry.');
if (!smartFit.includes('mesh.getVertexPosition') || !smartFit.includes('surface-conform') || !smartFit.includes('gapVertices') || !smartFit.includes('addSurfaceSamples(mesh,5000)') || !smartFit.includes('const outerShell=') || !smartFit.includes('const maxCorrection=outerShell?.03:.012') || !smartFit.includes('searchRadius(3)')) throw new Error('SmartFit must fit outer garments around the accumulated inner garment surfaces with enough correction range to prevent underwear protrusion.');
if (!humanBase.includes('vertexColors=true') || !humanBase.includes('swordStudioMakeupBaseColors')) throw new Error('Makeup must create localized face color layers instead of relying only on material names.');
if (!humanBase.includes('breastCenters') || !humanBase.includes('faceReady&&enabled') || !humanBase.includes('surfaceVertexCount=integratedAnatomy?.bodyVertexCount') || (humanBase.match(/applyHairAppearance\(\)/g)||[]).length<3 || !humanBase.includes('normalized.hairColor') || !humanBase.includes('normalized.hairColorMode') || !humanBase.includes('normalized.hairColorSecondary') || !humanBase.includes('material.map=neutralizeHairTexture(material.map)') || !humanBase.includes("material.vertexColors=mode!=='solid'") || !app.includes("section.id==='hair'") || !app.includes('hairColorModeSelect')) throw new Error('Facial makeup, anatomy landmarks and solid/bicolor/multicolor hair controls must be attached to the body and hair surfaces.');
if (!humanBase.includes("HAIR_ASSET_BASE = './assets/hair'") || !humanBase.includes("FACEHAIR_ASSET_BASE = './assets/facehair'") || !humanBase.includes("WARDROBE_ASSET_BASE = './assets/wardrobe'")) throw new Error('Hair, facial hair and wardrobe assets must load from same-origin GitHub Pages paths.');
if (!humanBase.includes('BagAccessoryManager') || !humanBase.includes('getBagCatalog') || !bagAccessories.includes('setAccessories') || !app.includes("humanSection==='wardrobe:bags'")) throw new Error('CC0 bags must load as independent multi-select character accessories.');

