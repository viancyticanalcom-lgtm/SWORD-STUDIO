import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { DecalGeometry } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/geometries/DecalGeometry.js';

const svg = content => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="256" height="256"><g fill="none" stroke="#171717" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">' + content + '</g></svg>'
);
export const TATTOO_DESIGNS = {
  rose: { label:'Rosa ornamental', url:svg('<path d="M128 224 C92 186 68 155 83 120 C91 100 111 91 128 105 C146 87 174 101 174 126 C174 155 150 184 128 224Z"/><path d="M128 105 C102 85 113 58 137 54 C160 50 173 72 159 91 C147 105 131 111 128 105Z"/><path d="M128 105 C148 74 184 85 181 111 C178 134 148 143 128 105Z"/><path d="M128 105 C101 124 76 105 88 82 C100 59 127 68 128 105Z"/><path d="M128 142 C102 156 100 180 113 190 M139 148 C159 164 157 183 143 196"/><path d="M125 179 C99 169 85 181 84 200 C104 202 119 194 125 179Z"/><path d="M136 190 C159 178 177 188 179 208 C158 210 143 202 136 190Z"/>') },
  mandala: { label:'Mandala geométrico', url:svg('<circle cx="128" cy="128" r="82"/><circle cx="128" cy="128" r="60"/><circle cx="128" cy="128" r="32"/><path d="M128 36 L145 91 L201 72 L165 119 L220 145 L160 151 L172 211 L128 169 L84 211 L96 151 L36 145 L91 119 L55 72 L111 91Z"/><path d="M128 46 V210 M46 128 H210 M70 70 L186 186 M186 70 L70 186"/>') },
  stars: { label:'Constelación de estrellas', url:svg('<path d="M48 190 L128 128 L205 57"/><path d="M48 190 L57 168 L66 190 L88 199 L66 208 L57 230 L48 208 L26 199Z"/><path d="M128 128 L140 98 L152 128 L182 140 L152 152 L140 182 L128 152 L98 140Z"/><path d="M205 57 L213 38 L221 57 L240 65 L221 73 L213 92 L205 73 L186 65Z"/><circle cx="93" cy="157" r="3"/><circle cx="174" cy="87" r="3"/><circle cx="184" cy="176" r="4"/>') },
  tribal: { label:'Ornamental tribal', url:svg('<path d="M128 26 C70 65 62 101 102 128 C61 152 73 196 128 230 C183 196 195 152 154 128 C194 101 186 65 128 26Z"/><path d="M128 44 C92 76 90 99 128 120 C166 99 164 76 128 44Z"/><path d="M128 136 C93 157 96 187 128 211 C160 187 163 157 128 136Z"/><path d="M80 93 C110 100 113 116 128 128 C143 116 146 100 176 93"/><path d="M80 163 C110 155 113 140 128 128 C143 140 146 155 176 163"/>') }
};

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
