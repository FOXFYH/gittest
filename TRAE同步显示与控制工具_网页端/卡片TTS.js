'use strict';
/* 2.107（老板 2026-10-20 18:26/18:28）：三套 FOX 标记（play / ask / 新卡三段）同口径——
   头标之后按此优先级找收尾边界：① 先判是不是「下一个完整头标」（如 (@fox-play1)/(@fox-ask1)/
   第三套头标）⇒ 不是后缀：当前卡在此截断、并从该处另起一张新卡（同条消息可出多张卡）；
   ② 再判是不是「后缀标记的前三个字符 `(@f`」（且不构成完整头标）⇒ 合法收尾，并把残标
      一并吞到 `)`／行尾／下一个头标，避免残片留在正文；
   ③ 整段再无 `(@f` ⇒ 取头标之后【第一个空行】断句收尾（不再吞到消息末尾）；
   ④ 连空行都没有（单行到底）⇒ 不识别为卡片（当普通正文）并记一条告警。
   开头标记须写全（如 `(@fox-play1)`）。 */
const _FOX_ALL_HEAD = '\\(@fox-(?:play1|ask1|sys1|usr1|co1|ai1|lib1)\\s*\\)';
function _foxAllHeadRe(){ return new RegExp(_FOX_ALL_HEAD, 'g'); }
/* 未识别告警（10s 节流）：console + 诊断日志 + 一次性横幅，让问题立刻可见。 */
const _foxWarnT = {};
function foxClosedWarn(kind, head, tail){
  const now = Date.now();
  if (now - (_foxWarnT[kind] || 0) < 10000) return;
  _foxWarnT[kind] = now;
  const msg = '检测到 ' + head + ' 但未找到收尾边界（' + tail + '），已按普通正文显示';
  try { console.warn('[fox标记] ' + msg); } catch(e){}
  if (typeof diagLog === 'function'){ try { diagLog('⚠ ' + msg, 'bad'); } catch(e){} }
  if (typeof flash === 'function') flash('⚠ ' + msg, 'var(--orange)', 6000);
}
/* 通用扫描器：把某「头标」的卡片逐张摘出（按上述优先级找收尾）；onSeg(seg) 返回该段替换串。
   返回处理后的文本；unclosed=true 表示有头标且无任何合法收尾（未识别为卡片）。 */
function _foxScanCards(text, headRe, onSeg){
  const s = String(text == null ? '' : text);
  let outStr = '', pos = 0, unclosed = false;
  headRe.lastIndex = 0;
  let hm;
  while ((hm = headRe.exec(s))){
    const h0 = hm.index, h1 = h0 + hm[0].length;
    outStr += s.slice(pos, h0);
    const rest = s.slice(h1);
    const mHead = _foxAllHeadRe().exec(rest);       /* 下一个完整头标（零宽边界，不消费） */
    const iHead = mHead ? mHead.index : -1;
    const iAtf = rest.indexOf('(@f');                /* 下一个后缀前三字符 `(@f` */
    if (iAtf >= 0 && (iHead < 0 || iAtf < iHead)){
      /* ② `(@f` 合法后缀：消费残标——自 `(@f` 起吞到「最先到达的自然终点」：`)`（含）／
         换行前／下一个完整头标处（截断、不消费头标）／文末；避免残片（如 ox-play2）留在正文。 */
      const end = h1 + iAtf;
      const tail = s.slice(end);
      const jParen = tail.indexOf(')');
      const jNl = tail.indexOf('\n');
      const mNext = _foxAllHeadRe().exec(tail);
      const jHead = mNext ? mNext.index : -1;
      const cand = [tail.length];
      if (jParen >= 0) cand.push(jParen + 1);
      if (jNl >= 0) cand.push(jNl);
      if (jHead >= 0) cand.push(jHead);
      const ce = end + Math.min.apply(null, cand);
      const seg = s.slice(h1, end).trim();
      if (seg) outStr += onSeg(seg);
      pos = ce; headRe.lastIndex = ce;
    } else if (iHead >= 0){
      /* ① 下一个完整头标 ⇒ 当前卡在此截断；不消费头标（从该处另起一张新卡） */
      const end = h1 + iHead;
      const seg = s.slice(h1, end).trim();
      if (seg) outStr += onSeg(seg);
      pos = end; headRe.lastIndex = end;
    } else {
      /* ③ 整段再无 `(@f` ⇒ 第一个空行断句收尾 */
      const bm = /\n[ \t]*\n/.exec(rest);
      if (bm){
        const end = h1 + bm.index;
        const seg = s.slice(h1, end).trim();
        if (seg) outStr += onSeg(seg);
        pos = end + bm[0].length; headRe.lastIndex = pos;
      } else {
        /* ④ 单行到底、无后缀、无空行 ⇒ 不识别为卡片（当正文）＋告警 */
        unclosed = true;
        outStr += s.slice(h0, h1);
        pos = h1; headRe.lastIndex = h1;
      }
    }
  }
  outStr += s.slice(pos);
  return {text: outStr, unclosed: unclosed};
}
function foxPlayCards(txt, out){
  const r = _foxScanCards(txt, /\(@fox-play1\s*\)/g,
    seg => { out.push(seg); return '@@FPC' + (out.length - 1) + '@@'; });
  if (r.unclosed) foxClosedWarn('play', '(@fox-play1)', '(@f / 空行');
  return r.text;
}
/* ========== 2.21：AI 提问卡（用户 2026-10-01 规定） ==========
   (@fox-ask1) 开头、(@fox-ask2) 结尾包夹：AI 提问时用它把问题包起来，
   网页端渲染成琥珀色提问卡（比正文更抢眼），复用语音卡 ▶ 播放/TTS 通道可直接听题。
   2.107：与 foxPlayCards 同一收尾判定。 */
function foxAskCards(txt, out){
  const r = _foxScanCards(txt, /\(@fox-ask1\s*\)/g,
    seg => { out.push(seg); return '@@FAC' + (out.length - 1) + '@@'; });
  if (r.unclosed) foxClosedWarn('ask', '(@fox-ask1)', '(@f / 空行');
  return r.text;
}
/* ========== 2.77：专属提示词「三段折叠小卡片」（用户 2026-10-18 规定） ==========
   会话专属提示词由服务端 decorate（TRAE会话提示词管理器 1.32）拆成三段、各用一对
   FOX 标记包夹：系统 (@fox-sys1)…(@fox-sys2) / 用户 (@fox-usr1)…(@fox-usr2) /
   公司 (@fox-co1)…(@fox-co2)。网页端把三段合成**一张折叠小卡片**：平时只显示一排
   小标签（系统 ▸ / 用户 ▸ / 公司 ▸），点一个标签就展开该段内容、再点收起。
   2.107：三段各自按与语音卡/提问卡相同的收尾判定摘取（标记名不同，互不干扰）。 */
const FH_HEADS = ['(@fox-sys1', '(@fox-usr1', '(@fox-co1', '(@fox-ai1', '(@fox-lib1'];
/* 卡片开合状态 + 内容登记：快照每秒重画，开合要撑过重画 → 记在模块级表里（2.506 起键＝消息 id + 四段内容指纹） */
const _fh_state = {};      /* key -> {open:bool, which:'sys'|'usr'|'co'|''} */
const _fh_data = {};       /* key -> {hz:{sys,usr,co,ai}, mid}（2.506 起连带 mid 登记） */
/* 2.506（老板令 2027-01-02）：开合状态的钥匙必须「一条消息一把」。
   旧键只有四段内容指纹——同一会话每条消息插的专属词完全相同 ⇒ 全页卡片共用同一条
   状态：点开 A 卡后再点 B 卡的同一标签，会被判「已开→收起」，观感＝「点了不展开」。
   现改为「消息唯一标识 mid ＋ 四段内容」：mid 由渲染层传入（该消息自己的 id，重画之间
   恒定，绝不自增），拿不到 mid 时（排队条预演卡等单卡场景）退回纯内容指纹＝旧行为。
   分隔符用可见的 '|#|'，不用 U+0001/U+0002 这类控制字符（data-fhkey 要经 HTML 属性
   往返原样读回，控制字符有差异风险）。 */
function foxHintKey(hz, mid){
  const sep = '|#|';
  const m = String(mid == null ? '' : mid);
  return (m ? m + sep : '') + (hz.sys || '') + sep + (hz.usr || '') + sep
       + (hz.co || '') + sep + (hz.ai || '');
}
function foxHintCards(txt, out){
  const s0 = String(txt || '');
  let idx = -1;
  FH_HEADS.forEach(p => { const i = s0.indexOf(p); if (i >= 0 && (idx < 0 || i < idx)) idx = i; });
  if (idx < 0) return s0;                       /* 无头标 → 原样（不误伤别的标记） */
  const head = s0.slice(0, idx);
  let t = s0.slice(idx);
  const segs = {sys: [], usr: [], co: [], ai: []};
  let unclosed = false;
  const grab = (re, key) => {
    const r = _foxScanCards(t, re, seg => { segs[key].push(seg); return ''; });
    if (r.unclosed) unclosed = true;
    t = r.text;
  };
  grab(/\(@fox-sys1\s*\)/g, 'sys');
  grab(/\(@fox-usr1\s*\)/g, 'usr');
  grab(/\(@fox-co1\s*\)/g, 'co');
  grab(/\(@fox-ai1\s*\)/g, 'ai');
  /* 2.291（老板 2026-11-25 14:50 令）：服务端下发正文只夹「代码标记」
     (@fox-lib1)Q0001,Q0002(@fox-lib2)，不再重传提示词全文。这里只取代码，
     到本机提示词仓库镜像（提示词库.js）按码领取全文，拼回同一张折叠卡；
     内联四段（历史消息）优先，代码段只补空缺，绝不画两遍。 */
  const libCodes = [];
  {
    const rl = _foxScanCards(t, /\(@fox-lib1\s*\)/g, seg => { libCodes.push(seg); return ''; });
    if (rl.unclosed) unclosed = true;
    t = rl.text;
  }
  const hz = {sys: segs.sys.length ? segs.sys[segs.sys.length - 1] : '',
              usr: segs.usr.length ? segs.usr[segs.usr.length - 1] : '',
              co:  segs.co.length  ? segs.co[segs.co.length - 1]  : '',
              ai:  segs.ai.length  ? segs.ai[segs.ai.length - 1]  : ''};
  if (libCodes.length && typeof window.plibHintByCodes === 'function'){
    try{
      const h2 = window.plibHintByCodes(libCodes[libCodes.length - 1]);
      if (h2) ['sys', 'usr', 'co', 'ai'].forEach(k => { if (!hz[k] && h2[k]) hz[k] = h2[k]; });
    }catch(e){}
  }
  if (unclosed && !hz.sys && !hz.usr && !hz.co && !hz.ai)
    foxClosedWarn('hint', '(@fox-sys1/@fox-usr1/@fox-co1)', '(@f / 空行');
  /* 2.292：只有代码标记、本机镜像暂无全文（刚 plib_get 还在路上）→ 也不能把
     Q 代码露给用户：先把 lib 段整段摘掉，等全文到齐 redrawMsgs 重画出按钮。 */
  if (!hz.sys && !hz.usr && !hz.co && !hz.ai) return s0.replace(FLIB_ANY, '').replace(/\(@fox-lib1\s*\)?/g, '');
  out.push(hz);
  const h = head.replace(/\s+$/, '');
  return (h ? h + '\n' : '') + '@@FHC' + (out.length - 1) + '@@';
}
function foxHintHtml(hz, mid){
  const key = foxHintKey(hz, mid);
  /* 2.506：连带 mid 一起登记——点击后就地重画时必须用同一把钥匙，否则状态对不上别的卡 */
  _fh_data[key] = {hz: hz, mid: mid};
  const st = _fh_state[key] || (_fh_state[key] = {open: false, which: ''});
  const defs = [['系统', 'sys'], ['自定', 'usr'], ['人定', 'co'], ['岗位', 'ai']];
  let tabs = '';
  defs.forEach(function(d){
    const k = d[1], label = d[0];
    if (!hz[k]) return;                          /* 空段不出标签 */
    const on = (st.open && st.which === k);
    tabs += '<button class="fhbtn' + (on ? ' on' : '') + '" data-fh="' + k
          + '" title="' + label + '专属提示词">' + label + ' ▸</button>';
  });
  if (!tabs) return '';
  let pane = '';
  if (st.open && st.which && hz[st.which]){
    const names = {sys: '系统', usr: '自定', co: '人定', ai: '岗位'};
    pane = '<div class="fhpane"><div class="fhtitle">' + names[st.which]
         + '专属提示词</div><div class="fhbody">' + esc(hz[st.which]) + '</div></div>';
  }
  return '<div class="foxhint" data-fhkey="' + esc(key) + '">'
       + '<div class="fhrow">' + tabs + '</div>' + pane + '</div>';
}
function foxHintBind(root){
  (root || document).querySelectorAll('.foxhint .fhbtn').forEach(b => {
    b.onclick = e => {
      e.stopPropagation();
      const card = b.closest('.foxhint');
      if (!card) return;
      const key = card.getAttribute('data-fhkey') || '';
      const k = b.getAttribute('data-fh') || '';
      const st = _fh_state[key] || (_fh_state[key] = {open: false, which: ''});
      if (st.open && st.which === k){ st.open = false; st.which = ''; }  /* 再点收起 */
      else { st.open = true; st.which = k; }                            /* 点开该段 */
      const rec = _fh_data[key];
      if (rec && rec.hz){
        const tmp = document.createElement('div');
        tmp.innerHTML = foxHintHtml(rec.hz, rec.mid);  /* setter 不执行脚本（esc 已转义） */
        const nc = tmp.firstElementChild;
        if (nc){
          card.replaceWith(nc);
          foxHintBind(nc.parentNode || document);
        }
      }
    };
  });
}
/* 剥掉三段标记（「取回/重编」我发出的消息时用：把服务端追加的专属词段忽略，还原纯正文）——
   消掉整段（含标记与内容），并剪掉多余空行；不动别的标记（play/ask）。 */
function stripHintMarks(txt){
  let s = String(txt || '');
  s = _foxScanCards(s, /\(@fox-sys1\s*\)/g, () => '').text;
  s = _foxScanCards(s, /\(@fox-usr1\s*\)/g, () => '').text;
  s = _foxScanCards(s, /\(@fox-co1\s*\)/g, () => '').text;
  s = _foxScanCards(s, /\(@fox-ai1\s*\)/g, () => '').text;
  /* 2.291：代码标记段整段删（连代码一起），绝不把 Q0001 留在正文里。 */
  s = _foxScanCards(s, /\(@fox-lib1\s*\)/g, () => '').text;
  return s
    .replace(/\(@fox-(?:sys|usr|co|ai|lib)\d?\s*\)/g, '')
    .replace(/\n{3,}/g, '\n\n').replace(/[ \t]+\n/g, '\n').trim();
}
/* 2.164（老板 2026-11-15）：「我从手机发出去的文本，不管那边你怎么给我加小尾巴，
   我手机需要重新让它展示在输入框的时候，这些都要剥离掉」——
   凡是「文本要回到手机输入框 / 剪贴板 / 待办卡」的出口，一律先过 foxStripTail：
     ① play/ask 卡片标记：只摘标记、内容保留（那是 AI 说的话）；
     ② 四段专属提示词（sys/usr/co/ai）：连被包住的正文一起删；
     ③ 只在「四段删完后只剩空白」时才认定是服务端拼的尾巴——正文后面还有真内容
        （用户自己写了 (@fox-sys1)…(@fox-sys2)）就只摘标记、留内容；
     ④ 整条以段头开头（前面一个字都没有）＝用户自己写的，原样不动；
     ⑤ 未闭合的段（只有 (@fox-sys1) 没有收尾）按「吞到文末」处理——TR-19 那种
        残标必须连提示词正文一起吃干净（旧实现只删标记、把正文留下）；
     ⑥ 没有 '(@fox-' 的文本原样返回，一个字都不动。 */
const FSC_ANY = /\(@fox-sys1\s*\)([\s\S]*?)(?:\(@fox-sys2\s*\)|$)/g;
const FUC_ANY = /\(@fox-usr1\s*\)([\s\S]*?)(?:\(@fox-usr2\s*\)|$)/g;
const FCC_ANY = /\(@fox-co1\s*\)([\s\S]*?)(?:\(@fox-co2\s*\)|$)/g;
const FAI_ANY = /\(@fox-ai1\s*\)([\s\S]*?)(?:\(@fox-ai2\s*\)|$)/g;
/* 2.291：提示词代码段（服务端只下发代码）——整段连代码一起删，绝不让
   「Q0001,Q0002」这种代码串回到输入框/剪贴板/待办卡。 */
const FLIB_ANY = /\(@fox-lib1\s*\)([\s\S]*?)(?:\(@fox-lib2\s*\)|$)/g;
const FPLAY_ANY = /\(@fox-play\d?\s*\)/g;
const FASK_ANY  = /\(@fox-ask\d?\s*\)/g;
const FH_ANY    = /\(@fox-(?:sys|usr|co|ai|lib)\d?\s*\)/g;
/* 2.168（老板 2026-11-17）：「自报家门」头两行——凡总管命令投递都会强制带上，
   回填输入框/复制时必须剥掉，绝不让它跑到老板眼前。
   只认行首固定标记，避免误伤正文里自己写的【来自…】。 */
function _stripFromHead(txt){
  let t = String(txt == null ? '' : txt);
  if (!/^\s*【来自(?:·仿微信)?】/.test(t)) return t;
  t = t.replace(/^\s*【来自(?:·仿微信)?】[^\n]*\n/, '');
  t = t.replace(/^\s*【回信用】[^\n]*\n?/, '');
  t = t.replace(/^\s*\n/, '');
  return t;
}
function foxStripTail(txt){
  let s = String(_stripFromHead(txt) == null ? '' : _stripFromHead(txt));
  if (s.indexOf('(@fox-') < 0) return s;
  const raw = s;
  s = s.replace(FPLAY_ANY, '').replace(FASK_ANY, '').replace(FLIB_ANY, '');
  let idx = -1;
  FH_HEADS.forEach(p => { const i = s.indexOf(p); if (i >= 0 && (idx < 0 || i < idx)) idx = i; });
  if (idx > 0){
    const head = s.slice(0, idx), tail = s.slice(idx);
    /* 2.309（老板 20:57 令）：账本抓回来的正文末尾常多一行「展示更多」（TRAE 界面
       按钮文字被一起抓进正文）。旧逻辑把这点噪声当「用户自己写的内容」，于是判成
       「不是你写的尾巴」→ 整段专属提示词原样留在剪贴板。判定前先剔掉这类界面噪声行。 */
    const NOISE = /(?:^|\n)[ \t]*(?:展示更多|显示更多)[ \t]*(?=\n|$)/g;
    const cut = tail.replace(FSC_ANY, '').replace(FUC_ANY, '')
                    .replace(FCC_ANY, '').replace(FAI_ANY, '').replace(FH_ANY, '')
                    .replace(NOISE, '');
    /* 四段删完还剩真内容 ⇒ 这对标记是用户自己写在正文里的，只摘标记、内容全留；
       一点不剩（只剩空白/界面噪声）⇒ 确属服务端追加的尾巴，连内容整段砍。 */
    s = cut.trim() ? (head + tail.replace(FH_ANY, '').replace(NOISE, '')) : head;
  }
  s = s.replace(/\r\n?/g, '\n')
       .replace(/\n{3,}/g, '\n\n').replace(/[ \t]+\n/g, '\n').trim();
  if (!s && raw.trim()){
    s = raw.replace(FPLAY_ANY, '').replace(FASK_ANY, '').replace(FLIB_ANY, '')
           .replace(FH_ANY, '')
           .replace(/\n{3,}/g, '\n\n').trim();
  }
  return s;
}
/* 2.118（老板 2026-10-22 09:37/09:38）：「这里有不少卡片有提供一个复制按钮…复制都要剥离
   那些小尾巴」「涉及了人类的发言…被进入输入框的时候可能会加前后缀，点击复制的时候不需要
   复制这些」——**复制取纯正文**：
     ① 三套 FOX 标记（play/ask/sys/usr/co）的**标记本身**一律剥净；play/ask 卡里的文字是
        正文，保留；sys/usr/co 三段是服务端追加的专属提示词前后缀，整段丢弃（同 stripHintMarks）。
     ② 容错半截标记（如 `(@f`、`(@fox-play2` 缺右括号）一并清掉，杜绝残片进剪贴板。
     ③ 首行 14 位 DID 内部时间标记照旧剥（人类消息）。
   实现＝先 stripHintMarks（吃三段前后缀、含残标），再 stripFoxMarks（吃 play/ask 标记留正文）。 */
function stripFoxMarks(txt){
  return String(txt == null ? '' : txt)
    .replace(FLIB_ANY, '')                              /* 2.291：代码段连代码一起删 */
    .replace(/\(@fox-(?:play|ask)[12]\s*\)?/gi, '')      /* play/ask 前后标（容错缺右括号） */
    .replace(/\(@fox-[a-z]+\d?\s*\)?/gi, '')             /* 其余 FOX 标记兜底 */
    .replace(/\(@f[a-z\-]*\d?\s*\)?/gi, '')              /* 半截残标 `(@f…` */
    .replace(/\n{3,}/g, '\n\n').replace(/[ \t]+\n/g, '\n')
    .trim();
}
/* 2.138（老板 2026-10-26 23:23）：DID＝人类原话锚点——只有首行 14 位 DID 的才是我亲手发的
   消息；取回只认这一种，且必须还原成纯原话（去 DID/时间/方括号系统前缀/前后缀）。 */
function hasUserDid(txt){
  return /^\s*\d{14}(?!\d)/.test(String(txt == null ? '' : txt));
}
/* 剥系统注入外壳：开头时间行、首行【邮箱·到件】/【派工单提醒】/【监工…】方括号前缀、
   末尾「请打开『邮箱』分页查看。」 */
function stripSysWrapper(txt){
  let s = String(txt == null ? '' : txt);
  for (let i = 0; i < 3; i++){
    const t = s
      .replace(/^\s*(?:\d{4}[-/]\d{1,2}[-/]\d{1,2}[ T]+\d{1,2}:\d{2}(?::\d{2})?|\[\d{1,2}:\d{2}(?::\d{2})?\]|\d{1,2}:\d{2}(?::\d{2})?)[ \t]*\n?/, '')
      .replace(/^\s*【[^】\n]{1,24}】[^\n]*(?:\n|$)/, '');
    if (t === s) break;
    s = t;
  }
  s = s.replace(/\n?请打开「?[^\n」]{1,12}」?分页查看。?[ \t]*$/g, '');
  return s.replace(/\n{3,}/g, '\n\n').trim();
}
/* 复制/取回统一入口：isUser=true 时先剥系统外壳、首行 DID 与三段专属词，再剥 FOX 标记。 */
function copyPlain(txt, isUser){
  let s = String(txt == null ? '' : txt);
  /* 2.164：先吃尾部四段（必须在 stripHintMarks 之前——后者按「有没有收尾」判卡，
     未闭合段它只删标记、提示词正文会留下；这里在原文上按「吞到文末」处理） */
  s = foxStripTail(s);
  if (isUser){
    s = stripSysWrapper(s);
    s = stripHeadDid(s);
    s = stripHintMarks(s);
    s = stripSysWrapper(s);
  } else {
    s = stripHintMarks(s);
  }
  return stripFoxMarks(s);
}
/* 1.98：每段语音的会话内状态（阶段文案 + 颜色 + 已生成音频 BlobURL）。
   键＝正文文本本身：同一段文字只合成一次，再点 ▶ 直接重播（不重复生成）。 */
const _tts_state = {};
function ttsGet(seg){
  return _tts_state[seg] || (_tts_state[seg] = {st: '', cl: '', url: null});
}
function ttsStage(seg, st, cl){
  /* 阶段通知：先写进状态（快照重渲染卡片时沿用、阶段不丢），
     再就地更新当前已渲染的那张卡片的 .fpst 行 */
  const o = ttsGet(seg);
  o.st = st || ''; o.cl = cl || '';
  document.querySelectorAll('.foxplay').forEach(c => {
    if (c.getAttribute('data-seg') !== seg) return;
    const s = c.querySelector('.fpst');
    if (s){ s.textContent = o.st; s.style.color = o.cl || 'var(--gray)'; }
  });
}
function foxCardHtml(seg, ask){
  /* 1.96：全量显示原文（原先 >60 字截断加省略号，音频不可用时正文也看
     不全；用户规定必须全显示）。成本仅一行文字，不再截断。
     1.98：阶段通知行随卡片重建一起还原（取自 _tts_state）。
     1.99：阶段横幅**移到卡片最顶部**（用户2026-09-30指令）——正文一长
     （100 字以上）卡片就撑高，原先压在正文下方的提示行直接掉出视线，
     用户反馈「提示都看不到」。故 .fpst 必须排在 .fprow 之前，样式见
     CSS（负外边距撑满、贴齐顶边，空文本时 :empty 整条隐藏）。
     注意：st 为空时不要写入空白，否则 :empty 失效、会多出一条空横幅。
     2.04：按钮图标随播放态出——正在出声的那段显示 ⏸（暂停），其余 ▶。 */
  const o = _tts_state[seg];
  const st = o ? o.st : '', cl = o ? o.cl : '';
  const on = _foxOn(seg);
  return '<div class="foxplay' + (ask ? ' ask' : '') + '" data-seg="'
       + esc(seg) + '">'
       + '<div class="fpst"' + (cl ? ' style="color:' + cl + '"' : '')
       + '>' + esc(st) + '</div>'
       + '<div class="fprow"><span class="fptxt">'
       + (ask ? '❓ AI 提问：' : '🔈 ') + esc(seg) + '</span>'
       + '<button class="fpbtn" title="' + (on ? '暂停' : '播放语音') + '">'
       + (on ? '⏸' : '▶') + '</button></div>'
       + '</div>';
}
/* 2.00：一段 0.2 秒静音 WAV 的 base64（8000Hz / 16bit / 单声道）——用途：用户点 ▶ 的那一次手指手势里拿它当占位，把音频通道解锁。2.01 起循环播放（loop），当作「一直在播的假音频」占住已解锁的播放态，真音频到了只换源接着播。不这样做，云端音频 2~11 秒后才回来，早已脱离手势，play() 必被系统拦。 */
const FOX_SILENT = 'data:audio/wav;base64,UklGRqQMAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YYAMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA==';
let foxA = null;                 // 当前播放中的 Audio（新播放前停旧的）
let foxSeg = null;               // 2.04：当前正在播（或已暂停）的那段语音文本；null＝没在播
let foxPrimed = false;           // 2.00：音频通道是否已借用户手势解锁过（只解锁一次）
const _tts_pend = {};            // 在途请求：id → {ts, seg}
function foxUnlock(){
  /* 2.00：解锁音频通道，必须在**用户手势那一拍**里调用（foxPlay 开头）。
     2.01：改成「占位元素一直假装在播、真音频来了只换源接着播」（用户思路）——
     实测有效的正解是**复用同一个 audio 元素**，而不是另建一个新的：
       ① 手势里把 foxA 建出来、循环播 FOX_SILENT（无声，loop），元素就带着
          「已解锁、正在播放」的状态一直挂着，等真音频；
       ② 真音频到了，fpPlay 只把这个元素的 src 换掉接着播（loop 关掉），
          浏览器认的是这个元素已经开播过，不再当新的一次自动播放来拦。
     回调先置 null，别让静音播完/换源这些事改写横幅文案。解锁失败不报错——
     后面自动播被拦时，仍旧退回「请点击播放」让用户手点。 */
  if (foxPrimed) return;
  foxPrimed = true;
  try {
    foxA = new Audio(FOX_SILENT);
    foxA.onended = null; foxA.onerror = null;
    foxA.loop = true;                 // 一直「假装在播」，占住已解锁的播放态
    const p = foxA.play();
    if (p && p.catch) p.catch(() => {});
  } catch(e){ foxA = null; }
}
/* 2.04：播放/暂停三件套（用户 2026-09-30 规定：点播放后按钮要变暂停键） */
function _foxOn(seg){
  /* 这段语音此刻是否「正在出声」＝按钮该显示 ⏸ 的条件。
     只看我们自己记的 foxSeg：foxUnlock 的静音占位元素一直在循环播，
     foxA.paused 恒为 false，不能拿它当判断依据。 */
  return !!(seg && seg === foxSeg && foxA && !foxA.paused);
}
function foxSyncBtn(){
  /* 就地刷新已渲染卡片的按钮图标（卡片是快照重渲染的，
     foxCardHtml 里按同一条件出图标，两处判定保持一致）。 */
  document.querySelectorAll('.foxplay').forEach(c => {
    const b = c.querySelector('.fpbtn');
    if (!b) return;
    const on = _foxOn(c.getAttribute('data-seg'));
    b.textContent = on ? '⏸' : '▶';
    b.title = on ? '暂停' : '播放语音';
  });
}
function foxPause(seg){
  /* 暂停：foxA.pause() 后 _foxOn 自动转 false，按钮随之变回 ▶；
     阶段文案写进 _tts_state，快照重渲染也不丢。 */
  try { if (foxA) foxA.pause(); } catch(e){}
  ttsStage(seg || foxSeg, '已暂停，再点 ▶ 继续', 'var(--gray)');
  foxSyncBtn();
}
function foxStop(){
  /* 2.06：免打扰——切到别的会话 / 别的服务端目标时，立刻把正在播的语音停掉。
     只暂停 + 清 foxSeg（按钮随之刷回 ▶），不写阶段文案：此刻卡片已随切换被
     重渲染或清空，文案没人看。 */
  try { if (foxA) foxA.pause(); } catch(e){}
  foxSeg = null;
  foxSyncBtn();
}
function fpPlay(seg, url){
  /* 真正出声：音频已缓存，直连本地 blob 播放（不再走服务端）
     1.99：换源前**先摘掉旧元素的两个回调**——旧 audio 的 onerror/onended
     闭包指向同一个 seg，清 src 会让旧元素触发 error，把横幅改写成「音频播放
     失败」并弹红条，而新音频其实正在正常播放（CDP 实测：时间轴照走）。
     2.01：不再每次 new Audio，改为**复用 foxUnlock 建好的那个元素**换源接着播
     （见 foxUnlock 注释）；必须 loop=false，否则占位用的循环会把真音频念成死循环。
     2.04：记下 foxSeg（▶ 随即变 ⏸）；播完 / 出错 / 被拦一律清掉 foxSeg 并刷新按钮。 */
  foxA = foxA || new Audio();         // 兜底：万分解锁那一步没建成元素
  const a = foxA;
  a.onended = null; a.onerror = null;
  try { a.pause(); } catch(e){}
  a.loop = false;
  a.src = url;
  foxSeg = seg;                       // 2.04：记下在播哪段
  a.onended = () => {
    foxSeg = null; foxSyncBtn();      // 2.04：播完 → 按钮回 ▶
    ttsStage(seg, '播放完毕，点 ▶ 可重播', 'var(--gray)');
  };
  a.onerror = () => {
    foxSeg = null; foxSyncBtn();
    ttsStage(seg, '🔇 音频播放失败', 'var(--red)');
    flash('🔇 音频播放失败', 'var(--red)');
  };
  const p = a.play();
  foxSyncBtn();
  if (p && p.catch) p.catch(() => {
    foxSeg = null; foxSyncBtn();
    ttsStage(seg, '🔇 浏览器拦截播放，请再点 ▶', 'var(--orange)');
    flash('🔇 浏览器拦截自动播放，请再点 ▶', 'var(--orange)');
  });
  if (p && p.then) p.then(() => foxSyncBtn());
}
function foxPlay(seg){
  if (!seg) return;
  foxUnlock();     // 2.00：就在这一次点 ▶ 的手势里解锁音频通道（见 foxUnlock 注释）
  const o = ttsGet(seg);
  /* 2.04：同一张卡片再点一下＝暂停/继续（用户 2026-09-30 规定：点了播放，
     按钮要变成暂停键）。三种情形——正在出声→暂停；暂停中→从原处续播（不
     从头重新念）；已播完（foxSeg 已清）→ 往下走重播 / 重新合成流程。 */
  if (_foxOn(seg)){ foxPause(seg); return; }
  if (o.url && seg === foxSeg && foxA && foxA.paused){
    const rp = foxA.play();
    if (rp && rp.catch) rp.catch(() => {});
    if (rp && rp.then) rp.then(() => foxSyncBtn());
    ttsStage(seg, '正在播放…', 'var(--blue)');
    foxSyncBtn();
    return;
  }
  /* 已生成过 → 直接重播，一个字节都不再走服务端（用户规定：不重复生成） */
  if (o.url){ ttsStage(seg, '正在播放…', 'var(--blue)'); fpPlay(seg, o.url); return; }
  const id = newDid();
  _tts_pend[id] = {ts: Date.now(), seg: seg};
  ttsStage(seg, '正在连接 TTS…', 'var(--gray)');
  /* 2.69：直连为默认通道；直连不通则 TTS_GRACE 后回落服务端本机中转（备用兜底）。
     同一 id 只真正发出一次（直连或服务端二选一），不会出现两份相同语音。 */
  const payload = {t:'tts', id:id, text:seg, voice:ttsVoice(), rate:ttsRate()};
  /* 先让「正在连接 TTS」这一帧落地可见再发出（rAF 双帧保证已绘制；
     页面切后台时 rAF 不跑，用 setTimeout 兜底） */
  let _sent = false;
  const doSend = () => {
    if (_sent || !_tts_pend[id]) return;
    _sent = true;
    if (ttsRoute(id, seg, payload)){
      ttsStage(seg, '任务已提交，等 TTS 接收…', 'var(--blue)');
      flash('🔈 任务已提交，等 TTS 接收…', 'var(--blue)');
    } else {
      /* 2.159：WS 没在线时别只写"未就绪"，直接说正在连——老板要知道当前在哪个阶段 */
      ttsStage(seg, 'WS 链接中…（最多 30 秒，不通用服务端中转）', 'var(--orange)');
      flash('🔈 WS 链接中…（最多 30 秒，不通用服务端中转）', 'var(--orange)');
    }
  };
  requestAnimationFrame(() => requestAnimationFrame(doSend));
  setTimeout(doSend, 120);
}
/* 在途 tts 请求超时兜底：60 秒没回就清掉（防 _tts_pend 泄漏） */
setInterval(() => {
  const now = Date.now();
  Object.keys(_tts_pend).forEach(id => {
    if (now - _tts_pend[id].ts > 60000){
      const seg = _tts_pend[id].seg;
      ttsClear(id);
      const o = _tts_state[seg];
      if (o && !o.url) ttsStage(seg, '⚠ TTS 60 秒未回，可重试', 'var(--orange)');
    }
  });
}, 20000);

