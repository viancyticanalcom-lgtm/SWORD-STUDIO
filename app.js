import { ProjectStore } from './project-store.js';
import { CharacterEditor } from './character-editor.js';
import { loadHumanBase } from './human-base.js';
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
const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.07;controls.target.set(0,1,0);controls.maxPolarAngle=Math.PI*.495;
let model=null,timer;const toast=document.querySelector('#toast');
function say(s){toast.textContent=s;toast.classList.add('show');clearTimeout(timer);timer=setTimeout(()=>toast.classList.remove('show'),2400)}
function resize(){const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false)}new ResizeObserver(resize).observe(host);resize();
function stats(){let meshes=0;const geometries=new Set();if(model)model.traverse(o=>{if(o.isMesh){meshes++;if(o.geometry)geometries.add(o.geometry)}});document.querySelector('#objectCount').textContent=meshes;document.querySelector('#geometryCount').textContent=geometries.size;document.querySelector('#objectName').textContent=model?(model.name||'Modelo importado'):'Ninguno seleccionado';document.querySelector('#sceneStatus').textContent=model?'MODELO CARGADO':'ESCENA VACÍA';document.querySelector('#viewportHint').hidden=!!model}
function fit(root){const b=new THREE.Box3().setFromObject(root),s=b.getSize(new THREE.Vector3()),c=b.getCenter(new THREE.Vector3()),d=Math.max(s.x,s.y,s.z);controls.target.copy(c);camera.position.copy(c).add(new THREE.Vector3(d*1.5,d*.85,d*1.8));camera.near=Math.max(d/1000,.001);camera.far=d*100;camera.updateProjectionMatrix();controls.update()}
function disposeModel(root){root.traverse(o=>{if(o.geometry)o.geometry.dispose();const mats=Array.isArray(o.material)?o.material:[o.material];for(const mat of mats){if(!mat)continue;for(const value of Object.values(mat)){if(value?.isTexture)value.dispose()}mat.dispose()}})}
function add(root,name,file){if(model){scene.remove(model);disposeModel(model)}model=root;model.name=name;scene.add(model);characterEditor.attach(model,projectStore.project.character?.morphs||{});fit(model);projectStore.setSceneAsset({name:file?.name||name,format:file?.name?.split('.').pop()?.toLowerCase()||'unknown',size:file?.size||0});stats();say('Modelo cargado en la escena.');}
async function importFiles(selection){
  const files=[...selection];
  const main=files.find(file=>/\\.(glb|gltf|obj)$/i.test(file.name));
  if(!main){say('Selecciona un archivo GLB, glTF u OBJ.');return}
  const ext=main.name.split('.').pop().toLowerCase(),urls=[];
  try{
    let obj;
    if(ext==='glb'){
      const url=URL.createObjectURL(main);urls.push(url);
      obj=(await new GLTFLoader().loadAsync(url)).scene;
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
      obj=await new Promise((resolve,reject)=>new GLTFLoader().parse(JSON.stringify(documentData),'',gltf=>resolve(gltf.scene),reject));
    }
    add(obj,main.name.replace(/\\.[^.]+$/,''),main);
  }catch(error){console.error(error);say(error.message||'No se pudo abrir el modelo.');}
  finally{for(const url of urls)URL.revokeObjectURL(url);}
}
document.querySelector('#importBtn').onclick=()=>document.querySelector('#fileInput').click();
document.querySelector('#createCharacterBtn').onclick=async()=>{const button=document.querySelector('#createCharacterBtn');button.disabled=true;button.classList.add('loading');say('Preparando la base humana 3D…');try{const {root,manifest}=await loadHumanBase(GLTFLoader);add(root,'HumanForge · Base humana CC0',{name:'HumanForge · body.glb.gz'});projectStore.setSceneAsset({name:'HumanForge · Base humana CC0',format:'glb.gz',size:0,source:'HumanForge / MakeHuman / MPFB2',license:'CC0-1.0',triangles:manifest.body?.triangles||0});say('Base humana cargada. La personalización avanzada se integra por etapas.');}catch(error){console.error(error);say(error.message||'No se pudo cargar la base humana.');}finally{button.disabled=false;button.classList.remove('loading');}};
document.querySelector('#saveProjectBtn').onclick=()=>{if(projectStore.saveLocal())say('Proyecto guardado en este navegador.');else say('No se pudo guardar. Comprueba el almacenamiento disponible.');};
document.querySelector('#openProjectBtn').onclick=()=>document.querySelector('#projectInput').click();
document.querySelector('#downloadProjectBtn').onclick=()=>{projectStore.download();say('Archivo de proyecto descargado. Los modelos 3D se conservan como archivos externos.');};
document.querySelector('#projectInput').onchange=async e=>{const file=e.target.files?.[0];if(!file)return;try{const data=JSON.parse(await file.text());projectStore.importDocument(data);say('Proyecto abierto. Vuelve a importar su modelo 3D para cargar la geometría.');}catch(err){say(err.message||'No se pudo abrir el proyecto.');}e.target.value='';};document.querySelector('#fileInput').onchange=e=>{if(e.target.files.length)importFiles(e.target.files);e.target.value=''};
document.querySelector('#exportBtn').onclick=()=>{if(!model){say('No hay ningún modelo para exportar.');return}new GLTFExporter().parse(model,result=>{const blob=new Blob([result],{type:'model/gltf-binary'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='sword-studio-model.glb';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);say('Exportación GLB iniciada.')},e=>{console.error(e);say('Error al exportar.')},{binary:true})};
document.querySelector('#gridToggle').onclick=e=>{grid.visible=!grid.visible;axes.visible=grid.visible;e.currentTarget.classList.toggle('active',grid.visible)};
document.querySelector('#homeView').onclick=()=>{camera.position.set(4.2,2.7,5.2);controls.target.set(0,1,0);controls.update()};
document.querySelector('#fullscreenBtn').onclick=()=>{if(!document.fullscreenElement)host.requestFullscreen?.();else document.exitFullscreen?.()};
document.querySelector('#collapsePanel').onclick=()=>document.querySelector('#assetPanel').classList.toggle('collapsed');document.querySelector('#collapseInspector').onclick=()=>document.querySelector('#inspector').classList.toggle('collapsed');
document.querySelector('#menuToggle').onclick=()=>document.querySelector('#assetPanel').classList.toggle('mobile-open');
document.querySelector('#toggleInspectorMobile').onclick=()=>document.querySelector('#inspector').classList.toggle('mobile-open');
const catalogHost=document.querySelector('#appearanceCatalog'),emptyLibrary=document.querySelector('#emptyLibrary'),assetSearch=document.querySelector('#assetSearch');
let catalogMode='all';
function showCatalog(mode){catalogMode=mode;catalogHost.hidden=false;emptyLibrary.hidden=true;renderAppearanceCatalog(catalogHost,assetSearch.value,mode);}
function hideCatalog(){catalogHost.hidden=true;emptyLibrary.hidden=false;}
document.querySelectorAll('.module').forEach(b=>b.onclick=()=>{document.querySelectorAll('.module').forEach(x=>x.classList.toggle('active',x===b));document.querySelector('#panelTitle').textContent=b.dataset.title;if(b.dataset.title==='Personalización')showCatalog('personal');else if(b.dataset.title==='Vestuario')showCatalog('wardrobe');else hideCatalog();if(['Rigging','Animación','Escena'].includes(b.dataset.title))say('Este módulo está en desarrollo. No muestra herramientas simuladas.');else say('Módulo seleccionado: '+b.dataset.title)});
assetSearch.addEventListener('input',()=>{if(!catalogHost.hidden)renderAppearanceCatalog(catalogHost,assetSearch.value,catalogMode)});
document.querySelectorAll('.view-tab').forEach(b=>b.onclick=()=>{document.querySelectorAll('.view-tab').forEach(x=>x.classList.toggle('active',x===b));const v=b.dataset.view;if(v==='front')camera.position.set(0,1,8);else if(v==='side')camera.position.set(8,1,0);else camera.position.set(4.2,2.7,5.2);controls.update()});

function loop(){requestAnimationFrame(loop);controls.update();renderer.render(scene,camera)}loop();stats();