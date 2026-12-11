import { items, props, sites, limit, floorAt, inCanal, start } from './district.js';
import { clamp, blocked } from './physics.js';
import { newGame, packMass, capacity } from './simulation.js';
import {weapons,maxReserve} from './combat.js';
import {makeListener} from './listeners.js';
const LEGACY='echofall.lowwater.save.1',SLOT='echofall.lowwater.save.2', BACK=SLOT+'.previous', PREF='echofall.lowwater.preferences';
const finite=(value,fallback,min,max)=>typeof value==='number'&&Number.isFinite(value)?clamp(value,min,max):fallback;
export const defaults={quality:'balanced',sensitivity:1,volume:.65,invert:false,motion:true,layout:'wasd'};
export function getPrefs(storage){
  let v={};try{v=JSON.parse(storage.getItem(PREF))??{};}catch{}
  return {quality:['low','balanced','high'].includes(v.quality)?v.quality:defaults.quality,
    sensitivity:finite(v.sensitivity,1,.3,2.5),volume:finite(v.volume,.65,0,1),invert:v.invert===true,
    motion:v.motion!==false,layout:v.layout==='arrows'?'arrows':'wasd'};
}
export function putPrefs(storage,p){try{storage.setItem(PREF,JSON.stringify(p));return true;}catch{return false;}}
export function encode(s){
  const {version,time,player,pack,collected,signals,seen,xp,crossed,capacitor,ending,memory,attuned,endedWithNames,checkpoint,echo,lamp,listeners,arms,raid,endingAt}=s;
  const safePlayer=s.vault?{...player,x:s.vault.endX,y:s.vault.endY,z:s.vault.endZ}:player;
  return JSON.stringify({game:'echo-fall.lowwater',version,time,endingAt,player:safePlayer,pack,collected,signals,seen,xp,crossed,capacitor,ending,memory,attuned,endedWithNames,checkpoint,echo,lamp,arms,raid,
    listeners:listeners.map(({x,z,yaw,stun,mode,index,alert,target,hit,hp,hunter,windup,age,salvaged})=>({x,z,yaw,stun,mode,index,alert,target,hit,hp,hunter,windup,age,salvaged}))});
}
export function decode(raw){
  if(typeof raw!=='string'||raw.length>100000)return null;
  try{
    const d=JSON.parse(raw);
    if(d?.game!=='echo-fall.lowwater'||![1,2].includes(d.version)||!d.player||!d.pack||
      !Number.isFinite(d.player.x)||!Number.isFinite(d.player.z)||!Array.isArray(d.collected))return null;
    const s=newGame(),p=s.player;
    s.time=finite(d.time,0,0,1e8);s.xp=finite(d.xp,0,0,9999);
    s.seen=[...new Set((Array.isArray(d.seen)?d.seen:[]).filter(id=>sites.some(v=>v.id===id)))];
    s.collected=[...new Set(d.collected.filter(id=>props.some(v=>v.id===id&&['cache','reel','secret'].includes(v.kind))))];
    s.signals=[...new Set((Array.isArray(d.signals)?d.signals:[]).filter(id=>props.some(q=>q.id===id&&['cache','secret'].includes(q.kind))))];
    s.crossed=d.crossed===true;s.checkpoint=s.crossed?'north':'south';s.capacitor=d.capacitor===true;
    s.ending=s.collected.includes('reel')&&['broadcast','archive'].includes(d.ending)?d.ending:null;
    s.endingAt=s.ending?finite(d.endingAt,Math.max(0,s.time-90),0,s.time):0;
    s.memory=d.memory===true;s.attuned=s.collected.includes('reel')&&(d.attuned===true||Boolean(s.ending));
    s.endedWithNames=Boolean(s.ending&&d.endedWithNames&&s.collected.includes('cairn'));s.lamp=d.lamp===true;
    for(const k of Object.keys(items))s.pack[k]=Math.floor(finite(d.pack[k],0,0,32));
    s.pack.reel=Number(s.collected.includes('reel')&&!s.ending);s.pack.note=Number(s.collected.includes('cairn'));
    if(packMass(s)>capacity+.001)return null;
    Object.assign(p,{x:finite(d.player.x,start.x,-limit.x,limit.x),z:finite(d.player.z,start.z,limit.north,limit.south),
      yaw:finite(d.player.yaw,start.yaw,-1e6,1e6),pitch:finite(d.player.pitch,0,-1.38,1.38),y:finite(d.player.y,0,-6,35),
      health:finite(d.player.health,100,1,100),stamina:finite(d.player.stamina,80,0,s.xp>=60?115:100),warmth:finite(d.player.warmth,80,0,100),
      crouched:d.player.crouched===true,grounded:false});
    if(d.echo&&Number.isFinite(d.echo.x)&&Number.isFinite(d.echo.z)){
      s.echo={x:d.echo.x,z:d.echo.z,left:finite(d.echo.left,0,0,s.ending==='archive'?22:s.capacitor?17:10),elapsed:finite(d.echo.elapsed,0,0,100),
        cooldown:finite(d.echo.cooldown,0,0,5.5)};
    }
    if(inCanal(p.z)||blocked(p.x,p.z,p.y,p.crouched?1.1:1.75)){
      Object.assign(p,s.checkpoint==='north'?{x:8,z:-24,yaw:.6}:start,{y:0});
    }else p.y=Math.max(p.y,floorAt(p.x,p.z));
    const a=s.arms,gear=d.arms??{};
    if(Object.hasOwn(weapons,gear.equipped))a.equipped=gear.equipped;
    for(const id of ['rifle','pistol'])a.mag[id]=Math.floor(finite(gear.mag?.[id],a.mag[id],0,weapons[id].capacity));
    a.reserve=Math.floor(finite(gear.reserve,a.reserve,0,maxReserve));a.kills=Math.floor(finite(gear.kills,0,0,1e7));
    a.cooldown=finite(gear.cooldown,0,0,.4);a.reloading=finite(gear.reloading,0,0,weapons[a.equipped].reload??0);
    s.raid.wait=finite(d.raid?.wait,16,0,80);s.raid.round=Math.floor(finite(d.raid?.round,0,0,1e7));
    s.raid.away=finite(d.raid?.away,0,0,8);
    if(Array.isArray(d.listeners))d.listeners.slice(0,3).forEach((v,i)=>{
      if(!v||!Number.isFinite(v.x)||!Number.isFinite(v.z)||blocked(v.x,v.z,0,1.25)||inCanal(v.z))return;
      if(i===2&&v.hunter!==true)return;
      const w=i===2?makeListener(v.x,v.z,v.z< -14?1:0,true):s.listeners[i];
      w.x=v.x;w.z=v.z;w.yaw=finite(v.yaw,0,-20,20);w.stun=finite(v.stun,0,0,9);w.alert=finite(v.alert,0,0,9);
      w.index=Math.floor(finite(v.index,1,0,4));w.hit=finite(v.hit,0,0,2.25);w.hp=finite(v.hp,100,0,100);
      w.age=finite(v.age,0,0,120);w.salvaged=w.hp===0&&v.salvaged===true;w.windup=finite(v.windup,0,0,.72);
      if(['patrol','investigate','chase','quiet','stunned'].includes(v.mode))w.mode=v.mode;
      if(!w.hp)w.mode='down';else if(s.ending==='broadcast')w.mode='quiet';
      if(v.target&&Number.isFinite(v.target.x)&&Number.isFinite(v.target.z))w.target={x:v.target.x,z:v.target.z};
      s.listeners[i]=w;
    });
    return s;
  }catch{return null;}
}
export function loadSlot(storage){try{return decode(storage.getItem(SLOT))??decode(storage.getItem(BACK))??decode(storage.getItem(LEGACY))??decode(storage.getItem(LEGACY+'.previous'));}catch{return null;}}
export function saveSlot(storage,s){
  try{const next=encode(s),old=storage.getItem(SLOT);if(decode(old))storage.setItem(BACK,old);storage.setItem(SLOT,next);return true;}catch{return false;}
}
