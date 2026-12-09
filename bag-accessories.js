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
    const geometry=body?.geometry;
    const position=geometry?.getAttribute('position');
    const normal=geometry?.getAttribute('normal');
    if(!position||!normal)return 1;
    const height=Math.max(.001,box.max.y-box.min.y);
    const width=Math.max(.001,box.max.x-box.min.x);
    const centerX=(box.min.x+box.max.x)*.5;
    let positive=0,negative=0;
    const stride=Math.max(1,Math.floor(position.count/12000));
    for(let i=0;i<position.count;i+=stride){
      const y=(position.getY(i)-box.min.y)/height;
      const x=(position.getX(i)-centerX)/width;
      if(y<.48||y>.88||Math.abs(x)>.24)continue;
      const nz=normal.getZ(i);
      if(nz>.2)positive+=nz;
      else if(nz<-.2)negative-=nz;
    }
    return positive>=negative?1:-1;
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
        const bagDepth=size.z*scale;
        const offset=index*.035;
        const anchor=new THREE.Vector3();
        switch(item.attachment){
          case 'back':
            anchor.set(0,box.min.y+height*.57,front>0?box.min.z-bagDepth*.28:box.max.z+bagDepth*.28);
            object.rotation.y=front>0?Math.PI:0;
            break;
          case 'hand':
            anchor.set(box.min.x+width*.69,box.min.y+height*.43,front>0?box.max.z+bagDepth*.32:box.min.z-bagDepth*.32);
            object.rotation.y=front>0?0:Math.PI;
            break;
          case 'ground':
            anchor.set(box.max.x+width*.53,box.min.y+targetHeight*.48,front>0?box.max.z+bagDepth*.32:box.min.z-bagDepth*.32);
            object.rotation.y=front>0?0:Math.PI;
            break;
          default:
            anchor.set(box.min.x+width*.22-offset,box.min.y+height*.56,front>0?box.max.z+bagDepth*.22:box.min.z-bagDepth*.22);
            object.rotation.y=front>0?0:Math.PI;
        }
        const worldAnchor=body.localToWorld(anchor.clone());
        const localAnchor=this.avatar.group.worldToLocal(worldAnchor);
        object.position.add(localAnchor);
        object.name=item.label||item.id;
        object.traverse(child=>{
          if(!child.isMesh)return;
          child.castShadow=true;
          child.receiveShadow=true;
          child.renderOrder=75;
          const materials=Array.isArray(child.material)?child.material:[child.material];
          for(const material of materials){if(material){material.depthTest=true;material.depthWrite=true;material.needsUpdate=true;}}
        });
        this.root.add(object);
        loaded++;
      }catch(error){
        failed.push({id,message:error?.message||String(error)});
        console.warn('SWORD STUDIO: no se pudo cargar el accesorio '+id,error);
      }
    }
    return {loaded,failed};
  }
}
