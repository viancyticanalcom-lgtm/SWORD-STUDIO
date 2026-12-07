import { ProjectStore } from './project-store.js';
import { CharacterEditor } from './character-editor.js';
import { RigAnimationController } from './rig-animation.js';
import { loadHumanBase } from './human-base.js';
import { TATTOO_DESIGNS, TATTOO_ZONES } from './tattoo-engine.js';
import { renderAppearanceCatalog } from './appearance-library.js';
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { OrbitControls } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js';
import { OBJLoader } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/OBJLoader.js';
import { GLTFExporter } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/exporters/GLTFExporter.js';
const projectStore=new ProjectStore();
const characterEditor=new CharacterEditor(document.querySelector('#characterControls'), values=>projectStore.setCharacterState(values));
const host=document.querySelector('#viewport'),scene=new THREE.Scene();scene.background=new THREE.Color(0x171b1e);
const camera=new THREE.PerspectiveCamera(42,1,.01,1000);camera.position.set(4.2,2.7,5.2);
const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;host.prepend(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xc9d5df,0x30343a,2));const key=new THREE.DirectionalLight(0xf2f5f7,2.5);key.position.set(4,7,5);scene.add(key);const fill=new THREE.DirectionalLight(0x8ca8bd,1);fill.position.set(-5,3,-4);scene.add(fill);
const grid=new THREE.GridHelper(12,24,0x485158,0x30373c);scene.add(grid);const axes=new THREE.AxesHelper(.75);axes.position.y=.01;scene.add(axes);
const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.075;controls.rotateSpeed=.85;controls.autoRotateSpeed=1.5;controls.enableRotate=true;controls.enableZoom=true;controls.enablePan=true;controls.minPolarAngle=0;controls.maxPolarAngle=Math.PI;controls.minDistance=.15;controls.maxDistance=100;controls.target.set(0,1,0);
let model=null,timer,humanSession=null,humanSection='body',environmentRoot=null;const toast=document.querySelector('#toast');
const toolPanel=document.querySelector('#toolPanel');
const rigTools=new RigAnimationController(THREE,toolPanel,scene,say,pose=>projectStore.setRigPose(pose));
rigTools.setViewport(renderer.domElement,camera);
const MODEL_DB='sword-studio-assets';
function openModelDatabase(){
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open(MODEL_DB,1);
    request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains('models'))request.result.createObjectStore('models');};
    request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);
  });
}
async function cacheOriginalModel(file){
  if(!file?.name?.toLowerCase().endsWith('.glb'))return;
  const db=await openModelDatabase();
  await new Promise((resolve,reject)=>{const tx=db.transaction('models','readwrite');tx.objectStore('models').put({name:file.name,blob:file},'current');tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});
  db.close();
}
async function readCachedModel(){
  const db=await openModelDatabase();
  const record=await new Promise((resolve,reject)=>{const request=db.transaction('models','readonly').objectStore('models').get('current');request.onsuccess=()=>resolve(request.result||null);request.onerror=()=>reject(request.error);});
  db.close();return record;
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
  if(!asset||asset.format!=='glb')return false;
  try{
    const record=await readCachedModel();
    if(!record?.blob||record.name!==asset.name)return false;
    const gltf=await new GLTFLoader().parseAsync(await record.blob.arrayBuffer(),'');
    const root=await recoverCharacterEditor(gltf.scene,record.name);
    add(root,record.name.replace(/\.[^.]+$/,''),{name:record.name,size:record.blob.size},gltf.animations||[]);
    if(humanSession)renderHumanEditor();
    say(humanSession?'GLB y herramientas de cuerpo/vestuario restaurados.':'GLB restaurado.');
    return true;
  }catch(error){console.warn('No se pudo restaurar el GLB local.',error);return false;}
}
function say(s){toast.textContent=s;toast.classList.add('show');clearTimeout(timer);timer=setTimeout(()=>toast.classList.remove('show'),2400)}
function resize(){const rect=host.getBoundingClientRect(),w=Math.floor(rect.width),h=Math.floor(rect.height);if(!w||!h){requestAnimationFrame(resize);return;}camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.setSize(w,h,false);renderer.domElement.style.width='100%';renderer.domElement.style.height='100%';}const viewportObserver=new ResizeObserver(()=>requestAnimationFrame(resize));viewportObserver.observe(host);window.addEventListener('resize',resize,{passive:true});requestAnimationFrame(resize);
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
    const config=embeddedConfig||localConfig;
    humanSession=await loadHumanBase({gender:config.gender>=.5?'male':'female',config});
    const editableRoot=humanSession.root;
    editableRoot.userData.swordStudio={version:1,humanConfig:humanSession.getConfig()};
    projectStore.setHumanConfig(humanSession.getConfig());
    renderHumanEditor();
    say('Personaje Sword Studio reconocido. Se restauró el editor de cuerpo y vestuario.');
    return editableRoot;
  }
  humanSession=null;
  renderHumanEditor();
  humanEditorHost.innerHTML='<p class="editor-empty-note">Este GLB es un modelo externo. Sus morph targets y huesos pueden editarse en sus paneles correspondientes. Las prendas del catálogo HumanForge todavía necesitan adaptación de su cuerpo y esqueleto antes de poder vestirse sobre este modelo.</p>';
  return root;
}
async function importFiles(selection){
  const files=[...selection];
  const main=files.find(file=>/\.(glb|gltf|obj)$/i.test(file.name));
  if(!main){say('Selecciona un archivo GLB, glTF u OBJ.');return}
  const ext=main.name.split('.').pop().toLowerCase(),urls=[];
  try{
    let obj,animations=[];
    if(ext==='glb'){
      const url=URL.createObjectURL(main);urls.push(url);
      const gltf=await new GLTFLoader().loadAsync(url);obj=gltf.scene;animations=gltf.animations||[];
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
    try{await cacheOriginalModel(main)}catch(cacheError){console.warn('No se pudo guardar copia local del GLB.',cacheError)}
    if(window.innerWidth<=650)document.querySelector('#inspector').classList.add('mobile-open');
  }catch(error){console.error(error);say(error.message||'No se pudo abrir el modelo.');}
  finally{for(const url of urls)URL.revokeObjectURL(url);}
}

const humanEditorHost=document.querySelector('#humanEditorControls');
const humanSectionSelect=document.querySelector('#humanSectionSelect');
const humanGenderSelect=document.querySelector('#humanGenderSelect');
const sectionNames={body:'Cuerpo',face:'Rostro',skin:'Piel',eyes:'Ojos',brows:'Cejas',nose:'Nariz',mouth:'Boca',ears:'Orejas',hair:'Cabello',outfit:'Ropa',shoes:'Calzado',hat:'Sombreros',headwear:'Accesorios',facialHair:'Barba y bigote',tops:'Camisetas y tops',pants:'Pantalones',skirts:'Faldas',dresses:'Vestidos',glasses:'Gafas',gloves:'Guantes',hats:'Sombreros',underwearTop:'Ropa interior superior',underwearBottom:'Ropa interior inferior',stockings:'Medias y pantimedias',garters:'Ligas y ligueros',jewelry:'Joyas y piercings',nails:'Uñas',tattoos:'Tatuajes y marcas',anatomy:'Anatomía genital',makeup:'Maquillaje'};
function applyHumanControl(control,value){
  if(!humanSession)return;
  const next=control.apply(humanSession.getConfig(),value);
  humanSession.setConfig(next).then(config=>{
    projectStore.setHumanConfig(config);
    if(control.kind!=='slider')renderHumanEditor();
  }).catch(error=>{console.error(error);say('No se pudo aplicar ese ajuste.');});
}
function renderHumanEditor(){
  document.querySelector('.inspector-empty').hidden=!!humanSession;
  if(!humanSession){
    humanEditorHost.innerHTML='<p class="editor-empty-note">Crea una base humana para activar la personalización.</p>';
    humanGenderSelect.disabled=true;humanSectionSelect.disabled=true;return;
  }
  const editor=humanSession.getEditor(),config=humanSession.getConfig();
  humanGenderSelect.disabled=false;humanGenderSelect.value=config.gender>=.5?'male':'female';
  humanSectionSelect.disabled=false;
  const previous=humanSection;
  const sectionOptions=editor.sections.map(section=>{
    const option=document.createElement('option');option.value=section.id;option.textContent=sectionNames[section.id]||section.label;return option;
  });
  const facialHair=humanSession.getFacialHair();
  const bodyType=config.gender>=.5?'male':'female';
  const wardrobe=humanSession.getWardrobe().filter(item=>item.fit==='unisex'||item.fit===bodyType);
  if(facialHair.length){const option=document.createElement('option');option.value='facialHair';option.textContent=sectionNames.facialHair;sectionOptions.push(option);}
  {const option=document.createElement('option');option.value='tattoos';option.textContent=sectionNames.tattoos;sectionOptions.push(option);}
  {const option=document.createElement('option');option.value='anatomy';option.textContent=sectionNames.anatomy;sectionOptions.push(option);}
  {const option=document.createElement('option');option.value='makeup';option.textContent=sectionNames.makeup;sectionOptions.push(option);}
  const wardrobeCategories=[...new Set(wardrobe.map(item=>item.category))];
  for(const category of wardrobeCategories){const option=document.createElement('option');option.value='wardrobe:'+category;option.textContent=sectionNames[category]||wardrobe.find(item=>item.category===category)?.categoryLabel||category;sectionOptions.push(option);}
  humanSectionSelect.replaceChildren(...sectionOptions);
  humanSection=editor.sections.some(section=>section.id===previous)?previous:(previous==='facialHair'&&facialHair.length?'facialHair':(['tattoos','anatomy','makeup'].includes(previous)?previous:(previous.startsWith('wardrobe:')&&wardrobeCategories.includes(previous.slice(9))?previous:editor.sections[0]?.id||'body')));
  humanSectionSelect.value=humanSection;
  const section=editor.sections.find(item=>item.id===humanSection);
  humanEditorHost.replaceChildren();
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
      if(choice.preview){const image=document.createElement('img');image.src=choice.preview;image.alt='';image.loading='lazy';button.append(image);}
      const caption=document.createElement('span');caption.textContent=choice.label;button.append(caption);
      button.addEventListener('click',()=>{
        const currentConfig=humanSession.getConfig();
        const conflicts={tops:['dresses','outfit'],pants:['skirts','dresses','outfit'],skirts:['pants','dresses','outfit'],dresses:['tops','pants','skirts','outfit'],underwearTop:[],underwearBottom:[]};
        const removeCategories=new Set([category,...(choice.id?(conflicts[category]||[]):[])]);
        let clothes=currentConfig.clothes.filter(id=>!wardrobe.some(item=>item.id===id&&removeCategories.has(item.category)));
        if(choice.id&&['tops','pants','skirts','dresses'].includes(category))clothes=clothes.filter(id=>!/^(female|male)_(casualsuit|elegantsuit|sportsuit)/.test(id));
        if(category==='shoes')clothes=clothes.filter(id=>!['shoes01','shoes02','shoes03','shoes04','shoes05','shoes06'].includes(id));
        if(choice.id)clothes.push(choice.id);
        const nextConfig={...currentConfig,clothes};
        humanSession.setConfig(nextConfig).then(config=>{projectStore.setHumanConfig(config);renderHumanEditor();}).catch(error=>{console.error(error);say('No se pudo aplicar esa prenda.');});
      });
      grid.append(button);
    }
    humanEditorHost.append(grid);
    if(items.length && !['shoes','hats','glasses','gloves','headwear','facialHair','nails','jewelry'].includes(category)){
      const smartTitle=document.createElement('p');smartTitle.className='human-section-note';smartTitle.textContent='SMARTFIT · ajuste de toda la ropa equipada';humanEditorHost.append(smartTitle);
      const smartButton=document.createElement('button');smartButton.type='button';smartButton.className='rig-button';smartButton.textContent='Ajustar ropa al cuerpo';smartButton.addEventListener('click',()=>{
        smartButton.disabled=true;smartButton.textContent='Analizando todas las prendas…';
        try{
          const result=humanSession.smartFit();
          const report=document.createElement('p');report.className='editor-note';
          report.textContent=result.message+(result.garmentCount?(' Prendas procesadas: '+result.garmentCount+'. Vértices corregidos: '+result.movedVertices+'.'): '');
          const old=humanEditorHost.querySelector('[data-smartfit-report]');old?.remove();report.dataset.smartfitReport='true';humanEditorHost.insertBefore(report,smartButton.nextSibling);
          say(result.status==='completed'?'SmartFit aplicó correcciones geométricas.':result.message);
        }catch(error){console.error(error);say('SmartFit no pudo analizar estas prendas.');}
        finally{smartButton.disabled=false;smartButton.textContent='Analizar y corregir penetraciones';}
      });humanEditorHost.append(smartButton);
      const smartNote=document.createElement('p');smartNote.className='editor-note';smartNote.textContent='Analiza las prendas equipadas. Los tejidos elásticos siguen el contorno corporal; el encaje y las mallas caladas se conservan sin cerrar sus transparencias. En tejidos rígidos corrige penetraciones. No simula todavía presión física ni reconstruye geometría ausente.';humanEditorHost.append(smartNote);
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
    const intro=document.createElement('p');intro.className='human-section-note';intro.textContent='Maquillaje por capas · color e intensidad se guardan en el proyecto. Solo se colorean superficies faciales identificadas para cada producto.';humanEditorHost.append(intro);
    const enabledLabel=document.createElement('label');enabledLabel.className='human-field-label';const enabled=document.createElement('input');enabled.type='checkbox';enabled.checked=makeup.enabled!==false;enabled.addEventListener('change',()=>saveMakeup({enabled:enabled.checked}));enabledLabel.append(enabled,document.createTextNode(' Activar maquillaje'));humanEditorHost.append(enabledLabel);
    const saveMakeup=patch=>{const current=humanSession.getConfig();humanSession.setConfig({...current,makeup:{...(current.makeup||makeup),...patch}}).then(next=>projectStore.setHumanConfig(next)).catch(error=>{console.error(error);say('No se pudo guardar el maquillaje.');});};
    const fields=[['lipstick','Labial'],['eyeshadow','Sombra de ojos'],['eyeliner','Delineador'],['blush','Rubor'],['lashes','Pestañas']];
    for(const [key,labelText] of fields){const row=document.createElement('div');row.className='human-control';const head=document.createElement('div');head.className='human-control-head';const label=document.createElement('span');label.textContent=labelText;head.append(label);const color=document.createElement('input');color.type='color';color.value=makeup[key]||'#805060';color.setAttribute('aria-label',labelText+' color');color.addEventListener('change',()=>saveMakeup({[key]:color.value}));row.append(head,color);humanEditorHost.append(row);}
    const intensity=document.createElement('div');intensity.className='human-control';const head=document.createElement('div');head.className='human-control-head';const label=document.createElement('span');label.textContent='Intensidad general';const output=document.createElement('output');output.textContent=Math.round((makeup.intensity??.72)*100)+'%';head.append(label,output);const range=document.createElement('input');range.type='range';range.className='human-range';range.min='0';range.max='1';range.step='.01';range.value=String(makeup.intensity??.72);range.addEventListener('input',()=>output.textContent=Math.round(Number(range.value)*100)+'%');range.addEventListener('change',()=>saveMakeup({intensity:Number(range.value)}));intensity.append(head,range);humanEditorHost.append(intensity);
    const note=document.createElement('p');note.className='editor-note';const targetCount=humanSession.getMakeupTargetCount();note.textContent=targetCount?'Superficies faciales identificadas: '+targetCount+'. Los colores se aplican solo a esas mallas/materiales dedicados.':'Este modelo aún no expone mallas/materiales faciales separados para maquillaje. Los ajustes se guardan, pero no se pintará la cara completa ni se fingirá una aplicación visible.';humanEditorHost.append(note);
    return;
  }
  if(humanSection==='anatomy'){
    const intro=document.createElement('p');intro.className='human-section-note';intro.textContent='Geometría anatómica ajustable. Se oculta automáticamente bajo ropa inferior y vuelve a mostrarse al retirarla.';humanEditorHost.append(intro);
    const anatomy=config.anatomy||{size:1,width:1,volume:1,position:{x:0,y:0,z:0},rotation:{x:0,y:0,z:0}};
    const saveAnatomy=(patch)=>{const current=humanSession.getConfig();humanSession.setConfig({...current,anatomy:{...(current.anatomy||{}),...patch}}).then(next=>projectStore.setHumanConfig(next)).catch(error=>{console.error(error);say('No se pudo ajustar la anatomía.');});};
    const fields=config.gender>=.5?[['size','Longitud',.65,1.5],['width','Grosor',.65,1.5],['volume','Volumen escrotal',.65,1.5]]:[['size','Longitud anatómica',.65,1.5],['width','Anchura',.65,1.5],['volume','Volumen externo',.65,1.5]];
    const addAnatomySlider=(key,labelText,value,min,max,step,format,patch)=>{const wrap=document.createElement('div');wrap.className='human-control';const head=document.createElement('div');head.className='human-control-head';const label=document.createElement('span');label.textContent=labelText;const output=document.createElement('output');output.textContent=format(value);head.append(label,output);const input=document.createElement('input');input.type='range';input.className='human-range';input.dataset.anatomyControl=key;input.min=String(min);input.max=String(max);input.step=String(step);input.value=String(value);input.addEventListener('input',()=>{output.textContent=format(Number(input.value));});input.addEventListener('change',()=>saveAnatomy(patch(Number(input.value))));wrap.append(head,input);humanEditorHost.append(wrap);};
    for(const [key,labelText,min,max] of fields)addAnatomySlider(key,labelText,Number(anatomy[key]||1),min,max,.01,v=>v,v=>({[key]:v}));
    if(config.gender<.5){
      const hairTitle=document.createElement('p');hairTitle.className='human-section-note';hairTitle.textContent='Vello púbico · generado en 3D y unido al anclaje pélvico';humanEditorHost.append(hairTitle);
      const hairConfig=anatomy.pubicHair||{enabled:true,density:55,length:1,color:'#49352e'};
      const hairToggle=document.createElement('label');hairToggle.className='human-field-label';
      const hairCheck=document.createElement('input');hairCheck.type='checkbox';hairCheck.checked=hairConfig.enabled!==false;
      hairCheck.addEventListener('change',()=>saveAnatomy({pubicHair:{...hairConfig,enabled:hairCheck.checked}}));
      hairToggle.append(hairCheck,document.createTextNode(' Mostrar vello púbico'));humanEditorHost.append(hairToggle);
      addAnatomySlider('hair-density','Densidad del vello',Number(hairConfig.density??55),0,100,1,v=>Math.round(v)+'%',v=>({pubicHair:{...hairConfig,density:v}}));
      addAnatomySlider('hair-length','Longitud del vello',Number(hairConfig.length??1),.35,1.6,.05,v=>v.toFixed(2)+'×',v=>({pubicHair:{...hairConfig,length:v}}));
      const hairColorLabel=document.createElement('label');hairColorLabel.className='human-field-label';hairColorLabel.textContent='Color del vello';humanEditorHost.append(hairColorLabel);
      const hairColor=document.createElement('input');hairColor.type='color';hairColor.value=hairConfig.color||'#49352e';hairColor.addEventListener('change',()=>saveAnatomy({pubicHair:{...hairConfig,color:hairColor.value}}));humanEditorHost.append(hairColor);
      const curveTitle=document.createElement('p');curveTitle.className='human-section-note';curveTitle.textContent='Ajuste de curvatura · arquea suavemente la geometría para adaptarla al cuerpo';humanEditorHost.append(curveTitle);
      addAnatomySlider('curve','Arqueo hacia delante / atrás',Number(anatomy.curve||0),-.03,.03,.001,v=>(v*1000).toFixed(0)+' mm',v=>({curve:v}));
    }
    const transformTitle=document.createElement('p');transformTitle.className='human-section-note';transformTitle.textContent='Posición en la pelvis · la rotación gira la pieza sobre su propio centro, sin hacerla orbitar entre las piernas';humanEditorHost.append(transformTitle);
    for(const [axis,label] of [['x','Desplazamiento X'],['y','Desplazamiento Y'],['z','Desplazamiento Z']])addAnatomySlider('position-'+axis,label,Number(anatomy.position?.[axis]||0),-.15,.15,.001,v=>v.toFixed(3),v=>({position:{...(humanSession.getConfig().anatomy?.position||{}),[axis]:v}}));
    for(const [axis,label] of [['x','Rotación X'],['y','Rotación Y'],['z','Rotación Z']])addAnatomySlider('rotation-'+axis,label,Number(anatomy.rotation?.[axis]||0),-180,180,1,v=>v+'°',v=>({rotation:{...(humanSession.getConfig().anatomy?.rotation||{}),[axis]:v}}));
    const reset=document.createElement('button');reset.type='button';reset.className='rig-button';reset.textContent='Restablecer posición y orientación';reset.addEventListener('click',()=>saveAnatomy({position:{x:0,y:0,z:0},rotation:{x:0,y:0,z:0}}));humanEditorHost.append(reset);
    const note=document.createElement('p');note.className='editor-note';note.textContent='Los cambios se guardan en el proyecto. Los ejes se miden en el espacio local de la pelvis.';humanEditorHost.append(note);
    return;
  }
  if(humanSection==='tattoos'){
    const intro=document.createElement('p');intro.className='human-section-note';intro.textContent='Capas 3D adheridas a la piel y al esqueleto. Puedes usar diseños originales o cargar un PNG/WebP transparente.';humanEditorHost.append(intro);
    const zoneLabel=document.createElement('label');zoneLabel.className='human-field-label';zoneLabel.textContent='Zona del cuerpo';humanEditorHost.append(zoneLabel);
    const zoneSelect=document.createElement('select');zoneSelect.className='human-select';
    for(const zone of TATTOO_ZONES){const option=document.createElement('option');option.value=zone.id;option.textContent=zone.label;zoneSelect.append(option);}humanEditorHost.append(zoneSelect);
    const catalogLabel=document.createElement('label');catalogLabel.className='human-field-label';catalogLabel.textContent='Biblioteca de tatuajes · negro y color';humanEditorHost.append(catalogLabel);
    const designSelect=document.createElement('select');designSelect.className='human-select';for(const [id,item] of Object.entries(TATTOO_DESIGNS)){const option=document.createElement('option');option.value=id;option.textContent=item.label;designSelect.append(option);}humanEditorHost.append(designSelect);
    const catalogNote=document.createElement('p');catalogNote.className='editor-note';catalogNote.textContent='Ilustraciones vectoriales originales con fondo transparente y variantes negras o a color. Licencia CC0.';humanEditorHost.append(catalogNote);
    const applyDesign=document.createElement('button');applyDesign.type='button';applyDesign.className='rig-button';applyDesign.textContent='Aplicar diseño de biblioteca';humanEditorHost.append(applyDesign);applyDesign.addEventListener('click',async()=>{try{await humanSession.addTattoo({zone:zoneSelect.value,design:designSelect.value,scale:Number(scaleInput.value),rotation:Number(rotateInput.value)});projectStore.setHumanConfig(humanSession.getConfig());renderHumanEditor();say('Tatuaje aplicado.');}catch(error){console.error(error);say('No se pudo aplicar el tatuaje.');}});
    const fileLabel=document.createElement('label');fileLabel.className='human-field-label';fileLabel.textContent='Importar tatuaje propio (PNG/WebP con transparencia)';humanEditorHost.append(fileLabel);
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
        const bitmap=await createImageBitmap(file);
        if(bitmap.width>4096||bitmap.height>4096) { bitmap.close(); throw new Error('La imagen no puede superar 4096 × 4096 píxeles.'); }
        const alphaCanvas=document.createElement('canvas');alphaCanvas.width=64;alphaCanvas.height=64;
        const alphaContext=alphaCanvas.getContext('2d',{willReadFrequently:true});
        alphaContext.clearRect(0,0,64,64);alphaContext.drawImage(bitmap,0,0,64,64);
        const pixels=alphaContext.getImageData(0,0,64,64).data;
        let hasTransparentPixels=false;
        for(let offset=3;offset<pixels.length;offset+=4){if(pixels[offset]<250){hasTransparentPixels=true;break;}}
        bitmap.close();
        if(!hasTransparentPixels)throw new Error('El archivo no tiene transparencia alfa. El fondo debe ser transparente para que la piel se vea en los espacios sin tinta.');
        const image=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(reader.error);reader.readAsDataURL(file);});
        await humanSession.addTattoo({zone:zoneSelect.value,design:null,image,scale:Number(scaleInput.value),rotation:Number(rotateInput.value)});
        projectStore.setHumanConfig(humanSession.getConfig());renderHumanEditor();say('Tatuaje aplicado y guardado en el personaje.');
      }catch(error){console.error(error);say('No se pudo proyectar el tatuaje en esa zona.');}
    });
    const currentTattoos=humanSession.getTattoos();
    const list=document.createElement('div');list.className='human-choice-grid';
    for(const tattoo of currentTattoos){
      const card=document.createElement('div');card.className='human-choice';
      const caption=document.createElement('span');caption.textContent=(TATTOO_ZONES.find(z=>z.id===tattoo.zone)?.label||tattoo.zone)+' · '+(TATTOO_DESIGNS[tattoo.design]?.label||'Diseño importado');card.append(caption);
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
document.querySelector('#createCharacterBtn').onclick=async()=>{const button=document.querySelector('#createCharacterBtn');const hint=document.querySelector('#viewportHint');button.disabled=true;button.classList.add('loading');hint.hidden=false;hint.querySelector('span').textContent='◌';hint.querySelector('strong').textContent='Construyendo personaje';hint.querySelector('small').textContent='Conectando con el motor 3D y preparando la figura…';say('Preparando cuerpo, morphs y apariencia 3D…');try{const saved=projectStore.project.character?.humanConfig||null;const gender=saved?.gender>=.5?'male':'female';const session=await loadHumanBase({gender,config:saved});humanSession=null;add(session.root,'SWORD STUDIO · Personaje 3D',{name:'HumanForge CC0'});humanSession=session;projectStore.setHumanConfig(session.getConfig());projectStore.setSceneAsset({name:'HumanForge · Personaje 3D',format:'GLB runtime',size:0,source:'HumanForge / MakeHuman / MPFB2',license:'CC0-1.0',triangles:session.manifest.body?.triangles||0});renderHumanEditor();if(window.innerWidth<=650)document.querySelector('#inspector').classList.add('mobile-open');say('Personaje listo. Cuerpo, rostro, cabello y vestuario están conectados.');}catch(error){console.error('SWORD STUDIO model load:',error);hint.hidden=false;hint.querySelector('span').textContent='!';hint.querySelector('strong').textContent='No se pudo cargar el personaje';hint.querySelector('small').textContent=error.message||'Comprueba la conexión y vuelve a intentarlo.';say(error.message||'No se pudo cargar el personaje.');}finally{button.disabled=false;button.classList.remove('loading');}};
document.querySelector('#saveProjectBtn').onclick=()=>{if(projectStore.saveLocal())say('Proyecto guardado en este navegador.');else say('No se pudo guardar. Comprueba el almacenamiento disponible.');};
document.querySelector('#openProjectBtn').onclick=()=>document.querySelector('#projectInput').click();
document.querySelector('#downloadProjectBtn').onclick=()=>{projectStore.download();say('Archivo de proyecto descargado. Los modelos 3D se conservan como archivos externos.');};
document.querySelector('#projectInput').onchange=async e=>{const file=e.target.files?.[0];if(!file)return;try{const data=JSON.parse(await file.text());projectStore.importDocument(data);const restored=await restoreCachedModel();say(restored?'Proyecto y GLB restaurados.':'Proyecto abierto. Si el modelo no está en este navegador, usa Abrir GLB / modelo.');}catch(err){say(err.message||'No se pudo abrir el proyecto.');}e.target.value='';};document.querySelector('#fileInput').onchange=e=>{if(e.target.files.length)importFiles(e.target.files);e.target.value=''};
document.querySelector('#exportBtn').onclick=()=>{if(!model){say('No hay ningún modelo para exportar.');return}if(humanSession)model.userData.swordStudio={version:1,humanConfig:humanSession.getConfig()};new GLTFExporter().parse(model,result=>{const blob=new Blob([result],{type:'model/gltf-binary'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='sword-studio-model.glb';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);say(humanSession?'GLB exportado con datos de edición de cuerpo y vestuario.':'Exportación GLB iniciada.')},e=>{console.error(e);say('Error al exportar.')},{binary:true})};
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
  const more=document.createElement('p');more.className='editor-empty-note';more.textContent='6 escenarios CC0 incluidos en los recursos de Sword Studio. Se descargan una vez y quedan guardados en este navegador para reutilizarlos incluso sin conexión.';
  toolPanel.append(more);
  const remove=document.createElement('button');remove.type='button';remove.className='rig-button';remove.textContent='Quitar escenario';remove.addEventListener('click',()=>{if(environmentRoot){scene.remove(environmentRoot);disposeModel(environmentRoot);environmentRoot=null;projectStore.project.scene.environment=null;projectStore.saveLocal();say('Escenario retirado.');}});toolPanel.append(remove);
}
document.querySelectorAll('.module').forEach(b=>b.onclick=()=>{
  document.querySelectorAll('.module').forEach(x=>x.classList.toggle('active',x===b));
  const title=b.dataset.title;document.querySelector('#panelTitle').textContent=title;
  toolPanel.hidden=true;catalogHost.hidden=true;emptyLibrary.hidden=false;
  if(title==='Personalización')showCatalog('personal');
  else if(title==='Vestuario')showCatalog('wardrobe');
  else if(title==='Rigging')showToolPanel('rig');
  else if(title==='Animación')showToolPanel('animation');
  else if(title==='Escena')showToolPanel('scene');
  else hideCatalog();
});
assetSearch.addEventListener('input',()=>{if(!catalogHost.hidden)renderAppearanceCatalog(catalogHost,assetSearch.value,catalogMode)});
const savedEnvironment=projectStore.project.scene.environment;
if(projectStore.project.scene.asset?.format==='glb')restoreCachedModel();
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