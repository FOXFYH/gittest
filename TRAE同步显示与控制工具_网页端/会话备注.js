'use strict';

function 备注入快照(snap){
  /* 快照到达：把备注字典落到全局，供渲染/指纹读取。
     2.221（与 2.79 定时同口径）：**只有快照确实带「备注」字段才覆盖**——
     抓取轮询在「命令排队让路」那一拍照样下发快照但跳过备注读取（纯本地富化
     整段跳过），旧实现把缺字段当空字典清掉；下一拍 snote 指纹没变又不补发，
     备注就永久消失。缺字段＝沿用上一次，绝不清空。 */
  if (snap && Object.prototype.hasOwnProperty.call(snap, '备注')){
    const d = snap['备注'];
    S.备注 = (d && typeof d === 'object') ? d : {};
  }
  if (!S.备注 || typeof S.备注 !== 'object') S.备注 = {};
  return S.备注;
}

function 备注取(sid){
  if (!sid) return '';
  const t = (S.备注 || {})[sid];
  return (typeof t === 'string') ? t : '';
}

function 备注后缀(sid){
  /* 有备注返回「（备注）」，无则返回空串——供 会话列表.js renderConvs 调用。 */
  const t = 备注取(sid);
  return t ? '（' + t + '）' : '';
}

function 备注指纹(){
  /* 备注字典的稳定指纹（按键排序拼接）——参与 convs_key 去重，
     保证备注变化也能触发重绘，且顺序变化不误触发。 */
  const d = S.备注 || {};
  return Object.keys(d).sort().map(k => k + ':' + d[k]).join('|');
}

function 备注菜单项(sid, title, ov){
  /* 在会话右键菜单尾部（取消按钮之前）插入「📝 编辑备注」。
     由 会话列表.js convMenuOpen 在拼好菜单后调用；缺失该钩子则整块可摘除。 */
  const sheet = ov.querySelector('.cmsheet');
  if (!sheet) return;
  if (sheet.querySelector('button[data-act="note"]')) return;   /* 真源表已有备注项，不重复 */
  const b = document.createElement('button');
  b.dataset.act = 'note';
  b.textContent = '📝 编辑备注';
  const cancel = sheet.querySelector('.cmcancel');
  sheet.insertBefore(b, cancel || null);
  b.onclick = e => {
    e.stopPropagation();
    ov.remove();
    if (!sid){ flash('该会话无稳定 ID，暂不支持备注', 'var(--red)'); return; }
    if (srvNeedOnline('备注')) return;
    备注DlgOpen(sid, title);
  };
}

/* ============ 备注就地弹层（替代原生 prompt） ============
   移动端内置浏览器/部分 WebView 会静默屏蔽原生 prompt()（调用后无弹窗无
   回执），故与 renameDlgOpen 同款改为自绘层：开层即有提示、输入框预填旧
   备注、取消/确定两键；提交走 srvOpSend('note_set',[sid,t],标签) 四态，
   空文本＝删除。 */
/* 备注现值：与列表 _cvNoteTexts 同口径（终身号/前4位/稳定键/完整sid/标题逐个命中，
   旧完整 sid 键按前 4 位归并），保证「列表看得见的备注」一定进得了输入框。 */
function _备注现值(sid, title){
  try{
    if (typeof _cvAliasKeys === 'function' && typeof _cvNoteTexts === 'function'){
      const uid = (typeof _cvUidOf === 'function') ? _cvUidOf(sid, title, null) : '';
      const ts = _cvNoteTexts(_cvAliasKeys(sid, sid, title, uid), uid,
                             (typeof _cvSid4 === 'function') ? _cvSid4(sid) : '');
      if (ts.length) return ts[0];
    }
  }catch(e){}
  return 备注取(sid);
}
function _备注拆段(text){
  /* 备注＝「全局内容 名字:内容 名字:内容…」，全部空格分隔、英文冒号。
     拆出 head（第一个「名字:」之前的全局部分）与 items[{name,val}]（保序）。 */
  const out = { head: '', items: [] };
  const s = String(text || '').trim();
  if (!s) return out;
  const toks = s.split(/\s+/);
  let i = 0;
  const headParts = [];
  for (; i < toks.length; i++){
    if (/^[^\s:：]+[:：]/.test(toks[i])) break;
    headParts.push(toks[i]);
  }
  out.head = headParts.join(' ');
  for (; i < toks.length; i++){
    const m = toks[i].match(/^([^\s:：]+)[:：](.*)$/);
    if (m){
      out.items.push({name: m[1], val: m[2]});
    } else if (out.items.length){
      const it = out.items[out.items.length - 1];
      it.val += (it.val ? ' ' : '') + toks[i];
    } else {
      out.head += (out.head ? ' ' : '') + toks[i];
    }
  }
  return out;
}
function _备注合段(head, items){
  const arr = [];
  const h = String(head || '').trim();
  if (h) arr.push(h);
  (items || []).forEach(it => {
    if (!it || !it.name) return;
    arr.push(it.name + ':' + String(it.val || '').trim());
  });
  return arr.join(' ');
}
function 备注DlgOpen(sid, title){
  const old = $('notemask');
  if (old) old.remove();
  const cur = _备注现值(sid, title);
  const parts = _备注拆段(cur);
  const ov = document.createElement('div');
  ov.id = 'notemask';
  ov.style.cssText = 'position:fixed;inset:0;z-index:9999;'
    + 'background:rgba(0,0,0,.45);display:flex;align-items:center;'
    + 'justify-content:center;';
  const rows = parts.items.map((it, i) =>
    '<div class="noterow" data-i="' + i + '" style="display:flex;'
    + 'align-items:center;gap:6px;padding:3px 0;">'
    + '<span style="color:var(--gray,#8a98a6);font-size:13px;'
    + 'min-width:72px;max-width:120px;overflow:hidden;text-overflow:ellipsis;'
    + 'white-space:nowrap;" title="' + esc(it.name) + '">' + esc(it.name) + '</span>'
    + '<input class="noteval" data-i="' + i + '" autocomplete="off" '
    + 'autocapitalize="off" value="' + esc(it.val) + '" '
    + 'style="display:none;flex:1;box-sizing:border-box;padding:6px 8px;'
    + 'font-size:14px;border:1px solid var(--bd,#ccc);border-radius:6px;">'
    + '</div>').join('');
  ov.innerHTML = '<div style="background:#fff;border-radius:12px;'
    + 'padding:16px;width:88%;max-width:440px;box-shadow:0 8px 30px rgba(0,0,0,.3);">'
    + '<div style="font-weight:bold;font-size:15px;margin-bottom:6px;">'
    + '📝 编辑备注' + (title ? '<span style="font-weight:normal;color:var(--gray);'
      + 'font-size:12px;"> · ' + esc(title) + '</span>' : '') + '</div>'
    + '<div style="color:var(--gray);font-size:12px;margin-bottom:8px;">'
    + '上面写全局备注；下面点一个名字再写该名字的小尾巴，全部空格拼接、不换行'
    + '（格式：全局 名字:内容）。留空则删除。</div>'
    + '<input id="notein" autocomplete="off" autocapitalize="off" value="'
      + esc(parts.head) + '" style="width:100%;box-sizing:border-box;'
    + 'padding:10px;height:58px;font-size:15px;'
    + 'border:1px solid var(--bd,#ccc);border-radius:8px;">'
    + '<div style="margin-top:10px;border:1px solid var(--bd,#e3e6ea);'
    + 'border-radius:8px;padding:6px 8px;max-height:132px;overflow:auto;">'
    + '<div style="font-size:12px;color:var(--gray,#8a98a6);padding:0 0 4px;">'
    + '本条便签里的名字（点一行才可写）</div>'
    + (rows || '<div style="color:var(--gray,#aaa);font-size:12px;padding:4px 0;">'
       + '（本条备注里还没有名字）</div>')
    + '</div>'
    + '<div style="display:flex;gap:8px;margin-top:10px;">'
    + '<button id="notecancel" style="flex:1;padding:10px;border:1px solid '
      + 'var(--bd,#ccc);border-radius:8px;background:#f6f6f6;">取消</button>'
    + '<button id="noteok" style="flex:1;padding:10px;border:0;border-radius:8px;'
      + 'background:var(--blue,#1565c0);color:#fff;font-weight:bold;">确定</button>'
    + '</div></div>';
  document.body.appendChild(ov);
  /* 开层即反馈——手机端从此不会「点了没反应」。 */
  flash('编辑备注' + (title ? '「' + title + '」' : '') + '：留空则删除', 'var(--blue)');
  const inp = $('notein');
  const vals = ov.querySelectorAll('.noteval');
  let active = -1;
  const hideAll = () => {
    vals.forEach(v => { v.style.display = 'none'; });
    active = -1;
  };
  ov.querySelectorAll('.noterow').forEach(row => {
    row.onclick = () => {
      const i = parseInt(row.dataset.i, 10) || 0;
      if (active === i) return;
      hideAll();
      const v = ov.querySelector('.noteval[data-i="' + i + '"]');
      if (v){ v.style.display = ''; active = i; try { v.focus(); v.select(); } catch(e){} }
    };
  });
  ov.onclick = e => { if (e.target === ov) ov.remove(); };
  const close = () => ov.remove();
  $('notecancel').onclick = close;
  const go = () => {
    const items = [];
    ov.querySelectorAll('.noteval').forEach(v => {
      const i = parseInt(v.dataset.i, 10) || 0;
      const it = parts.items[i] || {};
      items.push({name: it.name || '', val: v.value || ''});
    });
    const t = _备注合段(inp.value, items);
    if (t === cur){ close(); flash('备注未变，未发送', 'var(--blue)'); return; }
    if (srvNeedOnline('备注')) return;              /* ①：未连 WS，命令不发出 */
    if (!srvOpSend('note_set', [sid, t], t ? '保存备注' : '删除备注')) return;
    close();
  };
  $('noteok').onclick = go;
  inp.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) go(); };
}