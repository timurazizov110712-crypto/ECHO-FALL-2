import {obstacles,floorAt} from './district.js';
import {clamp,distance} from './physics.js';
import {hear} from './listeners.js';

export const weapons={
  rifle:{name:'Pulse rifle',slot:'Primary',capacity:12,damage:36,interval:.19,reload:1.55,range:56,automatic:true,
    desc:'Hold fire for a burst. Best for machines coming down a street.'},
  pistol:{name:'Coil pistol',slot:'Sidearm',capacity:6,damage:52,interval:.34,reload:1.05,range:34,automatic:false,
    desc:'Click for each shot. Two hits stop a machine up close.'},
  receiver:{name:'Echo receiver',slot:'Tool',desc:'Click to stun nearby machines. Q shows hidden objects and brings back the bridge.'}
};
export const maxReserve=72;
export const newArms=()=>({equipped:'rifle',mag:{rifle:12,pistol:6},reserve:30,cooldown:0,reloading:0,kills:0});
export function equip(s,id){
  if(!Object.hasOwn(weapons,id))return false;
  if(s.arms.equipped!==id){s.arms.equipped=id;s.arms.reloading=0;}
  return true;
}
export function addAmmo(s,count){const prev=s.arms.reserve;s.arms.reserve=clamp(prev+count,0,maxReserve);return s.arms.reserve-prev;}
export function reload(s,emit=()=>{}){
  const a=s.arms,g=weapons[a.equipped];
  if(!g.capacity||a.reloading>0||a.mag[a.equipped]>=g.capacity)return false;
  if(!a.reserve){emit('hint','Out of spare ammo. Search a wreck or visit the heater.');return false;}
  a.reloading=g.reload;emit('reload');return true;
}
export function stepArms(s,dt,emit){
  const a=s.arms;a.cooldown=Math.max(0,a.cooldown-dt);
  if(!a.reloading)return;
  a.reloading=Math.max(0,a.reloading-dt);
  if(a.reloading===0){
    const id=a.equipped,rounds=Math.min(weapons[id].capacity-a.mag[id],a.reserve);
    a.mag[id]+=rounds;a.reserve-=rounds;emit('loaded');
  }
}

const axes=['x','y','z'];
function intersectBox(origin,dir,center,half,max){
  let near=0,far=max;
  for(let i=0;i<3;i++){
    const axis=axes[i],offset=center[axis]-origin[axis],v=dir[axis];
    if(Math.abs(v)<1e-8){if(Math.abs(offset)>half[i])return Infinity;continue;}
    const a=(offset-half[i])/v,b=(offset+half[i])/v;
    near=Math.max(near,Math.min(a,b));far=Math.min(far,Math.max(a,b));
    if(near>far)return Infinity;
  }
  return near;
}
function obstruction(origin,dir,max){
  let stop=max;
  for(const b of obstacles){
    const d=intersectBox(origin,dir,b,[b.w/2,b.h/2,b.d/2],stop);
    if(d<stop)stop=d;
  }
  for(let t=.20;t<stop;t+=.28){
    const x=origin.x+dir.x*t,z=origin.z+dir.z*t;
    if(origin.y+dir.y*t<=floorAt(x,z))return t;
  }
  return stop;
}
export function fire(s,emit=()=>{}){
  const a=s.arms,id=a.equipped,g=weapons[id],p=s.player;
  if(!g.capacity||a.cooldown>0||a.reloading>0)return false;
  if(a.mag[id]===0){
    a.cooldown=.32;emit('empty');emit('hint',a.reserve?'Empty. Press R to reload.':'Out of ammo. Search a wreck or visit the heater.');return false;
  }
  a.mag[id]--;a.cooldown=g.interval;
  const origin={x:p.x,y:p.y+(p.crouched?.98:1.61),z:p.z};
  const cp=Math.cos(p.pitch),dir={x:Math.sin(p.yaw)*cp,y:Math.sin(p.pitch),z:-Math.cos(p.yaw)*cp};
  let stop=obstruction(origin,dir,g.range),enemy=null;
  for(const w of s.listeners){
    if(w.hp<=0||w.mode==='quiet'||s.ending==='broadcast')continue;
    const h=w.stun>0?.84:1.25;
    const d=intersectBox(origin,dir,{x:w.x,y:w.y+h,z:w.z},[.55,.47,.49],stop);
    if(d<stop){stop=d;enemy=w;}
  }
  const end={x:origin.x+dir.x*stop,y:origin.y+dir.y*stop,z:origin.z+dir.z*stop};
  hear(s,p,26);
  if(enemy){
    enemy.hp=Math.max(0,enemy.hp-g.damage);enemy.flinch=.23;enemy.windup=0;
    if(enemy.hp===0){
      enemy.mode='down';enemy.age=0;enemy.stun=0;enemy.path=[];a.kills++;s.xp+=14;
    }else if(enemy.stun<=0){
      enemy.mode='chase';enemy.target={x:p.x,z:p.z};enemy.alert=9;enemy.repath=0;
    }
  }
  emit('shot',{origin,end,weapon:id,hit:!!enemy,killed:enemy?.hp===0,impact:!!enemy||stop<g.range});
  if(enemy?.hp===0)emit('save');return true;
}
export function wreckInReach(s){
  const p=s.player;
  return s.listeners.find(w=>{
    if(w.hp>0||w.salvaged||distance(w,p)>2.6||Math.abs(w.y-p.y)>1.4)return false;
    const dx=w.x-p.x,dz=w.z-p.z,dist=Math.hypot(dx,dz);
    if(dist>.65&&(Math.sin(p.yaw)*dx-Math.cos(p.yaw)*dz)/dist<.42)return false;
    const origin={x:p.x,y:p.y+1.05,z:p.z},dy=w.y+.4-origin.y,len=Math.hypot(dist,dy);
    return len>.001&&obstruction(origin,{x:dx/len,y:dy/len,z:dz/len},len)>=len-.03;
  });
}
