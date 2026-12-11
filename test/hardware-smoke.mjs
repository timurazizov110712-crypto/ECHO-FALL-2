// Uses an isolated Chrome profile and the DevTools pipe; never opens the user's profile.
import {spawn} from 'node:child_process';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {once} from 'node:events';
const file=process.argv[2];
if(!file)throw Error('Pass a standalone game HTML file as the argument.');
const profile=await mkdtemp(path.join(tmpdir(),'echo-fall-gpu-'));
const chrome=process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const proc=spawn(chrome,['--headless=new','--enable-gpu','--no-first-run','--disable-background-networking','--disable-sync',
  '--disable-extensions','--disable-default-apps','--remote-debugging-pipe','--window-size=1440,900','--user-data-dir='+profile],
  {stdio:['ignore','ignore','ignore','pipe','pipe']});
let id=0,buffer=Buffer.alloc(0),session;const pending=new Map(),errors=[];
function send(method,params={},sessionId){
  return new Promise((resolve,reject)=>{
    const n=++id;pending.set(n,{resolve,reject});
    proc.stdio[3].write(JSON.stringify({id:n,method,params,sessionId})+'\0');
  });
}
proc.stdio[4].on('data',data=>{
  buffer=Buffer.concat([buffer,data]);let cut;
  while((cut=buffer.indexOf(0))>=0){
    const msg=JSON.parse(buffer.subarray(0,cut).toString());buffer=buffer.subarray(cut+1);
    if(msg.method==='Runtime.exceptionThrown')errors.push(msg.params.exceptionDetails?.exception?.description||msg.params.exceptionDetails.text);
    const q=pending.get(msg.id);if(q){pending.delete(msg.id);if(msg.error)q.reject(Error(msg.error.message));else q.resolve(msg.result);}
  }
});
proc.once('exit',()=>{for(const {reject} of pending.values())reject(Error('Test browser exited'));pending.clear();});
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function evaluate(expression){const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true,userGesture:true},session);
  if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;}
async function until(expression){
  for(let i=0;i<130;i++){if(await evaluate(expression))return;await wait(180);}throw Error('Timed out: '+expression+' '+errors.join(' '));
}
const key=(type,code,key)=>send('Input.dispatchKeyEvent',{type,code,key},session);
const timeout=setTimeout(()=>proc.kill('SIGKILL'),90000);
try{
  const {targetId}=await send('Target.createTarget',{url:'about:blank'});session=(await send('Target.attachToTarget',{targetId,flatten:true})).sessionId;
  await send('Runtime.enable',{},session);await send('Page.enable',{},session);
  await send('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false},session);
  await send('Page.navigate',{url:pathToFileURL(path.resolve(file)).href},session);
  await until('document.readyState==="complete"&&!!document.querySelector("#begin")');
  await evaluate('document.querySelector("#begin").click()');await until('!document.querySelector("#hud").hidden');
  async function measure(location,actions){
    await wait(600);
    await evaluate('window.efFrames=[];window.efMeasure=true;(function sample(t){if(window.efMeasure){window.efFrames.push(t);requestAnimationFrame(sample)}})(performance.now())');
    await actions();
    const result=await evaluate(`(()=>{efMeasure=false;const c=document.querySelector('#world'),gl=c.getContext('webgl2'),ext=gl.getExtension('WEBGL_debug_renderer_info');
      const ms=efFrames.slice(1).map((v,i)=>v-efFrames[i]).slice(2).sort((a,b)=>a-b);
      return {renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),resolution:[c.width,c.height],
      samples:ms.length,medianFrameMs:+ms[Math.floor(ms.length*.5)].toFixed(2),p95FrameMs:+ms[Math.floor(ms.length*.95)].toFixed(2),
      averageFPS:+(1000*ms.length/ms.reduce((a,b)=>a+b,0)).toFixed(1)};})()`);
    return {location,...result};
  }
  const tap=async(code,keyName)=>{await key('keyDown',code,keyName);await key('keyUp',code,keyName);};
  await tap('KeyB','b');await until('document.querySelector("#panelHeading")?.textContent==="Inventory"');
  await evaluate(`document.querySelector('[data-item="pistol"]').click();document.querySelector('[data-act="equip-pistol"]').click()`);
  await tap('KeyB','b');await until('!document.querySelector("#hud").hidden');
  const street=await measure('Workers’ row, moving and firing',async()=>{
    await key('keyDown','KeyW','w');await wait(1800);await key('keyUp','KeyW','w');
    await tap('KeyK','k');await until('document.querySelector("#ammoCount").textContent==="5"');
    await tap('KeyR','r');await until('document.querySelector("#ammoCount").textContent==="6"');
    await key('keyDown','KeyQ','q');await key('keyUp','KeyQ','q');
    await key('keyDown','ArrowRight','ArrowRight');await wait(1300);await key('keyUp','ArrowRight','ArrowRight');
    await key('keyDown','KeyF','f');await key('keyUp','KeyF','f');await wait(4700);
  });
  await key('keyDown','KeyP','p');await key('keyUp','KeyP','p');await until('document.querySelector("#panelHeading")?.textContent==="Signal held"');
  const saved=await evaluate('JSON.parse(localStorage.getItem("echofall.lowwater.save.2"))');
  if(!(saved.time>3&&saved.player.z<35&&saved.echo.elapsed>0&&saved.arms.reserve===29&&saved.arms.equipped==="pistol"))throw Error('Mac movement or save did not persist');
  await send('Page.reload',{},session);await until('document.querySelector("#beginText")?.textContent==="Continue expedition"');
  await evaluate('document.querySelector("#begin").click()');await until('!document.querySelector("#hud").hidden');
  async function importView(x,y,z,time,yaw,raidWait=16){
    const fixture={...saved,time,raid:{round:0,away:0,wait:raidWait},player:{...saved.player,x,y,z,yaw,pitch:0},collected:['reel'],pack:{...saved.pack,reel:1},crossed:true,lamp:y<0};
    await key('keyDown','KeyP','p');await key('keyUp','KeyP','p');await until('document.querySelector("#panelHeading")?.textContent==="Signal held"');
    await evaluate('(()=>{const input=document.querySelector("#importFile"),dt=new DataTransfer();dt.items.add(new File(['+JSON.stringify(JSON.stringify(fixture))+'],"profile.json",{type:"application/json"}));input.files=dt.files;input.dispatchEvent(new Event("change",{bubbles:true}));})()');
    await until(`!!document.querySelector('[data-act="acceptImport"]')`);
    await evaluate(`document.querySelector('[data-act="acceptImport"]').click()`);await until('!document.querySelector("#hud").hidden&&document.querySelector("#panel").hidden');
  }
  await importView(2,0,-36,104,-1.15,.1);
  await until('!document.querySelector("#threat").hidden');
  const forest=await measure('Fir reserve in rain with an approaching machine',async()=>{
    await key('keyDown','ArrowRight','ArrowRight');await wait(2400);await key('keyUp','ArrowRight','ArrowRight');await wait(3700);
  });
  await importView(20,-3.65,-44.5,530,0);
  const bunker=await measure('Lower relay after dark with lamp',async()=>{
    await key('keyDown','ArrowLeft','ArrowLeft');await wait(2100);await key('keyUp','ArrowLeft','ArrowLeft');await wait(3900);
  });
  if(errors.length)throw Error(errors.join('\n'));
  console.log(JSON.stringify({samples:[street,forest,bunker],launch:'local file',inventoryFireReloadAndHunter:'passed',scriptErrors:errors},null,2));
}finally{
  clearTimeout(timeout);const exit=proc.exitCode===null?once(proc,'exit'):Promise.resolve();
  if(proc.exitCode===null)proc.kill('SIGTERM');await exit;await rm(profile,{recursive:true,force:true,maxRetries:3});
}
