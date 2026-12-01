// ===================== Spiel-Tab: Befehlsdeck (Normal) =====================
(function(){
// Deck: JEDE Einheit der Armee kommt pro Runde genau 1 mal dran (jeder Gewehrschützen-Trupp, jede Spezialeinheit, jedes Fahrzeug)
const S={round:1,deck:[],cur:null,newRound:false,sig:'',end:null,played:[],dead:[]};   // dead: IDs ausgeschiedener Einheiten (Totenkopf) – kommen nie wieder ins Deck   // played: IDs der Einheiten, die diese Runde schon dran waren   // end: Seite des Rundenende-Bildschirms (null = normale Karten)
const sigNow=()=>$('size').value;   // Deck startet nur neu bei neuer Größe ohne eigenes Deck oder beim Gedrückthalten von „Neue Karte“
function shuffle(a){ for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; }
// Alle Karten einer Seite aus der Armee (feste ID je Einheit, damit Neu-Würfeln mitten in der Runde sauber abgeglichen werden kann)
function armyCards(side){
  const out=[], cnt={}, sl=armies[side]||[];
  const nRif=sl.filter(x=>!x.veh&&x.rif).length; let r=0;
  for(const x of sl){
    let c;
    if(x.veh) c={side,kind:'veh',key:x.key};
    else if(x.rif){ r++; c={side,kind:'rif',n:r,of:nRif}; }
    else if(x.units&&x.units.length) c={side,kind:'spec',unit:x.units[0]};
    else continue;
    const base=c.kind==='veh'?'v:'+c.key:c.kind==='rif'?'r':'s:'+c.unit.key; cnt[base]=(cnt[base]||0)+1;
    c.id=side+':'+base+'#'+cnt[base]; if(!(S.dead||[]).includes(c.id)) out.push(c);
  }
  return out;
}
// Abwechselnd Deutsche und Alliierte: jede Seite wird für sich gemischt, dann im Reißverschluss zusammengelegt.
function zip(per,first){ const out=[]; let nx=first; while(per.de.length||per.al.length){ if(per[nx].length) out.push(per[nx].shift()); nx=nx==='de'?'al':'de'; } return out; }
function buildDeck(){ return zip({de:shuffle(armyCards('de')),al:shuffle(armyCards('al'))}, Math.random()<.5?'de':'al'); }
function reset(){ S.dead=[]; S.round=1; S.deck=buildDeck(); S.cur=null; S.newRound=false; S.end=null; S.played=[]; S.sig=sigNow(); takeCard(); }   // erste Karte liegt gleich offen: wer drückt, gibt ab
// Armee hat sich geändert: Deck abgleichen – wer diese Runde schon dran war, kommt nicht nochmal; fehlende Einheiten werden eingemischt,
// Einheiten, die es nicht mehr gibt, fliegen raus.
function syncDeck(){
  const played=new Set(S.played||[]); if(S.cur&&S.cur.id) played.add(S.cur.id);
  const want=[...armyCards('de'),...armyCards('al')].filter(c=>!played.has(c.id));
  const wantById=new Map(want.map(c=>[c.id,c]));
  const kept=S.deck.filter(c=>c.id&&wantById.has(c.id)).map(c=>wantById.get(c.id));
  const keptIds=new Set(kept.map(c=>c.id));
  for(const c of want) if(!keptIds.has(c.id)) kept.splice(Math.floor(Math.random()*(kept.length+1)),0,c);
  const per={de:kept.filter(c=>c.side==='de'),al:kept.filter(c=>c.side==='al')};
  S.deck=zip(per, S.cur?(S.cur.side==='de'?'al':'de'):(kept[0]?kept[0].side:'de'));
}
const AB_ID='abtruennige';
const hasAb=()=>{ const ms=typeof missionSetup==='function'?missionSetup():null; return !!(ms&&ms.exts&&ms.exts.some(e=>e.name==='Abtrünnige'))&&!(S.dead||[]).includes(AB_ID); };
const objList=()=>{ const ms=typeof missionSetup==='function'?missionSetup():null; return ms&&ms.objInfo?ms.objInfo:[]; };
window.spielReset=()=>{ reset(); if(typeof HIST!=='undefined') HIST.length=0; try{ overShown=''; }catch(e){}
  document.querySelectorAll('.sk-modal').forEach(m=>m.remove()); if(window.spielFanClose) spielFanClose(); window.scrollTo&&document.body.classList.contains('on-spiel')&&window.scrollTo({top:0});   // Spiel-Bildschirm ganz zurücksetzen (Sieg-/Nachschub-Fenster, Fächer)
  render(); if(window.netChanged) netChanged(); };   // auch der Zurück-Verlauf beginnt neu
// Armeen neu gewürfelt: Deck und Runde bleiben. Fahrzeugkarten von Fahrzeugen, die es nicht mehr gibt, fliegen raus;
// neue Fahrzeuge kommen ab der nächsten Runde ins Deck.
window.spielArmies=()=>{ if(S.sig!==sigNow()) return render();
  if(S.end===null) syncDeck(); render(); };
// Verlauf für „Zurück“ (Pfeil 4 s gedrückt halten): Spielstand vor jedem Aufdecken merken
const HIST=[];
window.spielUndo=()=>undo();
// Totenkopf: gezeigte Einheit scheidet aus (auch für alle kommenden Runden), dann gleich die nächste Karte. Zurück holt sie wieder.
window.spielCanKill=()=>S.end===-0.5||(S.end===null&&!!S.cur&&!!S.cur.id);
window.spielKill=()=>{ if(S.end===-0.5){ const snap=JSON.stringify(S); S.dead=[...(S.dead||[]),AB_ID]; draw(); HIST[HIST.length-1]=snap; return true; }   // Abtrünnige ausgeschieden
  if(S.end!==null||!S.cur||!S.cur.id) return false; const snap=JSON.stringify(S);
  S.dead=[...(S.dead||[]),S.cur.id]; S.deck=S.deck.filter(c=>c.id!==S.cur.id); draw(); HIST[HIST.length-1]=snap; return true; };
// Zurück blättert nur: ausgeschiedene Einheiten (Totenkopf) bleiben ausgeschieden – ihre Karten werden übersprungen
function undo(){ const dead=S.dead||[]; let i=HIST.length-1, st=null;
  for(;i>=0;i--){ const c=JSON.parse(HIST[i]); if(c.cur&&c.cur.id&&dead.includes(c.cur.id)) continue; if(c.end===-0.5&&dead.includes('abtruennige')) continue; st=c; break; }
  if(!st) return false; HIST.length=i;
  st.dead=[...dead]; st.deck=(st.deck||[]).filter(c=>!dead.includes(c.id)); st.played=(st.played||[]).filter(id=>!dead.includes(id));
  Object.assign(S,st); S.newRound=false; render(); if(window.netChanged) netChanged(); return true; }
function draw(){
  if($('sp-next')&&$('sp-next').disabled) return;
  HIST.push(JSON.stringify(S)); if(HIST.length>80) HIST.shift();
  if(S.sig!==sigNow()) reset();
  S.newRound=false;
  // Deck leer: erst das Rundenende (jedes Missionsziel einzeln), danach neue Runde
  if(!S.deck.length){
    const n=objList().length;
    if(S.end===null){ S.end=-1; S.cur=null; render(); if(window.netChanged) netChanged(); return; }   // -1 = Rauch & Feuer
    const nx=S.end===-1&&hasAb()?-0.5:(S.end<0?0:S.end+1);   // Rauch und Feuer → Abtrünnige → Missionsziele
    if(S.end!==null && nx<=n-1){ S.end=nx; render(); if(window.netChanged) netChanged(); return; }
    S.end=null; S.round++; S.deck=buildDeck(); S.played=[]; S.newRound=true;
  }
  takeCard(); render(); if(window.netChanged) netChanged();
}
function takeCard(){
  const c=S.deck.shift(); if(!c){ S.cur=null; return; }
  if(c.id) S.played.push(c.id);
  if(c.kind==='spec'&&!c.unit){   // alter Spielstand ohne feste Einheit: zufällig eine Spezialeinheit
    const sp=(armies[c.side]||[]).filter(x=>!x.veh&&x.units&&x.units.length&&!(x.rif));
    const sl=sp[Math.floor(Math.random()*sp.length)]; c.unit=sl?sl.units[0]:null;
  }
  S.cur=c;
}
const ARROW='<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M8 24 H38 M26 11 L39 24 L26 37"/></svg>';
function objRow(name){
  const tr=[...document.querySelectorAll('#missionsziel-tabelle tbody tr')].find(r=>r.cells[0].textContent.trim()===name);
  return tr?{ziel:tr.cells[1].innerHTML,ueber:tr.cells[2].innerHTML}:{ziel:'–',ueber:'–'};
}
const FIRE_ART=`<svg class="fire-art" viewBox="0 0 320 190" aria-hidden="true">
  <defs>
    <radialGradient id="fg-glow" cx="50%" cy="85%" r="60%"><stop offset="0" stop-color="#ffb347" stop-opacity=".55"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/></radialGradient>
    <linearGradient id="fg-out" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#b3200e"/><stop offset=".55" stop-color="#e2531a"/><stop offset="1" stop-color="#f28b22" stop-opacity=".9"/></linearGradient>
    <linearGradient id="fg-mid" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#f06a12"/><stop offset="1" stop-color="#ffc23d"/></linearGradient>
    <linearGradient id="fg-in" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ffd659"/><stop offset="1" stop-color="#fff4c2"/></linearGradient>
    <radialGradient id="sm" cx="45%" cy="40%" r="60%"><stop offset="0" stop-color="#8d8a7c"/><stop offset="1" stop-color="#4a4840"/></radialGradient>
  </defs>
  <ellipse cx="160" cy="160" rx="150" ry="60" fill="url(#fg-glow)"/>
  <g class="smoke" fill="url(#sm)" opacity=".88">
    <circle class="s1" cx="128" cy="60" r="30"/><circle class="s1" cx="160" cy="44" r="36"/><circle class="s1" cx="198" cy="58" r="28"/>
    <circle class="s2" cx="110" cy="28" r="22"/><circle class="s2" cx="150" cy="14" r="24"/><circle class="s2" cx="190" cy="20" r="26"/><circle class="s2" cx="226" cy="34" r="18"/>
    <circle class="s3" cx="240" cy="90" r="26"/><circle class="s3" cx="268" cy="70" r="20"/><circle class="s3" cx="62" cy="100" r="22"/><circle class="s3" cx="44" cy="78" r="16"/>
  </g>
  <g class="flame f1"><path fill="url(#fg-out)" d="M160 176c-44 0-66-22-62-52 3-24 22-34 20-58 18 14 22 32 22 44 6-20 4-46 22-74 6 30 26 44 30 70 4-12 2-22-2-32 18 14 32 34 30 58-2 30-22 44-60 44z"/></g>
  <g class="flame f2"><path fill="url(#fg-mid)" d="M160 174c-30 0-44-16-40-38 3-16 14-22 14-38 12 10 14 22 14 30 6-14 6-30 18-48 4 22 18 30 20 50 3-6 2-14 0-20 12 10 18 24 16 38-2 18-16 26-42 26z"/></g>
  <g class="flame f3"><path fill="url(#fg-in)" d="M160 172c-16 0-24-9-22-22 2-10 8-14 8-24 8 6 10 14 10 20 4-8 4-18 10-28 4 14 12 20 12 32 1 14-6 22-18 22z"/></g>
  <g fill="#2b2117" stroke="#120c07" stroke-width="2">
    <rect x="96" y="166" width="128" height="12" rx="6" transform="rotate(-8 160 172)"/>
    <rect x="100" y="166" width="124" height="12" rx="6" transform="rotate(9 160 172)"/>
  </g>
  <g fill="#ffcf5a"><circle class="sp sp1" cx="124" cy="96" r="2"/><circle class="sp sp2" cx="204" cy="84" r="2.4"/><circle class="sp sp3" cx="178" cy="62" r="1.8"/><circle class="sp sp4" cx="140" cy="70" r="1.6"/></g>
</svg>`;
function abHTML(){
  const src=document.getElementById('abtruennige'); let txt='';
  if(src){ const c=src.cloneNode(true); c.querySelector('h2')?.remove(); [...c.querySelectorAll('p')].find(x=>x.textContent.includes('keinem Spieler'))?.remove(); [...c.querySelectorAll('p')].find(x=>x.textContent.includes('nur noch einen'))?.remove(); const l2=c.querySelectorAll('li')[1]; if(l2) l2.innerHTML=l2.innerHTML.replace('; diesmal','. Diesmal').replace(/\.\s*$/,' (sofern es noch einen 2. Trupp gibt).'); c.querySelectorAll('[id]').forEach(n=>n.removeAttribute('id')); txt=c.innerHTML; }
  return `<div class="gcard rend reab">
    <div class="gc-top">★ Rundenende · Runde ${S.round}</div>
    <div class="re-body">
      <div class="re-ic"><span class="re-emo">🏴</span></div>
      <h3 class="gc-name">Abtrünnige</h3>
      <div class="re-ab">${txt}</div>
    </div></div>`;
}
function fireHTML(){
  return `<div class="gcard rend refire">
    <div class="gc-top">★ Rundenende · Runde ${S.round}</div>
    <div class="re-body">
      <div class="fire-wrap">${FIRE_ART}</div>
      <h3 class="gc-name">Rauch und Feuer</h3>
      <div class="tw"><table class="rt kv re-tab">
        <tr><th>🔥 Feuer</th><td>Jede Einheit und jedes Fahrzeug im Feuer ist automatisch getroffen: Durchschlagswurf mit Durchschlag 3.</td></tr>
        <tr><th>Feuer aus</th><td>Feuer, die schon vor dieser Runde gebrannt haben, gehen jetzt aus. Feuer aus dieser Runde brennen bis zum Ende der nächsten Runde.</td></tr>
        <tr><th>💨 Rauch weg</th><td>Rauch, der schon vor dieser Runde lag, verzieht sich jetzt. Rauch aus dieser Runde bleibt bis zum Ende der nächsten Runde.</td></tr>
      </table></div>
      ${objList().length?'':'<p class="gc-note re-hint">Keine Missionsziele auf der Karte – danach beginnt direkt die nächste Runde.</p>'}
    </div></div>`;
}
const OBJ_ART={Transporter:'trans',Kampfflieger:'flieger','Artillerie':'art','Flak':'art'};
const FLAK_ART="<svg class=\"fig cmc\" viewBox=\"0 6 222 126\" aria-hidden=\"true\"><g><ellipse cx=\"111\" cy=\"124\" rx=\"90\" ry=\"5\" fill=\"rgba(70,50,20,.3)\"/><path d=\"M30 118 L110 100 L192 118\" fill=\"none\" stroke=\"#1f1a14\" stroke-width=\"7\" stroke-linecap=\"round\" opacity=\"1\"/><path d=\"M30 118 L110 100 L192 118\" fill=\"none\" stroke=\"#d6c497\" stroke-width=\"4\" stroke-linecap=\"round\" opacity=\"1\"/><path d=\"M110 100 V120\" fill=\"none\" stroke=\"#1f1a14\" stroke-width=\"6\" stroke-linecap=\"round\" opacity=\"1\"/><path d=\"M84 100 H138 V86 H84 Z\" fill=\"#d6c497\" stroke=\"#1f1a14\" stroke-width=\"2.6\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M92 86 L102 64 H124 L132 86 Z\" fill=\"#d6c497\" stroke=\"#1f1a14\" stroke-width=\"2.6\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M118 65 H124 L132 86 H122 Z\" fill=\"url(#hz-vde)\" stroke=\"none\"/><path d=\"M108 70 L166 18 L172 24 L114 76 Z\" fill=\"#4a4238\" stroke=\"#1f1a14\" stroke-width=\"2.6\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M114 76 L172 24 L176 28 L118 80 Z\" fill=\"#4a4238\" stroke=\"#1f1a14\" stroke-width=\"2.2\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><path d=\"M164 14 h10 v10 h-10 Z\" fill=\"#2a241c\" stroke=\"#1f1a14\" stroke-width=\"1.6\" stroke-linejoin=\"round\" stroke-linecap=\"round\"/><circle cx=\"80\" cy=\"78\" r=\"7\" fill=\"none\" stroke=\"#1f1a14\" stroke-width=\"1.8\"/><path d=\"M80 71 v14 M73 78 h14\" fill=\"none\" stroke=\"#1f1a14\" stroke-width=\"1.4\" stroke-linecap=\"round\" opacity=\"1\"/><path d=\"M105.8 93 h8.4 M110 88.8 v8.4\" fill=\"none\" stroke=\"#f6ecd4\" stroke-width=\"3.5999999999999996\" stroke-linecap=\"round\" opacity=\"1\"/><path d=\"M105.8 93 h8.4 M110 88.8 v8.4\" fill=\"none\" stroke=\"#1f1a14\" stroke-width=\"1.7999999999999998\" stroke-linecap=\"round\" opacity=\"1\"/></g></svg>";
function objIcon(o){
  if(o.flex){ const k=OBJ_ART[o.name]; const svg=o.name==='Flak'?FLAK_ART:(k&&ART[k]?ART[k]:''); return `<span class="re-art${o.name==='Flak'?' flak':''}">${svg}</span>`; }
  const p=PIECES.find(p=>p.name===o.name||(p.key==='wohn'&&o.name==='Wohnhaus')); return `<span class="re-emo">${p?p.icon:'⚑'}</span>`;
}
window.objIcon=objIcon;
function endHTML(){
  if(S.end===-0.5) return abHTML();
  if(S.end<0) return fireHTML();
  const L=objList(), i=S.end, o=L[i]; if(!o) return '';
  const row=objRow(o.name);
  const oc=typeof OBJ_COL!=='undefined'?OBJ_COL[i%OBJ_COL.length]:'#c91a1a', ot=typeof OBJ_TXT!=='undefined'?OBJ_TXT[i%OBJ_TXT.length]:'#fff';   // Farbe der Zielflagge (Blau, Grün, Rot, Gelb, Pink)
  return `<div class="gcard rend" style="--oc:${oc};--oct:${ot}">
    <div class="gc-top">★ Rundenende · Runde ${S.round}</div>
    <div class="re-body">
      <div class="re-ic">${objIcon(o)}</div>
      <h3 class="gc-name"><span class="re-flag">⚑</span> ${o.name}</h3>
      <div class="tw"><table class="rt kv re-tab">
        <tr><th>1–3</th><td>Nichts passiert.</td></tr>
        <tr><th>4–5 · Zieleffekt</th><td>${row.ziel}</td></tr>
        <tr><th>6 · Übereffekt</th><td>${row.ueber}</td></tr>
      </table></div>
      <p class="gc-note">Trupps beider Seiten am Ziel zählen (je höchstens 3), Differenz bilden. Die Seite mit mehr Trupps wirft so viele W6 wie die Differenz – nur der höchste Wurf zählt.</p>
    </div></div>`;
}
function cardHTML(c){
  const A=ART_FACTION[c.side]||ART, RIF=RIFLEMAN_FACTION[c.side]||RIFLEMAN, F=FACTIONS[c.side];
  let art='', name='', sub='', body='', notes='', artCls='';
  if(c.kind==='rif'){
    art=RIF.repeat(RIFLEMEN); artCls='five'; name='Gewehrschützen'; if(c.n){ const al=armyCards(c.side).filter(x=>x.kind==='rif').map(x=>x.id), k=al.indexOf(c.id); sub=k>=0?`Trupp ${k+1} von ${al.length}`:`Trupp ${c.n} von ${c.of}`; }   // zählt nur noch lebende Trupps (Totenkopf)
    body=weaponTable(['Gewehr']);
  } else if(c.kind==='spec'){
    const u=c.unit;
    if(!u){ name='Spezialeinheit'; body='<p class="gc-note">Diese Armee hat keine einzelne Spezialeinheit.</p>'; }
    else{
      art=A[u.key]; name=u.name;
      const names=u.abil&&u.abil.name==='Veteran'?['Nahkampfwaffe','Maschinengewehr']:(WEAPONS_OF[u.key]||[]);
      const sec=EXTRA_SECTION[u.key]&&document.querySelector('#'+EXTRA_SECTION[u.key]+' p');
      if(u.abil) notes+=`<div class="gc-abil"><div class="ga-h"><span class="ga-crest">${crestSVG(u.abil.name)}</span><span class="ga-n">${u.abil.name}</span><span class="ga-k">Generalsfähigkeit</span></div><p>${u.abil.text}</p></div>`;
      if(sec) notes+=`<p class="gc-note">${sec.textContent}</p>`;
      body+=weaponTable(names);
    }
  } else {
    const v=VEHICLES.find(x=>x.key===c.key); art=A[c.key]; artCls='veh'; name=v?v.name:c.key;
    const card=VEH_SECTION[c.key]&&document.getElementById(VEH_SECTION[c.key]);
    if(card){ const cl=card.cloneNode(true); cl.querySelector('h2')?.remove(); cl.querySelectorAll('[id]').forEach(n=>n.removeAttribute('id'));
      [...cl.querySelectorAll('table.wt')].map(t=>t.closest('.tw')||t).reverse().forEach(w=>cl.prepend(w));   // Waffen zuerst, dann Fahrzeugwerte
      body=cl.innerHTML; }
  }
  return `<div class="gcard ${c.side}">
    <div class="gc-top"><span class="gc-emb">${EMB[c.side]}</span>${F.name}</div>
    <div class="gc-art army ${c.side} ${artCls}">${art}</div>
    <h3 class="gc-name">${name}${c.kind==='spec'&&c.unit&&c.unit.abil?`<span class="gc-crest" title="Generalsfähigkeit: ${c.unit.abil.name}">${crestSVG(c.unit.abil.name)}</span>`:''}</h3>${sub?`<div class="gc-sub">${sub}</div>`:''}
    <div class="gc-body">${body}</div>${notes?`<div class="gc-notes">${notes}</div>`:''}</div>`;
}
let lastCardKey=null;
// Passende Kurz-Animation zur Einheit. replay=true: sofort (Bild angetippt), sonst nach dem Umdrehen.
function playFx(gc,c,replay){
  const art=gc&&gc.querySelector('.gc-art'); if(!art||!c) return;
  art.classList.remove('anim','replay'); [...art.classList].filter(k=>k.startsWith('anim-')||k.startsWith('g-')).forEach(k=>art.classList.remove(k));
  art.querySelectorAll('.fxl').forEach(n=>n.remove()); gc.classList.remove('fx-shake','flip-in','no-flip'); void art.offsetWidth;
  const kind=c.kind==='rif'?'rif':c.kind==='veh'?c.key:(c.unit?c.unit.key:''); if(!kind) return;
  if(!is3dOn()){ gc.classList.add(replay?'no-flip':'flip-in'); return; }   // 2D: keine Schuss-Animationen (weder Trupps noch Fahrzeuge)
  const abil=kind==='general'&&c.unit&&c.unit.abil?c.unit.abil.name:'';
  art.classList.add('anim','anim-'+kind); if(replay) art.classList.add('replay');
  if(abil) art.classList.add('g-'+abil.normalize('NFD').replace(/[^A-Za-z]/g,'').toLowerCase());
  const fx=abil?(FX_GEN[abil]||FX.general):(FX[kind]||[]), base=replay?0:.26;
  if(fx.length) art.insertAdjacentHTML('beforeend','<span class="fxl">'+fx.map(f=>fxEl(f,base)).join('')+'</span>');
  if(fx.length&&!is3dOn()){ fx2dSounds(fx,kind,abil,base); const l=art.querySelector('.fxl'); if(art.querySelector('img.f3d')){ l.style.visibility='hidden'; fx2dAim(art,fx,l,kind); setTimeout(()=>{ l.style.visibility=''; },400); } }   // 2D: Sound + Effekte an die echte Mündung
  if(FX_SHAKE.has(kind)||FX_SHAKE.has(abil)) gc.classList.add('fx-shake');
  if(replay) gc.classList.add('no-flip'); else gc.classList.add('flip-in');
  if(kind==='flieger'&&typeof Sounds!=='undefined') try{ setTimeout(()=>{ if(spielOffen()) Sounds.play('plane'); },replay?0:250); }catch(e){}
}
// ---------- 2D-Modus: Sound und Zielen der gezeichneten Schusseffekte ----------
const is3dOn=()=>{ try{ return localStorage.getItem('sitzkrieg-3d')==='1'; }catch(e){ return false; } };
const FX_SND={rif:'gewehr',sniper:'scharf',shotgun:'schrot',mg:'mg',general:'pistole',pzf:'abschuss',mortar:'abschuss',schwer:'kanone',leicht:'kanone',art:'kanone',flak:'abschuss',trans:'mg',krad:'mg'};
const FX_BURST=new Set(['mg','trans','krad','Veteran']);
// Jedes Mündungsfeuer bekommt seinen Schuss-Sound, jede Explosion ihren Knall. Dauerfeuer: viele MG-Sounds überlagert, versetzt und verschieden hoch.
function fx2dSounds(fx,kind,abil,base){
  if(typeof Sounds==='undefined') return;
  const name=FX_SND[kind]||'gewehr', burst=FX_BURST.has(kind)||FX_BURST.has(abil); let n=0;
  for(const f of fx){
    const t=((f.d||0)+base)*1000;
    if(f.t==='flash'){ const i=n++;
      if(burst){ if(i%2===0) setTimeout(()=>{ if(spielOffen()) Sounds.play('mg',.86+Math.random()*.28,.45); },t+Math.random()*45); }
      else setTimeout(()=>{ if(spielOffen()) Sounds.play(name,kind==='sniper'?.92:.9+Math.random()*.2,kind==='sniper'?1.5:1); },t); }   // Scharfschütze: ein lauter Schuss
    else if(f.t==='boom') setTimeout(()=>{ if(spielOffen()) Sounds.play('explosion',1+Math.random()*.2); },t);
  }
}
// Die Effekte sind für eine feste Bildlage gezeichnet. Hier werden sie auf die echte Mündung im Standbild verschoben (Lage aus dem 3D-Modell).
// General: Fähigkeits-Effekte (Aura, Stern, Kreuz, Flammen, Staub …) auf die echte Figur legen. Gezeichnet für eine Figur in der Mitte, Kopf bei 14 %, Füße bei 88 %.
function genBody(art,fx,layer,im,mz,AW,AH,src){
  const b=mz&&mz.box; if(!b||!im.offsetWidth) return; let L=0,T=0; for(let e=im;e&&e!==art;e=e.offsetParent){ L+=e.offsetLeft; T+=e.offsetTop; }
  const cx=(L+b.cx*im.offsetWidth)/AW*100, top=(T+b.top*im.offsetHeight)/AH*100, bot=(T+b.bottom*im.offsetHeight)/AH*100, k=(bot-top)/74, kx=k;
  const BODY=new Set(['aura','plus','ray','star','flag','fl','smoke','sp','dust','bags']), els=layer.querySelectorAll('.fx');
  fx.forEach((f,i)=>{ if(!BODY.has(f.t)||!els[i]||f.x<15||f.x>85) return; if(src.some(s=>Math.hypot(f.x-s.x,f.y-s.y)<9)) return;
    els[i].style.left=(cx+(f.x-50)*kx)+'%'; els[i].style.top=(top+(f.y-14)*k)+'%'; });
}
async function fx2dAim(art,fx,layer,kind){
  const imgs=[...art.querySelectorAll('img.f3d')]; if(!imgs.length||!window.fig2dMuzzle){ layer.style.visibility=''; return; }
  try{
    await Promise.all(imgs.map(i=>i.complete&&i.naturalWidth?0:new Promise(r=>{ i.addEventListener('load',r,{once:true}); i.addEventListener('error',r,{once:true}); setTimeout(r,1500); })));   // erst messen, wenn das Bild seine echte Größe hat
    const mz=await Promise.all(imgs.map(i=>window.fig2dMuzzle(i))), AW=art.clientWidth, AH=art.clientHeight; if(!AW) throw 0;   // Layout-Maße: unabhängig vom Wackeln/Umdrehen der Karte
    const tgt=imgs.map((im,i)=>{ const m=mz[i]&&mz[i][0]; if(!m||!im.offsetWidth) return null; let L=0,T=0; for(let e=im;e&&e!==art;e=e.offsetParent){ L+=e.offsetLeft; T+=e.offsetTop; }
      return { x:(L+m.x*im.offsetWidth)/AW*100, y:(T+m.y*im.offsetHeight)/AH*100, bx:(L+(m.bx??m.x)*im.offsetWidth)/AW*100, by:(T+(m.by??m.y)*im.offsetHeight)/AH*100, rx:m.rx==null?null:(L+m.rx*im.offsetWidth)/AW*100, ry:m.ry==null?null:(T+m.ry*im.offsetHeight)/AH*100, a:m.a }; });
    const src=[]; const WHOLE=kind==='flame'||kind==='mech';   // Flammenwerfer/Mechaniker: ganzer Effekt sitzt an der Düse bzw. Schlüsselspitze
    const GEN=kind==='general';
    if(WHOLE) src.push({x:fx[0].x,y:fx[0].y});
    else if(kind==='grenade'){ const g=fx.find(f=>f.t==='sh'); if(g) src.push({x:g.x,y:g.y}); }   // Granate fliegt aus der Hand
    else for(const f of fx) if(f.t==='flash'&&!src.some(s=>s.x===f.x&&s.y===f.y)&&(!GEN||Math.hypot(f.x-67,f.y-22)<14)) src.push({x:f.x,y:f.y});   // General: nur der eigene Schuss (Pistole/MG), nicht die Schüsse anderer Trupps
    if(GEN) genBody(art,fx,layer,imgs[0],mz[0],AW,AH,src);
    if(VEH2D.has(kind)) vehDust(art,fx,layer,imgs[0],AW,AH);   // Staub an Rädern/Ketten des echten Bildes
    if(!src.length) throw 0;
    const pairs=[]; if(src.length===imgs.length){ const ss=[...src].sort((a,b)=>a.x-b.x); ss.forEach((s,i)=>tgt[i]&&pairs.push([s,tgt[i]])); } else if(tgt[0]) pairs.push([src[0],tgt[0]]);
    for(const [s] of pairs){ const t0=fx.find(f=>(f.t==='tr'||f.t==='fl')&&Math.hypot(f.x-s.x,f.y-s.y)<6); s.a0=t0?(t0.a||0):0; }
    const els=layer.querySelectorAll('.fx'), MOVE=new Set(['flash','tr','cas','sp','smoke','fl','sh']);
    fx.forEach((f,i)=>{ if(!MOVE.has(f.t)||!els[i]) return; let best=null,bd=9;
      if(WHOLE) best=pairs[0];   // ganzer Feuerstrahl (Flammen, Rauch, Funken) wandert mit
      else { if(f.t==='cas') bd=22; if(kind==='pzf'&&f.t==='smoke'&&f.x<40) bd=99; for(const p of pairs){ const d=Math.hypot(f.x-p[0].x,f.y-p[0].y); if(d<bd){ bd=d; best=p; } } } if(!best) return;
      const [s,t]=best;
      if(f.t==='cas'){ els[i].style.left=t.bx+'%'; els[i].style.top=t.by+'%'; return; }
      if(f.t==='smoke'&&kind==='pzf'&&t.rx!=null&&f.x<40){ els[i].style.left=(t.rx+(f.x-20)*.6)+'%'; els[i].style.top=(t.ry+(f.y-58)*.6)+'%'; return; }   // Rückstrahl am hinteren Rohrende   // Hülse fliegt am Verschluss (Mitte der Waffe) heraus
      els[i].style.left=(f.x+t.x-s.x)+'%'; els[i].style.top=(f.y+t.y-s.y)+'%';
      if(f.t==='tr'||f.t==='fl') els[i].style.setProperty('--a',(t.a+((f.a||0)-s.a0))+'deg'); });
  }catch(e){}
  layer.style.visibility='';
}
// Fahrzeuge: Staub (und Auspuffrauch) sind für das ganze Bildfeld gezeichnet – auf das echte Fahrzeugbild umrechnen, damit er an Rädern bzw. Ketten aufsteigt
const VEH2D=new Set(['schwer','leicht','krad','trans']);
function vehDust(art,fx,layer,im,AW,AH){
  if(!im||!im.offsetWidth) return; let L=0,T=0; for(let e=im;e&&e!==art;e=e.offsetParent){ L+=e.offsetLeft; T+=e.offsetTop; }
  const els=layer.querySelectorAll('.fx');
  fx.forEach((f,i)=>{ if(!els[i]||!(f.t==='dust'||(f.t==='smoke'&&f.y>60))) return;
    els[i].style.left=(L+Math.max(4,f.x)/100*im.offsetWidth)/AW*100+'%'; els[i].style.top=(T+Math.min(f.y,84)/100*im.offsetHeight)/AH*100+'%'; });
}
// Bild der Einheit antippen -> Animation nochmal
document.addEventListener('click',e=>{ const a=e.target.closest('#tab-spiel .gcard .gc-art'); if(!a||S.end!==null||!S.cur) return; playFx(a.closest('.gcard'),S.cur,true); });
// Effekt-Baukasten: t=Typ, x/y=Position in % des Bildbereichs, d=Verzögerung (s), weitere Werte je Typ
// flash=Mündungsfeuer, tr=Leuchtspur (len=Länge %, a=Winkel°), boom=Explosion (s=Größe), smoke=Rauchwolke, cas=Patronenhülse,
// fl=Flammenstrahl, sh=Geschoss im Bogen (dx/dy in px), sp=Funken, plus=Heil-Kreuz, dust=Staub, bomb=Bombe fällt
function fxEl(f,base){ const st=`left:${f.x}%;top:${f.y}%;--d:${(f.d||0)+(base??.26)}s;--c:${f.c||'#ffd84a'};--a:${f.a||0}deg;--l:${f.len||30}%;--s:${f.s||1};--dx:${f.dx||0}px;--dy:${f.dy||0}px`;
  return `<i class="fx fx-${f.t}" style="${st}"></i>`; }
const R=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
const FX={
  rif:[...R(5,i=>({t:'flash',x:18+i*14,y:44,d:i*.09})),...R(5,i=>({t:'tr',x:22+i*14,y:44,d:i*.09+.02,len:40,a:-14}))],
  sniper:[{t:'sp',x:58,y:36,d:0},{t:'flash',x:66,y:38,d:.25,s:1.2},{t:'tr',x:66,y:38,d:.27,len:60,a:-3},{t:'cas',x:52,y:46,d:.3}],   // nur ein Schuss, keine Explosion
  shotgun:[{t:'flash',x:64,y:42,d:0,s:1.5},...R(5,i=>({t:'tr',x:64,y:42,d:.02,len:28,a:-18+i*8})),{t:'cas',x:52,y:48,d:.1},{t:'smoke',x:66,y:36,d:.1}],
  mg:[...R(14,i=>({t:'flash',x:66,y:40,d:i*.08,s:.9})),...R(14,i=>({t:'tr',x:66,y:40,d:i*.08+.02,len:44,a:-8+(i%3)*4})),...R(7,i=>({t:'cas',x:54,y:46,d:i*.16+.05}))],   // Feuerstoß (2x so lang wie ursprünglich)
  flame:[{t:'fl',x:68,y:24,d:0},{t:'fl',x:68,y:24,d:.18,s:1.15},{t:'smoke',x:88,y:16,d:.4},{t:'smoke',x:94,y:30,d:.55},...R(4,i=>({t:'sp',x:84+i*3,y:30+i*6,d:.3+i*.08}))],
  grenade:[{t:'sh',x:58,y:12,d:0,dx:120,dy:40},{t:'boom',x:88,y:56,d:.55,s:1.3},...R(6,i=>({t:'sp',x:88,y:56,d:.6,a:i*60})),{t:'smoke',x:86,y:44,d:.75}],
  mortar:[{t:'flash',x:72,y:30,d:.05,s:1.2,a:-80},{t:'sh',x:72,y:26,d:.05,dx:20,dy:-140},{t:'smoke',x:70,y:22,d:.15},{t:'boom',x:90,y:58,d:.75,s:1.4},{t:'smoke',x:88,y:44,d:.9}],
  mine:[{t:'dust',x:44,y:86,d:0},{t:'plus',x:50,y:76,d:.2,s:.6},{t:'sp',x:50,y:70,d:.45},{t:'sp',x:54,y:70,d:.6}],
  mech:[...R(10,i=>({t:'sp',x:62,y:16,d:i*.06,a:i*36})),{t:'smoke',x:60,y:10,d:.5}],
  medic:[{t:'plus',x:50,y:30,d:0,s:1.6},...R(5,i=>({t:'plus',x:30+i*10,y:60,d:.15+i*.1,s:.6}))],
  pzf:[{t:'smoke',x:20,y:58,d:0,s:1.4},{t:'smoke',x:12,y:64,d:.06},{t:'flash',x:70,y:44,d:0,s:1.2},{t:'tr',x:70,y:44,d:.03,len:26,a:-30},{t:'boom',x:94,y:18,d:.3,s:1.2},{t:'smoke',x:92,y:12,d:.45}],
  general:[{t:'flash',x:68,y:18,d:0},{t:'tr',x:70,y:18,d:.02,len:30,a:-20}],
  schwer:[{t:'flash',x:88,y:26,d:.05,s:1.6},{t:'tr',x:90,y:26,d:.07,len:20,a:0},{t:'smoke',x:86,y:20,d:.15,s:1.3},{t:'dust',x:30,y:86,d:0},{t:'dust',x:60,y:86,d:.05},{t:'cas',x:52,y:30,d:.2}],
  leicht:[{t:'flash',x:84,y:32,d:.05,s:1.2},{t:'tr',x:86,y:32,d:.07,len:20,a:0},{t:'smoke',x:82,y:26,d:.15},{t:'dust',x:40,y:86,d:0}],
  krad:[...R(4,i=>({t:'dust',x:18-i*4,y:84,d:i*.08})),...R(6,i=>({t:'flash',x:12,y:34,d:.4+i*.08,s:.7,a:180})),...R(6,i=>({t:'tr',x:12,y:34,d:.42+i*.08,len:20,a:180+8-(i%3)*4}))],   // Feuerstoß (2x so lang wie ursprünglich)
  trans:[...R(4,i=>({t:'dust',x:20-i*4,y:84,d:i*.08})),{t:'smoke',x:10,y:72,d:.3},{t:'smoke',x:6,y:66,d:.45}],
  art:[{t:'flash',x:94,y:18,d:.05,s:2},{t:'smoke',x:90,y:14,d:.12,s:1.6},{t:'smoke',x:80,y:20,d:.2},{t:'dust',x:30,y:86,d:.08},{t:'dust',x:50,y:88,d:.1}],
  flieger:[{t:'bomb',x:44,y:56,d:.55},{t:'bomb',x:54,y:56,d:.65},{t:'boom',x:40,y:92,d:1.0,s:1.2},{t:'boom',x:62,y:92,d:1.1,s:1.2},{t:'smoke',x:50,y:82,d:1.2}]
};
const FX_SHAKE=new Set(['mg','schwer','art','grenade','mortar','pzf','shotgun','flieger','Monster','Rage','Unbarmherzig','Killer','Veteran','Erstschlag']);
const PISTOL=[{t:'flash',x:68,y:18,d:0},{t:'tr',x:70,y:18,d:.02,len:30,a:-20}];
const FX_GEN={
  Besetzen:[{t:'flag',x:64,y:12,d:0},{t:'dust',x:60,y:86,d:.25},{t:'dust',x:40,y:88,d:.3},{t:'aura',x:50,y:56,d:.35,s:1.1}],
  Kartograf:[{t:'arrow',x:8,y:78,d:0},{t:'arrow',x:16,y:58,d:.15},{t:'arrow',x:8,y:38,d:.3},{t:'arrow',x:16,y:18,d:.45}],
  Feldherr:[{t:'ray',x:50,y:50,d:0,c:'#ffd84a'},...[22,36,64,78].map((x,i)=>({t:'flash',x,y:72,d:.25+i*.08,s:.7}))],
  Taktiker:[{t:'arrow',x:14,y:30,d:0,a:30},{t:'arrow',x:14,y:70,d:.12,a:-30},{t:'boom',x:90,y:50,d:.5,s:.8}],
  Improvisieren:[...Array.from({length:8},(_,i)=>({t:'sp',x:66,y:18,d:i*.05,a:i*45})),{t:'sp',x:40,y:60,d:.4,a:-40},{t:'sp',x:42,y:60,d:.45,a:20}],
  Flankieren:[{t:'arrow',x:2,y:60,d:0},{t:'arrow',x:2,y:76,d:.08},{t:'arrow',x:98,y:60,d:.2,a:180},{t:'arrow',x:98,y:76,d:.28,a:180}],
  Veteran:[...Array.from({length:6},(_,i)=>({t:'flash',x:66,y:30,d:i*.08,s:.9})),...Array.from({length:6},(_,i)=>({t:'tr',x:66,y:30,d:i*.08+.02,len:40,a:-10+(i%3)*5})),...Array.from({length:4},(_,i)=>({t:'cas',x:54,y:40,d:i*.1}))],
  Unsterblich:[{t:'aura',x:50,y:55,d:0,s:1.3},{t:'aura',x:50,y:55,d:.25,s:1.6},{t:'plus',x:50,y:20,d:.3,s:1}],
  Blutrausch:[...PISTOL,...Array.from({length:8},(_,i)=>({t:'sp',x:92,y:20,d:.15+i*.03,a:i*45,c:'#b0281c'})),{t:'plus',x:50,y:30,d:.45,s:.8}],
  Monster:[{t:'dust',x:30,y:88,d:0,s:1.4},{t:'dust',x:70,y:88,d:.05,s:1.4},{t:'boom',x:50,y:90,d:.1,s:.9},{t:'aura',x:50,y:55,d:.15,s:1.5,c:'#b0281c'}],
  Blitz:[{t:'bolt',x:72,y:2,d:0},{t:'bolt',x:24,y:6,d:.12},{t:'dust',x:30,y:86,d:.1},{t:'dust',x:20,y:86,d:.16}],
  Schussbefehl:[...PISTOL,...[18,30,42].map((x,i)=>({t:'flash',x,y:74,d:.2+i*.1,s:.8})),...[18,30,42].map((x,i)=>({t:'tr',x,y:74,d:.22+i*.1,len:60,a:-6}))],
  Erstschlag:[{t:'tr',x:100,y:22,d:.25,len:30,a:180},{t:'flash',x:68,y:18,d:0,s:1.4},{t:'tr',x:70,y:18,d:.01,len:40,a:-4},{t:'boom',x:96,y:16,d:.15,s:.7}],
  Rage:[{t:'fl',x:44,y:40,d:0,a:-90,s:.7},{t:'fl',x:56,y:40,d:.1,a:-90,s:.6},{t:'smoke',x:50,y:8,d:.3},...PISTOL.map(f=>({...f,d:f.d+.3}))],
  Verschanzen:[{t:'dust',x:30,y:84,d:0},{t:'dust',x:70,y:84,d:.1},{t:'bags',x:50,y:88,d:.15},{t:'aura',x:50,y:60,d:.3,s:1.1,c:'#cfc59c'}],
  Anführer:[{t:'ray',x:50,y:45,d:0,c:'#ffd84a'},{t:'star',x:50,y:12,d:.15}],
  Unbeugsam:[{t:'dust',x:40,y:86,d:0},{t:'dust',x:60,y:86,d:.05},{t:'aura',x:50,y:55,d:.1,s:1.4,c:'#9aa6b0'},{t:'bags',x:50,y:88,d:.2},...PISTOL.map(f=>({...f,d:f.d+.4}))],
  Hüne:[{t:'aura',x:50,y:55,d:0,s:1.6,c:'#7fbf5a'},{t:'plus',x:50,y:16,d:.15,s:1.2},...PISTOL.map(f=>({...f,d:f.d+.35}))],
  Killer:[...PISTOL,{t:'tr',x:70,y:18,d:.35,len:30,a:-20},{t:'flash',x:68,y:18,d:.33},...Array.from({length:8},(_,i)=>({t:'sp',x:92,y:24,d:.5+i*.03,a:i*45,c:'#b0281c'}))],
  Unbarmherzig:[...PISTOL,{t:'boom',x:90,y:20,d:.15,s:.8},{t:'boom',x:94,y:50,d:.3,s:.8},...Array.from({length:6},(_,i)=>({t:'sp',x:90,y:20,d:.2+i*.03,a:i*60,c:'#b0281c'}))]
};
// Rundenwechsel: großes Banner „Runde N“ fährt durchs Bild, dazu ein kurzer Trommelwirbel
let drumCtx=null;
const spielOffen=()=>{ const t=$('tab-spiel'); return !!t&&!t.hidden&&!document.hidden; };   // Töne nur, solange der Spiel-Tab offen ist
function drumRoll(){
  if(!spielOffen()) return;
  try{
    const vol=typeof MASTER_VOL!=='undefined'?MASTER_VOL:.8; if(vol<=0) return;
    drumCtx=drumCtx||new (window.AudioContext||window.webkitAudioContext)(); const c=drumCtx; if(c.state==='suspended') c.resume();
    const hit=(t,dur,f,g0)=>{ const len=Math.ceil(c.sampleRate*dur), b=c.createBuffer(1,len,c.sampleRate), d=b.getChannelData(0); for(let i=0;i<len;i++) d[i]=(Math.random()*2-1)*Math.pow(1-i/len,3);
      const s=c.createBufferSource(); s.buffer=b; const fl=c.createBiquadFilter(); fl.type='bandpass'; fl.frequency.value=f; fl.Q.value=.9; const g=c.createGain(); g.gain.value=g0*vol; s.connect(fl).connect(g).connect(c.destination); s.start(t); };
    const t0=c.currentTime+.02; let t=t0, gap=.085;
    for(let i=0;i<14;i++){ hit(t,.07,1800,.35+i*.025); t+=gap; gap=Math.max(.04,gap*.93); }   // Wirbel auf der Snare
    hit(t+.02,.5,180,1.1); hit(t+.02,.35,2600,.5);                                           // Schlussschlag
  }catch(e){}
}
function roundBanner(n){
  if(matchMedia('(prefers-reduced-motion:reduce)').matches||!spielOffen()) return;
  const b=document.createElement('div'); b.className='round-banner'; b.innerHTML=`<span>Runde ${n}</span>`; document.body.appendChild(b);
  const art=document.querySelector('#tab-spiel .gcard .gc-art, #tab-spiel .gcard .re-ic, #tab-spiel .gcard .fire-wrap');   // Banner oberhalb des Figurenfensters, damit es die Figuren nicht verdeckt
  if(art){ const top=art.getBoundingClientRect().top, h=b.offsetHeight; b.style.top=Math.max(4,top-h-6)+'px'; }
  drumRoll(); setTimeout(()=>b.remove(),2300);
}
function render(){
  const el=$('tab-spiel'); if(!el) return;
  if(S.sig!==sigNow()) reset();
  setTimeout(checkOver,1500); if(S.cur&&S.cur.side) try{ lastSide=S.cur.side; }catch(e){}   // Spielende? (nach der Kartenanimation)
  const info=S.end!==null?(S.end<0?'':`Missionsziel ${S.end+1} von ${objList().length}`):`<b>Runde ${S.round}</b><span class="sep"> · </span>noch ${S.deck.length} Karte${S.deck.length===1?'':'n'} im Deck`;
  let card=S.end!==null?endHTML():(S.cur?cardHTML(S.cur):'');
  if(card&&info){ const k=card.indexOf('</div>',card.indexOf('class="gc-top"')); card=card.slice(0,k)+`<span class="gc-info">${info}</span>`+card.slice(k); }
  el.innerHTML=`<div class="gp">
    ${card||`<p class="gp-info">${info}</p>`}
    <button class="big gp-next" id="sp-next" aria-label="Nächste Karte aufdecken" title="Nächste Karte aufdecken">${ARROW}</button>
  </div>`;
  $('sp-next').onclick=()=>{ if(lpSkip){ lpSkip=false; return; } draw(); };   // nach langem Drücken kein Aufdecken
  const gc=el.querySelector('.gcard');
  if(gc&&typeof markPen==='function') markPen(gc);   // Trefferwurf/Durchschlag antippbar wie im Armee-Popup
  // Neue Karte (oder neuer Rundenende-Bildschirm): kurz umdrehen. Bei bloßem Neuzeichnen (Lobby, Seitenwahl) nicht.
  const cardKey=S.round+'|'+S.deck.length+'|'+S.end;
  if(gc&&cardKey!==lastCardKey&&lastCardKey!==null){
    gc.classList.add('flip-in');
    if(S.end===null&&S.cur) playFx(gc,S.cur,false);
    if(S.newRound) roundBanner(S.round);
  }
  // Hintergrund des Spiel-Tabs in der Farbe der Seite, die dran ist (Rundenende: rötlich)
  el.dataset.turn=S.end!==null?'end':(S.cur?S.cur.side:'');
  lastCardKey=cardKey;
  if(gc){
    if(window.linkRules) linkRules(gc);
  }
  // Weiter-Knopf in der Farbe der Seite, die gerade dran ist. In der Lobby darf nur diese Seite weiterklicken.
  const nb=$('sp-next'), turn=S.end===null&&S.cur?S.cur.side:'';
  nb.classList.toggle('t-de',turn==='de'); nb.classList.toggle('t-al',turn==='al'); nb.classList.toggle('t-end',S.end!==null);
  const me=window.mySide?mySide():'', live=window.lobbyLive?lobbyLive():false;
  const locked=!!(live&&me&&turn&&turn!==me);
  nb.disabled=locked; nb.classList.toggle('locked',locked);
  if(window.diceTurn) diceTurn(turn);
  nb.title=locked?'Dein Freund ist dran':'Nächste Karte aufdecken';
}

// ===== Blaues Plus: Verstärkung (kommt ab der nächsten Runde ins Deck) =====
const SIDE_NAME={de:'Deutsche',al:'Alliierte'}, PL={de:'Deutschen',al:'Alliierten'}, MAX_RIF_SQUADS=10;
const aliveCards=side=>armyCards(side);   // armyCards lässt ausgeschiedene Einheiten schon weg
function freeSpecials(side){ const used=new Set(aliveCards(side).filter(c=>c.kind==='spec').map(c=>c.unit.key));
  return (typeof SPECIALS!=='undefined'?SPECIALS:[]).filter(p=>p.key!=='general'&&!used.has(p.key)); }
function modal(html,cls=''){ const m=document.createElement('div'); m.className='modal sk-modal '+cls; m.innerHTML='<div class="pop-card"><button class="sec pop-x" type="button" aria-label="Schließen">✕</button>'+html+'</div>';
  m.addEventListener('click',e=>{ if(e.target===m||e.target.closest('.pop-x')) m.remove(); }); document.body.appendChild(m); return m; }
function artOf(side,key){ if(key==='rif') return (typeof RIFLEMAN_FACTION!=='undefined'&&RIFLEMAN_FACTION[side])||(typeof RIFLEMAN!=='undefined'?RIFLEMAN:''); const A=(typeof ART_FACTION!=='undefined'&&ART_FACTION[side])||(typeof ART!=='undefined'?ART:{}); return A[key]||''; }
let lastSide='de';
const rif5=side=>artOf(side,'rif').repeat(typeof RIFLEMEN!=='undefined'?RIFLEMEN:5);   // Trupp: 5 Figuren nebeneinander
const SK_DIE='<svg class="sk-die" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="4" fill="#f4f0e6" stroke="#1b1d14" stroke-width="1.4"/><g fill="#1b1d14"><circle cx="8.3" cy="8.3" r="1.7"/><circle cx="15.7" cy="8.3" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="8.3" cy="15.7" r="1.7"/><circle cx="15.7" cy="15.7" r="1.7"/></g></svg>';
window.spielPlus=()=>{
  let side=S.cur&&S.cur.side||lastSide;   // Team der gezeigten Karte (am Rundenende: zuletzt gezeigte Einheit)
  const m=modal('<h3>Nachschub anfordern</h3><div class="sk-sides"></div><div class="sk-choice"></div>','sk-plus');
  const draw2=()=>{
    const rif=aliveCards(side).filter(c=>c.kind==='rif').length, free=freeSpecials(side), canRif=rif<MAX_RIF_SQUADS;
    m.querySelector('.sk-sides').innerHTML=['de','al'].map(sd=>'<button type="button" class="sec'+(sd===side?' on':'')+'" data-sd="'+sd+'">'+SIDE_NAME[sd]+'</button>').join('');
    m.querySelector('.sk-choice').innerHTML=
      '<button type="button" class="sk-opt" data-add="rif"'+(canRif?'':' disabled')+'><span class="sk-art sk-five">'+rif5(side)+'</span><b>'+(typeof hyDE==='function'?hyDE('Gewehrschützen'):'Gewehrschützen')+'</b><small>'+(canRif?rif+' von '+MAX_RIF_SQUADS+' Trupps':'Limit von '+MAX_RIF_SQUADS+' Trupps erreicht')+'</small></button>'+
      '<button type="button" class="sk-opt" data-add="spec"'+(free.length?'':' disabled')+'><span class="sk-art sk-q">'+SK_DIE+'<span>?</span></span><b>Spezialtrupp</b><small>'+(free.length?'zufällig aus '+free.length+' freien':'keine freie Spezialeinheit')+'</small></button>';
  };
  draw2();
  m.addEventListener('click',e=>{ const sd=e.target.closest('[data-sd]'); if(sd){ side=sd.dataset.sd; draw2(); return; }
    const b=e.target.closest('.sk-opt'); if(!b||b.disabled) return;
    if(b.dataset.add==='rif'){ lsend({type:'plus',side,k:'rif'}); armies[side].push({veh:false,rif:typeof RIFLEMEN!=='undefined'?RIFLEMEN:5,units:[]}); done(m,side,'Gewehrschützen',rif5(side),false,true); return; }
    // Spezialtrupp: kurz durch die freien Einheiten „würfeln“, dann eine zeigen (der Mitspieler in der Lobby sieht genau denselben Wurf)
    const free=freeSpecials(side); if(!free.length) return; const pick=free[Math.floor(Math.random()*free.length)];
    const seq=[...free].sort(()=>Math.random()-.5);
    lsend({type:'plus',side,k:'spec',seq:seq.map(u=>u.key),pick:pick.key});
    rollSpec(m,side,seq,pick,false);
  });
};
const lsend=msg=>{ try{ if(window.lobby&&lobby.send&&lobby.state.open) lobby.send(msg); }catch(e){} };
const specBy=k=>(typeof SPECIALS!=='undefined'?SPECIALS:[]).find(p=>p.key===k);
function rollSpec(m,side,seq,pick,remote){
  const ch=m.querySelector('.sk-choice'); ch.innerHTML='<div class="sk-roll"><span class="sk-art"></span><b></b></div>'; const art=ch.querySelector('.sk-art'), nm=ch.querySelector('b');
  let i=0; const steps=Math.max(8,seq.length*2);
    const tick=()=>{ const u=i<steps-1?seq[i%seq.length]:pick; art.innerHTML=artOf(side,u.key); nm.textContent=u.name; try{ if(typeof Sounds!=='undefined') Sounds.play('dice',.9+Math.random()*.3,.5); }catch(er){}
      if(++i<steps) setTimeout(tick,60+i*14); else { ch.querySelector('.sk-roll').classList.add('hit'); if(!remote) armies[side].push({veh:false,rif:0,units:[{...pick}]}); setTimeout(()=>done(m,side,pick.name,null,true,false,remote),900); } };
  tick();
}
// Lobby: der Mitspieler hat Nachschub angefordert – dasselbe Ergebnis (bzw. denselben Wurf) hier zeigen
window.remotePlus=msg=>{ const side=msg.side==='al'?'al':'de';
  document.querySelectorAll('.sk-plus').forEach(x=>x.remove());
  const m=modal('<h3>Nachschub für die '+PL[side]+'</h3><div class="sk-choice"></div>','sk-plus');
  if(msg.k==='rif'){ done(m,side,'Gewehrschützen',rif5(side),false,true,true); return; }
  const pick=specBy(msg.pick); if(!pick){ m.remove(); return; }
  const seq=(msg.seq||[]).map(specBy).filter(Boolean); rollSpec(m,side,seq.length?seq:[pick],pick,true); };
function done(m,side,name,art,keep,plural,remote){ if(!remote){ if(typeof renderArmy==='function') renderArmy(side); if(window.netChanged) netChanged(); else if(window.saveStand) saveStand(); }
  try{ if(typeof Sounds!=='undefined') Sounds.play('menu'); }catch(er){}
  const ch=m.querySelector('.sk-choice'); if(!keep) ch.innerHTML='<div class="sk-roll hit"><span class="sk-art'+(plural?' sk-five':'')+'">'+(art||'')+'</span><b>'+name+'</b></div>';
  ch.insertAdjacentHTML('beforeend','<p class="sk-ok">✔ '+name+(plural?' kommen':' kommt')+' ab der nächsten Runde für die '+PL[side]+' ins Deck.</p>');
  m.querySelector('.sk-sides')?.remove(); }

// ===== Spielende: eine Seite hat nur noch 3 oder weniger Karten =====
let overShown='';
function checkOver(){
  if(!S.deck) return; const n={de:aliveCards('de').length,al:aliveCards('al').length};
  const loser=n.de<=3?'de':n.al<=3?'al':''; if(!loser){ overShown=''; return; } if(overShown===loser) return; overShown=loser;
  const winner=loser==='de'?'al':'de', me=window.mySide?mySide():'', live=window.lobbyLive&&lobbyLive();
  const won=!(live&&me)||me===winner, show=live&&me?me:winner;
  document.querySelector('.sk-over')?.remove();
  const m=modal(won
    ? '<div class="sk-flag sk-'+winner+'"><span class="sk-pole"></span><span class="sk-cloth">'+(EMB[winner]||'')+'</span></div><h3 class="sk-big">Sieg!</h3><p class="sk-sub">Die '+PL[winner]+' haben gewonnen.</p>'
    : '<div class="sk-flag sk-lost sk-'+show+'"><span class="sk-pole"></span><span class="sk-cloth">'+(EMB[show]||'')+'</span></div><h3 class="sk-big">Verloren</h3><p class="sk-sub">Die '+PL[show]+' haben nur noch '+n[show]+' Karten.</p>',
    'sk-over '+(won?'won':'lost'));
  m.querySelector('.pop-card').insertAdjacentHTML('beforeend','<div class="sk-btns"><button type="button" class="sec" data-o="back">← Zurück</button><button type="button" class="sec" data-o="new">Neues Spiel</button></div>');
  m.addEventListener('click',e=>{ const b=e.target.closest('[data-o]'); if(!b) return; m.remove(); if(b.dataset.o==='back'){ overShown=''; undo(); } else if(typeof genArmies==='function') genArmies(); });
  try{ if(typeof Sounds!=='undefined') won?drumRoll():Sounds.play('explosion',.7,.7); }catch(er){}
}

window.renderSpiel=render;
window.spielGet=withHist=>({round:S.round,deck:S.deck,cur:S.cur,newRound:S.newRound,end:S.end,played:S.played,dead:S.dead||[],...(withHist?{hist:HIST.slice(-40)}:{})});   // hist nur beim Speichern auf dem Gerät (Zurück geht auch nach Neuladen)
window.spielSet=o=>{ if(!o) return; S.round=o.round; S.deck=o.deck||[]; S.cur=o.cur||null; S.newRound=!!o.newRound; S.end=(typeof o.end==='number'&&o.end>=-1)?o.end:null; S.played=Array.isArray(o.played)?o.played:(S.cur&&S.cur.kind==='veh'?[S.cur.side+':'+S.cur.key]:[]); S.dead=Array.isArray(o.dead)?o.dead:[]; if(Array.isArray(o.hist)){ HIST.length=0; HIST.push(...o.hist); } S.sig=sigNow(); render(); };
if(typeof STAND!=='undefined'&&STAND&&STAND.spiel&&STAND.spiel.deck) spielSet(STAND.spiel);
render();
})();

// Trefferwurf/Durchschlag auf der Spielkarte antippen: Tabelle aus dem Regelwerk im Fenster (ohne Zurück-Knopf)
document.addEventListener('click',e=>{ const p=e.target.closest('#tab-spiel .gcard button.pen'); if(!p||typeof openRef!=='function') return; e.stopPropagation(); openRef(p.dataset.ref,p.dataset.v); popBack=null; document.getElementById('pen-back')?.remove(); $('pop').hidden=false; $('pop-x').focus(); });

// Pfeil 0,6 s gedrückt halten: ab 0,2 s wackelt er (ab 0,4 s stärker), nach 0,6 s springen vier runde Knöpfe heraus (Fächer nach links oben)
let lpT=[], lpSkip=false;
function lpStop(){ lpT.forEach(clearTimeout); lpT=[]; const b=$('sp-next'); if(b) b.classList.remove('lp-1','lp-2'); }
const SKULL='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3c-4.4 0-8 3.2-8 7.3 0 2.4 1.2 4.4 3 5.6V19c0 .6.4 1 1 1h1.5v-2h1v2h3v-2h1v2H16c.6 0 1-.4 1-1v-3.1c1.8-1.2 3-3.2 3-5.6C20 6.2 16.4 3 12 3z" fill="#111"/><circle cx="8.8" cy="11" r="2.1" fill="#d23a2a"/><circle cx="15.2" cy="11" r="2.1" fill="#d23a2a"/><path d="M12 13.2l-1.2 2.3h2.4z" fill="#d23a2a"/></svg>';
const FAN=[   // Reihenfolge von oben nach links
  {k:'plus', cls:'f-plus', html:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>', t:'Verstärkung anfordern'},
  {k:'back', cls:'f-back', html:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H6M12 5l-7 7 7 7"/></svg>', t:'Eine Karte zurück'},
  {k:'skull', cls:'f-skull', html:SKULL, t:'Einheit ausscheiden lassen'},
  {k:'dice', cls:'f-dice', html:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="4" fill="#f4f0e6" stroke="#1b1d14" stroke-width="1.6"/><circle cx="8.3" cy="8.3" r="1.7"/><circle cx="15.7" cy="8.3" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="8.3" cy="15.7" r="1.7"/><circle cx="15.7" cy="15.7" r="1.7"/></svg>', t:'Würfeln'}];
let fan=null, killing=false;
function fanOpen(){
  const nb=$('sp-next'); if(!nb||fan) return; const r=nb.getBoundingClientRect(), cx=r.left+r.width/2, cy=r.top+r.height/2, R=Math.max(170,r.width*1.95);   // größere Kugeln mit Abstand
  fan=document.createElement('div'); fan.className='sp-fan';
  fan.innerHTML='<div class="sp-fan-bg"></div>'+FAN.map((f,i)=>{ const a=(270-i*30)*Math.PI/180;   // 270° = oben … 180° = links
    return `<button type="button" class="sp-fbtn ${f.cls}" data-f="${f.k}" title="${f.t}" aria-label="${f.t}" style="left:${cx}px;top:${cy}px;--dx:${Math.cos(a)*R}px;--dy:${Math.sin(a)*R}px;--i:${i}">${f.html}</button>`; }).join('');
  document.body.appendChild(fan); nb.classList.add('fan-hidden');
  requestAnimationFrame(()=>requestAnimationFrame(()=>fan&&fan.classList.add('open')));
  try{ if(typeof Sounds!=='undefined') Sounds.play('menu'); }catch(er){}
}
function fanClose(){ if(!fan) return; const f=fan; fan=null; f.classList.remove('open'); f.classList.add('closing');
  setTimeout(()=>{ const nb=$('sp-next'); if(nb) nb.classList.remove('fan-hidden'); },300);   // Weiter-Knopf taucht auf, während die letzte Kugel hineinrollt
  setTimeout(()=>{ f.remove(); const nb=$('sp-next'); if(nb){ nb.classList.remove('fan-hidden','lp-done'); void nb.offsetWidth; nb.classList.add('lp-done'); } },470); }
window.spielFanClose=fanClose;
// Einschuss: Schuss, Loch in der Karte, Karte färbt sich rot und fällt nach unten weg – dann nächste Karte (after)
function killFx(after){
  const gc=document.querySelector('#tab-spiel .gcard'); try{ if(typeof Sounds!=='undefined') Sounds.play('scharf',.9,1.4); }catch(er){}
  if(gc){ const h=document.createElement('span'); h.className='bullet-hole'; h.style.left=(30+Math.random()*40)+'%'; h.style.top=(18+Math.random()*22)+'%'; h.style.setProperty('--r',(Math.random()*360)+'deg'); gc.appendChild(h);
    setTimeout(()=>gc.classList.add('k-red'),180); setTimeout(()=>gc.classList.add('k-fall'),650); }
  if(after) setTimeout(after,gc?1400:0);
}
window.remoteKill=()=>{ if(window.spielFanClose) spielFanClose(); killFx(null); };   // Lobby: der Mitspieler hat die Einheit ausscheiden lassen
document.addEventListener('click',e=>{ if(!fan) return; const b=e.target.closest('.sp-fbtn');
  if(!b){ if(e.target.closest('.sp-fan')) fanClose(); return; }
  e.stopPropagation(); b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit');
  if(b.dataset.f==='skull'){ if(!window.spielCanKill||!spielCanKill()||killing) return; killing=true; fanClose();
    try{ if(window.lobby&&lobby.send&&lobby.state.open) lobby.send({type:'kill'}); }catch(er){} killFx(()=>{ killing=false; if(window.spielKill) spielKill(); }); return; }
  if(b.dataset.f==='dice'){ fanClose(); if(window.diceToggle) setTimeout(diceToggle,250); return; }
  if(b.dataset.f==='plus'){ fanClose(); if(window.spielPlus) setTimeout(spielPlus,250); return; }
  if(b.dataset.f==='back'){ if(window.spielUndo&&spielUndo()){ try{ if(typeof Sounds!=='undefined') Sounds.play('menu'); }catch(er){} } }
  else { try{ if(typeof Sounds!=='undefined') Sounds.play('button'); }catch(er){} }   // Plus, Totenkopf, freier Knopf: Funktion folgt
},true);
document.addEventListener('keydown',e=>{ if(fan&&e.key==='Escape') fanClose(); });
document.addEventListener('pointerdown',e=>{ const b=e.target.closest('#sp-next'); if(!b||b.disabled||fan) return; lpStop(); lpSkip=false;
  lpT.push(setTimeout(()=>{ lpSkip=true; b.classList.add('lp-1'); try{ navigator.vibrate&&navigator.vibrate(20); }catch(er){} },200));
  lpT.push(setTimeout(()=>{ b.classList.add('lp-2'); },400));
  lpT.push(setTimeout(()=>{ lpStop(); try{ navigator.vibrate&&navigator.vibrate([30,30,60]); }catch(er){} fanOpen(); },600));
});
for(const ev of ['pointerup','pointercancel','pointerleave']) document.addEventListener(ev,e=>{ if(lpT.length&&(!e.target.closest||e.target.closest('#sp-next')||ev!=='pointerleave')) lpStop(); },true);
document.addEventListener('contextmenu',e=>{ if(e.target.closest&&e.target.closest('#sp-next')) e.preventDefault(); });   // Handy: kein Menü beim langen Drücken
