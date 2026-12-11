import * as THREE from 'three';
import {rng,trees,blocks,floorAt,inCanal} from './district.js';

export function terrain(batch){
  const b=batch,r=rng(3197);
  function flat(mat,x0,z0,x1,z1,y=0,tint=1){
    b.add(new THREE.PlaneGeometry(x1-x0,z1-z0),mat,(x0+x1)/2,y,(z0+z1)/2,[-Math.PI/2,0,0],tint);
  }
  flat('earth',-190,-8,190,120);
  for(const rect of [[-190,-130,190,-51],[-190,-51,13,-37],[27,-51,190,-37],[-190,-37,16,-23],[24,-37,190,-23],[-190,-23,190,-20]])flat('earth',...rect);
  flat('concrete',13,-51,27,-37,-3.65);
  const slope=new THREE.PlaneGeometry(8,Math.hypot(14,3.65));
  b.add(slope,'concrete',20,-1.825,-30,[-Math.PI/2-Math.atan2(3.65,14),0,0]);
  for(const z of [-8,-20])b.box('concrete',0,-3,z,375,6,.20);
  flat('asphalt',-9,-7.88,9,88,.015);
  flat('asphalt',-64,20,62,28,.02);
  flat('concrete',-18.1,6.3,-5.8,18.2,.035);
  flat('concrete',-39,29,-27,39.2,.035);
  flat('concrete',-18.5,17.6,-5.3,19.1,.04);
  for(let z=-5;z<70;z+=5.8){
    if(z>19&&z<30)continue;
    b.box('paint',.18,.025,z,.104,.008,2.3,null,.59+r()*.2);
    for(const x of [-8.65,8.65])b.box('paint',x,.024,z,.085,.01,5.78,null,.63);
  }
  for(let x=-62;x<59;x+=6.3)if(Math.abs(x)>10)b.box('paint',x,.03,24,2.6,.012,.095,null,.64);
  for(const t of trees){
    const width=t.h*.66;
    for(let j=0;j<2;j++){
      const g=new THREE.PlaneGeometry(width,t.h);
      const uv=g.attributes.uv;
      for(let i=0;i<uv.count;i++)uv.setX(i,(t.variant+.003+uv.getX(i)*.994)/4);
      b.add(g,'tree',t.x,t.h/2,t.z,[0,t.angle+j*Math.PI/2,0],.82+(t.variant/4)*.19);
    }
    if(Math.abs(t.x)<68&&t.z> -65&&t.z<64)b.beam('bark',[t.x,0,t.z],[t.x,t.h*.84,t.z],t.h*.014,t.h*.003,6);
  }
  for(let i=0;i<1350;i++){
    const x=r()*171-86,z=r()*145-74;
    if(inCanal(z)||z> -22&&(Math.abs(x)<9.4||z>19&&z<29)||Math.abs(x-20)<11&&z< -20&&z> -55)continue;
    if(blocks.some(o=>Math.abs(x-o.x)<o.w/2+.3&&Math.abs(z-o.z)<o.d/2+.3))continue;
    const h=.25+r()*.68;
    for(let j=0;j<2;j++)b.face('grass',x,h/2,z,h*1.35,h,r()*Math.PI,.75+r()*.34);
    if(i%13===0){
      const g=new THREE.IcosahedronGeometry(1,0);g.scale(.35+r()*1.1,.22+r()*.78,.4+r()*.76);
      // IcosahedronGeometry supplies UVs for triplanar projection.
      b.add(g,'rock',x,.04,z,[r()*.3,r()*6,.11],.83+r()*.2);
    }
  }
  // Nested ridges have irregular crests, talus faces and an atmospheric falloff.
  for(let band=0;band<3;band++){
    const count=116,rows=9,radius=122+band*51,positions=[],indices=[],uv=[];
    for(let j=0;j<rows;j++)for(let i=0;i<=count;i++){
      const a=i/count*Math.PI*2,u=j/(rows-1);
      const wobble=Math.sin(a*7+band)*7+Math.sin(a*13.0+band*2)*3+Math.cos(a*23)*2;
      const rad=radius+u*43+wobble*(.3+u*.7);
      const crest=30+band*12+Math.sin(a*5+band*.73)*10+Math.sin(a*11+band)*7+Math.cos(a*24+band)*3;
      const y=-4+Math.pow(u,1.22)*crest+Math.sin(a*28+u*6)*2.45*u;
      positions.push(Math.cos(a)*rad,y,Math.sin(a)*rad);uv.push(i/count,j/(rows-1));
    }
    for(let j=0;j<rows-1;j++)for(let i=0;i<count;i++){
      const n=j*(count+1)+i;indices.push(n,n+1,n+count+1,n+1,n+count+2,n+count+1);
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();
    b.add(g,'rock',0,0,0,null,[.51+band*.08,.64+band*.06,.60+band*.08]);
  }
  for(let i=0;i<410;i++){
    const a=r()*Math.PI*2,rad=121+r()*32,scale=6+r()*9,x=Math.cos(a)*rad,z=Math.sin(a)*rad;
    const g=new THREE.PlaneGeometry(scale*.62,scale),uv=g.attributes.uv;
    for(let k=0;k<uv.count;k++)uv.setX(k,(1+uv.getX(k)*.994)/4);
    b.add(g,'tree',x,scale/2+(rad-121)*.46,z,[0,Math.PI/2-a,0],.66);
  }
  // Service tracks on the woodland approach.
  for(let i=0;i<19;i++){
    const z=-22-i*1.6,x=7-i*.55;
    for(const off of [-.86,.88])b.box('earth',x+off,.014,z,1.1,.018,1.86,[0,.29,0],.65);
  }
  const debris=rng(101);
  for(let i=0;i<100;i++){
    const x=debris()*17-8.5,z=debris()*69-6.9;
    if(i%4===0)b.box('metal',x,.028,z,.04,.03,.18+debris()*.4,[0,debris()*5,0],.7);
    else b.box('rock',x,.024,z,.06+debris()*.07,.03,.08,[0,debris()*5,0],.9);
  }
}
