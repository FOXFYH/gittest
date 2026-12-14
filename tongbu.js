"ui";
/* =====================================================================
 * 同步内核手机版 —— 单上传权模型 手机端（AutoX.js）
 * 模型：永远只有一台机器持上传权；上传机只上传、永不下载；下载机只按云端
 * 账本镜像到本地，镜到彻底无差异后才能申请上传权。云端唯一真账前缀 FOX云相册/。
 *
 * 账本一行 = {文件名(相对路径含后缀), 字节数, SHA256, 修改时间, 修改时间戳,
 *             终身代号(SHA256-字节数), 来源(扫描/云端下载), 代号来源(重算/沿用),
 *             定格(修改时间|字节数), 类型(文件/空文件夹)}
 * 账本包 = {账名, 定稿时间, 根目录, 文件数, 清单, 内容MD5, 版本号}
 * 内容MD5 = md5(规范JSON(账本包去掉内容MD5字段))，规范JSON与电脑版内核
 *           json.dumps(ensure_ascii=False, sort_keys=True) 逐字节兼容。
 * 云端键 = FOX云相册/账本.json | 云端空账.json | 文件库/<代号> |
 *          账本历史/账本_v00001.json(留20版) | 登记.json{持上传权,账本版本,登记时间}
 * 沿用条件 = 同路径+同字节数+同修改时间戳(±2ms) → 继承SHA256不重算。
 * 上传成功 = 上传(带x-amz-meta-sha256) + HEAD回读比元数据与字节数（不看ETag）。
 * 删除 = 1000/批 delete_objects + 回列确认；跟随删待删超5%刹车；下载机最多5轮。
 *
 * 架构：底座(热更) + 本体。脚本唯一真源在电脑本地，改完推 GitHub Pages，
 *       加壳版启动自动拉最新脚本执行；改脚本永不重打包。
 * ===================================================================== */

var 底座版本 = '1.0';
var 应用名 = '同步内核手机版';
var 本体版本 = '1.00';       // 本体内置版本；热更版以文件内 本体版本 为准
var 热更地址 = 'https://foxfyh.github.io/gittest/tongbu.js';
var 私有根 = context.getFilesDir().getAbsolutePath();
var 坏版名单路径 = 私有根 + '/坏版名单.json';
var 健康路径 = 私有根 + '/健康.json';
var 最新路径 = 私有根 + '/最新.js';

/* ==================== 底座：热更调度（照抄多站切换器成熟模式） ==================== */
function 底座_读文本(路径) {
    try {
        var f = new java.io.File(路径);
        if (!f.exists()) return null;
        var 输入 = new java.io.FileInputStream(f);
        var 出 = new java.io.ByteArrayOutputStream();
        var 缓 = util.java.array('byte', 65536);
        var n;
        while ((n = 输入.read(缓)) > 0) 出.write(缓, 0, n);
        输入.close();
        return String(new java.lang.String(出.toByteArray(), 'UTF-8'));
    } catch (e) { return null; }
}
function 底座_写文本(路径, 文) {
    var f = new java.io.File(路径);
    var 父 = f.getParentFile();
    if (父 != null && !父.exists()) 父.mkdirs();
    var 输出 = new java.io.FileOutputStream(f);
    输出.write(new java.lang.String(文).getBytes('UTF-8'));
    输出.close();
}
function 底座_取本体版本(文) {
    var m = /本体版本\s*=\s*['"]([0-9.]+)['"]/.exec(文 || '');
    return m ? m[1] : '0';
}
function 底座_启动() {
    var 坏版 = {};
    try { 坏版 = JSON.parse(底座_读文本(坏版名单路径) || '{}') || {}; } catch (e) { 坏版 = {}; }
    var 最新文 = 底座_读文本(最新路径);
    var 最新版 = 底座_取本体版本(最新文);
    if (最新文 && 最新版 !== '0' && 最新版 !== 本体版本 && !坏版[最新版]) {
        // 热更文件内含完整底座+本体：其底座发现「最新版==自带版」会直接跑自己的本体，不会递归
        try {
            eval(最新文);
            return;
        } catch (e) {
            坏版[最新版] = { 时间: new Date().toLocaleString(), 错: String(e).slice(0, 300) };
            底座_写文本(坏版名单路径, JSON.stringify(坏版));
        }
    }
    本体入口();   // 内置本体：当前文件已定义全部函数
}

function 本体入口() { 本体主(); }

/* =====================================================================
 * 平台判定与基础工具
 * ===================================================================== */
var 运行环境 = (typeof auto !== 'undefined' && typeof device !== 'undefined') ? '手机' : '电脑';

function 源(路径) { return new java.io.File(路径); }

function 读文本(路径) { return 底座_读文本(路径); }
function 写文本(路径, 文) { 底座_写文本(路径, 文); }
function 读字节(路径) {
    var 输入 = new java.io.FileInputStream(源(路径));
    var 出 = new java.io.ByteArrayOutputStream();
    var 缓 = util.java.array('byte', 65536);
    var n;
    while ((n = 输入.read(缓)) > 0) 出.write(缓, 0, n);
    输入.close();
    return 出.toByteArray();
}
function 写字节(路径, 字节) {
    var f = 源(路径);
    var 父 = f.getParentFile();
    if (父 != null && !父.exists()) 父.mkdirs();
    var 输出 = new java.io.FileOutputStream(f);
    输出.write(字节);
    输出.close();
}
function 存在(路径) { return 源(路径).exists(); }
function 是目录(路径) { return 源(路径).isDirectory(); }
function 建目录(路径) { 源(路径).mkdirs(); }
function 文件长(路径) { return 源(路径).length(); }
function 修改毫秒(路径) { return 源(路径).lastModified(); }
function 删文件(路径) { new java.io.File(路径).delete(); }
function 删空目录(路径) { new java.io.File(路径).delete(); }
function 移动(源路径, 目标) {
    var a = 源(源路径), b = 源(目标);
    var 父 = b.getParentFile();
    if (父 != null && !父.exists()) 父.mkdirs();
    if (!a.renameTo(b)) {
        // 同分区失败兜底：复制后删
        复制文件(源路径, 目标);
        a.delete();
    }
}
function 复制文件(源路径, 目标) {
    var 进 = new java.io.FileInputStream(源(源路径));
    var 出 = new java.io.FileOutputStream(源(目标));
    var 缓 = util.java.array('byte', 65536);
    var n;
    while ((n = 进.read(缓)) > 0) 出.write(缓, 0, n);
    进.close(); 出.close();
}
function 列子项(路径) {
    var arr = 源(路径).listFiles();
    var 出 = [];
    if (arr == null) return 出;
    for (var i = 0; i < arr.length; i++) 出.push(String(arr[i].getAbsolutePath()));
    出.sort();
    return 出;
}

/* ---------- 字节/文本/哈希 ---------- */
function 取字节(串) { return new java.lang.String(串).getBytes('UTF-8'); }
function 字节转文字(字节) { return String(new java.lang.String(字节, 'UTF-8')); }
function 十六(字节) {
    var 甲 = '0123456789abcdef';
    var 出 = '';
    for (var i = 0; i < 字节.length; i++) {
        var v = 字节[i] & 0xff;
        出 += 甲.charAt(v >> 4) + 甲.charAt(v & 0xf);
    }
    return 出;
}
function 字节SHA256(字节) {
    var md = java.security.MessageDigest.getInstance('SHA-256');
    md.update(字节);
    return 十六(md.digest());
}
function 字节MD5b64(字节) {
    var md = java.security.MessageDigest.getInstance('MD5');
    md.update(字节);
    return String(android.util.Base64.encodeToString(md.digest(), android.util.Base64.NO_WRAP));
}
function 字节MD5hex(字节) {
    var md = java.security.MessageDigest.getInstance('MD5');
    md.update(字节);
    return 十六(md.digest());
}
function 文件SHA256流式(路径) {
    var md = java.security.MessageDigest.getInstance('SHA-256');
    var 进 = new java.io.FileInputStream(源(路径));
    var 缓 = util.java.array('byte', 1048576);
    var n;
    while ((n = 进.read(缓)) > 0) md.update(缓, 0, n);
    进.close();
    return 十六(md.digest());
}
function HMAC字节(密钥字节, 数据字节) {
    var mac = javax.crypto.Mac.getInstance('HmacSHA256');
    var 秘 = new javax.crypto.spec.SecretKeySpec(密钥字节, 'HmacSHA256');
    mac.init(秘);
    return mac.doFinal(数据字节);
}

/* ---------- 时间 ---------- */
function 补零(n, 宽) { var s = String(n); while (s.length < 宽) s = '0' + s; return s; }
function 时间串(毫秒) {
    var d = new Date(毫秒);
    return d.getFullYear() + '-' + 补零(d.getMonth() + 1, 2) + '-' + 补零(d.getDate(), 2)
        + ' ' + 补零(d.getHours(), 2) + ':' + 补零(d.getMinutes(), 2) + ':' + 补零(d.getSeconds(), 2);
}
function 时间戳秒(毫秒) { return 毫秒 / 1000; }
function 现在毫秒() { return new Date().getTime(); }
function 现在时间串() { return 时间串(现在毫秒()); }
function 现在账名后缀() {
    var d = new Date();
    return d.getFullYear() + 补零(d.getMonth() + 1, 2) + 补零(d.getDate(), 2)
        + '_' + 补零(d.getHours(), 2) + 补零(d.getMinutes(), 2) + 补零(d.getSeconds(), 2);
}

/* =====================================================================
 * 纯逻辑层开始（电脑 node 可单测；与电脑版内核逐条对齐）
 * ===================================================================== */

/* ---- Python json.dumps(ensure_ascii=False, sort_keys=True) 兼容的规范JSON ---- */
function PY字符串(s) {
    var 出 = '"';
    for (var i = 0; i < s.length; i++) {
        var c = s.charAt(i);
        var code = s.charCodeAt(i);
        if (c === '"') 出 += '\\"';
        else if (c === '\\') 出 += '\\\\';
        else if (c === '\n') 出 += '\\n';
        else if (c === '\r') 出 += '\\r';
        else if (c === '\t') 出 += '\\t';
        else if (code === 8) 出 += '\\b';
        else if (code === 12) 出 += '\\f';
        else if (code < 0x20) 出 += '\\u' + 补零(code.toString(16), 4);
        else 出 += c;
    }
    return 出 + '"';
}
function py比较(a, b) {
    var ia = 0, ib = 0;
    while (ia < a.length && ib < b.length) {
        var ca = a.charCodeAt(ia), cb = b.charCodeAt(ib);
        var ra = ca >= 0xD800 && ca <= 0xDBFF && ia + 1 < a.length;
        var rb = cb >= 0xD800 && cb <= 0xDBFF && ib + 1 < b.length;
        var 点a = ra ? ((ca - 0xD800) * 0x400 + (a.charCodeAt(ia + 1) - 0xDC00) + 0x10000) : ca;
        var 点b = rb ? ((cb - 0xD800) * 0x400 + (b.charCodeAt(ib + 1) - 0xDC00) + 0x10000) : cb;
        if (点a !== 点b) return 点a < 点b ? -1 : 1;
        ia += ra ? 2 : 1;
        ib += rb ? 2 : 1;
    }
    var 余a = a.length - ia, 余b = b.length - ib;
    if (余a !== 余b) return 余a < 余b ? -1 : 1;
    return 0;
}
function 规范JSON(v) {
    if (v === null || v === undefined) return 'null';
    var t = typeof v;
    if (t === 'string') return PY字符串(v);
    if (t === 'number') {
        if (v !== v || v === Infinity || v === -Infinity) return 'null';
        if (isFinite(v) && Math.floor(v) === v && Math.abs(v) < 1e15) return String(v);
        return String(v);
    }
    if (t === 'boolean') return v ? 'true' : 'false';
    if (v instanceof Array) {
        var 件 = [];
        for (var i = 0; i < v.length; i++) 件.push(规范JSON(v[i]));
        return '[' + 件.join(', ') + ']';
    }
    var 键 = Object.keys(v).sort(py比较);
    var 项 = [];
    for (var i = 0; i < 键.length; i++) 项.push(PY字符串(键[i]) + ': ' + 规范JSON(v[键[i]]));
    return '{' + 项.join(', ') + '}';
}

/* ---- 账本：内容MD5（去掉内容MD5字段后规范JSON取MD5） ---- */
function 账本内容MD5(包) {
    var 区 = {};
    var 键 = Object.keys(包);
    for (var i = 0; i < 键.length; i++) {
        if (键[i] !== '内容MD5') 区[键[i]] = 包[键[i]];
    }
    return 字节MD5hex(取字节(规范JSON(区)));
}

/* ---- 沿用判定：同路径+同字节数+同修改时间戳(±0.002s) ---- */
function 可沿用(旧行, 新行) {
    if (!旧行) return false;
    if (Number(旧行['字节数']) !== Number(新行['字节数'])) return false;
    var 差 = Math.abs(Number(旧行['修改时间戳'] || 0) - Number(新行['修改时间戳'] || 0));
    return 差 < 0.002;
}

/* ---- 空文件夹行 ---- */
function 空夹行(相对路径) {
    return {
        '文件名': 相对路径,
        '字节数': 0,
        'SHA256': '',
        '修改时间': '',
        '修改时间戳': 0,
        '终身代号': '',
        '来源': '',
        '代号来源': '',
        '定格': '',
        '类型': '空文件夹'
    };
}
function 文件行(相对路径, 字节数, 修改毫秒值, sha256hex) {
    var 时串 = 时间串(修改毫秒值);
    var 秒 = 时间戳秒(修改毫秒值);
    var 代号 = sha256hex ? (sha256hex + '-' + 字节数) : '';
    return {
        '文件名': 相对路径,
        '字节数': 字节数,
        'SHA256': sha256hex || '',
        '修改时间': 时串,
        '修改时间戳': 秒,
        '终身代号': 代号,
        '来源': '',
        '代号来源': '',
        '定格': 时串 + '|' + 字节数,
        '类型': '文件'
    };
}

/* ---- 扫描清单对比：返回 [{行,状态}]，状态词与电脑版一致 ---- */
function 清单对比(本轮清单, 旧清单) {
    var 旧按路径 = {};
    var 旧按代号 = {};
    for (var i = 0; i < 旧清单.length; i++) {
        var 行 = 旧清单[i];
        旧按路径[行['文件名']] = 行;
        if (行['终身代号']) {
            if (!旧按代号[行['终身代号']]) 旧按代号[行['终身代号']] = [];
            旧按代号[行['终身代号']].push(行['文件名']);
        }
    }
    var 出 = [];
    for (var i = 0; i < 本轮清单.length; i++) {
        var 行 = 本轮清单[i];
        var 旧行 = 旧按路径[行['文件名']];
        if (行['类型'] === '空文件夹') {
            出.push({ 行: 行, 状态: 旧行 ? '一致' : '新增' });
            continue;
        }
        if (!旧行) {
            var 同代 = 旧按代号[行['终身代号']] || [];
            出.push({ 行: 行, 状态: (同代.length === 1) ? ('流转 ← ' + 同代[0]) : '新增' });
        } else if (旧行['终身代号'] !== 行['终身代号']) {
            出.push({ 行: 行, 状态: '修改' });
        } else {
            出.push({ 行: 行, 状态: '一致' });
        }
    }
    var 新代号集 = {};
    for (var i = 0; i < 本轮清单.length; i++) {
        if (本轮清单[i]['终身代号']) 新代号集[本轮清单[i]['终身代号']] = true;
    }
    var 新路径集 = {};
    for (var i = 0; i < 本轮清单.length; i++) 新路径集[本轮清单[i]['文件名']] = true;
    for (var i = 0; i < 旧清单.length; i++) {
        var 行 = 旧清单[i];
        if (行['类型'] === '空文件夹') {
            if (!新路径集[行['文件名']]) 出.push({ 行: 行, 状态: '已删' });
        } else if (行['终身代号'] && !新代号集[行['终身代号']]) {
            出.push({ 行: 行, 状态: '已删' });
        }
    }
    return 出;
}

/* ---- 下载机镜像决策：对云端一行给出动作 ---- */
function 镜像动作(云行, 本行, 本地同代号路径s) {
    if (云行['类型'] === '空文件夹') {
        if (!本行) return '建空夹';
        if (本行['类型'] === '空文件夹') return '一致';
        return '云空夹撤销·本地有文件';
    }
    var 代号 = 云行['终身代号'];
    if (本行 && 本行['终身代号'] === 代号) return '一致';
    if (本行) {
        return Number(本行['字节数']) !== Number(云行['字节数']) ? 'R2下载·云端更新' : '冲突·本地为准';
    }
    if (本地同代号路径s && 本地同代号路径s.length === 1) return '流转 ← ' + 本地同代号路径s[0];
    return 'R2下载';
}
function 本地多出动作(本行, 云代号集, 云空夹路径集) {
    if (本行['类型'] === '空文件夹') {
        return 云空夹路径集[本行['文件名']] ? null : '跟随删（云空夹已撤）';
    }
    if (本行['终身代号'] && !云代号集[本行['终身代号']]) return '跟随删（云文件已删）';
    return null;
}

/* ---- 云端对账行 ---- */
function 对账状态(云行, 本行) {
    if (!云行) return '本地多出·不动';
    if (!本行) return 'R2下载';
    if ((云行['终身代号'] || '') !== (本行['终身代号'] || '')) return '不一致';
    return '一致';
}

/* ---- 删除计划 5% 刹车 ---- */
function 删除刹车(待删数, 账本总行数) {
    if (账本总行数 <= 0) return false;
    return 待删数 > Math.max(1, Math.floor(账本总行数 * 5 / 100));
}

/* ---- 终身代号 ---- */
function 终身代号(sha256hex, 字节数) { return sha256hex + '-' + 字节数; }

/* ---- 规范编码（RFC3986，/ 可保留） ---- */
function 严格编码(s, 保斜杠) {
    var 出 = '';
    var 甲 = '0123456789ABCDEF';
    var 字节 = 取字节(s);
    for (var i = 0; i < 字节.length; i++) {
        var b = 字节[i] & 0xff;
        if ((b >= 'A'.charCodeAt(0) && b <= 'Z'.charCodeAt(0))
            || (b >= 'a'.charCodeAt(0) && b <= 'z'.charCodeAt(0))
            || (b >= '0'.charCodeAt(0) && b <= '9'.charCodeAt(0))
            || b === '-'.charCodeAt(0) || b === '_'.charCodeAt(0)
            || b === '.'.charCodeAt(0) || b === '~'.charCodeAt(0)) {
            出 += String.fromCharCode(b);
        } else if (b === '/'.charCodeAt(0) && 保斜杠) {
            出 += '/';
        } else {
            出 += '%' + 甲.charAt(b >> 4) + 甲.charAt(b & 0xf);
        }
    }
    return 出;
}
function 规范查询串(查询对) {
    var 键 = Object.keys(查询对).sort(py比较);
    var 件 = [];
    for (var i = 0; i < 键.length; i++) 件.push(严格编码(键[i], false) + '=' + 严格编码(查询对[键[i]], false));
    return 件.join('&');
}

/* ---- SigV4 签名构造（纯字符串数学） ---- */
function 签名构造(方法, 主机, 桶, 对象键, 查询对, 头们, 载荷哈希, 访问键, 密钥, 区域, xAmzDate) {
    // 头们：{小写头名: 值}，不含 host（host 单独给）
    var 全头 = {};
    全头['host'] = 主机;
    var 键s = Object.keys(头们);
    for (var i = 0; i < 键s.length; i++) 全头[键s[i].toLowerCase()] = String(头们[键s[i]]).replace(/\s+/g, ' ').replace(/^\s+|\s+$/g, '');
    var 头名s = Object.keys(全头).sort(py比较);
    var 规范头 = '';
    for (var i = 0; i < 头名s.length; i++) 规范头 += 头名s[i] + ':' + 全头[头名s[i]] + '\n';
    var 签头串 = 头名s.join(';');
    var 规范URI = '/' + 桶 + (对象键 ? '/' + 严格编码(对象键, true) : '');
    var 规范查询 = 规范查询串(查询对);
    var 规范请求 = 方法 + '\n' + 规范URI + '\n' + 规范查询 + '\n' + 规范头 + '\n' + 签头串 + '\n' + 载荷哈希;
    var 日期 = xAmzDate.slice(0, 8);
    var 作用域 = 日期 + '/' + 区域 + '/s3/aws4_request';
    var 待签 = 'AWS4-HMAC-SHA256\n' + xAmzDate + '\n' + 作用域 + '\n' + 字节SHA256(取字节(规范请求));
    var k日期 = HMAC字节(取字节('AWS4' + 密钥), 取字节(日期));
    var k区域 = HMAC字节(k日期, 取字节(区域));
    var k服务 = HMAC字节(k区域, 取字节('s3'));
    var k签名 = HMAC字节(k服务, 取字节('aws4_request'));
    var 签名 = 十六(HMAC字节(k签名, 取字节(待签)));
    var 授权 = 'AWS4-HMAC-SHA256 Credential=' + 访问键 + '/' + 作用域
        + ', SignedHeaders=' + 签头串 + ', Signature=' + 签名;
    return { 授权: 授权, xAmzDate: xAmzDate, 载荷哈希: 载荷哈希 };
}

/* =====================================================================
 * 纯逻辑层结束
 * ===================================================================== */

/* =====================================================================
 * R2 直连（S3 REST，path-style，PUT/GET 走 UNSIGNED-PAYLOAD 流式）
 * ===================================================================== */
var R2前缀 = 'FOX云相册/';
var 账本键 = R2前缀 + '账本.json';
var 空账键 = R2前缀 + '云端空账.json';
var 文件库前缀 = R2前缀 + '文件库/';
var 历史前缀 = R2前缀 + '账本历史/';
var 登记键 = R2前缀 + '登记.json';
var 历史保留 = 20;
var 批量删上限 = 1000;

var R2凭据 = null;
function 读R2凭据() {
    if (R2凭据) return R2凭据;
    var 候选 = ['/storage/emulated/0/脚本/r2_config.ini', '/sdcard/脚本/r2_config.ini'];
    for (var i = 0; i < 候选.length; i++) {
        var 文 = 读文本(候选[i]);
        if (!文) continue;
        var 区 = {};
        var 区名 = '';
        var 行s = 文.split('\n');
        for (var j = 0; j < 行s.length; j++) {
            var 行 = 行s[j].replace(/^\s+|\s+$/g, '');
            if (!行 || 行.charAt(0) === '#' || 行.charAt(0) === ';') continue;
            var m段 = /^\[([^\]]+)\]$/.exec(行);
            if (m段) { 区名 = m段[1]; continue; }
            var m键 = /^([^=]+)=(.*)$/.exec(行);
            if (m键) 区[(m键[1]).replace(/^\s+|\s+$/g, '')] = m键[2].replace(/^\s+|\s+$/g, '');
        }
        var c = 区名 === 'R2' ? 区 : 区;
        if (c['access_key'] && c['secret_key'] && c['endpoint_url'] && c['bucket_name']) {
            R2凭据 = {
                access_key: c['access_key'],
                secret_key: c['secret_key'],
                endpoint_url: c['endpoint_url'].replace(/\/+$/, ''),
                bucket_name: c['bucket_name'],
                region: c['region'] || 'us-east-1'
            };
            return R2凭据;
        }
    }
    throw new Error('缺 R2 凭据：请把 r2_config.ini 放到 /storage/emulated/0/脚本/（[R2] 段：access_key/secret_key/endpoint_url/bucket_name/region）');
}
function R2主机() {
    var c = 读R2凭据();
    return c.endpoint_url.replace(/^https?:\/\//, '');
}
function 现UTC串() {
    var u = new Date();
    return u.getUTCFullYear() + 补零(u.getUTCMonth() + 1, 2) + 补零(u.getUTCDate(), 2)
        + 'T' + 补零(u.getUTCHours(), 2) + 补零(u.getUTCMinutes(), 2) + 补零(u.getUTCSeconds(), 2) + 'Z';
}

/* ---- 底层HTTP（HttpURLConnection，支持流式） ---- */
function 裸连接(方法, url串, 头们, 体字节, 流源路径, 流长) {
    var url = new java.net.URL(url串);
    var 连 = url.openConnection();
    连.setRequestMethod(方法);
    连.setConnectTimeout(15000);
    连.setReadTimeout(120000);
    var 键s = Object.keys(头们);
    for (var i = 0; i < 键s.length; i++) 连.setRequestProperty(键s[i], 头们[键s[i]]);
    if (体字节 != null || 流源路径) {
        连.setDoOutput(true);
        if (流源路径) {
            连.setFixedLengthStreamingMode(流长);
            var 出 = 连.getOutputStream();
            var 进 = new java.io.FileInputStream(源(流源路径));
            var 缓 = util.java.array('byte', 1048576);
            var n;
            while ((n = 进.read(缓)) > 0) 出.write(缓, 0, n);
            进.close(); 出.close();
        } else {
            连.setFixedLengthStreamingMode(体字节.length);
            var 出 = 连.getOutputStream();
            出.write(体字节);
            出.close();
        }
    }
    var 码 = 连.getResponseCode();
    var 流 = (码 >= 200 && 码 < 300) ? 连.getInputStream() : 连.getErrorStream();
    var 体 = null;
    if (流 != null) {
        var 出 = new java.io.ByteArrayOutputStream();
        var 缓 = util.java.array('byte', 65536);
        var n;
        while ((n = 流.read(缓)) > 0) 出.write(缓, 0, n);
        流.close();
        体 = 出.toByteArray();
    }
    var 响头 = {};
    var i = 0;
    while (true) {
        var 名 = 连.getHeaderFieldKey(i);
        var 值 = 连.getHeaderField(i);
        if (名 == null && 值 == null) break;
        if (名 != null) 响头[String(名).toLowerCase()] = String(值);
        i++;
    }
    连.disconnect();
    return { 状态: 码, 头: 响头, 体: 体 };
}

function S3请求(方法, 对象键, 查询对, 额外头, 载荷哈希标记, 体字节, 流源路径, 流长) {
    var c = 读R2凭据();
    var 主机 = R2主机();
    var xAmzDate = 现UTC串();
    var 头们 = {};
    头们['x-amz-date'] = xAmzDate;
    头们['x-amz-content-sha256'] = 载荷哈希标记;
    var 键s = Object.keys(额外头 || {});
    for (var i = 0; i < 键s.length; i++) 头们[键s[i].toLowerCase()] = 额外头[键s[i]];
    var 签 = 签名构造(方法, 主机, c.bucket_name, 对象键, 查询对 || {}, 头们, 载荷哈希标记, c.access_key, c.secret_key, c.region, xAmzDate);
    头们['Authorization'] = 签.授权;
    var url = c.endpoint_url + '/' + c.bucket_name + (对象键 ? '/' + 严格编码(对象键, true) : '');
    if (查询对 && Object.keys(查询对).length) url += '?' + 规范查询串(查询对);
    return 裸连接(方法, url, 头们, 体字节 || null, 流源路径 || null, 流长 || 0);
}

/* ---- 列举文件库全部代号（分页） ---- */
function 列举代号() {
    var 出 = {};
    var 令牌 = null;
    while (true) {
        var 查 = { 'list-type': '2', 'prefix': 文件库前缀, 'max-keys': '1000' };
        if (令牌) 查['continuation-token'] = 令牌;
        var 响 = S3请求('GET', null, 查, {}, 字节SHA256(取字节('')), null, null, 0);
        if (响.状态 !== 200) throw new Error('列举失败 HTTP ' + 响.状态 + '：' + (响.体 ? 字节转文字(响.体).slice(0, 300) : ''));
        var 文 = 字节转文字(响.体);
        var re = /<Key>([^<]+)<\/Key>/g;
        var m;
        while ((m = re.exec(文)) !== null) {
            var 键 = XML反转义(m[1]);
            if (键.indexOf(文件库前缀) === 0 && 键.length > 文件库前缀.length) 出[键.slice(文件库前缀.length)] = true;
        }
        var mt = /<NextContinuationToken>([^<]+)<\/NextContinuationToken>/.exec(文);
        if (/<IsTruncated>true<\/IsTruncated>/.test(文) && mt) 令牌 = XML反转义(mt[1]);
        else break;
    }
    return 出;
}
function XML反转义(s) {
    return s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'").replace(/&apos;/g, "'").replace(/&amp;/g, '&');
}

/* ---- 取对象（全内存，用于账本/登记等小对象） ---- */
function 取对象(键) {
    var 响 = S3请求('GET', 键, {}, {}, 字节SHA256(取字节('')), null, null, 0);
    if (响.状态 === 404 || 响.状态 === 403 && 响.体 && /NoSuchKey/.test(字节转文字(响.体))) return null;
    if (响.状态 !== 200) throw new Error('取对象失败 ' + 键 + ' HTTP ' + 响.状态);
    return 响.体;
}
function 放对象(键, 数据) {
    var 响 = S3请求('PUT', 键, {}, {}, 字节SHA256(数据), 数据, null, 0);
    if (响.状态 !== 200) throw new Error('放对象失败 ' + 键 + ' HTTP ' + 响.状态 + '：' + (响.体 ? 字节转文字(响.体).slice(0, 200) : ''));
}
function 对象存在(键) {
    var 响 = S3请求('HEAD', 键, {}, {}, 字节SHA256(取字节('')), null, null, 0);
    if (响.状态 === 200) return { 在: true, 头: 响.头 };
    if (响.状态 === 404) return { 在: false, 头: {} };
    throw new Error('HEAD ' + 键 + ' HTTP ' + 响.状态);
}

/* ---- 上传文件（流式 UNSIGNED-PAYLOAD）+ HEAD 回读校验 ---- */
function 上传文件(绝对路径, 代号) {
    var 长 = 文件长(绝对路径);
    var 响 = S3请求('PUT', 文件库前缀 + 代号, {},
        { 'x-amz-meta-sha256': 代号.split('-')[0], 'x-amz-meta-bytes': String(长) },
        'UNSIGNED-PAYLOAD', null, 绝对路径, 长);
    if (响.状态 !== 200) throw new Error('上传 HTTP ' + 响.状态 + '：' + (响.体 ? 字节转文字(响.体).slice(0, 200) : ''));
    // 回读校验：HEAD 比元数据与字节数（不看 ETag）
    var 头 = 对象存在(文件库前缀 + 代号);
    if (!头.在) throw new Error('上传后 HEAD 404：' + 代号);
    if ((头.头['x-amz-meta-sha256'] || '') !== 代号.split('-')[0]) throw new Error('回读元数据 sha256 不符：' + 代号);
    var 云长 = parseInt(头.头['content-length'] || '-1', 10);
    if (云长 !== 长) throw new Error('回读字节数不符：' + 代号 + ' 云端' + 云长 + ' 本地' + 长);
    return 长;
}

/* ---- 下载对象到文件（流式 + SHA256 校验） ---- */
function 下载对象(代号, 目标路径) {
    var 期望sha = 代号.split('-')[0];
    var 期望长 = parseInt(代号.split('-')[1], 10);
    var c = 读R2凭据();
    var 主机 = R2主机();
    var xAmzDate = 现UTC串();
    var 键 = 文件库前缀 + 代号;
    var 头们 = { 'x-amz-date': xAmzDate, 'x-amz-content-sha256': 字节SHA256(取字节('')) };
    var 签 = 签名构造('GET', 主机, c.bucket_name, 键, {}, 头们, 头们['x-amz-content-sha256'], c.access_key, c.secret_key, c.region, xAmzDate);
    头们['Authorization'] = 签.授权;
    var url = c.endpoint_url + '/' + c.bucket_name + '/' + 严格编码(键, true);
    var url2 = new java.net.URL(url);
    var 连 = url2.openConnection();
    连.setRequestMethod('GET');
    连.setConnectTimeout(15000);
    连.setReadTimeout(120000);
    var 键s = Object.keys(头们);
    for (var i = 0; i < 键s.length; i++) 连.setRequestProperty(键s[i], 头们[键s[i]]);
    var 码 = 连.getResponseCode();
    if (码 !== 200) { 连.disconnect(); throw new Error('下载 HTTP ' + 码 + '：' + 代号); }
    var md = java.security.MessageDigest.getInstance('SHA-256');
    var 父 = 源(目标路径).getParentFile();
    if (父 != null && !父.exists()) 父.mkdirs();
    var 临时 = 目标路径 + '.下载中';
    var 出 = new java.io.FileOutputStream(源(临时));
    var 流 = 连.getInputStream();
    var 缓 = util.java.array('byte', 1048576);
    var n, 总 = 0;
    while ((n = 流.read(缓)) > 0) { md.update(缓, 0, n); 出.write(缓, 0, n); 总 += n; }
    流.close(); 出.close(); 连.disconnect();
    var sha = 十六(md.digest());
    if (sha !== 期望sha || 总 !== 期望长) { new java.io.File(临时).delete(); throw new Error('下载校验不符：' + 代号 + ' 得到' + sha + '/' + 总); }
    var f = 源(目标路径);
    if (f.exists()) f.delete();
    if (!源(临时).renameTo(f)) { 复制文件(临时, 目标路径); new java.io.File(临时).delete(); }
    // 保留云端修改时间（账本一致体验）
    return 总;
}

/* ---- 批量删（1000/批，XML+Content-MD5）+ 回列确认 ---- */
function 批量删(键s, 进度) {
    var 总 = 0;
    for (var i = 0; i < 键s.length; i += 批量删上限) {
        var 批 = 键s.slice(i, i + 批量删上限);
        var xml = '<?xml version="1.0" encoding="UTF-8"?>\n<Delete xmlns="http://s3.amazonaws.com/doc/2006-03-01/"><Quiet>true</Quiet>';
        for (var j = 0; j < 批.length; j++) xml += '<Object><Key>' + XML转义(批[j]) + '</Key></Object>';
        xml += '</Delete>';
        var 体 = 取字节(xml);
        var 响 = S3请求('POST', null, { 'delete': '' },
            { 'content-md5': 字节MD5b64(体), 'content-type': 'application/xml' },
            字节SHA256(体), 体, null, 0);
        if (响.状态 !== 200) throw new Error('批量删 HTTP ' + 响.状态 + '：' + (响.体 ? 字节转文字(响.体).slice(0, 300) : ''));
        总 += 批.length;
        if (进度) 进度('已删 ' + 总 + '/' + 键s.length);
    }
    // 回列确认
    var 剩 = 列举代号();
    var 残 = [];
    for (var i = 0; i < 键s.length; i++) {
        if (键s[i].indexOf(文件库前缀) === 0 && 剩[键s[i].slice(文件库前缀.length)]) 残.push(键s[i]);
    }
    return { 总: 总, 残留: 残 };
}
function XML转义(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/* =====================================================================
 * 云端账本/登记
 * ===================================================================== */
function 云端账本状态() {
    var 空 = 对象存在(空账键);
    if (空.在) return { 账: null, 坏: null };
    try {
        var 数据 = 取对象(账本键);
        if (数据 == null) return { 账: null, 坏: null };
        var 包 = JSON.parse(字节转文字(数据));
        if (!包 || !包['清单']) return { 账: null, 坏: '结构不对' };
        if (账本内容MD5(包) !== 包['内容MD5']) return { 账: null, 坏: '内容MD5不符' };
        return { 账: 包, 坏: null };
    } catch (e) {
        if (/取对象失败.*404/.test(String(e))) return { 账: null, 坏: null };
        return { 账: null, 坏: String(e) };
    }
}
function 取云端账本() {
    var s = 云端账本状态();
    if (s.坏) throw new Error('云端账本损坏: ' + s.坏);
    return s.账;
}
function 读登记云() {
    try {
        var 数据 = 取对象(登记键);
        if (数据 == null) return {};
        return JSON.parse(字节转文字(数据));
    } catch (e) { return {}; }
}
function 写登记云(册) { 放对象(登记键, 取字节(JSON.stringify(册))); }
function 登记持权(谁的) {
    var 册 = 读登记云();
    册['持上传权'] = 谁的;
    册['登记时间'] = 现在时间串();
    写登记云(册);
}
function 查持权() { return (读登记云()['持上传权'] || ''); }

/* =====================================================================
 * 本机状态区（记事/本地仓/登记册/痕迹）
 * ===================================================================== */
var 状态根 = '/storage/emulated/0/脚本/同步内核手机版';
var 本地仓 = 状态根 + '/本地仓';
var 登记册路径 = 状态根 + '/下级模块/登记册.json';
var 记事路径 = 状态根 + '/记事.json';
var 痕迹根 = '/storage/emulated/0/脚本/痕迹/软件痕迹/同步内核手机版';
var 保留账本数 = 5;

function 默认记事() {
    return {
        '同步根目录': '/storage/emulated/0/同步内容',
        '本机标识': String(android.os.Build.MODEL || '手机'),
        '排除目录': [],
        '排除文件': []
    };
}
function 读记事() {
    try {
        var 文 = 读文本(记事路径);
        if (文) return JSON.parse(文);
    } catch (e) { }
    return 默认记事();
}
function 写记事(记) { 建目录(状态根); 写文本(记事路径, JSON.stringify(记, null, 1)); }
function 读登记册() {
    try {
        var 文 = 读文本(登记册路径);
        if (文) return JSON.parse(文);
    } catch (e) { }
    return {};
}
function 写登记册(册) { 建目录(状态根 + '/下级模块'); 写文本(登记册路径, JSON.stringify(册)); }
function 登记来源(代号, 来源) {
    var 册 = 读登记册();
    册[代号] = 来源;
    写登记册(册);
}
function 痕迹落盘(文) {
    try {
        建目录(痕迹根);
        var 行 = '[' + 现在时间串() + '] ' + 文 + '\n';
        var f = 源(痕迹根 + '/操作日志.txt');
        var 输出 = new java.io.FileOutputStream(f, true);
        输出.write(取字节(行));
        输出.close();
    } catch (e) { }
}

function 账本清单() {
    if (!是目录(本地仓)) return [];
    var 件 = 列子项(本地仓);
    var 出 = [];
    for (var i = 0; i < 件.length; i++) {
        var 名 = 件[i].replace(/^.*[\\/]/, '');
        if (名.indexOf('本地账_') === 0 && 名.indexOf('.json') === 名.length - 5) 出.push(件[i]);
    }
    出.sort();
    出.reverse();
    return 出;
}
function 清仓账本() {
    var 件 = 账本清单();
    for (var i = 保留账本数; i < 件.length; i++) 删文件(件[i]);
}
function 定稿账本(清单, 根目录) {
    建目录(本地仓);
    var 账名 = '本地账_' + 现在账名后缀();
    var 包 = {
        '账名': 账名,
        '定稿时间': 现在时间串(),
        '根目录': 根目录,
        '文件数': 清单.length,
        '清单': 清单
    };
    包['内容MD5'] = 账本内容MD5(包);
    写文本(本地仓 + '/' + 账名 + '.json', JSON.stringify(包, null, 1));
    清仓账本();
    return 本地仓 + '/' + 账名 + '.json';
}
function 现行账() {
    var 件 = 账本清单();
    for (var i = 0; i < 件.length; i++) {
        try {
            var 包 = JSON.parse(读文本(件[i]));
            if (包 && 包['清单'] && 账本内容MD5(包) === 包['内容MD5']) return 包;
        } catch (e) { }
    }
    return null;
}

/* =====================================================================
 * 普查/生本地账（沿用继承 + 空文件夹行）
 * ===================================================================== */
function 普查(根目录, 排除目录, 排除文件, 进度) {
    var 清单 = [];
    var 计数 = 0;
    function 走(目录绝对, 相对目录) {
        var 项 = 列子项(目录绝对);
        // 先文件
        for (var i = 0; i < 项.length; i++) {
            var 绝对 = 项[i];
            var 名 = 绝对.replace(/^.*[\\/]/, '');
            if (!是目录(绝对)) {
                if (排除文件 && 排除文件[名]) continue;
                var 相对 = 相对目录 ? (相对目录 + '/' + 名) : 名;
                var 毫 = 修改毫秒(绝对);
                var 长b = 文件长(绝对);
                var 行 = 文件行(相对, 长b, 毫, '');
                清单.push(行);
                计数++;
                if (进度 && 计数 % 50 === 0) 进度('扫描 ' + 计数);
            }
        }
        // 后目录
        for (var i = 0; i < 项.length; i++) {
            var 绝对 = 项[i];
            if (是目录(绝对)) {
                var 名 = 绝对.replace(/^.*[\\/]/, '');
                if (排除目录 && 排除目录[名]) continue;
                var 相对 = 相对目录 ? (相对目录 + '/' + 名) : 名;
                走(绝对, 相对);
            }
        }
    }
    走(根目录, '');
    // 空夹行：只记最深真空目录
    var 全部目录 = [];
    function 收夹(目录绝对, 相对目录) {
        var 项 = 列子项(目录绝对);
        var 有子夹 = false;
        var 文件数 = 0;
        for (var i = 0; i < 项.length; i++) {
            if (是目录(项[i])) { 有子夹 = true; }
            else 文件数++;
        }
        if (!有子夹 && 文件数 === 0) { 全部目录.push(相对目录); return; }
        for (var i = 0; i < 项.length; i++) {
            if (是目录(项[i])) {
                var 名 = 项[i].replace(/^.*[\\/]/, '');
                if (排除目录 && 排除目录[名]) continue;
                收夹(项[i], 相对目录 ? (相对目录 + '/' + 名) : 名);
            }
        }
    }
    收夹(根目录, '');
    全部目录.sort(py比较);
    for (var i = 0; i < 全部目录.length; i++) 清单.push(空夹行(全部目录[i]));
    return 清单;
}

function 生本地账(根目录, 进度) {
    var 记 = 读记事();
    var 排除目录 = {};
    for (var i = 0; i < (记['排除目录'] || []).length; i++) 排除目录[记['排除目录'][i]] = true;
    var 排除文件 = {};
    for (var i = 0; i < (记['排除文件'] || []).length; i++) 排除文件[记['排除文件'][i]] = true;
    var 登册 = 读登记册();
    var 清单 = 普查(根目录, 排除目录, 排除文件, 进度);
    var 旧 = 现行账();
    var 旧按路径 = {};
    if (旧) for (var i = 0; i < 旧['清单'].length; i++) 旧按路径[旧['清单'][i]['文件名']] = 旧['清单'][i];
    var 重算 = 0, 沿用 = 0;
    for (var i = 0; i < 清单.length; i++) {
        var 行 = 清单[i];
        if (行['类型'] === '空文件夹') continue;
        var 绝对 = 根目录 + '/' + 行['文件名'];
        var 旧行 = 旧按路径[行['文件名']];
        if (可沿用(旧行, 行) && 旧行['SHA256']) {
            行['SHA256'] = 旧行['SHA256'];
            行['终身代号'] = 旧行['终身代号'] || 终身代号(旧行['SHA256'], 行['字节数']);
            行['来源'] = 旧行['来源'] || '扫描';
            行['代号来源'] = 旧行['代号来源'] || '沿用';
            沿用++;
        } else {
            行['SHA256'] = 文件SHA256流式(绝对);
            行['终身代号'] = 终身代号(行['SHA256'], 行['字节数']);
            行['来源'] = 登册[行['终身代号']] || '扫描';
            行['代号来源'] = '重算';
            重算++;
            if (!登册[行['终身代号']]) 登记来源(行['终身代号'], 行['来源']);
        }
        if (进度 && (i % 20 === 0)) 进度('算ID ' + (i + 1) + '/' + 清单.length + ' 重算' + 重算 + ' 沿用' + 沿用);
    }
    var 落点 = 定稿账本(清单, 根目录);
    return { 落点: 落点, 清单: 清单, 重算: 重算, 沿用: 沿用 };
}

/* =====================================================================
 * 发布账本（版本号+1 → 回读校验 → 落历史 → 剪20 → 登记认领）
 * ===================================================================== */
function 要求上传权(进度) {
    var 谁 = 查持权();
    var 本机 = 读记事()['本机标识'];
    if (谁 && 谁 !== 本机) {
        throw new Error('上传权在 [' + 谁 + ']，本机 [' + 本机 + '] 无权上传。请先申请上传权（镜像到零差异后）。');
    }
    return 本机;
}
function 历史版本列表() {
    var 出 = [];
    var 令牌 = null;
    while (true) {
        var 查 = { 'list-type': '2', 'prefix': 历史前缀, 'max-keys': '1000' };
        if (令牌) 查['continuation-token'] = 令牌;
        var 响 = S3请求('GET', null, 查, {}, 字节SHA256(取字节('')), null, null, 0);
        if (响.状态 !== 200) break;
        var 文 = 字节转文字(响.体);
        var re = /<Key>([^<]+)<\/Key>/g;
        var m;
        while ((m = re.exec(文)) !== null) {
            var mm = /账本_v(\d+)\.json$/.exec(m[1]);
            if (mm) 出.push({ 版: parseInt(mm[1], 10), 键: XML反转义(mm ? m[1] : '') });
        }
        var mt = /<NextContinuationToken>([^<]+)<\/NextContinuationToken>/.exec(文);
        if (/<IsTruncated>true<\/IsTruncated>/.test(文) && mt) 令牌 = XML反转义(mt[1]);
        else break;
    }
    出.sort(function (a, b) { return a.版 - b.版; });
    return 出;
}
function 发布账本(账包, 进度) {
    var 本机 = 要求上传权(进度);
    var 云账 = 取云端账本安全();
    var 版本号 = 0;
    if (云账) 版本号 = parseInt(云账['版本号'] || 0, 10);
    var 新包 = {};
    var 键s = Object.keys(账包);
    for (var i = 0; i < 键s.length; i++) 新包[键s[i]] = 账包[键s[i]];
    新包['版本号'] = 版本号 + 1;
    新包['内容MD5'] = 账本内容MD5(新包);
    var 数据 = 取字节(JSON.stringify(新包, null, 1));
    放对象(账本键, 数据);
    // 回读校验
    var 回 = JSON.parse(字节转文字(取对象(账本键)));
    if (账本内容MD5(回) !== 新包['内容MD5'] || 回['账名'] !== 新包['账名']) throw new Error('账本发布回读校验失败');
    // 落历史
    var 历史键 = 历史前缀 + '账本_v' + 补零(新包['版本号'], 5) + '.json';
    放对象(历史键, 取字节(JSON.stringify(新包, null, 1)));
    // 剪到 20 版
    try {
        var 版s = 历史版本列表();
        if (版s.length > 历史保留) {
            var 多余 = [];
            for (var i = 0; i < 版s.length - 历史保留; i++) 多余.push(版s[i].键);
            if (多余.length) 批量删(多余, 进度);
        }
    } catch (e) { 痕迹落盘('剪历史失败(忽略): ' + e); }
    // 登记：账本版本 + 认领上传权
    var 册 = 读登记云();
    册['持上传权'] = 本机;
    册['账本版本'] = 新包['版本号'];
    册['登记时间'] = 现在时间串();
    写登记云(册);
    if (进度) 进度('账本 v' + 新包['版本号'] + ' 已发布（历史已落，登记=本机）');
    return 新包;
}
function 取云端账本安全() {
    var s = 云端账本状态();
    return s.账;
}

/* =====================================================================
 * 上传机模式：逐行传新文件
 * ===================================================================== */
function 传新文件(清单, 根目录, 云代号集, 进度) {
    var 传了 = 0;
    var 失败 = [];
    for (var i = 0; i < 清单.length; i++) {
        var 行 = 清单[i];
        if (行['类型'] === '空文件夹') continue;
        var 代号 = 行['终身代号'];
        if (!代号 || 云代号集[代号]) continue;
        var 绝对 = 根目录 + '/' + 行['文件名'];
        try {
            上传文件(绝对, 代号);
            云代号集[代号] = true;
            传了++;
            if (进度) 进度('上传 ' + 行['文件名']);
        } catch (e) {
            失败.push(行['文件名'] + '：' + e);
        }
    }
    return { 传了: 传了, 失败: 失败 };
}

/* =====================================================================
 * 首次初始化上传
 * ===================================================================== */
function 首次初始化上传(根目录, 进度) {
    var s = 云端账本状态();
    if (s.账) throw new Error('云端已有账本 v' + s.账['版本号'] + '，不需要首次初始化');
    要求上传权(进度);
    if (进度) 进度('首次初始化：全量上传…');
    var r = 生本地账(根目录, 进度);
    var 清单 = r.清单;
    var 云代号集 = 列举代号();
    var t = 传新文件(清单, 根目录, 云代号集, 进度);
    if (t.失败.length) throw new Error('首次初始化上传失败 ' + t.失败.length + ' 个：' + t.失败[0]);
    var 账包 = {
        '账名': '云账_' + 现在账名后缀(),
        '定稿时间': 现在时间串(),
        '根目录': 根目录,
        '清单': 清单,
        '文件数': 清单.length
    };
    var 新包 = 发布账本(账包, 进度);
    痕迹落盘('首次初始化 v' + 新包['版本号'] + ' 传' + t.传了);
    return 新包;
}

/* =====================================================================
 * 下载机镜像
 * ===================================================================== */
function 镜像计划(云清单, 本地清单) {
    var 本按路径 = {};
    var 本按代号 = {};
    for (var i = 0; i < 本地清单.length; i++) {
        var 行 = 本地清单[i];
        本按路径[行['文件名']] = 行;
        if (行['终身代号']) {
            if (!本按代号[行['终身代号']]) 本按代号[行['终身代号']] = [];
            本按代号[行['终身代号']].push(行['文件名']);
        }
    }
    var 计划 = [];
    var 云代号集 = {};
    var 云空夹路径集 = {};
    for (var i = 0; i < 云清单.length; i++) {
        var 云行 = 云清单[i];
        if (云行['类型'] === '空文件夹') 云空夹路径集[云行['文件名']] = true;
        var 本行 = 本按路径[云行['文件名']];
        var 动作 = 镜像动作(云行, 本行, 本行 ? null : (本按代号[云行['终身代号']] || null));
        计划.push({ 行: 云行, 动作: 动作 });
        if (云行['类型'] === '文件' && 云行['终身代号']) 云代号集[云行['终身代号']] = true;
    }
    var 多出 = [];
    for (var i = 0; i < 本地清单.length; i++) {
        var 动 = 本地多出动作(本地清单[i], 云代号集, 云空夹路径集);
        if (动) 多出.push({ 行: 本地清单[i], 动作: 动 });
    }
    return { 计划: 计划, 多出: 多出 };
}
function 执行镜像(计划, 多出, 根目录, 账本总行数, 进度) {
    var 统 = { 流转: 0, 下载: 0, 建空夹: 0, 跟随删: 0, 刹车: 0 };
    for (var i = 0; i < 计划.length; i++) {
        var 云行 = 计划[i].行, 动作 = 计划[i].动作;
        var 相对 = 云行['文件名'];
        if (动作.indexOf('流转 ← ') === 0) {
            var 源相对 = 动作.slice('流转 ← '.length);
            var 源绝对 = 根目录 + '/' + 源相对;
            var 目标绝对 = 根目录 + '/' + 相对;
            try {
                if (存在(源绝对) && !是目录(源绝对)) {
                    移动(源绝对, 目标绝对);
                    统.流转++;
                    if (进度) 进度('流转 ' + 源相对 + ' → ' + 相对);
                }
            } catch (e) { if (进度) 进度('流转失败 ' + 相对 + '：' + e); }
        } else if (动作 === '建空夹') {
            try { 建目录(根目录 + '/' + 相对); 统.建空夹++; } catch (e) { }
        } else if (动作 === 'R2下载' || 动作 === 'R2下载·云端更新') {
            try {
                下载对象(云行['终身代号'], 根目录 + '/' + 相对);
                统.下载++;
                if (进度) 进度('下载 ' + 相对);
            } catch (e) { if (进度) 进度('下载失败 ' + 相对 + '：' + e); }
        }
        // 冲突·本地为准 / 一致 / 云空夹撤销：不动本地
    }
    // 跟随删：5% 刹车
    var 待删 = [];
    for (var i = 0; i < 多出.length; i++) {
        if (多出[i].动作.indexOf('跟随删') === 0) 待删.push(多出[i].行);
    }
    if (删除刹车(待删.length, 账本总行数)) {
        统.刹车 = 待删.length;
        if (进度) 进度('待删 ' + 待删.length + ' 超 5%，刹车不删');
        return 统;
    }
    for (var i = 0; i < 待删.length; i++) {
        var 绝对 = 根目录 + '/' + 待删[i]['文件名'];
        try {
            if (待删[i]['类型'] === '空文件夹') 删空目录(绝对);
            else 删文件(绝对);
            统.跟随删++;
            if (进度) 进度('跟随删 ' + 待删[i]['文件名']);
        } catch (e) { }
    }
    return 统;
}
function 下载机镜像(云账, 根目录, 进度, 最大轮数) {
    最大轮数 = 最大轮数 || 5;
    var 总 = { 流转: 0, 下载: 0, 建空夹: 0, 跟随删: 0, 刹车: 0, 轮数: 0 };
    for (var 轮 = 0; 轮 < 最大轮数; 轮++) {
        var r = 生本地账(根目录, 进度);
        var 计 = 镜像计划(云账['清单'], r.清单);
        var 待办 = 0;
        for (var i = 0; i < 计.计划.length; i++) if (计.计划[i].动作 !== '一致') 待办++;
        if (待办 === 0 && 计.多出.length === 0) break;
        var 统 = 执行镜像(计.计划, 计.多出, 根目录, 云账['清单'].length, 进度);
        总.流转 += 统.流转; 总.下载 += 统.下载; 总.建空夹 += 统.建空夹;
        总.跟随删 += 统.跟随删; 总.刹车 = 统.刹车;
        总.轮数 = 轮 + 1;
        var s = 云端账本状态();
        if (!s.账) break;
        云账 = s.账;
    }
    // 最终落本地账（继承云端来源词）
    var r2 = 生本地账(根目录, 进度);
    var 云按路径 = {};
    for (var i = 0; i < 云账['清单'].length; i++) 云按路径[云账['清单'][i]['文件名']] = 云账['清单'][i];
    var 登册 = 读登记册();
    for (var i = 0; i < r2.清单.length; i++) {
        var 行 = r2.清单[i];
        var 云行 = 云按路径[行['文件名']];
        if (云行 && 云行['终身代号'] === 行['终身代号'] && 行['SHA256']) {
            行['来源'] = 云行['来源'] || '云端下载';
        }
        if (!行['来源']) 行['来源'] = 登册[行['终身代号']] || '扫描';
    }
    定稿账本(r2.清单, 根目录);
    总.账本版本 = 云账['版本号'];
    return 总;
}

/* =====================================================================
 * 同步云端（角色分流）
 * ===================================================================== */
function 同步云端(根目录, 进度) {
    var s = 云端账本状态();
    if (!s.账) {
        if (s.坏) throw new Error('云端账本损坏（' + s.坏 + '）。请用校正内容ID。');
        return 首次初始化上传(根目录, 进度);
    }
    var 云账 = s.账;
    var 本机 = 读记事()['本机标识'];
    var 持权 = 查持权();
    if (进度) 进度('云端账本 v' + 云账['版本号'] + '（' + 云账['账名'] + '）·持上传权=[' + 持权 + ']·本机=[' + 本机 + ']');
    if (持权 === 本机) return 上传机同步(云账, 根目录, 进度);
    return 下载机镜像(云账, 根目录, 进度, 5);
}
function 上传机同步(云账, 根目录, 进度) {
    var r = 生本地账(根目录, 进度);
    var 清单 = r.清单;
    var 云代号集 = 列举代号();
    var t = 传新文件(清单, 根目录, 云代号集, 进度);
    if (t.失败.length) throw new Error('上传失败 ' + t.失败.length + ' 个：' + t.失败[0]);
    var 账包 = {
        '账名': '云账_' + 现在账名后缀(),
        '定稿时间': 现在时间串(),
        '根目录': 根目录,
        '清单': 清单,
        '文件数': 清单.length
    };
    var 新包 = 发布账本(账包, 进度);
    // 删云端孤儿：云端有、账本没有
    var 本代号集 = {};
    for (var i = 0; i < 清单.length; i++) if (清单[i]['终身代号']) 本代号集[清单[i]['终身代号']] = true;
    var 孤儿 = [];
    var 云键s = Object.keys(云代号集);
    for (var i = 0; i < 云键s.length; i++) if (!本代号集[云键s[i]]) 孤儿.push(文件库前缀 + 云键s[i]);
    if (孤儿.length) {
        if (进度) 进度('清理云端孤儿 ' + 孤儿.length + ' 个');
        var d = 批量删(孤儿, 进度);
        if (d.残留.length) throw new Error('孤儿清理有残留 ' + d.残留.length + ' 个');
    }
    痕迹落盘('同步(上传机) v' + 新包['版本号'] + ' 传' + t.传了 + ' 孤儿' + 孤儿.length);
    return { 角色: '上传机', 传了: t.传了, 重算: r.重算, 沿用: r.沿用, 孤儿清理: 孤儿.length, 账本版本: 新包['版本号'] };
}

/* =====================================================================
 * 申请上传权（零差异核验）
 * ===================================================================== */
function 申请上传权(根目录, 进度) {
    var s = 云端账本状态();
    if (!s.账) throw new Error('云端没有有效账本，无从对齐。先做同步（首次初始化）或校正。');
    var 云账 = s.账;
    if (进度) 进度('镜像核验：重扫本地 vs 云端 v' + 云账['版本号'] + '…');
    var r = 生本地账(根目录, 进度);
    var 本地清单 = r.清单;
    var 差异 = [];
    var 云按路径 = {};
    for (var i = 0; i < 云账['清单'].length; i++) 云按路径[云账['清单'][i]['文件名']] = 云账['清单'][i];
    var 本按路径 = {};
    for (var i = 0; i < 本地清单.length; i++) 本按路径[本地清单[i]['文件名']] = 本地清单[i];
    var 全路径 = {};
    var 键s = Object.keys(云按路径);
    for (var i = 0; i < 键s.length; i++) 全路径[键s[i]] = true;
    键s = Object.keys(本按路径);
    for (var i = 0; i < 键s.length; i++) 全路径[键s[i]] = true;
    var 路径s = Object.keys(全路径).sort(py比较);
    for (var i = 0; i < 路径s.length; i++) {
        var 云代号 = (云按路径[路径s[i]] || {})['终身代号'] || '';
        var 本代号 = (本按路径[路径s[i]] || {})['终身代号'] || '';
        if (云代号 !== 本代号) 差异.push(路径s[i] + '（云' + (云代号 || '无') + ' / 本' + (本代号 || '无') + '）');
    }
    if (差异.length) {
        throw new Error('镜像未对齐，' + 差异.length + ' 处差异（例：' + 差异[0] + '）。先同步镜像到零差异再申请。');
    }
    var 云代号集 = 列举代号();
    var 缺 = [];
    for (var i = 0; i < 本地清单.length; i++) {
        var 行 = 本地清单[i];
        if (行['类型'] === '文件' && 行['终身代号'] && !云代号集[行['终身代号']]) 缺.push(行['文件名']);
    }
    if (缺.length) throw new Error('文件库缺 ' + 缺.length + ' 个代号（例：' + 缺[0] + '），先同步上传。');
    登记持权(读记事()['本机标识']);
    if (进度) 进度('零差异核验通过，上传权已登记给 [' + 读记事()['本机标识'] + ']');
    痕迹落盘('申请上传权成功 v' + 云账['版本号']);
    return { 账本版本: 云账['版本号'], 差异: 0 };
}

/* =====================================================================
 * 校正内容ID（以本地为基准全量对齐云端）
 * ===================================================================== */
function 校正内容ID(根目录, 进度) {
    要求上传权(进度);
    if (进度) 进度('校正：重扫本地…');
    var r = 生本地账(根目录, 进度);
    var 清单 = r.清单;
    var 本代号集 = {};
    for (var i = 0; i < 清单.length; i++) if (清单[i]['终身代号']) 本代号集[清单[i]['终身代号']] = true;
    var 云代号集 = 列举代号();
    // 1) 缺则增（有失败即中止：账本不发、多余不删）
    var 传了 = 0;
    for (var i = 0; i < 清单.length; i++) {
        var 行 = 清单[i];
        if (行['类型'] === '空文件夹') continue;
        var 代号 = 行['终身代号'];
        if (!代号 || 云代号集[代号]) continue;
        try {
            上传文件(根目录 + '/' + 行['文件名'], 代号);
            云代号集[代号] = true;
            传了++;
            if (进度) 进度('补传 ' + 行['文件名']);
        } catch (e) {
            throw new Error('校正补传失败（中止：账本不发、多余不删）：' + 行['文件名'] + '：' + e);
        }
    }
    // 2) 重发账本（版本号+1；云端账本损坏也允许：从 v1 重发）
    var 账包 = {
        '账名': '云账_' + 现在账名后缀(),
        '定稿时间': 现在时间串(),
        '根目录': 根目录,
        '清单': 清单,
        '文件数': 清单.length
    };
    var 新包 = 发布账本(账包, 进度);
    // 3) 删云端多余
    var 多余 = [];
    var 云键s = Object.keys(云代号集);
    for (var i = 0; i < 云键s.length; i++) if (!本代号集[云键s[i]]) 多余.push(文件库前缀 + 云键s[i]);
    var 删了 = 0;
    if (多余.length) {
        if (进度) 进度('校正：删云端多余 ' + 多余.length + ' 个');
        var d = 批量删(多余, 进度);
        删了 = d.总;
        if (d.残留.length) throw new Error('校正删多余有残留 ' + d.残留.length + ' 个');
    }
    痕迹落盘('校正 v' + 新包['版本号'] + ' 传' + 传了 + ' 删' + 删了);
    return { 补传: 传了, 删除: 删了, 账本版本: 新包['版本号'], 文件数: 清单.length };
}

/* =====================================================================
 * 云端对账（纯对比）
 * ===================================================================== */
function 云端对账(根目录, 进度) {
    var s = 云端账本状态();
    var 持权 = 查持权();
    var 本机 = 读记事()['本机标识'];
    var 现账 = 现行账();
    var 备注 = [];
    if (持权) 备注.push('登记：持上传权=[' + 持权 + ']' + (持权 === 本机 ? '（本机）' : ''));
    try {
        var 版s = 历史版本列表();
        备注.push('账本历史 ' + 版s.length + ' 版');
    } catch (e) { }
    if (!s.账) {
        return { 云端: '空（' + (s.坏 || '无账本') + '）', 本地账: 现账 ? 现账['账名'] : '', 明细: [], 统计: {}, 备注: 备注 };
    }
    var 云账 = s.账;
    var r = 生本地账(根目录, 进度);
    var 本地清单 = r.清单;
    var 云代号集 = 列举代号();
    var 明细 = [];
    var 云按路径 = {};
    for (var i = 0; i < 云账['清单'].length; i++) 云按路径[云账['清单'][i]['文件名']] = 云账['清单'][i];
    var 本按路径 = {};
    for (var i = 0; i < 本地清单.length; i++) 本按路径[本地清单[i]['文件名']] = 本地清单[i];
    var 全路径 = {};
    var 键s = Object.keys(云按路径);
    for (var i = 0; i < 键s.length; i++) 全路径[键s[i]] = true;
    键s = Object.keys(本按路径);
    for (var i = 0; i < 键s.length; i++) 全路径[键s[i]] = true;
    var 路径s = Object.keys(全路径).sort(py比较);
    for (var i = 0; i < 路径s.length; i++) {
        var 云行 = 云按路径[路径s[i]] || null;
        var 本行 = 本按路径[路径s[i]] || null;
        var 状态 = 对账状态(云行, 本行);
        if (状态 === 'R2下载' && 云行 && 云行['终身代号'] && !云代号集[云行['终身代号']]) 状态 = 'R2下载（文件库缺，需上传）';
        明细.push({ '文件路径': 路径s[i], '状态': 状态, '云端代号': 云行 ? (云行['终身代号'] || '') : '', '本地代号': 本行 ? (本行['终身代号'] || '') : '' });
    }
    var 统计 = {};
    for (var i = 0; i < 明细.length; i++) 统计[明细[i]['状态']] = (统计[明细[i]['状态']] || 0) + 1;
    return {
        云端: 云账['账名'] + ' v' + 云账['版本号'] + '（' + 云账['定稿时间'] + '）',
        本地账: 现账 ? 现账['账名'] : '',
        明细: 明细,
        统计: 统计,
        备注: 备注,
        文件库代号数: Object.keys(云代号集).length
    };
}

/* =====================================================================
 * UI 层
 * ===================================================================== */
var ui线程忙 = false;
function UI_日志(文) {
    痕迹落盘(文);
    ui.run(function () {
        try {
            var c = id('日志框').findOnce();
            if (c) {
                var 现 = String(c.getText() || '');
                var 行s = (现 + 文 + '\n').split('\n');
                if (行s.length > 300) 行s = 行s.slice(行s.length - 300);
                c.setText(行s.join('\n'));
                c.scrollTo(0, 100000);
            }
        } catch (e) { }
    });
}
function UI_状态(文) {
    ui.run(function () {
        try {
            var c = id('状态行').findOnce();
            if (c) c.setText(文);
        } catch (e) { }
    });
}
function 后台跑(名字, 函数) {
    if (ui线程忙) { toastLog('上一轮还在跑，稍等'); return; }
    ui线程忙 = true;
    ui.run(function () {
        try { id('日志框').findOnce().setText(''); } catch (e) { }
    });
    UI_日志('—— ' + 名字 + ' 开始 ——');
    threads.start(function () {
        var 开始 = 现在毫秒();
        try {
            var 结果 = 函数(function (文) { UI_日志(String(文)); });
            var 耗 = ((现在毫秒() - 开始) / 1000).toFixed(2);
            UI_日志('—— ' + 名字 + ' 完成 ｜ 耗时 ' + 耗 + ' 秒 ——');
            if (结果) UI_日志(JSON.stringify(结果, null, 1));
        } catch (e) {
            UI_日志('【' + 名字 + ' 失败】' + e);
            痕迹落盘(名字 + ' 失败：' + e);
        } finally {
            ui线程忙 = false;
        }
    });
}

var ui布局 = (
    '<vertical padding="12" bg="#f5f6fa">' +
    '  <text text="同步内核手机版 · 单上传权模型" textSize="17" textStyle="bold" textColor="#222233"/>' +
    '  <text id="状态行" text="状态：就绪" textSize="12" textColor="#556" marginTop="6"/>' +
    '  <horizontal marginTop="10">' +
    '    <text text="同步根目录" textSize="13" textColor="#445" gravity="center_vertical"/>' +
    '    <input id="路径框" textSize="13" marginLeft="8" layout_weight="1" hint="/storage/emulated/0/同步内容"/>' +
    '  </horizontal>' +
    '  <horizontal marginTop="8" bg="#ffffff" padding="8" elevation="1">' +
    '    <button id="生账钮" text="生本地账" layout_weight="1" style="Widget.AppCompat.Button.Colored" backgroundTint="#2f5e8f"/>' +
    '    <button id="同步钮" text="同步" layout_weight="1" marginLeft="6" style="Widget.AppCompat.Button.Colored" backgroundTint="#8a5a2f"/>' +
    '  </horizontal>' +
    '  <horizontal marginTop="6" bg="#ffffff" padding="8" elevation="1">' +
    '    <button id="申权钮" text="申请上传权" layout_weight="1" style="Widget.AppCompat.Button.Colored" backgroundTint="#2f7d5c"/>' +
    '    <button id="校正钮" text="校正内容ID" layout_weight="1" marginLeft="6" style="Widget.AppCompat.Button.Colored" backgroundTint="#8f2f5e"/>' +
    '  </horizontal>' +
    '  <button id="对账钮" text="云端对账（纯对比）" marginTop="6" style="Widget.AppCompat.Button.Colored" backgroundTint="#4a4a6a"/>' +
    '  <scroll marginTop="8" layout_weight="1">' +
    '    <text id="日志框" textSize="11" textColor="#333" fontFamily="monospace"/>' +
    '  </scroll>' +
    '</vertical>'
);

function 取根目录() {
    var 记 = 读记事();
    var 输入 = String(ui.路径框.getText() || '').replace(/^\s+|\s+$/g, '');
    var 根 = 输入 || 记['同步根目录'];
    if (!存在(根)) throw new Error('同步根目录不存在：' + 根 + '（可先在记事里改或输框里填）');
    return 根;
}

function 本体主() {
    ui.layout(ui布局);
    var 记 = 读记事();
    ui.run(function () {
        try { ui.路径框.setText(记['同步根目录'] || ''); } catch (e) { }
    });
    UI_状态('本机标识：' + 记['本机标识'] + ' ｜ 环境就绪');
    痕迹落盘('启动 v' + 本体版本 + '（底座' + 底座版本 + '）本机标识=' + 记['本机标识']);

    function 拿根() {
        try { return { 根: 取根目录() }; }
        catch (e) { toastLog(String(e)); return { 错: String(e) }; }
    }

    id('生账钮').on('click', function () {
        var g = 拿根(); if (g.错) return;
        后台跑('生本地账', function (进度) {
            var r = 生本地账(g.根, 进度);
            记['同步根目录'] = g.根; 写记事(记);
            UI_状态('本地账：' + r.清单.length + ' 行（重算' + r.重算 + ' 沿用' + r.沿用 + '）');
            return { 文件数: r.清单.length, 重算: r.重算, 沿用: r.沿用, 账本: r.落点 };
        });
    });
    id('同步钮').on('click', function () {
        var g = 拿根(); if (g.错) return;
        后台跑('同步云端', function (进度) {
            var r = 同步云端(g.根, 进度);
            UI_状态('同步完成：' + JSON.stringify(r).slice(0, 120));
            return r;
        });
    });
    id('申权钮').on('click', function () {
        var g = 拿根(); if (g.错) return;
        后台跑('申请上传权', function (进度) {
            var r = 申请上传权(g.根, 进度);
            UI_状态('上传权已在本机（v' + r.账本版本 + '）');
            return r;
        });
    });
    id('校正钮').on('click', function () {
        var g = 拿根(); if (g.错) return;
        后台跑('校正内容ID', function (进度) {
            var r = 校正内容ID(g.根, 进度);
            UI_状态('校正完成：v' + r.账本版本);
            return r;
        });
    });
    id('对账钮').on('click', function () {
        var g = 拿根(); if (g.错) return;
        后台跑('云端对账', function (进度) {
            var r = 云端对账(g.根, 进度);
            UI_状态('对账：' + JSON.stringify(r.统计).slice(0, 100));
            return r;
        });
    });
}

/* =====================================================================
 * 启动：底座调度（热更优先，坏版自愈，内置兜底）
 * ===================================================================== */
if (运行环境 === '手机') {
    底座_启动();
} else {
    // 电脑 node 环境：只暴露核心，不跑 UI
    if (typeof module !== 'undefined' && module.exports) {
        module.exports = {
            规范JSON: 规范JSON, PY字符串: PY字符串, py比较: py比较,
            账本内容MD5: 账本内容MD5, 可沿用: 可沿用, 空夹行: 空夹行, 文件行: 文件行,
            清单对比: 清单对比, 镜像动作: 镜像动作, 本地多出动作: 本地多出动作,
            对账状态: 对账状态, 删除刹车: 删除刹车, 终身代号: 终身代号,
            严格编码: 严格编码, 规范查询串: 规范查询串, 签名构造: 签名构造,
            十六: 十六, 取字节: 取字节, 字节SHA256: 字节SHA256, HMAC字节: HMAC字节,
            时间串: 时间串, 时间戳秒: 时间戳秒
        };
    }
}
