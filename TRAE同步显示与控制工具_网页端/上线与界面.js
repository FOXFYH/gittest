'use strict';
function onHello(d){
  gotHello = true;                     // 应答到达即停握手重试
  diagLog('收到服务器 hello 回应 ✓', 'ok');
  /* 1.16：身份已由 regSrv 记进名册，设置页开着就即时刷一遍 */
  try { if (el.netpage && el.netpage.classList.contains('on')
             && typeof renderIdCard === 'function') renderIdCard(); } catch(e){}
  const _myTag = String(d.srv_sid || d.sid || '').trim();
  if (_myTag && S.curSid !== _myTag){
    S.curSid = _myTag;
    try { diagLog('本服 FOX 号=' + _myTag + '（hello 自报）', 'ok'); } catch(e){}
  }
  if (d.ver !== undefined){
    S.srvVer = String(d.ver || '0');
    checkVerBump();
    try { if (typeof srvVerPersist === 'function') srvVerPersist(); } catch(e){}   /* 持久化（断网冷开 key 恢复用） */
  }
  /* 账本V1.0（协议定稿 3.1）：hello 增量携带 mods＝服务端当前全模块 ver，
     客户端登录首轮即有比对底账（账本核对.js 存底，按服务端隔离）。 */
  if (d.mods && typeof d.mods === 'object' && window.lbModsSet) lbModsSet(d.mods);
  if (DIAG.testAt && !DIAG.testOk) DIAG.testOk = true;
  /* 会话右键菜单：由电脑版「会话菜单真源」下发，网页照表渲染（网页不自己定菜单） */
  if (Array.isArray(d.menu) && d.menu.length){
    S.menuSpec = d.menu.filter(x => x && x.k);
    try {
      window.MSGTPL = window.MSGTPL || {};
      MSGTPL['会话菜单'] = S.menuSpec.map(x => ({k:x.k, label:(x.n || x.label || x.k)}));
      diagLog('菜单表已接收：' + S.menuSpec.length + ' 项（来自电脑版真源）', 'ok');
    } catch(e){}
  }
  if (d.acct !== undefined){ S.acct = String(d.acct || ''); renderAcct(); }
  if (d.poll !== undefined) {/* poll 档位 UI 已移除，忽略 */}
  if (d.lock && d.lock.mine === false && d.lock.id){
    flash('🔒 [' + (d.srv || '远方') + '] 正被 ' + d.lock.id
          + ' 占用（约 ' + (d.lock.left || 0) + ' 秒后释放）',
          'var(--red)');
    renderSrvList();          // 清单同步显示 🔒 标记
  }
  const boxes = (d.boxes || []).filter(Boolean);
  if (boxes.length && JSON.stringify(boxes) !== JSON.stringify(S.boxes)){
    S.boxes = boxes;
    el.box.innerHTML = '';
    for (const b of boxes){
      const o = document.createElement('option');
      o.value = b; o.textContent = b;
      el.box.appendChild(o);
    }
  }
  S.alive = new Set(d.alive || []);
  try { if (typeof solidSave === 'function') solidSave(); } catch(e){}
  if (d.points && d.points !== '—'){
    S.points = d.points;
    el.points.textContent = '积分 ' + d.points;
  }
  const _lbm = (d.lbmode !== undefined) ? String(d.lbmode || '') : null;
  if (_lbm !== null){ S.snap = S.snap || {}; S.snap.lbmode = _lbm; }
  if (!d.box || !d.port) return;
  const port = parseInt(d.port);
  if (d.box !== S.box){
    applySwitch(d.box, port);
    /* 账本V1.0（I1）：切换服务器＝强核对场景之一（同一构造函数）；切后先换底账 */
    /* 2026-12-09（老板：刷新只留一条核对线）：bootSwitch 自己切自己时，
       switch 那条 vcheck 已覆盖，这里不再另起 svr 线。 */
    try { lbVerLoad(); if (window.ledgerVcheckSend && !S.bootSwitch) ledgerVcheckSend('svr'); } catch(e){}
  }
  else if (port !== S.port){ S.port = port; }
  if (_lbm !== null){
    if (!S.snap || typeof S.snap !== 'object') S.snap = {};
    S.snap.lbmode = _lbm;
    try { if (typeof solidSave === 'function') solidSave(); } catch(e){}
  }
  if (d.conn) onEv('connected', S.port);
}

function applySwitch(box, port){
  foxStop();                   /* 换服务端目标也停声（免打扰） */
  S.box = box; S.port = port;
  exitFmsg();                  /* 换目标先退出历史全屏 */
  S.snap = {}; S.convs_key = null; S.msgs_key = null;
  /* 2026-12-11（老板令·切服务器不串账）：小账本汇总按终身号存，两台服务器
     会有同号（如 0047）——换服务器先清空本页汇总，等新服帧/核对重建。 */
  try { LB.lbSum = {}; } catch(e){}
  S.model_busy = false;
  S.modelsBySid = {}; S.modelsDomBySid = {}; S._pendModelSid = '';
  try { clearTimeout(S._modelBusyT); S._modelBusyT = null; } catch(e){}
  /* 2026-12-11（老板令·撤卡统一）：换服务端不再整批清占位卡——卡只按
     「上屏才撤」原则销，别处不许多一条清卡路径。switchAbort 照旧。 */
  switchAbort();
  S.busy = false;      // 远程拉起/重启成功经 switched 到此——
                       // 原不重置，boot 一次 S.busy 永卡 true 锁死目标切换
  el.box.value = box;
  el.convs.innerHTML = '';
  el.msgs.innerHTML = '<div class="empty">（正在连接 ' + esc(box)
                     + ' …）</div>';
  el.model.value = '';
  renderVer(box);
  try { if (typeof srvPackRestore === 'function') srvPackRestore(box, port); } catch(e){}
}

function setOnLine(b){
  S.onLine = b;
  if (b){
    S.wsOpenAt = Date.now(); S.dropByHide = false;  // 连上即清断线标记
    if (S.switch_pend && S.switch_pend.phase !== 'ok'){
      const _rf = switchRef();
      if (_rf) sendCmd('switch', _rf);   /* 只发锚定完整 sid，绝不下标 */
      try {
        if (window.ledgerVcheckSend)
          ledgerVcheckSend('switch', S.anchorFull || _rf);
      } catch(e){}
      if (typeof setBanner === 'function') setBanner('等待服务器回应');
      S.switch_pend.phase = 'waiting';
      S.switch_pend.ts = Date.now();
      switchReArm();
      renderAll();
    }
  }
  renderLink();
}

const LINKDOC = {
  '链接频道…':        '正在连中转频道（第一次连，或刚点过重连）',
  '链接频道·重试 N':  '频道没连上/刚断——正在自动重试，通常几秒内恢复',
  '已连接':           '频道通、服务端正常，可以发指令收消息（安静没消息也是正常的）',
  '服务器无响应·重试连接中…': '我刚发了动作、20 秒没回音——正在重连，最多试 3 次',
  '服务器无响应（已重试 3 次）': '连着重试 3 次都没有回应——电脑上的服务端可能没在跑，去看看',
  '服务器失联中…':          '我刚发了动作、20 秒没回音——断网或服务端卡了；恢复收帧即回「已连接」'
};
function renderLink(){
  let txt, col, doc;
  if (!S.onLine){
    if (S.srvLost){
      txt = '服务器失联中…'; col = 'var(--orange)';
      doc = '频道还连着，但 ' + Math.round((Date.now() - (S.lastSrv || 0)) / 1000)
          + ' 秒没听到服务端任何消息——等它恢复，或点重连试试';
    } else {
    const n = DIAG.reconn || 0;
    if (n > 0){ txt = '链接频道·重试' + n; col = 'var(--orange)'; }
    else if (DIAG.reconnActive){ txt = '链接频道·重试中…'; col = 'var(--gray)'; } // 本轮首断先显示重试中，不编号
    else { txt = '链接频道…'; col = 'var(--gray)'; }   // 首次，还没断过
    doc = '频道没连上，正在自动重试（第 ' + (n || 1) + ' 次）——通常几秒内恢复';
    }
  } else {
    const wt = S.waitT || 0;
    if (!wt){
      txt = '已连接'; col = 'var(--green)';
    } else {
      const wg = Date.now() - wt;
      if (wg < SRV_IDLE_MS){
        txt = '已连接'; col = 'var(--green)';
      } else if ((S.waitN || 0) < 3){
        txt = '服务器无响应·重试连接中…'; col = 'var(--orange)';
        if (!S.waitLast || Date.now() - S.waitLast >= SRV_IDLE_MS){
          S.waitLast = Date.now(); S.waitN = (S.waitN || 0) + 1;
          try { diagLog('主动动作 ' + Math.round(wg / 1000) + ' 秒无回应 → 第 '
                        + S.waitN + ' 次重连', 'bad'); } catch(e){}
          try { connect(); } catch(e){}
        }
      } else {
        txt = '服务器无响应（已重试 3 次）'; col = 'var(--orange)';
      }
    }
    doc = LINKDOC[txt];
  }
  el.rlink.textContent = txt;
  el.rlink.style.color = col;
  el.rlink.title = doc || LINKDOC[txt] || '';   // 白话解释
  try { if (typeof reconnSync === 'function') reconnSync(); } catch(e){}
}
function srvSeen(){                    // 服务端来向消息：判活 + 即时刷新
  S.lastSrv = Date.now();
  if (S.srvLost){
    S.srvLost = false;
    if (!S.onLine) setOnLine(true);
    renderLink();
  }
  S.waitT = 0; S.waitN = 0; S.waitLast = 0;
  if (DIAG.testAt && !DIAG.testOk) DIAG.testOk = true;   // 测服务器：收到即成功
  renderLink();
}
function srvWatch(){
  if (!S.onLine && (!S.ws || S.ws.readyState >= 2)
      && typeof reconnectTimer !== 'undefined' && !reconnectTimer){
    try { scheduleReconnect(); } catch(e){}
  }
  if (!S.onLine && S.ws && S.ws.readyState === 0
      && Date.now() - (S._wsOpenAt || 0) > 20000
      && typeof reconnectTimer !== 'undefined' && !reconnectTimer){
    try { teardownWs(); } catch(e){}
    try { scheduleReconnect(); } catch(e){}
  }
}
setInterval(srvWatch, 3000);          /* 只巡检「socket 已死 / CONNECTING 假死」两种真故障 */
setInterval(renderLink, 3000);         // 静默→离线的过渡由定时器兜底

/* ================= 命令 ================= */

/* 2.357：钉尾巴——点了「钉」才拼，发出即一次性作废 */
const DING_TAIL = '\n\n（这条对话要到钉钉上回复，请用大白话回复）';

function cmd(c, a, convSid){
  if (srvNeedOnline('命令')) return;
  let did = '';
  let opId = '';
  if ((c === 'send' || c === 'interject') && typeof a === 'string'
      && a.trim()){
    a = stripHeadDid(a);
    if (!a.trim()){
      flash('⚠ 内容只剩旧号码、无正文 → 未发送', 'var(--orange)');
      refreshSendBtn();
      return;
    }
    if (S.ding){                    /* 2.357：一次性钉尾巴 */
      a = a.replace(/\s+$/, '') + DING_TAIL;
      S.ding = false;
      if (el.ding) el.ding.classList.remove('on');
      flash('钉：本条已带上「到钉钉上回复，请用大白话回复」尾巴', '#1a9bff', 1500);
    }
    did = didNow();
    a = did + '\n' + a;              /* 唯一首行 DID ＋ 原正文 */
    opId = srvOpNewId();
    /* 占位卡挂 did（pendAdd 内部再按首行 DID 校验）；重发传了锁定 sid →
       新卡片也绑回原会话，与投递目标一致。 */
    const pp = pendAdd(c, a);
    if (pp){ pp.did = did;
      pp.opId = opId;
      if (convSid){
        pp.convSid = convSid;
        /* 2026-12-11（老板令·卡必须带终身号）：投递目标若不是当前锚定会话，
           终身号也要跟着目标走——卡的身份＝这条消息真正发往的那个会话。 */
        try {
          if (typeof _sidUid === 'function')
            pp.uid = String(_sidUid(convSid) || '') || pp.uid;
        } catch(e){}
      }
    }
    /* 记下「自己刚发过的文本」（含首行 DID）——服务端稍后回显 pend 时不再
       重复建卡（占位卡只由本端 cmd 建）。 */
    if (!S.sentGuard) S.sentGuard = {};
    S.sentGuard[a.trim()] = Date.now();
    if (c === 'send') srvOpFlash('sent', '发送');
  }
  if (opId && typeof srvOpRegister === 'function')
    srvOpRegister(opId, (c === 'send' ? '发送' : '插话'));
  sendCmd(c, a, did, convSid, opId);
  /* 2.366 兜底提示：切换在途、快照还没跟上时，明确告诉人类本条仍投给你选中的那个会话 */
  if ((c === 'send' || c === 'interject') && S.anchorFull
      && typeof curSid === 'function' && curSid() && curSid() !== S.anchorFull){
    try { if (typeof setBanner === 'function')
      setBanner('切换中：仍按选中的「' + (S.anchorTitle || '目标会话') + '」投递'); } catch(e){}
  }
  if (c === 'send' || c === 'interject') actSend('send');
  if (c === 'send' || c === 'interject'){
    el.ent.value = '';
    try { _draftSave(''); _draftMarkSent(); } catch(e){}   /* 点了发送才清掉落盘草稿，并记已发送 */
    renderAll();
  }
}

el.send.onclick = () => {        // 单按钮三态：插话 ⇄ 停止 ⇄ 发送
  if (S.inputBusy){              /* 后台借框占用中——挡住人类操作 */
    flash('⏳ ' + S.inputBusy + ' 正在借用输入框，请稍后', 'var(--orange)');
    return;
  }
  const t = el.ent.value.trim();
  if (S.gen){
    if (t){                       /* 生成中打字=插话——服务端以
       Enter 触发 TRAE 官方排队机制，AI 在当前步骤边界消费；
       空闲时服务端自动降级常规发送 */
      srvOpFlash('sent', '插话');
      cmd('interject', t);
    } else {
      srvOpFlash('sent', '停止生成');   // 空白期反馈（②等待服务器回应）
      cmd('stop_gen', null);
    }
    return;
  }
  if (t) cmd('send', t);
};
/* 2.359：点「发送」不许先失焦。展开态发送键在顶行，按下瞬间若输入框失焦，
   整排会缩回单行、按钮被挪走，抬手时已不在按钮上 → 第一次点击只收起不发送。
   桌面：挡住 mousedown 默认动作（焦点留在输入框）；触屏：挡 touchstart
   并手动补一次 click（挡住后不会再派发合成点击）。 */
el.send.addEventListener('mousedown', e => {
  if (e.button !== undefined && e.button !== 0) return;
  if (e.cancelable) e.preventDefault();
});
el.send.addEventListener('touchstart', e => {
  if (el.send.disabled) return;
  if (e.cancelable) e.preventDefault();
  el.send.click();
}, {passive: false});
/* 2.360：一次点击＝发出去＋收起。上面已保住焦点让 click 成立，这里
   再主动失焦，把原来「缩回单行」那一步补上（效果与手点两次完全一致）。*/
el.send.addEventListener('click', () => { try { el.ent.blur(); } catch(e){} });
/* 聚焦增高输入框（255px，按钮跳顶行），失焦缩回单行，随内容自动扩展 */
const ENT_GROW = 255, ENT_MAX = 390;
function entFit(){
  el.ent.style.height = 'auto';
  const h2 = Math.max(el.ent.scrollHeight,
                      (el.ent.value || '') ? ENT_GROW : 34);
  el.ent.style.height = Math.min(h2, ENT_MAX) + 'px';
}
const ENT_PAD = 3;                       /* 底部预留空行数 */
function entPadOpen(){
  try{
    const v = el.ent.value || '';
    const real = v.replace(/\n+$/, '').length;  /* 正文实际长度（末尾空行不算） */
    el.ent.value = v.slice(0, real) + '\n'.repeat(ENT_PAD);
    el.ent.setSelectionRange(real, real);       /* 光标落正文末尾＝第一行起写 */
  }catch(e){}
}
function entPin(){
  const grow = el.ent.classList.contains('grow');
  const pin = () => { try { el.ent.scrollTop = grow ? el.ent.scrollHeight : 0; }
                      catch(e){} };
  pin();
  requestAnimationFrame(pin);
  setTimeout(pin, 130);   /* 等输入法收起动画结束再钉一次 */
}
if (window.visualViewport){   /* 输入法弹出/收起都会动视口尺寸 */
  window.visualViewport.addEventListener('resize', () => {
    if (document.activeElement === el.ent) entPin();
  });
}
el.ent.addEventListener('focus', () => {
  el.ent.classList.add('grow');
  el.input_row.classList.add('grow');   /* 按钮跳顶行 */
  entPadOpen();   /* 铺 3 个空行 + 光标落正文末尾 */
  entFit(); entPin();
});
el.ent.addEventListener('blur', () => {
  el.ent.classList.remove('grow');
  el.input_row.classList.remove('grow');
  el.ent.style.height = '34px';
  entPin();           /* 缩回单行 → 停在开头，看得到第一个字 */
});
/* 2026-12-10（老板令）：输入框内容自动落盘——只要没点发送就一直记着，
   退出浏览器再回来/切换会话都恢复；点发送才清空。键按会话分开存。 */
const LS_DRAFT = 'trae_webm_draft_v1';
/* 2026-12-12（防串台）：草稿键＝服务器tag|完整会话ID。旧版第二段用「稳定键」
   （通常就是会话名），同名不同号的两个会话会共用一份草稿；现改按 sid 分开，
   并兼容读旧键——首次读到旧键即搬到新键，用户手里的草稿不丢。 */
/* 2026-12-19（老板令·草稿只保留到「再次本地编辑/发送」为止）：
   旧实现的草稿键会在锚点短暂为空/切换中途变成 tag|default、tag|sid、tag|full
   多个别名，发送时只清掉当时那一个，别的副本留在盘里，之后每次进会话又被
   还原出来——这就是「早就不等了，旧话还老跑出来」的根。
   现在的规矩：
   ① 没有会话ID就不存、不读（彻底废掉 default 桶）；
   ② 草稿键＝服务器实例号|会话ID，读写前先清掉同会话的所有别名副本；
   ③ 发送时清草稿并记「已发送时刻」；还原时草稿比这个时刻旧 → 直接丢弃；
   ④ 只要用户又在框里打字（本地编辑），旧草稿即被新内容覆盖并清别名。 */
const LS_DRAFT_TS = 'trae_webm_draft_ts_v1';
const LS_DRAFT_SENT = 'trae_webm_draft_sent_v1';
function _draftTag(){
  try { return (typeof lbSrvTag === 'function') ? String(lbSrvTag() || '') : ''; } catch(e){}
  return '';
}
function _convId(){
  const f = String((typeof S !== 'undefined' && S && S.anchorFull) || '');
  const s = String((typeof S !== 'undefined' && S && S.anchorSid)
    || (typeof curSid === 'function' ? curSid() : '') || '');
  return f || s || '';
}
function _draftKey(){
  try { const cid = _convId(); if (!cid) return '';
        return _draftTag() + '|' + cid; } catch(e){ return ''; }
}
function _draftKeyOld(){ return _draftKey(); }
function _draftPurgeAlias(o, k, cid){
  /* 清掉同一会话的其它别名副本（旧键/半锚键），只留 k。 */
  if (!cid) return;
  Object.keys(o).forEach(kk => {
    if (kk === k) return;
    const tail = String(kk).split('|').slice(1).join('|');
    if (tail === cid || tail.endsWith('|' + cid)) delete o[kk];
  });
}
function _draftLoad(){
  try {
    const o = JSON.parse(localStorage.getItem(LS_DRAFT) || '{}');
    const k = _draftKey();
    if (!k) return '';
    const cid = _convId();
    let v = (o[k] != null) ? String(o[k] || '') : '';
    if (!v) {                              /* 兼容旧键：按 sid 结尾找一次 */
      const hit = Object.keys(o).find(kk =>
        String(kk).split('|').slice(1).join('|') === cid
        || String(kk).endsWith('|' + cid));
      if (hit) v = String(o[hit] || '');
    }
    if (!v) return '';
    /* 发送过之后，旧草稿一律作废（老板口径：又发了话就是不要它了）。 */
    let sentAt = 0, ts = 0;
    try { sentAt = Number((JSON.parse(localStorage.getItem(LS_DRAFT_SENT) || '{}')[cid]) || 0); } catch(e){}
    try { ts = Number((JSON.parse(localStorage.getItem(LS_DRAFT_TS) || '{}')[k]) || 0); } catch(e){}
    if (sentAt && (!ts || sentAt > ts)) {
      delete o[k]; localStorage.setItem(LS_DRAFT, JSON.stringify(o));
      return '';
    }
    return v;
  } catch(e){ return ''; }
}
let _draftLockKey = '';                    /* 起笔那一刻的会话键：编辑期间不随锚点漂移 */
el.ent.addEventListener('focus', () => { _draftLockKey = _draftKey(); });
el.ent.addEventListener('blur', () => { _draftLockKey = ''; });
function _draftSave(v){
  try {
    const o = JSON.parse(localStorage.getItem(LS_DRAFT) || '{}');
    const k = _draftLockKey || _draftKey();
    if (!k) return;                        /* 没会话不存，杜绝 default 桶串台 */
    const cid = String(k).split('|').slice(1).join('|') || _convId();
    const body = String(v == null ? '' : v);
    let ts = {};
    try { ts = JSON.parse(localStorage.getItem(LS_DRAFT_TS) || '{}'); } catch(e){ ts = {}; }
    _draftPurgeAlias(o, k, cid);
    if (body.trim()) { o[k] = body; ts[k] = Date.now(); }
    else { delete o[k]; delete ts[k]; }
    localStorage.setItem(LS_DRAFT, JSON.stringify(o));
    localStorage.setItem(LS_DRAFT_TS, JSON.stringify(ts));
  } catch(e){}
}
function _draftMarkSent(){
  try {
    const cid = _convId(); if (!cid) return;
    const m = JSON.parse(localStorage.getItem(LS_DRAFT_SENT) || '{}');
    m[cid] = Date.now();
    localStorage.setItem(LS_DRAFT_SENT, JSON.stringify(m));
  } catch(e){}
}
function _draftRestore(){
  try { if (document.activeElement === el.ent) return;   /* 编辑优先：正在输入不往框里塞字 */
        if (el.ent.value.trim()) return;
        const d = _draftLoad();
        if (d){ el.ent.value = d;
                if (typeof refreshSendBtn === 'function') refreshSendBtn();
                entFit(); } } catch(e){}
}
let _draftAnchor = '';
function _draftWriteKey(k, v){
  try { const o = JSON.parse(localStorage.getItem(LS_DRAFT) || '{}');
        if (String(v == null ? '' : v).trim()) o[k] = String(v);
        else delete o[k];
        localStorage.setItem(LS_DRAFT, JSON.stringify(o)); } catch(e){}
}
function _userSwitchedRecently(){
  try { return (Date.now() - Number(window.__convSwitchAt || 0)) < 6000; } catch(e){ return false; }
}
setInterval(() => {
  try {
    const k = _draftKey();
    if (!k) return;                 /* 没有会话ID（切换空窗）→ 什么都不搬，防落进全局桶 */
    /* 编辑优先（老板令 2026-12-19）：正在输入框里编辑时，任何自动清空/还原一律不做 */
    if (document.activeElement === el.ent) return;
    if (k === _draftAnchor) return;
    const prev = _draftAnchor;
    _draftAnchor = k;
    /* 只有用户真去点了另一个会话才清框；锚点自己漂移不算，免得把正在编辑的字清掉 */
    if (prev && prev !== 'default'){
      if (String(el.ent.value || '').trim()) _draftWriteKey(prev, el.ent.value);
      if (_userSwitchedRecently()){
        el.ent.value = '';
        if (typeof refreshSendBtn === 'function') refreshSendBtn();
        if (typeof entFit === 'function') entFit();
      }
    }
    _draftRestore();
  } catch(e){}
}, 800);
el.ent.addEventListener('input', () => { _draftSave(el.ent.value);
  refreshSendBtn(); entFit();
  entPin(); });
/* 2026-12-19（老板令）：一键清空输入框——清字、清本会话草稿，并记一笔已发送
   时刻（旧草稿不会再被还原）。必须先 pointerdown 并 preventDefault 保住焦点：
   否则一按下输入框失焦 → grow 摘掉 → 按钮当场隐藏，click 永远到不了（同 📋 的坑）；
   点击后弹确认框，确认才真清。 */
if (el.clr) {
  let _clrLast = 0;
  const _clrRun = () => {
    const now = Date.now();
    if (now - _clrLast < 400) return;        /* pointerdown 与 click 去重 */
    _clrLast = now;
    const _doClear = () => {
      try { el.ent.value = ''; _draftSave(''); _draftMarkSent(); } catch(e){}
      try { refreshSendBtn(); entFit(); el.ent.focus(); } catch(e){}
      try { flash('已清空输入框', 'var(--blue)', 1500); } catch(e){}
    };
    try { confirmFulls('确定清空输入框吗？本会话的未发送草稿也会一起清掉。',
                       _doClear, '确定清空'); }
    catch(e){ _doClear(); }
  };
  if (window.PointerEvent){
    el.clr.addEventListener('pointerdown', e => { e.preventDefault(); _clrRun(); });
  }
  el.clr.addEventListener('click', _clrRun);
}
const _softKb = window.matchMedia
  ? window.matchMedia('(pointer: coarse)').matches
  : ('ontouchstart' in window);
el.ent.addEventListener('keydown', e => {
  const isEnter = (e.key === 'Enter' || e.keyCode === 13);
  if (!isEnter) return;
  if (e.isComposing || e.keyCode === 229 || e.shiftKey) return;
  if (_softKb) return;       /* 软键盘的换行键 → 换行，不抢去发送 */
  e.preventDefault(); el.send.click();
});
el.new.onclick = () => {         // 统一弹窗流程（原两入口并入）
  drawerClose();
  if (srvNeedOnline('新建任务')) return;
  if (!S.snap || !S.snap.online){
    const nr = (typeof notReadyState === 'function') ? notReadyState() : null;
    flash(nr ? nr.txt : '⚠ TRAE 未在线', nr ? nr.col : 'var(--red)');
    return;
  }
  if (S.task_open) return;
  taskDlgOpen();
  srvOpSend('new_task_dlg', null, '新建任务');   // ②＋rcpt ③④
};
el.launch.onclick = () => {       // 拉起/重启当前目标（远程 boot）
  drawerClose();
  if (srvNeedOnline('重启/拉起')) return;   // TRAE 卡死救不了
  S.busy = true;
  /* 2.356：不带 box——服务端按自身当前盒执行（＝桌面主界面「拉起」
     同一函数同一参数），杜绝页面陈旧目标触发宿主级杀进程 */
  srvOpSendJson({t: 'boot'}, '拉起');
};
/* 2.500（老板令「对话列表：文件夹内的对话有新的回复，就带着整个文件夹上去」）：
   文件夹置顶开关。localStorage 键 trae_webm_foldrank（缺省/'1'=开，'0'=关＝官方原序，
   默认开）。只影响网页端分组视图的显示层重排（会话列表.js foldRankOn/_cvFoldRankRows），
   服务端零改动、不动 TRAE 官方界面。 */
if (el.foldrank){
  const _frTxt = on => { el.foldrank.textContent = '📌 文件夹置顶：' + (on ? '开' : '关'); };
  _frTxt(foldRankOn());
  el.foldrank.onclick = () => {
    try { localStorage.setItem('trae_webm_foldrank', foldRankOn() ? '0' : '1'); } catch(e){}
    const on = foldRankOn();
    _frTxt(on);
    S.convs_key = null;                    /* 强制重绘，重排立刻生效 */
    try {
      if (S.snap && Array.isArray(S.snap.convs))
        renderConvs(S.snap.convs, S.snap.conv_unread, S.snap.conv_unread_ids);
    } catch(e){}
    flash('文件夹置顶：' + (on ? '开——有新回复的文件夹整体上浮'
                              : '关——恢复官方原始顺序'), 'var(--blue)');
  };
}
el.box.onchange = () => {                 // 切换目标：在线直接切/离线确认拉起
  const box = el.box.value;
  if (box === S.box || S.busy){ el.box.value = S.box; return; }
  if (srvNeedOnline('切换目标')){ el.box.value = S.box; return; }
  if (S.alive.has(box)){
    srvOpSendJson({t: 'switch_box', box: box}, '切换目标', box);   // ②＋rcpt ③④
  } else {
    if (!confirm('[' + box + '] 在服务端未带调试端口运行。\n\n'
      + '要请求服务端重启该 TRAE 并带端口吗？\n'
      + '（服务端正在运行的该 TRAE 会先关闭）')){
      el.box.value = S.box; return;
    }
    S.busy = true;
    srvOpSendJson({t: 'boot', box: box}, '拉起 ' + box);
  }
};
function sendSwitchModelCmd(fn){
  if (!fn) return false;
  const _msid = (typeof anchorFullSid === 'function') ? (anchorFullSid() || '') : (S.anchorFull || '');
  S._pendModelSid = _msid || '';
  S.model_busy = true;
  try { clearTimeout(S._modelBusyT); } catch(e){}
  S._modelBusyT = setTimeout(() => {
    S._modelBusyT = null;
    if (S.model_busy){
      S.model_busy = false;
      S._pendModelSid = '';
      if (typeof refreshAnchorModel === 'function') refreshAnchorModel();
      try { flash('⚠ 切换模型等待超时，已恢复操作（按真实显示为准）', 'var(--orange)'); } catch(e){}
    }
  }, 15000);
  const payload = _msid ? {name: fn, sid: _msid} : {name: fn};
  const sent = srvOpSend('switch_model', payload, '切换模型', fn);
  if (!sent){
    S.model_busy = false;
    S._pendModelSid = '';
    try { clearTimeout(S._modelBusyT); S._modelBusyT = null; } catch(e){}
    if (typeof refreshAnchorModel === 'function') refreshAnchorModel();
  }
  return !!sent;
}

el.model.onchange = () => {
  const name = S.model_map[el.model.value];
  if (!name || S.model_busy) return;
  if (S.fav_invalid && S.fav_invalid.includes(name)){
    flash('⚠「' + name + '」已失效（可能被官方改名/下架），'
      + '请到 ☆ 收藏管理移除后重新收藏新名字');
    if (typeof refreshAnchorModel === 'function') refreshAnchorModel();
    else syncModel(S.snap.model || '');
    return;
  }
  sendSwitchModelCmd(name);   // 按网页锚定 sid 直切（model_set 回填）
};

/* —— 2.470：收藏弹窗内逐模型 MAX 开关 + 行点击切换（顶栏 MAX 大钮已撤） ——
   弹窗里：点行最右 ★/☆ 才收藏/取消；点行其它位置=切到该模型并关弹窗；
   点行内「MAX 开/关」小钮=开/关该模型 MAX（按模型全局保存，服务端回读校验）。 */

S.max_pend = S.max_pend || {};   /* 模型名 → 期望布尔（发令中，等 models 回推核对） */

function favSwitchModel(fn){
  if (!fn || S.model_busy) return;
  if (S.fav_invalid && S.fav_invalid.includes(fn)){
    flash('⚠「' + fn + '」已失效（可能被官方改名/下架），请移除后重新收藏新名字');
    return;
  }
  const _cur = (typeof anchorModelName === 'function') ? anchorModelName() : (S.snap && S.snap.model);
  if (_cur === fn){
    el.favpage.classList.remove('on');
    return;
  }
  if (typeof srvNeedOnline === 'function' && srvNeedOnline('切换模型')) return;
  if (sendSwitchModelCmd(fn)) el.favpage.classList.remove('on');
}

function favToggleMax(fn, on){
  if (!fn) return;
  S.max_pend = S.max_pend || {};
  if (S.max_pend[fn] !== undefined) return;
  if (typeof srvNeedOnline === 'function' && srvNeedOnline('MAX 开关')) return;
  const want = !on;
  S.max_pend[fn] = want;
  if (typeof renderFavPage === 'function') renderFavPage();   /* 行内先显 MAX… */
  const sent = srvOpSend('max_mode', {on: want, model: fn},
                         'MAX ' + (want ? '开启' : '关闭'), fn);
  if (!sent){
    delete S.max_pend[fn];
    if (typeof renderFavPage === 'function') renderFavPage();
    return;
  }
  setTimeout(() => {
    if (S.max_pend && S.max_pend[fn] !== undefined){
      delete S.max_pend[fn];
      if (el.favpage && el.favpage.classList.contains('on')
          && typeof renderFavPage === 'function') renderFavPage();
    }
  }, 16000);
}

/* —— 1.15：模型收藏管理页 —— */

el.fav.onclick = () => { renderFavPage(); el.favpage.classList.add('on'); };
el.favback.onclick = () => el.favpage.classList.remove('on');
el.favrefresh.onclick = () => {
  const b = el.favrefresh;
  b.disabled = true; b.textContent = '刷新中…';
  renderFavPage();
  srvOpSend('model_list', null, '刷新模型');   // ②＋rcpt ③④（models 事件另回填）
  setTimeout(() => { b.disabled = false; b.textContent = '↻ 刷新模型'; }, 1200);
};
/* 2.471：收藏弹窗「说明」折叠钮——解释文字默认收起，点一下展开 / 再点收起 */
if (el.favhelp && el.favhelpbox){
  el.favhelp.onclick = () => {
    const on = !el.favhelpbox.classList.contains('on');
    el.favhelpbox.classList.toggle('on', on);
    el.favhelp.classList.toggle('on', on);
    el.favhelp.textContent = on ? '说明 ▲' : '说明 ▼';
    el.favhelp.setAttribute('aria-expanded', on ? 'true' : 'false');
  };
}

/* —— 抽屉 —— */

el.menu.onclick = drawerOpen;
el.mask.onclick = drawerClose;
el.dclose.onclick = drawerClose;
/* —— 2.491（老板令「整个逻辑得做成跟官方的一样」）：撤自研「合并」开关，
   改直调官方两控件，且与官方同逻辑：
   ① btn_view＝官方「视图选项」——它是一颗两态主按钮：当前是分组就显示
      「分组」（能看见文件夹＝老模式），当前是合并（官方叫列表视图）就显示
      「合并」（全部并成一列）；点它→切到另一态（带目标态精确切，幂等）。
   ② btn_fold＝官方「收起全部/展开全部」——官方只在分组视图渲染这颗钮，
      合并视图下官方自己把它摘掉；所以网页端也只在分组视图显示它。
   两钮都走服务端 CDP 点官方界面（抓取轮询 1.20 view_toggle／collapse_all）。 —— */
/* 当前官方视图：优先读快照 view（TRAE界面JS 0.22 下发），
   取不到就按会话列表里有没有文件夹组头行（'f'）判断——与官方同一判据。 */
/* 真实态：服务端快照 view 优先；取不到就按会话列表有没有文件夹组头行（f）
   判断——与官方同一判据（官方分组视图有组头，列表视图 0 个）。 */
function curViewReal(){
  /* 2.497：判据顺序＝服务端 view 优先。view 是服务端【直接从官方界面 DOM 读】
     的权威值（`.task-list-group-header` 存在＝分组，否则列表），且 抓取轮询 1.22
     起切换后会先等官方真达目标态再采快照，值与官方同步。
     反面教训：先前让它当兜底、以「会话列表有没有组头行」为主判据，一旦服务端
     缓存的列表还是上一次视图的（比如官方已回分组、缓存仍是列表版 50 行无组头），
     就会把按钮判反。列表行只作 view 缺失时的兜底。 */
  try {
    const v = String((S.snap && S.snap.view) || '');
    if (v === 'group' || v === 'list') return v;
  } catch(e){}
  try {
    const cs = (S.snap && Array.isArray(S.snap.convs)) ? S.snap.convs : [];
    if (cs.length){
      for (let i = 0; i < cs.length; i++){
        if (cs[i] && cs[i][0] === 'f') return 'group';
      }
      return 'list';
    }
  } catch(e){}
  return 'group';
}
/* 2.492：乐观态。点了立刻翻按钮，不等服务端 3~5 秒的会话列表推送；
   真实快照追上目标态就落地（清乐观值），8 秒没追上＝命令没成，自动回滚。 */
const VIEW_OPT_MS = 8000;
function curViewMode(){
  const real = curViewReal();
  try {
    const opt = String(S._viewOpt || '');
    if (opt === 'group' || opt === 'list'){
      if (real === opt){ S._viewOpt = ''; return real; }
      if (Date.now() - (S._viewOptAt || 0) < VIEW_OPT_MS) return opt;
      S._viewOpt = '';
    }
  } catch(e){}
  return real;
}
/* 按官方视图态刷新两钮：主按钮文案＝当前模式名；收展钮只在分组视图出现。 */
function syncViewBtns(){
  const m = curViewMode();
  if (el.view){
    const txt = (m === 'list') ? '合并' : '分组';
    if (el.view.textContent !== txt) el.view.textContent = txt;
    el.view.classList.toggle('on', m === 'list');
  }
  if (el.fold){
    /* 2.500：合并视图下全展钮不再整颗摘掉（原 display:none），改 visibility:hidden
       隐形占位——DOM 里全展在分组左边（2.500 两钮互换），占位保留才能让
       分组/✕ 位置像素级不动，杜绝「全展一隐藏分组就跳位」 */
    const show = (m !== 'list');
    el.fold.style.visibility = show ? '' : 'hidden';
  }
}
try { window.syncViewBtns = syncViewBtns; } catch(e){}
/* 2.494：定时校正。会话列表推送有 3~5 秒滞后、且不一定每次都触发重绘，
   光靠渲染时机同步会让按钮停在旧态。每 1.2 秒对一次，成本只是两个
   DOM 属性读写，肉眼无感，但保证最终一定与官方一致。 */
try { setInterval(() => { try { syncViewBtns(); } catch(e){} }, 1200); } catch(e){}
if (el.view){
  el.view.onclick = () => {
    /* 2.494：翻转方向按【按钮当前显示的文字】算——用户看到「分组」就切到合并，
       看到「合并」就切到分组。这样连点也不会算错（早先按快照算，快照滞后
       会导致第二下方向反掉、点了像没反应）。 */
    const shown = (el.view.textContent === '合并') ? 'list' : 'group';
    const want = (shown === 'list') ? 'group' : 'list';
    try { S._viewOpt = want; S._viewOptAt = Date.now(); } catch(e){}
    syncViewBtns();
    srvOpSend('view_toggle', {view: want},
              '官方视图切换', (want === 'list' ? '切合并' : '切分组'));
  };
}
if (el.fold){
  el.fold.onclick = () => {
    if (curViewMode() === 'list'){
      try { flash('合并视图下官方没有「收起/展开全部」，请先切分组', 'var(--orange)'); } catch(e){}
      return;
    }
    srvOpSend('collapse_all', {}, '官方收起/展开', '全部组');
  };
}
syncViewBtns();

/* —— 2.72：📂 工作台浏览改为引用公共独立服务「网页版本地文件查看器」——
   本端原自绘浏览页（bench_ls 逐级拉目录）与入口处理器已删，改由
   任务与输入.js 的 fvwrOpen() 打开公共查看器回传选中路径。 —— */

