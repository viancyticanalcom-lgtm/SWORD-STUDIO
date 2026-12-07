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
function applyPelvisSkinUV(mesh,surface,origin={x:0,y:0,z:0}){
  const position=mesh.geometry.getAttribute('position');
  let uv=mesh.geometry.getAttribute('uv');
  if(!position||!surface?.samples?.length)return;
  if(!uv){uv=new THREE.BufferAttribute(new Float32Array(position.count*2),2);mesh.geometry.setAttribute('uv',uv);}
  const samples=surface.samples;
  for(let i=0;i<position.count;i++){
    const x=position.getX(i)+origin.x,y=position.getY(i)+origin.y,z=position.getZ(i)+origin.z;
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
      const bodyMaterials=new Set(Array.isArray(this.avatar.body?.material)?this.avatar.body.material:[this.avatar.body?.material]);
      this.root.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){const materials=Array.isArray(o.material)?o.material:[o.material];for(const material of materials)if(material&&!bodyMaterials.has(material)){material.map?.dispose();material.bumpMap?.dispose();material.dispose();}}});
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
      // Smooth, tapered surface folds replace the old stack of intersecting ellipsoids.
      const tissuePixels=new Uint8Array(64*128*4);
      for(let y=0;y<128;y++)for(let x=0;x<64;x++){
        const i=(y*64+x)*4;
        const grain=(Math.sin(x*1.71+y*.63)+Math.cos(y*1.37-x*.29))*3.2+((x*17+y*29)%7-3);
        tissuePixels[i]=Math.max(0,Math.min(255,157+grain));
        tissuePixels[i+1]=Math.max(0,Math.min(255,91+grain*.72));
        tissuePixels[i+2]=Math.max(0,Math.min(255,103+grain*.8));
        tissuePixels[i+3]=255;
      }
      const tissueTexture=new THREE.DataTexture(tissuePixels,64,128,THREE.RGBAFormat);
      tissueTexture.colorSpace=THREE.SRGBColorSpace;tissueTexture.needsUpdate=true;
      const innerMaterial=new THREE.MeshStandardMaterial({color:0xffffff,map:tissueTexture,bumpMap:tissueTexture,bumpScale:.00012,roughness:.8,metalness:0});
      const centerMaterial=new THREE.MeshStandardMaterial({color:0xffffff,map:tissueTexture,bumpMap:tissueTexture,bumpScale:.0001,roughness:.86,metalness:0});
      const makeFold=(side,inner=false)=>{
        const rows=28,cols=10,positions=[],indices=[];
        for(let r=0;r<=rows;r++){
          const t=r/rows,along=Math.sin(Math.PI*t),centerY=-.041+t*.083*scale;
          const baseX=inner?0.0048:0.0105;
          const halfWidth=(inner?0.0032:0.0068)*Math.pow(Math.max(0,along),.72)*width;
          for(let q=0;q<=cols;q++){
            const u=q/cols*2-1,edge=1-u*u;
            const x=side*(baseX+u*halfWidth);
            const z=(inner?0.019:0.013)+Math.pow(Math.max(0,along),.8)*(inner?0.0028:0.0042)*edge*volume+femaleCurve*Math.pow(Math.min(1.4,Math.abs(centerY)/.043),2);
            positions.push(x,centerY,z);
          }
        }
        for(let r=0;r<rows;r++)for(let q=0;q<cols;q++){
          const a=r*(cols+1)+q,b=a+cols+1;
          if(side<0)indices.push(a,b,a+1,a+1,b,b+1);
          else indices.push(a,a+1,b,a+1,b+1,b);
        }
        const geometry=new THREE.BufferGeometry();
        geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
        geometry.setIndex(indices);geometry.computeVertexNormals();
        const mesh=new THREE.Mesh(geometry,inner?innerMaterial:material);
        mesh.castShadow=true;mesh.receiveShadow=true;
        if(!inner){applyPelvisSkinUV(mesh,surface,{x:surface.x,y:surface.y,z:surface.z});mesh.userData.swordStudioIntegratedSkin=true;}
        pivot.add(mesh);
      };
      makeFold(-1);makeFold(1);makeFold(-1,true);makeFold(1,true);
      const centerGeometry=new THREE.SphereGeometry(1,32,20);
      centerGeometry.scale(.0048,.019*scale,.0018);
      const centerMesh=new THREE.Mesh(centerGeometry,centerMaterial);
      centerMesh.position.set(0,-.001,.0205);pivot.add(centerMesh);
      // Optional, deterministic procedural hair strands that follow the pelvis anchor.
      const hairConfig=config.pubicHair||{};
      if(hairConfig.enabled!==false){
        const density=THREE.MathUtils.clamp(Number(hairConfig.density??55),0,100);
        const length=THREE.MathUtils.clamp(Number(hairConfig.length??1),.35,1.6);
        const hairColor=typeof hairConfig.color==='string'?hairConfig.color:'#49352e';
        const hairMaterial=new THREE.MeshStandardMaterial({color:hairColor,roughness:.92,metalness:0});
        const strandCount=Math.round(8+density*.72);
        const hairGroup=new THREE.Group();hairGroup.name='SWORD-PUBIC-HAIR';
        for(let i=0;i<strandCount;i++){
          const a=i*2.399963229728653,radial=Math.sqrt((i+.5)/strandCount);
          const x=Math.cos(a)*.031*radial,y=.027+Math.sin(a)*.027*radial,curl=(i%3-1)*.002;
          const curve=new THREE.CatmullRomCurve3([
            new THREE.Vector3(x,y,.012),
            new THREE.Vector3(x+curl,y+.006*length,.015),
            new THREE.Vector3(x+curl*.45,y+.014*length,.013)
          ]);
          hairGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve,5,.00055,4,false),hairMaterial));
        }
        pivot.add(hairGroup);
      }
      group.userData.swordStudioAnatomyMaterials=[innerMaterial,centerMaterial];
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
