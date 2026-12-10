import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

// Reversible local surface occlusion. Original geometry is retained and restored
// on every wardrobe change; no garment or tattoo is permanently deleted.
const LAYER = Object.freeze({
  underwearTop: 10, underwearBottom: 10, stockings: 15, garters: 20,
  corsets: 25, tops: 30, pants: 30, skirts: 30, dresses: 35,
  shoes: 45, gloves: 45, hats: 50, glasses: 55, jewelry: 60, nails: 70,
});
const OPENWORK = /lace|encaje|openwork|guipure|fishnet|netting|tulle|mesh|transparent|sheer|netted/i;
const TAGS = object => [object.name, object.userData?.proxyId, object.userData?.assetId, object.userData?.id]
  .filter(Boolean).map(String);
const materialList = object => Array.isArray(object.material) ? object.material : [object.material];
const isOpenwork = object => object.userData?.swordStudioIntentionalOpenwork === true ||
  materialList(object).some(m => m && (m.transparent || m.opacity < .98 || m.alphaMap || m.transmission > 0)) ||
  OPENWORK.test([object.name, ...TAGS(object)].join(' '));

export class WardrobeOcclusionEngine {
  constructor(avatar, tattooManager, accessoryManager) {
    this.avatar = avatar;
    this.tattooManager = tattooManager;
    this.accessoryManager = accessoryManager;
    this.originals = new WeakMap();
    this.lastReport = { status: 'idle', hiddenTriangles: 0, comparedMeshes: 0 };
    this.cell = .035;
    this.maxDistance = .055;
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
    const normalMatrix = new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld);
    const point = new THREE.Vector3();
    const grid = new Map();
    const cell = this.cell;
    const key = (x,y,z) => Math.floor(x/cell)+','+Math.floor(y/cell)+','+Math.floor(z/cell);
    const stride = Math.max(1, Math.ceil(position.count / 9000));
    for (let i=0;i<position.count;i+=stride) {
      if (mesh.isSkinnedMesh && mesh.getVertexPosition) mesh.getVertexPosition(i, point);
      else point.fromBufferAttribute(position, i);
      mesh.localToWorld(point);
      const n = new THREE.Vector3().fromBufferAttribute(normal,i).applyMatrix3(normalMatrix).normalize();
      const k = key(point.x,point.y,point.z);
      if (!grid.has(k)) grid.set(k,[]);
      grid.get(k).push({ point: point.clone(), normal: n });
    }
    return { grid, key, cell };
  }

  covered(point, normal, surfaces) {
    const {grid,key,cell}=surfaces;
    const gx=Math.floor(point.x/cell), gy=Math.floor(point.y/cell), gz=Math.floor(point.z/cell);
    let best=Infinity, bestDot=-1;
    for(let x=-2;x<=2;x++)for(let y=-2;y<=2;y++)for(let z=-2;z<=2;z++){
      const bucket=grid.get(key((gx+x)*cell,(gy+y)*cell,(gz+z)*cell))||[];
      for(const sample of bucket){
        const distance=point.distanceTo(sample.point);
        if(distance<best){best=distance;bestDot=normal.dot(sample.normal);}
      }
    }
    return best<=this.maxDistance && bestDot>.42;
  }

  hideCoveredTriangles(mesh, surfaces) {
    if (isOpenwork(mesh)) return 0;
    const source=this.originals.get(mesh)||mesh.geometry.clone();
    if(!this.originals.has(mesh))this.originals.set(mesh,source.clone());
    const position=source.attributes.position;
    if(!position)return 0;
    const index=source.index;
    const total=index?index.count:position.count;
    const groups=source.groups.length?source.groups:[{start:0,count:total,materialIndex:0}];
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
      source.groups[group.materialIndex===undefined?0:group.materialIndex];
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
    for(let i=0;i<ordered.length;i++){
      const lower=ordered[i];
      const outer=ordered.slice(i+1).filter(item=>item.layer>lower.layer && !isOpenwork(item.mesh));
      if(!outer.length)continue;
      const surfaces=outer.map(item=>this.buildSurface(item.mesh)).filter(Boolean);
      if(!surfaces.length)continue;
      const merged={grid:new Map(),cell:this.cell,key:(x,y,z)=>Math.floor(x/this.cell)+','+Math.floor(y/this.cell)+','+Math.floor(z/this.cell)};
      for(const surface of surfaces)for(const [k,items] of surface.grid){if(!merged.grid.has(k))merged.grid.set(k,[]);merged.grid.get(k).push(...items);}
      hiddenTriangles+=this.hideCoveredTriangles(lower.mesh,merged);
      comparedMeshes++;
    }
    // Tattoos are always the lowest layer. Their decals disappear only where an
    // opaque garment surface actually sits over the same skin location.
    const clothingSurfaces=ordered.filter(item=>!isOpenwork(item.mesh)).map(item=>this.buildSurface(item.mesh)).filter(Boolean);
    if(clothingSurfaces.length){
      const merged={grid:new Map(),cell:this.cell,key:(x,y,z)=>Math.floor(x/this.cell)+','+Math.floor(y/this.cell)+','+Math.floor(z/this.cell)};
      for(const surface of clothingSurfaces)for(const [k,items] of surface.grid){if(!merged.grid.has(k))merged.grid.set(k,[]);merged.grid.get(k).push(...items);}
      for(const tattoo of this.tattooManager?.meshes||[]){
        if(!this.originals.has(tattoo))this.originals.set(tattoo,tattoo.geometry.clone());
        hiddenTriangles+=this.hideCoveredTriangles(tattoo,merged);
        comparedMeshes++;
      }
      // Bag/accessory models are occluded only when they intersect clothing.
      const root=this.accessoryManager?.root;
      root?.traverse(object=>{
        if(!object.isMesh||!object.geometry?.attributes?.position||isOpenwork(object))return;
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
