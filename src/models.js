import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {paint} from './materials.js';
function skin(color,metalness=.1,roughness=.72){return new THREE.MeshStandardMaterial({color,metalness,roughness});}
const metal=skin(0x526560,.53),iron=skin(0x253130,.48),brass=skin(0xb68c50,.56),amber=skin(0xdd8741,.20),
  shell=skin(0x50645c),leather=skin(0x3c3c34,0),fabric=skin(0x9b643e,0),palm=skin(0x555547,.02),ivory=skin(0xc4c7ac,.08);
const glow=new THREE.MeshBasicMaterial({color:0xa5f6d8}),warn=new THREE.MeshBasicMaterial({color:0xf6ab56});
function primitive(group,geo,mat,x,y,z){
  const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);group.add(m);return m;
}
function box(g,m,x,y,z,w,h,d){return primitive(g,new THREE.BoxGeometry(w,h,d),m,x,y,z);}
function ball(g,m,x,y,z,w,h,d){const o=primitive(g,new THREE.SphereGeometry(1,12,8),m,x,y,z);o.scale.set(w,h,d);return o;}
function rod(g,m,a,b,r,r2=r,sides=9){
  const v=new THREE.Vector3(...a),w=new THREE.Vector3(...b),dir=w.clone().sub(v);
  const obj=primitive(g,new THREE.CylinderGeometry(r2,r,dir.length(),sides),m,0,0,0);
  obj.position.copy(v.add(w).multiplyScalar(.5));obj.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());return obj;
}
function torus(g,m,x,y,z,r,t){return primitive(g,new THREE.TorusGeometry(r,t,7,20),m,x,y,z);}
function bake(group){
  group.updateMatrixWorld(true);const bins=new Map();
  for(const m of [...group.children]){
    if(!m.isMesh)continue;let g=m.geometry.clone().applyMatrix4(m.matrix);
    if(g.index){const old=g;g=g.toNonIndexed();old.dispose();}
    if(!bins.has(m.material))bins.set(m.material,[]);bins.get(m.material).push(g);
    m.geometry.dispose();group.remove(m);
  }
  for(const [material,geos] of bins){
    const mesh=new THREE.Mesh(mergeGeometries(geos),material);mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);
    for(const g of geos)g.dispose();
  }
  return group;
}
export function receiver(withHands=true){
  const g=new THREE.Group();
  const display=paint(384,192,(c,w,h)=>{
    c.fillStyle='#18332e';c.fillRect(0,0,w,h);
    c.strokeStyle='#39554a';c.lineWidth=1;for(let x=0;x<w;x+=16){c.beginPath();c.moveTo(x,0);c.lineTo(x,h);c.stroke();}
    for(let y=0;y<h;y+=14){c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke();}
    c.fillStyle='#c3e6be';c.font='bold 24px monospace';c.fillText('ECHO  /  RX',16,32);
    c.strokeStyle='#acf5c9';c.lineWidth=3;c.beginPath();
    for(let x=10;x<w-10;x++){const a=Math.exp(-Math.pow((x-195)/60,2));const y=90+Math.sin(x*.29)*a*45+Math.sin(x*.13)*6;x===10?c.moveTo(x,y):c.lineTo(x,y);}c.stroke();
    c.font='19px monospace';c.fillText('TIDEFEN   88.4',16,172);
  });
  const displayMat=new THREE.MeshBasicMaterial({map:display});
  box(g,iron,0,0,-.008,.205,.145,.103);
  box(g,shell,0,0,.030,.193,.137,.047);
  box(g,amber,0,-.052,.055,.181,.016,.008);
  box(g,iron,-.018,.013,.058,.128,.071,.011);
  primitive(g,new THREE.PlaneGeometry(.12,.063),displayMat,-.018,.013,.065);
  for(const x of [-.088,.088])for(const y of [-.057,.057])ball(g,iron,x,y,.056,.004,.004,.002);
  for(let i=0;i<2;i++){const x=.067,y=.026-i*.047;rod(g,brass,[x,y,.052],[x,y,.068],.015,.014,14);box(g,ivory,x,y+.004,.069,.002,.014,.002);}
  for(let i=0;i<7;i++)box(g,iron,-.068+i*.014,-.036,.056,.008,.004,.003);
  rod(g,iron,[-.069,.057,-.035],[-.069,.1,-.035],.010,.010);
  rod(g,metal,[-.069,.097,-.035],[-.078,.213,-.041],.0035,.0023);
  ball(g,brass,-.078,.214,-.041,.005,.005,.005);
  for(let i=0;i<5;i++)torus(g,brass,.107,-.009+i*.008,-.018,.012,.0022).rotation.x=Math.PI/2;
  if(!withHands)return bake(g);
  // Waxed coat sleeves, ribbed cuffs and articulated leather fingers.
  rod(g,fabric,[.182,-.225,.24],[.085,-.080,.065],.066,.041,12);
  rod(g,leather,[.098,-.092,.084],[.076,-.066,.051],.045,.041,12);
  ball(g,palm,.091,-.045,.032,.036,.044,.038);
  for(let i=0;i<4;i++){
    const y=-.061+i*.016;
    rod(g,leather,[.110,y,.035],[.086,y+.004,.067],.009,.010);
    rod(g,palm,[.086,y+.004,.067],[.068,y+.004,.065],.010,.0075);
  }
  rod(g,palm,[.096,-.041,.036],[.077,-.014,.060],.011,.01);
  rod(g,fabric,[-.33,-.205,.211],[-.120,-.083,.020],.060,.037,12);
  rod(g,leather,[-.14,-.087,.038],[-.104,-.066,.012],.042,.034,12);
  ball(g,palm,-.101,-.051,.008,.038,.035,.032);
  for(let i=0;i<4;i++){const z=-.032+i*.016;rod(g,leather,[-.112,-.053,z],[-.077,-.078,z+.006],.009,.009);}
  rod(g,palm,[-.116,-.041,.018],[-.085,-.013,.053],.012,.010);
  return bake(g);
}
export function listener(){
  const g=new THREE.Group(),body=new THREE.Group(),sensor=warn.clone();g.add(body);
  ball(body,iron,0,1.04,0,.43,.29,.34);box(body,shell,0,1.18,-.02,.58,.40,.49);
  box(body,amber,0,1.37,-.02,.60,.08,.5);box(body,iron,0,1.20,-.296,.44,.19,.10);
  box(body,sensor,0,1.21,-.352,.31,.046,.015);
  for(const x of [-.31,.31]){
    rod(body,metal,[x,1.24,0],[x*1.3,1.39,.06],.06,.05);
    const dish=primitive(body,new THREE.ConeGeometry(.20,.098,14,1,true),brass,x*1.34,1.43,.059);dish.rotation.z=x>0?-.7:.7;
  }
  rod(body,iron,[0,1.39,.12],[.06,1.88,.17],.016,.007);
  const legs=[];
  for(const [x,z] of [[-.32,-.29],[.32,-.29],[-.31,.31],[.31,.31]]){
    const l=new THREE.Group();
    rod(l,metal,[0,0,0],[x*.79,-.25,z*.83],.08,.065);
    ball(l,amber,x*.79,-.25,z*.83,.095,.085,.082);
    rod(l,iron,[x*.79,-.25,z*.83],[x*1.35,-.91,z*1.25],.061,.03);
    box(l,metal,x*1.35,-.93,z*1.25,.19,.07,.27);
    bake(l);l.position.set(x,.97,z);g.add(l);legs.push(l);
  }
  bake(body);return {g,body,legs,sensor};
}
export function equipment(obj){
  const g=new THREE.Group();
  if(obj.kind==='cache'){
    box(g,iron,0,-.21,0,.91,.43,.57);box(g,shell,0,.01,0,.96,.12,.60);
    for(const x of [-.33,.33]){
      box(g,brass,x,-.14,.294,.055,.23,.032);box(g,amber,x,.079,0,.058,.014,.54);
    }
    box(g,ivory,.02,-.17,.29,.22,.085,.015);
  }else if(obj.kind==='reel'){
    const rec=new THREE.Group();
    rod(rec,brass,[0,0,-.07],[0,0,.07],.13,.13,18);
    for(const z of [-.075,.075]){torus(rec,ivory,0,0,z,.215,.025);for(let i=0;i<6;i++)box(rec,metal,0,0,z,.024,.406,.016).rotation.z=i*Math.PI/6;}
    bake(rec);rec.rotation.x=-.8;rec.position.y=.077;g.add(rec);
  }else if(obj.kind==='stone'){
    const crystal=primitive(g,new THREE.OctahedronGeometry(.49),shell,0,-.14,0);crystal.scale.set(.87,1.66,.78);
    primitive(g,new THREE.OctahedronGeometry(.21),glow,-.17,-.2,.20).scale.set(.50,2.0,.48);
    box(g,iron,0,-.92,0,1.10,.24,.94);
    for(const y of [-.78,-.72])torus(g,brass,0,y,0,.42,.022).rotation.x=Math.PI/2;
  }else if(obj.kind==='secret'){
    primitive(g,new THREE.OctahedronGeometry(.23),glow,0,.18,0);torus(g,brass,0,.17,0,.29,.018);
  }else if(obj.kind==='console'){
    box(g,iron,0,0,0,1.28,.28,.57);
    for(const x of [-.42,.42]){torus(g,brass,x,.16,0,.19,.025).rotation.x=-Math.PI/2;rod(g,metal,[x,.1,0],[x,.18,0],.081,.076);}
    box(g,glow,0,.17,0,.30,.024,.17);
    primitive(g,new THREE.OctahedronGeometry(.20),glow,0,.56,-.22);
  }
  return bake(g);
}
export function cloneMesh(){
  const g=new THREE.Group(),m=new THREE.MeshBasicMaterial({color:0x7ef5d5,transparent:true,opacity:.36,depthWrite:false,wireframe:true});
  ball(g,m,0,1.44,0,.15,.18,.15);box(g,m,0,1.04,0,.42,.53,.24);
  for(const sign of [-1,1]){
    rod(g,m,[sign*.16,.87,0],[sign*.17,.19,sign*.12],.09,.067);
    rod(g,m,[sign*.21,1.23,0],[sign*.27,.88,-.24],.07,.053);
  }return bake(g);
}
