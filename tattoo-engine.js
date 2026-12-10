import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { DecalGeometry } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/geometries/DecalGeometry.js';


// Zonas normalizadas respecto a la caja del cuerpo. X: izquierda/derecha,
// Y: altura desde los pies (0) hasta la cabeza (1), Z: cara frontal (+1) o dorsal (-1).
export const TATTOO_ZONES = Object.freeze([
  { id: 'neck_front', label: 'Cuello · frontal' },
  { id: 'chest', label: 'Pecho' },
  { id: 'abdomen', label: 'Abdomen' },
  { id: 'upper_back', label: 'Espalda superior' },
  { id: 'lower_back', label: 'Espalda baja' },
  { id: 'left_shoulder', label: 'Hombro izquierdo' },
  { id: 'right_shoulder', label: 'Hombro derecho' },
  { id: 'left_upper_arm', label: 'Brazo izquierdo' },
  { id: 'right_upper_arm', label: 'Brazo derecho' },
  { id: 'left_forearm', label: 'Antebrazo izquierdo' },
  { id: 'right_forearm', label: 'Antebrazo derecho' },
  { id: 'left_hand', label: 'Mano izquierda' },
  { id: 'right_hand', label: 'Mano derecha' },
  { id: 'left_thigh', label: 'Muslo izquierdo' },
  { id: 'right_thigh', label: 'Muslo derecho' },
  { id: 'left_calf', label: 'Pantorrilla izquierda' },
  { id: 'right_calf', label: 'Pantorrilla derecha' }
]);

// [desplazamiento X, altura Y, orientación de la superficie].
const ZONES = Object.freeze({
  neck_front: [0, .83, 1],
  chest: [0, .72, 1],
  abdomen: [0, .59, 1],
  upper_back: [0, .73, -1],
  lower_back: [0, .56, -1],
  left_shoulder: [-.24, .75, 1],
  right_shoulder: [.24, .75, 1],
  left_upper_arm: [-.34, .64, 1],
  right_upper_arm: [.34, .64, 1],
  left_forearm: [-.38, .51, 1],
  right_forearm: [.38, .51, 1],
  left_hand: [-.42, .40, 1],
  right_hand: [.42, .40, 1],
  left_thigh: [-.13, .37, 1],
  right_thigh: [.13, .37, 1],
  left_calf: [-.14, .16, 1],
  right_calf: [.14, .16, 1]
});

export const TATTOO_DESIGNS=Object.freeze({});

export async function prepareTattooImage(file) {
  if(!file || !/^image\/(png|webp)$/i.test(file.type)) throw new Error('Elige una imagen PNG o WebP.');
  const bitmap=await createImageBitmap(file);
  if(bitmap.width>4096||bitmap.height>4096){bitmap.close();throw new Error('La imagen supera el máximo de 4096 × 4096 píxeles.');}
  const width=bitmap.width,height=bitmap.height;
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  const context=canvas.getContext('2d');
  if(!context){bitmap.close();throw new Error('No se pudo preparar el lienzo de transparencia.');}
  context.drawImage(bitmap,0,0,width,height);
  const sampleScale=Math.min(1,1024/Math.max(width,height));
  const sw=Math.max(1,Math.round(width*sampleScale)),sh=Math.max(1,Math.round(height*sampleScale));
  const sampleCanvas=document.createElement('canvas');sampleCanvas.width=sw;sampleCanvas.height=sh;
  const sampleContext=sampleCanvas.getContext('2d',{willReadFrequently:true});
  if(!sampleContext){bitmap.close();throw new Error('No se pudo analizar el fondo de la imagen.');}
  sampleContext.drawImage(bitmap,0,0,sw,sh);bitmap.close();
  const sampleData=sampleContext.getImageData(0,0,sw,sh);
  const pixels=sampleData.data;
  let hasAlpha=false;
  for(let i=3;i<pixels.length;i+=4){if(pixels[i]<250){hasAlpha=true;break;}}
  let removedPercent=0;
  if(!hasAlpha){
    const sample=(x,y)=>{
      let r=0,g=0,b=0,n=0;
      for(let dy=0;dy<5;dy++)for(let dx=0;dx<5;dx++){
        const p=((Math.min(sh-1,Math.max(0,y+dy))*sw)+Math.min(sw-1,Math.max(0,x+dx)))*4;
        r+=pixels[p];g+=pixels[p+1];b+=pixels[p+2];n++;
      }
      return [r/n,g/n,b/n];
    };
    const corners=[sample(0,0),sample(sw-5,0),sample(0,sh-5),sample(sw-5,sh-5)];
    const mean=corners.reduce((sum,c)=>sum+(c[0]+c[1]+c[2])/3,0)/corners.length;
    if(mean<42)throw new Error('El fondo es demasiado oscuro para separarlo con seguridad de la tinta. Usa una imagen con fondo claro o transparente.');
    const total=sw*sh,visited=new Uint8Array(total),queue=new Uint32Array(total);
    const mask=sampleContext.createImageData(sw,sh);
    for(let i=0;i<total;i++){const p=i*4;mask.data[p]=mask.data[p+1]=mask.data[p+2]=255;mask.data[p+3]=255;}
    let head=0,tail=0,removed=0;
    const distance=(offset)=>{
      let best=Infinity;
      for(const corner of corners){
        const dr=pixels[offset]-corner[0],dg=pixels[offset+1]-corner[1],db=pixels[offset+2]-corner[2];
        best=Math.min(best,Math.sqrt(dr*dr+dg*dg+db*db));
      }
      return best;
    };
    const visit=(index)=>{
      if(index<0||index>=total||visited[index])return;
      const offset=index*4,d=distance(offset);
      if(d>96)return;
      visited[index]=1;
      const alpha=d<52?0:Math.round(Math.max(0,Math.min(1,(d-52)/44))*255);
      mask.data[offset+3]=alpha;
      if(alpha<245)removed++;
      queue[tail++]=index;
    };
    for(let x=0;x<sw;x++){visit(x);visit((sh-1)*sw+x);}
    for(let y=0;y<sh;y++){visit(y*sw);visit(y*sw+sw-1);}
    while(head<tail){
      const index=queue[head++],x=index%sw;
      if(x>0)visit(index-1);
      if(x<sw-1)visit(index+1);
      if(index>=sw)visit(index-sw);
      if(index+sw<total)visit(index+sw);
    }
    removedPercent=removed/total*100;
    if(removedPercent<.15)throw new Error('No pude distinguir el fondo de forma segura. Busca una versión PNG/WebP transparente.');
    const maskCanvas=document.createElement('canvas');maskCanvas.width=sw;maskCanvas.height=sh;
    maskCanvas.getContext('2d').putImageData(mask,0,0);
    context.globalCompositeOperation='destination-in';
    context.drawImage(maskCanvas,0,0,width,height);
    context.globalCompositeOperation='source-over';
  }
  const blob=await new Promise((resolve,reject)=>canvas.toBlob(result=>result?resolve(result):reject(new Error('No se pudo comprimir la imagen del tatuaje.')),'image/webp',.92));
  const image=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(reader.error);reader.readAsDataURL(blob);});
  return {image,blob,removedPercent,width,height};
}

export class TattooLayerManager {
  constructor(avatar){this.avatar=avatar;this.meshes=[];this.diagnostics=[];}
  clear(){
    for(const mesh of this.meshes){
      this.avatar.group.remove(mesh);
      mesh.geometry?.dispose();
      const material=mesh.material;
      if(Array.isArray(material))material.forEach(item=>{item.map?.dispose();item.dispose();});
      else if(material){material.map?.dispose();material.dispose();}
    }
    this.meshes=[];
    this.diagnostics=[];
  }
  async setLayers(layers=[]){
    this.clear();
    const body=this.avatar.body;
    if(!body?.geometry||!layers.length)return;
    this.avatar.group.updateMatrixWorld(true);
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
    const normalMatrix=new THREE.Matrix3().getNormalMatrix(body.matrixWorld);
    const worldScale=new THREE.Vector3().setFromMatrixScale(body.matrixWorld);
    const worldHeight=size.y*Math.max(worldScale.x,worldScale.y,worldScale.z);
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
      const customPosition=Number.isFinite(Number(layer.positionX))&&Number.isFinite(Number(layer.positionY))&&Number.isFinite(Number(layer.positionZ));
      const x=customPosition?center.x+Number(layer.positionX)*size.x:center.x+zone[0]*size.x;
      const y=customPosition?box.min.y+Number(layer.positionY)*size.y:box.min.y+zone[1]*size.y;
      const z=customPosition?center.z+Number(layer.positionZ)*size.z:(Number(layer.side)===-1?box.min.z:box.max.z);
      const front=Number(layer.side)===-1?false:Number(layer.side)===1?true:zone[2]>0;
      const customNormal=customPosition&&[layer.normalX,layer.normalY,layer.normalZ].every(value=>Number.isFinite(Number(value)))
        ?new THREE.Vector3(Number(layer.normalX),Number(layer.normalY),Number(layer.normalZ)).normalize():null;
      // Custom touch placements raycast along the stored local surface normal, so
      // tattoos can be positioned on shoulders, arms, sides and legs as well as front/back.
      const localOrigin=customNormal?new THREE.Vector3(x,y,z).addScaledVector(customNormal,size.y*.6):new THREE.Vector3(x,y,front?box.max.z+size.y*.6:box.min.z-size.y*.6);
      const localDirection=customNormal?customNormal.clone().negate():new THREE.Vector3(0,0,front?-1:1);
      const origin=localOrigin.applyMatrix4(body.matrixWorld);
      const direction=localDirection.transformDirection(body.matrixWorld);
      raycaster.near=0;
      raycaster.far=worldHeight*2.5;
      raycaster.set(origin,direction);
      const hit=raycaster.intersectObject(body,false)[0];
      let decalPoint, normal, usedFallback=false;
      if(hit?.face){
        normal=hit.face.normal.clone().applyMatrix3(normalMatrix).normalize();
        decalPoint=hit.point.clone();
      }else{
        // A nearest-surface fallback prevents valid body zones from silently
        // failing when a ray misses a deformed/skinned contour or an unusual pose.
        const target=new THREE.Vector3(x,y,front?box.max.z:box.min.z);
        const candidates=findNearest(target);
        const normals=geometry.getAttribute('normal')||(()=>{geometry.computeVertexNormals();return geometry.getAttribute('normal');})();
        const best=candidates.map(item=>{
          const n=new THREE.Vector3().fromBufferAttribute(normals,item.index);
          const facingScore=n.z*(front?1:-1);
          return {...item,normal:n,score:item.distance+(facingScore<.15?.02:0)};
        }).sort((a,b)=>a.score-b.score)[0];
        if(!best){report({id:layer.id,zone:layer.zone,status:'no-surface-hit'});continue;}
        decalPoint=new THREE.Vector3().fromBufferAttribute(bodyPos,best.index).applyMatrix4(body.matrixWorld);
        normal=best.normal.applyMatrix3(normalMatrix).normalize();
        usedFallback=true;
      }
      const orientation=new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),normal));
      orientation.z+=Number(layer.rotation||0);
      const width=worldHeight*Math.max(.025,Math.min(.24,Number(layer.scale||.12)));
      const decal=new DecalGeometry(body,decalPoint.clone().addScaledVector(normal,.0015),orientation,new THREE.Vector3(width,width*1.25,worldHeight*.08));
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
      if(!source){decal.dispose();this.diagnostics.push({id:layer.id,zone:layer.zone,status:'missing-image'});continue;}
      let texture;
      try{texture=await new THREE.TextureLoader().loadAsync(source);}
      catch(error){decal.dispose();report({id:layer.id,zone:layer.zone,status:'image-load-failed',message:error?.message||String(error)});continue;}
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
      // Decal vertices are body-local. Match the body transform because this mesh is a sibling.
      mesh.position.copy(body.position);
      mesh.quaternion.copy(body.quaternion);
      mesh.scale.copy(body.scale);
      mesh.frustumCulled=false;mesh.renderOrder=6;mesh.userData={swordStudioTattooId:layer.id,locked:!!layer.locked};
      this.avatar.group.add(mesh);this.meshes.push(mesh);
      report({id:layer.id,zone:layer.zone,status:usedFallback?'projected-nearest-fallback':'projected',vertices:pos.count,worldScale:{x:worldScale.x,y:worldScale.y,z:worldScale.z}});
    }
  }
  movePreview(id,delta){
    const mesh=this.meshes.find(item=>item.userData?.swordStudioTattooId===id);
    if(!mesh||mesh.userData?.locked)return false;
    mesh.position.add(delta);
    mesh.updateMatrixWorld(true);
    return true;
  }
  getDiagnostics(){return this.diagnostics.map(item=>({...item}));}
}
