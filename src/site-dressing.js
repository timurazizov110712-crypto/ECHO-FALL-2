import * as T from 'three';
import genset from '../assets/genset.efm';
import barrier from '../assets/barrier.efm';
import boulder from '../assets/boulder.efm';
import drum from '../assets/drum.efm';
import {fixtures,rng,trees} from './district.js';

// Packed meshes consist of vertex/index counts, eight floats per vertex (P,N,UV)
// and 16-bit triangle indices. They decode offline, without runtime mesh codecs.
function geometry(data){
  const buffer=data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),view=new DataView(buffer);
  const vertices=view.getUint32(0,true),indices=view.getUint32(4,true);
  const array=new Float32Array(buffer,8,vertices*8),position=[],normal=[],uv=[];
  for(let i=0;i<array.length;i+=8){
    position.push(array[i],array[i+1],array[i+2]);normal.push(array[i+3],array[i+4],array[i+5]);uv.push(array[i+6],array[i+7]);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(position,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(normal,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(new T.BufferAttribute(new Uint16Array(buffer,8+vertices*32,indices),1));return g;
}
export function siteDressing(b){
  const meshes={genset:geometry(genset),barrier:geometry(barrier),boulder:geometry(boulder),drum:geometry(drum)};
  for(const [id,x,y,z,size,angle] of fixtures){
    const g=meshes[id].clone();g.scale(size,size,size);b.add(g,id,x,y,z,[0,angle,0]);
  }
  for(const m of Object.values(meshes))m.dispose();
  // Standing moisture and settled dirt ground the structures on the service roads.
  const r=rng(8193);
  for(let i=0;i<53;i++){
    const x=(r()-.5)*16.7,z=-4+r()*65,sz=.37+r()*1.25;
    const g=new T.CircleGeometry(1,14);const p=g.attributes.position;
    for(let j=1;j<p.count;j++){const k=.73+.24*Math.sin(j*2.2+i);p.setXYZ(j,p.getX(j)*k,p.getY(j)*k,0);}
    g.scale(sz,.30*sz+r()*.31,1);b.add(g,'wet',x,.042,z,[-Math.PI/2,0,r()*3],.71+r()*.3);
  }
  for(const [x,z,w,h] of [[-12,17.79,12,4.1],[-33,39.26,12,5.1],[-33,18.54,9.9,15],[-47,29.03,12,20],[39,35.54,10.9,11]]){
    if(h>6)b.face('stains',x,h*.42,z,w,h*.84);
    else b.face('stains',x-w*.30,h*.29,z,w*.33,h*.55);
    b.face('stains',x+w*.12,h*.85,z+.006,w*.65,h*.24,0,.72);
  }
  for(const [x,z,w,d,h] of [[-33,13,10,11,15],[-47,23,12,12,20],[39,29,11,13,11]]){
    for(let y=4.4;y<h-1;y+=3.1){
      const xx=x-w*.17;b.box('concrete',xx,y-1.1,z+d/2+.63,3.25,.21,1.16);
      b.beam('steel',[xx-1.58,y-.10,z+d/2+1.15],[xx+1.58,y-.10,z+d/2+1.15],.043);
      for(let j=0;j<=7;j++)b.beam('metal',[xx-1.55+j*.44,y-1.0,z+d/2+1.15],[xx-1.55+j*.44,y-.09,z+d/2+1.15],.034);
    }
  }
  // Roof gutter, laminated evacuation notices, sagging cable and utility trunking.
  b.box('metal',-12,4.04,17.91,12.8,.20,.27);
  b.face('evac',-12.05,1.66,17.80,.70,.98);
  b.face('evac',-35.6,1.6,39.28,.64,.9);
  b.face('damNumber',-6.23,2.10,11.7,3.6,2.81,Math.PI/2);
  b.face('damNumber',47.4,8.4,-15.1,8.3,4.8,-Math.PI/2);
  b.box('steel',-9,.068,18.05,2.61,.08,1.03);
  for(const x of [-10.36,-7.64])b.box('hazard',x,1.15,17.83,.12,2.2,.09);
  for(let j=0;j<9;j++)b.box('metal',-7.91,1+j*.23,13.4,.26,.04,1.37);
  for(const z of [11.2,15.5])b.beam('metal',[-5.68,.03,z],[-5.68,3.9,z],.10,.10);
  // A grounded service van marks the curb west of the broken crossing.
  const vx=-5.55,vz=2.6;
  b.box('dark',vx,.50,vz,1.83,.33,4.36);
  b.box('fleet',vx,1.29,vz-.65,1.94,1.51,3.00);
  b.box('steel',vx,1.13,vz+1.20,1.89,1.14,1.42);
  b.box('fleet',vx,.96,vz+1.91,1.95,.55,.64);
  b.box('dark',vx,.61,vz+2.26,2.04,.18,.18);
  b.box('dark',vx,.61,vz-2.20,2.04,.18,.18);
  b.add(new T.PlaneGeometry(1.69,.83),'window',vx,1.66,vz+1.62,[-.42,0,0],1.30);
  b.box('fleet',vx,2.00,vz+.78,1.94,.12,1.44);
  for(const side of [-1,1]){
    const x=vx+side*.96;
    for(const z of [-1.37,1.36]){
      b.beam('dark',[x-side*.13,.43,vz+z],[x+side*.12,.43,vz+z],.40,.40,16);
      b.beam('metal',[x+side*.105,.43,vz+z],[x+side*.14,.43,vz+z],.22,.22,12);
    }
    b.face('window',x+side*.017,1.60,vz+.93,1.18,.64,side*Math.PI/2);
    b.face('fleetSign',x+side*.017,1.43,vz-.99,1.79,.65,side*Math.PI/2);
    b.box('orange',x,.94,vz-.22,.045,.15,3.52);
    b.box('dark',x+side*.055,1.17,vz+.60,.045,.045,.23);
    b.box('dark',x+side*.12,1.51,vz+1.62,.21,.13,.14);
    b.box('paint',vx+side*.68,1.045,vz+2.245,.37,.19,.065);
  }
  b.face('vent',vx,.85,vz+2.245,.77,.22);
  for(const offset of [-.64,.64])b.beam('dark',[vx+offset,2.14,vz-1.86],[vx+offset,2.14,vz+.82],.048,.048);
  for(let z=-1.6;z<.7;z+=.45)b.beam('metal',[vx-.68,2.14,vz+z],[vx+.68,2.14,vz+z],.034);
  // The office's painted dado stops at the actual opening.
  for(const [x,width] of [[-14.17,7.50],[-6.74,1.27]]){
    b.box('fleet',x,.54,17.748,width,1.05,.03,null,.72);
    b.box('paint',x,1.065,17.772,width,.065,.022,null,.88);
  }
  b.box('fleet',-5.753,.54,12,.04,1.05,10.7,null,.69);
  // Crown each nearby trunk with drooping, photographic boughs.
  for(const t of trees){
    if(Math.abs(t.x)>65||t.z< -61||t.z>60||t.h<7)continue;
    for(let row=0;row<6;row++){
      const level=.27+row*.111,span=t.h*(.28-.034*row);
      for(let k=0;k<5;k++){
        const a=t.angle+k*Math.PI*.4+row*1.12,c=Math.cos(a),s=Math.sin(a),len=span*(.8+r()*.28);
        const g=new T.PlaneGeometry(len*.84,len*1.16,1,2);
        const pitch=new T.Quaternion().setFromEuler(new T.Euler(-1.90,0,0));
        const rot=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),a).multiply(pitch);
        const pos=new T.Vector3(t.x-s*len*.45,t.h*level-len*.10,t.z-c*len*.45);
        b.transform(g,'bough',new T.Matrix4().compose(pos,rot,new T.Vector3(1,1,1)),.88+r()*.20);
      }
    }
  }
}
