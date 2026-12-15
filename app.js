import { ProjectStore } from './project-store.js';
import { CharacterEditor } from './character-editor.js';
import { RigAnimationController } from './rig-animation.js';
import { ThirdPersonController } from './third-person-controller.js';
import { loadHumanBase } from './human-base.js';
import { TATTOO_ZONES, prepareTattooImage } from './tattoo-engine.js';
import { renderAppearanceCatalog } from './appearance-library.js';
import { renderResourceLibrary } from './resource-library.js';
import { normalizeWardrobeSelection, wardrobeProfile } from './wardrobe-rules.js';
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { OrbitControls } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js';
import { FBXLoader } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/FBXLoader.js';
import { OBJLoader } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/OBJLoader.js';
import { MTLLoader } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/MTLLoader.js';
import { BVHLoader } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/BVHLoader.js';
import { GLTFExporter } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/exporters/GLTFExporter.js';
const projectStore=new ProjectStore();
const OPEN_PROJECT_FLAG='sword-studio.open-project-once';
if(sessionStorage.getItem(OPEN_PROJECT_FLAG)==='1'){sessionStorage.removeItem(OPEN_PROJECT_FLAG);projectStore.loadLocal();}
const characterEditor=new CharacterEditor(document.querySelector('#characterControls'), values=>projectStore.setCharacterState(values));
const host=document.querySelector('#viewport'),scene=new THREE.Scene();scene.background=new THREE.Color(0x171b1e);
const camera=new THREE.PerspectiveCamera(42,1,.01,1000);camera.position.set(4.2,2.7,5.2);
const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});
const renderQualitySelect=document.querySelector('#renderQualitySelect');
const renderQualityCaps={light:.85,balanced:1.15,high:1.5};
let renderQuality='balanced';
try{const savedQuality=localStorage.getItem('sword-studio.render-quality');if(savedQuality in renderQualityCaps)renderQuality=savedQuality;}catch{}
if(renderQualitySelect)renderQualitySelect.value=renderQuality;
function applyRenderQuality(){
  const cap=renderQualityCaps[renderQuality]||renderQualityCaps.balanced;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,cap));
  try{localStorage.setItem('sword-studio.render-quality',renderQuality);}catch{}
  if(renderQualitySelect)renderQualitySelect.value=renderQuality;
}
applyRenderQuality();
renderQualitySelect?.addEventListener('change',()=>{
  renderQuality=renderQualityCaps[renderQualitySelect.value]?renderQualitySelect.value:'balanced';
  applyRenderQuality();
  resize();
  say('Calidad visual: '+({light:'Ligero',balanced:'Equilibrado',high:'Alto'}[renderQuality])+'.');
});
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;host.prepend(renderer.domElement);
const hemi=new THREE.HemisphereLight(0xc9d5df,0x30343a,2);scene.add(hemi);const key=new THREE.DirectionalLight(0xf2f5f7,2.5);key.position.set(4,7,5);scene.add(key);const fill=new THREE.DirectionalLight(0x8ca8bd,1);fill.position.set(-5,3,-4);scene.add(fill);
const grid=new THREE.GridHelper(12,24,0x485158,0x30373c);scene.add(grid);const axes=new THREE.AxesHelper(.75);axes.position.y=.01;scene.add(axes);
const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.075;controls.rotateSpeed=.85;controls.autoRotateSpeed=1.5;controls.enableRotate=true;controls.enableZoom=true;controls.enablePan=true;controls.minPolarAngle=0;controls.maxPolarAngle=Math.PI;controls.minDistance=.15;controls.maxDistance=100;controls.target.set(0,1,0);
let model=null,timer,humanSession=null,humanSection='body',environmentRoot=null;const toast=document.querySelector('#toast');
const toolPanel=document.querySelector('#toolPanel');
const rigTools=new RigAnimationController(THREE,toolPanel,scene,say,pose=>projectStore.setRigPose(pose),()=>document.querySelector('#animationInput')?.click(),frames=>{projectStore.setManualAnimationSequence(frames);if(document.querySelector('.module.active')?.dataset.title==='Animación')renderAnimationLogicStudio();});
rigTools.setViewport(renderer.domElement,camera);
const playController=new ThirdPersonController(THREE,camera,controls,rigTools,say,()=>worldObjectsRoot.children,runAnimationRules);
applyControlSettings();
const gamePlayOverlay=document.querySelector('#gamePlayOverlay');
const gameJoystick=document.querySelector('#gameJoystick'),gameJoystickThumb=document.querySelector('#gameJoystickThumb'),gameHudEdit=document.querySelector('#gameHudEdit');
let hudEditMode=false,joystickPointer=null;
const HUD_LAYOUT_KEY='sword-studio.game-hud-layout.v1';
function loadHudLayout(){try{return JSON.parse(localStorage.getItem(HUD_LAYOUT_KEY)||'{}')||{};}catch{return {};}}
function saveHudLayout(){const layout={};for(const node of gamePlayOverlay?.querySelectorAll('[data-hud-id]')||[]){layout[node.dataset.hudId]={left:node.style.left,top:node.style.top,right:node.style.right,bottom:node.style.bottom};}try{localStorage.setItem(HUD_LAYOUT_KEY,JSON.stringify(layout));}catch{}}
function applyHudLayout(){const layout=loadHudLayout();for(const node of gamePlayOverlay?.querySelectorAll('[data-hud-id]')||[]){const p=layout[node.dataset.hudId];if(p)Object.assign(node.style,p);}}
gamePlayOverlay?.querySelectorAll('.game-joystick,.game-action-buttons,.game-hud-edit').forEach(node=>{node.dataset.hudId=node.id||'game-actions';node.addEventListener('pointerdown',event=>{if(!hudEditMode||node===gameHudEdit)return;event.preventDefault();event.stopPropagation();const rect=node.getBoundingClientRect(),parent=gamePlayOverlay.getBoundingClientRect(),sx=event.clientX-rect.left,sy=event.clientY-rect.top;node.setPointerCapture?.(event.pointerId);const move=e=>{node.style.left=Math.max(0,Math.min(parent.width-rect.width,e.clientX-parent.left-sx))+'px';node.style.top=Math.max(0,Math.min(parent.height-rect.height,e.clientY-parent.top-sy))+'px';node.style.right='auto';node.style.bottom='auto';};const end=()=>{node.removeEventListener('pointermove',move);node.removeEventListener('pointerup',end);node.removeEventListener('pointercancel',end);saveHudLayout();};node.addEventListener('pointermove',move);node.addEventListener('pointerup',end);node.addEventListener('pointercancel',end);});});
applyHudLayout();
gameHudEdit?.addEventListener('click',()=>{hudEditMode=!hudEditMode;gamePlayOverlay.classList.toggle('hud-edit-mode',hudEditMode);gameHudEdit.textContent=hudEditMode?'✓ GUARDAR':'↔ HUD';gameHudEdit.setAttribute('aria-pressed',String(hudEditMode));if(!hudEditMode)saveHudLayout();});
function updateJoystick(event){const rect=gameJoystick.getBoundingClientRect(),cx=rect.left+rect.width/2,cy=rect.top+rect.height/2,dx=event.clientX-cx,dy=event.clientY-cy,limit=rect.width*.31,len=Math.hypot(dx,dy),scale=len>limit?limit/len:1,x=dx*scale,y=dy*scale;gameJoystickThumb.style.transform='translate('+x+'px,'+y+'px)';playController.setAnalogInput(x/limit,-y/limit);}
function resetJoystick(){joystickPointer=null;if(gameJoystickThumb)gameJoystickThumb.style.transform='translate(0,0)';playController.setAnalogInput(0,0);}
gameJoystick?.addEventListener('pointerdown',event=>{if(hudEditMode)return;event.preventDefault();joystickPointer=event.pointerId;gameJoystick.setPointerCapture?.(event.pointerId);updateJoystick(event);});
gameJoystick?.addEventListener('pointermove',event=>{if(event.pointerId===joystickPointer)updateJoystick(event);});
gameJoystick?.addEventListener('pointerup',event=>{if(event.pointerId===joystickPointer)resetJoystick();});gameJoystick?.addEventListener('pointercancel',resetJoystick);
gamePlayOverlay?.querySelectorAll('[data-move]').forEach(button=>{const action=button.dataset.move;const release=()=>playController.setInput(action,false);button.addEventListener('pointerdown',event=>{if(hudEditMode)return;event.preventDefault();button.setPointerCapture?.(event.pointerId);playController.setInput(action,true);});button.addEventListener('pointerup',release);button.addEventListener('pointercancel',release);button.addEventListener('lostpointercapture',release);});
gamePlayOverlay?.querySelector('[data-action="run-toggle"]')?.addEventListener('click',()=>{if(hudEditMode)return;const active=playController.toggleRunMode(),button=gamePlayOverlay.querySelector('[data-action="run-toggle"]');button.textContent=active?'CORRER':'ANDAR';button.setAttribute('aria-pressed',String(active));});
gamePlayOverlay?.querySelectorAll('button').forEach(button=>button.addEventListener('contextmenu',event=>event.preventDefault()));
const MODEL_DB='sword-studio-assets';
function openModelDatabase(){
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open(MODEL_DB,2);
    request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains('models'))request.result.createObjectStore('models');if(!request.result.objectStoreNames.contains('wardrobe-assets'))request.result.createObjectStore('wardrobe-assets');};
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
    const parsed=new BVHLoader().parse(await blob.text());
    return parsed?.clip?[parsed.clip]:[];
  }
  throw new Error('Formatos admitidos: FBX, GLB y BVH.');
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
function resize(){const rect=host.getBoundingClientRect(),w=Math.floor(rect.width),h=Math.floor(rect.height);if(!w||!h){requestAnimationFrame(resize);return;}camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);renderer.domElement.style.width='100%';renderer.domElement.style.height='100%';}const viewportObserver=new ResizeObserver(()=>requestAnimationFrame(resize));viewportObserver.observe(host);window.addEventListener('resize',resize,{passive:true});requestAnimationFrame(resize);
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
function disposeModel(root){root.traverse(o=>{if(o.geometry)o.geometry.dispose();const mats=Array.isArray(o.material)?o.material:[o.material];for(const mat of mats){if(!mat||mat.userData?.swordShared)continue;for(const value of Object.values(mat)){if(value?.isTexture)value.dispose()}mat.dispose()}})}
function add(root,name,file,animations=[]){if(playController.active)playController.stop();if(model){scene.remove(model);disposeModel(model)}model=root;model.name=name;scene.add(model);const saved=projectStore.project.modelState?.assetName===name?projectStore.project.modelState:null;if(saved)applyModelState(saved);characterEditor.attach(model,projectStore.project.character?.morphs||{});rigTools.attach(model,animations,projectStore.project.character?.rigPose||{},projectStore.project.character?.manualAnimation||[]);fit(model);projectStore.setSceneAsset({name:file?.name||name,format:file?.name?.split('.').pop()?.toLowerCase()||'unknown',size:file?.size||0});renderImportedModelEditor();stats();say('Modelo cargado y listo para editar. Rig: '+rigTools.summary().bones+' huesos; clips: '+animations.length+'.');}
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
    rememberLocalResource({name:main.name,format:ext.toUpperCase(),size:main.size,category:animations.length?'animation':'character',categoryLabel:animations.length?'Personaje con animaciones':'Personaje'});
    if(humanSession)renderHumanEditor();
    try{await cacheOriginalModel(main)}catch(cacheError){console.warn('No se pudo guardar copia local del modelo.',cacheError)}
    document.querySelector('#characterDock').hidden=false;humanEditorSection.hidden=false;
  }catch(error){console.error(error);say(error.message||'No se pudo abrir el modelo.');}
  finally{for(const url of urls)URL.revokeObjectURL(url);}
}

const humanEditorHost=document.querySelector('#humanEditorControls');
const humanSectionSelect=document.querySelector('#humanSectionSelect');
const humanGenderSelect=document.querySelector('#humanGenderSelect');
const humanEditorSection=document.querySelector('.human-editor-section');
document.querySelector('#characterDock').append(humanEditorSection);
const sectionNames={body:'Cuerpo',face:'Rostro',skin:'Piel',eyes:'Ojos',brows:'Cejas',nose:'Nariz',mouth:'Boca',ears:'Orejas',hair:'Cabello',outfit:'Ropa',shoes:'Calzado',hat:'Sombreros',headwear:'Accesorios',facialHair:'Barba y bigote',tops:'Camisetas y tops',pants:'Pantalones',skirts:'Faldas',dresses:'Vestidos',glasses:'Gafas',gloves:'Guantes',hats:'Sombreros',underwearTop:'Ropa interior superior',underwearBottom:'Ropa interior inferior',stockings:'Medias y pantimedias',garters:'Ligas y ligueros',jewelry:'Joyas y piercings',nails:'Uñas',tattoos:'Tatuajes y marcas',makeup:'Maquillaje'};
function applyHumanControl(control,value){
  if(!humanSession)return;
  const next=control.apply(humanSession.getConfig(),value);
  humanSession.setConfig(next).then(config=>{
    projectStore.setHumanConfig(config);
    if(control.kind!=='slider')renderHumanEditor();
  }).catch(error=>{console.error(error);say('No se pudo aplicar ese ajuste.');});
}
const WARDROBE_OUTFITS_KEY='sword-studio.wardrobe-outfits.v1';
function readWardrobeOutfits(){try{const value=JSON.parse(localStorage.getItem(WARDROBE_OUTFITS_KEY)||'[]');return Array.isArray(value)?value:[];}catch{return [];}}
function saveWardrobeOutfits(items){try{localStorage.setItem(WARDROBE_OUTFITS_KEY,JSON.stringify(items.slice(0,80)));return true;}catch{return false;}}
function renderWardrobeOutfitTools(host){
  if(!humanSession)return;
  const config=humanSession.getConfig();
  const section=document.createElement('section');section.className='wardrobe-outfit-tools';
  const heading=document.createElement('div');heading.className='human-section-note';heading.textContent='CONJUNTOS · guarda combinaciones sin duplicar modelos 3D';section.append(heading);
  const row=document.createElement('div');row.className='wardrobe-outfit-save-row';
  const name=document.createElement('input');name.type='text';name.maxLength=48;name.placeholder='Nombre del conjunto';name.setAttribute('aria-label','Nombre del conjunto');
  const save=document.createElement('button');save.type='button';save.className='rig-button';save.textContent='Guardar conjunto';
  save.addEventListener('click',()=>{
    const label=name.value.trim()||('Conjunto '+(readWardrobeOutfits().length+1));
    const outfit={id:'outfit-'+Date.now().toString(36),name:label,gender:config.gender,clothes:[...config.clothes],createdAt:Date.now(),version:1};
    if(!saveWardrobeOutfits([outfit,...readWardrobeOutfits()])){say('No hay espacio disponible para guardar el conjunto.');return;}
    name.value='';renderWardrobeOutfitTools(host);say('Conjunto guardado en la biblioteca local.');
  });
  row.append(name,save);section.append(row);
  const outfits=readWardrobeOutfits();
  if(!outfits.length){const empty=document.createElement('p');empty.className='editor-note';empty.textContent='Todavía no hay conjuntos guardados.';section.append(empty);}
  for(const outfit of outfits){
    const item=document.createElement('div');item.className='wardrobe-outfit-item';
    const info=document.createElement('div');info.className='wardrobe-outfit-info';
    const title=document.createElement('strong');title.textContent=outfit.name;
    const detail=document.createElement('small');detail.textContent=(outfit.clothes?.length||0)+' piezas · '+(Number(outfit.gender)>=.5?'masculino':'femenino');
    info.append(title,detail);
    const actions=document.createElement('div');actions.className='wardrobe-outfit-actions';
    const apply=document.createElement('button');apply.type='button';apply.className='subtle-btn';apply.textContent='Aplicar';
    apply.addEventListener('click',async()=>{
      try{
        const current=humanSession.getConfig();
        const compatible=humanSession.getWardrobe().filter(part=>part.fit==='unisex'||part.fit===(Number(current.gender)>=.5?'male':'female'));
        const ids=new Set(compatible.map(part=>part.id));
        const clothes=normalizeWardrobeSelection((outfit.clothes||[]).filter(id=>!ids.size||ids.has(id)),compatible);
        const next=await humanSession.setConfig({...current,clothes});
        projectStore.setHumanConfig(next);renderHumanEditor();say('Conjunto aplicado al personaje.');
      }catch(error){console.error(error);say('No se pudo aplicar el conjunto.');}
    });
    const remove=document.createElement('button');remove.type='button';remove.className='subtle-btn';remove.textContent='Eliminar';
    remove.addEventListener('click',()=>{saveWardrobeOutfits(readWardrobeOutfits().filter(entry=>entry.id!==outfit.id));renderWardrobeOutfitTools(host);say('Conjunto eliminado. Los recursos originales siguen en la biblioteca.');});
    actions.append(apply,remove);item.append(info,actions);section.append(item);
  }
  host.append(section);
}
const WARDROBE_IMPORT_INDEX='sword-studio.wardrobe-imports.v1';
function readWardrobeImportIndex(){try{const value=JSON.parse(localStorage.getItem(WARDROBE_IMPORT_INDEX)||'[]');return Array.isArray(value)?value:[];}catch{return [];}}
function writeWardrobeImportIndex(items){try{localStorage.setItem(WARDROBE_IMPORT_INDEX,JSON.stringify(items.slice(0,120)));return true;}catch{return false;}}
async function storeWardrobeImport(metadata,files){
  const db=await openModelDatabase();
  const storedFiles=[...files].map(file=>({name:file.name,blob:file,type:file.type||''}));
  await new Promise((resolve,reject)=>{const tx=db.transaction('wardrobe-assets','readwrite');tx.objectStore('wardrobe-assets').put({metadata,files:storedFiles},metadata.id);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});
  db.close();
  const index=readWardrobeImportIndex().filter(item=>item.id!==metadata.id);
  index.unshift(metadata);writeWardrobeImportIndex(index);
  rememberLocalResource({id:metadata.id,name:metadata.name,format:metadata.format,size:metadata.fileSize,category:'clothing',categoryLabel:'Prenda importada',detail:'Recurso preparado; compatibilidad de rig pendiente.'});
}
async function readWardrobeImportRecord(id){
  const db=await openModelDatabase();
  const record=await new Promise((resolve,reject)=>{const request=db.transaction('wardrobe-assets','readonly').objectStore('wardrobe-assets').get(id);request.onsuccess=()=>resolve(request.result||null);request.onerror=()=>reject(request.error);});
  db.close();return record;
}
async function loadWardrobeImportModel(id){
  const record=await readWardrobeImportRecord(id);
  if(!record?.files?.length)throw new Error('No se encontraron los archivos originales de esta prenda.');
  const files=record.files.map(item=>new File([item.blob],item.name,{type:item.type||''}));
  const main=files.find(file=>/\\.(glb|fbx|obj)$/i.test(file.name));
  if(!main)throw new Error('El archivo principal ya no está disponible.');
  const extension=main.name.split('.').pop().toLowerCase();
  if(extension==='glb')return (await new GLTFLoader().parseAsync(await main.arrayBuffer(),'')).scene;
  if(extension==='fbx')return await parseFbxFile(main,files);
  const materialFile=files.find(file=>/\\.mtl$/i.test(file.name));
  if(!materialFile)return new OBJLoader().parse(await main.text());
  const urls=[],byName=new Map();
  for(const file of files){if(file===main||file===materialFile)continue;const url=URL.createObjectURL(file);urls.push(url);byName.set(decodeURIComponent(file.name.split(/[\\\\/]/).pop()).toLowerCase(),url);}
  const manager=new THREE.LoadingManager();
  manager.setURLModifier(url=>byName.get(decodeURIComponent(String(url).split(/[\\\\/]/).pop()).toLowerCase())||url);
  try{const creator=new MTLLoader(manager).parse(await materialFile.text(),'');creator.preload();const root=new OBJLoader(manager).setMaterials(creator).parse(await main.text());if(manager.itemsTotal>0)await new Promise(resolve=>{manager.onLoad=resolve;manager.onError=resolve;});return root;}
  finally{urls.forEach(URL.revokeObjectURL);}
}
async function deleteWardrobeImport(id){
  const db=await openModelDatabase();
  await new Promise((resolve,reject)=>{const tx=db.transaction('wardrobe-assets','readwrite');tx.objectStore('wardrobe-assets').delete(id);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});
  db.close();writeWardrobeImportIndex(readWardrobeImportIndex().filter(item=>item.id!==id));
  try{const resources=readLocalResourceIndex().filter(item=>item.id!==id);localStorage.setItem('sword-studio.resource-index',JSON.stringify(resources));}catch{}
}
function inspectWardrobeRoot(root){
  root.updateMatrixWorld(true);
  const bounds=new THREE.Box3().setFromObject(root),size=bounds.getSize(new THREE.Vector3());
  let meshes=0,triangles=0,skinnedMeshes=0,bones=0,materials=new Set(),textures=new Set();
  root.traverse(object=>{
    if(object.isBone)bones++;
    if(!object.isMesh)return;
    meshes++;
    if(object.isSkinnedMesh&&object.skeleton){skinnedMeshes++;bones=Math.max(bones,object.skeleton.bones.length);}
    const geometry=object.geometry;
    if(geometry){const index=geometry.index;const position=geometry.attributes?.position;triangles+=index?Math.floor(index.count/3):Math.floor((position?.count||0)/3);}
    for(const material of (Array.isArray(object.material)?object.material:[object.material])){
      if(!material)continue;materials.add(material);
      for(const key of ['map','normalMap','roughnessMap','metalnessMap','aoMap','emissiveMap','alphaMap'])if(material[key]?.isTexture)textures.add(material[key]);
    }
  });
  const maxDimension=Math.max(size.x,size.y,size.z);
  const scaleStatus=maxDimension<0.001?'Dimensiones casi nulas':maxDimension>100?'Escala posiblemente incorrecta':'Dimensiones detectadas';
  const rigStatus=skinnedMeshes?'Malla con skinning · requiere validar nombres y jerarquía del rig':'Sin skinning · requiere adaptación al esqueleto del personaje';
  return {meshes,triangles,skinnedMeshes,bones,materials:materials.size,textures:textures.size,size:[size.x,size.y,size.z].map(value=>Number(value.toFixed(4))),scaleStatus,rigStatus};
}
async function importWardrobeFiles(selection,assetCategory='accessory'){
  const files=[...selection],main=files.find(file=>/\.(glb|fbx|obj)$/i.test(file.name));
  if(!main)throw new Error('Selecciona un modelo GLB, FBX u OBJ. Puedes incluir sus texturas en la misma selección.');
  const extension=main.name.split('.').pop().toLowerCase();
  let root;
  if(extension==='glb')root=(await new GLTFLoader().parseAsync(await main.arrayBuffer(),'')).scene;
  else if(extension==='fbx')root=await parseFbxFile(main,files);
  else {
    const materialFile=files.find(file=>/\.mtl$/i.test(file.name));
    if(!materialFile)root=new OBJLoader().parse(await main.text());
    else{
      const urls=[],byName=new Map();
      for(const file of files){if(file===main||file===materialFile)continue;const url=URL.createObjectURL(file);urls.push(url);byName.set(decodeURIComponent(file.name.split(/[\\/]/).pop()).toLowerCase(),url);}
      const manager=new THREE.LoadingManager();
      manager.setURLModifier(url=>byName.get(decodeURIComponent(String(url).split(/[\\/]/).pop()).toLowerCase())||url);
      try{
        const creator=new MTLLoader(manager).parse(await materialFile.text(),'');
        creator.preload();
        root=new OBJLoader(manager).setMaterials(creator).parse(await main.text());
        if(manager.itemsTotal>0)await new Promise(resolve=>{manager.onLoad=resolve;manager.onError=()=>{};});
      }finally{urls.forEach(URL.revokeObjectURL);}
    }
  }
  try{
    const report=inspectWardrobeRoot(root);
    const id='wardrobe-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7);
    const metadata={
      id,name:main.name.replace(/\.[^.]+$/,''),fileName:main.name,format:extension.toUpperCase(),
      fileSize:files.reduce((sum,file)=>sum+(file.size||0),0),fileCount:files.length,assetCategory,
      importedAt:Date.now(),...report,
      compatibility:report.skinnedMeshes?'Rig detectado; retarget y compatibilidad por verificar':'Sin rig; necesita transferencia de pesos o adaptación manual',
      status:report.scaleStatus==='Dimensiones detectadas'?'Preparado para revisión':'Revisión de escala necesaria'
    };
    await storeWardrobeImport(metadata,files);
    return metadata;
  }finally{disposeModel(root);}
}
function renderWardrobeImportTools(host){
  const section=document.createElement('section');section.className='wardrobe-import-tools';
  const head=document.createElement('div');head.className='wardrobe-import-head';
  const title=document.createElement('strong');title.textContent='BIBLIOTECA · PREPARACIÓN DE PRENDAS';
  const count=document.createElement('span');count.className='wardrobe-import-count';count.textContent=String(readWardrobeImportIndex().length);
  head.append(title,count);section.append(head);
  const description=document.createElement('p');description.className='editor-note';description.textContent='Importa modelos con sus texturas. Se revisan escala, mallas, materiales y rig antes de permitir su adaptación al personaje.';section.append(description);
  const categorySelect=document.createElement('select');categorySelect.className='human-select wardrobe-import-category';
  for(const [value,label] of [['top','Prenda superior'],['bottom','Pantalón o falda'],['dress','Vestido o conjunto'],['shoes','Calzado'],['accessory','Accesorio'],['other','Otro recurso']]){const option=document.createElement('option');option.value=value;option.textContent=label;categorySelect.append(option);}
  const input=document.createElement('input');input.type='file';input.accept='.glb,.fbx,.obj,.mtl,.png,.jpg,.jpeg,.webp,.tga';input.multiple=true;input.hidden=true;
  const button=document.createElement('button');button.type='button';button.className='rig-button wardrobe-import-button';button.textContent='＋ Importar prenda o accesorio';
  button.addEventListener('click',()=>input.click());
  const status=document.createElement('p');status.className='editor-note wardrobe-import-status';status.setAttribute('aria-live','polite');status.textContent='GLB y FBX conservan sus materiales; OBJ puede incluir MTL y texturas asociadas. Los archivos auxiliares se guardan con el recurso.';
  input.addEventListener('change',async()=>{
    if(!input.files?.length)return;
    button.disabled=true;button.textContent='Analizando recurso…';status.textContent='Leyendo geometría y materiales…';
    try{
      const metadata=await importWardrobeFiles(input.files,categorySelect.value);
      status.textContent=metadata.name+' · '+metadata.meshes+' mallas · '+metadata.triangles.toLocaleString('es-ES')+' triángulos. '+metadata.compatibility+'.';
      say('Recurso añadido a la biblioteca de preparación.');
      renderHumanEditor();
    }catch(error){console.error(error);status.textContent=error.message||'No se pudo importar el recurso.';say(error.message||'Error al importar la prenda.');}
    finally{button.disabled=false;button.textContent='＋ Importar prenda o accesorio';input.value='';}
  });
  section.append(categorySelect,button,input,status);
  const list=readWardrobeImportIndex();
  if(list.length){
    const listTitle=document.createElement('div');listTitle.className='wardrobe-import-list-title';listTitle.textContent='RECURSOS IMPORTADOS';section.append(listTitle);
    for(const item of list){
      const card=document.createElement('article');card.className='wardrobe-import-card';
      const name=document.createElement('strong');name.textContent=item.name+' · '+item.format;
      const meta=document.createElement('span');meta.textContent=item.meshes+' mallas · '+item.triangles.toLocaleString('es-ES')+' tris · '+item.materials+' materiales · '+item.textures+' texturas';
      const dimensions=document.createElement('span');dimensions.textContent='Dimensiones (unidades del modelo): '+item.size.map(value=>value).join(' × ');
      const category=document.createElement('span');category.textContent='Tipo: '+({top:'Prenda superior',bottom:'Pantalón o falda',dress:'Vestido o conjunto',shoes:'Calzado',accessory:'Accesorio',other:'Otro recurso'}[item.assetCategory]||'Accesorio');
      const rig=document.createElement('span');rig.textContent=item.rigStatus;
      const statusLine=document.createElement('span');statusLine.className='wardrobe-import-state';statusLine.textContent=item.status;
      if(humanSession){
        const attached=humanSession.hasImportedWardrobe?.(item.id)||false;
        const adapt=document.createElement('button');adapt.type='button';adapt.className='rig-button wardrobe-import-button';
        if(Number(item.skinnedMeshes)>0&&!attached){
          adapt.textContent='Rig por validar';adapt.disabled=true;
          adapt.title='Este modelo ya tiene esqueleto. Se requiere validar nombres, jerarquía y bind pose antes del retarget.';
        }else{
          adapt.textContent=attached?'Quitar del personaje':'Adaptar al personaje';
          adapt.addEventListener('click',async()=>{
            adapt.disabled=true;
            try{
              if(attached){humanSession.removeImportedWardrobe(item.id);say('Prenda retirada del personaje.');}
              else{
                adapt.textContent='Adaptando…';
                const root=await loadWardrobeImportModel(item.id);
                try{
                  const result=humanSession.attachImportedWardrobe(root,item);
                  say('Prenda vinculada al esqueleto: '+result.meshes+' mallas.');
                }finally{disposeModel(root);}
              }
              renderHumanEditor();
            }catch(error){console.error(error);say(error.message||'No se pudo adaptar la prenda.');}
            finally{adapt.disabled=false;}
          });
        }
        card.append(adapt);
      }
      const remove=document.createElement('button');remove.type='button';remove.className='subtle-btn';remove.textContent='Eliminar de biblioteca';
      remove.addEventListener('click',async()=>{remove.disabled=true;try{humanSession?.removeImportedWardrobe?.(item.id);await deleteWardrobeImport(item.id);renderHumanEditor();say('Recurso eliminado de la biblioteca.');}catch(error){console.error(error);remove.disabled=false;say('No se pudo eliminar el recurso.');}});
      card.append(name,category,meta,dimensions,rig,statusLine,remove);section.append(card);
    }
  }else{
    const empty=document.createElement('p');empty.className='editor-empty-note';empty.textContent='Todavía no hay prendas importadas.';section.append(empty);
  }
  host.append(section);
}
function renderWardrobeFitTools(host,category,items){
  if(!humanSession||!['shoes','hats','glasses','gloves','jewelry'].includes(category))return;
  const equipped=items.filter(item=>humanSession.getConfig().clothes.includes(item.id));
  if(!equipped.length)return;
  const section=document.createElement('section');section.className='wardrobe-fit-tools';
  const heading=document.createElement('div');heading.className='human-section-note';heading.textContent='AJUSTE FINO · anclaje al esqueleto';section.append(heading);
  const note=document.createElement('p');note.className='editor-note';note.textContent='Estos recursos siguen el rig del cuerpo. Ajusta pequeños desplazamientos para corregir el encaje sin modificar la malla original.';section.append(note);
  for(const item of equipped){
    const details=document.createElement('details');details.className='wardrobe-fit-item';
    const summary=document.createElement('summary');summary.textContent=(item.label||item.id)+' · anclaje '+(item.anchor||'corporal');details.append(summary);
    const current=humanSession.getWardrobeTransform(item.id)||{};
    const controls=[
      {label:'Desplazamiento X',key:'position',index:0,min:-.12,max:.12,step:.002,value:current.position?.[0]??0},
      {label:'Desplazamiento Y',key:'position',index:1,min:-.12,max:.12,step:.002,value:current.position?.[1]??0},
      {label:'Desplazamiento Z',key:'position',index:2,min:-.12,max:.12,step:.002,value:current.position?.[2]??0},
      {label:'Rotación Y',key:'rotation',index:1,min:-.8,max:.8,step:.01,value:current.rotation?.[1]??0},
      {label:'Escala',key:'scale',index:-1,min:.75,max:1.25,step:.01,value:current.scale?.[0]??1}
    ];
    for(const control of controls){
      const label=document.createElement('label');label.className='wardrobe-fit-control';
      const title=document.createElement('span');title.textContent=control.label;
      const output=document.createElement('output');output.textContent=Number(control.value).toFixed(2);
      const input=document.createElement('input');input.type='range';input.min=String(control.min);input.max=String(control.max);input.step=String(control.step);input.value=String(control.value);
      input.addEventListener('change',async()=>{
        const saved=humanSession.getWardrobeTransform(item.id)||{};
        const next={position:[...(saved.position||[0,0,0])],rotation:[...(saved.rotation||[0,0,0])],scale:[...(saved.scale||[1,1,1])]};
        if(control.key==='scale')next.scale=[Number(input.value),Number(input.value),Number(input.value)];
        else next[control.key][control.index]=Number(input.value);
        output.textContent=Number(input.value).toFixed(2);
        try{const config=await humanSession.setWardrobeTransform(item.id,next);projectStore.setHumanConfig(config);}
        catch(error){console.error(error);say('No se pudo ajustar el accesorio.');}
      });
      label.append(title,output,input);details.append(label);
    }
    const reset=document.createElement('button');reset.type='button';reset.className='subtle-btn';reset.textContent='Restablecer ajuste';
    reset.addEventListener('click',async()=>{try{const config=await humanSession.setWardrobeTransform(item.id,null);projectStore.setHumanConfig(config);renderHumanEditor();}catch(error){console.error(error);say('No se pudo restablecer el accesorio.');}});
    details.append(reset);section.append(details);
  }
  host.append(section);
}
function renderHumanEditor(){
  const activeTitle=document.querySelector('.module.active')?.dataset.title||'Personajes';
  const characterMode=['Personajes','Personalización','Vestuario'].includes(activeTitle);
  document.querySelector('#characterDock').hidden=!characterMode;
  humanEditorSection.hidden=(!humanSession&&activeTitle!=='Vestuario')||!characterMode;
  const isCharacterHome=activeTitle==='Personajes';
  document.querySelector('#createCharacterBtn').hidden=!isCharacterHome||!!humanSession;
  document.querySelector('.starter-label').hidden=!isCharacterHome||!!humanSession;
  document.querySelector('.inspector-empty').hidden=!!humanSession;
  if(!humanSession){
    humanEditorHost.replaceChildren();
    if(activeTitle==='Vestuario')renderWardrobeImportTools(humanEditorHost);
    const note=document.createElement('p');note.className='editor-empty-note';note.textContent='Crea una base humana para probar las prendas importadas y comprobar su adaptación.';humanEditorHost.append(note);
    humanGenderSelect.disabled=true;humanSectionSelect.disabled=true;return;
  }
  const editor=humanSession.getEditor(),config=humanSession.getConfig();
  humanGenderSelect.disabled=false;humanGenderSelect.value=config.gender>=.5?'male':'female';
  humanSectionSelect.disabled=false;
  const previous=humanSection;
  const sectionOptions=(activeTitle==='Vestuario'?[]:editor.sections).map(section=>{
    const option=document.createElement('option');option.value=section.id;option.textContent=sectionNames[section.id]||section.label;return option;
  });
  const facialHair=humanSession.getFacialHair();
  const bodyType=config.gender>=.5?'male':'female';
  const wardrobe=humanSession.getWardrobe().filter(item=>item.fit==='unisex'||item.fit===bodyType);
  if(facialHair.length&&activeTitle!=='Vestuario'){const option=document.createElement('option');option.value='facialHair';option.textContent=sectionNames.facialHair;sectionOptions.push(option);}
  if(activeTitle!=='Vestuario'){const option=document.createElement('option');option.value='tattoos';option.textContent=sectionNames.tattoos;sectionOptions.push(option);}
  if(activeTitle!=='Vestuario'){const option=document.createElement('option');option.value='makeup';option.textContent=sectionNames.makeup;sectionOptions.push(option);}
  const wardrobeCategories=[...new Set(wardrobe.map(item=>item.category))];
  for(const category of wardrobeCategories){const option=document.createElement('option');option.value='wardrobe:'+category;option.textContent=sectionNames[category]||wardrobe.find(item=>item.category===category)?.categoryLabel||category;sectionOptions.push(option);}
  humanSectionSelect.replaceChildren(...sectionOptions);
  humanSection=activeTitle==='Vestuario'?(previous.startsWith('wardrobe:')&&wardrobeCategories.includes(previous.slice(9))?previous:'wardrobe:'+(wardrobeCategories.includes('tops')?'tops':wardrobeCategories[0]||'tops')):editor.sections.some(section=>section.id===previous)?previous:(previous==='facialHair'&&facialHair.length?'facialHair':(['tattoos','makeup'].includes(previous)?previous:(previous.startsWith('wardrobe:')&&wardrobeCategories.includes(previous.slice(9))?previous:editor.sections[0]?.id||'body')));
  humanSectionSelect.value=humanSection;
  const section=editor.sections.find(item=>item.id===humanSection);
  humanEditorHost.replaceChildren();
  if(activeTitle==='Vestuario')renderWardrobeImportTools(humanEditorHost);
  const anatomyNote=document.createElement('p');anatomyNote.className='human-section-note';anatomyNote.textContent=humanSession.getAnatomyStatus?.()||'Anatomía específica pendiente de cargar.';anatomyNote.dataset.anatomyStatus='true';humanEditorHost.append(anatomyNote);
  if(activeTitle==='Vestuario')renderWardrobeOutfitTools(humanEditorHost);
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
        const multiSlot=wardrobeProfile(choice.id||{category},wardrobe).multi;
        let clothes;
        if(!choice.id) clothes=currentConfig.clothes.filter(id=>!wardrobe.some(item=>item.id===id&&item.category===category));
        else if(multiSlot) clothes=currentConfig.clothes.includes(choice.id)?currentConfig.clothes.filter(id=>id!==choice.id):[...currentConfig.clothes,choice.id];
        else clothes=currentConfig.clothes.filter(id=>!wardrobe.some(item=>item.id===id&&item.category===category)).concat(choice.id);
        clothes=normalizeWardrobeSelection(clothes,wardrobe);
        const nextConfig={...currentConfig,clothes};
        humanSession.setConfig(nextConfig).then(config=>{projectStore.setHumanConfig(config);renderHumanEditor();}).catch(error=>{console.error(error);say('No se pudo aplicar esa prenda.');});
      });
      grid.append(button);
    }
    humanEditorHost.append(grid);
    renderWardrobeFitTools(humanEditorHost,category,items);
    if(items.length && !['shoes','hats','glasses','gloves','headwear','facialHair','nails','jewelry'].includes(category)){
      const smartTitle=document.createElement('p');smartTitle.className='human-section-note';smartTitle.textContent='SMARTFIT · ajuste de toda la ropa equipada';humanEditorHost.append(smartTitle);
      const smartButton=document.createElement('button');smartButton.type='button';smartButton.className='rig-button';smartButton.textContent='Ajustar ropa al cuerpo';smartButton.addEventListener('click',()=>{
        smartButton.disabled=true;smartButton.textContent='Corrigiendo huecos y penetraciones…';
        try{
          const result=humanSession.smartFit();
          const report=document.createElement('p');report.className='editor-note';
          report.textContent=result.message+(result.garmentCount?(' Prendas procesadas: '+result.garmentCount+'. Vértices corregidos: '+result.movedVertices+'.'): '');
          const old=humanEditorHost.querySelector('[data-smartfit-report]');old?.remove();report.dataset.smartfitReport='true';humanEditorHost.insertBefore(report,smartButton.nextSibling);
          say(result.status==='completed'?'SmartFit redujo huecos y corrigió penetraciones.':result.message);
        }catch(error){console.error(error);say('SmartFit no pudo analizar estas prendas.');}
        finally{smartButton.disabled=false;smartButton.textContent='Ajustar ropa al cuerpo';}
      });humanEditorHost.append(smartButton);
      const smartNote=document.createElement('p');smartNote.className='editor-note';smartNote.textContent='Reduce separaciones entre piel y prenda y corrige penetraciones. El encaje y las mallas caladas se ajustan suavemente sin rellenar sus huecos intencionales. No simula presión física ni reconstruye agujeros reales de la malla.';humanEditorHost.append(smartNote);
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
    const saveMakeup=patch=>{const current=humanSession.getConfig();humanSession.setConfig({...current,makeup:{...(current.makeup||makeup),...patch}}).then(next=>projectStore.setHumanConfig(next)).catch(error=>{console.error(error);say('No se pudo guardar el maquillaje.');});};
    const fields=[['lipstick','Labial'],['eyeshadow','Sombra de ojos'],['eyeliner','Delineador'],['blush','Rubor'],['lashes','Pestañas']];
    for(const [key,labelText] of fields){const row=document.createElement('div');row.className='human-control';const head=document.createElement('div');head.className='human-control-head';const label=document.createElement('span');label.textContent=labelText;head.append(label);const color=document.createElement('input');color.type='color';color.value=makeup[key]||'#805060';color.setAttribute('aria-label',labelText+' color');color.addEventListener('change',()=>saveMakeup({[key]:color.value}));row.append(head,color);humanEditorHost.append(row);}
    const intensity=document.createElement('div');intensity.className='human-control';const head=document.createElement('div');head.className='human-control-head';const label=document.createElement('span');label.textContent='Intensidad general';const output=document.createElement('output');output.textContent=Math.round((makeup.intensity??.72)*100)+'%';head.append(label,output);const range=document.createElement('input');range.type='range';range.className='human-range';range.min='0';range.max='1';range.step='.01';range.value=String(makeup.intensity??.72);range.addEventListener('input',()=>output.textContent=Math.round(Number(range.value)*100)+'%');range.addEventListener('change',()=>saveMakeup({intensity:Number(range.value)}));intensity.append(head,range);humanEditorHost.append(intensity);
    const note=document.createElement('p');note.className='editor-note';const targetCount=humanSession.getMakeupTargetCount();note.textContent=targetCount?'Superficies faciales identificadas: '+targetCount+'. La capa de color se limita a labios, párpados, delineado y mejillas sobre la propia malla facial.':'Este modelo aún no expone mallas/materiales faciales separados para maquillaje. Los ajustes se guardan, pero no se pintará la cara completa ni se fingirá una aplicación visible.';humanEditorHost.append(note);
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
    const fileInput=document.createElement('input');fileInput.type='file';fileInput.accept='image/png,image/webp';fileInput.className='morph-filter';humanEditorHost.append(fileInput);fileInput.addEventListener('change',()=>{addButton.disabled=!fileInput.files?.length;addButton.textContent=fileInput.files?.length?'Aplicar tatuaje PNG transparente':'Selecciona una imagen PNG/WebP';});
    const scaleLabel=document.createElement('label');scaleLabel.className='human-field-label';scaleLabel.textContent='Tamaño';humanEditorHost.append(scaleLabel);
    const scaleInput=document.createElement('input');scaleInput.type='range';scaleInput.className='human-range';scaleInput.min='.03';scaleInput.max='.22';scaleInput.step='.005';scaleInput.value='.12';humanEditorHost.append(scaleInput);
    const rotateLabel=document.createElement('label');rotateLabel.className='human-field-label';rotateLabel.textContent='Rotación';humanEditorHost.append(rotateLabel);
    const rotateInput=document.createElement('input');rotateInput.type='range';rotateInput.className='human-range';rotateInput.min='-3.14';rotateInput.max='3.14';rotateInput.step='.05';rotateInput.value='0';humanEditorHost.append(rotateInput);
    const addButton=document.createElement('button');addButton.type='button';addButton.className='rig-button';addButton.textContent='Aplicar tatuaje PNG transparente';humanEditorHost.append(addButton);
    addButton.disabled=true;
    addButton.textContent='Selecciona una imagen PNG/WebP';
    addButton.addEventListener('click',async()=>{
      try{
        const file=fileInput.files?.[0];
        if(!file) throw new Error('Selecciona un PNG/WebP antes de aplicar el tatuaje.');
        if(file.size>8*1024*1024) throw new Error('El tatuaje supera el límite de 8 MB.');
        const prepared=await prepareTattooImage(file);
        const imageRef='tattoo-'+Date.now();await cacheTattooAsset(prepared.blob,imageRef);
        await humanSession.addTattoo({zone:zoneSelect.value,design:null,image:prepared.image,imageRef,scale:Number(scaleInput.value),rotation:Number(rotateInput.value)});
        projectStore.setHumanConfig(humanSession.getConfig());renderHumanEditor();say(prepared.removedPercent>0?'Fondo retirado automáticamente y tatuaje aplicado.':'Transparencia conservada y tatuaje aplicado.');
      }catch(error){console.error(error);say('No se pudo proyectar el tatuaje en esa zona.');}
    });
    const currentTattoos=humanSession.getTattoos();
    const list=document.createElement('div');list.className='human-choice-grid';
    for(const tattoo of currentTattoos){
      const card=document.createElement('div');card.className='human-choice';
      const caption=document.createElement('span');caption.textContent=(TATTOO_ZONES.find(z=>z.id===tattoo.zone)?.label||tattoo.zone)+' · '+'Imagen importada';card.append(caption);
      const protect=document.createElement('button');protect.type='button';protect.className='rig-button';protect.textContent=tattoo.locked?'Desproteger':'Proteger';protect.setAttribute('aria-pressed',tattoo.locked?'true':'false');protect.addEventListener('click',async()=>{await humanSession.setTattooLocked(tattoo.id,!tattoo.locked);projectStore.setHumanConfig(humanSession.getConfig());renderHumanEditor();});card.append(protect);
      const remove=document.createElement('button');remove.type='button';remove.className='rig-button';remove.textContent=tattoo.locked?'Protegido':'Quitar';remove.disabled=!!tattoo.locked;remove.title=tattoo.locked?'Desprotege este tatuaje para poder quitarlo.':'Quitar tatuaje';remove.addEventListener('click',async()=>{await humanSession.removeTattoo(tattoo.id);projectStore.setHumanConfig(humanSession.getConfig());renderHumanEditor();});card.append(remove);list.append(card);
    }
    humanEditorHost.append(list);
    return;
  }
  if(!section)return;
  const intro=document.createElement('p');intro.className='human-section-note';intro.textContent=sectionNames[section.id]||section.label;humanEditorHost.append(intro);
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
humanGenderSelect.addEventListener('change',async()=>{
  if(!humanSession)return;
  humanGenderSelect.disabled=true;
  try{
    await humanSession.setGender(humanGenderSelect.value);
    projectStore.setHumanConfig(humanSession.getConfig());
    if(model)fit(model);
    renderHumanEditor();say('Tipo de cuerpo actualizado.');
  }catch(error){console.error(error);say(error.message||'No se pudo cambiar el tipo de cuerpo.');}
  finally{humanGenderSelect.disabled=false;}
});

document.querySelector('#importBtn').onclick=()=>document.querySelector('#fileInput').click();
document.querySelector('#createCharacterBtn').onclick=async()=>{const button=document.querySelector('#createCharacterBtn');const hint=document.querySelector('#viewportHint');button.disabled=true;button.classList.add('loading');hint.hidden=false;hint.querySelector('span').textContent='◌';hint.querySelector('strong').textContent='Construyendo personaje';hint.querySelector('small').textContent='Conectando con el motor 3D y preparando la figura…';say('Preparando cuerpo, morphs y apariencia 3D…');try{const saved=await hydrateHumanConfig(projectStore.project.character?.humanConfig||null);const gender=saved?.gender>=.5?'male':'female';const session=await loadHumanBase({gender,config:saved});humanSession=null;add(session.root,'SWORD SEXI STUDIO · Personaje 3D',{name:'HumanForge CC0'});humanSession=session;projectStore.setHumanConfig(session.getConfig());projectStore.setSceneAsset({name:'HumanForge · Personaje 3D',format:'GLB runtime',size:0,source:'HumanForge / MakeHuman / MPFB2',license:'CC0-1.0',triangles:session.manifest.body?.triangles||0});renderHumanEditor();document.querySelector('#characterDock').hidden=false;humanEditorSection.hidden=false;document.querySelector('#assetPanel').classList.add('mobile-open');say('Personaje listo.');}catch(error){console.error('SWORD SEXI STUDIO model load:',error);hint.hidden=false;hint.querySelector('span').textContent='!';hint.querySelector('strong').textContent='No se pudo cargar el personaje';hint.querySelector('small').textContent=error.message||'Comprueba la conexión y vuelve a intentarlo.';say(error.message||'No se pudo cargar el personaje.');}finally{button.disabled=false;button.classList.remove('loading');}};
document.querySelector('#saveProjectBtn').textContent='Guardar';document.querySelector('#saveProjectBtn').onclick=()=>{try{if(!projectStore.saveLocal())throw new Error('No se pudo guardar en este dispositivo.');const data=JSON.stringify(projectStore.snapshot(),null,2);const blob=new Blob([data],{type:'application/json'});const url=URL.createObjectURL(blob);const link=document.createElement('a');link.href=url;link.download=(projectStore.project.name||'sword-studio-proyecto').replace(/[^a-z0-9_-]+/gi,'-')+'.swordproject';link.click();setTimeout(()=>URL.revokeObjectURL(url),1500);say('Proyecto guardado y archivo exportado.');}catch(error){console.error(error);say(error.message||'No se pudo guardar el proyecto.');}};
document.querySelector('#openProjectBtn').onclick=()=>document.querySelector('#projectInput').click();
document.querySelector('#projectInput').addEventListener('change',async event=>{const file=event.target.files?.[0];if(!file)return;try{const data=JSON.parse(await file.text());if(data?.schema!=='sword-studio-project'||data.schemaVersion!==1)throw new Error('El archivo no es un proyecto válido de Sword Studio.');localStorage.setItem('sword-studio.project.v1',JSON.stringify(data));sessionStorage.setItem(OPEN_PROJECT_FLAG,'1');location.reload();}catch(error){console.error(error);say(error.message||'No se pudo abrir el proyecto.');event.target.value='';}});
window.addEventListener('pagehide',()=>{saveWorkspaceState();projectStore.saveLocal();});
document.querySelector('#fileInput').onchange=e=>{if(e.target.files.length)importFiles(e.target.files);e.target.value=''};
document.querySelector('#exportBtn').onclick=()=>{if(!model){say('No hay ningún modelo para exportar.');return}if(humanSession)model.userData.swordStudio={version:1,humanConfig:projectStore.project.character?.humanConfig||humanSession.getConfig()};new GLTFExporter().parse(model,result=>{const blob=new Blob([result],{type:'model/gltf-binary'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='sword-studio-model.glb';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);say(humanSession?'GLB exportado con datos de edición de cuerpo y vestuario.':'Exportación GLB iniciada.')},e=>{console.error(e);say('Error al exportar.')},{binary:true})};
document.querySelector('#gridToggle').onclick=e=>{grid.visible=!grid.visible;axes.visible=grid.visible;e.currentTarget.classList.toggle('active',grid.visible)};
document.querySelector('#homeView').onclick=()=>{camera.up.set(0,1,0);camera.position.set(4.2,2.7,5.2);controls.target.set(0,1,0);controls.update()};
document.querySelector('#fullscreenBtn').onclick=()=>{if(!document.fullscreenElement)host.requestFullscreen?.();else document.exitFullscreen?.()};
document.querySelector('#autoRotateBtn').onclick=e=>{controls.autoRotate=!controls.autoRotate;e.currentTarget.classList.toggle('active',controls.autoRotate);e.currentTarget.setAttribute('aria-pressed',String(controls.autoRotate));};
document.querySelector('#collapsePanel').onclick=()=>{const panel=document.querySelector('#assetPanel');if(window.matchMedia('(orientation:landscape) and (max-width:760px)').matches){panel.classList.remove('mobile-open');document.querySelector('#panelToggleBtn')?.setAttribute('aria-expanded','false');}else{panel.classList.toggle('collapsed');document.querySelector('#collapsePanel').setAttribute('aria-expanded',String(!panel.classList.contains('collapsed')));}requestAnimationFrame(resize);};document.querySelector('#collapseInspector').onclick=()=>{const panel=document.querySelector('#inspector');panel.classList.toggle('collapsed');document.querySelector('#collapseInspector').setAttribute('aria-expanded',String(!panel.classList.contains('collapsed')));requestAnimationFrame(resize);};
const leftPanel=document.querySelector('#assetPanel'),panelToggle=document.querySelector('#panelToggleBtn');const setLeftPanelOpen=open=>{leftPanel.classList.toggle('mobile-open',open);panelToggle?.setAttribute('aria-expanded',String(open));panelToggle?.setAttribute('title',open?'Cerrar panel lateral':'Abrir panel lateral');panelToggle?.setAttribute('aria-label',open?'Cerrar panel lateral':'Abrir panel lateral');};panelToggle?.addEventListener('click',()=>setLeftPanelOpen(!leftPanel.classList.contains('mobile-open')));document.querySelector('#menuToggle').onclick=()=>setLeftPanelOpen(!leftPanel.classList.contains('mobile-open'));
document.querySelector('#toggleInspectorMobile').onclick=()=>{const inspector=document.querySelector('#inspector');const open=inspector.classList.toggle('open');inspector.classList.toggle('mobile-open',open);document.querySelector('#toggleInspectorMobile').setAttribute('aria-expanded',String(open));};
const catalogHost=document.querySelector('#appearanceCatalog'),emptyLibrary=document.querySelector('#emptyLibrary'),assetSearch=document.querySelector('#assetSearch');
let catalogMode='all';
function showCatalog(mode){catalogMode=mode;catalogHost.hidden=false;emptyLibrary.hidden=true;renderAppearanceCatalog(catalogHost,assetSearch.value,mode);}
function hideCatalog(){catalogHost.hidden=true;emptyLibrary.hidden=false;}
function showToolPanel(mode){
  catalogHost.hidden=true;emptyLibrary.hidden=true;toolPanel.hidden=false;
  if(mode==='rig'||mode==='animation'){rigTools.render(mode);if(mode==='animation')renderAnimationLogicStudio();}
  else if(mode==='logic')renderLogicStudio();
  else if(mode==='hud')renderHudStudio();
  else if(mode==='scene-studio')renderSceneStudio();
  else if(mode==='third-person')renderThirdPersonStudio();
  else renderScenePanel();
}
function readLocalResourceIndex(){try{const value=JSON.parse(localStorage.getItem('sword-studio.resource-index')||'[]');return Array.isArray(value)?value:[];}catch{return [];}}
function rememberLocalResource(item){const list=readLocalResourceIndex();const key=(item.name||'').toLowerCase()+'|'+(item.category||'other');const next={...item,addedAt:Date.now()};if(item.category==='character'){next.isActive=true;for(const entry of list)if(entry.category==='character')entry.isActive=false;}const filtered=list.filter(entry=>(entry.name||'').toLowerCase()+'|'+(entry.category||'other')!==key);filtered.unshift(next);try{localStorage.setItem('sword-studio.resource-index',JSON.stringify(filtered.slice(0,300)));}catch{}}
async function showResourcePanel(){
  catalogHost.hidden=true;emptyLibrary.hidden=true;toolPanel.hidden=false;toolPanel.replaceChildren();
  const localItems=readLocalResourceIndex();
  const packs=[{url:'./assets/wardrobe/manifest.json',category:'wardrobe',label:'Ropa y accesorios'},{url:'./assets/hair/manifest.json',category:'hair',label:'Cabello'},{url:'./assets/facehair/manifest.json',category:'accessory',label:'Barbas y bigotes'}];
  const builtins=[];
  await Promise.all(packs.map(async pack=>{try{const response=await fetch(pack.url,{cache:'force-cache'});if(!response.ok)return;const manifest=await response.json();for(const item of manifest.proxies||[])builtins.push({name:item.name||item.label||item.id,format:'Recurso 3D integrado',category:pack.category,categoryLabel:pack.label,size:0,source:'Incluido en Sword Studio'});}catch(error){console.warn('No se pudo leer el manifiesto de recursos:',pack.url,error);}}));
  const currentAsset=projectStore.project.scene.asset;if(currentAsset?.name&&!localItems.some(item=>item.name===currentAsset.name))localItems.unshift({name:currentAsset.name,format:currentAsset.format||'GLB',size:currentAsset.size||0,category:'character',categoryLabel:'Personaje activo',isActive:true});
  const animationAssets=projectStore.project.character?.animationAssets||[];
  for(const asset of animationAssets){if(!localItems.some(item=>item.name===asset.name&&item.category==='animation'))localItems.push({id:asset.id,name:asset.name,format:String(asset.format||'').toUpperCase(),size:asset.size||0,category:'animation',categoryLabel:'Animación importada'});}
  renderResourceLibrary(toolPanel,[...builtins,...localItems],async item=>{
    if(item.category==='animation'){activateModule('Animación');return;}
    if(item.category==='character'&&item.isActive){if(model){const bounds=new THREE.Box3().setFromObject(model),center=bounds.getCenter(new THREE.Vector3());controls.target.copy(center);camera.position.copy(center).add(new THREE.Vector3(3.2,1.9,4.2));controls.update();say('Personaje centrado en el visor.');}return;}
    if(item.category!=='environment')return;
    const key=item.storageKey||item.name;const blob=await readCachedEnvironment(key);
    if(!blob){say('El archivo original de este escenario ya no está guardado en este dispositivo.');return;}
    try{const gltf=await new GLTFLoader().parseAsync(await blob.arrayBuffer(),'');if(environmentRoot){scene.remove(environmentRoot);disposeModel(environmentRoot);}environmentRoot=gltf.scene;environmentRoot.name='Fondo · '+item.name;scene.add(environmentRoot);projectStore.project.scene.environment={name:item.name,file:key,local:true,license:'Recurso guardado en este dispositivo'};projectStore.saveLocal();applySavedEnvironmentTransform(environmentRoot,projectStore.project.scene.environment);renderEnvironmentTransformControls();if(model)fit(model);say('Escenario recuperado desde la biblioteca.');}
    catch(error){console.error(error);say('No se pudo abrir ese escenario guardado.');}
  });
}
function getControlSettings(){let saved={orbit:0.85,zoom:1,move:1,run:1.55,follow:7};try{const parsed=JSON.parse(localStorage.getItem('sword-studio.control-settings')||'{}');saved={...saved,...parsed};}catch{}return saved;}
function applyControlSettings(){const s=getControlSettings();controls.rotateSpeed=s.orbit;controls.zoomSpeed=s.zoom;playController.speedMultiplier=s.move;playController.runMultiplier=s.run;playController.cameraFollow=s.follow;}
function renderControlStudio(){
  toolPanel.replaceChildren();const intro=document.createElement('p');intro.className='human-section-note';intro.textContent='CONTROLES · RESPUESTA DEL PERSONAJE Y CÁMARA';toolPanel.append(intro);
  const note=document.createElement('p');note.className='editor-empty-note';note.textContent='Estos ajustes se guardan en este dispositivo y afectan tanto a la navegación del visor como a la prueba en tercera persona.';toolPanel.append(note);
  const settings=getControlSettings();const panel=document.createElement('section');panel.className='control-studio-panel';const heading=document.createElement('strong');heading.textContent='Sensibilidad y movimiento';panel.append(heading);
  const fields=[{key:'orbit',label:'Sensibilidad de giro de cámara',min:.2,max:2,step:.05,unit:'×'},{key:'zoom',label:'Sensibilidad del zoom',min:.2,max:2,step:.05,unit:'×'},{key:'move',label:'Velocidad al caminar',min:.5,max:1.8,step:.05,unit:'×'},{key:'run',label:'Multiplicador de carrera',min:1,max:2.2,step:.05,unit:'×'},{key:'follow',label:'Respuesta de cámara en tercera persona',min:2,max:14,step:.5,unit:''}];
  const save=()=>{try{localStorage.setItem('sword-studio.control-settings',JSON.stringify(settings));}catch{}applyControlSettings();};
  for(const field of fields){const row=document.createElement('div');row.className='control-setting';const label=document.createElement('label');label.textContent=field.label;const output=document.createElement('output');const input=document.createElement('input');input.type='range';input.min=String(field.min);input.max=String(field.max);input.step=String(field.step);input.value=String(settings[field.key]);const update=()=>{settings[field.key]=Number(input.value);output.textContent=settings[field.key].toFixed(2)+field.unit;save();};input.addEventListener('input',update);update();row.append(label,output,input);panel.append(row);}
  const reset=document.createElement('button');reset.type='button';reset.className='rig-button';reset.textContent='Restablecer controles';reset.addEventListener('click',()=>{Object.assign(settings,{orbit:.85,zoom:1,move:1,run:1.55,follow:7});save();renderControlStudio();});panel.append(reset);toolPanel.append(panel);
  const pc=document.createElement('p');pc.className='editor-empty-note';pc.textContent='La asignación personalizada de teclas, zonas muertas del joystick y curvas avanzadas de aceleración quedan para la siguiente capa.';toolPanel.append(pc);
}
function applySavedEnvironmentTransform(root,record){
  const transform=record?.transform;
  if(!root||!transform)return;
  if(Array.isArray(transform.position)&&transform.position.length===3)root.position.fromArray(transform.position);
  if(Array.isArray(transform.rotation)&&transform.rotation.length===3)root.rotation.set(...transform.rotation);
  if(Array.isArray(transform.scale)&&transform.scale.length===3)root.scale.fromArray(transform.scale);
}
function renderEnvironmentTransformControls(){
  toolPanel.querySelector('.environment-transform-panel')?.remove();
  if(!environmentRoot)return;
  const section=document.createElement('section');section.className='world-transform-panel environment-transform-panel';
  const heading=document.createElement('p');heading.className='human-section-note';heading.textContent='AJUSTE DEL MUNDO · TRANSFORMACIÓN';section.append(heading);
  const fields=[
    {label:'Posición X',key:'position',axis:0,min:-20,max:20,step:.1,display:v=>v.toFixed(1)},
    {label:'Posición Y',key:'position',axis:1,min:-20,max:20,step:.1,display:v=>v.toFixed(1)},
    {label:'Posición Z',key:'position',axis:2,min:-20,max:20,step:.1,display:v=>v.toFixed(1)},
    {label:'Rotación Y',key:'rotation',axis:1,min:-180,max:180,step:1,display:v=>Math.round(v)+'°',degrees:true},
    {label:'Escala uniforme',key:'scale',axis:-1,min:.1,max:4,step:.05,display:v=>v.toFixed(2)}
  ];
  const save=()=>{
    const record=projectStore.project.scene.environment||{};
    record.transform={position:environmentRoot.position.toArray(),rotation:[environmentRoot.rotation.x,environmentRoot.rotation.y,environmentRoot.rotation.z],scale:environmentRoot.scale.toArray()};
    projectStore.project.scene.environment=record;projectStore.saveLocal();
  };
  for(const field of fields){
    const row=document.createElement('label');row.className='world-transform-row';
    const head=document.createElement('span');head.textContent=field.label;
    const output=document.createElement('output');
    const input=document.createElement('input');input.type='range';input.min=String(field.min);input.max=String(field.max);input.step=String(field.step);
    const current=field.key==='position'?environmentRoot.position.toArray():field.key==='rotation'?[environmentRoot.rotation.x,environmentRoot.rotation.y,environmentRoot.rotation.z]:environmentRoot.scale.toArray();
    const value=field.axis===-1?environmentRoot.scale.x:current[field.axis]*(field.degrees?180/Math.PI:1);
    input.value=String(Math.max(field.min,Math.min(field.max,value)));output.textContent=field.display(Number(input.value));
    input.addEventListener('input',()=>{
      const next=Number(input.value);output.textContent=field.display(next);
      if(field.key==='position')environmentRoot.position.setComponent(field.axis,next);
      else if(field.key==='rotation')environmentRoot.rotation.y=next*Math.PI/180;
      else environmentRoot.scale.setScalar(next);
      save();
    });
    row.append(head,input,output);section.append(row);
  }
  const reset=document.createElement('button');reset.type='button';reset.className='rig-button';reset.textContent='Restablecer transformación';
  reset.addEventListener('click',()=>{environmentRoot.position.set(0,0,0);environmentRoot.rotation.set(0,0,0);environmentRoot.scale.set(1,1,1);save();renderEnvironmentTransformControls();});
  section.append(reset);toolPanel.append(section);
}
const worldObjectsRoot=new THREE.Group();worldObjectsRoot.name='SWORD WORLD OBJECTS';scene.add(worldObjectsRoot);
let selectedWorldObject=null,worldSelectionHelper=null,restoringWorldObjects=false;
const worldRaycaster=new THREE.Raycaster(),worldPointer=new THREE.Vector2();
let worldPointerStart=null;
let worldObjectDragMode=false,worldObjectDragPointer=null,worldObjectDragPlane=new THREE.Plane(),worldObjectDragOffset=new THREE.Vector3();
renderer.domElement.addEventListener('pointerdown',event=>{
  if(!worldObjectDragMode||!selectedWorldObject||playController.active)return;
  const rect=renderer.domElement.getBoundingClientRect(),pointer=new THREE.Vector2(((event.clientX-rect.left)/rect.width)*2-1,-((event.clientY-rect.top)/rect.height)*2+1);
  worldRaycaster.setFromCamera(pointer,camera);worldObjectDragPlane.set(new THREE.Vector3(0,1,0),-selectedWorldObject.position.y);
  const hit=new THREE.Vector3();if(!worldRaycaster.ray.intersectPlane(worldObjectDragPlane,hit))return;
  event.preventDefault();event.stopImmediatePropagation();worldObjectDragPointer=event.pointerId;renderer.domElement.setPointerCapture?.(event.pointerId);controls.enabled=false;worldObjectDragOffset.copy(selectedWorldObject.position).sub(hit);
},true);
renderer.domElement.addEventListener('pointermove',event=>{
  if(event.pointerId!==worldObjectDragPointer||!selectedWorldObject)return;
  const rect=renderer.domElement.getBoundingClientRect(),pointer=new THREE.Vector2(((event.clientX-rect.left)/rect.width)*2-1,-((event.clientY-rect.top)/rect.height)*2+1);
  worldRaycaster.setFromCamera(pointer,camera);const hit=new THREE.Vector3();
  if(worldRaycaster.ray.intersectPlane(worldObjectDragPlane,hit)){selectedWorldObject.position.copy(hit.add(worldObjectDragOffset));worldSelectionHelper?.update();}
},true);
const finishWorldObjectDrag=event=>{if(event.pointerId!==worldObjectDragPointer)return;worldObjectDragPointer=null;controls.enabled=!playController.active;saveWorldObjects();};
renderer.domElement.addEventListener('pointerup',finishWorldObjectDrag,true);renderer.domElement.addEventListener('pointercancel',finishWorldObjectDrag,true);

let worldObjectDragMode=false,worldObjectDragPointer=null,worldObjectDragPlane=new THREE.Plane(),worldObjectDragOffset=new THREE.Vector3();
renderer.domElement.addEventListener('pointerdown',event=>{
  if(!worldObjectDragMode||!selectedWorldObject||playController.active)return;
  const rect=renderer.domElement.getBoundingClientRect(),pointer=new THREE.Vector2(((event.clientX-rect.left)/rect.width)*2-1,-((event.clientY-rect.top)/rect.height)*2+1);
  worldRaycaster.setFromCamera(pointer,camera);worldObjectDragPlane.set(new THREE.Vector3(0,1,0),-selectedWorldObject.position.y);
  const hit=new THREE.Vector3();if(!worldRaycaster.ray.intersectPlane(worldObjectDragPlane,hit))return;
  event.preventDefault();event.stopImmediatePropagation();worldObjectDragPointer=event.pointerId;renderer.domElement.setPointerCapture?.(event.pointerId);controls.enabled=false;worldObjectDragOffset.copy(selectedWorldObject.position).sub(hit);
},true);
renderer.domElement.addEventListener('pointermove',event=>{
  if(event.pointerId!==worldObjectDragPointer||!selectedWorldObject)return;
  const rect=renderer.domElement.getBoundingClientRect(),pointer=new THREE.Vector2(((event.clientX-rect.left)/rect.width)*2-1,-((event.clientY-rect.top)/rect.height)*2+1);
  worldRaycaster.setFromCamera(pointer,camera);const hit=new THREE.Vector3();
  if(worldRaycaster.ray.intersectPlane(worldObjectDragPlane,hit)){selectedWorldObject.position.copy(hit.add(worldObjectDragOffset));worldSelectionHelper?.update();}
},true);
const finishWorldObjectDrag=event=>{if(event.pointerId!==worldObjectDragPointer)return;worldObjectDragPointer=null;controls.enabled=!playController.active;saveWorldObjects();};
renderer.domElement.addEventListener('pointerup',finishWorldObjectDrag,true);renderer.domElement.addEventListener('pointercancel',finishWorldObjectDrag,true);

renderer.domElement.addEventListener('pointerdown',event=>{worldPointerStart={x:event.clientX,y:event.clientY};},{passive:true});
renderer.domElement.addEventListener('pointerup',event=>{
  if(!worldPointerStart)return;
  const moved=Math.hypot(event.clientX-worldPointerStart.x,event.clientY-worldPointerStart.y);worldPointerStart=null;
  if(moved>5||!worldObjectsRoot.children.length)return;
  const rect=renderer.domElement.getBoundingClientRect();
  worldPointer.x=((event.clientX-rect.left)/rect.width)*2-1;worldPointer.y=-((event.clientY-rect.top)/rect.height)*2+1;
  worldRaycaster.setFromCamera(worldPointer,camera);
  const hits=worldRaycaster.intersectObjects(worldObjectsRoot.children,true);
  if(hits.length){let root=hits[0].object;while(root.parent&&root.parent!==worldObjectsRoot)root=root.parent;selectWorldObject(root);}
  else selectWorldObject(null);
},{passive:true});
function saveWorldObjects(){
  projectStore.project.scene.worldObjects=worldObjectsRoot.children.map(object=>({id:object.userData.worldId,name:object.userData.worldName,type:object.userData.worldType,materialStyle:object.userData.materialStyle||null,animationInteractable:!!object.userData.animationInteractable,animationTarget:object.userData.animationTarget||null,doorOpen:!!object.userData.doorOpen,doorRotation:object.getObjectByName('DoorPivot')?.rotation.y??null,position:object.position.toArray(),rotation:[object.rotation.x,object.rotation.y,object.rotation.z],scale:object.scale.toArray()}));
  projectStore.saveLocal();
}
function selectWorldObject(object){
  selectedWorldObject=object;
  toolPanel.querySelector('.world-object-inspector')?.remove();
  if(worldSelectionHelper){scene.remove(worldSelectionHelper);worldSelectionHelper.geometry.dispose();worldSelectionHelper.material.dispose();worldSelectionHelper=null;}
  if(!object)return;
  worldSelectionHelper=new THREE.BoxHelper(object,0x7eb69a);worldSelectionHelper.material.depthTest=false;worldSelectionHelper.material.transparent=true;worldSelectionHelper.material.opacity=.95;worldSelectionHelper.renderOrder=10;scene.add(worldSelectionHelper);
  const section=document.createElement('section');section.className='world-transform-panel world-object-inspector';
  const title=document.createElement('p');title.className='human-section-note';title.textContent='OBJETO SELECCIONADO · '+(object.userData.worldName||'Elemento');section.append(title);
  if(['terrain','hill','slope','trail','road','sidewalk','plaza','building','house','tower','wall','platform'].includes(object.userData.worldType)){
    const materialRow=document.createElement('label');materialRow.className='world-transform-row';
    const materialLabel=document.createElement('span');materialLabel.textContent='Material de superficie';
    const materialSelect=document.createElement('select');materialSelect.className='human-select';
    const choices=[['asphalt','Asfalto'],['concrete','Hormigón'],['stone','Piedra'],['brick','Ladrillo'],['stucco','Estuco'],['metal','Metal'],['wood','Madera'],['grass','Vegetación']];
    for(const [value,label] of choices){const option=document.createElement('option');option.value=value;option.textContent=label;materialSelect.append(option);}
    const current=object.userData.materialStyle||({terrain:'grass',road:'asphalt',sidewalk:'concrete',plaza:'stone',building:'brick',wall:'concrete',platform:'stone'}[object.userData.worldType]||'concrete');
    materialSelect.value=current;
    materialSelect.addEventListener('change',()=>{applyWorldMaterialStyle(object,materialSelect.value);saveWorldObjects();});
    materialRow.append(materialLabel,materialSelect);section.append(materialRow);
  }
  const drag=document.createElement('button');drag.type='button';drag.className='rig-button';drag.textContent=worldObjectDragMode?'✓ Terminar colocación':'↔ Mover pieza directamente';drag.setAttribute('aria-pressed',String(worldObjectDragMode));drag.addEventListener('click',()=>{worldObjectDragMode=!worldObjectDragMode;drag.textContent=worldObjectDragMode?'✓ Terminar colocación':'↔ Mover pieza directamente';drag.setAttribute('aria-pressed',String(worldObjectDragMode));renderer.domElement.style.cursor=worldObjectDragMode?'move':'';say(worldObjectDragMode?'Arrastra la pieza por el suelo para colocarla.':'Colocación directa terminada.');});section.append(drag);
  const drag=document.createElement('button');drag.type='button';drag.className='rig-button';drag.textContent=worldObjectDragMode?'✓ Terminar colocación':'↔ Mover pieza directamente';drag.setAttribute('aria-pressed',String(worldObjectDragMode));drag.addEventListener('click',()=>{worldObjectDragMode=!worldObjectDragMode;drag.textContent=worldObjectDragMode?'✓ Terminar colocación':'↔ Mover pieza directamente';drag.setAttribute('aria-pressed',String(worldObjectDragMode));renderer.domElement.style.cursor=worldObjectDragMode?'move':'';say(worldObjectDragMode?'Arrastra la pieza por el suelo para colocarla.':'Colocación directa terminada.');});section.append(drag);
  const fields=[{label:'Posición X',key:'position',axis:0,min:-30,max:30,step:.1},{label:'Posición Y',key:'position',axis:1,min:-10,max:30,step:.1},{label:'Posición Z',key:'position',axis:2,min:-30,max:30,step:.1},{label:'Rotación Y',key:'rotation',axis:1,min:-180,max:180,step:1,degrees:true},{label:'Escala',key:'scale',axis:-1,min:.1,max:5,step:.05}];
  for(const field of fields){
    const row=document.createElement('label');row.className='world-transform-row';const label=document.createElement('span');label.textContent=field.label;
    const input=document.createElement('input');input.type='range';input.min=String(field.min);input.max=String(field.max);input.step=String(field.step);
    const output=document.createElement('output');const vector=field.key==='position'?object.position.toArray():field.key==='rotation'?[object.rotation.x,object.rotation.y,object.rotation.z]:object.scale.toArray();
    const current=field.axis===-1?object.scale.x:vector[field.axis]*(field.degrees?180/Math.PI:1);input.value=String(Math.max(field.min,Math.min(field.max,current)));output.textContent=Number(input.value).toFixed(1);
    input.addEventListener('input',()=>{const value=Number(input.value);output.textContent=value.toFixed(1);if(field.key==='position')object.position.setComponent(field.axis,value);else if(field.key==='rotation')object.rotation.y=value*Math.PI/180;else object.scale.setScalar(value);worldSelectionHelper?.update();saveWorldObjects();});
    row.append(label,input,output);section.append(row);
  }
  const remove=document.createElement('button');remove.type='button';remove.className='rig-button';remove.textContent='Eliminar objeto';remove.addEventListener('click',()=>{selectWorldObject(null);worldObjectsRoot.remove(object);disposeModel(object);saveWorldObjects();say('Objeto eliminado.');});
  section.append(remove);toolPanel.append(section);
}
function applyWorldMaterialStyle(object,style){
  if(!object)return;
  const material=getWorldSurfaceMaterial(style);
  object.userData.materialStyle=style;
  object.traverse(child=>{
    if(!child.isMesh||child.userData.worldMaterialLock)return;
    const current=Array.isArray(child.material)?child.material:[child.material];
    if(current.some(item=>item===getWorldGlassMaterial()))return;
    child.material=material;
  });
}
const worldSurfaceMaterials={};
const worldAccentMaterials={};
function getWorldAccentMaterial(key,color,roughness=.72){
  if(!worldAccentMaterials[key]){
    const material=new THREE.MeshStandardMaterial({color,roughness});
    material.userData.swordShared=true;
    worldAccentMaterials[key]=material;
  }
  return worldAccentMaterials[key];
}
function getWorldSurfaceMaterial(kind){
  if(worldSurfaceMaterials[kind])return worldSurfaceMaterials[kind];
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=256;
  const ctx=canvas.getContext('2d');
  const palettes={
    asphalt:['#45494b','#565a5b','#35393b'],concrete:['#aaa79e','#c0bcb2','#918e87'],stucco:['#c0b49c','#d4c8ae','#9e927c'],metal:['#58646b','#9aa5aa','#303b42'],wood:['#725139','#a47a50','#4d3828'],
    grass:['#526c45','#718552','#3e5b3c'],dirt:['#75583d','#94704c','#59432f'],sand:['#cbb887','#e2d1a4','#ad986d'],brick:['#9b7460','#b38b72','#795b4c'],
    stone:['#858984','#aaa99f','#686e6c'],bark:['#60452f','#866044','#493728'],
    foliage:['#426a43','#63834d','#2f5739']
  };
  const colors=palettes[kind]||palettes.concrete;
  ctx.fillStyle=colors[0];ctx.fillRect(0,0,256,256);
  let seed=kind.split('').reduce((n,ch)=>n+ch.charCodeAt(0),17);
  const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  if(kind==='brick'){
    for(let y=0;y<256;y+=32){const offset=(Math.floor(y/32)%2)*32;for(let x=-32;x<288;x+=64){ctx.fillStyle=colors[1];ctx.fillRect(x+offset+1,y+1,62,30);ctx.fillStyle=colors[2];ctx.fillRect(x+offset,y+31,64,1);}}
  }else if(kind==='wood'||kind==='metal'){
    for(let y=0;y<256;y+=kind==='wood'?5:18){ctx.strokeStyle=rand()>.5?colors[1]:colors[2];ctx.globalAlpha=kind==='wood'?.42:.24;ctx.lineWidth=kind==='wood'?1+rand()*2:1;ctx.beginPath();ctx.moveTo(0,y+rand()*4);ctx.lineTo(256,y+rand()*4);ctx.stroke();}ctx.globalAlpha=1;
  }else if(kind==='grass'||kind==='foliage'){
    for(let i=0;i<1700;i++){ctx.strokeStyle=rand()>.5?colors[1]:colors[2];ctx.globalAlpha=.22+rand()*.35;ctx.lineWidth=1+rand()*2;const x=rand()*256,y=rand()*256;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-3+rand()*6,y-3-rand()*8);ctx.stroke();}
    ctx.globalAlpha=1;
  }else if(kind==='bark'){
    for(let x=0;x<256;x+=9+rand()*13){ctx.strokeStyle=rand()>.5?colors[1]:colors[2];ctx.globalAlpha=.55;ctx.lineWidth=1+rand()*3;ctx.beginPath();ctx.moveTo(x,0);ctx.bezierCurveTo(x-8,80,x+8,170,x-3,256);ctx.stroke();}ctx.globalAlpha=1;
  }else{
    for(let i=0;i<1500;i++){ctx.fillStyle=rand()>.5?colors[1]:colors[2];ctx.globalAlpha=.12+rand()*.2;const x=rand()*256,y=rand()*256,s=rand()*3+1;ctx.fillRect(x,y,s,s);}ctx.globalAlpha=1;
    if(kind==='concrete'||kind==='stone'){ctx.strokeStyle=colors[2];ctx.globalAlpha=.18;for(let y=32;y<256;y+=64){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(256,y);ctx.stroke();}ctx.globalAlpha=1;}
  }
  const texture=new THREE.CanvasTexture(canvas);texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.repeat.set(kind==='asphalt'?3:kind==='grass'?5:2,kind==='grass'?5:2);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
  const options={map:texture,roughness:kind==='asphalt'?.94:kind==='metal'?.32:.86,metalness:kind==='metal'?.72:0};
  const material=new THREE.MeshStandardMaterial(options);material.userData.swordShared=true;
  if(kind==='foliage'){
    material.userData.windUniforms={time:{value:0},strength:{value:.35}};
    material.onBeforeCompile=shader=>{
      shader.uniforms.uSwordWindTime=material.userData.windUniforms.time;
      shader.uniforms.uSwordWindStrength=material.userData.windUniforms.strength;
      shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nuniform float uSwordWindTime;\nuniform float uSwordWindStrength;');
      shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
        float windMask=clamp(position.y*.32+.18,0.0,1.0);
        float windWave=sin(uSwordWindTime*1.35+position.x*1.7+position.z*1.1);
        transformed.x+=windWave*uSwordWindStrength*windMask*.11;
        transformed.z+=cos(uSwordWindTime*.92+position.x*.8-position.z*1.4)*uSwordWindStrength*windMask*.07;`);
    };
    material.customProgramCacheKey=()=> 'sword-foliage-wind-v1';
  }
  worldSurfaceMaterials[kind]=material;return material;
}
function getWorldGlassMaterial(){
  if(!worldSurfaceMaterials.glass){worldSurfaceMaterials.glass=new THREE.MeshPhysicalMaterial({color:0x9fc8d5,metalness:.18,roughness:.12,transparent:true,opacity:.68,transmission:.12,thickness:.08,clearcoat:.8,side:THREE.DoubleSide});worldSurfaceMaterials.glass.userData.swordShared=true;}
  return worldSurfaceMaterials.glass;
}
function getWorldWaterMaterial(kind='lake'){
  const key='water-'+kind;
  if(!worldSurfaceMaterials[key]){
    const material=new THREE.MeshStandardMaterial({color:kind==='puddle'?0x668f9a:0x287d91,metalness:.2,roughness:kind==='puddle'?.28:.2,transparent:true,opacity:kind==='puddle'?.72:.84,side:THREE.DoubleSide,depthWrite:false});
    material.userData.swordShared=true;
    material.userData.waterKind=kind;
    material.userData.waterUniforms={time:{value:0}};
    material.onBeforeCompile=shader=>{
      shader.uniforms.uWaterTime=material.userData.waterUniforms.time;
      shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nuniform float uWaterTime;\nvarying float vWaterRipple;');
      shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
        float waterAmplitude=${kind==='puddle'?'0.006':'0.018'};
        float waveA=sin(position.x*2.4+uWaterTime*1.25)*cos(position.y*1.8-uWaterTime*.82);
        float waveB=sin(position.x*4.1-position.y*2.7+uWaterTime*.72);
        float ripple=(waveA*.65+waveB*.35)*waterAmplitude;
        transformed.z+=ripple;
        vWaterRipple=waveA*.5+waveB*.5;`);
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying float vWaterRipple;');
      shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        diffuseColor.rgb*=1.0+vWaterRipple*.045;`);
      material.userData.waterShader=shader;
    };
    material.customProgramCacheKey=()=> 'sword-water-ripple-'+kind+'-v1';
    worldSurfaceMaterials[key]=material;
  }
  return worldSurfaceMaterials[key];
}
function updateWorldWater(delta){
  const time=(worldWaterClock+=delta);
  const sceneConfig=projectStore.project.scene?.studio||{};
  if(sceneConfig.cycleEnabled&&sceneConfig.cycleRunning){
    dayNightAccumulator+=delta;
    if(dayNightAccumulator>=.2){
      sceneConfig.timeOfDay=((Number(sceneConfig.timeOfDay)||0)+dayNightAccumulator*.08)%24;
      dayNightAccumulator=0;
      applySceneStudioConfig();
    }
  }
  const windStrength=Math.max(0,Math.min(1,Number(sceneConfig.windStrength??.35)));
  const foliage=worldSurfaceMaterials.foliage;
  if(foliage?.userData?.windUniforms){foliage.userData.windUniforms.time.value=time;foliage.userData.windUniforms.strength.value=windStrength;}
  for(const [key,material] of Object.entries(worldSurfaceMaterials)){
    if(!key.startsWith('water-')||!material.userData?.waterUniforms)continue;
    material.userData.waterUniforms.time.value=time;
  }
}
function makeWorldObject(type){
  const group=new THREE.Group();const solid=(color,roughness=.82)=>new THREE.MeshStandardMaterial({color,roughness});
  const addBox=(parent,w,h,d,color,x,y,z,material=null)=>{const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material||solid(color));mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;};
  if(type==='hill'||type==='slope'){
    const segments=32,width=type==='hill'?12:10,depth=type==='hill'?12:12;
    const positions=[],indices=[],heights=[];
    for(let iz=0;iz<=segments;iz++)for(let ix=0;ix<=segments;ix++){
      const u=ix/segments,v=iz/segments,x=(u-.5)*width,z=(v-.5)*depth;
      let y=0;
      if(type==='hill'){
        const radius=(x*x)/(width*width*.18)+(z*z)/(depth*depth*.18);
        y=2.35*Math.exp(-radius*2.1);
        y+=.045*Math.sin(x*2.1)*Math.cos(z*1.7)*Math.exp(-radius);
      }else{
        const progress=Math.max(0,Math.min(1,(v-.08)/.84));
        y=2.15*progress;
        y+=.08*Math.sin(x*1.1)*Math.sin(progress*Math.PI);
      }
      heights.push(y);positions.push(x,y,z);
    }
    for(let iz=0;iz<segments;iz++)for(let ix=0;ix<segments;ix++){
      const a=iz*(segments+1)+ix,b=a+1,d=(iz+1)*(segments+1)+ix,e=d+1;
      indices.push(a,d,b,b,d,e);
    }
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setIndex(indices);geometry.computeVertexNormals();
    const mesh=new THREE.Mesh(geometry,getWorldSurfaceMaterial('grass'));mesh.receiveShadow=true;mesh.castShadow=true;group.add(mesh);
    group.userData.terrainSurface={width,depth,segments,heights};
    group.userData.worldName=type==='hill'?'Colina natural':'Pendiente de terreno';group.userData.worldType=type;group.userData.worldCollision='walkable';
  }else if(type==='trail'){
    const shape=new THREE.Shape();shape.moveTo(-6,-.48);shape.bezierCurveTo(-4,-.85,-2,-.12,0,-.38);shape.bezierCurveTo(2,-.7,4,.3,6,.12);shape.lineTo(6,.78);shape.bezierCurveTo(4,.95,2,.02,0,.28);shape.bezierCurveTo(-2,.58,-4,-.35,-6,.18);shape.closePath();
    const path=new THREE.Mesh(new THREE.ShapeGeometry(shape,32),getWorldSurfaceMaterial('dirt'));path.rotation.x=-Math.PI/2;path.position.y=.025;path.receiveShadow=true;group.add(path);
    group.userData.worldName='Sendero natural';group.userData.worldType=type;group.userData.worldCollision='walkable';
  }else if(type==='terrain'){
    addBox(group,20,.18,20,0x667b65,0,.09,0,getWorldSurfaceMaterial('grass'));
    group.userData.worldName='Terreno base';group.userData.worldType=type;group.userData.worldCollision='walkable';
  }else if(type==='road'){
    addBox(group,14,.12,3.2,0x343b40,0,.06,0,getWorldSurfaceMaterial('asphalt'));
    for(let x=-5.25;x<=5.25;x+=1.5){const marking=addBox(group,.8,.025,.12,0xd9d2ad,x,.132,0);marking.userData.worldMaterialLock=true;}
    group.userData.worldName='Calle urbana';group.userData.worldType=type;group.userData.worldCollision='walkable';
  }else if(type==='sidewalk'){
    addBox(group,14,.22,1.45,0xb7b4aa,0,.11,0,getWorldSurfaceMaterial('concrete'));
    group.userData.worldName='Acera';group.userData.worldType=type;group.userData.worldCollision='walkable';
  }else if(type==='plaza'){
    addBox(group,8,.18,8,0x9b9b91,0,.09,0,getWorldSurfaceMaterial('stone'));
    for(let x=-3;x<=3;x+=1.5)for(let z=-3;z<=3;z+=1.5)addBox(group,1.42,.012,1.42,0xb8b5aa,x,.186,z);
    group.userData.worldName='Plaza peatonal';group.userData.worldType=type;group.userData.worldCollision='walkable';
  }else if(type==='building'){
    const detail=(w,h,d,color,x,y,z,material=null)=>{const mesh=addBox(group,w,h,d,color,x,y,z,material);mesh.userData.worldMaterialLock=true;return mesh;};
    addBox(group,2.4,2.8,2.1,0x8b969b,0,1.4,0,getWorldSurfaceMaterial('brick'));
    detail(2.55,.16,2.25,0x39464d,0,2.88,0,getWorldSurfaceMaterial('metal'));
    detail(2.48,.12,2.18,0xd0c9bb,0,.12,0,getWorldSurfaceMaterial('concrete'));
    // Ground-floor shopfront and entrance.
    detail(1.48,1.42,.045,0x6da5b5,-.32,.88,1.075,getWorldGlassMaterial());
    const doorPivot=new THREE.Group();doorPivot.name='DoorPivot';doorPivot.position.set(.48,.9,1.08);group.add(doorPivot);
    const doorPanel=new THREE.Mesh(new THREE.BoxGeometry(.68,1.55,.07),getWorldSurfaceMaterial('metal'));doorPanel.position.set(.34,0,0);doorPanel.castShadow=true;doorPanel.receiveShadow=true;doorPivot.add(doorPanel);
    const doorHandle=new THREE.Mesh(new THREE.BoxGeometry(.045,.12,.08),getWorldSurfaceMaterial('metal'));doorHandle.position.set(.58,-.02,.06);doorPivot.add(doorHandle);
    detail(.055,1.52,.09,0xc4bba8,.45,.9,1.13,getWorldSurfaceMaterial('metal'));
    // Upper windows with slim frames.
    for(let floor=0;floor<2;floor++)for(let side=-1;side<=1;side+=2){
      const x=side*.58,y=1.88+floor*.0;
      detail(.66,.72,.045,0x6da5b5,x,y,1.075,getWorldGlassMaterial());
      detail(.72,.055,.075,0xe0d8c8,x,y+.39,1.09,getWorldSurfaceMaterial('metal'));
      detail(.72,.055,.075,0xe0d8c8,x,y-.39,1.09,getWorldSurfaceMaterial('metal'));
      detail(.05,.78,.075,0xe0d8c8,x-.36,y,1.09,getWorldSurfaceMaterial('metal'));
      detail(.05,.78,.075,0xe0d8c8,x+.36,y,1.09,getWorldSurfaceMaterial('metal'));
      detail(.035,.72,.07,0xe0d8c8,x,y,1.12,getWorldSurfaceMaterial('metal'));
    }
    // Shallow balconies, slab, side returns and rail.
    for(const x of [-.58,.58]){
      detail(.86,.09,.48,0x9b9f9d,x,1.43,1.28,getWorldSurfaceMaterial('concrete'));
      detail(.055,.34,.055,0x66757b,x-.39,1.64,1.49,getWorldSurfaceMaterial('metal'));
      detail(.055,.34,.055,0x66757b,x+.39,1.64,1.49,getWorldSurfaceMaterial('metal'));
      detail(.84,.045,.055,0xc2c8c7,x,1.81,1.49,getWorldSurfaceMaterial('metal'));
      for(let rail=-.25;rail<=.26;rail+=.25)detail(.025,.29,.025,0x9da9aa,x+rail,1.64,1.49,getWorldSurfaceMaterial('metal'));
    }
    // Side and rear windows, roof parapet and a compact canopy.
    for(const side of [-1,1])for(let floor=0;floor<2;floor++){
      detail(.045,.58,.62,0x6da5b5,side*1.205,1.05+floor*1.15,-.25,getWorldGlassMaterial());
    }
    detail(2.5,.18,.12,0x39464d,0,2.91,1.02,getWorldSurfaceMaterial('metal'));
    detail(1.7,.09,.62,0x52646c,0,1.72,1.38,getWorldSurfaceMaterial('metal'));
    group.userData.worldName='Edificio moderno';group.userData.worldType=type;group.userData.worldCollision='box';group.userData.animationInteractable=true;group.userData.animationTarget='Puerta principal';
  }else if(type==='house'){
    const wall=getWorldSurfaceMaterial('stucco'),roof=getWorldSurfaceMaterial('brick'),glass=getWorldGlassMaterial(),wood=getWorldSurfaceMaterial('wood');
    addBox(group,3.8,2.5,3.2,0xe1d4bc,0,1.25,0,wall);
    const roofMesh=new THREE.Mesh(new THREE.ConeGeometry(2.75,1.35,4),roof);roofMesh.position.set(0,3.15,0);roofMesh.rotation.y=Math.PI/4;roofMesh.scale.set(1,.72,.92);group.add(roofMesh);
    addBox(group,.92,1.9,.08,0x75533d,0,.95,1.64,wood);
    for(const x of [-1.1,1.1]){addBox(group,.78,.82,.06,0x8bc2cc,x,1.62,1.64,glass);addBox(group,.86,.07,.09,0xe9e1d2,x,1.62,1.69);addBox(group,.07,.9,.09,0xe9e1d2,x,1.62,1.69);}
    addBox(group,4.3,.16,3.65,0xd0c7b7,0,.08,0,getWorldSurfaceMaterial('concrete'));
    group.userData.worldName='Casa residencial';group.userData.worldType=type;group.userData.worldCollision='box';
  }else if(type==='tower'){
    const glass=getWorldGlassMaterial(),frame=getWorldSurfaceMaterial('metal');
    addBox(group,3.2,10,3.2,0x66818a,0,5,0,glass);
    for(let y=.2;y<10;y+=1.35)addBox(group,3.28,.08,3.28,0xb8c6c8,0,y,0,frame);
    for(const x of [-1.08,0,1.08])for(const z of [-1.08,0,1.08]){if(Math.abs(x)+Math.abs(z)<.1)continue;addBox(group,.055,10,.055,0xd1d9d9,x,5,z,frame);}
    addBox(group,3.5,.22,3.5,0x39474c,0,10.08,0,frame);
    group.userData.worldName='Torre de oficinas';group.userData.worldType=type;group.userData.worldCollision='box';
  }else if(type==='wall'){
    addBox(group,3,2.4,.18,0xb0aaa0,0,1.2,0,getWorldSurfaceMaterial('concrete'));group.userData.worldName='Muro';group.userData.worldType=type;group.userData.worldCollision='box';
  }else if(type==='platform'){
    addBox(group,4,.2,4,0x697b73,0,.1,0);group.userData.worldName='Plataforma';group.userData.worldType=type;group.userData.worldCollision='walkable';
  }else if(type==='tree'){
    const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.16,.22,1.5,10),getWorldSurfaceMaterial('bark'));trunk.position.y=.75;group.add(trunk);
    const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(.92,2),getWorldSurfaceMaterial('foliage'));crown.position.y=2.45;group.add(crown);
    group.userData.worldName='Árbol';group.userData.worldType=type;group.userData.worldCollision='trunk';
    }else if(type==='palm'){
    const bark=getWorldSurfaceMaterial('bark'),leaves=getWorldSurfaceMaterial('foliage');
    const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.13,.22,3.1,8),bark);trunk.position.y=1.55;trunk.rotation.z=-.055;group.add(trunk);
    for(let i=0;i<7;i++){const angle=i*Math.PI*2/7;const frond=new THREE.Mesh(new THREE.ConeGeometry(.16,2.15,5,1),leaves);frond.position.set(Math.cos(angle)*.78,3.12,Math.sin(angle)*.78);frond.rotation.z=-Math.cos(angle)*.9;frond.rotation.x=Math.sin(angle)*.9;frond.rotation.y=-angle;group.add(frond);}
    const crown=new THREE.Mesh(new THREE.SphereGeometry(.22,8,6),leaves);crown.position.y=3.18;group.add(crown);
    group.userData.worldName='Palmera costera';group.userData.worldType=type;group.userData.worldCollision='trunk';group.userData.worldTrunkHeight=3.1;group.userData.worldTrunkRadius=.2;
  }else if(type==='pine'){
    const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.12,.2,2.4,8),getWorldSurfaceMaterial('bark'));trunk.position.y=1.2;group.add(trunk);
    for(let i=0;i<3;i++){const layer=new THREE.Mesh(new THREE.ConeGeometry(1.05-i*.2,1.45,7),getWorldSurfaceMaterial('foliage'));layer.position.y=1.35+i*.72;group.add(layer);}
    group.userData.worldName='Pino';group.userData.worldType=type;group.userData.worldCollision='trunk';group.userData.worldTrunkHeight=2.4;group.userData.worldTrunkRadius=.2;
  }else if(type==='bush'){
    const foliage=getWorldSurfaceMaterial('foliage');
    for(let i=0;i<5;i++){const angle=i*Math.PI*2/5;const puff=new THREE.Mesh(new THREE.IcosahedronGeometry(.42,1),foliage);puff.position.set(Math.cos(angle)*.28,.38+(i%2)*.08,Math.sin(angle)*.28);group.add(puff);}
    group.userData.worldName='Arbusto costero';group.userData.worldType=type;group.userData.worldCollision='none';

  }else if(type==='broadleaf'){
    const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.16,.25,2.25,9),getWorldSurfaceMaterial('bark'));trunk.position.y=1.125;group.add(trunk);
    const foliage=getWorldSurfaceMaterial('foliage');
    for(let i=0;i<6;i++){const angle=i*Math.PI/3;const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(.82+(i%2)*.12,1),foliage);crown.position.set(Math.cos(angle)*.48,2.55+(i%3)*.22,Math.sin(angle)*.48);crown.scale.set(1,.82,1);group.add(crown);}
    group.userData.worldName='Árbol frondoso';group.userData.worldType=type;group.userData.worldCollision='trunk';group.userData.worldTrunkHeight=2.25;group.userData.worldTrunkRadius=.25;
  }else if(type==='fern'){
    const leaves=getWorldSurfaceMaterial('foliage');
    for(let i=0;i<9;i++){const angle=i*Math.PI*2/9;const frond=new THREE.Mesh(new THREE.ConeGeometry(.12,1.18,5,1),leaves);frond.position.set(Math.cos(angle)*.32,.55,Math.sin(angle)*.32);frond.rotation.z=-Math.cos(angle)*.72;frond.rotation.x=Math.sin(angle)*.72;frond.rotation.y=-angle;group.add(frond);}
    const center=new THREE.Mesh(new THREE.SphereGeometry(.12,7,5),getWorldAccentMaterial('fern-center',0x9aa65d));center.position.y=.18;group.add(center);
    group.userData.worldName='Helecho';group.userData.worldType=type;group.userData.worldCollision='none';
  }else if(type==='grass-clump'){
    const grass=getWorldAccentMaterial('grass-blades',0x789052);
    for(let i=0;i<13;i++){const angle=i*2.399963,rad=.08+(i%4)*.075;const blade=new THREE.Mesh(new THREE.ConeGeometry(.055,.62+(i%3)*.16,4,1),grass);blade.position.set(Math.cos(angle)*rad,.3,Math.sin(angle)*rad);blade.rotation.z=-Math.cos(angle)*.22;blade.rotation.x=Math.sin(angle)*.22;group.add(blade);}
    group.userData.worldName='Mata de hierba';group.userData.worldType=type;group.userData.worldCollision='none';
  }else if(type==='flower'){
    const stemMat=getWorldAccentMaterial('flower-stem',0x587744);
    const stem=new THREE.Mesh(new THREE.CylinderGeometry(.025,.035,.72,5),stemMat);stem.position.y=.36;group.add(stem);
    const leafMat=getWorldSurfaceMaterial('foliage');
    for(const side of [-1,1]){const leaf=new THREE.Mesh(new THREE.SphereGeometry(.16,7,5),leafMat);leaf.scale.set(1,.22,.48);leaf.position.set(side*.12,.28,.02);leaf.rotation.z=side*-.32;group.add(leaf);}
    const petalMat=getWorldAccentMaterial('flower-petal',0xdf8294);
    for(let i=0;i<5;i++){const angle=i*Math.PI*2/5;const petal=new THREE.Mesh(new THREE.SphereGeometry(.105,7,5),petalMat);petal.position.set(Math.cos(angle)*.12,.78,Math.sin(angle)*.12);petal.scale.set(1,.62,.8);group.add(petal);}
    const center=new THREE.Mesh(new THREE.SphereGeometry(.075,7,5),getWorldAccentMaterial('flower-center',0xe9d16b));center.position.y=.8;group.add(center);
    group.userData.worldName='Flor silvestre';group.userData.worldType=type;group.userData.worldCollision='none';
  }else if(type==='vegetation-patch'){
    const foliage=getWorldSurfaceMaterial('foliage'),grass=getWorldAccentMaterial('patch-grass',0x82985a);
    for(let i=0;i<4;i++){const shrub=new THREE.Mesh(new THREE.IcosahedronGeometry(.42+(i%2)*.1,1),foliage);shrub.position.set((i-1.5)*.55,.36+(i%2)*.06,(i%2)*.28-.12);shrub.scale.set(1,.78,1);group.add(shrub);}
    for(let i=0;i<9;i++){const angle=i*2.399963,rad=.3+(i%3)*.18;const blade=new THREE.Mesh(new THREE.ConeGeometry(.045,.48+(i%3)*.12,4,1),grass);blade.position.set(Math.cos(angle)*rad,.24,Math.sin(angle)*rad);blade.rotation.z=-Math.cos(angle)*.18;blade.rotation.x=Math.sin(angle)*.18;group.add(blade);}
    const flowerMat=getWorldAccentMaterial('patch-flower',0xd8a1b0);
    for(let i=0;i<3;i++){const stem=new THREE.Mesh(new THREE.CylinderGeometry(.014,.022,.42,5),getWorldAccentMaterial('patch-stem',0x587744));stem.position.set((i-1)*.48,.21,(i%2)*.22);group.add(stem);const bloom=new THREE.Mesh(new THREE.SphereGeometry(.095,7,5),flowerMat);bloom.position.set((i-1)*.48,.46,(i%2)*.22);group.add(bloom);}
    group.userData.worldName='Macizo de vegetación';group.userData.worldType=type;group.userData.worldCollision='none';
  }else if(type==='beach'){
    const shape=new THREE.Shape();shape.moveTo(-5,-2.1);shape.bezierCurveTo(-3.2,-3.3,.2,-3.1,2.1,-2.2);shape.bezierCurveTo(4.7,-1.3,5.5,.2,3.7,1.8);shape.bezierCurveTo(1.2,3.2,-2.6,2.8,-4.3,1.2);shape.bezierCurveTo(-5.4,.2,-5.8,-1.1,-5,-2.1);
    const sand=new THREE.Mesh(new THREE.ShapeGeometry(shape,24),getWorldSurfaceMaterial('sand'));sand.rotation.x=-Math.PI/2;sand.position.y=.018;sand.receiveShadow=true;group.add(sand);
    group.userData.worldName='Playa de arena';group.userData.worldType=type;group.userData.worldCollision='walkable';
  }else if(type==='shoreline'){
    const shape=new THREE.Shape();shape.moveTo(-3.8,-1.5);shape.bezierCurveTo(-4.2,-2.6,-1.4,-3.1,.2,-2.6);shape.bezierCurveTo(2.6,-2.9,4,-1.2,3.7,.2);shape.bezierCurveTo(3.4,1.9,1.1,2.5,-.5,2.1);shape.bezierCurveTo(-2.8,2.5,-4.2,.5,-3.8,-1.5);
    const sand=new THREE.Mesh(new THREE.ShapeGeometry(shape,20),getWorldSurfaceMaterial('sand'));sand.rotation.x=-Math.PI/2;sand.position.y=.022;group.add(sand);
    group.userData.worldName='Orilla de arena';group.userData.worldType=type;group.userData.worldCollision='walkable';
  }else if(type==='rock'){
    const stone=getWorldSurfaceMaterial('stone');
    for(let i=0;i<3;i++){const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(.48+(i%2)*.16,0),stone);rock.position.set((i-1)*.58,.28+(i%2)*.08,(i%2)*.35-.15);rock.rotation.set(.18*i,.55*i,.12*i);rock.scale.set(1.25,.72,.92);rock.castShadow=true;group.add(rock);}
    group.userData.worldName='Rocas costeras';group.userData.worldType=type;group.userData.worldCollision='box';
  }else if(type==='crosswalk'){
    for(let x=-2.5;x<=2.5;x+=1){const stripe=addBox(group,.52,.025,2.35,0xe7e5da,x,.15,0);stripe.userData.worldMaterialLock=true;}
    group.userData.worldName='Paso peatonal';group.userData.worldType=type;group.userData.worldCollision='none';
  }else if(type==='curb'){
    addBox(group,14,.28,.22,0xb9b6ad,0,.14,0,getWorldSurfaceMaterial('concrete'));
    group.userData.worldName='Bordillo';group.userData.worldType=type;group.userData.worldCollision='box';
  }else if(type==='streetlamp'){
    const metal=getWorldSurfaceMaterial('metal');
    const pole=new THREE.Mesh(new THREE.CylinderGeometry(.055,.085,3.4,8),metal);pole.position.y=1.7;group.add(pole);
    const arm=new THREE.Mesh(new THREE.BoxGeometry(.72,.07,.07),metal);arm.position.set(.3,3.28,0);group.add(arm);
    const head=new THREE.Mesh(new THREE.BoxGeometry(.38,.12,.3),new THREE.MeshStandardMaterial({color:0xd8d1b7,roughness:.45,emissive:0x4a3d20,emissiveIntensity:.28}));head.position.set(.62,3.2,0);group.add(head);
    const glow=new THREE.PointLight(0xffd9a0,8,8);glow.position.set(.62,3.05,0);group.add(glow);
    group.userData.worldName='Farola urbana';group.userData.worldType=type;group.userData.worldCollision='none';
  }else if(type==='bench'){
    const wood=getWorldSurfaceMaterial('wood'),metal=getWorldSurfaceMaterial('metal');
    addBox(group,1.65,.12,.48,0x8b6545,0,.58,0,wood);
    for(const y of [.86,1.12,1.38])addBox(group,1.65,.11,.09,0x8b6545,0,y,-.2,wood);
    for(const x of [-.62,.62]){
      addBox(group,.1,.55,.1,0x58636a,x,.3,0,metal);
      addBox(group,.1,.55,.1,0x58636a,x,.8,-.2,metal);
      addBox(group,.12,.08,.48,0x58636a,x,.08,0,metal);
    }
    group.userData.worldName='Banco urbano';group.userData.worldType=type;group.userData.worldCollision='box';
  }else if(type==='bin'){
    const body=new THREE.Mesh(new THREE.CylinderGeometry(.28,.32,.78,12),getWorldSurfaceMaterial('metal'));body.position.y=.39;group.add(body);
    const lid=new THREE.Mesh(new THREE.CylinderGeometry(.3,.3,.09,12),new THREE.MeshStandardMaterial({color:0x39474b,roughness:.55}));lid.position.y=.82;group.add(lid);
    const opening=new THREE.Mesh(new THREE.BoxGeometry(.22,.07,.025),new THREE.MeshBasicMaterial({color:0x171d20}));opening.position.set(0,.62,.29);group.add(opening);
    group.userData.worldName='Papelera urbana';group.userData.worldType=type;group.userData.worldCollision='box';
  }else if(type==='sign'){
    const pole=new THREE.Mesh(new THREE.CylinderGeometry(.035,.045,2.1,8),getWorldSurfaceMaterial('metal'));pole.position.y=1.05;group.add(pole);
    const board=addBox(group,.72,.52,.08,0x326d65,0,2.02,0);
    const face=new THREE.Mesh(new THREE.PlaneGeometry(.62,.42),new THREE.MeshBasicMaterial({color:0xe9e4d5}));face.position.set(0,2.02,.046);group.add(face);
    group.userData.worldName='Señal urbana';group.userData.worldType=type;group.userData.worldCollision='none';
  }else if(type==='lake'){
    const shape=new THREE.Shape();shape.moveTo(-3.1,-1.1);shape.bezierCurveTo(-3.5,-2.1,-1.8,-2.8,-.2,-2.45);shape.bezierCurveTo(1.4,-2.9,3.1,-1.8,3.25,-.45);shape.bezierCurveTo(3.5,.9,2.1,2.2,.5,2.1);shape.bezierCurveTo(-1.1,2.55,-3.2,1.35,-3.1,-1.1);
    const water=new THREE.Mesh(new THREE.ShapeGeometry(shape,18),getWorldWaterMaterial('lake'));water.rotation.x=-Math.PI/2;water.position.y=.035;water.receiveShadow=true;group.add(water);
    group.userData.worldName='Lago interior';group.userData.worldType=type;group.userData.worldCollision='none';
  }else if(type==='river'){
    const shape=new THREE.Shape();shape.moveTo(-6,-.35);shape.bezierCurveTo(-4.2,-1.2,-2.7,1.1,-.8,.35);shape.bezierCurveTo(1.2,-.45,3.2,-1.1,6,-.15);shape.lineTo(6,.65);shape.bezierCurveTo(3.2,-.15,1.2,.45,-.8,1.15);shape.bezierCurveTo(-2.7,1.9,-4.2,-.4,-6,.45);shape.closePath();
    const water=new THREE.Mesh(new THREE.ShapeGeometry(shape,24),getWorldWaterMaterial('river'));water.rotation.x=-Math.PI/2;water.position.y=.04;group.add(water);
    group.userData.worldName='Río interior';group.userData.worldType=type;group.userData.worldCollision='none';
  }else if(type==='puddle'){
    const water=new THREE.Mesh(new THREE.CircleGeometry(1,24),getWorldWaterMaterial('puddle'));water.rotation.x=-Math.PI/2;water.scale.set(1.5,1,.55);water.position.y=.025;group.add(water);
    group.userData.worldName='Charco';group.userData.worldType=type;group.userData.worldCollision='none';
  }else if(type==='fountain'){
    const stone=getWorldSurfaceMaterial('stone');
    const base=new THREE.Mesh(new THREE.CylinderGeometry(1.25,1.35,.22,24),stone);base.position.y=.11;group.add(base);
    const basin=new THREE.Mesh(new THREE.CylinderGeometry(1.12,1.12,.34,24,1,true),stone);basin.position.y=.36;group.add(basin);
    const pool=new THREE.Mesh(new THREE.CircleGeometry(1.06,24),getWorldWaterMaterial('fountain'));pool.rotation.x=-Math.PI/2;pool.position.y=.48;group.add(pool);
    const pedestal=new THREE.Mesh(new THREE.CylinderGeometry(.22,.3,.65,12),stone);pedestal.position.y=.75;group.add(pedestal);
    const jet=new THREE.Mesh(new THREE.CylinderGeometry(.035,.075,.72,8),new THREE.MeshBasicMaterial({color:0x9bdde8,transparent:true,opacity:.8}));jet.position.y=1.42;group.add(jet);
    const crown=new THREE.Mesh(new THREE.SphereGeometry(.12,10,8),new THREE.MeshBasicMaterial({color:0xb9edf2,transparent:true,opacity:.8}));crown.position.y=1.82;group.add(crown);
    group.userData.worldName='Fuente ornamental';group.userData.worldType=type;group.userData.worldCollision='none';
  }
  group.userData.worldId='world-'+Date.now()+'-'+Math.random().toString(36).slice(2,7);
  group.position.set((worldObjectsRoot.children.length%4-1.5)*2,0,Math.floor(worldObjectsRoot.children.length/4)*2);
  worldObjectsRoot.add(group);if(!restoringWorldObjects){selectWorldObject(group);saveWorldObjects();}return group;
}
function restoreWorldObjects(){
  const saved=projectStore.project.scene.worldObjects;
  if(!Array.isArray(saved)||worldObjectsRoot.children.length)return;
  restoringWorldObjects=true;
  try{
    for(const record of saved){
      if(!record||!['terrain','hill','slope','trail','road','sidewalk','plaza','building','wall','platform','tree','light','crosswalk','curb','streetlamp','bench','bin','sign','lake','river','fountain','puddle','beach','shoreline','rock','palm','pine','bush','broadleaf','fern','grass-clump','flower','vegetation-patch'].includes(record.type))continue;
      const object=makeWorldObject(record.type);
      object.userData.worldId=record.id||object.userData.worldId;
      object.userData.worldName=record.name||object.userData.worldName;
      object.userData.animationInteractable=record.animationInteractable===undefined?!!object.userData.animationInteractable:!!record.animationInteractable;
      object.userData.animationTarget=record.animationTarget||object.userData.animationTarget||null;
      object.userData.doorOpen=!!record.doorOpen;
      const savedDoor=object.getObjectByName('DoorPivot');if(savedDoor&&Number.isFinite(record.doorRotation))savedDoor.rotation.y=record.doorRotation;
      if(record.materialStyle)applyWorldMaterialStyle(object,record.materialStyle);
      if(Array.isArray(record.position)&&record.position.length===3)object.position.fromArray(record.position);
      if(Array.isArray(record.rotation)&&record.rotation.length===3)object.rotation.set(...record.rotation);
      if(Array.isArray(record.scale)&&record.scale.length===3)object.scale.fromArray(record.scale);
    }
  }finally{restoringWorldObjects=false;}
  saveWorldObjects();
  if(worldObjectsRoot.children.length)selectWorldObject(worldObjectsRoot.children[worldObjectsRoot.children.length-1]);
}
const gameHudPreview=document.querySelector('#gameHudPreview');
const defaultHudButtons=[
  {id:'interact',label:'Interactuar',icon:'◎',enabled:true},
  {id:'talk',label:'Hablar',icon:'◌',enabled:true},
  {id:'inventory',label:'Inventario',icon:'▤',enabled:true},
  {id:'mission',label:'Misiones',icon:'◇',enabled:false}
];
function getHudConfig(){
  const sceneData=projectStore.project.scene;
  if(!sceneData.hud)sceneData.hud={theme:'steel',scale:1,position:'right',buttons:structuredClone(defaultHudButtons)};
  if(!Array.isArray(sceneData.hud.buttons))sceneData.hud.buttons=structuredClone(defaultHudButtons);
  return sceneData.hud;
}
const activeObjectTweens=[];
const animationRuleRuns=new Map();
function getAnimationRules(){
  const data=projectStore.project.scene;
  if(!Array.isArray(data.animationRules))data.animationRules=[];
  return data.animationRules;
}
function saveAnimationRules(){projectStore.project.scene.animationRules=getAnimationRules();projectStore.saveLocal();}
function animationRuleTargetMatches(rule,target){
  if(!rule.target?.trim())return true;
  if(!target)return false;
  const needle=rule.target.trim().toLowerCase();
  const labels=[target.name,target.userData?.worldName,target.userData?.animationTarget].filter(Boolean).map(value=>String(value).toLowerCase());
  return labels.some(label=>label.includes(needle)||needle.includes(label));
}
function findAnimationTarget(rule,target){
  if(target&&animationRuleTargetMatches(rule,target))return target;
  const needle=String(rule.target||'').trim().toLowerCase();
  if(!needle)return target||null;
  return worldObjectsRoot.children.find(object=>{
    const labels=[object.name,object.userData?.worldName,object.userData?.animationTarget].filter(Boolean).map(value=>String(value).toLowerCase());
    return labels.some(label=>label.includes(needle)||needle.includes(label));
  })||null;
}
function runAnimationRules(eventName,context={}){
  runGameLogicRules(eventName,context);
  const now=performance.now();
  for(const rule of getAnimationRules()){
    if(rule.enabled===false||rule.trigger!==eventName)continue;
    if(rule.once&&animationRuleRuns.has(rule.id))continue;
    const last=animationRuleRuns.get(rule.id+'-time')||0;
    if(now-last<Math.max(0,Number(rule.cooldown)||0)*1000)continue;
    const target=findAnimationTarget(rule,context.target);
    if(rule.target?.trim()){
      if(!target)continue;
      const radius=Math.max(.5,Math.min(12,Number(rule.radius)||2));
      if(playController.active&&target.getWorldPosition(new THREE.Vector3()).distanceTo(playController.root.position)>radius)continue;
    }
    const condition=rule.condition||'always';
    if(condition==='target_found'&&!target)continue;
    if(condition==='player_grounded'&&playController.active&&!playController.onGround)continue;
    if(condition==='player_idle'&&playController.active&&!['idle','none'].includes(rigTools.motion))continue;
    if(condition==='player_moving'&&playController.active&&!['walk','run'].includes(rigTools.motion))continue;
    let ran=false;
    if(rule.action==='play_animation'){
      let item=null;
      if(rule.animation==='manual'){
        const duration=rigTools.manualKeyframes.slice(0,-1).reduce((sum,frame)=>sum+Math.max(.08,Number(frame.duration)||1),0);
        ran=rigTools.playManualSequence(false);
        if(ran&&playController.active)playController.lockFor(Math.max(.35,duration));
      }else if(String(rule.animation||'').startsWith('clip:')){
        const index=Number(String(rule.animation).slice(5));
        const clip=rigTools.clips[index];
        if(clip)item={id:'clip:'+index,label:clip.name||'Animación importada',clip};
      }else{
        const id=String(rule.animation||'wave').replace(/^motion:/,'');
        item={id:'motion:'+id,label:id};
      }
      if(item){
        const duration=item.clip?.duration||Number(rule.duration)||2.2;
        ran=rigTools.play(item,false);
        if(ran&&playController.active)playController.lockFor(Math.max(.35,duration));
      }
    }else if(rule.action==='open_door'&&target){
      const movingPart=target.getObjectByName?.('DoorPivot')||target;
      const from=movingPart.rotation.y,to=from+(target.userData?.doorOpen?-Math.PI/2:Math.PI/2);
      target.userData.doorOpen=!target.userData.doorOpen;
      activeObjectTweens.push({object:movingPart,root:target,from,to,elapsed:0,duration:.65});
      ran=true;
    }
    if(ran){
      if(rule.once)animationRuleRuns.set(rule.id,true);
      animationRuleRuns.set(rule.id+'-time',now);
      if(rule.speech)say(rule.speech);
    }
  }
}
function updateAnimationObjectTweens(delta){
  for(let i=activeObjectTweens.length-1;i>=0;i--){
    const tween=activeObjectTweens[i];tween.elapsed=Math.min(tween.duration,tween.elapsed+delta);
    const t=tween.elapsed/tween.duration,eased=t*t*(3-2*t);
    tween.object.rotation.y=tween.from+(tween.to-tween.from)*eased;
    if(t>=1){activeObjectTweens.splice(i,1);saveWorldObjects();}
  }
}
function renderAnimationLogicStudio(){
  toolPanel.querySelector('.animation-logic-studio')?.remove();
  const section=document.createElement('section');section.className='animation-logic-studio world-transform-panel';
  const title=document.createElement('p');title.className='human-section-note';title.textContent='ANIMATION LOGIC · CUÁNDO DEBE ACTUAR CADA ANIMACIÓN';section.append(title);
  const intro=document.createElement('p');intro.className='editor-empty-note';intro.textContent='Las animaciones principales ya responden automáticamente al joystick: reposo, caminar, correr, salto y aterrizaje. Aquí conectas las animaciones especiales y las importadas con situaciones del juego.';section.append(intro);
  const markTarget=document.createElement('button');markTarget.type='button';markTarget.className='rig-button';markTarget.textContent='Marcar objeto seleccionado como interactuable';
  markTarget.addEventListener('click',()=>{
    if(!selectedWorldObject){say('Selecciona primero una puerta, personaje u objeto en el visor de Mundos.');return;}
    selectedWorldObject.userData.animationInteractable=true;
    selectedWorldObject.userData.animationTarget=selectedWorldObject.userData.animationTarget||selectedWorldObject.userData.worldName||selectedWorldObject.name||'Objetivo interactuable';
    saveWorldObjects();
    say('Objeto marcado como interactuable: '+selectedWorldObject.userData.animationTarget+'.');
  });
  section.append(markTarget);
  const add=document.createElement('button');add.type='button';add.className='rig-button';add.textContent='+ Crear regla de animación';
  add.addEventListener('click',()=>{
    getAnimationRules().push({id:'anim-rule-'+Date.now(),name:'Nueva regla',enabled:true,trigger:'interact',action:'play_animation',animation:'wave',target:'',once:false,cooldown:1,duration:2.2,speech:''});
    saveAnimationRules();renderAnimationLogicStudio();
  });section.append(add);
  const templates=document.createElement('div');templates.className='animation-logic-templates';
  const presets=[
    {name:'Al interactuar: abrir puerta',trigger:'interact',condition:'target_found',action:'open_door',animation:'wave',target:'Puerta',radius:2,once:false,cooldown:.8,duration:.8},
    {name:'Al acercarse: saludar',trigger:'player_near',condition:'always',action:'play_animation',animation:'wave',target:'',radius:2,once:false,cooldown:5,duration:2},
    {name:'Al aterrizar: gesto de recuperación',trigger:'land',condition:'player_grounded',action:'play_animation',animation:'stretch',target:'',radius:2,once:false,cooldown:1,duration:1.6},
    {name:'Al hablar: gesticular',trigger:'talk',condition:'always',action:'play_animation',animation:'talk',target:'',radius:2,once:false,cooldown:1,duration:2.4}
  ];
  for(const preset of presets){const button=document.createElement('button');button.type='button';button.className='rig-button';button.textContent='+ '+preset.name;button.addEventListener('click',()=>{getAnimationRules().push({...preset,id:'anim-rule-'+Date.now(),enabled:true,name:preset.name,speech:''});saveAnimationRules();renderAnimationLogicStudio();});templates.append(button);}
  section.append(templates);
  const rules=getAnimationRules();
  const list=document.createElement('div');list.className='animation-logic-rule-list';
  for(const rule of rules){
    const card=document.createElement('article');card.className='animation-logic-rule';
    const heading=document.createElement('strong');heading.textContent=rule.name||'Regla de animación';card.append(heading);
    const ruleName=document.createElement('input');ruleName.className='human-select';ruleName.value=rule.name||'Regla de animación';ruleName.placeholder='Nombre de esta regla';ruleName.addEventListener('change',()=>{rule.name=ruleName.value.trim()||'Regla de animación';heading.textContent=rule.name;saveAnimationRules();});card.append(ruleName);
    const enabledLabel=document.createElement('label');enabledLabel.className='animation-logic-enabled';const enabled=document.createElement('input');enabled.type='checkbox';enabled.checked=rule.enabled!==false;enabled.addEventListener('change',()=>{rule.enabled=enabled.checked;saveAnimationRules();});enabledLabel.append(enabled,document.createTextNode(' Regla activa'));card.append(enabledLabel);
    const row=(label,control)=>{const wrap=document.createElement('label');wrap.className='logic-select-row';const caption=document.createElement('span');caption.textContent=label;wrap.append(caption,control);card.append(wrap);};
    const trigger=document.createElement('select');trigger.className='human-select';
    for(const [value,label] of [['interact','Al pulsar Interactuar'],['talk','Al pulsar Hablar'],['player_near','Al acercarse a un objeto'],['player_leave','Al alejarse'],['jump_start','Al comenzar un salto'],['land','Al aterrizar'],['idle','Al quedarse quieto'],['walk','Al caminar'],['run','Al correr']]){const option=document.createElement('option');option.value=value;option.textContent=label;trigger.append(option);}
    trigger.value=rule.trigger||'interact';trigger.addEventListener('change',()=>{rule.trigger=trigger.value;saveAnimationRules();});row('CUANDO',trigger);
    const condition=document.createElement('select');condition.className='human-select';
    for(const [value,label] of [['always','Siempre'],['target_found','Hay un objetivo cercano'],['player_grounded','El personaje está en el suelo'],['player_idle','El personaje está quieto'],['player_moving','El personaje está caminando o corriendo']]){const option=document.createElement('option');option.value=value;option.textContent=label;condition.append(option);}
    condition.value=rule.condition||'always';condition.addEventListener('change',()=>{rule.condition=condition.value;saveAnimationRules();});row('SOLO SI',condition);
    const action=document.createElement('select');action.className='human-select';
    for(const [value,label] of [['play_animation','Reproducir animación'],['open_door','Abrir / cerrar puerta']]){const option=document.createElement('option');option.value=value;option.textContent=label;action.append(option);}
    action.value=rule.action||'play_animation';action.addEventListener('change',()=>{rule.action=action.value;saveAnimationRules();renderAnimationLogicStudio();});row('HACER',action);
    if(rule.action!=='open_door'){
      const animation=document.createElement('select');animation.className='human-select';
      const factory=[['wave','Saludar'],['talk','Hablar con gestos'],['laugh','Reír'],['sit','Sentarse'],['dance','Bailar'],['look','Mirar alrededor'],['turn','Girar torso'],['stretch','Estirarse']];
      for(const [value,label] of factory){const option=document.createElement('option');option.value=value;option.textContent='Fábrica · '+label;animation.append(option);}
      if(rigTools.manualKeyframes.length>=2){const option=document.createElement('option');option.value='manual';option.textContent='Creada manualmente · Secuencia del personaje';animation.append(option);}
      rigTools.clips.forEach((clip,index)=>{const option=document.createElement('option');option.value='clip:'+index;option.textContent='Importada · '+(clip.name||'Animación '+(index+1));animation.append(option);});
      animation.value=rule.animation||'wave';animation.addEventListener('change',()=>{rule.animation=animation.value;saveAnimationRules();});row('ANIMACIÓN',animation);
    }
    const target=document.createElement('input');target.className='human-select';target.value=rule.target||'';target.placeholder='Nombre del objeto o déjalo vacío';target.addEventListener('change',()=>{rule.target=target.value;saveAnimationRules();});row('OBJETIVO',target);
    const radius=document.createElement('input');radius.className='human-select';radius.type='number';radius.min='.5';radius.max='12';radius.step='.25';radius.value=String(rule.radius??2);radius.addEventListener('change',()=>{rule.radius=Math.max(.5,Math.min(12,Number(radius.value)||2));saveAnimationRules();});row('DISTANCIA MÁXIMA (m)',radius);
    const options=document.createElement('div');options.className='animation-logic-options';
    const onceLabel=document.createElement('label');const once=document.createElement('input');once.type='checkbox';once.checked=!!rule.once;once.addEventListener('change',()=>{rule.once=once.checked;saveAnimationRules();});onceLabel.append(once,document.createTextNode(' Solo una vez'));
    const cooldownLabel=document.createElement('label');cooldownLabel.textContent='Espera entre activaciones (s)';const cooldown=document.createElement('input');cooldown.type='number';cooldown.min='0';cooldown.max='60';cooldown.step='.5';cooldown.value=String(rule.cooldown??1);cooldown.addEventListener('change',()=>{rule.cooldown=Math.max(0,Math.min(60,Number(cooldown.value)||0));saveAnimationRules();});cooldownLabel.append(cooldown);
    options.append(onceLabel,cooldownLabel);card.append(options);
    const speech=document.createElement('input');speech.className='human-select';speech.value=rule.speech||'';speech.placeholder='Mensaje opcional al activarse';speech.addEventListener('change',()=>{rule.speech=speech.value;saveAnimationRules();});card.append(speech);
    const remove=document.createElement('button');remove.type='button';remove.className='rig-button';remove.textContent='Eliminar regla';remove.addEventListener('click',()=>{const index=getAnimationRules().findIndex(item=>item.id===rule.id);if(index>=0)getAnimationRules().splice(index,1);animationRuleRuns.delete(rule.id);saveAnimationRules();renderAnimationLogicStudio();});card.append(remove);
    list.append(card);
  }
  if(!rules.length){const empty=document.createElement('p');empty.className='editor-empty-note';empty.textContent='Aún no hay reglas especiales. Usa una receta rápida o crea la primera.';list.append(empty);}
  section.append(list);
  const note=document.createElement('p');note.className='editor-empty-note';note.textContent='Las reglas se guardan dentro del proyecto. Para usar una puerta u objeto propio, selecciónalo en el visor y márcalo como interactuable. Después escribe su nombre o etiqueta en OBJETIVO. En partida, usa Interactuar o E; Hablar o F.';section.append(note);
  toolPanel.append(section);
}
function renderHudPreview(){
  if(!gameHudPreview)return;
  const hud=getHudConfig(),testing=document.querySelector('.module.active')?.dataset.title==='Prueba';
  gameHudPreview.replaceChildren();
  gameHudPreview.className='game-hud-preview theme-'+hud.theme+' position-'+hud.position+(testing?' testing':'');
  gameHudPreview.style.setProperty('--hud-scale',String(hud.scale||1));
  for(const item of hud.buttons.filter(button=>button.enabled)){
    const button=document.createElement('button');button.type='button';button.className='game-hud-button';button.setAttribute('aria-label',item.label);
    const icon=document.createElement('span');icon.textContent=item.icon||'●';
    const label=document.createElement('small');label.textContent=item.label;
    button.append(icon,label);
    const action=item.id;
    if(testing&&['interact','talk'].includes(action)){
      const release=()=>playController.setInput(action,false);
      button.addEventListener('pointerdown',event=>{event.preventDefault();button.setPointerCapture?.(event.pointerId);playController.setInput(action,true);});
      button.addEventListener('pointerup',release);button.addEventListener('pointercancel',release);button.addEventListener('lostpointercapture',release);
    }else if(testing&&action==='inventory'){
      button.addEventListener('click',()=>{const items=projectStore.project.scene.inventory||[];say(items.length?'Inventario: '+items.map(entry=>entry.name).join(', '):'El inventario está vacío.');});
    }else if(testing&&action==='mission'){
      button.addEventListener('click',()=>{const missions=projectStore.project.scene.missions||[];say(missions.length?'Misiones: '+missions.map(entry=>entry.name+' ('+entry.status+')').join(', '):'No tienes misiones activas.');});
    }
    gameHudPreview.append(button);
  }
  gameHudPreview.hidden=gameHudPreview.children.length===0;
}
function renderHudStudio(){
  toolPanel.replaceChildren();
  const hud=getHudConfig();
  const intro=document.createElement('p');intro.className='human-section-note';intro.textContent='HUD PERSONALIZABLE · VISTA PREVIA EN EL VISOR';toolPanel.append(intro);
  const themeSection=document.createElement('section');themeSection.className='world-transform-panel';
  const themeTitle=document.createElement('p');themeTitle.className='human-section-note';themeTitle.textContent='ESTILO VISUAL';themeSection.append(themeTitle);
  const theme=document.createElement('select');theme.className='human-select';
  for(const [value,label] of [['steel','Acero táctico'],['arcane','Místico luminoso'],['minimal','Minimalista'],['neon','Neón urbano']]){const option=document.createElement('option');option.value=value;option.textContent=label;theme.append(option);}
  theme.value=hud.theme;theme.addEventListener('change',()=>{hud.theme=theme.value;saveHud();});
  themeSection.append(theme);toolPanel.append(themeSection);
  const layout=document.createElement('section');layout.className='world-transform-panel';
  const layoutTitle=document.createElement('p');layoutTitle.className='human-section-note';layoutTitle.textContent='DISTRIBUCIÓN';layout.append(layoutTitle);
  const position=document.createElement('select');position.className='human-select';
  for(const [value,label] of [['right','Lado derecho'],['left','Lado izquierdo'],['bottom','Parte inferior']]){const option=document.createElement('option');option.value=value;option.textContent=label;position.append(option);}
  position.value=hud.position;position.addEventListener('change',()=>{hud.position=position.value;saveHud();});
  layout.append(position);
  const scaleLabel=document.createElement('label');scaleLabel.className='world-transform-row';scaleLabel.textContent='Tamaño de botones';
  const scale=document.createElement('input');scale.type='range';scale.min='.75';scale.max='1.35';scale.step='.05';scale.value=String(hud.scale||1);
  const scaleOut=document.createElement('output');scaleOut.textContent=Number(scale.value).toFixed(2)+'×';
  scale.addEventListener('input',()=>{hud.scale=Number(scale.value);scaleOut.textContent=scale.value+'×';saveHud();});
  scaleLabel.append(scale,scaleOut);layout.append(scaleLabel);toolPanel.append(layout);
  const buttons=document.createElement('section');buttons.className='world-transform-panel';
  const buttonsTitle=document.createElement('p');buttonsTitle.className='human-section-note';buttonsTitle.textContent='BOTONES DEL JUGADOR';buttons.append(buttonsTitle);
  for(const item of hud.buttons){
    const row=document.createElement('div');row.className='hud-toggle-row';
    const check=document.createElement('input');check.type='checkbox';check.checked=!!item.enabled;check.setAttribute('aria-label','Mostrar '+item.label);
    check.addEventListener('change',()=>{item.enabled=check.checked;saveHud();});
    const icon=document.createElement('input');icon.className='hud-icon-input';icon.value=item.icon||'●';icon.maxLength=2;icon.setAttribute('aria-label','Icono de '+item.label);
    icon.addEventListener('change',()=>{item.icon=icon.value||'●';saveHud();});
    const name=document.createElement('input');name.className='human-select hud-name-input';name.value=item.label;name.maxLength=18;name.setAttribute('aria-label','Texto del botón');
    name.addEventListener('change',()=>{item.label=name.value.trim()||'Acción';saveHud();});
    row.append(check,icon,name);buttons.append(row);
  }
  toolPanel.append(buttons);
  const note=document.createElement('p');note.className='editor-empty-note';note.textContent='En Prueba, Interactuar y Hablar activan acciones del personaje; Inventario y Misiones muestran el estado de la partida.';toolPanel.append(note);
  renderHudPreview();
  function saveHud(){projectStore.project.scene.hud=hud;projectStore.saveLocal();renderHudPreview();}
}
const logicTemplates=[
  {id:'talk',name:'Personaje que habla',trigger:'player_near',condition:'has_character',action:'show_dialogue',target:'Personaje',speech:'Hola. ¿Qué necesitas?',hint:'Cuando el jugador se acerque, aparece el botón Hablar y se muestra el diálogo.'},
  {id:'door',name:'Abrir una puerta',trigger:'interact',condition:'has_key',action:'open_door',target:'Puerta principal',speech:'La puerta se abre.',hint:'Al interactuar, comprueba si el jugador tiene la llave y abre la puerta.'},
  {id:'pickup',name:'Recoger un objeto',trigger:'player_near',condition:'always',action:'pickup_item',target:'Objeto brillante',speech:'Objeto recogido.',hint:'Al acercarse, permite recoger el objeto y añadirlo al inventario.'},
  {id:'mission',name:'Iniciar una misión',trigger:'talk',condition:'mission_available',action:'start_mission',target:'Nueva misión',speech:'Tengo algo que pedirte.',hint:'Al hablar con el personaje, inicia una misión disponible.'}
];
function getLogicRecipes(){const sceneData=projectStore.project.scene;if(!Array.isArray(sceneData.logicRecipes))sceneData.logicRecipes=[];return sceneData.logicRecipes;}
function saveLogicRecipes(){projectStore.project.scene.logicRecipes=getLogicRecipes();projectStore.saveLocal();}
function runGameLogicRules(eventName,context={}){
  const sceneData=projectStore.project.scene;
  const inventory=Array.isArray(sceneData.inventory)?sceneData.inventory:(sceneData.inventory=[]);
  const missions=Array.isArray(sceneData.missions)?sceneData.missions:(sceneData.missions=[]);
  const now=performance.now();
  for(const recipe of getLogicRecipes()){
    if(recipe.enabled===false||recipe.trigger!==eventName)continue;
    const key='logic-'+recipe.id+'-time',last=animationRuleRuns.get(key)||0;
    if(now-last<Math.max(.5,Number(recipe.cooldown)||.8)*1000)continue;
    let target=findAnimationTarget({target:recipe.target||''},context.target);
    if(!target&&/personaje|character|npc|persona/i.test(recipe.target||''))target=model;
    const condition=recipe.condition||'always';
    if(condition==='has_character'&&!model)continue;
    if(condition==='has_key'&&!inventory.some(item=>/key|llave/i.test(item.name||'')))continue;
    if(condition==='has_item'&&!inventory.length)continue;
    if(condition==='mission_available'&&missions.some(item=>item.status==='active'&&(!recipe.target||item.name===recipe.target)))continue;
    if(recipe.target&&['open_door','pickup_item'].includes(recipe.action)&&!target)continue;
    let ran=false;
    if(recipe.action==='show_dialogue'){
      say(recipe.speech||('Hola. '+(recipe.target||'')));ran=true;
    }else if(recipe.action==='open_door'&&target){
      const pivot=target.getObjectByName?.('DoorPivot')||target;
      const from=pivot.rotation.y,to=from+(target.userData?.doorOpen?-Math.PI/2:Math.PI/2);
      target.userData.doorOpen=!target.userData.doorOpen;
      activeObjectTweens.push({object:pivot,root:target,from,to,elapsed:0,duration:.65});
      ran=true;
    }else if(recipe.action==='pickup_item'&&target&&target!==model){
      const name=target.userData?.worldName||target.name||recipe.target||'Objeto';
      inventory.push({id:'item-'+Date.now(),name,kind:'item'});
      target.parent?.remove(target);disposeModel(target);saveWorldObjects();
      say('Recogido: '+name+'. Inventario: '+inventory.length);ran=true;
    }else if(recipe.action==='start_mission'){
      const name=recipe.target||recipe.name||'Nueva misión';
      if(!missions.some(item=>item.name===name&&item.status==='active')){
        missions.push({id:'mission-'+Date.now(),name,status:'active',createdAt:Date.now()});
        say(recipe.speech||'Misión iniciada: '+name);ran=true;
      }
    }else if(recipe.action==='play_animation'){
      const motion=recipe.animation||'wave';
      const item=String(motion).startsWith('clip:')?(()=>{const clip=rigTools.clips[Number(String(motion).slice(5))];return clip?{id:motion,label:clip.name||'Animación',clip}:null;})():{id:'motion:'+motion,label:motion};
      if(item){ran=rigTools.play(item,false);if(ran&&playController.active)playController.lockFor(item.clip?.duration||Number(recipe.duration)||2.2);}
    }
    if(ran){animationRuleRuns.set(key,now);projectStore.saveLocal();}
  }
}
function logicText(recipe){
  const triggers={player_near:'el jugador se acerca',interact:'el jugador pulsa Interactuar',talk:'el jugador pulsa Hablar'};
  const conditions={always:'sin condición adicional',has_key:'si tiene la llave',has_character:'si el personaje está disponible',mission_available:'si hay una misión disponible',has_item:'si tiene el objeto requerido'};
  const actions={show_dialogue:'mostrar el diálogo',open_door:'abrir la puerta',pickup_item:'recoger el objeto',start_mission:'iniciar la misión',play_animation:'reproducir una animación',};
  return 'CUANDO '+(triggers[recipe.trigger]||recipe.trigger)+' · COMPROBAR '+(conditions[recipe.condition]||recipe.condition)+' · HACER '+(actions[recipe.action]||recipe.action)+' → '+(recipe.target||'elemento');
}
function renderLogicStudio(){
  toolPanel.replaceChildren();
  const intro=document.createElement('p');intro.className='human-section-note';intro.textContent='GAME LOGIC · CONECTA PIEZAS, NO ESCRIBAS CÓDIGO';toolPanel.append(intro);
  const helper=document.createElement('section');helper.className='world-transform-panel logic-helper';
  const helperTitle=document.createElement('p');helperTitle.className='human-section-note';helperTitle.textContent='ASISTENTE DE LÓGICA';helper.append(helperTitle);
  const helperText=document.createElement('p');helperText.className='editor-empty-note';helperText.textContent='Cuéntale qué quieres que ocurra. La ayuda local lo convierte en una receta editable.';helper.append(helperText);
  const prompt=document.createElement('input');prompt.className='human-select';prompt.placeholder='Ej.: quiero que una persona me hable';helper.append(prompt);
  const suggest=document.createElement('button');suggest.type='button';suggest.className='rig-button';suggest.textContent='Crear lógica sencilla';
  suggest.addEventListener('click',()=>{
    const text=prompt.value.toLowerCase();
    let template=logicTemplates[0];
    if(/puerta|abrir|llave/.test(text))template=logicTemplates[1];
    else if(/recoger|tomar|objeto|inventario/.test(text))template=logicTemplates[2];
    else if(/misión|mision|encargo|tarea/.test(text))template=logicTemplates[3];
    const recipe={...template,id:template.id+'-'+Date.now(),name:template.name,target:prompt.value.trim()||template.target};
    getLogicRecipes().push(recipe);saveLogicRecipes();renderLogicStudio();
  });helper.append(suggest);toolPanel.append(helper);
  const templates=document.createElement('section');templates.className='world-transform-panel';
  const templateTitle=document.createElement('p');templateTitle.className='human-section-note';templateTitle.textContent='RECETAS RÁPIDAS';templates.append(templateTitle);
  for(const item of logicTemplates){const button=document.createElement('button');button.type='button';button.className='rig-button';button.textContent='+ '+item.name;button.addEventListener('click',()=>{getLogicRecipes().push({...item,id:item.id+'-'+Date.now()});saveLogicRecipes();renderLogicStudio();});templates.append(button);}
  toolPanel.append(templates);
  const recipes=getLogicRecipes();
  const list=document.createElement('section');list.className='world-transform-panel';
  const listTitle=document.createElement('p');listTitle.className='human-section-note';listTitle.textContent='TU PUZLE DE REGLAS · '+recipes.length;list.append(listTitle);
  if(!recipes.length){const empty=document.createElement('p');empty.className='editor-empty-note';empty.textContent='Todavía no hay reglas. Elige una receta o describe lo que quieres crear.';list.append(empty);}
  for(const recipe of recipes){
    const card=document.createElement('article');card.className='logic-recipe-card';
    const name=document.createElement('strong');name.textContent=recipe.name;card.append(name);
    const selects=[
      {label:'CUANDO',key:'trigger',options:[['player_near','Jugador se acerca'],['interact','Pulsa Interactuar'],['talk','Pulsa Hablar']]},
      {label:'SI',key:'condition',options:[['always','Siempre'],['has_key','Tiene la llave'],['has_character','Personaje disponible'],['mission_available','Misión disponible'],['has_item','Tiene el objeto']]},
      {label:'ENTONCES',key:'action',options:[['show_dialogue','Mostrar diálogo'],['open_door','Abrir puerta'],['pickup_item','Recoger objeto'],['start_mission','Iniciar misión'],['play_animation','Reproducir animación']]}
    ];
    for(const field of selects){const label=document.createElement('label');label.className='logic-select-row';const span=document.createElement('span');span.textContent=field.label;const select=document.createElement('select');select.className='human-select';for(const [value,title] of field.options){const option=document.createElement('option');option.value=value;option.textContent=title;select.append(option);}select.value=recipe[field.key];select.addEventListener('change',()=>{recipe[field.key]=select.value;saveLogicRecipes();summary.textContent=logicText(recipe);});label.append(span,select);card.append(label);}
    const target=document.createElement('input');target.className='human-select';target.value=recipe.target||'';target.placeholder='¿Sobre quién o qué actúa?';target.addEventListener('change',()=>{recipe.target=target.value;saveLogicRecipes();summary.textContent=logicText(recipe);});card.append(target);
    const speech=document.createElement('textarea');speech.className='human-select logic-speech';speech.value=recipe.speech||'';speech.placeholder='Texto que verá o escuchará el jugador';speech.addEventListener('change',()=>{recipe.speech=speech.value;saveLogicRecipes();});card.append(speech);
    const summary=document.createElement('p');summary.className='logic-summary';summary.textContent=logicText(recipe);card.append(summary);
    const remove=document.createElement('button');remove.type='button';remove.className='rig-button';remove.textContent='Quitar esta regla';remove.addEventListener('click',()=>{const index=getLogicRecipes().findIndex(item=>item.id===recipe.id);if(index>=0)getLogicRecipes().splice(index,1);saveLogicRecipes();renderLogicStudio();});card.append(remove);list.append(card);
  }
  toolPanel.append(list);
  const note=document.createElement('p');note.className='editor-empty-note';note.textContent='Las reglas activas se ejecutan durante la prueba en tercera persona. Las acciones disponibles son diálogo, puertas, recogida de objetos, misiones y animaciones.';toolPanel.append(note);
}

function renderScenePanel(){
  toolPanel.replaceChildren();
  const intro=document.createElement('p');intro.className='human-section-note';intro.textContent='ESCENARIOS 3D · FONDOS CC0';toolPanel.append(intro);
  const actor=document.createElement('section');actor.className='world-actor-panel';
  const actorTitle=document.createElement('strong');actorTitle.textContent='PERSONAJE ACTIVO EN ESTE MUNDO';actor.append(actorTitle);
  const actorNote=document.createElement('p');actorNote.textContent=model?'El personaje que editas es el mismo objeto 3D que vive en este escenario. Cambios de cuerpo, vestuario y animación se aplican sobre esta instancia.':'Todavía no hay personaje en el mundo. Crea uno desde Personajes o importa un modelo para convertirlo en el actor de este escenario.';actor.append(actorNote);
  const actorActions=document.createElement('div');actorActions.className='world-actor-actions';
  const editActor=document.createElement('button');editActor.type='button';editActor.className='rig-button';editActor.textContent='Editar personaje';editActor.addEventListener('click',()=>activateModule('Personajes'));
  const focusActor=document.createElement('button');focusActor.type='button';focusActor.className='rig-button';focusActor.textContent='Centrar en el mundo';focusActor.disabled=!model;focusActor.addEventListener('click',()=>{if(!model)return;const bounds=new THREE.Box3().setFromObject(model),center=bounds.getCenter(new THREE.Vector3());controls.target.copy(center);camera.position.copy(center).add(new THREE.Vector3(3.2,1.9,4.2));controls.update();});
  const animateActor=document.createElement('button');animateActor.type='button';animateActor.className='rig-button';animateActor.textContent='Abrir animaciones';animateActor.addEventListener('click',()=>activateModule('Animación'));
  actorActions.append(editActor,focusActor,animateActor);actor.append(actorActions);toolPanel.append(actor);
  const build=document.createElement('section');build.className='world-transform-panel';
  const buildTitle=document.createElement('p');buildTitle.className='human-section-note';buildTitle.textContent='CONSTRUCCIÓN · PROTOTIPADO DEL MUNDO';build.append(buildTitle);
  const buildNote=document.createElement('p');buildNote.className='editor-empty-note';buildNote.textContent='Coloca elementos, selecciónalos en el visor y ajusta su posición, giro y escala. Los cambios se guardan en el proyecto.';build.append(buildNote);
  const palette=document.createElement('div');palette.className='world-build-palette';
  for(const [type,label] of [['terrain','Terreno'],['hill','Colina'],['slope','Pendiente'],['trail','Sendero'],['road','Calle'],['sidewalk','Acera'],['plaza','Plaza'],['building','Edificio moderno'],['house','Casa residencial'],['tower','Torre de oficinas'],['wall','Muro'],['platform','Plataforma'],['tree','Árbol'],['broadleaf','Árbol frondoso'],['palm','Palmera'],['pine','Pino'],['bush','Arbusto'],['fern','Helecho'],['grass-clump','Mata de hierba'],['flower','Flor silvestre'],['vegetation-patch','Macizo vegetal'],['light','Luz'],['crosswalk','Paso peatonal'],['curb','Bordillo'],['streetlamp','Farola'],['bench','Banco'],['bin','Papelera'],['sign','Señal'],['lake','Lago'],['river','Río'],['fountain','Fuente'],['puddle','Charco'],['beach','Playa'],['shoreline','Orilla'],['rock','Rocas']]){
    const button=document.createElement('button');button.type='button';button.className='rig-button';button.textContent='+ '+label;button.addEventListener('click',()=>makeWorldObject(type));palette.append(button);
  }
  build.append(palette);
  const clear=document.createElement('button');clear.type='button';clear.className='rig-button';clear.textContent='Vaciar objetos de prototipo';clear.addEventListener('click',()=>{selectWorldObject(null);for(const object of [...worldObjectsRoot.children]){worldObjectsRoot.remove(object);disposeModel(object);}saveWorldObjects();say('Elementos de prototipo retirados.');});build.append(clear);toolPanel.append(build);
  restoreWorldObjects();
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
        rememberLocalResource({name:item.name,format:'GLB',size:bytes.byteLength,category:'environment',categoryLabel:'Escenario integrado',storageKey:item.file});
        projectStore.project.scene.environment={name:item.name,url:item.url,file:item.file,license:item.license,bundled:true};projectStore.saveLocal();
        renderEnvironmentTransformControls();if(model)fit(model);say('Escenario cargado: '+item.name);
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
      await cacheEnvironment(file.name,file);
      rememberLocalResource({name:file.name,format:file.name.split('.').pop().toUpperCase(),size:file.size,category:'environment',categoryLabel:'Escenario importado',storageKey:file.name});
      projectStore.project.scene.environment={name:file.name,file:file.name,license:'Importación local',local:true};projectStore.saveLocal();
      renderEnvironmentTransformControls();if(model)fit(model);say('Escenario local cargado: '+file.name);
    }catch(error){console.error(error);say('No se pudo importar ese escenario GLB.');}
    finally{localInput.value='';}
  };
  const more=document.createElement('p');more.className='editor-empty-note';more.textContent='6 escenarios CC0 incluidos en los recursos de Sword Sexi Studio. Se descargan una vez y quedan guardados en este navegador para reutilizarlos incluso sin conexión.';
  toolPanel.append(more);
  const remove=document.createElement('button');remove.type='button';remove.className='rig-button';remove.textContent='Quitar escenario';remove.addEventListener('click',()=>{if(environmentRoot){scene.remove(environmentRoot);disposeModel(environmentRoot);environmentRoot=null;projectStore.project.scene.environment=null;projectStore.saveLocal();renderEnvironmentTransformControls();say('Escenario retirado.');}});toolPanel.append(remove);
  renderEnvironmentTransformControls();
}

function renderThirdPersonStudio(){
  if(gamePlayOverlay)gamePlayOverlay.hidden=!playController.active;
  toolPanel.replaceChildren();
  const intro=document.createElement('p');intro.className='human-section-note';intro.textContent='PRUEBA DE JUEGO · TERCERA PERSONA';toolPanel.append(intro);
  const note=document.createElement('p');note.className='editor-empty-note';note.textContent='Joystick analógico para moverte, botón de salto y alternancia ANDAR / CORRER. Pulsa ↔ HUD para recolocar los controles y guardar su posición. También puedes usar WASD, espacio y Shift.';toolPanel.append(note);
  const start=document.createElement('button');start.type='button';start.className='rig-button';start.textContent=playController.active?'■ Terminar prueba':'▶ Iniciar prueba';
  start.addEventListener('click',()=>{try{if(playController.active){playController.stop();resetJoystick();gamePlayOverlay.classList.remove('hud-edit-mode');hudEditMode=false;gamePlayOverlay.hidden=true;gameHudPreview.hidden=true;start.textContent='▶ Iniciar prueba';}else{animationRuleRuns.clear();playController.start(model);gamePlayOverlay.hidden=false;applyHudLayout();renderHudPreview();start.textContent='■ Terminar prueba';}}catch(error){say(error.message||'No se pudo iniciar la prueba.');}});
  toolPanel.append(start);
  const status=document.createElement('p');status.className='editor-empty-note';status.textContent='El HUD se puede mover y guardar. El joystick controla dirección y velocidad; ANDAR / CORRER cambia el ritmo sin mantener pulsado el botón.';toolPanel.append(status);
}

function getSceneStudioConfig(){
  const sceneData=projectStore.project.scene;
  if(!sceneData.studio||typeof sceneData.studio!=='object')sceneData.studio={exposure:1.05,hemi:2,key:2.5,fill:1,background:'#171b1e',fog:false,fogColor:'#87949a',fogDensity:.018,cameraPreset:'third',cycleEnabled:false,cycleRunning:false,timeOfDay:14,windStrength:.35};
  if(sceneData.studio.cycleEnabled===undefined)sceneData.studio.cycleEnabled=false;
  if(sceneData.studio.timeOfDay===undefined)sceneData.studio.timeOfDay=14;
  if(sceneData.studio.windStrength===undefined)sceneData.studio.windStrength=.35;
  if(sceneData.studio.cycleRunning===undefined)sceneData.studio.cycleRunning=false;
  return sceneData.studio;
}
function applySceneStudioConfig(){
  const config=getSceneStudioConfig();
  renderer.toneMappingExposure=Number(config.exposure)||1.05;
  hemi.intensity=Number(config.hemi)||0;
  key.intensity=Number(config.key)||0;
  fill.intensity=Number(config.fill)||0;
  if(config.cycleEnabled){
    const hour=Number(config.timeOfDay)||0;
    const angle=(hour/24)*Math.PI*2-Math.PI/2;
    const sunHeight=Math.sin(angle);
    const daylight=THREE.MathUtils.clamp((sunHeight+.12)/.82,0,1);
    const warmth=THREE.MathUtils.clamp(1-Math.abs(hour-12)/7,0,1);
    key.position.set(Math.cos(angle)*8,Math.max(.7,sunHeight*9),Math.sin(angle)*8);
    key.color.setRGB(1,.72+.22*daylight,.52+.43*daylight);
    key.intensity=(Number(config.key??2.5))*(.12+daylight*.88);
    hemi.intensity=(Number(config.hemi??2))*(.28+daylight*.72);
    fill.intensity=(Number(config.fill??1))*(.35+daylight*.65);
    const night=new THREE.Color('#111b2c'),dawn=new THREE.Color('#b98268'),day=new THREE.Color(config.background||'#91b4c4');
    const sky=night.clone().lerp(dawn,warmth*.5).lerp(day,daylight);
    scene.background=sky;
  }else{
    hemi.intensity=Number(config.hemi)||0;key.intensity=Number(config.key)||0;fill.intensity=Number(config.fill)||0;
    scene.background=new THREE.Color(config.background||'#171b1e');
  }
  scene.fog=config.fog?new THREE.FogExp2(config.fogColor||'#87949a',Number(config.fogDensity)||.018):null;
}
function renderSceneStudio(){
  toolPanel.replaceChildren();
  const config=getSceneStudioConfig();
  const intro=document.createElement('p');intro.className='human-section-note';intro.textContent='SCENE STUDIO · CÁMARA, LUZ Y ATMÓSFERA';toolPanel.append(intro);
  const cameraSection=document.createElement('section');cameraSection.className='world-transform-panel';
  const cameraTitle=document.createElement('p');cameraTitle.className='human-section-note';cameraTitle.textContent='CÁMARA DE ESCENA';cameraSection.append(cameraTitle);
  const preset=document.createElement('select');preset.className='human-select';
  for(const [value,label] of [['third','Tercera persona'],['cinematic','Cinemática'],['close','Primer plano'],['wide','Gran angular']]){const option=document.createElement('option');option.value=value;option.textContent=label;preset.append(option);}
  preset.value=config.cameraPreset||'third';
  preset.addEventListener('change',()=>{config.cameraPreset=preset.value;const target=controls.target.clone();let direction,distance,fov;if(preset.value==='cinematic'){direction=new THREE.Vector3(5,2.4,7).normalize();distance=7;fov=34;}else if(preset.value==='close'){direction=new THREE.Vector3(0,1.2,4).normalize();distance=2.8;fov=38;}else if(preset.value==='wide'){direction=new THREE.Vector3(5,3.5,7).normalize();distance=11;fov=58;}else{direction=new THREE.Vector3(4.2,2.7,5.2).normalize();distance=6;fov=42;}camera.position.copy(target).add(direction.multiplyScalar(distance));camera.fov=fov;camera.updateProjectionMatrix();controls.update();save();});
  cameraSection.append(preset);
  const fovRow=document.createElement('label');fovRow.className='world-transform-row';const fovLabel=document.createElement('span');fovLabel.textContent='Campo de visión';const fov=document.createElement('input');fov.type='range';fov.min='25';fov.max='75';fov.step='1';fov.value=String(camera.fov);const fovOut=document.createElement('output');fovOut.textContent=Math.round(camera.fov)+'°';fov.addEventListener('input',()=>{camera.fov=Number(fov.value);camera.updateProjectionMatrix();fovOut.textContent=fov.value+'°';config.fov=camera.fov;save();});fovRow.append(fovLabel,fov,fovOut);cameraSection.append(fovRow);toolPanel.append(cameraSection);
  const lightSection=document.createElement('section');lightSection.className='world-transform-panel';const lightTitle=document.createElement('p');lightTitle.className='human-section-note';lightTitle.textContent='ILUMINACIÓN';lightSection.append(lightTitle);
  const addRange=(parent,label,keyName,min,max,step,unit='')=>{const row=document.createElement('label');row.className='world-transform-row';const title=document.createElement('span');title.textContent=label;const input=document.createElement('input');input.type='range';input.min=String(min);input.max=String(max);input.step=String(step);input.value=String(config[keyName]);const output=document.createElement('output');output.textContent=Number(input.value).toFixed(2)+unit;input.addEventListener('input',()=>{config[keyName]=Number(input.value);output.textContent=Number(input.value).toFixed(2)+unit;applySceneStudioConfig();save();});row.append(title,input,output);parent.append(row);};
  addRange(lightSection,'Exposición','exposure',.4,2,.05);addRange(lightSection,'Luz ambiental','hemi',0,4,.1);addRange(lightSection,'Luz principal','key',0,5,.1);addRange(lightSection,'Luz de relleno','fill',0,3,.1);toolPanel.append(lightSection);
  const nature=document.createElement('section');nature.className='world-transform-panel';
  const natureTitle=document.createElement('p');natureTitle.className='human-section-note';natureTitle.textContent='CICLO NATURAL Y VIENTO';nature.append(natureTitle);
  const cycleRow=document.createElement('label');cycleRow.className='world-transform-row';const cycleCheck=document.createElement('input');cycleCheck.type='checkbox';cycleCheck.checked=!!config.cycleEnabled;const cycleLabel=document.createElement('span');cycleLabel.textContent='Activar ciclo día y noche';cycleCheck.addEventListener('change',()=>{config.cycleEnabled=cycleCheck.checked;timeInput.disabled=!config.cycleEnabled;autoCheck.disabled=!config.cycleEnabled;if(!config.cycleEnabled)config.cycleRunning=false;autoCheck.checked=!!config.cycleRunning;applySceneStudioConfig();save();});cycleRow.append(cycleCheck,cycleLabel);nature.append(cycleRow);
  const autoRow=document.createElement('label');autoRow.className='world-transform-row';const autoCheck=document.createElement('input');autoCheck.type='checkbox';autoCheck.checked=!!config.cycleRunning;autoCheck.disabled=!config.cycleEnabled;const autoLabel=document.createElement('span');autoLabel.textContent='Avanzar el tiempo automáticamente';autoCheck.addEventListener('change',()=>{config.cycleRunning=autoCheck.checked;save();});autoRow.append(autoCheck,autoLabel);nature.append(autoRow);
  const timeRow=document.createElement('label');timeRow.className='world-transform-row';const timeLabel=document.createElement('span');timeLabel.textContent='Hora del día';const timeInput=document.createElement('input');timeInput.type='range';timeInput.min='0';timeInput.max='23.9';timeInput.step='.1';timeInput.value=String(config.timeOfDay??14);timeInput.disabled=!config.cycleEnabled;const timeOutput=document.createElement('output');const formatHour=value=>{const h=Math.floor(value),m=Math.round((value-h)*60);return String(h).padStart(2,'0')+':'+String(m).padStart(2,'0');};timeOutput.textContent=formatHour(Number(timeInput.value));timeInput.addEventListener('input',()=>{config.timeOfDay=Number(timeInput.value);timeOutput.textContent=formatHour(config.timeOfDay);applySceneStudioConfig();save();});timeRow.append(timeLabel,timeInput,timeOutput);nature.append(timeRow);
  const windRow=document.createElement('label');windRow.className='world-transform-row';const windLabel=document.createElement('span');windLabel.textContent='Fuerza del viento';const windInput=document.createElement('input');windInput.type='range';windInput.min='0';windInput.max='1';windInput.step='.05';windInput.value=String(config.windStrength??.35);const windOutput=document.createElement('output');windOutput.textContent=Math.round(Number(windInput.value)*100)+'%';windInput.addEventListener('input',()=>{config.windStrength=Number(windInput.value);windOutput.textContent=Math.round(config.windStrength*100)+'%';save();});windRow.append(windLabel,windInput,windOutput);nature.append(windRow);toolPanel.append(nature);
  const atmosphere=document.createElement('section');atmosphere.className='world-transform-panel';const atmosphereTitle=document.createElement('p');atmosphereTitle.className='human-section-note';atmosphereTitle.textContent='AMBIENTE';atmosphere.append(atmosphereTitle);
  const backgroundLabel=document.createElement('label');backgroundLabel.className='human-field-label';backgroundLabel.textContent='Color de fondo';const background=document.createElement('input');background.type='color';background.value=config.background||'#171b1e';background.addEventListener('input',()=>{config.background=background.value;applySceneStudioConfig();save();});atmosphere.append(backgroundLabel,background);
  const fogRow=document.createElement('label');fogRow.className='world-transform-row';const fogCheck=document.createElement('input');fogCheck.type='checkbox';fogCheck.checked=!!config.fog;const fogLabel=document.createElement('span');fogLabel.textContent='Activar niebla ambiental';fogCheck.addEventListener('change',()=>{config.fog=fogCheck.checked;fogColor.disabled=!config.fog;fogDensity.disabled=!config.fog;applySceneStudioConfig();save();});fogRow.append(fogCheck,fogLabel);atmosphere.append(fogRow);
  const fogColor=document.createElement('input');fogColor.type='color';fogColor.value=config.fogColor||'#87949a';fogColor.disabled=!config.fog;fogColor.addEventListener('input',()=>{config.fogColor=fogColor.value;applySceneStudioConfig();save();});atmosphere.append(fogColor);
  const fogDensity=document.createElement('input');fogDensity.type='range';fogDensity.min='.002';fogDensity.max='.08';fogDensity.step='.001';fogDensity.value=String(config.fogDensity||.018);fogDensity.disabled=!config.fog;fogDensity.addEventListener('input',()=>{config.fogDensity=Number(fogDensity.value);applySceneStudioConfig();save();});atmosphere.append(fogDensity);toolPanel.append(atmosphere);
  const reset=document.createElement('button');reset.type='button';reset.className='rig-button';reset.textContent='Restablecer cámara, luz y ambiente';reset.addEventListener('click',()=>{projectStore.project.scene.studio={exposure:1.05,hemi:2,key:2.5,fill:1,background:'#171b1e',fog:false,fogColor:'#87949a',fogDensity:.018,cameraPreset:'third',cycleEnabled:false,cycleRunning:false,timeOfDay:14,windStrength:.35};camera.position.set(4.2,2.7,5.2);camera.fov=42;camera.updateProjectionMatrix();controls.target.set(0,1,0);controls.update();applySceneStudioConfig();save();renderSceneStudio();});toolPanel.append(reset);
  function save(){projectStore.project.scene.studio=config;projectStore.project.scene.camera={position:camera.position.toArray(),target:controls.target.toArray(),fov:camera.fov};projectStore.saveLocal();}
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
          rememberLocalResource({id, name:entry.fileName,format:'GLB',size:entry.fileBlob.size,category:'animation',categoryLabel:'Animación'});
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
      rememberLocalResource({id, name:file.name,format:file.name.split('.').pop().toUpperCase(),size:file.size,category:'animation',categoryLabel:'Animación'});
      totalClips+=rigTools.addExternalClips(clips,file.name.replace(/\.[^.]+$/,''));
    }catch(error){console.warn('No se pudo importar '+file.name,error);}

  }
  if(totalClips){
    projectStore.setAnimationAssets(assets);
    say(totalClips+' animación(es) añadida(s) y guardada(s) dentro de Sword Sexi Studio.');
    if(document.querySelector('.module.active')?.dataset.title==='Animación'){rigTools.render('animation');renderAnimationLogicStudio();}
  }else say('No se encontraron clips válidos en los archivos seleccionados.');
  animationInput.value='';
};
function activateModule(title){
  const button=[...document.querySelectorAll('.module')].find(item=>item.dataset.title===title);
  if(button)button.click();
}
const WORKSPACE_STATE_KEY='sword-studio.workspace-state.v1';
function readWorkspaceStates(){try{const value=JSON.parse(localStorage.getItem(WORKSPACE_STATE_KEY)||'{}');return value&&typeof value==='object'?value:{};}catch{return {};}}
function activePanelScroller(){
  if(!toolPanel.hidden)return toolPanel;
  if(!catalogHost.hidden)return catalogHost;
  const dock=document.querySelector('#characterDock');
  if(!dock.hidden)return dock;
  return leftPanel;
}
function saveWorkspaceState(title=document.querySelector('.module.active')?.dataset.title){
  if(!title)return;
  const states=readWorkspaceStates(),scroller=activePanelScroller();
  states[title]={scrollTop:scroller?.scrollTop||0,search:assetSearch?.value||'',humanSection,updatedAt:Date.now()};
  try{localStorage.setItem(WORKSPACE_STATE_KEY,JSON.stringify(states));}catch{}
}
function restoreWorkspaceState(title){
  const state=readWorkspaceStates()[title];
  if(!state)return;
  if(typeof state.search==='string'&&assetSearch)assetSearch.value=state.search;
  if(typeof state.humanSection==='string'&&['Personajes','Personalización','Vestuario'].includes(title))humanSection=state.humanSection;
}
const moduleMoreToggle=document.querySelector('#moduleMoreToggle');
const moduleMoreMenu=document.querySelector('#moduleMoreMenu');
moduleMoreToggle?.addEventListener('click',()=>{
  const open=moduleMoreMenu.hidden;
  moduleMoreMenu.hidden=!open;
  moduleMoreToggle.setAttribute('aria-expanded',String(open));
  moduleMoreToggle.classList.toggle('active',open);
});
document.addEventListener('pointerdown',event=>{
  if(moduleMoreMenu&&!moduleMoreMenu.hidden&&!event.target.closest('.module-more')){
    moduleMoreMenu.hidden=true;moduleMoreToggle?.setAttribute('aria-expanded','false');
    const active=document.querySelector('.module.active')?.dataset.title||'Personajes';
    moduleMoreToggle?.classList.toggle('active',!['Personajes','Vestuario','Animación','Mundos'].includes(active));
  }
});
document.querySelectorAll('.module').forEach(b=>b.onclick=()=>{
  saveWorkspaceState();
  document.querySelectorAll('.module').forEach(x=>x.classList.toggle('active',x===b));
  const title=b.dataset.title;
  const primaryTitles=['Personajes','Vestuario','Animación','Mundos'];
  moduleMoreToggle?.classList.toggle('active',!primaryTitles.includes(title));
  if(moduleMoreMenu)moduleMoreMenu.hidden=true;
  moduleMoreToggle?.setAttribute('aria-expanded','false');
  b.scrollIntoView?.({behavior:'smooth',block:'nearest',inline:'nearest'});
  document.querySelector('#assetPanel')?.classList.remove('mobile-open');
  document.querySelector('#inspector')?.classList.remove('mobile-open');
  restoreWorkspaceState(title);
  document.querySelector('#panelTitle').textContent=title;
  if(playController.active){playController.stop();if(gamePlayOverlay)gamePlayOverlay.hidden=true;}
  if(gameHudPreview)gameHudPreview.hidden=!['HUD','Prueba'].includes(title);
  if(gamePlayOverlay){gamePlayOverlay.hidden=title!=='Prueba';const customActions=getHudConfig().buttons.some(item=>item.enabled&&['interact','talk'].includes(item.id));gamePlayOverlay.classList.toggle('has-custom-hud',title==='Prueba'&&customActions);}
  const characterMode=['Personajes','Personalización','Vestuario'].includes(title);
  document.querySelector('#characterDock').hidden=!characterMode;
  humanEditorSection.hidden=(!humanSession&&title!=='Vestuario')||!characterMode;
  document.querySelector('#createCharacterBtn').hidden=title!=='Personajes'||!!humanSession;
  document.querySelector('.starter-label').hidden=title!=='Personajes'||!!humanSession;
  document.querySelector('.panel-search').hidden=!['Personalización','Vestuario'].includes(title);
  toolPanel.hidden=true;catalogHost.hidden=true;emptyLibrary.hidden=true;
  if(title==='Personajes'){
    if(humanSession)renderHumanEditor();
    else {document.querySelector('#createCharacterBtn').hidden=false;document.querySelector('.starter-label').hidden=false;}
  }else if(title==='Personalización'){
    if(humanSession)renderHumanEditor();
    catalogHost.hidden=true;
  }else if(title==='Vestuario'){
    renderHumanEditor();
    catalogHost.hidden=true;
  }else if(title==='Animación')showToolPanel('animation');
  else if(title==='Mundos')showToolPanel('scene');
  else if(title==='Escenas')showToolPanel('scene-studio');
  else if(title==='Prueba'){renderHudPreview();showToolPanel('third-person');}
  else if(title==='Lógica')showToolPanel('logic');
  else if(title==='HUD')showToolPanel('hud');
  else if(title==='Recursos')showResourcePanel();
  else if(title==='Controles'){applyControlSettings();renderControlStudio();}
  if(window.innerWidth<=760){setLeftPanelOpen(true);}
  requestAnimationFrame(()=>{const scroller=activePanelScroller();const saved=readWorkspaceStates()[title];if(scroller&&saved)scroller.scrollTop=Math.max(0,Number(saved.scrollTop)||0);});
});

let workspaceSaveQueued=false;
function queueWorkspaceSave(){
  if(workspaceSaveQueued)return;
  workspaceSaveQueued=true;
  requestAnimationFrame(()=>{workspaceSaveQueued=false;saveWorkspaceState();});
}
[document.querySelector('#characterDock'),catalogHost,toolPanel].forEach(element=>element?.addEventListener('scroll',queueWorkspaceSave,{passive:true}));
assetSearch.addEventListener('input',()=>{if(!catalogHost.hidden)renderAppearanceCatalog(catalogHost,assetSearch.value,catalogMode);queueWorkspaceSave();});
const savedCamera=projectStore.project.scene.camera;
const savedStudio=projectStore.project.scene.studio;
if(savedCamera?.position?.length===3){camera.position.fromArray(savedCamera.position);if(savedCamera.target?.length===3)controls.target.fromArray(savedCamera.target);if(Number.isFinite(savedCamera.fov))camera.fov=savedCamera.fov;camera.updateProjectionMatrix();controls.update();}
if(savedStudio)applySceneStudioConfig();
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
if(savedEnvironment?.local&&savedEnvironment?.file){
  (async()=>{try{const blob=await readCachedEnvironment(savedEnvironment.file);if(!blob)return;const gltf=await new GLTFLoader().parseAsync(await blob.arrayBuffer(),'');environmentRoot=gltf.scene;environmentRoot.name='Fondo · '+(savedEnvironment.name||'Escenario guardado');scene.add(environmentRoot);applySavedEnvironmentTransform(environmentRoot,savedEnvironment);}catch(error){console.warn('No se pudo restaurar el escenario local.',error);}})();
}
if(savedEnvironment?.url){
  (async()=>{
    try{
      let bytes;
      const cached=savedEnvironment.file?await readCachedEnvironment(savedEnvironment.file):null;
      if(cached)bytes=await cached.arrayBuffer();
      else{const response=await fetch(savedEnvironment.url);if(!response.ok)throw new Error('HTTP '+response.status);const blob=await response.blob();bytes=await blob.arrayBuffer();if(savedEnvironment.file)await cacheEnvironment(savedEnvironment.file,blob);}
      const gltf=await new GLTFLoader().parseAsync(bytes,'');
      environmentRoot=gltf.scene;environmentRoot.name='Fondo · '+(savedEnvironment.name||'Escenario guardado');scene.add(environmentRoot);applySavedEnvironmentTransform(environmentRoot,savedEnvironment);
    }catch(error){console.warn('No se pudo restaurar el escenario guardado.',error);}
  })();
}
document.querySelectorAll('.view-tab').forEach(b=>b.onclick=()=>{document.querySelectorAll('.view-tab').forEach(x=>x.classList.toggle('active',x===b));const target=controls.target.clone(),distance=Math.max(controls.getDistance(),3);const v=b.dataset.view;let direction;if(v==='front')direction=new THREE.Vector3(0,0,1);else if(v==='side')direction=new THREE.Vector3(1,0,0);else if(v==='back')direction=new THREE.Vector3(0,0,-1);else if(v==='top')direction=new THREE.Vector3(0,1,0);else if(v==='bottom')direction=new THREE.Vector3(0,-1,0);else direction=new THREE.Vector3(4.2,2.7,5.2).normalize();camera.position.copy(target).add(direction.multiplyScalar(distance));camera.up=(v==='top'||v==='bottom')?new THREE.Vector3(0,0,-1):new THREE.Vector3(0,1,0);controls.update()});

let worldWaterClock=0,dayNightAccumulator=0;
const clock=new THREE.Clock();
function loop(){requestAnimationFrame(loop);const delta=Math.min(clock.getDelta(),.05);updateWorldWater(delta);updateAnimationObjectTweens(delta);if(playController.active)playController.update(delta);else controls.update();rigTools.update(delta);renderer.render(scene,camera)}loop();stats();