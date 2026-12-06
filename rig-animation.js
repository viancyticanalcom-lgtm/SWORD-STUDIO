export class RigAnimationController {
  constructor(THREE, host, scene, onStatus = () => {}, onPoseChange = () => {}) {
    this.THREE = THREE;
    this.host = host;
    this.scene = scene;
    this.onStatus = onStatus;
    this.onPoseChange = onPoseChange;
    this.root = null;
    this.bones = [];
    this.boneMap = new Map();
    this.originalPose = new Map();
    this.clips = [];
    this.mixer = null;
    this.action = null;
    this.helper = null;
    this.mode = 'rig';
    this.motion = 'none';
    this.elapsed = 0;
    this.speed = 1;
    this.selectedBone = null;
  }

  attach(root, clips = [], savedPose = {}) {
    this.stop();
    if (this.helper) this.scene.remove(this.helper);
    this.root = root;
    this.clips = Array.isArray(clips) ? clips : [];
    this.bones = [];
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
    this.helper = this.bones.length ? new this.THREE.SkeletonHelper(root) : null;
    if (this.helper) {
      this.helper.visible = false;
      this.scene.add(this.helper);
    }
    this.mixer = this.clips.length ? new this.THREE.AnimationMixer(root) : null;
    this.applyPose(savedPose, false);
    this.selectedBone = this.bones[0] || null;
    this.render(this.mode);
    return this.summary();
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
      options.push({ id: 'walk', label: 'Caminata natural (pasos alternos)' });
      options.push({ id: 'run', label: 'Carrera suave' });
      options.push({ id: 'sneak', label: 'Caminar agachado' });
    }
    if (hasLeg && hasArm) options.push({ id: 'march', label: 'Marcha' });
    if (hasSpine) {
      options.push({ id: 'turn', label: 'Giro de torso y cabeza' });
      options.push({ id: 'look', label: 'Mirar alrededor' });
    }
    if (hasSpine && hasArm) {
      options.push({ id: 'dance', label: 'Baile rítmico' });
      options.push({ id: 'wave', label: 'Saludar con la mano' });
      options.push({ id: 'stretch', label: 'Estiramiento' });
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
    this.boneControls = document.createElement('div');
    this.host.append(this.boneControls);
    this.renderBoneControls();
    this.button('Restaurar pose original', () => { this.stop(); this.resetPose(); this.renderBoneControls(); this.onStatus('Pose original restaurada.'); });
  }

  renderBoneControls() {
    if (!this.boneControls || !this.selectedBone) return;
    this.boneControls.replaceChildren();
    const bone = this.selectedBone;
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
        this.onPoseChange(this.exportPose());
      });
      wrap.append(head, output, input);
      this.boneControls.append(wrap);
    }
  }

  renderAnimation(summary) {
    const imported = this.clips.map((clip, index) => ({ id: 'clip:' + index, label: clip.name || 'Animación importada ' + (index + 1), clip }));
    const procedural = summary.procedural.map(item => ({ ...item, id: 'motion:' + item.id }));
    const all = [...imported, ...procedural];
    if (!all.length) {
      this.note('No hay clips en este archivo y el rig no tiene nombres de huesos reconocibles para los ciclos básicos. Puedes importar un GLB animado o un rig humanoide compatible.');
      return;
    }
    const select = document.createElement('select');
    select.className = 'human-select';
    for (const item of all) {
      const option = document.createElement('option');
      option.value = item.id; option.textContent = item.label; select.append(option);
    }
    this.host.append(select);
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
    const loopLabel = document.createElement('label');
    loopLabel.className = 'rig-check';
    const loop = document.createElement('input'); loop.type = 'checkbox'; loop.checked = true;
    loopLabel.append(loop, document.createTextNode(' Repetir en bucle')); this.host.append(loopLabel);
    const sampleNote = document.createElement('p');
    sampleNote.className = 'editor-empty-note';
    sampleNote.textContent = 'Prueba externa CC0: personaje MakeHuman/MPFB con rig de 53 huesos y un baile en bucle de 8 segundos. Sirve para probar clips glTF; el retarget al personaje activo aún requiere validación.';
    const sampleLink = document.createElement('a');
    sampleLink.href = 'https://www.innerscene.com/tools/library/3d-parts/four-bar-club-phrase-dancing-3d-person-animated-86561105';
    sampleLink.target = '_blank'; sampleLink.rel = 'noopener'; sampleLink.textContent = 'Ver / descargar ejemplo de baile CC0';
    this.host.append(sampleNote, sampleLink);
    play.addEventListener('click', () => {
      const item = all.find(entry => entry.id === select.value) || all[0];
      this.play(item, loop.checked);
      this.onStatus('Reproduciendo: ' + item.label);
    });
    pause.addEventListener('click', () => { if (this.action) this.action.paused = true; if (this.motion !== 'none') this.motionPaused = true; });
    stop.addEventListener('click', () => { this.stop(); this.resetPose(); this.onStatus('Animación detenida.'); });
  }

  play(item, loop = true) {
    this.stop();
    this.resetPose();
    this.elapsed = 0;
    this.motionPaused = false;
    if (item.clip) {
      if (!this.mixer) this.mixer = new this.THREE.AnimationMixer(this.root);
      this.action = this.mixer.clipAction(item.clip);
      this.action.reset();
      this.action.setLoop(loop ? this.THREE.LoopRepeat : this.THREE.LoopOnce, loop ? Infinity : 1);
      this.action.clampWhenFinished = !loop;
      this.action.timeScale = this.speed;
      this.action.play();
    } else {
      this.motion = item.id.replace('motion:', '');
    }
  }

  stop() {
    if (this.action) { this.action.stop(); this.action = null; }
    if (this.mixer) this.mixer.stopAllAction();
    this.motion = 'none';
    this.motionPaused = false;
  }

  exportPose() {
    return Object.fromEntries(this.bones.map(bone => [bone.name, [bone.rotation.x, bone.rotation.y, bone.rotation.z]]));
  }

  applyPose(pose = {}, persist = false) {
    for (const bone of this.bones) {
      const rotation = pose[bone.name];
      if (Array.isArray(rotation) && rotation.length === 3) bone.rotation.set(...rotation);
    }
    if (persist) this.onPoseChange(this.exportPose());
  }

  resetPose() {
    for (const bone of this.bones) {
      const pose = this.originalPose.get(bone.uuid);
      if (!pose) continue;
      bone.position.copy(pose.position);
      bone.quaternion.copy(pose.quaternion);
      bone.scale.copy(pose.scale);
    }
    this.onPoseChange({});
  }

  update(delta) {
    if (this.mixer) this.mixer.update(delta);
    if (this.motion === 'none' || this.motionPaused || !this.bones.length) return;
    this.elapsed += delta * this.speed;
    const t = this.elapsed;
    const gait = this.motion === 'run' ? 8.2 : this.motion === 'sneak' ? 2.1 : this.motion === 'march' ? 3.8 : 3.0;
    const walking = ['walk','run','sneak','march'].includes(this.motion);
    const phase = t * gait;
    const side = n => /left|_l\\b|\\.l\\b/.test(n) ? 1 : /right|_r\\b|\\.r\\b/.test(n) ? -1 : 0;
    const wave = Math.sin(phase);
    for (const bone of this.bones) {
      const n = bone.name.toLowerCase().replace(/[^a-z0-9]/g, '');
      const base = this.originalPose.get(bone.uuid);
      if (!base) continue;
      const s = side(n);
      const leg = /(thigh|upleg|upperleg|femur|calf|shin|lowerleg|leg)/.test(n);
      const upperLeg = /(thigh|upleg|upperleg|femur)/.test(n);
      const lowerLeg = /(calf|shin|lowerleg)/.test(n);
      const foot = /(foot|ankle|toe)/.test(n);
      const arm = /(upperarm|arm|forearm|lowerarm|shoulder)/.test(n);
      const forearm = /(forearm|lowerarm)/.test(n);
      const pelvis = /(hips|pelvis|root)/.test(n);
      const spine = /(spine|chest|torso)/.test(n);
      const head = /(neck|head)/.test(n);
      let x=0,y=0,z=0;
      if (walking) {
        const stride = this.motion==='run' ? .62 : this.motion==='sneak' ? .22 : this.motion==='march' ? .5 : .38;
        if (upperLeg) x = wave * stride * (s || 1);
        else if (lowerLeg) x = Math.max(0, Math.sin(phase + (s>0?0:Math.PI))) * (this.motion==='run'?.85:.52);
        else if (foot) x = -Math.max(0,Math.sin(phase+(s>0?0:Math.PI)))*.16;
        if (arm) {
          x = -wave * (forearm?.08:.19) * (s || -1);
          z = Math.sin(phase + (s>0?Math.PI:0))*.035;
        }
        if (pelvis) { y=Math.abs(wave)*.018; z=Math.sin(phase)*.025; }
        if (spine) { x=-Math.abs(wave)*.025; z=-Math.sin(phase)*.018; }
        if (head) z=-Math.sin(phase)*.012;
      } else if (this.motion==='idle') {
        if(spine)x=Math.sin(t*1.8)*.018;
        if(pelvis)y=Math.sin(t*1.8)*.006;
      } else if (this.motion==='turn' || this.motion==='look') {
        if(spine)y=Math.sin(t*1.1)*.18;
        if(head)y=Math.sin(t*1.1+.7)*.28;
        if(pelvis&&this.motion==='turn')y=Math.sin(t*.55)*.08;
      } else if (this.motion==='wave') {
        if(/left|_l/.test(n)&&arm)x=Math.sin(t*4)*.65;
        if(/left|_l/.test(n)&&forearm)z=Math.sin(t*6)*.45;
        if(spine)z=-.04;
      } else if (this.motion==='stretch') {
        if(arm)x=-.8+Math.sin(t*1.2)*.08;
        if(spine)x=-.12;
      } else if (this.motion==='dance') {
        if(leg&&upperLeg)x=wave*.32*(s||1);
        if(arm){x=-wave*.35;z=Math.sin(t*2.6+(s>0?0:Math.PI))*.4;}
        if(pelvis)z=Math.sin(t*2.6)*.12;
        if(spine)x=Math.sin(t*2.1)*.06;
      }
      const deltaRotation=new this.THREE.Quaternion().setFromEuler(new this.THREE.Euler(x,y,z,'XYZ'));
      bone.quaternion.copy(base.quaternion).multiply(deltaRotation);
    }
  }
}

const THREE_RAD_TO_DEG = value => value * 180 / Math.PI;
const THREE_DEG_TO_RAD = value => value * Math.PI / 180;
