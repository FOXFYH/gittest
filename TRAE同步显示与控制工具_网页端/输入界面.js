'use strict';
/* ===== 2.261（老板令）：横幅＝切换过程唯一提醒 =====
   S.banner={text,ts} 由 setBanner() 写入，renderState() 以最高优先级显示；
   文案已含会话名则原样，否则统一追加「 · 会话名」——任何状态都不许丢会话名。
   ⑤「核对成功」要等补发消息全部渲染完（600ms 无重画）再落，60 秒兜底强制落。 */
function setBanner(text){
  const t = String(text == null ? '' : text).trim();
  clearTimeout(S.bannerClearT);
  S.banner = t ? {text: t, ts: Date.now()} : null;
  try { renderState(S.snap || {}); } catch(e){}
}
/* 横幅到点自动收起（仅当仍是同一文案，不误清后续新状态） */
function clearBannerLater(text, ms){
  clearTimeout(S.bannerClearT);
  S.bannerClearT = setTimeout(function(){
    if (S.banner && S.banner.text === text) setBanner('');
  }, ms || 0);
}
function _bannerLine(){
  const t = String((S.banner && S.banner.text) || '');
  if (!t) return '';
  const ct = (typeof curTitle === 'function' ? String(curTitle() || '') : '').trim();
  if (!ct || t.indexOf(ct) >= 0) return t;
  return t + ' · ' + ct;
}
/* vack stage2 到达：不立刻显示「核对成功」，等补发渲染静默 600ms / 60 秒兜底 */
let _bannerPendTimer = 0;
function bannerPendSuccess(){
  S.bannerPending = '核对完成';
  S.bannerPendAt = Date.now();
  S.bannerPendSeen = Date.now();
  S.bannerPendTick = S.renderTick | 0;
  /* 2026-12-08（老板状态机）：清单已到 ⇒ 只显示「核对中」，绝不再写「切换成功，正核对…」 */
  if (!(S.banner && /^核对中/.test(S.banner.text || ''))) setBanner('核对中');
  if (!_bannerPendTimer) _bannerPendTimer = setInterval(_bannerPendStep, 200);
}
function _bannerPendStep(){
  if (!S.bannerPending){
    if (_bannerPendTimer){ clearInterval(_bannerPendTimer); _bannerPendTimer = 0; }
    return;
  }
  const now = Date.now();
  const tick = S.renderTick | 0;
  /* 老板 2026-12-09：「正在核对」至少显示 2 秒——未满 2 秒绝不落结果，只刷基线。 */
  if (now - S.bannerPendAt < 2000){
    if (S.switch_pend && S.switch_pend.need && S.switch_pend.need.length){
      S.bannerPendSeen = now;
    } else if (tick !== S.bannerPendTick){
      S.bannerPendTick = tick; S.bannerPendSeen = now;
    }
    return;
  }
  /* 差额补发在途（sp.need 非空）：继续等实体帧，但最多 3 秒就落结果——
     注意 sp.need 是数组：空数组也 truthy，必须看 length。 */
  if (S.switch_pend && S.switch_pend.need && S.switch_pend.need.length){
    S.bannerPendTick = tick; S.bannerPendSeen = now;
    if (now - S.bannerPendAt >= 3000){ _bannerPendLand(); return; }
  } else if (tick !== S.bannerPendTick){
    S.bannerPendTick = tick; S.bannerPendSeen = now;
  } else if (now - S.bannerPendSeen >= 600){
    _bannerPendLand(); return;
  }
  if (now - S.bannerPendAt >= 8000) _bannerPendLand();    /* 8 秒兜底强制落 */
}
function _bannerPendLand(){
  if (_bannerPendTimer){ clearInterval(_bannerPendTimer); _bannerPendTimer = 0; }
  S.bannerPending = '';
  S.vchkStage2 = false;
  try { if (typeof LB === 'object' && LB){ LB.vchkOpen = 0; LB.vchkEndAt = 0; } } catch(e){}
  /* 老板 2026-12-09：结果只认【服务器写在清单上的信号】result='need'/'same'，
     手机不再自行按 need 数量判断。付费：need →「补了 X.X KB」；same →「无需增补」。 */
  const _res = (String(S.vchkResult || '') === 'need')
    ? ('补了 ' + ((S.vchkBytes || 0) / 1024).toFixed(1) + ' KB')
    : '无需增补';
  /* 老板 2026-12-09：结果至少显示 4 秒（≥2 秒下限），绝不 0.5 秒闪没。 */
  try { if (S.switch_pend) S.switch_pend.gotResult = 1; } catch(e){}
  setBanner(_res);
  clearBannerLater(_res, 4000);
}
/* 2.64：手势窗口——只有真实人类输入（触屏滑动 / 滚轮 / 按键）之后的短时间内，
   滚动才被当作「人滚的」。程序化滚动（innerHTML='' 把 scrollTop 夹回 0、
   scrollTop=savedTop、fprog）**不产生手势事件**，因而不可能被误判成
   「用户上翻找历史」——根治「切会话自动跳顶 + 进全屏 + 拉历史」。 */
var lastGestureAt = 0;
function markGesture(){ lastGestureAt = Date.now(); }
function clearGesture(){ lastGestureAt = 0; }
const GESTURE_WINDOW_MS = 1200;     // 一次手势后允许继续判定滚动的时长（覆盖惯性滑动）
function fprog(to){                 // 程序化滚动：静默期内不参与判定
  fLockUntil = Date.now() + 450;
  clearGesture();                   // 2.64：程序滚动 → 立刻作废手势窗口
  el.msgs.scrollTop = to;
}
/* 1.21：点输入框 → 手机键盘弹出 → 窗口 resize，#msgs 可视高度骤缩
   使距底距离瞬间超过进入门槛 → 被误判「在找历史」进了全屏、输入行
   被藏掉、根本无法打字。修复：① resize（键盘弹出/收起）静默 800ms；
   ② 输入框/文本域聚焦（正在打字）时不自动进全屏。 */
window.addEventListener('resize', () => {
  fLockUntil = Date.now() + 800;
});
function fTyping(){
  const ae = document.activeElement;
  return !!ae && (ae.tagName === 'TEXTAREA' || ae.tagName === 'INPUT');
}
/* 2.49：上滑到顶且已无更早记录时的提示（3 秒节流，避免滚动事件刷屏） */
function histEndFlash(){
  const now = Date.now();
  if (now - (S.histEndFlashT || 0) < 3000) return;
  S.histEndFlashT = now;
  flash('已经是最早记录了', 'var(--gray)', 2500);
}
function enterFmsg(){
  if (document.body.classList.contains('fmsg')) return;
  const m = el.msgs;
  const before = m.scrollTop, prevCH = m.clientHeight;
  document.body.classList.add('fmsg');
  /* 布局收窄后 #msgs 变高，补滚同高差保持视野不动（dist 不突变） */
  requestAnimationFrame(() => {
    fprog(before + Math.max(0, m.clientHeight - prevCH));
  });
  /* 1.72：进全屏不再弹 0.5s 悬浮窗/顶栏 flash——顶部 #fbar 横幅
     已常驻提示状态，避免两处重复提醒（用户要求只留横幅） */
}
function exitFmsg(){
  if (!document.body.classList.contains('fmsg')) return;
  document.body.classList.remove('fmsg');
  requestAnimationFrame(() => fprog(el.msgs.scrollHeight));
}
el.fexit.onclick = exitFmsg;
el.msgs.addEventListener('scroll', () => {
  if (Date.now() < fLockUntil) return;      // 1.19：程序滚动静默期
  /* 2.312（老板 2026-11-25 22:25 令「滑动就该灭灯，别等切换」）：
     灭灯信号只认「人手滚动」，但**不受切换/直播等待态影响**——旧代码在
     switch_pend/livePend 期间整段 return，一旦等待态卡住，怎么滑都不发灭灯
     （＝必须切换才灭）。手势窗已保证不是程序滚动，故此处先发信号。 */
  const human = (Date.now() - lastGestureAt) <= GESTURE_WINDOW_MS;
  if (human){
    /* 2.25：上下翻滚=真实人类操作 → actSend('scroll')。
       是否真发由统一闸门决定（3 秒节流 / 仅当前选中会话 / 橙灯才发）。 */
    actSend('scroll');
  }
  /* 2.64：切会话/直播等待在途——其余滚动判定（进全屏/拉历史）照旧一律不做。 */
  if (S.switch_pend || S.livePend) return;
  if (!human) return;
  if (fTyping()) return;                    // 1.21：正在打字不进全屏
  const m = el.msgs;
  const dist = m.scrollHeight - m.scrollTop - m.clientHeight;
  /* 2.49（本专项·本地会话账本移植·阶段五）：接近顶部 → 从账本向前补拉更早历史，
     每次 4 条；服务端回 end / 游标不再前进 → 判到底，不再空转（防死循环）。 */
  if (m.scrollTop < 60 && !S.histLoadingPrev && S.histConv){
    /* 2.321（老板 2026-11-26 08:36 令）：上滑到顶才允许拉历史，且一律按
       「已掌握的 ID」向服务端要缺额（只回更早缺行，每次 4 条）；不再用
       seq 游标、不再整段重建。空回/同锚重复＝到底。 */
    if (S.histEnd){
      histEndFlash();
    } else if (!reqOlder(S.histConv, 4)){
      S.histEnd = true;
      histEndFlash();
    } else {
      flash('\u23f3 正在取回历史记录\u2026', 'var(--blue)', 4000);
    }
  }
  /* 1.20：全屏内绝不自动退出——退出只有两个途径：点「↓ 回到
     最新」、切换会话。手指怎么滑都不退（鬼打墙根因）。
     进入门槛降为 0.6 屏：一开始往上找历史就进全屏，
     不必猛甩突破（用户原话：发现我在找历史就自动进）。 */
  if (!document.body.classList.contains('fmsg')
      && dist > m.clientHeight * 0.6
      && m.scrollHeight > m.clientHeight * 1.6){
    enterFmsg();
  }
});
/* 2.64：手势来源监听——只有这几种【真实人类输入】才开手势窗口，程序滚动不会。
   touchmove 覆盖触屏拖动（含持续拖动不断续期）；wheel 覆盖桌面/触控板滚轮；
   keydown 覆盖键盘翻页（空格/方向键等）。
   2.312：触屏/滚轮一起手就顺手发一次灭灯信号——短会话没有可滚空间、
   scroll 事件根本不触发，旧逻辑就永远不发（老板「怎么滑都不灭」的另一半）。
   actSend 自带 3 秒全局 / 同会话 60 秒节流，多调几次也不会多发。 */
function _mgAct(){ markGesture(); actSend('scroll'); }
el.msgs.addEventListener('touchmove', _mgAct, {passive: true});
el.msgs.addEventListener('wheel', _mgAct, {passive: true});
document.addEventListener('keydown', markGesture);
/* 1.24：Q 弹退出全屏——用户最常用的回底方式是「滑回最新」，到底
   后浏览器出现 Q 弹（overscroll 回弹）说明人已经到底还想继续。
   实现：全屏下在距底 ≤4px 处继续向上快拽（触屏 dy<-24px / 滚轮
   deltaY>0）即判定触底回弹 → 退出全屏回正常界面，比点按钮顺手。
   （触屏向上滑=滚向底部；到底后继续上拽才是 Q 弹，反向不会误触） */
var fTouchY = 0, fAtBottom = false;
el.msgs.addEventListener('touchstart', e => {
  fTouchY = e.touches[0].clientY;
  fAtBottom = el.msgs.scrollHeight - el.msgs.scrollTop
              - el.msgs.clientHeight < 4;
}, {passive: true});
el.msgs.addEventListener('touchmove', e => {
  if (!fAtBottom || Date.now() < fLockUntil) return;
  if (!document.body.classList.contains('fmsg')){
    fAtBottom = false;
    return;
  }
  if (e.touches[0].clientY - fTouchY < -24){   // 到底后继续上拽
    fAtBottom = false;
    exitFmsg();
    flash('已回到最新', 'var(--green)', 500);
  }
}, {passive: true});
el.msgs.addEventListener('wheel', e => {
  if (!document.body.classList.contains('fmsg')) return;
  if (Date.now() < fLockUntil) return;
  const m = el.msgs;
  if (e.deltaY > 0 && m.scrollHeight - m.scrollTop - m.clientHeight < 4){
    exitFmsg();
    flash('已回到最新', 'var(--green)', 500);
  }
}, {passive: true});

function setSendBtn(stop, enabled){       // 单按钮：发送 ⇄ 停止
  el.send.textContent = stop ? '停止' : '发送';
  el.send.classList.toggle('stopmode', stop);
  el.send.disabled = !enabled;
}
function refreshSendBtn(){               // 1.01：生成中打字 → 插话三态
  el.send.classList.remove('intermode');
  if (S.inputBusy){                      // 2.46：后台借框占用中——禁用发送
    el.send.textContent = '借用中';
    el.send.classList.remove('stopmode');
    el.send.disabled = true;
    return;
  }
  /* 2.106（B·老板 17:26）：本地闸门撤除——不再以 S.ready（online＝「发送键在不在
     DOM」的瞬态量）禁用发送。未就绪只「提示」、由执行侧（服务端动作队列）最终判定，
     见 renderState 的连续性门槛分支。 */
  if (S.gen && el.ent.value.trim()){     // 生成中打字：橙色插话
    el.send.textContent = '插话';
    el.send.classList.remove('stopmode');
    el.send.classList.add('intermode');
    el.send.disabled = false;
  } else {
    setSendBtn(S.gen, true);             // 生成中=停止；空闲=发送
  }
}

/* 1.62：撤回后把被撤回的话回填本端输入框。TRAE 把那条话放回它自己的
   输入框后，快照 inputText 才会带上它；不赌单次时机，改为「撤回发起后
   60 秒内，一旦快照读到输入框有字就回填一次」。本端输入框已有字时不
   覆盖（用户可能正在改），只在全屏（看不到输入行）时额外吐司告知。 */
function revertRefill(snap){
  if (!S.revertPend) return;
  if (Date.now() - S.revertPend > 60000){ S.revertPend = 0; return; }
  const t = ((snap && snap.inputText) || '').trim();
  if (!t) return;
  S.revertPend = 0;
  /* 2.138（老板 2026-10-26 23:23）：撤回也只取回带 DID 的人类原话；clean 走 copyPlain，
     DID／时间／方括号系统前缀／专属词三段／FOX 标记一并剥净（发送时会重拼）。 */
  if (!hasUserDid(t)){
    flash('撤回的这条没有 DID，不是可锚定的人类原话，已跳过回填', 'var(--red)', 5000);
    return;
  }
  const clean = copyPlain(t, true);
  if (!el.ent.value.trim()){
    el.ent.value = clean;
    refreshSendBtn();
  } else {
    /* 2.164：框里已有字就不覆盖（用户可能在改），但也不许留着尾巴——
       就地净化一次（DID 头 ＋ 四段/FOX 标记）；没标记时一个字不动。
       TR-05(b)：上一次回退带进来的脏值正占着框，旧实现直接跳过 → 脏值一直留着。 */
    const cur = el.ent.value;
    const fixed = (typeof foxCleanTake === "function") ? foxCleanTake(cur) : foxStripTail(stripHeadDid(cur));
    if (fixed !== cur){
      el.ent.value = fixed;
      refreshSendBtn();
    }
  }
  const pv = clean.length > 40 ? clean.slice(0, 40) + '…' : clean;
  flash('↩ 已撤回并取回：' + pv, 'var(--blue)', 6000);
}

/* 2.66：未就绪态分级——用户 2026-10-07：「对面服务器不在线的时候，横幅只会
   显示『TRAE 界面未就绪』，不够准确」。原实现只要 snap.online 为假就一律写
   这一句，把「服务端（电脑上的程序）没在跑」也归成了「界面未就绪」。现按
   真实原因分四档：
     · 本端连不上中转频道 → 说频道问题（与本机网络/中继有关，与服务端无关）；
     · 未选服务端 → 提示去会话列表选一台；
     · 选中的服务端最近无任何来向消息（> SRV_DEAD_MS，或名册里从没听过它）
       → 判定「服务端失联」并写明失联秒数/从未上线；
     · 服务端消息新鲜（在跑）但 TRAE 没连上 → 「服务端在线，但原版 TRAE
       没在调试端口上运行」（端口优先取 S.servers[cur].port / S.port，兜底 9599）。
   判据 S.servers[cur].ts＝该服务端最后一次来向消息时刻（regSrv 每收必刷）。 */
function notReadyState(){
  if (!S.onLine)
    return {txt: '未连上中转频道，正在重连…', col: 'var(--orange)'};
  if (!S.cur)
    return {txt: '未选择服务端（请点左上角 ☰ 打开会话列表选一台）', col: 'var(--gray)'};
  const s = S.servers[S.cur];
  const ts = (s && s.ts) || 0;
  if (!ts)
    return {txt: '⛔ 服务端失联：「' + S.cur + '」从未上线（没收到过心跳）——电脑上的服务端程序没在跑或断网', col: 'var(--red)'};
  const gap = Date.now() - ts;
  if (gap > SRV_DEAD_MS)
    return {txt: '⛔ 服务端「' + S.cur + '」已失联（' + Math.round(gap / 1000) + ' 秒无心跳）——电脑上的服务端程序没在跑或断网', col: 'var(--red)'};
  /* 服务端心跳新鲜，但原版 TRAE 没在调试端口上跑 */
  const ss = s || {};
  const inst = ss.inst ? (' · ' + ss.inst) : '';
  const port = parseInt(S.port || ss.port || 0) || 9599;
  return {txt: '⚠ 服务端在线（' + S.cur + inst + '），但原版 TRAE 没在调试端口 ' + port + ' 上运行', col: 'var(--orange)'};
}
let _nrTxt = '';            /* 2.66：最近一次写入的「未就绪」文案（防抢一次性提示） */
let _stTxt = '';            /* 2.106：最近一次 renderState 写入的状态栏文案——供定期复核（防抢一次性提示） */
/* 2.106（B·老板 17:26）：未就绪「连续性门槛」——online=false 连续满此值才提示
   （参考同项目 LOGIN_WARN_MS），避免「重渲/切会话/遮罩」单拍瞬态闪烁误报。 */
/* 2.106：选中的服务端是否「久无来向消息」（> SRV_DEAD_MS，或从没听过它）——真离线，
   非瞬态；用于把「UI 未就绪」（走连续性门槛）与「服务端不在线」区分开。 */
function _srvDead(){
  const s = S.servers[S.cur];
  const ts = (s && s.ts) || 0;
  return !ts || Date.now() - ts > SRV_DEAD_MS;
}
/* 2.199（ST 0019）：取「当前会话」的思维灯——精确锚定，取不到即闲置（''）。
   锚定：有终身号 S.anchorSid 时按稳定键精确匹配；锚点暂不在快照里按锚定显示名
   精确匹配；未锚定取快照「选中」行（r[2]）。灯源：convs_full 同会话 status.light
   优先（busy/unread/fail/stop），旧裸帧回退 convs 'c' 行 r[3]（run/fail/stop，
   run 归一为 busy）。绝不拿会话列表第一行顶替——匹配不到就返回 ''。 */
function _curConvLight(){
  const rows = (S.snap && Array.isArray(S.snap.convs)) ? S.snap.convs : [];
  const cf = (S.snap && Array.isArray(S.snap.convs_full)) ? S.snap.convs_full : [];
  let row = null;
  if (S.anchorSid){
    for (const r of rows)
      if (r && r[0] === 'c' && _行稳定(r) === S.anchorSid){ row = r; break; }
    if (!row){
      const t = (S.anchorTitle || '').trim();
      if (t) for (const r of rows)
        if (r && r[0] === 'c' && r[1] === t){ row = r; break; }
    }
  } else {
    for (const r of rows)
      if (r && r[0] === 'c' && r[2]){ row = r; break; }
  }
  if (!row) return '';                       /* 取不到锚点 → 闲置，禁止首行顶替 */
  const sid = row[4] || '', stable = _行稳定(row);
  /* 老板 2026-12-09：灯只认 sig 单一信号（S.sigLight，按 sid）——「输出中」＝灯的
     第二张皮，纯短路返回；不再从会被 convs 覆盖的 convs_full/convs 取灯。 */
  if (sid && typeof S !== 'undefined' && S.sigLight && S.sigLight[sid] != null){
    const _L = String(S.sigLight[sid] || '');
    return (_L === 'run' ? 'busy' : _L);
  }
  /* 兜底（sig 尚未到达该 sid）：沿用服务器 convs_full/convs 的灯值。 */
  for (const o of cf){
    if (!o) continue;
    if ((sid && o.sid === sid) || (stable && o.stable === stable)){
      const L = (o.status && o.status.light) || '';
      return (L === 'run' ? 'busy' : L);
    }
  }
  const st = row[3] || '';
  return (st === 'run' ? 'busy' : st);
}

function renderState(snap){
  S.gen = false;
  /* 2.480（老板 18:50 报「能正常聊天，却一直挂『TRAE 没在调试端口运行』」）：
     原写法 `!!(snap && snap.online)` 把「字段缺失（undefined）」也当成离线。
     而网页端有两条路径会让 S.snap 暂时没有 online 字段——①`事件总线.js`
     pane 增量帧在 S.snap 不存在时新建 `{msgs,finish,convs}`（无 online）；
     ②切服/重连清空 S.snap 后、snap 帧尚未到达。此时 30 秒门槛一到就误报
     「TRAE 没在 9599 运行」，而服务端采集其实一直正常（实测 9599 页面五要素
     全在、采集巡查 18:59:42 正常）。
     修法：只有**明确拿到布尔值 false** 才计入未就绪计时；字段缺失＝「未知」，
     既不计时也不报这条（真断线仍由「服务端失联」档即时提示，不靠这一档）。 */
  const _onlineRaw = (snap && typeof snap.online === 'boolean') ? snap.online : null;
  const _online = _onlineRaw === true;
  S.ready = _online;
  /* 2.106（B）：online=false 连续性计时——只驱动「提示门槛」，不再作发言闸门。
     2.480：未知（null）一律清零，绝不让「读不到」冒充「离线」。 */
  if (_onlineRaw !== false) S.notReadySince = 0;
  else if (!S.notReadySince) S.notReadySince = Date.now();

  /* 2.261（老板令）：横幅＝切换过程唯一提醒，最高优先级；任何状态都不许丢会话名。
     S.banner={text,ts} 由 setBanner() 写入，_bannerLine() 统一补「 · 会话名」。 */
  const _bl = (typeof _bannerLine === 'function') ? _bannerLine() : '';
  if (_bl){
    el.state.textContent = _bl;
    el.state.style.color = /失败/.test(_bl) ? 'var(--red)'
      : (/核对成功|切换成功/.test(_bl) ? 'var(--green)' : 'var(--blue)');
    refreshSendBtn();
    renderLoginBar(snap);
    _stTxt = el.state.textContent;
    fbarSync();
    return;
  }

  /* 真离线（本端没连中转 / 没选服务端 / 服务端久无响应）——如实即时提示（非瞬态误报）；
     但【不再本地禁发言】（2.106 B）：真离线时发送由 srvNeedOnline 如实拦下（命令不发出）。
     服务端心跳新鲜但 TRAE 未就绪：连续满 5 秒才提示，避开切目标/首帧瞬态。 */
  /* 服务端心跳新鲜但 TRAE 未就绪：连续满 30 秒才提示（2026-12-27 老板令：
     原 5 秒太严，TRAE 生成/切会话/输入框重挂时发送键会短时取不到，5 秒就报＝频繁误报；
     真断线本来就有「服务端失联」即时提示，不靠这一档）。 */
  const _dead = _srvDead();
  const _uiDown = S.onLine && !!S.cur && !_dead
    && S.notReadySince && Date.now() - S.notReadySince >= 30000;
  /* 服务端久无心跳：即使最后一帧 snap.online=true 也要报失联（否则服务端中途
     退出时状态栏会永远停在旧忙闲），故 _srvGone 不受 _online 限制。 */
  const _srvGone = S.onLine && !!S.cur && _dead;
  if ((!_online && (!S.onLine || !S.cur || _uiDown)) || _srvGone){
    const nr = notReadyState();
    _nrTxt = nr.txt; _stTxt = nr.txt;
    el.state.textContent = nr.txt;
    el.state.style.color = nr.col;
    refreshSendBtn();                        // 2.106：不再 setSendBtn(false,false)
    fbarSync();                              // 1.62：全屏状态条跟随
    return;
  }
  _nrTxt = '';
  /* 2.106（C·老板 15:57「横幅四维状态必须准确」）：横幅「忙/闲」原始取数＝snap.sendIdle
     （服务端快照结构无全局「状态灯」字段，会话灯仅在 convs 行 / convs_full 内）；
     ★2.199 起改为「只认当前会话思维灯、不看 sendIdle」，见下段，本条不再单独成立。 */
  /* 2.199（ST 0019·老板 2026-11-19 21:16/21:21）：横幅状态行只认「当前会话」的思维灯，
     不做任何推断——sendIdle 不再参与（留作他用，绝不点亮「输出中」）；锚定不到当前
     会话即「闲置」，禁止拿会话列表首行顶替；输入框残留单独一支，不与忙闲混算。
     灯语汇映射极短词：busy→输出中 / unread→待看 / fail→出错 / stop→已停 / 无灯→闲置。 */
  const _light = (typeof _curConvLight === 'function') ? _curConvLight() : '';
  const _LAMP_TXT = { busy: '输出中', unread: '待看', fail: '出错', stop: '已停' };
  const inp = snap.inputText || '';
  const busy = (_light === 'busy');          // 2.199：仅当前会话灯 busy 才算生成
  if (busy && !inp){                         // 当前会话输出中
    S.gen = true;
    const ct2 = (curTitle() || '').trim();
    el.state.textContent = _LAMP_TXT.busy
      + (ct2 ? ' · ' + (ct2.length > 14 ? ct2.slice(0, 14) + '…' : ct2) : '');
    el.state.style.color = 'var(--orange)';
    refreshSendBtn();                        // 有本地字→插话，无→停止
  } else if (!inp){                          // 无残留：按当前会话灯四态显示
    S.gen = false;
    const ct = (curTitle() || '').trim();
    el.state.textContent = (_LAMP_TXT[_light] || '闲置')
      + (ct ? ' · ' + (ct.length > 14 ? ct.slice(0, 14) + '…' : ct) : '');
    el.state.style.color = _light === 'fail' ? 'var(--red)'
      : _light === 'stop' ? 'var(--gray)'
      : _light === 'unread' ? 'var(--orange)'
      : 'var(--green)';
    setSendBtn(false, true);
  } else {                                   // 输入框有残留字：单独显示，不与忙闲混算
    S.gen = busy;                            // 保留原发送键判定（灯 busy 才算生成）
    el.state.textContent = '输入框待发' + (inp.length > 20 ? '（有残留）'
      : ': ' + inp.slice(0, 18));
    el.state.style.color = 'var(--blue)';
    setSendBtn(false, true);
  }
  /* 2.254（老板 2026-11-24 08:24 令）：删除「可能在重连/界面切换中」提示——
     老板原话「这句话不是我要加的，我也看不懂，根本就不需要」。该字段只是
     界面有无发送按钮，不是网络状态，留着只会误导。 */

  /* 2.67 切换过程状态机：状态栏按在途阶段分档显示真实过程（用户 2026-10-07）。
     2.130（老板 2026-10-24）：撤掉 2.106 的「正在获取「目标」的快照…」等待文案——
     首屏已由本地最新完整存帧同步铺满，不再有获取等待态。 */
  if (S.switch_pend){
    const ph = S.switch_pend.phase || 'switching';
    if (ph === 'connecting'){
      el.state.textContent = '正在连接 WS…';
      el.state.style.color = 'var(--orange)';
    } else if (ph === 'ok'){
      /* 2.118（老板 2026-10-22 09:37）：「切换成功的时候，也要显示一下切换成功，然后
         对话名称，否则我还要等半天都不知道我切换成功到谁了」——与「输出中/输入框待发」
         同口径，成功态后面接当前会话名。 */
      const _okt = (S.switch_pend.title || curTitle() || '').trim();
      el.state.textContent = '切换成功'
        + (_okt ? ' · ' + (_okt.length > 14 ? _okt.slice(0, 14) + '…' : _okt) : '');
      el.state.style.color = 'var(--green)';
    } else if (ph === 'fail'){
      el.state.textContent = '切换失败';
      el.state.style.color = 'var(--red)';
    } else {
      /* 2.130（老板 2026-10-24）：「正在获取「目标」的快照…」整条等待文案删除——
         切会话首屏由本地最新完整存帧同步铺满，有存帧就沿用上面按缓存帧算出的
         真实忙闲；确无该会话存帧（首见会话）才给中性「切换中·名称」。 */
      const _tt = (S.switch_pend.title || curTitle() || '').trim();
      const _f = S.liveFrame;
      if (!(_f && Array.isArray(_f.msgs) && _f.msgs.length)){
        el.state.textContent = '切换中'
          + (_tt ? ' · ' + (_tt.length > 14 ? _tt.slice(0, 14) + '…' : _tt) : '');
        el.state.style.color = 'var(--blue)';
      }
    }
  }
  /* 2.112（Y12·老板：动作已提交却干等无语）：在途动作尚未收到 rcpt accepted ⇒
     状态栏常显「已提交 · 排队中…」（每 5 秒复核循环保证不被快照刷掉）；
     accepted/running/done/fail 一到即由 srvOpAck 推进原四态，本分支自动让位。
     发送消息走的不是 srvOpSend，另按占位卡 state='sending'（已发出、未受理）兜底，
     只在其新鲜期（20s）内提示，之后交回原状态栏，绝不永久占位。 */
  /* 2.226（老板 2026-11-20 19:18「四步感受不到」）：在途动作按【最靠前阶段】
     常显对应文案——已提交→服务器已受理→开始执行，逐级推进；不再 accepted
     一到就回落、也不是永远只写②。发送/插话的占位卡另有同阶段文案，两处同步。 */
  let _qPh = (typeof srvOpStageAny === 'function') ? srvOpStageAny() : '';
  if (!_qPh){
    if (typeof srvOpQueuedPending === 'function' && srvOpQueuedPending()) _qPh = 'queued';
    else if (Array.isArray(S.pending)){
      for (const p of S.pending){
        if (p && p.state === 'sending' && Date.now() - (p.ts || 0) < 20000){ _qPh = 'queued'; break; }
      }
    }
  }
  if (!S.switch_pend && !S.inputBusy && _qPh){
    const _pk = {queued: 'queued', sent: 'queued',
                 accepted: 'accepted', running: 'ack'}[_qPh] || 'queued';
    el.state.textContent = SRV_PHASE[_pk][0];
    el.state.style.color = SRV_PHASE[_pk][1];
  }
  /* 2.46：后台借框占用——置顶提示并禁用发送，挡住人类操作 */
  if (S.inputBusy){
    el.state.textContent = '⏳ ' + S.inputBusy + ' 正在借用输入框，请稍后';
    el.state.style.color = 'var(--orange)';
    setSendBtn(false, false);
  }
  /* 2.301（老板 2026-11-25 19:03 令）：原橙色横幅「当前选中的会话与服务器
     选中的会话不同，思维流暂停」整段撤除——以后不一致提醒只在主界面思维
     气泡里出现（消息渲染.js thinkMismatchNow），横幅不再占位。 */
  /* 2.229（老板 2026-11-20 22:01）：强核对不再有独立大悬浮窗——复用本条顶部
     横幅，临时改文案「核对中」，终态后由 LB.vchkOpen 清位自动恢复原四态文案。
     2.233（老板 2026-11-20 23:07）：只写「核对中」三个字等于没替换——必须带
     上正在核对哪个会话，与「输出中/切换成功」同口径：`核对中 · 会话名`。
     放在最末＝优先级最高（压过忙闲/四步/切换）；窗口由 账本核对.js 发送时
     登记（LB.vchkOpen/vchkEndAt/vchkTitle），终态或 10 秒兜底自动让位。 */
  try {
    if (typeof LB !== 'undefined' && LB && LB.vchkOpen){
      if (!LB.vchkEndAt || Date.now() < LB.vchkEndAt){
        const _vt = String(LB.vchkTitle || curTitle() || '').trim();
        /* 2.300（老板 2026-11-25 18:53 令）：不许出现裸「核对中」三个字——
           核对的前提是已切到正确会话，必须带会话名，与其他状态同口径。
           取不到会话名时宁可不占横幅（只保留顶栏圆球橙闪），绝不显示
           「核对中」而不说在核对谁。 */
        if (_vt){
          el.state.textContent = '核对中 · '
            + (_vt.length > 14 ? _vt.slice(0, 14) + '…' : _vt);
          el.state.style.color = 'var(--blue)';
        }
      } else {
        LB.vchkOpen = 0; LB.vchkEndAt = 0;
      }
    }
  } catch(e){}
  /* 1.77：未登录异常横幅——1.31 本有此设计，但 el 映射漏挂 loginbar 键，
     横幅从未亮过；现补键修活，并按用户要求加「持续门槛」：
     连续未登录满 60 秒才算确诊（与服务端钉钉报警同一门槛，瞬断不误报）。 */
  renderLoginBar(snap);
  _stTxt = el.state.textContent;             // 2.106：记下本函数刚写的文案，供定期复核/忙闲翻转
  fbarSync();                              // 1.62：全屏状态条镜像 #statebar
}
/* 1.77：未登录横幅判定——60 秒持续门槛 + 每 5 秒复核 */
const LOGIN_WARN_MS = 60000;   /* 连续未登录多久才算确诊（用户定 1 分钟，
                                  与服务端钉钉报警门槛一致） */
function renderLoginBar(snap){
  const bad = !!(S.ready && snap && snap.login === false);
  if (!bad){          /* 登录正常 / 未就绪 / 旧服务端无 login 字段 → 撤条 */
    S.login_lost_since = 0;
    el.loginbar.classList.remove('on');
    return;
  }
  if (!S.login_lost_since) S.login_lost_since = Date.now();
  if (Date.now() - S.login_lost_since < LOGIN_WARN_MS) return;  /* 未满 1 分钟不亮 */
  el.loginbar.textContent = '⚠ TRAE 未登录/登录态丢失（账号区：'
    + (snap.acctText || '空') + '）——发送会失败，请在电脑上重新登录';
  el.loginbar.classList.add('on');
}
setInterval(() => renderLoginBar(S.snap), 5000);   /* 持续复核：满 1 分钟自动亮 */
/* 2.66：状态栏定期复核（2.106 扩充）——服务端静默/离线时没有快照驱动 renderState，
   横幅会一直停在旧文字；且「未就绪连续性门槛」到点、以及「忙→闲」（H6）都需要在
   两次快照之间也能自行翻转。每 5 秒重算一次：仅当「当前横幅正是本函数刚写的那句」
   （＝没有别的一次性提示/错误在显示）时才刷新。 */
setInterval(() => {
  if (!_stTxt || el.state.textContent !== _stTxt) return;
  renderState(S.snap);
}, 5000);

/* ===== 1.15：模型收藏 =====
 * 官方模型列表经常变更（改名/下架），收藏按「模型真名」存
 * localStorage（trae_webm_fav_models），跨服务端通用。有收藏时
 * 下拉只列收藏项 + 当前模型占位；收藏失效标 ⚠ 并弹提醒。 */
/* 2.478：宽容认人——官方同一模型会换大小写（glm-5.3-flash /
   GLM-5.3-Flash）、加版本尾巴（DeepSeek-V4-Pro-Official、step-5-preview），
   且倍率天天变。收藏存的是当时的写法，旧逻辑精确比对就整片标 ⚠。
   favKey() 把名字归一（小写、去空格、去 -official/-preview/-beta 尾巴、
   去尾部倍率），只比「模型身份」；倍率变了照常显示当前值，不判失效。 */
function favKey(s){
  return String(s || '').toLowerCase()
    .replace(/\s+/g, '')
    .replace(/[\d.]+\s*[x×]$/, '')
    .replace(/[-_](official|preview|beta|test|rc|legacy)$/, '')
    .trim();
}

function loadFavs(){
  try { return JSON.parse(localStorage.getItem('trae_webm_fav_models')
    || '[]') || []; } catch(e){ return []; }
}
S.favs = loadFavs();            // 1.15：启动即载入收藏（localStorage）
function saveFavs(a){
  S.favs = a;
  try { localStorage.setItem('trae_webm_fav_models', JSON.stringify(a)); }
  catch(e){}
}
function modelDisp(e){          // e=[name,trail,restricted] → 下拉显示文本
  return e[0] + (e[1] ? ' ' + e[1] : '') + (e[2] ? '（受限）' : '');
}

function rebuildModelOptions(){
  /* 按收藏规则重建模型下拉（models 事件 / 收藏变更时调用） */
  const entries = S.models_full || [];
  const names = new Set(entries.map(e => e[0]));
  S.model_names = names;
  const cur = (typeof anchorModelName === 'function') ? anchorModelName() : (S.snap.model || '');
  const favs = S.favs || [];
  const items = [];             // [disp, name, dead]
  if (!favs.length){            // 无收藏：官方全量（原行为）
    for (const e of entries) items.push([modelDisp(e), e[0], false]);
  } else {
    const inList = new Set();
    for (const fn of favs){     // 收藏按收藏顺序列出
      /* 2.478：先精确、再按 favKey 归一比对。命中即用官方当前写法 e[0]——
         倍率由 modelDisp 现拼，所以倍率变了这里自动跟着新值显示 */
      const e = entries.find(x => x[0] === fn)
             || entries.find(x => favKey(x[0]) === favKey(fn));
      if (e){ items.push([modelDisp(e), e[0], false]); inList.add(e[0]); }
      else    items.push(['⚠ ' + fn + '（已失效）', fn, true]);
    }
    if (cur && !inList.has(cur)){   // 当前选中的非收藏模型：保留显示
      const e = entries.find(x => x[0] === cur);
      items.push([(e ? modelDisp(e) : cur) + '（当前）', cur, false]);
    }
  }
  el.model.innerHTML = '';
  S.model_map = {};
  for (const [disp, name] of items){
    const o = document.createElement('option');
    o.value = disp; o.textContent = disp;
    el.model.appendChild(o);
    S.model_map[disp] = name;
  }
  if (typeof refreshAnchorModel === 'function') refreshAnchorModel();
  else syncModel(cur);
}

function checkFavInvalid(){
  /* models 事件后核对：收藏不在官方列表 → 弹提醒（每次新失效才提醒） */
  /* v1.54：官方列表为空 ≠ 收藏失效。空列表只说明服务端还没采到模型
     （采集被遮罩吞掉、界面未就绪、或断线重放前）——原实现会把全部收藏
     判成「已失效」并弹提醒，逼用户去删好收藏（2026-09-22 现场：服务端
     重放空列表 → 整页收藏被标 ⚠）。列表为空时直接静默，等真列表到了
     再核。 */
  if (!(S.models_full || []).length){
    S.fav_invalid = [];
    return;
  }
  const names = S.model_names || new Set();
  /* 2.478：双保险——精确名命中，或 favKey 归一后命中，都算有效。
     于是官方换大小写、加 -Official/-Preview 尾巴、调倍率都不会再误判失效 */
  const keys = new Set([...names].map(favKey));
  const inv = (S.favs || []).filter(fn => !names.has(fn) && !keys.has(favKey(fn)));
  const fresh = inv.filter(fn => !S.fav_warned.includes(fn));
  S.fav_invalid = inv;
  if (inv.length){
    S.fav_warned = inv.slice();
    if (fresh.length)
      flash('⚠ 收藏模型已失效：' + fresh.join('、')
        + '（可能被官方改名/下架，请到 ☆ 收藏管理移除）');
  } else if (S.fav_warned.length){
    S.fav_warned = [];          // 失效恢复（官方又加回来了）清提醒标记
  }
}

function renderFavPage(){
  const L = el.favlist;
  L.innerHTML = '';
  const mk = (html, cls) => {
    const d = document.createElement('div');
    d.className = 'frow' + (cls ? ' ' + cls : '');
    d.innerHTML = html;
    return d;
  };
  if (!(S.models_full || []).length){
    L.appendChild(mk('<span class="fname">（尚未获取到官方模型列表，'
      + '连接服务端后会自动加载）</span>', 'empty'));
  }
  const names = new Set((S.models_full || []).map(e => e[0]));
  /* 2.478：与 checkFavInvalid 同口径，避免「提醒说不失效、列表却标死」 */
  const keys = new Set([...names].map(favKey));
  /* 失效收藏：仅点最右侧 ✕ 才移除（点别处不动作） */
  for (const fn of (names.size ? (S.favs || []) : [])){
    if (names.has(fn) || keys.has(favKey(fn))) continue;
    const d = mk('<span class="fmark">⚠ 已失效</span>'
      + '<span class="fname">' + esc(fn) + '</span>'
      + '<span class="fstar" title="点这里移除失效收藏">✕</span>', 'dead');
    const fs = d.querySelector('.fstar');
    if (fs) fs.onclick = (ev) => {
      ev.stopPropagation();
      saveFavs(S.favs.filter(x => x !== fn));
      renderFavPage(); rebuildModelOptions(); checkFavInvalid();
    };
    L.appendChild(d);
  }
  /* 2.470 官方全量模型：
     - 只点行最右侧 ★/☆ 才收藏/取消收藏；
     - 点行其它位置 = 切换为该模型（关弹窗，发 switch_model）；
     - 行内「MAX 开/关」小钮 = 单独开关该模型的 MAX（不动收藏）。 */
  const _cur = (typeof anchorModelName === 'function') ? anchorModelName() : ((S.snap && S.snap.model) || '');
  for (const e of (S.models_full || [])){
    /* 2.478：星标也按 favKey 认——收藏当年存的是旧写法时，不能显示成 ☆（看着像丢了） */
    const fn = e[0], _fk = favKey(fn);
    const on = (S.favs || []).some(x => x === fn || favKey(x) === _fk);
    const support = !!e[4];          /* 第 5 项：该模型是否支持 MAX（model.max_mode） */
    let maxOn = !!e[3];
    let pend = null;
    if (support && S.max_pend && S.max_pend[fn] !== undefined){
      pend = !!S.max_pend[fn];
      if (maxOn === pend){ delete S.max_pend[fn]; pend = null; }  /* 服务端回推已到位 */
    }
    const showOn = (pend !== null) ? pend : maxOn;
    const maxCls = showOn ? ' on' : '';
    const maxTxt = (pend !== null) ? 'MAX…' : (maxOn ? 'MAX 开' : 'MAX 关');
    /* 不支持的模型不放 MAX 小钮（只占位不显示，保持星标靠右对齐） */
    const maxHtml = support
      ? '<span class="fmax' + maxCls + '" title="该模型的 MAX（更大上下文）开关：'
        + '按模型全局保存，点一下开/关">' + maxTxt + '</span>'
      : '';
    const cls = (on ? 'isfav' : '') + (fn === _cur ? ' cur' : '');
    const d = mk('<span class="fname">' + esc(modelDisp(e)) + '</span>'
      + maxHtml
      + '<span class="fstar" title="点这里收藏 / 取消收藏">'
      + (on ? '★' : '☆') + '</span>', cls);
    const fs = d.querySelector('.fstar');
    const fm = d.querySelector('.fmax');
    if (fs) fs.onclick = (ev) => {
      ev.stopPropagation();
      /* 2.478：取消收藏要连旧写法的记录一起删，否则 favKey 仍会认成已收藏、星星点不掉 */
      saveFavs(on ? S.favs.filter(x => x !== fn && favKey(x) !== _fk)
                  : S.favs.concat([fn]));
      renderFavPage(); rebuildModelOptions();
    };
    if (fm && support) fm.onclick = (ev) => {
      ev.stopPropagation();
      if (pend !== null) return;
      if (typeof favToggleMax === 'function') favToggleMax(fn, maxOn);
    };
    d.onclick = () => {
      if (typeof favSwitchModel === 'function') favSwitchModel(fn);
    };
    L.appendChild(d);
  }
}

