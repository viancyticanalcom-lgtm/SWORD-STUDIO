import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

function skinColor(skin=''){
  if(/african|dark|deep/i.test(skin))return '#805744';
  if(/asian|olive|tan|middle/i.test(skin))return '#b98770';
  if(/caucasian|light|pale/i.test(skin))return '#c9957d';
  return '#b98570';
}
function matchingSkin(body,skin){
  try{
    const image=body.material?.map?.image;if(!image)return skinColor(skin);
    const canvas=document.createElement('canvas');canvas.width=48;canvas.height=48;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(image,0,0,48,48);
    const pixels=ctx.getImageData(0,0,48,48).data;let r=0,g=0,b=0,n=0;
    for(let i=0;i<pixels.length;i+=4){
      const R=pixels[i],G=pixels[i+1],B=pixels[i+2];
      if(pixels[i+3]<32||R<35||R>245||G<20||G>235||B<10||B>220)continue;
      if(R<G*.92||G<B*.92)continue;
      r+=R;g+=G;b+=B;n++;
    }
    if(!n)return skinColor(skin);
    return '#'+[r/n,g/n,b/n].map(v=>Math.round(v).toString(16).padStart(2,'0')).join('');
  }catch{return skinColor(skin);}
}
function ellipsoid(material,position,scale,rotationZ=0){
  const geometry=new THREE.SphereGeometry(1,28,20);
  geometry.scale(scale[0],scale[1],scale[2]);
  const mesh=new THREE.Mesh(geometry,material);
  mesh.position.set(...position);mesh.rotation.z=rotationZ;
  return mesh;
}
export class GenitalAnatomyManager{
  constructor(avatar){this.avatar=avatar;this.root=null;}
  update(config={},visible=true){
    if(this.root){
      this.root.parent?.remove(this.root);
      this.root.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material&&!Array.isArray(o.material))o.material.dispose();});
      this.root=null;
    }
    if(!visible||config.enabled===false)return;
    const body=this.avatar.body;
    if(!body)return;
    body.updateMatrixWorld(true);body.geometry.computeBoundingBox();
    const box=body.geometry.boundingBox;if(!box)return;
    const dims=box.getSize(new THREE.Vector3());
    const y=box.min.y+dims.y*.385;
    const z=box.max.z+.009;
    const scale=Math.max(.65,Math.min(1.5,Number(config.size||1)));
    const width=Math.max(.65,Math.min(1.5,Number(config.width||1)));
    const volume=Math.max(.65,Math.min(1.5,Number(config.volume||1)));
    const material=new THREE.MeshStandardMaterial({color:matchingSkin(body,config.skin||''),roughness:.72,metalness:0});
    const group=new THREE.Group();group.name='SWORD-GENITAL-ANATOMY';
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
      const shaftGeometry=new THREE.LatheGeometry(profile,32);shaftGeometry.rotateX(Math.PI/2);
      const shaft=new THREE.Mesh(shaftGeometry,material);shaft.position.set(0,y,z+.004);group.add(shaft);
      group.add(ellipsoid(material,[0,y,z+length+.004],[shaftRadius*1.28,shaftRadius*1.12,shaftRadius*.9]));
      const testicleSize=.019*volume;
      group.add(ellipsoid(material,[-.016*width,y-.031,z+.022],[testicleSize,testicleSize*1.18,testicleSize]));
      group.add(ellipsoid(material,[.016*width,y-.031,z+.022],[testicleSize,testicleSize*1.18,testicleSize]));
    }else{
      const outer=.014*volume,inner=.0065*width;
      group.add(ellipsoid(material,[-outer,y-.002,z+.012],[outer, .043*scale, .013*volume],-.12));
      group.add(ellipsoid(material,[outer,y-.002,z+.012],[outer, .043*scale, .013*volume],.12));
      group.add(ellipsoid(material,[-inner,y-.002,z+.023],[inner,.031*scale,.007*width],-.10));
      group.add(ellipsoid(material,[inner,y-.002,z+.023],[inner,.031*scale,.007*width],.10));
      group.add(ellipsoid(material,[0,y+.031*scale,z+.026],[.008*width,.009*scale,.008*volume]));
    }
    const hips=this.avatar.bones?.find(b=>/hips/i.test(b.name))||this.avatar.bones?.find(b=>/pelvis/i.test(b.name));
    if(hips){
      hips.updateMatrixWorld(true);
      const relative=new THREE.Matrix4().copy(hips.matrixWorld).invert().multiply(body.matrixWorld);
      relative.decompose(group.position,group.quaternion,group.scale);
      hips.add(group);
    }else{
      this.avatar.group.add(group);
      group.position.set(0,0,0);
    }
    this.root=group;
  }
}
