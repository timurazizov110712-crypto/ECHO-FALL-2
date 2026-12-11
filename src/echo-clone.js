import {hear} from './listeners.js';
import {distance,clearLine} from './physics.js';

// The original sampled four seconds of motion and fire. Here a recording can also draw pursuit.
export function cloneState(){return {history:[],arcs:[],sample:0,cooldown:0,ghost:null};}
export function replay(s,emit=()=>{}){
  const c=s.clone;
  if(c.cooldown>0){emit('hint','Echo Clone winding · '+Math.ceil(c.cooldown)+' s');return false;}
  if(c.history.length<3||s.player.stamina<18){emit('hint','Echo Clone needs a recording and 18 stamina');return false;}
  const frames=c.history.map(a=>({...a})),origin=frames[0].t;
  c.ghost={...frames[0],frames,arcs:c.arcs.filter(t=>t>=origin),origin,elapsed:0,index:0,nextArc:0};
  c.cooldown=12;s.player.stamina-=18;hear(s,c.ghost,23);
  emit('clone','Echo Clone · replaying your last four seconds');return true;
}
export function tickClone(s,dt,emit){
  const c=s.clone,p=s.player;c.cooldown=Math.max(0,c.cooldown-dt);c.sample+=dt;
  if(c.sample>=.075){
    c.sample=0;c.history.push({t:s.time,x:p.x,y:p.y,z:p.z,yaw:p.yaw});
    while(c.history[0]?.t<s.time-4)c.history.shift();
    while(c.arcs[0]<s.time-4)c.arcs.shift();
  }
  const g=c.ghost;if(!g)return;
  g.elapsed+=dt;const t=g.origin+g.elapsed;
  while(g.index<g.frames.length-2&&g.frames[g.index+1].t<t)g.index++;
  const a=g.frames[g.index],b=g.frames[g.index+1],f=Math.min(1,(t-a.t)/Math.max(.001,b.t-a.t));
  for(const k of ['x','y','z','yaw'])g[k]=a[k]+(b[k]-a[k])*f;
  if(g.nextArc<g.arcs.length&&g.arcs[g.nextArc]<=t){
    g.nextArc++;for(const w of s.listeners)if(w.hp>0&&s.ending!=='broadcast'&&distance(w,g)<6&&clearLine({...g,y:g.y+1.2},{...w,y:w.y+1.1})){w.stun=4;w.mode='stunned';}
    emit('ghostArc','Recorded arc returned');
  }
  if(t>g.frames.at(-1).t+.18){c.ghost=null;return;}
  if(c.sample===0)for(const w of s.listeners)if(w.hp>0&&w.stun<=0&&w.mode==='investigate'&&distance(w,g)<22){
    w.target={x:g.x,z:g.z};w.alert=5;
  }
}
