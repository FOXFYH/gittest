'use strict';

/* 2026-12-27 老板令：定时/催工正文必填——不再有「默认文本」代填，空内容不许提交。 */

let 自激活_待确认 = null;

function 自激活_状态行(st, msg, color){
  if (!st) return;
  st.textContent = msg || '';
  st.style.color = color || '#666';
}

function 定时入快照(snap){
  /* 快照到达：把定时任务列表落到全局，供右键菜单/面板读取；
     若自我激活面板正开着，就地刷新其列表，并对账「服务器确认」状态行。
     2.79：**仅当快照确实带「定时」字段才覆盖 S.定时**——命令路径 / 初连等快照
     可能不带该字段，旧实现会当成空把它清掉 → 会话行 ⏰ 角标被误清（铃铛时有时无）。
     服务端 命令路由 0.14 起已在快照广播前统一补注入该字段（双保险）。 */
  if (snap && Object.prototype.hasOwnProperty.call(snap, '定时')){
    const l = snap['定时'];
    S.定时 = Array.isArray(l) ? l : [];
  }
  自我激活刷新();
  自激活_对账();
  return S.定时;
}

function 定时取(sid){
  /* 0.459（老板 11:16 报「网页上看不到 8 个任务」·CDP 实测复现）：
     定时任务的 sid/锚 存的是 4 位终身号（如 0003），而会话行给的是完整 24 位 sid
     ——旧码只按完整 sid 比，永远 0 条。现补「sid 前 4 位」第三种匹配。 */
  if (!sid) return [];
  const s = String(sid);
  const s4 = s.length >= 4 ? s.slice(0, 4) : '';
  return (S.定时 || []).filter(t => t && (
    t.sid === s || (t['锚'] || '') === s ||
    (s4 && (t.sid === s4 || (t['锚'] || '') === s4))));
}

function 定时指纹(){
  return (S.定时 || []).map(t => (t && (t['锚'] || t.sid) || '') + ':' + (t && t.id || '')
      + ':' + (t && t.done || 0) + '/' + (t && t.total || 0)
      + ':' + (t && t['模式'] || '') + ':' + (t && t['催工次数'] || 0)
      + ':' + (t && t['待验'] && t['待验'].类型 || '')).sort().join('|');
}

function 闹钟后缀(sid){
  const n = 定时取(sid).length;
  return n ? (' ⏰' + (n > 1 ? String(n) : '')) : '';
}

function 自激活_时刻(n){
  /* next/created 自适配秒/毫秒（服务端 3.0 口径为秒），无法解析返回空。 */
  n = Number(n) || 0;
  if (!n) return '';
  const ms = n < 1e12 ? n * 1000 : n;
  const d = new Date(ms);
  return isNaN(d.getTime()) ? '' : d.toLocaleTimeString();
}

function 自激活_面板(sid, title){
  if (!sid){ flash('该会话无稳定 ID，暂不支持定时自我激活', 'var(--red)'); return; }
  if (typeof bsOpen !== 'function'){ flash('面板组件未就绪，请刷新后重试', 'var(--red)'); return; }
  自激活_放弃确认();                    /* 重开面板即作废旧确认等待 */
  const box = bsOpen('⏰ 定时自我激活 · ' + title);

  /* —— 新建：间隔（分钟）/ 次数 / 文本 —— */
  const mkLabel = (txt, parent) => {     /* 可见小标签（旧版占位符因有默认值
                                           不显示，用户只看到裸的 5、3，含义不明） */
    const l = document.createElement('div');
    l.className = 'bs_msg';
    l.style.cssText = 'padding:10px 18px 0;font-size:13px;color:#666';
    l.textContent = txt;
    (parent || box).appendChild(l);
  };
  const hint = document.createElement('div');
  hint.className = 'bs_msg';
  hint.textContent = '到点由电脑端临时借输入框发送，纯本地、不广播；'
    + '过期不补发、顺延。';
  box.appendChild(hint);
  const mkIn = (type, val, ph, parent) => {
    const i = document.createElement('input');
    i.className = 'bs_in'; i.type = type;
    if (val !== undefined) i.value = val;
    if (ph) i.placeholder = ph;
    (parent || box).appendChild(i);
    return i;
  };
  mkLabel('⓪ 模式：普通定时 / 催工');
  const inMode = document.createElement('select');
  inMode.className = 'bs_in';
  inMode.innerHTML = '<option value="普通">普通（按间隔发）</option>'
    + '<option value="催工">催工（闲置就提醒）</option>';
  box.appendChild(inMode);

  const normalBox = document.createElement('div');
  box.appendChild(normalBox);
  mkLabel('① 间隔：几分钟发一次', normalBox);
  const inMin = mkIn('number', '5', '间隔（分钟，≥1）', normalBox);
  mkLabel('② 次数：一共发几次', normalBox);
  const inTotal = mkIn('number', '3', '次数（≥1）', normalBox);

  const live = document.createElement('div');
  live.className = 'bs_msg';
  live.style.cssText = 'padding:2px 18px 0;font-size:13px;color:var(--blue)';
  const syncLive = () => {
    const min = Math.max(1, parseInt(inMin.value, 10) || 1);
    const total = Math.max(1, parseInt(inTotal.value, 10) || 1);
    live.textContent = '＝ 每 ' + min + ' 分钟发一次，共 ' + total + ' 次';
  };
  inMin.addEventListener('input', syncLive);
  inTotal.addEventListener('input', syncLive);
  syncLive();
  normalBox.appendChild(live);

  /* 催工参数（2026-12-27 老板令·网页端可看可设） */
  const cgBox = document.createElement('div');
  cgBox.style.display = 'none';
  box.appendChild(cgBox);
  mkLabel('窗口：多少分钟内催（分钟）', cgBox);
  const inWin = mkIn('number', '1440', '窗口（分钟，≥1）', cgBox);
  mkLabel('闲置阈值：闲多久就催（秒）', cgBox);
  const inIdle = mkIn('number', '30', '闲置（秒，≥30）', cgBox);
  mkLabel('死闸：一直显示在忙多久发确认（分钟）', cgBox);
  const inDead = mkIn('number', '60', '死闸（分钟，≥1）', cgBox);
  const cgTip = document.createElement('div');
  cgTip.className = 'bs_msg';
  cgTip.style.cssText = 'padding:2px 18px 0;font-size:13px;color:#666';
  cgTip.textContent = '窗口内不限次数：每次闲置满阈值就提醒，直到窗口结束。';
  cgBox.appendChild(cgTip);
  const syncMode = () => {
    const cg = (inMode.value === '催工');
    normalBox.style.display = cg ? 'none' : '';
    cgBox.style.display = cg ? '' : 'none';
  };
  inMode.addEventListener('change', syncMode);
  syncMode();

  mkLabel('③ 发送内容（必填）：写清到点要让 AI 干什么');
  const inText = mkIn('text', '', '必填：写清这次定时/催工要让 AI 干什么');
  const goBtns = document.createElement('div');
  goBtns.className = 'bs_btns';
  goBtns.appendChild(bsBtn('取消', '', () => { 自激活_放弃确认(); bsClose(); }));
  goBtns.appendChild(bsBtn('＋ 开始定时', 'primary', () => {
    if (srvNeedOnline('定时')) return;
    const text = (inText.value || '').trim();
    if (!text){                        /* 2026-12-27 老板令：正文必填，不默认代填 */
      if (typeof flash === 'function')
        flash('请先填「发送内容」：定时/催工必须写清要干什么，不再默认代填', 'var(--red)');
      return;
    }
    const ids = new Set(定时取(sid).map(t => t && t.id));
    if (inMode.value === '催工') {
      const win = Math.max(1, parseFloat(inWin.value) || 1440);
      const idle = Math.max(30, parseFloat(inIdle.value) || 60);
      const dead = Math.max(1, parseFloat(inDead.value) || 60);
      const desc = '催工 窗口' + win + '分/闲置' + idle + 's/死闸' + dead
        + '分（不限次数）';
      srvOpSend('sched_add',
                [sid, text, 0, 0, '催工', win * 60, idle, dead * 60],
                '下发催工', desc);
      自激活_下发确认({kind: 'add', sid, ids, desc});
      return;
    }
    const min = Math.max(1, parseInt(inMin.value, 10) || 1);
    const total = Math.max(1, parseInt(inTotal.value, 10) || 1);
    srvOpSend('sched_add', [sid, text, min, total], '下发定时',
             '每 ' + min + ' 分钟 × ' + total + ' 次');
    自激活_下发确认({kind:'add', sid, ids, desc:'每 ' + min + ' 分钟 × ' + total + ' 次'});
  }));
  box.appendChild(goBtns);

  const stat = document.createElement('div');
  stat.id = 'sched_stat';
  stat.className = 'bs_msg';
  stat.style.cssText = 'padding:4px 18px 0;font-size:14px;min-height:22px;color:#666';
  stat.textContent = '　';
  box.appendChild(stat);

  /* —— 已有任务：查看 / 删除 —— */
  const hd = document.createElement('div');
  hd.className = 'bs_msg';
  hd.textContent = '已有任务（本会话）';
  box.appendChild(hd);
  const list = document.createElement('div');
  list.id = 'sched_list';
  list.dataset.sid = sid;
  box.appendChild(list);
  自激活_渲染列表(list, sid);

  const tail = document.createElement('div');
  tail.className = 'bs_btns';
  tail.appendChild(bsBtn('🔄 刷新', '', () => {
    if (srvNeedOnline('刷新定时')) return;
    srvOpSend('sched_ls', sid, '刷新定时');
    自激活_状态行($('sched_stat'), srvOpText('sent', '刷新定时'),
                  SRV_PHASE.sent[1]);
  }));
  tail.appendChild(bsBtn('🗑 取消本会话全部定时', 'danger', () => {
    uiConfirm('🗑 取消本会话全部定时',
      '清空本会话的全部定时自我激活任务？', '清空', () => {
        if (srvNeedOnline('取消定时')) return;
        srvOpSend('sched_clear', sid, '清空定时');
        自激活_下发确认({kind:'clear', sid, desc:'本会话全部定时'});
      });
  }));
  box.appendChild(tail);
}

function 自激活_放弃确认(){
  if (自激活_待确认 && 自激活_待确认.timer) clearTimeout(自激活_待确认.timer);
  自激活_待确认 = null;
}

function 自激活_下发确认(p){
  自激活_放弃确认();
  p.timer = setTimeout(() => {
    if (自激活_待确认 !== p) return;
    自激活_状态行($('sched_stat'),
      srvOpText('fail', null, '5 秒内服务器未确认，请点「🔄 刷新」重试'),
      SRV_PHASE.fail[1]);
    自激活_待确认 = null;
  }, 5000);
  自激活_待确认 = p;
  const 标签 = p.kind === 'clear' ? '清空定时'
             : (p.kind === 'del' ? '取消定时' : '下发定时');
  自激活_状态行($('sched_stat'),
    srvOpText('sent', 标签, p.desc || ''), SRV_PHASE.sent[1]);
}

function 自激活_对账(){
  const p = 自激活_待确认;
  if (!p) return;
  const rows = 定时取(p.sid);
  const st = $('sched_stat');
  if (p.kind === 'add'){
    const 新 = rows.find(t => t && t.id && !p.ids.has(t.id));
    if (!新) return;                          /* 尚未出现，继续等 */
    const nx = 自激活_时刻(新.next);
    自激活_状态行(st, '✅ 定时已生效：' + (p.desc || '')
      + (nx ? ' ｜ 下次 ' + nx : ''), SRV_PHASE.ok[1]);
  } else if (p.kind === 'del'){
    if (rows.some(t => t && t.id === p.jid)) return;   /* 还在，继续等 */
    自激活_状态行(st, '✅ 已取消该定时任务', SRV_PHASE.ok[1]);
  } else if (p.kind === 'clear'){
    if (rows.length) return;
    自激活_状态行(st, '✅ 已取消本会话全部定时', SRV_PHASE.ok[1]);
  }
  自激活_放弃确认();
}

function 自激活_渲染列表(list, sid){
  /* 从本地快照 S.定时 渲染；命令下发后等下一拍快照自动刷新。
     若面板仍开着，下次快照到达时可再调本函数（见 自我激活刷新）。 */
  const rows = 定时取(sid);
  list.innerHTML = '';
  if (!rows.length){
    const e = document.createElement('div');
    e.className = 'bs_msg'; e.textContent = '（暂无）';
    list.appendChild(e);
    return;
  }
  rows.forEach(t => {
    const row = document.createElement('div');
    row.className = 'bs_it';
    const ic = document.createElement('span');
    ic.className = 'ic'; ic.textContent = '⏰';
    const tx = document.createElement('span');
    const tj = t.text ? String(t.text).slice(0, 30) : '（默认文本）';
    const nx = 自激活_时刻(t.next);
    if (t['模式'] === '催工') {
      const win = Math.max(0, Math.round(
        (Number(t['窗口到'] || 0) - Date.now() / 1000) / 60));
      const dy = (t['待验'] && t['待验'].类型)
        ? ('待验中(' + t['待验'].类型 + ')') : '正常';
      tx.textContent = tj + '  · 催工 · 窗口剩 ' + win + ' 分 · 已催 '
        + (t['催工次数'] || 0) + ' 次 · ' + dy;
    } else {
      const ev = Math.round((Number(t.every) || 0) / 6) / 10;   // 秒 → 分钟(1位)
      tx.textContent = tj + '  · 每 ' + ev + ' 分钟 · 已发 '
        + (t.done || 0) + '/' + (t.total || 0) + (nx ? ' · 下次 ' + nx : '');
    }
    const del = document.createElement('span');
    del.textContent = '取消定时'; del.style.cssText = 'margin-left:auto;color:#c62828';
    del.onclick = e => {
      e.stopPropagation();
      if (srvNeedOnline('取消定时')) return;
      srvOpSend('sched_del', t.id, '取消定时');
      自激活_下发确认({kind:'del', sid, jid: t.id});
    };
    row.appendChild(ic); row.appendChild(tx); row.appendChild(del);
    list.appendChild(row);
  });
}

function 自我激活刷新(){
  /* 快照更新后，若自我激活面板正开着，就地重绘列表（保持输入框内容）。 */
  const list = $('sched_list');
  if (!list) return;
  const sheet = list.closest('#bs_sheet');
  if (sheet && !sheet.classList.contains('on')) return;   // 面板已收起，不必刷
  const sid = list.dataset.sid || '';
  if (sid) 自激活_渲染列表(list, sid);
}

function 自我激活菜单项(sid, title, ov){
  /* 在会话右键菜单尾部（取消按钮之前）插入「⏰ 定时自我激活」，
     文案带本会话现有任务数。由 会话列表.js convMenuOpen 调用。 */
  const sheet = ov.querySelector('.cmsheet');
  if (!sheet) return;
  if (sheet.querySelector('button[data-act="sched"]')) return;   /* 真源表已有定时项，不重复 */
  const n = 定时取(sid).length;
  const b = document.createElement('button');
  b.dataset.act = 'sched';
  b.textContent = '⏰ 定时自我激活' + (n ? '（' + n + '）' : '');
  const cancel = sheet.querySelector('.cmcancel');
  sheet.insertBefore(b, cancel || null);
  b.onclick = e => {
    e.stopPropagation();
    ov.remove();
    自激活_面板(sid, title);
  };
}