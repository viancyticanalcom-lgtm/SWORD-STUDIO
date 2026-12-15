export class ThirdPersonController {
  constructor(THREE,camera,orbitControls,rigTools,onStatus=()=>{},getWorldObjects=()=>[],onAnimationEvent=()=>{}){
    this.THREE=THREE;this.camera=camera;this.orbitControls=orbitControls;this.rigTools=rigTools;this.onStatus=onStatus;this.getWorldObjects=getWorldObjects;this.onAnimationEvent=onAnimationEvent;
    this.root=null;this.active=false;this.keys=new Set();this.touch={forward:false,back:false,left:false,right:false,jump:false,run:false,interact:false,talk:false,analogX:0,analogY:0};
    this.runMode=false;this.interactWasPressed=false;this.talkWasPressed=false;this.nearbyTarget=null;this.proximityClock=0;this.animationLockTimer=0;
    this.velocityY=0;this.onGround=true;this.jumpWasPressed=false;this.landingTimer=0;this.height=1.7;this.speed=2.2;this.speedMultiplier=1;this.runMultiplier=1.55;this.cameraFollow=7;this.gravity=16;this.jumpHeight=.6;
    this.onKeyDown=e=>{const key=e.key.toLowerCase();if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright',' ','shift','e','f'].includes(key)&&this.active)e.preventDefault();if(this.active)this.keys.add(key);};
    this.onKeyUp=e=>this.keys.delete(e.key.toLowerCase());
    window.addEventListener('keydown',this.onKeyDown,{passive:false});window.addEventListener('keyup',this.onKeyUp);
  }
  setInput(name,pressed){if(name in this.touch)this.touch[name]=pressed;}
  setAnalogInput(x,y){this.touch.analogX=Math.max(-1,Math.min(1,Number(x)||0));this.touch.analogY=Math.max(-1,Math.min(1,Number(y)||0));}
  toggleRunMode(){this.runMode=!this.runMode;this.onStatus(this.runMode?'Modo correr activado.':'Modo andar activado.');return this.runMode;}
  lockFor(seconds){this.animationLockTimer=Math.max(this.animationLockTimer,Math.min(30,Math.max(0,Number(seconds)||0)));}
  setMotion(name){if(this.rigTools.motion!==name){if(this.rigTools.action){this.rigTools.stop();}this.rigTools.motion=name;this.rigTools.elapsed=0;this.onAnimationEvent(name,{motion:name});}this.rigTools.motionPaused=false;}
  updateNearbyTarget(delta){
    this.proximityClock+=delta;if(this.proximityClock<.2)return;this.proximityClock=0;
    if(!this.root)return;
    let nearest=null,nearestDistance=Infinity;
    for(const object of this.getWorldObjects()||[]){
      if(!object||object.visible===false)continue;
      const identity=[object.name,object.userData?.worldName,object.userData?.animationTarget,object.userData?.worldType].filter(Boolean).join(' ').toLowerCase();
      if(!object.userData?.animationInteractable&&!/(door|npc|character|person|interactable|chest|switch|lever)/.test(identity))continue;
      const point=object.getWorldPosition(new this.THREE.Vector3());
      const distance=point.distanceTo(this.root.position);
      if(distance<Math.max(1.25,this.height*1.35)&&distance<nearestDistance){nearest=object;nearestDistance=distance;}
    }
    if(nearest!==this.nearbyTarget){
      if(this.nearbyTarget)this.onAnimationEvent('player_leave',{target:this.nearbyTarget});
      this.nearbyTarget=nearest;
      if(nearest)this.onAnimationEvent('player_near',{target:nearest,distance:nearestDistance});
    }
  }
  start(root){
    if(!root)throw new Error('Primero crea o importa un personaje 3D.');
    if(this.active)this.stop();
    this.rigTools.stop();this.rigTools.resetPose();
    this.root=root;root.updateMatrixWorld(true);
    const bounds=new this.THREE.Box3().setFromObject(root);
    if(bounds.isEmpty())throw new Error('El personaje no tiene geometría visible.');
    const originalY=root.position.y;
    this.height=Math.max(.7,bounds.max.y-bounds.min.y);
    const localFeet=bounds.min.y-originalY;
    this.startPosition=root.position.clone();this.startRotation=root.rotation.clone();
    this.feetOffset=localFeet;root.position.y=-localFeet;
    this.cameraStart=this.camera.position.clone();this.targetStart=this.orbitControls.target.clone();this.cameraUpStart=this.camera.up.clone();
    this.orbitControls.enabled=false;
    this.velocityY=0;this.onGround=true;this.jumpWasPressed=false;this.landingTimer=0;this.keys.clear();this.nearbyTarget=null;this.animationLockTimer=0;this.justLanded=false;this.interactWasPressed=false;this.talkWasPressed=false;this.justLanded=false;
    this.speed=this.height*1.35;this.gravity=this.height*3.5;this.jumpHeight=Math.max(.22,this.height*.34);
    this.moveVelocity=new this.THREE.Vector3();this.moveAcceleration=12;this.moveDeceleration=16;this.rigTools.speed=1;
    this.active=true;this.setMotion('idle');this.updateCamera(1);
    this.onStatus('Prueba activa. WASD o flechas para moverte, espacio para saltar.');
  }
  stop(){
    if(!this.active)return;
    this.active=false;this.moveVelocity?.set(0,0,0);this.rigTools.speed=1;this.keys.clear();this.touch={forward:false,back:false,left:false,right:false,jump:false,run:false,interact:false,talk:false,analogX:0,analogY:0};this.runMode=false;this.nearbyTarget=null;this.animationLockTimer=0;
    if(this.root&&this.startPosition){this.root.position.copy(this.startPosition);this.root.rotation.copy(this.startRotation);}
    this.camera.position.copy(this.cameraStart);this.camera.up.copy(this.cameraUpStart);this.orbitControls.target.copy(this.targetStart);this.orbitControls.enabled=true;this.orbitControls.update();
    this.rigTools.stop();this.rigTools.resetPose();this.root=null;this.onStatus('Prueba detenida. Cámara y personaje restaurados.');
  }
  getGroundRootY(x,z){
    const THREE=this.THREE,feetOffset=this.feetOffset||0,radius=this.height*.14;
    const feetY=this.root.position.y+feetOffset,stepHeight=this.height*.22;
    let groundY=-feetOffset;
    for(const object of this.getWorldObjects()||[]){
      if(object.userData?.worldCollision!=='walkable'&&object.userData?.worldType!=='platform')continue;
      object.updateMatrixWorld(true);
      const terrain=object.userData?.terrainSurface;
      if(terrain){
        const local=object.worldToLocal(new THREE.Vector3(x,feetY,z));
        const halfW=terrain.width*.5,halfD=terrain.depth*.5;
        if(local.x < -halfW||local.x > halfW||local.z < -halfD||local.z > halfD)continue;
        const gx=(local.x+halfW)/terrain.width*terrain.segments,gz=(local.z+halfD)/terrain.depth*terrain.segments;
        const ix=Math.min(terrain.segments-1,Math.max(0,Math.floor(gx))),iz=Math.min(terrain.segments-1,Math.max(0,Math.floor(gz)));
        const tx=Math.max(0,Math.min(1,gx-ix)),tz=Math.max(0,Math.min(1,gz-iz)),stride=terrain.segments+1;
        const h00=terrain.heights[iz*stride+ix],h10=terrain.heights[iz*stride+ix+1],h01=terrain.heights[(iz+1)*stride+ix],h11=terrain.heights[(iz+1)*stride+ix+1];
        const h=(h00*(1-tx)+h10*tx)*(1-tz)+(h01*(1-tx)+h11*tx)*tz;
        const surface=object.localToWorld(new THREE.Vector3(local.x,h,local.z));
        const candidate=surface.y-feetOffset;
        if(candidate<=feetY+stepHeight)groundY=Math.max(groundY,candidate);
        continue;
      }
      const bounds=new THREE.Box3().setFromObject(object);
      if(bounds.isEmpty()||bounds.max.y>feetY+stepHeight)continue;
      if(x>=bounds.min.x+radius*.35&&x<=bounds.max.x-radius*.35&&z>=bounds.min.z+radius*.35&&z<=bounds.max.z-radius*.35){
        groundY=Math.max(groundY,bounds.max.y-feetOffset);
      }
    }
    return groundY;
  }
  isBlockedAt(x,z,fromX,fromZ){
    const THREE=this.THREE,playerRadius=this.height*.14;
    for(const object of this.getWorldObjects()||[]){
      const type=object.userData?.worldType;
      if(type==='light'||object.userData?.worldCollision==='none')continue;
      object.updateMatrixWorld(true);
      const feetY=this.root.position.y+(this.feetOffset||0),headY=feetY+this.height;
      if(type==='tree'||type==='palm'||type==='pine'||type==='broadleaf'){
        const scale=Math.max(Math.abs(object.scale.x),Math.abs(object.scale.z));
        const trunkHeight=object.userData?.worldTrunkHeight||1.5;
        const trunkRadius=object.userData?.worldTrunkRadius||.27;
        const verticalTop=object.position.y+trunkHeight*Math.abs(object.scale.y);
        if(feetY>=verticalTop||headY<=object.position.y)continue;
        const radius=trunkRadius*scale+playerRadius;
        const dx=x-object.position.x,dz=z-object.position.z;
        if(dx*dx+dz*dz<radius*radius){
          const oldDx=fromX-object.position.x,oldDz=fromZ-object.position.z;
          if(oldDx*oldDx+oldDz*oldDz>=radius*radius) return true;
          if(dx*dx+dz*dz<oldDx*oldDx+oldDz*oldDz) return true;
        }
        continue;
      }
      const bounds=new THREE.Box3().setFromObject(object);
      if(bounds.isEmpty())continue;
      if((object.userData?.worldCollision==='walkable'||type==='platform')&&bounds.max.y-feetY<=this.height*.22)continue;
      if(headY<=bounds.min.y||feetY>=bounds.max.y)continue;
      bounds.min.x-=playerRadius;bounds.max.x+=playerRadius;
      bounds.min.z-=playerRadius;bounds.max.z+=playerRadius;
      const inside=(px,pz)=>px>bounds.min.x&&px<bounds.max.x&&pz>bounds.min.z&&pz<bounds.max.z;
      if(!inside(x,z))continue;
      const clearance=(px,pz)=>Math.min(px-bounds.min.x,bounds.max.x-px,pz-bounds.min.z,bounds.max.z-pz);
      if(!inside(fromX,fromZ)||clearance(x,z)>=clearance(fromX,fromZ)-1e-5)return true;
    }
    return false;
  }
  moveWithCollisions(move,dt,run,strength=1){
    const fromX=this.root.position.x,fromZ=this.root.position.z;
    const distance=this.speed*this.speedMultiplier*(run?this.runMultiplier:1)*dt*Math.max(0,Math.min(1,strength));
    const nextX=fromX+move.x*distance,nextZ=fromZ+move.z*distance;
    if(!this.isBlockedAt(nextX,fromZ,fromX,fromZ))this.root.position.x=nextX;
    if(!this.isBlockedAt(this.root.position.x,nextZ,this.root.position.x,fromZ))this.root.position.z=nextZ;
    const dx=this.root.position.x-fromX,dz=this.root.position.z-fromZ;
    if(dx*dx+dz*dz>1e-7)this.root.rotation.y=Math.atan2(-dx,-dz);
  }
  updateCamera(delta){
    const forward=new this.THREE.Vector3(0,0,-1).applyAxisAngle(new this.THREE.Vector3(0,1,0),this.root.rotation.y);
    const target=this.root.position.clone().add(new this.THREE.Vector3(0,this.height*.66,0));
    const desired=this.root.position.clone().addScaledVector(forward,-this.height*2.75).add(new this.THREE.Vector3(0,this.height*1.25,0));
    const alpha=1-Math.exp(-Math.max(0,delta)*this.cameraFollow);
    this.camera.position.lerp(desired,alpha);this.camera.lookAt(target);
  }
  update(delta){
    if(!this.active||!this.root)return;
    const dt=Math.min(Math.max(delta,0),.05),THREE=this.THREE;
    const forwardKey=this.keys.has('w')||this.keys.has('arrowup')||this.touch.forward;
    const backKey=this.keys.has('s')||this.keys.has('arrowdown')||this.touch.back;
    const leftKey=this.keys.has('a')||this.keys.has('arrowleft')||this.touch.left;
    const rightKey=this.keys.has('d')||this.keys.has('arrowright')||this.touch.right;
    const forward=this.camera.getWorldDirection(new THREE.Vector3());forward.y=0;if(forward.lengthSq()<1e-6)forward.set(0,0,-1);forward.normalize();
    const right=new THREE.Vector3().crossVectors(forward,new THREE.Vector3(0,1,0)).normalize();
    const move=new THREE.Vector3();
    if(forwardKey)move.add(forward);if(backKey)move.sub(forward);if(rightKey)move.add(right);if(leftKey)move.sub(right);
    const ax=this.touch.analogX||0,ay=this.touch.analogY||0;
    if(Math.abs(ax)+Math.abs(ay)>.04)move.addScaledVector(forward,-ay).addScaledVector(right,ax);
    const locked=this.animationLockTimer>0;
    if(this.animationLockTimer>0){this.animationLockTimer=Math.max(0,this.animationLockTimer-dt);if(this.animationLockTimer===0&&this.rigTools.action)this.rigTools.stop();}
    const interactPressed=this.keys.has('e')||this.touch.interact;
    const talkPressed=this.keys.has('f')||this.touch.talk;
    const interactStarted=interactPressed&&!this.interactWasPressed;
    const talkStarted=talkPressed&&!this.talkWasPressed;
    this.interactWasPressed=interactPressed;this.talkWasPressed=talkPressed;
    const inputStrength=Math.min(1,move.length());
    if(!this.moveVelocity)this.moveVelocity=new THREE.Vector3();
    const targetVelocity=locked||inputStrength<=1e-5?new THREE.Vector3():move.clone().normalize().multiplyScalar(inputStrength);
    const smoothing=1-Math.exp(-(inputStrength>.015?this.moveAcceleration:this.moveDeceleration)*dt);
    this.moveVelocity.lerp(targetVelocity,smoothing);
    const movementStrength=Math.min(1,this.moveVelocity.length());
    const moving=!locked&&movementStrength>.025;
    const run=this.keys.has('shift')||this.touch.run||this.runMode;
    // Match the gait cycle to actual joystick travel so a light thumb press
    // does not produce full-speed legs sliding over a slow-moving character.
    if(!locked)this.rigTools.speed=moving?Math.max(.18,movementStrength):1;
    if(moving){const direction=this.moveVelocity.clone().normalize();this.moveWithCollisions(direction,dt,run,movementStrength);}
    const jumpPressed=!locked&&(this.keys.has(' ')||this.touch.jump);
    if(jumpPressed&&!this.jumpWasPressed&&this.onGround&&this.landingTimer<=0){this.velocityY=Math.sqrt(2*this.gravity*this.jumpHeight);this.onGround=false;this.landingTimer=0;this.setMotion('airborne');this.onAnimationEvent('jump_start',{target:this.nearbyTarget});}
    this.jumpWasPressed=jumpPressed;
    const groundY=this.getGroundRootY(this.root.position.x,this.root.position.z);
    if(this.onGround&&groundY<this.root.position.y-.025){this.onGround=false;this.velocityY=0;this.setMotion('airborne');}
    else if(this.onGround&&groundY>this.root.position.y&&groundY-this.root.position.y<=this.height*.22)this.root.position.y=groundY;
    if(!this.onGround){
      this.velocityY-=this.gravity*dt;this.root.position.y+=this.velocityY*dt;
      const landingY=this.getGroundRootY(this.root.position.x,this.root.position.z);
      if(this.velocityY<=0&&this.root.position.y<=landingY){this.root.position.y=landingY;this.velocityY=0;this.onGround=true;this.landingTimer=.22;this.justLanded=true;}
    }
    if(this.landingTimer>0){this.landingTimer=Math.max(0,this.landingTimer-dt);if(!locked)this.setMotion('landing');}
    else if(!this.onGround){if(!locked)this.setMotion('airborne');}
    else if(!locked)this.setMotion(moving?(this.keys.has('shift')||this.touch.run||this.runMode?'run':'walk'):'idle');
    if(this.justLanded){this.justLanded=false;this.onAnimationEvent('land',{target:this.nearbyTarget});}
    if(interactStarted)this.onAnimationEvent('interact',{target:this.nearbyTarget});
    if(talkStarted)this.onAnimationEvent('talk',{target:this.nearbyTarget});
    this.updateNearbyTarget(dt);
    this.root.updateMatrixWorld(true);this.updateCamera(dt);
  }
  destroy(){this.stop();window.removeEventListener('keydown',this.onKeyDown);window.removeEventListener('keyup',this.onKeyUp);}
}
