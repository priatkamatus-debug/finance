/* Moje financie 4 — synchronizácia, bezpečné automatické zápisy. */
import { firebaseConfig } from './firebase-config.js';
// Načítaj vzdialené knižnice až keď je konfigurácia vyplnená. Lokálna aplikácia funguje aj bez internetu.
let initializeApp, getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, sendPasswordResetEmail, signOut;
let getFirestore, doc, getDoc, onSnapshot, runTransaction, serverTimestamp;

const bridge = window.financeBridge;
const clone = value => JSON.parse(JSON.stringify(value));
const same = (a,b) => JSON.stringify(a)===JSON.stringify(b);
const esc = value => String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const sets = ['groups','categories','entries','recurring'];
const BASE_PREFIX = 'moje_financie_sync_base_';
const configReady = !!(firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId && firebaseConfig.authDomain);
let auth, firestore, account=null, record=null, stopListener=null;
let base=null, revision=0, busy=false, latestWhileBusy=null, timer=null;
let phase=configReady?'loading':'unconfigured', errorMessage='';
let initialCloud=null;

function diff(oldState,newState){
  const ops=[];
  if(!same(oldState.settings,newState.settings))ops.push({type:'settings',value:clone(newState.settings)});
  for(const key of sets){
    const oldMap = new Map((oldState[key]||[]).map(x=>[x.id,x]));
    const newMap = new Map((newState[key]||[]).map(x=>[x.id,x]));
    for(const [id,value] of newMap){if(!oldMap.has(id)||!same(oldMap.get(id),value))ops.push({type:'upsert',key,id,value:clone(value)});}
    for(const id of oldMap.keys()){if(!newMap.has(id))ops.push({type:'delete',key,id});}
  }
  return ops;
}
function applyOps(state,ops){
  for(const op of ops){
    if(op.type==='settings'){state.settings=clone(op.value);continue;}
    if(!sets.includes(op.key))continue;
    if(op.type==='upsert'){
      const pos=state[op.key].findIndex(x=>x.id===op.id);
      if(pos>=0)state[op.key][pos]=clone(op.value);
      else state[op.key].push(clone(op.value));
    }
    if(op.type==='delete')state[op.key]=state[op.key].filter(x=>x.id!==op.id);
  }
  return state;
}
function storeBase(){
  if(account && base) localStorage.setItem(BASE_PREFIX+account.uid,JSON.stringify(base));
}
function readBase(uid){
  try{const x=JSON.parse(localStorage.getItem(BASE_PREFIX+uid));return bridge.validate(x)?x:null;}catch{return null;}
}
function cloudData(snapshot){
  const d=snapshot.data();
  if(!d||!bridge.validate(d.payload))throw new Error('Údaje v cloude nemajú správny formát. Import bol zastavený.');
  return {data:clone(d.payload),revision:Number(d.revision)||0};
}
function checkSize(data){
  if(!bridge.validate(data))throw new Error('Nedajú sa synchronizovať neplatné údaje.');
  if(new TextEncoder().encode(JSON.stringify(data)).length>850000)
    throw new Error('Cloudová záloha je príliš veľká pre jeden dokument. Stiahni JSON zálohu a kontaktuj podporu k prechodu na viac dokumentov.');
}
function presentError(e){
  if(e?.code==='auth/invalid-email')return 'Zadaj platnú e-mailovú adresu.';
  if(e?.code==='auth/weak-password')return 'Heslo je príliš slabé. Použi aspoň 6 znakov, ideálne dlhšie heslo.';
  if(e?.code==='auth/email-already-in-use')return 'Tento e-mail už má účet. Použi Prihlásiť sa.';
  if(e?.code==='auth/invalid-credential'||e?.code==='auth/wrong-password')return 'Nesprávny e-mail alebo heslo.';
  if(e?.code==='permission-denied')return 'Databáza odmietla prístup. Skontroluj pravidlá Firestore Rules a prihlásenie.';
  if(e?.code==='unavailable')return 'Nedostupný server / internet. Zmeny zostávajú uložené v zariadení.';
  return String(e?.message||'Neznáma chyba').slice(0,230);
}
function setPhase(next,msg='') { phase=next;errorMessage=msg;renderPanel();updatePill(); }
function updatePill(){
 const pill=document.getElementById('network-pill');if(!pill)return;
 if(!navigator.onLine){pill.textContent='● Offline – lokálne';return;}
 if(phase==='connected'){
  const pending=base && diff(base,bridge.read()).length>0;
  pill.textContent=busy||pending?'● Ukladám do cloudu':'● Cloud pripojený';
 }else pill.textContent=phase==='error'?'● Cloud problém':'● Lokálne údaje';
}
function statusLine(text,color=''){return `<div class="sync-status"><span class="sync-dot ${color}"></span>${esc(text)}</div>`;}
function renderPanel(){
 const el=document.getElementById('finance-sync-panel');if(!el)return;
 if(phase==='unconfigured'){
  el.innerHTML=statusLine('Cloud zatiaľ nie je nastavený','warning')+'<p>Aplikácia funguje lokálne. Na zapnutie cloudu vytvor Firebase projekt a vyplň súbor <code>firebase-config.js</code> (návod v balíčku).</p>';return;
 }
 if(phase==='loading') {el.innerHTML=statusLine('Pripájam k Firebase…');return;}
 if(!account){
  el.innerHTML=statusLine('Neprihlásený účet','warning')+`<p>Vytvor si účet pre synchronizáciu a použi <strong>rovnaký e-mail a heslo</strong> na PC aj v mobile. Účet GitHub je odlišný.</p>
  <form id="sync-auth-form" class="sync-auth-grid" autocomplete="on">
    <div><label for="sync-email">E-mail</label><input id="sync-email" type="email" name="email" autocomplete="email" required maxlength="254"></div>
    <div><label for="sync-password">Heslo</label><input id="sync-password" type="password" name="password" autocomplete="current-password" minlength="6" required></div>
    <div class="wide sync-buttons"><button type="submit" class="primary-btn" data-auth-mode="login">Prihlásiť sa</button><button type="submit" class="outline-btn" data-auth-mode="register">Vytvoriť účet</button></div>
  </form><button class="sync-password-reset" data-sync-action="reset-password">Zabudnuté heslo?</button>
  ${errorMessage?`<p class="sync-err">${esc(errorMessage)}</p>`:''}`;return;
 }
 const accountInfo=`<p>Prihlásený: <span class="sync-email">${esc(account.email)}</span></p>`;
 const signout='<button class="outline-btn" data-sync-action="signout">Odhlásiť účet</button>';
 if(phase==='loading') {el.innerHTML=statusLine('Čítam cloud…')+accountInfo;return;}
 if(phase==='empty'){
   el.innerHTML=statusLine('Cloud je zatiaľ prázdny','warning')+accountInfo+`<p>Na tomto zariadení máš <strong>${bridge.read().entries.length} zápisov</strong>. Prvé nahratie urob na počítači, kde máš aktuálne údaje. Neprenesie sa nič, kým nepotvrdíš.</p><div class="sync-buttons"><button class="primary-btn" data-sync-action="upload-first">Nahrať údaje z tohto zariadenia do cloudu</button>${signout}</div>${errorMessage?`<p class="sync-err">${esc(errorMessage)}</p>`:''}`;return;
 }
 if(phase==='choose'){
   el.innerHTML=statusLine('Cloud už obsahuje údaje','warning')+accountInfo+`<p>Cloud obsahuje <strong>${initialCloud?.entries.length??0} zápisov</strong>. V tomto zariadení ich máš ${bridge.read().entries.length}. Na synchronizáciu načítaj cloud; <strong>lokálne zápisy v tomto zariadení sa nahradia</strong>. Ak si tu zapísal niečo nové, najskôr stiahni JSON zálohu.</p><div class="sync-buttons"><button class="primary-btn" data-sync-action="use-cloud">Načítať cloud a zapnúť synchronizáciu</button>${signout}</div>${errorMessage?`<p class="sync-err">${esc(errorMessage)}</p>`:''}`;return;
 }
 if(phase==='connected'){
   const pending=base?diff(base,bridge.read()).length:0;
   el.innerHTML=statusLine(!navigator.onLine?'Offline – nové zmeny zatiaľ len v tomto zariadení':busy||pending?'Čaká sa na potvrdenie cloudu…':'Synchronizácia je zapnutá','ok')+accountInfo+`<p>Obe zariadenia majú mať rovnaký účet. Zmeny sa pri pripojení odošlú automaticky. ${pending?`<strong>Nesynchronizovaných zmien: ${pending}.</strong>`:'Posledné známe zmeny sú uložené.'}</p><div class="sync-buttons"><button class="outline-btn" data-sync-action="sync-now">Synchronizovať teraz</button>${signout}</div><div class="sync-note">Odporúčanie: raz za mesiac si aj tak stiahni zálohu JSON. Pri súčasnej úprave toho istého zápisu na dvoch zariadeniach môže rozhodovať posledná uložená zmena.</div>${errorMessage?`<p class="sync-err">${esc(errorMessage)}</p>`:''}`;return;
 }
 el.innerHTML=statusLine('Cloud má problém s pripojením','bad')+accountInfo+`<p>Údaje zostávajú v zariadení. ${esc(errorMessage)}</p><div class="sync-buttons"><button class="outline-btn" data-sync-action="retry">Skúsiť znova</button>${signout}</div>`;
}
function disconnect(){
  if(stopListener){stopListener();stopListener=null;}
  clearTimeout(timer);busy=false;latestWhileBusy=null;record=null;initialCloud=null;base=null;revision=0;
}
async function startUser(user){
  disconnect();account=user;setPhase('loading');
  record=doc(firestore,'users',user.uid,'finance','state');
  try{
    const snap=await getDoc(record);
    if(auth.currentUser?.uid!==user.uid)return;
    if(!snap.exists()){base=null;setPhase('empty');return;}
    const remote=cloudData(snap);
    const cached=readBase(user.uid);
    if(!cached){initialCloud=remote.data;revision=remote.revision;setPhase('choose');return;}
    base=cached;
    revision=0;
    setPhase('connected');beginListening();
  }catch(err){setPhase('error',presentError(err));}
}
function beginListening(){
 if(!record || phase!=='connected')return;
 if(stopListener)stopListener();
 stopListener=onSnapshot(record,snap=>{
   if(!snap.exists()){setPhase('error','Cloudové údaje neexistujú. Nič nebolo prepísané.');return;}
   try{
     const remote=cloudData(snap);
     if(busy){if(!latestWhileBusy||remote.revision>latestWhileBusy.revision)latestWhileBusy=remote;return;}
     acceptRemote(remote);
   }catch(e){setPhase('error',presentError(e));}
 },e=>setPhase('error',presentError(e)));
}
function acceptRemote(remote){
 if(remote.revision<revision)return;
 // Rovnaká revízia je znovu emitovaná aj po otvorení stránky. Nevymaž lokálne zmeny.
 const beforeBase=base||clone(remote.data);
 const unsent=diff(beforeBase,bridge.read());
 const merged=applyOps(clone(remote.data),unsent);
 base=clone(remote.data);revision=remote.revision;storeBase();
 if(!same(bridge.read(),merged))bridge.apply(merged);
 updatePill();renderPanel();
 if(unsent.length)scheduleFlush();
 bridge.runAutomaticRecurring?.();
}
function scheduleFlush(){
 if(phase!=='connected')return;
 updatePill();renderPanel();
 clearTimeout(timer);
 timer=setTimeout(()=>{void flush();},250);
}
async function flush(){
 if(phase!=='connected'||busy||!base||!navigator.onLine)return;
 const atStart=bridge.read();const operations=diff(base,atStart);
 if(!operations.length){updatePill();return;}
 busy=true;updatePill();
 try{
   const committed=await runTransaction(firestore,async tx=>{
     const snap=await tx.get(record);
     if(!snap.exists())throw new Error('Cloudový dokument bol zmazaný.');
     const fromServer=cloudData(snap);
     const next=applyOps(clone(fromServer.data),operations);
     checkSize(next);
     const newRev=fromServer.revision+1;
     tx.set(record,{payload:next,revision:newRev,updatedAt:serverTimestamp()});
     return {data:next,revision:newRev};
   });
   const newSinceStart=diff(atStart,bridge.read());
   base=clone(committed.data);revision=Math.max(revision,committed.revision);storeBase();
   const newLocal=applyOps(clone(committed.data),newSinceStart);
   if(!same(bridge.read(),newLocal))bridge.apply(newLocal);
   bridge.runAutomaticRecurring?.();
   errorMessage='';
 }catch(err){errorMessage=presentError(err);}
 finally{
   busy=false;
   if(latestWhileBusy){const s=latestWhileBusy;latestWhileBusy=null;if(s.revision>revision)acceptRemote(s);}
   renderPanel();updatePill();
   if(errorMessage){/* zostávajú lokálne; používateľ môže zopakovať */}
   else if(base&&diff(base,bridge.read()).length)scheduleFlush();
 }
}
async function uploadFirst(){
 if(!account||phase!=='empty')return;
 if(!navigator.onLine){errorMessage='Najprv pripoj internet.';renderPanel();return;}
 const local=bridge.read();
 if(!confirm(`Nahrať ${local.entries.length} zápisov a všetky kategórie z TOHTO zariadenia do nového cloudu? Skontroluj, že ide o aktuálne údaje. Predtým si stiahni zálohu JSON.`))return;
 setPhase('loading');
 try{
  checkSize(local);
  const result=await runTransaction(firestore,async tx=>{
   const snap=await tx.get(record);
   if(snap.exists())throw new Error('Cloud už nie je prázdny. Zastavujem prvé nahratie.');
   tx.set(record,{payload:local,revision:1,updatedAt:serverTimestamp()});
   return true;
  });
  if(!result)return;
  base=clone(local);revision=0;storeBase();setPhase('connected');beginListening();
 }catch(e){setPhase('error',presentError(e));}
}
function useCloud(){
 if(phase!=='choose'||!initialCloud||!account)return;
 if(!confirm('Naozaj nahradiť lokálne zápisy v tomto zariadení dátami z cloudu? Ak máš nové lokálne zápisy, najskôr vytvor JSON zálohu.'))return;
 bridge.apply(initialCloud);
 base=clone(initialCloud);storeBase();revision=0;initialCloud=null;
 setPhase('connected');beginListening();
}
async function retry(){if(auth?.currentUser)await startUser(auth.currentUser);}
async function logout(){
 if(base&&diff(base,bridge.read()).length&&!confirm('Máš neodoslané úpravy. Odhlásiť účet aj tak? Zostanú lokálne a odošlú sa pri opätovnom prihlásení k tomuto účtu.'))return;
 try{await signOut(auth);}catch(err){errorMessage=presentError(err);renderPanel();}
}
async function accountAction(form,mode){
 if(!auth)return;
 const data=new FormData(form),email=String(data.get('email')||'').trim(),password=String(data.get('password')||'');
 if(password.length<6){errorMessage='Heslo musí mať aspoň 6 znakov.';renderPanel();return;}
 try{
  errorMessage='';setPhase('loading');
  if(mode==='register')await createUserWithEmailAndPassword(auth,email,password);
  else await signInWithEmailAndPassword(auth,email,password);
 }catch(err){account=null;setPhase('signed-out',presentError(err));}
}
async function resetPassword(){
 if(!auth)return;
 const email=prompt('Zadaj e-mail svojho účtu pre obnovu hesla:');
 if(!email)return;
 try{await sendPasswordResetEmail(auth,email.trim());alert('Ak účet existuje, dostaneš e-mail s postupom na zmenu hesla.');}
 catch(e){alert('Nepodarilo sa odoslať obnovu hesla: '+presentError(e));}
}
window.financeSync={renderPanel,isConnected:()=>phase==='connected'};
bridge.handleLocalSave=()=>{if(phase==='connected')scheduleFlush();};
document.addEventListener('submit',e=>{
 if(e.target.id!=='sync-auth-form')return;
 e.preventDefault();
 void accountAction(e.target,e.submitter?.dataset.authMode==='register'?'register':'login');
});
document.addEventListener('click',e=>{
 const element=e.target.closest('[data-sync-action]');if(!element)return;
 const action=element.dataset.syncAction;
 if(action==='upload-first')void uploadFirst();
 else if(action==='use-cloud')useCloud();
 else if(action==='retry')void retry();
 else if(action==='signout')void logout();
 else if(action==='reset-password')void resetPassword();
 else if(action==='sync-now')void flush();
});
window.addEventListener('online',()=>{updatePill();if(phase==='error'&&account)void retry();else if(phase==='connected')scheduleFlush();});
window.addEventListener('offline',()=>{updatePill();renderPanel();});
renderPanel();updatePill();
if(!configReady){bridge.runAutomaticRecurring?.();}
if(configReady){
  (async()=>{
  try{
    const [fbApp,fbAuth,fbStore]=await Promise.all([
      import('https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js'),
      import('https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js'),
      import('https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js')
    ]);
    ({initializeApp}=fbApp);
    ({getAuth,onAuthStateChanged,createUserWithEmailAndPassword,signInWithEmailAndPassword,sendPasswordResetEmail,signOut}=fbAuth);
    ({getFirestore,doc,getDoc,onSnapshot,runTransaction,serverTimestamp}=fbStore);
    const app=initializeApp(firebaseConfig);
    auth=getAuth(app);firestore=getFirestore(app);
    onAuthStateChanged(auth,user=>{
      if(user){void startUser(user);}
      else{disconnect();account=null;setPhase('signed-out');}
    },e=>setPhase('error',presentError(e)));
  }catch(e){setPhase('error',presentError(e));}
  })();
}
