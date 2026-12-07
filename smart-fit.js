import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

// Conservative, local-first garment correction. It works on existing garment meshes,
// preserves UVs/materials/skin weights and only moves vertices that penetrate the body.
export class SmartFitEngine {
  constructor(avatar) {
    this.avatar = avatar;
    this.originals = new WeakMap();
  }

  analyzeAndFit(clothes = [], proxies = [], options = {}) {
    const body = this.avatar.body;
    if (!body?.geometry?.attributes?.position) {
      return { status: 'unavailable', message: 'No se encontró la malla corporal para comparar.' };
    }
    this.avatar.group.updateMatrixWorld(true);
    body.updateMatrixWorld(true);
    const bodyPosition = body.geometry.attributes.position;
    const cellSize = Math.max(.012, Number(options.cellSize) || .025);
    const clearance = Math.max(.0015, Math.min(.012, Number(options.clearance) || .004));
    const grid = new Map();
    const key = (x,y,z) => Math.floor(x/cellSize)+','+Math.floor(y/cellSize)+','+Math.floor(z/cellSize);
    const bodyPoint = new THREE.Vector3();
    const bodyPoints = [];
    const stride = Math.max(1, Math.ceil(bodyPosition.count / 12000));
    for (let i=0;i<bodyPosition.count;i+=stride) {
      bodyPoint.fromBufferAttribute(bodyPosition,i);
      body.localToWorld(bodyPoint);
      const point=bodyPoint.clone();
      bodyPoints.push(point);
      const k=key(point.x,point.y,point.z);
      if(!grid.has(k))grid.set(k,[]);
      grid.get(k).push(point);
    }
    const meshById = new Map();
    this.avatar.group.traverse(object => {
      if(!object.isMesh || object===body || !object.geometry?.attributes?.position)return;
      const tags=[object.name,object.userData?.proxyId,object.userData?.assetId,object.userData?.id].filter(Boolean).map(String);
      for(const id of clothes) {
        if(tags.some(tag=>tag===id || tag.toLowerCase().includes(id.toLowerCase()))) meshById.set(id,object);
      }
    });
    const results=[];
    let movedVertices=0;
    let penetratingBefore=0;
    for(const id of clothes) {
      const mesh=meshById.get(id);
      if(!mesh){results.push({id,status:'not-found'});continue;}
      if(!this.originals.has(mesh))this.originals.set(mesh,mesh.geometry.clone());
      mesh.geometry=this.originals.get(mesh).clone();
      mesh.updateMatrixWorld(true);
      const geometry=mesh.geometry;
      const position=geometry.attributes.position;
      const world=new THREE.Vector3();
      const local=new THREE.Vector3();
      let corrected=0,penetrating=0,minDistance=Infinity;
      for(let i=0;i<position.count;i++) {
        world.fromBufferAttribute(position,i);
        mesh.localToWorld(world);
        const gx=Math.floor(world.x/cellSize),gy=Math.floor(world.y/cellSize),gz=Math.floor(world.z/cellSize);
        let nearest=null,best=Infinity;
        for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)for(let dz=-1;dz<=1;dz++){
          const bucket=grid.get((gx+dx)+','+(gy+dy)+','+(gz+dz));
          if(!bucket)continue;
          for(const point of bucket){const d=world.distanceToSquared(point);if(d<best){best=d;nearest=point;}}
        }
        if(!nearest)continue;
        const distance=Math.sqrt(best);
        minDistance=Math.min(minDistance,distance);
        if(distance<clearance){
          penetrating++;
          const direction=world.clone().sub(nearest);
          if(direction.lengthSq()<1e-10)direction.set(0,0,1);
          direction.normalize().multiplyScalar(clearance-distance);
          world.add(direction);
          mesh.worldToLocal(world);
          position.setXYZ(i,world.x,world.y,world.z);
          corrected++;
        }
      }
      if(corrected){
        position.needsUpdate=true;
        geometry.computeVertexNormals();
        geometry.computeBoundingBox();
        geometry.computeBoundingSphere();
      }
      movedVertices+=corrected;
      penetratingBefore+=penetrating;
      results.push({id,status:'fitted',vertices:position.count,corrected,penetrating,minDistance:Number.isFinite(minDistance)?minDistance:null});
    }
    return {
      status: results.some(item=>item.status==='fitted')?'completed':'no-meshes',
      garmentCount:results.filter(item=>item.status==='fitted').length,
      movedVertices,
      penetratingBefore,
      results,
      message: results.some(item=>item.status==='fitted')
        ? 'Corrección conservadora de penetraciones completada. Las aberturas intencionales y los huecos grandes requieren revisión manual.'
        : 'No se pudieron identificar las mallas de las prendas equipadas. Se necesita asociar sus nombres o identificadores del catálogo.'
    };
  }

  reset(clothes = []) {
    let restored=0;
    this.avatar.group.traverse(object=>{
      if(!object.isMesh || !this.originals.has(object))return;
      if(clothes.length && !clothes.some(id=>[object.name,object.userData?.proxyId,object.userData?.assetId,object.userData?.id].filter(Boolean).some(tag=>String(tag).toLowerCase().includes(id.toLowerCase()))))return;
      object.geometry=this.originals.get(object).clone();
      object.geometry.computeVertexNormals();
      restored++;
    });
    return restored;
  }
}
