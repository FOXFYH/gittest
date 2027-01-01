'use strict';
 /* 提示词库.js（网页端）  版本 2.504  日期 2027-01-01
   2.504（老板 2027-01-01 22:05 令「设置页搞的提示词库别放设置页了，小账本新建一个分页，
   词库放到这边，做好竖版的——原来一行横向小钮顶出天了」）：
   ① 撤销 2.288 的设置页 fieldset 挂载（build/插 lbl_ver 前）；
   ② 新增 window.plibMount(host)＝缓存查看器「② 词库」分页挂载口，每次 draw 重建；
   ③ 渲染改竖版列表：每条一行（类别色点＋标题＋代码·版本·字数），点行展开全文；
   数据/同步/自动补仓/消息折叠供词（plibHintSegs/plibHintByCodes）链路全部不变。 */
(function(){
  const KEY = 'plib_cache_v1';
  let L = load();
  let tried = false;
  const _reqAt = {};
  let _els = null;          /* mount 后的 DOM 引用（分页切换会清容器，每次 mount 重建） */
  function requestCodes(codes){
    try{
      if (typeof cmd !== 'function') return;
      const now = Date.now(), out = [];
      (codes || []).forEach(function(c){
        c = String(c == null ? '' : c).trim();
        if (!c || L.txt[c] != null) return;
        if (now - Number(_reqAt[c] || 0) < 60000) return;
        _reqAt[c] = now;
        out.push(c);
      });
      if (out.length) cmd('plib_get', out.slice(0, 20));
    }catch(e){}
  }
  /* 服务端提示词库模块只推差异（add/del/upd 代码）：缺的自动索取、删的本地清掉 */
  window.plibTakeDiff = function(d){
    try{
      const add = (d && Array.isArray(d.add)) ? d.add : [];
      const upd = (d && Array.isArray(d.upd)) ? d.upd : [];
      if (add.length || upd.length) requestCodes(add.concat(upd));
      const del = (d && Array.isArray(d.del)) ? d.del : [];
      if (del.length){
        del.forEach(function(c){ try { delete L.txt[c]; delete L.ver[c]; } catch(e){} });
        save();
      }
    }catch(e){}
  };

  function load(){
    try {
      const o = JSON.parse(localStorage.getItem(KEY) || '{}') || {};
      if (!o.txt) o.txt = {};
      if (!o.ver) o.ver = {};
      return o;
    } catch(e){ return {txt:{}, ver:{}}; }
  }
  function save(){
    try { localStorage.setItem(KEY, JSON.stringify(L)); } catch(e){}
  }
  function esc(s){
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => (
      {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }

  /* 类别 → 色点颜色（缓存到本机=实心，缺=空心虚线） */
  const KIND_COLOR = {
    '全局': '#7aa7d9', '岗位': '#8bbf7a', '系统': '#b39ddb',
    '自定': '#e0a45f', '人类': '#d98ba6', '私有头': '#9aa7b5'
  };

  /* —— 2.504 竖版挂载：查看器「② 词库」分页每次 draw 都重调（容器已被清空） —— */
  window.plibMount = function(host){
    if (!host) return;
    host.innerHTML =
      '<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;'
      + 'padding:10px 2px;background:#fff;border:1px solid #e6ebf0;border-radius:12px;margin:0 0 12px;">'
      +   '<span id="plib_stat" style="flex:1;min-width:0;font-size:12px;color:#6b7b8c;">尚未同步</span>'
      +   '<select id="plib_convsel" title="按会话拼贴（只用本机缓存）" '
      +     'style="max-width:130px;font-size:12px;padding:3px 6px;border-radius:8px;'
      +     'border:1px solid #99c;background:#f3f6ff;flex:0 0 auto;min-height:26px;">'
      +     '<option value="">拼贴…</option></select>'
      +   '<button id="plib_sync" title="立即与服务端对账（只收代码+版本）" '
      +     'style="font-size:12px;padding:4px 10px;border-radius:8px;flex:0 0 auto;min-height:26px;">对账</button>'
      +   '<button id="plib_clear" title="清空本机提示词缓存" '
      +     'style="font-size:12px;padding:4px 10px;border-radius:8px;flex:0 0 auto;min-height:26px;">清空</button>'
      + '</div>'
      + '<div id="plib_rows" style="background:#fff;border:1px solid #e6ebf0;'
      +   'border-radius:12px;overflow:hidden;margin:0 0 12px;"></div>'
      + '<pre id="plib_view" style="display:none;white-space:pre-wrap;word-break:break-all;'
      +   'max-height:45vh;overflow:auto;background:#fff;border:1px solid #ccd;'
      +   'border-radius:10px;padding:10px;font-size:12px;line-height:1.55;"></pre>'
      + '<div id="plib_copyrow" style="display:none;margin-top:8px;">'
      +   '<button id="plib_copy" style="width:100%;padding:8px;">📋 复制这段</button>'
      + '</div>';
    _els = {
      root: host,
      stat:  host.querySelector('#plib_stat'),
      rows:  host.querySelector('#plib_rows'),
      sel:   host.querySelector('#plib_convsel'),
      view:  host.querySelector('#plib_view'),
      copyrow: host.querySelector('#plib_copyrow')
    };
    host.querySelector('#plib_sync').onclick = () => sync(true);
    host.querySelector('#plib_clear').onclick = () => {
      L = {txt:{}, ver:{}}; save(); tried = false;
      flash('已清空本机提示词缓存，稍后自动重新取', 'var(--orange)');
      render(); sync(false);
    };
    _els.sel.onchange = (e) => {
      const sid = e.target.value;
      e.target.value = '';
      if (sid) showConv(sid);
    };
    host.querySelector('#plib_copy').onclick = () => {
      const t = (_els.view && _els.view.textContent) || '';
      if (t) copyText(t);
    };
    render();
  };
  function _alive(){
    try { return !!(_els && _els.root && document.body.contains(_els.root)); }
    catch(e){ return false; }
  }

  /* —— 与服务端对账：平时只拿代码+版本 —— */
  function sync(manual){
    if (typeof srvNeedOnline === 'function' && srvNeedOnline('提示词库')) return;
    if (manual) window.__plibManual = 1;
    if (manual && typeof srvOpSend === 'function'){
      srvOpSend('plib_idx', null, '提示词库对账');
    } else if (typeof cmd === 'function'){
      cmd('plib_idx', null);
    }
  }

  function onIdx(v){
    v = v || {};
    if (v.err){
      setStat('⚠ ' + v.err);
      return;
    }
    const idx = Array.isArray(v.idx) ? v.idx : [];
    const conv = Array.isArray(v.conv) ? v.conv : [];
    /* 老板 2026-12-09：真有变化才提示——例行核对（含每 4 分钟那次）静默；
       只有条目签名变了、或用户手动点「对账」时才弹那条提醒。 */
    const _sig = idx.map(function(e){ return String(e.c) + ':' + String(e.v); }).join('|');
    const _prevSig = L._sig;
    const _manual = !!window.__plibManual; window.__plibManual = 0;
    const _changed = (_prevSig != null && _prevSig !== _sig);
    /* 缓存只留当前仍在用的代码（改过的旧码清掉，省空间也防串版本） */
    const txt = {}, ver = {};
    idx.forEach(e => {
      if (L.txt[e.c] != null && L.ver[e.c] === e.v){
        txt[e.c] = L.txt[e.c]; ver[e.c] = e.v;
      }
    });
    L = {idx: idx, conv: conv, n: v.n || idx.length, ts: v.ts || '',
         txt: txt, ver: ver, _sig: _sig};
    save();
    const miss = idx.filter(e => ver[e.c] !== e.v).map(e => e.c);
    render();
    if (miss.length){
      setStat((v.n || idx.length) + '条·缺' + miss.length + '…');
      requestCodes(miss);
    } else {
      setStat((v.n || idx.length) + '条·全缓存✓');
      if (_changed || _manual)
        flash('提示词库已是最新（' + (v.n || idx.length) + ' 条）', 'var(--green)');
    }
  }

  function onText(v){
    const items = (v && v.items) || {};
    let n = 0;
    Object.keys(items).forEach(c => {
      L.txt[c] = items[c];
      delete _reqAt[c];              /* 已取回，解除节流标记 */
      if (L.idx) L.idx.forEach(e => { if (e.c === c) L.ver[c] = e.v; });
      n++;
    });
    save();
    render();
    if (n) redrawMsgs();          /* 全文到齐后重画消息，折叠按钮立即出现 */
    const total = (L.idx || []).length;
    const have = (L.idx || []).filter(e => L.txt[e.c] != null).length;
    setStat(total + '条·已缓' + have + (have < total ? '·缺' + (total - have) : '✓'));
    if (n) flash('已取回 ' + n + ' 条提示词全文', 'var(--green)');
  }

  function setStat(t){
    if (_els && _els.stat) _els.stat.textContent = t;
  }

  /* —— 2.504 渲染：竖版，一条提示词一行（色点＋标题＋代码·版本·字数），点行看全文 —— */
  function render(){
    if (!_alive()) return;            /* 分页没开着：静默跳过，等下次 mount 再画 */
    const idx = L.idx || [];
    const rows = _els.rows;
    if (!idx.length){
      rows.innerHTML = '<div style="padding:14px;font-size:13px;color:#8a98a6;">'
        + '暂无提示词（连上服务端后点「对账」同步）</div>';
      setStat('无缓存');
      _fillSel();
      return;
    }
    let html = '';
    idx.forEach(e => {
      const has = L.txt[e.c] != null;
      const col = KIND_COLOR[e.k] || '#9aa7b5';
      const ver8 = String(e.v || '').slice(0, 8);
      html += '<div class="plib_row" data-c="' + esc(e.c) + '" style="display:flex;'
        + 'align-items:center;gap:8px;padding:9px 12px;'
        + 'border-bottom:1px solid #f1f4f7;cursor:pointer;" '
        + 'title="' + esc(e.k) + '｜' + esc(e.t) + '｜' + esc(e.z) + '字'
        + (e.u > 1 ? '｜' + e.u + '个会话共用' : '')
        + (has ? '｜已缓存' : '｜未缓存，点行自动取回') + '">'
        +   '<span style="flex:none;width:10px;height:10px;border-radius:50%;'
        +     'border:1px ' + (has ? 'solid' : 'dashed') + ' ' + col + ';'
        +     (has ? 'background:' + col + ';' : 'background:#fff;') + '"></span>'
        +   '<span style="flex:1;min-width:0;font-size:13px;font-weight:600;'
        +     'white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">'
        +     esc(e.t || e.c) + '</span>'
        +   '<span style="flex:none;font-size:11px;color:#8a98a6;'
        +     'font-family:Menlo,monospace;">' + esc(e.c) + '·' + esc(ver8)
        +     '·' + esc(e.z) + '字</span>'
        + '</div>';
    });
    rows.innerHTML = html;
    rows.querySelectorAll('.plib_row').forEach(r => {
      r.onclick = () => showCode(r.getAttribute('data-c'));
    });
    _fillSel();
  }

  function _fillSel(){
    if (!_els || !_els.sel) return;
    const conv = (L.conv || []).filter(c => !/（临时）\s*$/.test(String(c.sid || '')));
    let oh = '<option value="">拼贴…</option>';
    conv.forEach(c => {
      oh += '<option value="' + esc(c.sid) + '">' + esc(c.n || c.sid) + '</option>';
    });
    _els.sel.innerHTML = oh;
  }

  function showCode(code){
    const e = (L.idx || []).find(x => x.c === code) || {};
    const t = L.txt[code];
    if (!_els || !_els.view) return;
    _els.view.style.display = ''; _els.copyrow.style.display = '';
    _els.view.textContent = (t == null)
      ? '（本机还没缓存这条，已自动请求取回）\n' + (e.t || '')
      : t;
    if (t == null) requestCodes([code]);
    _els.view.scrollIntoView({block: 'nearest'});
  }

  function showConv(sid){
    const c = (L.conv || []).find(x => String(x.sid) === String(sid)) || {};
    const parts = c.p || [];
    const miss = [];
    const txts = parts.map(([k, code]) => {
      if (L.txt[code] == null) miss.push(code);
      return (L.txt[code] != null) ? L.txt[code] : '〔' + k + ' ' + code + ' 未缓存〕';
    });
    if (!_els || !_els.view) return;
    _els.view.style.display = ''; _els.copyrow.style.display = '';
    _els.view.textContent = '【' + (c.n || sid) + '】拼贴全文（' + parts.length + ' 段）\n\n'
                     + txts.join('\n\n');
    if (miss.length) requestCodes(miss);
    _els.view.scrollIntoView({block: 'nearest'});
  }

  /* —— 挂事件：索引/全文两条 ev；首帧快照后自动对账一次 —— */
  if (typeof onEv === 'function'){
    const _old = onEv;
    onEv = function(kind, v){
      if (kind === 'plib_idx'){ onIdx(v); return; }
      if (kind === 'plib_text'){ onText(v); return; }
      if (!tried && (kind === 'snap' || kind === 'snap_pane')){
        tried = true;
        setTimeout(() => sync(false), 800);
      }
      return _old(kind, v);
    };
  }

  window.plibSync = () => sync(true);

  /* 自动补仓（平时按缺额补仓）：登录后首轮 3 秒内对账一次，
     之后每 4 分钟一次；未连上/页面隐藏时静默跳过（sync 内还有
     srvNeedOnline 护栏），帧型复用 plib_idx/plib_text，不新增协议。 */
  (function plibAuto(){
    let _首轮 = false, _plibIv = null, _试 = 0;
    function _tick(){
      if (typeof gotHello === 'undefined' || !gotHello){
        if (++_试 > 30 && !_首轮){ clearInterval(_plibIv); _plibIv = setInterval(_tick, 240000); }
        return;
      }
      if (!_首轮){
        _首轮 = true;
        clearInterval(_plibIv);
        _plibIv = setInterval(_tick, 240000);
      }
      if (document.hidden) return;
      try { sync(false); } catch(e){}
    }
    _plibIv = setInterval(_tick, 3000);
  })();

  window.plibHintSegs = function(sid, title){
    try{
      const conv = L.conv || [];
      const h4 = String(sid || '').slice(0, 4);
      let c = conv.find(x => h4 && String(x.sid) === h4);
      if (!c && title) c = conv.find(x => String(x.n || '') === String(title));
      if (!c) return null;
      const MAP = {'私有头': 'sys', '全局': 'sys', '系统': 'sys',
                   '自定': 'usr', '人类': 'co', '岗位': 'ai'};
      const hz = {sys: '', usr: '', co: '', ai: ''};
      const miss = [];
      (c.p || []).forEach(function(pr){
        const k = MAP[pr[0]], code = pr[1];
        if (!k || !code) return;
        const t = L.txt[code];
        if (t == null){ miss.push(code); return; }
        hz[k] += String(t);
      });
      if (miss.length) requestCodes(miss.slice(0, 20));
      return (hz.sys || hz.usr || hz.co || hz.ai) ? hz : null;
    }catch(e){ return null; }
  };
  function redrawMsgs(){
    try{
      if (typeof renderMsgs !== 'function') return;
      if (typeof S !== 'object' || !S || !Array.isArray(S.msgs_last)
          || S.msgs_last.length !== 5) return;
      renderMsgs(S.msgs_last[0], S.msgs_last[1], S.msgs_last[2],
                 S.msgs_last[3], S.msgs_last[4]);
    }catch(e){}
  }

  window.plibHintByCodes = function(codes){
    try{
      const MAP = {'私有头': 'sys', '全局': 'sys', '系统': 'sys',
                   '自定': 'usr', '人类': 'co', '岗位': 'ai'};
      const arr = String(codes == null ? '' : codes)
                    .split(/[,，\s]+/).filter(Boolean);
      const hz = {sys: '', usr: '', co: '', ai: ''};
      const miss = [];
      const kindOf = function(code){
        const e = (L.idx || []).find(x => x.c === code);
        if (e && e.k) return e.k;
        const conv = L.conv || [];
        for (let i = 0; i < conv.length; i++){
          const pr = (conv[i].p || []).find(p => p[1] === code);
          if (pr) return pr[0];
        }
        return '';
      };
      arr.forEach(function(code){
        const k = MAP[kindOf(code)];
        const t = L.txt[code];
        if (t == null){ miss.push(code); return; }
        if (k) hz[k] += String(t);
      });
      if (miss.length) requestCodes(miss.slice(0, 20));
      return (hz.sys || hz.usr || hz.co || hz.ai) ? hz : null;
    }catch(e){ return null; }
  };
})();
