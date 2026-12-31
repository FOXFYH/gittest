'use strict';
function pendSig(){
  return S.pending.map(p => p.id + ':' + p.state).join(',');
}

/* 1.27：提问卡指纹——问题文本+选项文案+选中态+主按钮，任一变化
   都要触发重画并解除单选锁 */
function askFp(a){
  if (!a || !a.opts || !a.opts.length) return '';
  return (a.q || '') + '#' + a.opts.map(o =>
    (o.other ? '◇' : '') + (o.t || '') + (o.sel ? '*' : '')
  ).join('|') + '#' + (a.btn || '');
}

/* 2026-12-11（老板令·严格锚定终身号）：当前会话的权威终身号——只认服务端
   下发/服务端会话表反查，绝不按标题猜。取不到返回 ''。 */
function _curUid(){
  try{
    let u = '';
    if (typeof lbUidPick === 'function'){
      u = String(lbUidPick(
        null,
        String((typeof curSid === 'function' ? curSid() : '') || ''),
        String((typeof curTitle === 'function' ? curTitle() : '') || '')) || '');
    }
    /* 2026-12-11（老板令·严格锚定兜底）：会话表还没回填 uid 时，直接读当前
       服务端快照帧自带的「终身号」——建卡/显示/销卡都认它，绝不因 uid 空
       而把卡藏掉或串会话。 */
    if (!u && typeof lbFrameUid === 'function'){
      try { u = String(lbFrameUid(S.snap) || ''); } catch(e){ u = ''; }
    }
    return u;
  }catch(e){}
  return '';
}
function _sidUid(s){
  try{
    if (typeof lbUidPick === 'function'){
      return String(lbUidPick(null, String(s || ''), '') || '');
    }
  }catch(e){}
  return '';
}
/* 2026-12-11（老板令·卡要记全身份）：会话标题（按 sid 从会话表反查）＋
   服务器身份（沿用网页端统一的服务器 tag）。切换服务器时据此把别服的卡挡在外面。 */
function _titleOfSid(sid){
  try{
    const rs = ((S.snap && Array.isArray(S.snap.convs)) ? S.snap.convs : []);
    for (const r of rs){
      if (Array.isArray(r) && String(r[4] || '') === String(sid || ''))
        return String(r[1] || '');
    }
  }catch(e){}
  return '';
}
function _srvTagNow(){
  try{ if (typeof lbSrvTag === 'function') return String(lbSrvTag() || ''); }catch(e){}
  /* 2026-12-18（老板铁律）：服务器标签只认实例号，不拼名字/窗口/端口。 */
  return (typeof srvInstNow === 'function') ? String(srvInstNow() || '') : '';
}

function pendAdd(kind, text, sid){
  if (!text || kind === 'switch') return null;   /* 1.10：切换走提示条，绝不进气泡 */
  /* v2.82（老板口径）：**只有网页版发出的消息才在网页版出占位卡**——判据＝
     正文首行是 14 位 DID（网页版发送时自动插入）；AI 借输入框发的消息不带
     DID，绝不出卡（根治现状混乱点）。 */
  const _did = firstLineDid(text);
  if (!_did){
    try { if (typeof diagLog === 'function')
      diagLog('建卡失败|首行无14位DID|head=' + String(text || '').slice(0, 14), 'bad'); } catch(e){}
    return null;
  }
  /* v2.84（老板实测 · Bug C）：卡上只显示【真实会话内容】——剥掉首行 DID
     （它只是内部时间标记，非正文）；剥净后为空（只剩号码）⇒ 不建卡，杜绝
     「只有号码的单行卡」。 */
  const _body = stripHeadDid(text);
  if (!_body.trim()){
    try { if (typeof diagLog === 'function')
      diagLog('建卡失败|剥DID后正文为空|did=' + _did, 'bad'); } catch(e){}
    return null;
  }
  const same = S.pending.find(p => p.text === text
      && (!sid || !p.convSid || p.convSid === sid));
  if (same) return same;               // 同文本已在册（服务端 pend 回显）
  S.pend_seq++;
  /* 1.27：占位挂到发起时的会话上——插话/发送只对当时那个对话有效，
     切到别的对话期间不再显示（切回来仍可见，落地后照常撤下） */
  const _convSid = sid || S.anchorFull || curSid();
  /* 2026-12-12（防串台）：卡上的终身号只认「目标会话」自己的；查不到就留空，
     绝不用当前会话的号顶替——否则发往别的会话的卡会被当成"本会话的"继续挂着。 */
  const _curS = (typeof curSid === 'function') ? String(curSid() || '') : '';
  const p = {id: S.pend_seq, kind: kind, text: text, body: _body, did: _did,
             state: 'sending', ts: Date.now(),
             /* 2026-12-11（老板令·卡要记全身份）：会话标题＋sid＋终身号，
                再加服务器 tag/盒子/端口——切服务器、切会话都不会挂错。 */
             conv: sid ? _titleOfSid(sid) : curTitle(),
             convSid: _convSid,
             uid: _sidUid(_convSid)
                  || ((_convSid && _convSid === _curS) ? _curUid() : ''),
             srv: _srvTagNow(),
             box: String(S.box || ''),
             port: S.port};
  S.pending.push(p);
  try { if (typeof diagLog === 'function')
    diagLog('建卡|did=' + _did + '|uid=' + (p.uid || '-')
      + '|sid=' + String(p.convSid || '').slice(-6)
      + '|srv=' + String(p.srv || '-').slice(-14), 'ok'); } catch(e){}
  return p;
}
/* v2.84：占位卡展示/复制/改写用的【纯正文】——优先取建卡时剥好的 body 字段，
   老卡（IDB 恢复等无 body）现场剥首行 DID 兜底。 */
function pendBody(p){
  if (!p) return '';
  /* 2.164：卡文本可能来自服务端 pend 回显 / IDB 旧格式 / 别端投递（带四段尾巴）——
     卡面、复制、改写、重发四个出口都吃这里，收口于此一次剥净。 */
  const raw = (p.body != null) ? p.body : stripHeadDid(p.text);
  return foxStripTail(String(raw == null ? '' : raw));
}

function pendStat(p){
  /* 1.83：叫法改口径——原「排队中…」名不副实（我们这边没有自建待发
     队列，命令连上 WS 就直接投给服务端执行；唯一的"队"是 TRAE 官方
     排队条）。现在一律按「卡在哪一环」说人话，用户实测后拍板。
     2.85（老板口径）：占位卡＝这条消息的「语音小卡片」，分阶段走且每态
     绑真实信号，禁无信号播报——②「等待服务器回应…」(sending，仅本端已
     发出、服务端尚未回报任何阶段) / ③「服务器开始执行…」(typed，服务端
     已确认写入输入框) / 更后「已进官方排队条」「TRAE 已执行」只认服务端
     sent 事件推来的阶段；超时如实说「可能未送达」。 */
  /* 2026-11-20（接手回执）：服务端一接手（rcpt accepted/running）就把卡翻成
     「服务器已收到，正在处理…」，不再干等「等待服务器回应…」；该阶段按 sent
     处理。销卡判据不变——仍只认 msgs 里出现该条 DID。 */
  if (p.state === 'running') return ['服务器已收到，正在处理…', 'ok'];
  if (p.state === 'accepted') return ['服务器已受理，等待执行…', ''];
  if (p.state === 'typed')   return ['服务器开始执行…（已输入 TRAE）', ''];
  if (p.state === 'queued')  return ['已进 TRAE 官方排队条，等待 AI 处理…', 'ok'];
  if (p.state === 'sent')    return ['TRAE 已执行，等待聊天记录浮现…', 'ok'];
  /* 2.90（老板夜间令 B10/C7）：接服务端 rcpt 的 ④ 终态——done 完成 / fail 失败
     （失败如实显示服务端 msg；配对按真 DID，见 事件总线.js onRcpt）。 */
  if (p.state === 'done')    return ['✅ 服务器已完成，等待聊天记录浮现…', 'ok'];
  /* 2.178 Y26：done 超 15s 正文还没浮现 → 灰态降级（不再让人对着「已完成」
     干等；卡还在＝销卡三渠道都没命中，允许手动丢弃/重发）。 */
  /* 2.484（收托盘灰卡三修③）：stale 文案兼顾双态——stale 可由「藏窗未入流」
     也可由「done 迟到竞态」（Y26）触发，不写死单一原因；服务端采集拍 rAF
     心跳判定渲染冻结（快照「渲染冻结」布尔字段，>1.5s 无回调）时升级为
     「需重启 TRAE」（死透态只有重启能救，重发无用）。 */
  if (p.state === 'stale'){
    let _frozen = false;
    try { _frozen = !!(S.snap && S.snap['渲染冻结']); } catch(e){ _frozen = false; }
    if (_frozen) return ['消息已送达但 TRAE 画面已冻结，需重启 TRAE 才能恢复同步（勿重发）', 'gray'];
    return ['消息已送达但暂未入流：TRAE 疑似已收起，勿重发', 'gray'];
  }
  if (p.state === 'fail')    return ['⚠ 服务器执行失败：'
                                    + (p.failMsg || '未知原因'), 'bad'];
  /* 1.25：占位不再自动超时（插话等多久都正常）；timeout 仅剩
     历史残留兼容，文案不再写死 15 秒 */
  if (p.state === 'timeout') return ['⚠ 可能未送达（可丢弃/改写/重发）', 'bad'];
  /* sending：send 与 interject 同义——本端已把命令交给服务端，但还没收到
     任何服务端阶段信号。2.85：如实只说「等待服务器回应…」，不再替服务端
     断言「已发出/已收进排队条」（那是服务端 sent 事件才有的阶段）。 */
  return ['等待服务器回应…', ''];
}

function renderPending(){
  const old = $('pendbox');
  if (old) old.remove();
  if (!S.pending.length) return;
  /* 1.27：只显示属于当前会话的占位（其余仍挂在册，切回原会话
     照常显示；无会话信息的旧数据一律显示） */
  const cv = curTitle();
  /* 2.16：能拿到 sid 就按稳定 ID 比（改名/重排不丢卡）；拿不到 sid 的
     旧卡片回退原「标题 / 当前会话 / 无 conv」逻辑，不判死旧数据 */
  const sidNow = curSid();   /* 本专项 C2：锚定 sid 为准 */
  const uidNow = _curUid();
  const srvNow = _srvTagNow();
  const shown = S.pending.filter(p => {
    /* 2026-12-11（老板令·卡记服务器）：来自别台服务器的卡一律不显示——
       切服务器不会把上一台的卡挂到这一台。 */
    if (p.srv && srvNow && p.srv !== srvNow) return false;
    let sameSid = false;
    if (p.convSid && sidNow){
      sameSid = (String(p.convSid) === String(sidNow));
      if (!sameSid && typeof 稳定键 === 'function'){
        try { sameSid = (String(稳定键(p.convSid, '') || '')
                         === String(稳定键(sidNow, '') || '')); } catch(e){ sameSid = false; }
      }
    }
    /* 终身号可能从「临时」换成标准号：uid 不等但 sid 同一本，仍算本会话。 */
    if (p.uid && uidNow) return (p.uid === uidNow) || sameSid;
    if (p.convSid) return sameSid;
    return !p.conv || p.conv === cv || p.conv === '当前会话';
  });
  if (!shown.length && S.pending.length){
    try { if (typeof diagLog === 'function'){
      const _p0 = S.pending[S.pending.length - 1];
      diagLog('卡被藏|pending=' + S.pending.length
        + '|uid卡=' + String(_p0.uid || '-')
        + '|uid当前=' + String(uidNow || '-')
        + '|sid卡=' + String(_p0.convSid || '').slice(-6)
        + '|sid当前=' + String(sidNow || '').slice(-6), 'warn');
    } } catch(e){}
  }
  if (!shown.length) return;
  const wrap = document.createElement('div');
  wrap.id = 'pendbox';
  shown.forEach(p => {
    const st = pendStat(p);
    const d = document.createElement('div');
    d.className = 'msg user pend ' + st[1];
    /* 2.206（老板最终合并口径）：占位卡还没有消息 ID（mid），故不显示任何时间——
       14 位 DID 编号不再当作显示时间。 */
    let h = '<div class="who">我'
          + '<span class="pstat">' + esc(st[0]) + '</span>';
    /* 1.83：出口恒亮——服务端"耳聋"（命令已发出却一个回执都收不到）时
       卡片会永久停在中间态（1.25 起刻意无自动超时），原来按钮只在
       timeout 态出现，用户看到的就是"卡住且无按钮、只能干等"。现在：
       · 📋复制 / ✎改写 / 🗑丢弃 —— 任何状态恒显（随时能拷、能撤下来改、扔掉）；
       · 🔁重发 —— v2.84（老板 2026-10-19 追加）：**卡只要还在，就说明「销卡
         判断（三渠道）失败」**（正常消息一进官方排队条/对话记录即销卡）⇒
         一律给「重发」（此前只在 sending/typed/timeout 给，卡在 queued/sent
         就无路可走、只能干等）。重发按当前时间生成**新号码**并替换首行，
         首行恒只留最新一个（见 cmd 的 stripHeadDid）。
       1.40：复制自 1.40 起恒显，本次连改写/丢弃一起恒显。 */
    let canGo = true;
    h += '<span class="pacts"><button class="pendbtn cp" data-cp="'
       + p.id + '">📋 复制</button>'
       + '<button class="pendbtn ed" data-edit="' + p.id + '">✎ 改写</button>';
    if (canGo)
      h += '<button class="pendbtn go" data-go="' + p.id + '">🔁 重发</button>';
    h += '<button class="pendbtn drop" data-drop="' + p.id
       + '">🗑 丢弃</button></span>';
    h += '</div><div class="body">' + esc(pendBody(p)) + '</div>';
    d.innerHTML = h;
    wrap.appendChild(d);
  });
  wrap.querySelectorAll('.pendbtn').forEach(b => {
    b.onclick = e => {
      e.stopPropagation();
      const gi = parseInt(b.dataset.go || '0');
      const di = parseInt(b.dataset.drop || '0');
      const ei = parseInt(b.dataset.edit || '0');
      const cpi = parseInt(b.dataset.cp || '0');   // 1.40：复制占位文字
      if (cpi){
        const p = S.pending.find(x => x.id === cpi);
        /* v2.84：只复制真实正文（剥掉首行 DID）
           2.118（老板 2026-10-22 09:37/09:38）：再剥服务端追加的专属词前后缀与 FOX 小尾巴 */
        if (p) copyText(copyPlain(pendBody(p), true));
        return;
      }
      if (ei){                       // 1.24：改写 = 撤占位 + 回填输入框
        const p = S.pending.find(x => x.id === ei);
        if (!p) return;
        S.pending = S.pending.filter(x => x.id !== ei);
        el.ent.value = pendBody(p);   /* v2.84：回填纯正文（旧 DID 不再带回去，免重发叠时间） */
        refreshSendBtn();
        try { el.ent.focus(); } catch(e2){}
        renderAll();
        flash('已撤回，可修改后重新发送', 'var(--blue)');
        return;
      }
      if (di){                       // 丢弃：撤下占位即可
        S.pending = S.pending.filter(x => x.id !== di);
        renderAll();
        return;
      }
      const p = S.pending.find(x => x.id === gi);
      if (!p) return;
      S.pending = S.pending.filter(x => x.id !== gi);
      /* 2.16：重发锁定原会话 sid——即使用户已切到别的会话，也回原会话。
         v2.84：只把【纯正文】交回 cmd（旧 DID 已剥），cmd 再打新 DID →
         首行恒为唯一 DID（Bug B）。 */
      cmd(p.kind, pendBody(p), p.convSid);
    };
  });
  el.msgs.appendChild(wrap);
  el.msgs.scrollTop = el.msgs.scrollHeight;
}

/* ============ v2.82：销卡改「首行 DID」硬数据（老板 2026-10-19 终极办法） ============
   网页版发送时把本机时间 14 位 `YYYYMMDDHHMMSS` **插入正文第一行** 作 DID；
   占位卡键＝(会话名, DID)。v2.83（老板口径）：销卡**三渠道任一命中 ⇒ 立刻
   销卡**（跳步，不死等「已发出」确认；**不再用 did_ack／相似度**）：
   ① 对话记录——本拍快照【人类的发言】首行抓到该 DID（网页端自扫，见 事件总线.js）；
   ② 官方排队条——本拍快照 v.pend 每项 t 首行抓到该 DID（同上，事件总线.js）；
   ③ 服务端广播 did_pool（最近 10 条由网页版发出、且已进流的 DID）。
   旧「按 did_ack 秒消 / 按文本前 N 字识别」（pendHead100/pendContains/normTxt
   及 pendReconcile 里的 msgs 文本比对）**全部作废**。 */

/* v2.82：占位卡**至少保留 24 小时**（与服务端 did_pool 池 25h TTL 对齐）；
   到期仍未销卡才转「⚠ 可能未送达」（卡片绝不早撤）。 */
const PEND_DID_TMO = 24 * 3600 * 1000;

/* 2.178 Y26（连发占位滞留）：rcpt done 超 15s 正文仍未浮现 → 降级灰态
   stale「已送达（未同步显示）」，允许手动清除；真消息入流（DID 命中）时
   pendLandingScan 照常销卡，灰态只是降级显示、不改销卡判据。 */
/* 12-31 21:50 win技术员ST·照「文件保护工具」旧例放宽：15000→90000。
   实证：12-31 20:42/21:01/21:02/21:28/21:42 发送侧「等了15.0s未见」，
   而 21:45:04 那条实际 21:45:05 就上屏了 —— 消息是晚到，不是没到。
   两个 15 秒（发送核验 / 这里）撞在一起，慢的时候必然误报「疑似已收起」。
   旧例 FYH文件保护工具 task_timeout_sec=120，此处取 90 秒与之同量级。 */
const PEND_DONE_STALE_MS = 90000;

/* 2026-12-11（老板令·上屏才撤）：三条来流信号只证明「已进流」，不证明
   「已上屏」。销卡前必须确认这句话已经出现在网页版主界面真正渲染的
   消息里（同 DID 或同 mid 的人类行）；没上屏就留卡，绝不提前消失。
   唯一免检：池子信号到达、且卡已超过 2 分钟 ⇒ 直接撤（老板定的例外）。 */
const PEND_POOL_SKIP_MS = 2 * 60 * 1000;

function _pendOnScreen(p){
  try{
    const did = String((p && p.did) || '');
    if (!did) return false;
    const sid = String((p && p.convSid) || '');
    const t = String((p && p.conv) || '');
    const cs = String((typeof curSid === 'function' ? curSid() : '') || '');
    const uidNow = _curUid();
    const uidCard = String((p && p.uid) || '');
    /* 2026-12-11（老板令·卡记服务器）：别台服务器的卡，本台不验上屏、不销卡。 */
    const srvNow = _srvTagNow();
    if (p && p.srv && srvNow && p.srv !== srvNow) return false;
    /* 2026-12-11（老板令·严格锚定终身号）：优先用终身号认会话；没有终身号
       才退回 sid。不是当前会话 ⇒ 主界面没显示它，绝不能销卡。 */
    let sameConv = false;
    if (uidCard && uidNow) sameConv = (uidCard === uidNow);
    if (!sameConv && sid && cs){
      sameConv = (sid === cs);
      if (!sameConv && typeof 稳定键 === 'function'){
        try { sameConv = (String(稳定键(sid, '') || '')
                          === String(稳定键(cs, '') || '')); } catch(e){ sameConv = false; }
      }
    }
    if (!sameConv && (uidCard || sid)) return false;
    let rows = null;
    try{
      if (typeof lbScreenMsgs === 'function') rows = lbScreenMsgs(sid, t);
    }catch(e){ rows = null; }
    if (!Array.isArray(rows)){
      rows = (S.snap && Array.isArray(S.snap.msgs)) ? S.snap.msgs : [];
    }
    for (const m of (rows || [])){
      if (!Array.isArray(m)) continue;
      if (String(m[0] || '').toLowerCase() !== 'u') continue;
      const d = (typeof pendDidOf === 'function') ? pendDidOf(m[1]) : '';
      if (d === did || String(m[9] || '') === did) return true;
    }
    /* 2026-12-11（老板令）：上屏＝主界面**或**官方排队条。消息进了 TRAE
       官方排队条（S.snap.pend，带本会话 sid 的项）也算已上屏。 */
    const pd = (S.snap && Array.isArray(S.snap.pend)) ? S.snap.pend : [];
    for (const it of pd){
      if (!it) continue;
      /* 2026-12-11（老板令·排队条记服务器）：别台服务器的排队项不参与销卡。 */
      const itsrvSid = String((it && it.srv_sid) || '');
      if (itsrvSid && S.curSid && itsrvSid !== String(S.curSid)) continue;
      const itsrv = String((it && it.srv) || '');
      if (itsrv && S.cur && itsrv !== String(S.cur)) continue;
      const itsid = String((it && it.sid) || '');
      const ituid = String((it && (it.uid || it['终身号'])) || '') || _sidUid(itsid);
      /* 严格锚定：两边都有终身号 ⇒ 只认终身号；否则退回 sid/稳定键 */
      if (uidCard && ituid){
        if (ituid !== uidCard) continue;
      } else if (itsid && sid && itsid !== sid){
        let sameS = false;
        try { sameS = !!(typeof 稳定键 === 'function'
                         && 稳定键(itsid, '') === 稳定键(sid, '')); } catch(e){ sameS = false; }
        if (!sameS) continue;                    /* 别会话的排队项不算 */
      }
      const d = (typeof pendDidOf === 'function')
        ? pendDidOf((it.text != null) ? it.text : it.t) : '';
      const did2 = d || String((it && it.id) || '');
      if (did2 && did2 === did) return true;
    }
    return false;
  }catch(e){ return false; }
}

/* v2.82：按 DID 撤卡——命中本卡 did 才处理（可选按会话名 conv 收紧，防跨会话
   误销）。2026-12-11：src＝来流渠道（pool/landing/pend）；除「池子＋卡龄
   >2 分钟」外，一律先验上屏（_pendOnScreen），没上屏只升级状态、不删卡。
   返回 true 表示有变化需重画。 */
function pendClearByDid(did, conv, src){
  if (!did) return false;
  const now = Date.now();
  let changed = false;
  const keep = [];
  S.pending.forEach(p => {
    /* 2.167（硬伤3）：DID 命中＝就是本人这一条，**会话名不再当否决条件**。
       旧写法 `p.conv !== conv` 直接留着卡：首条消息发进一个全新会话时 TRAE
       随后会自动改会话名，名字一变，即便 DID 已命中也不撤（老板最在意的现象）。
       conv 参数保留只为兼容旧调用点；「DID 没命中、靠会话名兜底」的路径在
       pendReconcile（本函数只负责 DID 命中即撤）。 */
    if (!(p.did && p.did === did)){ keep.push(p); return; }
    /* 老板令唯一免检：池子信号 + 卡龄超过 2 分钟 ⇒ 直接撤 */
    if (src === 'pool' && (now - (p.ts || now)) > PEND_POOL_SKIP_MS){
      try { if (typeof diagLog === 'function')
        diagLog('撤卡|src=pool|免检·卡龄' + Math.round((now - (p.ts || now)) / 1000)
          + 's|did=' + did, 'ok'); } catch(e){}
      changed = true; return;
    }
    if (_pendOnScreen(p)){
      try { if (typeof diagLog === 'function')
        diagLog('撤卡|src=' + String(src || '?') + '|已上屏|did=' + did, 'ok'); } catch(e){}
      changed = true; return;
    }
    try { if (typeof diagLog === 'function')
      diagLog('留卡|src=' + String(src || '?') + '|未上屏|卡龄'
        + Math.round((now - (p.ts || now)) / 1000) + 's|did=' + did, 'warn'); } catch(e){}
    /* 没上屏：卡留着；池子先到时如实升级为「已执行，等待聊天记录浮现」 */
    if (src === 'pool' && p.state !== 'sent' && p.state !== 'done'
        && p.state !== 'fail' && p.state !== 'timeout'){
      p.state = 'sent';
      changed = true;
    }
    keep.push(p);
  });
  if (changed) S.pending = keep;
  return changed;
}

/* V2 验收 Y5（2026-11-18）：撤卡渠道①③收口成函数——旧实现只在事件总线
   全量 snap 分支内联扫描；账本V1.0 模块化模式正文改走 snap_pane／mod think
   帧，那条路不扫 DID ⇒ 「✅ 服务器已完成，等待聊天记录浮现…」的卡永远
   撤不掉（只剩 24h 兜底）。本函数＝①本帧对话记录人类发言首行 DID ＋
   ③官方排队条（调用方保证已过滤为本会话）两渠道，命中即销卡。
   返回 true 表示有销卡，调用方负责 renderAll。 */
function pendLandingScan(msgs, pendArr){
  let ch = false;
  (msgs || []).forEach(m => {                /* ① 只扫人类发言（role=u） */
    if (!m || m[0] !== 'u') return;
    const d = pendDidOf(m[1]);
    if (d && pendClearByDid(d, '', 'landing')) ch = true;
  });
  (pendArr || []).forEach(it => {            /* ③ 官方排队条 */
    const d = pendDidOf(it && it.t) || (it && it.id) || '';
    if (d && pendClearByDid(d, '', 'pend')) ch = true;
  });
  return ch;
}

/* ============ 2.266（老板 2026-11-24 20:38 令）：静默自愈抢切换整块退役 ============
   原 2.203 口径（1 号发现「服务器选中 ≠ 页面选中」就静默发 switch 把桌面切回
   页面选中会话；非 1 号不提醒也不抢切）随「1 号网页用户」概念废除一并退役。
   新口径：允许多端各看各的会话——服务端只推「服务器选中会话」的思维流，
   不一致时状态栏如实提示「思维流暂停」（输入界面.js renderState）；谁最后
   执行切换会话，服务器就选中谁的（用户手动切换＝最后的优待），绝不再自动
   抢切（防多端互切打架）。函数保留空壳防调用点报错（事件总线.js 快照分支）。 */
/* 2.266 快照到达（事件总线.js 快照分支调）：退役空壳，不再产出任何动作 */
function anchorSelfHeal(liveKey){
  return;   /* 2.266 退役：不再静默抢切、不再发 switch（老板 20:38 令） */
}

/* 占位卡生命周期检查（快照到达/定时巡检调用）。
   v2.82：销卡**不再走 did_ack**（该回执整条作废）——销卡只认 ①本会话快照
   抓到首行 DID ②服务端 did_pool 池子（见 事件总线.js）。本函数只剩两件事：
   ① 清理误入气泡的 switch 残留；
   ② 兜底超时——PEND_DID_TMO（≥24h）内仍未销卡 → 转「⚠ 可能未送达」。 */
function pendReconcile(_msgs){
  if (!S.pending.length) return false;
  const now = Date.now();
  let changed = false;
  const keep = [];
  S.pending.forEach(p => {
    /* 2026-12-11（老板令·撤卡统一）：这里不再有任何「顺手清卡」分支——
       卡只能由 pendClearByDid 按「上屏才撤（池子+>2分钟免检）」销。
       本函数只做状态文案降级，绝不删卡。 */
    /* v2.82：≥24h 仍未销卡 → 标「可能未送达」。卡片绝不早撤。 */
    const _age = now - (p.ts || now);
    if (p.state !== 'timeout' && _age > PEND_DID_TMO){
      p.state = 'timeout';
      changed = true;
    }
    /* 2.178 Y26：done 超 15s 未落地 → 转灰态 stale（主路在 事件总线.js
       onRcpt 的 setTimeout；这里兜底——后台定时器被节流/丢卡重挂时也能转）。 */
    if (p.state === 'done' && p.doneAt && now - p.doneAt > PEND_DONE_STALE_MS){
      p.state = 'stale';
      changed = true;
    }
    /* 2026-12-18（老板令）：占位卡按会话挂——真孤儿（本服务器、列表已知、
       找不到该会话）随会话静默撤卡，不再弹任何提醒；跨服务器的卡不参与判定。 */
    if (pendOrphan(p)) { changed = true; return; }
    keep.push(p);
  });
  if (changed) S.pending = keep;
  return changed;
}

/* 1.88：兜底超时巡检——不依赖快照到达也会到点转「可能未送达」 */
function pendTick(){
  /* 2.484：服务端「渲染冻结」标记翻转时强制重画——灰卡文案要即时升级/
     降级，不能干等下一帧别的渲染契机。 */
  try{
    const _fz = !!(S.snap && S.snap['渲染冻结']);
    if (_fz !== S.pend_frozen_last){
      S.pend_frozen_last = _fz;
      if (S.pending.length) renderAll();
    }
  }catch(e){}
  if (S.pending.length && pendReconcile(null)) renderAll();
  pendIdbSync();                        /* 本专项 C1：占位卡镜像落 IDB（5s 一次） */
}
setInterval(pendTick, 5000);

/* 切换在途：会话切换要等 0.8~6s（含最小化恢复），期间给个明确的
   「正在切换…」条，免得旧会话内容留着让人以为点错了。
   1.16：TRAE 先点亮会话标题、后加载正文——仅凭「目标项已激活」
   撤条会提前放行。现记录切换前的消息指纹，快照消息内容真的变了
   （正文到达）才算切换完成；状态栏同步强制「正在切换」。 */
function msgsFp(msgs){
  /* 2.105（03-P4）：指纹改为【消息身份口径】——去掉 m[3]/m[4]（可否回退/删除）
     易变标志位，只看 角色(index0)+正文(index1)。旧拼法把标志位计入 ⇒ 标志一抖
     （无正文变化）即被当作「有更新」多触发一次落盘（与到达判定兜底）。 */
  return (msgs || []).map(m => m[0] + ':' + m[1]).join('#');
}
/* 2.93（老板 2026-10-20 07:09「切换成功瞬间闪出 A 的缓存」）：判断「这拍快照的
   正文是否仍属切换前旧会话 A」不再用 msgsFp（2.105 前它含 can_rev/can_del 易变标志，
   标志一抖就被误判成「正文已换＝到达」）。改看【消息身份】——首条消息的
   角色＋正文前 40 字（去空白）；会话真正换掉时首条完全变，A 只是追加/翻标志
   时首条不变 ⇒ 仍判「旧会话」。 */
function msgsHeadId(msgs){
  const a = msgs || [];
  if (!a.length) return '';
  const m = a[0] || [];
  return (m[0] || '') + ':' + String(m[1] || '').replace(/\s+/g, '').slice(0, 40);
}
function sameConvBody(msgs, prevMsgs){
  /* 未记旧正文（旧数据）→ 无法判定，返回 false（交由调用方回退 fp0 口径）。 */
  if (!Array.isArray(prevMsgs)) return false;
  const h0 = msgsHeadId(prevMsgs), h1 = msgsHeadId(msgs);
  if (!h0) return false;   /* 旧会话无正文 ⇒ 没有「旧内容」可误显 */
  return h1 === h0;
}
/* ── 2.67 切换过程状态机（2026-10-07 用户定）──
   原实现只有一个 S.switch_pend，从「一点」糊到「切完」，看不出究竟是在连
   WS、在等服务器回话、还是在真的切。现拆成可分辨的分档，反映真实过程：
     connecting → waiting → switching → ok / fail
   · connecting：本端 WS 没连上中转 → 「正在连接 WS…」（连上后自动补发）
   · waiting   ：命令已发出，未收到服务器 switch_ack → 「等待服务器回应…」
   · switching ：已收 switch_ack → 「正在切换中…」
   · ok        ：已收 switch_ok（或兜底判到达）→ 「切换成功」，2s 后交回状态灯
   · fail      ：switch_fail 或满 90s 无 ok → 「切换失败」
   期间 waiting 阶段保留一次兜底补发（服务端同目标幂等），满 90s 判失败。
   2.81：收到服务端 switch_ack（服务器已收到）后即【静默等待】，不再每 10s 补发——
   服务端切换实测要 15~30s，ack→ok 间隙 > 10s，旧逻辑会重复补发 4~5 条
   （点 1 次变 5 条且重复执行）。现仅在 waiting（尚未收到 ack）时兜底补发。 */
const SWITCH_RESEND_MS  = 15000;   /* 仅 waiting 阶段兜底补发间隔（2.81 放宽，原 10s） */
const SWITCH_TIMEOUT_MS = 90000;   /* 满 90s 未成功 → 判失败（2.176 老板令：60s→90s 口径） */
const SWITCH_OK_SHOW_MS = 2000;    /* 「切换成功」闪现时长，随后交回状态灯 */
const SWITCH_HANG_MS = SWITCH_TIMEOUT_MS;   /* 兼容旧引用（原 24s 墙钟兜底） */

/* 在途切换的目标 ref＝唯一锚定的完整 sid（2.261：禁止下标，索引一律拒发） */
function switchRef(){
  return S.anchorFull || '';
}
/* 目标匹配：双方都有 sid 按 sid，否则按 title（服务端回执可能只带其一） */
function _swMatch(sp, v){
  if (!sp || !v) return false;
  if (sp.sid && v.sid) return sp.sid === v.sid;
  if (sp.title && v.title) return sp.title === v.title;
  return true;
}
/* 重置「补发 + 90s 超时」两只定时器（进入 waiting 或收到回执时调）。
   2.81：补发只在 waiting 阶段武装；进入 switching（已收 ack）不再补发，
   仅保留 90s 超时兜底——实现「知道服务器已接收就安静等待」。
   V2 验收 Y2（2026-11-18）：死线改为【绝对时刻】sp.ts0（本轮切换
   起点算一次）——旧写法每次重 arm 都重设满 60s，只要 15s 补发一直续命
   就永不触发超时（规范§三「60 秒全链路唯一口径」被架空；2.176 起该
   口径更新为 90 秒）。现改为 ts0+90s 到点必出终态，补发只重置补发
   间隔、绝不延长死线。 */
function switchReArm(){
  const sp = S.switch_pend; if (!sp) return;
  clearTimeout(sp._resendT); clearTimeout(sp._tmoT);
  if (!sp.ts0) sp.ts0 = Date.now();            /* 死线锚点：新建 sp 时算一次 */
  const left = sp.ts0 + SWITCH_TIMEOUT_MS - Date.now();
  sp._tmoT = setTimeout(switchTimeout, Math.max(1, left));
  if (sp.phase === 'waiting')
    sp._resendT = setTimeout(switchResend, SWITCH_RESEND_MS);
}
function switchResend(){
  const sp = S.switch_pend; if (!sp) return;
  if (sp.phase !== 'waiting') return;   /* 2.81：仅 waiting 补发；收 ack 后静默 */
  const _ref = switchRef();
  if (!_ref) return;                     /* 2.261：无锚定完整 sid ⇒ 拒发（绝不下标） */
  sendCmd('switch', _ref);               /* 补发（服务端同目标幂等，不会重复点） */
  sp.ts = Date.now();
  switchReArm();
}
function switchTimeout(){
  const sp = S.switch_pend; if (!sp || sp.phase === 'ok') return;
  switchFail(sp.title);                 /* 满 90s 未成功 → 宣布失败 */
  switchClear();
  /* 2.98（老板 2026-10-20 10:01「失败也继续锚定目标」）：超时＝失败，也【不】撤
     「直播帧覆盖」——保留目标会话本地存帧显示（收口在 switchClear，见下）。 */
}
/* 成功收口：显示「切换成功」2 秒，然后交回当前状态灯（用户：成功不常驻） */
function switchOk(){
  const sp = S.switch_pend; if (!sp) return;
  /* 2.261（老板令·状态时序④）：收到 switch_ok → 横幅「切换成功，正核对…」；
     已有核对成功 pending 时不再倒回去写旧文案。 */
  /* 2026-12-08（老板状态机）：switch_ok 只写「切换成功」，不再提前写「正核对…」。
     清单若已先到（刷新/登录先答，结果已出），switch_ok 不得盖掉结果、
     更不许再喊「等差额清单」。 */
  const _done = !!sp.stage2;
  /* 2026-12-09（老板）：只有「用户自己点的切换」才出切换成功/等差额清单；
     被动跟随（电脑端或别的端把桌面切走，没有 vcheck）全程静默——
     否则会出现「无需补差额 → 切换成功 → 等差额清单」的乱跳。 */
  const _active = !!sp.lockTarget;
  if (_active && !_done && typeof setBanner === 'function') setBanner('切换成功');
  clearTimeout(sp._okT);
  clearTimeout(sp._resendT); clearTimeout(sp._tmoT);
  if (sp.phase !== 'ok'){
    sp.phase = 'ok';
    /* 2.118（老板 2026-10-22 09:37）：成功吐司也带上是哪个对话，别让人干等还不知道切到谁 */
    if (_active && !_done){
      const _nt = (sp.title || '').trim();
      flash('切换成功' + (_nt ? ' · ' + (_nt.length > 14 ? _nt.slice(0, 14) + '…' : _nt) : ''),
            'var(--green)');
    }
  }
  /* 2.89（老板 2026-10-20）：成功收口【不】在此撤「直播帧覆盖」——服务端
     switch_ok 常先到、目标快照随后才到；若此刻就 liveClear 回落 curMsgs，会
     读到仍是 A 的快照正文（A/B 交叉闪现）。改由「目标正文真到达」那一刻
     （事件总线.js 快照分支）撤覆盖，或 switchClear（成功闪现 2s 后）兜底；
     失败/超时路径（switchTimeout/switchClear）仍保留撤覆盖（见 2.87 修复）。 */
  renderAll();
  sp._okT = setTimeout(function(){
    /* 2026-12-08（老板状态机）：2 秒撤下「切换成功」；差额清单还没来 → 「等差额清单」。
       本轮清单已到（sp.stage2）＝结果已出，绝不再喊等清单。 */
    if (_active && !sp.stage2 && !sp.gotResult && !S.vchkStage2
        && typeof setBanner === 'function'){
      setBanner('等差额清单');
      /* 清单一直不来 → 10 秒收起，绝不永远挂着（也不假装已进入核对） */
      clearTimeout(S._waitListT);
      S._waitListT = setTimeout(function(){
        if (!S.vchkStage2 && S.banner && S.banner.text === '等差额清单'){
          setBanner('');
          try { diagLog('切换后 10 秒仍未收到差额清单', 'warn'); } catch(e){}
        }
      }, 10000);
    }
    if (S.switch_pend === sp) switchClear();
  }, SWITCH_OK_SHOW_MS);
}
/* 清在途（成功闪现结束 / 失败 / 换目标时调） */
function switchClear(){
  const sp = S.switch_pend; if (!sp) return false;
  clearTimeout(sp._resendT); clearTimeout(sp._tmoT); clearTimeout(sp._okT);
  S.switch_pend = null;
  /* 2026-12-08：失败/超时才熄「核对中」灯；成功路径留到「核对完成」再熄 */
  if (sp.phase !== 'ok'){
    try { if (typeof LB === 'object' && LB){ LB.vchkOpen = 0; LB.vchkEndAt = 0; } } catch(e){}
  }
  S.swHold = false;         /* 2.97：切换收口 → 松开持屏，回落真快照 */
  /* V2 第三轮 Y22：切换出终态 ⇒ 即时解冻主动核对（不等 90s 兜底） */
  if (typeof lbUnfreeze === 'function') { try { lbUnfreeze(); } catch(e){} }
  /* 2.98（老板 2026-10-20 10:01「失败也继续锚定目标」·与本文相反）：切换【失败】
     不再回退到切换前的旧会话 A——锚定保持在本目标会话，页面继续显示目标会话的
     本地存帧（保留目标锁，见下方 livePend 分支），直至目标真直播帧到达才收口。
     旧 2.89 的「失败回退 prevAnchor/prevMsgs」语义按新口径【删除】。 */
  /* 2.87：切换收口统一补一处——若「直播帧覆盖」仍置位则清除，让页面回落
     真快照（旧实现只有 事件总线.js「桌面选中行＝锚定」才会 liveClear，
     失败/超时、或桌面被后台投递/借框抢走时永不触发 ⇒ 页面被永久钉在旧
     本地存帧、上翻拉历史也被禁）。成功路径由「目标正文到达」先执行＝空操作。 */
  /* 2.91（老板夜间令 A3）：成功收口但【目标正文尚未到达】时不撤「直播帧锁」——
     服务端 switch_ok 走 _TeeQueue 立刻外发、目标快照随后才到，两帧可差数秒；
     此刻撤锁会回落 S.snap（正文仍属旧会话 A）⇒「切回后 +2s 仍显旧会话」。
     改由 事件总线.js「目标正文真到达」（liveKey===锚定）时撤覆盖；
     失败/超时（phase!=='ok'）与已到真帧（arrived）仍照常撤。
     2.93（老板 2026-10-20 07:09「切换成功瞬间又闪 A」）：「成功且 arrived」这一支
     再核一遍——若撤锁当下 S.snap 正文【仍属切换前旧会话 A】，宁可不撤（继续显示
     目标存帧 B），防 arrived 被误置后露出 A 的缓存；等 B 真帧到达那一拍再撤。 */
  const _snapStillOld = Array.isArray(sp.prevMsgs)
      && sameConvBody((S.snap || {}).msgs, sp.prevMsgs);
  /* 2.98：失败（phase!=='ok'）不再撤「直播帧覆盖」——保留目标存帧显示（失败也
     继续锚定目标）。仅【成功】且目标正文已到、且快照正文确已换掉旧会话 A 这一支撤锁。*/
  if (S.livePend && typeof liveClear === 'function'
      && sp.phase === 'ok' && sp.arrived && !_snapStillOld) liveClear();
  renderAll();
  return true;
}
/* 只清不渲染（换服务端/命令报错等自己会重画的地方用） */
function switchAbort(){
  const sp = S.switch_pend; if (!sp) return false;
  clearTimeout(sp._resendT); clearTimeout(sp._tmoT); clearTimeout(sp._okT);
  S.switch_pend = null;
  S.swHold = false;         /* 2.97：一并松开持屏 */
  /* V2 第三轮 Y22：异常收口同样解冻（换服务端/命令报错路径） */
  if (typeof lbUnfreeze === 'function') { try { lbUnfreeze(); } catch(e){} }
  return true;
}
function pendSwitchSet(title, sid, ref, opt){
  title = title || ''; sid = sid || '';
  /* V2 第三轮 Y22（2026-11-19）：点会话落笔即冻结主动核对——不等 vcheck 真发。
     WS 未连时 ledgerVcheckSend('switch') 早退，旧实现 frozen 从未置位 ⇒ 断链
     切换期间 timer 照发（ST 实抓 60.76s 窗漏 1 条）。终态（vack stage:2 /
     90s 兜底 / switchClear）由 lbUnfreeze 解冻。 */
  if (typeof lbFreezeOnSwitch === 'function') lbFreezeOnSwitch();
  /* 1.10：同目标幂等（本地点击与服务端广播都会调，刷新计时即可，
     不重复渲染）；v1.95：有稳定 ID 时按 ID 判同目标（改名也算同一目标） */
  const same = S.switch_pend && (sid && S.switch_pend.sid
      ? S.switch_pend.sid === sid
      : S.switch_pend.title === title);
  if (same){
    S.switch_pend.ts = Date.now();
    S.switch_pend.sid = sid || S.switch_pend.sid;
    S.switch_pend.ref = sid || S.switch_pend.ref || '';   /* 2.261：只存完整 sid，拒绝下标 */
    /* 2.180 Y31（次因）：同目标复用旧 sp——只有本端主动动作（opt.lockTarget：
       点击会话行/开机锚定）才算「新一轮意图」，重置 ts0 重排 90s 死线；
       服务端广播回显（事件总线.js 调用不带 lockTarget）绝不刷 ts0，否则
       绝对死线防续命设计被架空（15s 补发只要持续回显就能永活）。 */
    if (opt && opt.lockTarget){
      S.switch_pend.ts0 = Date.now();
    }
    fullsCheckRearm(title);             /* 1.xx：重启 15s 判空 */
    switchReArm();                      /* v2.67：重置补发/超时（ts0 只重排，绝不延长） */
    return;
  }
  /* 2026-12-13（老板实测：切到下一个会话还看到上一会话的官方排队条）：
     换目标这一刻先把旧排队条从屏上撤掉——过渡期宁可不画，等目标会话的快照
     到了再画它自己的队列；绝不把 A 的队列顶着 B 的标题展示。 */
  if (opt && opt.lockTarget && S.snap && typeof S.snap === 'object'){
    S.snap.pend = [];
    S.snap.pend_sid = '';
    try { S.qopen = {}; } catch(e){}
    try { if (typeof renderAll === 'function') renderAll(); } catch(e){}
  }
  /* 2.89（老板 2026-10-20）：网页端自己点会话切换时带 opt——
       lockTarget=true：切换过渡期锁死目标（正文一律以目标帧为准，见 缓存.js
                        _liveLockOn / 事件总线.js）；
       prevAnchor/prevMsgs：切换前的锚定与正文，失败时回退用（见 switchClear）。 */
  /* 2.180 Y31（高危·ST 实测第二/三次切换 49.21s/12.75s 误收口）：换目标把
     S.switch_pend 整体替换前，必须先清旧 sp 的三只定时器——旧 90s 死线
     timer 存活到点后，switchTimeout 读的是【当前】S.switch_pend（新 pend）
     ⇒ 把新一轮切换误杀。与 switchAbort（:499-507）同款收口。 */
  if (S.switch_pend){
    clearTimeout(S.switch_pend._resendT);
    clearTimeout(S.switch_pend._tmoT);
    clearTimeout(S.switch_pend._okT);
  }
  S.switch_pend = {title: title, sid: sid,
                   ref: sid || '',   /* 2.261：只存完整 sid，索引下标一律拒发 */
                   ts: Date.now(), fp0: msgsFp(S.snap.msgs),
                   phase: S.onLine ? 'waiting' : 'connecting',
                   lockTarget: !!(opt && opt.lockTarget),
                   arrived: false,
                   prevAnchor: (opt && opt.prevAnchor) || null,
                   prevMsgs: (S.snap && Array.isArray(S.snap.msgs))
                             ? S.snap.msgs.slice() : null};
  S.vchkStage2 = false; S.vchkNeed = 0;   /* 2026-12-08：每次新切换重等 stage2 清单 */
  S.vchkBytes = 0; S.vchkSid = '';        /* 2026-12-08：差额流量统计归零 */
  /* 2.106（老板 2026-10-20 17:29「切换即清屏」）：网页端自己发起的切换，
     【不再起「持屏」】（持屏＝刻意按住旧会话画面，正是「卡着当前的、卡很久」的根因）——
     立刻清屏留白，只等目标落地快照顶上；目标无存帧 ⇒ 一直留白。
     swHold 只在「目标落地快照已上屏之后」由 renderAll 置真（防中间态闪回）。 */
  if (S.switch_pend.lockTarget){
    S.swHold = false; S.liveFrame = null;            /* 2.106：不再起持屏阻止清屏 */
  }
  /* 1.064（老板 2026-11-26 09:54 令「小账本没有的东西要撤下来」）：**任何切换**
     （含被动跟随电脑端）一开场就作废上一会话的「已上屏」标记与重放底稿——
     旧逻辑只在本端锁目标时清，被动切换时会把上一会话 A 的整屏重放到 B，
     B 的小账本里当然查不到。清掉后只允许「目标会话自己的账本/快照」上屏。 */
  S.swPPainted = false; S.swFrameReady = false;
  S.msgs_last = null;
  fullsCheckRearm(title);               /* 1.xx：切换即起 15s 判空定时 */
  switchReArm();                        /* v2.67：起补发/超时 */
  /* 2.130（老板 2026-10-24）：本端点击切换带 deferRender ⇒ 这里不再先渲染一版
     空屏，直接由 snapIdbShow 用内存存帧一次性同步铺满（少一次重画、零白屏）；
     服务端广播等其它入口照旧立即重渲染。 */
  if (!(opt && opt.deferRender)) renderAll();
}
/* 1.xx：被动「切换后 15s 内容仍空」检测——到点若还在切换中且消息区空、
   WS 连通，弹确认框问是否查询最大化压制；用户确认才发 check_fulls
   （每切换只问一次，不自动查）。 */
const FULLS_CHECK_DELAY = 30000;
function fullsCheckRearm(title){
  clearTimeout(S._fullsCheckTimer);
  S._fullsCheckTimer = setTimeout(() => fullsCheckFire(title),
                                  FULLS_CHECK_DELAY);
}
function fullsCheckFire(title){
  if (!S.switch_pend || S.switch_pend.title !== title) return;  // 已落地/已切换
  const empty = !(S.snap.msgs || []).length
    && !(el.msgs && el.msgs.querySelector('.msg'));
  if (!empty) return;                    // 内容已到，不打扰
  if (!S.onLine) return;                 // 仅 WS 连通时才问（网络正常前提）
  confirmFulls(
    '切换较慢（已先显示本地缓存的最新一轮）…若长时间无内容，可检查窗口最大化/全屏压制',
    () => srvOpSend('check_fulls', null, '查询全屏'));   // 2.109：②＋rcpt ③④
}
/* 2.67：旧名保留为别名（切在途清理由 switchClear 统一收口，含定时器） */
function pendSwitchClear(){ return switchClear(); }

/* ========== 1.xx：最大化/全屏预警条 ========== */
const FULLS_LATER = 15 * 60 * 1000;    // 稍后提醒：15 分钟后再提醒
const FULLS_QUIET = 6 * 60 * 60 * 1000; // 近期不要再提醒：6 小时内不再提醒
function fullsShow(msg){
  if (Date.now() < S.fulls_snooze) return;   // 静默期内忽略新预警
  S.fulls_show = true;
  el.fsw_txt.textContent = msg || '';
  el.fsw.style.display = 'flex';
}
function fullsHide(){
  S.fulls_show = false;
  el.fsw.style.display = 'none';
}
function fullsLater(){                     // 稍后提醒：静默 15 分钟
  S.fulls_snooze = Date.now() + FULLS_LATER;
  fullsHide();
}
function fullsQuiet(){                     // 近期不再提醒：静默 6 小时
  S.fulls_snooze = Date.now() + FULLS_QUIET;
  fullsHide();
}
/* 1.xx：通用确认弹窗（轻量覆盖层）——onOk 为空安全。 */
function confirmFulls(msg, onOk, okLabel){   /* 本专项 C3：主按钮文案可定制 */
  const old = $('fconfirm');
  if (old) old.remove();
  const ov = document.createElement('div');
  ov.id = 'fconfirm';
  ov.style.cssText = 'position:fixed;inset:0;z-index:95;background:'
    + 'rgba(0,0,0,.4);display:flex;align-items:center;justify-content:center;';
  const box = document.createElement('div');
  box.style.cssText = 'background:#fff;border-radius:12px;max-width:320px;'
    + 'width:88%;padding:16px 16px calc(14px);box-sizing:border-box;';
  const txt = document.createElement('div');
  txt.style.cssText = 'font-size:14px;line-height:1.6;color:#222;margin-bottom:14px;';
  txt.textContent = msg;
  const row = document.createElement('div');
  row.style.cssText = 'display:flex;gap:8px;justify-content:flex-end;';
  const mk = (label, cls, fn) => {
    const b = document.createElement('button');
    b.textContent = label;
    b.style.cssText = 'min-height:36px;padding:4px 14px;border-radius:8px;'
      + (cls ? 'border-color:var(--blue);background:var(--blue);color:#fff;'
             : 'color:var(--gray);');
    b.onclick = () => { ov.remove(); if (fn) fn(); };
    return b;
  };
  row.appendChild(mk('取消', '', null));
  row.appendChild(mk(okLabel || '查询', 'primary', onOk));
  box.appendChild(txt); box.appendChild(row); ov.appendChild(box);
  document.body.appendChild(ov);
}

/* ===== 2.20 新架构：本地缓存（骨架+历史）+ 双版本号失效 + 请求式历史 =====
   骨架：localStorage 秒出会话列表；历史：localStorage 秒出当前会话消息。
   双版本号键 = '网页VER|服务端VER'（hello.d.ver），任一变化即清空重下。
   请求式历史：发 {t:'req',id,c:'hist'|'hist_prev',...} → {t:'res',id,k,v}。
   直播仍走快照（snap 每拍全文），缓存只在快照未到达前兜底秒显。 */

/* ============ 本专项 C1/C3：占位卡 IndexedDB 持久化与善后 ============
   与快照同库 trae_webm_idb 的 snap_pend 表（keyPath='did'）——跨刷新/跨切号
   不丢卡。镜像策略：每 5 秒把「带 did 的卡」整表重写（单写者，不互抢）。 */
function pendIdbSync(){
  const rows = (S.pending || []).filter(p => p.did).map(p => ({
    did: String(p.did), convSid: p.convSid || '', conv: p.conv || '',
    uid: p.uid || '',
    /* 2026-12-18：跨刷新必须带上服务器标识——否则重载后卡没有 srv，
       切到别的服务器时会被当成「本服务器的孤儿卡」误判误弹。 */
    srv: p.srv || '', box: p.box || '', port: p.port || '',
    text: p.text || '', state: p.state || 'sending', ts: p.ts || Date.now()
  }));
  _idbReq('snap_pend', 'readwrite', st => {
    st.clear();
    rows.forEach(r => st.put(r));
    return null;
  }).catch(() => {});
}
function pendIdbLoad(){
  return _idbReq('snap_pend', 'readonly', st => st.getAll()).then(rows => {
    (rows || []).forEach(r => {
      if (!r || !r.did) return;
      if (S.pending.some(x => x.did === r.did)) return;
      S.pend_seq++;
      S.pending.push({id: S.pend_seq, kind: 'send', text: r.text || '',
                      state: r.state || 'sending', ts: r.ts || Date.now(),
                      conv: r.conv || '', convSid: r.convSid || '',
                      uid: r.uid || _sidUid(r.convSid) || '',
                      srv: r.srv || '', box: r.box || '', port: r.port || '',
                      did: r.did});
    });
    if (S.pending.length) renderAll();
  }).catch(() => {});
}
/* 2026-12-18（老板令）：占位卡按会话挂——会话没了，卡就跟着会话一起消失，
   **不再单独弹「所属对话已不存在」提醒**。判定只看本服务器：
   · 卡没有服务器标识（旧卡）→ 不判、不撤，等它按原寿命自然销；
   · 卡属于别的服务器（切到宿舍时家里 HT 的卡）→ 一律不参与，绝不误报；
   · 本服务器且会话列表已知、确实找不到该 sid → 静默撤卡。 */
function pendOrphan(p){
  if (!p.convSid) return false;
  if (!p.srv || p.srv !== _srvTagNow()) return false;
  const cv = (S.snap && S.snap.convs) || [];
  if (!cv.length) return false;                 /* 列表未知：不判，免误报 */
  if (cv.some(r => r && r[0] === 'c' && (r[4] || '') === p.convSid)) return false;
  return true;                                  /* 真孤儿 → 静默撤 */
}
/* 本文件早于 缓存.js 加载，_idbReq 尚未就绪 → 延后一拍再恢复存卡 */
setTimeout(pendIdbLoad, 1500);