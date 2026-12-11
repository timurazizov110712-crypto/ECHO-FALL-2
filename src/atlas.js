import {sites,towers,trees,props,objective} from './district.js';
export function drawAtlas(canvas,s,pin){
  const rect=canvas.getBoundingClientRect(),w=rect.width,h=rect.height;if(!w||!h)return;
  const dpr=Math.min(2,devicePixelRatio||1);canvas.width=w*dpr;canvas.height=h*dpr;
  const c=canvas.getContext('2d');c.scale(dpr,dpr);c.fillStyle='#15271f';c.fillRect(0,0,w,h);
  const scale=Math.min((w-46)/142,(h-24)/130),cx=w/2,cz=h/2;
  const X=x=>cx+x*scale,Y=z=>cz+z*scale;
  const line=(points,color,width=1)=>{c.strokeStyle=color;c.lineWidth=width;c.beginPath();points.forEach(([x,z],i)=>i?c.lineTo(X(x),Y(z)):c.moveTo(X(x),Y(z)));c.stroke();};
  function slab(x,z,sx,sz,col){c.fillStyle=col;c.fillRect(X(x),Y(z),sx*scale,sz*scale);}
  for(let k=0;k<18;k++){
    const points=[];for(let i=0;i<=90;i++){
      const x=-91+i*2.1,z=-69+k*2.7+Math.sin(x*.044+k*.14)*4.7+Math.sin(x*.15+k*.5)*1.4;points.push([x,z]);
    }line(points,'#52674d66',.85);
  }
  for(const t of trees){if(t.z< -62||t.z>62||Math.abs(t.x)>68)continue;c.fillStyle='#38533d';c.beginPath();c.arc(X(t.x),Y(t.z),Math.max(1,scale*.9),0,Math.PI*2);c.fill();}
  slab(-72,-20,144,12,'#254e4f');
  for(const z of [-20,-8])line([[-72,z],[72,z]],'#6a979068',1);
  slab(-8.9,-7.8,17.8,71,'#566151');slab(-65,20,128,8,'#566151');
  for(const [x,z,sx,sz] of [...towers,[-12,12,12,11],[-33,34,12,10],[20,-44,14,14]]){
    slab(x-sx/2,z-sz/2,sx,sz,'#a3a38a');slab(x-sx/2+1,z-sz/2+1,sx-2,sz-2,'#657164');
  }
  c.setLineDash([3,3]);line([[7,-8],[7,-20]],'#e1c388',3);c.setLineDash([]);
  for(let x=-70;x<=70;x+=10)line([[x,-65],[x,65]],'#c4d1b61d',.7);
  for(let z=-60;z<=60;z+=10)line([[-70,z],[70,z]],'#c4d1b61d',.7);
  const obj=objective(s);
  for(const site of sites){
    const seen=s.seen.includes(site.id),target=site.id===obj.site&&!s.ending;
    if(!target&&!seen){c.fillStyle='#86a38c';c.font='12px monospace';c.fillText('?',X(site.x),Y(site.z));continue;}
    c.save();c.translate(X(site.x),Y(site.z));c.rotate(Math.PI/4);c.fillStyle=target?'#f2ae74':'#9cc8ae';c.fillRect(-3,-3,6,6);c.restore();
    c.font='600 12px Barlow, sans-serif';const name=site.name;c.lineWidth=3;c.strokeStyle='#172920';
    const align=site.x< -15?'right':'left';c.textAlign=align;const tx=X(site.x)+(align==='left'?7:-7),ty=Y(site.z)-6;
    c.strokeText(name,tx,ty);c.fillStyle=target?'#ffce96':'#d6e3d0';c.fillText(name,tx,ty);c.textAlign='left';
  }
  for(const id of s.signals){
    if(s.collected.includes(id))continue;const q=props.find(v=>v.id===id);if(!q)continue;
    c.strokeStyle='#b7d8b9';c.lineWidth=1.5;c.beginPath();c.arc(X(q.x),Y(q.z),3.4,0,Math.PI*2);c.stroke();
  }
  if(pin){const x=X(pin.x),y=Y(pin.z);c.strokeStyle='#f6c181';c.beginPath();c.arc(x,y,6,0,Math.PI*2);c.moveTo(x-9,y);c.lineTo(x+9,y);c.moveTo(x,y-9);c.lineTo(x,y+9);c.stroke();}
  const p=s.player;c.save();c.translate(X(p.x),Y(p.z));c.rotate(p.yaw);c.fillStyle='#f4f6dc';c.strokeStyle='#123025';c.lineWidth=2;c.beginPath();c.moveTo(0,-8);c.lineTo(5.5,6);c.lineTo(0,3);c.lineTo(-5.5,6);c.closePath();c.stroke();c.fill();c.restore();
  c.font='10px "IBM Plex Mono", monospace';c.fillStyle='#bfccaf';c.fillText('N ↑',12,19);
  c.fillRect(12,h-13,scale*10,2);c.fillText('10 m',12,h-18);
  return (clientX,clientY)=>({x:Math.max(-66,Math.min(66,(clientX-rect.left-cx)/scale)),z:Math.max(-62,Math.min(63,(clientY-rect.top-cz)/scale))});
}

export function drawItem(canvas,id){
  const c=canvas.getContext('2d');canvas.width=128;canvas.height=96;c.scale(2,2);c.lineWidth=1.6;c.lineCap='round';c.strokeStyle='#e2bb86';c.fillStyle='#678c78';
  const ring=(x,y,r)=>{c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.stroke();};
  const ln=(array,close=false)=>{c.beginPath();array.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));if(close)c.closePath();c.stroke();};
  if(id==='wire'||id==='reel'){
    for(let i=0;i<(id==='wire'?4:2);i++)ring(25+i*2,24-i,13);
    if(id==='reel'){ring(27,23,4);for(let i=0;i<6;i++){const a=i*Math.PI/3;ln([[27+5*Math.cos(a),23+5*Math.sin(a)],[27+12*Math.cos(a),23+12*Math.sin(a)]]);}}
    else ln([[37,23],[46,26],[52,18]]);
  }else if(id==='shard'){ln([[30,4],[44,19],[36,35],[26,42],[21,23],[30,4]],true);ln([[30,4],[32,22],[26,42]]);ln([[21,23],[32,22],[44,19]]);}
  else if(id==='patch'){c.strokeRect(12,10,37,28);ln([[26,16],[33,16],[33,21],[39,21],[39,27],[33,27],[33,32],[26,32],[26,27],[20,27],[20,21],[26,21]],true);}
  else if(id==='cell'||id==='tea'){ln([[23,12],[24,8],[37,8],[38,12],[41,15],[41,37],[21,37],[21,15]],true);c.strokeRect(25,5,11,4);if(id==='cell')ln([[33,16],[27,25],[34,24],[29,33]]);else{ln([[22,21],[40,21]]);ln([[22,31],[40,31]]);}}
  else if(id==='ceramic'){for(let i=0;i<4;i++){c.beginPath();c.ellipse(31,15+i*5,12-i*.7,3,0,0,Math.PI*2);c.stroke();}ln([[28,9],[28,5],[34,5],[34,10]]);}
  else{c.strokeRect(13,10,39,27);ring(23,23,5);ring(41,23,5);ln([[23,28],[41,28]]);}
}
