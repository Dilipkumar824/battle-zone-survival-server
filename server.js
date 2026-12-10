const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const app = express(), server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" }, maxHttpBufferSize: 1e5 });
const PORT = process.env.PORT || 3000, MAX_PLAYERS = 50, LIMIT = 115;
app.use(express.static("public"));
const players = new Map();
const weapons = {
  rifle: { damage: 25, cooldown: 180, range: 85, ammo: 30, reload: 1800 },
  smg:   { damage: 17, cooldown: 95,  range: 55, ammo: 40, reload: 1500 },
  sniper:{ damage: 70, cooldown: 950, range: 115, ammo: 5, reload: 2500 },
  shotgun:{damage: 12, cooldown: 650, range: 18, ammo: 6, reload: 2200 }
};
let selectedMode = "solo";

function clamp(n, min, max, fallback=0) {
  return Number.isFinite(n) ? Math.max(min, Math.min(max,n)) : fallback;
}
function publicPlayer(p) {
  return { id:p.id, name:p.name, x:p.x, z:p.z, rot:p.rot, health:p.health,
    alive:p.alive, weapon:p.weapon, ammo:p.ammo, mode:p.mode, squad:p.squad };
}
io.on("connection", socket => {
  if(players.size >= MAX_PLAYERS) {
    socket.emit("serverFull", { message:"Arena full. Maximum 50 players." });
    socket.disconnect(true); return;
  }
  const mode = ["solo","duo","squad"].includes(socket.handshake.auth?.mode) ? socket.handshake.auth.mode : selectedMode;
  const spawn = {x:(Math.random()-.5)*50,z:(Math.random()-.5)*50};
  const p = { id:socket.id, name:`Ranger-${socket.id.slice(0,4)}`, x:spawn.x,z:spawn.z,
    rot:0,health:100,alive:true,mode,squad: mode==="solo" ? socket.id : null,
    weapon:"rifle",ammo:weapons.rifle.ammo,lastMove:Date.now(),lastShot:0,reloading:false };
  if(mode!=="solo") {
    const teamSize=mode==="duo"?2:4;
    const peers=[...players.values()].filter(q=>q.mode===mode);
    const squads=new Map();
    peers.forEach(q=>squads.set(q.squad,(squads.get(q.squad)||0)+1));
    const open=[...squads].find(([,count])=>count<teamSize);
    p.squad=open?open[0]:`team-${socket.id}`;
  }
  players.set(socket.id,p);
  socket.emit("welcome",{id:socket.id,mode,players:[...players.values()].map(publicPlayer),capacity:MAX_PLAYERS});
  io.emit("playerJoined",publicPlayer(p));
  socket.on("move",data=>{
    const q=players.get(socket.id); if(!q||!q.alive||!data)return;
    const now=Date.now(), dt=Math.max(.01,Math.min(.25,(now-q.lastMove)/1000));
    const nx=clamp(data.x,-LIMIT,LIMIT,q.x), nz=clamp(data.z,-LIMIT,LIMIT,q.z);
    const dist=Math.hypot(nx-q.x,nz-q.z);
    const maxSpeed=13.8, maxDistance=maxSpeed*dt+1.1;
    if(dist>maxDistance) return; // reject implausible movement
    q.x=nx;q.z=nz;q.rot=clamp(data.rot,-100000,100000,q.rot);q.lastMove=now;
    socket.broadcast.emit("playerMoved",{id:q.id,x:q.x,z:q.z,rot:q.rot});
  });
  socket.on("selectWeapon",name=>{
    const q=players.get(socket.id); if(!q||!weapons[name]||q.reloading)return;
    q.weapon=name;q.ammo=weapons[name].ammo;
    socket.emit("weaponChanged",{weapon:q.weapon,ammo:q.ammo});
  });
  socket.on("reload",()=>{
    const q=players.get(socket.id);if(!q||q.reloading||q.ammo===weapons[q.weapon].ammo)return;
    q.reloading=true;const w=q.weapon;
    setTimeout(()=>{const current=players.get(socket.id);if(!current||!current.alive)return;
      current.ammo=weapons[w].ammo;current.reloading=false;
      socket.emit("reloadComplete",{weapon:w,ammo:current.ammo});
    },weapons[w].reload);
  });
  socket.on("shoot",data=>{
    const shooter=players.get(socket.id);if(!shooter||!shooter.alive||!data||shooter.reloading)return;
    const spec=weapons[shooter.weapon],now=Date.now();
    if(now-shooter.lastShot<spec.cooldown||shooter.ammo<=0)return;
    const target=players.get(String(data.targetId||""));
    if(!target||!target.alive||target.id===shooter.id)return;
    if(shooter.mode!=="solo"&&shooter.squad===target.squad)return;
    const dx=target.x-shooter.x,dz=target.z-shooter.z,dist=Math.hypot(dx,dz);
    if(dist>spec.range)return;
    const aim=Number(data.aimAngle);if(!Number.isFinite(aim))return;
    const targetAngle=Math.atan2(-dx,-dz);
    const diff=Math.atan2(Math.sin(targetAngle-aim),Math.cos(targetAngle-aim));
    if(Math.abs(diff)>.22)return;
    shooter.lastShot=now;shooter.ammo--;
    target.health=Math.max(0,target.health-spec.damage);
    if(target.health===0)target.alive=false;
    socket.emit("ammoUpdate",{ammo:shooter.ammo,weapon:shooter.weapon});
    io.emit("playerHit",{id:target.id,health:target.health,alive:target.alive,by:shooter.id});
  });
  socket.on("disconnect",()=>{players.delete(socket.id);io.emit("playerLeft",socket.id);});
});
setInterval(()=>io.emit("worldState",{players:[...players.values()].map(publicPlayer),capacity:MAX_PLAYERS,time:Date.now()}),100);
app.get("/", (req, res) => {
  res.sendFile(__dirname + "/public/index.html");
});

server.listen(PORT, () => {
  console.log("Battle Zone Survival running on port " + PORT);
});
server.listen(PORT,()=>console.log(`Battle Zone server listening on ${PORT}`));
