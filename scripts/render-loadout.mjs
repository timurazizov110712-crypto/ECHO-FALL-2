// Bake catalogue views from the same models the player carries. Requires local Chrome.
import {build} from 'esbuild';
import {chromium} from 'playwright-core';
import {writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const studio=await build({stdin:{contents:`
  import * as T from 'three';
  import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
  import {fieldWeapon} from './src/view-gear.js';
  import {receiver} from './src/models.js';
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
  renderer.setSize(640,288);renderer.setClearColor(0,0);renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.28;
  const scene=new T.Scene(),pmrem=new T.PMREMGenerator(renderer);
  scene.environment=pmrem.fromScene(new RoomEnvironment(),.04).texture;
  scene.add(new T.HemisphereLight(0xffebcb,0x879eac,2));
  const light=new T.DirectionalLight(0xffdaad,3.8);light.position.set(2.7,3,1.2);scene.add(light);
  const rim=new T.DirectionalLight(0xc3e5f5,3);rim.position.set(-2,2,-3);scene.add(rim);
  window.gearImage=id=>{
    const tool=id==='receiver',model=tool?receiver(false):fieldWeapon(id,false).group;
    const bounds=new T.Box3().setFromObject(model),center=bounds.getCenter(new T.Vector3());model.position.sub(center);
    scene.add(model);
    const camera=new T.OrthographicCamera(-1,1,1,-1,.01,12);
    camera.position.copy(tool?new T.Vector3(.48,.24,1.55):new T.Vector3(1.6,.54,.45));
    camera.lookAt(0,0,0);camera.updateMatrixWorld();model.updateMatrixWorld();
    const extent=new T.Box3(),v=new T.Vector3();
    model.traverse(mesh=>{if(!mesh.isMesh)return;const points=mesh.geometry.attributes.position;
      for(let i=0;i<points.count;i++){v.fromBufferAttribute(points,i).applyMatrix4(mesh.matrixWorld).applyMatrix4(camera.matrixWorldInverse);extent.expandByPoint(v);}
    });
    const mid=extent.getCenter(new T.Vector3()),size=extent.getSize(new T.Vector3()),aspect=640/288;
    const half=Math.max(size.y,size.x/aspect)*.56;
    camera.left=mid.x-half*aspect;camera.right=mid.x+half*aspect;camera.top=mid.y+half;camera.bottom=mid.y-half;
    camera.updateProjectionMatrix();renderer.render(scene,camera);scene.remove(model);
    return renderer.domElement.toDataURL('image/webp',.94).split(',')[1];
  };
`,resolveDir:root},bundle:true,minify:true,write:false,loader:{'.webp':'dataurl','.efm':'binary'}});
const executablePath=process.env.CHROME_PATH||(process.platform==='darwin'?'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome':'/usr/bin/chromium');
const browser=await chromium.launch({executablePath,args:process.platform==='darwin'?[]:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
  const page=await browser.newPage();await page.addScriptTag({content:studio.outputFiles[0].text});
  for(const id of ['rifle','pistol','receiver']){
    const data=await page.evaluate(id=>window.gearImage(id),id);
    await writeFile(new URL('../assets/loadout-'+id+'.webp',import.meta.url),Buffer.from(data,'base64'));
  }
}finally{await browser.close();}
