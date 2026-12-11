// Shared survey coordinates. X increases east, Z south; distances are metres.
export const limit = { x: 66, north: -62, south: 63 };
export const start = { x: 5.4, z: 36, yaw: -0.58 };
export const crossing = { x: 7, north: -20, south: -8, halfWidth: 2.1 };
export const sites = [
  { id: 'quarters', name: 'Workers’ row', x: -33, z: 37 },
  { id: 'office', name: 'Field office', x: -12, z: 12 },
  { id: 'bridge', name: 'Spillway 06', x: 7, z: -14 },
  { id: 'forest', name: 'Fir reserve', x: -34, z: -41 },
  { id: 'relay', name: 'Lower relay', x: 20, z: -44 }
];
export const items = {
  shard: { name:'Echo shard', type:'Material', mass:.1, desc:'A fragment from the Tidefen Anchor. Ivo’s capacitor uses its stored resonance.', icon:'shard' },
  wire: { name: 'Copper wire', type: 'Material', mass: .3, desc: 'Salvaged line wire for winding field circuits.', icon: 'coil' },
  ceramic: { name: 'Ceramic core', type: 'Material', mass: .5, desc: 'Use it to make stun charges or upgrade your scanner.', icon: 'core' },
  cell: { name: 'Stun charge', type: 'Equipment', mass: .35, desc: 'Press V to stun nearby machines. A wall blocks the discharge.', icon: 'cell' },
  patch: { name: 'Field dressing', type: 'Supply', mass: .4, desc: 'Restores 35 health. Apply from the pack or press 1.', icon: 'patch' },
  tea: { name: 'Thermal flask', type: 'Supply', mass: .6, desc: 'Restores 45 warmth and 20 stamina. Drink here or press 2.', icon: 'flask' },
  reel: { name: 'Radio tape', type: 'Story', mass: 0, desc: 'Take this tape to the underground radio.', icon: 'reel' },
  note: { name: 'Mara’s roll call', type: 'Story', mass: 0, desc: 'Eighteen names, recorded beneath a survey cairn. The first is Mara’s brother, Emil.', icon: 'record' }
};
export const recipes = {
  cell: { name: 'Make a stun charge', cost: {wire:1,ceramic:1}, product:'cell', desc:'One close-range discharge.' },
  capacitor: { name:'Upgrade the scanner', cost:{wire:2,ceramic:1,shard:1}, upgrade:true, desc:'Keeps the bridge solid for 17 seconds instead of 10.' }
};
export const props = [
  {id:'reel', kind:'reel', x:-13, z:10, y:1.10, title:'Pick up the tape'},
  {id:'desk-cache', kind:'cache', x:-16, z:15.5, y:.52, title:'Search engineer’s case', loot:{wire:2,ceramic:1,shard:2,patch:1}},
  {id:'yard-cache', kind:'cache', x:9.8, z:23, y:.5, title:'Open line crew case', loot:{ceramic:2,wire:2,shard:1,tea:1}},
  {id:'forest-cache', kind:'cache', x:-16, z:-33, y:.5, title:'Open ranger’s case', loot:{wire:2,ceramic:1,shard:2,patch:1}},
  {id:'hut-cache', kind:'cache', x:-36, z:34, y:.5, title:'Search caretaker’s case', loot:{tea:2,cell:1}},
  {id:'cairn', kind:'secret', x:-32, z:-42, y:1.15, title:'Pick up the list of names'},
  {id:'console', kind:'console', x:20, z:-47.5, y:-2.45, title:'Use the radio'},
  {id:'stone', kind:'stone', x:-6.7, z:25.6, y:1.05, title:'Listen to the Echo Stone'},
  {id:'fire', kind:'heater', x:1, z:31, y:1.05, title:'Warm up and refill ammo'}
];
export const patrols = [
  [[19,7],[8,3],[-1,4],[1,22],[18,24]],
  [[-8,-30],[-24,-34],[-23,-48],[0,-50],[9,-31]]
];
export const blocks = [];
function box(tag,mat,x,y,z,w,h,d,solid=true){blocks.push({tag,mat,x,y,z,w,h,d,solid});}
// Walk-in buildings have a physical doorway in the south facade.
function room(tag,x,z,w,d,h,door,base=0,mat='concrete'){
  const t=.46, gap=2.6, front=z+d/2, left=x-w/2, right=x+w/2;
  box(tag,mat,left,base+h/2,z,t,h,d); box(tag,mat,right,base+h/2,z,t,h,d);
  box(tag,mat,x,base+h/2,z-d/2,w,h,t);
  const a=door-gap/2,b=door+gap/2;
  box(tag,mat,(left+a)/2,base+h/2,front,a-left,h,t);
  box(tag,mat,(right+b)/2,base+h/2,front,right-b,h,t);
  box(tag,mat,door,base+h-.65,front,gap,1.30,t);
  box(tag,'concrete',x,base+h+.1,z,w+.9,.45,d+1);
}
room('office',-12,12,12,11,4.1,-9);
room('quarters',-33,34,12,10,5.1,-32);
room('relay',20,-44,14,14,3.65,20,-3.65);
box('desk','steel',-13, .88,9.8,3.4,.22,1.05);
box('desk-leg','metal',-14.3,.42,9.8,.17,.84,.82);
box('desk-leg','metal',-11.7,.42,9.8,.17,.84,.82);
box('cabinet','steel',20,-3.02,-48,3.1,1.24,1.2);
for(const x of [15.9,24.1])box('retaining wall','concrete',x,-1.9,-30,.38,4.15,14);
box('relay roof','earth',20,.35,-44,15,.3,15);
export const towers=[
  [-33,13,10,11,15],[-47,23,12,12,20],[-49,43,12,13,12],
  [-28,54,15,9,9],[39,29,11,13,11],[49,10,12,13,16],[38,51,13,11,8]
];
for(const [x,z,w,d,h] of towers)box('tenement','concrete',x,h/2,z,w,h,d);
for(const [x,z] of [[-23,22],[-22,27],[10,25],[42,2],[-28,-34],[33,-31]]){
  box('freight','metal',x,.69,z,1.9,1.38,1.45);
}
for(const z of [-6.7,-21.3])box('abutment','concrete',7,.02,z,5,.17,2.6);
export function inCanal(z){return z<crossing.south&&z>crossing.north;}
export function onDeck(x,z){return Math.abs(x-crossing.x)<crossing.halfWidth&&inCanal(z);}
export function floorAt(x,z){
  if(inCanal(z))return -5.3;
  if(x>=13&&x<=27&&z>=-51&&z<=-37)return -3.65;
  if(x>=16&&x<=24&&z>=-37&&z< -23)return (z+23)*3.65/14;
  return 0;
}
export function sheltered(x,z,y=0){
  return (Math.abs(x+12)<6&&Math.abs(z-12)<5.5&&y<4)||
    (Math.abs(x+33)<6&&Math.abs(z-34)<5&&y<5)||
    (Math.abs(x-20)<7&&Math.abs(z+44)<7&&y<0);
}
export function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
const rand=rng(9011);
export const trees=[];
function tree(x,z,h){trees.push({x,z,h,angle:rand()*Math.PI*2,variant:Math.floor(rand()*4)});}
for(let i=0;i<880;i++){
  const x=-112+rand()*224,z=-117+rand()*202;
  if(inCanal(z)||Math.abs(x-20)<12&&z< -20&&z> -57)continue;
  if(z> -24&&Math.abs(x)<58&&z<70)continue;
  if(Math.abs(x+32)<3.3&&Math.abs(z+42)<3.3||Math.abs(x+16)<3&&Math.abs(z+33)<3)continue;
  if(z< -22&&z> -56&&Math.abs(x-(3+.20*(z+25)))<4.5)continue;
  tree(x,z,4+rand()**.75*14);
}
for(const [x,z,h] of [[-22,10,12],[-21,6,9],[-23,38,11],[28,12,9],[24,39,15],[-15,47,11],[28,0,14],[-56,4,16]])tree(x,z,h);
// [mesh, x, elevation, z, scale, rotation]. Walkable fixtures feed both render and collision.
export const fixtures=[
  ['genset',1,.03,31,1.65,-.28],['genset',24.8,-3.65,-41.3,1.15,-.4],
  ['barrier',-2.2,.03,30.4,1.28,1.36],['barrier',5.2,.03,-3.6,1.18,1.50],
  ['barrier',10.4,.03,-4,1.14,1.47],['barrier',-19,.03,20.6,1.45,.02],
  ['barrier',13.2,0,-27.8,1.0,-.15],['barrier',-3.2,.03,-6.1,1.28,.12],
  ['drum',-17.8,0,19.0,1,.24],['drum',-18.6,0,18.7,1.02,2.4],
  ['drum',10.8,.02,22,1.08,2.10],['drum',11.75,.02,22.2,1,.65],['drum',-35.7,0,40.2,1,.22],
  ['drum',15.3,-3.65,-46.5,1,.42],['drum',26,-.01,-27.5,1.08,.5],
  ['boulder',-11.9,.02,-24.8,1.5,1.1],['boulder',-.7,0,-23.4,1.34,.1],
  ['boulder',23.4,.0,-22.0,.76,1.92],['boulder',-33.5,0,-44.6,1.6,.63],
  ['boulder',-27.8,0,-40.1,.87,2.1],['boulder',-48,0,-28.4,1.8,-.51],
  ['boulder',36.5,0,-33.3,1.54,1.75],['boulder',-20.3,0,7.8,.84,1.12]
];
const fixtureDimensions={genset:[.83,.60,.58],barrier:[1.57,1.11,.45],boulder:[1.6,.59,1.58],drum:[.64,.93,.64]};
const fixtureColliders=fixtures.map(([tag,x,y,z,size,a])=>{
  const [w,h,d]=fixtureDimensions[tag],c=Math.abs(Math.cos(a)),s=Math.abs(Math.sin(a));
  return {tag,x,y:y+h*size/2,z,w:(w*c+d*s)*size,h:h*size,d:(w*s+d*c)*size};
});
const railColliders=[];
for(const z of [-7.55,-20.45])for(const [a,b] of [[-66,3.5],[10.5,50]]){
  railColliders.push({tag:'railing',x:(a+b)/2,y:.54,z,w:b-a,h:1.06,d:.1});
}
const damCollider={tag:'intake',x:57.5,y:5.4,z:-14,w:14,h:17.4,d:23};
const serviceVan={tag:'survey van',x:-5.55,y:.90,z:2.6,w:2.04,h:1.80,d:4.65};
export const obstacles = [serviceVan,damCollider,...fixtureColliders,...railColliders,...blocks.filter(b=>b.solid), ...trees.filter(t=>Math.abs(t.x)<67&&t.z> -63&&t.z<64)
  .map(t=>({x:t.x,y:t.h/2,z:t.z,w:.40,h:t.h,d:.40,tag:'trunk'}))];
export function objective(s){
  if(s.ending)return {label:'Explore Lowwater',detail:'Look for Mara’s list of names in the woods.',site:'forest',x:-32,z:-42};
  if(!s.collected.includes('reel'))return {label:'Get the tape from the office',detail:'Go through the orange door. Take the tape from the desk.',site:'office',x:-13,z:10};
  if(!s.crossed)return {label:'Press Q and cross the broken bridge',detail:'Stand by the broken bridge and press Q. Walk across before it disappears.',site:'bridge',x:7,z:-7};
  return {label:'Find the underground radio',detail:'Go down the ramp in the woods. Use the radio at the back of the room.',site:'relay',x:20,z:-47.5};
}
export function region(x,z,y){
  if(y<-.6&&z< -23)return 'Lower relay';
  if(z< -20)return 'Fir reserve';
  if(z<1)return 'Spillway 06';
  if(Math.abs(x+12)<8&&Math.abs(z-12)<8)return 'Field office';
  return 'Workers’ row';
}
export function ferryPosition(s){
  const wait=t=>-54+5*Math.sin(t*.021);
  if(!s.ending)return {x:wait(s.time),z:-14.3,moving:false,visible:true};
  const elapsed=Math.max(0,s.time-s.endingAt),from=wait(s.endingAt),home=s.ending==='broadcast';
  const progress=Math.min(1,elapsed/(home?39:54)),blend=progress*progress*(3-2*progress);
  return {x:from+((home?-16:-126)-from)*blend,z:-14.3+(home?2.8:0)*blend,moving:progress<1,visible:home||progress<1};
}
