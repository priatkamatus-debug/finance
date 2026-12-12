/* Moje financie 4 — synchronizácia + automatické pravidelné platby. */
'use strict';
const STORAGE_KEY='moje_financie_v1';
const DEFAULT_CATEGORIES=[
 {id:'salary',name:'Výplata / príjmy',kind:'income',color:'#119e7b'},
 {id:'other-income',name:'Iné príjmy',kind:'income',color:'#42b89f'},
 {id:'xtb',name:'XTB / investície',kind:'transfer',color:'#6476e7'},
 {id:'savings',name:'Odkladací účet',kind:'transfer',color:'#91a3f1'},
 {id:'holiday-savings',name:'Sporenie na dovolenku',kind:'transfer',color:'#7a7de8'},
 {id:'food',name:'Strava / potraviny',kind:'expense',color:'#ee9879'},
 {id:'restaurant',name:'Reštaurácie',kind:'expense',color:'#eea94c'},
 {id:'work-food',name:'Výdavky v práci',kind:'expense',color:'#d2a15d'},
 {id:'medicine',name:'Lekári / lieky',kind:'expense',color:'#a35ac1'},
 {id:'clothes',name:'Oblečenie / kaderníčka',kind:'expense',color:'#db78ac'},
 {id:'children-clothes',name:'Oblečenie deti',kind:'expense',color:'#b887cc'},
 {id:'fuel',name:'Auto – tankovanie',kind:'expense',color:'#5c91c9'},
 {id:'car-other',name:'Auto – opravy a iné',kind:'expense',color:'#4583b7'},
 {id:'football',name:'Futbal',kind:'expense',color:'#3ba181'},
 {id:'cycling',name:'Bicykel',kind:'expense',color:'#53b38e'},
 {id:'running',name:'Beh',kind:'expense',color:'#85b75f'},
 {id:'trips',name:'Výlety',kind:'expense',color:'#4faebd'},
 {id:'bills',name:'Energie / hypotéka / poistka',kind:'expense',color:'#ce7f63'},
 {id:'house',name:'Domácnosť – príslušenstvo',kind:'expense',color:'#a68a73'},
 {id:'media',name:'TV / internet / mobil',kind:'expense',color:'#688ab3'},
 {id:'betting',name:'Stávkovanie',kind:'expense',color:'#9996b0'},
 {id:'gifts',name:'Darčeky / oslavy',kind:'expense',color:'#d28f74'},
 {id:'alcohol',name:'Alkohol',kind:'expense',color:'#ae6674'},
 {id:'unexpected',name:'Nečakané výdavky',kind:'expense',color:'#df6c68'},
 {id:'other-expense',name:'Ostatné výdavky',kind:'expense',color:'#8d97aa'}
];
const DEFAULT_GROUPS=[
 {id:'g-income',name:'Príjmy',kind:'income',color:'#119e7b'},
 {id:'g-transfer',name:'Sporenie a investície',kind:'transfer',color:'#6476e7'},
 {id:'g-food',name:'Strava',kind:'expense',color:'#ed9a65'},
 {id:'g-home',name:'Domácnosť a bývanie',kind:'expense',color:'#bd8266'},
 {id:'g-car',name:'Auto a doprava',kind:'expense',color:'#5c91c9'},
 {id:'g-children',name:'Deti',kind:'expense',color:'#b887cc'},
 {id:'g-health',name:'Zdravie',kind:'expense',color:'#a35ac1'},
 {id:'g-personal',name:'Osobné výdavky',kind:'expense',color:'#db78ac'},
 {id:'g-sport',name:'Šport',kind:'expense',color:'#3ba181'},
 {id:'g-travel',name:'Dovolenka a výlety',kind:'expense',color:'#4faebd'},
 {id:'g-leisure',name:'Zábava a oslavy',kind:'expense',color:'#d28f74'},
 {id:'g-other',name:'Ostatné',kind:'expense',color:'#8d97aa'}
];
const LEGACY_GROUPS={
 salary:'g-income','other-income':'g-income',xtb:'g-transfer',savings:'g-transfer','holiday-savings':'g-transfer',
 food:'g-food',restaurant:'g-food','work-food':'g-food',
 bills:'g-home',house:'g-home',media:'g-home',
 fuel:'g-car','car-other':'g-car',
 'children-clothes':'g-children',medicine:'g-health',clothes:'g-personal',
 football:'g-sport',cycling:'g-sport',running:'g-sport',trips:'g-travel',
 gifts:'g-leisure',betting:'g-leisure',alcohol:'g-leisure',
 unexpected:'g-other','other-expense':'g-other'
};
const LEGACY_SHORT_NAMES={
 food:'Potraviny',restaurant:'Reštaurácie','work-food':'Strava v práci',
 fuel:'Tankovanie','car-other':'Servis a opravy',
 house:'Vybavenie domácnosti',media:'TV / internet / mobil',
 'children-clothes':'Oblečenie detí',clothes:'Oblečenie / kaderníctvo',
 bills:'Energie / hypotéka / poistka',medicine:'Lekári a lieky',trips:'Výlety',
 'other-expense':'Ostatné výdavky'
};
// Nové podkategórie doplníme iba pri prvom prechode zo starej aplikácie.
// Identifikátory existujúcich kategórií ani historických zápisov sa nemenia.
const EXTRA_CATEGORIES=[
 ['sg-food-delivery','Donáška jedla','g-food'],['sg-food-coffee','Káva a občerstvenie','g-food'],
 ['sg-home-mortgage','Hypotéka / nájom','g-home'],['sg-home-electric','Elektrina','g-home'],
 ['sg-home-gas','Plyn','g-home'],['sg-home-water','Voda','g-home'],
 ['sg-home-internet','Internet','g-home'],['sg-home-phone','Mobil','g-home'],
 ['sg-home-insurance','Poistenie domácnosti','g-home'],['sg-home-maintenance','Údržba / opravy','g-home'],
 ['sg-car-insurance','PZP / havarijné','g-car'],['sg-car-parking','Parkovanie','g-car'],
 ['sg-car-highway','Diaľničná známka / mýto','g-car'],['sg-car-check','STK / EK','g-car'],
 ['sg-children-school','Škola / škôlka','g-children'],['sg-children-clubs','Krúžky / šport','g-children'],
 ['sg-children-toys','Hračky','g-children'],['sg-children-health','Zdravie detí','g-children'],
 ['sg-health-dentist','Zubár','g-health'],['sg-health-optics','Okuliare / optika','g-health'],
 ['sg-personal-cosmetics','Kozmetika a hygiena','g-personal'],['sg-personal-hair','Kaderníctvo','g-personal'],
 ['sg-sport-equipment','Športové vybavenie','g-sport'],['sg-sport-gym','Posilňovňa','g-sport'],
 ['sg-travel-stay','Ubytovanie','g-travel'],['sg-travel-transport','Doprava na dovolenke','g-travel'],
 ['sg-travel-food','Strava na dovolenke','g-travel'],['sg-travel-tickets','Vstupné / atrakcie','g-travel'],
 ['sg-leisure-gifts','Darčeky','g-leisure'],['sg-leisure-culture','Kino / kultúra','g-leisure'],
 ['sg-other-fees','Bankové a iné poplatky','g-other']
];
function defaultGroupFor(kind){return kind==='income'?'g-income':kind==='transfer'?'g-transfer':'g-other';}
function migrateGroups(o){
 for(const r of o.recurring||[]){if(!Array.isArray(r.skippedPeriods))r.skippedPeriods=[];}
 if(!Array.isArray(o.groups)){
  o.groups=structuredClone(DEFAULT_GROUPS);
  for(const c of o.categories){
   c.groupId=LEGACY_GROUPS[c.id]||defaultGroupFor(c.kind);
   const old=DEFAULT_CATEGORIES.find(x=>x.id===c.id);
   if(old&&c.name===old.name&&LEGACY_SHORT_NAMES[c.id])c.name=LEGACY_SHORT_NAMES[c.id];
  }
  const known=new Set(o.categories.map(x=>x.id));
  for(const [id,name,groupId] of EXTRA_CATEGORIES){
   if(known.has(id))continue;
   const parent=o.groups.find(g=>g.id===groupId);
   o.categories.push({id,name,kind:'expense',groupId,color:parent.color});
  }
 }
 for(const c of o.categories){
  if(!o.groups.some(g=>g.id===c.groupId&&g.kind===c.kind)){
   let fallback=o.groups.find(g=>g.kind===c.kind);
   if(!fallback){fallback={id:id(),name:kinds[c.kind]||'Ostatné',kind:c.kind,color:c.color||'#8d97aa'};o.groups.push(fallback);}
   c.groupId=fallback.id;
  }
 }
 return o;
}
const fmt=new Intl.NumberFormat('sk-SK',{style:'currency',currency:'EUR'});
const dFmt=new Intl.DateTimeFormat('sk-SK',{day:'numeric',month:'numeric',year:'numeric'});
const monthFmt=new Intl.DateTimeFormat('sk-SK',{month:'long',year:'numeric'});
const dateFmt=new Intl.DateTimeFormat('sk-SK',{day:'numeric',month:'short'});
const today=()=>dateString(new Date());
const kinds={income:'Príjem',expense:'Výdavok',transfer:'Presun / sporenie'};
const kindSigns={income:'+',expense:'−',transfer:'↗'};
const icons={income:'↙',expense:'↗',transfer:'⇄'};
function dateString(date){return date.getFullYear()+'-'+String(date.getMonth()+1).padStart(2,'0')+'-'+String(date.getDate()).padStart(2,'0');}
function fromDateString(s){const a=String(s).split('-').map(Number);return new Date(a[0],a[1]-1,a[2]);}
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function money(n){return fmt.format(Math.abs(n||0));}
function id(){return (globalThis.crypto&&crypto.randomUUID)?crypto.randomUUID():'id-'+Date.now()+'-'+Math.random().toString(36).slice(2,9);}
function initialDB(){return migrateGroups({version:1,settings:{startDay:10},categories:structuredClone(DEFAULT_CATEGORIES),entries:[],recurring:[]});}
function loadDB(){try{const raw=localStorage.getItem(STORAGE_KEY);if(!raw)return initialDB();const obj=JSON.parse(raw);if(!Array.isArray(obj.entries)||!Array.isArray(obj.categories)||!Array.isArray(obj.recurring))return initialDB();obj.settings=obj.settings||{startDay:10};obj.settings.startDay=Number(obj.settings.startDay)===1?1:10;return migrateGroups(obj);}catch(e){return initialDB();}}
let db=loadDB();let tab='home';let selectedPeriod=periodForDate(today());let modalState=null;let toastTimer;let reportGroupFilter='all';
function save(){try{localStorage.setItem(STORAGE_KEY,JSON.stringify(db));window.financeBridge?.handleLocalSave?.();return true;}catch(e){toast('Úložisko je plné alebo nedostupné. Vytvor si zálohu.');return false;}}
function toast(msg){const el=document.getElementById('toast');el.textContent=msg;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),3000);}
function periodForDate(s){const d=fromDateString(s);if(d.getDate()<db.settings.startDay)d.setMonth(d.getMonth()-1);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');}
function shiftPeriod(key,delta){const [y,m]=key.split('-').map(Number);const d=new Date(y,m-1+delta,1);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');}
function periodDate(key){const [y,m]=key.split('-').map(Number);return new Date(y,m-1,db.settings.startDay);}
function periodLabel(key){const [y,m]=key.split('-').map(Number);return monthFmt.format(new Date(y,m-1,1));}
function periodRange(key){const start=periodDate(key);const end=periodDate(shiftPeriod(key,1));end.setDate(end.getDate()-1);return `${dFmt.format(start)} – ${dFmt.format(end)}`;}
function monthEntries(key){return db.entries.filter(e=>periodForDate(e.date)===key);}
function catById(categoryId){return db.categories.find(c=>c.id===categoryId)||{name:'Neznáma podkategória',kind:'expense',color:'#9aa3b0',groupId:'g-other'};}
function groupById(groupId){return db.groups.find(g=>g.id===groupId)||{id:groupId,name:'Neznáma kategória',kind:'expense',color:'#9aa3b0'};}
function groupsFor(kind){return db.groups.filter(g=>g.kind===kind);}
function childrenFor(kind,groupId){return db.categories.filter(c=>c.kind===kind&&c.groupId===groupId);}
function fullCategoryName(categoryId){const c=catById(categoryId);return groupById(c.groupId).name+' · '+c.name;}
function expensesByGroup(key){const acc={};for(const e of monthEntries(key).filter(e=>e.kind==='expense')){const groupId=catById(e.category).groupId;acc[groupId]=(acc[groupId]||0)+Number(e.amount);}return Object.entries(acc).map(([id,value])=>({id,cat:groupById(id),value})).sort((a,b)=>b.value-a.value);}

function sumKind(entries,kind){return Math.round(entries.filter(e=>e.kind===kind).reduce((a,e)=>a+Number(e.amount),0)*100)/100;}
function totals(key){const es=monthEntries(key);const income=sumKind(es,'income'),expense=sumKind(es,'expense'),transfer=sumKind(es,'transfer');return {income,expense,transfer,remaining:Math.round((income-expense-transfer)*100)/100,entries:es};}
function expensesByCategory(key){const acc={};for(const e of monthEntries(key).filter(e=>e.kind==='expense'))acc[e.category]=(acc[e.category]||0)+Number(e.amount);return Object.entries(acc).map(([id,value])=>({cat:catById(id),id,value})).sort((a,b)=>b.value-a.value);}
function badgePeriod(){return `<div class="period-picker"><button data-action="previous-period" aria-label="Predchádzajúci mesiac">‹</button><strong>${esc(periodLabel(selectedPeriod))}</strong><button data-action="next-period" aria-label="Nasledujúci mesiac">›</button></div>`;}
function pageHead(title,subtitle){return `<div class="page-heading"><div><h1>${esc(title)}</h1><p>${esc(subtitle)}</p></div>${badgePeriod()}</div>`;}
function kpi(name,value,kind,hint){return `<div class="card kpi ${kind}"><small>${name}</small><strong>${value<0?'−':''}${money(value)}</strong><div class="kpi-hint">${hint}</div></div>`;}
function periodKpis(){const t=totals(selectedPeriod);return `<div class="kpi-grid">${kpi('Príjmy',t.income,'income','Prijaté peniaze')}${kpi('Výdavky',t.expense,'expense','Skutočná spotreba')}${kpi('Presuny / sporenie',t.transfer,'transfer','XTB a odložené peniaze')}${kpi('Voľný zostatok',t.remaining,'net','Príjmy − výdavky − presuny')}</div>`;}
function donutChart(){const cats=expensesByGroup(selectedPeriod),total=cats.reduce((s,e)=>s+e.value,0);if(!total)return `<div class="empty"><div class="glyph">◌</div><strong>Zatiaľ bez výdavkov</strong>Keď pridáš prvý výdavok, ukáže sa tu rozdelenie podľa hlavných kategórií.</div>`;
 const visible=cats.slice(0,5),others=cats.slice(5).reduce((s,c)=>s+c.value,0);if(others)visible.push({cat:{name:'Ostatné kategórie',color:'#b4bdcb'},value:others});let cumulative=0;const segments=visible.map(o=>{const start=cumulative;cumulative+=o.value/total*100;return `${o.cat.color} ${start}% ${cumulative}%`;}).join(',');return `<div class="donut-wrap"><div class="donut" style="background:conic-gradient(${segments})"><div class="donut-middle"><strong>${money(total)}</strong><span>výdavky</span></div></div><div class="legend">${visible.map(o=>`<div class="legend-row"><div class="legend-label"><span class="dot" style="background:${esc(o.cat.color)}"></span><span>${esc(o.cat.name)}</span></div><span class="amount">${money(o.value)}</span></div>`).join('')}</div></div>`;}

function renderEntry(e){const c=catById(e.category);const sign=kindSigns[e.kind]||'';return `<div class="entry-row"><div class="icon-circle" style="background:${c.color}1e;color:${c.color}">${icons[e.kind]||'•'}</div><div class="entry-info"><strong>${esc(fullCategoryName(e.category))}</strong><small>${esc(dFmt.format(fromDateString(e.date)))}${e.note?' · '+esc(e.note):''}</small></div><div class="entry-amount ${esc(e.kind)}">${sign} ${money(e.amount)}</div><button class="icon-btn" data-action="edit-entry" data-id="${esc(e.id)}" aria-label="Upraviť zápis">✎</button></div>`;}

function templateDone(t,key){return db.entries.some(e=>e.recurringId===t.id&&(e.recurringPeriod===key||(!e.recurringPeriod&&periodForDate(e.date)===key)));}
function recurringWasSkipped(t,key){return Array.isArray(t.skippedPeriods)&&t.skippedPeriods.includes(key);}
// Automatický zápis vznikne iba v deň splatnosti alebo neskôr, po otvorení aplikácie.
// Stabilné ID + evidencia vynechania chránia pred dvojitým zápisom na dvoch zariadeniach.
function runAutomaticRecurring(){
 const now=today(),current=periodForDate(now);let added=0;
 for(const t of db.recurring){
  if(!t.auto||!/^\d{4}-\d{2}-\d{2}$/.test(t.autoFromDate||'')||!db.categories.some(c=>c.id===t.category&&c.kind===t.kind))continue;
  let key=periodForDate(t.autoFromDate);
  const oldest=shiftPeriod(current,-35);
  if(key<oldest)key=oldest;
  for(let i=0;i<36&&key<=current;i++,key=shiftPeriod(key,1)){
   const due=dueDate(t,key);
   if(due<t.autoFromDate||due>now||recurringWasSkipped(t,key)||templateDone(t,key))continue;
   const entryId='auto-'+t.id+'-'+key;
   if(db.entries.some(e=>e.id===entryId))continue;
   db.entries.push({id:entryId,kind:t.kind,category:t.category,amount:Number(t.amount),date:due,note:'Automaticky: '+t.name,recurringId:t.id,recurringPeriod:key,generatedAutomatically:true,created:new Date().toISOString()});
   added++;
  }
 }
 if(added){save();render();toast(added===1?'Pravidelná platba bola automaticky zapísaná.':`${added} pravidelných platieb bolo automaticky zapísaných.`);}
 return added;
}
function dueDate(template,key){const [y,m]=key.split('-').map(Number);const monthIndex=m-1+(Number(template.day)<db.settings.startDay?1:0);const last=new Date(y,monthIndex+1,0).getDate();return dateString(new Date(y,monthIndex,Math.min(Number(template.day),last)));}
function recurringPanel(){if(!db.recurring.length)return `<div class="empty"><div class="glyph">↻</div><strong>Pravidelné platby</strong>Pridaj napríklad hypotéku, internet alebo výplatu v Nastaveniach. V novom mesiaci sa znova zobrazia.</div>`;
 const data=[...db.recurring].sort((a,b)=>a.day-b.day);return `<div class="recurring-list">${data.map(t=>{const c=catById(t.category),done=templateDone(t,selectedPeriod);return `<div class="recurring-row"><div class="icon-circle" style="background:${c.color}1e;color:${c.color}">${icons[t.kind]}</div><div class="entry-info"><strong>${esc(t.name)}</strong><small>${esc(fullCategoryName(t.category))} · ${dateFmt.format(fromDateString(dueDate(t,selectedPeriod)))} · ${t.auto?'Automaticky':'Na potvrdenie'}</small></div><span class="entry-amount ${esc(t.kind)}">${money(t.amount)}</span>${done?'<span class="done-tag">✓ Zapísané</span>':t.auto&&dueDate(t,selectedPeriod)>today()?'<span class="waiting-tag">Čaká na dátum</span>':`<button class="mini-btn" data-action="pay-recurring" data-id="${esc(t.id)}">${recurringWasSkipped(t,selectedPeriod)?'Zapísať ručne':t.auto?'Zapísať teraz':'Zapísať'}</button>`}</div>`;}).join('')}</div>`;}
function recentEntries(key,limit){const arr=monthEntries(key).sort((a,b)=>b.date.localeCompare(a.date)||b.created.localeCompare(a.created));if(!arr.length)return `<div class="empty"><div class="glyph">＋</div><strong>Žiadne zápisy</strong>Prvý príjem alebo výdavok pridáš zeleným tlačidlom +.</div>`;return `<div class="entry-list">${arr.slice(0,limit).map(renderEntry).join('')}</div>`;}
function lastMonths(n){return Array.from({length:n},(_,i)=>shiftPeriod(selectedPeriod,i-n+1));}
function trendChart(){const keys=lastMonths(6),max=Math.max(1,...keys.flatMap(k=>{const v=totals(k);return [v.income,v.expense];}));return `<div class="compare-bars">${keys.map(k=>{const a=totals(k);return `<div><div class="compare-label"><strong style="text-transform:capitalize">${esc(periodLabel(k))}</strong><span>${money(a.income)} / ${money(a.expense)}</span></div><div class="bar-track" title="Príjmy ${money(a.income)}"><div class="bar-fill" style="width:${100*a.income/max}%"></div></div><div class="bar-track" style="margin-top:4px" title="Výdavky ${money(a.expense)}"><div class="bar-fill expense" style="width:${100*a.expense/max}%"></div></div></div>`;}).join('')}<div style="font-size:11px;color:var(--muted)"><span class="dot" style="background:var(--green);display:inline-block"></span> Príjmy &nbsp; <span class="dot" style="background:#e36c76;display:inline-block"></span> Výdavky</div></div>`;}
function renderHome(){return pageHead('Tvoj finančný prehľad',`Obdobie ${periodRange(selectedPeriod)}`)+periodKpis()+`<div class="two-col"><section class="card"><div class="section-header"><h2 class="panel-title">Kam odchádzajú peniaze</h2><button class="text-button" data-nav="reports">Detail →</button></div>${donutChart()}</section><section class="card"><div class="section-header"><h2 class="panel-title">Pravidelné položky</h2><button class="text-button" data-nav="settings">Upraviť →</button></div>${recurringPanel()}</section></div><div class="two-col" style="margin-top:16px"><section class="card"><div class="section-header"><h2 class="panel-title">Posledné zápisy</h2><button class="text-button" data-nav="entries">Všetky →</button></div>${recentEntries(selectedPeriod,5)}</section><section class="card"><h2 class="panel-title">Príjmy vs. výdavky</h2><p class="section-sub">Posledných 6 období</p>${trendChart()}</section></div>`;}
function renderEntries(){const arr=monthEntries(selectedPeriod).sort((a,b)=>b.date.localeCompare(a.date)||b.created.localeCompare(a.created));return pageHead('Všetky zápisy',`Obdobie ${periodRange(selectedPeriod)}`)+periodKpis()+`<section class="card"><div class="section-header"><h2 class="panel-title">Záznamy (${arr.length})</h2><button class="primary-btn" data-action="add">+ Nový zápis</button></div>${arr.length?`<div class="entry-list">${arr.map(renderEntry).join('')}</div>`:recentEntries(selectedPeriod,5)}</section>`;}
function comparisonTable(rows,heading,firstColumn){return `<section class="card" style="margin-top:16px"><h2 class="panel-title">${esc(heading)}</h2><div class="table-wrap"><table class="data-table"><thead><tr><th>${esc(firstColumn)}</th><th>Predchádzajúci</th><th>Aktuálny</th><th>Rozdiel</th></tr></thead><tbody>${rows.length?rows.map(row=>{const delta=row.now-row.before;return `<tr><td>${esc(row.name)}</td><td>${money(row.before)}</td><td>${money(row.now)}</td><td class="${delta>0?'delta-up':'delta-down'}">${delta>0?'+':delta<0?'−':''}${money(delta)}</td></tr>`;}).join(''):'<tr><td colspan="4" style="text-align:center;color:var(--muted)">Zatiaľ bez výdavkov.</td></tr>'}</tbody></table></div></section>`;}
function renderReports(){
 const months=lastMonths(6),prev=shiftPeriod(selectedPeriod,-1),allG=expensesByGroup(selectedPeriod),oldG=Object.fromEntries(expensesByGroup(prev).map(x=>[x.id,x.value]));
 const groupIds=new Set([...allG.map(x=>x.id),...Object.keys(oldG)]);
 const groupRows=[...groupIds].map(id=>({id,name:groupById(id).name,now:allG.find(x=>x.id===id)?.value||0,before:oldG[id]||0})).sort((a,b)=>b.now-a.now);
 const nowS=expensesByCategory(selectedPeriod),prevS=expensesByCategory(prev),oldS=Object.fromEntries(prevS.map(x=>[x.id,x.value]));
 const ids=new Set([...nowS.map(x=>x.id),...Object.keys(oldS)]);
 const childRows=[...ids].filter(id=>reportGroupFilter==='all'||catById(id).groupId===reportGroupFilter).map(id=>({id,name:fullCategoryName(id),now:nowS.find(x=>x.id===id)?.value||0,before:oldS[id]||0})).sort((a,b)=>b.now-a.now);
 return pageHead('Analýza financií',`Porovnanie období · ${periodRange(selectedPeriod)}`)+periodKpis()+`<div class="two-col"><section class="card"><h2 class="panel-title">Vývoj za 6 období</h2><p class="section-sub">Zelená = príjmy, červená = výdavky</p>${trendChart()}</section><section class="card"><h2 class="panel-title">Výdavky podľa kategórií</h2>${donutChart()}</section></div><section class="card" style="margin-top:16px"><h2 class="panel-title">Mesačné porovnanie</h2><div class="table-wrap"><table class="data-table"><thead><tr><th>Obdobie</th><th>Príjmy</th><th>Výdavky</th><th>Sporenie</th><th>Zostatok</th></tr></thead><tbody>${months.map(k=>{const t=totals(k);return `<tr><td style="text-transform:capitalize">${esc(periodLabel(k))}</td><td>${money(t.income)}</td><td>${money(t.expense)}</td><td>${money(t.transfer)}</td><td class="amount" style="color:${t.remaining<0?'var(--red)':'var(--green)'}">${t.remaining<0?'−':''}${money(t.remaining)}</td></tr>`;}).join('')}</tbody></table></div></section>${comparisonTable(groupRows,'Hlavné kategórie oproti minulému obdobiu','Kategória')}<section class="card" style="margin-top:16px"><div class="section-header report-filter-heading"><h2 class="panel-title">Podkategórie – podrobné porovnanie</h2><div class="field report-filter"><label for="report-group-filter">Filtrovať kategóriu</label><select id="report-group-filter"><option value="all">Všetky kategórie</option>${groupsFor('expense').map(g=>`<option value="${esc(g.id)}" ${g.id===reportGroupFilter?'selected':''}>${esc(g.name)}</option>`).join('')}</select></div></div><div class="table-wrap"><table class="data-table"><thead><tr><th>Podkategória</th><th>Predchádzajúci</th><th>Aktuálny</th><th>Rozdiel</th></tr></thead><tbody>${childRows.length?childRows.map(row=>{const delta=row.now-row.before;return `<tr><td>${esc(row.name)}</td><td>${money(row.before)}</td><td>${money(row.now)}</td><td class="${delta>0?'delta-up':'delta-down'}">${delta>0?'+':delta<0?'−':''}${money(delta)}</td></tr>`;}).join(''):'<tr><td colspan="4" style="text-align:center;color:var(--muted)">V tomto výbere zatiaľ nie sú výdavky.</td></tr>'}</tbody></table></div></section>`;
}

function groupOptionsFor(kind,selected=''){return groupsFor(kind).map(g=>`<option value="${esc(g.id)}" ${g.id===selected?'selected':''}>${esc(g.name)}</option>`).join('');}
function childOptionsFor(kind,groupId,selected=''){return childrenFor(kind,groupId).map(c=>`<option value="${esc(c.id)}" ${c.id===selected?'selected':''}>${esc(c.name)}</option>`).join('');}
function groupListOptions(){return ['expense','income','transfer'].map(k=>`<optgroup label="${esc(kinds[k])}">${groupOptionsFor(k)}</optgroup>`).join('');}
function renderSettings(){
 const groupsMarkup=['expense','income','transfer'].map(kind=>`<div class="group-type-title">${kind==='expense'?'Výdavky':kind==='income'?'Príjmy':'Sporenie a presuny'}</div>${groupsFor(kind).map(g=>`<div class="manage-group"><div class="manage-group-header"><div class="manage-group-name"><span class="dot" style="background:${g.color}"></span><strong>${esc(g.name)}</strong><span class="tiny-counter">${childrenFor(kind,g.id).length} podkat.</span></div><div class="manage-actions"><button class="icon-btn" data-action="rename-group" data-id="${esc(g.id)}" title="Premenovať kategóriu" aria-label="Premenovať ${esc(g.name)}">✎</button><button class="icon-btn" data-action="delete-group" data-id="${esc(g.id)}" title="Odstrániť kategóriu" aria-label="Odstrániť ${esc(g.name)}">×</button></div></div><div class="subcategory-chips">${childrenFor(kind,g.id).map(c=>`<span class="category-chip"><span class="dot" style="background:${c.color}"></span>${esc(c.name)}<button class="chip-edit" data-action="rename-category" data-id="${esc(c.id)}" aria-label="Premenovať podkategóriu ${esc(c.name)}">✎</button><button class="chip-delete" data-action="delete-category" data-id="${esc(c.id)}" aria-label="Odstrániť podkategóriu ${esc(c.name)}">×</button></span>`).join('')||'<span class="empty-sub">Bez podkategórií</span>'}</div></div>`).join('')}`).join('');
 const recurringKind='expense',firstGroup=groupsFor(recurringKind)[0]?.id||'';
 return `<div class="page-heading"><div><h1>Nastavenia</h1><p>Kategórie, podkategórie, pravidelné platby a bezpečné zálohy</p></div></div><section class="card sync-card"><h2 class="panel-title">☁ Synchronizácia PC a mobilu</h2><p class="section-sub">Jeden súkromný účet na oboch zariadeniach. Po pripojení sa zmeny bezpečne prenesú.</p><div id="finance-sync-panel" class="sync-content">Pripravujem spojenie…</div></section><div class="two-col"><section class="card"><div class="setting-block"><h3>Účtovné obdobie</h3><p>Rozpočet môže začínať 1. alebo 10. deň mesiaca.</p><div class="field"><label for="start-day">Začiatok mesiaca</label><select id="start-day"><option value="1" ${db.settings.startDay===1?'selected':''}>1. deň – kalendárny mesiac</option><option value="10" ${db.settings.startDay===10?'selected':''}>10. deň – výplatný mesiac</option></select></div></div><div class="setting-block"><h3>Pridať hlavnú kategóriu</h3><form id="group-form" class="form-grid"><div class="field full"><label>Názov kategórie</label><input name="name" maxlength="65" placeholder="Napr. Domáce zvieratá" required></div><div class="field"><label>Typ</label><select name="kind"><option value="expense">Výdavok</option><option value="income">Príjem</option><option value="transfer">Presun / sporenie</option></select></div><div style="align-self:end"><button class="primary-btn" type="submit">+ Kategória</button></div></form></div><div class="setting-block"><h3>Pridať podkategóriu</h3><p>Podkategóriu priradíš ku konkrétnej hlavnej kategórii. Zobrazí sa pri nových zápisoch aj v analýze.</p><form id="subcategory-form" class="form-grid"><div class="field full"><label>Názov podkategórie</label><input name="name" maxlength="65" placeholder="Napr. Veterinár" required></div><div class="field full"><label>Hlavná kategória</label><select name="groupId" required>${groupListOptions()}</select></div><div class="field full"><button class="primary-btn" type="submit">+ Podkategória</button></div></form></div><div class="setting-block"><h3>Moje kategórie a podkategórie</h3><p>Pomocou ✎ ich môžeš premenovať. Odstránenie používanej podkategórie je zablokované, aby sa zachovali staré zápisy.</p>${groupsMarkup}</div></section><section class="card"><div class="setting-block"><h3>Pravidelné položky</h3><p>Pre platby s pevnou sumou môžeš zapnúť automatický zápis. Vznikne po dátume splatnosti, keď otvoríš aplikáciu a načítajú sa synchronizované údaje. Premenlivé platby zostanú na potvrdenie.</p><form id="recurring-form" class="form-grid"><div class="field full"><label>Názov</label><input name="name" maxlength="70" placeholder="Napr. Hypotéka" required></div><div class="field"><label>Typ</label><select name="kind" id="recurring-kind"><option value="expense">Výdavok</option><option value="income">Príjem</option><option value="transfer">Presun / sporenie</option></select></div><div class="field"><label>Hlavná kategória</label><select name="groupId" id="recurring-group">${groupOptionsFor(recurringKind,firstGroup)}</select></div><div class="field full"><label>Podkategória</label><select name="category" id="recurring-category">${childOptionsFor(recurringKind,firstGroup)}</select></div><div class="field"><label>Suma (€)</label><input name="amount" inputmode="decimal" placeholder="0,00" required></div><div class="field"><label>Deň v mesiaci</label><input name="day" type="number" min="1" max="31" value="15" required></div><label class="auto-recurring-choice full"><input type="checkbox" name="auto" value="yes"><span><strong>Automaticky zapisovať</strong><small>Po dátume splatnosti bez tlačidla Zapísať</small></span></label><div class="field full"><button class="primary-btn" type="submit">+ Pridať pravidelnú položku</button></div></form><div style="margin-top:18px">${db.recurring.length?db.recurring.map(t=>`<div class="entry-row"><div class="entry-info"><strong>${esc(t.name)}</strong><small>${esc(fullCategoryName(t.category))} · ${t.day}. deň</small></div><strong class="entry-amount">${money(t.amount)}</strong><button class="auto-toggle ${t.auto?'on':''}" type="button" data-action="toggle-recurring-auto" data-id="${esc(t.id)}" aria-pressed="${!!t.auto}" title="Prepnúť automatický zápis">${t.auto?'● Auto':'○ Ručne'}</button><button class="icon-btn" data-action="delete-recurring" data-id="${esc(t.id)}" title="Odstrániť">×</button></div>`).join(''):'<div class="tips">Zatiaľ nemáš žiadnu pravidelnú platbu.</div>'}</div></div><div class="setting-block"><h3>Záloha a export</h3><p>Lokálna kópia je uložená v tomto zariadení. Ak aktivuješ synchronizáciu, dáta sa zároveň ukladajú do Firebase. Zálohuj aj ručne.</p><div class="button-row"><button class="outline-btn" data-action="export-json">Stiahnuť zálohu JSON</button><button class="outline-btn" data-action="export-csv">Export do CSV</button></div><div style="margin-top:12px" class="field"><label for="import-backup">Obnoviť údaje zo zálohy JSON</label><input id="import-backup" type="file" accept=".json,application/json" /></div><div class="notice" style="margin-top:15px">Dôležité: pred aktualizáciou a pri väčších zmenách si stiahni zálohu JSON. Pri vymazaní dát prehliadača alebo strate mobilu môžeš prísť o zápisy. Pri aktívnej synchronizácii používaj na oboch zariadeniach rovnaký prihlasovací účet. Zálohy JSON si odkladaj aj nezávisle od Firebase.</div></div></section></div>`;
}

function render(){const content=document.getElementById('content');content.innerHTML=tab==='home'?renderHome():tab==='entries'?renderEntries():tab==='reports'?renderReports():renderSettings();document.querySelectorAll('.nav-btn').forEach(el=>el.classList.toggle('active',el.dataset.nav===tab));document.getElementById('add-fab').style.display=tab==='settings'?'none':'';window.financeSync?.renderPanel?.();}
function chooseDefaultDate(){return periodForDate(today())===selectedPeriod?today():dateString(periodDate(selectedPeriod));}
function openModal(entry=null,recurring=null){const category=entry?.category||recurring?.category||'';modalState={id:entry?.id||null,kind:entry?.kind||recurring?.kind||'expense',groupId:category?catById(category).groupId:'',category,amount:entry?.amount??recurring?.amount??'',date:entry?.date||(recurring?dueDate(recurring,selectedPeriod):chooseDefaultDate()),note:entry?.note??'',recurringId:entry?.recurringId||recurring?.id||null,recurringPeriod:entry?.recurringPeriod||(recurring?selectedPeriod:null),generatedAutomatically:!!entry?.generatedAutomatically};renderModal();}
function renderModal(){if(!modalState)return;const m=modalState;const groups=groupsFor(m.kind);if(!groups.some(g=>g.id===m.groupId))m.groupId=groups[0]?.id||'';const subs=childrenFor(m.kind,m.groupId);if(!subs.some(c=>c.id===m.category))m.category=subs[0]?.id||'';
 document.getElementById('modal-root').innerHTML=`<div class="modal-backdrop" data-action="close-modal-backdrop"><div class="modal-panel" role="dialog" aria-modal="true" aria-label="Nový finančný zápis"><div class="modal-header"><h2>${m.id?'Upraviť zápis':'Nový zápis'}</h2><button data-action="close-modal" aria-label="Zavrieť">×</button></div><div class="segmented">${['expense','income','transfer'].map(k=>`<button type="button" class="segment-btn ${m.kind===k?'selected':''}" data-action="modal-kind" data-kind="${k}">${k==='expense'?'Výdavok':k==='income'?'Príjem':'Presun'}</button>`).join('')}</div><form id="entry-form" class="form-grid"><div class="field full"><label for="entry-group">Hlavná kategória</label><select id="entry-group" name="groupId" required>${groupOptionsFor(m.kind,m.groupId)}</select></div><div class="field full"><label for="entry-category">Podkategória</label><select id="entry-category" name="category" required>${childOptionsFor(m.kind,m.groupId,m.category)}</select>${!subs.length?'<div class="field-help">Táto kategória nemá podkategórie. Pridaj ich v Nastaveniach.</div>':''}</div><div class="field"><label for="entry-amount">Suma (€)</label><input id="entry-amount" name="amount" inputmode="decimal" value="${esc(m.amount)}" placeholder="0,00" required autocomplete="off" /></div><div class="field"><label for="entry-date">Dátum</label><input id="entry-date" name="date" type="date" value="${esc(m.date)}" required /></div><div class="field full"><label for="entry-note">Poznámka (nepovinná)</label><input id="entry-note" name="note" maxlength="160" value="${esc(m.note)}" placeholder="Napr. nákup v obchode" /></div>${m.kind==='transfer'?'<div class="field-help full">Presuny na sporenie a investície sa nezapočítajú do spotreby domácnosti, ale znížia voľný zostatok.</div>':''}<div class="modal-actions full">${m.id?'<button type="button" class="danger-btn" data-action="delete-entry" data-id="'+esc(m.id)+'">Odstrániť</button>':''}<button type="button" class="outline-btn" data-action="close-modal">Zrušiť</button><button class="primary-btn" type="submit" ${subs.length?'':'disabled'}>${m.id?'Uložiť zmeny':'Uložiť zápis'}</button></div></form></div></div>`;
 document.getElementById('entry-amount').focus();}
function updateModalDraft(){if(!modalState)return;const el=document.getElementById('entry-form');if(!el)return;modalState.amount=el.elements.amount.value;modalState.groupId=el.elements.groupId.value;modalState.category=el.elements.category.value;modalState.date=el.elements.date.value;modalState.note=el.elements.note.value;}

function closeModal(){modalState=null;document.getElementById('modal-root').innerHTML='';}
function parsePositiveAmount(v){const n=Number(String(v).trim().replace(/\s/g,'').replace(',','.'));return Number.isFinite(n)&&n>0?Math.round(n*100)/100:null;}
function submitEntry(form){const data=new FormData(form),amount=parsePositiveAmount(data.get('amount')),date=String(data.get('date')||''),category=String(data.get('category')||''),groupId=String(data.get('groupId')||'');if(amount===null){toast('Zadaj platnú kladnú sumu.');return;}if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||dateString(fromDateString(date))!==date){toast('Zadaj platný dátum.');return;}if(!db.categories.some(c=>c.id===category&&c.kind===modalState.kind&&c.groupId===groupId)){toast('Vyber platnú kategóriu a podkategóriu.');return;}const entry={id:modalState.id||id(),kind:modalState.kind,category,amount,date,note:String(data.get('note')||'').trim().slice(0,160),recurringId:modalState.recurringId||null,recurringPeriod:modalState.recurringPeriod||null,generatedAutomatically:modalState.generatedAutomatically||false,created:new Date().toISOString()};if(modalState.id){const i=db.entries.findIndex(e=>e.id===modalState.id);if(i<0){toast('Zápis sa nenašiel.');return;}entry.created=db.entries[i].created;db.entries[i]=entry;}else db.entries.push(entry);if(entry.recurringId&&entry.recurringPeriod){const t=db.recurring.find(x=>x.id===entry.recurringId);if(t?.skippedPeriods)t.skippedPeriods=t.skippedPeriods.filter(k=>k!==entry.recurringPeriod);}save();const p=periodForDate(date);selectedPeriod=p;closeModal();render();toast('Zápis bol uložený.');}
function exportFile(filename,data,type){const blob=new Blob([data],{type});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);}
function exportJSON(){exportFile('moje-financie-zaloha-'+today()+'.json',JSON.stringify(db,null,2),'application/json');toast('Záloha bola pripravená na stiahnutie.');}
function exportCSV(){const header=['Dátum','Typ','Hlavná kategória','Podkategória','Suma EUR','Poznámka'];const rows=db.entries.slice().sort((a,b)=>a.date.localeCompare(b.date)).map(e=>{const c=catById(e.category);return [e.date,kinds[e.kind],groupById(c.groupId).name,c.name,Number(e.amount).toFixed(2).replace('.',','),e.note||''];});const csv='\ufeff'+[header,...rows].map(row=>row.map(s=>'"'+String(s??'').replaceAll('"','""')+'"').join(';')).join('\r\n');exportFile('moje-financie-zapisy-'+today()+'.csv',csv,'text/csv;charset=utf-8');toast('CSV súbor bol pripravený.');}

function validBackup(o){return !!(o&&o.version===1&&o.settings&&[1,10].includes(Number(o.settings.startDay))&&Array.isArray(o.categories)&&o.categories.length<1000&&o.categories.every(c=>c&&typeof c.id==='string'&&typeof c.name==='string'&&['income','expense','transfer'].includes(c.kind)&&typeof c.color==='string')&&Array.isArray(o.entries)&&o.entries.length<100000&&o.entries.every(e=>e&&typeof e.id==='string'&&typeof e.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(e.date)&&['income','expense','transfer'].includes(e.kind)&&typeof e.category==='string'&&Number.isFinite(Number(e.amount))&&Number(e.amount)>0)&&Array.isArray(o.recurring)&&o.recurring.length<1000&&(!('groups' in o)||(Array.isArray(o.groups)&&o.groups.length<1000&&o.groups.every(g=>g&&typeof g.id==='string'&&typeof g.name==='string'&&['income','expense','transfer'].includes(g.kind)&&typeof g.color==='string'))));}
function statusOnline(){const el=document.getElementById('network-pill');el.textContent=navigator.onLine?'● Bezplatne':'● Offline režim';}
document.addEventListener('click',e=>{
 const n=e.target.closest('[data-nav]');if(n){tab=n.dataset.nav;render();window.scrollTo(0,0);return;}
 const target=e.target.closest('[data-action]');if(!target)return;const action=target.dataset.action,entryId=target.dataset.id;
 if(action==='previous-period'||action==='next-period'){selectedPeriod=shiftPeriod(selectedPeriod,action==='previous-period'?-1:1);render();}
 else if(action==='add')openModal();
 else if(action==='edit-entry'){const entry=db.entries.find(x=>x.id===entryId);if(entry)openModal(entry);}
 else if(action==='pay-recurring'){const r=db.recurring.find(x=>x.id===entryId);if(r&&!templateDone(r,selectedPeriod))openModal(null,r);}
 else if(action==='close-modal')closeModal();
 else if(action==='close-modal-backdrop'&&e.target===target)closeModal();
 else if(action==='modal-kind'){updateModalDraft();modalState.kind=target.dataset.kind;modalState.groupId='';modalState.category='';renderModal();}

 else if(action==='delete-entry'){if(confirm('Naozaj odstrániť tento zápis?')){
   const old=db.entries.find(x=>x.id===entryId),t=db.recurring.find(x=>x.id===old?.recurringId);
   if(t?.auto&&old){const key=old.recurringPeriod||periodForDate(old.date);if(!Array.isArray(t.skippedPeriods))t.skippedPeriods=[];if(!t.skippedPeriods.includes(key))t.skippedPeriods.push(key);}
   db.entries=db.entries.filter(x=>x.id!==entryId);save();closeModal();render();toast(t?.auto?'Zápis odstránený. V tomto období sa automaticky neobnoví.':'Zápis odstránený.');
  }}
 else if(action==='toggle-recurring-auto'){
  const t=db.recurring.find(x=>x.id===entryId);if(!t)return;
  t.auto=!t.auto;
  if(t.auto)t.autoFromDate=today();
  save();render();if(t.auto){runAutomaticRecurring();toast('Automatický zápis zapnutý. Platí od najbližšej splatnosti.');}
  else toast('Automatický zápis vypnutý. Už zaúčtované platby zostávajú.');
 }
 else if(action==='delete-recurring'){if(confirm('Odstrániť pravidelnú položku? Už zapísané platby zostanú zachované.')){db.recurring=db.recurring.filter(x=>x.id!==entryId);save();render();}}
 else if(action==='delete-category'){if(db.entries.some(x=>x.category===entryId)||db.recurring.some(x=>x.category===entryId)){toast('Podkategória sa už používa. Zostáva zachovaná kvôli histórii.');return;}if(!confirm('Odstrániť túto podkategóriu?'))return;db.categories=db.categories.filter(x=>x.id!==entryId);save();render();}
 else if(action==='rename-category'){const c=db.categories.find(x=>x.id===entryId);if(!c)return;const name=prompt('Nový názov podkategórie:',c.name)?.trim().slice(0,65);if(!name||name===c.name)return;if(db.categories.some(x=>x.groupId===c.groupId&&x.id!==c.id&&x.name.toLowerCase()===name.toLowerCase())){toast('Taká podkategória už existuje.');return;}c.name=name;save();render();toast('Podkategória premenovaná aj v histórii.');}
 else if(action==='rename-group'){const g=db.groups.find(x=>x.id===entryId);if(!g)return;const name=prompt('Nový názov hlavnej kategórie:',g.name)?.trim().slice(0,65);if(!name||name===g.name)return;if(db.groups.some(x=>x.kind===g.kind&&x.id!==g.id&&x.name.toLowerCase()===name.toLowerCase())){toast('Taká kategória už existuje.');return;}g.name=name;save();render();toast('Kategória premenovaná aj v histórii.');}
 else if(action==='delete-group'){if(db.categories.some(x=>x.groupId===entryId)){toast('Kategória obsahuje podkategórie. Najprv ich vymaž alebo presuň.');return;}if(!confirm('Odstrániť prázdnu kategóriu?'))return;db.groups=db.groups.filter(x=>x.id!==entryId);if(reportGroupFilter===entryId)reportGroupFilter='all';save();render();}

 else if(action==='export-json')exportJSON();
 else if(action==='export-csv')exportCSV();
});
document.addEventListener('submit',e=>{
 if(e.target.id==='entry-form'){e.preventDefault();submitEntry(e.target);}
 else if(e.target.id==='group-form'){e.preventDefault();const f=new FormData(e.target),name=String(f.get('name')||'').trim().slice(0,65),kind=String(f.get('kind')||'');if(!name||!kinds[kind])return;if(db.groups.some(g=>g.kind===kind&&g.name.toLowerCase()===name.toLowerCase())){toast('Taká kategória už existuje.');return;}const color=kind==='expense'?'#9b8cb9':kind==='income'?'#23ae8a':'#6d87d4';db.groups.push({id:id(),name,kind,color});save();render();toast('Hlavná kategória pridaná. Teraz jej pridaj podkategórie.');}
 else if(e.target.id==='subcategory-form'){e.preventDefault();const f=new FormData(e.target),name=String(f.get('name')||'').trim().slice(0,65),groupId=String(f.get('groupId')||''),g=db.groups.find(x=>x.id===groupId);if(!name||!g)return;if(db.categories.some(c=>c.groupId===groupId&&c.name.toLowerCase()===name.toLowerCase())){toast('Podkategória s týmto názvom už existuje.');return;}db.categories.push({id:id(),name,kind:g.kind,groupId:g.id,color:g.color});save();render();toast('Podkategória pridaná.');}

 else if(e.target.id==='recurring-form'){e.preventDefault();const f=new FormData(e.target),name=String(f.get('name')||'').trim().slice(0,70),kind=String(f.get('kind')||''),groupId=String(f.get('groupId')||''),category=String(f.get('category')||''),amount=parsePositiveAmount(f.get('amount')),day=Number(f.get('day'));if(!name||!amount||!Number.isInteger(day)||day<1||day>31||!db.categories.some(c=>c.id===category&&c.kind===kind&&c.groupId===groupId)){toast('Skontroluj údaje pravidelnej položky.');return;}db.recurring.push({id:id(),name,kind,category,amount,day,auto:f.get('auto')==='yes',autoFromDate:f.get('auto')==='yes'?today():null,skippedPeriods:[]});save();render();runAutomaticRecurring();toast('Pravidelná položka pridaná.');}
});
document.addEventListener('change',async e=>{
 if(e.target.id==='start-day'){if(!confirm('Zmena začiatku mesiaca zmení rozdelenie existujúcich zápisov do období. Pokračovať?')){render();return;}db.settings.startDay=Number(e.target.value)===1?1:10;selectedPeriod=periodForDate(today());save();render();toast('Nastavenie obdobia zmenené.');}
 else if(e.target.id==='entry-group'){updateModalDraft();modalState.groupId=e.target.value;modalState.category='';renderModal();}
 else if(e.target.id==='recurring-kind'){const g=document.getElementById('recurring-group'),c=document.getElementById('recurring-category');if(g&&c){g.innerHTML=groupOptionsFor(e.target.value);c.innerHTML=childOptionsFor(e.target.value,g.value);}}
 else if(e.target.id==='recurring-group'){const kind=document.getElementById('recurring-kind')?.value||'expense',c=document.getElementById('recurring-category');if(c)c.innerHTML=childOptionsFor(kind,e.target.value);}
 else if(e.target.id==='report-group-filter'){reportGroupFilter=e.target.value;render();}

 else if(e.target.id==='import-backup'){const file=e.target.files?.[0];if(!file)return;try{const parsed=JSON.parse(await file.text());if(!validBackup(parsed)){toast('Súbor nie je platná záloha tejto aplikácie.');return;}if(window.financeSync?.isConnected?.()){toast('Pri synchronizácii import nie je povolený. Najprv vytvor zálohu a odhlás synchronizáciu.');return;}if(!confirm('Obnoviť zálohu? Tým prepíšeš VŠETKY existujúce zápisy a nastavenia v tomto zariadení.'))return;db=migrateGroups(parsed);save();reportGroupFilter='all';selectedPeriod=periodForDate(today());tab='home';render();toast('Záloha bola obnovená.');}catch(err){toast('Nepodarilo sa prečítať zálohu.');}}
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&modalState)closeModal();});
window.addEventListener('online',statusOnline);window.addEventListener('offline',statusOnline);
window.addEventListener('focus',()=>{if(window.financeSync?.isConnected?.())runAutomaticRecurring();});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&window.financeSync?.isConnected?.())runAutomaticRecurring();});
window.financeBridge={
 runAutomaticRecurring,
 read(){return structuredClone(db);},
 validate(o){return validBackup(o);},
 apply(remote){
  if(!validBackup(remote))throw Error('Neplatné cloudové údaje');
  db=migrateGroups(structuredClone(remote));
  localStorage.setItem(STORAGE_KEY,JSON.stringify(db));
  selectedPeriod=periodForDate(today());
  reportGroupFilter='all';
  render();
 },
 handleLocalSave:null
};
statusOnline();render();
if('serviceWorker' in navigator&&location.protocol!=='file:'){window.addEventListener('load',()=>navigator.serviceWorker.register('./service-worker.js').catch(()=>{}));}
