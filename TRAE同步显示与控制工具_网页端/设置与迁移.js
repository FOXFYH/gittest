'use strict';
function openDiagPage(){
  drawerClose();
  renderToday(); renderNetHist();
  try { renderIdCard(); } catch(e){}     /* 1.16：本机身份五行回填 */
  el.netpage.classList.add('on');
}
el.net.onclick = openDiagPage;
el.rlink.onclick = openDiagPage;
el.netback.onclick = () => el.netpage.classList.remove('on');

/* 1.xx：连接诊断按钮 */
el.netreconn.onclick = () => {
  const fresh = S.onLine && S.lastSrv && (Date.now() - S.lastSrv < SRV_IDLE_MS);
  if (fresh){ diagLog('连接正常，已跳过重连（免得自断）', 'ok'); return; }
  S.failStreak = 0;                 /* 手动重连＝用户显式动作，重连计数归零 */
  diagLog('手动重连', 'warn');
  connect();
};
el.nettest.onclick = diagTest;
el.netclear.onclick = () => { DIAG.log.length = 0; diagRender(); };
el.diagcopy.onclick = () => {
  const T = v => (v == null ? '—' : String(v));
  const lines = [
    '【' + APP_NAME + ' 诊断 v' + VER + '】' + new Date().toLocaleString(),
    '频道：' + T(el.diag_chan && el.diag_chan.textContent),
    '本端连上中转：' + T(el.diag_ws && el.diag_ws.textContent),
    '收到电脑端回应：' + T(el.diag_srv && el.diag_srv.textContent),
    '最近回应：' + T(el.diag_last && el.diag_last.textContent),
    '断线/出错：' + T(el.diag_cnt && el.diag_cnt.textContent),
    '主/备中继：' + T(el.lbl_ws1 && el.lbl_ws1.textContent)
      + ' | ' + T(el.lbl_ws2 && el.lbl_ws2.textContent),
    '前台可见：' + (!document.hidden) + '   登录态：' + loggedIn
      + '   空闲：' + Math.round((Date.now() - lastAct) / 1000) + 's'
      + '   末次心跳：' + (lastBeatOk
          ? Math.round((Date.now() - lastBeatOk) / 1000) + 's前' : '—'),
    '框：' + T(S.box) + '   端口：' + T(S.port)
      + '   在线端：' + S.alive.size + '/' + S.boxes.length,
    '设备：' + navigator.userAgent,
    '—— 事件日志（' + DIAG.log.length + ' 条）——'
  ];
  DIAG.log.forEach(l =>
    lines.push(new Date(l.t).toLocaleTimeString() + '  ' + l.txt));
  copyText(lines.join('\n'));
};
// 1.xx：保存原有打开逻辑，追加诊断刷新（打开瞬间刷一次当前状态）
const _old_on_net_click = el.net.onclick;
el.net.onclick = (ev) => {
  _old_on_net_click && _old_on_net_click.call(el.net, ev);
  diagRender();
};

function lbPullToScreen(){
  drawerClose();
  const sid = (typeof curSid === 'function') ? String(curSid() || '') : '';
  const title = (typeof curTitle === 'function') ? String(curTitle() || '') : '';
  const bottom = () => {
    try {
      const b = document.getElementById('msgs');
      if (b) b.scrollTop = b.scrollHeight;
    } catch(e){}
  };
  if (typeof lbForceReload === 'function'){
    flash('正在读取小账本…', 'var(--blue)', 8000);
    Promise.resolve(lbForceReload(sid, title)).then(r => {
      if (!r || !r.ok){
        flash('读取小账本失败：' + ((r && r.err) || '未知原因'), 'var(--red)', 8000);
        return;
      }
      if (!r.n){
        flash('小账本里没有当前会话的记录（先在☰里点「📒 小账本」看它存了哪些会话）',
              'var(--orange)', 8000);
        return;
      }
      try { if (typeof lbRepaint === 'function') lbRepaint(0); } catch(e){}
      bottom();
      setTimeout(() => {
        let drawn = 0;
        try {
          const b = document.getElementById('msgs');
          if (b) b.querySelectorAll('.msg').forEach(x => {
            if (!x.getAttribute('data-think')) drawn++;
          });
        } catch(e){}
        bottom();
        if (drawn)
          flash('✓ 已按小账本重读 ' + r.n + ' 条（' + r.rounds + ' 轮）并刷新主界面',
                'var(--green)');
        else
          flash('小账本已读到 ' + r.n + ' 条，但主界面没画出来；请刷新页面一次并把这句话告诉我',
                'var(--red)', 10000);
      }, 60);
    }, e => {
      flash('读取小账本失败：' + ((e && e.message) || e || '未知原因'), 'var(--red)', 8000);
    });
    return;
  }
  /* 兜底（极旧版本无 lbForceReload 时）：原逻辑原样保留。 */
  const done = () => {
    let n = 0;
    try {
      n = (typeof lbScreenMsgs === 'function')
        ? (lbScreenMsgs(sid, title) || []).length : 0;
    } catch(e){}
    try { if (typeof lbRepaint === 'function') lbRepaint(0); } catch(e){}
    bottom();
    flash(n ? ('✓ 已读取小账本 ' + n + ' 条并刷新主界面')
            : '小账本里没有当前会话的记录（可先在☰里点「📒 小账本」看看）',
          n ? 'var(--green)' : 'var(--orange)');
  };
  try {
    const p = (typeof lbHaveLoad === 'function') ? lbHaveLoad() : 0;
    Promise.resolve(p).then(done, done);
  } catch(e){ done(); }
}
el.prof.onclick = lbPullToScreen;


el.wsurl.value = chanGet();          /* 网络页改存频道名 */
el.keep.value = CFG.stats_keep;

function netDirty(){ el.nsave.disabled = false; }
el.wsurl.oninput = netDirty;
el.keep.oninput = netDirty;
el.nsave.onclick = () => {
  const ch = el.wsurl.value.trim();
  if (!ch){ flash('频道名不能为空'); return; }
  chanSet(ch);
  CFG.stats_keep = Math.max(1, parseInt(el.keep.value) || 10);
  cfgSave();
  el.keep.value = CFG.stats_keep;
  el.nsave.disabled = true;
  chanRender();
  statsFlush(); renderNetHist();
  el.nflash.textContent = '已保存';
  el.nflash.style.color = 'var(--green)';
  setTimeout(() => el.nflash.textContent = '', 3000);
  connect();                                  // 重连生效
};

/* ============ 2.02：语音播报音色/语速（改动立即生效、独立落盘，
   不脏化下面「保存」大按钮——那只管频道名与保留天数） ============ */
if (el.sel_tts_voice) el.sel_tts_voice.value = ttsVoice();
if (el.sel_tts_rate)  el.sel_tts_rate.value  = ttsRate();
function ttsFlash(t, c){
  if (!el.lbl_tts_flash) return;
  el.lbl_tts_flash.textContent = t;
  el.lbl_tts_flash.style.color = c || 'var(--green)';
  setTimeout(() => {
    if (el.lbl_tts_flash.textContent === t) el.lbl_tts_flash.textContent = '';
  }, 3000);
}
if (el.sel_tts_voice) el.sel_tts_voice.onchange = () => {
  CFG.tts_voice = el.sel_tts_voice.value;
  cfgSave(); ttsClearCache();
  const op = el.sel_tts_voice.options[el.sel_tts_voice.selectedIndex];
  ttsFlash('已保存：' + (op ? op.textContent : CFG.tts_voice));
};
if (el.sel_tts_rate) el.sel_tts_rate.onchange = () => {
  CFG.tts_rate = el.sel_tts_rate.value;
  cfgSave(); ttsClearCache();
  ttsFlash('已保存：语速 ' + CFG.tts_rate);
};
const TTS_PREVIEW_TXT = '你好，这是当前音色的试听。如果音色和语速听着合适，就这样用。';
function ttsPreview(){
  foxUnlock();                       // 借「试听」这次点击的手势解锁音频通道
  const id = newDid(), seg = '__tts_preview__';
  _tts_pend[id] = {ts: Date.now(), seg: seg};
  const payload = {t:'tts', id:id, text:TTS_PREVIEW_TXT,
                   voice:ttsVoice(), rate:ttsRate()};
  if (ttsRoute(id, seg, payload)){
    ttsFlash('正在合成试听…', 'var(--blue)');
  } else {
    ttsFlash('直连未就绪，30 秒内未连通将自动回落服务端…', 'var(--orange)');
  }
}
if (el.btn_tts_preview) el.btn_tts_preview.onclick = ttsPreview;

/* ============ v1.50：主/副集群切换 + 自动切回探测 ============ */
function chanRender(){
  if (!el.lbl_chan_q) return;
  const s = curSel();
  const ch = chanGet(s) || '未设置';
  if (el.wsurl) el.wsurl.value = chanGet(s) || '';
  el.lbl_chan_q.textContent = (s === 'backup' ? '副' : '主') + ' • ' + ch;
  el.lbl_chan_q.style.color = (s === 'backup') ? '#b26a00' : 'var(--green)';
  if (el.btn_chan_main) el.btn_chan_main.style.fontWeight = (s === 'main') ? 'bold' : 'normal';
  if (el.btn_chan_back) el.btn_chan_back.style.fontWeight = (s === 'backup') ? 'bold' : 'normal';
  /* 双通道地址显示（WS1 主 / WS2 副，随频道名实时刷新） */
  if (el.lbl_ws1 || el.lbl_ws2){
    const c1 = chanGet('main');
    const c2 = chanGet('backup');
    if (el.lbl_ws1) el.lbl_ws1.textContent = c1 ? wsUrlOf(c1, 'main') : '未设置频道名';
    if (el.lbl_ws2) el.lbl_ws2.textContent = c2 ? wsUrlOf(c2, 'backup') : '未设置频道名';
  }
}
function setSel(sel){
  try { localStorage.setItem(LS_SEL, sel); } catch(e){}
  chanRender();
}
function switchChan(sel){
  if (sel === curSel()){
    if (!(ws && ws.readyState === 1)){
      flash('本集群连接未就绪，正在重连…', 'var(--blue)');
      connect();
      return;
    }
    flash((sel === 'backup' ? '已处于副集群' : '已处于主集群'));
    return;
  }
  const ch = chanGet(sel);
  if (!ch){ flash('⚠ 未设置频道名'); return; }
  setSel(sel);
  /* 2026-12-08（老板令：切到另一个服务器必须立刻进入状态，不必再刷新）：
     换集群＝另一批服务端，旧名册与「当前服务端」全部作废；否则新集群的帧
     会因 nm !== S.cur 被整包丢弃，页面死气沉沉。 */
  try {
    S.servers = {}; S.cur = ''; S.curSid = ''; S.helloGot = '';
    try { localStorage.removeItem(LS_SRV); } catch(e){}
    if (typeof renderSrvList === 'function') renderSrvList();
  } catch(e){}
  if (S.switch_pend && S.switch_pend.phase !== 'ok') S.switch_pend.phase = 'connecting';
  flash((sel === 'backup' ? '已切副集群，重连中…' : '已切回主集群，重连中…'), 'var(--blue)');
  connect();                            // 重连到所选频道（connect 内部先 teardownWs 拆旧，绝不两条并存）
}
if (el.btn_chan_main) el.btn_chan_main.onclick = () => switchChan('main');
if (el.btn_chan_back) el.btn_chan_back.onclick = () => switchChan('backup');
chanRender();

/* 1.16（老板 2026-12-01）：本机身份——「我是谁」必须自己认得。
   数据只从电脑端来（hello 的 app/prod/pc/inst/ident，见 下级模块\WS桥.py），
   网页端不手填、不另存第二份；电脑端改完，下次 hello 这里自动跟着变。
   TRAE 侧「实例号」就是喊话用的软件号（TRAE@实例号）。 */
function renderIdCard(){
  const s = (typeof S !== 'undefined' && S.cur && S.servers[S.cur]) || null;
  const live = !!(s && s.ident !== undefined);
  /* 没连上 vs 连上了但电脑端是老版本（还没带身份字段）——两种文案分开 */
  const miss = s ? '—（电脑端未上报）' : '—（未连上电脑端）';
  const put = (id, v) => {
    const e = document.getElementById(id);
    if (e) e.textContent = (v === undefined || v === null || v === '') ? '—' : v;
  };
  put('idc_pc',      live ? (s.pc || '（电脑端未配置）') : miss);
  put('idc_srvname', live ? (s.srvname || s.name || '') : '');
  put('idc_app',     live ? ((s.app || '') + (s.prod ? '（' + s.prod + '）' : '')) : '');
  put('idc_inst',    live ? (s.inst || '（电脑端未配置）') : '');
  put('idc_ident',   live ? (s.ident || '') : '');
  const lbl = document.getElementById('lbl_myid');
  if (lbl) lbl.textContent = (typeof MY_ID !== 'undefined' && MY_ID) ? MY_ID : '—';
}

function buildIdCard(){
  if (!el.netpage || document.getElementById('idcard_fs')) return;
  const body = el.netpage.querySelector('.nbody') || el.netpage;
  const fs = document.createElement('fieldset');
  fs.id = 'idcard_fs';
  fs.innerHTML =
    '<legend>本机身份</legend>'
    + '<div class="row"><span>电脑号</span><b id="idc_pc" class="diagv">—</b></div>'
    + '<div class="row"><span>电脑名</span><b id="idc_srvname" class="diagv">—</b></div>'
    + '<div class="row"><span>软件</span><b id="idc_app" class="diagv">—</b></div>'
    + '<div class="row"><span>实例号（软件号）</span><b id="idc_inst" class="diagv">—</b></div>'
    + '<div class="row"><span>点名身份</span><b id="idc_ident" class="diagv">—</b></div>'
    + '<div class="row"><span>本网页 ID</span><b id="lbl_myid" class="diagv"></b></div>'
    + '<div class="row" style="gap:6px; align-items:center;">'
    + '<label>昵称</label>'
    + '<input id="in_nick" maxlength="40" placeholder="选填，如：手机" style="flex:1; min-width:0;">'
    + '<button id="btn_nicksave" style="flex:0 0 auto;">保存</button>'
    + '<span id="nick_flash" class="hint"></span></div>'
    + '<div class="hint" style="margin:4px 0 0;">前五行来自电脑端设置（设置→本机身份），改那边这里跟着变；「点名身份」就是别人喊你时写的地址。「本网页 ID」只代表这个浏览器页面，与点名无关。</div>';
  body.insertBefore(fs, body.firstChild);
  renderIdCard();
  const inp = document.getElementById('in_nick');
  if (inp) inp.value = nickGet();
  const btn = document.getElementById('btn_nicksave');
  if (btn) btn.onclick = () => {
    nickSet(inp.value);
    const f = document.getElementById('nick_flash');
    if (f){ f.textContent = '已保存'; f.style.color = 'var(--green)';
      setTimeout(() => { if (f.textContent === '已保存') f.textContent = ''; }, 2500); }
    try { if (S.onLine && typeof cliLogin === 'function') cliLogin('改昵称'); } catch(e){}
  };
  const fs2 = document.createElement('fieldset');
  fs2.id = 'cache_fs';
  fs2.innerHTML = '<legend>缓存</legend>'
    + '<div class="row"><button id="btn_cache_mgr" style="flex:1;">缓存管理</button></div>';
  body.appendChild(fs2);
  const cmgr = document.getElementById('btn_cache_mgr');
  if (cmgr) cmgr.onclick = () => {
    try {
      if (typeof window.cvEnsure === 'function') window.cvEnsure();
      if (typeof window.cvOpenCache === 'function') window.cvOpenCache();
      el.netpage.classList.remove('on');
    } catch(e){}
  };
}
buildIdCard();
/* 打开小账本查看器公共出口——唯一调用方＝抽屉一级入口（btn_lb_drawer）。 */
function lbOpenViewer(){
  try {
    if (typeof window.cvEnsure === 'function') window.cvEnsure();
    if (typeof window.cvOpen === 'function') window.cvOpen();
    el.netpage.classList.remove('on');
  } catch(e){}
}
(function(){
  const d = document.getElementById('btn_lb_drawer');
  if (d) d.onclick = () => { drawerClose(); lbOpenViewer(); };
})();
function renderToday(){
  const b = NET.days[netDay()] || {rx:0, tx:0, rxn:0, txn:0};
  el.today.textContent = '今日  收 ' + fmtBytes(b.rx) + '·' + (b.rxn||0)
                       + ' 条   发 ' + fmtBytes(b.tx) + '·' + (b.txn||0)
                       + ' 条';
}
function renderNetHist(){
  const tb = el.tnet.querySelector('tbody');
  tb.innerHTML = '';
  const keep = Math.max(1, parseInt(CFG.stats_keep) || 10);
  const ks = Object.keys(NET.days).sort().reverse().slice(0, keep);
  for (const k of ks){
    const b = NET.days[k] || {};
    const tr = document.createElement('tr');
    tr.innerHTML = '<td>' + k + '</td><td class="num">'
      + fmtBytes(b.rx || 0) + '</td><td class="num">' + (b.rxn || 0)
      + '</td><td class="num">' + fmtBytes(b.tx || 0)
      + '</td><td class="num">' + (b.txn || 0) + '</td>';
    tb.appendChild(tr);
  }
}
setInterval(renderToday, 2000);
setInterval(statsFlush, 30000);
window.addEventListener('beforeunload', () => { statsFlush(); saveSrvs(); });

/* ================= 启动 ================= */

renderVer();                     /* 1.xx：统一版本号（三处同步） */
