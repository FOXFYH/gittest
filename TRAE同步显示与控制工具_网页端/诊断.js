'use strict';
const MODEL_UNK = '（模型未知）';   // 模型读不到时的占位显示
function syncModel(cur){
  if (S.model_busy) return;
  const ph = el.model.querySelector('option[data-unk]');
  if (!cur){
    if (!ph){
      const o = document.createElement('option');
      o.value = MODEL_UNK; o.textContent = MODEL_UNK;
      o.dataset.unk = '1';
      el.model.insertBefore(o, el.model.firstChild);
    }
    if (el.model.value !== MODEL_UNK) el.model.value = MODEL_UNK;
    return;
  }
  if (ph) ph.remove();               // 有真值了：撤占位
  if (el.model.value === cur) return;
  let found = false;
  for (const [disp, name] of Object.entries(S.model_map))
    if (name === cur){ el.model.value = disp; found = true; break; }
  if (!found){                                // 列表未到：临时占位
    const o = document.createElement('option');
    o.value = cur; o.textContent = cur;
    el.model.appendChild(o);
    el.model.value = cur;
    S.model_map[cur] = cur;
  }
}
/* 锚定会话模型显示：以按 sid 模型映射（S.modelsBySid）为主，绝不串别人模型；
   统一来源（modelsBySid）与 DOM 采集值（modelsDomBySid）不一致时两个值交替跳动，直到一致。 */
function anchorFullSid(snap){
  try {
    const s = snap || S.snap || {};
    const cv = s.convs || [];
    if (S.anchorSid) {
      for (const r of cv) {
        if (r && r[0] === 'c'
            && (typeof _行稳定 === 'function' ? _行稳定(r) : '') === S.anchorSid)
          return String(r[4] || '');
      }
    }
    if (S.anchorFull) return String(S.anchorFull);
  } catch(e){}
  return String(S.anchorFull || '') || '';
}
function _modelByUid(mp, sid){
  if (!mp) return '';
  if (sid && typeof mp[sid] === 'string' && mp[sid].trim()) return mp[sid].trim();
  const uid = sid ? String(sid).slice(0, 4) : '';
  if (uid.length === 4) {
    for (const k of Object.keys(mp)) {
      if (String(k).slice(0, 4) === uid && String(mp[k] || '').trim())
        return String(mp[k]).trim();
    }
  }
  return '';
}
function anchorModelName(snap){
  try {
    const s = snap || S.snap || {};
    const sid = anchorFullSid(s);
    const a = _modelByUid(S.modelsBySid || {}, sid || (S.anchorSid || ''));
    if (a) return a;
    let deskSid = String(s.selSid || '');
    if (!deskSid) {
      for (const r of (s.convs || [])) {
        if (r && r[0] === 'c' && r[2]) { deskSid = String(r[4] || ''); break; }
      }
    }
    if (s.model && (!sid || (deskSid && deskSid === sid))) return String(s.model || '');
  } catch(e){}
  return '';
}
function anchorDomModel(snap){
  try {
    const s = snap || S.snap || {};
    const sid = anchorFullSid(s);
    const b = _modelByUid(S.modelsDomBySid || {}, sid || (S.anchorSid || ''));
    return b || '';
  } catch(e){}
  return '';
}
function refreshAnchorModel(){
  try {
    if (!S || !el || !el.model) return;
    const a = anchorModelName(), b = anchorDomModel();
    const mis = !!(a && b && a !== b);
    if (mis && !S.model_busy){
      if (!S._modelBlinkT){
        S._modelBlinkOn = false;
        S._modelBlinkT = setInterval(() => {
          try {
            if (S.model_busy) return;
            const x = anchorModelName(), y = anchorDomModel();
            if (!(x && y && x !== y)){ refreshAnchorModel(); return; }
            S._modelBlinkOn = !S._modelBlinkOn;
            syncModel(S._modelBlinkOn ? y : x);
          } catch(e){}
        }, 800);
      }
      S._modelBlinkOn = !S._modelBlinkOn;
      syncModel(S._modelBlinkOn ? b : a);
      el.model.style.color = '#c62828';
      el.model.title = '模型来源不一致：统一来源「' + a + '」／采集「' + b
        + '」交替显示，一致后自动恢复';
      return;
    }
    if (S._modelBlinkT){ clearInterval(S._modelBlinkT); S._modelBlinkT = null; }
    el.model.style.color = '';
    el.model.title = '';
    syncModel(a);
  } catch(e){}
}
/* 2.470：MAX 开关已移入 ☆ 收藏弹窗内逐模型操作（顶栏 MAX 钮已撤），
   本文件不再有顶栏 MAX 状态钮的同步函数。 */

/* ================= 连接 / 事件流 ================= */

let ws = null, reconnectTimer = null;
let helloTimer = null, helloTries = 0, gotHello = false;

/* ========== 1.xx：连接诊断（网络页） ==========
   目的：不知道「一直连接中」是我这头死了还是服务端那头死了。
   记录断线/出错/收到服务端回应，网络页据此判定本端↔服务端两侧状态。 */
const DIAG = {reconn: 0, reconnActive: false, err: 0, testAt: 0, testOk: false, log: []};
function diagLog(txt, cls){
  DIAG.log.push({t: Date.now(), txt: txt, cls: cls || ''});
  if (DIAG.log.length > 60) DIAG.log.shift();   // 8→60，够看清一整轮故障过程
  if (el && el.diag_log) diagRender();
}
function diagTest(){                        // 测服务器：发 hello，5s 内等回应
  DIAG.testAt = Date.now(); DIAG.testOk = false;
  diagLog('测试：已发送 hello，等 5 秒回应…', 'dim');
  try { sendJson({t: 'hello'}); } catch(e){}
  setTimeout(() => {
    if (DIAG.testOk) diagLog('测试：收到服务器回应 ✓', 'ok');
    else diagLog('测试：5 秒内无回应 ✗（服务端未启动？频道不符？）', 'bad');
    DIAG.testAt = 0;
  }, 5000);
}
function diagRender(){
  if (!el.diag_ws) return;
  /* 频道（v1.50：标注主/副） */
  const ch = (typeof chanGet === 'function') ? chanGet() : '';
  const selM = (typeof curSel === 'function') ? curSel() : 'main';
  el.diag_chan.textContent = ch ? (selM === 'backup' ? '副' : '主') + ':' + ch.slice(-2) : '未设置';
  if (S.onLine){ el.diag_ws.textContent = '✅ 已连上中转';
    el.diag_ws.style.color = '#1a7f37'; }
  else if (S.srvLost){
    el.diag_ws.textContent = '⚠ 服务器失联中…（距上次回应 '
      + (S.lastSrv ? Math.round((Date.now() - S.lastSrv) / 1000) : '?') + 's）';
    el.diag_ws.style.color = '#b26a00'; }
  else if (S.failStreak >= FAIL_ALERT){
    el.diag_ws.textContent = '❌ 连不上中转（已连续 ' + S.failStreak + ' 次）';
    el.diag_ws.style.color = '#c62828'; }
  else if (S.wsOpenAt){ el.diag_ws.textContent = '❌ 已断开 · 重连中';
    el.diag_ws.style.color = '#c62828'; }
  else { el.diag_ws.textContent = '⏳ 连接中…';
    el.diag_ws.style.color = '#b26a00'; }
  const _fox = String(S.curSid || '').trim();
  el.diag_ws.textContent += _fox ? (' · 本服 FOX 号:' + _fox) : ' · 本服号未定';
  /* 电脑端回应（1.59：两级判定，别把网络抖动当故障） */
  const srvGap = S.lastSrv ? Date.now() - S.lastSrv : -1;
  if (S.lastSrv && srvGap < SRV_IDLE_MS){
    el.diag_srv.textContent = '✅ 正常（' + (SRV_IDLE_MS / 1000) + 's 内收到）';
    el.diag_srv.style.color = '#1a7f37';
    el.diag_last.textContent = new Date(S.lastSrv).toLocaleTimeString();
  } else if (S.lastSrv && srvGap < SRV_DEAD_MS){
    el.diag_srv.textContent = '⚠ ' + Math.round(srvGap / 1000)
      + 's 无新消息（抖动/后台，再等等）';
    el.diag_srv.style.color = '#b26a00';
    el.diag_last.textContent = new Date(S.lastSrv).toLocaleTimeString();
  } else if (S.lastSrv){
    el.diag_srv.textContent = '· ' + Math.round(srvGap / 1000)
      + 's 无新消息（静默属正常；发动作 20s 无回音才算异常）';
    el.diag_srv.style.color = '#8a98a6';
    el.diag_last.textContent = new Date(S.lastSrv).toLocaleTimeString();
  } else {
    el.diag_srv.textContent = '⏳ 尚未收到';
    el.diag_srv.style.color = '#888';
    el.diag_last.textContent = '—';
  }
  el.diag_cnt.textContent = DIAG.reconn + ' 次 / ' + DIAG.err + ' 次';
  /* 日志 */
  /* 日志：数据留 60 条（复制可取全量），面板只铺最近 25 条免得滚动太长 */
  const _seen = DIAG.log.slice(-25);
  el.diag_log.innerHTML =
    (DIAG.log.length > _seen.length
      ? '<div class="dim">… 面板仅显示最近 25 条（共 ' + DIAG.log.length
        + ' 条；点「📋 复制诊断信息」可取全量）</div>'
      : '')
    + (_seen.map(l =>
        '<div class="' + (l.cls || '') + '">'
        + new Date(l.t).toLocaleTimeString() + '  ' + l.txt + '</div>').join('')
       || '<div class="dim">（暂无事件）</div>');
}
setInterval(diagRender, 1000);

/* ========== 1.xx：版本号单源——只改这里，地址栏/标题栏/菜单栏与
   说明行同步更新（APP_NAME / VER） ========== */
const APP_NAME = 'TRAE远程';
const VER = '2.487';
try {
  localStorage.setItem('trae_webm_ver_seen', VER);
} catch(e){}
