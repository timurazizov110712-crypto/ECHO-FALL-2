import * as T from 'three';
import {makeMaterials,paint} from './materials.js';
import {SurveyMesh} from './batch.js';
import {terrain} from './terrain.js';
import {siteDressing} from './site-dressing.js';
import {architecture} from './architecture.js';
import {receiver,listener,equipment,cloneMesh} from './models.js';
import {props,sheltered,rng} from './district.js';
import {riverLife} from './river-life.js';
import {fieldWeapon,shotEffects} from './view-gear.js';
import {weapons} from './combat.js';
import {environment} from './simulation.js';
import {deckLive,echoContains} from './physics.js';

function echoDeck(){
  const g=new T.Group(),lines=[],mat=new T.MeshBasicMaterial({color:0x63cab2,transparent:true,opacity:.24,depthWrite:false,side:T.DoubleSide});
  const deck=new T.Mesh(new T.BoxGeometry(4.2,.18,12),mat);deck.position.set(7,.01,-14);g.add(deck);
  function line(a,b){lines.push(...a,...b);}
  for(let z=-20;z<=-8;z+=.5)line([4.9,.12,z],[9.1,.12,z]);
  for(const x of [4.9,5.14,6.3,7.7,8.86,9.1])line([x,.12,-20],[x,.12,-8]);
  for(const x of [4.91,9.09]){
    line([x,1.18,-20],[x,1.18,-8]);line([x,.7,-20],[x,.7,-8]);
    for(let z=-20;z<=-8;z+=2)line([x,.12,z],[x,1.18,z]);
  }
  const geo=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(lines,3));
  g.add(new T.LineSegments(geo,new T.LineBasicMaterial({color:0x91ffe3,transparent:true,opacity:.83})));
  return g;
}
function river(scene,sky){
  const uniforms={clock:{value:0},day:{value:1},storm:{value:0},skyTex:{value:sky}};
  const mat=new T.ShaderMaterial({uniforms,fog:false,side:T.DoubleSide,
    vertexShader:`varying vec3 wp;void main(){vec4 p=modelMatrix*vec4(position,1.);wp=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader:`varying vec3 wp;uniform float clock;uniform float day;uniform float storm;
    uniform sampler2D skyTex;
    void main(){vec2 p=wp.xz;float t=clock;
      vec2 swell=vec2(cos(p.x*1.13+p.y*.81+t),sin(p.y*2.4-p.x*.55+t*1.55))*.045;
      vec2 ripples=vec2(sin(p.y*8.+p.x*2.3+t*3.1),cos(p.x*4.3-p.y*7.8+t*3.8))*(.012+.035*storm);
      vec3 n=normalize(vec3(swell.x+ripples.x,1.,swell.y+ripples.y));
      vec3 eye=normalize(cameraPosition-wp),ref=reflect(-eye,n);
      vec2 uv=vec2(atan(ref.z,ref.x)*.15915494+.5,asin(clamp(ref.y,-1.,1.))*.31830989+.5);
      vec3 sky=texture2D(skyTex,uv).rgb;
      float fres=.07+.81*pow(1.-clamp(dot(eye,n),0.,1.),3.);
      vec3 water=mix(vec3(.016,.048,.041),sky*vec3(.77,.86,.82),fres);
      float bank=smoothstep(5.65,6.06,abs(p.y+14.)+.12*sin(p.x*3.+t));
      water+=bank*vec3(.10,.13,.11);gl_FragColor=vec4(water*(.17+.83*day),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`});
  const surface=new T.Mesh(new T.PlaneGeometry(350,12.1),mat);surface.position.set(0,-2.55,-14);surface.rotation.x=-Math.PI/2;scene.add(surface);
  return uniforms;
}
function rainfall(scene){
  const r=rng(412),n=300,seed=new Float32Array(n*3),points=new Float32Array(n*6);
  for(let i=0;i<n;i++){seed[i*3]=(r()-.5)*22;seed[i*3+1]=r()*14;seed[i*3+2]=(r()-.5)*22;}
  const geo=new T.BufferGeometry(),attr=new T.BufferAttribute(points,3).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position',attr);const mat=new T.LineBasicMaterial({color:0xc6d5d2,transparent:true,opacity:.22,depthWrite:false});
  const lines=new T.LineSegments(geo,mat);lines.frustumCulled=false;scene.add(lines);
  return (p,t,amount)=>{
    lines.visible=amount>.04;if(!lines.visible)return;lines.position.set(p.x,p.y,p.z);geo.setDrawRange(0,Math.floor(n*amount)*2);
    for(let i=0;i<n;i++){
      const x=seed[i*3],y=(seed[i*3+1]+14-((t*11)%14))%14-1.9,z=seed[i*3+2];
      points.set([x,y,z,x-.067,y+.52,z+.015],i*6);
    }attr.needsUpdate=true;
  };
}
function shadowTexture(){
  return paint(64,64,c=>{const g=c.createRadialGradient(32,32,1,32,32,32);g.addColorStop(0,'rgba(0,0,0,.50)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(0,0,64,64);});
}
export class GameScene{
  constructor(canvas,settings){
    this.canvas=canvas;this.renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false});
    const renderer=this.renderer;renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;
    renderer.toneMappingExposure=1.08;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
    renderer.shadowMap.autoUpdate=false;renderer.autoClear=false;
    this.scene=new T.Scene();this.scene.fog=new T.FogExp2(0x9daea5,.008);
    this.camera=new T.PerspectiveCamera(69,1,.07,375);this.camera.rotation.order='YXZ';this.scene.add(this.camera);
    const {m,loading}=makeMaterials(renderer);this.ready=loading;this.materials=m;
    this.scene.background=m.skyMap;this.scene.environment=m.skyMap;this.scene.environmentIntensity=.65;this.scene.backgroundRotation.y=1.45;
    const origin={value:new T.Vector2()},radius={value:-100};this.scan={origin,radius};
    for(const material of Object.values(m)){
      if(!material.isMeshStandardMaterial)continue;
      material.onBeforeCompile=shader=>{
        shader.uniforms.echoOrigin=origin;shader.uniforms.echoRadius=radius;
        shader.vertexShader='varying vec3 surveyCoord;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n surveyCoord=(modelMatrix*vec4(transformed,1.)).xyz;');
        shader.fragmentShader='uniform vec2 echoOrigin;uniform float echoRadius;varying vec3 surveyCoord;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
          float echoDist=distance(surveyCoord.xz,echoOrigin);
          float echoBand=(1.0-smoothstep(.18,1.75,abs(echoDist-echoRadius)))*(1.0-smoothstep(29.,34.,echoDist));
          outgoingLight+=vec3(.09,.64,.47)*echoBand;
          #include <opaque_fragment>`);
      };
    }
    this.hemi=new T.HemisphereLight(0xe6eee3,0x788777,1.55);this.scene.add(this.hemi);
    this.sun=new T.DirectionalLight(0xffdfaa,2.35);this.sun.castShadow=true;this.sun.position.set(-48,45,-33);
    const sh=this.sun.shadow;Object.assign(sh.camera,{near:1,far:185,left:-39,right:39,top:39,bottom:-39});sh.camera.updateProjectionMatrix();
    sh.bias=-.0005;sh.normalBias=.11;sh.mapSize.set(1024,1024);this.scene.add(this.sun,this.sun.target);
    const lamp=new T.SpotLight(0xffe5b4,0,26,.59,.65,1.1);
    lamp.position.set(.13,-.12,-.1);lamp.target.position.set(.06,-.19,-8);this.camera.add(lamp,lamp.target);this.lamp=lamp;
    const roomLight=new T.PointLight(0xffc582,24,12,1.7);roomLight.position.set(20,-1.0,-45);this.scene.add(roomLight);
    const batch=new SurveyMesh(this.scene,m);terrain(batch);architecture(batch);siteDressing(batch);batch.finish();
    this.river=river(this.scene,m.skyMap);this.life=riverLife(this.scene);this.rain=rainfall(this.scene);this.bridge=echoDeck();this.scene.add(this.bridge);
    this.objects=new Map();this.returns=new Map();
    const returnMap=paint(64,64,c=>{c.strokeStyle='#a3ffdf';c.lineWidth=4;c.beginPath();c.moveTo(32,6);c.lineTo(55,32);c.lineTo(32,58);c.lineTo(9,32);c.closePath();c.stroke();c.fillStyle='#ceffeb';c.fillRect(29,29,6,6);});
    const returnMaterial=new T.SpriteMaterial({map:returnMap,transparent:true,depthTest:false,depthWrite:false,fog:false});
    for(const p of props){
      if(p.kind==='heater')continue;
      if(['cache','secret','reel'].includes(p.kind)){
        const mark=new T.Sprite(returnMaterial);mark.position.set(p.x,p.y+.75,p.z);mark.scale.setScalar(.68);
        mark.renderOrder=8;mark.visible=false;this.scene.add(mark);this.returns.set(p.id,mark);
      }
      const obj=equipment(p);obj.position.set(p.x,p.y,p.z);this.scene.add(obj);this.objects.set(p.id,obj);
    }
    this.actors=[listener(),listener(),listener()];const sm=new T.MeshBasicMaterial({map:shadowTexture(),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
    this.actors.forEach(a=>{a.g.scale.setScalar(1.12);a.g.traverse(o=>{o.castShadow=false;});this.scene.add(a.g);a.shadow=new T.Mesh(new T.PlaneGeometry(2.5,2.1),sm);a.shadow.rotation.x=-Math.PI/2;this.scene.add(a.shadow);});
    this.ghost=cloneMesh();this.scene.add(this.ghost);
    this.toolScene=new T.Scene();this.toolScene.environment=m.skyMap;this.toolScene.environmentIntensity=.65;this.toolCamera=new T.PerspectiveCamera(56,1,.01,3);
    this.toolScene.add(new T.HemisphereLight(0xf2f2de,0x6f7364,1.9));
    const key=new T.DirectionalLight(0xffe0ad,1.65);key.position.set(-2,3,2);this.toolScene.add(key);
    this.tool=receiver();this.tool.scale.setScalar(.80);this.toolScene.add(this.tool);this.eyeHeight=1.6;this.walkPhase=0;this.recoil=0;
    this.guns={rifle:fieldWeapon('rifle'),pistol:fieldWeapon('pistol')};
    for(const gun of Object.values(this.guns))this.toolScene.add(gun.group);
    this.fx=shotEffects(this.scene);this.aimBlend=0;this.flashLeft=0;
    const flare=paint(64,64,c=>{const grad=c.createRadialGradient(32,32,0,32,32,32);grad.addColorStop(0,'#fffada');grad.addColorStop(.20,'#ffd495');grad.addColorStop(.50,'rgba(255,154,71,.52)');grad.addColorStop(1,'rgba(255,151,67,0)');c.fillStyle=grad;c.fillRect(0,0,64,64);});
    this.flash=new T.Sprite(new T.SpriteMaterial({map:flare,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));this.toolScene.add(this.flash);
    this.night=new T.Color(0x283f4a);this.dawn=new T.Color(0xc1b6a3);this.day=new T.Color(0xb9c9c0);this.cloud=new T.Color(0x879a97);
    this.lastShadow=-100;this.fps=0;this.frameTime=0;this.frameCount=0;this.apply(settings);
  }
  apply(settings){
    this.settings=settings;
    this.renderer.shadowMap.enabled=settings.quality!=='low';this.renderer.shadowMap.needsUpdate=true;
    const ratio={low:.72,balanced:1,high:1.4}[settings.quality];this.renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,ratio));
    this.resize();
  }
  resize(){
    const w=innerWidth,h=innerHeight;this.renderer.setSize(w,h,false);
    for(const c of [this.camera,this.toolCamera]){c.aspect=w/h;c.updateProjectionMatrix();}
  }
  action(kind,detail){
    if(kind==='shot'){this.life.disturb(detail.origin.x,detail.origin.z,35);this.fx.trigger(detail);this.recoil=detail.weapon==='pistol'?1.0:.76;this.flashLeft=.062;return;}
    if((kind==='ping'||kind==='arc')&&this.player)this.life.disturb(this.player.x,this.player.z,24);
    if(['ping','arc','clone','land','hit','ghostArc'].includes(kind))this.recoil=(kind==='arc'?1:kind==='hit'?.7:.45);}
  render(s,dt,aiming=false){
    const p=s.player,t=s.time,env=environment(t),camera=this.camera,renderer=this.renderer;
    this.player=p;this.life.draw(s,dt);
    const vault=s.vault?Math.sin(Math.PI*s.vault.elapsed/.69):0;
    const speed=Math.hypot(p.vx,p.vz),move=Math.min(1,speed/3.6),motion=this.settings.motion?1:0;
    this.walkPhase+=dt*speed*1.85;this.recoil*=Math.exp(-dt*7);
    this.eyeHeight+=((p.crouched?.98:1.61)-this.eyeHeight)*(1-Math.exp(-dt*13));
    const bob=p.grounded?Math.sin(this.walkPhase*2)*.025*move*motion:0;
    camera.position.set(p.x,p.y+this.eyeHeight+bob,p.z);camera.rotation.set(p.pitch,-p.yaw,(Math.sin(this.walkPhase)*.005*move-vault*.034)*motion,'YXZ');
    const gun=this.guns[s.arms.equipped],ads=!!gun&&aiming&&!s.arms.reloading;
    this.aimBlend+=((ads?1:0)-this.aimBlend)*(1-Math.exp(-dt*14));
    this.materials.asphalt.roughness=.84-env.rain*.33;
    const desired=(p.running&&motion?73:69)-this.aimBlend*17;if(Math.abs(camera.fov-desired)>.04){camera.fov+=(desired-camera.fov)*(1-Math.exp(-dt*4));camera.updateProjectionMatrix();}
    this.scene.fog.color.copy(this.night).lerp(env.daylight<.6?this.dawn:this.day,env.daylight).lerp(this.cloud,env.rain*.35);
    this.scene.fog.density=.0068+env.rain*.004+(1-env.daylight)*.002;
    this.scene.backgroundIntensity=.16+1.00*env.daylight-env.rain*.09;
    this.hemi.intensity=.76+env.daylight*1.48;this.sun.intensity=.32+env.daylight*(2.55-env.rain*.95);this.scene.environmentIntensity=.16+env.daylight*.53;
    if(t<this.lastShadow||t-this.lastShadow>6||Math.hypot(p.x-this.sun.target.position.x,p.z-this.sun.target.position.z)>11){
      const x=Math.round(p.x/4)*4,z=Math.round(p.z/4)*4;
      this.sun.target.position.set(x,0,z);
      this.sun.position.set(x-48*Math.cos((env.hour-6)*Math.PI/12),28+36*env.daylight,z+31);
      renderer.shadowMap.needsUpdate=true;this.lastShadow=t;
    }
    this.lamp.intensity=s.lamp?18:0;
    this.river.clock.value=t;this.river.day.value=env.daylight;this.river.storm.value=env.rain;
    this.rain(p,t,sheltered(p.x,p.z,p.y)?0:env.rain);
    this.scan.origin.value.set(s.echo.x,s.echo.z);this.scan.radius.value=s.echo.left>0?Math.min(99,s.echo.elapsed*18):-100;
    this.bridge.visible=deckLive(s);if(this.bridge.visible)this.bridge.children[0].material.opacity=.21+Math.sin(t*(s.echo.left<2?12:3))*.08;
    for(const def of props){
      const a=this.objects.get(def.id);if(!a)continue;
      a.visible=!s.collected.includes(def.id)&&(def.kind!=='secret'||echoContains(s,def.x,def.z));
      const mark=this.returns.get(def.id);if(mark){
        const range=Math.hypot(s.echo.x-def.x,s.echo.z-def.z);
        mark.visible=a.visible&&echoContains(s,def.x,def.z)&&s.echo.elapsed*18>=range;
      }
      if(def.kind==='secret')a.rotation.y=t*.9;
    }
    this.actors.forEach((a,i)=>{
      const w=s.listeners[i];a.g.visible=a.shadow.visible=!!w;if(!w)return;
      const down=w.hp<=0?Math.min(1,w.age*3.8):0,folded=w.mode==='stunned'||w.mode==='quiet';
      const armed=w.windup>0,lean=armed?(1-w.windup/.72)*.35:0;
      a.g.position.set(w.x,w.y-down*.07,w.z);a.g.rotation.y=-w.yaw;
      a.body.position.y=down?-.60*down:folded?-.44:Math.sin(w.phase*2)*.048;
      a.body.rotation.set(lean+w.flinch*.95,0,down*.84+(folded?.2:Math.sin(w.phase)*.035));
      const warning=armed&&Math.sin(t*32)>0;
      a.sensor.color.setHex(w.hp<=0?0x233435:warning||w.flinch>0?0xffecb2:w.mode==='chase'?0xff5944:folded?0x4c8c8a:0xecad67);
      a.legs.forEach((l,j)=>{l.rotation.x=down||folded?(j<2?-.65:.58)*(down||1):Math.sin(w.phase+j*2.3)*.21;});
      a.shadow.position.set(w.x,w.y+.039,w.z);
    });
    this.ghost.visible=!!s.clone.ghost;if(s.clone.ghost){const g=s.clone.ghost;this.ghost.position.set(g.x,g.y,g.z);this.ghost.rotation.y=-g.yaw;}
    const aspect=camera.aspect;
    this.tool.position.set(Math.min(.35,aspect*.137)+Math.sin(this.walkPhase)*.006*move*motion,-.176+bob*.23+this.recoil*.016,-.54+this.recoil*.035);
    this.tool.rotation.set(-.17+this.recoil*.14,-.36,Math.sin(this.walkPhase)*.018*move*motion-.065);
    this.tool.visible=!gun;
    for(const [id,item] of Object.entries(this.guns))item.group.visible=id===s.arms.equipped;
    if(gun){
      const g=gun.group,a=this.aimBlend,hip=1-a,pull=this.recoil*motion;
      const load=s.arms.reloading?Math.sin(Math.PI*s.arms.reloading/weapons[s.arms.equipped].reload):0;
      g.position.set(hip*(Math.min(.30,aspect*.105)+Math.sin(this.walkPhase)*.005*move*motion),
        -.152*hip-gun.sightY*a+bob*.19*hip-load*.115-vault*.105*motion,-.41+.045*pull+.06*a);
      g.rotation.set(.022*hip+.065*pull-.43*load-vault*.23*motion,.115*hip+.26*load,-.035*hip-.39*load);
      this.flash.position.copy(gun.muzzle).applyEuler(g.rotation).add(g.position);this.flash.scale.setScalar(.118);
    }
    this.flash.visible=!!gun&&this.flashLeft>0;this.flashLeft=Math.max(0,this.flashLeft-dt);
    camera.updateMatrixWorld();this.fx.draw(dt,camera);
    renderer.clear();renderer.render(this.scene,camera);renderer.clearDepth();renderer.render(this.toolScene,this.toolCamera);
    this.frameCount++;
  }
}
