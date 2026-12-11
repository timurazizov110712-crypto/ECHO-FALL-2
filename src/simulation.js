import { start, props, items, recipes, sites, sheltered } from './district.js';
import { clamp, distance, support, blocked, clearLine, echoContains, headroom, deckLive, vaultTarget, vaultPose } from './physics.js';
import { createListeners, hear, stepListeners, newRaid } from './listeners.js';

import {newArms,stepArms,addAmmo,wreckInReach,maxReserve} from './combat.js';
import {cloneState,tickClone} from './echo-clone.js';
export const capacity=8;
export const packMass=s=>Object.entries(s.pack).reduce((v,[id,n])=>v+items[id].mass*n,0);
export const rank=s=>s.xp>=125?'Signal keeper':s.xp>=60?'Field operator':'Survey recruit';
export const staminaMax=s=>s.xp>=60?115:100;
export function environment(t){
  const hour=(7.5+t/41)%24;
  const daylight=clamp((Math.sin((hour-6)*Math.PI/12)+.24)*1.1,0,1);
  const rain=clamp((Math.sin(t/62-.65)+.04)*1.6,0,1);
  return {hour,daylight,rain,weather:rain>.55?'Rain':rain>.06?'Drizzle':'Valley mist'};
}
export function newGame(){
  return {version:2,time:0,endingAt:0,vault:null,arms:newArms(),raid:newRaid(),player:{...start,y:0,pitch:0,vx:0,vz:0,vy:0,grounded:true,crouched:false,
    running:false,winded:false,health:100,stamina:100,warmth:87},pack:{shard:0,wire:0,ceramic:0,cell:2,patch:1,tea:1,reel:0,note:0},
    collected:[],signals:[],seen:['quarters'],xp:0,crossed:false,capacitor:false,ending:null,memory:false,attuned:false,endedWithNames:false,checkpoint:'south',
    echo:{x:0,z:0,left:0,elapsed:0,cooldown:0},arc:0,clone:cloneState(),lamp:false,listeners:createListeners(),steps:0};
}
function recovered(s,emit,water){
  const p=s.player;
  Object.assign(p,s.checkpoint==='north'?{x:8,z:-24,yaw:.6}:start,{y:0,vy:0,vx:0,vz:0,pitch:0,grounded:true,
    crouched:false,running:false,winded:false,health:water?Math.max(35,p.health-16):75,stamina:80,warmth:65});
  s.echo.left=0;s.clone=cloneState();s.vault=null;
  const old=s.listeners;s.listeners=createListeners().map((w,i)=>old[i]?.hp===0?old[i]:w);
  s.raid.wait=24;s.raid.away=0;s.arms.reloading=0;s.arms.cooldown=0;
  if(!water&&s.arms.mag.rifle+s.arms.mag.pistol+s.arms.reserve===0)addAmmo(s,12);
  emit('recover',water?'Safety line caught · returned to shore':'Emergency beacon · shelter reached');emit('save');
}
export function step(s,input,dt,emit=()=>{}){
  const p=s.player;
  s.time+=dt;stepArms(s,dt,emit);
  s.echo.cooldown=Math.max(0,s.echo.cooldown-dt);s.echo.left=Math.max(0,s.echo.left-dt);s.echo.elapsed+=dt;
  s.arc=Math.max(0,s.arc-dt);
  const wasGrounded=p.grounded;
  if(input.crouch||!blocked(p.x,p.z,p.y,1.75))p.crouched=Boolean(input.crouch);
  const forward=input.forward||0,side=input.side||0,mag=Math.hypot(forward,side);
  if(p.stamina<3)p.winded=true;if(p.stamina>24)p.winded=false;
  p.running=Boolean(input.sprint&&mag>.2&&!p.crouched&&!p.winded);
  const speed=p.crouched?1.75:p.running?6.35:3.65,normal=Math.max(1,mag),damp=1-Math.exp(-dt*(mag?11:15));
  if(!s.vault&&input.jump&&p.running&&forward>.45){
    s.vault=vaultTarget(s);
    if(s.vault){p.stamina-=14;p.vx=p.vy=p.vz=0;emit('vault');}
  }
  if(s.vault){
    const v=s.vault;v.elapsed=Math.min(.69,v.elapsed+dt);
    Object.assign(p,vaultPose(v,v.elapsed/.69));p.grounded=v.elapsed>=.69;
    if(p.grounded)s.vault=null;
  }else{
    const dx=(Math.sin(p.yaw)*forward+Math.cos(p.yaw)*side)/normal;
    const dz=(-Math.cos(p.yaw)*forward+Math.sin(p.yaw)*side)/normal;
    p.vx+=(dx*speed-p.vx)*damp;p.vz+=(dz*speed-p.vz)*damp;
    const height=p.crouched?1.1:1.75;
    if(!blocked(p.x+p.vx*dt,p.z,p.y,height))p.x+=p.vx*dt;else p.vx=0;
    if(!blocked(p.x,p.z+p.vz*dt,p.y,height))p.z+=p.vz*dt;else p.vz=0;
    const floor=support(s,p.x,p.z,p.y);
    if(input.jump&&p.grounded&&!p.crouched&&p.stamina>=12){p.vy=6.05;p.grounded=false;p.stamina-=9;emit('jump');}
    p.vy-=dt*17.5;
    let ny=p.y+p.vy*dt;
    if(p.vy>0){
      const ceiling=headroom(p.x,p.z,p.y,height+Math.max(0,ny-p.y));
      if(ny+height>=ceiling){ny=ceiling-height;p.vy=0;}
    }
    if(ny<=floor&&p.vy<=0){ny=floor;p.grounded=true;p.vy=0;}else p.grounded=false;
    p.y=ny;
  }
  if(!wasGrounded&&p.grounded)emit('land');
  if(p.y< -2.2&&p.z> -20&&p.z< -8){recovered(s,emit,true);return;}
  if(!s.crossed&&p.z<=-20&&s.echo.left>0&&Math.abs(p.x-7)<3.2){
    s.crossed=true;s.checkpoint='north';s.xp+=25;emit('mission','You crossed the bridge. Find the radio underground.');emit('save');
  }
  p.stamina=clamp(p.stamina+dt*(p.running?-8.5:5.8),0,staminaMax(s));
  const inside=sheltered(p.x,p.z,p.y),climate=environment(s.time);
  p.warmth=clamp(p.warmth+dt*(inside?.35:-(.024+.13*climate.rain)),0,100);
  if(p.warmth<1)p.health=Math.max(0,p.health-dt*.28);
  const actual=Math.hypot(p.vx,p.vz);
  if(actual>.4&&p.grounded){
    s.steps+=actual*dt*(p.crouched?.65:1);
    if(s.steps>2){s.steps=0;emit('step',inside?'room':p.z< -20?'earth':'road');if(p.running)hear(s,p,6.3);}
  }
  for(const site of sites)if(!s.seen.includes(site.id)&&distance(p,site)<10){
    s.seen.push(site.id);s.xp+=8;emit('discover',site.name);
  }
  tickClone(s,dt,emit);stepListeners(s,dt,emit);
  if(p.health<=0)recovered(s,emit,false);
}
export function ping(s,emit=()=>{}){
  if(s.echo.cooldown>.01){emit('hint','Receiver winding · '+Math.ceil(s.echo.cooldown)+' s');return false;}
  s.echo={x:s.player.x,z:s.player.z,left:s.ending==='archive'?22:s.capacitor?17:10,elapsed:0,cooldown:5.5};
  for(const obj of props)if(['cache','secret'].includes(obj.kind)&&distance(obj,s.player)<32&&!s.collected.includes(obj.id)&&!s.signals.includes(obj.id))s.signals.push(obj.id);
  hear(s,s.player,32);emit('ping',deckLive(s)?'The bridge is back. Cross now!':'Scanning for supplies and hidden objects.');return true;
}
export function discharge(s,emit=()=>{}){
  if(s.arc>.01)return false;
  if(s.pack.cell<1){emit('hint','Out of stun charges. Press B to craft one.');return false;}
  s.arc=1.25;s.pack.cell--;s.clone.arcs.push(s.time);
  let hit=0;const p=s.player;
  for(const w of s.listeners)if(w.hp>0&&s.ending!=='broadcast'&&distance(w,p)<=8&&clearLine({...p,y:p.y+1.1},{...w,y:w.y+1.05})){
    w.stun=9;w.mode='stunned';w.alert=0;w.path=[];hit++;
  }
  hear(s,p,17);emit('arc',hit?'Machine stunned for 9 seconds.':'No machines in range.');emit('save');return true;
}
export function targetInReach(s){
  const p=s.player,eye=p.y+(p.crouched?.98:1.6);
  let best=null,score=-1;
  for(const obj of props){
    if(s.collected.includes(obj.id)||obj.kind==='secret'&&!echoContains(s,obj.x,obj.z))continue;
    const dx=obj.x-p.x,dz=obj.z-p.z,dy=obj.y-eye,flat=Math.hypot(dx,dz),d=Math.hypot(flat,dy);
    if(d>3.35)continue;
    const aim=(Math.sin(p.yaw)*dx-Math.cos(p.yaw)*dz)*Math.cos(p.pitch)+Math.sin(p.pitch)*dy;
    if(aim/d<.34&&flat>.75)continue;
    if(!clearLine({x:p.x,y:eye,z:p.z},{...obj,y:obj.y+.06}))continue;
    const priority=aim/d-d*.1;
    if(priority>score){best=obj;score=priority;}
  }
  if(best)return best;
  const wreck=wreckInReach(s);
  return wreck?{id:'wreck',kind:'wreck',title:'Take ammo from the wreck'}:null;
}
export function interact(s,emit=()=>{}){
  const obj=targetInReach(s);if(!obj)return null;
  if(obj.kind==='wreck'){
    const wreck=wreckInReach(s);if(!wreck)return null;
    const count=addAmmo(s,8);if(!count){emit('hint','Your ammo pouch is full.');return null;}
    wreck.salvaged=true;emit('loot','Picked up '+count+' rounds.');emit('save');return 'wreck';
  }
  if(obj.kind==='console'){
    if(s.ending){emit('hint',s.ending==='broadcast'?'The ferry beacon is transmitting.':'The archive is holding the last shift.');return null;}
    if(!s.pack.reel){emit('hint','You need the tape from the office desk.');return null;}
    const next=s.attuned?'decision':'tune';emit(next);return next;
  }
  if(obj.kind==='stone'){if(!s.memory){s.memory=true;s.xp+=8;emit('save');}emit('lore');return obj.id;}
  if(obj.kind==='heater'){s.player.warmth=100;addAmmo(s,maxReserve);emit('use','Warmed up. Spare ammo refilled.');emit('save');return obj.id;}
  const loot=obj.loot??{[obj.kind==='secret'?'note':'reel']:1};
  const mass=Object.entries(loot).reduce((a,[k,n])=>a+items[k].mass*n,0);
  if(packMass(s)+mass>capacity+.0001){emit('hint','Pack full · use supplies or discard materials');return null;}
  s.collected.push(obj.id);for(const [k,n] of Object.entries(loot))s.pack[k]+=n;
  const ammo=obj.kind==='cache'?addAmmo(s,9):0;
  s.xp+=obj.kind==='cache'?10:30;
  const message=obj.kind==='reel'?'You have the tape. Go to the broken bridge.':obj.kind==='secret'?'You found the list of 18 names.':
    Object.entries(loot).map(([k,n])=>items[k].name+' ×'+n).concat(ammo?[ammo+' rounds']:[]).join('  /  ');
  emit(obj.kind==='cache'?'loot':'mission',message);emit('save');return obj.id;
}
export function useItem(s,id,emit=()=>{}){
  if(s.pack[id]<1)return false;
  if(id==='patch'&&s.player.health<100)s.player.health=Math.min(100,s.player.health+35);
  else if(id==='tea'&&(s.player.warmth<100||s.player.stamina<staminaMax(s))){
    s.player.warmth=Math.min(100,s.player.warmth+45);s.player.stamina=Math.min(staminaMax(s),s.player.stamina+20);
  }else return false;
  s.pack[id]--;emit('use',items[id].name+' used');emit('save');return true;
}
export function discard(s,id,emit=()=>{}){
  if(!items[id]||items[id].type==='Story'||s.pack[id]<1)return false;
  s.pack[id]--;emit('use',items[id].name+' discarded');emit('save');return true;
}
export function canCraft(s,id){
  const r=recipes[id];return !!r&&!(r.upgrade&&s.capacitor)&&Object.entries(r.cost).every(([k,n])=>s.pack[k]>=n);
}
export function craft(s,id,emit=()=>{}){
  if(!canCraft(s,id))return false;
  const recipe=recipes[id];for(const [k,n] of Object.entries(recipe.cost))s.pack[k]-=n;
  if(recipe.upgrade){s.capacitor=true;s.xp+=15;}else s.pack[recipe.product]++;
  emit('craft',recipe.upgrade?'Scanner upgraded.':'Stun charge ready.');emit('save');return true;
}
export const carrier=88.4;
export function signalStrength(mhz){return clamp(1-Math.abs(mhz-carrier)/2.8,0,1);}
export function attune(s,mhz,emit=()=>{}){
  if(s.attuned||s.ending||!s.pack.reel||targetInReach(s)?.kind!=='console'||!Number.isFinite(mhz)||Math.abs(mhz-carrier)>.101)return false;
  s.attuned=true;s.xp+=12;emit('save');emit('decision');return true;
}
export function finish(s,choice,emit=()=>{}){
  if(s.ending||!s.attuned||!s.pack.reel||targetInReach(s)?.kind!=='console'||!['broadcast','archive'].includes(choice))return false;
  s.ending=choice;s.endingAt=s.time;s.endedWithNames=!!s.pack.note;s.pack.reel=0;s.xp+=55;
  if(choice==='broadcast')for(const w of s.listeners){if(w.hp===0)continue;w.mode='quiet';w.stun=0;w.alert=0;}
  else{s.capacitor=true;}
  emit('ending');emit('save');return true;
}
export function epilogue(s){
  const named=s.endedWithNames;
  if(s.ending==='broadcast')return {title:'A light on the water',text:'You overwrite the reel with a bearing. Across the black water, a ferry answers with two short blasts. The listeners fold their legs. By morning there are fresh bootprints on the quay.'+(named?' Eighteen names ride under the carrier tone. Emil’s is the first to come back.':' No one will hear the last shift again.')};
  return {title:'The last shift, kept',text:'You wind the voices into the relay. The ferry passes in the fog, beyond the reach of your lamp. Each time you sound the receiver, the deck holds a little longer.'+(named?' Mara hears Emil answer his name. For the first time in six years, she switches off her set.':' At the end of the recording, someone still waits for the roll call.')};
}
