import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {ferryPosition} from './district.js';

// A shallow-draft ferry with an enclosed wheelhouse and a row of passenger windows.
function ferry(){
  const group=new T.Group(),pieces=[],lamps=[];
  function part(geom,color,x=0,y=0,z=0,rotation=null,lit=false){
    if(geom.index){const src=geom;geom=src.toNonIndexed();src.dispose();}
    if(rotation)geom.rotateZ(rotation);
    geom.translate(x,y,z);const pos=geom.attributes.position,c=new T.Color(color),colors=new Float32Array(pos.count*3);
    for(let i=0;i<colors.length;i+=3){colors[i]=c.r;colors[i+1]=c.g;colors[i+2]=c.b;}
    geom.setAttribute('color',new T.BufferAttribute(colors,3));geom.deleteAttribute('uv');
    (lit?lamps:pieces).push(geom);
  }
  function box(x,y,z,w,h,d,c,lit=false){part(new T.BoxGeometry(w,h,d),c,x,y,z,null,lit);}
  const shape=[[-3.8,-.63],[-3.3,-1.04],[2.5,-1.04],[3.75,-.56],[4.20,0],[3.75,.56],[2.5,1.04],[-3.3,1.04],[-3.8,.63]];
  const vertices=[],deck=[];
  for(let i=0;i<shape.length;i++){
    const [ax,az]=shape[i],[bx,bz]=shape[(i+1)%shape.length];
    const a=[ax,.5,az],b=[bx,.5,bz],c=[bx*.90,-.34,bz*.75],d=[ax*.90,-.34,az*.75];
    vertices.push(...a,...b,...c,...a,...c,...d);deck.push(0,.51,0,...b,...a);
  }
  const custom=(points,c)=>{const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(points,3));geo.computeVertexNormals();part(geo,c);};
  custom(vertices,0x35443e);custom(deck,0x8c7c5f);
  for(const side of [-1,1]){
    box(-.24,.40,side*1.045,5.6,.11,.045,0x9e5c38);
    for(let i=0;i<6;i++){const x=-2.4+i*.75;box(x,.83,side*.94,.045,.65,.045,0x444e47);}
    box(-.56,1.14,side*.94,4.2,.045,.045,0x6b7468);
  }
  box(-.05,.90,0,3.9,.81,1.47,0xb7ac8e);box(-.05,1.43,0,3.87,.37,1.45,0x31443f);
  for(let i=0;i<6;i++)for(const side of [-1,1])box(-1.77+i*.67,1.42,side*.74,.055,.39,.045,0xc4b99a);
  box(-.03,1.69,0,4.19,.13,1.7,0x9e6844);box(.86,1.86,0,1.37,.24,1.29,0xb5a789);
  box(.86,2.10,0,1.33,.38,1.26,0x344846);box(.86,2.34,0,1.57,.12,1.44,0x716843);
  for(const side of [-1,1]){box(.81,2.11,side*.633,.052,.39,.052,0xb9ac8b);box(1.64,1.80,side*.7,.12,.09,.085,side<0?0xc95544:0x8ab99c,true);}
  part(new T.CylinderGeometry(.14,.17,.72,10),0x655746,-1.31,2.04,0);
  part(new T.CylinderGeometry(.15,.14,.14,10),0x282f2c,-1.31,2.43,0);
  part(new T.CylinderGeometry(.03,.045,.87,7),0x4a5049,.65,2.74,0);
  box(.65,3.21,0,.09,.10,.09,0xffd9a1,true);
  for(const side of [-1,1])box(1.56,2.09,side*.45,.04,.21,.22,0xffcd88,true);
  for(const [geos,mat] of [[pieces,new T.MeshStandardMaterial({vertexColors:true,roughness:.71,metalness:.23,side:T.DoubleSide})],[lamps,new T.MeshBasicMaterial({vertexColors:true})]]){
    group.add(new T.Mesh(mergeGeometries(geos),mat));for(const g of geos)g.dispose();
  }
  return group;
}
function flock(scene,cx,cy,cz){
  const n=9,points=new Float32Array(n*15*3),geo=new T.BufferGeometry(),attr=new T.BufferAttribute(points,3).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position',attr);const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({color:0x333932,side:T.DoubleSide}));mesh.frustumCulled=false;scene.add(mesh);
  let flight=0,perched=false;
  function draw(dt,p){
    if(p.running&&Math.hypot(p.x-cx,p.z-cz)<9&&!flight)flight=.01;
    if(flight){flight+=dt;if(flight>25)flight=0;}
    if(!flight&&perched)return;
    perched=!flight;
    for(let i=0;i<n;i++){
      const offset=(i%3)*.35,age=Math.max(0,flight-offset),fly=Math.min(1,age*2.2,Math.max(0,25-age)*.8);
      const turn=age*.32+i*.15,spread=i*.79;
      const x=cx+(i-4)*.84+fly*(Math.sin(turn)*10+age*.14),y=cy+.13+fly*(3.3+Math.sin(age*.21)*3+Math.sin(turn+spread)*.6),
        z=cz+(i%2)*.23+fly*(Math.cos(turn)*9-8);
      const yaw=fly>.05?turn+Math.PI/2:spread,dx=Math.sin(yaw),dz=Math.cos(yaw);
      const world=([right,up,front])=>[x+right*dz+front*dx,y+up,z-right*dx+front*dz];
      const wing=.18+fly*.46,tip=.04+Math.sin(age*12+spread)*.31*fly;
      const head=[0,.07,.25],neck=[0,.04,.09],tail=[0,0,-.27],left=[-wing*.65,.07,-.01],right=[wing*.65,.07,-.01];
      const corners=[head,[-.064,0,-.075],[.064,0,-.075],neck,left,tail,neck,right,tail,left,[-wing,tip,-.18],tail,right,[wing,tip,-.18],tail];
      for(let j=0;j<corners.length;j++){const v=world(corners[j]);attr.setXYZ(i*15+j,v[0],v[1],v[2]);}
    }attr.needsUpdate=true;
  }
  return {draw,start(x,z,r){if(!flight&&Math.hypot(x-cx,z-cz)<r)flight=.01;},reset(){flight=0;perched=false;}};
}
export function riverLife(scene){
  const boat=ferry();scene.add(boat);const roosts=[flock(scene,-12,4.37,13.4),flock(scene,-15,1.1,-7.54)];
  let session=null;
  return {
    disturb(x,z,r){for(const birds of roosts)birds.start(x,z,r);},
    draw(s,dt){
      if(session!==s){session=s;for(const birds of roosts)birds.reset();}
      const at=ferryPosition(s);boat.visible=at.visible;
      boat.position.set(at.x,-2.55+Math.sin(s.time*1.18)*.046,at.z);boat.rotation.z=Math.sin(s.time*.91)*.011;
      boat.rotation.x=Math.sin(s.time*.75)*.019;boat.rotation.y=s.ending==='archive'?Math.PI*Math.min(1,(s.time-s.endingAt)/5):0;
      for(const birds of roosts)birds.draw(dt,s.player);
    }
  };
}
