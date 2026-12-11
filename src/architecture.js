import {blocks,towers,rng} from './district.js';
export function architecture(b){
  const r=rng(551);
  for(const o of blocks)b.box(o.mat,o.x,o.y,o.z,o.w,o.h,o.d,null,o.tag==='tenement'?.86+r()*.17:1);
  function pole(x,z,h){
    b.beam('metal',[x,0,z],[x,h,z],.14,.085);
    b.beam('dark',[x,h,z],[x+1.25,h+.4,z],.07,.06);
    b.box('dark',x+1.3,h+.26,z,.68,.18,.4);b.box('amber',x+1.3,h+.155,z,.53,.035,.29);
  }
  function cable(a,bp,sag){
    let prev=a;
    for(let i=1;i<=9;i++){
      const f=i/9,next=[a[0]+(bp[0]-a[0])*f,a[1]+(bp[1]-a[1])*f-4*sag*f*(1-f),a[2]+(bp[2]-a[2])*f];
      b.beam('dark',prev,next,.022,.022,4);prev=next;
    }
  }
  function rail(x1,z1,x2,z2,y){
    const len=Math.hypot(x2-x1,z2-z1),n=Math.ceil(len/2.5);
    for(let j=0;j<=n;j++){const f=j/n,x=x1+(x2-x1)*f,z=z1+(z2-z1)*f;b.beam('metal',[x,y,z],[x,y+1.03,z],.055,.055);}
    for(const h of [.55,1.02])b.beam('metal',[x1,y+h,z1],[x2,y+h,z2],.046,.046);
  }
  function roomFace(x,z,w,h,door,sign){
    b.face(sign,x,h-.56,z+.275,Math.min(w-1,6),1.31);
    b.box('metal',door,h-1.18,z+.75,3.45,.14,1.37,[.07,0,0]);
    b.box('amber',door,2.42,z+.33,.75,.10,.09);
    for(const i of [-1,1])b.box('orange',door+i*1.39,1.14,z+.29,.14,2.28,.08);
    b.box('metal',x-w/2+.42,h/2,z+.32,.13,h+.3,.17);
    b.face('window',x-w/2+2.1,1.7,z+.26,2.65,1.54);
  }
  roomFace(-12,17.5,12,4.1,-9,'officeSign');roomFace(-33,39,12,5.1,-32,'rowSign');
  // Side windows, exterior ducts, old roof vents and parapets.
  for(const [x,z,w,d,h] of [[-12,12,12,11,4.1],[-33,34,12,10,5.1],...towers]){
    const top=h+.34;
    b.box('concrete',x,top,z-d/2,w+.8,.42,.32);
    b.box('concrete',x+w/2,top,z,.36,.41,d+.8);
    b.box('metal',x+w*.22,top+.58,z-.8,w*.31,1.1,1.8);
    b.face('vent',x+w*.22,top+.56,z+.11,w*.28,.81);
    b.beam('metal',[x-w*.35,top,z-d*.2],[x-w*.35,top+1.8,z-d*.2],.27,.21);
    for(let y=2;y<h-.2;y+=3.10){
      for(let zz=z-d/2+1.6;zz<z+d/2-.4;zz+=2.95){
        for(const side of [-1,1])b.face('window',x+side*(w/2+.24),y,zz,1.48,1.67,side*Math.PI/2,.65+r()*.40);
      }
    }
    if(h>6){
      for(let y=2;y<h-.1;y+=3.10){
        for(let xx=x-w/2+1.4;xx<x+w/2-.4;xx+=2.7){
          b.face('window',xx,y,z+d/2+.02,1.55,1.6,0,.6+r()*.4);
          if(r()<.14)b.box('bark',xx,y-.12,z+d/2+.08,1.72,.27,.09,[0,0,.17+r()*.3]);
        }
        b.box('concrete',x,y-1.3,z,w+.19,.20,d+.19);
      }
      b.beam('metal',[x+w/2-.30,0,z+d/2+.23],[x+w/2-.30,h+.20,z+d/2+.23],.14,.14);
      b.box('steel',x,.99,z+d/2+.04,1.24,1.98,.09);
    }
  }
  // The municipal intake and its stacked gate machinery terminate the canal.
  b.box('concrete',58,5.4,-14,13,17.4,23);
  b.box('concrete',54.7,15.5,-19,11.8,5.8,12.3);
  b.box('metal',54.7,18.47,-19,12.3,.36,12.9);
  b.face('damSign',54.7,15.65,-12.83,8.4,2.7);
  for(const yy of [4.6,9.3,13.5]){
    b.box('concrete',55,yy,-14,15.3,.7,24);
    rail(47.6,-25,47.6,-3,yy+.36);
  }
  for(let z=-22;z<=-6;z+=3.7){
    b.box('dark',51.31,1.5,z,.36,9,2.5);
    for(let y=-1.4;y<5.7;y+=.56)b.box('metal',51.07,y,z,.30,.26,2.32);
    b.face('window',48.76,15.7,z-1,1.76,1.55,-Math.PI/2);
  }
  for(const xx of [49,56])b.beam('metal',[xx,-2,-2.15],[xx,12,-2.15],.36,.36,10);
  for(let y=1;y<12;y+=2.5)for(const xx of [49,56])b.box('steel',xx,y,-2.15,.91,.13,.91);
  function mast(x,y,z,h){
    for(const [ox,oz] of [[-.7,-.55],[.7,-.55],[0,.62]])b.beam('metal',[x+ox,y,z+oz],[x+ox*.22,y+h,z+oz*.22],.09,.055);
    for(let k=0;k<9;k++){
      const t=k/9,u=(k+1)/9,w=.7*(1-.78*t),n=.7*(1-.78*u);
      b.beam('dark',[x-w,y+h*t,z-.4],[x+n,y+h*u,z-.4],.038,.035);
      b.beam('dark',[x+w,y+h*t,z-.4],[x-n,y+h*u,z-.4],.038,.035);
    }
    b.beam('dark',[x,y+h,z],[x,y+h+1.9,z],.05,.024);b.box('amber',x,y+h+1.92,z,.17,.16,.17);
  }
  mast(55,18.65,-19,9);mast(-12.5,4.45,10,4.8);mast(19,.61,-45,7);
  for(const [x,z,h] of [[-7,29,6],[-7,3,6],[14,27,6],[11,-4,5],[-22,26,6],[-7,54,6]])pole(x,z,h);
  for(const offset of [0,.20]){cable([-7,6+offset,54],[-7,6+offset,29],1.1);cable([-7,6+offset,29],[-7,6+offset,3],1.35);}
  cable([-12.5,8.2,10],[-7,6,3],.5);cable([-7,6,29],[14,6,27],1.2);
  // Broken parapets and the yellow approach gantries point to the playable span.
  for(const z of [-8,-20]){
    for(const [a,c] of [[-66,3.5],[10.5,50]])rail(a,z+(z===-8?.45:-.45),c,z+(z===-8?.45:-.45),.03);
    for(const x of [4.6,9.4]){
      b.box('concrete',x,.33,z,.53,.66,.68);b.beam('orange',[x,.55,z],[x,2.85,z],.13,.13);
      b.box('amber',x,2.96,z,.23,.22,.23);
    }
  }
  b.box('steel',7,3.12,-7.7,5.3,.53,.30);b.face('bridgeSign',7,3.25,-7.53,4.8,1.22);
  b.face('hazard',7,.125,-5.38,4.9,.20);
  b.box('steel',10.8,.92,-4.8,.11,1.84,.11);b.face('floorSign',10.8,1.65,-4.72,2.1,.80);
  // Bunker entry cut and interior machinery.
  for(const x of [15.9,24.1]){rail(x,-36,x,-23,.18);b.box('paint',x,.17,-29.9,.52,.12,14.2);}
  b.box('steel',20,2.22,-23.3,8.72,.21,.32);
  for(const x of [15.9,24.1])b.beam('steel',[x,0,-23.3],[x,2.27,-23.3],.12,.12);
  b.face('relaySign',20,2.20,-23.10,4.40,1.25);
  b.face('hazard',20,.22,-36.73,6,.43);
  for(const x of [14.15,25.85]){
    for(let z=-49;z< -39;z+=2.4){b.box('steel',x,-2.34,z,1.18,2.6,1.85);b.face('vent',x,-1.98,z+.94,.85,1.29);}
    b.beam('metal',[x,-.37,-50],[x,-.37,-37],.17,.17);
  }
  for(const z of [-39.5,-44,-48.5]){b.box('dark',20,-.32,z,2.7,.18,.53);b.box('amber',20,-.43,z,2.4,.07,.32);}
  b.face('relaySign',20,-1.52,-50.74,4.2,1.36);
  // Entrance lamps and safe heater.
  b.box('concrete',1,.016,31,1.95,.035,1.52);
  b.box('amber',1,.79,31.45,.18,.08,.03);
  // Inside the office: a row of sample bottles, drawers, noticeboard, pendant light.
  b.box('bark',-16.6,1.6,7.85,2.3,.09,1.1);b.box('steel',-16.6,.8,7.9,2.05,1.52,.88);
  b.face('floorSign',-12,2.06,6.76,2.56,.84);
  b.beam('dark',[-12,3.85,11],[-12,3.32,11],.022,.022);b.box('dark',-12,3.27,11,1.8,.16,.5);b.box('amber',-12,3.17,11,1.56,.05,.38);
  for(let i=0;i<5;i++)b.beam('steel',[-17.3+i*.32,1.65,7.8],[-17.3+i*.32,1.96+r()*.12,7.8],.07,.065);
  for(const o of blocks.filter(q=>q.tag==='freight')){
    for(const k of [-.65,.65])b.box('dark',o.x+k,o.y,o.z,.07,o.h+.02,o.d+.025);
    b.face('hazard',o.x,o.y+.13,o.z+o.d/2+.015,1.24,.22);
  }
  // Stones mark the concealed survey cairn even without a sounding.
  for(let j=0;j<4;j++){const t=1-j*.18;b.box('rock',-32+j*.04,.14+j*.245,-42,1.36*t,.32,1.04*t,[0,j*.81,0],.82);}
}
