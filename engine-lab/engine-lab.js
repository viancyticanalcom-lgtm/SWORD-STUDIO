import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { OrbitControls } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js';
import { GLTFExporter } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/exporters/GLTFExporter.js';
import { loadHumanBase } from '../human-base.js';
import { Engine, Scene, SceneLoader, ArcRotateCamera, HemisphericLight, DirectionalLight, Vector3, Color3, Color4 } from 'https://esm.sh/@babylonjs/core@9.0.0';
import 'https://esm.sh/@babylonjs/loaders@9.0.0/glTF';

const $ = id => document.getElementById(id);
let canvas = $('engineCanvas');
let avatarGLB = null;
let avatarStats = null;
let busy = false;
let activeContext = null;
const durationMs = 6000;
const warmupMs = 1000;

function freshCanvas(){
  const next=document.createElement('canvas');
  next.id='engineCanvas';
  next.setAttribute('aria-label','Vista previa del personaje real');
  next.style.width='100%';next.style.height='100%';next.style.display='block';
  canvas.replaceWith(next);canvas=next;return next;
}
function state(id,label,type=''){const el=$(id);el.textContent=label;el.className='state '+type;}
function metric(value,label){return '<div class="metric"><strong>'+value+'</strong><span>'+label+'</span></div>';}
function deviceSummary(){
  const gl=document.createElement('canvas').getContext('webgl2')||document.createElement('canvas').getContext('webgl');
  const info=[
    ['Pantalla',screen.width+' × '+screen.height],
    ['Área de prueba',Math.round(canvas.clientWidth)+' × '+Math.round(canvas.clientHeight)],
    ['DPR',String(window.devicePixelRatio||1)],
    ['Núcleos lógicos',navigator.hardwareConcurrency||'No informado'],
    ['Memoria estimada del dispositivo',navigator.deviceMemory ? navigator.deviceMemory+' GB (dato aproximado)' : 'No expuesta por el navegador'],
    ['WebGL',gl?'Disponible':'No disponible'],
    ['User-Agent',navigator.userAgent]
  ];
  $('deviceInfo').innerHTML=info.map(([k,v])=>'<div><b>'+k+':</b> '+String(v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))+'</div>').join('');
}
function inspectThreeRoot(root){
  let meshes=0,vertices=0,triangles=0,bones=0,morphs=0,materials=0,textures=0;
  const seenSkeletons=new Set(),seenMaterials=new Set(),seenTextures=new Set();
  root.traverse(object=>{
    if(object.isMesh){
      meshes++;
      const g=object.geometry;
      if(g?.attributes?.position){vertices+=g.attributes.position.count;triangles+=g.index?g.index.count/3:g.attributes.position.count/3;}
      if(object.skeleton&&!seenSkeletons.has(object.skeleton)){seenSkeletons.add(object.skeleton);bones+=object.skeleton.bones.length;}
      morphs+=object.morphTargetInfluences?.length||0;
      for(const m of (Array.isArray(object.material)?object.material:[object.material])){
        if(!m||seenMaterials.has(m))continue;seenMaterials.add(m);materials++;
        for(const value of Object.values(m))if(value?.isTexture&&!seenTextures.has(value)){seenTextures.add(value);textures++;}
      }
    }
  });
  return {meshes,vertices,triangles:Math.round(triangles),bones,morphs,materials,textures};
}
async function ensureAvatar(){
  if(avatarGLB)return;
  $('canvasMessage').style.display='grid';
  $('canvasMessage').textContent='Cargando el modelo base actual y sus recursos…';
  state('runState','CARGANDO MODELO BASE');
  const gender=$('genderSelect').value;
  const session=await loadHumanBase({gender});
  session.root.updateMatrixWorld(true);
  avatarStats=inspectThreeRoot(session.root);
  const exporter=new GLTFExporter();
  avatarGLB=await exporter.parseAsync(session.root,{binary:true,onlyVisible:true});
  if(!(avatarGLB instanceof ArrayBuffer))throw new Error('La exportación del modelo base no produjo un GLB binario.');
  $('modelInfo').textContent=(gender==='female'?'Base femenina':'Base masculina')+' · '+avatarStats.meshes+' mallas · '+avatarStats.vertices.toLocaleString('es-ES')+' vértices · '+avatarStats.bones+' huesos · '+(avatarGLB.byteLength/1024/1024).toFixed(2)+' MB';
  $('canvasMessage').textContent='Modelo base listo. Ejecutando motores con el mismo archivo GLB…';
  state('runState','MODELO BASE LISTO','ok');
}
function resultMetrics(ctx,frames,sum,min,max,elapsed){
  const r=ctx.measure();
  return {...r,fps:frames/(elapsed/1000),avg:sum/Math.max(1,frames-1),min,max,frames};
}
function showResult(prefix,r){
  $(prefix+'Metrics').innerHTML=
    metric(r.fps.toFixed(1),'FPS promedio')+
    metric(r.avg.toFixed(2)+' ms','Tiempo medio por fotograma')+
    metric(r.min.toFixed(2)+' / '+r.max.toFixed(2),'Mín. / máx. ms')+
    metric(r.meshes,'Mallas')+
    metric(r.vertices.toLocaleString('es-ES'),'Vértices')+
    metric(r.triangles.toLocaleString('es-ES'),'Triángulos')+
    metric(r.bones,'Huesos')+
    metric(r.morphs,'Morph targets')+
    metric(r.materials+' / '+r.textures,'Materiales / texturas')+
    metric(r.drawCalls,'Llamadas de dibujo')+
    metric(r.webgl,'Backend gráfico');
  state(prefix+'Status','PRUEBA COMPLETADA','ok');
}
function makeThreeScene(){
  freshCanvas();
  const renderer=new THREE.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'low-power'});
  renderer.setPixelRatio(1);
  renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  const scene=new THREE.Scene();scene.background=new THREE.Color(0x101923);
  const camera=new THREE.PerspectiveCamera(38,canvas.clientWidth/canvas.clientHeight,.01,100);
  camera.position.set(2.8,1.7,3.8);camera.lookAt(0,.9,0);
  scene.add(new THREE.HemisphereLight(0xc9e8ff,0x27313b,2));
  const light=new THREE.DirectionalLight(0xffffff,2.1);light.position.set(3,5,3);scene.add(light);
  const fill=new THREE.DirectionalLight(0x8ca8bd,.65);fill.position.set(-4,2,-3);scene.add(fill);
  const controls=new OrbitControls(camera,renderer.domElement);controls.target.set(0,.9,0);controls.enableDamping=true;controls.update();
  const ctx={renderer,scene,camera,controls,root:null,measure(){
    let meshes=0,vertices=0,triangles=0,bones=0,morphs=0,materials=0,textures=0;
    const skeletons=new Set(),mats=new Set(),tex=new Set();
    this.root?.traverse(o=>{if(!o.isMesh)return;meshes++;const g=o.geometry;if(g?.attributes?.position){vertices+=g.attributes.position.count;triangles+=g.index?g.index.count/3:g.attributes.position.count/3;}if(o.skeleton&&!skeletons.has(o.skeleton)){skeletons.add(o.skeleton);bones+=o.skeleton.bones.length;}morphs+=o.morphTargetInfluences?.length||0;for(const m of(Array.isArray(o.material)?o.material:[o.material])){if(!m||mats.has(m))continue;mats.add(m);materials++;for(const v of Object.values(m))if(v?.isTexture&&!tex.has(v)){tex.add(v);textures++;}}});
    return {meshes,vertices,triangles:Math.round(triangles),bones,morphs,materials,textures,drawCalls:renderer.info.render.calls,webgl:renderer.capabilities.isWebGL2?'WebGL2':'WebGL'};
  },dispose(){controls.dispose();renderer.dispose();}};
  return ctx;
}
async function runThree(){
  const ctx=makeThreeScene();activeContext=ctx;
  try{
    const gltf=await new GLTFLoader().parseAsync(avatarGLB.slice(0),'');
    ctx.root=gltf.scene;ctx.scene.add(ctx.root);
    const started=performance.now();let frames=0,last=started,sum=0,min=Infinity,max=0;
    return await new Promise(resolve=>{
      const frame=now=>{
        const delta=now-last;last=now;
        if(now-started>=warmupMs&&delta>0){sum+=delta;min=Math.min(min,delta);max=Math.max(max,delta);frames++;}
        ctx.root.rotation.y=Math.sin(now*.00035)*.08;
        ctx.controls.update();ctx.renderer.render(ctx.scene,ctx.camera);
        if(now-started<durationMs){requestAnimationFrame(frame);return;}
        const elapsed=performance.now()-started-warmupMs;
        const result=resultMetrics(ctx,frames,sum,min===Infinity?0:min,max,elapsed);
        ctx.dispose();activeContext=null;resolve(result);
      };requestAnimationFrame(frame);
    });
  }catch(error){ctx.dispose();activeContext=null;throw error;}
}
async function makeBabylonScene(){
  freshCanvas();
  const engine=new Engine(canvas,true,{preserveDrawingBuffer:false,stencil:true,powerPreference:'low-power'},false);
  engine.setHardwareScalingLevel(1);
  const scene=new Scene(engine);scene.clearColor=new Color4(.063,.098,.137,1);
  const camera=new ArcRotateCamera('camera',-Math.PI/2,Math.PI/2.5,4.7,new Vector3(0,.9,0),scene);
  camera.attachControl(canvas,true);camera.wheelPrecision=55;camera.panningSensibility=70;
  new HemisphericLight('hemi',new Vector3(0,1,0),scene).intensity=1.5;
  const key=new DirectionalLight('key',new Vector3(-.5,-1,-.6),scene);key.position=new Vector3(3,5,3);key.intensity=1.5;
  const fill=new DirectionalLight('fill',new Vector3(.7,-.3,.6),scene);fill.position=new Vector3(-4,2,-3);fill.intensity=.5;
  const blobUrl=URL.createObjectURL(new Blob([avatarGLB],{type:'model/gltf-binary'}));
  let imported;
  try{imported=await SceneLoader.ImportMeshAsync(null,'',blobUrl,scene,undefined,'.glb');}
  finally{URL.revokeObjectURL(blobUrl);}
  const root=imported.meshes.find(mesh=>!mesh.parent)||imported.meshes[0];
  const ctx={engine,scene,camera,root,imported,measure(){
    const meshes=imported.meshes.filter(m=>m.getTotalVertices&&m.getTotalVertices()>0);
    const vertices=meshes.reduce((n,m)=>n+m.getTotalVertices(),0);
    const triangles=meshes.reduce((n,m)=>n+(m.getIndices()?.length||0)/3,0);
    const skeletons=new Set(meshes.map(m=>m.skeleton).filter(Boolean));
    const bones=[...skeletons].reduce((n,s)=>n+s.bones.length,0);
    const morphs=meshes.reduce((n,m)=>n+(m.morphTargetManager?.numTargets||0),0);
    const materials=new Set(meshes.map(m=>m.material).filter(Boolean)).size;
    const textures=new Set(meshes.flatMap(m=>{const out=[];const mat=m.material;if(mat?.getActiveTextures)out.push(...mat.getActiveTextures());return out;})).size;
    return {meshes:meshes.length,vertices,triangles:Math.round(triangles),bones,morphs,materials,textures,drawCalls:scene.getActiveMeshes().length,webgl:engine.webGLVersion>=2?'WebGL2':'WebGL1'};
  },dispose(){scene.dispose();engine.dispose();}};
  activeContext=ctx;return ctx;
}
async function runBabylon(){
  const ctx=await makeBabylonScene();
  try{
    let frames=0,last=performance.now(),sum=0,min=Infinity,max=0;
    const started=performance.now();
    return await new Promise(resolve=>{
      const frame=()=>{
        const now=performance.now(),delta=now-last;last=now;
        if(now-started>=warmupMs&&delta>0){sum+=delta;min=Math.min(min,delta);max=Math.max(max,delta);frames++;}
        ctx.root.rotation.y=Math.sin(now*.00035)*.08;
        ctx.scene.render();
        if(now-started<durationMs){requestAnimationFrame(frame);return;}
        const elapsed=performance.now()-started-warmupMs;
        const result=resultMetrics(ctx,frames,sum,min===Infinity?0:min,max,elapsed);
        ctx.dispose();activeContext=null;resolve(result);
      };requestAnimationFrame(frame);
    });
  }catch(error){ctx.dispose();activeContext=null;throw error;}
}
async function run(which){
  if(busy)return;busy=true;
  for(const id of ['runBoth','runThree','runBabylon'])$(id).disabled=true;
  $('canvasMessage').style.display='grid';deviceSummary();
  try{
    await ensureAvatar();
    $('canvasMessage').style.display='none';
    if(which==='three'||which==='both'){state('runState','PROBANDO THREE.JS');state('threeStatus','EJECUTANDO');showResult('three',await runThree());}
    if(which==='babylon'||which==='both'){state('runState','PROBANDO BABYLON');state('babylonStatus','EJECUTANDO');showResult('babylon',await runBabylon());}
    state('runState','COMPARACIÓN FINALIZADA','ok');
  }catch(error){
    console.error(error);state('runState','ERROR','bad');$('canvasMessage').style.display='grid';$('canvasMessage').textContent='No se pudo completar la prueba: '+(error?.message||error);
    if(which==='three'||which==='both')state('threeStatus','ERROR','bad');
    if(which==='babylon'||which==='both')state('babylonStatus','ERROR','bad');
  }finally{busy=false;for(const id of ['runBoth','runThree','runBabylon'])$(id).disabled=false;}
}
$('runBoth').addEventListener('click',()=>run('both'));
$('runThree').addEventListener('click',()=>run('three'));
$('runBabylon').addEventListener('click',()=>run('babylon'));
deviceSummary();
