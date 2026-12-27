
/* ============================================================
 * 大锅客户端（新核心）v0.01  2026-12-27
 * 协议：hi / sub / more / send / ack / ping  ↔ welcome / patch / more / sent / pong / err
 * 传输：PieSocket WS（主备两线路）；?local=1 时改走本机 http://127.0.0.1:8899/frame（自测）
 * 红线：频道口令不写死；页面只显示它订阅的会话；位点由服务端落盘，断线重连只补差量。
 * ============================================================ */
const WS_A='wss://free.blr2.piesocket.com/v3/%s?api_key=D7DVUlYxjSQNoaMkJO8kpseedx1suI76E6vzHBDe';
const WS_B='wss://s20307.nyc1.piesocket.com/v3/%s?api_key=IWkfk43ha3yilmYGRGLDeAoVW9tu6QqiSviJmudL';
const LS={ch:'daguo_ch',conv:'daguo_conv',ep:'daguo_ep',subs:'daguo_subs',cur:'daguo_cur'};
const LOCAL=new URLSearchParams(location.search).get('local')==='1';
const $=id=>document.getElementById(id);
const now=()=>Date.now();
function toast(t){const e=$('toast');e.textContent=t;e.classList.add('on');
  clearTimeout(toast._t);toast._t=setTimeout(()=>e.classList.remove('on'),1800);}
function esc(s){return String(s==null?'':s).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));}
function hhmm(s){if(!s)return '';const m=String(s).match(/(\d{2}:\d{2})/);return m?m[1]:'';}

const S={
  ch:localStorage.getItem(LS.ch)||'',
  ep:localStorage.getItem(LS.ep)||('web-'+Math.random().toString(36).slice(2,8)),
  conv:localStorage.getItem(LS.conv)||'',
  subs:new Set(JSON.parse(localStorage.getItem(LS.subs)||'[]')),
  convs:[], msgs:{}, cur:{}, showN:{}, line:'', ws:null, live:false,
  lastRx:0, rtt:null, tries:0, pend:{}, txCount:0, rxCount:0, epoch:'', stat:null, online:{}
};
localStorage.setItem(LS.ep,S.ep);
function saveSubs(){localStorage.setItem(LS.subs,JSON.stringify([...S.subs]));}
function saveCur(){localStorage.setItem(LS.cur,JSON.stringify(S.cur));}
function loadCur(){try{return JSON.parse(localStorage.getItem(LS.cur)||'{}')}catch(e){return {}}}

/* ---------------- 传输 ---------------- */
function wsUrl(ch,which){return ((which==='B'?WS_B:WS_A).replace('%s',encodeURIComponent(ch)));}
let lineIdx=0;
function connect(){
  if(!S.ch){login();return;}
  if(LOCAL){S.line='本机HTTP';setDot('on');setTimeout(()=>send({t:'hi',v:1,ep:S.ep,subs:[...S.subs],since:sinceMap()}),120);return;}
  const which=lineIdx%2===0?'A':'B';
  let ws;
  try{ ws=new WebSocket(wsUrl(S.ch,which)); }catch(e){ retry(); return; }
  S.ws=ws;
  ws.onopen=()=>{
    S.line=which==='A'?'主线路':'备用线路'; S.tries=0; S.live=true;
    setDot('on'); setSt('已连服务器（'+S.line+'）');
    send({t:'hi',v:1,ep:S.ep,subs:[...S.subs],since:sinceMap()});
    S.lastRx=now();
  };
  ws.onmessage=ev=>{
    S.lastRx=now(); S.rxCount++;
    let d; try{ d=JSON.parse(ev.data); }catch(e){ return; }
    if(!d||typeof d!=='object')return;
    if(d.from&&d.from.indexOf('大锅@')===0&&d.to&&d.to!==S.ep&&d.to!=='*')return;
    onFrame(d);
  };
  ws.onclose=()=>{ S.live=false; retry(); };
  ws.onerror=()=>{ try{ws.close()}catch(e){} };
}
function retry(){
  S.tries++;
  setDot(S.tries>2?'bad':'warn');
  setSt('重连中…（'+S.tries+'）');
  lineIdx++;
  setTimeout(connect,Math.min(3000*S.tries,9000));
}
function send(o){ S.txCount++;
  if(LOCAL){ return httpSend(o); }
  try{ S.ws && S.ws.send(JSON.stringify(o)); }catch(e){}
}
async function httpSend(o){
  try{
    const r=await fetch('http://127.0.0.1:8899/frame',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify(o)});
    const j=await r.json();
    (j.frames||[]).forEach(onFrame);
    return j;
  }catch(e){ setSt('本机HTTP不通（服务没起？）'); setDot('bad'); }
}
function sinceMap(){ const c={}; S.subs.forEach(k=>c[k]=S.cur[k]||0); return c; }

/* ---------------- 收帧 ---------------- */
function onFrame(d){
  const t=d.t;
  if(d.to&&d.to!==S.ep&&d.to!=='*')return;
  if(t==='welcome'){
    S.convs=d.convs||[]; S.epoch=d.epoch||''; S.stat=d.stat||null;
    setSt('已就绪（'+(d.srv||'大锅')+'）'); setDot('on');
    if(!S.conv&&S.convs.length){ pickConv(S.convs[0].conv,true); }
    renderConvs(); renderDiag();
    return;
  }
  if(t==='patch'){ merge(d.conv,d.msgs||[]); return; }
  if(t==='more'){
    merge(d.conv,d.msgs||[],true);
    const el=$('topmore');
    el.textContent=d.end?'已经是最早的记录':'上滑加载更早';
    S.loadingMore=false;
    return;
  }
  if(t==='sent'){ onSent(d); return; }
  if(t==='pong'){ if(S._pongT){ S.rtt=now()-S._pongT; S._pongT=0; renderMeta(); } return; }
  if(t==='err'){ toast('服务器：'+(d.msg||'出错')); return; }
}
function merge(conv,msgs,prepend){
  if(!conv||!msgs.length)return;
  if(prepend){ S.showN[conv]=(S.showN[conv]||10)+20; }
  const arr=S.msgs[conv]||(S.msgs[conv]=[]);
  const have=new Set(arr.map(m=>m.seq));
  let add=0;
  msgs.forEach(m=>{ if(!have.has(m.seq)){ arr.push(m); add++; } });
  arr.sort((a,b)=>a.seq-b.seq);
  if(add){
    S.cur[conv]=Math.max(S.cur[conv]||0,arr[arr.length-1].seq); saveCur();
    send({t:'ack',ep:S.ep,conv,seq:S.cur[conv]});
    /* 送达确认：账本里出现同文本的「我」消息 → 撤掉本地占位气泡 */
    Object.keys(S.pend).forEach(k=>{
      const p=S.pend[k]; if(p.conv!==conv)return;
      const mine=(p.text||'').trim();
      if(msgs.some(m=>m.role==='u'&&(m.text||'').trim().indexOf(mine)===0)) delete S.pend[k];
    });
  }
  if(conv===S.conv){ renderMsgs(prepend); }
  const c=S.convs.find(x=>x.conv===conv);
  if(c){ const last=arr[arr.length-1]; if(last){c.last_seq=Math.max(c.last_seq||0,last.seq);c.n=arr.length;c.tm=last.tm||c.tm;} }
  renderConvs();
}
function onSent(d){
  const p=S.pend[d.cid]; if(!p)return;
  const map={accepted:'服务器已收',delivering:'正在送进 TRAE',sent:'已送进会话',failed:'投递失败'};
  p.stage=d.stage; p.note=map[d.stage]||d.stage; p.err=d.msg||'';
  if(d.stage==='failed'){ p.failed=true; toast('投递失败：'+(d.msg||'')); }
  paintPend();
}

/* ---------------- 渲染 ---------------- */
function setSt(t){$('st').textContent=t;}
function setDot(c){const d=$('dot');d.className='dot'+(c?' '+c:'');}
function renderMeta(){
  const c=S.conv?S.convs.find(x=>x.conv===S.conv):null;
  $('meta').textContent=(S.conv?('位点 '+(S.cur[S.conv]||0)):'位点 -')
    +' · 延迟 '+(S.rtt==null?'-':S.rtt+'ms');
  $('cn').textContent=c?c.name||c.conv:(S.conv||'未选会话');
}
function renderMsgs(prepend){
  const box=$('msgs'); const conv=S.conv;
  const arr=(S.msgs[conv]||[]).slice(-(S.showN[conv]||10));
  const keepTop=prepend?0:box.scrollTop;
  const atBottom=(box.scrollHeight-box.scrollTop-box.clientHeight)<60;
  let h='<div class="more" id="topmore">'+(arr.length?'上滑加载更早':'还没有消息')+'</div>';
  arr.forEach(m=>{
    h+='<div class="msg '+(m.role==='u'?'u':'a')+'">'
      +(m.role==='u'?'':'')
      +'<div class="b">'+esc(m.text)+(m.trunc?'<div class="tag">（正文较长，此处截断）</div>':'')+'</div>'
      +'<div class="t">'+esc(hhmm(m.tm))+'</div></div>';
  });
  h+='<div id="pends"></div>';
  box.innerHTML=h;
  if(prepend){ box.scrollTop=200; } else if(atBottom){ box.scrollTop=box.scrollHeight; }
  paintPend(); renderMeta();
}
function paintPend(){
  const box=$('pends'); if(!box)return;
  let h='';
  Object.keys(S.pend).forEach(cid=>{
    const p=S.pend[cid]; if(p.conv!==S.conv)return;
    h+='<div class="msg u"><div class="b" style="opacity:.75">'+esc(p.text)
      +'<div class="tag">'+esc(p.failed?('⚠ '+(p.note||'失败')+(p.err?('：'+p.err):'')):(p.note||'发送中…'))+'</div></div></div>';
  });
  box.innerHTML=h;
  const m=$('msgs'); m.scrollTop=m.scrollHeight;
}
function renderConvs(){
  const box=$('convs');
  const list=S.convs.slice().sort((a,b)=>(b.last_seq||0)-(a.last_seq||0));
  box.innerHTML=list.map(c=>{
    const sub=S.subs.has(c.conv);
    return '<div class="conv '+(c.conv===S.conv?'cur':'')+'" data-c="'+esc(c.conv)+'">'
      +'<div class="nm">'+esc(c.name||c.conv)+'<div class="sub">'+esc(c.conv)+' · '+(c.n||0)+' 条 · '+esc(hhmm(c.tm))+'</div></div>'
      +(sub?'<span style="color:var(--ok);font-size:12px">已订阅</span>':'')
      +'</div>';
  }).join('') || '<div class="kv"><span>还没有会话（等服务器收割账本）</span></div>';
}
function renderDiag(){
  const st=S.stat||{};
  const rows=[
    ['账本纪元',S.epoch||'-'],
    ['消息总数',st['消息']==null?'-':st['消息']],
    ['会话数',st['会话']==null?'-':st['会话']],
    ['待发',st['待发']==null?'-':st['待发']],
    ['收发',S.txCount+'↑ / '+S.rxCount+'↓'],
    ['当前会话位点',S.conv?(S.cur[S.conv]||0):'-'],
  ];
  $('diag').innerHTML=rows.map(r=>'<div class="kv"><span>'+r[0]+'</span><b>'+esc(r[1])+'</b></div>').join('');
  $('k-ch').textContent=S.ch||'-'; $('k-ep').textContent=S.ep;
  $('k-line').textContent=S.line||'-';
  $('k-rtt').textContent=S.rtt==null?'-':S.rtt+'ms';
}

/* ---------------- 会话切换 / 发送 ---------------- */
function pickConv(conv,fresh){
  S.conv=conv; localStorage.setItem(LS.conv,conv);
  if(!S.subs.has(conv)){
    S.subs.add(conv); saveSubs();
    send({t:'sub',ep:S.ep,convs:[conv],since:{[conv]:S.cur[conv]||0}});
  }
  renderConvs(); renderMeta();
  if(S.msgs[conv]&&S.msgs[conv].length){ renderMsgs(); }
  else{
    send({t:'sub',ep:S.ep,convs:[conv],since:{[conv]:0}});
    $('msgs').innerHTML='<div class="more">正在取这个会话的最新消息…</div>';
  }
  closePanel();
}
function doSend(){
  const el=$('inp'); const text=el.value.trim(); if(!text)return;
  if(!S.conv){ toast('先选一个会话'); return; }
  const cid='w'+now().toString(36)+Math.random().toString(36).slice(2,5);
  S.pend[cid]={cid,conv:S.conv,text,stage:'local',note:'发送中…'};
  paintPend();
  el.value=''; autoGrow();
  send({t:'send',id:cid,cid,ep:S.ep,conv:S.conv,text});
  setTimeout(()=>{ const p=S.pend[cid];
    if(p&&!p.failed&&(p.stage==='local'||!p.stage)){ p.note='⚠ 未确认（15 秒无回执，可再发）'; paintPend(); }
  },15000);
}
function autoGrow(){ const e=$('inp'); e.style.height='auto'; e.style.height=Math.min(e.scrollHeight,120)+'px'; }

/* ---------------- 交互绑定 ---------------- */
$('opn').onclick=()=>{ $('panel').classList.add('on'); $('drawer').classList.add('on'); renderDiag(); };
$('cls').onclick=closePanel;
$('drawer').onclick=closePanel;
function closePanel(){ $('panel').classList.remove('on'); $('drawer').classList.remove('on'); }
$('convs').onclick=e=>{ const d=e.target.closest('.conv'); if(d) pickConv(d.dataset.c); };
$('send').onclick=doSend;
$('inp').addEventListener('input',autoGrow);
$('inp').addEventListener('keydown',e=>{ if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){ e.preventDefault(); doSend(); } });
$('relogin').onclick=()=>{ localStorage.removeItem(LS.ch); S.ch=''; location.reload(); };
$('msgs').addEventListener('scroll',()=>{
  const box=$('msgs');
  if(box.scrollTop<40 && S.conv && !S.loadingMore){
    const arr=S.msgs[S.conv]||[]; if(!arr.length)return;
    S.loadingMore=true; $('topmore').textContent='正在加载…';
    send({t:'more',id:'m'+now(),ep:S.ep,conv:S.conv,before:arr[0].seq});
    setTimeout(()=>{S.loadingMore=false;},4000);
  }
});

/* ---------------- 登录 ---------------- */
function login(){ $('login').style.display='flex'; }
$('go').onclick=()=>{
  const ch=$('ch').value.trim(); if(!ch){ toast('频道口令不能为空'); return; }
  localStorage.setItem(LS.ch,ch); S.ch=ch;
  const as=$('as').value.trim();
  if(as){ S.subs.add(as); saveSubs(); S.conv=as; localStorage.setItem(LS.conv,as); }
  $('login').style.display='none';
  connect();
};

/* ---------------- 心跳 / 判活 ---------------- */
setInterval(()=>{
  if(!S.ch)return;
  if(S.ws&&S.ws.readyState===1){ S._pongT=now(); send({t:'ping',ep:S.ep}); S.lastRx=S.lastRx||now(); }
  const idle=now()-S.lastRx;
  if(!LOCAL&&S.live){
    if(idle>60000){ setDot('bad'); setSt('服务器无响应'); }
    else if(idle>20000){ setDot('warn'); setSt('同步暂停中…'); }
    else { setDot('on'); }
  }
  renderMeta(); renderDiag();
},5000);

/* 启动 */
if(S.ch){ connect(); } else { login(); }
renderMeta();
