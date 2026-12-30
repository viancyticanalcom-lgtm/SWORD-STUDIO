/**
 * CPU-side soft-surface binding for secondary anatomy motion.
 * Applies localized, smooth skin displacement around four rig anchors.
 * The body geometry is cloned so source assets and cached geometry stay intact.
 */
const ZONES=['breastLeft','breastRight','gluteLeft','gluteRight'];
const RADII={breastLeft:[.145,.135,.13],breastRight:[.145,.135,.13],gluteLeft:[.17,.16,.15],gluteRight:[.17,.16,.15]};
export function createAnatomicalSurfaceBinding(THREE,root,mesh,anchors){
  if(!THREE||!root||!mesh?.geometry?.attributes?.position)return{available:false,reason:'No se encontró una malla corporal con posiciones.'};
  const source=mesh.geometry;
  const geometry=source.clone();
  mesh.geometry=geometry;
  const position=geometry.attributes.position;
  const base=new Float32Array(position.array);
  const centers={};
  const weights={};
  root.updateMatrixWorld(true);
  for(const zone of ZONES){
    const anchor=anchors?.[zone];
    if(!anchor?.parent)return{available:false,reason:'Falta el ancla '+zone+'.'};
    const center=anchor.getWorldPosition(new THREE.Vector3());
    root.worldToLocal(center);
    centers[zone]=center;
    const radius=RADII[zone],values=new Float32Array(position.count);
    const vertex=new THREE.Vector3();
    for(let i=0;i<position.count;i++){
      vertex.fromBufferAttribute(position,i);
      mesh.localToWorld(vertex);
      root.worldToLocal(vertex);
      const dx=(vertex.x-center.x)/radius[0],dy=(vertex.y-center.y)/radius[1],dz=(vertex.z-center.z)/radius[2];
      const d2=dx*dx+dy*dy+dz*dz;
      values[i]=d2<4?Math.exp(-d2*1.35):0;
    }
    weights[zone]=values;
  }
  const inverseMesh=new THREE.Matrix4(),map=new THREE.Matrix4(),map3=new THREE.Matrix3();
  const temp=new THREE.Vector3(),rootOrigin=new THREE.Vector3(),meshOrigin=new THREE.Vector3();
  const affectedVertices=Object.fromEntries(ZONES.map(zone=>[zone,weights[zone].reduce((count,value)=>count+(value>.05?1:0),0)]));
  const missingZone=ZONES.find(zone=>affectedVertices[zone]<8);
  if(missingZone){mesh.geometry=source;geometry.dispose();return{available:false,reason:'La malla no tiene suficientes vértices en la zona '+missingZone+'.',affectedVertices};}
  const bases={breastLeft:new THREE.Vector3(-.075,.015,.055),breastRight:new THREE.Vector3(.075,.015,.055),gluteLeft:new THREE.Vector3(-.075,-.055,-.045),gluteRight:new THREE.Vector3(.075,-.055,-.045)};
  let disposed=false,lastUpdate=0;
  return{
    available:true,vertexCount:position.count,affectedVertices,mesh,
    // HumanForge reshapes the body after this binding is created. Rebase the
    // dynamic surface snapshot after every reshape so motion never restores
    // the zero-filled geometry that existed during initial construction.
    rebase(){
      if(disposed)return false;
      base.set(position.array);
      return true;
    },
    update(delta=1/60){
      if(disposed)return false;
      lastUpdate+=Math.max(0,Number(delta)||0);
      if(lastUpdate<1/30)return false;
      lastUpdate=0;
      root.updateMatrixWorld(true);mesh.updateMatrixWorld(true);
      inverseMesh.copy(mesh.matrixWorld).invert();
      position.array.set(base);
      for(const zone of ZONES){
        const anchor=anchors[zone],parent=anchor.parent,baseAnchor=bases[zone];
        temp.copy(anchor.position).sub(baseAnchor);
        map.copy(inverseMesh).multiply(parent.matrixWorld);
        map3.setFromMatrix4(map);
        temp.applyMatrix3(map3);
        const influence=weights[zone];
        for(let i=0;i<position.count;i++){
          const w=influence[i];if(w<.001)continue;
          const k=i*3;
          position.array[k]+=temp.x*w;
          position.array[k+1]+=temp.y*w;
          position.array[k+2]+=temp.z*w;
        }
      }
      position.needsUpdate=true;
      if(geometry.attributes.normal){geometry.computeVertexNormals();geometry.attributes.normal.needsUpdate=true;}
      geometry.computeBoundingSphere();
      return true;
    },
    dispose(){disposed=true;mesh.geometry=source;geometry.dispose();}
  };
}
