import {patrols,floorAt,inCanal,sheltered} from './district.js';
import {distance,clearLine,route,blocked} from './physics.js';

export function makeListener(x,z,bank,hunter=false){
  return {x,z,y:0,yaw:0,bank,hunter,hp:100,mode:hunter?'chase':'patrol',index:1,alert:hunter?10:0,
    stun:0,hit:0,think:bank*.28,repath:0,path:[],target:null,phase:bank*1.73,windup:0,flinch:0,age:0,salvaged:false};
}
export function createListeners(){return patrols.map((patrol,i)=>makeListener(...patrol[0],i));}
export const newRaid=()=>({wait:16,round:0,away:0});
const bankOf=z=>z< -14?1:0;

export function hear(s,where,radius){
  for(const w of s.listeners){
    if(w.hp<=0||w.stun>0||s.ending==='broadcast'||w.bank!==bankOf(where.z)||distance(w,where)>radius)continue;
    w.mode='investigate';w.target={x:where.x,z:where.z};w.alert=9;w.repath=0;
  }
}
export function relativeBearing(p,to){
  const a=Math.atan2(to.x-p.x,-(to.z-p.z))-p.yaw;
  const delta=Math.atan2(Math.sin(a),Math.cos(a));
  if(Math.abs(delta)<.65)return 'ahead';
  if(Math.abs(delta)>2.52)return 'behind';
  return delta<0?'left':'right';
}
function arrival(s){
  const p=s.player,bank=bankOf(p.z),turn=s.raid.round%2?-1:1;
  for(const offset of [1.64,-1.64,2.45,-2.45,3.02,.98,-.98]){
    const a=p.yaw+offset*turn,r=17+(s.raid.round%3)*2;
    const x=Math.round((p.x+Math.sin(a)*r)/2)*2,z=Math.round((p.z-Math.cos(a)*r)/2)*2;
    if(inCanal(z)||bank!==bankOf(z)||floorAt(x,z)!==0||sheltered(x,z)||blocked(x,z,0,1.6,.6))continue;
    const path=route({x,z},p);
    if(!path.length||distance(path.at(-1),p)>3.2)continue;
    const w=makeListener(x,z,bank,true);w.target={x:p.x,z:p.z};w.path=path;w.repath=.8;
    w.yaw=Math.atan2(p.x-x,-(p.z-z));return w;
  }
  return null;
}
function encounters(s,dt,emit){
  if(s.ending==='broadcast')return;
  const p=s.player,r=s.raid,hunter=s.listeners[2];
  if(hunter?.hp>0){
    if(hunter.bank!==bankOf(p.z)||p.y< -1.4)r.away+=dt;else r.away=0;
    if(r.away>8){s.listeners.pop();r.wait=30;r.away=0;}
    return;
  }
  if(inCanal(p.z)||p.y<-.2||sheltered(p.x,p.z,p.y))return;
  r.wait-=dt;if(r.wait>0)return;
  const next=arrival(s);
  if(!next){r.wait=3;return;}
  s.listeners[2]=next;r.round++;r.away=0;r.wait=42+(r.round*17)%25;
  emit('incoming',{direction:relativeBearing(p,next),x:next.x,z:next.z});
}
function canWalk(a,b){
  const d=distance(a,b),n=Math.ceil(d/.48);
  for(let j=1;j<=n;j++){
    const f=j/n,x=a.x+(b.x-a.x)*f,z=a.z+(b.z-a.z)*f;
    if(inCanal(z)||floorAt(x,z)<-.25||blocked(x,z,0,1.3,.32))return false;
  }
  return true;
}
function move(w,dest,speed,dt){
  if(distance(w,dest)<.12)return;
  if(w.repath<=0){
    w.path=canWalk(w,dest)?[{x:dest.x,z:dest.z}]:route(w,dest);
    w.repath=w.mode==='chase'?.62:1.8;
  }
  while(w.path[0]&&distance(w,w.path[0])<.27)w.path.shift();
  const next=w.path[0];if(!next)return;
  const a=Math.atan2(next.x-w.x,-(next.z-w.z)),amount=Math.min(speed*dt,distance(w,next));
  const nx=w.x+Math.sin(a)*amount,nz=w.z-Math.cos(a)*amount;
  if(!inCanal(nz)&&floorAt(nx,nz)>=-.25&&!blocked(nx,nz,w.y,1.3,.32)){
    w.x=nx;w.z=nz;w.y=floorAt(nx,nz);w.phase+=dt*speed*3;
  }else w.repath=0;
  w.yaw=a;
}
export function stepListeners(s,dt,emit){
  const p=s.player;encounters(s,dt,emit);
  for(const w of s.listeners){
    w.flinch=Math.max(0,w.flinch-dt);
    if(w.hp<=0){w.mode='down';w.age=Math.min(120,w.age+dt);continue;}
    if(s.ending==='broadcast'){w.mode='quiet';w.windup=0;continue;}
    w.hit=Math.max(0,w.hit-dt);w.repath-=dt;w.think-=dt;
    if(w.stun>0){
      w.stun=Math.max(0,w.stun-dt);w.windup=0;w.mode='stunned';
      if(!w.stun){w.mode='investigate';w.alert=3;w.target={x:w.x,z:w.z};}continue;
    }
    if(w.flinch>0)continue;
    const dist=distance(w,p),sameBank=w.bank===bankOf(p.z);
    const inReach=dist<2.05&&Math.abs(p.y-w.y)<1.85&&sameBank&&clearLine({...w,y:w.y+1.2},{...p,y:p.y+.88});
    if(w.windup>0){
      if(!inReach){w.windup=0;w.hit=.35;continue;}
      w.yaw=Math.atan2(p.x-w.x,-(p.z-w.z));w.windup=Math.max(0,w.windup-dt);
      if(!w.windup){p.health=Math.max(0,p.health-15);w.hit=2.25;emit('hit','Machine hit you. Back away or shoot.');}
      continue;
    }
    w.alert=Math.max(0,w.alert-dt);
    if(w.think<=0){
      w.think=.25;
      const sight=p.crouched?5.2:12,forward=Math.sin(w.yaw)*(p.x-w.x)-Math.cos(w.yaw)*(p.z-w.z);
      const ghost=s.clone.ghost;
      const lure=ghost&&distance(w,ghost)<20&&distance(w,p)>3.3&&w.bank===bankOf(ghost.z);
      if(lure){w.mode='investigate';w.target={x:ghost.x,z:ghost.z};w.alert=4;}
      else if(sameBank&&p.y>-.9&&(w.hunter||(dist<sight&&(forward>-.2*dist||dist<3.8||w.mode==='chase')&&
        clearLine({...w,y:w.y+1.25},{...p,y:p.y+.9})))){
        if(w.mode!=='chase'&&!w.hunter)emit('alert','A machine has spotted you.');
        w.mode='chase';w.target={x:p.x,z:p.z};w.alert=6;
      }else if(w.mode==='chase')w.mode='investigate';
    }
    if(w.alert<=0){w.mode='patrol';w.target=null;}
    if(inReach&&w.mode==='chase'){
      w.yaw=Math.atan2(p.x-w.x,-(p.z-w.z));
      if(w.hit===0){w.windup=.72;emit('charge','Move! The machine is about to strike.');}
      continue;
    }
    const patrol=patrols[w.bank],[px,pz]=patrol[w.index];
    const target=w.target??{x:px,z:pz};
    if(distance(w,target)<1&&w.mode==='patrol'){w.index=(w.index+1)%patrol.length;w.repath=0;}
    move(w,target,w.mode==='chase'?(w.hunter?3.35:2.85):w.mode==='investigate'?1.8:1.1,dt);
  }
}
