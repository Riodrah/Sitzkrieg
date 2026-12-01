// ---------- Regelbegriffe antippen -> Regelwerk-Abschnitt als Popup ----------
(function(){
const TERMS=[
  ['Kl. Scheibe','scheiben'],['Gr. Scheibe','scheiben'],['Scheiben','scheiben'],['Scheibe','scheiben'],
  ['Plätten','plaetten'],['Flammenwerfer','flammenwerfer'],['Feuermarker','feuer'],['Feuer','feuer'],['Rauch','rauch'],
  ['Nahkampfreichweite','nahkampf'],['Nahkampf','nahkampf'],['Deckung','deckung'],['Konzentration','konzentration'],
  ['unwegsames Gelände','gelaende'],['unwegsamem Gelände','gelaende'],['Unwegsames Gelände','gelaende'],
  ['Durchschlagswurf','durchschlagstabelle'],['Trefferwurf','treffertabelle'],['Lebenspunkte','lebenspunkte'],['Lebenspunkt','lebenspunkte'],
  ['Hochexplosiv','hochexplosiv'],['Sprengmunition','hochexplosiv'],['Einsturz','einsturz'],['Tod von oben','tod-von-oben'],
  ['Personenminen','minenleger'],['Panzerminen','minenleger'],['Minen','minenleger'],['Medikit','medikit'],['Mechaniker','mechaniker'],
  ['Stacheldraht','stacheldraht'],['Wrack','flugzeugwrack'],['Abtrünnige','abtruennige'],['Fahrzeugschaden','fahrzeugschaden']
].filter(([,id])=>document.getElementById(id));
const esc=t=>t.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const RE=new RegExp('(?<![A-Za-zÄÖÜäöüß])('+TERMS.map(t=>esc(t[0])).sort((a,b)=>b.length-a.length).join('|')+')(?![a-zäöüß])','g');
const ID=Object.fromEntries(TERMS);
window.linkRules=function(root){
  if(!root) return;
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:n=>{
    const p=n.parentElement; if(!p||p.closest('th,button,a,h3,.gc-top,.rlink,.ga-h,svg')) return NodeFilter.FILTER_REJECT;
    RE.lastIndex=0; return RE.test(n.nodeValue)?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_SKIP; }});
  const list=[]; while(w.nextNode()) list.push(w.currentNode);
  for(const n of list){
    const t=n.nodeValue, f=document.createDocumentFragment(); let last=0, m; RE.lastIndex=0;
    while((m=RE.exec(t))){
      if(m.index>last) f.appendChild(document.createTextNode(t.slice(last,m.index)));
      const sp=document.createElement('span'); sp.className='rlink'; sp.dataset.r=ID[m[1]]; sp.tabIndex=0; sp.setAttribute('role','button'); sp.textContent=m[1];
      f.appendChild(sp); last=m.index+m[0].length;
    }
    if(last<t.length) f.appendChild(document.createTextNode(t.slice(last)));
    n.parentNode.replaceChild(f,n);
  }
};
function openRule(id){
  const card=document.getElementById(id); if(!card) return;
  const c=card.cloneNode(true), h=c.querySelector('h2'); const title=h?h.textContent:''; h?.remove(); c.querySelectorAll('[id]').forEach(n=>n.removeAttribute('id'));
  $('pop').classList.remove('feld','plain'); $('pop-k').textContent='Regelwerk'; $('pop-t').textContent=title; $('pop-d').hidden=true;
  $('pop-body').innerHTML=`<div class="pen-nav"><button type="button" class="sec" id="pen-rules" data-sec="${id}">📜 Im Regelwerk öffnen</button></div>`;
  $('pop-body').append(...c.childNodes); if(typeof markPen==='function') markPen($('pop-body'));
  $('pop').classList.remove('nohead'); $('pop').classList.toggle('wide',!!card.querySelector('table')); $('pop').hidden=false; $('pop-x').focus();
}
document.addEventListener('click',e=>{ const r=e.target.closest('.rlink'); if(r){ e.stopPropagation(); openRule(r.dataset.r); } });
document.addEventListener('keydown',e=>{ const r=e.target.closest&&e.target.closest('.rlink'); if(r&&(e.key==='Enter'||e.key===' ')){ e.preventDefault(); openRule(r.dataset.r); } });

// ---------- Suche im Regelwerk ----------
const rw=$('regelwerk'), q=$('rw-q'), cards=[...rw.querySelectorAll('.rcard')];
const norm=t=>t.replace(/­/g,'').toLowerCase();
const HL=('highlights' in CSS)&&typeof Highlight==='function';
let qt=null;
function search(){
  const v=norm(q.value.trim());
  if(HL) CSS.highlights.delete('rw-hit');
  if(!v){ rw.classList.remove('searching'); cards.forEach(c=>c.classList.remove('rw-hide')); $('rw-n').textContent=''; $('rw-none').hidden=true; return; }
  rw.classList.add('searching'); let n=0; const ranges=[];
  for(const c of cards){
    const hit=norm(c.textContent).includes(v); c.classList.toggle('rw-hide',!hit); if(!hit) continue; n++;
    if(!HL) continue;
    const w=document.createTreeWalker(c,NodeFilter.SHOW_TEXT);
    while(w.nextNode()){ const node=w.currentNode, raw=node.nodeValue;
      // Positionen ohne weiche Trennstriche suchen und auf den Originaltext zurückrechnen
      const map=[]; let flat=''; for(let i=0;i<raw.length;i++){ if(raw[i]==='­') continue; map.push(i); flat+=raw[i].toLowerCase(); }
      let k=flat.indexOf(v); while(k>=0){ const r=new Range(); r.setStart(node,map[k]); r.setEnd(node,map[k+v.length-1]+1); ranges.push(r); k=flat.indexOf(v,k+v.length); } }
  }
  if(HL&&ranges.length) CSS.highlights.set('rw-hit',new Highlight(...ranges));
  $('rw-n').textContent=n?`${n} Abschnitt${n===1?'':'e'}`:''; $('rw-none').hidden=n>0;
}
q.addEventListener('input',()=>{ clearTimeout(qt); qt=setTimeout(search,120); });
q.addEventListener('keydown',e=>{ if(e.key==='Escape'){ q.value=''; search(); } });

// ---------- Lobby: eigene Seite (jede Seite nur 1 mal; der Freund sieht, was vergeben ist) ----------
let me='', other=''; try{ me=localStorage.getItem('sitzkrieg-meine-seite')||''; }catch(e){}
window.mySide=()=>me;
window.lobbyLive=()=>!!(window.lobby&&lobby.state.open);
const btns=[...document.querySelectorAll('[data-me]')];
const NAME={de:'Deutsche',al:'Alliierte'};
// Armee-Wappen links neben dem Namen
if(typeof EMB!=='undefined') btns.forEach(b=>{ const v=b.dataset.me; if(EMB[v]) b.innerHTML='<span class="np-emb">'+EMB[v]+'</span><span>'+NAME[v]+'</span>'; });
const OPP={de:'al',al:'de'};
const sync=()=>btns.forEach(b=>{ const v=b.dataset.me; b.classList.toggle('on',v===me); const taken=!!v&&v===other; b.disabled=false; b.classList.toggle('taken',taken); b.title=taken?'Seite deines Freundes – antippen zum Tauschen':''; });
const note=t=>{ const el=$('lb-toast'); el.textContent=t; el.classList.add('show'); setTimeout(()=>el.classList.remove('show'),2600); };
const setMe=v=>{ me=v; try{ localStorage.setItem('sitzkrieg-meine-seite',me); }catch(e){} sync(); if(window.renderSpiel) renderSpiel(); };
window.sendMySide=(swap)=>{ if(window.lobby&&lobby.send) lobby.send({type:'side',side:me,swap:!!swap}); };
window.lobbyPeerSide=(s,swap)=>{
  other=s;
  if(s&&s===me&&(swap||lobby.state.role==='guest')){ setMe(OPP[s]); note(swap?'Seiten getauscht – du spielst jetzt '+NAME[me]:'Du spielst '+NAME[me]); sendMySide(); }   // Tausch oder Doppelwahl: freie Seite nehmen
  else if(s&&!me){ setMe(OPP[s]); sendMySide(); }   // noch keine Seite: automatisch die freie
  sync(); if(window.renderSpiel) renderSpiel();
};
btns.forEach(b=>b.onclick=()=>{ const v=b.dataset.me; if(v===me) return; const swap=!!v&&v===other; if(swap) other=OPP[v]; setMe(v); sendMySide(swap); });
sync();
// Lobby an/aus -> Spielansicht auffrischen
new MutationObserver(()=>{ if(window.renderSpiel) renderSpiel(); }).observe($('lb-on'),{attributes:true,attributeFilter:['hidden']});
if(window.renderSpiel) renderSpiel();
})();

// ---------- Kartenfeld antippen -> passende Regeln zu genau diesem Feld ----------
(function(){
  // Regeln immer als Aufzählung (auch ein einzelner Punkt), ohne Schlusspunkt
  const pts=(t,cls,extra)=>{ const a=String(t||'').split(/(?<=\.)\s+(?=[A-ZÄÖÜ0-9])/).filter(Boolean); extra=extra||'';
    if(!a.length) return `<p${cls?` class="${cls}"`:''}>${a[0]||''}${extra}</p>`;
    return `<ul class="fi-pts${cls?' '+cls:''}">${a.map((x,i)=>`<li>${x.replace(/\.\s*$/,'')}${i===a.length-1?extra:''}</li>`).join('')}</ul>`; };
  function openField(pi){
    const x=current&&current.pieces[pi]; if(!x) return;
    const ms=typeof missionSetup==='function'?missionSetup():null;
    const oi=ms?ms.objectives.indexOf(x):-1, obj=oi>=0?ms.objInfo[oi]:null;
    const ex=ms&&ms.exts?ms.exts.find(e=>e.p===x):null; $('pop').dataset.ext=ex?ex.name:''; $('pop').dataset.obj=obj?((obj.flex?obj.name:'')+'|'+String(typeof OBJ_COL!=='undefined'?OBJ_COL[oi%OBJ_COL.length]:'#b3261a').replace('#','')):'';   // 3D-Modell zeigt die Erweiterung mit
    const f=(RULES.felder||{})[x.p.key]||{};
    $('pop-k').textContent='Kartenfeld'; $('pop-t').textContent=x.p.name; $('pop-d').hidden=true; $('pop').classList.remove('wide','nohead','plain'); $('pop').classList.add('feld'); $('pop').classList.toggle('wait3d',!!window.field3d);
    const icon=EMOJI_IMG[x.p.icon.replace('️','')], img=icon?`<div class="fi-head"><img src="${icon}" alt=""></div>`:'';
    if(!f.regel&&!obj&&!ex){ $('pop-body').innerHTML=img; $('pop').classList.add('plain'); $('pop').hidden=false; $('pop-x').focus(); return; }   // nichts Besonderes: nur der Name
    let h=img;
    if(f.regel) h+=pts(f.regel,'fi-rule');
    if(obj){
      const row=(RULES.missionsziele.tabelle||[]).find(r=>r.name===obj.name);
      h+=`<h4 class="fi-h">⚑ Missionsziel${obj.flex?`: ${obj.name}`:''}</h4>`;
      if(row) h+=`<div class="tw"><table class="rt kv"><tr><th>1–3</th><td>Nichts passiert.</td></tr><tr><th>4–5 · Zieleffekt</th><td>${row.ziel}</td></tr><tr><th>6 · Übereffekt</th><td>${row.ueber}</td></tr></table></div>`;
    }
    if(ex){
      const fe=(RULES.felderweiterungen||[]).find(e=>e.name===ex.name);
      h+=`<h4 class="fi-h">Felderweiterung: ${ex.icon} ${ex.name}</h4>`+pts(fe?fe.effekt:'');
    }
    $('pop-body').innerHTML=h; if(window.linkRules) linkRules($('pop-body'));
    $('pop').classList.remove('wide','nohead'); $('pop').hidden=false; $('pop-x').focus();
  }
  $('map').addEventListener('click',e=>{ const c=e.target.closest('.cell[data-pi]'); if(c) openField(+c.dataset.pi); });
  $('map').addEventListener('keydown',e=>{ const c=e.target.closest&&e.target.closest('.cell[data-pi]'); if(c&&(e.key==='Enter'||e.key===' ')){ e.preventDefault(); openField(+c.dataset.pi); } });
})();

// ---------- Zurück-Taste (Handy): schließt nicht die App, sonst wären Karte, Armeen und Spielstand weg ----------
// Der Spielstand liegt bewusst nur in der Sitzung – er soll erst verschwinden, wenn die App komplett beendet wird (aus der Übersicht wischen).
// Darum fangen wir „Zurück“ ab: erst offene Fenster schließen, sonst nur einen Hinweis zeigen. Browser erlauben das erst nach dem ersten Antippen.
(function(){
  // Browser lassen „Zurück“ nur abfangen, wenn die Sperre nach einer Berührung gesetzt wurde. Darum bei JEDER Berührung neu „scharf“ machen,
  // sobald die letzte Sperre verbraucht ist. Neuere Android-Browser: CloseWatcher (fängt die Zurück-Geste direkt ab), sonst ein Verlaufseintrag.
  let t=null, fresh=false;
  const toast=txt=>{ let el=document.getElementById('back-toast'); if(!el){ el=document.createElement('div'); el.id='back-toast'; el.className='lb-toast'; el.setAttribute('aria-live','polite'); document.body.appendChild(el); }
    el.textContent=txt; el.classList.add('show'); clearTimeout(t); t=setTimeout(()=>el.classList.remove('show'),2600); };
  function handle(){
    const pop=document.getElementById('pop'), dice=document.getElementById('dice-pop'), fan=document.querySelector('.sp-fan:not(.closing)'), sk=document.querySelector('.sk-modal');
    if(fan&&window.spielFanClose){ spielFanClose(); return; }
    if(sk){ sk.remove(); return; }
    if(pop&&!pop.hidden){ document.getElementById('pop-x')?.click(); return; }
    if(dice&&!dice.hidden){ document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true})); return; }
    const net=document.getElementById('net-pop');
    if(net&&!net.hidden){ document.getElementById('net-btn')?.click(); if(!net.hidden) net.hidden=true; return; }
    toast('Zum Beenden die App in der Übersicht wegwischen – Zurück behält das Spiel');
  }
  let arm;
  if(typeof window.CloseWatcher==='function'&&window.matchMedia&&matchMedia('(pointer:coarse)').matches){   // nur Touch-Geräte (am PC würde sonst auch die Esc-Taste abgefangen)
    let w=null;
    const make=()=>{ try{ const cw=new CloseWatcher(); cw.onclose=()=>{ if(w===cw) w=null; fresh=false; handle(); w=make(); }; return cw; }catch(e){ return null; } };
    arm=()=>{ if(fresh&&w) return; try{ w&&w.destroy(); }catch(e){} w=make(); fresh=!!w; };
  } else if(window.history&&history.pushState){
    arm=()=>{ if(fresh) return; try{ history.pushState({skBack:Date.now()},''); fresh=true; }catch(e){} };
    addEventListener('popstate',()=>{   // ein „Zurück“ hat die Sperre verbraucht
      fresh=false; try{ history.pushState({skBack:Date.now()},''); }catch(e){}   // gleich wieder sperren (zählt erst nach der nächsten Berührung sicher)
      handle(); });
  } else return;
  for(const ev of ['pointerdown','touchstart','keydown','click']) addEventListener(ev,arm,{capture:true,passive:true});
})();
