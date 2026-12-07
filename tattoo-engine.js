import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { DecalGeometry } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/geometries/DecalGeometry.js';

const svg = (art, accent = '#171717') => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">' +
  '<g fill="none" stroke="' + accent + '" stroke-linecap="round" stroke-linejoin="round">' + art + '</g></svg>'
);

// Original fine-line flash sheet. Deliberate line-weight hierarchy, negative space,
// botanical anatomy and engraving details replace the crude clip-art silhouettes.
export const TATTOO_DESIGNS = {
  peony: { label:'Peonía fine-line', url:svg(
    '<g stroke-width="3.2"><path d="M255 405 C244 347 235 293 253 236 C267 193 305 161 344 148"/><path d="M254 329 C211 298 172 303 146 334 C180 350 220 350 254 329Z"/><path d="M264 282 C301 253 340 258 363 283 C330 300 292 301 264 282Z"/><path d="M250 370 C216 350 188 359 174 385 C205 395 232 389 250 370Z"/></g><g stroke-width="2.2"><path d="M256 236 C209 213 190 170 215 132 C235 102 271 113 280 145 C303 104 344 116 350 151 C356 186 320 220 256 236Z"/><path d="M256 236 C220 204 222 166 247 151 C263 141 281 157 279 176 C299 151 323 166 316 190 C310 211 282 228 256 236Z"/><path d="M215 132 C190 112 194 83 220 72 C247 62 266 85 260 111 M280 145 C279 108 302 86 326 97 C350 108 347 132 331 148 M247 151 C224 131 230 108 250 101 M279 176 C292 153 315 145 329 159"/><path d="M146 334 C164 325 183 325 199 333 M363 283 C344 274 326 275 310 283 M174 385 C190 374 207 371 223 375"/></g><g stroke-width="1.4"><path d="M256 236 C241 215 237 193 246 176 M256 236 C275 213 294 200 316 190 M215 132 C225 145 236 151 247 151 M350 151 C337 151 327 154 316 166"/><path d="M201 331 l-12 -14 m20 17 l-4 -18 M335 282 l12 -15 m-22 16 l3 -18 M190 382 l-8 -13 m20 12 l-2 -14"/><circle cx="256" cy="236" r="5"/></g>'
  )},
  moth: { label:'Polilla ornamental', url:svg(
    '<g stroke-width="3"><path d="M254 247 C205 166 105 116 65 167 C37 203 75 291 170 324 C201 335 231 312 254 277 C277 312 307 335 338 324 C433 291 475 203 447 167 C407 116 307 166 258 247Z"/><path d="M256 210 C239 174 213 144 185 127 M258 210 C275 174 301 144 329 127"/><path d="M249 239 C226 201 169 179 119 191 C150 218 174 251 203 282 C221 299 238 282 249 260Z"/><path d="M263 239 C286 201 343 179 393 191 C362 218 338 251 309 282 C291 299 274 282 263 260Z"/></g><g stroke-width="2"><path d="M256 214 C229 229 223 272 256 306 C289 272 283 229 256 214Z"/><path d="M256 216 L256 315 M239 232 C220 210 194 204 172 210 M273 232 C292 210 318 204 340 210"/><path d="M119 191 C133 211 155 230 179 242 M393 191 C379 211 357 230 333 242 M169 287 C190 287 205 275 216 258 M343 287 C322 287 307 275 296 258"/><path d="M246 213 C225 181 224 153 239 130 M266 213 C287 181 288 153 273 130"/><path d="M239 130 C222 111 207 116 203 132 M273 130 C290 111 305 116 309 132"/></g><g stroke-width="1.4"><circle cx="116" cy="191" r="8"/><circle cx="396" cy="191" r="8"/><path d="M87 229 l23 4 m-9 18 l22 -8 M425 229 l-23 4 m9 18 l-22 -8 M190 158 l14 18 m-31 -6 l19 15 M322 158 l-14 18 m31 -6 l-19 15"/><path d="M256 306 C239 331 232 350 239 369 M256 306 C273 331 280 350 273 369"/></g>'
  )},
  serpent: { label:'Serpiente y peonía', url:svg(
    '<g stroke-width="3"><path d="M114 420 C165 390 194 355 178 318 C158 273 100 268 111 216 C121 171 190 163 222 204 C254 245 213 282 242 311 C276 345 341 314 337 267 C334 225 294 211 286 176 C279 143 305 112 339 105"/><path d="M318 112 C337 91 366 95 378 116 C359 137 333 139 318 112Z"/><path d="M349 103 L365 84 M357 119 L381 126"/></g><g stroke-width="2"><path d="M178 318 C147 300 128 278 130 249 M179 318 C198 286 198 258 183 236 M242 311 C269 280 268 250 249 228 M337 267 C359 248 363 224 351 205"/><path d="M115 216 C99 194 111 171 132 164 C151 157 171 172 169 192 M222 204 C235 182 257 174 276 186"/><path d="M318 112 C311 92 319 73 339 67 C359 62 376 76 378 96"/></g><g stroke-width="1.5"><path d="M143 278 l22 -5 m-18 17 l22 -7 m-10 21 l20 -11 M198 254 l-18 -9 m19 24 l-20 -4 M267 280 l20 -8 m-18 21 l20 -8 M330 235 l19 -11 m-16 24 l19 -11"/><circle cx="350" cy="111" r="3"/><path d="M365 84 l12 -11 m-4 35 l17 3"/></g>'
  )},
  botanical: { label:'Rama botánica', url:svg(
    '<g stroke-width="3"><path d="M124 414 C167 347 199 287 229 219 C253 163 287 119 370 78"/><path d="M192 285 C146 275 107 243 95 201 C140 198 183 221 205 258 C211 269 204 281 192 285Z"/><path d="M229 220 C191 188 181 145 201 107 C241 130 260 171 246 207 C242 219 236 223 229 220Z"/><path d="M275 158 C279 112 311 79 356 69 C357 115 330 151 290 164 C282 167 276 164 275 158Z"/><path d="M167 337 C124 334 88 353 69 390 C112 404 153 386 176 351 C181 344 176 338 167 337Z"/></g><g stroke-width="1.7"><path d="M111 207 C144 222 171 244 192 275 M207 118 C220 151 229 183 232 213 M354 80 C325 111 301 135 281 157 M83 385 C112 367 141 352 169 345"/><path d="M146 226 l-12 23 m28 -9 l-8 22 m51 -105 l-20 10 m35 15 l-22 8 m102 -29 l-2 24 m29 -44 l-1 24 m-219 211 l20 -1 m-2 -19 l19 -1"/></g><g stroke-width="2"><path d="M370 78 C387 59 408 61 417 78 C407 95 387 99 370 78Z"/><path d="M124 414 C107 434 85 434 74 417 C88 401 108 400 124 414Z"/></g>'
  )},
  compass: { label:'Rosa de los vientos', url:svg(
    '<g stroke-width="2.8"><circle cx="256" cy="256" r="174"/><circle cx="256" cy="256" r="148"/><circle cx="256" cy="256" r="16"/><path d="M256 64 L282 230 L448 256 L282 282 L256 448 L230 282 L64 256 L230 230Z"/><path d="M256 103 L270 242 L409 256 L270 270 L256 409 L242 270 L103 256 L242 242Z"/></g><g stroke-width="1.5"><path d="M256 82 V430 M82 256 H430 M133 133 L379 379 M379 133 L133 379"/><path d="M256 64 L244 226 L256 256 L268 226Z M448 256 L286 244 L256 256 L286 268Z M256 448 L268 286 L256 256 L244 286Z M64 256 L226 268 L256 256 L226 244Z"/><circle cx="256" cy="256" r="52"/><path d="M256 204 L270 242 L308 256 L270 270 L256 308 L242 270 L204 256 L242 242Z"/></g><g fill="#171717" stroke="none"><path d="M256 82 L244 226 L256 256 L268 226Z"/><path d="M448 256 L286 244 L256 256 L286 268Z"/></g><g stroke-width="2"><path d="M244 40 H268 M244 472 H268 M40 244 V268 M472 244 V268"/></g>'
  )},
  crescent: { label:'Luna y filigrana', url:svg(
    '<g stroke-width="3"><path d="M327 76 C225 98 177 201 215 292 C248 372 347 402 422 347 C376 455 237 476 146 395 C48 309 76 153 190 91 C232 68 282 61 327 76Z"/><path d="M330 147 C304 177 301 212 319 237 C337 261 368 267 396 250"/><path d="M116 401 C161 364 183 328 185 290 C187 250 168 220 135 196"/><path d="M116 401 C93 418 76 422 58 416 C74 394 94 389 116 401Z"/></g><g stroke-width="1.8"><path d="M190 91 C174 116 165 142 165 171 M215 292 C238 280 258 264 270 241 M146 395 C179 390 205 378 226 358 M327 76 C352 58 374 54 394 60 C381 80 356 87 327 76Z"/><path d="M135 196 C108 178 87 176 67 186 C82 207 106 213 135 196Z"/><circle cx="382" cy="137" r="5"/><circle cx="420" cy="191" r="3"/><circle cx="92" cy="286" r="4"/></g><g stroke-width="1.3"><path d="M381 137 l0 -24 m0 48 l0 24 m-24 -24 h48 M420 191 l0 -14 m0 28 l0 14 m-14 -14 h28 M92 286 l0 -18 m0 36 l0 18 m-18 -18 h36"/><path d="M185 290 C165 278 151 261 145 239 M185 290 C205 275 217 258 223 239"/></g>'
  )},
  dragon: { label:'Dragón oriental', url:svg(
    '<g stroke-width="3"><path d="M94 373 C141 343 169 312 169 273 C169 235 130 221 119 186 C105 141 147 104 193 121 C226 133 234 166 218 190 C204 211 177 207 168 188 C162 176 170 163 183 161"/><path d="M169 273 C212 250 245 260 274 292 C302 322 346 325 379 295 C413 264 398 222 369 217 C346 213 329 229 334 247 C339 264 358 266 369 254"/><path d="M379 295 C406 322 404 357 377 377 C348 398 310 382 313 352"/><path d="M193 121 C204 91 230 74 255 80 C242 98 239 113 246 128"/><path d="M119 186 C91 170 78 146 83 122 C104 131 118 145 124 163"/></g><g stroke-width="1.8"><path d="M169 273 C196 284 206 306 196 328 M274 292 C269 269 281 248 303 239 M369 217 C392 201 414 203 431 218 M313 352 C292 365 270 362 255 346"/><path d="M193 121 l-10 -27 m29 31 l12 -25 M83 122 l-25 -12 m36 29 l-27 3 M431 218 l24 -12 m-25 29 l26 5"/><path d="M246 128 C270 122 290 133 301 153 M218 190 C240 201 252 221 248 241"/></g><g stroke-width="1.2"><path d="M145 241 l18 -8 m-13 22 l18 -8 m100 47 l17 -13 m-9 27 l17 -13 m77 11 l17 -8 m-9 23 l17 -8"/></g>'
  )},
  ornamental: { label:'Filigrana ornamental', url:svg(
    '<g stroke-width="3"><path d="M256 52 C218 93 202 131 222 165 C237 190 256 196 256 222 C256 196 275 190 290 165 C310 131 294 93 256 52Z"/><path d="M256 460 C294 419 310 381 290 347 C275 322 256 316 256 290 C256 316 237 322 222 347 C202 381 218 419 256 460Z"/><path d="M52 256 C93 218 131 202 165 222 C190 237 196 256 222 256 C196 256 190 275 165 290 C131 310 93 294 52 256Z"/><path d="M460 256 C419 294 381 310 347 290 C322 275 316 256 290 256 C316 256 322 237 347 222 C381 202 419 218 460 256Z"/></g><g stroke-width="2"><circle cx="256" cy="256" r="74"/><circle cx="256" cy="256" r="112"/><path d="M256 144 C224 181 224 219 256 256 C288 219 288 181 256 144Z M256 368 C224 331 224 293 256 256 C288 293 288 331 256 368Z M144 256 C181 224 219 224 256 256 C219 288 181 288 144 256Z M368 256 C331 224 293 224 256 256 C293 288 331 288 368 256Z"/></g><g stroke-width="1.4"><path d="M256 52 V144 M256 368 V460 M52 256 H144 M368 256 H460 M112 112 L177 177 M400 112 L335 177 M112 400 L177 335 M400 400 L335 335"/><circle cx="256" cy="256" r="20"/><path d="M256 236 L264 256 L256 276 L248 256Z"/></g>'
  )},
  stars: { label:'Constelación minimalista', url:svg(
    '<g stroke-width="2.8"><path d="M100 374 L194 281 L284 220 L397 105"/><path d="M100 374 L112 338 L124 374 L160 386 L124 398 L112 434 L100 398 L64 386Z"/><path d="M194 281 L205 248 L216 281 L249 292 L216 303 L205 336 L194 303 L161 292Z"/><path d="M284 220 L294 193 L303 220 L330 229 L303 238 L294 265 L284 238 L257 229Z"/><path d="M397 105 L407 76 L416 105 L445 114 L416 123 L407 152 L397 123 L368 114Z"/></g><g stroke-width="1.4"><circle cx="150" cy="326" r="4"/><circle cx="245" cy="250" r="3"/><circle cx="346" cy="155" r="4"/><path d="M138 295 l-8 -18 m-2 28 l-19 -5 M240 216 l-6 -16 m-7 23 l-17 -5 M347 120 l-7 -17 m-4 24 l-18 -5"/></g>'
  )}
};

// Keep saved projects from earlier builds compatible with the refreshed artwork.
TATTOO_DESIGNS.rose = { ...TATTOO_DESIGNS.peony, label:'Peonía clásica · renovada' };
TATTOO_DESIGNS.mandala = { ...TATTOO_DESIGNS.ornamental, label:'Mandala · renovado' };
TATTOO_DESIGNS.tribal = { ...TATTOO_DESIGNS.serpent, label:'Ornamental · renovado' };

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
