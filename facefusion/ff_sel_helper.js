"ui";

/**
 * ============================================================
 * FF选图助手  v1.59   （安卓 / AutoX.js v7，狐狸助手可跑）
 * ------------------------------------------------------------
 * 来源：复制《看图器上传助手》v1.58 为底子改造而来（底子是老板现役资产，
 *       一字未动），新文件独立成项目。
 * 用途：手机端浏览【电脑】的文件夹、看电脑文件的缩略图/原图，
 *       把图片/视频勾选进电脑端 FaceFusion 素材库（分「参考图」「目标」两类）。
 * 对端：电脑端服务 = FaceFusion纯Py版5.5\程序\手机服务.pyw（常驻在线）。
 * 通道：PieSocket 双线常连（WS4主 / WS5备），频道 ffpanel2026，
 *       收发同一 FOX 帧封装；断线各自 5s→300s 退避重连；
 *       全程静默不发业务心跳（只留 OkHttp 协议级 ping 15 分钟）。
 * 帧格式：53字符头『【FOXID:<14位时间戳+8位随机><10位软件号>=cut(NNN/MMM)】』
 *       mid=头[7:29]、发送者=头[29:39]、段号=头[44:47]、总段=头[48:51]；
 *       单段正文≤65479字节（UTF-8边界切）、最多999段、段间0.2s；
 *       多段按 发送者|mid 重组、60秒空闲硬超时；中继回显丢自己；
 *       同一条消息双线各到一份，按 发送者|mid 去重只处理一次。
 * 指令（JSON正文）：hello{n}↔st{v:'ok',n} 严格握手 / dir / thb / th /
 *       orig↔og / pick{kind,p,f,on}↔st{ok,ref,tgt}+lib广播 / lib{ref,tgt}。
 * 界面：两个分页「选图」「素材库」；竖屏暗色；全程静默（无声音无震动），
 *       有回执才动 UI。
 * 版本：1.59（2026-12-16 首版，自底子 1.58 复制改造）
 * ============================================================
 */

var APP_VERSION = "1.59";   // v1.59：自《看图器上传助手》v1.58 复制改造为 FF选图助手——①通道改 FaceFusion 双线（WS4主/WS5备，频道 ffpanel2026），FOX 帧同构、新增多段组帧/重组/去重；②指令集改 hello/dir/thb/th/orig/pick/lib；③分页改「选图」「素材库」两个，原图片/文件/答题三页与本地相册/快传/拍照整块移除；④设备身份独立 storages("ff_sel_helper")；⑤电脑目录浏览+缩略图墙+原图预览+素材库勾选（参/目两类）

// ===== 通道常量（与电脑端 手机服务.pyw 逐字钉死，一字不能差）=====
var FF频道 = "ffpanel2026";
var WS_URLS = {
    ws4: "wss://s21218.nyc1.piesocket.com/v3/ffpanel2026?api_key=YzvWDXBuBLpgMN8TUueq3iMBJQLTTeRs6KPjzoOW",
    ws5: "wss://free.blr2.piesocket.com/v3/ffpanel2026?api_key=D7DVUlYxjSQNoaMkJO8kpseedx1suI76E6vzHBDe"
};
var FOX_MAX = 65479;          // 单段正文上限（字节）
var FOX_MAX_SEG = 999;        // 分段上限
var FOX_SEG_MS = 200;         // 段间隔
var FOX_IDLE_MS = 60000;      // 多段重组空闲硬超时

// ===== 本机设置（独立 storages，不与现役看图器助手共用任何键）=====
var 存 = null;
try { if (typeof storages !== "undefined") 存 = storages.create("ff_sel_helper"); } catch (e) {}
if (!存) 存 = { get: function (k, d) { return d; }, put: function () {} };

var 设备ID = String(存.get("设备ID", "") || "");
if (!/^\d{10}$/.test(设备ID)) {
    设备ID = "";
    for (var _i = 0; _i < 10; _i++) 设备ID += String(Math.floor(Math.random() * 10));
    if (设备ID.charAt(0) === "0") 设备ID = "1" + 设备ID.substring(1);
    存.put("设备ID", 设备ID);
}
var 设备名 = "";
try { 设备名 = String(device.model || "").replace(/\s+/g, ""); } catch (e) {}
if (!设备名) 设备名 = "手机" + 设备ID.slice(-4);
var 优先线 = (存.get("优先线", "ws4") === "ws5") ? "ws5" : "ws4";   // 发送优先走哪条线（设置页可切）

// ===== 痕迹 / 日志（06 规范：不进项目文件夹）=====
var 痕迹目录 = "/storage/emulated/0/脚本/痕迹/软件痕迹/FF选图助手";
var 日志文件 = 痕迹目录 + "/运行日志.txt";
try { if (typeof files !== "undefined") files.ensureDir(痕迹目录 + "/"); } catch (e) {}
try { if (typeof files !== "undefined" && !files.exists(日志文件))
    files.write(日志文件, "== FF选图助手 v" + APP_VERSION + " 日志 ==\n"); } catch (e) {}

function 补零(n) { return (n < 10 ? "0" : "") + n; }
function 现在() {
    var d = new Date();
    return d.getFullYear() + "-" + 补零(d.getMonth() + 1) + "-" + 补零(d.getDate()) + " " +
        补零(d.getHours()) + ":" + 补零(d.getMinutes()) + ":" + 补零(d.getSeconds());
}
function 时间戳十四位() {
    var d = new Date();
    return "" + d.getFullYear() + 补零(d.getMonth() + 1) + 补零(d.getDate()) +
        补零(d.getHours()) + 补零(d.getMinutes()) + 补零(d.getSeconds());
}
function 随机八位() {
    var c = "abcdefghijklmnopqrstuvwxyz", s = "";
    for (var i = 0; i < 8; i++) s += c.charAt(Math.floor(Math.random() * c.length));
    return s;
}
function p3(n) { var s = String(n); while (s.length < 3) s = "0" + s; return s; }
function 记日志(s) {
    var 行 = "[" + 现在() + "] " + s;
    try { console.log(行); } catch (e) {}
    try { if (typeof files !== "undefined") files.append(日志文件, 行 + "\n"); } catch (e2) {}
}
function 歇(ms) { try { sleep(ms); } catch (e) { try { java.lang.Thread.sleep(ms); } catch (e2) {} } }
function 密度() {
    try { return context.getResources().getDisplayMetrics().density || 2.625; } catch (e) { return 2.625; }
}
function dp(n) { return Math.round(n * 密度()); }
function 屏宽() {
    try { return context.getResources().getDisplayMetrics().widthPixels; } catch (e) { return 1080; }
}

// ============================================================
// 一、纯协议函数（可在 Node 里单测）
// ============================================================
// ---- UTF-8 纯 JS 编解码（Rhino/Node 同构，不依赖 Java）----
function utf8字节(s) {
    var 出 = [];
    for (var i = 0; i < s.length; i++) {
        var c = s.charCodeAt(i);
        if (c < 0x80) 出.push(c);
        else if (c < 0x800) { 出.push(0xC0 | (c >> 6), 0x80 | (c & 63)); }
        else if (c >= 0xD800 && c <= 0xDBFF && i + 1 < s.length) {
            var c2 = s.charCodeAt(i + 1);
            if (c2 >= 0xDC00 && c2 <= 0xDFFF) {
                var cp = 0x10000 + ((c - 0xD800) << 10) + (c2 - 0xDC00);
                出.push(0xF0 | (cp >> 18), 0x80 | ((cp >> 12) & 63), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63));
                i++;
            } else 出.push(0xEF, 0xBF, 0xBD);   // 孤立高位代理 → U+FFFD
        }
        else if (c >= 0xD800 && c <= 0xDFFF) 出.push(0xEF, 0xBF, 0xBD);
        else 出.push(0xE0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    }
    return 出;
}
function 字节文本(b, 起, 止) {
    var s = "", i = (起 || 0), end = (止 == null ? b.length : 止);
    while (i < end) {
        var c = b[i];
        if (c < 0x80) { s += String.fromCharCode(c); i++; }
        else if ((c & 0xE0) === 0xC0) { s += String.fromCharCode(((c & 31) << 6) | (b[i + 1] & 63)); i += 2; }
        else if ((c & 0xF0) === 0xE0) { s += String.fromCharCode(((c & 15) << 12) | ((b[i + 1] & 63) << 6) | (b[i + 2] & 63)); i += 3; }
        else {
            var cp = ((c & 7) << 18) | ((b[i + 1] & 63) << 12) | ((b[i + 2] & 63) << 6) | (b[i + 3] & 63);
            cp -= 0x10000;
            s += String.fromCharCode(0xD800 + (cp >> 10), 0xDC00 + (cp & 1023));
            i += 4;
        }
    }
    return s;
}
function 字节长(s) { return utf8字节(String(s)).length; }

// ---- FOX 组帧：按 UTF-8 边界切段，每段一个完整帧 ----
function FOX切段(正文) {
    正文 = String(正文);
    var b = utf8字节(正文);
    if (b.length <= FOX_MAX) return [正文];
    var 出 = [], i = 0;
    while (i < b.length) {
        var 端 = Math.min(i + FOX_MAX, b.length);
        while (端 < b.length && (b[端] & 0xC0) === 0x80) 端--;   // 回退到字符边界
        if (端 <= i) 端 = i + FOX_MAX;                          // 理论到不了，防死循环
        出.push(字节文本(b, i, 端));
        i = 端;
    }
    return 出;
}
function FOX帧段(正文, mid, 序, 总段) {
    if (mid.length !== 22) throw new Error("FOX mid 必须是 22 位");
    return "【FOXID:" + mid + 设备ID + "=cut(" + p3(序) + "/" + p3(总段) + ")】" + 正文;
}
function FOX组帧(正文) {
    var 段s = FOX切段(正文);
    if (段s.length > FOX_MAX_SEG) throw new Error("正文过长（" + 段s.length + " 段）");
    var mid = 时间戳十四位() + 随机八位();
    var 帧 = [];
    for (var i = 0; i < 段s.length; i++) 帧.push(FOX帧段(段s[i], mid, i + 1, 段s.length));
    return { mid: mid, 帧: 帧 };
}

// ---- FOX 解帧 ----
function 解FOX(文本) {
    文本 = String(文本 || "");
    if (文本.indexOf("【FOXID:") !== 0 || 文本.length < 53) return null;
    var m = 文本.match(/^【FOXID:(\d{14})([a-z]{8})(\d{10})=cut\((\d{3})\/(\d{3})\)】/);
    if (!m) return null;
    return { mid: m[1] + m[2], from: m[3], idx: parseInt(m[4], 10), total: parseInt(m[5], 10),
             正文: 文本.substring(53) };
}

// ---- 多段重组（按 发送者|mid 聚合，60秒空闲硬超时，乱序可拼）----
var 段缓存 = {};
function 段收(p) {
    var now = Date.now(), k;
    for (k in 段缓存) if (now - 段缓存[k].ts > FOX_IDLE_MS) delete 段缓存[k];
    var 键 = p.from + "|" + p.mid;
    var 段 = 段缓存[键];
    if (!段) 段 = 段缓存[键] = { n: p.total, 件: {}, ts: now };
    段.件[p.idx] = p.正文;
    段.ts = now;
    var 有 = 0;
    for (k in 段.件) 有++;
    if (有 < 段.n) return null;
    delete 段缓存[键];
    var 全 = "";
    for (var i = 1; i <= 段.n; i++) {
        if (typeof 段.件[i] !== "string") return null;
        全 += 段.件[i];
    }
    return 全;
}

// ---- 路径工具（与电脑端/网页端对齐：\ / 统一、小写对账键）----
function normKey(s) {
    return String(s == null ? "" : s).replace(/\\/g, "/")
        .replace(/\/{2,}/g, "/").replace(/\/+$/, "").toLowerCase();
}
function joinPath(dir, name) { return dir ? dir + "/" + name : name; }
function fullPath(p, f) { return normKey(joinPath(p, f)); }
function 路名(p) { var s = String(p || "").replace(/\\/g, "/").replace(/\/+$/, ""); return s.substring(s.lastIndexOf("/") + 1) || s; }
function 父目录(p) { var i = String(p || "").lastIndexOf("/"); return i < 0 ? "" : String(p).slice(0, i); }

// ---- 指令构造（node 可断言字段）----
function 造hello(n) { return { t: "hello", n: n }; }
function 造dir(p) { return { t: "dir", p: String(p || "") }; }
function 造thb(p) { return { t: "thb", p: String(p || "") }; }
function 造orig(p, f) { return { t: "orig", p: String(p || ""), f: String(f || "") }; }
function 造pick(kind, p, f, on) { return { t: "pick", kind: kind, p: String(p || ""), f: String(f || ""), on: !!on }; }
function 造lib() { return { t: "lib" }; }

// ============================================================
// 二、WS 双线（WS4主 / WS5备，各一条 OkHttp 连接，断线各自退避重连）
// ============================================================
var 线表 = {
    ws4: { 名: "ws4", 地址: WS_URLS.ws4, 客户: null, 连: null, 就绪: false, 正在连: false,
           代: 0, 退避: 5000, 定时: null, nonce: null, acked: false },
    ws5: { 名: "ws5", 地址: WS_URLS.ws5, 客户: null, 连: null, 就绪: false, 正在连: false,
           代: 0, 退避: 5000, 定时: null, nonce: null, acked: false }
};
var 握手完成 = false;
var 已见mid = {};               // 发送者|mid -> 时刻（双线广播同一条消息只处理一次）
var 已见清扫刻 = 0;

function 界面跑(fn) {
    try { if (ui && ui.run) { ui.run(fn); return; } } catch (e) {}
    try { fn(); } catch (e2) {}
}
function 发原文(线名, s) {
    var 线 = 线表[线名];
    try { return !!(线 && 线.就绪 && 线.连 && 线.连.send(String(s))); } catch (e) { return false; }
}
// 发指令：默认走优先线；优先线没就绪就落另一条（总有一条常连）
function 发指令经线(线名, o) {
    var 组;
    try { 组 = FOX组帧(JSON.stringify(o)); } catch (e) { 记日志("组帧失败：" + e); return false; }
    if (!发原文(线名, 组.帧[0])) return false;
    if (组.帧.length > 1) {
        threads.start(function () {
            for (var i = 1; i < 组.帧.length; i++) {
                歇(FOX_SEG_MS);
                if (!发原文(线名, 组.帧[i])) return;
            }
        });
    }
    return true;
}
function 发指令(o) {
    var 名 = (线表[优先线] && 线表[优先线].就绪) ? 优先线 :
             (线表.ws4.就绪 ? "ws4" : (线表.ws5.就绪 ? "ws5" : ""));
    if (!名) return false;
    return 发指令经线(名, o);
}
// 握手必须指定线路发（回执 st{n} 按线路 nonce 对号）
function 发握手(名) {
    var 线 = 线表[名];
    if (!线.就绪 || 线.acked) return;
    if (线.nonce == null) 线.nonce = Math.floor(Math.random() * 1e9);
    发指令经线(名, 造hello(线.nonce));
    setTimeout(function () {
        if (线.acked || !线.就绪) return;
        发握手(名);                  // 没应答就继续敲门（同 nonce）
    }, 5000);
}
function 标记握手(名) {
    var 线 = 线表[名];
    if (线.acked) return;
    线.acked = true;
    记日志("握手成功（" + 名 + "，电脑端在线）");
    if (!握手完成) {
        握手完成 = true;
        发指令(造lib());
        要目录(当前目录);
    }
    更新点();
}
function 更新点() {
    界面跑(function () {
        try { ui.dot4.setTextColor(android.graphics.Color.parseColor(线表.ws4.acked ? "#FF4CAF50" : (线表.ws4.就绪 ? "#FFFFB300" : "#FFEF5350"))); } catch (e) {}
        try { ui.dot5.setTextColor(android.graphics.Color.parseColor(线表.ws5.acked ? "#FF4CAF50" : (线表.ws5.就绪 ? "#FFFFB300" : "#FFEF5350"))); } catch (e2) {}
    });
}
function 排重连(名) {
    var 线 = 线表[名];
    if (线.定时) return;
    var 等 = 线.退避;
    线.退避 = Math.min(300000, 线.退避 * 2);
    线.定时 = setTimeout(function () { 线.定时 = null; 连线(名); }, 等);
}
function 连线(名) {
    var 线 = 线表[名];
    if (线.就绪 || 线.正在连) return;
    var 代 = ++线.代;
    线.正在连 = true;
    线.acked = false; 线.nonce = null;
    更新点();
    try {
        线.客户 = new Packages.okhttp3.OkHttpClient.Builder()
            .retryOnConnectionFailure(true)
            .readTimeout(0, java.util.concurrent.TimeUnit.MILLISECONDS)
            .pingInterval(900, java.util.concurrent.TimeUnit.SECONDS)   // 仅协议级 ping，不发业务心跳
            .build();
        var 请求 = new Packages.okhttp3.Request.Builder().url(线.地址).build();
        var 监听 = new Packages.okhttp3.WebSocketListener({
            onOpen: function (ws, resp) {
                if (代 !== 线.代) { try { ws.close(1000, "old"); } catch (e) {} return; }
                线.连 = ws; 线.就绪 = true; 线.正在连 = false;
                线.退避 = 5000;
                记日志("WS" + (名 === "ws4" ? "4" : "5") + " 已连接（" + FF频道 + "）");
                更新点();
                发握手(名);
            },
            onMessage: function (ws, text) {
                if (代 !== 线.代) return;
                try { 处理原文(名, String(text)); } catch (e) {}
            },
            onClosed: function (ws, code, reason) {
                if (代 !== 线.代) return;
                线.就绪 = false; 线.正在连 = false; 线.连 = null; 线.acked = false; 线.nonce = null;
                记日志("WS" + (名 === "ws4" ? "4" : "5") + " 断开 " + code);
                更新点();
                排重连(名);
            },
            onFailure: function (ws, t, resp) {
                if (代 !== 线.代) return;
                线.就绪 = false; 线.正在连 = false; 线.连 = null; 线.acked = false; 线.nonce = null;
                记日志("WS" + (名 === "ws4" ? "4" : "5") + " 失败：" + t);
                更新点();
                排重连(名);
            }
        });
        线.连 = 线.客户.newWebSocket(请求, 监听);
    } catch (e) {
        线.就绪 = false; 线.正在连 = false; 线.连 = null;
        记日志("WS" + (名 === "ws4" ? "4" : "5") + " 异常：" + e);
        更新点();
        排重连(名);
    }
}
function 断开全部() {
    for (var 名 in 线表) {
        var 线 = 线表[名];
        线.代++;
        线.就绪 = false; 线.正在连 = false; 线.acked = false;
        if (线.定时) { try { clearTimeout(线.定时); } catch (e) {} 线.定时 = null; }
        try { if (线.连) 线.连.close(1000, "bye"); } catch (e2) {}
        try { if (线.客户) 线.客户.dispatcher().cancelAll(); } catch (e3) {}
        线.连 = null; 线.客户 = null;
    }
    更新点();
}

// ============================================================
// 三、收侧分发（解帧→回显→重组→去重→JSON→处理）
// ============================================================
function 处理原文(线名, 文本) {
    var p = 解FOX(文本);
    if (!p) return;
    if (String(p.from) === String(设备ID)) return;   // 中继回显自己——丢
    var 正文;
    if (p.total <= 1) 正文 = p.正文;
    else { 正文 = 段收(p); if (正文 == null) return; }   // 多段没拼齐/没等到的帧先缓存，不丢不匹配
    var 键 = p.from + "|" + p.mid;
    var now = Date.now();
    if (now - 已见清扫刻 > 120000) {                  // 双线广播去重（键 2 分钟过期）
        已见清扫刻 = now;
        for (var k in 已见mid) if (now - 已见mid[k] > 120000) delete 已见mid[k];
    }
    if (已见mid[键]) return;
    已见mid[键] = now;
    var o = null;
    try { o = JSON.parse(正文); } catch (e) { return; }
    if (!o || typeof o !== "object") return;
    处理消息(o, 线名);
}
function 处理消息(m, 线名) {
    var t = String(m.t || "");
    if (t === "st") {
        if (m.n != null) {                            // 严格握手：n 必须是我发的 nonce
            var 命中 = false;
            for (var 名 in 线表) {
                var 线 = 线表[名];
                if (线.nonce != null && Number(m.n) === 线.nonce && String(m.v) === "ok") { 标记握手(名); 命中 = true; }
            }
            if (!命中 && m.v === "err") 顶条闪("电脑端应答异常：" + String(m.msg || ""));
            return;
        }
        if (m.ok === 1) {                             // pick 回执：更新计数
            if (typeof m.ref === "number") 计数参 = m.ref;
            if (typeof m.tgt === "number") 计数目 = m.tgt;
            更新计数();
            return;
        }
        if (m.ok === 0 || m.v === "err") { 顶条闪("电脑：" + String(m.msg || "操作失败")); return; }
        return;
    }
    if (t === "lib") { 存库(m); return; }
    if (t === "dir") { 画目录(m); return; }
    if (t === "thb") { 应用批量缩略(m); return; }
    if (t === "th") { 应用单缩略(m); return; }
    if (t === "og") { 看远端图(m); return; }
}

// ============================================================
// 四、素材库状态（lib 对账）
// ============================================================
var 库ref = [], 库tgt = [];       // [{p,f,path,键}]
var 计数参 = 0, 计数目 = 0;
function split路径(s) {
    var t = String(s || "").replace(/\\/g, "/");
    var i = t.lastIndexOf("/");
    return { p: i < 0 ? "" : t.slice(0, i), f: t.slice(i + 1) };
}
function 规整库(arr) {
    var 出 = [];
    var 列 = (arr && arr.length) ? arr : [];
    for (var i = 0; i < 列.length; i++) {
        var it = 列[i];
        if (it == null) continue;
        if (typeof it === "string") {
            if (!it) continue;
            var sp = split路径(it);
            出.push({ p: sp.p, f: sp.f, path: it, 键: normKey(it) });
        } else if (typeof it === "object" && it.f) {
            var p = String(it.p || ""), f = String(it.f);
            出.push({ p: p, f: f, path: joinPath(p, f), 键: fullPath(p, f) });
        }
    }
    return 出;
}
function 存库(m) {
    库ref = 规整库(m.ref);
    库tgt = 规整库(m.tgt);
    计数参 = 库ref.length;
    计数目 = 库tgt.length;
    更新计数();
    画素材库页();
    刷新所有徽();
    记日志("素材库对账：参 " + 计数参 + " / 目 " + 计数目);
}
function 在库(kind, p, f) {
    var 键 = fullPath(p, f), 列 = (kind === "ref") ? 库ref : 库tgt;
    for (var i = 0; i < 列.length; i++) if (列[i].键 === 键) return true;
    return false;
}

// ============================================================
// 五、目录浏览（选图页）
// ============================================================
var 当前目录 = "";               // "" = 根 = 盘符列表
var 目录数据 = { folders: [], imgs: [], vids: [], trunc: 0 };
var 格表 = {};                  // 键(p|f) -> {框, iv, 参, 目, p, f, vid}
function 要目录(p) {
    var ok = 发指令(造dir(p));
    if (!ok) 顶条闪("还没连上电脑端，稍后再试");
    return ok;
}
function 画目录(m) {
    if (!Array.isArray(m.folders)) return;
    当前目录 = String(m.p || "");
    目录数据 = { folders: m.folders, imgs: m.imgs || [], vids: m.vids || [], trunc: m.trunc ? 1 : 0 };
    建目录页();
    if (当前目录 && 目录数据.imgs.length) 发指令(造thb(当前目录));   // 进目录后批量要缩略图
}
function 清空网格() {
    try { ui.gridList.removeAllViews(); } catch (e) {}
    格表 = {};
    try { ui.gridScroll.scrollTo(0, 0); } catch (e2) {}
}
function 弹窗行(容器, 文本, 点击, 色字) {
    try {
        var 行 = new android.widget.TextView(context);
        行.setText(文本);
        行.setTextSize(13);
        行.setTextColor(android.graphics.Color.parseColor(色字 || "#FFFFFFFF"));
        行.setGravity(android.view.Gravity.CENTER_VERTICAL | android.view.Gravity.LEFT);
        行.setPadding(dp(12), 0, dp(8), 0);
        行.setLayoutParams(new android.widget.LinearLayout.LayoutParams(
            android.widget.LinearLayout.LayoutParams.MATCH_PARENT, dp(42)));
        行.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
            onClick: function () { try { 点击(); } catch (e) { 记日志("行点击异常：" + e); } }
        }));
        容器.addView(行);
    } catch (e) { 记日志("弹窗行构建异常：" + e); }
}
var 格边 = 0, 列数 = 3;
function 建目录页() {
    清空网格();
    try { ui.pathText.setText(当前目录 || "/（根目录：盘符列表）"); } catch (e) {}
    // 文件夹：列表行（📁）
    for (var i = 0; i < 目录数据.folders.length; i++) {
        (function (名) {
            弹窗行(ui.gridList, "📁 " + 名, function () { 要目录(joinPath(当前目录, 名)); });
        })(String(目录数据.folders[i]));
    }
    if (!目录数据.folders.length && !目录数据.imgs.length && !目录数据.vids.length)
        弹窗行(ui.gridList, "（这个文件夹里没有子文件夹、图片或视频）", function () {}, "#FF8A8F98");
    // 图片/视频：缩略图墙
    var 项s = [];
    for (var a = 0; a < 目录数据.imgs.length; a++) 项s.push({ f: String(目录数据.imgs[a]), vid: false });
    for (var b = 0; b < 目录数据.vids.length; b++) 项s.push({ f: String(目录数据.vids[b]), vid: true });
    格边 = Math.floor((屏宽() - dp(16)) / 列数);
    var 行 = null;
    for (var c = 0; c < 项s.length; c++) {
        var 在行 = c % 列数;
        if (在行 === 0) {
            行 = new android.widget.LinearLayout(context);
            行.setOrientation(0);
            行.setLayoutParams(new android.widget.LinearLayout.LayoutParams(-1, -2));
            ui.gridList.addView(行);
        }
        var g = null;
        try { g = 造格(项s[c]); }
        catch (eG) { try { 记日志("造格异常[" + c + "]：" + eG); } catch (e2) {} continue; }
        if (!g) continue;
        行.addView(g.框);
        if (在行 === 列数 - 1 || c === 项s.length - 1) {
            var 缺 = 列数 - (在行 + 1);
            for (var q = 0; q < 缺; q++) {
                var 空 = new android.view.View(context);
                var lp空 = new android.widget.LinearLayout.LayoutParams(格边, 格边);
                lp空.setMargins(dp(2), dp(2), dp(2), dp(2));
                空.setLayoutParams(lp空);
                行.addView(空);
            }
        }
    }
    if (目录数据.trunc) 顶条闪("目录条目太多，电脑端只回了前 800 条");
    更新状态栏();
}
function 造格(项) {
    var 键 = fullPath(当前目录, 项.f);
    var 框 = new android.widget.LinearLayout(context);   // 竖向：方图 + 底部两个勾选钮
    框.setOrientation(1);
    var lp = new android.widget.LinearLayout.LayoutParams(格边, -2);
    lp.setMargins(dp(2), dp(2), dp(2), dp(2));
    框.setLayoutParams(lp);
    var 面 = new android.widget.FrameLayout(context);
    面.setLayoutParams(new android.widget.LinearLayout.LayoutParams(格边, 格边));
    框.addView(面);
    var iv = new android.widget.ImageView(context);
    iv.setLayoutParams(new android.widget.FrameLayout.LayoutParams(-1, -1));
    iv.setScaleType(android.widget.ImageView.ScaleType.CENTER_CROP);
    iv.setBackgroundColor(0xFF1A1C20 | 0);   // ★ 8位色值必须 |0（Rhino 转 Java 整型）
    if (项.vid) {
        iv.setVisibility(8);
        var 播 = new android.widget.TextView(context);
        播.setLayoutParams(new android.widget.FrameLayout.LayoutParams(-1, -1));
        播.setGravity(android.view.Gravity.CENTER);
        播.setText("▶");
        播.setTextSize(30);
        播.setTextColor(0xFFEEEEEE | 0);
        播.setBackgroundColor(0xFF22262C | 0);
        面.addView(播);
    }
    面.addView(iv);
    var 名标 = new android.widget.TextView(context);
    var lp名 = new android.widget.FrameLayout.LayoutParams(-2, -2);
    lp名.gravity = android.view.Gravity.BOTTOM | android.view.Gravity.LEFT;
    名标.setLayoutParams(lp名);
    名标.setText(项.f);
    名标.setTextSize(9);
    名标.setTextColor(0xFFCCCCCC | 0);
    名标.setSingleLine(true);
    try { 名标.setEllipsize(android.text.TextUtils.TruncateAt.MIDDLE); } catch (e) {}
    名标.setBackgroundColor(0x99000000 | 0);
    名标.setPadding(dp(3), 0, dp(3), 0);
    面.addView(名标);
    // 底部两个勾选钮：参 / 目（竖排在方图下面）
    var 钮行 = new android.widget.LinearLayout(context);
    var lp钮 = new android.widget.LinearLayout.LayoutParams(格边, dp(30));
    钮行.setOrientation(0);
    钮行.setLayoutParams(lp钮);
    var 参 = 钮造("参", "ref", 当前目录, 项.f, 键, 项.vid);
    var 目 = 钮造("目", "tgt", 当前目录, 项.f, 键, 项.vid);
    钮行.addView(参.钮);
    钮行.addView(目.钮);
    框.addView(钮行);
    // 点图面：图片看原图（视频只提示）
    var 点听 = new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function (v) {
            if (项.vid) { 顶条闪("视频不支持预览，可用下方按钮勾选入库"); return; }
            要原图(当前目录, 项.f);
        }
    });
    iv.setOnClickListener(点听);
    var g = { 框: 框, iv: iv, 参: 参, 目: 目, p: 当前目录, f: 项.f, vid: 项.vid };
    格表[键] = g;
    刷徽(g);
    return g;
}
function 钮造(字, kind, p, f, 键, vid) {
    var 钮 = new android.widget.TextView(context);
    var lp = new android.widget.LinearLayout.LayoutParams(0, -1, 1);
    lp.setMargins(dp(1), 0, dp(1), 0);
    钮.setLayoutParams(lp);
    钮.setGravity(android.view.Gravity.CENTER);
    钮.setTextSize(12);
    钮.setTextColor(0xFFFFFFFF | 0);
    钮.setText(字);
    var g = { 钮: 钮, kind: kind, p: p, f: f, 键: 键 };
    钮.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function (v) { 切勾选(kind, p, f); }
    }));
    return g;
}
function 刷徽(g) {
    try {
        var 在参 = 在库("ref", g.p, g.f), 在目 = 在库("tgt", g.p, g.f);
        圆角(g.参.钮, 在参 ? 0xFF2E7D32 : 0xFF2A2D33, 6);
        圆角(g.目.钮, 在目 ? 0xFF2E7D32 : 0xFF2A2D33, 6);
        g.参.钮.setText(在参 ? "参✓" : "参");
        g.目.钮.setText(在目 ? "目✓" : "目");
    } catch (e) {}
}
function 刷新所有徽() { for (var k in 格表) { try { 刷徽(格表[k]); } catch (e) {} } }
function 切勾选(kind, p, f) {
    if (!握手完成) { 顶条闪("还没跟电脑端握手，稍候再点"); return; }
    var 已 = 在库(kind, p, f);
    var on = !已;
    var ok = 发指令(造pick(kind, p, f, on));
    if (!ok) { 顶条闪("没发出去（WS 未连），再点一次试试"); return; }
    // 乐观先亮，电脑回执 st{ref,tgt} + lib 广播随后对账纠正
    if (on) {
        var 表 = (kind === "ref") ? 库ref : 库tgt;
        表.push({ p: p, f: f, path: joinPath(p, f), 键: fullPath(p, f) });
        if (kind === "ref") 计数参 = 表.length; else 计数目 = 表.length;
    } else {
        var 键 = fullPath(p, f), 列 = (kind === "ref") ? 库ref : 库tgt, 留 = [];
        for (var i = 0; i < 列.length; i++) if (列[i].键 !== 键) 留.push(列[i]);
        if (kind === "ref") { 库ref = 留; 计数参 = 留.length; } else { 库tgt = 留; 计数目 = 留.length; }
    }
    更新计数();
    刷新所有徽();
    if (当前页 === "lib") 画素材库页();
    记日志("勾选 " + kind + " " + (on ? "加入" : "移除") + " " + joinPath(p, f));
}
function 应用批量缩略(m) {
    if (!m || m.p !== 当前目录 || !Array.isArray(m.items)) return;
    for (var i = 0; i < m.items.length; i++) 应用缩略项(当前目录, m.items[i]);
}
function 应用单缩略(m) {
    if (!m || !m.img) return;
    var p = String(m.p || "");
    if (p !== 当前目录) return;
    应用缩略项(p, m);
}
function 应用缩略项(p, it) {
    if (!it || !it.f || !it.img) return;
    var g = 格表[fullPath(p, String(it.f))];
    if (!g || g.vid) return;
    try {
        var 字节 = android.util.Base64.decode(String(it.img), android.util.Base64.DEFAULT);
        var bmp = android.graphics.BitmapFactory.decodeByteArray(字节, 0, 字节.length);
        if (bmp) g.iv.setImageBitmap(bmp);
    } catch (e) {}
}

// ============================================================
// 六、原图预览（og → 全屏，保留底子手势，单张无翻页）
// ============================================================
var 看图开 = false;
var 视倍 = 1, 视X = 0, 视Y = 0;
var 视矩阵 = null, 视矩形 = null;
var 看图栏开 = true;
function 要原图(p, f) {
    if (!握手完成) { 顶条闪("还没跟电脑端握手，稍候再点"); return; }
    顶条闪("正在取原图：" + f);
    if (!发指令(造orig(p, f))) 顶条闪("没发出去（WS 未连）");
}
function 看远端图(m) {
    if (!m || !m.img) return;
    threads.start(function () {
        try {
            var 字节 = android.util.Base64.decode(String(m.img), android.util.Base64.DEFAULT);
            var bmp = android.graphics.BitmapFactory.decodeByteArray(字节, 0, 字节.length);
            if (!bmp) { 界面跑(function () { 顶条闪("原图解码失败"); }); return; }
            界面跑(function () { 打开远端图(bmp, String(m.f || "")); });
        } catch (e) { 记日志("看远端图异常：" + e); }
    });
}
function 打开远端图(bmp, 名) {
    看图开 = true;
    try {
        ui.viewerPanel.setVisibility(0);
        ui.gridScroll.setVisibility(8);
        ui.libScroll.setVisibility(8);
        ui.pathRow.setVisibility(8);
        ui.bottomBar.setVisibility(8);
        ui.viewPrev.setVisibility(8);
        ui.viewNext.setVisibility(8);
    } catch (e) {}
    看图栏开 = true;
    try { ui.viewTop.setVisibility(0); } catch (e2) {}
    视倍 = 1; 视X = 0; 视Y = 0;
    try {
        ui.viewImg.setImageBitmap(bmp);
        ui.viewImg.setScaleType(android.widget.ImageView.ScaleType.MATRIX);
        setTimeout(应用缩放, 80);
        ui.viewTitle.setText(名);
    } catch (e3) {}
    更新状态栏();
}
function 关闭看图() {
    看图开 = false;
    try {
        ui.viewerPanel.setVisibility(8);
        ui.viewImg.setImageBitmap(null);
        ui.viewPrev.setVisibility(0);
        ui.viewNext.setVisibility(0);
    } catch (e) {}
    切页(当前页, true);   // 回到原分页并恢复布局可见性
}
function 应用缩放() {
    try {
        var v = ui.viewImg, d = v.getDrawable();
        if (!d) return;
        var vw = v.getWidth(), vh = v.getHeight();
        var dw = d.getIntrinsicWidth(), dh = d.getIntrinsicHeight();
        if (vw <= 0 || vh <= 0 || dw <= 0 || dh <= 0) return;
        if (视矩阵 === null) {
            视矩阵 = new android.graphics.Matrix();
            视矩形 = new android.graphics.RectF();
        }
        var s0 = Math.min(vw / dw, vh / dh);
        var m = 视矩阵, r = 视矩形;
        m.reset();
        m.setScale(s0, s0);
        m.postTranslate((vw - dw * s0) / 2, (vh - dh * s0) / 2);
        m.postScale(视倍, 视倍, vw / 2, vh / 2);
        m.postTranslate(视X, 视Y);
        r.set(0, 0, dw, dh); m.mapRect(r);
        var dx = 0, dy = 0;
        if (r.width() <= vw) dx = (vw - r.width()) / 2 - r.left;
        else { if (r.left > 0) dx = -r.left; else if (r.right < vw) dx = vw - r.right; }
        if (r.height() <= vh) dy = (vh - r.height()) / 2 - r.top;
        else { if (r.top > 0) dy = -r.top; else if (r.bottom < vh) dy = vh - r.bottom; }
        if (dx || dy) { 视X += dx; 视Y += dy; m.postTranslate(dx, dy); }
        v.setScaleType(android.widget.ImageView.ScaleType.MATRIX);
        v.setImageMatrix(m);
    } catch (e) {}
}
function 切换看图栏() {
    看图栏开 = !看图栏开;
    try { ui.viewTop.setVisibility(看图栏开 ? 0 : 8); } catch (e) {}
}
function 挂看手势() {
    var 单手势 = new JavaAdapter(android.view.GestureDetector.SimpleOnGestureListener, {
        onSingleTapConfirmed: function (e) { 切换看图栏(); return true; },
        onDoubleTap: function (e) {
            视倍 = 视倍 > 1.2 ? 1 : 2;
            if (视倍 === 1) { 视X = 0; 视Y = 0; }
            应用缩放(); return true;
        },
        onScroll: function (e1, e2, dx, dy) {
            if (视倍 > 1.01) { 视X -= dx; 视Y -= dy; 应用缩放(); return true; }
            return false;
        },
        onFling: function (e1, e2, vx, vy) { return false; }   // 单张远端图，无翻页
    });
    var 缩放手势 = new JavaAdapter(android.view.ScaleGestureDetector.SimpleOnScaleGestureListener, {
        onScale: function (d) {
            视倍 = Math.max(1, Math.min(6, 视倍 * d.getScaleFactor()));
            if (视倍 <= 1.01) { 视X = 0; 视Y = 0; }
            应用缩放(); return true;
        }
    });
    var gd = new android.view.GestureDetector(context, 单手势);
    var sd = new android.view.ScaleGestureDetector(context, 缩放手势);
    ui.viewImg.setOnTouchListener(new JavaAdapter(android.view.View.OnTouchListener, {
        onTouch: function (v, e) {
            try { sd.onTouchEvent(e); gd.onTouchEvent(e); } catch (er) {}
            return true;
        }
    }));
}

// ============================================================
// 七、素材库页
// ============================================================
function 画素材库页() {
    try { ui.libList.removeAllViews(); } catch (e) {}
    弹窗行(ui.libList, "—— 参考图（" + 计数参 + "）——", function () {}, "#FF9CDC9C");
    if (!库ref.length) 弹窗行(ui.libList, "（还没有参考图，去「选图」页点「参」加入）", function () {}, "#FF8A8F98");
    for (var i = 0; i < 库ref.length; i++) 画库条(库ref[i], "ref");
    弹窗行(ui.libList, "—— 目标（" + 计数目 + "）——", function () {}, "#FF9CDC9C");
    if (!库tgt.length) 弹窗行(ui.libList, "（还没有目标，去「选图」页点「目」加入）", function () {}, "#FF8A8F98");
    for (var j = 0; j < 库tgt.length; j++) 画库条(库tgt[j], "tgt");
}
function 画库条(条, kind) {
    try {
        var 行 = new android.widget.LinearLayout(context);
        行.setOrientation(0);
        行.setGravity(android.view.Gravity.CENTER_VERTICAL);
        行.setLayoutParams(new android.widget.LinearLayout.LayoutParams(-1, -2));
        行.setPadding(dp(8), dp(2), dp(8), dp(2));
        var 文 = new android.widget.TextView(context);
        文.setText(条.f + "\n" + 路名(条.p));
        文.setTextSize(12);
        文.setTextColor(0xFFDDDDDD | 0);
        var lp文 = new android.widget.LinearLayout.LayoutParams(0, -2, 1);
        文.setLayoutParams(lp文);
        行.addView(文);
        var 删 = new android.widget.TextView(context);
        删.setText("移除");
        删.setTextSize(12);
        删.setTextColor(0xFFFFCDD2 | 0);
        删.setGravity(android.view.Gravity.CENTER);
        删.setPadding(dp(12), dp(6), dp(12), dp(6));
        圆角(删, 0xFF8B2E2E, 8);
        var lp删 = new android.widget.LinearLayout.LayoutParams(-2, -2);
        删.setLayoutParams(lp删);
        删.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
            onClick: function (v) { 切勾选(kind, 条.p, 条.f); }
        }));
        行.addView(删);
        ui.libList.addView(行);
    } catch (e) { 记日志("画库条异常：" + e); }
}

// ============================================================
// 八、界面布局 / 分页 / 设置
// ============================================================
var 布局 =
    '<frame>' +
    ' <vertical id="mainCol" layout_width="match_parent" layout_height="match_parent" bg="#FF0F1012">' +
    '  <horizontal id="topBar" layout_width="match_parent" layout_height="wrap_content" bg="#FF141518" gravity="center_vertical" paddingLeft="12" paddingRight="8" paddingTop="8" paddingBottom="6">' +
    '   <TextView text="FF选图助手" textSize="16" textColor="#FFFFFFFF" layout_weight="1" singleLine="true"/>' +
    '   <TextView id="verText" text="v' + APP_VERSION + '" textSize="10" textColor="#FF8A8F98" paddingRight="6"/>' +
    '   <TextView id="cntText" text="参0/目0" textSize="11" textColor="#FF9CDC9C" paddingRight="6"/>' +
    '   <TextView id="dot4" text="●4" textSize="10" textColor="#FFEF5350" paddingRight="3"/>' +
    '   <TextView id="dot5" text="●5" textSize="10" textColor="#FFEF5350" paddingRight="6"/>' +
    '   <TextView id="btnSet" text="⚙" textSize="18" textColor="#FFFFFFFF" layout_width="38" layout_height="38" gravity="center" bg="#FF2A2D33"/>' +
    '  </horizontal>' +
    '  <horizontal id="tabRow" layout_width="match_parent" layout_height="36" bg="#FF141518" gravity="center_vertical" padding="4">' +
    '   <TextView id="tabSel" text="选图" textSize="13" textColor="#FFFFFFFF" layout_width="0" layout_weight="1" layout_height="30" gravity="center" bg="#FF2E7D32" margin="2"/>' +
    '   <TextView id="tabLib" text="素材库" textSize="13" textColor="#FFFFFFFF" layout_width="0" layout_weight="1" layout_height="30" gravity="center" bg="#FF2A2D33" margin="2"/>' +
    '  </horizontal>' +
    '  <horizontal id="pathRow" layout_width="match_parent" layout_height="wrap_content" bg="#FF141518" gravity="center_vertical" paddingLeft="8" paddingRight="8" paddingTop="4" paddingBottom="4">' +
    '   <TextView id="btnUp" text="↑上级" textSize="12" textColor="#FFFFFFFF" layout_height="36" gravity="center" bg="#FF2A2D33" paddingLeft="10" paddingRight="10"/>' +
    '   <TextView id="pathText" text="/（根目录：盘符列表）" textSize="11" textColor="#FF8A8F98" layout_weight="1" singleLine="true" paddingLeft="8"/>' +
    '   <TextView id="btnRf" text="刷新" textSize="12" textColor="#FFFFFFFF" layout_height="36" gravity="center" bg="#FF2A2D33" paddingLeft="10" paddingRight="10"/>' +
    '  </horizontal>' +
    '  <TextView id="statusText" text="正在准备…" textSize="11" textColor="#FF8A8F98" bg="#FF0F1012" paddingLeft="12" paddingRight="12" paddingTop="2" paddingBottom="4" maxLines="2"/>' +
    '  <scroll id="gridScroll" layout_width="match_parent" layout_height="0" layout_weight="1" bg="#FF0F1012">' +
    '   <vertical id="gridList" layout_width="match_parent" layout_height="wrap_content" paddingLeft="4" paddingRight="4" paddingTop="2" paddingBottom="34"/>' +
    '  </scroll>' +
    '  <scroll id="libScroll" layout_width="match_parent" layout_height="0" layout_weight="1" bg="#FF0F1012" visibility="gone">' +
    '   <vertical layout_width="match_parent" layout_height="wrap_content">' +
    '    <TextView id="btnLibRf" text="刷新素材库" textSize="13" textColor="#FFFFFFFF" layout_width="match_parent" layout_height="40" gravity="center" bg="#FF2A2D33" margin="6"/>' +
    '    <vertical id="libList" layout_width="match_parent" layout_height="wrap_content" paddingLeft="4" paddingRight="4" paddingTop="2" paddingBottom="34"/>' +
    '   </vertical>' +
    '  </scroll>' +
    ' </vertical>' +

    ' <frame id="viewerPanel" layout_width="match_parent" layout_height="match_parent" bg="#FF000000" visibility="gone">' +
    '  <ImageView id="viewImg" layout_width="match_parent" layout_height="match_parent" scaleType="fitCenter"/>' +
    '  <horizontal id="viewTop" layout_width="match_parent" layout_height="wrap_content" layout_gravity="top" bg="#99000000" gravity="center_vertical" padding="8">' +
    '   <TextView id="viewBack" text="←" textSize="22" textColor="#FFFFFFFF" layout_width="44" layout_height="40" gravity="center"/>' +
    '   <TextView id="viewTitle" text="" textSize="12" textColor="#FFFFFFFF" layout_weight="1" singleLine="true"/>' +
    '  </horizontal>' +
    '  <horizontal id="viewBottom" layout_width="match_parent" layout_height="wrap_content" layout_gravity="bottom" bg="#99000000" gravity="center_vertical" padding="8">' +
    '   <TextView id="viewPrev" text="◀" textSize="20" textColor="#FFFFFFFF" layout_width="0" layout_weight="1" layout_height="42" gravity="center"/>' +
    '   <TextView text="单张预览" textSize="12" textColor="#FF8A8F98" layout_width="0" layout_weight="2" layout_height="42" gravity="center"/>' +
    '   <TextView id="viewNext" text="▶" textSize="20" textColor="#FFFFFFFF" layout_width="0" layout_weight="1" layout_height="42" gravity="center"/>' +
    '  </horizontal>' +
    ' </frame>' +

    ' <frame id="setMask" layout_width="match_parent" layout_height="match_parent" bg="#CC000000" visibility="gone">' +
    '  <scroll layout_width="match_parent" layout_height="match_parent">' +
    '   <vertical layout_width="match_parent" layout_height="wrap_content" bg="#FF1A1C20" padding="14" margin="14">' +
    '    <TextView text="设置" textSize="16" textColor="#FFFFFFFF" gravity="center" paddingBottom="8"/>' +
    '    <TextView text="发送优先线（两条都常连；优先线没就绪自动落另一条）" textSize="11" textColor="#FF8A8F98"/>' +
    '    <horizontal layout_width="match_parent" marginTop="4">' +
    '     <TextView id="setWs4" text="WS4 主线优先" textSize="13" textColor="#FFFFFFFF" layout_width="0" layout_weight="1" layout_height="42" gravity="center" bg="#FF2A2D33" margin="2"/>' +
    '     <TextView id="setWs5" text="WS5 备线优先" textSize="13" textColor="#FFFFFFFF" layout_width="0" layout_weight="1" layout_height="42" gravity="center" bg="#FF2A2D33" margin="2"/>' +
    '    </horizontal>' +
    '    <TextView id="setIdText" text="" textSize="10" textColor="#FF8A8F98" marginTop="10" maxLines="3"/>' +
    '    <TextView id="btnSetClose" text="关闭" textSize="13" textColor="#FFFFFFFF" layout_height="42" gravity="center" bg="#FF2A2D33" marginTop="10"/>' +
    '    <TextView text="说明：浏览的是【电脑】的文件夹；「参」=加入参考图，「目」=加入目标；已入库的按钮亮绿，再点即移除。全程静默，有回执才动界面。" textSize="10" textColor="#FF8A8F98" marginTop="8"/>' +
    '   </vertical>' +
    '  </scroll>' +
    ' </frame>' +
    '</frame>';
if (typeof ui !== "undefined" && ui && typeof ui.layout === "function") ui.layout(布局);

// ===== 样式 =====
function 圆角(v, 色, 半径dp, 描边色, 描边dp) {
    try {
        色 = 色 | 0;                                   // ★ Rhino 塞 0xFFxxxxxx 给 Java int 参数必炸，位运算转带符号 32 位
        if (描边色) 描边色 = 描边色 | 0;
        var d = new android.graphics.drawable.GradientDrawable();
        d.setShape(android.graphics.drawable.GradientDrawable.RECTANGLE);
        d.setCornerRadius(dp(半径dp));
        d.setColor(色);
        if (描边色) d.setStroke(dp(描边dp || 1), 描边色);
        v.setBackground(d);
    } catch (e) {}
}
function 画tab() {
    try {
        圆角(ui.tabSel, (当前页 === "sel" ? 0xFF2E7D32 : 0xFF2A2D33), 9);
        圆角(ui.tabLib, (当前页 === "lib" ? 0xFF2E7D32 : 0xFF2A2D33), 9);
        圆角(ui.setWs4, (优先线 === "ws4" ? 0xFF2E7D32 : 0xFF2A2D33), 9);
        圆角(ui.setWs5, (优先线 === "ws5" ? 0xFF2E7D32 : 0xFF2A2D33), 9);
        圆角(ui.btnUp, 0xFF2A2D33, 8);
        圆角(ui.btnRf, 0xFF2A2D33, 8);
        圆角(ui.btnLibRf, 0xFF2A2D33, 8);
        圆角(ui.btnSet, 0xFF2A2D33, 9);
        圆角(ui.btnSetClose, 0xFF2A2D33, 8);
    } catch (e) {}
}
var 顶条定时 = null;
function 顶条闪(s) {
    try {
        ui.statusText.setText(String(s));
        if (顶条定时) clearTimeout(顶条定时);
        顶条定时 = setTimeout(function () { 更新状态栏(); }, 2600);
    } catch (e) {}
}
function 更新状态栏() {
    var ws = 握手完成 ? "在线" : (线表.ws4.就绪 || 线表.ws5.就绪 ? "连接中" : "未连");
    if (当前页 === "lib") {
        设置状态("素材库 · 参 " + 计数参 + " · 目 " + 计数目 + " · " + ws);
        return;
    }
    var 块 = 当前目录 || "根目录（盘符列表）";
    设置状态(块 + (目录数据.trunc ? "（已截断）" : "") + " · 图 " + 目录数据.imgs.length +
        " · 视频 " + 目录数据.vids.length + " · " + ws);
}
function 设置状态(s) { try { ui.statusText.setText(String(s)); } catch (e) {} }
function 更新计数() {
    界面跑(function () {
        try { ui.cntText.setText("参" + 计数参 + "/目" + 计数目); } catch (e) {}
        更新状态栏();
    });
}
var 当前页 = "sel";              // "sel"=选图 / "lib"=素材库
function 切页(m, 保目录) {
    当前页 = (m === "lib") ? "lib" : "sel";
    画tab();
    var 看图占 = 看图开;
    try {
        ui.gridScroll.setVisibility(!看图占 && 当前页 === "sel" ? 0 : 8);
        ui.libScroll.setVisibility(!看图占 && 当前页 === "lib" ? 0 : 8);
        ui.pathRow.setVisibility(!看图占 && 当前页 === "sel" ? 0 : 8);
    } catch (e) {}
    if (当前页 === "lib") 画素材库页();
    else if (!保目录) { /* 目录页保持现状，不重发请求 */ }
    更新状态栏();
}

// ===== 设置页 =====
function 画设置() {
    try { ui.setIdText.setText("本机软件号：" + 设备ID + "（只读）\n设备名：" + 设备名 +
        "\n频道：" + FF频道 + "（WS4主 / WS5备，当前发送优先 " + 优先线.toUpperCase() + "）"); } catch (e) {}
    画tab();
}
function 绑定() {
    ui.tabSel.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () { 切页("sel"); }
    }));
    ui.tabLib.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () { 切页("lib"); }
    }));
    ui.btnUp.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () { if (当前目录) 要目录(父目录(当前目录)); else 顶条闪("已经在根了"); }
    }));
    ui.btnRf.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () { 要目录(当前目录); }
    }));
    ui.btnLibRf.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () {
            if (!发指令(造lib())) { 顶条闪("还没连上电脑端"); return; }
            顶条闪("正在拉素材库…");
        }
    }));
    ui.btnSet.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () { 画设置(); try { ui.setMask.setVisibility(0); } catch (e) {} }
    }));
    ui.btnSetClose.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () { try { ui.setMask.setVisibility(8); } catch (e) {} }
    }));
    ui.setWs4.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () { 优先线 = "ws4"; 存.put("优先线", 优先线); 画设置(); 顶条闪("发送优先 WS4 主线"); }
    }));
    ui.setWs5.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () { 优先线 = "ws5"; 存.put("优先线", 优先线); 画设置(); 顶条闪("发送优先 WS5 备线"); }
    }));
    ui.viewBack.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () { 关闭看图(); }
    }));
    ui.viewPrev.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () { 顶条闪("远端单张预览，没有上一张/下一张"); }
    }));
    ui.viewNext.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () { 顶条闪("远端单张预览，没有上一张/下一张"); }
    }));
    var 上次返回 = 0;
    function 返回键(e) {
        try { e.consumed = true; } catch (er) {}
        var now = Date.now();
        if (now - 上次返回 < 300) return;
        上次返回 = now;
        if (看图开) { 关闭看图(); return; }
        try { if (ui.setMask.getVisibility() === 0) { ui.setMask.setVisibility(8); return; } } catch (eS) {}
        if (当前页 === "sel" && 当前目录) { 要目录(父目录(当前目录)); return; }   // 返回键＝上一级
        try { activity.finish(); } catch (er2) {}
        try { exit(); } catch (er3) {}
    }
    try { ui.emitter.on("back_pressed", 返回键); } catch (e) {}
    try { events.on("back_pressed", 返回键); } catch (e) {}
}

// ============================================================
// 九、启动
// ============================================================
function 启动() {
    try { ui.statusText.setText("FF选图助手 v" + APP_VERSION + " 启动…"); } catch (e) {}
    画tab();
    绑定();
    挂看手势();
    更新点();
    更新计数();
    记日志("启动 v" + APP_VERSION + "，软件号=" + 设备ID + "，设备名=" + 设备名 +
        "，频道=" + FF频道 + "，发送优先=" + 优先线);
    try { events.on("exit", function () { try { 断开全部(); } catch (e) {} }); } catch (e2) {}
    连线("ws4");
    连线("ws5");
}

if (typeof ui !== "undefined" && ui && typeof ui.layout === "function") {
    启动();
}

// 供 Node 单测（AutoX 运行时 module 不存在，不会走到这里）
if (typeof module !== "undefined" && module.exports) {
    module.exports = {
        APP_VERSION: APP_VERSION, 设备ID: 设备ID, 设备名: 设备名,
        FOX_MAX: FOX_MAX,
        utf8字节: utf8字节, 字节文本: 字节文本, 字节长: 字节长,
        FOX切段: FOX切段, FOX帧段: FOX帧段, FOX组帧: FOX组帧,
        解FOX: 解FOX, 段收: 段收, 段缓存: 段缓存,
        normKey: normKey, joinPath: joinPath, fullPath: fullPath, 路名: 路名, 父目录: 父目录,
        造hello: 造hello, 造dir: 造dir, 造thb: 造thb, 造orig: 造orig, 造pick: 造pick, 造lib: 造lib,
        split路径: split路径, 规整库: 规整库
    };
}
