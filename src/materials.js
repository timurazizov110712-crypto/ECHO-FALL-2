import * as THREE from 'three';
import concrete from '../assets/concrete.webp';
import concreteN from '../assets/concrete-normal.webp';
import asphalt from '../assets/asphalt.webp';
import asphaltN from '../assets/asphalt-normal.webp';
import earth from '../assets/earth.webp';
import earthN from '../assets/earth-normal.webp';
import rust from '../assets/metal.webp';
import rustN from '../assets/metal-normal.webp';
import rock from '../assets/rock.webp';
import rockN from '../assets/rock-normal.webp';
import genPhoto from '../assets/genset.webp';
import genNormal from '../assets/genset-n.webp';
import barrierPhoto from '../assets/barrier.webp';
import barrierNormal from '../assets/barrier-n.webp';
import stonePhoto from '../assets/boulder.webp';
import stoneNormal from '../assets/boulder-n.webp';
import drumPhoto from '../assets/drum.webp';
import drumNormal from '../assets/drum-n.webp';
import boughPhoto from '../assets/bough.webp';
import pines from '../assets/pines.webp';
import sky from '../assets/sky.webp';
import {rng} from './district.js';

export function paint(w,h,draw){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  draw(c.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;
}
function labelTexture(top,bottom,bg,fg){
  return paint(768,240,(c,w,h)=>{
    const r=rng(top.length*191+bottom.length);
    c.fillStyle=bg;c.fillRect(0,0,w,h);
    c.strokeStyle=fg;c.globalAlpha=.6;c.lineWidth=3;c.strokeRect(10,10,w-20,h-20);c.globalAlpha=1;
    c.fillStyle=fg;c.font='600 36px Barlow, sans-serif';c.fillText(top.toUpperCase(),34,66);
    c.font='700 105px "Barlow Condensed", sans-serif';c.fillText(bottom.toUpperCase(),30,176,w-62);
    c.fillRect(34,199,110,5);
    for(let i=0;i<1400;i++){c.fillStyle=r()<.5?'rgba(14,21,20,.22)':'rgba(210,210,179,.3)';c.fillRect(r()*w,r()*h,r()*4+1,r()*2+1);}
    for(const x of [23,w-23])for(const y of [23,h-23]){c.fillStyle='#28302c';c.beginPath();c.arc(x,y,4,0,Math.PI*2);c.fill();}
  });
}
function grassTexture(){
  return paint(128,128,c=>{
    const r=rng(529);
    for(let i=0;i<75;i++){const x=63+(r()-.5)*42,tip=x+(r()-.5)*86,y=14+r()*75;
      c.fillStyle=['#706c44','#8e8253','#5b6748','#939366','#687446'][i%5];
      c.beginPath();c.moveTo(x-2,128);c.quadraticCurveTo(x,75,tip,y);c.quadraticCurveTo(x+3,86,x+3,128);c.fill();
    }
  });
}
export function makeMaterials(renderer){
  const manager=new THREE.LoadingManager(),loader=new THREE.TextureLoader(manager),anis=Math.min(4,renderer.capabilities.getMaxAnisotropy());
  const loading=new Promise((resolve,reject)=>{manager.onLoad=resolve;manager.onError=()=>reject(new Error('A bundled scene texture could not be decoded.'));});
  const load=(url,color,repeat=true)=>{
    const t=loader.load(url);if(color)t.colorSpace=THREE.SRGBColorSpace;
    if(repeat)t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=anis;return t;
  };
  const surface=(a,n,tint,scale)=>{const m=new THREE.MeshStandardMaterial({map:load(a,true),normalMap:load(n,false),color:tint,
    normalScale:new THREE.Vector2(.52,.52),roughness:.86,vertexColors:true});m.userData.scale=scale;return m;};
  const flat=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.78,vertexColors:true,...extra});
  const m={
    concrete:surface(concrete,concreteN,0xc2c4b5,3.3),asphalt:surface(asphalt,asphaltN,0xb1b5ac,3.2),
    earth:surface(earth,earthN,0xb2aa88,3.5),metal:surface(rust,rustN,0xb8aea1,2.1),
    rock:surface(rock,rockN,0xacaea1,3.1),
    steel:flat(0x536764,{metalness:.36,roughness:.61}),dark:flat(0x2c3738,{metalness:.22}),
    fleet:flat(0x55726a,{roughness:.78}),orange:flat(0xcf7335),paint:flat(0xcfc9aa),bark:flat(0x50483b),moss:flat(0x57633b),
    amber:flat(0xfdb55c,{emissive:0xff9b40,emissiveIntensity:.65}),
    cyan:flat(0x9bd6c5,{emissive:0x57c6b3,emissiveIntensity:.52})
  };
  m.asphalt.roughness=.83;
  function decal(tex,alpha=false){
    const material=new THREE.MeshStandardMaterial({map:tex,side:THREE.DoubleSide,
      roughness:.85,vertexColors:true,alphaTest:alpha?.37:0});material.userData.rawUV=true;return material;
  }
  m.tree=decal(load(pines,true,false),true);m.tree.color.setHex(0xc7d1b7);m.tree.metalness=0;m.tree.normalScale.set(0,0);
  m.grass=decal(grassTexture(),true);m.bough=decal(load(boughPhoto,true,false),true);
  m.wet=flat(0x4d5651,{roughness:.24,metalness:.45});
  for(const [id,color,norm] of [['genset',genPhoto,genNormal],['barrier',barrierPhoto,barrierNormal],['boulder',stonePhoto,stoneNormal],['drum',drumPhoto,drumNormal]]){
    m[id]=surface(color,norm,0xffffff,0);m[id].normalScale.set(.76,.76);
  }
  m.stains=decal(paint(512,256,(c,w,h)=>{
    const r=rng(601);
    for(let i=0;i<2100;i++){
      const x=r()*w,y=h-Math.pow(r(),2)*h*.64;
      c.fillStyle=i%3?'rgba(52,66,45,.52)':'rgba(92,96,63,.51)';
      c.fillRect(x,y,1+r()*11,1+r()*10);
    }
    for(let i=0;i<80;i++){const x=r()*w,d=r()*h*.83;const g=c.createLinearGradient(0,0,0,d+1);
      g.addColorStop(0,'rgba(47,49,37,.53)');g.addColorStop(1,'rgba(60,67,43,0)');c.fillStyle=g;c.fillRect(x,0,1+r()*5,d);}
  }));m.stains.transparent=true;m.stains.depthWrite=false;m.stains.polygonOffset=true;m.stains.polygonOffsetFactor=-1;
  m.damNumber=decal(paint(256,192,(c,w,h)=>{c.fillStyle='rgba(222,210,167,.83)';c.font='700 167px "Barlow Condensed",sans-serif';c.fillText('06',20,152);const r=rng(9);for(let i=0;i<650;i++)c.clearRect(r()*w,r()*h,1+r()*4,1+r()*8);}));m.damNumber.alphaTest=.38;
  m.evac=decal(labelTexture('Haven authority','Evacuate','#c9c5a5','#543b32'));
  m.window=decal(paint(160,192,(c,w,h)=>{
    const r=rng(17);
    c.fillStyle='#494e44';c.fillRect(0,0,w,h);c.fillStyle='#272f2e';c.fillRect(5,6,w-10,h-12);
    let g=c.createLinearGradient(0,0,28,h);g.addColorStop(0,'#74908e');g.addColorStop(.42,'#536966');g.addColorStop(1,'#243331');c.fillStyle=g;c.fillRect(11,13,w-22,h-26);
    for(let i=0;i<600;i++){c.fillStyle=r()<.5?'rgba(182,180,157,.09)':'rgba(13,15,12,.07)';c.fillRect(r()*w,r()*h,1+r()*3,2+r()*26);}
    c.fillStyle='#535852';c.fillRect(77,0,6,h);c.fillRect(0,81,w,6);c.fillStyle='#a7a595';c.fillRect(6,h-12,w-12,4);
    c.strokeStyle='#b5c1b3';c.globalAlpha=.4;c.beginPath();c.moveTo(16,19);c.lineTo(23,49);c.lineTo(18,57);c.lineTo(35,83);c.stroke();
  }));
  m.vent=decal(paint(128,128,(c,w,h)=>{c.fillStyle='#535b55';c.fillRect(0,0,w,h);for(let y=8;y<122;y+=10){c.fillStyle='#253330';c.fillRect(5,y,118,6);c.fillStyle='#7c8071';c.fillRect(5,y,118,2);}}));
  m.hazard=decal(paint(256,64,(c,w,h)=>{const r=rng(11);c.fillStyle='#d0a050';c.fillRect(0,0,w,h);c.fillStyle='#333e3b';
    for(let x=-48;x<w+64;x+=56){c.beginPath();c.moveTo(x,0);c.lineTo(x+26,0);c.lineTo(x-16,h);c.lineTo(x-42,h);c.fill();}
    for(let i=0;i<1500;i++){c.fillStyle='rgba(123,119,102,.36)';c.fillRect(r()*w,r()*h,r()*3+1,r()*2+1);}
  }));
  for(const [id,a,b,bg,fg] of [
    ['fleetSign','Lowwater waterworks','Line crew','#54675d','#e6d6ae'],
    ['officeSign','Lowwater survey authority','Field office','#244842','#e5dcc0'],
    ['bridgeSign','Intermittent structure','Spillway 06','#a95832','#f8dcab'],
    ['relaySign','Gate control  /  access','Lower relay','#254a45','#d2dfc9'],
    ['rowSign','Lowwater housing','Workers’ row','#465550','#d9d8b9'],
    ['damSign','Lowwater waterworks','Intake 06','#353e3a','#dfd5b4'],
    ['floorSign','Caution  /  receiver required','Sound echo','#bb7844','#252e29']
  ])m[id]=decal(labelTexture(a,b,bg,fg));
  m.skyMap=load(sky,true,false);m.skyMap.mapping=THREE.EquirectangularReflectionMapping;
  return {m,loading};
}
