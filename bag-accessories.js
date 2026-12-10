import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { GLTFLoader } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js';

export class BagAccessoryManager {
  constructor(avatar, catalog=[]) {
    this.avatar=avatar;
    this.catalog=catalog;
    this.loader=new GLTFLoader();
    this.cache=new Map();
    this.root=new THREE.Group();
    this.root.name='SWORD-STUDIO-BAG-ACCESSORIES';
    this.avatar.group.add(this.root);
    this.generation=0;
  }

  async load(item) {
    if(this.cache.has(item.id))return this.cache.get(item.id);
    const promise=this.loader.loadAsync('./assets/accessories/'+item.file).then(gltf=>gltf.scene);
    this.cache.set(item.id,promise);
    try{return await promise;}
    catch(error){this.cache.delete(item.id);throw error;}
  }

  frontSign(body, box) {
    const normal=body?.geometry?.getAttribute('normal');
    const position=body?.geometry?.getAttribute('position');
    if(!normal||!position)return 1;
    let front=0,back=0;
    const height=Math.max(.001,box.max.y-box.min.y);
    const stride=Math.max(1,Math.floor(position.count/14000));
    for(let i=0;i<position.count;i+=stride){
      const y=(position.getY(i)-box.min.y)/height;
      if(y<.48||y>.82)continue;
      const nz=normal.getZ(i);
      if(nz>.2)front+=nz;
      else if(nz<-.2)back-=nz;
    }
    return front>=back?1:-1;
  }

  surfaceAnchor(body, box, xRatio, yRatio, facing) {
    const geometry=body.geometry;
    const position=geometry.getAttribute('position');
    const normal=geometry.getAttribute('normal');
    const width=Math.max(.001,box.max.x-box.min.x);
    const height=Math.max(.001,box.max.y-box.min.y);
    const depth=Math.max(.001,box.max.z-box.min.z);
    const targetX=box.min.x+width*xRatio;
    const targetY=box.min.y+height*yRatio;
    const targetZ=box.min.z+depth*(facing>0?.86:.14);
    let best=-1,bestScore=Infinity;
    const stride=Math.max(1,Math.floor(position.count/50000));
    for(let i=0;i<position.count;i+=stride){
      const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
      const nx=normal?.getX(i)||0,ny=normal?.getY(i)||0,nz=normal?.getZ(i)||0;
      if(facing && nz*facing<.08)continue;
      const dx=(x-targetX)/Math.max(.01,width*.13);
      const dy=(y-targetY)/Math.max(.01,height*.09);
      const dz=(z-targetZ)/Math.max(.01,depth*.24);
      const score=dx*dx+dy*dy+dz*dz+Math.abs(ny)*.12;
      if(score<bestScore){bestScore=score;best=i;}
    }
    if(best<0){
      for(let i=0;i<position.count;i+=stride){
        const dx=(position.getX(i)-targetX)/Math.max(.01,width*.13);
        const dy=(position.getY(i)-targetY)/Math.max(.01,height*.09);
        const dz=(position.getZ(i)-targetZ)/Math.max(.01,depth*.24);
        const score=dx*dx+dy*dy+dz*dz;
        if(score<bestScore){bestScore=score;best=i;}
      }
    }
    if(best<0)throw new Error('No se encontró una superficie corporal para fijar el accesorio.');
    const point=new THREE.Vector3(position.getX(best),position.getY(best),position.getZ(best));
    const direction=new THREE.Vector3(normal?.getX(best)||0,normal?.getY(best)||0,normal?.getZ(best)||facing||1).normalize();
    return {point,direction};
  }

  toAvatarLocal(body, point) {
    const world=body.localToWorld(point.clone());
    return this.avatar.group.worldToLocal(world);
  }

  async setAccessories(ids=[]) {
    const generation=++this.generation;
    this.root.clear();
    const body=this.avatar.body;
    const geometry=body?.geometry;
    if(!geometry?.attributes?.position)return {loaded:0,failed:[]};
    geometry.computeBoundingBox();
    const box=geometry.boundingBox;
    if(!box)return {loaded:0,failed:[]};
    const width=Math.max(.001,box.max.x-box.min.x);
    const height=Math.max(.001,box.max.y-box.min.y);
    const centerX=(box.min.x+box.max.x)*.5;
    const centerZ=(box.min.z+box.max.z)*.5;
    const front=this.frontSign(body,box);
    const failed=[];
    let loaded=0;
    const unique=[...new Set((ids||[]).filter(Boolean))];
    for(let index=0;index<unique.length;index++){
      const id=unique[index];
      const item=this.catalog.find(entry=>entry.id===id);
      if(!item)continue;
      try{
        const source=await this.load(item);
        if(generation!==this.generation)return {loaded,failed};
        const object=source.clone(true);
        const bounds=new THREE.Box3().setFromObject(object);
        const size=bounds.getSize(new THREE.Vector3());
        const center=bounds.getCenter(new THREE.Vector3());
        const targetHeight=height*(Number(item.targetHeightRatio)||.22);
        const scale=targetHeight/Math.max(.001,size.y);
        object.scale.setScalar(scale);
        object.position.set(-center.x*scale,-center.y*scale,-center.z*scale);
        const bagDepth=Math.max(.02,size.z*scale);
        let anchorLocal;
        let outward=new THREE.Vector3(0,0,front);
        switch(item.attachment){
          case 'back': {
            const found=this.surfaceAnchor(body,box,.5,.63,-front);
            outward=found.direction;
            anchorLocal=this.toAvatarLocal(body,found.point.clone().addScaledVector(outward,bagDepth*.52+.012));
            object.rotation.y=front>0?Math.PI:0;
            break;
          }
          case 'shoulder': {
            const side=front>0?.78:.22;
            const found=this.surfaceAnchor(body,box,side,.72,front);
            outward=found.direction;
            anchorLocal=this.toAvatarLocal(body,found.point.clone().addScaledVector(outward,bagDepth*.52+.012));
            object.rotation.y=front>0?0:Math.PI;
            object.rotation.z=front>0?-.08:.08;
            break;
          }
          case 'hand': {
            const found=this.surfaceAnchor(body,box,front>0?.84:.16,.43,front);
            outward=found.direction;
            anchorLocal=this.toAvatarLocal(body,found.point.clone().addScaledVector(outward,bagDepth*.52+.012));
            object.rotation.y=front>0?0:Math.PI;
            object.rotation.z=front>0?-.12:.12;
            break;
          }
          case 'ground': {
            const groundPoint=new THREE.Vector3(box.max.x+width*.13,box.min.y+targetHeight*.5,centerZ);
            anchorLocal=this.toAvatarLocal(body,groundPoint);
            object.rotation.y=front>0?0:Math.PI;
            break;
          }
          default: {
            const found=this.surfaceAnchor(body,box,front>0?.72:.28,.61,front);
            outward=found.direction;
            anchorLocal=this.toAvatarLocal(body,found.point.clone().addScaledVector(outward,bagDepth*.52+.012));
            object.rotation.y=front>0?0:Math.PI;
            break;
          }
        }
        if(item.attachment!=='ground' && unique.length>1){
          anchorLocal.x+=(index-(unique.length-1)*.5)*Math.min(.035,width*.025);
        }
        // Keep the anchor in avatar space and the mesh-centering offset in
        // the accessory's rotated local space. Mixing both on one Object3D made
        // asymmetric GLB pivots drift when a bag was turned toward the back.
        const attachmentRoot=new THREE.Group();
        attachmentRoot.name=(item.label||item.id)+'-attachment';
        attachmentRoot.position.copy(anchorLocal);
        const orientationRoot=new THREE.Group();
        orientationRoot.rotation.copy(object.rotation);
        object.rotation.set(0,0,0);
        object.name=item.label||item.id;
        orientationRoot.add(object);
        attachmentRoot.add(orientationRoot);
        object.traverse(child=>{
          if(!child.isMesh)return;
          child.castShadow=true;
          child.receiveShadow=true;
          child.renderOrder=75;
          const materials=Array.isArray(child.material)?child.material:[child.material];
          for(const material of materials){if(material){material.depthTest=true;material.depthWrite=true;material.needsUpdate=true;}}
        });
        this.root.add(attachmentRoot);
        loaded++;
      }catch(error){
        failed.push({id,message:error?.message||String(error)});
        console.warn('SWORD STUDIO: no se pudo cargar el accesorio '+id,error);
      }
    }
    return {loaded,failed};
  }
}
