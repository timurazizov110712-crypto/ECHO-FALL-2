import { crossing, floorAt, inCanal, limit, obstacles, onDeck } from './district.js';

const bins = new Map(), binSize = 6;
function key(x,z){return Math.floor(x/binSize)+','+Math.floor(z/binSize);}
for(const b of obstacles){
  for(let i=Math.floor((b.x-b.w/2)/binSize);i<=Math.floor((b.x+b.w/2)/binSize);i++){
    for(let j=Math.floor((b.z-b.d/2)/binSize);j<=Math.floor((b.z+b.d/2)/binSize);j++){
      const k=i+','+j;if(!bins.has(k))bins.set(k,[]);bins.get(k).push(b);
    }
  }
}
function nearby(x,z,r){
  const result=new Set();
  for(const a of [x-r,x+r])for(const b of [z-r,z+r])for(const obj of bins.get(key(a,b))??[])result.add(obj);
  return result;
}
function overlaps(b,x,z,r){return Math.abs(b.x-x)<b.w/2+r&&Math.abs(b.z-z)<b.d/2+r;}
export const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function echoContains(s,x,z){
  return s.echo.left>0&&Math.hypot(s.echo.x-x,s.echo.z-z)<32;
}
export function deckLive(s){return echoContains(s,crossing.x,(crossing.south+crossing.north)/2);}
export function support(s,x,z,feet,r=.28){
  let h=onDeck(x,z)&&deckLive(s)&&feet>=-.32?.10:floorAt(x,z);
  for(const b of nearby(x,z,r)){
    const top=b.y+b.h/2;
    if(top<=feet+.22&&top>h&&overlaps(b,x,z,r))h=top;
  }
  return h;
}
export function blocked(x,z,y,height,r=.30){
  if(x< -limit.x||x>limit.x||z<limit.north||z>limit.south)return true;
  if(floorAt(x,z)>y+.28)return true;
  for(const b of nearby(x,z,r)){
    if(overlaps(b,x,z,r)&&b.y+b.h/2>y+.22&&b.y-b.h/2<y+height-.02)return true;
  }
  return false;
}
export function headroom(x,z,y,height){
  for(const b of nearby(x,z,.28))if(overlaps(b,x,z,.28)&&b.y-b.h/2>y+.1&&b.y-b.h/2<y+height)return b.y-b.h/2;
  return Infinity;
}
const vaultable=new Set(['barrier','drum','boulder','freight']);
const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
export function vaultPose(v,t){
  const travel=ease((t-.22)/.55);
  const y=t<.24?v.y+(v.crest-v.y)*ease(t/.24):t<.76?v.crest:v.crest+(v.endY-v.crest)*ease((t-.76)/.24);
  return {x:v.x+(v.endX-v.x)*travel,y,z:v.z+(v.endZ-v.z)*travel};
}
export function vaultTarget(s){
  const p=s.player;
  if(!p.grounded||p.crouched||p.stamina<15)return null;
  const dx=Math.sin(p.yaw),dz=-Math.cos(p.yaw);
  let cover;
  for(let t=.18;t<=1.32;t+=.14){
    const x=p.x+dx*t,z=p.z+dz*t;
    if(!blocked(x,z,p.y,1.75))continue;
    cover=[...nearby(x,z,.30)].find(b=>vaultable.has(b.tag)&&overlaps(b,x,z,.30)&&b.y+b.h/2>p.y+.38&&b.y+b.h/2<p.y+1.72);
    break;
  }
  if(!cover)return null;
  let crossed=false;
  for(let t=.18;t<=3.8;t+=.13){
    const endX=p.x+dx*t,endZ=p.z+dz*t;
    if(overlaps(cover,endX,endZ,.48)){crossed=true;continue;}
    if(!crossed)continue;
    const endY=floorAt(endX,endZ);
    if(inCanal(endZ)||Math.abs(endY-p.y)>.38||blocked(endX,endZ,endY,1.75))return null;
    const v={x:p.x,y:p.y,z:p.z,endX,endY,endZ,crest:cover.y+cover.h/2+.09,elapsed:0};
    for(let i=0;i<=28;i++){
      const at=vaultPose(v,i/28);if(blocked(at.x,at.z,at.y,1.75))return null;
    }
    return v;
  }
  return null;
}
export function clearLine(a,b){
  const dx=b.x-a.x, dz=b.z-a.z, dy=b.y-a.y, n=Math.ceil(Math.hypot(dx,dz,dy)/.33);
  for(let i=1;i<n;i++){
    const t=i/n,x=a.x+dx*t,z=a.z+dz*t,y=a.y+dy*t;
    if(y<floorAt(x,z)-.1)return false;
    for(const obj of bins.get(key(x,z))??[])if(overlaps(obj,x,z,0)&&Math.abs(obj.y-y)<obj.h/2)return false;
  }
  return true;
}
// A bounded breadth-first route on a two-metre grid keeps listeners on their bank.
const routeCells = new Map();
function routable(x,z){
  const k=x+','+z;
  if(!routeCells.has(k))routeCells.set(k,!inCanal(z)&&floorAt(x,z)>-.2&&!blocked(x,z,0,1.25,.55));
  return routeCells.get(k);
}
export function route(from,to){
  const sx=Math.round(from.x/2)*2, sz=Math.round(from.z/2)*2;
  const tx=Math.round(to.x/2)*2, tz=Math.round(to.z/2)*2;
  const open=[[sx,sz]],prev=new Map([[sx+','+sz,null]]);
  let nearest=open[0],best=Math.abs(sx-tx)+Math.abs(sz-tz);
  for(let i=0;i<open.length&&i<2000;i++){
    const [x,z]=open[i],d=Math.abs(x-tx)+Math.abs(z-tz);
    if(d<best){best=d;nearest=open[i];}if(d===0)break;
    for(const [dx,dz] of [[2,0],[-2,0],[0,2],[0,-2]]){
      const nx=x+dx,nz=z+dz,k=nx+','+nz;
      if(prev.has(k)||!routable(nx,nz))continue;
      prev.set(k,[x,z]);open.push([nx,nz]);
    }
  }
  const result=[];
  for(let at=nearest;at;at=prev.get(at.join(',')))result.push({x:at[0],z:at[1]});
  result.pop();return result.reverse();
}
