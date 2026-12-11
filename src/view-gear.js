import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {paint} from './materials.js';
import {rng} from './district.js';

let palette;
function materials(){
  if(palette)return palette;
  const patina=paint(256,128,(c,w,h)=>{
    const rand=rng(702);c.fillStyle='#d5d4c7';c.fillRect(0,0,w,h);
    for(let i=0;i<2000;i++){
      c.fillStyle=rand()<.55?'rgba(35,42,38,.15)':'rgba(254,253,225,.55)';
      c.fillRect(rand()*w,rand()*h,.4+rand()*5,.5+rand());
    }
  });
  const skin=(color,metalness,roughness)=>new T.MeshStandardMaterial({color,metalness,roughness,map:patina});
  palette={case:skin(0x637369,.52,.46),steel:skin(0x455257,.77,.37),black:skin(0x252f30,.30,.66),
    trim:skin(0xc49755,.62,.38),grip:skin(0x39362a,.03,.9),sleeve:skin(0x94663d,.01,.93),
    cuff:skin(0x4e4b3e,.02,.92),mark:new T.MeshBasicMaterial({color:0x9addbc})};
  const plate=paint(256,92,(c,w,h)=>{
    c.fillStyle='#344440';c.fillRect(0,0,w,h);c.strokeStyle='#9b9f88';c.lineWidth=4;c.strokeRect(4,4,w-8,h-8);
    c.fillStyle='#e0d1aa';c.font='bold 35px monospace';c.fillText('HAVEN',14,43);
    c.font='18px monospace';c.fillText('FIELD WORKS',15,71);
    for(let i=0;i<4;i++){c.fillStyle=i===3?'#515a4a':'#a8c8a3';c.fillRect(171+i*16,18,10,49);}
  });
  palette.badge=new T.MeshStandardMaterial({map:plate,roughness:.69,metalness:.17});
  return palette;
}
export function fieldWeapon(id,withHands=true){
  const rifle=id==='rifle',m=materials(),g=new T.Group(),bins=new Map();
  function part(geo,mat,x,y,z,rotation,scale){
    const rot=rotation??[0,0,0],size=scale??[1,1,1],p=new T.Vector3(x,y,z);
    geo.applyMatrix4(new T.Matrix4().compose(p,new T.Quaternion().setFromEuler(new T.Euler(...rot)),new T.Vector3(...size)));
    if(geo.index){const old=geo;geo=geo.toNonIndexed();old.dispose();}
    if(!bins.has(mat))bins.set(mat,[]);bins.get(mat).push(geo);
  }
  function casing(mat,x,y,z,w,h,d,rot=null,r=.009){part(new RoundedBoxGeometry(w,h,d,1,Math.min(r,w*.4,h*.4,d*.4)),mat,x,y,z,rot);}
  function rod(mat,a,b,r0,r1=r0){
    const va=new T.Vector3(...a),vb=new T.Vector3(...b),dir=vb.clone().sub(va),center=va.add(vb).multiplyScalar(.5);
    const rot=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.clone().normalize()));
    part(new T.CylinderGeometry(r1,r0,dir.length(),12),mat,center.x,center.y,center.z,[rot.x,rot.y,rot.z]);
  }
  const end=rifle?-.49:-.22,front=rifle?-.25:-.10;
  casing(m.black,0,.002,-.064,.070,.085,rifle?.30:.19);
  casing(m.case,0,.025,-.084,.077,.069,rifle?.29:.23);
  casing(m.black,0,-.063,.0,.056,.118,.074,[-.19,0,0]);
  for(let k=0;k<5;k++)casing(m.grip,0,-.026-k*.017,.003-k*.002,.059,.010,.072,[-.19,0,0]);
  casing(m.steel,0,.054,front,.046,.030,rifle?.31:.19);
  rod(m.black,[0,.027,front],[0,.027,end],.026,.022);
  rod(m.steel,[0,.027,end+.043],[0,.027,end],.031,.032);
  for(const side of [-1,1]){
    for(let j=0;j<(rifle?7:4);j++)casing(m.black,side*.039,.03,-.025-j*.022,.005,.025,.009,[.35,0,0],.002);
    casing(m.trim,side*.039,-.004,-.07,.003,.008,.082);
    part(new T.PlaneGeometry(rifle?.091:.061,.024),m.badge,side*.0398,.024,rifle?.024:-.002,[0,side*Math.PI/2,0]);
    for(const z of [-.162,.045])rod(m.steel,[side*.038,.003,z],[side*.043,.003,z],.0048);
  }
  rod(m.black,[0,-.035,-.029],[0,-.085,-.049],.006);
  rod(m.black,[0,-.085,-.049],[0,-.077,-.094],.006);
  rod(m.steel,[0,-.077,-.094],[0,-.023,-.109],.006);
  for(let j=0;j<4;j++)casing(m.steel,0,.061,-.13-j*.014,.043,.009,.006,null,.002);
  if(rifle){
    casing(m.case,0,.002,.108,.066,.064,.18,[-.09,0,0]);casing(m.black,0,-.006,.187,.076,.085,.032);
    casing(m.steel,0,-.062,-.118,.053,.10,.067,[.12,0,0]);
    casing(m.trim,0,-.105,-.122,.054,.018,.070,[.12,0,0]);
    for(let j=0;j<4;j++)casing(m.black,0,-.052-j*.012,-.12,.055,.003,.065,[.12,0,0],.0015);
    casing(m.case,0,.009,-.281,.076,.063,.163);
    for(let j=0;j<6;j++){const z=-.225-j*.024;casing(m.black,0,.009,z,.078,.064,.006);}
  }else{
    casing(m.black,0,.018,.038,.064,.064,.038);casing(m.trim,0,.003,.060,.049,.010,.007);
    for(let i=0;i<3;i++)casing(m.steel,0,.027,.018-i*.011,.080,.051,.004,null,.0015);
  }
  const ringY=rifle?.094:.079;
  if(rifle){
    casing(m.steel,0,.064,-.045,.051,.030,.06);
    part(new T.TorusGeometry(.027,.0053,8,24),m.black,0,ringY,-.042);
    part(new T.TorusGeometry(.027,.004,8,24),m.steel,0,ringY,-.093);
  }else{
    for(const side of [-1,1])casing(m.black,side*.015,ringY-.008,.009,.013,.016,.025);
  }
  const frontPost=rifle?end+.055:end+.029;
  casing(m.black,0,ringY-.012,frontPost,.011,.028,.014);casing(m.mark,0,ringY,frontPost,.004,.005,.012);
  // The two sleeves and leather gloves follow the weapon during aiming and reload.
  for(const side of withHands?[-1,1]:[]){
    const z=side<0?(rifle?-.24:-.028):.033,y=side<0?-.043:-.067;
    const x=side*(side<0?.048:.041),hand=[x,y,z];
    const wrist=[x+side*.031,y-.024,z+.048],elbow=[x+side*(side<0?.17:.10),y-.135,z+.31];
    rod(m.sleeve,elbow,wrist,.061,.042);rod(m.cuff,wrist,hand,.045,.039);
    part(new T.SphereGeometry(1,12,9),m.grip,x,y,z,null,[.041,.035,.052]);
    for(let j=0;j<4;j++){
      const at=z-.035+j*.019,fy=y-.012;
      rod(m.grip,[x,fy,at],[x*.30,fy-.020,at-.006],.009,.009);
      rod(m.cuff,[x*.30,fy-.020,at-.006],[-x*.18,fy-.012,at-.006],.009,.007);
    }
    rod(m.cuff,[x,y+.01,z+.026],[x*.63,y+.029,z-.019],.011,.009);
  }
  for(const [mat,parts] of bins){g.add(new T.Mesh(mergeGeometries(parts),mat));for(const geo of parts)geo.dispose();}
  return {group:g,muzzle:new T.Vector3(0,.027,end),sightY:ringY};
}
export function shotEffects(scene){
  const lineData=new Float32Array(6),lineGeo=new T.BufferGeometry();
  const lineAttr=new T.BufferAttribute(lineData,3).setUsage(T.DynamicDrawUsage);lineGeo.setAttribute('position',lineAttr);
  const line=new T.LineSegments(lineGeo,new T.LineBasicMaterial({color:0xffd297,transparent:true,opacity:.9,depthWrite:false}));
  const sparkData=new Float32Array(12*3),sparkGeo=new T.BufferGeometry(),sparkAttr=new T.BufferAttribute(sparkData,3).setUsage(T.DynamicDrawUsage);
  sparkGeo.setAttribute('position',sparkAttr);const sparks=new T.Points(sparkGeo,new T.PointsMaterial({color:0xffce83,size:.064,transparent:true,depthWrite:false}));
  const light=new T.PointLight(0xffb973,0,7,1.4);
  line.frustumCulled=sparks.frustumCulled=false;line.visible=sparks.visible=false;scene.add(line,sparks,light);
  let shot=null,age=1,fresh=false;const start=new T.Vector3(),right=new T.Vector3(),up=new T.Vector3();
  return {
    trigger(event){shot=event;age=0;fresh=true;},
    draw(dt,camera){
      if(!fresh)age+=dt;fresh=false;line.visible=!!shot&&age<.085;sparks.visible=!!shot?.impact&&age<.22;
      light.intensity=shot&&age<.088?7*(1-age/.088):0;
      if(!shot||age>.23)return;
      start.set(shot.origin.x,shot.origin.y,shot.origin.z);
      right.setFromMatrixColumn(camera.matrixWorld,0);up.setFromMatrixColumn(camera.matrixWorld,1);
      start.addScaledVector(right,.19).addScaledVector(up,-.14);light.position.copy(start);
      const end=shot.end;lineAttr.setXYZ(0,start.x,start.y,start.z);lineAttr.setXYZ(1,end.x,end.y,end.z);lineAttr.needsUpdate=true;
      line.material.opacity=Math.max(0,1-age/.09);sparks.material.opacity=Math.max(0,1-age/.23);
      for(let i=0;i<12;i++){
        const a=i*2.39996,r=(.8+i%4*.60)*age;
        sparkAttr.setXYZ(i,end.x+Math.cos(a)*r,end.y+(.7+i%5*.48)*age-3.5*age*age,end.z+Math.sin(a)*r);
      }sparkAttr.needsUpdate=true;
    }
  };
}
