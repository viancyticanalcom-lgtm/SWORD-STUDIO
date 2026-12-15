function canonicalRigBoneName(value) {
  const raw=String(value||'').split(/[|/]/).pop().replace(/^.*:/,'').toLowerCase();
  const side=/left/.test(raw)||/[._-]l(?:$|[._-])/.test(raw)?'l':(/right/.test(raw)||/[._-]r(?:$|[._-])/.test(raw)?'r':'');
  const name=raw.replace(/mixamorig|armature|skeleton|rig|left|right/g,'').replace(/[._-][lr](?=$|[._-])/g,'').replace(/[^a-z0-9]/g,'');
  let part='';
  if(/^root$/.test(name))part='root';
  else if(/hips|pelvis/.test(name))part='pelvis';
  else if(/^spine(\d*)/.test(name))part='spine'+(name.match(/^spine(\d*)/)[1]||'');
  else if(/chest|upperchest/.test(name))part='chest';
  else if(/neck/.test(name))part='neck';
  else if(/head/.test(name))part='head';
  else if(/clavicle/.test(name))part='clavicle';
  else if(/shoulder/.test(name))part='shoulder';
  else if(/forearm|lowerarm/.test(name))part='forearm';
  else if(/upperarm|arm/.test(name))part='upperarm';
  else if(/thumb|index|middle|ring|pinky|little|finger/.test(name))part=name;
  else if(/hand/.test(name))part='hand';
  else if(/upleg|thigh/.test(name))part='thigh';
  else if(/lowerleg|calf|knee|leg/.test(name))part='calf';
  else if(/foot|ankle/.test(name))part='foot';
  else if(/toe/.test(name))part='toe';
  return part ? part+side : name;
}

export class RigAnimationController {
  constructor(THREE, host, scene, onStatus = () => {}, onPoseChange = () => {}, onImportAnimation = () => {}, onManualSequenceChange = () => {}) {
    this.THREE = THREE;
    this.host = host;
    this.scene = scene;
    this.onStatus = onStatus;
    this.onPoseChange = onPoseChange;
    this.onImportAnimation = onImportAnimation;
    this.onManualSequenceChange = onManualSequenceChange;
    this.root = null;
    this.bones = [];
    this.boneMap = new Map();
    this.originalPose = new Map();
    this.clips = [];
    this.externalClips = [];
    this.mixer = null;
    this.action = null;
    this.helper = null;
    this.mode = 'rig';
    this.motion = 'none';
    this.elapsed = 0;
    this.motionRootBasePosition = null;
    this.speed = 1;
    this.motionStrength = 0.88;
    this.transitionDuration = 0.24;
    this.transitionElapsed = 0;
    this.manualKeyframes = [];
    this.manualPlaying = false;
    this.manualElapsed = 0;
    this.manualLoop = true;
    this.secondarySettings = { enabled: true, strength: .72, damping: .78, hair: true, breast: true, glute: true, cloth: true };
    this.secondaryBones = [];
    this.secondaryRootPosition = null;
    this.secondaryRootVelocity = new this.THREE.Vector3();
    this.secondaryRootAcceleration = new this.THREE.Vector3();
    this.secondaryPreviousVelocity = new this.THREE.Vector3();
    this.selectedBone = null;
    this.customBoneDefinitions = [];
    this.restoringRig = false;
    this.viewportCanvas = null;
    this.viewportCamera = null;
    this.placementMode = false;
    this._placementHandler = event => this.handleBonePlacement(event);
    this.selectedHandle = null;
    this.draggingBone = null;
    this.dragPointerId = null;
    this.dragPlane = new this.THREE.Plane();
    this._dragStartHandler = event => this.handleBoneDragStart(event);
    this._dragMoveHandler = event => this.handleBoneDragMove(event);
    this._dragEndHandler = event => this.handleBoneDragEnd(event);
  }

  setViewport(canvas, camera) {
    if (this.viewportCanvas) {
      this.viewportCanvas.removeEventListener('pointerdown', this._placementHandler, true);
      this.viewportCanvas.removeEventListener('pointerdown', this._dragStartHandler, true);
      this.viewportCanvas.removeEventListener('pointermove', this._dragMoveHandler, true);
      this.viewportCanvas.removeEventListener('pointerup', this._dragEndHandler, true);
      this.viewportCanvas.removeEventListener('pointercancel', this._dragEndHandler, true);
    }
    this.viewportCanvas = canvas;
    this.viewportCamera = camera;
    if (this.viewportCanvas) {
      this.viewportCanvas.addEventListener('pointerdown', this._dragStartHandler, { passive: false, capture: true });
      this.viewportCanvas.addEventListener('pointermove', this._dragMoveHandler, { passive: false, capture: true });
      this.viewportCanvas.addEventListener('pointerup', this._dragEndHandler, { passive: false, capture: true });
      this.viewportCanvas.addEventListener('pointercancel', this._dragEndHandler, { passive: false, capture: true });
      if (this.placementMode) this.viewportCanvas.addEventListener('pointerdown', this._placementHandler, { passive: false, capture: true });
    }
  }

  setPlacementMode(enabled) {
    this.placementMode = !!enabled;
    if (!this.viewportCanvas) {
      this.onStatus('El visor táctil todavía no está disponible.');
      return;
    }
    this.viewportCanvas.removeEventListener('pointerdown', this._placementHandler, true);
    if (this.placementMode) {
      this.viewportCanvas.addEventListener('pointerdown', this._placementHandler, { passive: false, capture: true });
      this.viewportCanvas.style.cursor = 'crosshair';
      this.onStatus('Modo colocar huesos: toca el cuerpo donde quieras crear la siguiente articulación.');
    } else {
      this.viewportCanvas.style.cursor = '';
      this.onStatus('Colocación de huesos desactivada.');
    }
    if (this.placementButton) {
      this.placementButton.textContent = this.placementMode ? '✓ Terminar colocación' : '＋ Colocar huesos tocando el modelo';
      this.placementButton.classList.toggle('active', this.placementMode);
      this.placementButton.setAttribute('aria-pressed', String(this.placementMode));
    }
  }

  pointerRay(event) {
    const rect=this.viewportCanvas.getBoundingClientRect();
    const pointer=new this.THREE.Vector2(((event.clientX-rect.left)/rect.width)*2-1,-((event.clientY-rect.top)/rect.height)*2+1);
    const raycaster=new this.THREE.Raycaster();
    raycaster.setFromCamera(pointer,this.viewportCamera);
    return raycaster;
  }

  handleBoneDragStart(event) {
    if(this.placementMode||!this.selectedBone||!this.selectedHandle||!this.viewportCanvas||!this.viewportCamera)return;
    const raycaster=this.pointerRay(event);
    if(!raycaster.intersectObject(this.selectedHandle,false).length)return;
    event.preventDefault();event.stopImmediatePropagation();
    this.draggingBone=this.selectedBone;this.dragPointerId=event.pointerId;
    const world=this.draggingBone.getWorldPosition(new this.THREE.Vector3());
    const normal=this.viewportCamera.getWorldDirection(new this.THREE.Vector3()).normalize();
    this.dragPlane.setFromNormalAndCoplanarPoint(normal,world);
    this.viewportCanvas.setPointerCapture?.(event.pointerId);
    this.onStatus('Arrastra el punto luminoso para mover el hueso directamente sobre el modelo.');
  }

  handleBoneDragMove(event) {
    if(!this.draggingBone||event.pointerId!==this.dragPointerId)return;
    event.preventDefault();event.stopImmediatePropagation();
    const raycaster=this.pointerRay(event);
    const world=raycaster.ray.intersectPlane(this.dragPlane,new this.THREE.Vector3());
    if(!world)return;
    const parent=this.draggingBone.parent;
    if(parent)this.draggingBone.position.copy(parent.worldToLocal(world));
    this.root?.updateMatrixWorld(true);
    this.manualPoseRefresh?.();
    if(this.dragPositionInputs){
      for(const [axis,input] of Object.entries(this.dragPositionInputs)){
        input.value=String(this.draggingBone.position[axis]);
        input.dispatchEvent(new Event('input',{bubbles:false}));
      }
    }
    this.onPoseChange(this.exportRigData());
  }

  handleBoneDragEnd(event) {
    if(!this.draggingBone||event.pointerId!==this.dragPointerId)return;
    event.preventDefault();event.stopImmediatePropagation();
    this.viewportCanvas?.releasePointerCapture?.(event.pointerId);
    this.draggingBone=null;this.dragPointerId=null;
    this.onStatus('Posición del hueso actualizada.');
  }

  handleBonePlacement(event) {
    if (!this.placementMode || !this.root || !this.viewportCanvas || !this.viewportCamera) return;
    if (event.button !== undefined && event.button !== 0) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const raycaster = this.pointerRay(event);
    const targets = [];
    this.root.traverse(object => {
      if (object.isSkinnedMesh && object.visible) targets.push(object);
    });
    const hit = raycaster.intersectObjects(targets, false)[0];
    if (!hit) {
      this.onStatus('Toca una zona visible del cuerpo para proponer el punto.');
      return;
    }
    this.root.updateMatrixWorld(true);
    const local = this.root.worldToLocal(hit.point.clone());
    this.pendingBonePoint = { x: local.x, y: local.y, z: local.z };
    if (this.pendingBoneMarker) this.scene.remove(this.pendingBoneMarker);
    this.pendingBoneMarker = new this.THREE.Mesh(
      new this.THREE.SphereGeometry(.035, 18, 14),
      new this.THREE.MeshBasicMaterial({ color: 0xffc857, depthTest: false })
    );
    this.pendingBoneMarker.name = 'SWORD-RIG-PENDING-POINT';
    this.pendingBoneMarker.position.copy(hit.point);
    this.pendingBoneMarker.renderOrder = 1100;
    this.scene.add(this.pendingBoneMarker);
    this.setPlacementMode(false);
    this.render(this.mode);
    this.onStatus('Punto propuesto. Todavía no hay deformación: revísalo y pulsa Aprobar punto.');
  }

  acceptPendingBone(options = {}) {
    if (!this.pendingBonePoint) {
      this.onStatus('Primero coloca un punto sobre el modelo.');
      return;
    }
    try {
      const point = this.pendingBonePoint;
      const result = this.addDeformationBone({
        name: options.name || 'Articulacion',
        ...point,
        radius: options.radius ?? .16,
        strength: options.strength ?? .58
      });
      this.pendingBonePoint = null;
      if (this.pendingBoneMarker) this.scene.remove(this.pendingBoneMarker);
      this.pendingBoneMarker = null;
      this.render(this.mode);
      this.onStatus(result.bone + ' aprobado y creado. ' + result.vertices + ' vértices vinculados.');
      return result;
    } catch (error) {
      this.onStatus(error.message || 'No se pudo aprobar el punto.');
      return null;
    }
  }

  cancelPendingBone() {
    this.pendingBonePoint = null;
    if (this.pendingBoneMarker) this.scene.remove(this.pendingBoneMarker);
    this.pendingBoneMarker = null;
    this.render(this.mode);
    this.onStatus('Punto descartado. No se modificó la deformación.');
  }

  deleteSelectedCustomBone() {
    const bone = this.selectedBone;
    if (!bone || !this.customBoneDefinitions.some(item => item.boneName === bone.name || item.label === bone.name.split('_')[0])) {
      this.onStatus('Selecciona primero uno de tus puntos de deformación.');
      return false;
    }
    const childBone = bone.children.find(child => child.isBone);
    if (childBone) {
      this.onStatus('No se puede borrar este punto mientras tenga huesos hijos. Borra primero los hijos.');
      return false;
    }
    const parent = bone.parent;
    if (!parent?.isBone) {
      this.onStatus('No se encontró el hueso padre para restaurar las influencias.');
      return false;
    }
    this.root.traverse(mesh => {
      if (!mesh.isSkinnedMesh || !mesh.skeleton) return;
      const index = mesh.skeleton.bones.indexOf(bone);
      if (index < 0) return;
      const parentIndex = mesh.skeleton.bones.indexOf(parent);
      const restoredParentIndex = parentIndex >= 0 ? (parentIndex > index ? parentIndex - 1 : parentIndex) : 0;
      const indices = mesh.geometry?.attributes?.skinIndex;
      const weights = mesh.geometry?.attributes?.skinWeight;
      if (indices && weights && parentIndex >= 0) {
        for (let i = 0; i < indices.count; i++) {
          for (let slot = 0; slot < 4; slot++) {
            const value = indices.getComponent(i, slot);
            if (value === index) indices.setComponent(i, slot, restoredParentIndex);
            else if (value > index) indices.setComponent(i, slot, value - 1);
          }
        }
        indices.needsUpdate = true;
      }
      mesh.skeleton.bones.splice(index, 1);
      mesh.skeleton.boneInverses.splice(index, 1);
      mesh.skeleton.update();
    });
    if (this.selectedHandle?.parent) this.selectedHandle.parent.remove(this.selectedHandle);
    parent.remove(bone);
    this.bones = this.bones.filter(item => item !== bone);
    this.boneMap.delete(bone.name);
    this.customBoneDefinitions = this.customBoneDefinitions.filter(item => item.boneName !== bone.name && item.label !== bone.name.split('_')[0]);
    this.originalPose.delete(bone.uuid);
    this.selectedBone = parent;
    if (this.helper) this.scene.remove(this.helper);
    this.helper = new this.THREE.SkeletonHelper(this.root);
    this.helper.visible = true;
    this.scene.add(this.helper);
    this.onPoseChange(this.exportRigData());
    this.render(this.mode);
    this.onStatus('Punto de deformación eliminado. Su influencia volvió al hueso padre.');
    return true;
  }

  attach(root, clips = [], savedPose = {}, savedManualSequence = []) {
    this.stop();
    this.pendingBonePoint = null;
    if (this.pendingBoneMarker) this.scene.remove(this.pendingBoneMarker);
    this.pendingBoneMarker = null;
    this.placementMode = false;
    if (this.helper) this.scene.remove(this.helper);
    this.root = root;
    this.manualKeyframes = [];
    this.manualPlaying = false;
    this.manualElapsed = 0;
    this.clips = [...(Array.isArray(clips) ? clips : []), ...this.externalClips];
    this.bones = [];
    this.customBoneDefinitions = [];
    this.boneMap.clear();
    this.originalPose.clear();
    const seen = new Set();
    root.traverse(object => {
      if (!object.isSkinnedMesh || !object.skeleton) return;
      for (const bone of object.skeleton.bones) {
        if (seen.has(bone.uuid)) continue;
        seen.add(bone.uuid);
        this.bones.push(bone);
        this.boneMap.set(bone.name || 'Bone ' + this.bones.length, bone);
        this.originalPose.set(bone.uuid, { position: bone.position.clone(), quaternion: bone.quaternion.clone(), scale: bone.scale.clone() });
      }
    });
    this.facialMorphTargets = [];
    this.jawBones = [];
    root.traverse(object => {
      if (object.isBone && /jaw|mandible/i.test(object.name || '')) this.jawBones.push(object);
      const dictionary = object.morphTargetDictionary;
      const influences = object.morphTargetInfluences;
      if (!dictionary || !influences) return;
      for (const [name, index] of Object.entries(dictionary)) {
        if (/(jaw.?open|mouth.?open|viseme[_ .-]?(aa|ah|oh)|mouth[_ .-]?(a|open))/i.test(name)) {
          this.facialMorphTargets.push({ object, index, name, baseValue: influences[index] || 0 });
        }
      }
    });
    this.helper = this.bones.length ? new this.THREE.SkeletonHelper(root) : null;
    if (this.helper) {
      this.helper.visible = false;
      this.scene.add(this.helper);
    }
    this.mixer = this.clips.length ? new this.THREE.AnimationMixer(root) : null;
    this.selectedBone = this.bones[0] || null;
    if (savedPose?.schema === 'sword-studio-rig-v1') {
      this.restoringRig = true;
      try {
        for (const definition of savedPose.customBones || []) {
          const parent = this.bones.find(b => b.name === definition.parentName);
          if (!parent) continue;
          this.selectedBone = parent;
          this.addDeformationBone({
            name: definition.label || 'DeformBone',
            x: definition.position?.[0] || 0,
            y: definition.position?.[1] || 0,
            z: definition.position?.[2] || 0,
            radius: definition.radius,
            strength: definition.strength
          });
        }
      } finally {
        this.restoringRig = false;
      }
      this.applyRigTransforms(savedPose.transforms || {});
    } else {
      this.applyPose(savedPose, false);
    }
    this.configureSecondaryMotion();
    this.manualKeyframes = this.sanitizeManualFrames(savedManualSequence);
    this.selectedBone = this.bones[0] || null;
    this.render(this.mode);
    return this.summary();
  }

  addExternalClips(clips, sourceLabel='Animación externa') {
    const additions=(Array.isArray(clips)?clips:[]).map((clip,index)=>{
      const copy=clip.clone?clip.clone():clip;
      copy.name=sourceLabel+' · '+(copy.name||'Clip '+(index+1));
      return copy;
    });
    this.externalClips.push(...additions);
    this.clips=[...this.clips,...additions];
    if(this.root){
      this.stop();
      this.mixer=new this.THREE.AnimationMixer(this.root);
      this.render('animation');
    }
    return additions.length;
  }

  summary() {
    const names = this.bones.map(b => b.name.toLowerCase());
    return {
      skinnedMeshes: this.root ? (() => { let n = 0; this.root.traverse(o => { if (o.isSkinnedMesh) n++; }); return n; })() : 0,
      bones: this.bones.length,
      clips: this.clips.length,
      procedural: this.proceduralOptions(names)
    };
  }

  proceduralOptions(names = this.bones.map(b => b.name.toLowerCase())) {
    const hasLeg = names.some(n => /(thigh|upleg|upper.?leg|calf|shin|femur|leg)/.test(n));
    const hasArm = names.some(n => /(upperarm|upper.?arm|arm|forearm|shoulder)/.test(n));
    const hasSpine = names.some(n => /(spine|chest|hips|pelvis|torso)/.test(n));
    if (!hasLeg && !hasArm && !hasSpine) return [];
    const options = [];
    if (hasSpine) options.push({ id: 'idle', label: 'Reposo y respiración' });
    if (hasLeg) {
      options.push({ id: 'walk', label: 'Caminar · pasos alternos' });
      options.push({ id: 'run', label: 'Correr' });
      options.push({ id: 'sneak', label: 'Caminar agachado' });
      options.push({ id: 'sit', label: 'Sentarse y permanecer sentado' });
      options.push({ id: 'jump', label: 'Saltar' });
    }
    if (hasLeg && hasArm) options.push({ id: 'march', label: 'Marchar' });
    if (hasSpine) {
      options.push({ id: 'turn', label: 'Girar el torso' });
      options.push({ id: 'look', label: 'Mirar alrededor' });
      options.push({ id: 'laugh', label: 'Reír' });
      options.push({ id: 'talk', label: 'Hablar con gestos' });
    }
    if (hasSpine && hasArm) {
      options.push({ id: 'dance', label: 'Baile suave coordinado' });
      options.push({ id: 'wave', label: 'Saludar con la mano' });
      options.push({ id: 'stretch', label: 'Estiramiento controlado' });
      options.push({ id: 'dress', label: 'Gesto de ponerse una prenda' });
      options.push({ id: 'undress', label: 'Gesto de quitarse una prenda' });
    }
    return options;
  }

  render(mode = this.mode) {
    this.mode = mode;
    if (!this.host) return;
    this.host.replaceChildren();
    const title = document.createElement('p');
    title.className = 'human-section-note';
    title.textContent = mode === 'animation' ? 'ANIMACIÓN · CLIPS Y MOVIMIENTO' : 'RIGGING · ESQUELETO Y POSE';
    this.host.append(title);
    if (!this.root) {
      this.note('Carga o crea un personaje para activar las herramientas.');
      return;
    }
    const summary = this.summary();
    const status = document.createElement('div');
    status.className = 'rig-summary';
    status.textContent = summary.bones
      ? summary.bones + ' huesos · ' + summary.skinnedMeshes + ' mallas con skin · ' + summary.clips + ' clips importados'
      : 'No se detectó un esqueleto SkinnedMesh en este modelo.';
    this.host.append(status);
    if (mode === 'animation') this.renderAnimation(summary);
    else this.renderRigging();
    this.renderExternalRigTools();
  }

  note(message) {
    const p = document.createElement('p');
    p.className = 'editor-empty-note';
    p.textContent = message;
    this.host.append(p);
  }

  button(label, action, className = 'rig-button') {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = className;
    b.textContent = label;
    b.addEventListener('click', action);
    this.host.append(b);
    return b;
  }


  renderExternalRigTools() {
    const section=document.createElement('section');
    section.className='rig-external-tools';
    const heading=document.createElement('p');
    heading.className='human-section-note';
    heading.textContent='MÁS HERRAMIENTAS GRATUITAS · RIGGING Y ANIMACIÓN';
    section.append(heading);
    const intro=document.createElement('p');
    intro.className='editor-note';
    intro.textContent='Son servicios externos, no están conectados automáticamente a Sword Sexi Studio. Exporta tu personaje como GLB, trabaja allí y vuelve a importar el resultado. Revisa siempre el límite gratuito y conserva una copia del modelo original.';
    section.append(intro);
    const tools=[
      {name:'3D Valley · Auto-Rig',url:'https://3dvalley.com/tools/fix/auto-rig',detail:'Rigging en la nube con cupo gratuito diario y sin cuenta; admite GLB, glTF, OBJ, STL y PLY. El archivo se procesa en sus servidores y el sitio indica que no lo conserva. Cuando se agota el cupo toca esperar al reinicio.'},
      {name:'AnnoMotion · Rig Lab',url:'https://annomotion.studio/ai/rig',detail:'Rigging local en el navegador, sin créditos. Necesita humanoide GLB en T o A; permite recolocar articulaciones y genera idle, caminar, correr y saludo. No crea huesos individuales para los dedos. La página indica uso gratuito personal/evaluación; confirma licencia antes de usar el export en un producto comercial.'},
      {name:'Mesh2Motion',url:'https://mesh2motion.org/',detail:'Proyecto gratuito y de código abierto (MIT para el código, CC0 para arte y animaciones), importa GLB, glTF, DAE y FBX. Incluye rigs humanos y animales, colocación manual del esqueleto y exportación GLB. No usa IA generativa.'},
      {name:'3D Valley · Biblioteca de animaciones',url:'https://3dvalley.com/tools/fix/animate',detail:'Añade 79 animaciones gratuitas en el navegador a un personaje que ya tenga esqueleto. No requiere créditos para la biblioteca de movimientos; la generación de movimientos por texto puede tener coste.'}
    ];
    for(const item of tools){
      const card=document.createElement('article');card.className='rig-tool-card';
      const link=document.createElement('a');link.href=item.url;link.target='_blank';link.rel='noopener noreferrer';link.textContent=item.name;
      const detail=document.createElement('p');detail.className='editor-note';detail.textContent=item.detail;
      card.append(link,detail);section.append(card);
    }
    this.host.append(section);
  }

  addSuggestedAuxiliaryBones() {
    if(!this.root || !this.bones.length) return {created:0,vertices:0};
    this.root.updateMatrixWorld(true);
    const height=new this.THREE.Box3().setFromObject(this.root).getSize(new this.THREE.Vector3()).y;
    const radius=Math.max(.07,Math.min(.22,height*.105));
    const pairs=[
      ['upperarm','forearm','upperarm_twist'],
      ['forearm','hand','forearm_twist'],
      ['thigh','calf','thigh_twist'],
      ['calf','foot','calf_twist']
    ];
    let created=0,vertices=0,skipped=0;
    for(const side of ['l','r']){
      for(const [parentPart,childPart,label] of pairs){
        const parent=this.bones.find(b=>canonicalRigBoneName(b.name)===parentPart+side);
        const child=this.bones.find(b=>canonicalRigBoneName(b.name)===childPart+side);
        if(!parent||!child) { skipped++; continue; }
        const definitionLabel=label+'_'+side;
        if(this.customBoneDefinitions.some(item=>item.label===definitionLabel))continue;
        const a=parent.getWorldPosition(new this.THREE.Vector3());
        const b=child.getWorldPosition(new this.THREE.Vector3());
        const midpoint=a.add(b).multiplyScalar(.5);
        const local=this.root.worldToLocal(midpoint.clone());
        this.selectedBone=parent;
        const result=this.addDeformationBone({
          name:definitionLabel,
          x:local.x,y:local.y,z:local.z,
          radius,strength:.34
        });
        created++;
        vertices+=result.vertices;
      }
    }
    this.root.updateMatrixWorld(true);
    this.render(this.mode);
    this.onStatus(created
      ? created+' huesos auxiliares añadidos; '+vertices+' vértices recibieron nuevas influencias. Revisa cada articulación antes de animar.'
      : 'No se añadieron huesos: el rig no contiene pares de articulaciones compatibles o ya tiene el paquete.');
    return {created,vertices,skipped};
  }

  renderRigging() {
    if (!this.bones.length) {
      this.note('Este modelo no trae rig esquelético. Importa un GLB con armature y skin weights para editar huesos. OBJ no conserva rig.');
      return;
    }
    const helperLabel = document.createElement('label');
    helperLabel.className = 'rig-check';
    const helperToggle = document.createElement('input');
    helperToggle.type = 'checkbox';
    helperToggle.checked = !!this.helper?.visible;
    helperToggle.addEventListener('change', () => { if (this.helper) this.helper.visible = helperToggle.checked; });
    helperLabel.append(helperToggle, document.createTextNode(' Mostrar esqueleto'));
    this.host.append(helperLabel);

    const group = document.createElement('select');
    group.className = 'human-select';
    const groups = [
      ['all','Todos los huesos',()=>true],
      ['torso','Columna, pecho y pelvis',n=>/(spine|chest|hips|pelvis|torso)/i.test(n)],
      ['arms','Brazos y manos',n=>/(arm|shoulder|elbow|wrist|hand|finger)/i.test(n)],
      ['legs','Piernas y pies',n=>/(thigh|upleg|femur|calf|shin|leg|knee|foot|ankle|toe)/i.test(n)],
      ['head','Cuello y cabeza',n=>/(neck|head|jaw|eye)/i.test(n)]
    ];
    for(const [value,label] of groups){const option=document.createElement('option');option.value=value;option.textContent=label;group.append(option);}
    this.host.append(group);
    const select = document.createElement('select');
    select.className = 'human-select';
    const fillBones=()=>{
      const filter=groups.find(g=>g[0]===group.value)?.[2]||(()=>true);
      const available=this.bones.filter(b=>filter(b.name||''));
      select.replaceChildren();
      for (const bone of available) {
        const option = document.createElement('option');
        option.value = bone.uuid;
        option.textContent = bone.name || 'Hueso sin nombre';
        select.append(option);
      }
      if(available.length){this.selectedBone=available.find(b=>b.uuid===this.selectedBone?.uuid)||available[0];select.value=this.selectedBone.uuid;this.renderBoneControls();}
      else{this.selectedBone=null;this.boneControls?.replaceChildren();this.note('Este esqueleto no contiene huesos en esta categoría.');}
    };
    group.addEventListener('change',fillBones);
    fillBones();
    select.value = this.selectedBone?.uuid || this.bones[0].uuid;
    select.addEventListener('change', () => {
      this.selectedBone = this.bones.find(b => b.uuid === select.value) || this.bones[0];
      this.renderBoneControls();
    });
    this.host.append(select);
    this.button('＋ Añadir huesos auxiliares de articulación', () => {
      this.addSuggestedAuxiliaryBones();
    });
    this.boneControls = document.createElement('div');
    this.host.append(this.boneControls);
    this.renderBoneControls();
    const note=document.createElement('p');
    note.className='editor-empty-note';
    note.textContent='Selecciona una articulación para editarla. El punto luminoso del visor permite desplazarla directamente; los controles X/Y/Z y de rotación ofrecen un ajuste más preciso.';
    this.host.append(note);
    this.button('Restaurar pose original', () => { this.stop(); this.resetPose(); this.renderBoneControls(); this.onStatus('Pose original restaurada.'); });
  }

  exportRigData() {
    const transforms = {};
    for (const bone of this.bones) {
      transforms[bone.name] = {
        position: [bone.position.x, bone.position.y, bone.position.z],
        rotation: [bone.rotation.x, bone.rotation.y, bone.rotation.z],
        scale: [bone.scale.x, bone.scale.y, bone.scale.z]
      };
    }
    return {
      schema: 'sword-studio-rig-v1',
      customBones: this.customBoneDefinitions.map(item => ({...item, position:[...item.position]})),
      transforms
    };
  }

  applyRigTransforms(transforms = {}) {
    for (const bone of this.bones) {
      const saved = transforms[bone.name];
      if (!saved) continue;
      if (Array.isArray(saved.position) && saved.position.length === 3) bone.position.set(...saved.position);
      if (Array.isArray(saved.rotation) && saved.rotation.length === 3) bone.rotation.set(...saved.rotation);
      if (Array.isArray(saved.scale) && saved.scale.length === 3) bone.scale.set(...saved.scale);
    }
    this.root?.updateMatrixWorld(true);
  }

  addDeformationBone({name='DeformBone',x=0,y=1,z=0,radius=.18,strength=.65}={}) {
    if(!this.root || !this.selectedBone) throw new Error('Selecciona primero un hueso padre.');
    const THREE=this.THREE;
    const meshes=[];
    const skeletons=new Set();
    this.root.traverse(object=>{
      if(object.isSkinnedMesh && object.skeleton && object.geometry?.attributes?.skinIndex && object.geometry?.attributes?.skinWeight){
        meshes.push(object);skeletons.add(object.skeleton);
      }
    });
    if(!meshes.length)throw new Error('No hay mallas con pesos de piel editables.');
    this.root.updateMatrixWorld(true);
    const targetWorld=this.root.localToWorld(new THREE.Vector3(Number(x)||0,Number(y)||0,Number(z)||0));
    const parent=this.selectedBone;
    parent.updateMatrixWorld(true);
    const bone=new THREE.Bone();
    const clean=String(name||'DeformBone').trim().replace(/[^a-zA-Z0-9_-]/g,'_').slice(0,32)||'DeformBone';
    bone.name=clean+'_'+(this.bones.length+1);
    bone.position.copy(parent.worldToLocal(targetWorld.clone()));
    parent.add(bone);
    this.root.updateMatrixWorld(true);
    const boneWorld=bone.getWorldPosition(new THREE.Vector3());
    const radiusValue=Math.max(.015,Math.min(.8,Number(radius)||.18));
    const strengthValue=Math.max(.05,Math.min(.9,Number(strength)||.65));
    let changed=0;
    // A model may contain several SkinnedMeshes that share one Skeleton.
    // Append the helper bone once per Skeleton, but update every mesh's weights.
    const skeletonBoneIndices=new Map();
    for(const mesh of meshes){
      const skeleton=mesh.skeleton;
      let boneIndex=skeletonBoneIndices.get(skeleton);
      if(boneIndex===undefined){
        boneIndex=skeleton.bones.length;
        skeleton.bones.push(bone);
        skeleton.boneInverses.push(bone.matrixWorld.clone().invert());
        skeletonBoneIndices.set(skeleton,boneIndex);
        skeleton.update();
      }
      const indices=mesh.geometry.attributes.skinIndex;
      const weights=mesh.geometry.attributes.skinWeight;
      const position=mesh.geometry.attributes.position;
      const world=new THREE.Vector3();
      for(let i=0;i<position.count;i++){
        world.fromBufferAttribute(position,i);mesh.localToWorld(world);
        const distance=world.distanceTo(boneWorld);
        if(distance>=radiusValue)continue;
        const falloff=1-distance/radiusValue;
        const influence=Math.min(.85,strengthValue*falloff*falloff);
        if(influence<.015)continue;
        const slots=[0,1,2,3];
        let weakest=slots[0];
        for(const slot of slots)if(weights.getComponent(i,slot)<weights.getComponent(i,weakest))weakest=slot;
        const oldWeight=weights.getComponent(i,weakest);
        if(influence<=oldWeight)continue;
        let total=0;
        for(const slot of slots)total+=weights.getComponent(i,slot);
        const remaining=total-oldWeight;const scale=remaining>0?Math.max(0,1-influence)/remaining:0;
        for(const slot of slots)if(slot!==weakest)weights.setComponent(i,slot,weights.getComponent(i,slot)*scale);
        indices.setComponent(i,weakest,boneIndex);
        weights.setComponent(i,weakest,influence);
        changed++;
      }
      indices.needsUpdate=true;weights.needsUpdate=true;
      skeleton.update();
    }
    this.bones.push(bone);
    this.boneMap.set(bone.name,bone);
    const rootPosition=this.root.worldToLocal(targetWorld.clone());
    this.customBoneDefinitions.push({
      label: clean,
      boneName: bone.name,
      parentName: parent.name,
      position: [rootPosition.x,rootPosition.y,rootPosition.z],
      radius: radiusValue,
      strength: strengthValue
    });
    this.originalPose.set(bone.uuid,{position:bone.position.clone(),quaternion:bone.quaternion.clone(),scale:bone.scale.clone()});
    if(this.helper)this.scene.remove(this.helper);
    this.helper=new THREE.SkeletonHelper(this.root);
    this.helper.visible=true;
    this.scene.add(this.helper);
    this.selectedBone=bone;
    if (!this.restoringRig) this.onPoseChange(this.exportRigData());
    return {bone:bone.name,vertices:changed,meshes:meshes.length,radius:radiusValue,strength:strengthValue};
  }

  renderBoneControls() {
    if (!this.boneControls || !this.selectedBone) return;
    this.boneControls.replaceChildren();
    const bone = this.selectedBone;
    if(this.selectedHandle?.parent)this.selectedHandle.parent.remove(this.selectedHandle);
    const handleGeometry=new this.THREE.SphereGeometry(.026,16,12);
    const handleMaterial=new this.THREE.MeshBasicMaterial({color:0x75d7ff,depthTest:false});
    this.selectedHandle=new this.THREE.Mesh(handleGeometry,handleMaterial);
    this.selectedHandle.name='SWORD-RIG-TOUCH-HANDLE';
    this.selectedHandle.renderOrder=1000;
    this.selectedHandle.userData.swordStudioRigHandle=true;
    bone.add(this.selectedHandle);
    this.dragPositionInputs={};
    const positionTitle=document.createElement('p');
    positionTitle.className='human-section-note';
    positionTitle.textContent='POSICIÓN TÁCTIL DEL HUESO';
    this.boneControls.append(positionTitle);
    for (const [label, axis] of [['X','x'],['Y','y'],['Z','z']]) {
      const wrap=document.createElement('label');
      wrap.className='rig-axis';
      const head=document.createElement('span');
      head.textContent='Mover '+label;
      const output=document.createElement('output');
      const input=document.createElement('input');
      input.type='range'; input.min='-1'; input.max='1'; input.step='.002';
      input.value=String(bone.position[axis]);
      this.dragPositionInputs[axis]=input;
      output.textContent=Number(input.value).toFixed(3);
      input.addEventListener('input',()=>{
        bone.position[axis]=Number(input.value);
        output.textContent=Number(input.value).toFixed(3);
        this.root?.updateMatrixWorld(true);
        this.onPoseChange(this.exportRigData());
      });
      wrap.append(head,output,input);
      this.boneControls.append(wrap);
    }
    const fields = [['X', 'x'], ['Y', 'y'], ['Z', 'z']];
    for (const [label, axis] of fields) {
      const wrap = document.createElement('label');
      wrap.className = 'rig-axis';
      const head = document.createElement('span');
      head.textContent = 'Rotación ' + label;
      const output = document.createElement('output');
      const input = document.createElement('input');
      input.type = 'range'; input.min = '-90'; input.max = '90'; input.step = '1';
      input.value = String(Math.round(THREE_RAD_TO_DEG(bone.rotation[axis])));
      output.textContent = input.value + '°';
      input.addEventListener('input', () => {
        bone.rotation[axis] = THREE_DEG_TO_RAD(Number(input.value));
        output.textContent = input.value + '°';
        this.onPoseChange(this.exportRigData());
      });
      wrap.append(head, output, input);
      this.boneControls.append(wrap);
    }
  }

  findIkChain(kind='arm', side='l') {
    const part = name => canonicalRigBoneName(name);
    const upperPart = kind==='leg' ? 'thigh' : 'upperarm';
    const lowerPart = kind==='leg' ? 'calf' : 'forearm';
    const endPart = kind==='leg' ? 'foot' : 'hand';
    const upper = this.bones.find(b => part(b.name)===upperPart+side);
    if(!upper)return null;
    const descendants=[];
    const visit=node=>{for(const child of node.children||[]){if(child.isBone)descendants.push(child);visit(child);}};
    visit(upper);
    const lower=descendants.find(b=>part(b.name)===lowerPart+side);
    if(!lower)return null;
    const endDescendants=[];
    const visitEnd=node=>{for(const child of node.children||[]){if(child.isBone)endDescendants.push(child);visitEnd(child);}};
    visitEnd(lower);
    const end=endDescendants.find(b=>part(b.name)===endPart+side);
    return end?{upper,lower,end,kind,side}:null;
  }

  solveIkChain(chain, targetWorld, poleWorld = null) {
    if(!chain||!this.root)return false;
    const THREE=this.THREE;
    this.root.updateMatrixWorld(true);
    const points=[
      chain.upper.getWorldPosition(new THREE.Vector3()),
      chain.lower.getWorldPosition(new THREE.Vector3()),
      chain.end.getWorldPosition(new THREE.Vector3())
    ];
    const lengths=[points[0].distanceTo(points[1]),points[1].distanceTo(points[2])];
    if(lengths.some(length=>!Number.isFinite(length)||length<.0001))return false;
    const rootPoint=points[0].clone();
    const target=targetWorld.clone();
    const total=lengths[0]+lengths[1];
    if(target.distanceTo(rootPoint)>total*.995){const reachDirection=target.clone().sub(rootPoint).normalize();target.copy(rootPoint).addScaledVector(reachDirection,total*.995);}
    const solved=points.map(point=>point.clone());
    const reachAxis=target.clone().sub(rootPoint).normalize();
    const pole=poleWorld?.clone()||points[1].clone();
    const poleOffset=pole.clone().sub(rootPoint);
    const poleProjection=poleOffset.clone().addScaledVector(reachAxis,-poleOffset.dot(reachAxis));
    const fallbackPole=points[1].clone().sub(rootPoint);
    fallbackPole.addScaledVector(reachAxis,-fallbackPole.dot(reachAxis));
    if(poleProjection.lengthSq()<1e-8)poleProjection.copy(fallbackPole);
    if(poleProjection.lengthSq()<1e-8){
      const fallbackAxis=Math.abs(reachAxis.y)<.9?new THREE.Vector3(0,1,0):new THREE.Vector3(1,0,0);
      poleProjection.crossVectors(reachAxis,fallbackAxis);
    }
    poleProjection.normalize();
    for(let iteration=0;iteration<14;iteration++){
      solved[2].copy(target);
      for(let i=1;i>=0;i--){
        const direction=solved[i].clone().sub(solved[i+1]).normalize();
        solved[i].copy(solved[i+1]).addScaledVector(direction,lengths[i]);
      }
      solved[0].copy(rootPoint);
      for(let i=0;i<2;i++){
        const direction=solved[i+1].clone().sub(solved[i]).normalize();
        solved[i+1].copy(solved[i]).addScaledVector(direction,lengths[i]);
      }
      // Pole-vector correction rotates the elbow/knee around the root-to-target axis
      // without changing either segment length.
      const bend=solved[1].clone().sub(rootPoint);
      const bendProjection=bend.clone().addScaledVector(reachAxis,-bend.dot(reachAxis));
      if(bendProjection.lengthSq()>1e-8){
        const angle=Math.atan2(reachAxis.dot(bendProjection.clone().cross(poleProjection)),bendProjection.dot(poleProjection));
        const correction=new THREE.Quaternion().setFromAxisAngle(reachAxis,angle);
        solved[1].copy(rootPoint).add(bend.applyQuaternion(correction));
      }
    }
    const rotateToward=(bone,child,desiredStart,desiredEnd)=>{
      this.root.updateMatrixWorld(true);
      const currentStart=bone.getWorldPosition(new THREE.Vector3());
      const currentEnd=child.getWorldPosition(new THREE.Vector3());
      const currentDirection=currentEnd.sub(currentStart).normalize();
      const desiredDirection=desiredEnd.clone().sub(desiredStart).normalize();
      if(currentDirection.lengthSq()<.5||desiredDirection.lengthSq()<.5)return;
      const worldDelta=new THREE.Quaternion().setFromUnitVectors(currentDirection,desiredDirection);
      const parent=bone.parent;
      const parentWorld=new THREE.Quaternion();
      parent?.getWorldQuaternion(parentWorld);
      const localDelta=parentWorld.clone().invert().multiply(worldDelta).multiply(parentWorld);
      bone.quaternion.premultiply(localDelta).normalize();
      this.root.updateMatrixWorld(true);
    };
    rotateToward(chain.upper,chain.lower,solved[0],solved[1]);
    rotateToward(chain.lower,chain.end,solved[1],solved[2]);
    this.root.updateMatrixWorld(true);
    return true;
  }

  renderAnimation(summary) {
    const importButton=document.createElement('button');
    importButton.type='button';importButton.className='rig-button';importButton.textContent='＋ Importar animaciones FBX / GLB / BVH';
    importButton.addEventListener('click',()=>this.onImportAnimation());
    this.host.append(importButton);
    const imported = this.clips.map((clip, index) => ({ id: 'clip:' + index, label: clip.name || 'Animación importada ' + (index + 1), clip }));
    const procedural = summary.procedural.map(item => ({ ...item, id: 'motion:' + item.id }));
    const all = [...imported, ...procedural];
    if (!all.length) {
      this.note('No hay movimientos de fábrica reconocibles. Puedes crear una secuencia manual con los huesos disponibles o importar una animación compatible.');
      if (!this.bones.length) return;
    }
    const library=document.createElement('section');
    library.className='animation-library';
    const libraryTitle=document.createElement('p');
    libraryTitle.className='human-section-note';
    libraryTitle.textContent='BIBLIOTECA DE MOVIMIENTOS';
    const libraryNote=document.createElement('p');
    libraryNote.className='editor-empty-note';
    libraryNote.textContent='Aquí conviven movimientos de fábrica, clips del personaje y animaciones externas que importes. Filtra, busca y guarda favoritos para encontrarlos rápidamente.';
    const filters=document.createElement('div');
    filters.className='animation-library-filters';
    const category=document.createElement('select');
    category.className='human-select';
    category.innerHTML='<option value="all">Todas las categorías</option><option value="locomotion">Desplazamiento</option><option value="body">Cuerpo y gestos</option><option value="social">Social y expresiones</option><option value="dance">Baile</option><option value="imported">Importadas</option><option value="favorites">Favoritas ★</option>';
    const search=document.createElement('input');
    search.className='human-select animation-search';
    search.type='search';search.placeholder='Buscar movimiento…';
    filters.append(category,search);
    const select=document.createElement('select');
    select.className='human-select';
    const favoriteButton=document.createElement('button');
    favoriteButton.type='button';favoriteButton.className='rig-button animation-favorite';
    const favoriteKey='sword-studio.animation-favorites';
    let favorites=new Set();
    try{favorites=new Set(JSON.parse(localStorage.getItem(favoriteKey)||'[]'));}catch{}
    const groupFor=item=>{
      if(item.clip)return 'imported';
      if(['walk','run','sneak','march','jump','sit'].includes(item.id))return 'locomotion';
      if(['dance'].includes(item.id))return 'dance';
      if(['talk','laugh','wave','look','turn'].includes(item.id))return 'social';
      return 'body';
    };
    const updateFavoriteButton=()=>{
      favoriteButton.textContent=favorites.has(select.value)?'★ Quitar de favoritas':'☆ Guardar favorita';
    };
    const populate=()=>{
      const previous=select.value;
      const query=search.value.trim().toLocaleLowerCase();
      const filtered=all.filter(item=>{
        const group=groupFor(item);
        const matchesCategory=category.value==='all'||(category.value==='favorites'?favorites.has(item.id):group===category.value);
        return matchesCategory&&item.label.toLocaleLowerCase().includes(query);
      });
      select.replaceChildren();
      for(const item of filtered){
        const option=document.createElement('option');
        option.value=item.id;option.textContent=(favorites.has(item.id)?'★ ':'')+item.label;
        select.append(option);
      }
      if(filtered.some(item=>item.id===previous))select.value=previous;
      if(!filtered.length){
        const option=document.createElement('option');option.value='';option.textContent='No hay movimientos en este filtro';select.append(option);
      }
      updateFavoriteButton();
    };
    category.addEventListener('change',populate);
    search.addEventListener('input',populate);
    favoriteButton.addEventListener('click',()=>{
      if(!select.value)return;
      if(favorites.has(select.value))favorites.delete(select.value);else favorites.add(select.value);
      try{localStorage.setItem(favoriteKey,JSON.stringify([...favorites]));}catch{}
      populate();
    });
    library.append(libraryTitle,libraryNote,filters,select,favoriteButton);
    this.host.append(library);
    populate();
    const actions = document.createElement('div');
    actions.className = 'rig-actions';
    const play = document.createElement('button');
    play.type = 'button'; play.className = 'rig-button'; play.textContent = '▶ Reproducir';
    const pause = document.createElement('button');
    pause.type = 'button'; pause.className = 'rig-button'; pause.textContent = 'Ⅱ Pausar';
    const stop = document.createElement('button');
    stop.type = 'button'; stop.className = 'rig-button'; stop.textContent = '■ Detener';
    actions.append(play, pause, stop); this.host.append(actions);
    const speedLabel = document.createElement('label');
    speedLabel.className = 'rig-axis';
    speedLabel.append(document.createTextNode('Velocidad'));
    const speed = document.createElement('input');
    speed.type = 'range'; speed.min = '0.25'; speed.max = '2'; speed.step = '0.05'; speed.value = String(this.speed);
    const speedValue = document.createElement('output'); speedValue.textContent = this.speed.toFixed(2) + '×';
    speed.addEventListener('input', () => { this.speed = Number(speed.value); speedValue.textContent = this.speed.toFixed(2) + '×'; if (this.action) this.action.timeScale = this.speed; });
    speedLabel.append(speedValue, speed); this.host.append(speedLabel);
    const manualSection=document.createElement('section');
    manualSection.className='manual-animation-editor';
    const manualTitle=document.createElement('p');
    manualTitle.className='human-section-note';
    manualTitle.textContent='ANIMACIÓN MANUAL · POSES Y LÍNEA DE TIEMPO';
    const manualIntro=document.createElement('p');
    manualIntro.className='editor-empty-note';
    manualIntro.textContent='Selecciona un hueso, ajusta su giro y guarda una pose. Añade otras poses: Sword Studio suaviza el movimiento y guarda la secuencia en tu proyecto local.';
    const boneSelect=document.createElement('select');boneSelect.className='human-select';
    for(const bone of this.bones){const option=document.createElement('option');option.value=bone.uuid;option.textContent=bone.name||'Hueso';boneSelect.append(option);}
    const poseControls=document.createElement('div');poseControls.className='manual-pose-controls';
    const selectedManualBone=()=>this.bones.find(b=>b.uuid===boneSelect.value)||this.bones[0];
    const syncManualHandle=()=>{
      const bone=selectedManualBone();if(!bone)return;
      this.selectedBone=bone;
      if(this.selectedHandle){
        if(this.selectedHandle.parent)this.selectedHandle.parent.remove(this.selectedHandle);
        this.selectedHandle.geometry?.dispose();
        if(Array.isArray(this.selectedHandle.material))this.selectedHandle.material.forEach(material=>material.dispose());
        else this.selectedHandle.material?.dispose();
      }
      const handle=new this.THREE.Mesh(new this.THREE.SphereGeometry(.032,14,10),new this.THREE.MeshBasicMaterial({color:0x75d7ff,depthTest:false}));
      handle.name='SWORD-RIG-TOUCH-HANDLE';handle.renderOrder=1000;handle.userData.swordStudioRigHandle=true;
      bone.add(handle);this.selectedHandle=handle;
      this.dragPositionInputs={};
    };
    const rotationInputs={};
    for(const [axis,label] of [['x','Giro X'],['y','Giro Y'],['z','Giro Z']]){
      const row=document.createElement('label');row.className='rig-axis';
      const title=document.createElement('span');title.textContent=label;
      const output=document.createElement('output');
      const input=document.createElement('input');input.type='range';input.min='-180';input.max='180';input.step='1';
      const refresh=()=>{const bone=selectedManualBone();input.value=String(Math.round(THREE_RAD_TO_DEG(bone?.rotation?.[axis]||0)));output.textContent=input.value+'°';};
      input.addEventListener('input',()=>{const bone=selectedManualBone();if(!bone)return;bone.rotation[axis]=THREE_DEG_TO_RAD(Number(input.value));output.textContent=input.value+'°';this.root?.updateMatrixWorld(true);this.onPoseChange(this.exportRigData());});
      row.append(title,output,input);poseControls.append(row);rotationInputs[axis]=refresh;
    }
    boneSelect.addEventListener('change',()=>{syncManualHandle();Object.values(rotationInputs).forEach(fn=>fn());});
    syncManualHandle();
    Object.values(rotationInputs).forEach(fn=>fn());
    this.manualPoseRefresh=()=>Object.values(rotationInputs).forEach(fn=>fn());
    const frameDuration=document.createElement('input');frameDuration.className='human-select';frameDuration.type='number';frameDuration.min='.08';frameDuration.max='10';frameDuration.step='.1';frameDuration.value='1';
    frameDuration.addEventListener('change',()=>{const frame=this.manualKeyframes[selectedFrameIndex];if(!frame)return;frame.duration=Math.max(.08,Math.min(10,Number(frameDuration.value)||1));refreshFrames();this.onManualSequenceChange(this.manualKeyframes);});
    const frameList=document.createElement('div');frameList.className='manual-frame-list';
    const frameButtons=document.createElement('div');frameButtons.className='rig-actions';
    let selectedFrameIndex=-1;
    const addPose=document.createElement('button');addPose.type='button';addPose.className='rig-button';addPose.textContent='＋ Nueva pose';
    const updatePose=document.createElement('button');updatePose.type='button';updatePose.className='rig-button';updatePose.textContent='Actualizar pose seleccionada';
    const removePose=document.createElement('button');removePose.type='button';removePose.className='rig-button';removePose.textContent='Eliminar pose';
    const duplicatePose=document.createElement('button');duplicatePose.type='button';duplicatePose.className='rig-button';duplicatePose.textContent='Duplicar pose';
    const movePoseUp=document.createElement('button');movePoseUp.type='button';movePoseUp.className='rig-button';movePoseUp.textContent='↑ Subir';
    const movePoseDown=document.createElement('button');movePoseDown.type='button';movePoseDown.className='rig-button';movePoseDown.textContent='↓ Bajar';
    const renamePose=document.createElement('button');renamePose.type='button';renamePose.className='rig-button';renamePose.textContent='Renombrar';
    const playManual=document.createElement('button');playManual.type='button';playManual.className='rig-button';playManual.textContent='▶ Reproducir secuencia';
    const stopManual=document.createElement('button');stopManual.type='button';stopManual.className='rig-button';stopManual.textContent='■ Detener';
    const exportManual=document.createElement('button');exportManual.type='button';exportManual.className='rig-button';exportManual.textContent='⇩ Exportar secuencia';
    const importManual=document.createElement('button');importManual.type='button';importManual.className='rig-button';importManual.textContent='⇧ Importar secuencia';
    const manualFile=document.createElement('input');manualFile.type='file';manualFile.accept='.json,application/json';manualFile.hidden=true;
    exportManual.addEventListener('click',()=>{
      if(!this.manualKeyframes.length){this.onStatus('Crea al menos una pose antes de exportar.');return;}
      const payload={format:'sword-studio-manual-animation-v1',boneNames:this.bones.map(b=>b.name),frames:this.manualKeyframes};
      const url=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}));
      const link=document.createElement('a');link.href=url;link.download='sword-animation-sequence.json';link.click();
      setTimeout(()=>URL.revokeObjectURL(url),1000);this.onStatus('Secuencia manual exportada como JSON.');
    });
    importManual.addEventListener('click',()=>manualFile.click());
    manualFile.addEventListener('change',async()=>{
      const file=manualFile.files?.[0];if(!file)return;
      try{
        const data=JSON.parse(await file.text());
        if(data.format!=='sword-studio-manual-animation-v1'||!Array.isArray(data.frames)||!data.frames.length)throw new Error('El archivo no contiene una secuencia Sword Studio válida.');
        const usable=this.sanitizeManualFrames(data.frames);
        if(!usable.length)throw new Error('La secuencia no comparte huesos reconocibles con este personaje.');
        this.manualKeyframes=usable.map((frame,index)=>({...frame,id:'imported-'+index,duration:Math.max(.08,Math.min(10,Number(frame.duration)||1))}));
        selectedFrameIndex=this.manualKeyframes.length?0:-1;refreshFrames();this.onManualSequenceChange(this.manualKeyframes);this.onStatus('Secuencia importada. Se han reconocido '+usable.length+' poses.');
      }catch(error){this.onStatus(error.message||'No se pudo leer la secuencia.');}
      manualFile.value='';
    });
    const manualLoopLabel=document.createElement('label');manualLoopLabel.className='rig-check';
    const manualLoop=document.createElement('input');manualLoop.type='checkbox';manualLoop.checked=true;
    manualLoopLabel.append(manualLoop,document.createTextNode(' Repetir secuencia'));
    const refreshFrames=()=>{
      frameList.replaceChildren();
      this.manualKeyframes.forEach((frame,index)=>{
        const item=document.createElement('button');item.type='button';item.className='manual-frame-chip'+(index===selectedFrameIndex?' active':'');item.textContent=(index+1)+'. '+frame.label+' · '+Number(frame.duration).toFixed(1)+'s';
        item.setAttribute('aria-pressed',String(index===selectedFrameIndex));
        item.addEventListener('click',()=>{this.stop();selectedFrameIndex=index;frameDuration.value=String(frame.duration);this.applyManualFrame(frame);refreshFrames();});frameList.append(item);
      });
      removePose.disabled=selectedFrameIndex<0||!this.manualKeyframes[selectedFrameIndex];
      duplicatePose.disabled=selectedFrameIndex<0||!this.manualKeyframes[selectedFrameIndex];
      updatePose.disabled=selectedFrameIndex<0||!this.manualKeyframes[selectedFrameIndex];
      movePoseUp.disabled=selectedFrameIndex<=0;
      movePoseDown.disabled=selectedFrameIndex<0||selectedFrameIndex>=this.manualKeyframes.length-1;
      renamePose.disabled=selectedFrameIndex<0;
      playManual.disabled=this.manualKeyframes.length<2;
    };
    const captureCurrentPose=()=>{
      const frame=this.captureManualKeyframe();if(!frame)return null;
      this.manualKeyframes.pop();
      frame.duration=Math.max(.08,Math.min(10,Number(frameDuration.value)||1));
      return frame;
    };
    addPose.addEventListener('click',()=>{
      const frame=captureCurrentPose();if(!frame)return;
      frame.label='Pose '+(this.manualKeyframes.length+1);this.manualKeyframes.push(frame);selectedFrameIndex=this.manualKeyframes.length-1;
      refreshFrames();this.onManualSequenceChange(this.manualKeyframes);this.onStatus('Nueva pose guardada en la secuencia.');
    });
    updatePose.addEventListener('click',()=>{
      if(selectedFrameIndex<0||!this.manualKeyframes[selectedFrameIndex])return;
      const frame=captureCurrentPose();if(!frame)return;
      frame.id=this.manualKeyframes[selectedFrameIndex].id;frame.label=this.manualKeyframes[selectedFrameIndex].label;
      this.manualKeyframes[selectedFrameIndex]=frame;refreshFrames();this.onManualSequenceChange(this.manualKeyframes);
      this.onStatus('Pose seleccionada actualizada con la postura actual.');
    });
    removePose.addEventListener('click',()=>{
      if(selectedFrameIndex<0)return;this.manualKeyframes.splice(selectedFrameIndex,1);
      selectedFrameIndex=Math.min(selectedFrameIndex,this.manualKeyframes.length-1);refreshFrames();this.onManualSequenceChange(this.manualKeyframes);
    });
    duplicatePose.addEventListener('click',()=>{
      const source=this.manualKeyframes[selectedFrameIndex];if(!source)return;
      const copy=JSON.parse(JSON.stringify(source));
      copy.id='pose-'+Date.now()+'-'+Math.random().toString(36).slice(2,7);
      copy.label=source.label+' · copia';
      this.manualKeyframes.splice(selectedFrameIndex+1,0,copy);
      selectedFrameIndex++;
      refreshFrames();this.onManualSequenceChange(this.manualKeyframes);
      this.onStatus('Pose duplicada. Puedes modificarla sin alterar la original.');
    });
    movePoseUp.addEventListener('click',()=>{if(selectedFrameIndex<=0)return;[this.manualKeyframes[selectedFrameIndex-1],this.manualKeyframes[selectedFrameIndex]]=[this.manualKeyframes[selectedFrameIndex],this.manualKeyframes[selectedFrameIndex-1]];selectedFrameIndex--;refreshFrames();this.onManualSequenceChange(this.manualKeyframes);});
    movePoseDown.addEventListener('click',()=>{if(selectedFrameIndex<0||selectedFrameIndex>=this.manualKeyframes.length-1)return;[this.manualKeyframes[selectedFrameIndex+1],this.manualKeyframes[selectedFrameIndex]]=[this.manualKeyframes[selectedFrameIndex],this.manualKeyframes[selectedFrameIndex+1]];selectedFrameIndex++;refreshFrames();this.onManualSequenceChange(this.manualKeyframes);});
    renamePose.addEventListener('click',()=>{const frame=this.manualKeyframes[selectedFrameIndex];if(!frame)return;const label=window.prompt('Nombre de esta pose:',frame.label);if(label===null)return;frame.label=String(label).trim().slice(0,48)||frame.label;refreshFrames();this.onManualSequenceChange(this.manualKeyframes);});
    playManual.addEventListener('click',()=>{
      if(this.manualKeyframes.length<2)return;
      this.stop();this.resetPose();this.manualElapsed=0;this.manualLoop=manualLoop.checked;this.manualPlaying=true;
      this.onStatus('Reproduciendo tu secuencia manual.');
    });
    stopManual.addEventListener('click',()=>{this.manualPlaying=false;this.resetPose();});
    manualSection.append(manualTitle,manualIntro,boneSelect,poseControls,document.createTextNode('Duración de cada pose (segundos)'),frameDuration,frameButtons,frameList,manualLoopLabel);
    frameButtons.append(addPose,updatePose,duplicatePose,removePose,movePoseUp,movePoseDown,renamePose,playManual,stopManual,exportManual,importManual);
    manualSection.append(manualFile);
    const ikSection=document.createElement('section');
    ikSection.className='manual-ik-editor';
    const ikTitle=document.createElement('p');ikTitle.className='human-section-note';ikTitle.textContent='COLOCACIÓN INTELIGENTE · MANOS Y PIES';
    const ikNote=document.createElement('p');ikNote.className='editor-empty-note';ikNote.textContent='Elige una extremidad, define dónde quieres colocar su mano o pie en el espacio del personaje y Sword Studio resolverá el codo o la rodilla conservando las longitudes de los segmentos.';
    const ikKind=document.createElement('select');ikKind.className='human-select';
    ikKind.innerHTML='<option value="arm">Brazo</option><option value="leg">Pierna</option>';
    const ikSide=document.createElement('select');ikSide.className='human-select';
    ikSide.innerHTML='<option value="l">Izquierda</option><option value="r">Derecha</option>';
    const ikInputs={};
    const ikTarget=new this.THREE.Vector3();
    const ikBend=document.createElement('select');ikBend.className='human-select';
    ikBend.innerHTML='<option value="natural">Flexión natural</option><option value="forward">Codo/rodilla hacia delante</option><option value="backward">Codo/rodilla hacia atrás</option><option value="left">Flexión hacia la izquierda</option><option value="right">Flexión hacia la derecha</option>';
    const ikRows=document.createElement('div');ikRows.className='manual-pose-controls';
    const refreshIkTarget=()=>{
      const chain=this.findIkChain(ikKind.value,ikSide.value);
      if(!chain){ikApply.disabled=true;ikNote.textContent='Este personaje no tiene una cadena de huesos reconocible para esa extremidad. Prueba el otro lado o importa un rig humanoide.';return;}
      ikApply.disabled=false;
      this.root.updateMatrixWorld(true);
      const endpoint=chain.end.getWorldPosition(new this.THREE.Vector3());
      ikTarget.copy(this.root.worldToLocal(endpoint));
      const worldBounds=new this.THREE.Box3().setFromObject(this.root);
      const corners=[];
      for(const x of [worldBounds.min.x,worldBounds.max.x])for(const y of [worldBounds.min.y,worldBounds.max.y])for(const z of [worldBounds.min.z,worldBounds.max.z])corners.push(this.root.worldToLocal(new this.THREE.Vector3(x,y,z)));
      for(const axis of ['x','y','z']){
        const input=ikInputs[axis];
        const values=corners.map(point=>point[axis]);
        input.min=String(Math.min(...values)-.25);input.max=String(Math.max(...values)+.25);
        input.value=String(Math.max(Number(input.min),Math.min(Number(input.max),ikTarget[axis])));
        input.dispatchEvent(new Event('input'));
      }
      ikNote.textContent='Cadena detectada: '+chain.upper.name+' → '+chain.lower.name+' → '+chain.end.name+'. El objetivo se expresa en coordenadas locales del personaje.';
    };
    for(const [axis,label] of [['x','Objetivo X'],['y','Objetivo Y'],['z','Objetivo Z']]){
      const row=document.createElement('label');row.className='rig-axis';
      const title=document.createElement('span');title.textContent=label;
      const output=document.createElement('output');
      const input=document.createElement('input');input.type='range';input.min='-2';input.max='2';input.step='.01';
      input.addEventListener('input',()=>{ikTarget[axis]=Number(input.value);output.textContent=Number(input.value).toFixed(2);});
      row.append(title,output,input);ikRows.append(row);ikInputs[axis]=input;
    }
    const ikApply=document.createElement('button');ikApply.type='button';ikApply.className='rig-button';ikApply.textContent='Resolver posición de la extremidad';
    ikApply.disabled=true;
    ikApply.addEventListener('click',()=>{
      const chain=this.findIkChain(ikKind.value,ikSide.value);
      if(!chain){this.onStatus('No se encontró una cadena compatible de brazo o pierna.');return;}
      const target=this.root.localToWorld(ikTarget.clone());
      const bendDirections={forward:new this.THREE.Vector3(0,0,-1),backward:new this.THREE.Vector3(0,0,1),left:new this.THREE.Vector3(-1,0,0),right:new this.THREE.Vector3(1,0,0)};
      const bendDirection=bendDirections[ikBend.value];
      const pole=bendDirection
        ? this.root.localToWorld(bendDirection.clone().multiplyScalar(.8)).sub(this.root.localToWorld(new this.THREE.Vector3()))
        : null;
      const poleWorld=pole?chain.upper.getWorldPosition(new this.THREE.Vector3()).add(pole):null;
      if(!this.solveIkChain(chain,target,poleWorld)){this.onStatus('No se pudo resolver esta cadena. Comprueba que los huesos tengan longitudes válidas.');return;}
      this.onPoseChange(this.exportRigData());
      this.manualPoseRefresh?.();
      this.onStatus('Extremidad colocada. El codo o la rodilla se ajustaron automáticamente.');
    });
    ikKind.addEventListener('change',refreshIkTarget);ikSide.addEventListener('change',refreshIkTarget);
    ikSection.append(ikTitle,ikNote,ikKind,ikSide,ikBend,ikRows,ikApply);
    manualSection.append(ikSection);
    refreshIkTarget();
    this.host.append(manualSection);
    refreshFrames();
    const physicsSection=document.createElement('section');
    physicsSection.className='secondary-physics-editor';
    const physicsTitle=document.createElement('p');physicsTitle.className='human-section-note';physicsTitle.textContent='FÍSICAS SECUNDARIAS · MOVIMIENTO NATURAL';
    const physicsNote=document.createElement('p');physicsNote.className='editor-empty-note';
    const detected={hair:0,breast:0,glute:0,cloth:0};
    for(const item of this.secondaryBones||[])detected[item.type]=(detected[item.type]||0)+1;
    const labels={hair:'Cabello',breast:'Pecho (huesos del rig)',glute:'Glúteos (huesos del rig)',cloth:'Ropa y accesorios'};
    physicsNote.textContent=this.secondaryBones.length
      ? 'Detectados: '+Object.entries(detected).filter(([,count])=>count).map(([key,count])=>labels[key]+' '+count).join(' · ')+'. La simulación usa huesos existentes y no altera los pesos de piel.'
      : 'Este rig no expone huesos secundarios reconocibles. Las físicas se activarán automáticamente cuando el esqueleto incluya huesos de cabello, ropa o anatomía secundaria.';
    const physicsEnabled=document.createElement('label');physicsEnabled.className='rig-check';
    const enabledInput=document.createElement('input');enabledInput.type='checkbox';enabledInput.checked=this.secondarySettings.enabled;
    enabledInput.addEventListener('change',()=>{this.secondarySettings.enabled=enabledInput.checked;});
    physicsEnabled.append(enabledInput,document.createTextNode(' Activar físicas secundarias'));
    physicsSection.append(physicsTitle,physicsNote,physicsEnabled);
    const physicsGrid=document.createElement('div');physicsGrid.className='secondary-physics-toggles';
    for(const [key,label] of Object.entries(labels)){
      const row=document.createElement('label');row.className='rig-check';
      const input=document.createElement('input');input.type='checkbox';input.checked=!!this.secondarySettings[key];input.disabled=!detected[key];
      input.addEventListener('change',()=>{this.secondarySettings[key]=input.checked;});
      row.append(input,document.createTextNode(label));physicsGrid.append(row);
    }
    physicsSection.append(physicsGrid);
    const addPhysicsSlider=(label,key,min,max,step,suffix)=>{
      const row=document.createElement('label');row.className='rig-axis';
      const title=document.createElement('span');title.textContent=label;
      const output=document.createElement('output');
      const input=document.createElement('input');input.type='range';input.min=String(min);input.max=String(max);input.step=String(step);input.value=String(this.secondarySettings[key]);
      output.textContent=Math.round(Number(input.value)*100)+(suffix||'%');
      input.addEventListener('input',()=>{this.secondarySettings[key]=Number(input.value);output.textContent=Math.round(Number(input.value)*100)+(suffix||'%');});
      row.append(title,output,input);physicsSection.append(row);
    };
    addPhysicsSlider('Intensidad','strength',0,1.5,.05,'%');
    addPhysicsSlider('Amortiguación','damping',0,1,.05,'%');
    this.host.append(physicsSection);
    const smartControls=document.createElement('section');
    smartControls.className='animation-smart-controls';
    const smartTitle=document.createElement('p');
    smartTitle.className='human-section-note';
    smartTitle.textContent='AJUSTE INTELIGENTE · SIN EDITAR PESOS DE PIEL';
    const smartNote=document.createElement('p');
    smartNote.className='editor-empty-note';
    smartNote.textContent='Elige el movimiento y ajusta su fuerza y suavidad. Sword Studio usa el esqueleto existente y adapta los nombres de huesos compatibles; no necesitas pintar tensores ni modificar influencias manualmente.';
    smartControls.append(smartTitle,smartNote);
    const strengthLabel=document.createElement('label');
    strengthLabel.className='rig-axis';
    strengthLabel.append(document.createTextNode('Intensidad del movimiento'));
    const strengthValue=document.createElement('output');
    strengthValue.textContent=Math.round(this.motionStrength*100)+'%';
    const strength=document.createElement('input');
    strength.type='range';strength.min='35';strength.max='125';strength.step='5';
    strength.value=String(Math.round(this.motionStrength*100));
    strength.addEventListener('input',()=>{
      this.motionStrength=Number(strength.value)/100;
      strengthValue.textContent=strength.value+'%';
    });
    strengthLabel.append(strengthValue,strength);
    const blendLabel=document.createElement('label');
    blendLabel.className='rig-axis';
    blendLabel.append(document.createTextNode('Suavidad al cambiar de movimiento'));
    const blendValue=document.createElement('output');
    blendValue.textContent=this.transitionDuration.toFixed(2)+' s';
    const blend=document.createElement('input');
    blend.type='range';blend.min='0';blend.max='0.8';blend.step='0.04';
    blend.value=String(this.transitionDuration);
    blend.addEventListener('input',()=>{
      this.transitionDuration=Number(blend.value);
      blendValue.textContent=this.transitionDuration.toFixed(2)+' s';
    });
    blendLabel.append(blendValue,blend);
    smartControls.append(strengthLabel,blendLabel);
    this.host.append(smartControls);
    const loopLabel = document.createElement('label');
    loopLabel.className = 'rig-check';
    const loop = document.createElement('input'); loop.type = 'checkbox'; loop.checked = true;
    loopLabel.append(loop, document.createTextNode(' Repetir en bucle')); this.host.append(loopLabel);
    const sampleNote = document.createElement('p');
    sampleNote.className = 'editor-empty-note';
    sampleNote.textContent = 'Prueba externa CC0: personaje MakeHuman/MPFB con rig de 53 huesos y un baile en bucle de 8 segundos. Sword Sexi Studio intenta adaptar los canales de rotación por equivalencia de nombres; si la estructura o la pose de reposo difieren demasiado, el resultado puede requerir ajuste manual.';
    const sampleLink = document.createElement('a');
    sampleLink.href = 'https://www.innerscene.com/tools/library/3d-parts/four-bar-club-phrase-dancing-3d-person-animated-86561105';
    sampleLink.target = '_blank'; sampleLink.rel = 'noopener'; sampleLink.textContent = 'Ver / descargar ejemplo de baile CC0';
    this.host.append(sampleNote, sampleLink);
    const packNote=document.createElement('p');
    packNote.className='editor-empty-note';
    packNote.textContent='Paquete adicional: 35 animaciones humanoides CC0, con caminar, correr, saltar, sentarse, baile y movimientos de combate. Descárgalo e impórtalo directamente como ZIP, sin descomprimir.';
    const packLink=document.createElement('a');
    packLink.href='https://github.com/Kinemiq/free-game-animations/releases/download/v1.0/KinemIQ_Free_Animations_CC0_GLB.zip';
    packLink.target='_blank';packLink.rel='noopener';packLink.textContent='Descargar paquete de 35 animaciones CC0 (2,2 MB)';
    this.host.append(packNote, packLink);
    play.addEventListener('click', () => {
      const item = all.find(entry => entry.id === select.value) || all[0];
      const started=this.play(item, loop.checked);
      if(started && !item.clip)this.onStatus('Reproduciendo: ' + item.label);
    });
    pause.addEventListener('click', () => { if (this.action) this.action.paused = true; if (this.motion !== 'none') this.motionPaused = true; });
    stop.addEventListener('click', () => { this.stop(); this.resetPose(); this.onStatus('Animación detenida.'); });
  }

  sanitizeManualFrames(frames) {
    if (!Array.isArray(frames)) return [];
    const available = new Set(this.bones.map(bone => bone.name));
    const vector = (value, size) => Array.isArray(value) && value.length === size && value.every(Number.isFinite);
    return frames.slice(0, 240).map((frame,index) => {
      if (!frame || typeof frame !== 'object' || !frame.bones || typeof frame.bones !== 'object') return null;
      const bones = {};
      for (const [name, pose] of Object.entries(frame.bones)) {
        if (!available.has(name) || !pose || !vector(pose.quaternion,4)) continue;
        if (pose.position !== undefined && !vector(pose.position,3)) continue;
        if (pose.scale !== undefined && !vector(pose.scale,3)) continue;
        bones[name] = {
          quaternion: pose.quaternion.slice(),
          ...(pose.position ? {position:pose.position.slice()} : {}),
          ...(pose.scale ? {scale:pose.scale.slice()} : {})
        };
      }
      if (!Object.keys(bones).length) return null;
      return {
        id: String(frame.id || 'pose-'+index).slice(0,80),
        label: String(frame.label || 'Pose '+(index+1)).slice(0,80),
        duration: Math.max(.08,Math.min(10,Number(frame.duration)||1)),
        bones
      };
    }).filter(Boolean);
  }

  captureManualKeyframe() {
    if (!this.root || !this.bones.length) return null;
    const frame = {
      id: 'pose-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
      label: 'Pose ' + (this.manualKeyframes.length + 1),
      duration: 1,
      bones: Object.fromEntries(this.bones.map(bone => [bone.name, {
        position: bone.position.toArray(),
        quaternion: bone.quaternion.toArray(),
        scale: bone.scale.toArray()
      }]))
    };
    this.manualKeyframes.push(frame);
    return frame;
  }

  applyManualFrame(frame) {
    if (!frame?.bones) return;
    for (const bone of this.bones) {
      const saved = frame.bones[bone.name];
      if (!saved) continue;
      if (saved.position) bone.position.fromArray(saved.position);
      if (saved.quaternion) bone.quaternion.fromArray(saved.quaternion);
      if (saved.scale) bone.scale.fromArray(saved.scale);
    }
    this.root?.updateMatrixWorld(true);
    this.manualPoseRefresh?.();
    this.onPoseChange(this.exportRigData());
  }

  updateManualAnimation(delta) {
    const frames = this.manualKeyframes;
    if (!this.manualPlaying || frames.length < 2) return false;
    const safeDelta = Math.min(Math.max(delta, 0), 0.05) * this.speed;
    const total = frames.slice(0, -1).reduce((sum, frame) => sum + Math.max(.08, Number(frame.duration) || 1), 0);
    if (total <= 0) return false;
    this.manualElapsed += safeDelta;
    if (this.manualLoop) this.manualElapsed %= total;
    else if (this.manualElapsed >= total) {
      this.manualElapsed = total;
      this.manualPlaying = false;
    }
    let cursor = this.manualElapsed;
    let index = 0;
    while (index < frames.length - 2 && cursor > Math.max(.08, Number(frames[index].duration) || 1)) {
      cursor -= Math.max(.08, Number(frames[index].duration) || 1);
      index++;
    }
    const from = frames[index], to = frames[index + 1];
    const duration = Math.max(.08, Number(from.duration) || 1);
    const raw = Math.min(1, cursor / duration);
    const t = raw * raw * (3 - 2 * raw);
    for (const bone of this.bones) {
      const a = from.bones?.[bone.name], b = to.bones?.[bone.name];
      if (!a || !b) continue;
      const qa = new this.THREE.Quaternion().fromArray(a.quaternion);
      const qb = new this.THREE.Quaternion().fromArray(b.quaternion);
      bone.quaternion.copy(qa).slerp(qb, t);
      if (a.position && b.position) {
        const pa = new this.THREE.Vector3().fromArray(a.position);
        const pb = new this.THREE.Vector3().fromArray(b.position);
        bone.position.copy(pa.lerp(pb, t));
      }
      if (a.scale && b.scale) {
        const sa = new this.THREE.Vector3().fromArray(a.scale);
        const sb = new this.THREE.Vector3().fromArray(b.scale);
        bone.scale.copy(sa.lerp(sb, t));
      }
    }
    this.root?.updateMatrixWorld(true);
    return true;
  }

  classifySecondaryBone(bone) {
    const name = String(bone?.name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    if (/(hair|ponytail|pigtail|braid|bang|fringe|strand|lock)/.test(name)) return 'hair';
    if (/(breast|boob|bust|pectoral|pecleft|pecright)/.test(name)) return 'breast';
    if (/(glute|buttock|butt|booty)/.test(name)) return 'glute';
    if (/(skirt|dress|cape|coat|robe|cloth|fabric|garment|sleeve|hem|jacket|trouser|pants|shirt|hood|scarf|tie)/.test(name)) return 'cloth';
    return null;
  }

  configureSecondaryMotion() {
    this.secondaryBones = [];
    for (const bone of this.bones) {
      const type = this.classifySecondaryBone(bone);
      if (!type) continue;
      this.secondaryBones.push({
        bone, type, phase: this.secondaryBones.length * 1.71,
        offset: new this.THREE.Vector3(), velocity: new this.THREE.Vector3()
      });
    }
    this.secondaryRootPosition = this.root?.position?.clone() || null;
    this.secondaryRootVelocity.set(0,0,0);
    this.secondaryPreviousVelocity.set(0,0,0);
    this.secondaryRootAcceleration.set(0,0,0);
    this.secondaryTime = 0;
  }

  removeSecondaryMotionOffsets() {
    for (const state of this.secondaryBones || []) {
      if (!state.offset || state.offset.lengthSq() < 1e-12) continue;
      const previous = new this.THREE.Quaternion().setFromEuler(
        new this.THREE.Euler(state.offset.x,state.offset.y,state.offset.z,'XYZ')
      );
      state.bone.quaternion.multiply(previous.invert()).normalize();
    }
  }

  updateSecondaryMotion(delta) {
    if (!this.secondaryBones?.length || !this.root) return;
    if (!this.secondarySettings?.enabled) {
      for (const state of this.secondaryBones) {
        state.offset.set(0,0,0);
        state.velocity.set(0,0,0);
      }
      this.secondaryRootPosition?.copy(this.root.position);
      this.secondaryRootVelocity.set(0,0,0);
      this.secondaryRootAcceleration.set(0,0,0);
      return;
    }
    const dt = Math.min(.033, Math.max(.001, Number(delta) || .016));
    const position = this.root.position;
    const velocity = this.secondaryRootPosition
      ? position.clone().sub(this.secondaryRootPosition).divideScalar(dt)
      : new this.THREE.Vector3();
    this.secondaryRootAcceleration.copy(velocity).sub(this.secondaryRootVelocity).divideScalar(dt);
    this.secondaryRootAcceleration.clampLength(0, 18);
    this.secondaryPreviousVelocity.copy(this.secondaryRootVelocity);
    this.secondaryRootVelocity.copy(velocity).clampLength(0, 8);
    this.secondaryRootPosition.copy(position);
    this.secondaryTime += dt;
    const settings = this.secondarySettings;
    const strength = Math.max(0, Math.min(1.5, Number(settings.strength) || 0));
    const damping = 5 + Math.max(0, Math.min(1, Number(settings.damping) || 0)) * 15;
    const stiffness = 26;
    const substeps=Math.max(1,Math.min(4,Math.ceil(dt/.0125)));
    const step=dt/substeps;
    const t = this.secondaryTime;
    const cadence = this.motion === 'run' ? 7 : this.motion === 'sneak' ? 2.25 : 3.05;
    const moving = ['walk','run','sneak','march','jump','airborne','landing'].includes(this.motion);
    const gait = moving ? Math.sin(t * cadence * 2) : 0;
    const accel = this.secondaryRootAcceleration;
    for (const state of this.secondaryBones) {
      if (!settings[state.type]) {
        state.offset.set(0,0,0);
        state.velocity.set(0,0,0);
        continue;
      }
      const {type,bone,phase,offset,velocity:angularVelocity}=state;
      let tx=0,ty=0,tz=0;
      const swayX = Math.max(-1,Math.min(1,accel.x/12));
      const swayZ = Math.max(-1,Math.min(1,accel.z/12));
      if (type === 'hair') {
        const idleFactor=moving?1:.18;
        tx = -swayZ*.14 + Math.sin(t*2.7+phase)*.045*idleFactor;
        ty = Math.sin(t*1.8+phase)*.025*idleFactor;
        tz = swayX*.16 + Math.sin(t*2.1+phase)*.055*idleFactor;
      } else if (type === 'breast') {
        tx = Math.max(-.09,Math.min(.09,accel.y/18))*.45 + Math.sin(t*cadence*2+phase)*.025*(moving?1:.08);
        ty = swayX*.035;
        tz = swayZ*.04 + Math.sin(t*cadence+phase)*.018*(moving?1:.06);
      } else if (type === 'glute') {
        tx = Math.sin(t*cadence*2+phase)*.025*(moving?1:.08) - swayZ*.035;
        ty = swayX*.025;
        tz = Math.sin(t*cadence+phase)*.035*(moving?1:.06);
      } else if (type === 'cloth') {
        const name=String(bone.name||'').toLowerCase();
        const loose=/(cape|scarf|hood|veil)/.test(name)?1.65:/(skirt|dress|robe)/.test(name)?1.3:/(coat|jacket)/.test(name)?.78:/(trouser|pants|shirt|sleeve)/.test(name)?.58:1;
        tx = (-swayZ*.12 + Math.sin(t*2.4+phase)*.035)*loose;
        ty = Math.sin(t*1.6+phase)*.025*loose;
        tz = (swayX*.13 + gait*.035)*loose;
      }
      tx*=strength;ty*=strength;tz*=strength;
      const target=new this.THREE.Vector3(tx,ty,tz);
      const garmentName=String(bone.name||'').toLowerCase();
      const localStiffness=type==='cloth'
        ? stiffness*(/(coat|jacket|trouser|pants|shirt|sleeve)/.test(garmentName)?1.45:/(cape|scarf|veil)/.test(garmentName)?.72:/(skirt|dress|robe)/.test(garmentName)?.88:1)
        : type==='hair'?stiffness*.82:stiffness;
      const limit=type==='hair'?.24:type==='cloth'?.20:.12;
      for(let substep=0;substep<substeps;substep++){
        const spring=target.clone().sub(offset).multiplyScalar(localStiffness);
        angularVelocity.addScaledVector(spring,step);
        angularVelocity.multiplyScalar(Math.exp(-damping*step));
        angularVelocity.clampLength(0,2.5);
        offset.addScaledVector(angularVelocity,step);
        offset.clampLength(0,limit);
      }
      const deltaRotation=new this.THREE.Quaternion().setFromEuler(new this.THREE.Euler(offset.x,offset.y,offset.z,'XYZ'));
      bone.quaternion.multiply(deltaRotation);
    }
  }

  retargetClip(clip) {
    const targetByName=new Map();
    const ambiguousTargets=new Set();
    for(const bone of this.bones){
      const key=canonicalRigBoneName(bone.name);
      if(!key)continue;
      if(targetByName.has(key)){targetByName.delete(key);ambiguousTargets.add(key);}
      else if(!ambiguousTargets.has(key))targetByName.set(key,bone);
    }
    const tracks=[];
    let rotationTracks=0,matched=0;
    for(const sourceTrack of clip.tracks||[]){
      const property=String(sourceTrack.name||'').split('.').pop();
      if(property!=='quaternion')continue;
      rotationTracks++;
      const bracket=sourceTrack.name.match(/bones\[([^\]]+)\]/);
      const raw=bracket?.[1]||sourceTrack.name.slice(0,sourceTrack.name.lastIndexOf('.')).split(/[|/]/).pop();
      const bone=targetByName.get(canonicalRigBoneName(raw));
      if(!bone)continue;
      const track=sourceTrack.clone();
      const values=track.values;
      const targetRest=this.originalPose.get(bone.uuid)?.quaternion||bone.quaternion;
      if(values?.length>=4 && values.length%4===0 && targetRest){
        const sourceRest=new this.THREE.Quaternion().fromArray(values,0).normalize();
        const correction=targetRest.clone().multiply(sourceRest.clone().invert()).normalize();
        for(let offset=0;offset<values.length;offset+=4){
          const rotation=new this.THREE.Quaternion().fromArray(values,offset);
          rotation.premultiply(correction).normalize().toArray(values,offset);
        }
      }
      track.name=bone.name+'.quaternion';
      tracks.push(track);matched++;
    }
    const ratio=rotationTracks?matched/rotationTracks:0;
    this.lastRetargetSummary={source:rotationTracks,matched,ratio};
    if(matched<3||ratio<.35)return null;
    return new this.THREE.AnimationClip(clip.name||'Retargeted motion',clip.duration,tracks);
  }

  playManualSequence(loop = false) {
    if(!this.root||this.manualKeyframes.length<2)return false;
    this.stop();
    this.resetPose();
    this.manualElapsed=0;
    this.manualLoop=!!loop;
    this.manualPlaying=true;
    this.onStatus('Reproduciendo secuencia manual del personaje.');
    return true;
  }

  play(item, loop = true) {
    this.stop();
    this.resetPose();
    this.elapsed = 0;
    this.transitionElapsed = 0;
    this.motionPaused = false;
    if (item.clip) {
      if (!this.mixer) this.mixer = new this.THREE.AnimationMixer(this.root);
      const compatibleClip=this.retargetClip(item.clip);
      if(!compatibleClip){this.onStatus('No se pudo adaptar este clip: faltan huesos compatibles o la estructura del rig es demasiado diferente. Prueba otra animación humanoide.');return false;}
      this.action = this.mixer.clipAction(compatibleClip);
      this.action.reset();
      this.action.setLoop(loop ? this.THREE.LoopRepeat : this.THREE.LoopOnce, loop ? Infinity : 1);
      this.action.clampWhenFinished = !loop;
      this.action.timeScale = this.speed;
      this.action.play();
      this.onStatus('Animación adaptada al rig: '+this.lastRetargetSummary.matched+'/'+this.lastRetargetSummary.source+' canales de huesos compatibles.');
    } else {
      this.motion = item.id.replace('motion:', '');
      this.motionRootBasePosition = this.root?.position?.clone() || null;
    }
    return true;
  }

  stop() {
    this.manualPlaying = false;
    if (this.action) { this.action.stop(); this.action = null; }
    if (this.mixer) this.mixer.stopAllAction();
    this.motion = 'none';
    this.motionPaused = false;
    if(this.motionRootBasePosition&&this.root?.position){this.root.position.copy(this.motionRootBasePosition);this.motionRootBasePosition=null;}
  }

  exportPose() {
    return Object.fromEntries(this.bones.map(bone => [bone.name, [bone.rotation.x, bone.rotation.y, bone.rotation.z]]));
  }

  applyPose(pose = {}, persist = false) {
    for (const bone of this.bones) {
      const rotation = pose[bone.name];
      if (Array.isArray(rotation) && rotation.length === 3) bone.rotation.set(...rotation);
    }
    if (persist) this.onPoseChange(this.exportRigData());
  }

  resetPose() {
    for (const target of this.facialMorphTargets || []) {
      if (target.object?.morphTargetInfluences) target.object.morphTargetInfluences[target.index] = target.baseValue || 0;
    }
    for (const bone of this.bones) {
      const pose = this.originalPose.get(bone.uuid);
      if (!pose) continue;
      bone.position.copy(pose.position);
      bone.quaternion.copy(pose.quaternion);
      bone.scale.copy(pose.scale);
    }
    for(const state of this.secondaryBones||[]){state.offset.set(0,0,0);state.velocity.set(0,0,0);}
    this.onPoseChange(this.exportRigData());
  }

  update(delta) {
    this.removeSecondaryMotionOffsets();
    if (this.updateManualAnimation(delta)) { this.updateSecondaryMotion(delta); return; }
    if (this.mixer) this.mixer.update(delta);
    if (this.motion === 'none' || this.motionPaused || !this.bones.length) { this.updateSecondaryMotion(delta); return; }
    const safeDelta=Math.min(Math.max(delta,0),0.05);
    this.elapsed += safeDelta * this.speed;
    this.transitionElapsed += safeDelta;
    const t = this.elapsed;
    const motion = this.motion;
    const cadence = motion === 'run' ? 7.0 : motion === 'sneak' ? 2.25 : motion === 'march' ? 3.2 : 3.05;
    const walking = ['walk','run','sneak','march'].includes(motion);
    const phase = t * cadence;
    const sin = Math.sin;
    const smooth = x => { const v=Math.max(0,Math.min(1,x)); return v*v*(3-2*v); };
    const sideOf = bone => {
      const raw = String(bone.name || '');
      if (/(^|[^a-z])left([^a-z]|$)|left/i.test(raw) || /(^|[._-])L($|[._-])/i.test(raw)) return 1;
      if (/(^|[^a-z])right([^a-z]|$)|right/i.test(raw) || /(^|[._-])R($|[._-])/i.test(raw)) return -1;
      if (this.root && bone.getWorldPosition) {
        this.root.updateMatrixWorld(true);
        const local = this.root.worldToLocal(bone.getWorldPosition(new this.THREE.Vector3()));
        if (Math.abs(local.x) > 0.025) return Math.sign(local.x);
      }
      return 0;
    };
    for (const bone of this.bones) {
      const raw = String(bone.name || '');
      const n = raw.toLowerCase().replace(/[^a-z0-9]/g, '');
      const semantic = canonicalRigBoneName(raw);
      const base = this.originalPose.get(bone.uuid);
      if (!base) continue;
      const side = sideOf(bone);
      const s = side || 1;
      const upperLeg = /(thigh|upleg|upperleg|femur)/.test(n) || /^thigh[lr]$/.test(semantic);
      const lowerLeg = /(calf|shin|lowerleg)/.test(n) || /^calf[lr]$/.test(semantic);
      const foot = /(foot|ankle)/.test(n) || /^foot[lr]$/.test(semantic);
      const toe = /toe/.test(n) || /^toe[lr]$/.test(semantic);
      const arm = /(upperarm|arm|forearm|lowerarm|shoulder|clavicle)/.test(n) || /^(upperarm|forearm|shoulder|clavicle)[lr]$/.test(semantic);
      const forearm = /(forearm|lowerarm)/.test(n) || /^forearm[lr]$/.test(semantic);
      const hand = /(hand|wrist|finger)/.test(n) || /^(hand|thumb|index|middle|ring|pinky)[lr]$/.test(semantic);
      const pelvis = /(hips|pelvis|root)/.test(n) || semantic==='pelvis';
      const spine = /(spine|chest|torso)/.test(n) || /^(spine\d*|chest)$/.test(semantic);
      const head = /(neck|head)/.test(n) || /^(neck|head)$/.test(semantic);
      const clavicle = /clavicle/.test(n) || /^clavicle[lr]$/.test(semantic);
      const thighPhase = phase + (s < 0 ? Math.PI : 0);
      const strideWave = sin(thighPhase);
      let x=0,y=0,z=0;

      if (walking) {
        const stride = motion==='run' ? .34 : motion==='sneak' ? .12 : motion==='march' ? .25 : .19;
        const swing = Math.max(0, strideWave);
        const kneeLift = Math.pow(Math.max(0, sin(thighPhase + Math.PI * .12)),1.35);
        if (upperLeg) x = strideWave * stride;
        else if (lowerLeg) x = kneeLift * (motion==='run' ? .42 : motion==='sneak' ? .14 : .23);
        else if (foot) x = -kneeLift * .10 + Math.max(0,-strideWave) * .045;
        else if (toe) x = Math.max(0,-strideWave) * .09 - kneeLift * .035;
        if (arm) {
          const opposite = -strideWave;
          x = opposite * (forearm ? .055 : clavicle ? .035 : .16);
          z = side * (clavicle ? .025 : .012);
        }
        if (hand) x = -strideWave * .025;
        if (pelvis) {
          y = Math.abs(sin(phase * 2)) * (motion==='run' ? .012 : .006);
          z = sin(phase) * .018;
          x = sin(phase) * .008;
        }
        if (spine) { x = -Math.abs(sin(phase * 2)) * .018; z = -sin(phase) * .012; y = -sin(phase) * .012; }
        if (head) { z = -sin(phase) * .008; y = -sin(phase) * .01; }
        if (clavicle) z += side * .012 * sin(phase);
        if (/twist/.test(n)) {
          const limbWave = upperLeg || lowerLeg ? strideWave : -strideWave;
          y = limbWave * .035;
        }
      } else if (motion === 'airborne') {
        if (upperLeg) x = -.22;
        if (lowerLeg) x = .38;
        if (foot) x = -.12;
        if (arm) { x = -.30; z = side*.10; }
        if (forearm) x = -.12;
        if (spine) x = -.045;
        if (head) x = .025;
      } else if (motion === 'landing') {
        const recover = smooth(Math.min(1,t/.22));
        const bend = 1-recover;
        if (upperLeg) x = .12*bend;
        if (lowerLeg) x = -.30*bend;
        if (foot) x = .08*bend;
        if (arm) { x = -.16*bend; z = side*.045*bend; }
        if (spine) x = .045*bend;
        if (pelvis) y = -.008*bend;
      } else if (motion === 'idle') {
        if (spine) x = sin(t*1.35)*.009;
        if (pelvis) y = sin(t*1.35)*.0025;
        if (head) z = sin(t*.7)*.004;
      } else if (motion === 'turn' || motion === 'look') {
        if (spine) y = sin(t*.75)*.10;
        if (head) y = sin(t*.75+.55)*.16;
        if (pelvis && motion==='turn') y = sin(t*.38)*.035;
      } else if (motion === 'wave') {
        if (/left|(^|[._-])l($|[._-])/i.test(raw) && arm) x = -.32 + sin(t*2.4)*.16;
        if (/left|(^|[._-])l($|[._-])/i.test(raw) && forearm) z = sin(t*3.1)*.18;
        if (spine) z = -.018;
      } else if (motion === 'stretch') {
        const reach = .5 + .5*sin(t*.55 - Math.PI/2);
        if (arm) { x = -.28 - reach*.28; z = side*.10; }
        if (forearm) x = -.12 - reach*.12;
        if (spine) x = -.025 - reach*.045;
        if (head) x = -.018;
        if (pelvis) y = .003;
      } else if (motion === 'dance') {
        const beat = sin(t*2.0);
        if (upperLeg) x = sin(thighPhase*.5)*.12;
        if (lowerLeg) x = Math.max(0,sin(thighPhase*.5))*.10;
        if (arm) { x = -beat*.14; z = sin(t*2.0+(s<0?Math.PI:0))*.16; }
        if (pelvis) { z = beat*.035; y = Math.abs(beat)*.003; }
        if (spine) { x = sin(t*2.0+.4)*.025; z = -beat*.025; }
        if (head) y = sin(t*1.0)*.025;
      } else if (motion === 'sit') {
        if (upperLeg) x = -.95;
        if (lowerLeg) x = 1.05;
        if (foot) x = -.12;
        if (spine) x = .07;
        if (pelvis) y = -.015;
        if (arm) x = -.10;
      } else if (motion === 'jump') {
        const cycle = 1.05;
        const u = (t % cycle) / cycle;
        const anticipation = u < .14 ? Math.sin((u/.14)*Math.PI/2) : 0;
        const flight = u >= .14 && u <= .82 ? Math.sin(((u-.14)/.68)*Math.PI) : 0;
        const landing = u > .82 ? 1-smooth((u-.82)/.18) : 0;
        const jump = Math.max(flight,landing*.35);
        if (this.root && this.motionRootBasePosition) {
          const bounds = new this.THREE.Box3().setFromObject(this.root);
          const characterHeight = Math.max(.8,bounds.max.y-bounds.min.y);
          const jumpHeight = Math.min(.58,Math.max(.22,characterHeight*.16)*this.motionStrength);
          this.root.position.y = this.motionRootBasePosition.y + jumpHeight*flight - characterHeight*.025*this.motionStrength*anticipation + characterHeight*.012*this.motionStrength*landing;
        }
        if (upperLeg) x = .12*anticipation - .24*jump + .08*landing;
        if (lowerLeg) x = .08*anticipation + .42*jump - .12*landing;
        if (foot) x = -.04*anticipation - .16*jump + .10*landing;
        if (arm) x = -.12*anticipation - .38*jump + .10*landing;
        if (forearm) x += -.08*jump;
        if (spine) x = .035*anticipation - .07*jump + .045*landing;
        if (pelvis) y = -.01*anticipation + .008*landing;
      } else if (motion === 'laugh') {
        if (spine) { x = .045 + Math.max(0,sin(t*3.0))*.035; z = sin(t*1.5)*.018; }
        if (head) { x = .04 + Math.max(0,sin(t*3.0+.3))*.035; y = sin(t*1.5)*.025; }
        if (arm) x = -.18;
        if (forearm) x = -.25;
        if (pelvis) y = Math.abs(sin(t*3.0))*.003;
      } else if (motion === 'talk') {
        if (spine) { x = sin(t*2.1)*.018; y = sin(t*1.05)*.025; }
        if (head) { x = sin(t*2.1+.4)*.025; y = sin(t*1.05+.5)*.045; }
        if (arm) { x = -.08 + sin(t*1.7+(s<0?Math.PI:0))*.07; z = side*.045; }
        if (forearm) x = -.10 + sin(t*1.7+(s<0?Math.PI:0))*.06;
      } else if (motion === 'dress' || motion === 'undress') {
        const gesture = sin(t*1.1);
        if (arm) { x = motion==='dress' ? -.45+gesture*.12 : -.25+gesture*.12; z = side*.22; }
        if (forearm) x = motion==='dress' ? -.45+gesture*.10 : -.32+gesture*.10;
        if (hand) x = -.10;
        if (spine) x = motion==='dress' ? .035 : -.015;
        if (head) y = sin(t*.55)*.035;
      }

      x*=this.motionStrength;y*=this.motionStrength;z*=this.motionStrength;
      const deltaRotation = new this.THREE.Quaternion().setFromEuler(new this.THREE.Euler(x,y,z,'XYZ'));
      const targetRotation=base.quaternion.clone().multiply(deltaRotation);
      const blend=this.transitionDuration>0?smooth(this.transitionElapsed/this.transitionDuration):1;
      bone.quaternion.copy(base.quaternion).slerp(targetRotation,blend);
    }

    // Drive real facial controls when the imported model exposes jaw/mouth morphs.
    // Keep the mouth closed for every motion except speaking and laughter.
    const speaking = motion === 'talk' || motion === 'laugh';
    const mouthOpen = (speaking
      ? (motion === 'laugh'
        ? 0.12 + Math.max(0, sin(t * 5.2)) * 0.42
        : 0.08 + (0.5 + 0.5 * sin(t * 7.4)) * 0.30)
      : 0) * this.motionStrength;
    for (const target of this.facialMorphTargets || []) {
      const name = target.name.toLowerCase();
      const strength = /viseme/.test(name) ? mouthOpen * 0.72 : mouthOpen;
      target.object.morphTargetInfluences[target.index] = strength;
    }
    if (!(this.facialMorphTargets || []).length) {
      for (const jaw of this.jawBones || []) {
        const base = this.originalPose.get(jaw.uuid);
        if (!base) continue;
        jaw.quaternion.copy(base.quaternion).multiply(
          new this.THREE.Quaternion().setFromEuler(new this.THREE.Euler(mouthOpen * 0.24, 0, 0, 'XYZ'))
        );
      }
    }
    this.updateSecondaryMotion(delta);
  }}

const THREE_RAD_TO_DEG = value => value * 180 / Math.PI;
const THREE_DEG_TO_RAD = value => value * Math.PI / 180;
