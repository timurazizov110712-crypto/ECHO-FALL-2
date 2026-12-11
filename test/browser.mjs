import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {createServer} from 'node:http';
import {readFile,mkdir} from 'node:fs/promises';
import {newGame} from '../src/simulation.js';
import {encode} from '../src/persistence.js';

const html=await readFile(new URL('../dist/index.html',import.meta.url));
const server=createServer((req,res)=>{res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(html);});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port+'/';
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||(process.platform==='darwin'?'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome':'/usr/bin/chromium'),
  headless:true,args:process.platform==='darwin'?['--enable-gpu']:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage']});
const page=await browser.newPage({viewport:{width:900,height:600},acceptDownloads:true});
page.setDefaultTimeout(60000);const errors=[],external=[];
page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,350));});
page.on('request',req=>{if(/^https?:/.test(req.url())&&!req.url().startsWith(base))external.push(req.url());});
const shot=async name=>{if(process.env.ECHO_SCREENSHOTS){await mkdir('test-output',{recursive:true});await page.screenshot({path:'test-output/'+name+'.png'});}};
const shown=selector=>page.locator(selector).waitFor({state:'visible'});
const press=key=>page.keyboard.press(key);const snapshot=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('echofall.lowwater.save.2')));
const open=async(key,id)=>{await press(key);await shown(id);};
const close=async()=>{await page.locator('#closePanel').click();await shown('#hud');};
async function importState(state){
  await open('p','#panelHeading');await page.setInputFiles('#importFile',{name:'field-record.json',mimeType:'application/json',buffer:Buffer.from(encode(state))});
  await page.locator('[data-act="acceptImport"]').click();await page.waitForFunction(()=>document.querySelector('#panel').hidden&&document.querySelector('#loading').hidden);
}
try{
  await page.goto(base);await shown('#begin');await page.evaluate(()=>document.fonts.ready);await shot('menu');
  await page.click('#classicBtn');const legacy=page.frameLocator('#classic iframe');await legacy.locator('#startGame').waitFor();
  await legacy.locator('#startGame').click();await legacy.locator('#modal').waitFor({state:'hidden'});
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('echofall-save-v4')).version),4);
  await page.click('#closeClassic');await page.click('[data-open="guide"]');assert.match(await page.locator('#panelBody').innerText(),/Echo Clone/);
  await closeTitle();await page.click('[data-open="settings"]');await page.selectOption('#quality','low');
  await page.click('#invert');await page.selectOption('#layout','arrows');await page.selectOption('#layout','wasd');
  await closeTitle();await page.click('#begin');await shown('#hud');await page.waitForFunction(()=>document.querySelector('#loading').hidden);
  const p0=(await snapshot()).player;await page.keyboard.down('w');await page.waitForTimeout(800);await page.keyboard.up('w');
  await press('c');await press('q');await press('f');await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));await open('b','[data-item="cell"]');
  const p1=(await snapshot()).player;assert.ok(p1.z<p0.z);assert.ok(p1.crouched);await page.locator('[data-item="cell"]').click();
  assert.match(await page.locator('.itemDetail').innerText(),/discharge/i);
  await page.click('#panelNav [data-open="map"]');await shown('#atlas');await page.locator('#atlas').click({position:{x:90,y:70}});
  await shown('[data-act="clearPin"]');await page.click('[data-act="clearPin"]');await shot('atlas');
  await page.click('#panelNav [data-open="journal"]');await page.click('[data-act="trackSide"]');await close();await page.waitForFunction(()=>document.querySelector('#hudMission').textContent.includes('list'));
  await open('p','#panelHeading');const before=await snapshot();
  const download=page.waitForEvent('download');await page.click('[data-act="export"]');const file=await download;
  assert.equal(file.suggestedFilename(),'ECHO-FALL-Lowwater-save.json');assert.equal(JSON.parse(await readFile(await file.path(),'utf8')).game,'echo-fall.lowwater');
  await page.setInputFiles('#importFile',{name:'invalid.json',mimeType:'application/json',buffer:Buffer.from('{}')});
  await page.waitForFunction(()=>document.querySelector('#notice').textContent.includes('valid Lowwater save'));assert.equal((await snapshot()).time,before.time);
  await page.reload();await page.waitForFunction(()=>document.querySelector('#beginText').textContent==='Continue expedition');
  await page.click('[data-open="settings"]');assert.equal(await page.inputValue('#quality'),'low');assert.equal(await page.locator('#invert').isChecked(),true);
  await closeTitle();await page.click('#begin');await shown('#hud');await page.waitForFunction(()=>document.querySelector('#loading').hidden);
  const fight=newGame();Object.assign(fight.player,{x:6,z:36,yaw:0,pitch:0});
  Object.assign(fight.listeners[0],{x:6,z:29,hp:100,mode:'chase',yaw:Math.PI});fight.listeners[1].hp=0;
  await importState(fight);await open('b','.gearGrid');assert.equal(await page.locator('.gearCard').count(),3);
  await page.click('[data-item="pistol"]');await page.click('[data-act="equip-pistol"]');
  assert.equal((await snapshot()).arms.equipped,'pistol');await shot('loadout');await press('b');await shown('#hud');
  await page.waitForFunction(()=>document.querySelector('#weaponName').textContent==='Coil pistol');
  await press('z');await page.waitForFunction(()=>document.querySelector('#sight').classList.contains('aim'));await press('z');
  await page.mouse.click(450,300);await page.waitForFunction(()=>document.querySelector('#ammoCount').textContent==='5');
  await page.waitForTimeout(180);await shot('machine');await page.waitForTimeout(250);
  for(let i=0;i<12;i++){
    await press('k');await page.waitForTimeout(140);
    if(await page.locator('#ammoCount').innerText()==='4')break;
  }
  await page.waitForFunction(()=>document.querySelector('#ammoCount').textContent==='4');await open('b','.gearGrid');
  const afterFight=await snapshot();assert.equal(afterFight.arms.kills,1);assert.equal(afterFight.listeners[0].hp,0);
  await press('b');await shown('#hud');await press('r');
  await page.waitForFunction(()=>document.querySelector('#ammoCount').textContent==='6');
  assert.match(await page.locator('#ammoReserve').innerText(),/28/);
  const street=newGame();street.raid.wait=.12;street.listeners.forEach(w=>w.hp=0);
  await importState(street);await shown('#threat');assert.match(await page.locator('#threat').innerText(),/Machine/);
  await open('b','.gearGrid');assert.equal((await snapshot()).raid.round,1);await press('b');await shown('#hud');
  await page.keyboard.down('k');await page.waitForFunction(()=>Number(document.querySelector('#ammoCount').textContent)<=9);
  await page.keyboard.up('k');await open('b','.gearGrid');const burst=(await snapshot()).arms.mag.rifle;assert.ok(burst<=9);
  await press('b');await shown('#hud');
  const vault=newGame();Object.assign(vault.player,{x:-19,z:22.4,yaw:0});
  await importState(vault);const frames=count=>page.evaluate(n=>new Promise(resolve=>{function next(){if(--n<=0)resolve();else requestAnimationFrame(next);}requestAnimationFrame(next);}),count);
  await frames(3);await page.keyboard.down('Shift');await page.keyboard.down('w');await press('Space');await frames(2);
  await page.keyboard.up('w');await page.keyboard.up('Shift');await frames(12);await open('b','.gearGrid');
  assert.ok((await snapshot()).player.z<20.2);await press('b');await shown('#hud');
  const cache=newGame();Object.assign(cache.player,{x:-15.9,z:13.4,yaw:Math.PI,pitch:-.25});
  await importState(cache);await shown('#interact');assert.match(await page.locator('#interact').innerText(),/case/);
  await press('e');await open('i','[data-item="shard"]');assert.ok((await snapshot()).collected.includes('desk-cache'));
  await page.click('[data-act="craft-capacitor"]');assert.equal((await snapshot()).capacitor,true);await shot('pack');await close();
  const stone=newGame();Object.assign(stone.player,{x:-6.7,z:27.4,yaw:0,pitch:-.16});await importState(stone);await shown('#interact');await press('e');
  await page.waitForFunction(()=>document.querySelector('#panelHeading')?.textContent==='The Echo Stone');await page.click('[data-act="resume"]');
  const bank=newGame();Object.assign(bank.player,{x:7,z:-4.5,yaw:0});bank.collected=['reel'];bank.pack.reel=1;
  await importState(bank);await press('q');await page.waitForFunction(()=>document.querySelector('#receiverStatus').textContent.includes('return'));await shot('crossing');
  const finale=newGame();Object.assign(finale.player,{x:20,z:-45.8,y:-3.65,yaw:0});finale.collected=['reel','cairn'];finale.pack.reel=1;finale.pack.note=1;finale.crossed=true;
  for(const choice of ['archive','broadcast']){
    await importState(finale);await shown('#interact');await press('e');await shown('#dial');await page.locator('#dial').focus();await press('Home');
    for(let tick=0;tick<34;tick++)await press('ArrowRight');await page.click('[data-act="lock"]');await shown('[data-act="'+choice+'"]');
    await page.click('[data-act="'+choice+'"]');assert.match(await page.locator('#panelBody').innerText(),/chapter complete/i);
    assert.equal((await snapshot()).ending,choice);assert.equal((await snapshot()).endedWithNames,true);await page.click('[data-act="resume"]');
  }
  await open('p','#panelHeading');await page.click('[data-act="title"]');await page.setViewportSize({width:800,height:440});
  await shown('#begin');
  const footer=await page.locator('#classicBtn').boundingBox();assert.ok(footer&&footer.y+footer.height<=441);
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  console.log('Browser passed: equipment cards, B inventory, mouse fire, keyboard fire, aim, confirmed kill, reload, incoming hunter, automatic fire, street vault, classic, movement, echo, crafting, atlas, missions, saves, both endings and compact title. Zero external runtime requests.');
}finally{await browser.close();server.close();}
async function closeTitle(){await page.locator('#closePanel').click();await shown('#begin');}
