import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {props,objective,floorAt,sheltered} from '../src/district.js';
import {newGame,step,interact,targetInReach,ping,discharge,craft,finish,attune,epilogue,environment,staminaMax,rank,useItem,discard,packMass,capacity} from '../src/simulation.js';
import {replay} from '../src/echo-clone.js';
import {blocked,clearLine,distance,route,deckLive} from '../src/physics.js';
import {encode,decode,loadSlot,saveSlot,getPrefs,putPrefs} from '../src/persistence.js';
const dt=1/60;
function advance(s,seconds,input={},emit){for(let j=0;j<Math.ceil(seconds/dt);j++)step(s,input,dt,emit);}
function face(s,x,z){s.player.yaw=Math.atan2(x-s.player.x,s.player.z-z);s.player.pitch=-.16;}
function walk(s,x,z){
  const p=s.player;for(let i=0;i<1700;i++){
    if(Math.hypot(p.x-x,p.z-z)<.17){p.vx=p.vz=0;return;}
    face(s,x,z);step(s,{forward:1},dt);
  }assert.fail('Could not walk to '+[x,z]+' from '+[p.x,p.y,p.z]);
}
function aim(s,id){const obj=props.find(o=>o.id===id);face(s,obj.x,obj.z);assert.equal(targetInReach(s)?.id,id);}
const slot=()=>{const v=new Map();return {v,getItem:k=>v.get(k)??null,setItem:(k,x)=>v.set(k,x)};};
test('canonical campaign is preserved byte-for-byte, including the original save namespace',async()=>{
  const raw=await readFile(new URL('../legacy/ECHOFALL.html',import.meta.url));
  assert.equal(createHash('sha256').update(raw).digest('hex'),'fb65e90b74aca8947bd0ea2bf33682dc7510e438dafc56205ab7e9701e8a32ec');
  assert.match(raw.toString(),/echofall-save-v4/);
});
test('complete expedition on foot, including a real doorway, a temporary span and underground approach',()=>{
  const s=newGame();assert.equal(objective(s).site,'office');
  walk(s,-9,20);walk(s,-9,14.5);walk(s,-12.9,12);aim(s,'reel');assert.equal(interact(s),'reel');
  assert.equal(s.pack.reel,1);assert.equal(interact(s),null);assert.equal(objective(s).site,'bridge');
  walk(s,-9,14.5);walk(s,-9,19.1);walk(s,0,18.8);walk(s,7,-6.4);
  assert.equal(deckLive(s),false);assert.ok(ping(s));assert.ok(deckLive(s));
  walk(s,7,-22.2);assert.equal(s.crossed,true);assert.equal(s.checkpoint,'north');assert.equal(objective(s).site,'relay');
  walk(s,20,-22.15);walk(s,20,-36.8);assert.ok(s.player.y< -3.4);
  walk(s,20,-45.65);assert.ok(sheltered(s.player.x,s.player.z,s.player.y));aim(s,'console');
  assert.equal(interact(s),'tune');assert.equal(attune(s,86.3),false);assert.equal(finish(s,'broadcast'),false);assert.ok(attune(s,88.4));assert.equal(interact(s),'decision');const other=decode(encode(s));assert.ok(other);
  assert.equal(finish(s,'broadcast'),true);assert.ok(s.listeners.every(w=>w.mode==='quiet'));
  assert.equal(finish(s,'archive'),false);assert.equal(s.pack.reel,0);
  assert.equal(finish(other,'archive'),true);assert.ok(other.capacitor);assert.equal(other.ending,'archive');
  assert.notEqual(epilogue(s).title,epilogue(other).title);
});
test('solid facades block movement and sight while the office door admits both',()=>{
  assert.ok(blocked(-15,17.55,0,1.75));assert.equal(blocked(-9,17.5,0,1.75),false);
  assert.equal(clearLine({x:-15,y:1.5,z:19},{x:-15,y:1.5,z:15}),false);
  assert.equal(clearLine({x:-9,y:1.5,z:19},{x:-9,y:1.5,z:15}),true);
  const s=newGame();Object.assign(s.player,{x:-15,z:18.5,yaw:0});advance(s,1,{forward:1});
  assert.ok(s.player.z>17.8);assert.ok(s.player.z<18.1);
});
test('sprint, crouch, jump, stamina and shelter have distinct simulation effects',()=>{
  const a=newGame(),b=newGame();advance(a,1,{forward:1,sprint:true});advance(b,1,{forward:1,crouch:true});
  assert.ok(distance(a.player,newGame().player)>distance(b.player,newGame().player)*2);assert.ok(a.player.stamina<100);assert.ok(b.player.crouched);
  step(a,{jump:true},dt);advance(a,.22);assert.ok(a.player.y>.75);advance(a,1);assert.equal(a.player.y,0);assert.ok(a.player.grounded);
  a.player.warmth=30;Object.assign(a.player,{x:-10,z:12});a.time=90;advance(a,2);assert.ok(a.player.warmth>30);
  a.player.warmth=30;Object.assign(a.player,{x:6,z:42});advance(a,2);assert.ok(a.player.warmth<30);
  a.xp=70;assert.equal(staminaMax(a),115);assert.equal(rank(a),'Field operator');
});
test('a failed crossing returns to safety, retaining the reel and avoiding a death loop',()=>{
  const s=newGame();Object.assign(s.player,{x:7,z:-7,yaw:0});s.collected.push('reel');s.pack.reel=1;
  const events=[];for(let i=0;i<110&&!events.includes('recover');i++)step(s,{forward:1},dt,k=>events.push(k));
  assert.ok(events.includes('recover'));assert.equal(s.pack.reel,1);assert.ok(s.player.z>25);assert.ok(s.player.health>0&&s.player.health<100);
  s.player.health=0;step(s,{},dt);assert.equal(s.player.health,75);
});
test('signals obey range, expire, cool down and change the ears and eyes of patrols',()=>{
  const s=newGame();Object.assign(s.player,{x:7,z:-6.5});assert.ok(ping(s));assert.ok(deckLive(s));assert.equal(ping(s),false);
  assert.ok(s.signals.includes('yard-cache'));assert.ok(decode(encode(s)).signals.includes('yard-cache'));
  assert.equal(s.listeners[0].mode,'investigate');assert.equal(s.listeners[1].mode,'patrol');
  advance(s,10.2);assert.equal(deckLive(s),false);assert.ok(ping(s));s.echo.left=0;s.echo.cooldown=0;
  Object.assign(s.player,{x:-62,z:51});ping(s);assert.equal(deckLive(s),false);
});
test('listeners navigate around walls, pursue visible contacts, hurt and can be interrupted',()=>{
  const path=route({x:-20,z:12},{x:-4,z:12});assert.ok(path.length>7);assert.ok(path.every(p=>!blocked(p.x,p.z,0,1.25,.32)));
  const s=newGame(),w=s.listeners[0];Object.assign(s.player,{x:19,z:5.6});w.yaw=0;advance(s,.15);
  assert.equal(w.mode,'chase');assert.ok(w.windup>0);assert.equal(s.player.health,100);advance(s,.73);assert.equal(s.player.health,85);
  assert.ok(discharge(s));assert.equal(w.mode,'stunned');assert.equal(s.pack.cell,1);assert.equal(discharge(s),false);
  advance(s,2);assert.ok(w.stun>6);const hidden=newGame();
  Object.assign(hidden.player,{x:-15,z:18.6});Object.assign(hidden.listeners[0],{x:-15,z:16,yaw:Math.PI});
  discharge(hidden);assert.equal(hidden.listeners[0].stun,0);
});
test('four-second clone replays movement and a recorded arc, then releases its target',()=>{
  const s=newGame();assert.equal(replay(s),false);s.player.yaw=0;advance(s,2,{forward:1});const origin=s.clone.history[0];
  assert.ok(discharge(s));advance(s,2,{side:1});assert.ok(replay(s));assert.equal(replay(s),false);
  assert.ok(s.clone.ghost.frames.length>40);assert.ok(distance(s.clone.ghost,origin)<.7);
  const cues=[];advance(s,2.3,{},k=>cues.push(k));assert.ok(cues.includes('ghostArc'));assert.ok(distance(s.clone.ghost,origin)>4);
  advance(s,2);assert.equal(s.clone.ghost,null);assert.ok(s.clone.cooldown>0);
});
test('the optional roll call needs an echo, awards once and changes the delivered ending',()=>{
  const s=newGame();Object.assign(s.player,{x:-32,z:-40,yaw:0});assert.equal(targetInReach(s),null);
  ping(s);aim(s,'cairn');assert.equal(interact(s),'cairn');assert.equal(s.pack.note,1);assert.equal(interact(s),null);
  s.pack.reel=1;s.collected.push('reel');Object.assign(s.player,{x:20,z:-45.8,y:-3.65,yaw:0});face(s,20,-47.5);
  assert.ok(attune(s,88.4));assert.ok(finish(s,'archive'));assert.match(epilogue(s).text,/Emil/);assert.ok(decode(encode(s)).endedWithNames);
});
test('looting, capacity, crafting, progression and supplies transact exactly once',()=>{
  const s=newGame();Object.assign(s.player,{x:-15.9,z:13.5});aim(s,'desk-cache');assert.equal(interact(s),'desk-cache');assert.equal(s.pack.shard,2);
  assert.ok(craft(s,'capacitor'));assert.equal(craft(s,'capacitor'),false);assert.equal(s.pack.wire,0);assert.ok(ping(s));assert.equal(s.echo.left,17);
  s.pack.wire=1;s.pack.ceramic=1;assert.ok(craft(s,'cell'));assert.equal(s.pack.cell,3);
  assert.equal(useItem(s,'patch'),false);s.player.health=60;assert.ok(useItem(s,'patch'));assert.equal(s.player.health,95);
  s.player.warmth=16;assert.ok(useItem(s,'tea'));assert.equal(s.player.warmth,61);
  const full=newGame();full.pack.wire=19;assert.ok(packMass(full)<capacity);
  Object.assign(full.player,{x:-15.9,z:13.5});aim(full,'desk-cache');assert.equal(interact(full),null);assert.ok(!full.collected.includes('desk-cache'));
  assert.ok(discard(full,'wire'));full.pack.reel=1;assert.equal(discard(full,'reel'),false);
});
test('weather and lighting pass through mist, rain, daylight and night',()=>{
  const cycle=Array.from({length:1000},(_,i)=>environment(i));
  assert.ok(cycle.some(v=>v.daylight===0));assert.ok(cycle.some(v=>v.daylight===1));assert.ok(cycle.some(v=>v.weather==='Rain'));
  assert.ok(cycle.some(v=>v.weather==='Valley mist'));assert.equal(floorAt(20,-44),-3.65);assert.equal(floorAt(20,-23),0);
});
test('versioned save round trip, damaged slot fallback, portable files and blocked storage',()=>{
  const mem=slot(),s=newGame();s.xp=88;s.lamp=true;s.capacitor=true;s.listeners[0].stun=3;
  assert.ok(saveSlot(mem,s));s.xp=96;assert.ok(saveSlot(mem,s));assert.equal(loadSlot(mem).xp,96);
  mem.setItem('echofall.lowwater.save.2','{');assert.equal(loadSlot(mem).xp,88);
  const copy=decode(encode(s));assert.equal(copy.lamp,true);assert.equal(copy.capacitor,true);assert.equal(copy.listeners[0].stun,3);
  assert.equal(decode('{"version":4}'),null);assert.equal(decode('not json'),null);assert.equal(saveSlot(null,s),false);
  s.player.x=7;s.player.z=-15;assert.ok(decode(encode(s)).player.z>25);
  const prefs={...getPrefs(mem),quality:'low',invert:true,volume:.25};assert.ok(putPrefs(mem,prefs));assert.deepEqual(getPrefs(mem),prefs);
});


test('Echo Stone preserves a classic inscription and outdoor heater restores warmth',()=>{
  const s=newGame();Object.assign(s.player,{x:-6.7,z:27.4});aim(s,'stone');const before=s.xp;
  assert.equal(interact(s),'stone');assert.ok(s.memory);assert.equal(s.xp,before+8);interact(s);assert.equal(s.xp,before+8);
  assert.ok(decode(encode(s)).memory);Object.assign(s.player,{x:1,z:33,warmth:20});aim(s,'fire');assert.equal(interact(s),'fire');assert.equal(s.player.warmth,100);
});
