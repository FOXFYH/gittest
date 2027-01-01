'use strict';
function drawerOpen(){
  el.drawer.classList.add('on'); el.mask.classList.add('on');
}
function drawerClose(){ el.drawer.classList.remove('on'); el.mask.classList.remove('on'); }

var _cvUnreadMemo = null;      /* {k, titles, ids}：上一份带未读数据的帧 */
var _cvNodeMap = {};          /* key（'c|s:sid' / 'c|t:标题' / 'f|标题'）→ 已建节点 */
var _cvHintEl = null;         /* 顶部缓存提示行（常驻复用，不反复新建） */
var _cvServerKey = null;      /* 当前服务器键（cur|port，换服才清旧节点） */
var _cvFold = {};
function _cvFoldEff(k, srvFlag){
  const f = _cvFold[k];
  if (f && f.want != null) return !!f.want;
  return !srvFlag;               /* 服务端快照 flag=true＝已折叠，false＝已展开 */
}
/* 2026-12-15（老板令·两个同名文件夹组）：TRAE 侧边栏允许两个组同名（两个
   「工作台」），旧键 f|名 会让两组共用同一节点、后一个把前一个顶掉。现键里带
   出现序号（f|名#1、f|名#2），节点/折叠态/子项各归各的。 */
function _cvKeyOf(kind, title, sid, ord){
  return kind === 'f' ? ('f|' + title + '#' + (parseInt(ord, 10) || 1))
    : ('c|' + (sid ? ('s:' + sid) : ('t:' + title)));
}
/* 2026-12-15（老板令·允许两个同名会话）：同名会话的区分后缀。仅当同一快照里
   存在同名但 sid 不同的会话时才返回（否则空串，零影响）；后缀优先用服务端
   下发的终身号（convs 行第 6 位，4 位数字），取不到才退 sid 后 4 位作标记。 */
function dupTag(title, sid){
  try {
    var t = String(title || ''), s = String(sid || '');
    if (!t || !s) return '';
    var rows = (S.snap && Array.isArray(S.snap.convs)) ? S.snap.convs : [];
    var dup = false, u = '';
    for (var i = 0; i < rows.length; i++){
      var r = rows[i];
      if (!r || r[0] !== 'c' || String(r[1] || '') !== t) continue;
      var rs = String(r[4] || '');
      if (!rs) continue;
      if (rs !== s){ dup = true; continue; }
      if (/^\d{4}$/.test(String(r[5] || ''))) u = String(r[5]);
    }
    if (!dup) return '';
    return /^\d{4}$/.test(u) ? u : s.slice(-4);
  } catch(e){ return ''; }
}

/* 会话行节点：结构固定（灯 span + 名称 span），复用后只改内容/类名/dataset，
   不销毁重建 */
function _cvBuildItem(){
  const d = document.createElement('div');
  d.className = 'convo item';
  const dot = document.createElement('span');
  dot.className = 'stdot';
  dot.style.display = 'none';
  d.appendChild(dot);
  const tspan = document.createElement('span');
  tspan.style.cssText = 'flex:1;min-width:0;white-space:normal;overflow:visible;color:#333;';
  const nm = document.createElement('span');
  nm.style.cssText = 'display:block;white-space:normal;overflow-wrap:anywhere;';
  tspan.appendChild(nm);
  d.appendChild(tspan);
  const q = document.createElement('span');
  q.className = 'cvq';
  q.style.display = 'none';
  d.appendChild(q);
  let lpTimer = null, lpFired = false;
  const stopLP = () => { if (lpTimer){ clearTimeout(lpTimer); lpTimer = null; } };
  d.addEventListener('touchstart', () => {
    lpFired = false;
    lpTimer = setTimeout(() => {
      lpFired = true;
      convMenuOpen(d.dataset.title || '', d.dataset.sid || '', d.dataset.skey || '');
    }, 550);
  }, {passive: true});
  d.addEventListener('touchmove', stopLP, {passive: true});
  d.addEventListener('touchend', stopLP);
  d.addEventListener('touchcancel', stopLP);
  d.onclick = () => {
    if (lpFired){ lpFired = false; return; }  // 长按后不放行切换
    _convItemSwitch(d);
  };
  d._cvDot = dot; d._cvNm = nm; d._cvQ = q; d._cvKind = 'c';
  return d;
}
function _cvUidOf(sid, title, cfx){
  let u = '';
  try {
    u = String((cfx && cfx.uid) || '');
    if (!u && S.convUids){
      u = String(S.convUids[String(sid || '')] || S.convUids[String(title || '')] || '');
    }
  } catch(e){ u = ''; }
  return (u && typeof lbUidAny === 'function') ? (lbUidAny(u) || '') : u;
}
function _cvSid4(sid){
  const s = String(sid == null ? '' : sid);
  if (!/^[0-9a-f]{24}$/.test(s)) return '';
  const p = s.slice(0, 4);
  if (!/^\d{4}$/.test(p) || p === '1632') return '';
  return p;
}
function _cvAliasKeys(sKey, sid, title, uid){
  const a = [];
  [uid, _cvSid4(sid), sKey, sid, title].forEach(k => {
    k = String(k == null ? '' : k);
    if (k && a.indexOf(k) < 0) a.push(k);
  });
  return a;
}
/* 该会话的全部备注文本（去重）：别名逐个命中 + 旧完整 sid 键按前 4 位归并 */
function _cvNoteTexts(al, uid, sid4){
  const D = (S.备注 && typeof S.备注 === 'object') ? S.备注 : {};
  const out = [], seen = {};
  const push = v => {
    const t = (typeof v === 'string') ? v.trim() : '';
    if (t && !seen[t]){ seen[t] = 1; out.push(t); }
  };
  al.forEach(k => { if (k) push(D[k]); });
  const codes = [];
  if (uid) codes.push(String(uid));
  if (sid4 && codes.indexOf(sid4) < 0) codes.push(sid4);
  if (codes.length){
    Object.keys(D).forEach(k => {
      const ks = String(k || '');
      if (!/^[0-9a-f]{24}$/.test(ks)) return;
      if (codes.indexOf(ks.slice(0, 4)) >= 0) push(D[ks]);
    });
  }
  return out;
}
/* 定时条数：S.定时（服务端任务列表，唯一执行真源）按别名合并、按任务 id 去重；
   本机一条 live 都没命中时，才回退用服务端四字段 schedule（同一任务的派生摘要），
   绝不把同一任务算两次。列表只显示 ⏰/⏰×N，不显示任何时间。 */
function _cvSchedCount(al, cfx){
  const seen = {}, ids = [];
  let n = 0;
  if (typeof 定时取 === 'function'){
    al.forEach(k => {
      if (!k) return;
      let rows = [];
      try { rows = 定时取(k) || []; } catch(e){ rows = []; }
      rows.forEach(t => {
        if (!t) return;
        const id = String(t.id || '') || (String(t['锚'] || '') + '|' + String(t.sid || ''));
        if (seen[id]) return;
        seen[id] = 1; ids.push(id); n++;
      });
    });
  }
  if (!n && cfx && cfx.schedule && cfx.schedule.has){
    n = Math.max(0, parseInt(cfx.schedule.count || 0, 10) || 0);
  }
  return n;
}
function _cvNoteSched(sKey, sid, title, uid, cfx){
  const sid4 = _cvSid4(sid);
  const al = _cvAliasKeys(sKey, sid, title, uid);
  const notes = _cvNoteTexts(al, uid, sid4);
  const n = _cvSchedCount(al, cfx);
  return (notes.length ? '（' + notes[0] + '）' : '')
    + (n ? (' ⏰' + (n > 1 ? '×' + n : '')) : '');
}
/* 文件夹组头节点：结构固定（名称 span + ➕ span） */
function _cvBuildFolder(){
  const d = document.createElement('div');
  d.className = 'convo folder';
  const nm = document.createElement('span');
  nm.className = 'fname';
  d.appendChild(nm);
  const p = document.createElement('span');
  p.className = 'fplus';
  p.textContent = '➕';
  p.title = '在此文件夹内新建对话（隶属文件夹工作区）';
  p.onclick = e => {
    e.stopPropagation();
    const title = d.dataset.title || '';
    const ford = parseInt(d.dataset.ford || '1', 10) || 1;
    if (srvNeedOnline('新建对话')) return;
    if (S.task_open) return;
    drawerClose();
    taskDlgOpen(title, ford);
    flash('在「' + title + '」内新建对话', 'var(--blue)');
  };
  d.appendChild(p);
  d.onclick = () => {              /* 折叠/展开也要有反馈 */
    const title = d.dataset.title || '';
    const fk = d.dataset.fkey || ('f|' + title + '#1');
    const ford = parseInt(d.dataset.ford || '1', 10) || 1;
    const srv = d.dataset.srv === '1' ? 1 : 0;
    if (srvNeedOnline('折叠/展开')) return;
    const f = _cvFold[fk] || (_cvFold[fk] = {});
    f.want = _cvFoldEff(fk, srv) ? 0 : 1;
    f.at = Date.now();
    S.convs_key = null;
    renderConvs(S.snap.convs || [], S.snap.conv_unread, S.snap.conv_unread_ids);
    /* 第 2 个及以后的同名组带上序号（服务端按「名<TAB>序号」定位） */
    if (!srvOpSend('toggle_folder', title + (ford > 1 ? ('\t' + ford) : ''),
                   '折叠/展开', '「' + title + '」')){
      /* 命令没发出去（WS 未打开等）→ 撤掉本机意图，界面与实际保持一致 */
      f.want = null;
      S.convs_key = null;
      renderConvs(S.snap.convs || [], S.snap.conv_unread, S.snap.conv_unread_ids);
    }
  };
  d._cvNm = nm; d._cvKind = 'f';
  return d;
}
/* 点会话＝切换（原 renderConvs 内 onclick 全文搬出，改成读 dataset，
   节点复用时永远拿最新的 title/sid/skey/idx）。 */
function _convItemSwitch(d){
  const title = d.dataset.title || '', sid = d.dataset.sid || '';
  const sKey = d.dataset.skey || '';
  selectConvByRow(title, sid, sKey, {userClick: true});
}
function selectConvByRow(title, sid, sKey, opt){
  opt = opt || {};
  title = String(title || ''); sid = String(sid || ''); sKey = String(sKey || '');
  if (!sid) return false;
  try { window.__convSwitchAt = Date.now(); } catch(e){}   /* 换会话时刻（草稿清框只认它） */
  exitFmsg();
  const _prevAnchor = {sid: S.anchorSid, title: S.anchorTitle,
                       full: S.anchorFull};
  if (!opt.skipPrevFlush && typeof snapIdbTick === 'function'){ try { snapIdbTick(true); } catch(e){} }
  S.anchorSid = sKey || 稳定键(sid, title) || ''; S.anchorTitle = title || '';
  S.anchorFull = sid || '';
  try {
    if (S.snap && typeof anchorModelName === 'function'){
      S.snap.model = anchorModelName(S.snap);
      if (typeof refreshAnchorModel === 'function') refreshAnchorModel();
    }
  } catch(e){}
  S.anchor_gone = '';          /* 换锚点即清「已消失」提醒态 */
  anchorReport();              /* T16——用户换锚点即上报 */
  try { srvLastConvNote(); } catch(e){}   /* v2.474：只记明确选中/切服的会话，不记桌面被动吸附 */
  S.convs_key = null;
  renderConvs(S.snap.convs || [], S.snap.conv_unread,
              S.snap.conv_unread_ids);
  if (typeof setBanner === 'function') setBanner('切换会话到 ' + (title || ''));
  pendSwitchSet(title, S.anchorFull, S.anchorFull,
                {prevAnchor: _prevAnchor, lockTarget: true, deferRender: true});
  S.livePrefetch = false;
  snapIdbShow(sKey, title);
  S.pinBottom = true;
  foxStop();                   /* 切到别的对话即停声（免打扰） */
  /* 2026-12-09（老板令）：先报「我手里已经有什么」（vcheck），再发切换/取正文，
     服务器才知道哪些不用重发。 */
  try { if (window.ledgerVcheckSend) ledgerVcheckSend('switch', S.anchorFull); } catch(e){}
  if (S.anchorFull) sendCmd('switch', S.anchorFull);
  /* 2026-12-08（老板令：有新东西第一时间显示，核对只是展示、不许挡内容）：
     点会话同时按需索要该会话正文；服务端 snap_pane 一到即上屏，
     不等 switch_ok / vcheck 补发走完。 */
  try { if (S.anchorFull && S.onLine) sendJson({t: 'pane_req', sid: S.anchorFull}); } catch(e){}
  try {
    if (S.onLine){ if (typeof setBanner === 'function') setBanner('等待服务器回应'); }
    else {
      if (typeof setBanner === 'function') setBanner('WS 重试中');
      if (!opt.autoPick && typeof connect === 'function') connect();
    }
  } catch(e){}
  if (!opt.keepDrawer) drawerClose();
  return true;
}
/* ============ 2.500：文件夹随内部最新回复整体置顶（老板令） ============
   老板令原文「我们的对话列表，文件夹内的对话有新的回复，就带着整个文件夹上去」。
   仅网页端分组视图的【显示层重排】：服务端零改动、不动 TRAE 官方界面。
   排序规则：每个文件夹组按「组内对话的最新消息时间」倒序稳定排序，最新的组排
   最前；顶层（不属于任何文件夹）对话保持原相对顺序与原位置；组内对话顺序不变。
   时间数据源结论：快照 convs 行（[kind,名,折叠flag,灯,sid,终身号?]）与 convs_full
   （只有 status.light/unread/schedule）都没有服务端最后消息时间字段，所以用本机
   证据（与 2.489 合并排序同一口径，mid 前 8 位十六进制＝Unix 秒，midSec() 唯一口径）：
     ① 小账本桶 LB.rows（键＝lbRowsKey(终身号)／lbRowsKey(名称)，桶＝消息行数组，
        行 m[6]＝mid——与账本核对.js 读写同一构造）；
     ② 内存存帧 _frameMem（键＝frame|tag|稳定键，frame.msgs 同构）与 _frameMemByTitle；
     ③ 思维灯 busy（S.sigLight 或 convs_full.status.light === 'run'）＝正在输出，
        视作此刻，顶到最上。
   从未打开过的会话三处都无证据→不猜：组时间记 0，不参与顶上去，稳定排序保持
   原相对顺序（垫底）。开关 trae_webm_foldrank：'0'=关（官方原序），缺省=开。 —— */
function foldRankOn(){
  try { return localStorage.getItem('trae_webm_foldrank') !== '0'; } catch(e){ return true; }
}
/* 桶/帧引用级 memo：同一数组对象引用没变就沿用上次秒数，高频重绘不反复翻桶 */
const _cvSecMemo = {};
function _cvArrSec(tag, arr){
  const m = _cvSecMemo[tag] || (_cvSecMemo[tag] = {});
  if (m.ref === arr && m.sec != null) return m.sec;
  let s = 0;
  if (Array.isArray(arr)){
    for (let i = 0; i < arr.length; i++){
      const v = midSec(msgMid(arr[i]));
      if (isFinite(v) && v > s) s = v;
    }
  }
  m.ref = arr; m.sec = s;
  return s;
}
/* 单会话最后消息时间（Unix 秒；0＝本机无证据，不猜） */
function _cvLastSec(sKey, sid, title, uid, busy){
  if (busy) return Math.floor(Date.now() / 1000);
  let best = 0, v = 0;
  try {
    if (typeof _lbRowsKey === 'function' && typeof LB === 'object' && LB && LB.rows){
      if (uid){ v = _cvArrSec('lb|' + _lbRowsKey(String(uid), ''), LB.rows[_lbRowsKey(String(uid), '')]); if (v > best) best = v; }
      if (title){ v = _cvArrSec('lb|' + _lbRowsKey('', String(title)), LB.rows[_lbRowsKey('', String(title))]); if (v > best) best = v; }
    }
  } catch(e){}
  try {
    if (typeof _frameMemKey === 'function' && typeof _frameMem === 'object'){
      const ks = [sKey, sid, uid];
      for (let i = 0; i < ks.length; i++){
        const k = String(ks[i] || '');
        if (!k) continue;
        const fr = _frameMem[_frameMemKey(k)];
        if (fr){ v = _cvArrSec('fr|' + k, fr.msgs); if (v > best) best = v; }
      }
    }
    if (typeof _frameTitleKey === 'function' && typeof _frameMemByTitle === 'object' && title){
      const fr = _frameMemByTitle[_frameTitleKey(String(title))];
      if (fr){ v = _cvArrSec('frt|' + title, fr.msgs); if (v > best) best = v; }
    }
  } catch(e){}
  return best;
}
/* 分组视图行序重排（骨架槽位法）：把 rows 切成块——顶层 c 行块 / 文件夹组块
   （f 行＋其后连续 c 行，折叠组的子行也随块走）；顶层块原位不动，组块之间按
   组最新时间倒序稳定重排后填回组槽位。返回新数组，不改入参、不动行内容。
   服务端折叠帧不下发子行时，组时间沿用 _cvFold[fk].kids 上次展开缓存（解包 {r,i}），
   仅用于算时间，显示序列仍只用本帧行。
   注：同名文件夹组按显示位重新编号（主循环 _fRun 现行口径），同名组换位时折叠
   意图键会短暂串组——「同名组＋都开过折叠＋换位」三者叠加才发生，点一下即自愈
   （服务端 flag 是权威），罕见可接受。 */
function _cvFoldRankRows(rows){
  const slots = [], groups = [];
  const fCnt = {};
  let cur = null;
  for (let i = 0; i < rows.length; i++){
    const r = rows[i] || [];
    if (r[0] === 'f'){
      const ft = String(r[1] || '');
      fCnt[ft] = (fCnt[ft] || 0) + 1;
      cur = {f: r, kids: [], fk: 'f|' + ft + '#' + fCnt[ft]};
      groups.push(cur);
      slots.push({k: 'g', g: cur});
      continue;
    }
    if (cur) cur.kids.push(r);
    else slots.push({k: 'r', r: r});
  }
  if (groups.length < 2) return rows;      /* 没有或只有一个组＝无序可排 */
  const cfRows = (S.snap && Array.isArray(S.snap.convs_full)) ? S.snap.convs_full : null;
  const sigMap = (S.sigLight && typeof S.sigLight === 'object') ? S.sigLight : null;
  groups.forEach(g => {
    let mt = 0;
    const calc = r => {
      if (!r || !r.length) return;
      const sid = String(r[4] || ''), title = String(r[1] || ''), st = String(r[3] || '');
      let busy = false;
      try {
        let light = (sigMap && sid && sigMap[sid] != null) ? String(sigMap[sid] || '') : '';
        if (!light){
          const cf = cfRows ? cfRows.find(o => o && ((sid && o.sid === sid)
            || (String(o.stable || '') === 稳定键(sid, title)))) : null;
          light = (cf && cf.status) ? String(cf.status.light || '') : '';
        }
        if (!light) light = st;
        busy = (light === 'run');
      } catch(e){ busy = false; }
      const uid = (/^\d{4}$/.test(String(r[5] || ''))) ? String(r[5]) : '';
      let t = _cvLastSec(稳定键(sid, title), sid, title, uid, busy);
      /* 快照行第 7 位若带服务端时间证据（mid 等），取两者更大者——服务端时间
         比本机缓存权威，本机从没打开过的会话也能凭它参与排序 */
      try { const mv = midSec(String(r[6] || '')); if (isFinite(mv) && mv > t) t = mv; } catch(e){}
      if (t > mt) mt = t;
    };
    g.kids.forEach(calc);
    const kb = ((_cvFold[g.fk] || {}).kids) || [];
    kb.forEach(k => { if (k && k.r) calc(k.r); });
    g.t = mt;
  });
  const ranked = groups.slice().sort((a, b) => (b.t || 0) - (a.t || 0));  /* 稳定：同键保持原序 */
  const out = [];
  let gi = 0;
  slots.forEach(sl => {
    if (sl.k === 'r'){ out.push(sl.r); return; }
    const g = ranked[gi++];
    out.push(g.f);
    g.kids.forEach(r => out.push(r));
  });
  return out;
}
function renderConvs(rows, conv_unread, conv_unread_ids){
  /* 2.491：每次重绘会话列表都同步一次官方视图钮态（主按钮文案＋收展钮显隐）。
     放在最前：即便下面因参数提前返回，按钮文案也已经对齐官方真实视图。 */
  try { if (typeof window.syncViewBtns === 'function') window.syncViewBtns(); } catch(e){}
  /* 2.500：文件夹置顶重排（trae_webm_foldrank，默认开；'0'=关）。只在分组视图生效
     （合并视图官方自己排序，无组可排）。重排后的行序直接覆盖入参 rows，后续
     key/绘制全走新序——组换位时 key（含行序）自动变化触发重绘；组内时间变化
     但行序不变时显示本就不变，不白刷。任何异常都回退官方原序。 */
  try {
    if (foldRankOn() && rows && rows.length > 2
        && (typeof curViewReal !== 'function' || curViewReal() !== 'list')){
      const _rv = _cvFoldRankRows(rows);
      if (_rv && _rv !== rows) rows = _rv;
    }
  } catch(e){}

  const _cf0 = (S.snap && Array.isArray(S.snap.convs_full)) ? S.snap.convs_full : null;
  const _hasUnread = Array.isArray(conv_unread) || Array.isArray(conv_unread_ids);
  /* 2026-12-18（老板铁律）：服务器维度只认实例号，不再拼服务器名/端口。 */
  const _mk = (typeof srvInstNow === 'function') ? srvInstNow() : '';
  if (!_cf0 && !_hasUnread && _cvUnreadMemo && _cvUnreadMemo.k === _mk){
    conv_unread = _cvUnreadMemo.titles;
    conv_unread_ids = _cvUnreadMemo.ids || undefined;
  } else if (_cf0 || _hasUnread){
    _cvUnreadMemo = {k: _mk,
                     titles: Array.isArray(conv_unread) ? conv_unread.slice() : [],
                     ids: Array.isArray(conv_unread_ids) ? conv_unread_ids.slice() : null};
  }
  const ur = new Set(Array.isArray(conv_unread) ? conv_unread : []);
  const useId = Array.isArray(conv_unread_ids);
  const uri = new Set(useId ? conv_unread_ids : []);
  const cfRows = (S.snap && Array.isArray(S.snap.convs_full))
    ? S.snap.convs_full : null;
  const cfKey = cfRows ? cfRows.map(o => (o && o.sid || '') + ':'
      + (o && o.status && o.status.light || '') + ':'
      + (o && o.status && o.status.unread ? '1' : '')).sort().join('|') : '';
  /* 2026-12-28（老板令·每个会话实时排队条）：按 sid 统计快照里的排队条数，
     既用于本行角标，也拼进重绘指纹（数量变了才重绘）。取不到安静地全为 0。 */
  const _qmap = {};
  try {
    const _q0 = (S.snap && S.snap.mem && Array.isArray(S.snap.mem['排']))
      ? S.snap.mem['排'] : [];
    _q0.forEach(o => {
      const _s = (o && o.sid) ? String(o.sid) : '';
      if (_s) _qmap[_s] = (_qmap[_s] || 0) + 1;
    });
  } catch(e){}
  const _qFp = Object.keys(_qmap).sort().map(s => s + ':' + _qmap[s]).join('|');

  const key = rows.map(r => r.join('|')).join('#')
    + '#ur:' + Array.from(ur).sort().join('|')
    + '#uri:' + Array.from(uri).sort().join('|')
    + '#cf:' + cfKey
    + '#note:' + (window.备注指纹 ? 备注指纹() : '')
    + '#sched:' + (window.定时指纹 ? 定时指纹() : '')
    + '#q:' + _qFp
    + '#a:' + (S.anchorSid || '')
    + '#stale:' + (S.convs_stale_hint ? 1 : 0);
  if (key === S.convs_key) return;
  S.convs_key = key;
  renameScanRows(rows);
  /* 换服务器才清旧节点（同一服务器重连/切会话一律不动旧列表，绝不白屏）；
     2026-12-18：服务器键只认实例号。 */
  const _sk = (typeof srvInstNow === 'function') ? srvInstNow() : '';
  if (_cvServerKey !== _sk){
    _cvServerKey = _sk;
    _cvFold = {};                  /* 换服务器＝另一套文件夹/意图，整份清空 */
    Object.keys(_cvNodeMap).forEach(k => {
      const n = _cvNodeMap[k];
      if (n && n.parentNode) n.parentNode.removeChild(n);
      delete _cvNodeMap[k];
    });
    if (_cvHintEl && _cvHintEl.parentNode) _cvHintEl.parentNode.removeChild(_cvHintEl);
    _cvHintEl = null;
  }
  /* 顶部「本地缓存」提示：仅连续多拍读不到列表时出现（列表照旧显示可点） */
  if (S.convs_stale_hint && rows.length){
    if (!_cvHintEl){
      _cvHintEl = document.createElement('div');
      _cvHintEl.className = 'convo cv-hint';
      _cvHintEl.style.cssText = 'color:var(--gray,#8a98a6);font-size:12px;text-align:center;padding:8px 10px;';
      _cvHintEl.textContent = '服务器暂时读不到会话列表，以下为本地缓存';
    }
    if (el.convs.firstChild !== _cvHintEl) el.convs.insertBefore(_cvHintEl, el.convs.firstChild);
  } else if (_cvHintEl && _cvHintEl.parentNode){
    _cvHintEl.parentNode.removeChild(_cvHintEl);
  }
  let inFolder = false, _curOpen = true;
  const _order = [], _used = {};
  const _seq = [];
  /* 2026-12-15：同名文件夹组按出现顺序编号；_fTot＝该名共几个（>1 才在行名
     后显示 ·序号，让两个「工作台」一眼分得清）。 */
  const _fTot = {}, _fOrdAt = {}, _fRun = {};
  for (let _x = 0; _x < rows.length; _x++){
    const _r0 = rows[_x] || [];
    if (_r0[0] === 'f'){ const _t0 = _r0[1] || ''; _fTot[_t0] = (_fTot[_t0] || 0) + 1; }
  }
  for (let _i = 0; _i < rows.length; _i++){
    const r = rows[_i] || [];
    _seq.push({r: r, i: _i});
    if (r[0] !== 'f') continue;
    const _ft = r[1] || '';
    _fRun[_ft] = (_fRun[_ft] || 0) + 1;
    _fOrdAt[_i] = _fRun[_ft];
    const _fk = 'f|' + _ft + '#' + _fRun[_ft];
    const _fd = _cvFold[_fk] || (_cvFold[_fk] = {});
    _fd.srv = r[2] ? 1 : 0;
    if (!r[2]){
      const kids = [];
      for (let j = _i + 1; j < rows.length; j++){
        const q = rows[j] || [];
        if (q[0] !== 'c') break;
        kids.push({r: q, i: j});
      }
      _fd.kids = kids;
      if (_fd.want === 1) _fd.want = null;   /* 服务端已展开＝意图达成 */
    } else if (_fd.want === 1 && _fd.kids && _fd.kids.length){
      _fd.kids.forEach(k => _seq.push(k));
    }
  }
  for (let _n = 0; _n < _seq.length; _n++){
    const _ent = _seq[_n], r = _ent.r || [], _i = _ent.i;
    const kind = r[0], title = r[1] || '', flag = r[2], st = r[3] || '';
    const sid = r[4] || '';
    const ck = _cvKeyOf(kind, title, sid, _fOrdAt[_i]);
    let d = _cvNodeMap[ck];
    if (kind === 'f'){
      if (!d || d._cvKind !== 'f'){ d = _cvBuildFolder(); _cvNodeMap[ck] = d; }
      const _fo = _fOrdAt[_i] || 1;
      _curOpen = _cvFoldEff(ck, flag);
      d.dataset.title = title;
      d.dataset.fkey = ck;
      d.dataset.ford = String(_fo);
      d.dataset.srv = flag ? '1' : '0';
      d.dataset.open = _curOpen ? '1' : '0';
      d._cvNm.textContent = (_curOpen ? '▾ ' : '▸ ') + title
        + ((_fTot[title] || 0) > 1 ? ' ·' + _fo : '');
      inFolder = true;
    } else {
      if (inFolder && !_curOpen){
        _used[ck] = true;
        if (d && d.parentNode) d.parentNode.removeChild(d);
        continue;
      }
      if (!d || d._cvKind !== 'c'){ d = _cvBuildItem(); _cvNodeMap[ck] = d; }
      const sKey = 稳定键(sid, title);
      const isAct = S.anchorFull ? (!!sid && sid === S.anchorFull)
        : (S.anchorSid ? (sKey === S.anchorSid) : !!flag);
      /* P15：四字段优先（状态灯/定时/真 SID） */
      const cfx = cfRows ? cfRows.find(o => o && (
        (sid && o.sid === sid) || (sKey && o.stable === sKey))) : null;
      /* 老板 2026-12-09：行灯与「输出中」共用同一套解析——优先 sig（S.sigLight），
         未到该 sid 时回退 convs_full/行；并统一 run→busy。这样不会再出现
         「输出中亮着、左灯灭」，也不需刷新（刷新前 sig 未到也能按 run 亮）。 */
      let light = '';
      if (S.sigLight && sid && S.sigLight[sid] != null) light = String(S.sigLight[sid] || '');
      else light = (cfx && cfx.status ? (cfx.status.light || '') : (st || ''));
      if (!light) light = String(st || '');
      if (light === 'run') light = 'busy';
      const uread = cfx ? !!(cfx.status && cfx.status.unread)
        : (useId && sid ? uri.has(sid) : ur.has(title));
      const dotCls = (light === 'busy' ? 'stdot-run'
        : light === 'fail' ? 'stdot-fail'
        : light === 'stop' ? 'stdot-stop'
        : light === 'unread' ? 'stdot-uread'
        : (uread ? 'stdot-uread' : ''));
      d.className = 'convo item' + (isAct ? ' act' : '');
      d.style.paddingLeft = inFolder ? '28px' : '14px';
      d.dataset.title = title; d.dataset.sid = sid; d.dataset.skey = sKey;
      d.dataset.idx = String(_i);
      if (dotCls){ d._cvDot.className = 'stdot ' + dotCls; d._cvDot.style.display = ''; }
      else { d._cvDot.className = 'stdot'; d._cvDot.style.display = 'none'; }
      const uid = _cvUidOf(sid, title, cfx);
      if (uid) d.dataset.uid = uid; else delete d.dataset.uid;
      const _dg = dupTag(title, sid);
      d._cvNm.textContent = title + (_dg ? ' ·' + _dg : '')
        + _cvNoteSched(sKey, sid, title, uid, cfx);
      const _qn = _qmap[sid] || 0;
      if (_qn > 0){
        d._cvQ.textContent = '⏳' + _qn;
        d._cvQ.style.display = '';
      } else {
        d._cvQ.textContent = '';
        d._cvQ.style.display = 'none';
      }
    }
    _used[ck] = true;
    _order.push(d);
  }
  /* 按本次顺序就地重排（appendChild 只移动节点，不销毁重建） */
  for (const d of _order) el.convs.appendChild(d);
  /* 真实删除才摘节点；空帧一律不动（数据层已拦，双保险：永远不清空） */
  if (rows.length){
    Object.keys(_cvNodeMap).forEach(k => {
      if (!_used[k]){
        const n = _cvNodeMap[k];
        if (n && n.parentNode) n.parentNode.removeChild(n);
        delete _cvNodeMap[k];
      }
    });
  }
}
function convMenuOpen(title, sid, sKey){
  sid = sid || '';
  sKey = sKey || 稳定键(sid, title);   /* 备注/定时用稳定性键（终身号）；pin/del/rename 仍用完整 sid */
  const old = $('convmenu');
  if (old) old.remove();
  const ov = document.createElement('div');
  ov.id = 'convmenu';
  /* 菜单文案与顺序取自「消息模板.json·会话菜单」——与电脑版右键同一真源。
     备注 / 定时两项由 备注菜单项()、自我激活菜单项() 动态追加，避免重复。 */
  let _base = '';
  try {
    const _items = (window.MSGTPL && MSGTPL['会话菜单']) || [];
    _items.forEach(it => {
      if (!it || !it.k) return;   /* 菜单项全由电脑版真源/模板决定，网页不再挑挑拣拣 */
      const _red = (it.k === 'del') ? ' style="color:var(--red)"' : '';
      _base += '<button data-act="' + it.k + '"' + _red + '>' + esc(it.label) + '</button>';
    });
  } catch(e){ _base = ''; }
  if (!_base){
    _base = '<button data-act="pin">📌 置顶 / 取消置顶</button>'
          + '<button data-act="ren">✎ 重命名</button>'
          + '<button data-act="del" style="color:var(--red)">🗑 删除此会话</button>';
  }
  ov.innerHTML = '<div class="cmsheet">'
    + '<div class="cmtitle">' + esc(title) + '</div>'
    + _base
    + '<button class="cmcancel" data-act="cancel">取消</button>'
    + '</div>';
  ov.onclick = e => { if (e.target === ov) ov.remove(); };
  ov.querySelectorAll('button').forEach(b => {
    b.onclick = e => {
      e.stopPropagation();
      const act = b.dataset.act;
      if (act === 'cancel'){ ov.remove(); return; }
      if (act === 'note'){ ov.remove(); try { 备注DlgOpen(sid || sKey, title); } catch(e){} return; }
      if (act === 'sched' || act === 'sched_ls'){
        /* 0.153：查看/新建同一面板——面板本身既有列表（sched_ls）也能新建。 */
        ov.remove(); try { 自激活_面板(sid || sKey, title); } catch(e){} return;
      }
      if (act === 'pin'){
        ov.remove();
        srvOpSend('conv_pin', sid ? [sid, title] : title, '置顶/取消置顶');
        return;
      }
      if (act === 'del'){
        ov.remove();
        delConfirmOpen(title, sid);
        return;
      }
      /* 0.153（老板 10:47 实测踩中）：旧码把「任何未识别菜单项」都兜底成重命名，
         于是新加的「查看定时任务」一点就变重命名。现改为只有明确 rename 才进，
         未知项一律只关菜单、不动作，杜绝再误伤。 */
      if (act === 'rename' || act === 'ren'){
        ov.remove();
        renameDlgOpen(title, sid);
        return;
      }
      ov.remove();
    };
  });
  document.body.appendChild(ov);
  let _cfm = null;
  try {
    _cfm = (S.snap && Array.isArray(S.snap.convs_full))
      ? (S.snap.convs_full.find(o => o && ((sid && o.sid === sid)
          || (sKey && o.stable === sKey))) || null) : null;
  } catch(e){ _cfm = null; }
  const _wKey = _cvUidOf(sid, title, _cfm) || _cvSid4(sid) || sKey;
  if (window.备注菜单项) 备注菜单项(_wKey, title, ov);
  if (window.自我激活菜单项) 自我激活菜单项(_wKey, title, ov);
  try {
    const _sheet = ov.querySelector('.cmsheet');
    const _q = a => _sheet ? _sheet.querySelector('button[data-act="' + a + '"]') : null;
    const _note = _q('note'), _ren = _q('ren'), _sched = _q('sched');
    if (_sheet && _note && _ren && _sched){
      const _tt = _sheet.querySelector('.cmtitle');
      _sheet.insertBefore(_note, _tt ? _tt.nextSibling : _sheet.firstChild);
      _sheet.insertBefore(_ren, _note.nextSibling);
      _sheet.insertBefore(_sched, _ren.nextSibling);
    }
  } catch(e){}
}

/* ============ 重命名就地弹层 + 四态反馈 ============
   断点＝原用浏览器原生 prompt()：移动端内置浏览器/部分 WebView 会
   【静默屏蔽】prompt（不弹框、直接返回 null），于是 `if (!nn) return` 悄悄
   退出——无弹窗、无提示。改为本端自绘弹层，任何时候都可见可交互；提交后
   四态：① 未连 WS→「正在连接 WS…」（srvOpSend 内置 srvNeedOnline，命令不发出）；
   ② 已发出→「等待服务器回应…」（srvOpSend，绑 S.onLine 真实信号）；
   ③ 服务器已受理/开始执行（rcpt accepted/running → srvOpAck）；
   ④ 会话名真被改成新名（快照对账）、或 rcpt done（成功）/ fail/ cmderr/超时→如实收口。*/
let 重命名在途 = null;
function renameDlgOpen(title, sid){
  const old = $('renmask');
  if (old) old.remove();
  const ov = document.createElement('div');
  ov.id = 'renmask';
  ov.style.cssText = 'position:fixed;inset:0;z-index:9999;'
    + 'background:rgba(0,0,0,.45);display:flex;align-items:center;'
    + 'justify-content:center;';
  ov.innerHTML = '<div id="renbox" style="background:#fff;border-radius:12px;'
    + 'padding:16px;width:86%;max-width:420px;box-shadow:0 8px 30px rgba(0,0,0,.3);">'
    + '<div style="font-weight:bold;font-size:15px;margin-bottom:10px;">'
    + '✎ 重命名会话</div>'
    + '<input id="renin" autocomplete="off" autocapitalize="off" value="'
      + esc(title) + '" style="width:100%;box-sizing:border-box;padding:10px;'
      + 'font-size:15px;border:1px solid var(--bd,#ccc);border-radius:8px;">'
    + '<div id="renerr" style="color:var(--red,#c00);font-size:12px;'
      + 'min-height:16px;margin-top:4px;"></div>'
    + '<div style="display:flex;gap:8px;margin-top:6px;">'
    + '<button id="rencancel" style="flex:1;padding:10px;border:1px solid '
      + 'var(--bd,#ccc);border-radius:8px;background:#f6f6f6;">取消</button>'
    + '<button id="renok" style="flex:1;padding:10px;border:0;border-radius:8px;'
      + 'background:var(--blue,#1565c0);color:#fff;font-weight:bold;">确定</button>'
    + '</div></div>';
  document.body.appendChild(ov);
  /* 开层即反馈——「点了没反馈」到此为止（此前 prompt 被屏蔽时连这句都没有）。 */
  flash('重命名「' + title + '」：输入新名称后点「确定」', 'var(--blue)');
  const inp = $('renin'), err = $('renerr');
  setTimeout(() => { try { inp.focus(); inp.select(); } catch(e){} }, 60);
  const close = () => ov.remove();
  $('rencancel').onclick = close;
  ov.onclick = e => { if (e.target === ov) close(); };
  const go = () => {
    const nn = (inp.value || '').trim();
    if (!nn){ err.textContent = '名称不能为空'; return; }
    if (nn === title){ close(); flash('名称未变，未发送', 'var(--blue)'); return; }
    if (srvNeedOnline('重命名')) return;            /* ①：未连 WS，命令不发出 */
    if (!srvOpSend('conv_rename', sid ? [sid, title, nn] : [title, nn],
                   '重命名', '「' + nn + '」')) return;   /* ②：已发出 */
    clearTimeout(重命名在途 && 重命名在途.timer);
    重命名在途 = {sid: sid || '', to: nn, timer: null};
    重命名在途.timer = setTimeout(() => {
      if (重命名在途 && 重命名在途.to === nn){
        重命名在途 = null;
        srvOpFlash('fail', '重命名', '超时未见结果，请刷新确认', 6000);
      }
    }, 30000);                                       /* 失败/超时如实（无信号不宣告成功） */
    close();
  };
  $('renok').onclick = go;
  inp.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) go(); };
}
function renameScanRows(rows){
  if (!重命名在途) return;
  const hit = (rows || []).some(r => r && r[0] === 'c'
    && (r[1] || '') === 重命名在途.to
    && (!重命名在途.sid || (r[4] || '') === 重命名在途.sid));
  if (hit){
    const nn = 重命名在途.to;
    clearTimeout(重命名在途.timer);
    重命名在途 = null;
    srvOpFlash('ok', '重命名', '已改为「' + nn + '」');
  }
}
function renameFail(reason){
  if (!重命名在途) return;
  clearTimeout(重命名在途.timer);
  重命名在途 = null;
  srvOpFlash('fail', '重命名', String(reason || '').slice(0, 40));
}

/* ============ 删除会话就地确认层 + 四态反馈 ============
   断点＝原用浏览器原生 confirm()：移动端内置浏览器 / 部分 WebView 会
   【静默屏蔽】confirm（不弹框、直接返回 false），于是 `if(!confirm(...)) return`
   悄悄退出——既无确认框、也从不发 conv_del。改为本端自绘确认层（同重命名
   就地弹层），任何时候都可见可交互；点「删除」后走四态：① 未连 WS→「正在连接
   WS…」② 已发出→「等待服务器回应…」③ rcpt accepted/running「服务器已受理/开始
   执行…」④ rcpt done→「成功」/ fail→「失败（原因）」或超时「待确认」。*/
function delConfirmOpen(title, sid){
  const old = $('delmask');
  if (old) old.remove();
  const ov = document.createElement('div');
  ov.id = 'delmask';
  ov.style.cssText = 'position:fixed;inset:0;z-index:9999;'
    + 'background:rgba(0,0,0,.45);display:flex;align-items:center;'
    + 'justify-content:center;';
  ov.innerHTML = '<div id="delbox" style="background:#fff;border-radius:12px;'
    + 'padding:16px;width:86%;max-width:420px;box-shadow:0 8px 30px rgba(0,0,0,.3);">'
    + '<div style="font-weight:bold;font-size:15px;margin-bottom:10px;">'
    + '🗑 删除会话</div>'
    + '<div style="font-size:14px;line-height:1.5;margin-bottom:12px;">'
    + '确认删除会话「' + esc(title) + '」？<br>删除后不可恢复。</div>'
    + '<div style="display:flex;gap:8px;">'
    + '<button id="delcancel" style="flex:1;padding:10px;border:1px solid '
      + 'var(--bd,#ccc);border-radius:8px;background:#f6f6f6;">取消</button>'
    + '<button id="delok" style="flex:1;padding:10px;border:0;border-radius:8px;'
      + 'background:var(--red,#c62828);color:#fff;font-weight:bold;">删除</button>'
    + '</div></div>';
  document.body.appendChild(ov);
  /* 开层即反馈——「点了没反馈」到此为止（此前 confirm 被屏蔽时连这句都没有）。 */
  flash('删除会话「' + title + '」：点「删除」确认', 'var(--red)');
  const close = () => ov.remove();
  ov.onclick = e => { if (e.target === ov) close(); };
  $('delcancel').onclick = close;
  $('delok').onclick = () => {
    close();
    srvOpSend('conv_del', sid ? [sid, title] : title, '删除会话');
  };
}

/* ============ 1.09：待确认项（空窗期反馈） ============
   点「发送」后要等服务端把文字注入 TRAE 输入框、点发送、TRAE 渲染、
   0.8s 轮询取快照、再经中继回传——实测 3~6s 才看得到自己那条。
   这段空白以前完全没有反馈，像「点了没反应 / 消息丢了」。
   现在：本地立即画一条「我」的占位气泡并标「发送中…」，服务端阶段
   事件（已输入→已发出）推进状态，快照里出现同文本用户消息即撤下。
   1.25：不再 15 秒标「⚠ 未确认」——插话走官方排队，AI 忙时多久
   入列都正常（无限制）；用户可随时手动「丢弃/改写」。 */

