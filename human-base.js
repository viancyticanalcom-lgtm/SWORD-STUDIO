import { SRGBColorSpace, Color, Float32BufferAttribute, Uint16BufferAttribute, BufferAttribute, BufferGeometry, Box3, Vector3, DoubleSide, SkinnedMesh } from 'three';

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
import { normalizeWardrobeSelection, wardrobeProfile } from './wardrobe-rules.js';
import { SmartFitEngine } from './smart-fit.js';

export const HUMAN_ASSET_BASE = 'https://cdn.jsdelivr.net/gh/abdulrehman043/humanforge@b629cbc9106f0565c909c4fa15cd91e5c98b38cf/assets/human';
export const HAIR_ASSET_BASE = 'https://cdn.jsdelivr.net/gh/viancyticanalcom-lgtm/SWORD-STUDIO@sword-studio-integral/assets/hair';
export const FACEHAIR_ASSET_BASE = 'https://cdn.jsdelivr.net/gh/viancyticanalcom-lgtm/SWORD-STUDIO@sword-studio-integral/assets/facehair';
export const WARDROBE_ASSET_BASE = 'https://cdn.jsdelivr.net/gh/viancyticanalcom-lgtm/SWORD-STUDIO@sword-studio-integral/assets/wardrobe';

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

export async function loadHumanBase({ gender = 'female', config: savedConfig = null } = {}) {
  const { HumanAvatar, loadHumanPackage, createHumanEditor } = await loadHumanForgeModules();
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
  const tattooManager = new TattooLayerManager(avatar);
  const smartFitEngine = new SmartFitEngine(avatar);
  // HumanForge deletes skin triangles under worn proxies. Keep the complete body
  // surface so imperfect garments cannot expose artificial holes in the skin.
  let anatomyDeleteVerts = new Set();
  let anatomyStatus = 'Pendiente de cargar';
  const restoreFullBodySurface = () => {
    const geometry=avatar.body?.geometry;
    const fullIndex=avatar.fullIndex;
    const mh=avatar.mh;
    if(!geometry || !fullIndex?.length) return false;
    if(!anatomyDeleteVerts.size || !mh) geometry.setIndex(Array.from(fullIndex));
    else {
      const kept=[];
      for(let i=0;i<fullIndex.length;i+=3){
        const a=mh[fullIndex[i]],b=mh[fullIndex[i+1]],c=mh[fullIndex[i+2]];
        if(anatomyDeleteVerts.has(a)||anatomyDeleteVerts.has(b)||anatomyDeleteVerts.has(c)) continue;
        kept.push(fullIndex[i],fullIndex[i+1],fullIndex[i+2]);
      }
      geometry.setIndex(kept);
    }
    geometry.computeVertexNormals();
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    return true;
  };
  const anatomySources = {
    male: {
      obj:'https://files.makehumancommunity.org/sites/default/files/proxies/2078/1490553077/adult_male_genitalia.obj',
      proxy:'https://files.makehumancommunity.org/sites/default/files/proxies/2078/1490552950/adult_male_genitalia.proxy',
      id:'makehuman-adult-male-genitalia-735',
    },
    female: {
      obj:'https://files.makehumancommunity.org/sites/default/files/proxies/486/1501216705/adult_female_genitalia_remapped.obj',
      proxy:'https://files.makehumancommunity.org/sites/default/files/proxies/486/1503125180/adult_female_genitalia_remapped.proxy',
      id:'makehuman-adult-female-genitalia-remapped-880',
    },
  };
  const anatomySourceCache = new Map();
  const fetchAnatomyText = async url => {
    const response=await fetch(url,{cache:'force-cache'});
    if(!response.ok) throw new Error('HTTP '+response.status+' al descargar '+url);
    return response.text();
  };
  const parseAnatomySource = async bodyType => {
    if(anatomySourceCache.has(bodyType)) return anatomySourceCache.get(bodyType);
    const source=anatomySources[bodyType];
    const pending=(async()=>{
      const [objText,proxyText]=await Promise.all([fetchAnatomyText(source.obj),fetchAnatomyText(source.proxy)]);
      const refs=[],scale=[[0,0,1],[0,0,1],[0,0,1]],deleteVerts=[];
      const meta={};
      let mode='';
      for(const raw of proxyText.split(/\r?\n/)){
        const line=raw.trim();
        if(!line||line.startsWith('#')) continue;
        const p=line.split(/\s+/);
        if(p[0]==='verts'){mode='verts';continue;}
        if(p[0]==='delete_verts'){mode='delete';continue;}
        if(mode==='verts'&&/^-?\d/.test(p[0])){
          refs.push(p.length>=9?p.slice(0,9).map(Number):[Number(p[0]),Number(p[0]),Number(p[0]),1,0,0,0,0,0]);
          continue;
        }
        if(mode==='delete'&&/^\d/.test(p[0])){
          for(let i=0;i<p.length;i++){
            if(p[i+1]==='-'){for(let v=Number(p[i]);v<=Number(p[i+2]);v++)deleteVerts.push(v);i+=2;}
            else deleteVerts.push(Number(p[i]));
          }
          continue;
        }
        if(['x_scale','y_scale','z_scale'].includes(p[0])) scale['xyz'.indexOf(p[0][0])]=[Number(p[1]),Number(p[2]),Number(p[3])*.1];
        else meta[p[0]]=p.slice(1).join(' ');
      }
      if(meta.basemesh&&meta.basemesh!=='hm08') throw new Error('La anatomía '+bodyType+' usa una topología '+meta.basemesh+' incompatible con HumanForge hm08.');
      const vertices=[],uvs=[],faces=[];
      for(const raw of objText.split(/\r?\n/)){
        const line=raw.trim(); if(!line||line.startsWith('#')) continue;
        const p=line.split(/\s+/);
        if(p[0]==='v') vertices.push([Number(p[1]),Number(p[2]),Number(p[3])]);
        else if(p[0]==='vt') uvs.push([Number(p[1]),Number(p[2])]);
        else if(p[0]==='f'){
          const face=p.slice(1).map(token=>{
            const bits=token.split('/');
            return [Number(bits[0])-1,bits[1]?Number(bits[1])-1:-1];
          });
          for(let k=1;k+1<face.length;k++) faces.push([face[0],face[k],face[k+1]]);
        }
      }
      if(!vertices.length||!faces.length||refs.length!==vertices.length) throw new Error('La malla/proxy '+bodyType+' no coincide: vértices OBJ '+vertices.length+', referencias '+refs.length+'.');
      if(!deleteVerts.length) throw new Error('El proxy '+bodyType+' no incluye una máscara delete_verts; se rechaza para evitar una unión con costura.');
      const bodyPrim=avatar.pkg.body;
      const mhAttr=bodyPrim.attributes._MH.array;
      const jointAttr=bodyPrim.attributes.JOINTS_0.array;
      const weightAttr=bodyPrim.attributes.WEIGHTS_0;
      const weightArray=weightAttr.array;
      const weightMax=weightAttr.normalized?(weightArray instanceof Uint8Array?255:weightArray instanceof Uint16Array?65535:weightArray instanceof Int8Array?127:weightArray instanceof Int16Array?32767:1):1;
      const bodyWeights=new Map();
      for(let i=0;i<mhAttr.length;i++){
        const baseIndex=mhAttr[i];
        if(bodyWeights.has(baseIndex)) continue;
        const influences=[];
        for(let k=0;k<4;k++){
          let w=weightArray[i*4+k];
          if(weightAttr.normalized&&weightMax!==1) w=Math.max(-1,w/weightMax);
          if(w>0) influences.push([jointAttr[i*4+k],w]);
        }
        bodyWeights.set(baseIndex,influences);
      }
      const positions=new Float32Array(vertices.length*3);
      const refIndices=new Uint16Array(vertices.length*3);
      const refWeights=new Float32Array(vertices.length*3);
      const offsets=new Float32Array(vertices.length*3);
      const joints=new Uint16Array(vertices.length*4);
      const weights=new Float32Array(vertices.length*4);
      for(let i=0;i<refs.length;i++){
        const [a,b,c,wa,wb,wc,ox,oy,oz]=refs[i];
        if([a,b,c].some(v=>!Number.isInteger(v)||v<0||v>=avatar.pkg.manifest.vertexCount)) throw new Error('La anatomía '+bodyType+' contiene referencias fuera de la base hm08.');
        refIndices.set([a,b,c],i*3);refWeights.set([wa,wb,wc],i*3);offsets.set([ox*.1,oy*.1,oz*.1],i*3);
        const merged=new Map();
        for(const [baseIndex,bary] of [[a,wa],[b,wb],[c,wc]]){
          for(const [bone,w] of bodyWeights.get(baseIndex)||[]) merged.set(bone,(merged.get(bone)||0)+w*bary);
        }
        const top=[...merged.entries()].filter(([,w])=>w>0).sort((x,y)=>y[1]-x[1]).slice(0,4);
        const total=top.reduce((sum,item)=>sum+item[1],0)||1;
        top.forEach(([bone,w],k)=>{joints[i*4+k]=bone;weights[i*4+k]=w/total;});
        if(!top.length) weights[i*4]=1;
      }
      const indexMap=new Map(),uv=[],indices=[],vertexRefs=[];
      const addVertex=([v,t])=>{
        const key=v+'/'+t;
        if(indexMap.has(key)) return indexMap.get(key);
        const next=indexMap.size;indexMap.set(key,next);
        const tex=t>=0&&uvs[t]?uvs[t]:[0,0];
        uv.push(tex[0],1-tex[1]);vertexRefs.push(v);
        return next;
      };
      for(const face of faces){const ids=face.map(addVertex);for(let k=1;k+1<ids.length;k++)indices.push(ids[0],ids[k],ids[k+1]);}
      const count=vertexRefs.length;
      const geo=new BufferGeometry();
      geo.setAttribute('position',new BufferAttribute(new Float32Array(count*3),3));
      geo.setAttribute('normal',new BufferAttribute(new Float32Array(count*3),3));
      geo.setAttribute('uv',new BufferAttribute(new Float32Array(uv),2));
      const skinIndex=new Uint16Array(count*4),skinWeight=new Float32Array(count*4);
      const proxyRefs=new Uint16Array(count*3),refw=new Float32Array(count*3),offs=new Float32Array(count*3);
      for(let i=0;i<count;i++){
        const v=vertexRefs[i];
        skinIndex.set(joints.subarray(v*4,v*4+4),i*4);skinWeight.set(weights.subarray(v*4,v*4+4),i*4);
        proxyRefs.set(refIndices.subarray(v*3,v*3+3),i*3);refw.set(refWeights.subarray(v*3,v*3+3),i*3);offs.set(offsets.subarray(v*3,v*3+3),i*3);
      }
      geo.setAttribute('skinIndex',new BufferAttribute(skinIndex,4));
      geo.setAttribute('skinWeight',new BufferAttribute(skinWeight,4));
      geo.setIndex(count>65535?new Uint32Array(indices):new Uint16Array(indices));
      const ranges=[];for(const v of [...new Set(deleteVerts)].sort((a,b)=>a-b)){const last=ranges[ranges.length-1];if(last&&v===last[1]+1)last[1]=v;else ranges.push([v,v]);}
      return {source,geometry:geo,refs:proxyRefs,refw,offs,scale,deleteVerts:[...new Set(deleteVerts)],deleteRanges:ranges};
    })();
    anatomySourceCache.set(bodyType,pending);
    try{return await pending;}catch(error){anatomySourceCache.delete(bodyType);throw error;}
  };
  const applyAnatomy = async bodyType => {
    anatomyDeleteVerts=new Set();
    const selected=bodyType==='male'?'male':'female';
    const asset=await parseAnatomySource(selected);
    // Underwear can sit in front of the anatomical surface and depth-test it.
    // Only outer garments covering the pelvic area suppress the anatomical proxy.
    const lowerClothing=(config.clothes||[]).some(id=>{
      const proxy=pkg.manifest.proxies.find(item=>item.kind==='clothes'&&item.id===id);
      return ['pants','skirts','dresses','outfit'].includes(proxy?.category);
    });
    const visible=!lowerClothing;
    const old=avatar.proxies.get('anatomy');
    if(old) avatar.removeProxy('anatomy');
    const material=avatar.body.material.clone();
    material.side=DoubleSide;
    material.vertexColors=false;
    material.map=avatar.body.material.map;
    material.color.copy(avatar.body.material.color);
    const mesh=new SkinnedMesh(asset.geometry,material);
    mesh.name='anatomy-'+selected;
    mesh.frustumCulled=false;
    mesh.visible=visible;
    const meta={id:asset.source.id,kind:'anatomy',scale:asset.scale,deleteVerts:visible?asset.deleteRanges:undefined,zDepth:90};
    avatar.proxies.set('anatomy',{meta,mesh,refs:asset.refs,refw:asset.refw,offs:asset.offs});
    anatomyDeleteVerts=visible?new Set(asset.deleteVerts):new Set();
    avatar.reshape();
    restoreFullBodySurface();
    anatomyStatus=visible?'Anatomía '+selected+' cargada; topología hm08 y pesos del esqueleto transferidos.':'Anatomía '+selected+' preparada y oculta por la prenda inferior.';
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
      const tags=[object.name,object.userData?.proxyId,object.userData?.assetId,object.userData?.id].filter(Boolean).map(String);
      const proxy=proxies.find(item=>tags.some(tag=>tag===item.id || tag.toLowerCase().includes(item.id.toLowerCase())));
      if(!proxy) return;
      object.renderOrder=10+wardrobeProfile(proxy,proxies).layer;
      const materials=Array.isArray(object.material)?object.material:[object.material];
      for(const material of materials){if(!material)continue;material.depthTest=true;material.needsUpdate=true;}
    });
  };
  // Reversible transforms adjust a worn proxy without editing its source mesh,
  // UVs, skin weights or the character body.
  const applyWardrobeTransforms = () => {
    const transforms=config.wardrobeTransforms||{},proxies=pkg.manifest.proxies||[];
    avatar.group.traverse(object=>{
      if(!object.isMesh||object===avatar.body)return;
      const tags=[object.name,object.userData?.proxyId,object.userData?.assetId,object.userData?.id].filter(Boolean).map(String);
      const proxy=proxies.find(item=>tags.some(tag=>tag===item.id||tag.toLowerCase().includes(item.id.toLowerCase())));
      if(!proxy)return;
      if(!object.userData.swordWardrobeBaseTransform)object.userData.swordWardrobeBaseTransform={position:object.position.clone(),rotation:object.rotation.clone(),scale:object.scale.clone()};
      const base=object.userData.swordWardrobeBaseTransform;
      object.position.copy(base.position);object.rotation.copy(base.rotation);object.scale.copy(base.scale);
      const adjustment=transforms[proxy.id];if(!adjustment)return;
      const p=adjustment.position||[0,0,0],r=adjustment.rotation||[0,0,0],s=adjustment.scale||[1,1,1];
      object.position.add(new object.position.constructor(Number(p[0])||0,Number(p[1])||0,Number(p[2])||0));
      object.rotation.x+=Number(r[0])||0;object.rotation.y+=Number(r[1])||0;object.rotation.z+=Number(r[2])||0;
      object.scale.multiply(new object.scale.constructor(Number(s[0])||1,Number(s[1])||1,Number(s[2])||1));
      object.updateMatrix();
    });
  };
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
    normalized.wardrobeTransforms = nextConfig.wardrobeTransforms && typeof nextConfig.wardrobeTransforms === 'object' ? nextConfig.wardrobeTransforms : {};
    normalized.makeup = { enabled:true, lipstick:'#a83e55', eyeshadow:'#76506f', eyeliner:'#25212a', blush:'#c87878', lashes:'#211d20', intensity:.72, ...(nextConfig.makeup || normalized.makeup || {}) };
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
  const initialBodyType=Number(config.gender)>=.5?'male':'female';
  try { await applyAnatomy(initialBodyType); } catch(error) { anatomyStatus='No se pudo cargar la anatomía '+initialBodyType+': '+(error?.message||error); console.warn('SWORD STUDIO anatomy proxy:',error); }
  restoreFullBodySurface();
  applyWardrobeRenderLayers();
  applyWardrobeTransforms();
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
    try { await applyAnatomy(nextGender); } catch(error) { anatomyStatus='No se pudo cargar la anatomía '+nextGender+': '+(error?.message||error); console.warn('SWORD STUDIO anatomy proxy:',error); }
    restoreFullBodySurface();
    applyWardrobeRenderLayers();
    applyWardrobeTransforms();
    applyNailColor();
    applyMakeup();
    await tattooManager.setLayers(config.tattoos);
    return { editor, config };
  };
  const setWardrobeTransform = async (id, adjustment = null) => {
    const transforms={...(config.wardrobeTransforms||{})};
    if(adjustment)transforms[id]={...(transforms[id]||{}),...adjustment};else delete transforms[id];
    config=normalize({...config,wardrobeTransforms:transforms},editor);
    applyWardrobeTransforms();
    return config;
  };
  const importedWardrobeMeshes = new Map();
  const attachImportedWardrobe = (sourceRoot, metadata = {}) => {
    if (metadata.id && importedWardrobeMeshes.has(metadata.id)) removeImportedWardrobe(metadata.id);
    if (!sourceRoot || !avatar.body?.skeleton) throw new Error('El personaje no expone un esqueleto compatible.');
    const sourceMeshes=[];
    sourceRoot.updateMatrixWorld(true);
    sourceRoot.traverse(object=>{if(object.isMesh&&object.geometry?.attributes?.position)sourceMeshes.push(object);});
    if(!sourceMeshes.length)throw new Error('El recurso no contiene mallas utilizables.');
    if(sourceMeshes.some(mesh=>mesh.isSkinnedMesh))throw new Error('Esta prenda ya trae rig. Antes de retargetearla hay que validar nombres, jerarquía y bind pose; no se aplicará un esqueleto incorrecto.');
    const body=avatar.body,bodyGeometry=body.geometry;
    const bodyPosition=bodyGeometry?.getAttribute('position');
    const bodyIndex=bodyGeometry?.getAttribute('skinIndex');
    const bodyWeight=bodyGeometry?.getAttribute('skinWeight');
    if(!bodyPosition||!bodyIndex||!bodyWeight)throw new Error('La malla corporal no contiene pesos de piel transferibles.');
    body.updateMatrixWorld(true);
    if(!bodyGeometry.boundingBox)bodyGeometry.computeBoundingBox();
    const bounds=bodyGeometry.boundingBox;
    if(!bounds)throw new Error('No se pudo calcular el volumen del cuerpo.');
    const category=metadata.assetCategory||'accessory';
    const height=bounds.max.y-bounds.min.y,width=bounds.max.x-bounds.min.x,depth=bounds.max.z-bounds.min.z;
    const ranges={
      top:[.52,.84,.78,.92],bottom:[.02,.56,.92,.92],dress:[.02,.96,.94,.96],
      shoes:[.015,.12,.32,.34],accessory:[.18,.88,.5,.55],other:[.08,.92,.8,.8]
    };
    const [low,high,widthFactor,depthFactor]=ranges[category]||ranges.other;
    const targetBox={
      minX:(bounds.min.x+bounds.max.x)/2-width*widthFactor/2,
      maxX:(bounds.min.x+bounds.max.x)/2+width*widthFactor/2,
      minY:bounds.min.y+height*low,maxY:bounds.min.y+height*high,
      minZ:(bounds.min.z+bounds.max.z)/2-depth*depthFactor/2,
      maxZ:(bounds.min.z+bounds.max.z)/2+depth*depthFactor/2
    };
    const sourceBox=new Box3();
    sourceMeshes.forEach(mesh=>{mesh.geometry.computeBoundingBox();const box=mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld);sourceBox.union(box);});
    const corners=[];
    for(const x of [sourceBox.min.x,sourceBox.max.x])for(const y of [sourceBox.min.y,sourceBox.max.y])for(const z of [sourceBox.min.z,sourceBox.max.z])corners.push(body.worldToLocal(new Vector3(x,y,z)));
    const localBox=new Box3().setFromPoints(corners),sourceSize=localBox.getSize(new Vector3());
    if(sourceSize.x<1e-5||sourceSize.y<1e-5||sourceSize.z<1e-5)throw new Error('La prenda tiene dimensiones degeneradas.');
    const scale=new Vector3((targetBox.maxX-targetBox.minX)/sourceSize.x,(targetBox.maxY-targetBox.minY)/sourceSize.y,(targetBox.maxZ-targetBox.minZ)/sourceSize.z);
    const targetCenter=new Vector3((targetBox.minX+targetBox.maxX)/2,(targetBox.minY+targetBox.maxY)/2,(targetBox.minZ+targetBox.maxZ)/2);
    const sourceCenter=localBox.getCenter(new Vector3());
    const cell=.035,grid=new Map(),key=(x,y,z)=>Math.floor(x/cell)+','+Math.floor(y/cell)+','+Math.floor(z/cell);
    for(let i=0;i<bodyPosition.count;i++){
      const k=key(bodyPosition.getX(i),bodyPosition.getY(i),bodyPosition.getZ(i));
      if(!grid.has(k))grid.set(k,[]);grid.get(k).push(i);
    }
    const added=[],baseName=String(metadata.id||'imported-wardrobe');
    for(let meshIndex=0;meshIndex<sourceMeshes.length;meshIndex++){
      const source=sourceMeshes[meshIndex],geometry=source.geometry.clone(),position=geometry.getAttribute('position');
      const skinIndices=new Uint16Array(position.count*4),skinWeights=new Float32Array(position.count*4);
      const point=new Vector3(),local=new Vector3();
      for(let i=0;i<position.count;i++){
        point.fromBufferAttribute(position,i);source.localToWorld(point);body.worldToLocal(point);
        point.sub(sourceCenter).multiply(scale).add(targetCenter);
        position.setXYZ(i,point.x,point.y,point.z);
        const gx=Math.floor(point.x/cell),gy=Math.floor(point.y/cell),gz=Math.floor(point.z/cell);
        let nearest=-1,best=Infinity;
        for(let dx=-3;dx<=3;dx++)for(let dy=-3;dy<=3;dy++)for(let dz=-3;dz<=3;dz++){
          const bucket=grid.get((gx+dx)+','+(gy+dy)+','+(gz+dz));if(!bucket)continue;
          for(const candidate of bucket){const d=point.distanceToSquared(local.fromBufferAttribute(bodyPosition,candidate));if(d<best){best=d;nearest=candidate;}}
        }
        if(nearest<0){let dBest=Infinity;for(let j=0;j<bodyPosition.count;j++){const d=point.distanceToSquared(local.fromBufferAttribute(bodyPosition,j));if(d<dBest){dBest=d;nearest=j;}}}
        for(let lane=0;lane<4;lane++){skinIndices[i*4+lane]=bodyIndex.array[nearest*bodyIndex.itemSize+lane]||0;skinWeights[i*4+lane]=bodyWeight.array[nearest*bodyWeight.itemSize+lane]||0;}
      }
      position.needsUpdate=true;geometry.setAttribute('skinIndex',new Uint16BufferAttribute(skinIndices,4));geometry.setAttribute('skinWeight',new Float32BufferAttribute(skinWeights,4));
      geometry.computeVertexNormals();geometry.computeBoundingBox();geometry.computeBoundingSphere();
      const materials=(Array.isArray(source.material)?source.material:[source.material]).filter(Boolean).map(material=>{
        const clone=material.clone();
        for(const [key,value] of Object.entries(clone))if(value?.isTexture){clone[key]=value.clone();clone[key].needsUpdate=true;}
        return clone;
      });
      const skinned=new SkinnedMesh(geometry,materials.length>1?materials:(materials[0]||body.material.clone()));
      skinned.name=baseName+'-'+meshIndex;skinned.userData.swordStudioImportedWardrobeId=baseName;
      skinned.frustumCulled=false;skinned.castShadow=true;skinned.receiveShadow=true;
      body.parent.add(skinned);skinned.position.copy(body.position);skinned.quaternion.copy(body.quaternion);skinned.scale.copy(body.scale);
      skinned.bind(body.skeleton,body.bindMatrix);
      skinned.renderOrder=42;added.push(skinned);
    }
    importedWardrobeMeshes.set(baseName,added);
    return {id:baseName,meshes:added.length,vertices:added.reduce((sum,item)=>sum+(item.geometry.attributes.position?.count||0),0),weightSource:'nearest-body-vertex'};
  };
  const removeImportedWardrobe = id => {
    const meshes=importedWardrobeMeshes.get(id)||[];
    for(const mesh of meshes){mesh.parent?.remove(mesh);mesh.geometry?.dispose();for(const material of (Array.isArray(mesh.material)?mesh.material:[mesh.material])){if(!material)continue;for(const value of Object.values(material))if(value?.isTexture)value.dispose();material.dispose();}}
    importedWardrobeMeshes.delete(id);return meshes.length;
  };
  const hasImportedWardrobe = id => importedWardrobeMeshes.has(id);
  const setConfig = async (nextConfig) => {
    config = normalize(nextConfig, editor);
    await avatar.setConfig(config);
    try { await applyAnatomy(Number(config.gender)>=.5?'male':'female'); } catch(error) { anatomyStatus='No se pudo actualizar la anatomía: '+(error?.message||error); console.warn('SWORD STUDIO anatomy proxy:',error); }
    restoreFullBodySurface();
    applyWardrobeRenderLayers();
    applyWardrobeTransforms();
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
    getWardrobe: () => pkg.manifest.proxies.filter(proxy => wardrobeIds.has(proxy.id)).map(proxy => ({ ...proxy, ...wardrobeProfile(proxy, pkg.manifest.proxies), categoryLabel: WARDROBE_CATEGORY_LABELS[proxy.category] || 'Accesorios', label: WARDROBE_LABELS[proxy.id] || proxy.label || proxy.id, fit: proxy.assetFit || fitForId(proxy.id), preview: proxy.preview ? `${WARDROBE_ASSET_BASE}/${(proxy.preview.startsWith('wardrobe/') ? proxy.preview.slice(9) : proxy.preview)}` : null })),
    getEditor: () => editor,
    getConfig: () => config,
    getMakeupTargetCount: () => makeupTargetCount,
    getAnatomyStatus: () => anatomyStatus,
    smartFit: () => smartFitEngine.analyzeAndFit(config.clothes, pkg.manifest.proxies),
    setWardrobeTransform,
    attachImportedWardrobe,
    removeImportedWardrobe,
    hasImportedWardrobe,
    getWardrobeTransform: id => config.wardrobeTransforms?.[id] || null,
    resetSmartFit: () => smartFitEngine.reset(config.clothes),
    setGender,
    setConfig,
    addTattoo: async (layer) => { const next = { ...config, tattoos: [...(config.tattoos || []), { ...layer, id: layer.id || 'tattoo-' + Date.now() }] }; await setConfig(next); return config.tattoos; },
    setTattooLocked: async (id, locked) => { await setConfig({ ...config, tattoos: (config.tattoos || []).map(layer => layer.id === id ? { ...layer, locked: !!locked } : layer) }); return config.tattoos; },
    removeTattoo: async (id) => { const layer=(config.tattoos||[]).find(item=>item.id===id); if(layer?.locked) return config.tattoos; await setConfig({ ...config, tattoos: (config.tattoos || []).filter(layer => layer.id !== id) }); return config.tattoos; },
    getTattoos: () => config.tattoos || [],
  };
}
