import {items,recipes} from './district.js';
import {rank,packMass,capacity,canCraft} from './simulation.js';
import {weapons,maxReserve} from './combat.js';
import rifleArt from '../assets/loadout-rifle.webp';
import pistolArt from '../assets/loadout-pistol.webp';
import receiverArt from '../assets/loadout-receiver.webp';

const art={rifle:rifleArt,pistol:pistolArt,receiver:receiverArt};
const action=(id,label,disabled=false)=>`<button class="kitAction" data-act="${id}" ${disabled?'disabled':''}>${label}</button>`;
function weaponCard(id,s,selected){
  const g=weapons[id],active=s.arms.equipped===id;
  return `<button class="gearCard ${selected?'inspected':''}" data-item="${id}" aria-pressed="${selected}">
    <span class="gearSlot">${g.slot}</span><img alt="" src="${art[id]}">
    <span class="gearName">${g.name}</span><span class="gearFoot ${active?'active':''}">${active?'● Equipped':g.capacity?s.arms.mag[id]+' / '+g.capacity+' loaded':'Scanner'}</span>
  </button>`;
}
function weaponDetail(id,s){
  const g=weapons[id],active=s.arms.equipped===id;
  const stats=g.capacity?[[s.arms.mag[id]+' / '+g.capacity,'Loaded'],[s.arms.reserve,'Spare rounds']]:
    [[s.pack.cell,'Stun charges'],[s.ending==='archive'?22:s.capacitor?17:10,'Echo seconds']];
  return `<div class="gearPreview"><img src="${art[id]}" alt=""></div><div class="inspectText"><div class="cardLabel">${g.slot}</div><h3>${g.name}</h3><p>${g.desc}</p>
    <div class="kitStats">${stats.map(([v,l])=>`<div><b>${v}</b><small>${l}</small></div>`).join('')}</div>
    ${action('equip-'+id,active?'Equipped':'Equip '+g.name.toLowerCase(),active)}</div>`;
}
function supplyDetail(id,s){
  const item=items[id];
  return `<div class="gearPreview supplyPreview"><canvas data-glyph="${id}"></canvas></div><div class="inspectText"><div class="cardLabel">${item.type}</div>
    <h3>${item.name}</h3><p>${item.desc}</p><div class="kitStats"><div><b>${s.pack[id]}</b><small>Carried</small></div><div><b>${item.mass.toFixed(2)} kg</b><small>Each</small></div></div>
    <div class="kitActions">${['patch','tea'].includes(id)?action('use','Use supply'):''}${item.type!=='Story'?action('discard','Drop one'):''}</div></div>`;
}
export function loadoutHTML(ui){
  const s=ui.state,ids=Object.keys(items).filter(id=>s.pack[id]>0&&(ui.filter==='All'||items[id].type===ui.filter));
  if(!weapons[ui.item]&&!ids.includes(ui.item))ui.item=s.arms.equipped;
  const gear=Object.keys(weapons).map(id=>weaponCard(id,s,ui.item===id)).join('');
  const filters=['All','Supply','Equipment','Material','Story'].map(f=>`<button data-filter="${f}" class="tab ${ui.filter===f?'selected':''}" aria-pressed="${ui.filter===f}">${f}</button>`).join('');
  const supplies=ids.map(id=>`<button class="supplyCard ${ui.item===id?'inspected':''}" data-item="${id}" aria-pressed="${ui.item===id}"><canvas data-glyph="${id}"></canvas><span>${items[id].name}</span><small>×${s.pack[id]}</small></button>`).join('');
  const workshop=Object.entries(recipes).map(([id,r])=>`<div class="kitRecipe"><div><strong>${r.name}</strong><small>${Object.entries(r.cost).map(([k,n])=>n+' '+items[k].name.toLowerCase()).join(' · ')}</small></div>${action('craft-'+id,r.upgrade&&s.capacitor?'Fitted':'Craft',!canCraft(s,id))}</div>`).join('');
  return `<div class="kitHeader"><div><h2 id="panelHeading">Inventory</h2><span class="kitRank">${rank(s)} · ${s.xp} XP</span></div>
    <div class="kitWeight"><span>Supplies</span><b>${packMass(s).toFixed(1)} / ${capacity} kg</b><span>Spare ammo</span><b>${s.arms.reserve} / ${maxReserve}</b></div></div>
    <div class="kitLayout"><div class="kitBrowse"><h3 class="kitHeading">Loadout</h3><div class="gearGrid">${gear}</div>
    <div class="kitSection"><h3 class="kitHeading">Backpack</h3><div class="filters">${filters}</div></div>
    <div class="supplyGrid">${supplies||'<small class="kitEmpty">No items here.</small>'}</div>
    <h3 class="kitHeading workshopHead">Crafting</h3>${workshop}</div>
    <aside class="itemDetail kitInspector" aria-label="Selected item">${weapons[ui.item]?weaponDetail(ui.item,s):supplyDetail(ui.item,s)}</aside></div>`;
}
