// ===================== Lobby-Ausweichweg: Nachrichten über einen öffentlichen MQTT-Server (WebSocket) =====================
// Direkte Handy-zu-Handy-Verbindungen (WebRTC) scheitern oft, z. B. zwischen Mobilfunk und WLAN. Über einen Server klappt es immer,
// solange beide Internet haben. Winziger MQTT-3.1.1-Client (nur QoS 0) – keine fremde Bibliothek nötig.
(function(){
const BROKERS=['wss://broker.hivemq.com:8884/mqtt','wss://broker.emqx.io:8084/mqtt','wss://test.mosquitto.org:8081/mqtt'];
const enc=new TextEncoder(), dec=new TextDecoder();
const str=s=>{ const b=enc.encode(s); return [b.length>>8,b.length&255,...b]; };
const len=n=>{ const o=[]; do{ let d=n%128; n=Math.floor(n/128); if(n>0) d|=128; o.push(d); }while(n>0); return o; };
const pkt=(h,body)=>new Uint8Array([h,...len(body.length),...body]);

// Verbindung zu einem Broker; probiert die Liste der Reihe nach durch
function mqtt(onMsg,onUp,onDown){
  let ws=null, alive=false, bi=0, ping=null, buf=new Uint8Array(0), stopped=false, subs=[];
  const id='sk'+Math.random().toString(36).slice(2,12);
  function open(){
    if(stopped) return;
    try{ ws=new WebSocket(BROKERS[bi%BROKERS.length],'mqtt'); }catch(e){ bi++; setTimeout(open,1000); return; }
    ws.binaryType='arraybuffer'; const my=ws; let ok=false;
    const to=setTimeout(()=>{ if(!ok){ try{ my.close(); }catch(e){} } },6000);
    ws.onopen=()=>{ ws.send(pkt(0x10,[...str('MQTT'),4,2,0,60,...str(id)])); };   // CONNECT, sauberer Start, 60 s Keepalive
    ws.onmessage=ev=>{ const a=new Uint8Array(ev.data), n=new Uint8Array(buf.length+a.length); n.set(buf); n.set(a,buf.length); buf=n;
      for(;;){ if(buf.length<2) break; let m=1, v=0, i=1, d; do{ d=buf[i++]; v+=(d&127)*m; m*=128; }while(d&128&&i<buf.length);
        if(d&128||buf.length<i+v) break; const type=buf[0]>>4, body=buf.slice(i,i+v); buf=buf.slice(i+v);
        if(type===2){ ok=true; clearTimeout(to); alive=true; for(const t of subs) sub(t); clearInterval(ping); ping=setInterval(()=>{ try{ ws.send(new Uint8Array([0xc0,0])); }catch(e){} },25000); onUp&&onUp(); }
        else if(type===3){ const tl=(body[0]<<8)|body[1], topic=dec.decode(body.slice(2,2+tl)); try{ onMsg(topic,dec.decode(body.slice(2+tl))); }catch(e){} } } };
    ws.onclose=ws.onerror=()=>{ if(ws!==my) return; clearTimeout(to); clearInterval(ping); const was=alive; alive=false; ws=null; if(!ok) bi++;
      if(was) onDown&&onDown(); if(!stopped) setTimeout(open,ok?1500:500); };
  }
  let pid=1;
  function sub(t){ if(!alive) return; pid=pid%65000+1; ws.send(pkt(0x82,[pid>>8,pid&255,...str(t),0])); }
  open();
  return {
    sub(t){ if(!subs.includes(t)) subs.push(t); sub(t); },
    pub(t,msg){ if(!alive) return false; try{ ws.send(pkt(0x30,[...str(t),...enc.encode(msg)])); return true; }catch(e){ return false; } },
    get up(){ return alive; },
    stop(){ stopped=true; clearInterval(ping); try{ ws&&ws.send(new Uint8Array([0xe0,0])); ws&&ws.close(); }catch(e){} ws=null; alive=false; }
  };
}

// Kanal für eine Lobby. role 'host' oder 'guest'. Liefert ein Objekt wie eine PeerJS-Verbindung (open, send, on, close).
window.lobbyRelay=function(code,role,events){
  const base='sitzkrieg-lobby-v1/'+code+'/', me=Math.random().toString(36).slice(2,10);
  const inbox=base+(role==='host'?'h':'g'), outbox=base+(role==='host'?'g':'h');
  let peer=null, conn=null, lastSeen=0, beat=null, knock=null;
  const m=mqtt((topic,txt)=>{ let o; try{ o=JSON.parse(txt); }catch(e){ return; } if(!o||o.from===me) return;
    if(role==='host'){
      if(o.k==='knock'){ if(events.canAccept&&!events.canAccept(o.from)) return;   // schon (direkt) verbunden: Anklopfen ignorieren
        peer=o.from; lastSeen=Date.now(); m.pub(outbox,JSON.stringify({from:me,to:peer,k:'welcome'})); makeConn(); return; }
    } else {
      if(o.to&&o.to!==me) return;
      if(o.k==='full'){ events.full&&events.full(); return; }
      if(o.k==='welcome'){ peer=o.from; lastSeen=Date.now(); clearInterval(knock); knock=null; makeConn(); return; }
    }
    if(o.from!==peer) return; lastSeen=Date.now();
    if(o.k==='bye'){ if(conn) conn._close(); return; }
    if(o.k==='d'&&conn) conn._data(o.d);
  },()=>{ m.sub(inbox); if(role==='guest'&&!conn) startKnock(); },null);
  function startKnock(){ clearInterval(knock);
    const k=()=>m.pub(outbox,JSON.stringify({from:me,k:'knock'})); k(); knock=setInterval(()=>{ if(!conn&&!(events.busy&&events.busy())) k(); },2500); }
  function makeConn(){
    if(conn&&conn.open) return;   // schon verbunden
    const h={open:[],data:[],close:[],error:[]};
    conn={ open:true, relay:true, peer,
      on(e,f){ (h[e]=h[e]||[]).push(f); if(e==='open'&&conn.open) setTimeout(()=>f(),0); },
      send(d){ m.pub(outbox,JSON.stringify({from:me,to:peer,k:'d',d})); },
      close(){ if(!conn.open) return; m.pub(outbox,JSON.stringify({from:me,to:peer,k:'bye'})); conn._close(); },
      _data(d){ h.data.forEach(f=>f(d)); },
      _close(){ if(!conn.open) return; conn.open=false; clearInterval(beat); h.close.forEach(f=>f()); conn=null; peer=null; if(role==='guest'&&!stopped) startKnock(); } };
    clearInterval(beat); beat=setInterval(()=>{ if(!conn) return; m.pub(outbox,JSON.stringify({from:me,to:peer,k:'p'})); if(Date.now()-lastSeen>20000) conn._close(); },5000);   // Lebenszeichen, 20 s Stille = getrennt
    events.conn&&events.conn(conn);
  }
  let stopped=false;
  return { stop(){ stopped=true; clearInterval(knock); clearInterval(beat); try{ conn&&conn.close(); }catch(e){} m.stop(); }, get up(){ return m.up; } };
};
})();
