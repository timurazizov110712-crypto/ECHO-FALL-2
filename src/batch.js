import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Static architecture shares buffers by material and district. World-space UVs keep
// a metre of surveyed concrete the same size on a curb and on the dam.
export class SurveyMesh {
  constructor(scene,materials){this.scene=scene;this.m=materials;this.bins=new Map();}
  add(g,mat,x,y,z,rotation=null,tint=1){
    const rot=rotation??[0,0,0],matrix=new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)),new THREE.Vector3(1,1,1));
    return this.transform(g,mat,matrix,tint);
  }
  transform(g,mat,matrix,tint=1){
    const m=this.m[mat];g.applyMatrix4(matrix);
    const {position:p,normal:n,uv}=g.attributes;
    const col=new Float32Array(p.count*3),scale=m.userData.scale;
    for(let i=0;i<p.count;i++){
      if(scale){
        const nx=Math.abs(n.getX(i)),ny=Math.abs(n.getY(i)),nz=Math.abs(n.getZ(i));
        if(ny>nx&&ny>nz)uv.setXY(i,p.getX(i)/scale,p.getZ(i)/scale);
        else if(nx>nz)uv.setXY(i,p.getZ(i)/scale,p.getY(i)/scale);
        else uv.setXY(i,p.getX(i)/scale,p.getY(i)/scale);
      }
      const shade=(typeof tint==='number'?tint:1)*(.86+.14*Math.max(0,n.getY(i)));
      for(let j=0;j<3;j++)col[i*3+j]=shade*(Array.isArray(tint)?tint[j]:1);
    }
    g.setAttribute('color',new THREE.BufferAttribute(col,3));
    let geo=g;if(g.index){geo=g.toNonIndexed();g.dispose();}
    // Chunk foliage, keeping occluded forest patches off the draw list.
    const group=(mat==='tree'||mat==='grass'||mat==='bough')?mat+':'+Math.floor(matrix.elements[12]/55)+','+Math.floor(matrix.elements[14]/55):mat;
    if(!this.bins.has(group))this.bins.set(group,{m,list:[]});this.bins.get(group).list.push(geo);
  }
  box(mat,x,y,z,w,h,d,rot=null,tint=1){this.add(new THREE.BoxGeometry(w,h,d),mat,x,y,z,rot,tint);}
  face(mat,x,y,z,w,h,angle=0,tint=1){this.add(new THREE.PlaneGeometry(w,h),mat,x,y,z,[0,angle,0],tint);}
  beam(mat,a,b,r,r2=r,sides=7,tint=1){
    const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b),dir=end.clone().sub(start);
    const g=new THREE.CylinderGeometry(r2,r,dir.length(),sides);
    const matrix=new THREE.Matrix4().compose(start.add(end).multiplyScalar(.5),new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize()),new THREE.Vector3(1,1,1));
    this.transform(g,mat,matrix,tint);
  }
  finish(){
    for(const {m,list} of this.bins.values()){
      const geo=mergeGeometries(list);const obj=new THREE.Mesh(geo,m);
      obj.castShadow=m!==this.m.grass&&m!==this.m.stains&&m!==this.m.wet;obj.receiveShadow=true;this.scene.add(obj);
      for(const g of list)g.dispose();
    }this.bins.clear();
  }
}
