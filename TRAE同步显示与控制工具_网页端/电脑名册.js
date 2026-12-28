'use strict';
let _srv_dirty = false, _srv_save_tm = 0;
function loadSrvs(){
  let raw = null;
  try { raw = JSON.parse(localStorage.getItem(LS_SRVS)); } catch(e){}
  if (!raw || typeof raw !== 'object') return;
  const now = Date.now();
  if (raw['默认服务端'] !== undefined) delete raw['默认服务端'];
  for (const nm of Object.keys(raw)){
    const seen = Number(raw[nm]) || 0;
    if (!nm || !seen || now - seen > SRV_TTL) continue;    /* 超期不恢复 */
    const s = S.servers[nm];
    if (!s) S.servers[nm] = {name: nm, ts: 0, seen: seen, conn: false};
    else s.seen = Math.max(s.seen || 0, seen);
  }
  renderSrvList();
}
function saveSrvs(){
  const o = {};
  for (const nm of Object.keys(S.servers)) o[nm] = S.servers[nm].seen || 0;
  try { localStorage.setItem(LS_SRVS, JSON.stringify(o)); } catch(e){}
}
function touchSrvSeen(s){
  s.seen = Date.now(); _srv_dirty = true;
  const now = Date.now();
  if (now - _srv_save_tm >= 3000){ _srv_save_tm = now; _srv_dirty = false; saveSrvs(); }
}

function regSrv(nm, d){
  let s = S.servers[nm];
  if (!s) s = S.servers[nm] = {name: nm, ts: 0, seen: 0, conn: false};
  s.ts = Date.now();
  touchSrvSeen(s);                            /* 记最后出现时间（落盘） */
  if (d.v) s.v = d.v;
  if (d.t === 'hello' || d.t === 'srv'){
    if (d.sid) s.sid = d.sid;
    try {
      const _fx = String(d.srv_sid || d.sid || '').trim();
      if (_fx){ rememberSrvFox(nm, _fx); if (!s.sid) s.sid = _fx; }
    } catch(e){}
    if (d.boxes) s.boxes = d.boxes;
    if (d.alive) s.alive = d.alive;
    if (d.conn !== undefined) s.conn = d.conn;
    if (d.box) s.box = d.box;
    if (d.port) s.port = d.port;
    if (d.lock !== undefined) s.lock = d.lock;
    else if (d.t === 'hello' && !d.lock) s.lock = null;
    /* 1.16（老板 2026-12-01）：本机身份随 hello 下发，记在名册条目上——
       设置页按当前服务端读；多服务端时各一份，不串台。 */
    if (d.app     !== undefined) s.app     = String(d.app     || '');
    if (d.prod    !== undefined) s.prod    = String(d.prod    || '');
    if (d.pc      !== undefined) s.pc      = String(d.pc      || '');
    if (d.inst    !== undefined) s.inst    = String(d.inst    || '');
    if (d.ident   !== undefined) s.ident   = String(d.ident   || '');
    if (d.srvname !== undefined) s.srvname = String(d.srvname || '');
  }
  pickCur();
  renderTop();
}
function pickCur(){
  if (S.cur && S.servers[S.cur]) return;      /* 已选定且仍在名册：不动（离线也保持） */
  /* 2026-12-16（老板令）：切换只换链路，不替用户改选；记住的那台即便本集群暂时
     没广播，也照旧保留并进入（宁可空白），名册只随手动「刷新服务端」变实际。 */
  let want = S.cur || '';
  if (!want){ try { want = localStorage.getItem(LS_SRV) || ''; } catch(e){} }
  if (want){
    if (!S.servers[want]) S.servers[want] = {name: want, ts: 0, seen: Date.now(), conn: false};
    setCur(want); enterCur(); return;
  }
  const heard = Object.keys(S.servers).filter(n => S.servers[n].ts);
  if (heard.length){ setCur(heard[0]); enterCur(); }
}
function enterCur(){
  srvOpFlash('sent', '选择服务端', S.cur);   // ②（服务端 hello/srv 才收口）
  applySrvEntry();                           // 载入其缓存状态
  sendJson({t: 'hello'});                    // 拉即时全量
  helloWatch();                              // 快照看门狗
}
function setCur(nm){
  S.cur = nm;
  S.curSid = '';
  try {
    if (nm) localStorage.setItem(LS_SRV, nm);
    else localStorage.removeItem(LS_SRV);
  } catch(e){}
  if (nm) actSend('click');
}
let _hello_tm = 0, _hello_n = 0;
function helloWatch(){
  clearTimeout(_hello_tm); _hello_n = 0;
  const tick = () => {
    if (!S.cur || !S.onLine) return;
    /* 2026-12-08：到达判据改为「本服 hello 真到」（S.helloGot）——
       旧判据看 S.snap 非空，而切服会先按服务器分区还原缓存列表，
       S.snap 一非空看门狗就停，hello 丢一次便永远不再补发，页面死气沉沉。 */
    if (S.helloGot === S.cur) return;
    if (++_hello_n > 20) return;
    sendJson({t: 'hello'});
    _hello_tm = setTimeout(tick, 3000);
  };
  _hello_tm = setTimeout(tick, 3000);
}
/* ===== v2.474 按服务器记「最后访问会话」与切服自动选中（老板令） ===== */
const LS_SRV_FOX_MAP = 'trae_webm_srvfox_map';
const LS_SRV_LC = 'trae_webm_srvlastconv';
function rememberSrvFox(nm, fox){
  try {
    nm = String(nm || '').trim(); fox = String(fox || '').trim();
    if (!nm || !fox) return;
    const o = JSON.parse(localStorage.getItem(LS_SRV_FOX_MAP) || '{}') || {};
    if (o[nm] === fox) return;
    o[nm] = fox;
    const ks = Object.keys(o);
    while (ks.length > 40) delete o[ks.shift()];
    localStorage.setItem(LS_SRV_FOX_MAP, JSON.stringify(o));
  } catch(e){}
}
function srvFoxOfName(nm){
  try {
    const s = (S.servers && S.servers[nm]) || null;
    if (s && s.sid) return String(s.sid);
    const o = JSON.parse(localStorage.getItem(LS_SRV_FOX_MAP) || '{}') || {};
    return o && o[nm] ? String(o[nm]) : '';
  } catch(e){ return ''; }
}
function _srvLcKey(nm){ return srvFoxOfName(nm) || ('name:' + String(nm || '')); }
function _srvLcMap(){
  try { const o = JSON.parse(localStorage.getItem(LS_SRV_LC) || '{}'); return (o && typeof o === 'object') ? o : {}; }
  catch(e){ return {}; }
}
function srvLastConvNote(){
  try {
    if (!S.cur || !S.anchorFull) return;
    const k = _srvLcKey(S.cur);
    if (!k) return;
    const all = _srvLcMap();
    all[k] = {sid: String(S.anchorFull || ''), key: String(S.anchorSid || ''),
              title: String(S.anchorTitle || ''), ts: Date.now()};
    const ks = Object.keys(all).sort((a, b) => (all[b].ts || 0) - (all[a].ts || 0));
    ks.slice(30).forEach(x => { delete all[x]; });
    localStorage.setItem(LS_SRV_LC, JSON.stringify(all));
  } catch(e){}
}
function srvLastConvRead(nm){
  try {
    const all = _srvLcMap();
    return all[_srvLcKey(nm)] || (srvFoxOfName(nm) && all['name:' + nm]) || null;
  } catch(e){ return null; }
}
function srvAutoPickConvIfPending(){
  try {
    const t = S._srvAutoConvTgt;
    if (!t) return false;
    if (t.name !== S.cur){ S._srvAutoConvTgt = null; return false; }
    const _rsid = (typeof convRowSid === 'function') ? convRowSid : (r => String(r && r[4] || ''));
    const _rtit = (typeof convRowTitle === 'function') ? convRowTitle : (r => String(r && r[1] || ''));
    const rows = ((S.snap && S.snap.convs) || []).filter(r => r && r[0] === 'c' && _rsid(r));
    if (!rows.length) return false;
    /* 先清标记再动作：防 selectConvByRow→renderAll 重入重复发 switch */
    S._srvAutoConvTgt = null;
    const last = srvLastConvRead(t.name);
    let row = null;
    if (last && last.sid) row = rows.find(r => _rsid(r) === String(last.sid)) || null;
    if (!row && last && last.title) row = rows.find(r => _rtit(r) === String(last.title)) || null;
    if (!row) row = rows[0];                 /* 没记录或原会话已不在 → 默认第一个 */
    if (typeof selectConvByRow === 'function'){
      const _sid = _rsid(row);
      return !!selectConvByRow(_rtit(row), _sid, _sid, {autoPick: true, skipPrevFlush: true});
    }
  } catch(e){
    try { diagLog('自动选会话异常|' + String((e && e.message) || e), 'bad'); } catch(e2){}
  }
  return false;
}
function switchSrv(nm){
  if (!S.servers[nm] || nm === S.cur) return;
  try { srvLastConvNote(); } catch(e){}      /* 切走前先记下上一台最后访问会话 */
  if (S.cur && S.onLine) sendJson({t: 'ctl_free'});
  exitFmsg();                  /* 换目标先退出历史全屏 */
  switchAbort();               /* 先停旧切换在途（清 switch_pend/swHold/lbFreeze） */
  setCur(nm);
  S.helloGot = '';
  S.curSid = '';
  /* v2.474（老板铁令·切服绝不留上一台任何内容）：内存视图/小账本/存帧/防闪回全清 */
  S.snap = {}; S.convs_key = null; S.msgs_key = null;
  S.swHold = false; S.swPPainted = false; S.msgs_last = null;
  S.livePend = ''; S.liveGot = false; S.liveFrame = null; S.livePrefetch = false;
  S.histConv = ''; S.histRaw = []; S.histPrevRaw = []; S.histMsgs = [];
  S.histVer = 0; S.histHave = 0; S.histLoadingPrev = false;
  S.histEnd = false; S.histPullFrom = 0;
  S.convs_srv_id = ''; S.convs_shrink_n = 0; S.convs_empty_n = 0; S.convs_stale_hint = 0;
  try { if (typeof LB === 'object' && LB){ LB.lbSum = {}; LB.rows = {}; LB.thinkBySk = {}; } } catch(e){}
  try { if (typeof _poolLoadTag !== 'undefined') _poolLoadTag = '__switched__'; } catch(e){}
  try { if (typeof _frameMem !== 'undefined') for (const k in _frameMem) delete _frameMem[k]; } catch(e){}
  try { if (typeof _frameMemByTitle !== 'undefined') for (const k in _frameMemByTitle) delete _frameMemByTitle[k]; } catch(e){}
  try { if (typeof THINK_CARDS !== 'undefined') for (const k in THINK_CARDS) delete THINK_CARDS[k]; } catch(e){}
  S.sigLight = {}; S.convUids = {}; S.model_busy = false;
  try { clearTimeout(S._modelBusyT); S._modelBusyT = null;
        clearInterval(S._modelBlinkT); S._modelBlinkT = null; } catch(e){}
  S.modelsBySid = {}; S.modelsDomBySid = {}; S._pendModelSid = '';
  S.pinBottom = true; S.busy = false;
  S.points = '—'; el.points.textContent = '积分 —';
  S.alive = new Set(); S.boxes = [];
  el.model.innerHTML = ''; S.model_map = {};
  el.box.innerHTML = '';
  S.box = '(未连接)'; S.port = 0;
  S.anchorSid = ''; S.anchorTitle = ''; S.anchorFull = ''; S.anchor_gone = '';
  el.convs.innerHTML = '';
  try { renderConvs([]); } catch(e){}
  el.msgs.innerHTML = '<div class="empty">（正在连接 ' + esc(nm)
                     + ' …）</div>';
  S._srvAutoConvTgt = {name: nm};           /* 只选目标服「上次访问/第一个」，绝不被旧服/桌面串走 */
  applySrvEntry();
  try {
    const _srvFox = (typeof curSrvFoxId === 'function') ? curSrvFoxId() : '';
    if (_srvFox && typeof srvPackRestore === 'function') srvPackRestore(S.box, S.port);
  } catch(e){}
  try { srvAutoPickConvIfPending(); } catch(e){}
  anchorReport();
  sendJson({t: 'hello'});
  helloWatch();                             /* 快照看门狗 */
  renderTop(); renderSrvList();
  srvOpFlash('sent', '切换操控对象', nm);   // ②（新目标 hello 才收口，不再本地宣告已切换）
}
function applySrvEntry(){
  /* 用名册缓存恢复当前服务端的基础状态（hello 应答再补全） */
  const s = S.servers[S.cur];
  if (!s) return;
  if (s.boxes && s.boxes.length){
    S.boxes = s.boxes;
    el.box.innerHTML = '';
    for (const b of s.boxes){
      const o = document.createElement('option');
      o.value = b; o.textContent = b;
      el.box.appendChild(o);
    }
  }
  if (s.alive){ S.alive = new Set(s.alive); }
  if (s.box && s.port && s.box !== S.box) applySwitch(s.box, s.port);
}
function pruneSrv(){
  const now = Date.now();
  let changed = false;
  for (const nm of Object.keys(S.servers)){
    const s = S.servers[nm];
    if (now - (s.seen || 0) > SRV_TTL){          /* 超 7 天未出现→清名册 */
      delete S.servers[nm]; changed = true; continue;
    }
    if (s.ts && now - s.ts > 75000 && s.conn !== false){
      s.conn = false; changed = true;            /* 无心跳→标离线，名册保留 */
    }
  }
  if (_srv_dirty){ _srv_dirty = false; _srv_save_tm = now; saveSrvs(); }
  if (changed){
    if (!S.cur || !S.servers[S.cur]) pickCur();
    renderSrvList(); renderTop();
  }
}
setInterval(pruneSrv, 5000);

function renderTop(){
  const s = S.servers[S.cur];
  const on = s && s.conn;
  el.srv.innerHTML = '操控:' + esc(S.cur || '—')
    + ' <span class="srvdot">' + (on ? '●' : '○') + '</span>';
  el.srv.style.color = on ? 'var(--green)' : 'var(--gray)';
}
function renderSrvList(){
  el.srvlist.innerHTML = '';
  const names = Object.keys(S.servers).sort();
  if (!names.length){
    const d = document.createElement('div');
    d.className = 'dmi';
    d.textContent = '（暂无服务端，等待上线…）';
    d.style.color = 'var(--gray)';
    el.srvlist.appendChild(d);
    return;
  }
  let remembered = '';
  try { remembered = localStorage.getItem(LS_SRV) || ''; } catch(e){}
  for (const nm of names){
    const s = S.servers[nm];
    const d = document.createElement('div');
    const isCur = nm === S.cur;
    const isRem = !S.cur && nm === remembered;   /* 标出上次选中的那台 */
    d.className = 'dmi' + (isCur ? ' on' : '');
    const del = document.createElement('span');
    del.textContent = '✕';
    del.style.cssText = 'display:inline-block;width:18px;height:18px;line-height:16px;'
      + 'text-align:center;font-size:12px;color:var(--gray);border:1px solid var(--gray);'
      + 'border-radius:4px;margin-right:6px;cursor:pointer;vertical-align:middle;'
      + 'opacity:.75;user-select:none;';
    del.onclick = (ev) => { ev.stopPropagation(); delSrv(nm); };
    d.appendChild(del);
    if (isCur){
      const st = document.createElement('span');
      st.textContent = '⭐';
      st.style.cssText = 'font-size:13px;margin-right:3px;vertical-align:middle;';
      d.appendChild(st);
    }
    const na = (s.alive || []).length,
          nb = (s.boxes || []).length;
    const tx = document.createElement('span');
    tx.textContent = (s.conn ? '● ' : '○ ') + nm
                  + (nb ? '（在线 ' + na + '/' + nb + '）' : '')
                  + (isRem ? '（上次）' : '')
                  + (s.lock && s.lock.mine === false
                     ? ' 🔒' + (s.lock.id || '被占用') : '');
    d.appendChild(tx);
    if (isCur) d.style.color = 'var(--blue)';
    d.onclick = () => { drawerClose(); switchSrv(nm); };
    el.srvlist.appendChild(d);
  }
}
function delSrv(nm){
  if (!S.servers[nm]) return;
  delete S.servers[nm];
  saveSrvs();
  if (S.cur === nm) setCur(null);
  if (!S.cur || !S.servers[S.cur]) pickCur();
  renderSrvList(); renderTop();
}
el.srv.onclick = () => { drawerOpen(); renderSrvList(); };
function refreshSrvs(){
  if (!S.onLine){ flash('未连接中继，稍后再刷', 'var(--orange)'); return; }
  foxSend(JSON.stringify({t: 'who'}));
  setTimeout(() => { if (S.onLine) foxSend(JSON.stringify({t: 'who'})); }, 1500);
  srvOpFlash('sent', '刷新服务端', '等待在线服务端应答');   // ②
}
el.srvrefresh.onclick = () => refreshSrvs();

