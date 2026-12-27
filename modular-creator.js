import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const uid=()=> 'forge-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7);
const PALETTES={
  cloth:{color:'#596b78',roughness:.82,metalness:0},
  leather:{color:'#68442f',roughness:.58,metalness:.04},
  armor:{color:'#788b9b',roughness:.34,metalness:.72},
  scale:{color:'#3e7e79',roughness:.46,metalness:.12},
  horn:{color:'#b7a68d',roughness:.62,metalness:0},
  fur:{color:'#8b745e',roughness:.94,metalness:0}
};

const materialTextureCache=new Map();
function proceduralMaterialMaps(kind){
  if(materialTextureCache.has(kind))return materialTextureCache.get(kind);
  if(typeof document==='undefined')return {};
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=512;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#858585';ctx.fillRect(0,0,512,512);
  if(kind==='cloth'){
    ctx.strokeStyle='#a4a4a4';ctx.lineWidth=2;
    for(let i=0;i<=512;i+=8){ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i,512);ctx.stroke();ctx.beginPath();ctx.moveTo(0,i);ctx.lineTo(512,i);ctx.stroke();}
    ctx.strokeStyle='#666';ctx.lineWidth=1;
    for(let i=4;i<=512;i+=8){ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i,512);ctx.stroke();ctx.beginPath();ctx.moveTo(0,i);ctx.lineTo(512,i);ctx.stroke();}
  }else if(kind==='leather'){
    for(let i=0;i<1800;i++){const x=(i*73)%512,y=(i*151)%512,r=1+(i%3);ctx.fillStyle=i%2?'#777':'#999';ctx.globalAlpha=.28;ctx.beginPath();ctx.ellipse(x,y,r*1.6,r,0,0,Math.PI*2);ctx.fill();}ctx.globalAlpha=1;
  }else if(kind==='armor'){
    ctx.strokeStyle='#b0b0b0';ctx.lineWidth=2;for(let y=0;y<512;y+=5){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(512,y+2);ctx.stroke();}
    ctx.strokeStyle='#707070';ctx.lineWidth=1;for(let y=2;y<512;y+=11){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(512,y+1);ctx.stroke();}
  }else if(kind==='scale'){
    ctx.strokeStyle='#b0b0b0';ctx.lineWidth=2;for(let y=-24;y<540;y+=22){for(let x=-20;x<540;x+=28){const ox=((Math.floor(y/22)%2)+2)%2*14;ctx.beginPath();ctx.arc(x+ox,y,15,Math.PI,Math.PI*2);ctx.stroke();}}
  }else if(kind==='fur'){
    ctx.strokeStyle='#b4b4b4';ctx.lineWidth=2;for(let i=0;i<280;i++){const x=(i*47)%512,y=(i*83)%512;ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+5,y-9,x+11,y-17);ctx.stroke();}
  }else{
    ctx.strokeStyle='#aaa';ctx.lineWidth=2;for(let i=0;i<120;i++){const x=(i*61)%512;ctx.beginPath();ctx.moveTo(x,0);ctx.bezierCurveTo(x-8,160,x+8,340,x,512);ctx.stroke();}
  }
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.wrapS=map.wrapT=THREE.RepeatWrapping;map.repeat.set(2,2);map.anisotropy=4;
  const bump=map.clone();bump.colorSpace=THREE.NoColorSpace;bump.needsUpdate=true;
  const maps={map,bumpMap:bump};materialTextureCache.set(kind,maps);return maps;
}
function materialFor(config){
  const kind=config.material||'cloth',preset=PALETTES[kind]||PALETTES.cloth,maps=proceduralMaterialMaps(kind);
  return new THREE.MeshStandardMaterial({
    color:config.color||preset.color,roughness:config.roughness??preset.roughness,
    metalness:config.metalness??preset.metalness,side:THREE.DoubleSide,
    bumpScale:kind==='armor'?.003:kind==='cloth'?.006:.012,
    ...maps,vertexColors:false
  });
}
function bodyInfo(avatar){
  const body=avatar?.body;
  if(!body?.isSkinnedMesh||!body.skeleton||!body.geometry?.attributes?.position)throw new Error('La base necesita una malla corporal con esqueleto y pesos de piel.');
  const g=body.geometry;
  if(!g.boundingBox)g.computeBoundingBox();
  return {body,g,box:g.boundingBox.clone(),height:g.boundingBox.max.y-g.boundingBox.min.y,width:g.boundingBox.max.x-g.boundingBox.min.x,depth:g.boundingBox.max.z-g.boundingBox.min.z};
}
function bindToBody(avatar,positions,indices,uvs,config,name){
  const {body,g}=bodyInfo(avatar),source=g.attributes.position,sourceJ=g.attributes.skinIndex,sourceW=g.attributes.skinWeight;
  if(!sourceJ||!sourceW)throw new Error('La malla base no contiene pesos de piel utilizables.');
  const out=new THREE.BufferGeometry();
  out.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  out.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
  out.setIndex(indices);
  const skinIndex=[],skinWeight=[],nearestIndices=[];
  const p=new THREE.Vector3(),q=new THREE.Vector3();
  for(let i=0;i<positions.length/3;i++){
    p.fromArray(positions,i*3);let best=Infinity,nearest=0;
    for(let j=0;j<source.count;j++){
      q.fromBufferAttribute(source,j);const d=p.distanceToSquared(q);
      if(d<best){best=d;nearest=j;}
    }
    nearestIndices.push(nearest);
    for(let k=0;k<4;k++){skinIndex.push(sourceJ.getComponent(nearest,k));skinWeight.push(sourceW.getComponent(nearest,k));}
  }
  out.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(skinIndex,4));
  out.setAttribute('skinWeight',new THREE.Float32BufferAttribute(skinWeight,4));
  if(g.morphAttributes?.position?.length){
    out.morphAttributes.position=g.morphAttributes.position.map(attr=>{
      const values=[];
      for(let i=0;i<nearestIndices.length;i++){
        const index=nearestIndices[i],offset=i*3;
        if(g.morphTargetsRelative)values.push(attr.getX(index),attr.getY(index),attr.getZ(index));
        else values.push(
          positions[offset]+attr.getX(index)-source.getX(index),
          positions[offset+1]+attr.getY(index)-source.getY(index),
          positions[offset+2]+attr.getZ(index)-source.getZ(index)
        );
      }
      return new THREE.Float32BufferAttribute(values,3);
    });
    out.morphTargetsRelative=g.morphTargetsRelative;
  }
  out.computeVertexNormals();out.computeBoundingBox();out.computeBoundingSphere();
  const mesh=new THREE.SkinnedMesh(out,materialFor(config));
  mesh.name=name;mesh.userData.swordStudioCustomAsset=true;mesh.userData.swordStudioAssetId=config.id||null;
  mesh.position.copy(body.position);mesh.quaternion.copy(body.quaternion);mesh.scale.copy(body.scale);
  mesh.bind(body.skeleton,body.bindMatrix);
  if(body.morphTargetDictionary){mesh.morphTargetDictionary={...body.morphTargetDictionary};mesh.morphTargetInfluences=[...(body.morphTargetInfluences||[])];}
  avatar.group.add(mesh);
  return mesh;
}
function loft(profile,segments=28){
  const positions=[],uvs=[],indices=[];
  for(let r=0;r<profile.length;r++){
    const [y,rx,rz,cx=0,cz=0]=profile[r];
    for(let s=0;s<=segments;s++){
      const a=s/segments*Math.PI*2;
      positions.push(cx+Math.cos(a)*rx,y,cz+Math.sin(a)*rz);
      uvs.push(s/segments,r/Math.max(1,profile.length-1));
    }
  }
  for(let r=0;r<profile.length-1;r++)for(let s=0;s<segments;s++){
    const a=r*(segments+1)+s,b=a+segments+1;
    indices.push(a,b,a+1,b,b+1,a+1);
  }
  return {positions,uvs,indices};
}
export function createGarment(avatar,config={}){
  const info=bodyInfo(avatar),{box,height,width,depth}=info;
  const type=config.type||'top',id=config.id||uid(),base=box.min.y;
  const x=width,z=depth;
  let profile=[];
  if(type==='top'||type==='armor'||type==='dress'){
    profile=type==='dress'
      ? [[.47,.11*x,.10*z],[.52,.12*x,.105*z],[.65,.145*x,.12*z],[.78,.17*x,.13*z],[.86,.145*x,.105*z]]
      : [[.57,.105*x,.095*z],[.61,.12*x,.105*z],[.72,.145*x,.115*z],[.82,.17*x,.105*z],[.86,.14*x,.085*z]];
    profile=profile.map(([y,rx,rz])=>[base+y*height,rx,rz]);
    if(type==='armor')profile=profile.map(([y,rx,rz])=>[y,rx*1.08,rz*1.12]);
  }else if(type==='pants'){
    const p=loft([[.04,.045*x,.045*z],[.18,.05*x,.05*z],[.34,.055*x,.055*z],[.52,.075*x,.07*z],[.59,.14*x,.11*z]].map(([y,rx,rz])=>[base+y*height,rx,rz]),20);
    const left=loft([[.04,.045*x,.045*z,-.075*x],[.18,.05*x,.05*z,-.075*x],[.34,.052*x,.05*z,-.075*x],[.52,.055*x,.055*z,-.075*x]].map(([y,rx,rz,cx])=>[base+y*height,rx,rz,cx]),18);
    const right=loft([[.04,.045*x,.045*z,.075*x],[.18,.05*x,.05*z,.075*x],[.34,.052*x,.05*z,.075*x],[.52,.055*x,.055*z,.075*x]].map(([y,rx,rz,cx])=>[base+y*height,rx,rz,cx]),18);
    const all=[left,right];const positions=[],uvs=[],indices=[];
    for(const part of all){const offset=positions.length/3;positions.push(...part.positions);uvs.push(...part.uvs);indices.push(...part.indices.map(v=>v+offset));}
    const waist=loft([[.50,.145*x,.115*z],[.60,.145*x,.115*z]].map(([y,rx,rz])=>[base+y*height,rx,rz]),24);
    const offset=positions.length/3;positions.push(...waist.positions);uvs.push(...waist.uvs);indices.push(...waist.indices.map(v=>v+offset));
    profile=null;
    const mesh=bindToBody(avatar,positions,indices,uvs,{...config,material:config.material||'cloth'},'Ropa modular · '+type+' · '+id);
    return {id,type,name:config.name||'Pantalón modular',mesh,config:{...config,id,type}};
  }else if(type==='skirt'){
    profile=[[.51,.14*x,.11*z],[.48,.15*x,.12*z],[.38,.19*x,.15*z],[.24,.23*x,.18*z]].map(([y,rx,rz])=>[base+y*height,rx,rz]);
  }else if(type==='cape'){
    profile=[[.84,.14*x,.07*z],[.72,.18*x,.08*z],[.5,.25*x,.09*z],[.22,.32*x,.1*z],[.08,.36*x,.1*z]].map(([y,rx,rz])=>[base+y*height,rx,rz]);
  }else if(type==='boots'){
    profile=[[.03,.065*x,.07*z],[.10,.065*x,.075*z],[.18,.06*x,.06*z],[.28,.052*x,.05*z]].map(([y,rx,rz])=>[base+y*height,rx,rz]);
  }else if(type==='collar'){
    profile=[[.79,.16*x,.095*z],[.84,.15*x,.09*z],[.88,.13*x,.08*z]].map(([y,rx,rz])=>[base+y*height,rx,rz]);
  }else if(type==='belt'){
    profile=[[.53,.15*x,.115*z],[.57,.15*x,.115*z]].map(([y,rx,rz])=>[base+y*height,rx,rz]);
  }else if(type==='bracers'){
    profile=[[.36,.045*x,.045*z],[.43,.05*x,.05*z]].map(([y,rx,rz])=>[base+y*height,rx,rz]);
  }else if(type==='sleeves'||type==='shoulderPads'){
    const positions=[],uvs=[],indices=[];
    for(const side of [-1,1]){
      const part=type==='sleeves'
        ? loft([[.69,.045*x,.045*z,side*.17*x],[.76,.05*x,.05*z,side*.19*x],[.84,.055*x,.055*z,side*.18*x]].map(([y,rx,rz,cx])=>[base+y*height,rx,rz,cx]),18)
        : (()=>{const geo=new THREE.SphereGeometry(.085*x,14,10);const a=geo.attributes.position;const p=[],u=[],ix=[];for(let i=0;i<a.count;i++){p.push(a.getX(i)+side*.155*x,base+.84*height+a.getY(i)*.18,a.getZ(i));u.push(geo.attributes.uv.getX(i),geo.attributes.uv.getY(i));}ix.push(...geo.index.array);return{positions:p,uvs:u,indices:ix};})();
      const offset=positions.length/3;positions.push(...part.positions);uvs.push(...part.uvs);indices.push(...part.indices.map(v=>v+offset));
    }
    const mesh=bindToBody(avatar,positions,indices,uvs,{...config,material:config.material||(type==='shoulderPads'?'armor':'cloth')},'Pieza modular · '+type+' · '+id);
    mesh.userData.swordStudioAssetId=id;
    return {id,type,name:config.name||type,mesh,config:{...config,id,type}};
  }else if(type==='gloves'){
    profile=[[.69,.04*x,.04*z],[.76,.045*x,.04*z],[.83,.05*x,.045*z]].map(([y,rx,rz])=>[base+y*height,rx,rz]);
  }else throw new Error('Tipo de prenda no reconocido.');
  const geo=loft(profile,32);
  const mesh=bindToBody(avatar,geo.positions,geo.indices,geo.uvs,{...config,material:config.material||'cloth'},'Ropa modular · '+type+' · '+id);
  return {id,type,name:config.name||'Prenda modular',mesh,config:{...config,id,type}};
}

function boneMap(avatar){
  const map=new Map();avatar.group.traverse(node=>{if(node.isBone)map.set(node.name.toLowerCase(),node);});return map;
}
function findBone(map,pattern){return [...map].find(([name])=>pattern.test(name))?.[1]||null;}
function addBoneMesh(avatar,bone,geometry,material,name,position=[0,0,0],rotation=[0,0,0]){
  if(!bone)throw new Error('No se encontró el hueso necesario para este rasgo.');
  const mesh=new THREE.Mesh(geometry,materialFor({material:material||'horn',color:material==='fur'?'#8b745e':undefined}));
  mesh.name=name;mesh.userData.swordStudioRaceFeature=true;
  mesh.position.set(...position);mesh.rotation.set(...rotation);bone.add(mesh);return mesh;
}
export function createRaceFeature(avatar,config={}){
  const type=config.type||'horns',map=boneMap(avatar),head=findBone(map,/head/),hips=findBone(map,/hips|pelvis/),chest=findBone(map,/spine2|spine3|chest|upperchest|spine1/),handL=findBone(map,/lefthand/),handR=findBone(map,/righthand/);
  const color=config.color||'#b7a68d',material=materialFor({material:config.material||'horn',color,roughness:config.roughness??.62,metalness:config.metalness??0});
  const made=[];const assetId=config.id||uid();
  const cone=(r,h)=>new THREE.ConeGeometry(r,h,12,4);
  if(type==='horns'){
    for(const side of [-1,1]){const mesh=addBoneMesh(avatar,head,new THREE.ConeGeometry(.045,.22,16,5), 'horn', 'Cuerno '+side,[side*.075,.11,.025],[0,0,side*.32]);mesh.material=material.clone();mesh.material.color.set(color);made.push(mesh);}
  }else if(type==='ears'){
    for(const side of [-1,1]){const mesh=addBoneMesh(avatar,head,new THREE.ConeGeometry(.055,.22,16,3),'fur','Oreja semihumana '+side,[side*.14,.07,0],[0,0,side*-0.5]);mesh.scale.set(.75,1.35,.55);mesh.material=material.clone();made.push(mesh);}
  }else if(type==='tail'){
    const curve=new THREE.CatmullRomCurve3([new THREE.Vector3(0,-.08,-.02),new THREE.Vector3(0,-.12,-.18),new THREE.Vector3(0,-.02,-.34),new THREE.Vector3(.03,.08,-.48)]);
    const mesh=addBoneMesh(avatar,hips,new THREE.TubeGeometry(curve,24,.035,10,false),'fur','Cola semihumana');
    mesh.material=material.clone();made.push(mesh);
  }else if(type==='wings'){
    for(const side of [-1,1]){
      const shape=new THREE.Shape();shape.moveTo(0,0);shape.quadraticCurveTo(side*.2,.16,side*.38,.28);shape.quadraticCurveTo(side*.32,.04,side*.22,-.18);shape.quadraticCurveTo(side*.1,-.1,0,0);
      const geo=new THREE.ShapeGeometry(shape,12);const mesh=addBoneMesh(avatar,chest,geo,'fur','Ala semihumana '+side,[side*.1,.02,-.08],[0,side*.08,side*.12]);
      mesh.material=material.clone();mesh.material.side=THREE.DoubleSide;made.push(mesh);
    }
  }else if(type==='claws'){
    for(const hand of [handL,handR])if(hand)for(let i=0;i<4;i++){
      const mesh=addBoneMesh(avatar,hand,cone(.012,.09),'horn','Garra '+i,[((i-1.5)*.025),-.035,.045],[Math.PI/2,0,0]);mesh.material=material.clone();made.push(mesh);
    }
  }else if(type==='fangs'){
    for(const side of [-1,1]){const mesh=addBoneMesh(avatar,head,cone(.012,.055),'horn','Colmillo '+side,[side*.035,-.075,.095],[Math.PI,0,0]);mesh.material=material.clone();made.push(mesh);}
  }else if(type==='scales'){
    const positions=[];for(let y=-.06;y<=.16;y+=.045)for(let x=-.11;x<=.11;x+=.04)positions.push([x,y,.09]);
    for(const [x,y,z] of positions){const mesh=addBoneMesh(avatar,chest,new THREE.SphereGeometry(.022,8,6),'scale','Escama corporal',[x,y,z]);mesh.scale.set(1,.55,.22);mesh.material=material.clone();made.push(mesh);}
  }else if(type==='fur'){
    for(const side of [-1,1]){const mesh=addBoneMesh(avatar,head,new THREE.SphereGeometry(.075,10,8),'fur','Pelaje facial '+side,[side*.09,-.015,.07]);mesh.scale.set(1,.7,.55);mesh.material=material.clone();made.push(mesh);}
  }else if(type==='mane'){
    for(let i=0;i<7;i++){const x=(i-3)*.045;const mesh=addBoneMesh(avatar,head,new THREE.SphereGeometry(.065,10,8),'fur','Melena animal '+i,[x,-.015,-.045]);mesh.scale.set(.8,1.55,.8);mesh.material=material.clone();made.push(mesh);}
  }else if(type==='muzzle'){
    const mesh=addBoneMesh(avatar,head,new THREE.SphereGeometry(.085,16,12),'fur','Hocico semihumano',[0,-.055,.12]);mesh.scale.set(1.1,.65,.8);mesh.material=material.clone();made.push(mesh);
  }else throw new Error('Rasgo semihumano no reconocido.');
  for(const mesh of made)mesh.userData.swordStudioAssetId=assetId;
  return {id:assetId,type,name:config.name||type,meshes:made,config:{...config,id:assetId,type}};
}
export function removeCustomObjects(root,predicate){
  const removed=[];root.traverse(node=>{if(node!==root&&predicate(node))removed.push(node);});
  for(const node of removed){node.parent?.remove(node);node.geometry?.dispose?.();if(Array.isArray(node.material))node.material.forEach(m=>m.dispose?.());else node.material?.dispose?.();}
  return removed.length;
}
export function makeAssetId(){return uid();}
