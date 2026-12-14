// ===================== Lobby: 2 Geräte live verbinden (PeerJS / WebRTC) =====================
(function(){
const NET={peer:null,conn:null,role:null,code:null,applying:false,ts:0,timer:null,retry:0,lib:null,rejoin:false,relay:null,keepCode:false,idTries:0,giveUp:null};
// Mehrere STUN-Server: hilft Handys hinter Router/Mobilfunk, sich direkt zu finden
const PEER_OPT={config:{iceServers:[{urls:'stun:stun.l.google.com:19302'},{urls:'stun:stun1.l.google.com:19302'},{urls:'stun:stun.cloudflare.com:3478'},{urls:'stun:global.stun.twilio.com:3478'}]}};
let lbOn=false, onl=false;   // Haken „Hosten“ (Lobby erstellen) und „Online“ (Lobby-Funktion an)
const PREFIX='sitzkrieg2d-lobby-', ABC='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newCode=()=>Array.from({length:4},()=>ABC[Math.floor(Math.random()*ABC.length)]).join('');
const store=(v)=>{ try{ if(v===undefined) return JSON.parse(localStorage.getItem('sitzkrieg-lobby2d')); localStorage.setItem('sitzkrieg-lobby2d',JSON.stringify(v)); }catch(e){ return null; } };
let toastT; function toast(t){ const el=$('lb-toast'); el.textContent=t; el.classList.add('show'); clearTimeout(toastT); toastT=setTimeout(()=>el.classList.remove('show'),2600); }
function loadLib(){
  if(window.Peer) return Promise.resolve();
  if(NET.lib) return NET.lib;
  NET.lib=new Promise((ok,fail)=>{ const sc=document.createElement('script'); sc.src='https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js';
    sc.onload=ok; sc.onerror=()=>{ NET.lib=null; fail(new Error('offline')); }; document.head.appendChild(sc); });
  return NET.lib;
}
function ui(state,text){
  const on=!!NET.role, b=$('net-btn');
  b.classList.toggle('live',on&&state==='on'); b.classList.toggle('wait',on&&state!=='on');
  const linked=!!(NET.conn&&NET.conn.open);
  $('lb-off').hidden=NET.role==='guest'||linked; $('lb-on').hidden=!on;
  if(NET.role&&!onl) setOnline(true);   // wer in einer Lobby ist, ist auch online: Haken immer mitsetzen
  $('net-pop').classList.toggle('lb-guest',NET.role==='guest');   // beigetreten: Haken „Hosten“ und Team-Wahl ausblenden
  $('lb-on').classList.toggle('ok',state==='on');
  $('lb-code').textContent=NET.code||'––––';
  $('lb-status').title=text||'';
}
function remember(){ store(NET.role?{role:NET.role,code:NET.code,t:Date.now()}:null); }
function snapshot(){
  return {type:'state',ts:NET.ts,from:NET.role,size:$('size').value,seed:current?current.seed:0,settings,
          armies:{de:armies.de,al:armies.al},spiel:window.spielGet?spielGet():null};
}
function send(m){ if(NET.conn&&NET.conn.open){ try{ NET.conn.send(m); }catch(e){} } }
function netChanged(){
  if(window.saveStand) saveStand();
  if(NET.applying||!NET.conn) return;
  clearTimeout(NET.timer);
  NET.timer=setTimeout(()=>{ NET.ts++; send(snapshot()); },60);   // Zähler statt Uhrzeit: Handy-Uhren gehen unterschiedlich
}
window.netChanged=netChanged;
function apply(m){
  // Ältere Stände verwerfen. Gleichstand (beide gleichzeitig): der Stand des Gastgebers gilt.
  if(m.ts<NET.ts || (m.ts===NET.ts && NET.role==='host')) return;
  NET.applying=true;
  try{
    NET.ts=m.ts;
    if(m.settings) settings=m.settings;
    if(window.ensureSizeOpt) ensureSizeOpt(m.size); $('size').value=m.size;
    run(m.seed);
    if(m.armies){ armies.de=m.armies.de; armies.al=m.armies.al; renderArmy('de'); renderArmy('al'); }
    if(m.spiel&&window.spielSet) spielSet(m.spiel);
    if(window.gameStarted) gameStarted();
    try{ buildPool(); }catch(e){}
  } finally { NET.applying=false; if(window.saveStand) saveStand(); }
}
function onData(m){
  if(!m||typeof m!=='object') return;
  if(m.type==='full'){ toast('Diese Lobby ist schon voll'); leave(); return; }
  if(m.type==='bye'){ if(NET.role==='guest'){ toast('Der Gastgeber hat die Lobby beendet'); endGuest(); } return; }
  if(m.type==='hello'){ NET.ts=Math.max(NET.ts,m.ts|0)+1; send(snapshot()); toast('Dein Freund ist in der Lobby'); }
  else if(m.type==='state') apply(m);
  else if(m.type==='side'&&window.lobbyPeerSide) lobbyPeerSide(m.side||'',!!m.swap);
  else if(m.type==='dice'&&window.remoteDice) remoteDice(m);
  else if(m.type==='kill'&&window.remoteKill) remoteKill(m);   // Totenkopf-Animation beim Mitspieler
  else if(m.type==='plus'&&window.remotePlus) remotePlus(m);   // Nachschub-Ergebnis beim Mitspieler
}
function attach(conn){
  if(NET.conn && NET.conn!==conn){ const old=NET.conn; NET.conn=null; try{ old.close(); }catch(e){} }
  NET.conn=conn;
  conn.on('open',()=>{ if(NET.conn!==conn) return; NET.retry=0; clearTimeout(NET.giveUp); ui('on','Verbunden'); if(NET.role==='guest'){ send({type:'hello',ts:NET.ts}); toast('Mit Lobby '+NET.code+' verbunden'); } if(window.sendMySide) sendMySide(); });
  conn.on('data',onData);
  conn.on('close',()=>{ if(NET.conn!==conn) return; NET.conn=null; if(window.lobbyPeerSide) lobbyPeerSide(''); lost(); });   // ersetzte Verbindungen (Ausweichweg → direkt) zählen nicht als Trennung
  conn.on('error',()=>{});
}
function lost(){
  if(!NET.role) return;
  if(NET.conn&&NET.conn.open) return;
  if(NET.role==='host'){ ui('wait','Warte auf Freund …'); toast('Freund getrennt'); return; }
  ui('wait','Verbindung weg – verbinde neu …');
  if(NET.retry++<20) setTimeout(()=>{ if(NET.role==='guest'&&!(NET.conn&&NET.conn.open)) connectGuest(); },2500);
  else { toast('Verbindung verloren'); endGuest(); }
}
// Gast ohne Verbindung: Lobby verlassen und „Hosten“ wieder anbieten (Haken aus)
function endGuest(){ leave(); setEnabled(false); }
function connectGuest(){
  if(!NET.peer||NET.peer.destroyed) return start();
  if(NET.peer.disconnected){ try{ NET.peer.reconnect(); }catch(e){} }
  const c=NET.peer.connect(PREFIX+NET.code,{reliable:true});
  if(NET.conn&&NET.conn.open&&NET.conn.relay){ c.on('open',()=>attach(c)); c.on('error',()=>{}); return; }   // läuft schon über den Ausweichweg: direkte Verbindung erst übernehmen, wenn sie steht
  attach(c);
}
function startRelay(){
  if(!window.lobbyRelay||!NET.role) return;
  if(NET.relay&&NET.relay.code===NET.code&&NET.relay.role===NET.role) return;
  if(NET.relay){ try{ NET.relay.stop(); }catch(e){} }
  const role=NET.role, code=NET.code;
  NET.relay=lobbyRelay(code,role,{
    canAccept:()=>!(NET.conn&&NET.conn.open)||!!NET.conn.relay,
    conn:c=>{ if(NET.role!==role||NET.code!==code) return; if(NET.conn&&NET.conn.open&&!NET.conn.relay) return; attach(c); },   // direkte Verbindung hat Vorrang
    busy:()=>!!(NET.conn&&NET.conn.open&&!NET.conn.relay),
    full:()=>{ toast('Diese Lobby ist schon voll'); leave(); } });
  NET.relay.code=code; NET.relay.role=role;
}
async function start(){
  startRelay();   // Ausweichweg über Server – klappt auch, wenn die direkte Verbindung nicht zustande kommt
  try{ await loadLib(); }catch(e){ if(!NET.relay){ NET.role=null; remember(); ui('off'); toast('Kein Internet – Lobby nicht möglich'); } return; }
  if(!NET.role) return;
  if(NET.peer){ try{ NET.peer.destroy(); }catch(e){} }
  const p=NET.role==='host'?new Peer(PREFIX+NET.code,PEER_OPT):new Peer(PEER_OPT); NET.peer=p;
  p.on('open',()=>{ NET.idTries=0; if(NET.role==='host'){ NET.keepCode=true; if(!(NET.conn&&NET.conn.open)) ui('wait','Warte auf Freund …'); remember(); } else connectGuest(); });
  p.on('connection',c=>{
    if(NET.role!=='host') return;
    if(NET.conn&&NET.conn.open&&NET.conn!==c&&!NET.conn.relay){ c.on('open',()=>{ try{ c.send({type:'full'}); }catch(e){} setTimeout(()=>c.close(),500); }); return; }
    if(NET.conn&&NET.conn.open&&NET.conn.relay){ c.on('open',()=>attach(c)); return; }   // Freund kommt jetzt auch direkt: vom Ausweichweg umsteigen
    attach(c);
  });
  p.on('disconnected',()=>{ if(NET.peer===p&&!p.destroyed) setTimeout(()=>{ try{ p.reconnect(); }catch(e){} },1500); });
  p.on('error',err=>{
    const t=err&&err.type;
    if(t==='unavailable-id'){   // Code noch belegt – meist die eigene alte Sitzung nach einem App-Wechsel: denselben Code nochmal versuchen
      if(NET.keepCode&&NET.idTries++<10){ setTimeout(()=>{ if(NET.role==='host') start(); },3000); return; }
      NET.code=newCode(); NET.keepCode=false; NET.idTries=0; ui('wait','Warte auf Freund …'); start(); }
    else if(t==='peer-unavailable'){   // direkt nicht erreichbar – der Ausweichweg versucht es weiter; erst nach 20 s aufgeben
      if(NET.retry>0&&NET.retry<20){ lost(); return; }
      clearTimeout(NET.giveUp); NET.giveUp=setTimeout(()=>{ if(NET.role==='guest'&&!(NET.conn&&NET.conn.open)){ toast('Lobby '+NET.code+' nicht gefunden'); leave(); } },20000);
    } else if(['network','server-error','socket-error','socket-closed'].includes(t)){
      ui('wait','Netzwerkproblem – versuche erneut …'); setTimeout(()=>{ if(NET.role) start(); },3000);
    } else ui('wait','Fehler: '+(t||'unbekannt'));
  });
}
function host(code){ leave(true); NET.role='host'; NET.code=code||newCode(); NET.keepCode=!!code; NET.idTries=0; NET.ts=0; ui('wait','Lobby wird erstellt …'); start(); }
function join(code){
  if(!onl) setOnline(true);
  code=(code||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
  if(code.length!==4){ toast('Der Lobby-Code hat 4 Zeichen'); return; }
  leave(true); NET.role='guest'; NET.code=code; NET.ts=0; NET.retry=0; ui('wait','Verbinde mit '+code+' …'); remember(); start();
}
function leave(silent){
  if(NET.role==='host'&&NET.conn&&NET.conn.open){ try{ NET.conn.send({type:'bye'}); }catch(e){} }   // Gastgeber beendet: dem Freund Bescheid geben
  NET.role=null; remember(); clearTimeout(NET.giveUp);
  if(NET.relay){ try{ NET.relay.stop(); }catch(e){} NET.relay=null; }
  if(NET.conn){ try{ NET.conn.close(); }catch(e){} NET.conn=null; }
  if(NET.peer){ try{ NET.peer.destroy(); }catch(e){} NET.peer=null; }
  NET.code=null; ui('off');
}
document.addEventListener('visibilitychange',()=>{ if(document.hidden||!NET.role) return;
  const p=NET.peer; if(!p||p.destroyed) start(); else if(p.disconnected){ try{ p.reconnect(); }catch(e){ start(); } }
  else if(NET.role==='guest'&&!(NET.conn&&NET.conn.open)) connectGuest(); });
window.lobby={host,join,leave,send,get state(){ return {role:NET.role,code:NET.code,open:!!(NET.conn&&NET.conn.open)}; }};
// Bedienung
$('lb-join').onclick=()=>join($('lb-in').value);
$('lb-in').addEventListener('keydown',e=>{ if(e.key==='Enter') $('lb-join').click(); });
$('lb-in').addEventListener('input',e=>{ e.target.value=e.target.value.toUpperCase(); });
// Neue Karte: ohne Lobby einmal eine Lobby erstellen, sonst einfach würfeln (und an den Freund schicken)
const genBtn=$('gen'), prevGen=genBtn.onclick;
genBtn.onclick=e=>{ prevGen&&prevGen.call(genBtn,e); if(lbOn&&!NET.role){ host(); toast('Lobby erstellt – Code an deinen Freund geben'); } };
// Änderungen weitergeben
const _run=run; run=function(seed){ _run(seed); netChanged(); };
const _gen=genArmies; genArmies=function(code){ _gen(code); netChanged(); };
// Haken „Online“: Lobby-Funktion an/aus (Code eingeben, beitreten). Haken „Hosten“: eigene Lobby erstellen (nur wenn online)
function setOnline(on){
  onl=on; $('lb-online').checked=on; $('net-pop').classList.toggle('lb-online',on);
  $('net-btn').classList.toggle('on',on); $('net-btn').setAttribute('aria-pressed',on);
  try{ localStorage.setItem('sitzkrieg-lobby-an',on?'1':'0'); }catch(e){}
  if(!on){ if(lbOn) setEnabled(false); else if(NET.role) leave(); }
}
function setEnabled(on,code){
  if(on&&!onl) setOnline(true);
  lbOn=on; $('lb-enable').checked=on; $('net-pop').classList.toggle('lb-en',on);   // Team-Wahl nur beim Hosten
  if(!on && NET.role==='host'){ if(NET.conn&&NET.conn.open){ try{ NET.conn.send({type:'bye'}); }catch(e){} setTimeout(()=>{ if(!lbOn&&NET.role==='host') leave(); },300); } else leave(); }
  if(on && NET.role!=='host') setTimeout(()=>{ if(lbOn&&NET.role!=='host') host(code); },0);   // Code gleich erzeugen, ohne erst eine neue Karte zu würfeln
}
$('lb-enable').onchange=()=>setEnabled($('lb-enable').checked);
$('lb-online').onchange=()=>setOnline($('lb-online').checked);
$('net-btn').onclick=e=>{ e.stopPropagation(); $('net-pop').hidden=!$('net-pop').hidden; };
$('net-pop').addEventListener('click',e=>e.stopPropagation());
document.addEventListener('click',()=>{ $('net-pop').hidden=true; });
let on0=false; try{ on0=localStorage.getItem('sitzkrieg-lobby-an')==='1'; }catch(e){}
// Beitreten per Link schaltet die Lobby-Funktion ein; sonst nach dem Neuladen wieder verbinden
const q=new URLSearchParams(location.search).get('lobby');
if(q){ setOnline(true); try{ history.replaceState(null,'',location.pathname); }catch(e){} join(q); }
else { const r=store(); setOnline(on0); if(on0&&r&&r.code&&Date.now()-r.t<3*3600e3){ if(r.role==='host') setEnabled(true,r.code); else join(r.code); } }
ui(NET.role?'wait':'off', NET.role?$('lb-status').textContent:'');
})();
