import { ProjectStore } from './project-store.js';
import { CharacterEditor } from './character-editor.js';
import { RigAnimationController } from './rig-animation.js';
import { loadHumanBase } from './human-base.js';
import { TATTOO_ZONES, prepareTattooImage } from './tattoo-engine.js';
import { renderAppearanceCatalog } from './appearance-library.js';
import { renderResourceLibrary } from './resource-library.js';
import { normalizeWardrobeSelection } from './wardrobe-rules.js';
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { OrbitControls } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js';
import { FBXLoader } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/FBXLoader.js';
import { BVHLoader } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/BVHLoader.js';
import { GLTFExporter } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/exporters/GLTFExporter.js';
const projectStore=new ProjectStore();
const characterEditor=new CharacterEditor(document.querySelector('#characterControls'), values=>projectStore.setCharacterState(values));
const host=document.querySelector('#viewport'),scene=new THREE.Scene();scene.background=new THREE.Color(0x171b1e);
const camera=new THREE.PerspectiveCamera(42,1,.01,1000);camera.position.set(4.2,2.7,5.2);
const renderPixelRatio=()=>Math.min(devicePixelRatio||1,window.matchMedia('(max-width:650px)').matches?1.2:1.5);
const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});renderer.setPixelRatio(renderPixelRatio());renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;host.prepend(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xc9d5df,0x30343a,1.8));const key=new THREE.DirectionalLight(0xffe6ca,2.15);key.position.set(4,7,5);scene.add(key);const fill=new THREE.DirectionalLight(0x9ab5cc,.85);fill.position.set(-5,3,-4);scene.add(fill);const rim=new THREE.DirectionalLight(0xb7c9df,.7);rim.position.set(-2,5,-6);scene.add(rim);
const grid=new THREE.GridHelper(12,24,0x485158,0x30373c);scene.add(grid);const axes=new THREE.AxesHelper(.75);axes.position.y=.01;scene.add(axes);
const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.075;controls.rotateSpeed=.85;controls.autoRotateSpeed=1.5;controls.enableRotate=true;controls.enableZoom=true;controls.enablePan=true;controls.minPolarAngle=0;controls.maxPolarAngle=Math.PI;controls.minDistance=.15;controls.maxDistance=100;controls.target.set(0,1,0);
let model=null,timer,humanSession=null,humanSection='body',environmentRoot=null,activeTattooId=null,tattooMoveAbort=null;const toast=document.querySelector('#toast');
const toolPanel=document.querySelector('#toolPanel');
const rigTools=new RigAnimationController(THREE,toolPanel,scene,say,pose=>projectStore.setRigPose(pose),()=>document.querySelector('#animationInput')?.click());
rigTools.setViewport(renderer.domElement,camera);
const MODEL_DB='sword-studio-assets';
function openModelDatabase(){
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open(MODEL_DB,1);
    request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains('models'))request.result.createObjectStore('models');};
    request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
  });
}
async function cacheOriginalModel(files,main=files?.[0]){
  if(!main?.name?.toLowerCase().match(/\.(glb|fbx)$/))return;
  const db=await openModelDatabase();
  const storedFiles=[...(files||[])].map(file=>({name:file.name,blob:file}));
  await new Promise((resolve,reject)=>{const tx=db.transaction('models','readwrite');tx.objectStore('models').put({name:main.name,blob:main,files:storedFiles},'current');tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});
  db.close();
}
async function parseFbxFile(blob,files=[]){
  const urls=[],byName=new Map();
  for(const item of files||[]){
    const name=item?.name,source=item?.blob||item;
    if(!name||!source||name.toLowerCase().endsWith('.fbx'))continue;
    const url=URL.createObjectURL(source);urls.push(url);byName.set(decodeURIComponent(name.split(/[\\/]/).pop()).toLowerCase(),url);
  }
  const manager=new THREE.LoadingManager();
  manager.setURLModifier(url=>{
    const name=decodeURIComponent(String(url).split(/[\\/]/).pop()).toLowerCase();
    return byName.get(name)||url;
  });
  let resolveReady;
  const ready=new Promise(resolve=>{resolveReady=resolve;manager.onLoad=resolve;manager.onError=resolve;});
  try{
    const root=new FBXLoader(manager).parse(await blob.arrayBuffer(),'');
    if(manager.itemsTotal===0)resolveReady();
    else await ready;
    return root;
  }finally{urls.forEach(URL.revokeObjectURL);}
}
async function readCachedModel(){
  const db=await openModelDatabase();
  const record=await new Promise((resolve,reject)=>{const request=db.transaction('models','readonly').objectStore('models').get('current');request.onsuccess=()=>resolve(request.result||null);request.onerror=()=>reject(request.error);});
  db.close();return record;
}
async function cacheAnimationAsset(file,id){
  const db=await openModelDatabase();
  await new Promise((resolve,reject)=>{const tx=db.transaction('models','readwrite');tx.objectStore('models').put({name:file.name,blob:file},'animation:'+id);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});
  db.close();
}
async function readAnimationAsset(id){
  const db=await openModelDatabase();
  const record=await new Promise((resolve,reject)=>{const request=db.transaction('models','readonly').objectStore('models').get('animation:'+id);request.onsuccess=()=>resolve(request.result||null);request.onerror=()=>reject(request.error);});
  db.close();return record;
}
async function cacheTattooAsset(blob,id){
  const db=await openModelDatabase();
  await new Promise((resolve,reject)=>{const tx=db.transaction('models','readwrite');tx.objectStore('models').put({name:id+'.webp',blob},'tattoo:'+id);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});
  db.close();
}
async function readTattooAsset(id){
  const db=await openModelDatabase();
  const record=await new Promise((resolve,reject)=>{const request=db.transaction('models','readonly').objectStore('models').get('tattoo:'+id);request.onsuccess=()=>resolve(request.result||null);request.onerror=()=>reject(request.error);});
  db.close();return record;
}
async function deleteTattooAsset(id){
  if(!id)return;
  const db=await openModelDatabase();
  await new Promise((resolve,reject)=>{const tx=db.transaction('models','readwrite');tx.objectStore('models').delete('tattoo:'+id);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});
  db.close();
}
async function blobToDataUrl(blob){
  return await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(reader.error);reader.readAsDataURL(blob);});
}
async function hydrateHumanConfig(config){
  const hydrated=structuredClone(config||{});
  for(const layer of hydrated.tattoos||[]){
    if(!layer.image&&layer.imageRef){
      const record=await readTattooAsset(layer.imageRef);
      if(record?.blob)layer.image=await blobToDataUrl(record.blob);
      else layer.imageRef=null;
    }
  }
  return hydrated;
}
let animationZipModulePromise=null;
async function parseAnimationArchive(blob){
  if(!animationZipModulePromise)animationZipModulePromise=import('https://esm.sh/jszip@3.10.1');
  const module=await animationZipModulePromise;
  const JSZip=module.default||module;
  const archive=await JSZip.loadAsync(await blob.arrayBuffer());
  const entries=Object.values(archive.files).filter(entry=>!entry.dir&&/\.glb$/i.test(entry.name));
  const imported=[];
  for(const entry of entries){
    const fileName=entry.name.split('/').pop();
    const fileBlob=await entry.async('blob');
    const clips=await parseAnimationAsset(fileBlob,fileName);
    if(clips.length)imported.push({fileName,fileBlob,clips});
  }
  return imported;
}
async function parseAnimationAsset(blob,name){
  const extension=String(name||'').split('.').pop().toLowerCase();
  if(extension==='fbx'){
    const root=new FBXLoader().parse(await blob.arrayBuffer(),'');
    return root.animations||[];
  }
  if(extension==='glb'){
    const gltf=await new GLTFLoader().parseAsync(await blob.arrayBuffer(),'');
    return gltf.animations||[];
  }
  if(extension==='bvh'){
    const source=new TextDecoder().decode(await blob.arrayBuffer());
    const parsed=new BVHLoader().parse(source);
    return parsed?.clip ? [parsed.clip] : [];
  }
  throw new Error('La animación debe estar en FBX, GLB o BVH.');
}
async function restoreSavedAnimationAssets(){
  const assets=projectStore.project.character?.animationAssets||[];
  for(const asset of assets){
    try{
      const record=await readAnimationAsset(asset.id);
      if(!record?.blob)continue;
      const clips=await parseAnimationAsset(record.blob,record.name||asset.name);
      if(clips.length)rigTools.addExternalClips(clips,asset.name||record.name);
    }catch(error){console.warn('No se pudo restaurar la animación '+asset.name,error);}
  }
}
async function cacheEnvironment(name,blob){
  const db=await openModelDatabase();
  await new Promise((resolve,reject)=>{const tx=db.transaction('models','readwrite');tx.objectStore('models').put({name,blob},'environment:'+name);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});
  db.close();
}
async function readCachedEnvironment(name){
  const db=await openModelDatabase();
  const record=await new Promise((resolve,reject)=>{const request=db.transaction('models','readonly').objectStore('models').get('environment:'+name);request.onsuccess=()=>resolve(request.result||null);request.onerror=()=>reject(request.error);});
  db.close();return record?.blob||null;
}
async function restoreCachedModel(){
  const asset=projectStore.project.scene.asset;
  if(!asset||!['glb','fbx'].includes(asset.format))return false;
  try{
    const record=await readCachedModel();
    if(!record?.blob||record.name!==asset.name)return false;
    const bytes=await record.blob.arrayBuffer();
    let root,animations=[];
    if(asset.format==='fbx'){root=await parseFbxFile(record.blob,record.files||[]);animations=root.animations||[];}
    else{const gltf=await new GLTFLoader().parseAsync(bytes,'');root=gltf.scene;animations=gltf.animations||[];}
    root=await recoverCharacterEditor(root,record.name);
    add(root,record.name.replace(/\.[^.]+$/,''),{name:record.name,size:record.blob.size},animations);
    if(humanSession)renderHumanEditor();
    say(humanSession?'Modelo y herramientas de cuerpo/vestuario restaurados.':'Modelo restaurado.');
    return true;
  }catch(error){console.warn('No se pudo restaurar el GLB local.',error);return false;}
}
function say(s){toast.textContent=s;toast.classList.add('show');clearTimeout(timer);timer=setTimeout(()=>toast.classList.remove('show'),2400)}
function resize(){const rect=host.getBoundingClientRect(),w=Math.floor(rect.width),h=Math.floor(rect.height);if(!w||!h){requestAnimationFrame(resize);return;}camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setPixelRatio(renderPixelRatio());renderer.setSize(w,h,false);renderer.domElement.style.width='100%';renderer.domElement.style.height='100%';}const viewportObserver=new ResizeObserver(()=>requestAnimationFrame(resize));viewportObserver.observe(host);window.addEventListener('resize',resize,{passive:true});requestAnimationFrame(resize);
const importedSection=document.querySelector('#importedModelSection');
const importedEditor=document.querySelector('#importedModelEditor');
let selectedImportedMesh=null;
function importedMeshes(){const list=[];if(model)model.traverse(o=>{if(o.isMesh)list.push(o)});return list;}
function saveModelState(){
  if(!model)return;
  const meshes=importedMeshes();
  const materials=meshes.map(mesh=>{
    const material=Array.isArray(mesh.material)?mesh.material[0]:mesh.material;
    return {name:mesh.name||'',color:material?.color?.getHexString?.()||null,roughness:material?.roughness??null,metalness:material?.metalness??null};
  });
  const state={assetName:model.name,position:model.position.toArray(),rotation:model.rotation.toArray(),scale:model.scale.toArray(),materials};
  projectStore.setModelState(state);
}
function applyModelState(state){
  if(!model||!state)return;
  if(Array.isArray(state.position))model.position.fromArray(state.position);
  if(Array.isArray(state.rotation))model.rotation.fromArray(state.rotation);
  if(Array.isArray(state.scale))model.scale.fromArray(state.scale);
  const meshes=importedMeshes();
  (state.materials||[]).forEach((entry,index)=>{
    const material=Array.isArray(meshes[index]?.material)?meshes[index].material[0]:meshes[index]?.material;
    if(!material)return;
    if(entry.color&&material.color)material.color.set('#'+entry.color);
    if(entry.roughness!==null&&entry.roughness!==undefined&&'roughness'in material)material.roughness=entry.roughness;
    if(entry.metalness!==null&&entry.metalness!==undefined&&'metalness'in material)material.metalness=entry.metalness;
    material.needsUpdate=true;
  });
}
function renderImportedModelEditor(){
  importedSection.hidden=!model;
  importedEditor.replaceChildren();
  if(!model)return;
  const meshes=importedMeshes();
  const note=document.createElement('p');note.className='editor-note';note.textContent='Modelo editable · '+meshes.length+' mallas. Los cambios se guardan en este navegador y se incluyen al exportar GLB.';importedEditor.append(note);
  const meshLabel=document.createElement('label');meshLabel.className='human-field-label';meshLabel.textContent='Malla / material';
  const select=document.createElement('select');select.className='human-select';
  meshes.forEach((mesh,index)=>{const option=document.createElement('option');option.value=String(index);option.textContent=(mesh.name||'Malla '+(index+1))+' · '+(mesh.geometry?.attributes?.position?.count||0)+' vértices';select.append(option)});
  importedEditor.append(meshLabel,select);
  selectedImportedMesh=meshes[0]||null;
  const controlsHost=document.createElement('div');importedEditor.append(controlsHost);
  function renderMaterial(){
    controlsHost.replaceChildren();
    selectedImportedMesh=meshes[Number(select.value)]||meshes[0]||null;
    const material=Array.isArray(selectedImportedMesh?.material)?selectedImportedMesh.material[0]:selectedImportedMesh?.material;
    if(!material){const p=document.createElement('p');p.className='editor-empty-note';p.textContent='Esta malla no tiene un material editable.';controlsHost.append(p);return}
    const colorLabel=document.createElement('label');colorLabel.className='human-field-label';colorLabel.textContent='Color del material';
    const color=document.createElement('input');color.type='color';color.className='material-color';color.value='#'+(material.color?.getHexString?.()||'ffffff');color.addEventListener('input',()=>{if(material.color)material.color.set(color.value);material.needsUpdate=true;saveModelState()});controlsHost.append(colorLabel,color);
    for(const [key,label] of [['roughness','Rugosidad'],['metalness','Metallicidad']]){
      if(!(key in material))continue;
      const wrap=document.createElement('label');wrap.className='human-control';
      const head=document.createElement('span');head.className='morph-heading';head.textContent=label;
      const output=document.createElement('output');output.textContent=Number(material[key]).toFixed(2);head.append(output);
      const input=document.createElement('input');input.type='range';input.min='0';input.max='1';input.step='.01';input.value=String(material[key]);input.addEventListener('input',()=>{material[key]=Number(input.value);output.textContent=Number(input.value).toFixed(2);saveModelState()});
      wrap.append(head,input);controlsHost.append(wrap);
    }
  }
  select.addEventListener('change',renderMaterial);renderMaterial();
  const transformTitle=document.createElement('p');transformTitle.className='human-section-note';transformTitle.textContent='Transformación general del modelo';importedEditor.append(transformTitle);
  for(const [axis,label] of [['x','Horizontal X'],['y','Altura Y'],['z','Profundidad Z']]){
    const wrap=document.createElement('label');wrap.className='human-control';
    const head=document.createElement('span');head.className='morph-heading';head.textContent=label;
    const output=document.createElement('output');output.textContent=model.position[axis].toFixed(2);head.append(output);
    const input=document.createElement('input');input.type='range';input.min='-3';input.max='3';input.step='.01';input.value=String(model.position[axis]);input.addEventListener('input',()=>{model.position[axis]=Number(input.value);output.textContent=Number(input.value).toFixed(2);saveModelState()});
    wrap.append(head,input);importedEditor.append(wrap);
  }
  const scaleWrap=document.createElement('label');scaleWrap.className='human-control';
  const scaleHead=document.createElement('span');scaleHead.className='morph-heading';scaleHead.textContent='Escala uniforme';
  const scaleOutput=document.createElement('output');scaleOutput.textContent=model.scale.x.toFixed(2);scaleHead.append(scaleOutput);
  const scaleInput=document.createElement('input');scaleInput.type='range';scaleInput.min='.1';scaleInput.max='3';scaleInput.step='.01';scaleInput.value=String(model.scale.x);
  scaleInput.addEventListener('input',()=>{const value=Number(scaleInput.value);model.scale.setScalar(value);scaleOutput.textContent=value.toFixed(2);saveModelState()});scaleWrap.append(scaleHead,scaleInput);importedEditor.append(scaleWrap);
  const reset=document.createElement('button');reset.type='button';reset.className='rig-button';reset.textContent='Restablecer transformación';reset.addEventListener('click',()=>{model.position.set(0,0,0);model.rotation.set(0,0,0);model.scale.setScalar(1);renderImportedModelEditor();saveModelState()});importedEditor.append(reset);
}
function stats(){let meshes=0;const geometries=new Set();if(model)model.traverse(o=>{if(o.isMesh){meshes++;if(o.geometry)geometries.add(o.geometry)}});document.querySelector('#objectCount').textContent=meshes;document.querySelector('#geometryCount').textContent=geometries.size;document.querySelector('#objectName').textContent=model?(model.name||'Modelo importado'):'Ninguno seleccionado';document.querySelector('#sceneStatus').textContent=model?'MODELO CARGADO':'ESCENA VACÍA';document.querySelector('#viewportHint').hidden=!!model}
function fit(root){root.visible=true;const b=new THREE.Box3().setFromObject(root);if(b.isEmpty())throw new Error('El archivo se abrió, pero no contiene geometría 3D visible.');const s=b.getSize(new THREE.Vector3()),c=b.getCenter(new THREE.Vector3()),d=Math.max(s.x,s.y,s.z);if(!Number.isFinite(d)||d<1e-5)throw new Error('El modelo no tiene dimensiones válidas.');controls.target.copy(c);camera.up.set(0,1,0);camera.position.copy(c).add(new THREE.Vector3(d*1.65,d*.95,d*2.05));camera.near=Math.max(d/1500,.001);camera.far=d*120;camera.updateProjectionMatrix();controls.update();requestAnimationFrame(resize)}
function disposeModel(root){root.traverse(o=>{if(o.geometry)o.geometry.dispose();const mats=Array.isArray(o.material)?o.material:[o.material];for(const mat of mats){if(!mat)continue;for(const value of Object.values(mat)){if(value?.isTexture)value.dispose()}mat.dispose()}})}
function add(root,name,file,animations=[]){if(model){scene.remove(model);disposeModel(model)}model=root;model.name=name;scene.add(model);const saved=projectStore.project.modelState?.assetName===name?projectStore.project.modelState:null;if(saved)applyModelState(saved);characterEditor.attach(model,projectStore.project.character?.morphs||{});rigTools.attach(model,animations,projectStore.project.character?.rigPose||{});fit(model);projectStore.setSceneAsset({name:file?.name||name,format:file?.name?.split('.').pop()?.toLowerCase()||'unknown',size:file?.size||0});renderImportedModelEditor();stats();say('Modelo cargado y listo para editar. Rig: '+rigTools.summary().bones+' huesos; clips: '+animations.length+'.');}
async function recoverCharacterEditor(root,fileName){
  const embeddedConfig=root.userData?.swordStudio?.humanConfig||root.userData?.swordStudioHumanConfig||null;
  const localConfig=projectStore.project.character?.humanConfig||null;
  const canRestore=!!embeddedConfig||(!embeddedConfig&&/sword[-_ ]?studio[-_ ]?model/i.test(fileName)&&!!localConfig);
  if(canRestore){
    const sourceConfig=embeddedConfig||localConfig;
    const config=await hydrateHumanConfig(sourceConfig);
    const missingTattooAssets=(sourceConfig?.tattoos||[]).some(layer=>layer.imageRef&&!config.tattoos?.some(restored=>restored.id===layer.id&&restored.image));
    if(missingTattooAssets){
      humanSession=null;
      renderHumanEditor();
      humanEditorHost.innerHTML='<p class="editor-empty-note">Este GLB conserva el personaje y sus tatuajes en el modelo terminado. Los archivos fuente de algunos tatuajes no están en este dispositivo, así que se mantiene el GLB original para no perder su apariencia.</p>';
      return root;
    }
    humanSession=await loadHumanBase({gender:config.gender>=.5?'male':'female',config});
    const editableRoot=humanSession.root;
    editableRoot.userData.swordStudio={version:1,humanConfig:humanSession.getConfig()};
    projectStore.setHumanConfig(humanSession.getConfig());
    renderHumanEditor();
    say('Personaje Sword Sexi Studio reconocido. Se restauró el editor de cuerpo y vestuario.');
    return editableRoot;
  }
  humanSession=null;
  renderHumanEditor();
  humanEditorHost.innerHTML='<p class="editor-empty-note">Este GLB es un modelo externo. Sus morph targets y huesos pueden editarse en sus paneles correspondientes. Las prendas del catálogo HumanForge todavía necesitan adaptación de su cuerpo y esqueleto antes de poder vestirse sobre este modelo.</p>';
  return root;
}
async function importFiles(selection){
  const files=[...selection];
  const main=files.find(file=>/\.(glb|fbx)$/i.test(file.name));
  if(!main){say('Selecciona un archivo GLB o FBX.');return}
  const ext=main.name.split('.').pop().toLowerCase(),urls=[];
  try{
    let obj,animations=[];
    if(ext==='glb'){
      const url=URL.createObjectURL(main);urls.push(url);
      const gltf=await new GLTFLoader().loadAsync(url);obj=gltf.scene;animations=gltf.animations||[];
    }else if(ext==='fbx'){
      obj=await parseFbxFile(main,files);
      animations=obj.animations||[];
    }else if(ext==='obj'){
      const url=URL.createObjectURL(main);urls.push(url);
      obj=await new OBJLoader().loadAsync(url);
    }else{
      const documentData=JSON.parse(await main.text());
      const byName=new Map(files.filter(file=>file!==main).map(file=>[decodeURIComponent(file.name).toLowerCase(),file]));
      let missing=[];
      const replaceUri=uri=>{
        if(!uri||uri.startsWith('data:')||/^(https?:|blob:)/i.test(uri))return uri;
        const name=decodeURIComponent(uri.split(/[?#]/)[0].split('/').pop()).toLowerCase();
        const companion=byName.get(name);
        if(!companion){missing.push(name);return uri;}
        const url=URL.createObjectURL(companion);urls.push(url);return url;
      };
      for(const item of documentData.buffers||[])if(item.uri)item.uri=replaceUri(item.uri);
      for(const item of documentData.images||[])if(item.uri)item.uri=replaceUri(item.uri);
      if(missing.length)throw new Error('Faltan archivos asociados al glTF: '+[...new Set(missing)].join(', ')+'. Selecciona el .gltf junto con sus archivos .bin y texturas.');
      const gltf=await new Promise((resolve,reject)=>new GLTFLoader().parse(JSON.stringify(documentData),'',resolve,reject));obj=gltf.scene;animations=gltf.animations||[];
    }
    const importedName=main.name.replace(/\.[^.]+$/,'');
    obj=await recoverCharacterEditor(obj,main.name);
    add(obj,importedName,main,animations);
    if(humanSession)renderHumanEditor();
    try{await cacheOriginalModel(main)}catch(cacheError){console.warn('No se pudo guardar copia local del modelo.',cacheError)}
    if(window.innerWidth<=650)document.querySelector('#inspector').classList.add('mobile-open');
  }catch(error){console.error(error);say(error.message||'No se pudo abrir el modelo.');}
  finally{for(const url of urls)URL.revokeObjectURL(url);}
}

const humanEditorHost=document.querySelector('#humanEditorControls');
const humanSectionSelect=document.querySelector('#humanSectionSelect');
const humanGenderSelect=document.querySelector('#humanGenderSelect');
const humanAnatomySelect=document.querySelector('#humanAnatomySelect');
const sectionNames={body:'Cuerpo',face:'Rostro',skin:'Piel',eyes:'Ojos',brows:'Cejas',nose:'Nariz',mouth:'Boca',ears:'Orejas',hair:'Cabello',outfit:'Ropa',shoes:'Calzado',hat:'Sombreros',headwear:'Accesorios',facialHair:'Barba y bigote',tops:'Camisetas y tops',pants:'Pantalones',skirts:'Faldas',dresses:'Vestidos',glasses:'Gafas',gloves:'Guantes',hats:'Sombreros',underwearTop:'Ropa interior superior',underwearBottom:'Ropa interior inferior',stockings:'Medias y pantimedias',garters:'Ligas y ligueros',jewelry:'Joyas y piercings',nails:'Uñas',bags:'Bolsos y equipaje',tattoos:'Tatuajes y marcas',makeup:'Maquillaje'};
function applyHumanControl(control,value){
  if(!humanSession)return;
  const next=control.apply(humanSession.getConfig(),value);
  humanSession.setConfig(next).then(config=>{
    projectStore.setHumanConfig(config);
    if(control.kind!=='slider')renderHumanEditor();
  }).catch(error=>{console.error(error);say('No se pudo aplicar ese ajuste.');});
}
function renderHumanEditor(){
  if(humanSection!=='tattoos'&&tattooMoveAbort){tattooMoveAbort.abort();tattooMoveAbort=null;activeTattooId=null;controls.enabled=true;}
  document.querySelector('.inspector-empty').hidden=!!humanSession;
  if(!humanSession){
    humanEditorHost.innerHTML='<p class="editor-empty-note">Crea una base humana para activar la personalización.</p>';
    humanGenderSelect.disabled=true;humanAnatomySelect.disabled=true;humanSectionSelect.disabled=true;return;
  }
  const editor=humanSession.getEditor(),config=humanSession.getConfig();
  humanGenderSelect.disabled=false;humanGenderSelect.value=config.gender>=.5?'male':'female';
  humanAnatomySelect.disabled=false;humanAnatomySelect.value=config.anatomyMode|| (config.gender>=.5?'male':'female');
  [...humanAnatomySelect.options].forEach(option=>{option.disabled=config.gender>=.5 && !['male','none'].includes(option.value);});
  humanSectionSelect.disabled=false;
  const previous=humanSection;
  const sectionOptions=editor.sections.map(section=>{
    const option=document.createElement('option');option.value=section.id;option.textContent=sectionNames[section.id]||section.label;return option;
  });
  const facialHair=humanSession.getFacialHair();
  const bodyType=config.gender>=.5?'male':'female';
  const wardrobe=humanSession.getWardrobe().filter(item=>item.fit==='unisex'||item.fit===bodyType);
  const bagCatalog=humanSession.getBagCatalog();
  if(facialHair.length){const option=document.createElement('option');option.value='facialHair';option.textContent=sectionNames.facialHair;sectionOptions.push(option);}
  {const option=document.createElement('option');option.value='tattoos';option.textContent=sectionNames.tattoos;sectionOptions.push(option);}
  {const option=document.createElement('option');option.value='makeup';option.textContent=sectionNames.makeup;sectionOptions.push(option);}
  const wardrobeCategories=[...new Set(wardrobe.map(item=>item.category))];
  for(const category of wardrobeCategories){const option=document.createElement('option');option.value='wardrobe:'+category;option.textContent=sectionNames[category]||wardrobe.find(item=>item.category===category)?.categoryLabel||category;sectionOptions.push(option);}
  if(bagCatalog.length){const option=document.createElement('option');option.value='wardrobe:bags';option.textContent=sectionNames.bags;sectionOptions.push(option);}
  humanSectionSelect.replaceChildren(...sectionOptions);
  humanSection=editor.sections.some(section=>section.id===previous)?previous:(previous==='facialHair'&&facialHair.length?'facialHair':(['tattoos','makeup'].includes(previous)?previous:(previous.startsWith('wardrobe:')&&(wardrobeCategories.includes(previous.slice(9))||(previous==='wardrobe:bags'&&bagCatalog.length))?previous:editor.sections[0]?.id||'body')));
  humanSectionSelect.value=humanSection;
  const section=editor.sections.find(item=>item.id===humanSection);
  humanEditorHost.replaceChildren();
  if(humanSection==='wardrobe:bags'){
    const intro=document.createElement('p');intro.className='human-section-note';intro.textContent='Bolsos y equipaje CC0 · accesorios 3D independientes que puedes combinar entre sí.';humanEditorHost.append(intro);
    const grid=document.createElement('div');grid.className='human-choice-grid';
    const currentAccessories=config.accessories||[];
    const choices=[{id:null,label:'Sin bolsos'},...bagCatalog];
    for(const choice of choices){
      const button=document.createElement('button');button.type='button';
      button.className='human-choice'+((choice.id?currentAccessories.includes(choice.id):currentAccessories.length===0)?' selected':'');
      button.title=choice.label||choice.id;
      const caption=document.createElement('span');caption.textContent=choice.label||choice.id;button.append(caption);
      button.addEventListener('click',()=>{
        const current=humanSession.getConfig();
        const accessories=choice.id
          ? (current.accessories||[]).includes(choice.id)?(current.accessories||[]).filter(id=>id!==choice.id):[...(current.accessories||[]),choice.id]
          : [];
        humanSession.setConfig({...current,accessories}).then(next=>{projectStore.setHumanConfig(next);stats();renderHumanEditor();}).catch(error=>{console.error(error);say('No se pudo aplicar el bolso.');});
      });
      grid.append(button);
    }
    humanEditorHost.append(grid);
    return;
  }
  if(humanSection.startsWith('wardrobe:')){
    const category=humanSection.slice(9);
    const items=wardrobe.filter(item=>item.category===category);
    const categoryLabel=items[0]?.categoryLabel||sectionNames[category]||category;
    const intro=document.createElement('p');intro.className='human-section-note';intro.textContent=categoryLabel+' · modelos 3D con licencia y autor en el catálogo';humanEditorHost.append(intro);
    const grid=document.createElement('div');grid.className='human-choice-grid';
    const current=humanSession.getConfig();
    const choices=[{id:null,label:'Sin '+categoryLabel.toLowerCase()},...items];
    for(const choice of choices){
      const button=document.createElement('button');button.type='button';
      button.className='human-choice'+((choice.id?current.clothes.includes(choice.id):!current.clothes.some(id=>items.some(item=>item.id===id)))?' selected':'');
      button.title=choice.label;
      button.dataset.fit=choice.id?String(choice.fit||'unisex'):'none';
      button.dataset.category=category;
      if(choice.preview){const image=document.createElement('img');image.src=choice.preview;image.alt='';image.loading='lazy';button.append(image);}
      const caption=document.createElement('span');caption.textContent=choice.label;button.append(caption);
      button.addEventListener('click',()=>{
        const currentConfig=humanSession.getConfig();
        // Use the same wardrobe conflict and layer rules as the model normalizer.
        // Innerwear remains equipped beneath outerwear; mutually exclusive outer slots
        // (top, bottom, skirt, dress, full outfit, shoes) are resolved consistently.
        const multiSelect=['jewelry','accessory'].includes(category);
        let clothes=multiSelect
          ? [...currentConfig.clothes]
          : currentConfig.clothes.filter(id=>!wardrobe.some(item=>item.id===id&&item.category===category));
        if(!choice.id&&multiSelect){
          clothes=clothes.filter(id=>!wardrobe.some(item=>item.id===id&&item.category===category));
        }else if(choice.id){
          if(multiSelect&&clothes.includes(choice.id))clothes=clothes.filter(id=>id!==choice.id);
          else clothes.push(choice.id);
        }
        clothes=normalizeWardrobeSelection(clothes,wardrobe);
        const nextConfig={...currentConfig,clothes};
        humanSession.setConfig(nextConfig).then(config=>{
          projectStore.setHumanConfig(config);
          const fitCategories=['underwearTop','underwearBottom','stockings','garters','tops','corsets','pants','skirts','dresses','shoes','outfit'];
          if(fitCategories.includes(category)&&config.clothes.length>1){
            const fitResult=humanSession.smartFit();
            say(fitResult.status==='completed'?'Capas de ropa revisadas y penetraciones corregidas.':fitResult.message);
          }
          renderHumanEditor();
        }).catch(error=>{console.error(error);say('No se pudo aplicar esa prenda.');});
      });
      grid.append(button);
    }
    humanEditorHost.append(grid);
    if(items.length && !['hats','glasses','gloves','headwear','facialHair','nails','jewelry','accessory'].includes(category)){
      const smartTitle=document.createElement('p');smartTitle.className='human-section-note';smartTitle.textContent='SMARTFIT · ajuste de toda la ropa equipada';humanEditorHost.append(smartTitle);
      const smartButton=document.createElement('button');smartButton.type='button';smartButton.className='rig-button';smartButton.textContent='Ajustar ropa al cuerpo';smartButton.addEventListener('click',()=>{
        smartButton.disabled=true;smartButton.textContent='Comprobando capas y penetraciones…';
        try{
          const result=humanSession.smartFit();
          const report=document.createElement('p');report.className='editor-note';
          report.textContent=result.message+(result.garmentCount?(' Prendas procesadas: '+result.garmentCount+'. Vértices corregidos: '+result.movedVertices+'.'): '');
          const old=humanEditorHost.querySelector('[data-smartfit-report]');old?.remove();report.dataset.smartfitReport='true';humanEditorHost.insertBefore(report,smartButton.nextSibling);
          say(result.status==='completed'?'SmartFit corrigió las penetraciones detectadas.':result.message);
        }catch(error){console.error(error);say('SmartFit no pudo analizar estas prendas.');}
        finally{smartButton.disabled=false;smartButton.textContent='Ajustar ropa al cuerpo';}
      });humanEditorHost.append(smartButton);
      const smartNote=document.createElement('p');smartNote.className='editor-note';smartNote.textContent='Corrige penetraciones claras y conserva el volumen original de cada prenda. El ajuste por capas comprueba también la ropa interior y las medias antes del calzado. No inventa tela para cerrar huecos reales de una malla dañada.';humanEditorHost.append(smartNote);
    }
    if(category==='nails'){
      const polishLabel=document.createElement('p');polishLabel.className='human-section-note';polishLabel.textContent='Color del esmalte';humanEditorHost.append(polishLabel);
      const polish=document.createElement('div');polish.className='human-swatches';
      const currentColor=config.nailsColor||'#e9bfc0';
      for(const color of ['#f4f0e9','#e9bfc0','#d87587','#a92e55','#7b2341','#6f4c8e','#304f85','#171719','#c8a35b']){
        const swatch=document.createElement('button');swatch.type='button';swatch.className='human-swatch'+(currentColor===color?' selected':'');swatch.style.background=color;swatch.title=color;swatch.setAttribute('aria-label','Esmalte '+color);
        swatch.addEventListener('click',()=>{humanSession.setConfig({...humanSession.getConfig(),nailsColor:color}).then(config=>{projectStore.setHumanConfig(config);renderHumanEditor();}).catch(error=>{console.error(error);say('No se pudo cambiar el esmalte.');});});
        polish.append(swatch);
      }
      humanEditorHost.append(polish);
      const customPolish=document.createElement('label');
      customPolish.className='human-section-note';
      customPolish.textContent='Color personalizado';
      const colorInput=document.createElement('input');
      colorInput.type='color';
      colorInput.value=currentColor;
      colorInput.setAttribute('aria-label','Elegir color personalizado de esmalte');
      colorInput.addEventListener('input',()=>{
        humanSession.setConfig({...humanSession.getConfig(),nailsColor:colorInput.value}).then(config=>{
          projectStore.setHumanConfig(config);
          polish.querySelectorAll('.human-swatch').forEach(swatch=>swatch.classList.toggle('selected',swatch.title.toLowerCase()===colorInput.value.toLowerCase()));
        }).catch(error=>{console.error(error);say('No se pudo aplicar el esmalte personalizado.');});
      });
      customPolish.append(colorInput);
      humanEditorHost.append(customPolish);
    }
    return;
  }
  if(humanSection==='facialHair'){
    const intro=document.createElement('p');intro.className='human-section-note';intro.textContent='Barbas y bigotes CC0';humanEditorHost.append(intro);
    const grid=document.createElement('div');grid.className='human-choice-grid';
    const current=humanSession.getConfig();
    const choices=[{id:null,label:'Sin barba'},...facialHair];
    for(const choice of choices){
      const button=document.createElement('button');button.type='button';
      button.className='human-choice'+((choice.id?current.clothes.includes(choice.id):!current.clothes.some(id=>facialHair.some(item=>item.id===id)))?' selected':'');
      button.title=choice.label;if(choice.preview){const image=document.createElement('img');image.src=choice.preview;image.alt='';image.loading='lazy';button.append(image);}const caption=document.createElement('span');caption.textContent=choice.label;button.append(caption);
      button.addEventListener('click',()=>{
        const nextConfig={...humanSession.getConfig(),clothes:humanSession.getConfig().clothes.filter(id=>!facialHair.some(item=>item.id===id))};
        if(choice.id)nextConfig.clothes.push(choice.id);
        humanSession.setConfig(nextConfig).then(config=>{projectStore.setHumanConfig(config);renderHumanEditor();}).catch(error=>{console.error(error);say('No se pudo aplicar el estilo facial.');});
      });
      grid.append(button);
    }
    humanEditorHost.append(grid);
    return;
  }
  if(humanSection==='makeup'){
    const makeup=config.makeup||{enabled:true,lipstick:'#a83e55',eyeshadow:'#76506f',eyeliner:'#25212a',blush:'#c87878',lashes:'#211d20',intensity:.72};
    const intro=document.createElement('p');intro.className='human-section-note';intro.textContent='Maquillaje por capas · color e intensidad se guardan en el proyecto. El color se aplica en zonas localizadas de la malla facial, sin teñir toda la piel.';humanEditorHost.append(intro);
    const enabledLabel=document.createElement('label');enabledLabel.className='human-field-label';const enabled=document.createElement('input');enabled.type='checkbox';enabled.checked=makeup.enabled!==false;enabled.addEventListener('change',()=>saveMakeup({enabled:enabled.checked}));enabledLabel.append(enabled,document.createTextNode(' Activar maquillaje'));humanEditorHost.append(enabledLabel);
    const saveMakeup=patch=>{const current=humanSession.getConfig();return humanSession.setConfig({...current,makeup:{...(current.makeup||makeup),...patch}}).then(next=>{projectStore.setHumanConfig(next);return next;}).catch(error=>{console.error(error);say('No se pudo guardar el maquillaje.');throw error;});};
    const presets=[
      {id:'natural',label:'Natural',intensity:.76,lipstick:'#b65f70',eyeshadow:'#8b7180',eyeliner:'#302a31',blush:'#ce8d8d',lashes:'#211d20'},
      {id:'rose',label:'Rosa suave',intensity:.82,lipstick:'#c34f71',eyeshadow:'#a66d93',eyeliner:'#352331',blush:'#d77c8d',lashes:'#231b25'},
      {id:'smoky',label:'Smoky',intensity:.90,lipstick:'#8d465b',eyeshadow:'#4a405c',eyeliner:'#18151c',blush:'#9d6874',lashes:'#151219'},
      {id:'pinup',label:'Pin-up',intensity:.90,lipstick:'#c52d3d',eyeshadow:'#a18a82',eyeliner:'#201b1b',blush:'#c77878',lashes:'#1c1616'},
      {id:'glam',label:'Glam',intensity:.90,lipstick:'#b52f64',eyeshadow:'#7054a1',eyeliner:'#1b1725',blush:'#db7e91',lashes:'#17131f'}
    ];
    const presetLabel=document.createElement('label');presetLabel.className='human-field-label';presetLabel.textContent='Looks completos · máscaras ajustadas al rostro';humanEditorHost.append(presetLabel);
    const presetGrid=document.createElement('div');presetGrid.className='makeup-preset-grid';
    for(const preset of presets){const button=document.createElement('button');button.type='button';button.className='makeup-preset-button'+((makeup.maskStyle||'natural')===preset.id?' selected':'');button.textContent=preset.label;button.addEventListener('click',()=>{const {id,label,...values}=preset;saveMakeup({...values,maskStyle:id,enabled:true}).then(()=>renderHumanEditor()).catch(()=>{});});presetGrid.append(button);}
    humanEditorHost.append(presetGrid);
    const clearButton=document.createElement('button');clearButton.type='button';clearButton.className='makeup-clear-button';clearButton.textContent='Retirar maquillaje';clearButton.addEventListener('click',()=>saveMakeup({enabled:false}).then(()=>renderHumanEditor()).catch(()=>{}));humanEditorHost.append(clearButton);
    const fitNote=document.createElement('p');fitNote.className='editor-note';fitNote.textContent='Las máscaras se proyectan sobre la superficie detectada de la cara y se adaptan a su anchura y altura. Puedes cambiar después cada color y la intensidad.';humanEditorHost.append(fitNote);
    const fields=[['lipstick','Labial'],['eyeshadow','Sombra de ojos'],['eyeliner','Delineador'],['blush','Rubor'],['lashes','Pestañas']];
    for(const [key,labelText] of fields){const row=document.createElement('div');row.className='human-control';const head=document.createElement('div');head.className='human-control-head';const label=document.createElement('span');label.textContent=labelText;head.append(label);const color=document.createElement('input');color.type='color';color.value=makeup[key]||'#805060';color.setAttribute('aria-label',labelText+' color');color.addEventListener('change',()=>saveMakeup({[key]:color.value}));row.append(head,color);humanEditorHost.append(row);}
    const intensity=document.createElement('div');intensity.className='human-control';const head=document.createElement('div');head.className='human-control-head';const label=document.createElement('span');label.textContent='Intensidad general';const output=document.createElement('output');output.textContent=Math.round((makeup.intensity??.72)*100)+'%';head.append(label,output);const range=document.createElement('input');range.type='range';range.className='human-range';range.min='0';range.max='1';range.step='.01';range.value=String(makeup.intensity??.72);range.addEventListener('input',()=>output.textContent=Math.round(Number(range.value)*100)+'%');range.addEventListener('change',()=>saveMakeup({intensity:Number(range.value)}));intensity.append(head,range);humanEditorHost.append(intensity);
    const note=document.createElement('p');note.className='editor-note';const targetCount=humanSession.getMakeupTargetCount();note.textContent=targetCount?'Máscaras faciales aplicadas: '+targetCount+'. Labios, párpados, delineado y rubor se proyectan sobre el rostro detectado.':'No se detectó una superficie facial adecuada para proyectar las máscaras en esta topología. Los colores se conservan, pero no se aplicará maquillaje fuera del rostro.';humanEditorHost.append(note);
    return;
  }
  if(humanSection==='tattoos'){
    const intro=document.createElement('p');intro.className='human-section-note';intro.textContent='Capas 3D adheridas a la piel y al esqueleto. Puedes cargar PNG/WebP con transparencia o una imagen con fondo claro o uniforme (blanco o tono piel) para intentar retirarlo automáticamente.';humanEditorHost.append(intro);
    const zoneLabel=document.createElement('label');zoneLabel.className='human-field-label';zoneLabel.textContent='Zona del cuerpo';humanEditorHost.append(zoneLabel);
    const zoneSelect=document.createElement('select');zoneSelect.className='human-select';
    for(const zone of TATTOO_ZONES){const option=document.createElement('option');option.value=zone.id;option.textContent=zone.label;zoneSelect.append(option);}humanEditorHost.append(zoneSelect);
    const catalogNote=document.createElement('p');catalogNote.className='editor-note';catalogNote.textContent='Catálogo provisional retirado: los dibujos anteriores no alcanzaban la calidad necesaria. Añade diseños PNG/WebP con transparencia o consulta las fuentes de tatuajes enlazadas en el catálogo de recursos.';humanEditorHost.append(catalogNote);
    const sources=document.createElement('div');sources.className='tattoo-source-links';
    for(const item of [{label:'Dragón + daga · blackwork 4K',url:'https://pngcube.com/product/dragon-and-vertical-dagger/'},{label:'Calavera + dragón · 4K',url:'https://pngcube.com/product/terrifying-dark-skull-and-dragon-black-and-white/'},{label:'Dragón japonés tradicional · 3461 px',url:'https://pngcube.com/product/japanese-tattoo/'},{label:'Grim Reaper alado · 4K',url:'https://pngcube.com/product/winged-figure-grim-reaper-tattoo-png/'},{label:'Calavera con cuernos · 4K',url:'https://pngcube.com/product/skull-with-horns-tattoo-png/'},{label:'PNGCUBE · catálogo completo',url:'https://pngcube.com/product-category/tattoo/'},{label:'40 plantillas CC0 · stencil',url:'https://wolfgangbai.itch.io/free-tattoo-stencils-svg'}]){const link=document.createElement('a');link.href=item.url;link.target='_blank';link.rel='noopener noreferrer';link.textContent=item.label;sources.append(link);}
    humanEditorHost.append(sources);
    const fileLabel=document.createElement('label');fileLabel.className='human-field-label';fileLabel.textContent='Importar tatuaje PNG/WebP · eliminación automática de fondo';humanEditorHost.append(fileLabel);
    const fileInput=document.createElement('input');fileInput.type='file';fileInput.accept='image/png,image/webp';fileInput.multiple=true;fileInput.className='morph-filter';humanEditorHost.append(fileInput);fileInput.addEventListener('change',()=>{const count=fileInput.files?.length||0;addButton.disabled=!count;addButton.textContent=count?(count===1?'Añadir este tatuaje':'Añadir '+count+' tatuajes'):'Selecciona uno o varios PNG/WebP';});
    const scaleLabel=document.createElement('label');scaleLabel.className='human-field-label';scaleLabel.textContent='Tamaño';humanEditorHost.append(scaleLabel);
    const scaleInput=document.createElement('input');scaleInput.type='range';scaleInput.className='human-range';scaleInput.min='.03';scaleInput.max='.22';scaleInput.step='.005';scaleInput.value='.12';humanEditorHost.append(scaleInput);
    const rotateLabel=document.createElement('label');rotateLabel.className='human-field-label';rotateLabel.textContent='Rotación';humanEditorHost.append(rotateLabel);
    const rotateInput=document.createElement('input');rotateInput.type='range';rotateInput.className='human-range';rotateInput.min='-3.14';rotateInput.max='3.14';rotateInput.step='.05';rotateInput.value='0';humanEditorHost.append(rotateInput);
    const addButton=document.createElement('button');addButton.type='button';addButton.className='rig-button';addButton.textContent='Añadir este tatuaje';humanEditorHost.append(addButton);
    addButton.disabled=true;
    addButton.textContent='Selecciona uno o varios PNG/WebP';
    addButton.addEventListener('click',async()=>{
      const selectedFiles=Array.from(fileInput.files||[]);
      if(!selectedFiles.length){say('Selecciona al menos un PNG/WebP.');return;}
      addButton.disabled=true;
      addButton.textContent='Añadiendo tatuajes…';
      let added=0;
      const failures=[];
      for(const file of selectedFiles){
        let imageRef=null;
        try{
          if(file.size>8*1024*1024)throw new Error(file.name+': supera el máximo de 8 MB.');
          const prepared=await prepareTattooImage(file);
          const uniqueId=globalThis.crypto?.randomUUID?.()||`${Date.now()}-${Math.random().toString(36).slice(2)}`;
          imageRef='tattoo-'+uniqueId;
          await cacheTattooAsset(prepared.blob,imageRef);
          await humanSession.addTattoo({zone:zoneSelect.value,design:null,image:prepared.image,imageRef,scale:Number(scaleInput.value),rotation:Number(rotateInput.value)});
          if(!humanSession.getTattoos().some(layer=>layer.imageRef===imageRef))throw new Error('La capa no quedó registrada en el personaje.');
          added++;
          projectStore.setHumanConfig(humanSession.getConfig());
        }catch(error){
          if(imageRef)try{await deleteTattooAsset(imageRef);}catch(cleanupError){console.warn('No se pudo limpiar el archivo temporal del tatuaje.',cleanupError);}
          console.error(error);
          failures.push(error?.message||String(error));
        }
      }
      fileInput.value='';
      if(added){
        projectStore.setHumanConfig(humanSession.getConfig());
        renderHumanEditor();
        say(added+' tatuaje(s) añadido(s) y guardado(s). Total: '+humanSession.getTattoos().length+'.'+(failures.length?' '+failures.length+' archivo(s) no se pudieron añadir: '+failures.join(' · '):''));
      }else{
        addButton.disabled=false;
        addButton.textContent='Intentar añadir de nuevo';
        say('No se pudo añadir ningún tatuaje: '+failures.join(' · '));
      }
    });
    const currentTattoos=humanSession.getTattoos();
    const tattooDiagnostics=humanSession.getTattooDiagnostics?.()||[];
    const projectedCount=tattooDiagnostics.filter(item=>String(item.status).startsWith('projected')).length;
    const failedCount=tattooDiagnostics.filter(item=>!String(item.status).startsWith('projected')).length;
    const firstIssue=tattooDiagnostics.find(item=>!String(item.status).startsWith('projected'));
    const occlusion=humanSession.getOcclusionDiagnostics?.()||{};
    const issueText=firstIssue?' · Incidencia: '+(firstIssue.message||firstIssue.status)+' ('+(TATTOO_ZONES.find(zone=>zone.id===firstIssue.zone)?.label||firstIssue.zone||'zona')+').':'';
    const tattooStatus=document.createElement('p');tattooStatus.className='editor-note';
    tattooStatus.textContent=currentTattoos.length?(projectedCount+' de '+currentTattoos.length+' tatuaje(s) proyectado(s)'+(failedCount?' · '+failedCount+' con problemas.':'')+issueText+' · '+(occlusion.hiddenTriangles||0)+' triángulos ocultos localmente · '+(occlusion.garments||0)+' prendas detectadas.'):'Todavía no hay tatuajes aplicados. Oclusión parcial: '+(occlusion.garments||0)+' prendas detectadas y '+(occlusion.hiddenTriangles||0)+' triángulos ocultos.';
    humanEditorHost.append(tattooStatus);
    const list=document.createElement('div');list.className='human-choice-grid';
    if(tattooMoveAbort){tattooMoveAbort.abort();tattooMoveAbort=null;}
    for(const tattoo of currentTattoos){
      const card=document.createElement('div');card.className='human-choice';
      const caption=document.createElement('span');caption.textContent=(TATTOO_ZONES.find(z=>z.id===tattoo.zone)?.label||tattoo.zone)+' · '+'Imagen importada';card.append(caption);
      const move=document.createElement('button');move.type='button';move.className='rig-button';move.textContent=activeTattooId===tattoo.id?'Modo táctil activo · arrastra sobre el modelo':'Mover con el dedo';move.setAttribute('aria-pressed',activeTattooId===tattoo.id?'true':'false');
      move.addEventListener('click',()=>{
        activeTattooId=activeTattooId===tattoo.id?null:tattoo.id;
        if(tattooMoveAbort){tattooMoveAbort.abort();tattooMoveAbort=null;}
        if(!activeTattooId){controls.enabled=true;renderHumanEditor();return;}
        if(tattoo.locked){activeTattooId=null;say('Desprotege este tatuaje antes de moverlo.');return;}
        tattooMoveAbort=new AbortController();const signal=tattooMoveAbort.signal;
        const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();let dragging=false,lastGroupPoint=null,lastBodyLocal=null,lastNormal=null,lastSide=1;
        const body=humanSession.avatar.body,bodyGeometry=body?.geometry;
        const locate=event=>{
          const rect=renderer.domElement.getBoundingClientRect();
          pointer.set(((event.clientX-rect.left)/rect.width)*2-1,-((event.clientY-rect.top)/rect.height)*2+1);
          humanSession.root.updateMatrixWorld(true);body.updateMatrixWorld(true);
          raycaster.setFromCamera(pointer,camera);
          const hit=raycaster.intersectObject(body,false)[0];
          if(!hit)return null;
          const bodyLocal=body.worldToLocal(hit.point.clone());
          const groupLocal=humanSession.root.worldToLocal(hit.point.clone());
          const normal=hit.face?.normal?.clone().normalize()||new THREE.Vector3(0,0,1);
          return {bodyLocal,groupLocal,normal,side:normal.z<0?-1:1};
        };
        const down=event=>{
          if(event.button!==undefined&&event.button!==0)return;
          const point=locate(event);if(!point)return;
          dragging=true;lastGroupPoint=point.groupLocal;lastBodyLocal=point.bodyLocal;lastNormal=point.normal;lastSide=point.side;
          controls.enabled=false;renderer.domElement.setPointerCapture?.(event.pointerId);event.preventDefault();
        };
        const movePointer=event=>{
          if(!dragging)return;const point=locate(event);if(!point)return;
          const delta=point.groupLocal.clone().sub(lastGroupPoint);
          humanSession.moveTattooPreview(activeTattooId,delta);
          lastGroupPoint=point.groupLocal;lastBodyLocal=point.bodyLocal;lastNormal=point.normal;lastSide=point.side;event.preventDefault();
        };
        const finish=async event=>{
          if(!dragging)return;dragging=false;controls.enabled=true;
          if(lastBodyLocal&&bodyGeometry){
            bodyGeometry.computeBoundingBox();const bounds=bodyGeometry.boundingBox,size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
            const x=(lastBodyLocal.x-center.x)/Math.max(.0001,size.x),y=(lastBodyLocal.y-bounds.min.y)/Math.max(.0001,size.y),z=(lastBodyLocal.z-center.z)/Math.max(.0001,size.z);
            const normal=lastNormal||new THREE.Vector3(0,0,lastSide);
            try{await humanSession.setTattooPosition(activeTattooId,x,y,z,normal.x,normal.y,normal.z,lastSide);projectStore.setHumanConfig(humanSession.getConfig());activeTattooId=null;renderHumanEditor();say('Posición del tatuaje actualizada.');}
            catch(error){console.error(error);say('No se pudo guardar la posición del tatuaje.');}
          }
          event?.preventDefault?.();
        };
        renderer.domElement.addEventListener('pointerdown',down,{signal});
        renderer.domElement.addEventListener('pointermove',movePointer,{signal});
        renderer.domElement.addEventListener('pointerup',finish,{signal});
        renderer.domElement.addEventListener('pointercancel',finish,{signal});
        move.textContent='Modo táctil activo · arrastra sobre el modelo';move.setAttribute('aria-pressed','true');
        say('Arrastra sobre el modelo para colocar el tatuaje. Suelta para guardar la posición.');
      });card.append(move);
      const protect=document.createElement('button');protect.type='button';protect.className='rig-button';protect.textContent=tattoo.locked?'Desproteger':'Proteger';protect.setAttribute('aria-pressed',tattoo.locked?'true':'false');protect.addEventListener('click',async()=>{await humanSession.setTattooLocked(tattoo.id,!tattoo.locked);projectStore.setHumanConfig(humanSession.getConfig());renderHumanEditor();});card.append(protect);
      const editLabel=document.createElement('label');editLabel.className='human-field-label';editLabel.textContent='Ubicación';card.append(editLabel);
      const editZone=document.createElement('select');editZone.className='human-select';
      for(const zone of TATTOO_ZONES){const option=document.createElement('option');option.value=zone.id;option.textContent=zone.label;editZone.append(option);}
      editZone.value=tattoo.zone||'chest';editZone.addEventListener('change',async()=>{await humanSession.updateTattoo(tattoo.id,{zone:editZone.value,positionX:undefined,positionY:undefined,positionZ:undefined,normalX:undefined,normalY:undefined,normalZ:undefined});projectStore.setHumanConfig(humanSession.getConfig());renderHumanEditor();});card.append(editZone);
      const sizeWrap=document.createElement('label');sizeWrap.className='human-field-label';sizeWrap.textContent='Tamaño · '+Math.round(Number(tattoo.scale||.12)*100)+'%';card.append(sizeWrap);
      const sizeInput=document.createElement('input');sizeInput.type='range';sizeInput.className='human-range';sizeInput.min='.025';sizeInput.max='.24';sizeInput.step='.005';sizeInput.value=String(tattoo.scale||.12);
      sizeInput.addEventListener('change',async()=>{await humanSession.updateTattoo(tattoo.id,{scale:Number(sizeInput.value)});projectStore.setHumanConfig(humanSession.getConfig());renderHumanEditor();});card.append(sizeInput);
      const angleWrap=document.createElement('label');angleWrap.className='human-field-label';angleWrap.textContent='Giro · '+Math.round(Number(tattoo.rotation||0)*180/Math.PI)+'°';card.append(angleWrap);
      const angleInput=document.createElement('input');angleInput.type='range';angleInput.className='human-range';angleInput.min='-3.14';angleInput.max='3.14';angleInput.step='.05';angleInput.value=String(tattoo.rotation||0);
      angleInput.addEventListener('change',async()=>{await humanSession.updateTattoo(tattoo.id,{rotation:Number(angleInput.value)});projectStore.setHumanConfig(humanSession.getConfig());renderHumanEditor();});card.append(angleInput);
      const remove=document.createElement('button');remove.type='button';remove.className='rig-button tattoo-remove-button';remove.textContent='Retirar este tatuaje';remove.disabled=false;remove.title='Retirar solamente este tatuaje, incluso si está protegido';remove.addEventListener('click',async()=>{remove.disabled=true;try{await humanSession.removeTattoo(tattoo.id);if(activeTattooId===tattoo.id)activeTattooId=null;projectStore.setHumanConfig(humanSession.getConfig());await deleteTattooAsset(tattoo.imageRef);renderHumanEditor();say('Tatuaje retirado. Quedan '+humanSession.getTattoos().length+'.');}catch(error){console.error(error);remove.disabled=false;say('No se pudo retirar este tatuaje: '+(error?.message||String(error)));}});card.append(remove);list.append(card);
    }
    humanEditorHost.append(list);
    return;
  }
  if(!section)return;
  const intro=document.createElement('p');intro.className='human-section-note';intro.textContent=sectionNames[section.id]||section.label;humanEditorHost.append(intro);
  if(section.id==='hair'){
    const colorGroup=document.createElement('div');colorGroup.className='human-control';
    const colorLabel=document.createElement('div');colorLabel.className='human-control-head';
    const colorTitle=document.createElement('span');colorTitle.textContent='Color del cabello';colorLabel.append(colorTitle);colorGroup.append(colorLabel);
    const currentHairColor=config.hairColor||'#6b4730';
    const hairColors=['#171313','#3b2a1e','#6b4730','#a66b3f','#d5b77b','#e5d8c3','#8d263b','#5b3b87','#315d8a','#d16f9b'];
    const swatches=document.createElement('div');swatches.className='human-swatches';swatches.id='hairColorPalette';
    for(const color of hairColors){
      const swatch=document.createElement('button');swatch.type='button';swatch.className='human-swatch'+(currentHairColor.toLowerCase()===color?' selected':'');swatch.style.background=color;swatch.title=color;swatch.setAttribute('aria-label','Cabello '+color);
      swatch.addEventListener('click',()=>{humanSession.setConfig({...humanSession.getConfig(),hairColor:color}).then(next=>{projectStore.setHumanConfig(next);renderHumanEditor();}).catch(error=>{console.error(error);say('No se pudo cambiar el color del cabello.');});});
      swatches.append(swatch);
    }
    colorGroup.append(swatches);
    const customColor=document.createElement('input');customColor.type='color';customColor.value=currentHairColor;customColor.setAttribute('aria-label','Color personalizado del cabello');
    customColor.addEventListener('change',()=>{humanSession.setConfig({...humanSession.getConfig(),hairColor:customColor.value}).then(next=>{projectStore.setHumanConfig(next);renderHumanEditor();}).catch(error=>{console.error(error);say('No se pudo cambiar el color del cabello.');});});
    colorGroup.append(customColor);
    const hairModeLabel=document.createElement('label');hairModeLabel.className='human-field-label';hairModeLabel.textContent='Combinación de color';
    const hairMode=document.createElement('select');hairMode.className='human-select';hairMode.id='hairColorModeSelect';
    for(const [value,label] of [['solid','Un solo color'],['bicolor','Bicolor'],['multicolor','Multicolor']]){const option=document.createElement('option');option.value=value;option.textContent=label;hairMode.append(option);}
    hairMode.value=config.hairColorMode||'solid';
    const secondaryWrap=document.createElement('label');secondaryWrap.className='human-field-label';secondaryWrap.textContent='Segundo tono';
    const secondaryColor=document.createElement('input');secondaryColor.type='color';secondaryColor.value=config.hairColorSecondary||'#d16f9b';secondaryColor.setAttribute('aria-label','Segundo tono del cabello');secondaryWrap.append(secondaryColor);
    const accentWrap=document.createElement('label');accentWrap.className='human-field-label';accentWrap.textContent='Tercer tono';
    const accentColor=document.createElement('input');accentColor.type='color';accentColor.value=config.hairColorAccent||'#7650a8';accentWrap.append(accentColor);
    const updateHairSetting=(key,value)=>{humanSession.setConfig({...humanSession.getConfig(),[key]:value}).then(next=>{projectStore.setHumanConfig(next);renderHumanEditor();}).catch(error=>{console.error(error);say('No se pudo actualizar el color del cabello.');});};
    hairMode.addEventListener('change',()=>updateHairSetting('hairColorMode',hairMode.value));
    secondaryColor.addEventListener('change',()=>updateHairSetting('hairColorSecondary',secondaryColor.value));
    accentColor.addEventListener('change',()=>updateHairSetting('hairColorAccent',accentColor.value));
    const syncHairColorFields=()=>{secondaryWrap.hidden=hairMode.value==='solid';accentWrap.hidden=hairMode.value!=='multicolor';};
    hairMode.addEventListener('change',syncHairColorFields);syncHairColorFields();
    colorGroup.append(hairModeLabel,hairMode,secondaryWrap,accentWrap);humanEditorHost.append(colorGroup);
  }
  for(const control of section.controls){
    const group=document.createElement('div');group.className='human-control';
    const label=document.createElement('div');label.className='human-control-head';
    const title=document.createElement('span');title.textContent=control.label;label.append(title);
    if(control.kind==='slider'){
      const valueLabel=document.createElement('output');valueLabel.textContent=Number(control.value(config)).toFixed(2);label.append(valueLabel);group.append(label);
      const input=document.createElement('input');input.type='range';input.className='human-range';input.min=control.min;input.max=control.max;input.step=control.step;input.value=control.value(config);
      let previewTimer;
      input.addEventListener('input',()=>{
        valueLabel.textContent=Number(input.value).toFixed(2);
        clearTimeout(previewTimer);
        previewTimer=setTimeout(()=>applyHumanControl(control,Number(input.value)),90);
      });
      input.addEventListener('change',()=>{clearTimeout(previewTimer);applyHumanControl(control,Number(input.value));});
      group.append(input);
    }else if(control.kind==='color'){
      group.append(label);
      const grid=document.createElement('div');grid.className='human-swatches';
      for(const color of control.colors){
        const button=document.createElement('button');button.type='button';button.className='human-swatch'+(control.value(config)===color?' selected':'');button.style.background=color;button.title=color;button.setAttribute('aria-label',color);
        button.addEventListener('click',()=>applyHumanControl(control,color));grid.append(button);
      }
      group.append(grid);
    }else if(control.kind==='choice'){
      group.append(label);
      const grid=document.createElement('div');grid.className=control.display==='swatch'?'human-swatches':'human-choice-grid';
      for(const option of control.options){
        const button=document.createElement('button');button.type='button';button.className='human-choice'+(control.value(config)===option.id?' selected':'');button.title=option.label;
        if(option.swatch){const swatch=document.createElement('span');swatch.className='human-choice-swatch';swatch.style.background=option.swatch;button.append(swatch);}
        else if(option.preview){const image=document.createElement('img');image.src=option.preview;image.alt='';image.loading='lazy';button.append(image);}
        const caption=document.createElement('span');caption.textContent=option.label;button.append(caption);
        button.addEventListener('click',()=>applyHumanControl(control,option.id));grid.append(button);
      }
      group.append(grid);
    }
    humanEditorHost.append(group);
  }
}
humanSectionSelect.addEventListener('change',()=>{humanSection=humanSectionSelect.value;renderHumanEditor();});
humanAnatomySelect.addEventListener('change',async()=>{
  if(!humanSession)return;
  humanAnatomySelect.disabled=true;
  try{
    await humanSession.setAnatomyMode(humanAnatomySelect.value);
    projectStore.setHumanConfig(humanSession.getConfig());
    renderHumanEditor();
    say('Anatomía íntima actualizada.');
  }catch(error){console.error(error);say(error.message||'No se pudo cambiar la anatomía íntima.');}
  finally{humanAnatomySelect.disabled=false;}
});
humanGenderSelect.addEventListener('change',async()=>{
  if(!humanSession)return;
  humanGenderSelect.disabled=true;
  try{
    await humanSession.setGender(humanGenderSelect.value);
    projectStore.setHumanConfig(humanSession.getConfig());
    if(model)fit(model);
    renderHumanEditor();say('Tipo de cuerpo actualizado.');
  }catch(error){console.error(error);say(error.message||'No se pudo cambiar el tipo de cuerpo.');}
  finally{humanGenderSelect.disabled=false;humanAnatomySelect.disabled=false;}
});

document.querySelector('#importBtn').onclick=()=>document.querySelector('#fileInput').click();
document.querySelector('#createCharacterBtn').onclick=async()=>{const button=document.querySelector('#createCharacterBtn');const hint=document.querySelector('#viewportHint');button.disabled=true;button.classList.add('loading');hint.hidden=false;hint.querySelector('span').textContent='◌';hint.querySelector('strong').textContent='Construyendo personaje';hint.querySelector('small').textContent='Conectando con el motor 3D y preparando la figura…';say('Preparando cuerpo, morphs y apariencia 3D…');try{const saved=await hydrateHumanConfig(projectStore.project.character?.humanConfig||null);const gender=saved?.gender>=.5?'male':'female';const session=await loadHumanBase({gender,config:saved});humanSession=null;add(session.root,'SWORD SEXI STUDIO · Personaje 3D',{name:'HumanForge CC0'});humanSession=session;projectStore.setHumanConfig(session.getConfig());projectStore.setSceneAsset({name:'HumanForge · Personaje 3D',format:'GLB runtime',size:0,source:'HumanForge / MakeHuman / MPFB2',license:'CC0-1.0',triangles:session.manifest.body?.triangles||0});renderHumanEditor();if(window.innerWidth<=650)document.querySelector('#inspector').classList.add('mobile-open');say('Personaje listo. Cuerpo, rostro, cabello y vestuario están conectados.');}catch(error){console.error('SWORD SEXI STUDIO model load:',error);hint.hidden=false;hint.querySelector('span').textContent='!';hint.querySelector('strong').textContent='No se pudo cargar el personaje';hint.querySelector('small').textContent=error.message||'Comprueba la conexión y vuelve a intentarlo.';say(error.message||'No se pudo cargar el personaje.');}finally{button.disabled=false;button.classList.remove('loading');}};
document.querySelector('#saveProjectBtn').textContent='Guardar en este dispositivo';document.querySelector('#saveProjectBtn').onclick=()=>{if(projectStore.saveLocal())say('Proyecto guardado dentro de Sword Sexi Studio en este dispositivo.');else say('No se pudo guardar. Comprueba el almacenamiento disponible.');};
window.addEventListener('pagehide',()=>projectStore.saveLocal());
document.querySelector('#fileInput').onchange=e=>{if(e.target.files.length)importFiles(e.target.files);e.target.value=''};
document.querySelector('#exportBtn').onclick=()=>{if(!model){say('No hay ningún modelo para exportar.');return}if(humanSession)model.userData.swordStudio={version:1,humanConfig:projectStore.project.character?.humanConfig||humanSession.getConfig()};new GLTFExporter().parse(model,result=>{const blob=new Blob([result],{type:'model/gltf-binary'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='sword-studio-model.glb';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);say(humanSession?'GLB exportado con datos de edición de cuerpo y vestuario.':'Exportación GLB iniciada.')},e=>{console.error(e);say('Error al exportar.')},{binary:true})};
document.querySelector('#gridToggle').onclick=e=>{grid.visible=!grid.visible;axes.visible=grid.visible;e.currentTarget.classList.toggle('active',grid.visible)};
document.querySelector('#homeView').onclick=()=>{camera.up.set(0,1,0);camera.position.set(4.2,2.7,5.2);controls.target.set(0,1,0);controls.update()};
document.querySelector('#fullscreenBtn').onclick=()=>{if(!document.fullscreenElement)host.requestFullscreen?.();else document.exitFullscreen?.()};
document.querySelector('#autoRotateBtn').onclick=e=>{controls.autoRotate=!controls.autoRotate;e.currentTarget.classList.toggle('active',controls.autoRotate);e.currentTarget.setAttribute('aria-pressed',String(controls.autoRotate));};
document.querySelector('#collapsePanel').onclick=()=>document.querySelector('#assetPanel').classList.toggle('collapsed');document.querySelector('#collapseInspector').onclick=()=>document.querySelector('#inspector').classList.toggle('collapsed');
document.querySelector('#menuToggle').onclick=()=>document.querySelector('#assetPanel').classList.toggle('mobile-open');
document.querySelector('#toggleInspectorMobile').onclick=()=>document.querySelector('#inspector').classList.toggle('mobile-open');
const catalogHost=document.querySelector('#appearanceCatalog'),emptyLibrary=document.querySelector('#emptyLibrary'),assetSearch=document.querySelector('#assetSearch');
let catalogMode='all';
function showCatalog(mode){catalogMode=mode;catalogHost.hidden=false;emptyLibrary.hidden=true;renderAppearanceCatalog(catalogHost,assetSearch.value,mode);}
function hideCatalog(){catalogHost.hidden=true;emptyLibrary.hidden=false;}
function showToolPanel(mode){
  catalogHost.hidden=true;emptyLibrary.hidden=true;toolPanel.hidden=false;
  if(mode==='rig'||mode==='animation')rigTools.render(mode);
  else renderScenePanel();
}
function showResourcePanel(){catalogHost.hidden=true;emptyLibrary.hidden=true;toolPanel.hidden=false;renderResourceLibrary(toolPanel);}
function renderScenePanel(){
  toolPanel.replaceChildren();
  const intro=document.createElement('p');intro.className='human-section-note';intro.textContent='ESCENARIOS 3D · FONDOS CC0';toolPanel.append(intro);
  const scenes=[
    {name:'Dormitorio',detail:'Habitación completa · 24,449 tris · GLB ligero CC0',url:'./assets/environments/bedroom.glb',file:'bedroom.glb',source:'https://grab3d.com/models/furniture/bedroom/',license:'CC0 1.0'},
    {name:'Baño',detail:'Bañera, inodoro, lavabo y espejo · 21,419 tris · GLB ligero CC0',url:'./assets/environments/bathroom.glb',file:'bathroom.glb',source:'https://grab3d.com/models/furniture/bathroom/',license:'CC0 1.0'},
    {name:'Sala de estar',detail:'Sofá, TV, librero y decoración · 23,815 tris · GLB ligero CC0',url:'./assets/environments/living-room.glb',file:'living-room.glb',source:'https://grab3d.com/models/furniture/living-room/',license:'CC0 1.0'},
    {name:'Cocina',detail:'Cocina retro completa · 24,288 tris · GLB ligero CC0',url:'./assets/environments/kitchen.glb',file:'kitchen.glb',source:'https://grab3d.com/models/furniture/kitchen/',license:'CC0 1.0'},
    {name:'Dormitorio juvenil',detail:'Cama alta, escritorio, guitarra y decoración · 25,698 tris · GLB ligero CC0',url:'./assets/environments/teen-bedroom.glb',file:'teen-bedroom.glb',source:'https://grab3d.com/models/furniture/teen-bedroom/',license:'CC0 1.0'},
    {name:'Club nocturno y cabina DJ',detail:'56 modelos modulares · 125,192 tris · GLB CC0',url:'./assets/environments/nightclub-and-dj-booth.glb',file:'nightclub-and-dj-booth.glb',source:'https://3dassets.dev/packs/nightclub-and-dj-booth',license:'CC0 1.0'}
  ];
  for(const item of scenes){
    const card=document.createElement('div');card.className='scene-card';
    const strong=document.createElement('strong');strong.textContent=item.name;
    const desc=document.createElement('p');desc.textContent=item.detail+' · '+item.license;
    const load=document.createElement('button');load.type='button';load.className='rig-button';load.textContent='Cargar escenario';
    load.addEventListener('click',async()=>{
      load.disabled=true;load.textContent='Cargando…';
      try{
        let bytes;
        const cached=await readCachedEnvironment(item.file);
        if(cached)bytes=await cached.arrayBuffer();
        else{
          const response=await fetch(item.url,{cache:'force-cache'});
          if(!response.ok)throw new Error('No se pudo descargar el recurso local ('+response.status+').');
          const blob=await response.blob();bytes=await blob.arrayBuffer();await cacheEnvironment(item.file,blob);
        }
        const gltf=await new GLTFLoader().parseAsync(bytes,'');
        if(environmentRoot){scene.remove(environmentRoot);disposeModel(environmentRoot);}
        environmentRoot=gltf.scene;environmentRoot.name='Fondo · '+item.name;scene.add(environmentRoot);
        projectStore.project.scene.environment={name:item.name,url:item.url,file:item.file,license:item.license,bundled:true};projectStore.saveLocal();
        if(model)fit(model);say('Escenario cargado: '+item.name);
      }catch(error){console.error(error);say('No se pudo cargar el escenario. Comprueba la conexión.');}
      finally{load.disabled=false;load.textContent='Cargar escenario';}
    });
    const source=document.createElement('a');source.href=item.source;source.target='_blank';source.rel='noopener';source.textContent='Ver / descargar fuente';
    card.append(strong,desc,load,source);toolPanel.append(card);
  }
  const localButton=document.createElement('button');localButton.type='button';localButton.className='rig-button';localButton.textContent='Importar escenario GLB desde el dispositivo';
  localButton.addEventListener('click',()=>document.querySelector('#environmentInput').click());toolPanel.append(localButton);
  const localInput=document.querySelector('#environmentInput');
  localInput.onchange=async event=>{
    const file=[...(event.target.files||[])].find(item=>/\.(glb|gltf)$/i.test(item.name));
    if(!file)return;
    try{
      let loaded;
      if(file.name.toLowerCase().endsWith('.glb')){
        loaded=await new GLTFLoader().parseAsync(await file.arrayBuffer(),'');
      }else{
        const doc=JSON.parse(await file.text());
        const buffers=[...(event.target.files||[])].filter(item=>item!==file);
        const byName=new Map(buffers.map(item=>[item.name.toLowerCase(),item]));
        const objectUrls=[];
        for(const entry of [...(doc.buffers||[]),...(doc.images||[])])if(entry.uri&&!entry.uri.startsWith('data:')){
          const part=byName.get(decodeURIComponent(entry.uri.split('/').pop()).toLowerCase());
          if(part){const objectUrl=URL.createObjectURL(part);objectUrls.push(objectUrl);entry.uri=objectUrl;}
        }
        loaded=await new GLTFLoader().parseAsync(JSON.stringify(doc),'');
        objectUrls.forEach(URL.revokeObjectURL);
      }
      if(environmentRoot){scene.remove(environmentRoot);disposeModel(environmentRoot);}
      environmentRoot=loaded.scene;environmentRoot.name='Fondo · '+file.name;scene.add(environmentRoot);
      projectStore.project.scene.environment={name:file.name,license:'Importación local',local:true};projectStore.saveLocal();
      if(model)fit(model);say('Escenario local cargado: '+file.name);
    }catch(error){console.error(error);say('No se pudo importar ese escenario GLB.');}
    finally{localInput.value='';}
  };
  const more=document.createElement('p');more.className='editor-empty-note';more.textContent='6 escenarios CC0 incluidos en los recursos de Sword Sexi Studio. Se descargan una vez y quedan guardados en este navegador para reutilizarlos incluso sin conexión.';
  toolPanel.append(more);
  const remove=document.createElement('button');remove.type='button';remove.className='rig-button';remove.textContent='Quitar escenario';remove.addEventListener('click',()=>{if(environmentRoot){scene.remove(environmentRoot);disposeModel(environmentRoot);environmentRoot=null;projectStore.project.scene.environment=null;projectStore.saveLocal();say('Escenario retirado.');}});toolPanel.append(remove);
}
const animationInput=document.querySelector('#animationInput');
animationInput.onchange=async()=>{
  const files=[...(animationInput.files||[])];
  if(!files.length)return;
  let totalClips=0;
  const assets=[...(projectStore.project.character?.animationAssets||[])];
  for(let index=0;index<files.length;index++){
    const file=files[index];
    try{
      if(/\.zip$/i.test(file.name)){
        const entries=await parseAnimationArchive(file);
        for(let entryIndex=0;entryIndex<entries.length;entryIndex++){
          const entry=entries[entryIndex],id='animation-'+Date.now()+'-'+index+'-'+entryIndex;
          const storedFile=new File([entry.fileBlob],entry.fileName,{type:'model/gltf-binary'});
          await cacheAnimationAsset(storedFile,id);
          assets.push({id,name:entry.fileName,format:'glb',size:entry.fileBlob.size});
          totalClips+=rigTools.addExternalClips(entry.clips,entry.fileName.replace(/\.glb$/i,''));
        }
        if(!entries.length)console.warn('El ZIP no contiene animaciones GLB compatibles:',file.name);
        continue;
      }
      const clips=await parseAnimationAsset(file,file.name);
      if(!clips.length){console.warn('El archivo no contiene clips:',file.name);continue;}
      const id='animation-'+Date.now()+'-'+index;
      await cacheAnimationAsset(file,id);
      assets.push({id,name:file.name,format:file.name.split('.').pop().toLowerCase(),size:file.size});
      totalClips+=rigTools.addExternalClips(clips,file.name.replace(/\.[^.]+$/,''));
    }catch(error){console.warn('No se pudo importar '+file.name,error);}

  }
  if(totalClips){
    projectStore.setAnimationAssets(assets);
    say(totalClips+' animación(es) añadida(s) y guardada(s) dentro de Sword Sexi Studio.');
  }else say('No se encontraron clips válidos en los archivos seleccionados.');
  animationInput.value='';
};
document.querySelectorAll('.module').forEach(b=>b.onclick=()=>{
  document.querySelectorAll('.module').forEach(x=>x.classList.toggle('active',x===b));
  const title=b.dataset.title;document.querySelector('#panelTitle').textContent=title;
  toolPanel.hidden=true;catalogHost.hidden=true;emptyLibrary.hidden=false;
  if(title==='Personalización')showCatalog('personal');
  else if(title==='Vestuario')showCatalog('wardrobe');
  else if(title==='Animación')showToolPanel('animation');
  else if(title==='Escena')showToolPanel('scene');
   else if(title==='Recursos')showResourcePanel();
  else hideCatalog();
});
assetSearch.addEventListener('input',()=>{if(!catalogHost.hidden)renderAppearanceCatalog(catalogHost,assetSearch.value,catalogMode)});
const savedEnvironment=projectStore.project.scene.environment;
const savedHumanConfig=projectStore.project.character?.humanConfig;
(async()=>{
  if(savedHumanConfig && projectStore.project.scene.asset?.format==='GLB runtime'){
    try{
      const restoredConfig=await hydrateHumanConfig(savedHumanConfig);const session=await loadHumanBase({gender:restoredConfig.gender>=.5?'male':'female',config:restoredConfig});
      humanSession=session;
      add(session.root,'SWORD SEXI STUDIO · Personaje 3D',{name:'HumanForge CC0'},[]);
      projectStore.setHumanConfig(session.getConfig());
      projectStore.setSceneAsset({name:'HumanForge · Personaje 3D',format:'GLB runtime',size:0,source:'HumanForge / MakeHuman / MPFB2',license:'CC0-1.0',triangles:session.manifest.body?.triangles||0});
      renderHumanEditor();
      say('Proyecto y personaje restaurados desde el almacenamiento local.');
    }catch(error){console.warn('No se pudo restaurar el personaje guardado.',error);say('El proyecto está guardado, pero no se pudo reconstruir el personaje. Comprueba la conexión.');}
  }else if(['glb','fbx'].includes(projectStore.project.scene.asset?.format)){
    await restoreCachedModel();
  }
  await restoreSavedAnimationAssets();
})();
if(savedEnvironment?.url){
  (async()=>{
    try{
      let bytes;
      const cached=savedEnvironment.file?await readCachedEnvironment(savedEnvironment.file):null;
      if(cached)bytes=await cached.arrayBuffer();
      else{const response=await fetch(savedEnvironment.url);if(!response.ok)throw new Error('HTTP '+response.status);const blob=await response.blob();bytes=await blob.arrayBuffer();if(savedEnvironment.file)await cacheEnvironment(savedEnvironment.file,blob);}
      const gltf=await new GLTFLoader().parseAsync(bytes,'');
      environmentRoot=gltf.scene;environmentRoot.name='Fondo · '+(savedEnvironment.name||'Escenario guardado');scene.add(environmentRoot);
    }catch(error){console.warn('No se pudo restaurar el escenario guardado.',error);}
  })();
}
document.querySelectorAll('.view-tab').forEach(b=>b.onclick=()=>{document.querySelectorAll('.view-tab').forEach(x=>x.classList.toggle('active',x===b));const target=controls.target.clone(),distance=Math.max(controls.getDistance(),3);const v=b.dataset.view;let direction;if(v==='front')direction=new THREE.Vector3(0,0,1);else if(v==='side')direction=new THREE.Vector3(1,0,0);else if(v==='back')direction=new THREE.Vector3(0,0,-1);else if(v==='top')direction=new THREE.Vector3(0,1,0);else if(v==='bottom')direction=new THREE.Vector3(0,-1,0);else direction=new THREE.Vector3(4.2,2.7,5.2).normalize();camera.position.copy(target).add(direction.multiplyScalar(distance));camera.up=(v==='top'||v==='bottom')?new THREE.Vector3(0,0,-1):new THREE.Vector3(0,1,0);controls.update()});

const clock=new THREE.Clock();
function loop(){requestAnimationFrame(loop);const delta=Math.min(clock.getDelta(),.05);controls.update();rigTools.update(delta);renderer.render(scene,camera)}loop();stats();