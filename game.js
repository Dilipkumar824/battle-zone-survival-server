import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

const chosenMode=localStorage.getItem("bz-mode")||"solo";
const socket = window.io({auth:{mode:chosenMode}});
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9eb7bd);
scene.fog = new THREE.Fog(0x9eb7bd, 75, 230);

const camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, 0.1, 400);
const renderer = new THREE.WebGLRenderer({ antialias: true });
let graphicsQuality = localStorage.getItem("bz-graphics") || "high";
function applyGraphicsQuality(mode) {
  graphicsQuality = mode === "optimized" ? "optimized" : "high";
  localStorage.setItem("bz-graphics", graphicsQuality);
  const high = graphicsQuality === "high";
  renderer.setPixelRatio(Math.min(devicePixelRatio, high ? 2 : 1.25));
  renderer.shadowMap.enabled = high;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = high ? 1.05 : 0.95;
  sun.castShadow = high;
  scene.fog.near = high ? 75 : 95;
  scene.fog.far = high ? 230 : 190;
  renderer.setSize(innerWidth, innerHeight);
  const badge = document.querySelector("#graphicsBadge");
  if (badge) badge.textContent = high ? "GRAPHICS: HIGH" : "GRAPHICS: OPTIMIZED";
}
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
document.querySelector("#game").appendChild(renderer.domElement);
const graphicsBadge = document.createElement("div");
graphicsBadge.id = "graphicsBadge";
graphicsBadge.textContent = graphicsQuality === "high" ? "GRAPHICS: HIGH" : "GRAPHICS: OPTIMIZED";
document.body.appendChild(graphicsBadge);

scene.add(new THREE.HemisphereLight(0xd9edff, 0x43513b, 2.0));
const sun = new THREE.DirectionalLight(0xffe1b5, 3.1);
sun.position.set(-45, 80, 35); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -100; sun.shadow.camera.right = 100;
sun.shadow.camera.top = 100; sun.shadow.camera.bottom = -100;
scene.add(sun);
applyGraphicsQuality(graphicsQuality);

const mat = (color, roughness=0.9) => new THREE.MeshStandardMaterial({ color, roughness });
const groundMat = mat(0x627451);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(500,500), groundMat);
ground.rotation.x = -Math.PI/2; ground.receiveShadow = true; scene.add(ground);

// Terrain patches and paths.
for(let i=0;i<95;i++){
  const x=(Math.random()-.5)*230, z=(Math.random()-.5)*230;
  const patch=new THREE.Mesh(new THREE.CircleGeometry(2+Math.random()*8,12),mat(i%2?0x71835b:0x596e4e));
  patch.rotation.x=-Math.PI/2; patch.position.set(x,.015,z); patch.scale.y=.5; scene.add(patch);
}
const roadMat=mat(0x555951);
for(const [x,z,w,d] of [[0,0,15,230],[-55,25,95,9],[48,-45,100,8]]){
 const road=new THREE.Mesh(new THREE.BoxGeometry(w,.08,d),roadMat);road.position.set(x,.04,z);road.receiveShadow=true;scene.add(road);
}

// Low-rise combat buildings, containers, rocks and trees.
function building(x,z,w,d,h,color=0x8c897a){
 const g=new THREE.Group();
 const body=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(color));body.position.y=h/2;body.castShadow=true;body.receiveShadow=true;g.add(body);
 const roof=new THREE.Mesh(new THREE.BoxGeometry(w+.5,.35,d+.5),mat(0x454b49));roof.position.y=h+.12;roof.castShadow=true;g.add(roof);
 const door=new THREE.Mesh(new THREE.BoxGeometry(1.1,2,.08),mat(0x353c3a));door.position.set(0,1,d/2+.045);g.add(door);
 for(let i=0;i<Math.max(1,Math.floor(w/3));i++){
  const win=new THREE.Mesh(new THREE.BoxGeometry(1.1,1.1,.08),mat(0x526b70,.25));
  win.position.set(-w/2+2+i*3,h*.65,d/2+.05);g.add(win);
 }
 g.position.set(x,0,z);scene.add(g);
}
building(-24,-18,18,14,8,0x918c7c);building(22,-38,22,16,10,0x7c827d);
building(42,24,15,13,7,0x9a927f);building(-48,42,20,17,9,0x777e77);
building(4,53,26,15,8,0x958c7a);building(-76,-25,15,15,7,0x8b8b7c);
for(let i=0;i<18;i++){
 const x=(Math.random()-.5)*190,z=(Math.random()-.5)*190;
 if(Math.abs(x)<58&&Math.abs(z)<60)continue;
 const tree=new THREE.Group();
 const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.25,.4,3,7),mat(0x51402c));trunk.position.y=1.5;trunk.castShadow=true;tree.add(trunk);
 const crown=new THREE.Mesh(new THREE.ConeGeometry(2+Math.random()*1.5,5+Math.random()*3,7),mat(i%2?0x354f39:0x496342));crown.position.y=5; crown.castShadow=true;tree.add(crown);
 tree.position.set(x,0,z);scene.add(tree);
}
for(let i=0;i<24;i++){
 const box=new THREE.Mesh(new THREE.BoxGeometry(2+Math.random()*2,1.5,2),mat(0x7a6040));
 box.position.set((Math.random()-.5)*150,.75,(Math.random()-.5)*150);box.castShadow=true;scene.add(box);
}

// Safe zone ring.
const zoneRing=new THREE.Mesh(new THREE.RingGeometry(0.985,1,128),new THREE.MeshBasicMaterial({color:0x55d9ee,side:THREE.DoubleSide}));
zoneRing.rotation.x=-Math.PI/2;zoneRing.position.y=.12;scene.add(zoneRing);
let zoneRadius=105, zoneStart=Date.now();

function makeSoldier(color=0x344a42){
 const g=new THREE.Group();
 const body=new THREE.Mesh(new THREE.CapsuleGeometry(.48,.85,5,8),mat(color));body.position.y=1.2;body.castShadow=true;g.add(body);
 const vest=new THREE.Mesh(new THREE.BoxGeometry(.78,.72,.48),mat(0x303c36));vest.position.y=1.3;vest.castShadow=true;g.add(vest);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.28,12,10),mat(0xb58d6c));head.position.y=2.05;head.castShadow=true;g.add(head);
 const helmet=new THREE.Mesh(new THREE.SphereGeometry(.31,12,8,0,Math.PI*2,0,Math.PI/2),mat(0x4b5a4a));helmet.position.y=2.17;g.add(helmet);
 const gun=new THREE.Mesh(new THREE.BoxGeometry(.13,.14,1.05),mat(0x202523));gun.position.set(.42,1.48,-.52);g.add(gun);
 return g;
}
const local=makeSoldier(0x40594b);local.position.y=12;scene.add(local);
const canopy=new THREE.Mesh(new THREE.SphereGeometry(3.2,16,8,0,Math.PI*2,0,Math.PI/2),mat(0xc8a65e));
canopy.position.y=16;scene.add(canopy);

const remotes=new Map();
let myId=null, health=100, yaw=0, pitch=-.12, started=false, dead=false;
const keys={};let lastMove=0,lastShot=0;
let currentWeapon="rifle",ammo=30,parachuting=true,parachuteTime=3.5;
const weaponLabels={rifle:"ASSAULT RIFLE",smg:"SMG",sniper:"SNIPER",shotgun:"SHOTGUN"};
const lootCrates=[];
function updateAmmo(){document.querySelector("#weaponName").textContent=weaponLabels[currentWeapon];document.querySelector("#ammoText").textContent=`${ammo} / ${({rifle:30,smg:40,sniper:5,shotgun:6})[currentWeapon]}`;}
function makeLoot(x,z){
 const crate=new THREE.Group();
 const base=new THREE.Mesh(new THREE.BoxGeometry(1.5,1,1.2),mat(0x9a6c36));base.position.y=.5;base.castShadow=true;crate.add(base);
 const lid=new THREE.Mesh(new THREE.BoxGeometry(1.58,.16,1.28),mat(0x3c5145));lid.position.y=1.08;crate.add(lid);
 crate.position.set(x,0,z);scene.add(crate);lootCrates.push({mesh:crate,weapon:["smg","sniper","shotgun","rifle"][Math.floor(Math.random()*4)],taken:false});
}
for(let i=0;i<12;i++)makeLoot((Math.random()-.5)*160,(Math.random()-.5)*160);
function collectLoot(){
 let nearest=null,distance=3.5;
 for(const c of lootCrates){if(c.taken)continue;const d=Math.hypot(c.mesh.position.x-local.position.x,c.mesh.position.z-local.position.z);if(d<distance){distance=d;nearest=c;}}
 if(nearest){nearest.taken=true;nearest.mesh.visible=false;currentWeapon=nearest.weapon;ammo=({rifle:30,smg:40,sniper:5,shotgun:6})[currentWeapon];socket.emit("selectWeapon",currentWeapon);updateAmmo();showToast(`LOOT COLLECTED: ${weaponLabels[currentWeapon]}`);}
 else showToast("NO LOOT NEARBY");
}
function reloadWeapon(){if(ammo<({rifle:30,smg:40,sniper:5,shotgun:6})[currentWeapon]){socket.emit("reload");showToast("RELOADING...");}}

let touchMoveX=0,touchMoveY=0,touchSprint=false;
let lookTouchId=null,lastTouchX=0,lastTouchY=0;
const mobileControls=document.querySelector("#mobileControls");
const joyBase=document.querySelector("#joystickBase");
const joyKnob=document.querySelector("#joystickKnob");
const mobileFire=document.querySelector("#mobileFire");
const mobileSprint=document.querySelector("#mobileSprint");
const isTouchDevice=("ontouchstart" in window)||navigator.maxTouchPoints>0;

function setJoystick(clientX,clientY){
 const r=joyBase.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
 let dx=clientX-cx,dy=clientY-cy;
 const max=42,len=Math.hypot(dx,dy);
 if(len>max){dx=dx/len*max;dy=dy/len*max;}
 touchMoveX=dx/max;touchMoveY=dy/max;
 joyKnob.style.transform=`translate(${dx}px,${dy}px)`;
}
function resetJoystick(){touchMoveX=0;touchMoveY=0;joyKnob.style.transform="translate(0,0)";}
joyBase.addEventListener("pointerdown",e=>{e.preventDefault();joyBase.setPointerCapture(e.pointerId);setJoystick(e.clientX,e.clientY);});
joyBase.addEventListener("pointermove",e=>{if(e.buttons||e.pressure>0){e.preventDefault();setJoystick(e.clientX,e.clientY);}});
joyBase.addEventListener("pointerup",resetJoystick);
joyBase.addEventListener("pointercancel",resetJoystick);
mobileSprint.addEventListener("pointerdown",e=>{e.preventDefault();touchSprint=true;mobileSprint.style.background="#e4a94a";});
["pointerup","pointercancel","pointerleave"].forEach(ev=>mobileSprint.addEventListener(ev,()=>{touchSprint=false;mobileSprint.style.background="#263d35dd";}));
mobileFire.addEventListener("pointerdown",e=>{e.preventDefault();if(started){if(!dead)shoot();}});
document.addEventListener("pointerdown",e=>{
 if(!isTouchDevice||!started||e.target.closest("#joystickBase,#mobileFire,#mobileSprint,#startScreen"))return;
 lookTouchId=e.pointerId;lastTouchX=e.clientX;lastTouchY=e.clientY;
});
document.addEventListener("pointermove",e=>{
 if(lookTouchId!==e.pointerId||!started)return;
 const dx=e.clientX-lastTouchX,dy=e.clientY-lastTouchY;
 yaw-=dx*.006;pitch-=dy*.004;pitch=Math.max(-.7,Math.min(.45,pitch));
 lastTouchX=e.clientX;lastTouchY=e.clientY;
});
function endLook(e){if(lookTouchId===e.pointerId)lookTouchId=null;}
document.addEventListener("pointerup",endLook);
document.addEventListener("pointercancel",endLook);
const clock=new THREE.Clock();
const toast=document.querySelector("#toast");
function showToast(s){toast.textContent=s;toast.style.opacity=1;clearTimeout(showToast.t);showToast.t=setTimeout(()=>toast.style.opacity=0,2200);}

socket.on("connect",()=>{document.querySelector("#connection").textContent="CONNECTED";document.querySelector("#connection").style.color="#72d79a";});
socket.on("disconnect",()=>{document.querySelector("#connection").textContent="RECONNECTING";});
socket.on("welcome",data=>{
 myId=data.id;
 data.players.forEach(p=>{if(p.id!==myId)addRemote(p);});
 document.querySelector("#playerName").textContent=`Ranger-${myId.slice(0,4)}`;
 document.querySelector("#graphicsSelect").value=graphicsQuality;
});
function addRemote(p){
 if(!p||p.id===myId||remotes.has(p.id))return;
 const mesh=makeSoldier(0x665a43);mesh.position.set(p.x,0,p.z);scene.add(mesh);
 remotes.set(p.id,{mesh,health:p.health??100,alive:p.alive!==false,target:new THREE.Vector3(p.x,0,p.z),rot:p.rot||0});
}
socket.on("playerJoined",addRemote);
socket.on("ammoUpdate",d=>{ammo=d.ammo;updateAmmo();});
socket.on("weaponChanged",d=>{currentWeapon=d.weapon;ammo=d.ammo;updateAmmo();});
socket.on("reloadComplete",d=>{currentWeapon=d.weapon;ammo=d.ammo;updateAmmo();showToast("RELOAD COMPLETE");});
socket.on("serverFull",d=>showToast(d.message||"ARENA FULL"));
socket.on("playerLeft",id=>{const p=remotes.get(id);if(p){scene.remove(p.mesh);remotes.delete(id);}});
socket.on("playerMoved",p=>{const r=remotes.get(p.id);if(r){r.target.set(p.x,0,p.z);r.rot=p.rot;}});
socket.on("worldState",s=>{
 s.players.forEach(p=>{if(p.id!==myId&&!remotes.has(p.id))addRemote(p);});
 document.querySelector("#playerCount").textContent=s.players.filter(p=>p.alive).length;
});
socket.on("playerHit",data=>{
 if(data.id===myId){health=data.health;updateHealth();if(!data.alive){dead=true;showToast("ELIMINATED — refresh to rejoin");}}
 const r=remotes.get(data.id);if(r){r.health=data.health;r.alive=data.alive;if(!r.alive){r.mesh.visible=false;showToast("RIVAL ELIMINATED");}}
});

function updateHealth(){
 document.querySelector("#healthFill").style.width=health+"%";
 document.querySelector("#healthText").textContent=`${health} / 100`;
 document.querySelector("#healthFill").style.background=health<35?"#e66d58":"#72d79a";
}
function pointerLock(){renderer.domElement.requestPointerLock?.();}
document.querySelector("#enterBtn").addEventListener("click",()=>{
 started=true;
 const mode=document.querySelector("#modeSelect").value;
 localStorage.setItem("bz-mode",mode);
 socket.auth={mode};
 if(socket.connected)socket.disconnect();
 socket.connect();
 document.querySelector("#startScreen").style.display="none";
 const chosen=document.querySelector("#weaponSelect").value;currentWeapon=chosen;
 socket.emit("selectWeapon",chosen);updateAmmo();
 const graphicsChoice=document.querySelector("#graphicsSelect").value;
 applyGraphicsQuality(graphicsChoice);
 pointerLock();showToast("PARACHUTE DROP — prepare to land!");
});
document.addEventListener("pointerlockchange",()=>{
 if(document.pointerLockElement===renderer.domElement)showToast("You're in. Good hunting.");
 else if(started&&!dead)showToast("Mouse released — click the game to aim again.");
});
renderer.domElement.addEventListener("click",()=>{if(started&&document.pointerLockElement!==renderer.domElement)pointerLock();});
document.addEventListener("mousemove",e=>{
 if(document.pointerLockElement!==renderer.domElement)return;
 yaw-=e.movementX*.0022;pitch-=e.movementY*.0018;pitch=Math.max(-.7,Math.min(.45,pitch));
});
document.addEventListener("keydown",e=>{keys[e.code]=true;if(e.code==="KeyE"&&started)collectLoot();if(e.code==="KeyR"&&started)reloadWeapon();if(["Space","ArrowUp","ArrowDown"].includes(e.code))e.preventDefault();});
document.addEventListener("keyup",e=>keys[e.code]=false);
document.addEventListener("mousedown",e=>{if(e.button===0&&started&&document.pointerLockElement===renderer.domElement)shoot();});

const raycaster=new THREE.Raycaster();
function shoot(){
 const now=performance.now();if(now-lastShot<260||dead)return;
 if(ammo<=0){showToast("EMPTY — PRESS R TO RELOAD");return;}
 lastShot=now;ammo--;updateAmmo();
 const origin=camera.position.clone();
 const dir=new THREE.Vector3();camera.getWorldDirection(dir);
 raycaster.set(origin,dir);raycaster.far=75;
 const targets=[...remotes.entries()].filter(([id,p])=>p.alive).map(([id,p])=>({id,mesh:p.mesh}));
 let best=null,bestDist=Infinity;
 for(const t of targets){
  const box=new THREE.Box3().setFromObject(t.mesh);
  const hit=raycaster.ray.intersectBox(box,new THREE.Vector3());
  if(hit){const d=origin.distanceTo(hit);if(d<bestDist){bestDist=d;best=t;}}
 }
 if(best)socket.emit("shoot",{targetId:best.id,aimAngle:yaw});
 // Muzzle flash effect.
 const flash=new THREE.PointLight(0xffc36a,3,5);flash.position.copy(local.position).add(new THREE.Vector3(0,1.5,0));scene.add(flash);setTimeout(()=>scene.remove(flash),55);
}

function animate(){
 requestAnimationFrame(animate);
 const dt=Math.min(clock.getDelta(),.05);
 if(started&&!dead){
  if(parachuting){parachuteTime-=dt;local.position.y=Math.max(0,local.position.y-3.4*dt);canopy.position.set(local.position.x,local.position.y+4,local.position.z);canopy.visible=parachuteTime>0;if(parachuteTime<=0){parachuting=false;local.position.y=0;canopy.visible=false;showToast("LANDED — FIND LOOT");}}
  const forward=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));
  const right=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));
  const move=new THREE.Vector3();
  if(keys.KeyW||keys.ArrowUp)move.add(forward);
  if(keys.KeyS||keys.ArrowDown)move.sub(forward);
  if(keys.KeyD||keys.ArrowRight)move.add(right);
  if(keys.KeyA||keys.ArrowLeft)move.sub(right);
  // Virtual joystick: up on the stick moves forward.
  if(Math.abs(touchMoveY)>.08)move.addScaledVector(forward,-touchMoveY);
  if(Math.abs(touchMoveX)>.08)move.addScaledVector(right,touchMoveX);
  if(move.lengthSq()>0){
   move.normalize().multiplyScalar((keys.ShiftLeft||touchSprint?12:7)*dt);
   local.position.add(move);
   local.position.x=THREE.MathUtils.clamp(local.position.x,-112,112);
   local.position.z=THREE.MathUtils.clamp(local.position.z,-112,112);
  }
  local.rotation.y=yaw;
  const desired=new THREE.Vector3(local.position.x,3.25,local.position.z).add(new THREE.Vector3(Math.sin(yaw)*7,0,Math.cos(yaw)*7));
  camera.position.lerp(desired,.18);
  camera.lookAt(local.position.x,1.55+pitch*4,local.position.z);
  if(performance.now()-lastMove>50){
   socket.emit("move",{x:local.position.x,z:local.position.z,rot:yaw});lastMove=performance.now();
  }
  // Shrinking safe zone, with damage outside.
  const elapsed=(Date.now()-zoneStart)/1000;
  zoneRadius=Math.max(24,105-Math.max(0,elapsed-35)*.23);
  zoneRing.scale.set(zoneRadius,zoneRadius,zoneRadius);
  document.querySelector("#zoneText").textContent=zoneRadius<=24?"FINAL ZONE":`${Math.round(zoneRadius)}m`;
  const outside=Math.hypot(local.position.x,local.position.z)>zoneRadius;
  if(outside){health=Math.max(0,health-5*dt);updateHealth();if(health<=0){dead=true;showToast("THE ZONE GOT YOU — refresh to rejoin");}}
 }
 for(const p of remotes.values()){
  p.mesh.position.lerp(p.target,.22);p.mesh.rotation.y=p.rot;p.mesh.visible=p.alive;
 }
 renderer.render(scene,camera);
}
animate();

addEventListener("resize",()=>{
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);
});


let deferredInstallPrompt=null;
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferredInstallPrompt=e;});
