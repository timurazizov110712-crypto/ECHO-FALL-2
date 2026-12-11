import test from 'node:test';
import assert from 'node:assert/strict';
import {addAmmo,equip,fire,reload,stepArms,weapons,wreckInReach} from '../src/combat.js';
import {makeListener,relativeBearing,stepListeners} from '../src/listeners.js';
import {newGame,interact,step,discharge} from '../src/simulation.js';
import {blocked,vaultTarget} from '../src/physics.js';
import {ferryPosition,inCanal,sheltered} from '../src/district.js';
import {decode,encode,loadSlot,saveSlot} from '../src/persistence.js';

const dt=1/60,noop=()=>{};
function ticks(seconds,fn){for(let i=0;i<Math.ceil(seconds/dt);i++)fn(dt);}
function setup(){
  const s=newGame();Object.assign(s.player,{x:6,z:36,y:0,yaw:0,pitch:0});
  s.listeners=[makeListener(6,28,0),makeListener(6,23,0)];
  return s;
}
test('a shot follows the crosshair, hits the nearest machine and stops at solid cover',()=>{
  const s=setup(),events=[];const emit=(t,d)=>{if(t==='shot')events.push(d);};
  assert.ok(fire(s,emit));assert.equal(s.arms.mag.rifle,11);
  assert.ok(events[0].hit);assert.equal(s.listeners[0].hp,64);assert.equal(s.listeners[1].hp,100);
  assert.equal(fire(s,emit),false);assert.equal(s.arms.mag.rifle,11);
  stepArms(s,.21,noop);s.player.pitch=.5;fire(s,emit);assert.equal(events.at(-1).hit,false);assert.equal(s.listeners[0].hp,64);
  Object.assign(s.player,{x:-15,z:19.5,yaw:0,pitch:0});s.listeners[0]=makeListener(-15,15,0);
  stepArms(s,.21,noop);fire(s,emit);const shot=events.at(-1);assert.equal(shot.hit,false);assert.ok(shot.impact);
  assert.ok(shot.end.z>17.4&&shot.end.z<18);assert.equal(s.listeners[0].hp,100);
});
test('two pistol hits take down a machine, stop its attacks, and yield ammo just once',()=>{
  const s=setup(),events=[];equip(s,'pistol');
  for(let i=0;i<2;i++){fire(s,(t,d)=>events.push([t,d]));stepArms(s,.4,noop);}
  assert.equal(s.listeners[0].hp,0);assert.equal(s.listeners[0].mode,'down');assert.equal(s.arms.kills,1);
  assert.equal(s.xp,14);assert.ok(events.some(([t])=>t==='save'));assert.ok(events.some(([t,d])=>t==='shot'&&d.killed));
  Object.assign(s.player,{z:29.6});assert.ok(wreckInReach(s));const before=s.arms.reserve;
  assert.equal(interact(s),'wreck');assert.equal(s.arms.reserve,before+8);assert.equal(interact(s),null);
  assert.equal(decode(encode(s)).listeners[0].salvaged,true);
  s.listeners[1].hp=0;ticks(4,t=>stepListeners(s,t,noop));assert.equal(s.player.health,100);
});
test('reloads take time, switching cancels a reload, and only spare rounds move',()=>{
  const s=newGame();s.arms.mag.rifle=3;s.arms.reserve=5;assert.ok(reload(s));assert.equal(fire(s),false);
  stepArms(s,.5,noop);equip(s,'pistol');assert.equal(s.arms.reloading,0);
  assert.equal(s.arms.mag.rifle,3);assert.equal(s.arms.reserve,5);assert.equal(equip(s,'missing'),false);
  equip(s,'rifle');reload(s);stepArms(s,.5,noop);const old=decode(encode(s));
  stepArms(old,2,noop);assert.equal(old.arms.mag.rifle,8);assert.equal(old.arms.reserve,0);assert.equal(reload(old),false);
  stepArms(old,2,noop);assert.equal(old.arms.mag.rifle,8);
  old.arms.mag.rifle=0;assert.equal(fire(old),false);assert.equal(old.arms.mag.rifle,0);
  assert.equal(addAmmo(old,90),72);assert.equal(addAmmo(old,12),0);
  equip(old,'receiver');assert.equal(reload(old),false);assert.equal(fire(old),false);
});
test('outdoor encounters give a warning and a gap between attacks, with one approaching hunter at a time',()=>{
  const s=newGame();s.listeners.forEach(w=>w.hp=0);const events=[];
  const act=()=>stepListeners(s,dt,(t,d)=>events.push([t,d]));
  ticks(15,act);assert.equal(s.raid.round,0);
  while(!s.raid.round)act();const hunter=s.listeners[2],p=s.player;
  assert.ok(hunter.hunter);assert.ok(Math.hypot(hunter.x-p.x,hunter.z-p.z)>14);assert.equal(s.listeners.length,3);
  assert.equal(events.filter(([k])=>k==='incoming').length,1);
  assert.ok(!sheltered(hunter.x,hunter.z)&&!inCanal(hunter.z));assert.equal(hunter.bank,0);
  for(let i=0;i<1500&&p.health===100;i++)act();
  assert.equal(p.health,85);assert.ok(events.findIndex(([k])=>k==='charge')<events.findIndex(([k])=>k==='hit'));
  const old=decode(encode(s));assert.equal(old.raid.round,1);assert.ok(old.listeners[2].hunter);
  hunter.hp=0;ticks(35,act);assert.equal(s.raid.round,1);
  ticks(33,act);assert.equal(s.raid.round,2);assert.equal(s.listeners.length,3);
  assert.ok(s.listeners[2].hp===100);assert.equal(events.filter(([k])=>k==='incoming').length,2);
});
test('shelter and the bridge pause arrivals, the north bank supports hunters and the ferry ending silences them',()=>{
  const s=newGame();s.raid.wait=.1;s.listeners.forEach(w=>w.hp=0);
  Object.assign(s.player,{x:-13,z:12,y:0});ticks(10,t=>stepListeners(s,t,noop));assert.equal(s.raid.wait,.1);
  Object.assign(s.player,{x:7,z:-14});ticks(1,t=>stepListeners(s,t,noop));assert.equal(s.raid.round,0);
  Object.assign(s.player,{x:2,z:-36});ticks(1,t=>stepListeners(s,t,noop));assert.equal(s.listeners[2].bank,1);
  s.ending='broadcast';s.raid.wait=0;ticks(75,t=>stepListeners(s,t,noop));
  assert.equal(s.raid.round,1);assert.equal(s.listeners[2].mode,'quiet');assert.equal(s.player.health,100);
});
test('backing away or landing a shot interrupts a close-range strike',()=>{
  for(const response of ['move','shoot','stun']){
    const s=setup();s.listeners[1].hp=0;const w=s.listeners[0];w.z=34.45;w.mode='chase';
    ticks(.2,t=>stepListeners(s,t,noop));assert.ok(w.windup>0);
    if(response==='move')s.player.z=39;else if(response==='shoot')fire(s);else discharge(s);
    ticks(.52,t=>stepListeners(s,t,noop));assert.equal(s.player.health,100);if(response==='shoot')assert.equal(w.hp,64);if(response==='stun')assert.ok(w.stun>8);
  }
  const p={x:0,z:0,yaw:0};assert.deepEqual([[1,0],[0,-1],[-1,0],[0,1]].map(([x,z])=>relativeBearing(p,{x,z})),['right','ahead','left','behind']);
});
test('old field records gain a loadout once while preserving their mission and classic storage',()=>{
  const s=newGame();s.collected=['reel'];s.pack.reel=1;s.crossed=true;s.xp=92;
  const d=JSON.parse(encode(s));d.version=1;delete d.arms;delete d.raid;delete d.endingAt;
  for(const w of d.listeners){delete w.hp;delete w.hunter;}
  const store=new Map([['echofall.lowwater.save.1',JSON.stringify(d)],['echofall-save-v4','classic']]);
  const mem={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
  const migrated=loadSlot(mem);assert.ok(migrated.crossed&&migrated.pack.reel);assert.equal(migrated.xp,92);
  assert.equal(migrated.arms.mag.rifle,weapons.rifle.capacity);assert.equal(migrated.raid.wait,16);assert.equal(migrated.listeners[0].hp,100);
  fire(migrated);saveSlot(mem,migrated);assert.equal(loadSlot(mem).arms.mag.rifle,11);
  assert.equal(store.get('echofall.lowwater.save.1'),JSON.stringify(d));assert.equal(store.get('echofall-save-v4'),'classic');
});
test('vaulting clears a real barrier and reaches a safe landing even when saved mid-move',()=>{
  const s=newGame();Object.assign(s.player,{x:-19,z:22.4,yaw:0});
  const route=vaultTarget(s);assert.ok(route);
  step(s,{sprint:true,forward:1,jump:true},dt);assert.ok(s.vault);
  ticks(.28,t=>step(s,{},t));assert.ok(s.player.y>1.6);assert.equal(blocked(s.player.x,s.player.z,s.player.y,1.75),false);
  const saved=decode(encode(s));assert.equal(saved.player.z,route.endZ);assert.equal(saved.player.y,0);
  ticks(.5,t=>step(s,{},t));assert.equal(s.vault,null);assert.equal(s.player.z,route.endZ);assert.equal(s.player.grounded,true);
  assert.ok(s.player.stamina<97);
  Object.assign(s.player,{x:-15,z:18.5,yaw:0});assert.equal(vaultTarget(s),null);
  Object.assign(s.player,{x:-19,z:22.4,stamina:3});assert.equal(vaultTarget(s),null);
});
test('a saved radio decision moves the visible ferry to the dock or out of the district',()=>{
  for(const choice of ['broadcast','archive']){
    const s=newGame();s.time=100;const waiting=ferryPosition(s);
    s.collected=['reel'];s.ending=choice;s.endingAt=100;assert.equal(ferryPosition(s).x,waiting.x);
    s.time+=20;const middle=ferryPosition(s);assert.equal(middle.moving,true);assert.equal(middle.visible,true);
    assert.deepEqual(ferryPosition(decode(encode(s))),middle);
    s.time+=90;const end=ferryPosition(s);assert.equal(end.moving,false);assert.equal(end.visible,choice==='broadcast');assert.equal(end.x,choice==='broadcast'?-16:-126);
  }
});
