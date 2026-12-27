import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { GLTFLoader } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js';
import { Engine, Scene, ArcRotateCamera, HemisphericLight, Vector3, MeshBuilder, StandardMaterial, Color3, Skeleton, Bone, Matrix, VertexBuffer, MorphTargetManager, MorphTarget, Axis, Space, Quaternion } from 'https://esm.sh/@babylonjs/core@9.0.0';
import 'https://esm.sh/@babylonjs/loaders@9.0.0/glTF';

const $ = id => document.getElementById(id);
let canvas = $('engineCanvas');
function freshCanvas(){
  const next=document.createElement('canvas');
  next.id='engineCanvas';next.setAttribute('aria-label','Vista previa de la prueba 3D');
  next.style.width='100%';next.style.height='100%';next.style.display='block';
  canvas.replaceWith(next);canvas=next;return next;
}
const state = (id, label, type='') => { const el=$(id); el.textContent=label; el.className='state '+type; };
const metric = (value,label) => '<div class="metric"><strong>'+value+'</strong><span>'+label+'</span></div>';
const durationMs = 5000;
let activeEngine = null;
let busy = false;

function deviceSummary(){
  const gl=document.createElement('canvas').getContext('webgl2')||document.createElement('canvas').getContext('webgl');
  const info=[
    ['Pantalla',screen.width+' × '+screen.height],
    ['Área de prueba',Math.round(canvas.clientWidth)+' × '+Math.round(canvas.clientHeight)],
    ['DPR',String(window.devicePixelRatio||1)],
    ['Núcleos lógicos',navigator.hardwareConcurrency||'No informado'],
    ['Memoria estimada del dispositivo',navigator.deviceMemory ? navigator.deviceMemory+' GB (dato aproximado)' : 'No expuesta por el navegador'],
    ['WebGL',gl?'Disponible':'No disponible'],
    ['GLTFLoader Three',typeof GLTFLoader==='function'?'Disponible':'No disponible'],
    ['User-Agent',navigator.userAgent]
  ];
  $('deviceInfo').innerHTML=info.map(([k,v])=>'<div><b>'+k+':</b> '+String(v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))+'</div>').join('');
}

function buildGeometry(){
  const geometry=new THREE.SphereGeometry(.8,48,32);
  const pos=geometry.attributes.position;
  const indices=[],weights=[],morph=[];
  for(let i=0;i<pos.count;i++){
    const y=pos.getY(i);
    const bone=Math.max(0,Math.min(19,Math.floor((y+0.8)/1.6*19)));
    indices.push(bone,0,0,0); weights.push(1,0,0,0);
    morph.push(pos.getX(i)*(1+0.07*Math.max(0,y)),pos.getY(i)+0.035*Math.sin(pos.getX(i)*5),pos.getZ(i));
  }
  geometry.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(indices,4));
  geometry.setAttribute('skinWeight',new THREE.Float32BufferAttribute(weights,4));
  geometry.morphAttributes.position=[new THREE.Float32BufferAttribute(morph,3)];
  geometry.morphTargetsRelative=false;
  return geometry;
}

function makeThreeScene(){
  freshCanvas();
  const renderer=new THREE.WebGLRenderer({canvas,antialias:false,alpha:true,powerPreference:'low-power'});
  renderer.setPixelRatio(1);
  renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  const scene=new THREE.Scene();
  scene.background=new THREE.Color(0x101923);
  const camera=new THREE.PerspectiveCamera(38,canvas.clientWidth/canvas.clientHeight,.1,100);
  camera.position.set(2.2,1.5,3.8); camera.lookAt(0,0,0);
  scene.add(new THREE.HemisphereLight(0xc9e8ff,0x27313b,2));
  const light=new THREE.DirectionalLight(0xffffff,2);light.position.set(3,4,2);scene.add(light);
  const geometry=buildGeometry();
  const material=new THREE.MeshStandardMaterial({color:0x9acb9d,roughness:.55,metalness:.05});
  const mesh=new THREE.SkinnedMesh(geometry,material);
  const bones=[];let parent=null;
  for(let i=0;i<20;i++){const bone=new THREE.Bone();bone.name='bone_'+i;bone.position.y=i===0?-.8:.084; if(parent)parent.add(bone);else mesh.add(bone);bones.push(bone);parent=bone;}
  const skeleton=new THREE.Skeleton(bones);mesh.bind(skeleton);mesh.morphTargetInfluences[0]=.55;scene.add(mesh);
  const floor=new THREE.GridHelper(5,20,0x456072,0x243746);floor.position.y=-.85;scene.add(floor);
  return {renderer,scene,camera,mesh,skeleton,geometry,dispose(){renderer.dispose();geometry.dispose();material.dispose();}};
}

async function runThree(){
  const ctx=makeThreeScene(); activeEngine=ctx;
  let frames=0,last=performance.now(),sum=0,min=Infinity,max=0;
  const started=performance.now();
  return await new Promise(resolve=>{
    const frame=now=>{
      const delta=now-last;last=now;if(delta>0){const ms=delta;sum+=ms;min=Math.min(min,ms);max=Math.max(max,ms);}
      frames++;ctx.mesh.skeleton.bones[1].rotation.z=Math.sin(now*.001)*.09;
      ctx.mesh.skeleton.update();ctx.renderer.render(ctx.scene,ctx.camera);
      if(now-started<durationMs){requestAnimationFrame(frame);return;}
      const elapsed=performance.now()-started;
      const bytes=ctx.geometry.attributes.position.array.byteLength+ctx.geometry.attributes.skinIndex.array.byteLength+ctx.geometry.attributes.skinWeight.array.byteLength+ctx.geometry.morphAttributes.position[0].array.byteLength;
      const result={fps:frames/(elapsed/1000),avg:sum/Math.max(1,frames-1),min,max,frames,bones:ctx.skeleton.bones.length,morphs:ctx.geometry.morphAttributes.position.length,bytes,drawCalls:ctx.renderer.info.render.calls,webgl:ctx.renderer.capabilities.isWebGL2?'WebGL2':'WebGL'};
      ctx.dispose();activeEngine=null;resolve(result);
    };
    requestAnimationFrame(frame);
  });
}

function makeBabylonScene(){
  freshCanvas();
  const engine=new Engine(canvas,true,{preserveDrawingBuffer:false,stencil:true,powerPreference:'low-power'},false);
  engine.setHardwareScalingLevel(1);
  const scene=new Scene(engine);
  const camera=new ArcRotateCamera('camera',-Math.PI/2,Math.PI/2.5,3.6,Vector3.Zero(),scene);camera.attachControl(canvas,true);
  new HemisphericLight('hemi',new Vector3(0,1,0),scene);
  const mesh=MeshBuilder.CreateSphere('avatar',{diameter:1.6,segments:48},scene);
  const mat=new StandardMaterial('skin',scene);mat.diffuseColor=new Color3(.6,.8,.62);mesh.material=mat;
  const positions=mesh.getVerticesData(VertexBuffer.PositionKind);
  const count=positions.length/3,indices=new Uint8Array(count*4),weights=new Float32Array(count*4);
  const changed=positions.slice();
  for(let i=0;i<count;i++){
    const y=positions[i*3+1];const bone=Math.max(0,Math.min(19,Math.floor((y+.8)/1.6*19)));
    indices[i*4]=bone;weights[i*4]=1;
    changed[i*3]*=1+.07*Math.max(0,y);changed[i*3+1]+=.035*Math.sin(positions[i*3]*5);
  }
  mesh.setVerticesData(VertexBuffer.MatricesIndicesKind,indices);
  mesh.setVerticesData(VertexBuffer.MatricesWeightsKind,weights);
  const skeleton=new Skeleton('benchmark-skeleton','sword-engine-lab',scene);
  let parent=null;
  for(let i=0;i<20;i++){const bone=new Bone('bone_'+i,skeleton,parent,Matrix.Translation(0,i===0?-.8:.084,0));parent=bone;}
  mesh.skeleton=skeleton;mesh.numBoneInfluencers=4;
  const manager=new MorphTargetManager(scene);
  const target=new MorphTarget('body-shape',.55);
  target.setPositions(changed);manager.addTarget(target);mesh.morphTargetManager=manager;
  MeshBuilder.CreateGround('floor',{width:5,height:5,subdivisions:10},scene);
  return {engine,scene,mesh,skeleton,manager,positions,dispose(){scene.dispose();engine.dispose();}};
}

async function runBabylon(){
  const ctx=makeBabylonScene();activeEngine=ctx;
  let frames=0,last=performance.now(),sum=0,min=Infinity,max=0;
  const started=performance.now();
  return await new Promise(resolve=>{
    engineLoop();
    function engineLoop(){
      const now=performance.now(),delta=now-last;last=now;
      if(delta>0){sum+=delta;min=Math.min(min,delta);max=Math.max(max,delta);}
      frames++;ctx.skeleton.bones[1].setRotationQuaternion(Quaternion.RotationAxis(Axis.Z,Math.sin(now*.001)*.09),Space.LOCAL);
      ctx.skeleton.prepare();ctx.scene.render();
      if(now-started<durationMs){requestAnimationFrame(engineLoop);return;}
      const elapsed=performance.now()-started;
      const bytes=ctx.positions.byteLength*2+ctx.mesh.getVerticesData(VertexBuffer.MatricesIndicesKind).byteLength+ctx.mesh.getVerticesData(VertexBuffer.MatricesWeightsKind).byteLength;
      const result={fps:frames/(elapsed/1000),avg:sum/Math.max(1,frames-1),min,max,frames,bones:ctx.skeleton.bones.length,morphs:ctx.manager.numTargets,bytes,drawCalls:ctx.scene.getActiveMeshes().length,webgl:ctx.engine.webGLVersion>=2?'WebGL2':'WebGL1'};
      ctx.dispose();activeEngine=null;resolve(result);
    }
  });
}

function showResult(prefix,r){
  $(prefix+'Metrics').innerHTML=
    metric(r.fps.toFixed(1),'FPS promedio')+
    metric(r.avg.toFixed(2)+' ms','Tiempo medio por fotograma')+
    metric(r.min.toFixed(2)+' / '+r.max.toFixed(2),'Mín. / máx. ms')+
    metric(r.frames,'Fotogramas medidos')+
    metric(r.bones,'Huesos creados')+
    metric(r.morphs,'Morph targets')+
    metric((r.bytes/1024).toFixed(1)+' KB','Buffers estimados')+
    metric(r.webgl,'Backend gráfico');
  state(prefix+'Status','PRUEBA COMPLETADA','ok');
}
async function run(which){
  if(busy)return;busy=true;
  for(const id of ['runBoth','runThree','runBabylon'])$(id).disabled=true;
  $('canvasMessage').style.display='none';deviceSummary();
  try{
    if(which==='three'||which==='both'){state('runState','PROBANDO THREE.JS');state('threeStatus','EJECUTANDO');showResult('three',await runThree());}
    if(which==='babylon'||which==='both'){state('runState','PROBANDO BABYLON');state('babylonStatus','EJECUTANDO');showResult('babylon',await runBabylon());}
    state('runState','COMPARACIÓN FINALIZADA','ok');
  }catch(error){
    console.error(error);state('runState','ERROR','bad');$('canvasMessage').style.display='grid';$('canvasMessage').textContent='La prueba se detuvo: '+error.message;
    if(which==='three'||which==='both')state('threeStatus','ERROR','bad');
    if(which==='babylon'||which==='both')state('babylonStatus','ERROR','bad');
  }finally{busy=false;for(const id of ['runBoth','runThree','runBabylon'])$(id).disabled=false;}
}
$('runBoth').addEventListener('click',()=>run('both'));
$('runThree').addEventListener('click',()=>run('three'));
$('runBabylon').addEventListener('click',()=>run('babylon'));
deviceSummary();
