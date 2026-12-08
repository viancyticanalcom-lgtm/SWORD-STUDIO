import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { DecalGeometry } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/geometries/DecalGeometry.js';

export const TATTOO_DESIGNS=Object.freeze({});

export async function prepareTattooImage(file) {
  if(!file || !/^image\/(png|webp)$/i.test(file.type)) throw new Error('Elige una imagen PNG o WebP.');
  const bitmap=await createImageBitmap(file);
  if(bitmap.width>4096||bitmap.height>4096){bitmap.close();throw new Error('La imagen supera el máximo de 4096 × 4096 píxeles.');}
  const scale=Math.min(1,2048/Math.max(bitmap.width,bitmap.height));
  const width=Math.max(1,Math.round(bitmap.width*scale));
  const height=Math.max(1,Math.round(bitmap.height*scale));
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  const context=canvas.getContext('2d',{willReadFrequently:true});
  if(!context){bitmap.close();throw new Error('No se pudo preparar el lienzo de transparencia.');}
  context.drawImage(bitmap,0,0,width,height);bitmap.close();
  const imageData=context.getImageData(0,0,width,height);
  const pixels=imageData.data;
  let hasAlpha=false;
  for(let i=3;i<pixels.length;i+=4){if(pixels[i]<250){hasAlpha=true;break;}}
  let removedPercent=0;
  if(!hasAlpha){
    const sample=(x,y)=>{
      let r=0,g=0,b=0,n=0;
      for(let dy=0;dy<5;dy++)for(let dx=0;dx<5;dx++){
        const p=((Math.min(height-1,Math.max(0,y+dy))*width)+Math.min(width-1,Math.max(0,x+dx)))*4;
        r+=pixels[p];g+=pixels[p+1];b+=pixels[p+2];n++;
      }
      return [r/n,g/n,b/n];
    };
    const corners=[sample(0,0),sample(width-5,0),sample(0,height-5),sample(width-5,height-5)];
    const mean=corners.reduce((sum,c)=>sum+(c[0]+c[1]+c[2])/3,0)/corners.length;
    if(mean<42){throw new Error('El fondo es demasiado oscuro para separarlo con seguridad de la tinta. Usa una imagen con fondo claro o transparente.');}
    const total=width*height;
    const visited=new Uint8Array(total);
    const queue=new Uint32Array(total);
    let head=0,tail=0,removed=0;
    const distance=(offset)=>{
      let best=Infinity;
      for(const c of corners){
        const dr=pixels[offset]-c[0],dg=pixels[offset+1]-c[1],db=pixels[offset+2]-c[2];
        best=Math.min(best,Math.sqrt(dr*dr+dg*dg+db*db));
      }
      return best;
    };
    const visit=(index)=>{
      if(index<0||index>=total||visited[index])return;
      const offset=index*4;
      const d=distance(offset);
      if(d>96)return;
      visited[index]=1;
      const alpha=d<52?0:Math.round(Math.max(0,Math.min(1,(d-52)/44))*255);
      pixels[offset+3]=Math.min(pixels[offset+3],alpha);
      if(alpha<245)removed++;
      queue[tail++]=index;
    };
    for(let x=0;x<width;x++){visit(x);visit((height-1)*width+x);}
    for(let y=0;y<height;y++){visit(y*width);visit(y*width+width-1);}
    while(head<tail){
      const index=queue[head++],x=index%width;
      if(x>0)visit(index-1);
      if(x<width-1)visit(index+1);
      if(index>=width)visit(index-width);
      if(index+width<total)visit(index+width);
    }
    removedPercent=removed/total*100;
    if(removedPercent<.15){throw new Error('No pude distinguir el fondo de forma segura. Busca una versión PNG/WebP transparente.');}
    context.putImageData(imageData,0,0);
  }
  const blob=await new Promise((resolve,reject)=>canvas.toBlob(result=>result?resolve(result):reject(new Error('No se pudo comprimir la imagen del tatuaje.')),'image/webp',.92));
  const image=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(reader.error);reader.readAsDataURL(blob);});
  return {image,blob,removedPercent,width,height};
}
const ZONES = {
  chest:[0,.69,1], abdomen:[0,.52,1], back:[0,.64,-1], neck:[0,.86,1],
  shoulderLeft:[-.22,.76,1], shoulderRight:[.22,.76,1],
  upperArmLeft:[-.34,.64,1], upperArmRight:[.34,.64,1],
  forearmLeft:[-.39,.48,1], forearmRight:[.39,.48,1],
  thighLeft:[-.12,.34,1], thighRight:[.12,.34,1],
  calfLeft:[-.12,.15,1], calfRight:[.12,.15,1]
};
export const TATTOO_ZONES = Object.entries(ZONES).map(([id])=>({id,label:({
  chest:'Pecho',abdomen:'Abdomen',back:'Espalda',neck:'Cuello',
  shoulderLeft:'Hombro izquierdo',shoulderRight:'Hombro derecho',
  upperArmLeft:'Brazo superior izquierdo',upperArmRight:'Brazo superior derecho',
  forearmLeft:'Antebrazo izquierdo',forearmRight:'Antebrazo derecho',
  thighLeft:'Muslo izquierdo',thighRight:'Muslo derecho',
  calfLeft:'Pantorrilla izquierda',calfRight:'Pantorrilla derecha'
})[id]}));

export class TattooLayerManager {
  constructor(avatar){this.avatar=avatar;this.meshes=[];}
  clear(){
    for(const mesh of this.meshes){
      this.avatar.group.remove(mesh);
      mesh.geometry?.dispose();
      const material=mesh.material;
      if(Array.isArray(material))material.forEach(item=>{item.map?.dispose();item.dispose();});
      else if(material){material.map?.dispose();material.dispose();}
    }
    this.meshes=[];
  }
  async setLayers(layers=[]){
    this.clear();
    const body=this.avatar.body;
    if(!body?.geometry||!layers.length)return;
    body.updateMatrixWorld(true);
    const geometry=body.geometry;
    const bodyPos=geometry.getAttribute('position');
    const bodyIndex=geometry.getAttribute('skinIndex');
    const bodyWeight=geometry.getAttribute('skinWeight');
    if(!bodyPos?.count)return;
    geometry.computeBoundingBox();
    const box=geometry.boundingBox;
    if(!box)return;
    const size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());
    const cellSize=.04,spatial=new Map();
    for(let j=0;j<bodyPos.count;j++){
      const key=[Math.floor(bodyPos.getX(j)/cellSize),Math.floor(bodyPos.getY(j)/cellSize),Math.floor(bodyPos.getZ(j)/cellSize)].join(',');
      if(!spatial.has(key))spatial.set(key,[]);
      spatial.get(key).push(j);
    }
    const inverse=new THREE.Matrix4().copy(body.matrixWorld).invert();
    const raycaster=new THREE.Raycaster();
    const morphSources=geometry.morphAttributes?.position||[];
    const morphRelative=!!geometry.morphTargetsRelative;
    const morphNames=body.morphTargetDictionary||{};
    const findNearest=(point)=>{
      const gx=Math.floor(point.x/cellSize),gy=Math.floor(point.y/cellSize),gz=Math.floor(point.z/cellSize);
      const candidates=[];
      for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)for(let dz=-1;dz<=1;dz++){
        const bucket=spatial.get([gx+dx,gy+dy,gz+dz].join(','))||[];
        for(const index of bucket){
          const x=bodyPos.getX(index)-point.x,y=bodyPos.getY(index)-point.y,z=bodyPos.getZ(index)-point.z;
          candidates.push({index,distance:x*x+y*y+z*z});
        }
      }
      if(candidates.length<4){
        for(let index=0;index<bodyPos.count;index++){
          const x=bodyPos.getX(index)-point.x,y=bodyPos.getY(index)-point.y,z=bodyPos.getZ(index)-point.z;
          candidates.push({index,distance:x*x+y*y+z*z});
        }
      }
      candidates.sort((a,b)=>a.distance-b.distance);
      return candidates.slice(0,4);
    };
    for(const layer of layers){
      const zone=ZONES[layer.zone];if(!zone)continue;
      const x=center.x+zone[0]*size.x,y=box.min.y+zone[1]*size.y,front=zone[2]>0;
      const origin=new THREE.Vector3(x,y,front?box.max.z+size.y*.6:box.min.z-size.y*.6);
      raycaster.set(origin,new THREE.Vector3(0,0,front?-1:1));
      const hit=raycaster.intersectObject(body,false)[0];
      if(!hit)continue;
      const normal=hit.face.normal.clone().transformDirection(body.matrixWorld).normalize();
      const orientation=new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),normal));
      orientation.z+=Number(layer.rotation||0);
      const width=size.y*Math.max(.025,Math.min(.24,Number(layer.scale||.12)));
      const decal=new DecalGeometry(body,hit.point.clone().addScaledVector(normal,.0015),orientation,new THREE.Vector3(width,width*1.25,size.y*.08));
      const pos=decal.getAttribute('position');
      const skinIndices=new Uint16Array(pos.count*4),skinWeights=new Float32Array(pos.count*4);
      const morphBuffers=morphSources.map(()=>new Float32Array(pos.count*3));
      const local=new THREE.Vector3();
      for(let i=0;i<pos.count;i++){
        local.fromBufferAttribute(pos,i).applyMatrix4(inverse);
        const nearest=findNearest(local);
        if(!nearest.length)continue;
        const influenceMap=new Map();
        let total=0;
        const blend=nearest.map(item=>1/(Math.sqrt(item.distance)+.002));
        for(let n=0;n<nearest.length;n++){
          const item=nearest[n],factor=blend[n];
          total+=factor;
          if(bodyIndex&&bodyWeight){
            for(let k=0;k<4;k++){
              const bone=bodyIndex.getComponent(item.index,k);
              const weight=bodyWeight.getComponent(item.index,k)*factor;
              influenceMap.set(bone,(influenceMap.get(bone)||0)+weight);
            }
          }
        }
        if(bodyIndex&&bodyWeight){
          const top=[...influenceMap.entries()].sort((a,b)=>b[1]-a[1]).slice(0,4);
          const sum=top.reduce((value,item)=>value+item[1],0)||1;
          for(let k=0;k<4;k++){
            skinIndices[i*4+k]=top[k]?.[0]||0;
            skinWeights[i*4+k]=(top[k]?.[1]||0)/sum;
          }
        }
        for(let m=0;m<morphSources.length;m++){
          const source=morphSources[m],baseOffset=0;
          let dx=0,dy=0,dz=0;
          for(let n=0;n<nearest.length;n++){
            const item=nearest[n],factor=blend[n]/(total||1);
            const mx=source.getX(item.index),my=source.getY(item.index),mz=source.getZ(item.index);
            dx+=(morphRelative?mx:mx-bodyPos.getX(item.index))*factor;
            dy+=(morphRelative?my:my-bodyPos.getY(item.index))*factor;
            dz+=(morphRelative?mz:mz-bodyPos.getZ(item.index))*factor;
          }
          morphBuffers[m][i*3]=dx;morphBuffers[m][i*3+1]=dy;morphBuffers[m][i*3+2]=dz;
        }
        pos.setXYZ(i,local.x,local.y,local.z);
      }
      pos.needsUpdate=true;
      if(bodyIndex&&bodyWeight){
        decal.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(skinIndices,4));
        decal.setAttribute('skinWeight',new THREE.Float32BufferAttribute(skinWeights,4));
      }
      if(morphBuffers.length){
        decal.morphAttributes.position=morphBuffers.map(buffer=>new THREE.Float32BufferAttribute(buffer,3));
        decal.morphTargetsRelative=true;
      }
      decal.computeVertexNormals();
      const source=layer.image||TATTOO_DESIGNS[layer.design]?.url;
      if(!source){decal.dispose();continue;}
      const texture=await new THREE.TextureLoader().loadAsync(source);
      texture.colorSpace=THREE.SRGBColorSpace;
      texture.anisotropy=Math.min(4,this.avatar.anisotropy||1);
      const material=new THREE.MeshStandardMaterial({map:texture,transparent:true,alphaTest:.015,depthWrite:false,side:THREE.DoubleSide,roughness:.9,metalness:0,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
      const mesh=body.isSkinnedMesh?new THREE.SkinnedMesh(decal,material):new THREE.Mesh(decal,material);
      mesh.name='SWORD-TATTOO-'+layer.id;
      if(body.isSkinnedMesh){
        mesh.bind(body.skeleton,body.bindMatrix);
        mesh.morphTargetDictionary={...(body.morphTargetDictionary||{})};
        mesh.morphTargetInfluences=[...(body.morphTargetInfluences||[])];
      }
      mesh.frustumCulled=false;mesh.renderOrder=4;mesh.userData={swordStudioTattooId:layer.id,locked:!!layer.locked};
      this.avatar.group.add(mesh);this.meshes.push(mesh);
    }
  }
}
