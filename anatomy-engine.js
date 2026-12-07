import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

function ellipsoid(material,position,scale,rotationZ=0){
  const geometry=new THREE.SphereGeometry(1,32,24);
  geometry.scale(scale[0],scale[1],scale[2]);
  const mesh=new THREE.Mesh(geometry,material);
  mesh.position.set(...position);
  mesh.rotation.z=rotationZ;
  return mesh;
}

// Reuse the body's own skin atlas around the pelvis instead of painting a guessed
// flat skin colour onto separate anatomy pieces.
function pelvisSurface(body,hips){
  const position=body.geometry.getAttribute('position');
  const uv=body.geometry.getAttribute('uv');
  if(!position||!uv)return null;
  body.geometry.computeBoundingBox();
  const box=body.geometry.boundingBox;
  if(!box)return null;
  const dims=box.getSize(new THREE.Vector3());
  // HumanForge's Hips bone is built from the actual MakeHuman pelvis landmarks.
  // Convert its world position back into body-local space, then move slightly
  // inferiorly to the pubic region. A fraction of total body height put the old
  // anatomy near the knee on this rig.
  const pelvisWorld=hips.getWorldPosition(new THREE.Vector3());
  const pelvisLocal=body.worldToLocal(pelvisWorld);
  const centerX=pelvisLocal.x;
  const y=pelvisLocal.y-dims.y*.07;
  const band=Math.max(.018,dims.y*.018);
  const side=Math.max(.045,dims.x*.16);
  let front=-Infinity;
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),py=position.getY(i),z=position.getZ(i);
    if(Math.abs(py-y)<=band&&Math.abs(x-centerX)<=side)front=Math.max(front,z);
  }
  if(!Number.isFinite(front)){
    for(let i=0;i<position.count;i++){
      if(Math.abs(position.getY(i)-y)<=band)front=Math.max(front,position.getZ(i));
    }
  }
  if(!Number.isFinite(front))return null;
  const depth=Math.max(.018,dims.z*.10);
  const samples=[];
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),py=position.getY(i),z=position.getZ(i);
    if(Math.abs(py-y)>band*2.4||Math.abs(x-centerX)>side*1.5||z<front-depth*1.8||z>front+depth*.25)continue;
    samples.push({x,y:py,z,u:uv.getX(i),v:uv.getY(i)});
  }
  if(!samples.length)return null;
  return {x:centerX,y,z:front+Math.max(.001,dims.z*.002),samples};
}

// Each generated vertex samples the UV of its nearest real pelvis vertex. This keeps
// the body's actual skin atlas coordinates instead of stretching a rectangular atlas
// crop across a separate primitive (which can pull in neighbouring texture islands).
function applyPelvisSkinUV(mesh,surface){
  const position=mesh.geometry.getAttribute('position');
  const uv=mesh.geometry.getAttribute('uv');
  if(!position||!uv||!surface?.samples?.length)return;
  const samples=surface.samples;
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
    let nearest=null,best=Infinity;
    for(const sample of samples){
      const dx=x-sample.x,dy=y-sample.y,dz=z-sample.z;
      const distance=dx*dx+dy*dy+dz*dz;
      if(distance<best){best=distance;nearest=sample;}
    }
    if(nearest)uv.setXY(i,nearest.u,nearest.v);
  }
  uv.needsUpdate=true;
}

export class GenitalAnatomyManager{
  constructor(avatar){this.avatar=avatar;this.root=null;}
  update(config={},visible=true){
    if(this.root){
      this.root.parent?.remove(this.root);
      this.root.traverse(o=>{if(o.geometry)o.geometry.dispose();});
      this.root=null;
    }
    if(config.enabled===false)return;
    const body=this.avatar.body;
    if(!body||!body.geometry)return;
    body.updateMatrixWorld(true);
    const hips=this.avatar.bones?.find(b=>/hips/i.test(b.name))||this.avatar.bones?.find(b=>/pelvis/i.test(b.name));
    if(!hips)return;
    hips.updateMatrixWorld(true);
    const surface=pelvisSurface(body,hips);
    if(!surface)return;
    const scale=Math.max(.65,Math.min(1.5,Number(config.size||1)));
    const width=Math.max(.65,Math.min(1.5,Number(config.width||1)));
    const volume=Math.max(.65,Math.min(1.5,Number(config.volume||1)));
    const material=Array.isArray(body.material)?body.material[0]:body.material;
    // Keep the transform origin at the anatomical centre, not at the hips bone.
    // This makes XYZ rotation spin the anatomy in place instead of orbiting it
    // around the pelvis anchor, which was especially noticeable on the female model.
    const group=new THREE.Group();
    group.name='SWORD-GENITAL-ANATOMY';
    const pivot=new THREE.Group();
    pivot.name='SWORD-GENITAL-ROTATION-PIVOT';
    pivot.position.set(surface.x,surface.y,surface.z);
    group.add(pivot);
    const femaleCurve=config.gender==='female'?THREE.MathUtils.clamp(Number(config.curve)||0,-.03,.03):0;
    const add=mesh=>{
      if(femaleCurve){
        const vertices=mesh.geometry.getAttribute('position');
        const centerY=mesh.position.y-surface.y;
        for(let i=0;i<vertices.count;i++){
          const along=THREE.MathUtils.clamp((vertices.getY(i)+centerY)/.043,-1.4,1.4);
          vertices.setZ(i,vertices.getZ(i)+femaleCurve*along*along);
        }
        vertices.needsUpdate=true;
        mesh.geometry.computeVertexNormals();
      }
      applyPelvisSkinUV(mesh,surface);
      mesh.position.sub(new THREE.Vector3(surface.x,surface.y,surface.z));
      mesh.castShadow=true;
      mesh.receiveShadow=true;
      mesh.userData.swordStudioIntegratedSkin=true;
      pivot.add(mesh);
    };
    const y=surface.y,z=surface.z;
    if(config.gender==='male'){
      const length=.105*scale,shaftRadius=.016*width;
      const profile=[
        new THREE.Vector2(shaftRadius*.82,0),
        new THREE.Vector2(shaftRadius, length*.12),
        new THREE.Vector2(shaftRadius*.92, length*.55),
        new THREE.Vector2(shaftRadius*1.04, length*.82),
        new THREE.Vector2(shaftRadius*1.28, length*.91),
        new THREE.Vector2(shaftRadius*1.12, length),
        new THREE.Vector2(0,length)
      ];
      const shaftGeometry=new THREE.LatheGeometry(profile,40);
      shaftGeometry.rotateX(Math.PI/2);
      const shaft=new THREE.Mesh(shaftGeometry,material);
      shaft.position.set(surface.x,y,z+.001);
      add(shaft);
      add(ellipsoid(material,[surface.x,y,z+length+.001],[shaftRadius*1.28,shaftRadius*1.12,shaftRadius*.9]));
      const testicleSize=.019*volume;
      add(ellipsoid(material,[surface.x-.016*width,y-.031,z+.022],[testicleSize,testicleSize*1.18,testicleSize]));
      add(ellipsoid(material,[surface.x+.016*width,y-.031,z+.022],[testicleSize,testicleSize*1.18,testicleSize]));
    }else{
      const outer=.014*volume,inner=.0065*width;
      add(ellipsoid(material,[surface.x-outer,y-.002,z+.012],[outer,.043*scale,.013*volume],-.12));
      add(ellipsoid(material,[surface.x+outer,y-.002,z+.012],[outer,.043*scale,.013*volume],.12));
      add(ellipsoid(material,[surface.x-inner,y-.002,z+.023],[inner,.031*scale,.007*width],-.10));
      add(ellipsoid(material,[surface.x+inner,y-.002,z+.023],[inner,.031*scale,.007*width],.10));
      add(ellipsoid(material,[surface.x,y+.031*scale,z+.026],[.008*width,.009*scale,.008*volume]));
    }
    group.userData.swordStudioSkinMaterial=material.uuid;
    hips.updateMatrixWorld(true);
    const relative=new THREE.Matrix4().copy(hips.matrixWorld).invert().multiply(body.matrixWorld);
    relative.decompose(group.position,group.quaternion,group.scale);
    const offset=config.position||{};
    group.position.add(new THREE.Vector3(Number(offset.x)||0,Number(offset.y)||0,Number(offset.z)||0));
    const rotation=config.rotation||{};
    pivot.rotation.order='XYZ';
    pivot.rotation.set(
      THREE.MathUtils.degToRad(Number(rotation.x)||0),
      THREE.MathUtils.degToRad(Number(rotation.y)||0),
      THREE.MathUtils.degToRad(Number(rotation.z)||0)
    );
    group.visible=visible!==false;
    hips.add(group);
    this.root=group;
  }
}
