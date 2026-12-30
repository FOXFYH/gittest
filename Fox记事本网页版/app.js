/* Fox记事本 网页版 v1.47 —— 主逻辑
   与 Python 版共用金山文档表格「Fox记事本」的 6.0 云端库。
   云同步协议：读取索引 / 查找 / 同步提交 / 转正确认 / 批量写入 / 删除行 / 解锁，
   全部照《文件管理6.0专用同步脚本.js》实现，不自行发明参数。 */
(function () {
  'use strict';

  // ===================== 常量与默认值 =====================
  const APP_VERSION = 'v1.78';
  const PRE = 'foxpad_';                       // 本地缓存键名前缀
  const CLOUD_PROXY = 'https://1408347752-dxgsap4qrj.ap-guangzhou.tencentscf.com';
  const CLOUD_WEBHOOK = 'https://www.kdocs.cn/api/v3/ide/file/cbDG0BYEda3W/script/V2-6JlKZr50nGpgw7u2HJEIFy/sync_task';
  const MAX_CLOUD_CHARS = 30000;               // 整 JSON 单格拆分阈值（与 6.0 内核一致）
  const FILE_PAGE_SIZE = 20;                 // 文件列表默认每页 20 项

  // 版本不符清缓存时保留的白名单（规范 3.3：只留登录信息与显示偏好）
  const WHITELIST = ['foxpad_ver', 'foxpad_settings', 'foxpad_device'];

  const DEFAULT_SETTINGS = {
    fontFamily: 'Microsoft YaHei UI',
    fontSize: 11,
    lineSpacing: 2,
    wordWrap: true,
    plainView: false,          // v1.48 纯文本视图（默认关=灰色按钮）
    autoScroll: false,
    autoScrollSpeed: 60,
    scrollMode: 'px',
    secPerChar: 2,
    measureMode: 'mixed',
    user: 'test',
    password: '1234',
    sheet: 'Fox记事本',
    fileSortKey: 'edit',
    fileSortDir: 'desc',
    fileSortByFolder: {}       // v1.76 文件夹单独排序：{文件夹ID:{key,dir}}；没有则逐级继承
  };

  // 同步状态四步曲：所有文案与颜色只从这里出（规范 5.2）
  const SRV_PHASE = {
    idle:     { text: '未连',       bg: '#f0f1f3', color: '#77808b', border: '#dcdfe4' },
    sending:  { text: '已发待回执', bg: '#fff4e5', color: '#b26a00', border: '#f2d3a2' },
    received: { text: '服务端已收', bg: '#e8f0fe', color: '#1a5fb4', border: '#b7cfee' },
    ok:       { text: '成功',       bg: '#e7f7ec', color: '#1e7d34', border: '#b7e2c4' },
    fail:     { text: '失败',       bg: '#fdecea', color: '#c0392b', border: '#f0c0ba' }
  };

  // ===================== 工具函数 =====================
  function $(id) { return document.getElementById(id); }
  function clamp(n, min, max) { n = Number(n); if (!isFinite(n)) return min; return Math.max(min, Math.min(max, n)); }
  function genId() { return String(Math.floor(1e9 + Math.random() * 9 * 1e9)); }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function fmtDateTime(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' +
      pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
  }
  function fmtInsertTime(d) {
    d = d || new Date();
    return pad(d.getHours()) + ':' + pad(d.getMinutes()) + ' ' +
      d.getFullYear() + '/' + pad(d.getMonth() + 1) + '/' + pad(d.getDate());
  }
  function escapeRegExp(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

  // ===== v1.37 文件末尾隐藏元信息：只维护「最后一次查看时间 / 最后一次编辑时间」=====
  // 固定块（隐藏、不累加、原地更新）：@@FOX-META@@{...}@@/FOX-META@@
  const META_BEGIN = '@@FOX-META@@';
  const META_END = '@@/FOX-META@@';
  const META_RE = /@@FOX-META@@([\s\S]*?)@@\/FOX-META@@/g;

  function 拆分元信息(content) {
    let s = String(content || '');
    let meta = null;
    let found = false;
    s = s.replace(META_RE, function (_all, raw) {
      found = true;
      try {
        const o = JSON.parse(raw);
        if (o && typeof o === 'object') meta = o;   // 多段时以最后一段为准
      } catch (e) { /* 损坏块直接丢弃 */ }
      return '';
    });
    if (found) s = s.replace(/\n$/, '');
    return { payload: s, meta: meta };
  }

  // 当前运行时上滑参数（写入小尾巴的 5 个字段）
  function 当前上滑参数() {
    return {
      '开关': !!settings.autoScroll,
      '像素速度': clamp(settings.autoScrollSpeed, 1, 600),
      '速度模式': settings.scrollMode === 'char' ? 'char' : 'px',
      '每字秒': clamp(settings.secPerChar, 0.1, 60),
      '测算口径': settings.measureMode === 'cjk' ? 'cjk' : 'mixed'
    };
  }

  function 元信息块(查看时间, 编辑时间, 上滑参数, 卷时间参数) {
    const o = {
      '版本': 1,
      '最后一次查看时间': 查看时间 || '',
      '最后一次编辑时间': 编辑时间 || ''
    };
    if (上滑参数 && typeof 上滑参数 === 'object') o['自动上滑参数'] = 上滑参数;
    // v1.63 卷内时间参数：跟着参考答案一起留在小尾巴里，保存时原样保留
    if (卷时间参数 && typeof 卷时间参数 === 'object') o['时间参数'] = 卷时间参数;
    // v1.63 题库档案 + 阅读参数：同样原样保留（网页版的档案编辑在 py 版向导里做）
    if (题库信息 && typeof 题库信息 === 'object') o['题库信息'] = 题库信息;
    if (阅读参数 && typeof 阅读参数 === 'object') o['阅读参数'] = 阅读参数;
    return META_BEGIN + JSON.stringify(o) + META_END;
  }

  function 拼正文元信息(payload, 查看时间, 编辑时间, 上滑参数, 卷时间参数) {
    const body = String(payload || '');
    const block = 元信息块(查看时间, 编辑时间, 上滑参数 === undefined ? 当前上滑参数() : 上滑参数,
      卷时间参数 === undefined ? 时间参数 : 卷时间参数);
    return body ? (body + '\n' + block) : block;
  }

  // 正文指纹（FNV-1a）：只用来判断「有没有实际改动」，不进文件
  function sigOf(text) {
    const s = String(text || '');
    let h = 0x811c9dc5;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0;
    }
    return s.length + ':' + h.toString(16);
  }

  // ===================== 本地缓存（版本校验 + 白名单） =====================
  function clearCacheExceptWhitelist() {
    const keys = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.indexOf(PRE) === 0 && WHITELIST.indexOf(k) === -1) keys.push(k);
    }
    keys.forEach(function (k) { localStorage.removeItem(k); });
  }

  // 规范 3.2.2：网页版版本号与本地记录不一致 → 立即清缓存（白名单除外）
  (function checkVersion() {
    const stored = localStorage.getItem(PRE + 'ver');
    if (stored !== APP_VERSION) clearCacheExceptWhitelist();
    try { localStorage.setItem(PRE + 'ver', APP_VERSION); } catch (e) { /* 隐私模式忽略 */ }
  })();

  function cacheGet(key, def) {
    try { const v = localStorage.getItem(PRE + key); return v === null ? def : v; } catch (e) { return def; }
  }
  function cacheSet(key, val) {
    try { localStorage.setItem(PRE + key, String(val)); } catch (e) { /* 超限时静默 */ }
  }

  // 本机打开次数（localStorage: foxpad_open_count）
  function 读打开次数表() {
    try { return JSON.parse(cacheGet('open_count', '{}')) || {}; } catch (e) { return {}; }
  }
  function 打开次数(id) {
    const m = 读打开次数表();
    return Number(m[String(id || '')]) || 0;
  }
  function 累加打开次数(id) {
    if (!id) return;
    const m = 读打开次数表();
    m[String(id)] = 打开次数(id) + 1;
    cacheSet('open_count', JSON.stringify(m));
  }

  function loadSettings() {
    let raw = null;
    try { raw = JSON.parse(cacheGet('settings', '{}')); } catch (e) { raw = {}; }
    const s = Object.assign({}, DEFAULT_SETTINGS, raw || {});
    s.fontSize = clamp(s.fontSize, 6, 128);
    s.lineSpacing = clamp(s.lineSpacing, 0, 12);
    s.autoScrollSpeed = clamp(s.autoScrollSpeed, 1, 600);
    s.scrollMode = s.scrollMode === 'char' ? 'char' : 'px';
    s.secPerChar = clamp(s.secPerChar, 0.1, 60);
    s.measureMode = s.measureMode === 'cjk' ? 'cjk' : 'mixed';
    s.fontFamily = String(s.fontFamily || DEFAULT_SETTINGS.fontFamily);
    s.user = String(s.user || DEFAULT_SETTINGS.user);
    s.password = String(s.password || DEFAULT_SETTINGS.password);
    s.sheet = String(s.sheet || DEFAULT_SETTINGS.sheet);
    s.fileSortKey = ['name', 'chars', 'start', 'end', 'edit'].indexOf(s.fileSortKey) === -1 ? 'edit' : s.fileSortKey;
    s.fileSortDir = s.fileSortDir === 'asc' ? 'asc' : 'desc';
    if (!s.fileSortByFolder || typeof s.fileSortByFolder !== 'object' || Array.isArray(s.fileSortByFolder)) {
      s.fileSortByFolder = {};
    }
    return s;
  }
  function saveSettings() {
    let 落盘 = settings;
    // 文件自带的上滑参数只作用于当前文件，不写进本地默认（用户手动改过才落盘）
    if (上滑参数来自文件 && !上滑参数用户改过) {
      落盘 = Object.assign({}, settings, {
        autoScroll: DEFAULT_SETTINGS.autoScroll,
        autoScrollSpeed: DEFAULT_SETTINGS.autoScrollSpeed,
        scrollMode: DEFAULT_SETTINGS.scrollMode,
        secPerChar: DEFAULT_SETTINGS.secPerChar,
        measureMode: DEFAULT_SETTINGS.measureMode
      });
    }
    try { localStorage.setItem(PRE + 'settings', JSON.stringify(落盘)); } catch (e) { /* 忽略 */ }
  }

  function deviceId() {
    let d = cacheGet('device', '');
    if (!d) {
      d = 'W' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
      cacheSet('device', d);
    }
    return d;
  }

  // ===================== 运行状态 =====================
  let settings = loadSettings();
  let 上滑参数来自文件 = false;   // 当前文件的小尾巴自带上滑参数
  let 时间参数 = null;            // v1.63 卷内出卷时间参数（选择题 3 字/秒 / 书写题 1 字/秒）
  let 题库信息 = null;            // v1.63 题库档案（卷名/年级/科目/题数/上次打开/上次考试…）
  let 阅读参数 = null;            // v1.63 本文件专属字体/字号（有就优先，无则用全局设置）
  let 上滑参数用户改过 = false;   // 用户在本文件内手动改过
  const editor = $('editor');

  // ===================== 富文本模型（contenteditable） =====================
  // 存储格式与 Py 版一致：无颜色时存纯文本；有颜色时存单行 JSON：
  // {"foxrich":1,"text":"<完整纯文本>","colors":[[起始,结束,"#RRGGBB"],...]}
  // 偏移口径：Unicode 码点（与 Python len() 一致，emoji 按 1 个码点计），
  // 从 0 开始、end 开区间、按起始升序、同一字符仅一色。
  const RICH_PREFIX = '{"foxrich"';
  const TEXT_COLORS = [
    { hex: '#E53935', name: '大红' },
    { hex: '#1E63D8', name: '大蓝' },
    { hex: '#F2C200', name: '大黄' },
    { hex: '#2E9E44', name: '大绿' },
    { hex: '#7B2FD6', name: '大紫' },
    { hex: '#F57C00', name: '橙' },
    { hex: '#000000', name: '黑色（恢复默认）' }
  ];

  function cpLen(s) {
    // UTF-16 代理对算 1 个 Unicode 码点（与 Python len() 口径一致）
    let n = 0;
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      if (c >= 0xD800 && c <= 0xDBFF && i + 1 < s.length) {
        const d = s.charCodeAt(i + 1);
        if (d >= 0xDC00 && d <= 0xDFFF) i++;
      }
      n++;
    }
    return n;
  }

  function hexFromCss(v) {
    if (!v) return '';
    v = String(v).trim();
    let m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(v);
    if (m) {
      let h = m[1];
      if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
      return ('#' + h).toUpperCase();
    }
    m = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i.exec(v);
    if (m) {
      const two = function (x) {
        const h = clamp(parseInt(x, 10), 0, 255).toString(16);
        return h.length < 2 ? '0' + h : h;
      };
      return ('#' + two(m[1]) + two(m[2]) + two(m[3])).toUpperCase();
    }
    return '';
  }

  function elementColor(el) {
    if (!el || el.nodeType !== 1) return '';
    const attr = el.getAttribute && el.getAttribute('color');
    if (attr) {
      const h = hexFromCss(attr);
      if (h) return h;
    }
    if (el.style && el.style.color) return hexFromCss(el.style.color);
    return '';
  }

  function isBlockEl(el) {
    if (!el || el.nodeType !== 1) return false;
    return /^(DIV|P|LI|BLOCKQUOTE|H1|H2|H3|H4|H5|H6|PRE)$/.test(el.tagName);
  }

  // 空块里的 <br> 只是占位符，换行由“块起始边界”代表，不能重复计数
  function isPlaceholderBr(br) {
    const p = br.parentNode;
    if (!p || p.nodeType !== 1 || !isBlockEl(p) || p.textContent) return false;
    let brCount = 0;
    let other = false;
    for (let i = 0; i < p.childNodes.length; i++) {
      const n = p.childNodes[i];
      if (n.nodeType === 1 && n.tagName === 'BR') brCount++;
      else if (n.nodeType === 1 || (n.nodeType === 3 && n.data)) other = true;
    }
    return brCount === 1 && !other;
  }

  // 遍历 DOM 生成：纯文本、颜色区间（码点偏移）、UTF-16 片段表
  function buildModel(root) {
    root = root || editor;
    const state = { text: '', u16: 0, cp: 0, colors: [], segs: [] };
    function addColor(startCp, endCp, hex) {
      if (!hex || hex === '#000000' || endCp <= startCp) return;
      const last = state.colors[state.colors.length - 1];
      if (last && last[2] === hex && last[1] === startCp) last[1] = endCp;
      else state.colors.push([startCp, endCp, hex]);
    }
    function addText(node, color) {
      const data = node.data;
      if (!data) return;
      const startCp = state.cp;
      state.segs.push({ kind: 'text', node: node, u16Start: state.u16, u16End: state.u16 + data.length });
      state.text += data;
      state.u16 += data.length;
      state.cp += cpLen(data);
      if (color) addColor(startCp, state.cp, color);
    }
    function addNewline(beforeNode, beforeOffset, afterNode, afterOffset) {
      state.segs.push({
        kind: 'nl',
        beforeNode: beforeNode, beforeOffset: beforeOffset,
        afterNode: afterNode, afterOffset: afterOffset,
        u16Start: state.u16, u16End: state.u16 + 1
      });
      state.text += '\n';
      state.u16 += 1;
      state.cp += 1;
    }
    function walk(parent, inherit) {
      const kids = parent.childNodes;
      for (let i = 0; i < kids.length; i++) {
        const node = kids[i];
        if (node.nodeType === 3) { addText(node, inherit); continue; }
        if (node.nodeType !== 1) continue;
        if (node.tagName === 'BR') {
          if (!isPlaceholderBr(node)) addNewline(parent, i, parent, i + 1);
          continue;
        }
        const color = elementColor(node) || inherit;
        if (isBlockEl(node)) {
          const prev = node.previousSibling;
          const prevIsBr = prev && prev.nodeType === 1 && prev.tagName === 'BR';
          const prevIsBlock = prev && prev.nodeType === 1 && isBlockEl(prev);
          const endsNl = state.text.charAt(state.text.length - 1) === '\n';
          if (state.u16 > 0 && !prevIsBr && !(endsNl && !prevIsBlock)) {
            addNewline(parent, i, node, 0);
          }
          walk(node, color);
        } else {
          walk(node, color);
        }
      }
    }
    walk(root, '');
    return state;
  }

  function getPlainText() { return buildModel().text; }

  // 码点偏移 → UTF-16 下标表（长度 = 码点数 + 1）
  function splitCpIndex(text) {
    const out = [0];
    let i = 0;
    while (i < text.length) {
      const c = text.charCodeAt(i);
      if (c >= 0xD800 && c <= 0xDBFF && i + 1 < text.length) {
        const d = text.charCodeAt(i + 1);
        if (d >= 0xDC00 && d <= 0xDFFF) i += 2;
        else i += 1;
      } else {
        i += 1;
      }
      out.push(i);
    }
    return out;
  }

  // 着重号能力探测：不支持 text-emphasis 时退化为下划线
  const 支持着重号 = !!(window.CSS && window.CSS.supports && window.CSS.supports('text-emphasis', 'filled dot'));

  // ===== v1.47 考卷格式：styles（下划线/着重号）与 answers（答案遮蔽）只做保真展示 =====
  let richExtra = null;      // { text, colors, styles, answers }：打开时的原始考卷数据
  let 答案状态 = null;       // { answers, 剩余, timer, bar, textEl, revealed }
  let 只读条 = null;         // 考卷只读提示条（动态创建，不改 index.html）

  function 清除答案浮条() {
    if (!答案状态) return;
    if (答案状态.timer) { clearInterval(答案状态.timer); 答案状态.timer = null; }
    if (答案状态.bar && 答案状态.bar.parentNode) 答案状态.bar.parentNode.removeChild(答案状态.bar);
    答案状态.bar = null;
  }
  function 重置考卷状态() {
    清除答案浮条();
    答案状态 = null;
    editor.classList.remove('fox-ans-shown');
    editor.style.removeProperty('--fox-ans-color');
  }
  function 移除只读条() {
    if (只读条 && 只读条.parentNode) 只读条.parentNode.removeChild(只读条);
    只读条 = null;
  }
  function 显示只读条() {
    if (只读条) return;
    const page = $('pageEdit');
    const wrap = page && page.querySelector('.editor-wrap');
    if (!page || !wrap) return;
    const bar = document.createElement('div');
    bar.className = 'fox-lockbar';
    const msg = document.createElement('span');
    msg.className = 'fox-lockmsg';
    msg.textContent = '考卷格式·网页只读·要修改请用电脑版 Fox记事本';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn tiny';
    btn.textContent = '仍要编辑';
    btn.addEventListener('click', function () {
      if (!window.confirm('编辑后一旦改动正文，将丢失答案遮蔽与样式，仍要编辑吗？')) return;
      移除只读条();
      editor.contentEditable = 'true';
      editor.focus();
      toast('已切换为可编辑；改动正文时会再次确认');
    });
    bar.appendChild(msg);
    bar.appendChild(btn);
    page.insertBefore(bar, wrap);
    只读条 = bar;
    editor.contentEditable = 'false';
  }

  function 创建答案浮条() {
    if (!答案状态 || 答案状态.bar || 答案状态.revealed) return;
    const bar = document.createElement('div');
    bar.className = 'fox-ansbar';
    const txt = document.createElement('span');
    txt.className = 'fox-ansbar-text';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn tiny primary';
    btn.textContent = '立即公布';
    btn.title = '正式公布，算一次考试（次数记进文件）';
    btn.addEventListener('click', function () { 公布答案(); });
    const btn2 = document.createElement('button');
    btn2.type = 'button';
    btn2.className = 'btn tiny';
    btn2.textContent = '暂不显示';
    btn2.addEventListener('click', 暂不显示答案);
    // v1.68 测试显示：只看答案，不算一次考试
    const btn3 = document.createElement('button');
    btn3.type = 'button';
    btn3.className = 'btn tiny';
    btn3.textContent = '测试显示';
    btn3.title = '测试显示，只查看答案，不算一次考试';
    btn3.addEventListener('click', function () { 公布答案(true); });
    bar.appendChild(txt);
    bar.appendChild(btn);
    bar.appendChild(btn2);
    bar.appendChild(btn3);
    document.body.appendChild(bar);
    答案状态.bar = bar;
    答案状态.textEl = txt;
    txt.textContent = '答案将在 ' + 答案状态.剩余 + ' 秒后公布';
    答案状态.timer = setInterval(function () {
      if (!答案状态 || 答案状态.revealed) return;
      答案状态.剩余 -= 1;
      if (答案状态.剩余 <= 0) { 公布答案(); return; }
      答案状态.textEl.textContent = '答案将在 ' + 答案状态.剩余 + ' 秒后公布';
    }, 1000);
  }

  // v1.75 考试次数的唯一真源是文件本身；列表渲染只读缓存。
  // v1.78 降耗：缓存改为「带时效的本地缓存」（默认 5 分钟）——以前每次打开页面/换夹/翻页都要为读次数
  // 整份拉正文（每份一次 webhook），现在时效内直接复用、过期才重拉，点「刷新」强制重拉，真源仍是文件。
  const 次数表 = {};
  const 次数表时 = {};          // id -> 落缓存时刻（毫秒）
  const 次数缓存时效 = 5 * 60 * 1000;
  const 次数缓存键 = 'exam_count_at';
  (function 载次数缓存() {
    try {
      const o = JSON.parse(cacheGet(次数缓存键, '{}')) || {};
      Object.keys(o).forEach(function (k) {
        const it = o[k] || {};
        次数表[k] = Number(it.n) || 0;
        次数表时[k] = Number(it.t) || 0;
      });
    } catch (e) { /* 坏数据当空 */ }
  })();
  function 次数可复用(id) {
    const t = Number(次数表时[String(id || '')] || 0);
    return t > 0 && (Date.now() - t) < 次数缓存时效;
  }
  function 存次数缓存() {
    try {
      const o = {};
      Object.keys(次数表).forEach(function (k) {
        o[k] = { n: 次数表[k], t: Number(次数表时[k]) || 0 };
      });
      cacheSet(次数缓存键, JSON.stringify(o));
    } catch (e) { /* 超限静默 */ }
  }
  function 清次数缓存() {
    Object.keys(次数表时).forEach(function (k) { delete 次数表时[k]; });
    存次数缓存();
  }
  function 考试次数(id) {
    return Number(次数表[String(id || '')]) || 0;
  }
  function 记考试次数镜像(id, n) {
    if (!id) return;
    次数表[String(id)] = Number(n) || 0;
    次数表时[String(id)] = Date.now();
    存次数缓存();
  }

  // foxrich 文件正文是单行 JSON，判类型前先取出其中的 text（纯文本）；普通文本原样返回
  function 正文纯文本(内容) {
    const s = String(内容 || '');
    if (s.trim().charAt(0) === '{') {
      try {
        const j = JSON.parse(s);
        if (j && typeof j === 'object' && typeof j['text'] === 'string') return j['text'];
      } catch (e) { /* 不是 JSON 就按纯文本 */ }
    }
    return s;
  }

  // v1.69 文件类型：题库 / 参考答案 / 复习材料 / 板书 / 出题规则 / 其他
  // 优先读文件里的 题库信息.类型；没有就按文件名与正文判定（只判断、不改文件）
  function 判类型(名, 正文, qbIn) {
    const qb = qbIn || {};
    const 显式 = String(qb['类型'] || '').trim();
    if (显式) return 显式;
    // v1.73 模板层：选择题 / 填空 / 简答 / 混合 都算题库
    const 题型0 = String(qb['题型'] || '').trim();
    if (['选择题', '填空', '简答', '混合', '题库'].indexOf(题型0) >= 0) return '题库';
    const 全 = String(正文 || '');
    if (!全.trim()) return '其他';
    const 文件名 = String(名 || '');
    const 头 = 全.slice(0, 400);
    if (文件名.indexOf('规则') >= 0 || 头.indexOf('出题规则') >= 0) return '出题规则';
    if (文件名.indexOf('板书') >= 0 || 头.slice(0, 60).indexOf('板书') >= 0) return '板书';
    if (/卷|测试|抽测|抽查|练习|写词语|写拼音|十问|简答/.test(文件名)) return '题库';
    if (文件名.indexOf('参考答案') >= 0 || 头.indexOf('参考答案') >= 0) return '参考答案';
    const 题区 = 全.split('【参考答案')[0];
    const 题号 = (题区.match(/(^|\n)\s*\d+\s*[.．、]/g) || []).length;
    if (题号 >= 5) return /(^|\n)\s*[A-DＡ-Ｄ][.．、]/.test(题区) ? '题库' : '复习材料';
    if (题号 >= 1 && 全.indexOf('【参考答案') >= 0) return '题库';
    if (头.indexOf('说明：') >= 0) return '复习材料';
    return '其他';
  }
  function 判定类型(qbIn) {
    return 判类型((doc && doc.name) || '', (editor && editor.textContent) || '', qbIn || 题库信息 || {});
  }
  function 文件类型(id) {
    try {
      const m = JSON.parse(cacheGet('file_kind', '{}')) || {};
      return String(m[String(id || '')] || '');
    } catch (e) { return ''; }
  }
  function 记类型镜像(id, t) {
    if (!id || !t) return;
    try {
      const m = JSON.parse(cacheGet('file_kind', '{}')) || {};
      m[String(id)] = t;
      cacheSet('file_kind', JSON.stringify(m));
    } catch (e) { /* 忽略 */ }
  }

  // v1.68 正式公布答案＝一次考试：题库信息 记「考试次数+1 / 上次考试」并静默写回文件本身
  function 记一次考试() {
    try {
      if (!doc) return;
      let qb = 题库信息 || {};
      // 本卷还没有档案时铺一个最小档案，保证次数能存进文件
      if (!(qb['卷名'] || qb['题型'] || qb['题数'])) {
        const 题区 = (editor.textContent || '').split('【参考答案')[0];
        const 题数推 = (题区.match(/(^|\n)\s*\d+\s*[.．、]/g) || []).length;
        const 推 = { 卷名: String(doc.name || '').replace(/\.txt$/i, '') };
        if (题区.indexOf('选择题') >= 0) 推['题型'] = '选择题';
        else if (题区.indexOf('填空') >= 0) 推['题型'] = '填空';
        else if (题区.indexOf('简答') >= 0 || /十问/.test(String(doc.name || ''))) 推['题型'] = '简答';
        if (题数推 > 0) 推['题数'] = 题数推;
        qb = Object.assign(推, qb);
      }
      qb['考试次数'] = (Number(qb['考试次数']) || 0) + 1;
      qb['上次考试'] = fmtDateTime();
      题库信息 = qb;
      if (doc.id) 记考试次数镜像(doc.id, qb['考试次数']);
      刷新数据行();
      if (doc.id && !doc.isNew) 立刻写回考试次数();   // v1.75：公布即写回文件，换设备立刻可见
    } catch (e) { /* 忽略 */ }
  }

  // v1.75 考试次数立刻写回云端：不受 dirty/自动同步节流限制；正在同步则 1 秒后重试
  function 立刻写回考试次数(重试) {
    try {
      if (!doc || !doc.id || doc.isNew) return;
      if (syncBusy) {
        if ((重试 || 0) < 5) {
          setTimeout(function () { 立刻写回考试次数((重试 || 0) + 1); }, 1000);
        }
        return;
      }
      doc.dirty = true;          // 强制推进终点号，保证云端一定收下新「题库信息」
      saveToCloud(false, true);  // 静默保存：失败只提示，不打断公布
    } catch (e) { /* 忽略 */ }
  }

  function 公布答案(测试) {
    if (!答案状态 || 答案状态.revealed) return;
    答案状态.revealed = true;
    if (答案状态.timer) { clearInterval(答案状态.timer); 答案状态.timer = null; }
    editor.style.setProperty('--fox-ans-color', (答案状态.answers && 答案状态.answers.color) || '#E53935');
    editor.classList.add('fox-ans-shown');
    if (答案状态.bar && 答案状态.bar.parentNode) 答案状态.bar.parentNode.removeChild(答案状态.bar);
    答案状态.bar = null;
    // 公布只改显示层：不动正文、不置 doc.dirty、不写盘
    // v1.68 正式公布算一次考试（测试显示传 true 不计数）
    if (测试 !== true) 记一次考试();
  }

  function 暂不显示答案() {
    if (!答案状态 || 答案状态.revealed) return;
    if (答案状态.timer) { clearInterval(答案状态.timer); 答案状态.timer = null; }
    if (答案状态.bar && 答案状态.bar.parentNode) 答案状态.bar.parentNode.removeChild(答案状态.bar);
    答案状态.bar = null;
    答案状态.textEl = null;
    答案状态.剩余 = (答案状态.answers && 答案状态.answers.countdown) || 60;   // 下次碰底从头倒数
    try {
      const anchor = editor.querySelector('.fox-ans-anchor');
      if (anchor) {
        for (let n = 0; n < 12; n++) {
          const er = editor.getBoundingClientRect();
          const ar = anchor.getBoundingClientRect();
          if (ar.top > er.bottom + 24) break;      // 答案区已退到视野下方，收手
          editor.scrollTop = Math.max(0, editor.scrollTop - Math.max(80, Math.round(editor.clientHeight * 0.5)));
        }
      }
    } catch (e) { /* 忽略 */ }
    // 往上退了但没退到顶；下次再滑到底碰锚点，会重新创建浮条、重新整段倒计时
  }

  function 检查答案浮条() {
    if (!答案状态 || 答案状态.revealed) return;
    const anchor = editor.querySelector('.fox-ans-anchor');
    if (!anchor) return;
    const er = editor.getBoundingClientRect();
    const ar = anchor.getBoundingClientRect();
    if (ar.bottom >= er.top - 24 && ar.top <= er.bottom + 24) 创建答案浮条();
  }

  function 还原原始考卷() {
    if (!richExtra) return;
    const obj = { foxrich: 1, text: richExtra.text, colors: richExtra.colors || [] };
    if (richExtra.styles) obj.styles = richExtra.styles;
    if (richExtra.answers) obj.answers = richExtra.answers;
    setEditorContent(JSON.stringify(obj));
    toast('已还原原始内容，仍为只读');
  }

  // 片段渲染：颜色 / 下划线 / 着重号 / 答案遮蔽可叠加；文字始终完整保留
  function appendPiece(frag, text, idx, fromCp, toCp, deco) {
    if (toCp <= fromCp) return;
    const piece = text.substring(idx[fromCp], idx[toCp]);
    if (!piece) return;
    const color = deco && deco.color;
    const underline = deco && deco.underline;
    const dot = deco && deco.dot;
    const answer = deco && deco.answer;     // '' | 'fox-ans'（题内答案）| 'fox-ans-plain'（底部答案区）
    const no = deco && deco.no;
    if (!color && !underline && !dot && !answer && !no) {
      frag.appendChild(document.createTextNode(piece));
      return;
    }
    const span = document.createElement('span');
    if (color) span.style.color = color;
    if (underline || (dot && !支持着重号)) span.classList.add('fox-u');
    if (dot && 支持着重号) span.classList.add('fox-dot');
    if (answer) span.classList.add(answer);
    if (no) span.classList.add('fox-ans-no');
    span.appendChild(document.createTextNode(piece));
    frag.appendChild(span);
  }

  // content（纯文本或 foxrich JSON）→ 编辑器 DOM
  // 颜色 / 样式 / 答案三套区间按「边界点」统一切分渲染，互不覆盖
  function setEditorContent(content) {
    let text = content || '';
    let colors = [];
    let obj = null;
    if (typeof text === 'string' && text.indexOf(RICH_PREFIX) === 0) {
      try { obj = JSON.parse(text); } catch (e) { obj = null; }
      if (obj && typeof obj.text === 'string' &&
          (Array.isArray(obj.colors) || Array.isArray(obj.styles) ||
           (obj.answers && typeof obj.answers === 'object'))) {
        text = obj.text;
        colors = Array.isArray(obj.colors) ? obj.colors : [];
      } else {
        obj = null;                              // JSON 损坏 / 非富文本：按纯文本
      }
    }
    richExtra = null;
    重置考卷状态();
    移除只读条();
    editor.contentEditable = 'true';
    editor.innerHTML = '';
    if (obj) {
      const styles = Array.isArray(obj.styles) ? obj.styles : null;
      const answers = (obj.answers && typeof obj.answers === 'object' &&
        Array.isArray(obj.answers.spans)) ? obj.answers : null;
      if ((styles && styles.length) || answers) {
        richExtra = { text: text, colors: colors, styles: styles, answers: answers };
      }
    }
    if (!text) {
      if (richExtra) 显示只读条();
      return;
    }
    const idx = splitCpIndex(text);
    const cpCount = idx.length - 1;
    // 1) 颜色：沿用旧规则（按起点升序，与上一段重叠的跳过）
    const ranges = [];
    colors.forEach(function (r) {
      if (!Array.isArray(r) || r.length < 3) return;
      const s = clamp(parseInt(r[0], 10), 0, cpCount);
      const e = clamp(parseInt(r[1], 10), 0, cpCount);
      const hex = hexFromCss(r[2]);
      if (e <= s || !hex || hex === '#000000') return;
      ranges.push([s, e, hex]);
    });
    ranges.sort(function (a, b) { return a[0] - b[0]; });
    const 颜色段 = [];
    let cur = 0;
    ranges.forEach(function (r) {
      if (r[0] < cur) return;
      颜色段.push(r);
      cur = r[1];
    });
    // 2) 样式：underline / dot
    const 样式段 = [];
    ((richExtra && richExtra.styles) || []).forEach(function (r) {
      if (!Array.isArray(r) || r.length < 3) return;
      const t = String(r[2]);
      if (t !== 'underline' && t !== 'dot') return;
      const s = clamp(parseInt(r[0], 10), 0, cpCount);
      const e = clamp(parseInt(r[1], 10), 0, cpCount);
      if (e > s) 样式段.push([s, e, t]);
    });
    // 3) 答案：底部答案区 spans + 题内 items（no=序号显红 / ans=纯答案，公布后原地显红）
    let 答案 = null;
    if (richExtra && richExtra.answers) {
      const a = richExtra.answers;
      const spans = [];
      (a.spans || []).forEach(function (r) {
        if (!Array.isArray(r) || r.length < 2) return;
        const s = clamp(parseInt(r[0], 10), 0, cpCount);
        const e = clamp(parseInt(r[1], 10), 0, cpCount);
        if (e > s) spans.push([s, e]);
      });
      const items = [];
      (Array.isArray(a.items) ? a.items : []).forEach(function (it) {
        if (!it || !Array.isArray(it.no) || !Array.isArray(it.ans)) return;
        const ns = clamp(parseInt(it.no[0], 10), 0, cpCount);
        const ne = clamp(parseInt(it.no[1], 10), 0, cpCount);
        const as = clamp(parseInt(it.ans[0], 10), 0, cpCount);
        const ae = clamp(parseInt(it.ans[1], 10), 0, cpCount);
        if (ae > as) items.push({ no: [ns, ne], ans: [as, ae] });
      });
      答案 = {
        start: clamp(parseInt(a.start, 10) || 0, 0, cpCount),
        spans: spans,
        items: items,
        color: hexFromCss(a.color) || '#E53935',
        countdown: clamp(parseInt(a.countdown, 10) || 60, 1, 3600)
      };
    }
    // 4) 边界点切分，一次渲染
    const bounds = [0, cpCount];
    function 收点(r) { bounds.push(r[0], r[1]); }
    颜色段.forEach(收点);
    样式段.forEach(收点);
    if (答案) {
      答案.spans.forEach(收点);
      答案.items.forEach(function (it) { 收点(it.no); 收点(it.ans); });
      bounds.push(答案.start);
    }
    bounds.sort(function (a, b) { return a - b; });
    const frag = document.createDocumentFragment();
    let ci = 0;
    let 放了锚点 = !答案;
    for (let k = 0; k < bounds.length - 1; k++) {
      const a = bounds[k];
      const b = bounds[k + 1];
      if (b <= a) continue;
      while (ci < 颜色段.length && 颜色段[ci][1] <= a) ci++;
      const color = (ci < 颜色段.length && 颜色段[ci][0] <= a) ? 颜色段[ci][2] : '';
      let underline = false;
      let dot = false;
      let answer = '';
      let no = false;
      样式段.forEach(function (r) {
        if (r[0] <= a && a < r[1]) { if (r[2] === 'dot') dot = true; else underline = true; }
      });
      if (答案) {
        答案.spans.forEach(function (r) {
          // 有 items 时底部答案区只遮挡、公布后保持黑色；无 items 的旧卷整体变红
          if (r[0] <= a && a < r[1]) answer = 答案.items.length ? 'fox-ans-plain' : 'fox-ans';
        });
        答案.items.forEach(function (it) {
          if (it.no[0] <= a && a < it.no[1]) no = true;
          if (it.ans[0] <= a && a < it.ans[1]) answer = 'fox-ans';
        });
      }
      if (答案 && !放了锚点 && a === 答案.start) {
        const anchor = document.createElement('span');
        anchor.className = 'fox-ans-anchor';
        anchor.contentEditable = 'false';
        frag.appendChild(anchor);
        放了锚点 = true;
      }
      appendPiece(frag, text, idx, a, b, { color: color, underline: underline, dot: dot, answer: answer, no: no });
    }
    if (答案 && !放了锚点) {
      const anchor = document.createElement('span');
      anchor.className = 'fox-ans-anchor';
      anchor.contentEditable = 'false';
      frag.appendChild(anchor);
    }
    editor.appendChild(frag);
    if (richExtra) {
      显示只读条();
      答案状态 = 答案 ? { answers: 答案, 剩余: 答案.countdown, timer: null, bar: null, textEl: null, revealed: false } : null;
    }
    try { requestAnimationFrame(检查答案浮条); } catch (e) { /* 忽略 */ }
  }

  function serializeEditor() {
    const m = buildModel();
    if (richExtra && m.text === richExtra.text) {
      // 文本未被改动：styles / answers 原样回写（偏移按码点、数值不动）
      const obj = { foxrich: 1, text: m.text, colors: m.colors };
      if (richExtra.styles) obj.styles = richExtra.styles;
      if (richExtra.answers) obj.answers = richExtra.answers;
      return JSON.stringify(obj);
    }
    if (!m.colors.length) return m.text;
    return JSON.stringify({ foxrich: 1, text: m.text, colors: m.colors });
  }

  // ===================== 选区与偏移 =====================
  let lastEditorRange = null;

  function rangeInEditor() {
    const sel = window.getSelection();
    if (!sel || !sel.rangeCount) return null;
    const r = sel.getRangeAt(0);
    const okStart = r.startContainer === editor || editor.contains(r.startContainer);
    const okEnd = r.endContainer === editor || editor.contains(r.endContainer);
    return okStart && okEnd ? r : null;
  }

  document.addEventListener('selectionchange', function () {
    const r = rangeInEditor();
    if (r) lastEditorRange = r.cloneRange();
  });

  function restoreEditorSelection() {
    let r = rangeInEditor();
    if (!r && lastEditorRange && lastEditorRange.startContainer &&
        (lastEditorRange.startContainer === editor || editor.contains(lastEditorRange.startContainer))) {
      r = lastEditorRange.cloneRange();
    }
    if (!r) return null;
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(r);
    return r;
  }

  function prefixTextLength(container, offset) {
    const r = document.createRange();
    r.selectNodeContents(editor);
    r.setEnd(container, offset);
    return buildModel(r.cloneContents()).text.length;
  }

  function offsetsFromRange(r) {
    let start = prefixTextLength(r.startContainer, r.startOffset);
    let end = prefixTextLength(r.endContainer, r.endOffset);
    if (start > end) { const t = start; start = end; end = t; }
    return { start: start, end: end, collapsed: start === end };
  }

  function selectionOffsets() {
    const r = rangeInEditor();
    return r ? offsetsFromRange(r) : null;
  }

  function currentEditorOffsets() {
    let r = rangeInEditor();
    if (!r && lastEditorRange && lastEditorRange.startContainer &&
        (lastEditorRange.startContainer === editor || editor.contains(lastEditorRange.startContainer))) {
      r = lastEditorRange;
    }
    return r ? offsetsFromRange(r) : null;
  }

  function selectedPlainText() {
    const r = restoreEditorSelection();
    if (!r) return '';
    const o = offsetsFromRange(r);
    return getPlainText().substring(o.start, o.end);
  }

  function boundaryFromModel(m, pos) {
    if (pos <= 0) return { node: editor, offset: 0 };
    for (let i = 0; i < m.segs.length; i++) {
      const s = m.segs[i];
      if (pos >= s.u16Start && pos < s.u16End) {
        if (s.kind === 'text') return { node: s.node, offset: pos - s.u16Start };
        return pos === s.u16Start
          ? { node: s.beforeNode, offset: s.beforeOffset }
          : { node: s.afterNode, offset: s.afterOffset };
      }
      if (pos === s.u16End) {
        if (s.kind === 'text') return { node: s.node, offset: s.node.data.length };
        return { node: s.afterNode, offset: s.afterOffset };
      }
    }
    return { node: editor, offset: editor.childNodes.length };
  }

  function rangeFromModel(m, start, end) {
    const a = boundaryFromModel(m, start);
    const b = boundaryFromModel(m, end);
    const r = document.createRange();
    r.setStart(a.node, a.offset);
    r.setEnd(b.node, b.offset);
    return r;
  }

  function selectTextRange(start, end) {
    const m = buildModel();
    start = clamp(start, 0, m.text.length);
    end = clamp(end, 0, m.text.length);
    const r = rangeFromModel(m, start, end);
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(r);
    return r;
  }

  // ===================== 文字颜色 UI =====================
  let colorPop = null;
  let ctxMenu = null;

  function updateColorSwatch(hex) {
    const s = $('textColorSwatch');
    if (s) s.style.background = hex || '#000000';
  }

  function closeColorPop() {
    if (colorPop) { colorPop.remove(); colorPop = null; }
  }

  function makeColorSwatches(wrap, onPick) {
    TEXT_COLORS.forEach(function (c) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'sw';
      b.style.background = c.hex;
      b.title = c.name + ' ' + c.hex;
      b.dataset.hex = c.hex;
      b.addEventListener('mousedown', function (e) { e.preventDefault(); });
      b.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        onPick(c.hex);
      });
      wrap.appendChild(b);
    });
  }

  function applyTextColor(hex) {
    let r = rangeInEditor();
    if (!r && lastEditorRange && lastEditorRange.startContainer &&
        (lastEditorRange.startContainer === editor || editor.contains(lastEditorRange.startContainer))) {
      r = lastEditorRange.cloneRange();
    }
    if (!r || r.collapsed) { toast('请先选中文字'); return; }
    editor.focus();
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(r);
    try { document.execCommand('styleWithCSS', false, true); } catch (e) { /* 忽略 */ }
    try {
      if (hex === '#000000') document.execCommand('removeFormat');
      else document.execCommand('foreColor', false, hex);
    } catch (e) { /* 忽略 */ }
    markDirty();
    updateColorSwatch(hex);
  }

  function toggleColorPop(anchor) {
    if (colorPop) { closeColorPop(); return; }
    closeCtxMenu();
    const pop = document.createElement('div');
    pop.className = 'color-pop';
    pop.id = 'colorPop';
    const row = document.createElement('div');
    row.className = 'color-row';
    makeColorSwatches(row, function (hex) { applyTextColor(hex); closeColorPop(); });
    pop.appendChild(row);
    document.body.appendChild(pop);
    const rect = anchor.getBoundingClientRect();
    const w = pop.offsetWidth;
    pop.style.left = Math.max(6, Math.min(rect.left, window.innerWidth - w - 8)) + 'px';
    let top = rect.bottom + 6;
    if (top + pop.offsetHeight > window.innerHeight - 6) top = Math.max(6, rect.top - pop.offsetHeight - 6);
    pop.style.top = top + 'px';
    colorPop = pop;
  }

  function closeCtxMenu() {
    if (ctxMenu) { ctxMenu.remove(); ctxMenu = null; }
  }

  function makeCtxItem(label, kbd, handler) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'menu-item no-check';
    const t = document.createElement('span');
    t.textContent = label;
    b.appendChild(t);
    if (kbd) {
      const k = document.createElement('span');
      k.className = 'kbd';
      k.textContent = kbd;
      b.appendChild(k);
    }
    b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); handler(); });
    return b;
  }

  function openCtxMenu(x, y) {
    closeCtxMenu();
    closeColorPop();
    closeMenu();
    const pop = document.createElement('div');
    pop.className = 'menu-pop ctx-menu';
    pop.addEventListener('mousedown', function (e) {
      // 保住编辑器里的选区，否则点菜单项会丢选区
      if (e.target !== pop) e.preventDefault();
    });
    pop.appendChild(makeCtxItem('剪切', 'Ctrl+X', function () { closeCtxMenu(); cutSelection(); }));
    pop.appendChild(makeCtxItem('复制', 'Ctrl+C', function () { closeCtxMenu(); copySelection(); }));
    pop.appendChild(makeCtxItem('粘贴', 'Ctrl+V', function () { closeCtxMenu(); pasteClipboard(); }));
    pop.appendChild(makeCtxItem('全选', 'Ctrl+A', function () { closeCtxMenu(); selectAllText(); }));
    const sep = document.createElement('div');
    sep.className = 'menu-sep';
    pop.appendChild(sep);
    const colorsBox = document.createElement('div');
    colorsBox.className = 'ctx-colors';
    colorsBox.hidden = true;
    const colorItem = makeCtxItem('文字颜色', '', function () { colorsBox.hidden = !colorsBox.hidden; });
    const arrow = document.createElement('span');
    arrow.className = 'sub-arrow';
    arrow.textContent = '▸';
    colorItem.classList.add('has-sub');
    colorItem.appendChild(arrow);
    pop.appendChild(colorItem);
    makeColorSwatches(colorsBox, function (hex) { applyTextColor(hex); closeCtxMenu(); });
    pop.appendChild(colorsBox);
    document.body.appendChild(pop);
    const w = pop.offsetWidth;
    const h = pop.offsetHeight;
    pop.style.left = Math.max(6, Math.min(x, window.innerWidth - w - 6)) + 'px';
    pop.style.top = Math.max(6, Math.min(y, window.innerHeight - h - 6)) + 'px';
    ctxMenu = pop;
  }
  let doc = {
    name: '', id: '', s: null, e: null, isNew: true,
    folder: '', dirty: false, createTime: '', rawContent: ''
  };

  let phase = { key: 'idle', detail: '' };
  let page = 'edit';
  let settingsReturnPage = 'edit';

  let cloudIndex = [];
  let filePage = 1;
  let filePageSig = '';
  let currentFolder = '';
  let selectedIds = new Set();
  let syncBusy = false;
  let autoRaf = null;
  let autoAcc = 0;
  let autoLast = 0;
  let toastTimer = null;
  let docSaveTimer = null;

  // ===================== 状态栏（唯一出口） =====================
  function setPhase(key, detail) {
    phase.key = key;
    phase.detail = detail || '';
    renderPhase();
  }
  function renderPhase() {
    const p = SRV_PHASE[phase.key] || SRV_PHASE.idle;
    ['statusPill', 'fileStatusPill'].forEach(function (id) {
      const el = $(id);
      if (!el) return;
      el.textContent = p.text;
      el.style.background = p.bg;
      el.style.color = p.color;
      el.style.borderColor = p.border;
      el.title = phase.detail || p.text;
    });
    updateTitle();
  }

  function toast(msg, ms) {
    const t = $('toast');
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, ms || 2600);
  }

  // ===================== 云端通道 =====================
  // quiet=true 时不改状态栏（用于解锁等收尾动作）
  async function cloudCall(action, params, quiet) {
    const argv = {
      '表格名': settings.sheet,
      '操作': action,
      '用户名': settings.user,
      '密码': settings.password
    };
    Object.assign(argv, params || {});

    if (!quiet) setPhase('sending', '正在发送：' + action);
    const ctrl = new AbortController();
    const timer = setTimeout(function () { ctrl.abort(); }, 45000);
    let txt = '';
    try {
      const resp = await fetch(CLOUD_PROXY, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ webhookUrl: CLOUD_WEBHOOK, message: { Context: { argv: argv } } }),
        signal: ctrl.signal
      });
      txt = await resp.text();
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
    } catch (err) {
      if (!quiet) setPhase('fail', '网络失败：' + (err && err.name === 'AbortError' ? '请求超时' : (err.message || err)));
      throw err;
    } finally {
      clearTimeout(timer);
    }

    if (!quiet) setPhase('received', '服务端已回执：' + action);
    let payload = null;
    try { payload = JSON.parse(txt); } catch (e) {
      if (!quiet) setPhase('fail', '回执不是有效 JSON');
      throw new Error('云端回执解析失败');
    }
    const result = (payload && payload.data && payload.data.result)
      ? payload.data.result
      : ((payload && payload.result) ? payload.result : payload);
    if (!result || typeof result !== 'object') {
      if (!quiet) setPhase('fail', '云端回执为空');
      throw new Error('云端回执为空');
    }
    if (result.status === 'error') {
      const err = new Error(result.tongzhi || result.message || '云端返回错误');
      err.cloud = result;
      if (!quiet) setPhase('fail', err.message);
      throw err;
    }
    if (!quiet) setPhase('ok', action + '完成');
    return result;
  }

  async function unlockCloud() {
    try { await cloudCall('解锁', { '锁登记处': deviceId() }, true); } catch (e) { /* 解锁失败不影响主流程 */ }
  }

  // ===================== 文档与缓存 =====================
  function writeDocCache() {
    cacheSet('doc_text', serializeEditor());
    cacheSet('doc_meta', JSON.stringify({
      name: doc.name, id: doc.id, s: doc.s, e: doc.e, isNew: doc.isNew,
      folder: doc.folder, dirty: doc.dirty, createTime: doc.createTime,
      viewTime: doc.viewTime, editTime: doc.editTime, baseSig: doc.baseSig,
      rawContent: doc.rawContent
    }));
  }
  function scheduleDocCache() {
    clearTimeout(docSaveTimer);
    docSaveTimer = setTimeout(writeDocCache, 300);
  }

  function restoreDocCache() {
    const 缓存文 = cacheGet('doc_text', '');
    const 拆 = 拆分元信息(缓存文);
    setEditorContent(拆.payload || 缓存文);
    // v1.63 缓存恢复也要读题库档案/阅读参数/时间参数（否则刷新后数据行与字号会丢）
    题库信息 = (拆.meta && typeof 拆.meta['题库信息'] === 'object') ? 拆.meta['题库信息'] : null;
    阅读参数 = (拆.meta && typeof 拆.meta['阅读参数'] === 'object') ? 拆.meta['阅读参数'] : null;
    if (阅读参数) {
      const 字号 = Number(阅读参数['字号']);
      if (isFinite(字号) && 字号 >= 6 && 字号 <= 128) settings.fontSize = 字号;
      const 字体 = String(阅读参数['字体'] || '').trim();
      if (字体) settings.fontFamily = 字体;
    }
    applyFont();
    套用文件上滑参数(拆.meta && 拆.meta['自动上滑参数']);
    套用文件时间参数(拆.meta && 拆.meta['时间参数']);
    let meta = null;
    try { meta = JSON.parse(cacheGet('doc_meta', '{}')); } catch (e) { meta = {}; }
    meta = meta || {};
    doc = {
      name: String(meta.name || ''),
      id: String(meta.id || ''),
      s: meta.s === null || meta.s === undefined ? null : Number(meta.s),
      e: meta.e === null || meta.e === undefined ? null : Number(meta.e),
      isNew: meta.isNew !== false,
      folder: String(meta.folder || ''),
      dirty: !!meta.dirty,
      createTime: String(meta.createTime || ''),
      viewTime: String(meta.viewTime || ''),
      editTime: String(meta.editTime || ''),
      baseSig: String(meta.baseSig || sigOf(cacheGet('doc_text', ''))),
      rawContent: String(meta.rawContent || '')
    };
    // v1.69 缓存恢复时 doc 晚于数据行赋值，这里补刷一次（类型镜像/考次镜像都要 doc.id）
    刷新数据行();
    // 刷新后也回到该文档上次位置（没有记录回顶部）
    try { requestAnimationFrame(回原位); } catch (e) {}
    重置自动同步计数();      // v1.71 刷新恢复后重新计数
  }

  // ===== v1.32 阅读位置：记住上次看到哪里，打开文件/改设置都回到原位 =====
  let 位置计时 = null;
  function 位置键() { return (doc.name || doc.id || '__草稿__'); }
  function 读位置表() {
    try { return JSON.parse(cacheGet('pos_map', '{}')) || {}; } catch (e) { return {}; }
  }
  function 记位置() {
    try { const m = 读位置表(); m[位置键()] = editor.scrollTop || 0; cacheSet('pos_map', JSON.stringify(m)); } catch (e) {}
  }
  function 排位置保存() { clearTimeout(位置计时); 位置计时 = setTimeout(记位置, 400); }
  function 回原位() {
    try { const m = 读位置表(); editor.scrollTop = Number(m[位置键()] || 0); } catch (e) { editor.scrollTop = 0; }
  }

  function setDoc(name, content, meta) {
    const 拆 = 拆分元信息(content || '');
    const 旧编辑 = (拆.meta && 拆.meta['最后一次编辑时间']) || ((meta && meta.editTime) || '');
    doc = {
      name: name || '',
      id: (meta && meta.id) || '',
      s: meta && meta.s !== undefined ? Number(meta.s) : null,
      e: meta && meta.e !== undefined ? Number(meta.e) : null,
      isNew: !(meta && meta.id),
      folder: (meta && meta.folder) || '',
      dirty: !!(meta && meta.dirty),
      createTime: (meta && meta.createTime) || '',
      viewTime: (meta && meta.viewTime) || fmtDateTime(),
      editTime: String(旧编辑 || ''),
      baseSig: sigOf(拆.payload),
      rawContent: String(content || '')
    };
    setEditorContent(拆.payload);
    // v1.63 题库档案 + 阅读参数：先读出来（档案给数据行/更多用；字体字号有就套用）
    题库信息 = (拆.meta && typeof 拆.meta['题库信息'] === 'object') ? 拆.meta['题库信息'] : null;
    阅读参数 = (拆.meta && typeof 拆.meta['阅读参数'] === 'object') ? 拆.meta['阅读参数'] : null;
    if (阅读参数) {
      const 字号 = Number(阅读参数['字号']);
      if (isFinite(字号) && 字号 >= 6 && 字号 <= 128) settings.fontSize = 字号;
      const 字体 = String(阅读参数['字体'] || '').trim();
      if (字体) settings.fontFamily = 字体;
    }
    applyFont();
    套用文件上滑参数(拆.meta && 拆.meta['自动上滑参数']);
    套用文件时间参数(拆.meta && 拆.meta['时间参数']);
    updateHeader();
    writeDocCache();
    updateTitle();
    // 阅读位置：回到该文档上次位置；没有记录就顶部（绝不跳到底）
    editor.scrollTop = 0;
    try { requestAnimationFrame(回原位); } catch (e) {}
    try { setTimeout(回原位, 300); } catch (e) {}
    重置自动同步计数();      // v1.71 换文档即重新计数
  }

  function markDirty() {
    if (richExtra && buildModel().text !== richExtra.text) {
      // 正文真的变了：答案/样式偏移已不可靠，丢弃前再提醒一次
      if (!window.confirm('保存后将丢失答案遮蔽与样式，确定？')) {
        还原原始考卷();
        return;
      }
      richExtra = null;
      重置考卷状态();
      editor.querySelectorAll('.fox-ans, .fox-u, .fox-dot').forEach(function (el) {
        el.classList.remove('fox-ans');
        el.classList.remove('fox-u');
        el.classList.remove('fox-dot');
      });
      editor.querySelectorAll('.fox-ans-anchor').forEach(function (el) { el.remove(); });
      toast('已丢弃考卷格式（答案遮蔽/样式），保存将按普通富文本写入');
    }
    if (doc.isNew) {
      doc.dirty = true;
    } else {
      doc.dirty = true;
      const s = Number(doc.s || 0);
      doc.e = s + 1;          // 本地编辑：起点号不变，终点号 +1
    }
    updateHeader();
    scheduleDocCache();
    updateTitle();
    记编辑变更();     // v1.71 自动同步计数（满 10 步或满 60 秒且有改动就静默上传）
  }

  // ===================== 显示与偏好 =====================
  function applyFont() {
    const size = clamp(settings.fontSize, 6, 128);
    const spacing = clamp(settings.lineSpacing, 0, 12);
    const family = String(settings.fontFamily || DEFAULT_SETTINGS.fontFamily);
    editor.style.fontFamily = /[,\s]/.test(family) ? family : '"' + family + '", "Microsoft YaHei UI", sans-serif';
    editor.style.fontSize = size + 'px';
    editor.style.lineHeight = Math.round(size * 1.55 + spacing) + 'px';
    $('fontSizeBox').value = size;
    refreshScrollReadout();
  }

  function applyWrap() {
    editor.classList.toggle('nowrap', !settings.wordWrap);
    $('btnWrap').classList.toggle('on', !!settings.wordWrap);
    $('btnWrap').textContent = settings.wordWrap ? '换行：开' : '换行：关';
    $('btnWrap').title = '自动换行开关';
  }

  // v1.48 纯文本视图：只切 editor 上一个类，CSS 负责把颜色/横线/加点/遮蔽全盖掉。
  // 不动 DOM 内容、不动缓存，保存出去仍是原来的 foxrich。
  function applyPlainView() {
    const on = !!settings.plainView;
    editor.classList.toggle('fox-plain-only', on);
    const b = $('btnPlain');
    if (b) b.classList.toggle('on', on);
  }

  // 方案二「按字数计时」测算：W=可用宽，C=平均字宽，N=每行字数，H=行高，T=N×S，V=H/T
  const measureCanvas = document.createElement('canvas');
  const measureCtx = measureCanvas.getContext('2d');

  function measureAutoScroll(opts) {
    opts = opts || {};
    let sec = Number(opts.secPerChar);
    if (!isFinite(sec)) sec = Number(settings.secPerChar);
    const S = clamp(isFinite(sec) ? sec : 2, 0.1, 60);
    const measureMode = (opts.measureMode || settings.measureMode) === 'cjk' ? 'cjk' : 'mixed';
    const cs = getComputedStyle(editor);
    const padL = parseFloat(cs.paddingLeft) || 0;
    const padR = parseFloat(cs.paddingRight) || 0;
    const viewportW = (document.documentElement.clientWidth || window.innerWidth) - padL - padR;
    const W = Math.max(1, editor.clientWidth > 0 ? editor.clientWidth - padL - padR : viewportW);
    measureCtx.font = cs.fontSize + ' ' + cs.fontFamily;
    const wCjk = measureCtx.measureText('中').width;
    const wLatin = measureCtx.measureText('M').width;
    const C = Math.max(0.1, measureMode === 'cjk' ? wCjk : (wCjk + wLatin) / 2);
    const N = Math.max(1, Math.floor(W / C));
    let H = parseFloat(cs.lineHeight);
    if (!isFinite(H) || H <= 0) H = (parseFloat(cs.fontSize) || 11) * 1.55;
    return { W: W, C: C, N: N, H: H, S: S, V: H / (N * S) };
  }

  function autoScrollPxPerSec() {
    if (settings.scrollMode === 'char') {
      return measureAutoScroll({ secPerChar: settings.secPerChar, measureMode: settings.measureMode }).V;
    }
    return clamp(settings.autoScrollSpeed, 1, 600) / 60;
  }

  function formRadioValue(name) {
    const el = document.querySelector('input[name="' + name + '"]:checked');
    return el ? el.value : '';
  }

  function setFormRadio(name, value) {
    document.querySelectorAll('input[name="' + name + '"]').forEach(function (el) {
      el.checked = el.value === value;
    });
  }

  // 设置页与上滑设置面板共用的实时读数（两处同源）
  // 触发源：applyFont（字号/字体/行距）、ResizeObserver（编辑器宽度）、window.resize、表单输入
  function refreshScrollReadout() {
    const boxes = [$('scrollReadout'), $('scrollReadoutPanel')].filter(Boolean);
    if (!boxes.length) return;
    const onSettings = page === 'settings';
    let formSec = onSettings ? parseFloat($('setSecPerChar').value) : settings.secPerChar;
    if (!isFinite(formSec)) formSec = settings.secPerChar;
    const m = measureAutoScroll({
      secPerChar: formSec,
      measureMode: (onSettings ? formRadioValue('measureMode') : '') || settings.measureMode
    });
    const text = '宽 ' + Math.round(m.W) + 'px ｜ 平均字宽 ' + m.C.toFixed(2) +
      'px ｜ 每行 ' + m.N + ' 字 ｜ 行高 ' + (Math.round(m.H * 10) / 10) + 'px ｜ 速度 ' +
      m.V.toFixed(3) + ' px/s（≈' + (m.V * 60).toFixed(1) + ' px/分钟）';
    boxes.forEach(function (el) { el.textContent = text; });
  }

  function applyScrollModeUI() {
    const mode = formRadioValue('scrollMode') || settings.scrollMode;
    document.querySelectorAll('[data-scroll-mode]').forEach(function (el) {
      el.hidden = el.dataset.scrollMode !== mode;
    });
    refreshScrollReadout();
  }

  function applyAutoScrollBtn() {
    const btn = $('btnAutoScroll');
    btn.classList.toggle('on', !!settings.autoScroll);
    btn.textContent = settings.autoScroll ? '上滑：停' : '上滑：开';
    btn.title = '单击开关自动上滑；长按（或点旁边 ⚙）打开上滑设置';
  }

  // ===== v1.37 上滑参数：文件自带优先，用户改动防抖同步回小尾巴 =====
  let 上滑参数计时 = null;

  function 刷新上滑UI() {
    $('setAutoScroll').checked = !!settings.autoScroll;
    $('setSpeed').value = settings.autoScrollSpeed;
    $('setSecPerChar').value = settings.secPerChar;
    setFormRadio('scrollMode', settings.scrollMode === 'char' ? 'char' : 'px');
    setFormRadio('measureMode', settings.measureMode === 'cjk' ? 'cjk' : 'mixed');
    applyScrollModeUI();
    applyAutoScrollBtn();
  }

  function 套用文件上滑参数(p) {
    if (p && typeof p === 'object') {
      if (p['开关'] !== undefined) settings.autoScroll = !!p['开关'];
      if (p['像素速度'] !== undefined) settings.autoScrollSpeed = clamp(Number(p['像素速度']) || settings.autoScrollSpeed, 1, 600);
      if (p['速度模式'] !== undefined) settings.scrollMode = p['速度模式'] === 'char' ? 'char' : 'px';
      if (p['每字秒'] !== undefined) settings.secPerChar = clamp(Number(p['每字秒']) || settings.secPerChar, 0.1, 60);
      if (p['测算口径'] !== undefined) settings.measureMode = p['测算口径'] === 'cjk' ? 'cjk' : 'mixed';
      上滑参数来自文件 = true;
    } else {
      上滑参数来自文件 = false;
    }
    上滑参数用户改过 = false;
    刷新上滑UI();
  }

  // v1.63 卷内时间参数：优先于旧「自动上滑参数」和上次手动值
  function 套用文件时间参数(tp) {
    时间参数 = (tp && typeof tp === 'object') ? tp : null;
    if (时间参数) {
      const 每秒 = Number(时间参数['每秒字数']);
      if (isFinite(每秒) && 每秒 > 0) {
        settings.scrollMode = 'char';
        settings.secPerChar = clamp(1 / 每秒, 0.1, 60);
        上滑参数来自文件 = true;
        上滑参数用户改过 = false;
        刷新上滑UI();
      }
    }
    刷新数据行();
  }

  // 顶部数据行：小字号、不随正文字号缩放、随正文一起翻走（用 ::before 渲染，不进正文、不会被保存）
  // v1.63：有题库档案就显示档案摘要；手机窄屏只留「速度 + 题数」这几项最关键的（老板口径）
  function 刷新数据行() {
    if (!editor) return;
    const tp = 时间参数 || {};
    // v1.69 只有「题库」才显示题库档案（题型/题数/考N次/签名）；参考答案、复习材料、板书、规则一律不显示
    const 类型 = 判定类型(题库信息);
    if (doc && doc.id) 记类型镜像(doc.id, 类型);
    let qb = (类型 === '题库') ? (题库信息 || {}) : {};
    const 有卷 = !!(tp['题型']);
    let 是题库 = !!(qb['卷名'] || qb['题型'] || qb['题数']);
    // v1.67 存量卷兜底：题库没有档案（手工粘贴/旧格式）时按正文与文件名推断，只显示、不写盘
    if (类型 === '题库' && !是题库) {
      const 题区 = (editor.textContent || '').split('【参考答案')[0];
      const 题数推 = (题区.match(/(^|\n)\s*\d+\s*[.．、]/g) || []).length;
      if (题数推 > 0) {
        const 推 = { 卷名: ((doc && doc.name) || '').replace(/\.txt$/i, ''), 题数: 题数推 };
        if (题区.indexOf('选择题') >= 0) 推['题型'] = '选择题';
        else if (题区.indexOf('填空') >= 0) 推['题型'] = '填空';
        else if (题区.indexOf('简答') >= 0 || /十问/.test(String((doc && doc.name) || ''))) 推['题型'] = '简答';
        qb = Object.assign(推, qb);
        是题库 = true;
      }
    }
    if (!是题库 && !有卷) {
      editor.removeAttribute('data-bar');
      return;
    }
    // v1.73 题库固定只给四个值（题数 · 速度 · 已核/未核 · 答题次数），其余进「更多属性」
    const 片 = [];
    const 每秒 = Number(tp['每秒字数'] || qb['每秒字数']);
    const 速率 = (isFinite(每秒) && 每秒 > 0) ? 每秒 : settings.secPerChar;
    if (是题库) {
      const 题数 = Number(qb['题数']) || 0;
      const 考次 = Number(qb['考试次数']) || 0;
      片.push(题数 + '题');
      片.push(速率 + '字/秒');
      片.push(String(qb['制作人签名'] || '').trim() ? '已核' : '未核');
      片.push(考次 + '次');
      if (doc && doc.id) 记考试次数镜像(doc.id, 考次);
    } else {
      片.push(速率 + '字/秒');
      片.push(((editor.textContent || '').replace(/\s/g, '').length) + '字');
    }
    editor.setAttribute('data-bar', 片.join('  ·  '));
  }

  function 标记上滑用户修改() {
    上滑参数来自文件 = false;
    上滑参数用户改过 = true;
    clearTimeout(上滑参数计时);
    上滑参数计时 = setTimeout(function () {
      if (!doc || !doc.id || doc.isNew) return;
      同步查看时间();
    }, 800);
  }

  function startAutoScroll() {
    stopAutoScroll();
    autoLast = 0;
    autoAcc = 0;
    autoRaf = requestAnimationFrame(autoScrollFrame);
  }
  function stopAutoScroll() {
    if (autoRaf) { cancelAnimationFrame(autoRaf); autoRaf = null; }
  }
  function autoScrollFrame(ts) {
    autoRaf = null;
    if (!settings.autoScroll || page !== 'edit') return;
    if (!autoLast) autoLast = ts;
    let dt = (ts - autoLast) / 1000;
    autoLast = ts;
    if (dt <= 0) dt = 0;
    if (dt > 0.25) dt = 0.25;          // 标签页切回/卡顿后不跳
    const max = editor.scrollHeight - editor.clientHeight;
    if (max > 0) {
      autoAcc += autoScrollPxPerSec() * dt;   // 每帧按当下字号/宽度实时测算，不用旧缓存
      if (autoAcc >= 1) {
        const px = Math.floor(autoAcc);
        autoAcc -= px;
        if (editor.scrollTop >= max - 1) {
          settings.autoScroll = false;
          saveSettings();
          stopAutoScroll();
          applyAutoScrollBtn();
          toast('已到文末，自动上滑停止');
          return;
        }
        editor.scrollTop = Math.min(max, editor.scrollTop + px);
        // v1.33 空行瞬移：可视区第一行若是空行，立刻整行跳过（顶部永不为空行）
        try {
          const lh = parseFloat(getComputedStyle(editor).lineHeight) || 20;
          const 行表 = (editor.innerText || '').split('\n');
          for (let i = 0; i < 8; i++) {
            const 顶行 = Math.floor(editor.scrollTop / lh);
            if (行表[顶行] === undefined || 行表[顶行].trim() !== '') break;
            editor.scrollTop = Math.min(max, editor.scrollTop + Math.round(lh));
          }
        } catch (e) {}
      }
    }
    autoRaf = requestAnimationFrame(autoScrollFrame);
  }
  function toggleAutoScroll() {
    settings.autoScroll = !settings.autoScroll;
    标记上滑用户修改();
    saveSettings();
    applyAutoScrollBtn();
    if (settings.autoScroll) { startAutoScroll(); toast('自动上滑已开启'); }
    else { stopAutoScroll(); toast('自动上滑已关闭'); }
  }

  function setFontSize(n) {
    n = clamp(Math.round(Number(n)), 6, 128);
    settings.fontSize = n;
    applyFont();
    saveSettings();
    // v1.63 字号一调就记进本文件的阅读参数（随文件保存，下次打开优先用）
    if (!阅读参数 || typeof 阅读参数 !== 'object') 阅读参数 = {};
    阅读参数['字体'] = settings.fontFamily;
    阅读参数['字号'] = n;
    if (doc && doc.id && !doc.isNew) { try { 同步查看时间(); } catch (e) {} }
  }

  // ===================== 顶栏与标题 =====================
  function updateHeader() {
    $('docName').textContent = doc.name || '未命名';
    const s = doc.s === null || doc.s === undefined ? '-' : doc.s;
    const e = doc.e === null || doc.e === undefined ? '-' : doc.e;
    $('docSE').textContent = '起点 ' + s + ' / 终点 ' + e;
    $('docSE').title = '6.0 云端版本号：起点号 / 终点号';
  }
  function updateTitle() {
    const name = doc.name || '未命名';
    const st = (SRV_PHASE[phase.key] || SRV_PHASE.idle).text;
    document.title = 'Fox记事本 ' + APP_VERSION + ' - ' + name + ' [' + st + ']';
  }

  // ===================== 页面切换 =====================
  function showPage(name) {
    page = name;
    document.querySelectorAll('.page').forEach(function (el) { el.classList.remove('active'); });
    const el = $('page' + (name === 'edit' ? 'Edit' : name === 'files' ? 'Files' : 'Settings'));
    if (el) el.classList.add('active');
    if (name === 'edit') {
      autoLast = 0;               // 回到编辑页时重置上滑计时，避免一次跳很远
      setTimeout(function () { editor.focus(); }, 60);
    }
  }

  // ===================== 模态框 =====================
  // 弹窗骨架：返回 layer/body/foot，由各业务弹窗自行填充
  function modalBase(title) {
    const layer = $('modalLayer');
    layer.hidden = false;
    layer.innerHTML = '';
    const box = document.createElement('div');
    box.className = 'modal';
    const head = document.createElement('div');
    head.className = 'modal-head';
    head.textContent = title;
    const body = document.createElement('div');
    body.className = 'modal-body';
    const foot = document.createElement('div');
    foot.className = 'modal-foot';
    box.appendChild(head);
    box.appendChild(body);
    box.appendChild(foot);
    layer.appendChild(box);
    return { layer: layer, box: box, body: body, foot: foot };
  }

  function modalConfirm(title, message, okText, danger) {
    return new Promise(function (resolve) {
      const m = modalBase(title);
      const p = document.createElement('div');
      p.textContent = message;
      m.body.appendChild(p);

      let closed = false;
      const onKey = function (e) {
        if (e.key === 'Escape') { e.preventDefault(); done(false); }
      };
      const done = function (v) {
        if (closed) return;
        closed = true;
        m.layer.hidden = true;
        m.layer.innerHTML = '';
        document.removeEventListener('keydown', onKey);
        resolve(v);
      };
      document.addEventListener('keydown', onKey);

      const cancel = document.createElement('button');
      cancel.className = 'btn';
      cancel.textContent = '取消';
      cancel.addEventListener('click', function () { done(false); });
      const ok = document.createElement('button');
      ok.className = 'btn' + (danger ? ' danger' : ' primary');
      ok.textContent = okText || '确定';
      ok.addEventListener('click', function () { done(true); });
      m.foot.appendChild(cancel);
      m.foot.appendChild(ok);
      setTimeout(function () { ok.focus(); }, 40);
    });
  }

  // 统一文本输入弹窗：确定返回字符串（可能为空），取消返回 null
  function askText(title, label, defaultValue) {
    return new Promise(function (resolve) {
      const m = modalBase(title);
      const lab = document.createElement('div');
      lab.textContent = label;
      const input = document.createElement('input');
      input.type = 'text';
      input.value = defaultValue || '';
      m.body.appendChild(lab);
      m.body.appendChild(input);

      let closed = false;
      const onKey = function (e) {
        if (e.key === 'Escape') { e.preventDefault(); done(null); }
      };
      const done = function (v) {
        if (closed) return;
        closed = true;
        m.layer.hidden = true;
        m.layer.innerHTML = '';
        document.removeEventListener('keydown', onKey);
        resolve(v);
      };
      document.addEventListener('keydown', onKey);
      input.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { e.preventDefault(); done(input.value.trim()); }
      });

      const cancel = document.createElement('button');
      cancel.className = 'btn';
      cancel.textContent = '取消';
      cancel.addEventListener('click', function () { done(null); });
      const ok = document.createElement('button');
      ok.className = 'btn primary';
      ok.textContent = '确定';
      ok.addEventListener('click', function () { done(input.value.trim()); });
      m.foot.appendChild(cancel);
      m.foot.appendChild(ok);
      setTimeout(function () { input.focus(); input.select(); }, 40);
    });
  }

  // 多选一弹窗：返回选项 value，取消返回 null
  function chooseOne(title, message, options) {
    return new Promise(function (resolve) {
      const m = modalBase(title);
      const p = document.createElement('div');
      p.textContent = message;
      m.body.appendChild(p);

      let closed = false;
      const onKey = function (e) {
        if (e.key === 'Escape') { e.preventDefault(); done(null); }
      };
      const done = function (v) {
        if (closed) return;
        closed = true;
        m.layer.hidden = true;
        m.layer.innerHTML = '';
        document.removeEventListener('keydown', onKey);
        resolve(v);
      };
      document.addEventListener('keydown', onKey);

      const wrap = document.createElement('div');
      wrap.className = 'modal-choices';
      options.forEach(function (op) {
        const b = document.createElement('button');
        b.className = 'btn' + (op.danger ? ' danger' : '');
        b.textContent = op.label;
        b.addEventListener('click', function () { done(op.value); });
        wrap.appendChild(b);
      });
      m.body.appendChild(wrap);

      const cancel = document.createElement('button');
      cancel.className = 'btn';
      cancel.textContent = '取消';
      cancel.addEventListener('click', function () { done(null); });
      m.foot.appendChild(cancel);
    });
  }

  // ===================== 菜单 =====================
  const MENUS = {
    file: [
      { label: '新建', kbd: 'Ctrl+N', act: 'new' },
      { label: '打开云端文件…', kbd: 'Ctrl+O', act: 'openList' },
      { label: '保存到云端', kbd: 'Ctrl+S', act: 'save' },
      { label: '另存为…', kbd: 'Ctrl+Shift+S', act: 'saveAs' },
      { sep: true },
      { label: '退出 / 清空文档', act: 'exit' }
    ],
    edit: [
      { label: '撤销', kbd: 'Ctrl+Z', act: 'undo' },
      { label: '重做', kbd: 'Ctrl+Y', act: 'redo' },
      { sep: true },
      { label: '剪切', kbd: 'Ctrl+X', act: 'cut' },
      { label: '复制', kbd: 'Ctrl+C', act: 'copy' },
      { label: '粘贴', kbd: 'Ctrl+V', act: 'paste' },
      { label: '删除', kbd: 'Del', act: 'del' },
      { sep: true },
      { label: '查找…', kbd: 'Ctrl+F', act: 'find' },
      { label: '查找下一个', kbd: 'F3', act: 'findNext' },
      { label: '替换…', kbd: 'Ctrl+H', act: 'replace' },
      { label: '转到…', kbd: 'Ctrl+G', act: 'goto' },
      { sep: true },
      { label: '全选', kbd: 'Ctrl+A', act: 'selectAll' },
      { label: '时间/日期', kbd: 'F5', act: 'time' }
    ],
    format: [
      { label: '自动换行', act: 'toggleWrap', check: 'wrap' },
      { label: '字体…', act: 'openSettings' }
    ],
    view: [
      { label: '放大', kbd: 'Ctrl+=', act: 'zoomIn' },
      { label: '缩小', kbd: 'Ctrl+-', act: 'zoomOut' },
      { label: '恢复默认字号（11）', kbd: 'Ctrl+0', act: 'zoomReset' },
      { sep: true },
      { label: '自动上滑', act: 'toggleAutoScroll', check: 'autoscroll' }
    ],
    sync: [
      { label: '同步到 6.0 云端', act: 'save' },
      { label: '从 6.0 云端拉取', act: 'pull' }
    ],
    help: [
      { label: '关于 Fox记事本', act: 'about' }
    ]
  };

  function menuItem(onState) {
    return function (item) {
      const b = document.createElement('button');
      if (item.sep) {
        const s = document.createElement('div');
        s.className = 'menu-sep';
        return s;
      }
      b.className = 'menu-item ' + (item.check ? (onState(item.check) ? 'check' : 'no-check') : 'no-check');
      const label = document.createElement('span');
      label.textContent = item.label;
      b.appendChild(label);
      if (item.kbd) {
        const k = document.createElement('span');
        k.className = 'kbd';
        k.textContent = item.kbd;
        b.appendChild(k);
      }
      b.dataset.act = item.act;
      return b;
    };
  }

  function openMenu(name, anchor) {
    const layer = $('menuLayer');
    layer.hidden = false;
    layer.innerHTML = '';
    const pop = document.createElement('div');
    pop.className = 'menu-pop';
    const onState = function (k) {
      if (k === 'wrap') return !!settings.wordWrap;
      if (k === 'autoscroll') return !!settings.autoScroll;
      return false;
    };
    const maker = menuItem(onState);
    if (name === 'all') {
      Object.keys(MENUS).forEach(function (g) {
        const title = document.createElement('div');
        title.className = 'menu-group-title';
        title.textContent = ({ file: '文件', edit: '编辑', format: '格式', view: '视图', sync: '同步', help: '帮助' })[g] || g;
        pop.appendChild(title);
        MENUS[g].forEach(function (it) { pop.appendChild(maker(it)); });
      });
    } else {
      (MENUS[name] || []).forEach(function (it) { pop.appendChild(maker(it)); });
    }
    layer.appendChild(pop);

    const barH = $('topbar').getBoundingClientRect().height;
    const rect = anchor.getBoundingClientRect();
    const w = Math.min(230, window.innerWidth - 16);
    pop.style.width = w + 'px';
    pop.style.left = Math.max(6, Math.min(rect.left, window.innerWidth - w - 8)) + 'px';
    let top = rect.bottom - barH + 2;
    pop.style.top = top + 'px';
    // 打开后若超出可视高度，向上贴边
    const maxTop = window.innerHeight - barH - 20;
    const ph = pop.getBoundingClientRect().height;
    if (top + ph > maxTop) pop.style.top = Math.max(4, maxTop - ph) + 'px';
    document.querySelectorAll('.mbtn').forEach(function (b) { b.classList.remove('active'); });
    anchor.classList.add('active');
  }

  function closeMenu() {
    const layer = $('menuLayer');
    layer.hidden = true;
    layer.innerHTML = '';
    document.querySelectorAll('.mbtn').forEach(function (b) { b.classList.remove('active'); });
  }

  // ===================== 编辑器动作 =====================
  function applyEditorChange(fn) {
    editor.focus();
    fn();
    markDirty();
  }

  function insertAtCursor(text) {
    let r = rangeInEditor();
    if (!r && lastEditorRange && lastEditorRange.startContainer &&
        (lastEditorRange.startContainer === editor || editor.contains(lastEditorRange.startContainer))) {
      r = lastEditorRange.cloneRange();
    }
    editor.focus();
    const sel = window.getSelection();
    if (r) {
      sel.removeAllRanges();
      sel.addRange(r);
    } else {
      const nr = document.createRange();
      nr.selectNodeContents(editor);
      nr.collapse(false);
      sel.removeAllRanges();
      sel.addRange(nr);
    }
    let ok = false;
    try { ok = document.execCommand('insertText', false, text); } catch (e) { ok = false; }
    if (!ok) {
      const rg = sel.rangeCount ? sel.getRangeAt(0) : null;
      if (rg) {
        rg.deleteContents();
        const tn = document.createTextNode(text);
        rg.insertNode(tn);
        rg.setStartAfter(tn);
        rg.collapse(true);
        sel.removeAllRanges();
        sel.addRange(rg);
      }
    }
    markDirty();
  }

  function execCommand(cmd) {
    editor.focus();
    try { document.execCommand(cmd); } catch (e) { /* 浏览器不支持时忽略 */ }
    markDirty();
  }

  async function copySelection() {
    const text = selectedPlainText();
    if (!text) { toast('没有选中内容'); return; }
    try { await navigator.clipboard.writeText(text); toast('已复制'); }
    catch (e) { execCommand('copy'); }
  }

  async function cutSelection() {
    const text = selectedPlainText();
    if (!text) { toast('没有选中内容'); return; }
    try { await navigator.clipboard.writeText(text); } catch (e) { /* 忽略，仍删除选中 */ }
    deleteSelection();
    toast('已剪切');
  }

  async function pasteClipboard() {
    let text = null;
    try { text = await navigator.clipboard.readText(); } catch (e) { text = null; }
    if (text === null) {
      toast('浏览器不允许读取剪贴板，请按 Ctrl+V 粘贴');
      editor.focus();
      return;
    }
    insertAtCursor(text);
  }

  function deleteSelection() {
    editor.focus();
    try { document.execCommand('delete'); } catch (e) { /* 忽略 */ }
    markDirty();
  }

  function selectAllText() {
    editor.focus();
    const r = document.createRange();
    r.selectNodeContents(editor);
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(r);
  }

  function insertTime() {
    insertAtCursor(fmtInsertTime());
  }

  function gotoLine() {
    const text = getPlainText();
    const total = text.split('\n').length;
    askText('转到行', '行号（1 - ' + total + '）', String(1)).then(function (v) {
      if (v === null) return;
      const n = clamp(parseInt(v, 10) || 1, 1, total);
      const lines = text.split('\n');
      let pos = 0;
      for (let i = 0; i < n - 1; i++) pos += lines[i].length + 1;
      editor.focus();
      selectTextRange(pos, pos + lines[n - 1].length);
      const lineH = parseFloat(getComputedStyle(editor).lineHeight) || 19;
      editor.scrollTop = Math.max(0, (n - 1) * lineH - editor.clientHeight / 3);
    });
  }

  function openFind(showReplace) {
    const bar = $('findBar');
    bar.hidden = false;
    const offs = currentEditorOffsets();
    const sel = offs ? getPlainText().substring(offs.start, offs.end) : '';
    if (sel && sel.indexOf('\n') < 0) $('findInput').value = sel;
    $('findInput').focus();
    if (showReplace) $('replaceInput').focus();
  }

  function closeFind() { $('findBar').hidden = true; }

  function findNext(dir) {
    const q = $('findInput').value;
    if (!q) { toast('请输入查找内容'); $('findInput').focus(); return; }
    const cs = $('findCase').checked;
    const text = getPlainText();
    const hay = cs ? text : text.toLowerCase();
    const needle = cs ? q : q.toLowerCase();
    const offs = currentEditorOffsets();
    let start;
    if (dir > 0) start = offs ? offs.end : 0;
    else start = offs ? Math.max(0, offs.start - 1) : Math.max(0, text.length - 1);
    let idx = dir > 0 ? hay.indexOf(needle, start) : hay.lastIndexOf(needle, start);
    if (idx < 0) idx = dir > 0 ? hay.indexOf(needle, 0) : hay.lastIndexOf(needle);
    if (idx < 0) { toast('未找到：' + q); return; }
    editor.focus();
    selectTextRange(idx, idx + q.length);
    const lineH = parseFloat(getComputedStyle(editor).lineHeight) || 19;
    const before = text.substring(0, idx).split('\n').length - 1;
    if (before * lineH < editor.scrollTop || before * lineH > editor.scrollTop + editor.clientHeight - lineH * 2) {
      editor.scrollTop = Math.max(0, before * lineH - editor.clientHeight / 3);
    }
  }

  function currentMatch() {
    const q = $('findInput').value;
    if (!q) return false;
    const cs = $('findCase').checked;
    const sel = selectedPlainText();
    return cs ? sel === q : sel.toLowerCase() === q.toLowerCase();
  }

  function replaceOne() {
    const q = $('findInput').value;
    if (!q) { toast('请输入查找内容'); return; }
    if (!currentMatch()) { findNext(1); return; }
    const rep = $('replaceInput').value;
    editor.focus();
    try {
      if (rep) document.execCommand('insertText', false, rep);
      else document.execCommand('delete');
    } catch (e) { /* 忽略 */ }
    markDirty();
    findNext(1);
  }

  function replaceAll() {
    const q = $('findInput').value;
    if (!q) { toast('请输入查找内容'); return; }
    const rep = $('replaceInput').value;
    const cs = $('findCase').checked;
    const model = buildModel();
    const text = model.text;
    const hay = cs ? text : text.toLowerCase();
    const needle = cs ? q : q.toLowerCase();
    const matches = [];
    let pos = 0;
    while (pos <= hay.length) {
      const idx = hay.indexOf(needle, pos);
      if (idx < 0) break;
      matches.push([idx, idx + q.length]);
      pos = idx + q.length;
    }
    if (!matches.length) { toast('未找到：' + q); return; }
    const ranges = matches.map(function (m) { return rangeFromModel(model, m[0], m[1]); });
    editor.focus();
    // 从后往前替换：靠前的 Range 不受后面 DOM 变化影响，颜色也不会被冲掉
    for (let i = ranges.length - 1; i >= 0; i--) {
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(ranges[i]);
      try {
        if (rep) document.execCommand('insertText', false, rep);
        else document.execCommand('delete');
      } catch (e) { /* 忽略 */ }
    }
    markDirty();
    toast('已替换 ' + matches.length + ' 处');
  }
  // ===================== 云端读写 =====================
  function buildFileData(id, name, content, S, E, folder, owner, createTime, 编辑时间) {
    const now = fmtDateTime();
    const created = createTime || now;
    const lastEdit = 编辑时间 || now;
    return {
      '拥有者': owner || '',
      'ID': id,
      '文件名': name,
      '内容': content,
      '起点号': String(S),
      '终点号': String(E),
      '文件夹路径': folder || '',
      '最后上传发起时间': now,
      '最后编辑时间': lastEdit,
      '同步时间': now,
      'MD5': '',
      '内容字符数': String(content.length),
      '创建日期': created,
      '文件JSON': JSON.stringify({
        'id': id, 'name': name, '内容': content, '起点号': S, '终点号': E,
        '拥有者': owner || '', '文件夹路径': folder || '', '创建日期': created,
        '最后编辑时间': lastEdit, '内容字符数': content.length
      })
    };
  }

  function splitCloudJson(whole, baseId) {
    if (whole.length <= MAX_CLOUD_CHARS) return null;
    const totalParts = Math.ceil(whole.length / MAX_CLOUD_CHARS);
    const parts = [];
    for (let i = 0; i < totalParts; i++) {
      const start = i * MAX_CLOUD_CHARS;
      const end = Math.min(start + MAX_CLOUD_CHARS, whole.length);
      parts.push({
        id: i === 0 ? baseId : baseId + '-' + (i + 1),
        json: whole.substring(start, end),
        charCountStr: whole.length + '-' + (i + 1) + '/' + totalParts
      });
    }
    return parts;
  }

  async function writeFragments(parts, ver, name, folder, owner, createTime) {
    for (let i = 1; i < parts.length; i++) {
      const p = parts[i];
      await cloudCall('批量写入', {
        'ID': p.id,
        '本地新文件标识': 'true',
        '锁登记处': deviceId(),
        '数据': {
          'ID': p.id,
          '文件名': name,
          '起点号': String(ver),
          '终点号': String(ver),
          '拥有者': owner || '',
          '文件夹路径': folder || '',
          '内容字符数': p.charCountStr,
          '创建日期': createTime || fmtDateTime(),
          '最后上传发起时间': fmtDateTime(),
          '最后编辑时间': fmtDateTime(),
          '文件JSON': p.json
        }
      });
    }
  }

  const 查找在飞 = {};   // v1.78 降耗：同一 ID 的并发「查找」共用一个请求
  async function findRowById(id) {
    const 键 = String(id || '');
    if (查找在飞[键]) return 查找在飞[键];
    查找在飞[键] = cloudCall('查找', { '列名': 'ID', '关键字': id })
      .then(function (r) { return (r['数据'] || [])[0] || null; })
      .finally(function () { delete 查找在飞[键]; });
    return 查找在飞[键];
  }

  // 按 ID 取正文；大文件按 6.0 的「ID-2…」片段顺序拼接（与内核 merge_cloud_fragments 一致）
  async function fetchContentById(id) {
    const row = await findRowById(id);
    if (!row) throw new Error('云端没有该文件（ID=' + id + '）');
    let raw = row['文件JSON'] || '';
    const m = /^(\d+)-(\d+)\/(\d+)$/.exec(String(row['内容字符数'] || ''));
    if (m && Number(m[3]) > 1) {
      const total = Math.min(Number(m[3]), 20);
      for (let i = 2; i <= total; i++) {
        const fr = await findRowById(id + '-' + i);
        if (fr && fr['文件JSON']) raw += fr['文件JSON'];
      }
    }
    let obj = null;
    try { obj = JSON.parse(raw); } catch (e) { throw new Error('云端文件JSON解析失败'); }
    return {
      content: typeof obj['内容'] === 'string' ? obj['内容'] : '',
      s: Number(row['起点号']) || 0,
      e: Number(row['终点号']) || 0,
      name: row['文件名'] || '',
      folder: row['文件夹路径'] || '',
      createTime: row['创建日期'] || '',
      editTime: row['最后编辑时间'] || ''
    };
  }

  function applyCloudVersion(ver) {
    doc.s = Number(ver);
    doc.e = Number(ver);
    doc.isNew = false;
    doc.dirty = false;
    updateHeader();
    writeDocCache();
    updateTitle();
  }

  // 只记查看：打开文件即把「最后一次查看时间」写回云端；编辑时间保持原值
  async function 同步查看时间() {
    if (!doc || !doc.id || doc.isNew || doc.dirty || syncBusy) return;
    const id = doc.id;
    const name = doc.name || '';
    if (!name) return;
    const payload = serializeEditor();
    const 查看时间 = doc.viewTime || fmtDateTime();
    const 编辑时间 = doc.editTime || '';
    const content = 拼正文元信息(payload, 查看时间, 编辑时间, 当前上滑参数(), 时间参数);
    doc.rawContent = content;
    const S = Number(doc.s || 0);
    const E = S + 1;
    const folder = doc.folder || '';
    const owner = settings.user;
    const createTime = doc.createTime || fmtDateTime();
    const whole = JSON.stringify({
      'id': id, 'name': name, '内容': content, '起点号': S, '终点号': E,
      '拥有者': owner, '文件夹路径': folder, '创建日期': createTime,
      '最后编辑时间': 编辑时间 || fmtDateTime(), '内容字符数': content.length
    });
    const data = buildFileData(id, name, content, S, E, folder, owner, createTime, 编辑时间);
    const parts = splitCloudJson(whole, id);
    if (parts) {
      data['文件JSON'] = parts[0].json;
      data['内容字符数'] = parts[0].charCountStr;
    }
    syncBusy = true;
    $('btnSync').disabled = true;
    try {
      const sub = await cloudCall('同步提交', {
        'ID': id,
        '起点号': String(S),
        '终点号': String(E),
        '本地新文件标识': 'false',
        '数据': data,
        '锁登记处': deviceId()
      });
      const judge = sub['判定结果'];
      if (sub.status === 'conflict' || judge === '同步冲突') return;   // 别人改过：静默放弃，绝不覆盖
      let ver = E;
      if (judge === '全新接收' || judge === '收为临时') {
        ver = Number(sub['云端版本号'] || sub['终点号'] || E) || E;
        if (parts) await writeFragments(parts, ver, name, folder, owner, createTime);
        if (judge === '收为临时') {
          await cloudCall('转正确认', { 'ID': id, '起点号': String(ver), '锁登记处': deviceId() });
        }
      } else if (judge === '无需上传') {
        ver = Number(sub['云端版本号']) || E;
      } else {
        return;
      }
      if (doc.id === id && !doc.dirty) applyCloudVersion(ver);
    } catch (e) {
      // 只记查看失败不打扰用户：下次保存会一并带上
    } finally {
      syncBusy = false;
      $('btnSync').disabled = false;
    }
  }

  async function saveToCloud(asNew, 静默) {
    if (syncBusy) { if (!静默) toast('正在同步，请稍候'); return; }
    静默 = !!静默;
    if (静默 && (asNew || !doc.id || doc.isNew)) return;   // 自动同步只管已有云端文件，不新建也不命名
    let name = doc.name;
    if (asNew) {
      name = await askText('另存为', '请输入新的云端文件名', doc.name || '无标题.txt');
      if (name === null) return;
      name = name.trim();
      if (!name) { toast('文件名不能为空'); return; }
    } else if (!name) {
      name = await askText('保存到云端', '请输入云端文件名', '无标题.txt');
      if (name === null) return;
      name = name.trim();
      if (!name) { toast('文件名不能为空'); return; }
    }

    const payload = serializeEditor();
    const 现在 = fmtDateTime();
    const 新稿 = asNew || !doc.id || doc.isNew;
    const 正文字号 = sigOf(payload);
    const 有实际修改 = 新稿 ? !!payload : (正文字号 !== (doc.baseSig || ''));
    const 查看时间 = 现在;
    const 编辑时间 = 有实际修改 ? 现在 : (doc.editTime || '');
    const content = 拼正文元信息(payload, 查看时间, 编辑时间, 当前上滑参数(), 时间参数);
    doc.rawContent = content;
    doc.viewTime = 查看时间;
    doc.editTime = 编辑时间;
    doc.baseSig = 正文字号;
    let id = doc.id;
    let S;
    let E;
    let isNew;
    if (asNew || !id) {
      id = id && !asNew ? id : genId();
      S = 0;
      E = 1;
      isNew = true;
    } else if (doc.isNew) {
      S = 0;
      E = 1;
      isNew = true;
    } else {
      S = Number(doc.s || 0);
      if (doc.dirty) E = S + 1;
      else E = Number(doc.e === null || doc.e === undefined ? S : doc.e);
      isNew = false;
    }

    const owner = settings.user;
    const folder = doc.folder || currentFolder || '';
    const createTime = asNew ? fmtDateTime() : (doc.createTime || fmtDateTime());

    const whole = JSON.stringify({
      'id': id, 'name': name, '内容': content, '起点号': S, '终点号': E,
      '拥有者': owner, '文件夹路径': folder, '创建日期': createTime,
      '最后编辑时间': 编辑时间 || 现在, '内容字符数': content.length
    });
    let data = buildFileData(id, name, content, S, E, folder, owner, createTime, 编辑时间);
    const parts = splitCloudJson(whole, id);
    if (parts) {
      data['文件JSON'] = parts[0].json;
      data['内容字符数'] = parts[0].charCountStr;
    }

    syncBusy = true;
    $('btnSync').disabled = true;
    try {
      const sub = await cloudCall('同步提交', {
        'ID': id,
        '起点号': String(S),
        '终点号': String(E),
        '本地新文件标识': isNew ? 'true' : 'false',
        '数据': data,
        '锁登记处': deviceId()
      });

      const judge = sub['判定结果'];
      if (sub.status === 'conflict' || judge === '同步冲突') {
        if (静默) { toast('自动保存：云端有更新，已保留本地，请手动核对'); return; }
        await handleConflict(id, name, content, S, E, data, sub['云端版本号']);
        return;
      }
      if (judge === '无需上传') {
        applyCloudVersion(Number(sub['云端版本号']) || E);
        doc.name = name;
        if (!静默) toast('云端已是最新，无需上传');
      } else if (judge === '全新接收' || judge === '收为临时') {
        const ver = Number(sub['云端版本号'] || sub['终点号'] || E) || E;
        if (parts) {
          await writeFragments(parts, ver, name, folder, owner, createTime);
        }
        if (judge === '收为临时') {
          await cloudCall('转正确认', { 'ID': id, '起点号': String(ver), '锁登记处': deviceId() });
        }
        doc.id = id;
        doc.name = name;
        doc.folder = folder;
        doc.createTime = createTime;
        applyCloudVersion(ver);
        if (!静默) toast('已同步到 6.0 云端：' + name + '（v' + ver + '）');
      } else {
        // 兜底：把两号追平，不误报失败
        applyCloudVersion(E);
        doc.name = name;
        if (!静默) toast('同步完成：' + name);
      }
      // 上传期间用户又改了正文：不能把新改动误标为已保存
      if (doc.id === id && sigOf(serializeEditor()) !== 正文字号) {
        doc.dirty = true;
        updateHeader();
        updateTitle();
      }
      if (page === 'files') await refreshIndex(true);
    } catch (err) {
      if (!静默) toast('同步失败：' + (err.message || err));
      else toast('自动保存失败：' + (err.message || err) + '（本地已保留）');
    } finally {
      await unlockCloud();
      syncBusy = false;
      $('btnSync').disabled = false;
    }
  }

  // ===== v1.71 自动同步（网页版）=====
  // 规则：编辑累计满 10 次 → 静默上传；或这段编辑已持续 ≥60 秒且确实有改动 → 静默上传。
  // 只对已有云端文件生效（未命名的本地新稿不自动传）；遇云端更新只提示、不覆盖。
  const 自动同步_步数 = 10;
  const 自动同步_秒 = 60;
  let 编辑步数 = 0;
  let 编辑起算时刻 = 0;
  let 自动同步计时 = null;

  function 记编辑变更() {
    编辑步数 += 1;
    if (!编辑起算时刻) 编辑起算时刻 = Date.now();
    if (!自动同步计时) 自动同步计时 = setInterval(自动同步检查, 5000);
  }

  function 重置自动同步计数() {
    编辑步数 = 0;
    编辑起算时刻 = 0;
  }

  async function 自动同步检查() {
    if (!doc || !doc.id || doc.isNew || !doc.dirty || syncBusy) return;
    const 够步数 = 编辑步数 >= 自动同步_步数;
    const 够时间 = 编辑起算时刻 > 0 && (Date.now() - 编辑起算时刻) >= 自动同步_秒 * 1000;
    if (!够步数 && !够时间) return;
    重置自动同步计数();
    await saveToCloud(false, true);
  }

  async function handleConflict(id, name, content, S, E, data, cloudVer) {
    const choice = await chooseOne(
      '同步冲突',
      '本地版本 v' + S + ' 与云端 v' + cloudVer + ' 不一致，请选择处理方式。',
      [
        { label: '使用云端版本（覆盖本地）', value: 'cloud' },
        { label: '用本地覆盖云端', value: 'local' },
        { label: '稍后处理', value: null }
      ]
    );
    if (!choice) { toast('同步冲突：已保留本地，稍后处理'); return; }
    if (choice === 'cloud') {
      const info = await fetchContentById(id);
      doc.id = id;
      doc.name = name;
      setDoc(name, info.content, { id: id, s: info.s, e: info.e, folder: info.folder, createTime: info.createTime });
      toast('已改用云端版本');
      return;
    }
    await cloudCall('强制覆盖云端', {
      'ID': id,
      '数据': data,
      '强制终点号': String(E),
      '锁登记处': deviceId()
    });
    doc.id = id;
    doc.name = name;
    applyCloudVersion(E);
    toast('已用本地版本覆盖云端');
  }

  async function pullCurrent() {
    if (syncBusy) { toast('正在同步，请稍候'); return; }
    let id = doc.id;
    let name = doc.name;
    if (!id) {
      // 未绑定云端文件：直接打开云端文件列表让用户点选，不再要求手输文件名
      showPage('files');
      refreshIndex(false);
      toast('请从列表中选择要打开的云端文件', 3200);
      return;
    }
    if (doc.dirty && !(await modalConfirm('覆盖本地修改？', '当前文档有未同步的修改，拉取云端版本会覆盖它。', '覆盖并拉取'))) return;

    syncBusy = true;
    try {
      const info = await fetchContentById(id);
      setDoc(info.name || name, info.content, {
        id: id, s: info.s, e: info.e, folder: info.folder, createTime: info.createTime
      });
      doc.name = info.name || name;
      updateHeader();
      toast('已从 6.0 云端拉取：' + doc.name + '（v' + info.s + '）');
    } catch (err) {
      toast('拉取失败：' + err.message);
    } finally {
      syncBusy = false;
    }
  }

  // ===================== 文件列表 =====================
  function findFolderName(fid) {
    const f = cloudIndex.find(function (x) { return x['ID'] === fid; });
    return f ? f['文件名'] : fid;
  }
  function isFolderId(id) { return String(id || '').indexOf('FOLDER_') === 0; }

  // 递归取某文件夹下全部子孙（文件夹+文件；父→子顺序）
  function collectDescendants(fid) {
    const out = [];
    const seen = Object.create(null);
    (function walk(pid, depth) {
      if (depth > 60) return;
      cloudIndex.forEach(function (f) {
        if (String(f['文件夹路径'] || '') !== pid) return;
        const id = String(f['ID'] || '');
        if (!id || id === pid || seen[id]) return;
        seen[id] = 1;
        out.push(f);
        if (isFolderId(id)) walk(id, depth + 1);
      });
    })(String(fid), 0);
    return out;
  }

  // v1.76 当前文件夹的生效排序：自己有就用自己，否则逐级向上继承，最后落根默认
  function 文件夹父ID(fid) {
    const f = cloudIndex.find(function (x) { return String(x['ID'] || '') === String(fid || ''); });
    return f ? String(f['文件夹路径'] || '') : '';
  }
  function 当前生效排序() {
    const map = settings.fileSortByFolder || {};
    let fid = String(currentFolder || '');
    const seen = {};
    while (fid && !seen[fid]) {
      const o = map[fid];
      if (o && ['name', 'chars', 'start', 'end', 'edit'].indexOf(o.key) !== -1) {
        return { key: o.key, dir: o.dir === 'asc' ? 'asc' : 'desc' };
      }
      seen[fid] = 1;
      fid = 文件夹父ID(fid);
    }
    return { key: settings.fileSortKey || 'edit',
             dir: settings.fileSortDir === 'asc' ? 'asc' : 'desc' };
  }

  // 表头排序：文件夹恒在前，组内按所选列升降序（规范 4.3：排序痕迹存设置）
  function sortRows(rows) {
    const eff = 当前生效排序();
    const key = eff.key;
    const dir = eff.dir === 'asc' ? 1 : -1;
    return rows.sort(function (a, b) {
      const af = isFolderId(a['ID']);
      const bf = isFolderId(b['ID']);
      if (af !== bf) return af ? -1 : 1;
      let av;
      let bv;
      if (key === 'name') { av = String(a['文件名'] || ''); bv = String(b['文件名'] || ''); }
      else if (key === 'chars') {
        av = Number(String(a['内容字符数'] || '0').split('-')[0]) || 0;
        bv = Number(String(b['内容字符数'] || '0').split('-')[0]) || 0;
      } else if (key === 'start') { av = Number(a['起点号']) || 0; bv = Number(b['起点号']) || 0; }
      else if (key === 'end') { av = Number(a['终点号']) || 0; bv = Number(b['终点号']) || 0; }
      else { av = String(a['最后编辑时间'] || ''); bv = String(b['最后编辑时间'] || ''); }
      if (av < bv) return -1 * dir;
      if (av > bv) return 1 * dir;
      return String(a['文件名'] || '').localeCompare(String(b['文件名'] || ''));
    });
  }

  function renderSortMarks() {
    const eff = 当前生效排序();
    document.querySelectorAll('#fileTable th.sortable').forEach(function (th) {
      const mark = th.querySelector('.sortmark');
      if (!mark) return;
      mark.textContent = th.dataset.sort === eff.key
        ? (eff.dir === 'asc' ? ' ▲' : ' ▼') : '';
    });
    // v1.74 排序下拉与表头双向同步（偏好存本机 settings）
    const sel = $('fileSortSel');
    if (sel) sel.value = eff.key + ':' + eff.dir;
  }

  function selectedRows() {
    return cloudIndex.filter(function (f) { return selectedIds.has(String(f['ID'] || '')); });
  }

  function updateSelectionUI() {
    const n = selectedIds.size;
    const bar = $('selBar');
    if (bar) bar.hidden = n === 0;
    const cnt = $('selCount');
    if (cnt) cnt.textContent = '已选 ' + n + ' 项';
    const all = $('checkAll');
    const boxes = $('fileTbody') ? Array.prototype.slice.call($('fileTbody').querySelectorAll('input.row-check')) : [];
    if (all) {
      const checked = boxes.filter(function (c) { return c.checked; }).length;
      all.checked = boxes.length > 0 && checked === boxes.length;
      all.indeterminate = checked > 0 && checked < boxes.length;
    }
    const renameBtn = $('btnRename');
    if (renameBtn) renameBtn.disabled = n !== 1;
  }

  // v1.70 列表补全：当前文件夹里还没判过类型的文件，后台逐份拉正文判类型并缓存。
  // 题库一律渲染方形次数格（0 也显示 0），方便一眼认出是不是题库；判过的文件不再重复拉。
  let 类型补全中 = false;
  let 次数已刷 = new Set();   // v1.75：每次刷新索引后，题库文件重拉一次次数，别的设备改了这里也能跟上
  async function 补全文件夹类型(rows) {
    if (类型补全中) return;
    const 待办 = rows.filter(function (f) {
      const id = String(f['ID'] || '');
      if (!id || isFolderId(id)) return false;
      const t = 文件类型(id);
      if (!t) return true;                       // 类型未知：拉正文判类型
      return t === '题库' && !次数已刷.has(id) && !次数可复用(id);   // 已知题库：时效内不重复拉
    });
    if (!待办.length) return;
    类型补全中 = true;
    let 有新增 = false;
    try {
      for (let i = 0; i < 待办.length; i += 3) {
        const 批 = 待办.slice(i, i + 3);
        // 拉取可并发，但镜像写入必须串行——否则读-改-写互相覆盖，只剩最后一个
        const 结果批 = await Promise.all(批.map(async function (f) {
          const id = String(f['ID'] || '');
          try {
            const info = await fetchContentById(id);
            const content = String((info && info.content) || '');
            const 拆 = 拆分元信息(content);
            const qb = (拆.meta && typeof 拆.meta['题库信息'] === 'object') ? 拆.meta['题库信息'] : {};
            return { id: id, t: 判类型(String(f['文件名'] || ''), 正文纯文本(拆.payload || content), qb), qb: qb };
          } catch (e) {
            return null;   // 单份失败跳过，下次进列表再试
          }
        }));
        结果批.forEach(function (r) {
          if (!r) return;
          记类型镜像(r.id, r.t);
          const 次 = Number(r.qb['考试次数']);
          if (isFinite(次) && 次 >= 0) 记考试次数镜像(r.id, 次);
          次数已刷.add(r.id);
          有新增 = true;
        });
      }
    } finally { 类型补全中 = false; }
    if (有新增) renderFiles();
  }

  async function refreshIndex(silent) {
    try {
      const r = await cloudCall('读取索引');
      cloudIndex = Array.isArray(r['数据']) ? r['数据'].slice() : [];
      次数已刷 = new Set();   // 每轮刷新索引：题库次数重新从文件拉一遍
      renderFiles();
      if (!silent) toast('已刷新云端文件列表（' + cloudIndex.length + ' 项）');
    } catch (err) {
      if (!silent) toast('刷新失败：' + err.message);
    }
  }

  function renderFiles() {
    恢复上次文件夹();
    const tbody = $('fileTbody');
    const q = ($('fileSearch').value || '').trim().toLowerCase();
    let rows = cloudIndex.filter(function (f) {
      const folder = String(f['文件夹路径'] || '');
      if (folder !== currentFolder) return false;
      if (!q) return true;
      return String(f['文件名'] || '').toLowerCase().indexOf(q) !== -1;
    });
    sortRows(rows);

    // 分页：默认 20 项/页；排序、搜索、进夹后回到第 1 页
    const eff = 当前生效排序();
    const sig = [currentFolder, q, eff.key, eff.dir].join('|');
    if (sig !== filePageSig) { filePageSig = sig; filePage = 1; }
    const total = rows.length;
    const pages = Math.max(1, Math.ceil(total / FILE_PAGE_SIZE));
    if (filePage > pages) filePage = pages;
    if (filePage < 1) filePage = 1;
    const pageRows = rows.slice((filePage - 1) * FILE_PAGE_SIZE, filePage * FILE_PAGE_SIZE);

    // 选中项只保留当前可见行，避免对隐藏条目误操作
    const visibleIds = Object.create(null);
    pageRows.forEach(function (f) { visibleIds[String(f['ID'] || '')] = 1; });
    selectedIds.forEach(function (id) { if (!visibleIds[id]) selectedIds.delete(id); });

    tbody.innerHTML = '';
    pageRows.forEach(function (f) {
      const id = String(f['ID'] || '');
      const isFolder = isFolderId(id);
      const tr = document.createElement('tr');
      if (isFolder) tr.className = 'row-folder';

      const tdCheck = document.createElement('td');
      tdCheck.className = 'col-check';
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.className = 'row-check';
      cb.dataset.id = id;
      cb.checked = selectedIds.has(id);
      tdCheck.appendChild(cb);
      tr.appendChild(tdCheck);

      const tdName = document.createElement('td');
      tdName.className = 'col-name';
      const wrap = document.createElement('span');
      wrap.className = 'fname';
      const ico = document.createElement('span');
      ico.className = 'ico';
      ico.textContent = isFolder ? '📁' : '📄';
      const txt = document.createElement('span');
      txt.className = 'txt';
      txt.textContent = String(f['文件名'] || '（无名称）');
      txt.title = txt.textContent;
      wrap.appendChild(ico);
      // v1.69 方形格子只给「题库」：类型未知（没打开过）也不显示，避免复习材料/板书/参考答案误挂次数
      if (!isFolder && 文件类型(id) === '题库') {
        const oc = document.createElement('button');
        oc.className = 'open-count';
        // v1.68 方形格子改显示「考试次数」（存在文件本身，这里读本机镜像）
        oc.textContent = String(考试次数(id));
        oc.title = '考试次数（正式公布答案即算一次，记录存在文件里）';
        oc.addEventListener('click', function (e) {
          e.stopPropagation();
          toast('考试次数：' + 考试次数(id) + ' 次（存在文件里）');
        });
        wrap.appendChild(oc);
      }
      wrap.appendChild(txt);
      tdName.appendChild(wrap);
      tr.appendChild(tdName);

      const cells = [
        isFolder ? '—' : String(f['内容字符数'] || '0'),
        isFolder ? '—' : String(f['起点号'] || '0'),
        isFolder ? '—' : String(f['终点号'] || '0'),
        isFolder ? '—' : String(f['最后编辑时间'] || '')
      ];
      cells.forEach(function (v) {
        const td = document.createElement('td');
        td.className = 'col-num';
        td.textContent = v;
        tr.appendChild(td);
      });

      const tdState = document.createElement('td');
      tdState.className = 'col-state';
      const tag = document.createElement('span');
      const rawState = isFolder ? '文件夹' : String(f['状态'] || '');
      tag.className = 'state-tag' + (rawState === '官方' ? ' ok' : rawState === '临时' ? ' tmp' : '');
      tag.textContent = rawState || '—';
      tdState.appendChild(tag);
      tr.appendChild(tdState);

      const tdOp = document.createElement('td');
      tdOp.className = 'col-op';
      const opWrap = document.createElement('div');
      opWrap.className = 'op-cell';
      const bOpen = document.createElement('button');
      bOpen.className = 'btn';
      bOpen.textContent = '打开';
      bOpen.dataset.act = isFolder ? 'enter-folder' : 'open-file';
      bOpen.dataset.id = id;
      opWrap.appendChild(bOpen);
      const bDown = document.createElement('button');
      bDown.className = 'btn';
      bDown.textContent = isFolder ? '打包下载' : '下载';
      bDown.title = isFolder ? '把文件夹内全部文章拼成文本包下载' : '导出正文为 .txt';
      bDown.dataset.act = 'download';
      bDown.dataset.id = id;
      opWrap.appendChild(bDown);
      const bDel = document.createElement('button');
      bDel.className = 'btn danger';
      bDel.textContent = '删除';
      bDel.dataset.act = 'delete-item';
      bDel.dataset.id = id;
      bDel.dataset.name = String(f['文件名'] || '');
      opWrap.appendChild(bDel);
      tdOp.appendChild(opWrap);
      tr.appendChild(tdOp);

      // 整行可点：手机上不必横向滑动找按钮——文件夹=进入，文章=直接打开
      tr.addEventListener('click', function (e) {
        if (e.target.closest('button,input,label')) return;
        if (isFolder) enterFolder(id); else openCloudFile(id);
      });
      tbody.appendChild(tr);
    });

    $('fileEmpty').hidden = total > 0;
    renderPager(total, pages);
    $('crumb').textContent = currentFolder ? ('根目录 / ' + folderPathText(currentFolder)) : '根目录';
    $('crumb').classList.toggle('clickable', !!currentFolder);
    const upBtn = $('btnUpFolder');
    if (upBtn) upBtn.disabled = !currentFolder;
    renderSortMarks();
    updateSelectionUI();
    // v1.70 后台补齐本文件夹文件的类型（判过的不再拉），完成后自动重渲染，题库显示 0 也有的次数格
    // v1.78 降耗：只在「文件管理」页可见时才补——次数格只在那页显示，编辑页首屏不必为它整份拉正文
    if (page === 'files') 补全文件夹类型(pageRows);
  }

  // v1.77 分页：只列首、尾、当前及左右各 2 页，其余用省略号
  function pageItems(total, current) {
    if (total <= 7) {
      const all = [];
      for (let i = 1; i <= total; i++) all.push(i);
      return all;
    }
    const show = { 1: 1, [total]: 1 };
    for (let d = -2; d <= 2; d++) {
      const p = current + d;
      if (p >= 1 && p <= total) show[p] = 1;
    }
    const ps = Object.keys(show).map(Number).sort(function (a, b) { return a - b; });
    const out = [];
    let prev = 0;
    ps.forEach(function (p) {
      if (prev && p - prev > 1) out.push(null);
      out.push(p);
      prev = p;
    });
    return out;
  }

  function renderPager(total, pages) {
    const el = $('filePager');
    if (!el) return;
    if (total <= FILE_PAGE_SIZE) {
      el.hidden = true;
      el.innerHTML = '';
      return;
    }
    el.hidden = false;
    el.innerHTML = '';
    const info = document.createElement('span');
    info.className = 'pager-info';
    info.textContent = '共 ' + total + ' 项 · 第 ' + filePage + '/' + pages + ' 页';
    el.appendChild(info);
    const spacer = document.createElement('span');
    spacer.className = 'pager-spacer';
    el.appendChild(spacer);

    function addBtn(text, target, disabled, current) {
      const b = document.createElement('button');
      b.className = 'btn tiny pager-btn' + (current ? ' primary' : '');
      b.textContent = text;
      b.disabled = !!disabled;
      if (!disabled && !current) {
        b.addEventListener('click', function () {
          filePage = target;
          renderFiles();
          const wrap = document.querySelector('.table-wrap');
          if (wrap) wrap.scrollTop = 0;
        });
      }
      el.appendChild(b);
    }
    addBtn('上一页', filePage - 1, filePage <= 1, false);
    pageItems(pages, filePage).forEach(function (p) {
      if (p === null) {
        const dot = document.createElement('span');
        dot.className = 'pager-ellipsis';
        dot.textContent = '…';
        el.appendChild(dot);
      } else {
        addBtn(String(p), p, false, p === filePage);
      }
    });
    addBtn('下一页', filePage + 1, filePage >= pages, false);
  }

  function 记住当前文件夹() {
    settings.lastFolder = currentFolder || '';
    saveSettings();
  }
  function 该文件夹还在(fid) {
    if (!fid || !isFolderId(fid)) return false;
    return cloudIndex.some(function (x) { return String(x['ID']) === String(fid); });
  }
  function 恢复上次文件夹() {
    const fid = String(settings.lastFolder || '');
    if (!fid) { currentFolder = ''; return; }
    if (该文件夹还在(fid)) { currentFolder = fid; return; }
    if (!cloudIndex.length) { currentFolder = fid; return; }   // 索引未加载完，先不判定
    currentFolder = '';            // 上次的文件夹已被删除 → 回根目录
    settings.lastFolder = '';
    saveSettings();
  }
  function folderPathText(fid) {
    const parts = [];
    let cur = String(fid || '');
    for (let i = 0; i < 60 && cur; i++) {
      const f = cloudIndex.find(function (x) { return String(x['ID']) === cur; });
      if (!f) { parts.unshift(cur); break; }
      parts.unshift(String(f['文件名'] || cur));
      cur = String(f['文件夹路径'] || '');
    }
    return parts.join(' / ');
  }
  function enterFolder(id) {
    currentFolder = id;
    selectedIds.clear();
    记住当前文件夹();
    renderFiles();
  }
  function goRoot() {
    currentFolder = '';
    selectedIds.clear();
    记住当前文件夹();
    renderFiles();
  }
  function goUpFolder() {
    if (!currentFolder) return;
    const f = cloudIndex.find(function (x) { return String(x['ID']) === String(currentFolder); });
    currentFolder = f ? String(f['文件夹路径'] || '') : '';
    selectedIds.clear();
    记住当前文件夹();
    renderFiles();
  }

  async function openCloudFile(id) {
    if (doc.dirty && !(await modalConfirm('放弃未保存的修改？', '当前文档有未同步的修改，打开其他文件会丢失。', '继续打开'))) return;
    try {
      const info = await fetchContentById(id);
      setDoc(info.name, info.content, {
        id: id, s: info.s, e: info.e, folder: info.folder,
        createTime: info.createTime, editTime: info.editTime
      });
      showPage('edit');
      if (settings.autoScroll) startAutoScroll(); else stopAutoScroll();
      // v1.68 原来按设备累加「本机打开次数」，现改为考试次数存文件本身（见 记一次考试），这里不再累加
      toast('已打开：' + info.name);
      同步查看时间();
    } catch (err) {
      toast('打开失败：' + err.message);
    }
  }

  async function deleteItemRows(item, skipConfirm) {
    const id = String(item['ID'] || '');
    const name = String(item['文件名'] || '');
    const folder = isFolderId(id);
    const descendants = folder ? collectDescendants(id) : [];
    const fileCount = descendants.filter(function (x) { return !isFolderId(x['ID']); }).length;
    const subFolderCount = descendants.filter(function (x) { return isFolderId(x['ID']); }).length;

    if (!skipConfirm) {
      if (folder) {
        let msg = '确定删除文件夹「' + name + '」？将连同 ' + fileCount + ' 个文件';
        if (subFolderCount) msg += '、' + subFolderCount + ' 个子文件夹';
        msg += '一起删除。';
        if (!(await modalConfirm('删除文件夹（含内容）', msg, '删除', true))) return false;
        if (!(await modalConfirm('再次确认', '真的要删除「' + name + '」及其全部内容吗？此操作不可恢复。', '仍然删除', true))) return false;
      } else {
        if (!(await modalConfirm('删除云端文件', '确定删除「' + name + '」？此操作不可恢复。', '删除', true))) return false;
        if (!(await modalConfirm('再次确认', '真的要删除「' + name + '」吗？删除后无法从回收站恢复。', '仍然删除', true))) return false;
      }
    }

    // 先删最深子孙，最后删文件夹自身
    const ids = [];
    for (let i = descendants.length - 1; i >= 0; i--) ids.push(String(descendants[i]['ID']));
    ids.push(id);
    for (let k = 0; k < ids.length; k++) {
      await cloudCall('删除行', { 'ID': ids[k], '锁登记处': deviceId() }, true);
      if (doc.id === ids[k]) {
        setDoc('', '', null);
        doc.dirty = false;
        writeDocCache();
      }
    }
    return true;
  }

  async function deleteCloudItem(id) {
    const item = cloudIndex.find(function (x) { return String(x['ID']) === String(id); });
    if (!item) { toast('该条目已不存在，请刷新'); return; }
    try {
      const ok = await deleteItemRows(item);
      if (!ok) return;
      await refreshIndex(true);
      toast('已删除：' + String(item['文件名'] || ''));
    } catch (err) {
      toast('删除失败：' + err.message);
    } finally {
      await unlockCloud();
    }
  }

  async function batchDeleteSelected() {
    const items = selectedRows();
    if (!items.length) { toast('请先勾选要删除的条目'); return; }
    let files = 0;
    let folders = 0;
    items.forEach(function (it) {
      if (isFolderId(it['ID'])) {
        folders++;
        files += collectDescendants(it['ID']).filter(function (x) { return !isFolderId(x['ID']); }).length;
      } else {
        files++;
      }
    });
    let msg = '确定删除所选 ' + items.length + ' 项？';
    if (folders) msg += '其中 ' + folders + ' 个文件夹将连同其下 ' + files + ' 个文件一起删除。';
    else msg += '共 ' + files + ' 个文件。';
    if (!(await modalConfirm('批量删除', msg, '删除', true))) return;
    if (!(await modalConfirm('再次确认', '真的要删除这 ' + items.length + ' 项吗？此操作不可恢复。', '仍然删除', true))) return;

    let ok = 0;
    let fail = 0;
    try {
      for (let i = 0; i < items.length; i++) {
        try {
          const done = await deleteItemRows(items[i], true);
          if (done) ok++; else return;
        } catch (err) {
          fail++;
        }
      }
      selectedIds.clear();
      await refreshIndex(true);
      toast('批量删除完成：成功 ' + ok + ' 项' + (fail ? '，失败 ' + fail + ' 项' : ''));
    } finally {
      await unlockCloud();
    }
  }

  function nameExists(name, folderId, excludeId, folderOnly) {
    return cloudIndex.some(function (f) {
      return String(f['ID'] || '') !== String(excludeId) &&
        isFolderId(f['ID']) === !!folderOnly &&
        String(f['文件夹路径'] || '') === String(folderId || '') &&
        String(f['文件名'] || '') === name;
    });
  }

  async function writeRowFields(id, fields) {
    const data = { 'ID': id };
    Object.keys(fields).forEach(function (k) { data[k] = fields[k]; });
    await cloudCall('批量写入', { 'ID': id, '锁登记处': deviceId(), '数据': data }, true);
  }

  async function renameFileItem(item, newName) {
    const id = String(item['ID']);
    const folder = String(item['文件夹路径'] || '');
    await writeRowFields(id, { '文件名': newName, '文件夹路径': folder, '最后上传发起时间': fmtDateTime() });
    // 大文件拆分片段同步改名
    const m = /^(\d+)-(\d+)\/(\d+)$/.exec(String(item['内容字符数'] || ''));
    if (m && Number(m[3]) > 1) {
      const total = Math.min(Number(m[3]), 20);
      for (let i = 2; i <= total; i++) {
        await writeRowFields(id + '-' + i, { '文件名': newName, '文件夹路径': folder });
      }
    }
  }

  async function renameFolderItem(item, newName) {
    const id = String(item['ID']);
    const oldName = String(item['文件名'] || '');
    await writeRowFields(id, { '文件名': newName, '文件夹路径': String(item['文件夹路径'] || ''), '起点号': '0', '终点号': '0', '最后上传发起时间': fmtDateTime() });
    // 兼容“按名称存路径”的历史数据：只处理非 ID 路径，逐条同步提交
    for (let i = 0; i < cloudIndex.length; i++) {
      const d = cloudIndex[i];
      if (String(d['ID'] || '') === id) continue;
      const p = String(d['文件夹路径'] || '');
      if (!p || p.indexOf('FOLDER_') === 0) continue;   // 现协议按文件夹 ID 存路径，无需改
      let np = null;
      if (p === oldName) np = newName;
      else if (p.indexOf(oldName + '/') === 0) np = newName + p.slice(oldName.length);
      if (np !== null) await writeRowFields(String(d['ID']), { '文件夹路径': np });
    }
  }

  async function renameSelected() {
    const items = selectedRows();
    if (items.length !== 1) { toast('请只勾选 1 个条目再重命名'); return; }
    const item = items[0];
    const isFolder = isFolderId(item['ID']);
    const oldName = String(item['文件名'] || '');
    const newName = await askText('重命名' + (isFolder ? '文件夹' : '文件'), '新名称（原名：' + oldName + '）', oldName);
    if (newName === null) return;
    const name = newName.trim();
    if (!name) { toast('名称不能为空'); return; }
    if (name === oldName) { toast('名称未变化'); return; }
    const folder = String(item['文件夹路径'] || '');
    if (nameExists(name, folder, item['ID'], isFolder)) {
      toast('同一位置已存在同名' + (isFolder ? '文件夹' : '文件'));
      return;
    }
    try {
      if (isFolder) await renameFolderItem(item, name);
      else await renameFileItem(item, name);
      if (doc.id === String(item['ID'])) {
        doc.name = name;
        updateHeader();
        writeDocCache();
      }
      await refreshIndex(true);
      toast('已重命名为：' + name);
    } catch (err) {
      toast('重命名失败：' + err.message);
    } finally {
      await unlockCloud();
    }
  }

  // 新建云端文件（导入、复制共用）：走 6.0 两阶段提交的全新文件语义
  async function createCloudFile(name, content, folderId) {
    const id = genId();
    const owner = settings.user;
    const created = fmtDateTime();
    const 拆 = 拆分元信息(content || '');
    content = 拼正文元信息(拆.payload, created, created, 当前上滑参数());
    const whole = JSON.stringify({
      'id': id, 'name': name, '内容': content, '起点号': 0, '终点号': 1,
      '拥有者': owner, '文件夹路径': folderId || '', '创建日期': created,
      '最后编辑时间': fmtDateTime(), '内容字符数': content.length
    });
    const data = buildFileData(id, name, content, 0, 1, folderId || '', owner, created);
    const parts = splitCloudJson(whole, id);
    if (parts) {
      data['文件JSON'] = parts[0].json;
      data['内容字符数'] = parts[0].charCountStr;
    }
    const sub = await cloudCall('同步提交', {
      'ID': id,
      '起点号': '0',
      '终点号': '1',
      '本地新文件标识': 'true',
      '数据': data,
      '锁登记处': deviceId()
    }, true);
    const judge = sub['判定结果'];
    if (judge === '全新接收' || judge === '收为临时') {
      const ver = Number(sub['云端版本号'] || 1) || 1;
      if (parts) await writeFragments(parts, ver, name, folderId || '', owner, created);
      if (judge === '收为临时') {
        await cloudCall('转正确认', { 'ID': id, '起点号': String(ver), '锁登记处': deviceId() }, true);
      }
      return id;
    }
    throw new Error(sub['tongzhi'] || '云端未接收新文件');
  }

  function copyNameFor(name, folderId, folderOnly) {
    const m = /(\.\w+)$/.exec(name);
    const base = m ? name.slice(0, -m[1].length) : name;
    const ext = m ? m[1] : '';
    let copyName = base + '_副本' + ext;
    let n = 1;
    while (nameExists(copyName, folderId, '', !!folderOnly)) {
      n++;
      copyName = base + '_副本' + n + ext;
    }
    return copyName;
  }

  async function copyFolderChildren(srcFolderId, dstFolderId) {
    const children = cloudIndex.filter(function (f) { return String(f['文件夹路径'] || '') === String(srcFolderId); });
    for (let i = 0; i < children.length; i++) {
      const ch = children[i];
      if (isFolderId(ch['ID'])) {
        const nid = 'FOLDER_' + genId();
        await cloudCall('批量写入', {
          'ID': nid,
          '本地新文件标识': 'true',
          '锁登记处': deviceId(),
          '数据': {
            'ID': nid,
            '文件名': String(ch['文件名'] || ''),
            '内容': '',
            '起点号': '0',
            '终点号': '0',
            '文件夹路径': dstFolderId,
            '最后上传发起时间': fmtDateTime()
          }
        }, true);
        await copyFolderChildren(ch['ID'], nid);
      } else {
        const info = await fetchContentById(ch['ID']);
        await createCloudFile(String(ch['文件名'] || '未命名.txt'), info.content, dstFolderId);
      }
    }
  }

  async function copyItemTo(item, targetFolderId) {
    if (!isFolderId(item['ID'])) {
      const info = await fetchContentById(String(item['ID']));
      const name = copyNameFor(String(item['文件名'] || info.name || '未命名.txt'), targetFolderId);
      await createCloudFile(name, info.content, targetFolderId);
      return;
    }
    const nid = 'FOLDER_' + genId();
    await cloudCall('批量写入', {
      'ID': nid,
      '本地新文件标识': 'true',
      '锁登记处': deviceId(),
      '数据': {
        'ID': nid,
        '文件名': copyNameFor(String(item['文件名'] || '新建文件夹'), targetFolderId, true),
        '内容': '',
        '起点号': '0',
        '终点号': '0',
        '文件夹路径': targetFolderId || '',
        '最后上传发起时间': fmtDateTime()
      }
    }, true);
    await copyFolderChildren(item['ID'], nid);
  }

  function folderPathLabel(fid) {
    const names = [];
    let cur = String(fid || '');
    let guard = 0;
    while (cur && guard < 50) {
      const f = cloudIndex.find(function (x) { return String(x['ID']) === cur; });
      if (!f) break;
      names.unshift(String(f['文件名'] || ''));
      cur = String(f['文件夹路径'] || '');
      guard++;
    }
    return names.join(' / ');
  }

  async function chooseTargetFolder(title) {
    const opts = [{ label: '（根目录）', value: '' }];
    cloudIndex.filter(function (f) { return isFolderId(f['ID']); })
      .sort(function (a, b) { return folderPathLabel(a['ID']).localeCompare(folderPathLabel(b['ID']), 'zh'); })
      .forEach(function (f) {
        opts.push({ label: '📁 ' + folderPathLabel(f['ID']), value: String(f['ID']) });
      });
    return chooseOne(title, '请选择目标文件夹：', opts);
  }

  function isSelfOrDescendantFolder(folderId, targetId) {
    if (!targetId) return false;
    let cur = String(targetId);
    let guard = 0;
    while (cur && guard < 50) {
      if (cur === String(folderId)) return true;
      const f = cloudIndex.find(function (x) { return String(x['ID']) === cur; });
      if (!f) return false;
      cur = String(f['文件夹路径'] || '');
      guard++;
    }
    return false;
  }

  async function moveItemTo(item, targetFolderId) {
    if (isFolderId(item['ID']) && isSelfOrDescendantFolder(item['ID'], targetFolderId)) {
      throw new Error('不能把文件夹移动到自身或其子文件夹');
    }
    await writeRowFields(String(item['ID']), { '文件夹路径': targetFolderId || '', '最后上传发起时间': fmtDateTime() });
    const m = /^(\d+)-(\d+)\/(\d+)$/.exec(String(item['内容字符数'] || ''));
    if (!isFolderId(item['ID']) && m && Number(m[3]) > 1) {
      const total = Math.min(Number(m[3]), 20);
      for (let i = 2; i <= total; i++) {
        await writeRowFields(item['ID'] + '-' + i, { '文件夹路径': targetFolderId || '' });
      }
    }
  }

  async function copySelected() {
    const items = selectedRows();
    if (!items.length) { toast('请先勾选要复制的条目'); return; }
    const target = await chooseTargetFolder('复制到');
    if (target === null) return;
    for (let i = 0; i < items.length; i++) {
      if (isFolderId(items[i]['ID']) && isSelfOrDescendantFolder(items[i]['ID'], target)) {
        toast('不能把文件夹复制到自身或其子文件夹');
        return;
      }
    }
    let ok = 0;
    let fail = 0;
    try {
      for (let i = 0; i < items.length; i++) {
        try { await copyItemTo(items[i], target); ok++; } catch (err) { fail++; }
      }
      await refreshIndex(true);
      toast('复制完成：成功 ' + ok + ' 项' + (fail ? '，失败 ' + fail + ' 项' : ''));
    } finally {
      await unlockCloud();
    }
  }

  async function moveSelected() {
    const items = selectedRows();
    if (!items.length) { toast('请先勾选要移动的条目'); return; }
    const target = await chooseTargetFolder('移动到');
    if (target === null) return;
    let ok = 0;
    let fail = 0;
    try {
      for (let i = 0; i < items.length; i++) {
        try { await moveItemTo(items[i], target); ok++; } catch (err) { fail++; }
      }
      selectedIds.clear();
      await refreshIndex(true);
      toast('移动完成：成功 ' + ok + ' 项' + (fail ? '，失败 ' + fail + ' 项' : ''));
    } finally {
      await unlockCloud();
    }
  }

  function triggerDownload(filename, text) {
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
  }

  async function downloadFileById(id) {
    try {
      const info = await fetchContentById(id);
      let name = info.name || '未命名.txt';
      if (!/\.\w+$/.test(name)) name += '.txt';
      triggerDownload(name, info.content);
      toast('已下载：' + name);
    } catch (err) {
      toast('下载失败：' + err.message);
    }
  }

  async function downloadFolderById(id) {
    const item = cloudIndex.find(function (x) { return String(x['ID']) === String(id); });
    if (!item) { toast('该文件夹已不存在，请刷新'); return; }
    const files = collectDescendants(id).filter(function (x) { return !isFolderId(x['ID']); });
    if (!files.length) { toast('文件夹内没有可下载的文件'); return; }
    try {
      let out = '';
      for (let i = 0; i < files.length; i++) {
        const info = await fetchContentById(String(files[i]['ID']));
        out += '===== ' + String(files[i]['文件名'] || '') + ' =====\r\n' + info.content + '\r\n\r\n';
      }
      const name = String(item['文件名'] || '文件夹') + '_打包.txt';
      triggerDownload(name, out);
      toast('已打包下载 ' + files.length + ' 个文件');
    } catch (err) {
      toast('打包下载失败：' + err.message);
    }
  }

  async function importLocalFile(file) {
    if (!file) return;
    if (!/\.txt$/i.test(file.name)) { toast('请选择 .txt 文本文件'); return; }
    const targetFolder = currentFolder;
    try {
      const content = await file.text();
      await createCloudFile(file.name, content, targetFolder);
      await refreshIndex(true);
      toast('已导入：' + file.name);
    } catch (err) {
      toast('导入失败：' + err.message);
    } finally {
      await unlockCloud();
    }
  }

  async function createFolder() {
    const name = await askText('新建文件夹', '请输入文件夹名称', '');
    if (name === null) return;
    const folderName = name.trim();
    if (!folderName) { toast('文件夹名称不能为空'); return; }
    const parent = currentFolder;
    if (nameExists(folderName, parent, '', true)) { toast('同名文件夹已存在'); return; }
    try {
      const folderId = 'FOLDER_' + genId();
      await cloudCall('批量写入', {
        'ID': folderId,
        '本地新文件标识': 'true',
        '锁登记处': deviceId(),
        '数据': {
          'ID': folderId,
          '文件名': folderName,
          '内容': '',
          '起点号': '0',
          '终点号': '0',
          '文件夹路径': parent,
          '最后上传发起时间': fmtDateTime()
        }
      });
      await refreshIndex(true);
      toast('已新建文件夹：' + folderName);
    } catch (err) {
      toast('新建文件夹失败：' + err.message);
    } finally {
      await unlockCloud();
    }
  }

  // ===================== 文件动作 =====================
  function newDocument() {
    if (doc.dirty && !window.confirm('当前文档有未同步的修改，仍要新建吗？')) return;
    setDoc('', '', null);
    doc.dirty = false;
    doc.folder = currentFolder;
    writeDocCache();
    showPage('edit');
    updateHeader();
    toast('已新建空白文档');
  }

  async function exitDocument() {
    if (doc.dirty && !(await modalConfirm('退出 / 清空', '当前文档有未同步的修改，退出会清空正文。', '仍然退出', true))) return;
    setDoc('', '', null);
    doc.dirty = false;
    writeDocCache();
    showPage('edit');
    updateHeader();
    toast('文档已清空');
  }

  function showFiles() {
    showPage('files');
    renderFiles();
    refreshIndex(true);
  }

  function showSettings() {
    settingsReturnPage = page;
    settingsReturnPage = page === 'settings' ? 'edit' : page;
    fillSettingsForm();
    showPage('settings');
  }

  // 打开设置页并定位到「自动上滑」分区
  function openAutoScrollSettings() {
    showSettings();
    const card = $('cardAutoScroll');
    if (card) setTimeout(function () { card.scrollIntoView({ block: 'start' }); }, 50);
  }

  // 上滑设置面板（顶栏长按 / ⚙ 打开）：与设置页共用同一套实时读数
  function openAutoScrollPanel() {
    const m = modalBase('自动上滑 · 实时测算');
    const box = document.createElement('div');
    box.className = 'scroll-readout';
    box.id = 'scrollReadoutPanel';
    m.body.appendChild(box);
    const info = document.createElement('div');
    info.className = 'hint';
    const modeText = settings.scrollMode === 'char'
      ? '按字数：每 ' + settings.secPerChar + ' 秒 1 字'
      : '像素：' + settings.autoScrollSpeed + ' px/分钟';
    info.textContent = '当前模式：' + modeText + '；上滑开关：' + (settings.autoScroll ? '开' : '关');
    m.body.appendChild(info);
    refreshScrollReadout();

    const open = document.createElement('button');
    open.className = 'btn';
    open.textContent = '打开完整设置';
    open.addEventListener('click', function () {
      m.layer.hidden = true;
      m.layer.innerHTML = '';
      openAutoScrollSettings();
    });
    const close = document.createElement('button');
    close.className = 'btn primary';
    close.textContent = '关闭';
    close.addEventListener('click', function () {
      m.layer.hidden = true;
      m.layer.innerHTML = '';
    });
    m.foot.appendChild(open);
    m.foot.appendChild(close);
  }

  function fillSettingsForm() {
    $('setFamily').value = settings.fontFamily;
    $('setSize').value = settings.fontSize;
    $('setSpacing').value = settings.lineSpacing;
    $('setWrap').checked = !!settings.wordWrap;
    $('setAutoScroll').checked = !!settings.autoScroll;
    $('setSpeed').value = settings.autoScrollSpeed;
    $('setSecPerChar').value = settings.secPerChar;
    setFormRadio('scrollMode', settings.scrollMode === 'char' ? 'char' : 'px');
    setFormRadio('measureMode', settings.measureMode === 'cjk' ? 'cjk' : 'mixed');
    applyScrollModeUI();
    $('setSheet').value = settings.sheet;
    $('setUser').value = settings.user;
    $('setPass').value = settings.password;
    $('verStatic').textContent = APP_VERSION;
    $('settingsVer').textContent = APP_VERSION;
  }

  function saveSettingsForm() {
    const 旧上滑 = JSON.stringify([settings.autoScroll, settings.autoScrollSpeed, settings.scrollMode, settings.secPerChar, settings.measureMode]);
    const size = clamp(parseInt($('setSize').value, 10) || 11, 6, 128);
    const spacing = clamp(parseInt($('setSpacing').value, 10) || 0, 0, 12);
    const speed = clamp(parseInt($('setSpeed').value, 10) || 60, 1, 600);
    let sec = parseFloat($('setSecPerChar').value);
    if (!isFinite(sec)) sec = settings.secPerChar;
    const secPerChar = clamp(sec, 0.1, 60);
    const scrollMode = formRadioValue('scrollMode') === 'char' ? 'char' : 'px';
    const measureMode = formRadioValue('measureMode') === 'cjk' ? 'cjk' : 'mixed';
    const family = ($('setFamily').value || '').trim() || DEFAULT_SETTINGS.fontFamily;
    const sheet = ($('setSheet').value || '').trim() || DEFAULT_SETTINGS.sheet;
    const user = ($('setUser').value || '').trim() || DEFAULT_SETTINGS.user;
    const pass = ($('setPass').value || '').trim() || DEFAULT_SETTINGS.password;

    settings.fontFamily = family;
    settings.fontSize = size;
    // v1.63 设置里改字体/字号，同样记进本文件阅读参数
    if (!阅读参数 || typeof 阅读参数 !== 'object') 阅读参数 = {};
    阅读参数['字体'] = family;
    阅读参数['字号'] = size;
    settings.lineSpacing = spacing;
    settings.wordWrap = !!$('setWrap').checked;
    settings.autoScroll = !!$('setAutoScroll').checked;
    settings.autoScrollSpeed = speed;
    settings.scrollMode = scrollMode;
    settings.secPerChar = secPerChar;
    settings.measureMode = measureMode;
    settings.sheet = sheet;
    settings.user = user;
    settings.password = pass;
    const 新上滑 = JSON.stringify([settings.autoScroll, settings.autoScrollSpeed, settings.scrollMode, settings.secPerChar, settings.measureMode]);
    if (新上滑 !== 旧上滑) 标记上滑用户修改();
    saveSettings();
    applyFont();
    applyWrap();
    applyPlainView();
    applyAutoScrollBtn();
    if (settings.autoScroll) startAutoScroll(); else stopAutoScroll();
    showPage(settingsReturnPage === 'settings' ? 'edit' : settingsReturnPage);
    toast('设置已保存');
  }

  async function clearLocalCache() {
    if (!(await modalConfirm('清空本地缓存', '将删除本地缓存的正文、文件名、云端编号等（保留账号密码与显示偏好）。', '清空'))) return;
    clearCacheExceptWhitelist();
    cacheSet('ver', APP_VERSION);
    setDoc('', '', null);
    doc.dirty = false;
    writeDocCache();
    updateHeader();
    toast('本地缓存已清空');
  }

  function showAbout() {
    const m = modalBase('关于 Fox记事本');
    const lines = [
      'Fox记事本 网页版 ' + APP_VERSION,
      '与 Python 版共用 6.0 云端库（金山文档表格「Fox记事本」）。',
      '云同步：起点号 / 终点号 双号 + 两阶段提交。',
      '账号：' + settings.user + '　表格：' + settings.sheet,
      '',
      '本页面为纯静态文件，可直接部署到 GitHub Pages。'
    ];
    lines.forEach(function (t) {
      const div = document.createElement('div');
      div.textContent = t;
      m.body.appendChild(div);
    });
    const close = document.createElement('button');
    close.className = 'btn primary';
    close.textContent = '关闭';
    close.addEventListener('click', function () {
      m.layer.hidden = true;
      m.layer.innerHTML = '';
    });
    m.foot.appendChild(close);
  }

  // ===== v1.37 文件属性（含末尾小尾巴 JSON） =====
  function 取原始小尾巴(content) {
    const re = /@@FOX-META@@([\s\S]*?)@@\/FOX-META@@/g;
    let last = '';
    let mm;
    while ((mm = re.exec(String(content || '')))) last = mm[1];
    return last;
  }

  function showProps() {
    if (!doc || (!doc.id && !doc.name && !getPlainText())) { toast('请先打开一个文件'); return; }
    const m = modalBase('文件属性');
    const payload = serializeEditor();
    const raw = (doc.rawContent !== undefined && doc.rawContent !== null && doc.rawContent !== '')
      ? doc.rawContent
      : 拼正文元信息(payload, doc.viewTime, doc.editTime, 当前上滑参数());
    const 拆 = 拆分元信息(raw);
    const meta = 拆.meta || null;
    const row = cloudIndex.find(function (x) { return String(x['ID']) === String(doc.id || ''); });
    const 参数 = (meta && meta['自动上滑参数'] && typeof meta['自动上滑参数'] === 'object')
      ? meta['自动上滑参数'] : 当前上滑参数();
    const 查看时间 = (meta && meta['最后一次查看时间']) || doc.viewTime || '-';
    const 编辑时间 = (meta && meta['最后一次编辑时间']) || doc.editTime || '-';
    const 文件夹 = doc.folder ? folderPathText(doc.folder) : '根目录';
    const qb = (meta && meta['题库信息'] && typeof meta['题库信息'] === 'object')
      ? meta['题库信息'] : (题库信息 || {});
    const rp = (meta && meta['阅读参数'] && typeof meta['阅读参数'] === 'object')
      ? meta['阅读参数'] : (阅读参数 || {});
    const 类型 = 判定类型(qb);
    const 是题库 = (类型 === '题库');
    const 题库行 = [];
    const 加档 = function (n2, v2) { const v = String(v2 == null ? '' : v2).trim(); if (v) 题库行.push([n2, v]); };
    if (是题库) {
      加档('卷名', qb['卷名']); 加档('年级', qb['年级']); 加档('科目', qb['科目']);
      加档('范围', qb['范围']); 加档('题型', qb['题型']); 加档('题数', qb['题数']);
      加档('作者', qb['作者']); 加档('创建时间', qb['创建时间']);
      加档('上次打开', qb['上次打开']); 加档('上次考试', qb['上次考试']);
      加档('制作人签名', qb['制作人签名']);
    }
    加档('文件类型', 类型 + (是题库 ? '' : '（非题库，不计考试次数）'));
    加档('本文件字体', rp['字体']); 加档('本文件字号', rp['字号']);
    const 行 = 题库行.concat([
      ['文件名', doc.name || '未命名'],
      ['ID', doc.id || '（未保存到云端）'],
      ['所属文件夹路径', 文件夹],
      ['起点号 / 终点号', (doc.s === null || doc.s === undefined ? '-' : doc.s) + ' / ' + (doc.e === null || doc.e === undefined ? '-' : doc.e)],
      ['内容字符数', String(cpLen(payload))],
      ['创建日期', doc.createTime || (row && row['创建日期']) || '-'],
      ['云端最后编辑时间', (row && row['最后编辑时间']) || doc.editTime || '-']
    ].concat(是题库 ? [
      ['考试次数', String(Number((题库信息 || {})['考试次数']) || 0) + ' 次（存在文件里）']
    ] : []).concat([
      ['最后一次查看时间', 查看时间],
      ['最后一次编辑时间', 编辑时间],
      ['自动上滑参数 · 开关', 参数['开关'] ? '开' : '关'],
      ['自动上滑参数 · 像素速度', String(参数['像素速度']) + ' px/分钟'],
      ['自动上滑参数 · 速度模式', 参数['速度模式'] === 'char' ? '每 N 秒 1 字（char）' : '像素（px）'],
      ['自动上滑参数 · 每字秒', String(参数['每字秒']) + ' 秒/字'],
      ['自动上滑参数 · 测算口径', 参数['测算口径'] === 'cjk' ? '中文（cjk）' : '中英平均（mixed）']
    ]));
    行.forEach(function (kv) {
      const d = document.createElement('div');
      d.textContent = kv[0] + '：' + kv[1];
      m.body.appendChild(d);
    });
    const h = document.createElement('div');
    h.style.marginTop = '10px';
    h.textContent = '小尾巴原始 JSON：';
    m.body.appendChild(h);
    const pre = document.createElement('pre');
    pre.className = 'meta-json';
    pre.textContent = 取原始小尾巴(raw) || JSON.stringify({
      '版本': 1,
      '最后一次查看时间': 查看时间,
      '最后一次编辑时间': 编辑时间,
      '自动上滑参数': 参数
    });
    m.body.appendChild(pre);
    const close = document.createElement('button');
    close.className = 'btn primary';
    close.textContent = '关闭';
    close.addEventListener('click', function () {
      m.layer.hidden = true;
      m.layer.innerHTML = '';
    });
    m.foot.appendChild(close);
  }

  // ===================== 菜单动作表 =====================
  const ACTIONS = {
    'new': newDocument,
    'openList': showFiles,
    'save': function () { saveToCloud(false); },
    'saveAs': function () { saveToCloud(true); },
    'exit': exitDocument,
    'undo': function () { execCommand('undo'); },
    'redo': function () { execCommand('redo'); },
    'cut': cutSelection,
    'copy': copySelection,
    'paste': pasteClipboard,
    'del': deleteSelection,
    'find': function () { openFind(false); },
    'findNext': function () { findNext(1); },
    'replace': function () { openFind(true); },
    'goto': gotoLine,
    'selectAll': selectAllText,
    'time': insertTime,
    'toggleWrap': function () {
      settings.wordWrap = !settings.wordWrap;
      applyWrap();
      saveSettings();
    },
    'openSettings': showSettings,
    'zoomIn': function () { setFontSize(settings.fontSize + 1); },
    'zoomOut': function () { setFontSize(settings.fontSize - 1); },
    'zoomReset': function () { setFontSize(11); },
    'toggleAutoScroll': toggleAutoScroll,
    'pull': pullCurrent,
    'about': showAbout
  };

  // ===================== 事件绑定 =====================
  function bindEvents() {
    // 顶栏菜单按钮
    document.querySelectorAll('.mbtn[data-menu]').forEach(function (b) {
      b.addEventListener('click', function (e) {
        e.stopPropagation();
        if (!$('menuLayer').hidden && b.classList.contains('active')) { closeMenu(); return; }
        openMenu(b.dataset.menu, b);
      });
    });
    $('btnAllMenu').addEventListener('click', function (e) {
      e.stopPropagation();
      if (!$('menuLayer').hidden) { closeMenu(); return; }
      openMenu('all', $('btnAllMenu'));
    });
    $('menuLayer').addEventListener('click', function (e) {
      if (e.target === $('menuLayer')) { closeMenu(); return; }
      const item = e.target.closest('[data-act]');
      if (item && ACTIONS[item.dataset.act]) {
        closeMenu();
        ACTIONS[item.dataset.act]();
      }
    });

    // 第一行
    $('btnProps').addEventListener('click', showProps);
    $('btnSync').addEventListener('click', function () { saveToCloud(false); });
    $('btnPull').addEventListener('click', pullCurrent);

    // 第二行
    $('btnZoomIn').addEventListener('click', function () { setFontSize(settings.fontSize + 1); });
    $('btnZoomOut').addEventListener('click', function () { setFontSize(settings.fontSize - 1); });
    $('fontSizeBox').addEventListener('change', function () {
      setFontSize(parseInt(this.value, 10) || 11);
    });
    $('btnWrap').addEventListener('click', function () {
      settings.wordWrap = !settings.wordWrap;
      applyWrap();
      saveSettings();
    });
    // v1.48 纯文本视图：点亮后整篇按系统 txt 那样显示（纯显示，不动数据）
    const btnPlain = $('btnPlain');
    if (btnPlain) {
      btnPlain.addEventListener('click', function () {
        settings.plainView = !settings.plainView;
        applyPlainView();
        saveSettings();
      });
    }
    // 上滑按钮：单击开关；长按或旁边 ⚙ 打开上滑设置面板
    let autoHoldTimer = null;
    let autoHoldFired = false;
    const clearAutoHold = function () {
      if (autoHoldTimer) { clearTimeout(autoHoldTimer); autoHoldTimer = null; }
    };
    $('btnAutoScroll').addEventListener('pointerdown', function () {
      autoHoldFired = false;
      clearAutoHold();
      autoHoldTimer = setTimeout(function () {
        autoHoldFired = true;
        openAutoScrollPanel();
      }, 550);
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) {
      $('btnAutoScroll').addEventListener(ev, clearAutoHold);
    });
    $('btnAutoScroll').addEventListener('click', function (e) {
      clearAutoHold();
      if (autoHoldFired) { autoHoldFired = false; e.preventDefault(); return; }
      toggleAutoScroll();
    });
    $('btnScrollCfg').addEventListener('click', openAutoScrollPanel);
    $('btnFiles').addEventListener('click', showFiles);
    $('btnSettings').addEventListener('click', showSettings);

    // 编辑
    editor.addEventListener('input', markDirty);
    // rAF 按时间差累加位移，手动滚动不影响计时
    editor.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && (e.key === '=' || e.key === '+')) {
        e.preventDefault(); setFontSize(settings.fontSize + 1);
      } else if ((e.ctrlKey || e.metaKey) && e.key === '-') {
        e.preventDefault(); setFontSize(settings.fontSize - 1);
      } else if ((e.ctrlKey || e.metaKey) && e.key === '0') {
        e.preventDefault(); setFontSize(11);
      }
    });
    editor.addEventListener('wheel', function (e) {
      if (e.ctrlKey) {
        e.preventDefault();
        setFontSize(settings.fontSize + (e.deltaY < 0 ? 1 : -1));
      }
    }, { passive: false });

    // 文字颜色：顶栏按钮 / 右键菜单 / 弹层
    $('btnTextColor').addEventListener('mousedown', function (e) { e.preventDefault(); });
    $('btnTextColor').addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      toggleColorPop(this);
    });
    editor.addEventListener('contextmenu', function (e) {
      e.preventDefault();
      openCtxMenu(e.clientX, e.clientY);
    });
    editor.addEventListener('paste', function (e) {
      // 只接收纯文本，避免把外部 HTML/样式带进来破坏颜色模型
      e.preventDefault();
      const cd = e.clipboardData || window.clipboardData;
      let text = '';
      try { text = cd ? (cd.getData('text/plain') || '') : ''; } catch (err) { text = ''; }
      insertAtCursor(text);
    });
    document.addEventListener('click', function (e) {
      const inBtn = e.target && e.target.closest && e.target.closest('#btnTextColor');
      if (colorPop && !inBtn && !colorPop.contains(e.target)) closeColorPop();
      if (ctxMenu && !ctxMenu.contains(e.target)) closeCtxMenu();
    });
    window.addEventListener('resize', function () {
      closeColorPop();
      closeCtxMenu();
      refreshScrollReadout();
    });

    // 编辑器自身尺寸（含滚动条出现/消失、窗口变窄）变化立即重算
    if (window.ResizeObserver) {
      new ResizeObserver(function () { refreshScrollReadout(); }).observe(editor);
    }

    // 上滑设置：切换模式 / 改每字秒数时刷新读数
    document.querySelectorAll('input[name="scrollMode"]').forEach(function (el) {
      el.addEventListener('change', applyScrollModeUI);
    });
    document.querySelectorAll('input[name="measureMode"]').forEach(function (el) {
      el.addEventListener('change', refreshScrollReadout);
    });
    $('setSecPerChar').addEventListener('input', refreshScrollReadout);

    // 查找条
    $('btnFindPrev').addEventListener('click', function () { findNext(-1); });
    $('btnFindNext').addEventListener('click', function () { findNext(1); });
    $('btnReplace').addEventListener('click', replaceOne);
    $('btnReplaceAll').addEventListener('click', replaceAll);
    $('btnFindClose').addEventListener('click', closeFind);
    $('findInput').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); findNext(e.shiftKey ? -1 : 1); }
    });
    $('replaceInput').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); replaceOne(); }
    });

    // 文件列表
    $('btnBackEdit').addEventListener('click', function () { showPage('edit'); });
    $('btnUpFolder').addEventListener('click', goUpFolder);
    // v1.78 降耗：手动「刷新」＝强制，先把次数缓存作废再拉，保证能看到别处刚改的次数
    $('btnRefresh').addEventListener('click', function () { 清次数缓存(); refreshIndex(false); });
    $('btnNewFile').addEventListener('click', newDocument);
    $('btnNewFolder').addEventListener('click', createFolder);
    $('btnImport').addEventListener('click', function () { $('importFile').click(); });
    $('importFile').addEventListener('change', function () {
      const f = this.files && this.files[0];
      this.value = '';
      importLocalFile(f);
    });
    $('fileSearch').addEventListener('input', renderFiles);
    editor.addEventListener('scroll', function () { 排位置保存(); 检查答案浮条(); });
    $('crumb').addEventListener('click', function () { if (currentFolder) goRoot(); });

    // 多选：行复选框 / 全选 / 批量工具条
    $('fileTbody').addEventListener('change', function (e) {
      const cb = e.target.closest('input.row-check');
      if (!cb) return;
      if (cb.checked) selectedIds.add(cb.dataset.id);
      else selectedIds.delete(cb.dataset.id);
      updateSelectionUI();
    });
    $('checkAll').addEventListener('change', function () {
      const on = this.checked;
      $('fileTbody').querySelectorAll('input.row-check').forEach(function (cb) {
        cb.checked = on;
        if (on) selectedIds.add(cb.dataset.id);
        else selectedIds.delete(cb.dataset.id);
      });
      updateSelectionUI();
    });
    $('btnBatchDelete').addEventListener('click', batchDeleteSelected);
    $('btnRename').addEventListener('click', renameSelected);
    $('btnCopy').addEventListener('click', copySelected);
    $('btnMove').addEventListener('click', moveSelected);
    $('btnClearSel').addEventListener('click', function () {
      selectedIds.clear();
      renderFiles();
    });

    // v1.76 排序保存：根目录改＝全局默认；进入某文件夹再改＝该夹单独指定（下级继续继承它）
    function 设置当前排序(key, dir) {
      if (currentFolder) {
        const map = settings.fileSortByFolder || {};
        map[String(currentFolder)] = { key: key, dir: dir };
        settings.fileSortByFolder = map;
      } else {
        settings.fileSortKey = key;
        settings.fileSortDir = dir;
      }
      saveSettings();
    }

    // 表头点击排序（同列再点切换升降序）
    document.querySelectorAll('#fileTable th.sortable').forEach(function (th) {
      th.addEventListener('click', function () {
        const key = th.dataset.sort;
        const eff = 当前生效排序();
        const dr = eff.key === key
          ? (eff.dir === 'asc' ? 'desc' : 'asc')
          : (key === 'edit' ? 'desc' : 'asc');
        设置当前排序(key, dr);
        renderFiles();
      });
    });

    // 排序下拉（v1.74）：时间/名称两档，改完立即保存到本机设置
    const sortSel = $('fileSortSel');
    if (sortSel) {
      sortSel.addEventListener('change', function () {
        const v = String(sortSel.value || 'edit:desc').split(':');
        const key = ['name', 'chars', 'start', 'end', 'edit'].indexOf(v[0]) === -1 ? 'edit' : v[0];
        设置当前排序(key, v[1] === 'asc' ? 'asc' : 'desc');
        renderFiles();
      });
    }

    $('fileTbody').addEventListener('click', function (e) {
      const btn = e.target.closest('[data-act]');
      if (!btn) return;
      const id = btn.dataset.id;
      if (btn.dataset.act === 'open-file') openCloudFile(id);
      else if (btn.dataset.act === 'enter-folder') enterFolder(id);
      else if (btn.dataset.act === 'delete-item') deleteCloudItem(id);
      else if (btn.dataset.act === 'download') {
        if (isFolderId(id)) downloadFolderById(id); else downloadFileById(id);
      }
    });

    // 设置页
    $('btnSettingsSave').addEventListener('click', saveSettingsForm);
    $('btnSettingsExit').addEventListener('click', function () {
      showPage(settingsReturnPage === 'settings' ? 'edit' : settingsReturnPage);
    });
    $('btnClearCache').addEventListener('click', clearLocalCache);

    // 全局快捷键
    document.addEventListener('keydown', function (e) {
      const key = e.key;
      const ctrl = e.ctrlKey || e.metaKey;
      if (ctrl && (key === 's' || key === 'S')) {
        e.preventDefault();
        if (e.shiftKey) saveToCloud(true); else saveToCloud(false);
      } else if (ctrl && (key === 'n' || key === 'N')) {
        e.preventDefault(); newDocument();
      } else if (ctrl && (key === 'o' || key === 'O')) {
        e.preventDefault(); showFiles();
      } else if (ctrl && (key === 'f' || key === 'F')) {
        e.preventDefault(); openFind(false);
      } else if (ctrl && (key === 'h' || key === 'H')) {
        e.preventDefault(); openFind(true);
      } else if (ctrl && (key === 'g' || key === 'G')) {
        e.preventDefault(); gotoLine();
      } else if (key === 'F3') {
        e.preventDefault(); findNext(1);
      } else if (key === 'F5') {
        e.preventDefault(); if (page === 'edit') insertTime();
      } else if (key === 'Escape') {
        if (!$('menuLayer').hidden) closeMenu();
        if (colorPop) closeColorPop();
        if (ctxMenu) closeCtxMenu();
        if (!$('findBar').hidden) closeFind();
      }
    });

    window.addEventListener('beforeunload', function (e) {
      writeDocCache();
      if (doc.dirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    });
  }

  // ===================== 启动 =====================
  function boot() {
    // 版本号显示（页面里唯一出处是常量，顶栏/设置页同值）
    $('verPill').textContent = APP_VERSION;
    $('verStatic').textContent = APP_VERSION;
    $('settingsVer').textContent = APP_VERSION;

    restoreDocCache();
    applyFont();
    applyWrap();
    applyPlainView();
    applyAutoScrollBtn();
    updateHeader();
    setPhase('idle', '正在连接云端…');
    bindEvents();
    renderFiles();

    // 开机自动连云端：直接读表格索引，成功即显示“已连接”，无需任何手动点击
    (async function 自动连接云端() {
      try {
        const r = await cloudCall('读取索引', {}, true);
        cloudIndex = Array.isArray(r['数据']) ? r['数据'].slice() : [];
        renderFiles();
        setPhase('ok', '已连接云端（' + cloudIndex.length + ' 项）');
      } catch (err) {
        setPhase('fail', '云端连接失败：' + (err && err.message ? err.message : err));
      }
    })();

    if (getPlainText()) {
      toast('已恢复上次编辑的文档：' + (doc.name || '未命名'), 3200);
    }
    setTimeout(function () { editor.focus(); }, 100);
    // 排版/字号应用后再校正一次阅读位置（避免重排把 scrollTop 打回 0）
    try { setTimeout(回原位, 300); } catch (e) {}
  }

  boot();
})();
