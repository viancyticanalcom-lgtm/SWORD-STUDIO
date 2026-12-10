import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

// Reversible local surface occlusion. Original geometry is retained and restored
// on every wardrobe change; no garment or tattoo is permanently deleted.
const LAYER = Object.freeze({
  underwearTop: 10, underwearBottom: 10, stockings: 15, garters: 20,
  corsets: 25, tops: 30, pants: 30, skirts: 30, dresses: 35,
  shoes: 45, gloves: 45,
});
const texturePixels = new WeakMap();
const TAGS = object => [object.name, object.userData?.proxyId, object.userData?.assetId, object.userData?.id]
  .filter(Boolean).map(String);
const materialList = object => Array.isArray(object.material) ? object.material : [object.material];
const textureCoverage = (texture, uv, channel='alpha') => {
  if(!texture?.image || !uv || typeof document==='undefined')return 1;
  let pixels=texturePixels.get(texture);
  if(!pixels){
    try{
      const image=texture.image;
      const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
      const context=canvas.getContext('2d',{willReadFrequently:true});
      if(!context)return 1;
      context.drawImage(image,0,0,256,256);
      pixels=context.getImageData(0,0,256,256).data;
      texturePixels.set(texture,pixels);
    }catch(error){return null;}
  }
  const point=uv.clone();
  texture.transformUv(point);
  const x=Math.max(0,Math.min(255,Math.floor(point.x*255)));
  const y=Math.max(0,Math.min(255,Math.floor((1-point.y)*255)));
  const offset=(y*256+x)*4;
  return pixels[offset+(channel==='green'?1:3)]/255;
};
const materialCoverage = (material, uv) => {
  if(!material)return 1;
  let alpha=Math.max(0,Math.min(1,Number(material.opacity??1)));
  if(material.transmission>0)alpha*=1-Math.min(.95,material.transmission);
  if(material.map){
    const mapAlpha=textureCoverage(material.map,uv,'alpha');
    if(mapAlpha===null && (material.transparent || material.alphaTest>0))return 0;
    if(mapAlpha!==null)alpha*=mapAlpha;
  }
  if(material.alphaMap){
    const mapAlpha=textureCoverage(material.alphaMap,uv,'green');
    if(mapAlpha===null)return 0;
    alpha*=mapAlpha;
  }
  if(material.alphaTest>0 && alpha<material.alphaTest)return 0;
  return alpha;
};

export class WardrobeOcclusionEngine {
  constructor(avatar, tattooManager, accessoryManager) {
    this.avatar = avatar;
    this.tattooManager = tattooManager;
    this.accessoryManager = accessoryManager;
    this.originals = new WeakMap();
    this.lastReport = { status: 'idle', hiddenTriangles: 0, comparedMeshes: 0 };
    this.cell = .035;
    this.maxDistance = .065;
  }

  restore(mesh) {
    const original = this.originals.get(mesh);
    if (!original) return;
    mesh.geometry = original.clone();
    mesh.geometry.computeBoundingSphere();
  }

  restoreAll() {
    this.avatar.group.traverse(object => {
      if (object.isMesh && this.originals.has(object)) this.restore(object);
    });
  }

  findGarments(clothes, proxies) {
    const byId = new Map(proxies.map(item => [item.id, item]));
    const found = [];
    this.avatar.group.traverse(object => {
      if (!object.isMesh || object === this.avatar.body || !object.geometry?.attributes?.position) return;
      const tags = TAGS(object);
      const id = clothes.find(value => tags.some(tag => tag === value || tag.toLowerCase().includes(value.toLowerCase())));
      if (!id) return;
      const proxy = byId.get(id);
      if (!proxy || LAYER[proxy.category] === undefined) return;
      found.push({ mesh: object, id, category: proxy.category, layer: LAYER[proxy.category] });
    });
    return found;
  }

  buildSurface(mesh) {
    mesh.updateMatrixWorld(true);
    const geometry = mesh.geometry;
    const position = geometry.attributes.position;
    if (!position) return null;
    if (!geometry.attributes.normal) geometry.computeVertexNormals();
    const normal = geometry.attributes.normal;
    const uv = geometry.attributes.uv;
    const vertexMaterials = new Uint16Array(position.count);
    const index = geometry.index;
    const total = index ? index.count : position.count;
    for(const group of (geometry.groups.length?geometry.groups:[{start:0,count:total,materialIndex:0}])){
      const end=Math.min(total,group.start+group.count);
      for(let offset=group.start;offset<end;offset++){
        const vertex=index?index.getX(offset):offset;
        vertexMaterials[vertex]=group.materialIndex||0;
      }
    }
    const materials=materialList(mesh);
    const normalMatrix = new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld);
    const point = new THREE.Vector3();
    const grid = new Map();
    const cell = this.cell;
    const key = (x,y,z) => Math.floor(x/cell)+','+Math.floor(y/cell)+','+Math.floor(z/cell);
    const keyCell = (x,y,z) => x+','+y+','+z;
    const addSample=(worldPoint,worldNormal)=>{
      const k=key(worldPoint.x,worldPoint.y,worldPoint.z);
      if(!grid.has(k))grid.set(k,[]);
      grid.get(k).push({point:worldPoint.clone(),normal:worldNormal.clone()});
    };
    const stride = Math.max(1, Math.ceil(position.count / 4500));
    for (let i=0;i<position.count;i+=stride) {
      const material=materials[vertexMaterials[i]]||materials[0];
      const vertexUv=uv?new THREE.Vector2(uv.getX(i),uv.getY(i)):null;
      if(materialCoverage(material,vertexUv)<.78)continue;
      if (mesh.isSkinnedMesh && mesh.getVertexPosition) mesh.getVertexPosition(i, point);
      else point.fromBufferAttribute(position,i);
      mesh.localToWorld(point);
      const n = new THREE.Vector3().fromBufferAttribute(normal,i).applyMatrix3(normalMatrix).normalize();
      addSample(point,n);
    }
    // Triangle-centre samples catch narrow opaque fabric islands between vertices
    // while alpha-tested lace holes remain transparent to the occlusion pass.
    const groups=geometry.groups.length?geometry.groups:[{start:0,count:total,materialIndex:0}];
    for(const group of groups){
      const endOffset=Math.min(total,group.start+group.count);
      const triCount=Math.floor((endOffset-group.start)/3);
      const triStride=Math.max(1,Math.ceil(triCount/1800));
      const material=materials[group.materialIndex||0]||materials[0];
      for(let tri=0;tri<triCount;tri+=triStride){
        const offset=group.start+tri*3;
        const ids=[index?index.getX(offset):offset,index?index.getX(offset+1):offset+1,index?index.getX(offset+2):offset+2];
        const center=new THREE.Vector3(), faceNormal=new THREE.Vector3(), uvCenter=new THREE.Vector2();
        for(const id of ids){
          if(mesh.isSkinnedMesh&&mesh.getVertexPosition)mesh.getVertexPosition(id,point);
          else point.fromBufferAttribute(position,id);
          center.add(point);
          faceNormal.add(new THREE.Vector3().fromBufferAttribute(normal,id));
          if(uv)uvCenter.add(new THREE.Vector2(uv.getX(id),uv.getY(id)));
        }
        center.multiplyScalar(1/3);
        faceNormal.applyMatrix3(normalMatrix).normalize();
        if(uv)uvCenter.multiplyScalar(1/3);
        if(materialCoverage(material,uv?uvCenter:null)<.78)continue;
        mesh.localToWorld(center);
        addSample(center,faceNormal);
      }
    }
    return { grid, key, keyCell, cell };
  }

  covered(point, normal, surfaces) {
    const {grid,keyCell,cell}=surfaces;
    const gx=Math.floor(point.x/cell), gy=Math.floor(point.y/cell), gz=Math.floor(point.z/cell);
    let best=Infinity, bestDot=-1;
    for(let x=-2;x<=2;x++)for(let y=-2;y<=2;y++)for(let z=-2;z<=2;z++){
      const bucket=grid.get(keyCell(gx+x,gy+y,gz+z))||[];
      for(const sample of bucket){
        const distance=point.distanceTo(sample.point);
        if(distance<best){best=distance;bestDot=normal.dot(sample.normal);}
      }
    }
    return best<=this.maxDistance && bestDot>.42;
  }

  hideCoveredTriangles(mesh, surfaces) {
    // The body is never a candidate for triangle removal. Occlusion applies only
    // to lower garment layers and tattoo decals; breasts and all skin stay intact.
    if (mesh === this.avatar.body) return 0;
    const source=this.originals.get(mesh)||mesh.geometry.clone();
    if(!this.originals.has(mesh))this.originals.set(mesh,source.clone());
    const position=source.attributes.position;
    if(!position)return 0;
    const index=source.index;
    const total=index?index.count:position.count;
    const groups=source.groups.length?source.groups:[{start:0,count:total,materialIndex:0}];
    if(!source.attributes.normal)source.computeVertexNormals();
    const normal=source.attributes.normal;
    const normalMatrix=new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld);
    const worldPoint=new THREE.Vector3(), worldNormal=new THREE.Vector3(), centroid=new THREE.Vector3();
    const filtered=[];
    let hidden=0;
    const getIndex=i=>index?index.getX(i):i;
    for(const group of groups){
      const start=group.start, end=Math.min(total,group.start+group.count);
      const outputStart=filtered.length;
      for(let i=start;i+2<end;i+=3){
        const ids=[getIndex(i),getIndex(i+1),getIndex(i+2)];
        let covered=0;
        centroid.set(0,0,0);
        for(const id of ids){
          if(mesh.isSkinnedMesh&&mesh.getVertexPosition)mesh.getVertexPosition(id,worldPoint);
          else worldPoint.fromBufferAttribute(position,id);
          mesh.localToWorld(worldPoint);
          centroid.add(worldPoint);
          if(normal){
            worldNormal.fromBufferAttribute(normal,id).applyMatrix3(normalMatrix).normalize();
            if(this.covered(worldPoint,worldNormal,surfaces))covered++;
          }
        }
        centroid.multiplyScalar(1/3);
        // Require all three vertices or two vertices plus the triangle center to
        // be covered, avoiding holes along the garment silhouette.
        const centerCovered=covered>=2 && normal ? this.covered(centroid,worldNormal,surfaces) : false;
        if(covered===3 || (covered>=2 && centerCovered)){hidden++;continue;}
        filtered.push(...ids);
      }
      group._newStart=outputStart;
      group._newCount=filtered.length-outputStart;
    }
    const geometry=source.clone();
    geometry.setIndex(filtered);
    geometry.clearGroups();
    for(const group of groups){
      if(group._newCount>0)geometry.addGroup(group._newStart,group._newCount,group.materialIndex||0);
      delete group._newStart; delete group._newCount;
    }
    geometry.computeBoundingSphere();
    mesh.geometry=geometry;
    return hidden;
  }

  apply(clothes=[], proxies=[]) {
    this.restoreAll();
    this.avatar.group.updateMatrixWorld(true);
    const garments=this.findGarments(clothes,proxies);
    let hiddenTriangles=0, comparedMeshes=0;
    const ordered=[...garments].sort((a,b)=>a.layer-b.layer);
    const surfaceCache=new Map();
    const surfaceFor=item=>{
      if(!surfaceCache.has(item.mesh))surfaceCache.set(item.mesh,this.buildSurface(item.mesh));
      return surfaceCache.get(item.mesh);
    };
    for(let i=0;i<ordered.length;i++){
      const lower=ordered[i];
      const outer=ordered.slice(i+1).filter(item=>item.layer>lower.layer);
      if(!outer.length)continue;
      const surfaces=outer.map(surfaceFor).filter(Boolean);
      if(!surfaces.length)continue;
      const merged={grid:new Map(),cell:this.cell,keyCell:(x,y,z)=>x+','+y+','+z};
      for(const surface of surfaces)for(const [k,items] of surface.grid){if(!merged.grid.has(k))merged.grid.set(k,[]);merged.grid.get(k).push(...items);}
      hiddenTriangles+=this.hideCoveredTriangles(lower.mesh,merged);
      comparedMeshes++;
    }
    // Tattoos are always the lowest layer. Their decals disappear only where an
    // opaque garment surface actually sits over the same skin location.
    const clothingSurfaces=ordered.map(surfaceFor).filter(Boolean);
    if(clothingSurfaces.length){
      const merged={grid:new Map(),cell:this.cell,keyCell:(x,y,z)=>x+','+y+','+z};
      for(const surface of clothingSurfaces)for(const [k,items] of surface.grid){if(!merged.grid.has(k))merged.grid.set(k,[]);merged.grid.get(k).push(...items);}
      for(const tattoo of this.tattooManager?.meshes||[]){
        if(!this.originals.has(tattoo))this.originals.set(tattoo,tattoo.geometry.clone());
        hiddenTriangles+=this.hideCoveredTriangles(tattoo,merged);
        comparedMeshes++;
      }
      // Bag/accessory models are occluded only when they intersect clothing.
      const root=this.accessoryManager?.root;
      root?.traverse(object=>{
        if(!object.isMesh||!object.geometry?.attributes?.position)return;
        if(!this.originals.has(object))this.originals.set(object,object.geometry.clone());
        hiddenTriangles+=this.hideCoveredTriangles(object,merged);
        comparedMeshes++;
      });
    }
    this.lastReport={status:'applied',hiddenTriangles,comparedMeshes,garments:garments.length};
    return {...this.lastReport};
  }

  getDiagnostics(){return {...this.lastReport};}
}
