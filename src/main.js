import * as T from 'three';
import classicSource from '../legacy/ECHOFALL.html';
import {GameScene} from './scene.js';
import {FieldAudio} from './audio.js';
import {renderPanel,drawTuner} from './panels.js';
import {objective,region,sheltered} from './district.js';
import {newGame,step,ping,interact,targetInReach,discharge,useItem,discard,craft,finish,attune,environment,staminaMax} from './simulation.js';
import {weapons,fire,reload,equip} from './combat.js';
import {vaultTarget} from './physics.js';
import {relativeBearing} from './listeners.js';
import {replay} from './echo-clone.js';
import {encode,decode,saveSlot,loadSlot,getPrefs,putPrefs} from './persistence.js';

const el=id=>document.getElementById(id),canvas=el('world'),audio=new FieldAudio();
let storage;try{storage=window.localStorage;}catch{storage=null;}
const ui={state:newGame(),prefs:getPrefs(storage),screen:'title',playing:false,side:false,pin:null,filter:'All',item:'rifle',dial:86.7,saveOK:true};
let scene=null,building=null,loaded=null,captionAt=0,captionPriority=0,noticeTimer=0,last=0,acc=0,lastSave=0,toggledCrouch=false,
  jump=false,drag=false,dragStart=null,yawDelta=0,pitchDelta=0,lastHUD=0,starting=false;
let primaryDown=false,dragged=false,shotPending=false,aimHeld=false,aimToggle=false,hitUntil=0;
let restoreMouseLook=false,releasingMouse=false;
const keys=new Set(),markPoint=new T.Vector3();
function notice(message){el('notice').textContent=message;el('notice').hidden=false;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>el('notice').hidden=true,3100);}
function caption(title,text,priority=1,duration=3.8){
  if(!text)return;if(ui.state.time<captionAt&&captionPriority>priority)return;
  captionPriority=priority;captionAt=ui.state.time+duration;el('radioTitle').textContent=title;el('radioText').textContent=text;el('radioCaption').hidden=false;
}
function save(){ui.saveOK=saveSlot(storage,ui.state);return ui.saveOK;}
function gameEvent(type,detail){
  if(type==='save'){save();return;}
  if(type==='lore'){audio.play('ping');openPanel('memory');return;}
  if(type==='decision'||type==='tune'){openPanel(type);return;}
  if(type==='shot')detail.inside=sheltered(ui.state.player.x,ui.state.player.z,ui.state.player.y);
  audio.play(type,detail);scene?.action(type,detail);
  if(type==='shot'){
    if(detail.hit){
      el('hitMarker').hidden=false;el('hitMarker').classList.toggle('kill',detail.killed);
      hitUntil=ui.state.time+(detail.killed?.40:.16);
      if(detail.killed)caption('Machine down','Press E near the wreck to take ammo.',3,3);
    }return;
  }
  if(type==='incoming'){
    const from={left:'on your left',right:'on your right',ahead:'ahead',behind:'behind you'}[detail.direction];
    caption('Radio warning','Machine '+from+'. Click to shoot.',4,3.4);return;
  }
  if(type==='charge'){caption('Watch out',detail,4,1.7);return;}
  if(type==='ending'){openPanel('ending');return;}
  if(type==='hit'||type==='recover'){el('damageFlash').style.opacity='.75';setTimeout(()=>el('damageFlash').style.opacity='0',140);}
  const title={discover:'Atlas updated',mission:'Haven dispatch',alert:'Receiver warning',hint:'Field receiver',recover:'Safety beacon',
    use:'Field kit',loot:'Signal cache',craft:'Ivo’s workshop',ping:'Echo Sight',clone:'Echo Clone',ghostArc:'Echo Clone',arc:'Nova circuit',hit:'Field condition'};
  if(title[type])caption(title[type],detail,type==='mission'||type==='recover'?3:type==='discover'?0:2,type==='mission'?5:3);
}
function resetInput(){keys.clear();primaryDown=false;dragged=false;shotPending=false;aimHeld=false;aimToggle=false;drag=false;dragStart=null;jump=false;yawDelta=0;pitchDelta=0;acc=0;}
function release(){
  if(document.pointerLockElement!==canvas)return;
  releasingMouse=true;document.exitPointerLock?.();
}
function capture(){
  if(ui.screen!=='game'||document.pointerLockElement===canvas||!canvas.requestPointerLock)return;
  try{const p=canvas.requestPointerLock();p?.catch?.(()=>{});}catch{}
}
function openPanel(name){
  if(ui.screen==='loading'||ui.screen==='classic')return;
  if(ui.screen==='game')restoreMouseLook=document.pointerLockElement===canvas;
  if(name==='pack'&&ui.screen!=='pack'){ui.item=ui.state.arms.equipped;ui.filter='All';}
  ui.screen=name;el('titleScreen').inert=true;el('hud').hidden=true;resetInput();release();audio.pause();el('panel').hidden=false;el('closePanel').hidden=name==='error';
  renderPanel(ui);el('closePanel').focus({preventScroll:true});
}
function resume(lock=true){
  if(!ui.playing){title();return;}
  ui.screen='game';el('panel').hidden=true;el('titleScreen').hidden=true;el('hud').hidden=false;resetInput();
  el('closePanel').hidden=false;canvas.focus({preventScroll:true});audio.unlock();if(lock)capture();last=performance.now()/1000;
}
function title(){
  if(ui.playing&&ui.screen!=='error')save();
  ui.playing=false;ui.screen='title';el('titleScreen').inert=false;resetInput();release();audio.pause();el('panel').hidden=true;el('hud').hidden=true;el('titleScreen').hidden=false;
  el('beginText').textContent=loadSlot(storage)?'Continue expedition':'Begin expedition';el('begin').focus({preventScroll:true});
}
async function start(record=null){
  if(starting)return;starting=true;ui.screen='loading';resetInput();el('panel').hidden=true;el('loading').hidden=false;
  audio.unlock();audio.setVolume(ui.prefs.volume);
  try{
    await document.fonts.ready;
    if(!scene){if(!building)building=(async()=>{await new Promise(r=>requestAnimationFrame(r));const s=new GameScene(canvas,ui.prefs);await s.ready;return s;})();scene=await building;}
    ui.state=record??newGame();ui.playing=true;ui.side=false;ui.pin=null;toggledCrouch=ui.state.player.crouched;lastSave=ui.state.time;
    scene.eyeHeight=toggledCrouch?.98:1.61;scene.lastShadow=-100;hitUntil=0;el('hitMarker').hidden=true;el('radioCaption').hidden=true;captionAt=0;captionPriority=0;
    scene.apply(ui.prefs);scene.render(ui.state,0);el('loading').hidden=true;resume(false);save();drawHUD();
    caption('Captain Mira / Haven radio',record?'You’re back in Lowwater. Your task is on the left.':'“Look for the orange door. I left the tape on my desk.”',2,7);
  }catch(err){
    console.error('Lowwater renderer:',err);building=null;ui.playing=false;ui.screen='title';el('loading').hidden=true;openPanel('error');
  }finally{starting=false;}
}
function showClassic(){
  if(ui.playing)save();ui.screen='classic';resetInput();release();audio.pause();el('panel').hidden=true;el('classic').hidden=false;
  const iframe=document.createElement('iframe');iframe.title='ECHOFALL — The Shattered Atlas, original campaign';iframe.allow='autoplay; fullscreen';iframe.srcdoc=classicSource;
  el('classic').append(iframe);iframe.focus();
}
function exportSave(){
  const s=ui.playing?ui.state:loadSlot(storage);if(!s){notice('No expedition to export yet.');return;}
  const a=document.createElement('a'),url=URL.createObjectURL(new Blob([encode(s)],{type:'application/json'}));
  a.href=url;a.download='ECHO-FALL-Lowwater-save.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
}
function perform(action){
  const s=ui.state;
  if(action==='resume'||action==='back'){if(action==='back'&&ui.playing)openPanel('pause');else resume();return;}
  if(action==='title'){title();return;}
  if(action==='classic'){showClassic();return;}
  if(action==='restart'){openPanel('restart');return;}
  if(action==='fresh'){start(null);return;}
  if(action==='save'){notice(save()?'Field record saved.':'Browser storage is unavailable. Export your save file.');return;}
  if(action==='load'){const old=loadSlot(storage);if(old)start(old);else notice('No saved field record found.');return;}
  if(action==='export'){exportSave();return;}
  if(action==='import'){el('importFile').click();return;}
  if(action==='acceptImport'&&loaded){const old=loaded;loaded=null;start(old);return;}
  if(action==='fullscreen'){try{const p=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();p?.catch(()=>notice('Full screen is unavailable in this window.'));}catch{notice('Full screen is unavailable in this window.');}return;}
  if(action==='lock'){if(attune(s,ui.dial,gameEvent))audio.play('mission');return;}
  if(action==='broadcast'||action==='archive'){finish(s,action,gameEvent);return;}
  if(action.startsWith('equip-')){if(equip(s,action.slice(6)))save();renderPanel(ui);return;}
  if(action==='clearPin'){ui.pin=null;}
  if(action==='trackSide'||action==='trackMain'){ui.side=action==='trackSide';ui.pin=null;notice(ui.side?'Tracking Mara’s roll call.':'Tracking the main transmission.');}
  if(action==='use')notice(useItem(s,ui.item,gameEvent)?'Supply applied.':'Condition already full.');
  if(action==='discard')discard(s,ui.item,gameEvent);
  if(action.startsWith('craft-'))craft(s,action.slice(6),gameEvent);
  renderPanel(ui);
}
document.addEventListener('click',e=>{
  const btn=e.target.closest?.('button');if(!btn)return;
  if(btn.dataset.open){if(ui.screen==='game')save();openPanel(btn.dataset.open);}
  else if(btn.dataset.act)perform(btn.dataset.act);
  else if(btn.dataset.filter){ui.filter=btn.dataset.filter;renderPanel(ui);}
  else if(btn.dataset.item){ui.item=btn.dataset.item;renderPanel(ui);}
});
el('begin').onclick=()=>start(loadSlot(storage));el('classicBtn').onclick=showClassic;
el('closeClassic').onclick=()=>{el('classic').querySelector('iframe')?.remove();el('classic').hidden=true;ui.playing=false;title();};
el('closePanel').onclick=()=>resume();
el('importFile').onchange=async e=>{
  const file=e.target.files[0];e.target.value='';if(!file)return;
  try{loaded=file.size<100000?decode(await file.text()):null;}catch{loaded=null;}
  if(!loaded){notice('This is not a valid Lowwater save. Your current record is intact.');return;}
  openPanel('importConfirm');
};
function applyPrefs(){
  document.body.classList.toggle('noMotion',!ui.prefs.motion);audio.setVolume(ui.prefs.volume);
}
document.addEventListener('input',e=>{
  const node=e.target,id=node.dataset.pref;
  if(node.id==='dial'){ui.dial=Number(node.value);drawTuner(ui.dial);audio.tone(290+Math.abs(ui.dial-88.4)*44,290,.12,.12);return;}
  if(!id)return;
  ui.prefs[id]=node.type==='range'?Number(node.value):node.type==='checkbox'?node.checked:node.value;
  if(el(id+'Out'))el(id+'Out').value=Math.round(ui.prefs[id]*100)+'%';
  putPrefs(storage,ui.prefs);applyPrefs();if(id==='quality')scene?.apply(ui.prefs);
});
addEventListener('resize',()=>{scene?.resize();if(ui.screen==='map')renderPanel(ui);});
function turn(dx,dy){
  const sensitivity=ui.prefs.sensitivity*.0021*((aimHeld||aimToggle)?.60:1);yawDelta+=dx*sensitivity;pitchDelta-=dy*sensitivity*(ui.prefs.invert?-1:1);
}
canvas.addEventListener('pointerdown',e=>{
  if(ui.screen!=='game')return;canvas.focus({preventScroll:true});
  if(e.button===2){e.preventDefault();aimHeld=true;return;}
  if(e.button!==0)return;
  primaryDown=true;dragged=false;
  if(document.pointerLockElement===canvas){shotPending=true;return;}
  drag=true;dragStart={x:e.clientX,y:e.clientY,travel:0};capture();
});
addEventListener('pointerup',e=>{
  if(e.button===2){aimHeld=false;return;}
  if(e.button!==0)return;
  if(ui.screen==='game'&&primaryDown&&drag&&!dragged)shotPending=true;
  primaryDown=false;drag=false;dragStart=null;
});
addEventListener('mousemove',e=>{
  if(ui.screen!=='game')return;
  if(document.pointerLockElement===canvas)turn(e.movementX,e.movementY);
  else if(drag&&dragStart){
    const dx=e.clientX-dragStart.x,dy=e.clientY-dragStart.y;dragStart.travel+=Math.hypot(dx,dy);
    dragged=dragged||dragStart.travel>4;turn(dx,dy);dragStart.x=e.clientX;dragStart.y=e.clientY;
  }
});
canvas.addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('pointerlockchange',()=>{
  if(document.pointerLockElement===canvas){releasingMouse=false;if(primaryDown&&drag&&!dragged)shotPending=true;drag=false;dragStart=null;return;}
  if(releasingMouse){releasingMouse=false;return;}
  if(ui.screen==='game'){save();openPanel('pause');}
});
const actionScreens={KeyB:'pack',KeyI:'pack',KeyM:'map',KeyJ:'journal',KeyP:'pause',Escape:'pause'};
addEventListener('keydown',e=>{
  if(ui.screen==='classic'||ui.screen==='loading'||e.metaKey||e.altKey)return;
  if(ui.screen!=='game'){
    if((e.code==='Escape'||(ui.playing&&actionScreens[e.code]===ui.screen))&&!e.repeat&&ui.screen!=='title'){
      e.preventDefault();resume(restoreMouseLook&&e.code!=='Escape');
    }return;
  }
  const isControl=/^(Arrow|Page|Space|Shift|Control|Key[WASDEQFVCILMJPBRKZ]|Digit[12]|Escape)/.test(e.code);
  if(isControl)e.preventDefault();keys.add(e.code);if(e.repeat)return;
  if(actionScreens[e.code]){save();openPanel(actionScreens[e.code]);return;}
  const s=ui.state;
  switch(e.code){
    case 'Space':jump=true;break;
    case 'KeyC':toggledCrouch=!toggledCrouch;break;
    case 'KeyK':shotPending=true;break;
    case 'KeyZ':aimToggle=!aimToggle;break;
    case 'KeyR':reload(s,gameEvent);break;
    case 'KeyQ':ping(s,gameEvent);break;
    case 'KeyF':replay(s,gameEvent);break;
    case 'KeyV':discharge(s,gameEvent);break;
    case 'KeyE':interact(s,gameEvent);break;
    case 'KeyL':s.lamp=!s.lamp;gameEvent('hint','Field lamp '+(s.lamp?'on':'off'));break;
    case 'Digit1':if(!useItem(s,'patch',gameEvent))gameEvent('hint','No dressing needed or available');break;
    case 'Digit2':if(!useItem(s,'tea',gameEvent))gameEvent('hint','No flask needed or available');break;
  }
});
addEventListener('keyup',e=>keys.delete(e.code));
function suspend(){if(ui.screen==='game'){save();openPanel('pause');}}
addEventListener('blur',suspend);document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();});
addEventListener('pagehide',()=>{if(ui.playing)save();});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();if(ui.playing)save();suspend();notice('Graphics paused. Reload the game to restore the receiver.');});
function tracked(){
  if(ui.pin)return {...ui.pin,label:'Custom map bearing'};
  if(ui.side&&!ui.state.pack.note)return {x:-32,z:-42,label:'Find Mara’s list in the woods',detail:'Press Q at the pile of stones.'};
  if(ui.state.ending&&ui.state.pack.note)return null;
  return objective(ui.state);
}
function drawHUD(){
  const s=ui.state,p=s.player,env=environment(s.time),target=tracked();
  const bearing=(p.yaw*180/Math.PI%360+360)%360;
  const cardinal=['N','NE','E','SE','S','SW','W','NW'][Math.round(bearing/45)%8];
  el('bearing').textContent=cardinal+'   '+String(Math.round(bearing)%360).padStart(3,'0')+'°';
  const marker=el('worldmark'),pip=el('bearingMark');marker.hidden=true;pip.hidden=!target;
  if(target){
    const dx=target.x-p.x,dz=target.z-p.z,angle=Math.atan2(dx,-dz)-p.yaw,delta=Math.atan2(Math.sin(angle),Math.cos(angle));
    pip.style.left=Math.max(3,Math.min(97,50+delta*38))+'%';
    const d=Math.round(Math.hypot(dx,dz));let y=1.9;if(target.site==='relay'&&p.z< -22)y=-1.9;
    markPoint.set(target.x,y,target.z).project(scene.camera);
    if(d>3&&markPoint.z<1&&markPoint.z>0&&Math.abs(markPoint.x)<.88&&Math.abs(markPoint.y)<.78){
      marker.hidden=false;marker.style.left=(markPoint.x*.5+.5)*100+'%';marker.style.top=(-markPoint.y*.5+.5)*100+'%';marker.querySelector('small').textContent=d+' m';
    }
  }
  el('hudMission').textContent=target?.site==='relay'&&p.y< -1?'Use the radio at the back':target?.label??'Explore Lowwater';
  const hint=!target?'Both tasks are complete.':target.site==='bridge'?'Stand at the gap. The bridge lasts a few seconds.':target.site==='relay'?(p.y< -1?'Walk up to the radio and press E.':'In the woods, follow the ramp underground.'):target.detail??'Follow the marker.';
  el('hudInstruction').textContent=hint;
  const threat=s.listeners.filter(w=>w.hp>0&&w.mode==='chase'&&!w.stun)
    .map(w=>({w,d:Math.hypot(w.x-p.x,w.z-p.z)})).filter(v=>v.d<28).sort((a,b)=>a.d-b.d)[0];
  const warning=el('threat');warning.hidden=!threat;
  if(threat){const dir={left:'to your left',right:'to your right',behind:'behind you',ahead:'ahead'}[relativeBearing(p,threat.w)];
    warning.classList.toggle('close',threat.d<4);warning.querySelector('span').textContent=(threat.w.windup?'About to strike':'Machine '+dir)+' · '+Math.round(threat.d)+' m';}
  const hh=Math.floor(env.hour),mm=Math.floor((env.hour-hh)*60);
  el('hudRegion').textContent=region(p.x,p.z,p.y)+' · '+String(hh).padStart(2,'0')+':'+String(mm).padStart(2,'0')+' · '+env.weather;
  for(const [id,val,max] of [['hp',p.health,100],['st',p.stamina,staminaMax(s)],['heat',p.warmth,100]]){
    el(id+'Bar').max=max;el(id+'Bar').value=val;el(id+'Val').textContent=Math.round(val);
  }
  const obj=targetInReach(s),vault=!obj&&p.running&&vaultTarget(s);
  el('interact').hidden=!obj&&!vault;el('interact').querySelector('kbd').textContent=obj?'E':'Space';
  if(obj||vault)el('interact').querySelector('span').textContent=obj?obj.title:'Vault over';
  el('receiverStatus').textContent=s.echo.left>0?'Echo return · '+Math.ceil(s.echo.left)+' s':s.echo.cooldown>0?'Receiver winding':'Echo Sight ready';
  const a=s.arms,g=weapons[a.equipped];
  el('weaponName').textContent=g.name;
  el('ammoCount').textContent=g.capacity?a.mag[a.equipped]:s.pack.cell;
  el('ammoReserve').textContent=g.capacity?'/ '+a.reserve:'charges';
  el('reloadHelp').textContent=a.reloading?'Reloading…':g.capacity&&a.mag[a.equipped]===0?(a.reserve?'R · Reload':'Find more ammo'):'';
  el('cellStatus').textContent='Q SCAN   F CLONE   V STUN ×'+s.pack.cell;
  el('sight').classList.toggle('aim',!!g.capacity&&(aimHeld||aimToggle));
  if(s.time>=hitUntil)el('hitMarker').hidden=true;
  el('helpStrip').textContent=s.time<60?'WASD move  ·  Click fire  ·  Right-click aim  ·  R reload  ·  E use  ·  B inventory':'';
  if(s.time>=captionAt)el('radioCaption').hidden=true;
  audio.ambient(s,env,sheltered(p.x,p.z,p.y));
}
function frame(ms){
  requestAnimationFrame(frame);const now=ms/1000,dt=Math.min(.16,Math.max(0,now-last));last=now;
  if(ui.screen!=='game'||!scene)return;
  const s=ui.state,p=s.player,arrows=ui.prefs.layout==='arrows',k=code=>Number(keys.has(code));
  p.yaw+=yawDelta+dt*1.75*(arrows?k('KeyD')-k('KeyA'):k('ArrowRight')-k('ArrowLeft'));yawDelta=0;
  p.pitch=Math.max(-1.37,Math.min(1.37,p.pitch+pitchDelta+dt*1.25*(k('PageUp')-k('PageDown'))));pitchDelta=0;
  const input={forward:Math.max(k('ArrowUp'),k('KeyW'))-Math.max(k('ArrowDown'),k('KeyS')),
    side:arrows?k('ArrowRight')-k('ArrowLeft'):k('KeyD')-k('KeyA'),crouch:toggledCrouch||keys.has('ControlLeft')||keys.has('ControlRight'),
    sprint:!(aimHeld||aimToggle)&&(keys.has('ShiftLeft')||keys.has('ShiftRight')),jump};
  acc+=dt;while(acc>=1/60){
    const id=s.arms.equipped,auto=weapons[id].automatic&&((primaryDown&&!drag)||keys.has('KeyK'));
    if(shotPending||auto){if(id==='receiver')discharge(s,gameEvent);else fire(s,gameEvent);shotPending=false;}
    step(s,input,1/60,gameEvent);acc-=1/60;input.jump=false;jump=false;
  }
  scene.render(s,dt,aimHeld||aimToggle);
  if(now-lastHUD>.10){drawHUD();lastHUD=now;}
  if(s.time-lastSave>=18){save();lastSave=s.time;}
}
const wave=document.querySelector('.wave');
for(const [i,h] of [3,6,10,7,17,10,20,11,5,12,19,8,15,8,5,3].entries()){const a=document.createElement('i');a.style.height=h+'px';a.style.animationDelay=(-i*.17)+'s';wave.append(a);}
applyPrefs();title();requestAnimationFrame(frame);
