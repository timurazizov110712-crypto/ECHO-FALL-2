import {objective} from './district.js';
import {rank,epilogue,signalStrength} from './simulation.js';
import {drawAtlas,drawItem} from './atlas.js';

import {loadoutHTML} from './loadout.js';

const btn=(action,label,main=false,disabled=false)=>`<button class="secondary ${main?'main':''}" data-act="${action}" ${disabled?'disabled':''}>${label}</button>`;
const heading=(eyebrow,title)=>`<div class="micro">${eyebrow}</div><h2 id="panelHeading">${title}</h2>`;
const guide=[
 ['W A S D','Move'],['Mouse / drag','Look around'],['Click / K','Shoot'],['Right-click / Z','Aim (hold mouse or toggle Z)'],
 ['R','Reload'],['B / I','Open inventory'],['Shift','Run'],['Space','Jump · vault low barriers while running'],
 ['C / Ctrl','Toggle / hold crouch'],['E','Pick up or use'],['Q','Scan or bring back the bridge'],['F','Send out your Echo Clone'],
 ['V','Stun nearby machines'],['L','Flashlight'],['1 / 2','Bandage / warm drink'],['M / J','Map / missions'],
 ['← → / PgUp PgDn','Turn / look up and down'],['P / Esc','Pause']
];
export function renderPanel(ui){
  const {screen:name,state:s,prefs,playing}=ui,body=document.querySelector('#panelBody'),nav=document.querySelector('#panelNav');
  const titles={pause:'Expedition',pack:'Inventory',map:'Map',journal:'Missions',settings:'Settings',guide:'Manual'};
  const nested=['memory','tune','decision','ending','restart','importConfirm','error'].includes(name);
  nav.innerHTML=playing&&!nested?Object.entries(titles).map(([id,title])=>`<button data-open="${id}" class="${name===id?'selected':''}">${title}</button>`).join(''):'';
  document.getElementById('panel').dataset.screen=name;
  document.querySelector('#closePanel kbd').textContent=name==='pack'?'B':'Esc';
  let html='';
  if(name==='guide'){
    html=heading('Haven field manual','How to play')+'<p>Press Q near the broken bridge to bring it back. Machines can hear your scan. Press F to make an Echo Clone that repeats your last four seconds and draws them away.</p><div class="fieldGuide">'+guide.map(([a,b])=>`<div class="guideRow"><span>${b}</span><kbd>${a}</kbd></div>`).join('')+'</div><p class="panelNote">On a trackpad, you can drag to look, press K to shoot and press Z to aim. With arrow movement enabled, A and D turn.</p>';
  }else if(name==='settings'){
    const select=(id,choices)=>`<select id="${id}" data-pref="${id}">${choices.map(([v,l])=>`<option value="${v}" ${v===prefs[id]?'selected':''}>${l}</option>`).join('')}</select>`;
    const slider=(id,min,max,step)=>`<span><output id="${id}Out">${Math.round(prefs[id]*100)}%</output> <input id="${id}" data-pref="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${prefs[id]}"></span>`;
    const setting=(id,label,control)=>`<div class="setting"><label for="${id}">${label}</label>${control}</div>`;
    html=heading('Field receiver','Settings')+
      setting('quality','Graphics quality',select('quality',[['low','Low power'],['balanced','Balanced'],['high','High detail']]))+
      setting('sensitivity','Look sensitivity',slider('sensitivity',.3,2.5,.05))+
      setting('layout','Movement keys',select('layout',[['wasd','WASD · arrows turn'],['arrows','Arrows · A/D turn']]))+
      setting('volume','Sound volume',slider('volume',0,1,.05))+
      setting('invert','Invert vertical look',`<input id="invert" data-pref="invert" type="checkbox" ${prefs.invert?'checked':''}>`)+
      setting('motion','Camera and menu motion',`<input id="motion" data-pref="motion" type="checkbox" ${prefs.motion?'checked':''}>`)+
      '<div class="actionRow">'+btn('fullscreen','Toggle full screen')+btn('import','Import save file')+'</div>';
  }else if(name==='pack'){
    html=loadoutHTML(ui);
  }else if(name==='map'){
    html=heading('Nyra’s Shattered Atlas · Tidefen Coast','Lowwater survey')+'<canvas id="atlas" aria-label="Map of the district showing the player, surveyed landmarks and current objective"></canvas>'+
      `<p class="panelNote">◇ Current objective · ▲ Your position · ○ Echo return · ? Unsurveyed site. Click the map to set a bearing.</p><div class="actionRow"><span class="subline">${s.seen.length} / 5 landmarks surveyed</span>${ui.pin?btn('clearPin','Clear map bearing'):''}</div>`;
  }else if(name==='journal'){
    const obj=objective(s),note=s.collected.includes('cairn');
    html=heading('Captain Mira · expedition log','The Lowwater Relay')+
      '<p>Mira’s ferry is lost in the fog. The radio across the river still works. Take the tape there and decide what to send.</p>'+
      `<div class="missionRows"><section class="slab"><div class="cardLabel">Main mission</div><h3>${s.ending?'Transmission complete':obj.label}</h3><ol class="journalSteps">${[['Get the tape from the office',s.collected.includes('reel')],['Cross the broken bridge',s.crossed],['Use the underground radio',s.ending]].map(([l,d])=>'<li class="'+(d?'done':'')+'">'+l+(d?' ✓':'')+'</li>').join('')}</ol>${s.ending?'<p>'+epilogue(s).title+'</p>':'<small>'+obj.detail+'</small>'}${!s.ending?btn('trackMain','Track mission',!ui.side):''}</section>
      <section class="slab"><div class="cardLabel">Side mission</div><h3>Find the missing names</h3><p>${note?'Eighteen names recovered beneath the cairn.':'Go to the pile of stones in the woods. Press Q, then E to pick up Mara’s list of names.'}</p>${note?'<small class="done">Record recovered ✓</small>':btn('trackSide','Track the list',ui.side)}</section></div>`;
  }else if(name==='pause'){
    html=heading('Expedition suspended','Signal held')+`<div class="grid2"><div class="slab"><div class="cardLabel">Current transmission</div><h3>${s.ending?epilogue(s).title:objective(s).label}</h3><small>${s.seen.length} landmarks surveyed · ${rank(s)}</small></div><div class="slab"><div class="cardLabel">Field record</div><h3>${Math.floor(s.time/60)} min in Lowwater</h3><small>${ui.saveOK?'Progress saves at discoveries, interactions and regular intervals.':'Browser storage is unavailable. Export a save file to keep this expedition.'}</small></div></div><div class="actionRow">${btn('resume','Resume expedition',true)}${btn('save','Save now')}${btn('load','Load last save')}${btn('export','Export save')}${btn('import','Import save')}</div><div class="actionRow">${btn('title','Return to title')}${btn('restart','New expedition')}</div>`;
  }else if(name==='memory'){
    html=heading('Recovered memory · Tidefen Anchor','The Echo Stone')+'<p>“An Echo does not show the past. It shows the moment the past refuses to let go.”</p><div class="slab"><div class="cardLabel">Ivo’s marginal note</div><p>The stone carried this frequency all the way from Haven. If the spillway remembers being whole, sound Echo Sight at the gantry and walk before the last return fades.</p></div><div class="actionRow">'+btn('resume','Return to Lowwater',true)+'</div>';
  }else if(name==='tune'){
    html=heading('Tidefen Anchor · carrier search','Use the underground radio')+
      '<p>Set the dial to <strong>88.4 MHz</strong>, then press Connect.</p>'+
      '<div class="tuner"><div class="tuneReadout"><span class="eyeline">RECEIVED SIGNAL</span><output id="dialValue"></output></div><canvas id="scope" aria-label="Waveform alignment"></canvas><label class="fieldLabel" for="dial">Receiver frequency · MHz</label><input id="dial" type="range" min="85" max="92" step=".1" value="'+ui.dial+'"><div class="tuneScale"><span>85.0</span><span>88.5</span><span>92.0</span></div></div><div class="actionRow">'+btn('lock','Connect',true)+'<span id="coherence" class="subline" aria-live="polite"></span></div>';
  }else if(name==='decision'){
    html=heading('Lower relay · one reel available','What will you send?')+
      '<p>Mira needs directions. The tape also holds the crew’s last recording. You can only use it once.</p>'+
      `<div class="grid2"><button class="choice" data-act="broadcast"><strong>Guide the ferry ↗</strong><span>Mira makes it home. The machines shut down. The crew’s recording is erased.</span></button><button class="choice" data-act="archive"><strong>Save the crew’s voices ↗</strong><span>The voices survive. The ferry sails on, the machines stay active, and your bridge lasts longer.</span></button></div><p class="panelNote">${s.pack.note?'You found Mara’s list. The names will go out too.':'You can still leave and find Mara’s list before you decide.'}</p>`;
  }else if(name==='ending'){
    const ep=epilogue(s);html=heading('Transmission received · chapter complete',ep.title)+'<p>'+ep.text+'</p><div class="actionRow">'+btn('resume','Return to Lowwater',true)+btn('export','Export field record')+'</div>';
  }else if(name==='restart'){
    html=heading('Field record','Start a new expedition?')+'<p>This replaces the active Lowwater save. You can export the current record first.</p><div class="actionRow">'+btn('export','Export current save')+btn('fresh','Begin new expedition',true)+btn('back','Keep current expedition')+'</div>';
  }else if(name==='importConfirm'){
    html=heading('Field record','Load this expedition?')+'<p>Replace the active Lowwater record with the selected save file.</p><div class="actionRow">'+btn('acceptImport','Load imported save',true)+btn('back','Cancel')+'</div>';
  }else if(name==='error'){
    html=heading('Field receiver','3D renderer unavailable')+'<p>Lowwater needs WebGL 2. Enable graphics acceleration in your browser or open the game in a current version of Safari or Chrome. Your last field record is still available.</p><div class="actionRow">'+btn('title','Return to title',true)+btn('classic','Play The Shattered Atlas')+'</div>';
  }
  body.innerHTML=html;
  for(const c of body.querySelectorAll('[data-glyph]'))drawItem(c,c.dataset.glyph);
  if(name==='tune')drawTuner(ui.dial);
  if(name==='map'){
    const cvs=body.querySelector('#atlas'),convert=drawAtlas(cvs,s,ui.pin);
    cvs.onclick=e=>{if(convert){ui.pin=convert(e.clientX,e.clientY);ui.side=false;renderPanel(ui);}};
  }
}

export function drawTuner(mhz){
  const canvas=document.querySelector('#scope'),c=canvas.getContext('2d'),w=720,h=112;
  canvas.width=w;canvas.height=h;c.fillStyle='#15271f';c.fillRect(0,0,w,h);
  c.strokeStyle='#90a38d2d';c.lineWidth=1;
  for(let x=0;x<w;x+=20){c.beginPath();c.moveTo(x,0);c.lineTo(x,h);c.stroke();}
  for(let y=0;y<h;y+=16){c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke();}
  const strength=signalStrength(mhz);
  for(const channel of [0,1]){
    c.strokeStyle=channel?'#f0ac74':'#84bda7';c.lineWidth=2;c.beginPath();
    for(let x=0;x<w;x++){
      const f=channel?mhz:88.4,phase=(f-88.4)*1.2;
      const y=56+Math.sin(x*.048*(1+(f-88.4)*.075)+phase)*27+Math.sin(x*.092+phase)*7;
      if(x===0)c.moveTo(x,y);else c.lineTo(x,y);
    }c.stroke();
  }
  document.querySelector('#dialValue').textContent=mhz.toFixed(1)+' MHz';
  document.querySelector('#coherence').textContent=Math.round(strength*100)+'% signal';
  document.querySelector('[data-act="lock"]').disabled=Math.abs(mhz-88.4)>.101;
}
