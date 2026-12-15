"ui";

// ================================================================
// 【加壳底座 v1.0】2026-12-14 —— 本文件被打进 APK 后，这段就是"外壳"。
//   启动先看 APK 私有目录有没有更新的"最新.js"：有就 eval 代跑；没有/不可靠就跑自带的 本体()。
//   以后升级＝把新 js 推到 GitHub Pages 的 xiazaiqi.js，手机打开 App 一次（后台下载）→划掉→再开生效，
//   永不重打包。架构 1:1 抄自多站切换器 v2.21 实战底座（经验 #24）。
// ================================================================
var 底座版本 = "v5.12";   // = 打包进 APK 那份业务源码的 APP_VERSION，重打包时才更新
var 私有根 = "";
try { 私有根 = String(context.getFilesDir().getAbsolutePath()); } catch (e) {}
var 缓存文件 = 私有根 + "/最新.js";     // 热更脚本落点（APK 私有目录）
var 健康文件 = 私有根 + "/健康.json";   // 上一轮"跑起来没有"的体检记录，外壳靠它判坏版
var 公共日志 = "";   // 本体里回填痕迹目录，启动日志才双写到电脑端可读的公共痕迹目录
var 是打包壳 = false;   // 只有打包壳（source 不是 /storage 公共路径）才做热更代跑与下载
try { var _src = String(engines.myEngine().source || ""); 是打包壳 = (私有根 !== "" && _src.indexOf("/storage/emulated/0/") < 0); } catch (e0) {}
var 日志路径 = "";
try { var _ext = String(context.getExternalFilesDir(null)); if (_ext && _ext !== "null") 日志路径 = _ext + "/启动日志.txt"; } catch (e) {}
if (!日志路径) { 日志路径 = 私有根 + "/启动日志.txt"; }
function 记(s) {
    var 行 = "[" + new Date().toLocaleString() + "] " + s + "\n";
    try { files.append(日志路径, 行); } catch (e) {}
    try { if (公共日志) files.append(公共日志 + "启动日志.txt", 行); } catch (e2) {}
}
function 读健康() { try { return JSON.parse(files.read(健康文件)); } catch (e) { return null; } }
function 写健康(o) { try { files.write(健康文件, JSON.stringify(o)); } catch (e) {} }
var 坏版文件 = 私有根 + "/坏版名单.json";
function 记坏版(v) {
    try {
        var a = [];
        try { a = JSON.parse(files.read(坏版文件)); } catch (e0) {}
        if (!(a instanceof Array)) a = [];
        if (a.indexOf(String(v)) < 0) a.push(String(v));
        while (a.length > 20) a.shift();
        files.write(坏版文件, JSON.stringify(a));
    } catch (e) {}
}
function 是坏版(v) {
    try { var a = JSON.parse(files.read(坏版文件)); return !!(a instanceof Array && a.indexOf(String(v)) >= 0); }
    catch (e) { return false; }
}
记("======== 启动 · 底座 " + 底座版本 + " · 打包壳=" + 是打包壳 + " ========");
// ★v5.11 堆内存心跳：每 30 秒把本进程 Java 堆四项写到公共痕迹目录（狐狸助手设置页「下载器堆」行读它做监控）
var 心跳文件 = "/storage/emulated/0/脚本/痕迹/软件痕迹/网页图片批量下载器/堆内存心跳.txt";
try { files.ensureDir(心跳文件.substring(0, 心跳文件.lastIndexOf("/")) + "/"); } catch (e) {}
setInterval(function () {
    try {
        var rt = java.lang.Runtime.getRuntime();
        var 限 = Math.round(rt.maxMemory() / 1048576), 分 = Math.round(rt.totalMemory() / 1048576);
        var 用 = Math.round((rt.totalMemory() - rt.freeMemory()) / 1048576);
        files.write(心跳文件, "上限=" + 限 + "M 已分=" + 分 + "M 已用=" + 用 + "M 空闲=" + (分 - 用) + "M 运行=" + (是打包壳 ? "独立APK" : "主壳") + " 心跳=" + new Date().toLocaleTimeString());
    } catch (e) {}
}, 30000);
// 热更必须放在函数里跑：eval 的新版落在函数作用域，不污染底座、不互相踩界面
function 跑热更() {
    try {
        if (!是打包壳) { return false; }
        if (!files.exists(缓存文件)) { 记("无热更缓存 → 用本体"); return false; }
        var s = files.read(缓存文件);
        var m = String(s).match(/APP_VERSION\s*=\s*"v?([\d.]+)"/);
        if (!m) { 记("热更缓存没有版本号 → 删掉，用本体"); try { files.remove(缓存文件); } catch (e1) {} return false; }
        var 新 = m[1], 旧 = 底座版本.replace(/^v/, "");
        // 外壳自愈：上一轮跑这个版本没把界面建起来（健康.成功≠true）＝白屏病版，弃用回本体
        var h = 读健康();
        if (h && String(h.版本) === 新 && h.成功 !== true) {
            记("★ 上一轮跑 v" + 新 + " 未成功（阶段=" + (h.阶段 || "?") + "）→ 判坏版，弃用");
            记坏版(新);
            try { files.rename(缓存文件, 私有根 + "/坏版_" + 新 + ".js"); }
            catch (eR) { try { files.remove(缓存文件); } catch (eR2) {} }
            写健康({ 版本: 新, 成功: false, 阶段: "已判坏版弃用", 时间: Date.now() });
            return false;
        }
        var a = 新.split("."), b = 旧.split(".");
        var 更大 = false;
        for (var i = 0; i < 3; i++) {
            var x = parseInt(a[i], 10) || 0, y = parseInt(b[i], 10) || 0;
            if (x > y) { 更大 = true; break; }
            if (x < y) break;
        }
        记("热更缓存 v" + 新 + " / 底座 v" + 旧 + " / 更大=" + 更大 + " / " + s.length + "字");
        if (!更大 || s.length < 3000) { 记("不用热更 → 用本体"); return false; }
        写健康({ 版本: 新, 成功: false, 阶段: "eval前", 时间: Date.now() });
        // 热更副本记号：副本文件尾入口判断读到它就不再嵌套热更，防无限递归
        var 热更副本 = true;
        eval(s);   // 新版在这个函数作用域里整份跑完（含它自己的界面）
        记("热更完成：已按 v" + 新 + " 运行");
        return true;
    } catch (e) {
        记("★热更失败：" + e + " ｜" + (e && e.stack ? String(e.stack).split("\n")[0] : ""));
        try { files.rename(缓存文件, 私有根 + "/坏版_异常.js"); }
        catch (e0) { try { files.remove(缓存文件); } catch (e2) {} }
        写健康({ 版本: "", 成功: false, 阶段: "热更异常:" + e, 时间: Date.now() });
        return false;
    }
}

// ============ 业务本体（打进 APK 的自带版与热更版共用同一套业务代码） ============
function 本体() {

importClass(android.webkit.WebViewClient);
importClass(android.webkit.WebChromeClient);
importClass(android.webkit.ValueCallback);
importClass(android.webkit.CookieManager);

var APP_NAME    = "网页图片批量下载器";
var APP_VERSION = "v5.37";  // v5.37：云端账本信息显示（老板令）——面板显示云端账本 版本/文件数/大小/账名/定稿时间，本地留底优先零网络（最后由本机发布就不上去获取），↻云端按钮手动联网刷新，点信息行弹详细（含持上传权/登记版本/与留底对比）；v5.36：账本级变更计数（老板令：SHA没变但账本行变了也要显示 N 处变更未同步，免得以为不用同步）——差异账加账本变字段（时间重排/加密转换/改名解密/定格变都计），账本变>0也触发同步并强制发布新账本；面板显示 该传X 该删Y 变更N处；v5.35：差异账源头过滤（老板令：不许把历史欠账算成待传300）——记增前查近同账（云端早有该代号=不用传，不记）；记删前查近同账（云端本来没有=无从删，不记）；差异账从源头只记真差异；v5.34：账本内存快缓存（老板令：所有操作零卡顿）——流水账/近同账文件没变直接用内存包（stat级O(1)），触发同步/补丁/撤行/填面板不再反复解析5MB；v5.33：差异账钩子后台化（老板令：截图不卡）——替换/另存的 SHA 计算＋查账引用全甩 threads 后台，UI 线程零账本零哈希；v5.32：剪贴板横幅整改（老板令 12-15）——悬浮改底部实体占位（永不遮盖内容）、高度减半、提示语全部改顶部胶囊提示（横幅只留按钮+目标一句话）；v5.31：差异账增量记账（老板令 12-15）——平时每笔操作当场记增删SHA（下载落盘/另存/截图替换/删除撤行/生账兜底），快速检测=读差异账+阻止排查零运算张口报数（不再扫盘），快速上传=生账认领差异账免重算+账本最后传，自动上传=差异账非空才触发（节流30秒可调）；v5.30：快速检测抓内容替换——三本账一起对：流水账对磁盘现状（大小/修改时间stat级零哈希）抓 内容已变/新增/已删，流水账vs近同账算 该传/该删SHA；替换场景=新SHA+1、旧SHA云端该删、账册行重写；快速上传链条=检测完自动接上传；v5.29：自动上传节流默认30秒可调——30秒内多次变化累加成一轮，两次上传至少隔30秒，面板±可调（旧默认10视为未设置自动升30）；v5.28：面板四钮体系；v5.27：精准继承收紧；v5.26：面板全SHA语言；v5.25：对账口径纠正；v5.24：话术清旧；v5.23：面板常显两本账；v5.22：查重动态收缩；v5.21：查重钮挪位；v5.20：展开体子夹过滤；v5.19：父夹速查表；v5.18：原视图减法；v5.17：翻账挪后台；v5.16：边看边删收紧；v5.15：查重钮上线；v5.14：云相册内核换芯——FOX云相册/ 单上传权模型（账本.json+文件库内容ID+账本历史留20版+登记.json），加密沿用原版（上传侧内存加密±9口径、落盘形态跟夹加密偏好、超50MB不传）；软件内改名/搬夹/复制/删除直改云相册账本；自动同步、远程命令、续传全走新内核——本地照片仅展示，账面全是SHA：本地SHA/云端SHA/该上传几个/该删几个/已一致几个；按钮改名「上传到云端」「精准上传」（精准=云端全量SHA名单+本地全量重算对到无差异再传账）；上传次序整改：该删的SHA先删净、新增传完，账本最后传+回读校验+近同账留底；永远只上传，无上传权的新设备申权时才云端镜像回本地一次；v5.25：对账口径纠正；v5.24：面板话术清旧；v5.23：面板常显两本账；v5.22：查重动态收缩；v5.21：查重钮挪位；v5.20：展开体子夹过滤；v5.19：父夹速查表；v5.18：原视图减法；v5.17：翻账挪后台；v5.16：边看边删收紧；v5.15：查重钮上线；v5.14：云相册内核换芯——FOX云相册/ 单上传权模型（账本.json+文件库内容ID+账本历史留20版+登记.json），加密沿用原版（上传侧内存加密±9口径、落盘形态跟夹加密偏好、超50MB不传）；软件内改名/搬夹/复制/删除直改云相册账本；自动同步、远程命令、续传全走新内核（/proc差分采样＋thermal_zone，5秒一刷零阻塞）＋内存哨兵80%硬释放档（池收到4＋二次GC）＋哨兵提速12秒一拍；v5.12：设置面板自显示堆内存四项（自己看自己不借屏，5秒一刷）+预留前台主动释放；v5.11：堆内存心跳——每30秒把本进程Java堆四项(上限/已分/已用/空闲+运行模式)写公共痕迹目录，狐狸助手设置页「下载器堆」行监控；v5.10：★加壳改造——文件头加"底座"（打包壳专用：先试私有目录最新.js→eval 代跑，坏版自愈弃用）；业务全量包进 本体()；启动尾报健康+后台查 Pages 新版；AutoX 主壳行为零改动  // v4.78：剪贴板工具条按钮一左一右——粘贴最左、放弃最右，中间夹名，防误触；v4.77：复制/移动改图形化剪贴板（点开目标夹再粘贴/放弃、待命时锁住其他动作）；v4.76：图片多选加复制、两条多选条改半透明浮层；v4.75：图片/文件夹多选菜单区分；v4.74：删图片多选加密按钮；v4.73：二次连选加固；v4.72：起徽纯镂空/黑底变青；v4.71：路径选择器屏蔽内部夹；v4.70：起徽底纹；v4.69：起徽两态与任意终点连选；v4.68：文件夹前缀与图片统一；文件夹排序位；路径显示器屏蔽时间；
var 本脚本名     = "网页图片批量下载器.js";

// 零、目录与本机文件
var _目录 = (function () {
    try {
        var s = String(engines.myEngine().source || "");
        var i = Math.max(s.lastIndexOf("/"), s.lastIndexOf("\\"));
        if (i > 0) return s.substring(0, i);
    } catch (e) {}
    return "/storage/emulated/0/脚本";
})();
var 痕迹目录 = _目录 + "/痕迹/软件痕迹/网页图片批量下载器";
try { files.ensureDir(痕迹目录 + "/"); } catch (e) {}
var 命令文件 = 痕迹目录 + "/网页图片批量下载器_命令.txt";
var 状态文件 = 痕迹目录 + "/网页图片批量下载器_状态.txt";
var 日志文件 = 痕迹目录 + "/网页图片批量下载器_日志.txt";
var 上次日志文件 = 痕迹目录 + "/网页图片批量下载器_上次日志.txt";
公共日志 = 痕迹目录 + "/";   // 加壳：底座层记()的公共副本落点（电脑端可读，私有目录读不到）
// ★加壳：体检记录（外壳判"上一轮跑起来没有"）
function 记健康(成功, 阶段) {
    try { files.write(健康文件, JSON.stringify({
        版本: String(APP_VERSION).replace(/^v/, ""), 成功: !!成功, 阶段: 阶段 || "", 时间: Date.now()
    })); } catch (e) {}
}
// ★加壳：自更新（只打包壳生效；改 js→版本+0.01→传 R2+Pages→手机开两次生效，永不重打包）
var 更新地址 = "https://foxfyh.github.io/gittest/xiazaiqi.js";
function 版本位(v) { var a = String(v || "").replace(/^v/i, "").split("."); var r = []; for (var i = 0; i < 3; i++) r.push(parseInt(a[i], 10) || 0); return r; }
function 版本更大(a, b) { var A = 版本位(a), B = 版本位(b); for (var i = 0; i < 3; i++) { if (A[i] > B[i]) return true; if (A[i] < B[i]) return false; } return false; }
function 源里版本(src) { var m = String(src).match(/APP_VERSION\s*=\s*"v?([\d.]+)"/); return m ? m[1] : ""; }
function 检查更新(手动) {
    if (!是打包壳) { if (手动) { try { toast("热更仅在加壳版生效（AutoX 主壳用装分块推脚本）"); } catch (e) {} } return false; }
    threads.start(function () {
        var 说 = "", 好 = false;
        try {
            var src = "";
            try {   // ★v5.11 热更走 R2（老板 12-14 令）：借云同步 SigV4 签名直接拉 R2 根目录的 xiazaiqi.js；没配 R2 或拉不动再走 Pages
                var 凭 = (function () { 同_凭据试过 = false; return 同_取凭据(); })();
                if (凭) {
                    var rr = 同_请求("GET", "xiazaiqi.js");
                    if (rr && rr.码 === 200 && rr.文 && rr.文.length > 3000 && rr.文.indexOf("APP_VERSION") >= 0) src = rr.文;
                }
            } catch (eR2) { 记("R2 热更源拉取失败，改走 Pages：" + eR2); }
            if (!src) {
                var r = http.get(更新地址);
                if (!r || r.statusCode !== 200) throw new Error("连不上更新地址");
                src = String(r.body.string() || "");
            }
            if (src.length < 3000 || src.indexOf("APP_VERSION") < 0) throw new Error("更新文件不正常");
            var v = 源里版本(src);
            if (!v) throw new Error("读不出版本号");
            if (是坏版(v)) { 说 = "跳过 v" + v + "（这个版本被判过坏版）"; 好 = true; }
            else if (!版本更大(v, APP_VERSION)) { 说 = "已是最新 " + APP_VERSION; 好 = true; }
            else {
                files.write(缓存文件, src);
                var 回 = files.read(缓存文件) || "";
                if (String(回).length < 3000) throw new Error("写入校验失败");
                说 = "新版 v" + v + " 已下载，下次打开自动生效";
                好 = true;
                try { toast(说); } catch (e) {}
            }
        } catch (e) { 说 = "检查失败：" + (e && e.message ? e.message : e); }
        if (手动) { try { toast(说); } catch (e2) {} }
        记("检查更新：" + 说);
        return 好;
    });
}
try {   // v3.27：启动时先把上一次的日志另存一份 —— 以前一启动就覆盖，崩溃现场全丢，查不了
    if (files.exists(日志文件)) {
        var _旧日志 = String(files.read(日志文件));
        if (_旧日志 && _旧日志.length > 10) files.write(上次日志文件, _旧日志);
    }
} catch (eBK) {}
var 设置文件 = 痕迹目录 + "/网页图片批量下载器_设置.json";

// v3.29：常驻线程必须能死得掉。
//   实测真凶：引擎停止时会 interrupt 我们的线程；若 catch 完又 continue，之后每次 sleep 都立刻再抛、
//   被空 catch 吞掉 → 变成 100% 占一核的死循环，而且死死抱住整个旧引擎作用域（View/位图/JS 对象全部收不掉）。
//   证据：换完引擎新进程堆还是 500MB/512MB、哨兵"释放 0 个位图"；日志里反复出现
//   「载图工异常：java.lang.RuntimeException: java.lang.InterruptedException」。
//   规矩：所有 while(true) 常驻线程，循环体和 catch 里都要先问一句 线程该死()，该死就 return。
var 已收摊 = false;   // v3.30
// v3.88：退出/让位前把网页内核和图片大缓存主动放掉。
//   实锤（12-10 远程强停）：Java 堆只从 397M 掉到 344M、Chrome(WebView)线程仍在——
//   网页内核没销毁，它挂着的 JS 回调把整个脚本上下文一起钉住，于是"结束"后堆不降、再开又叠一层。
//   注意：WebView 必须在 UI 线程摘下来再 destroy，非 UI 线程硬 destroy 会把整个 AutoX 进程直接干崩
//   （12-10 16:04 实测崩过一次）。所以这里只走 runOnUiThread，拿不到 activity 就宁可不动。
var 已收尾 = false;
function 退出收尾() {
    if (已收尾) return;
    已收尾 = true;
    try { 已收摊 = true; } catch (e0) {}
    try { 虚拟清理(); } catch (e1) {}
    try { for (var i = 0; i < 相册格.length; i++) 设图(相册格[i].img, null); } catch (e2) {}
    try { 相册格 = []; 相册队清(); 相册当前图组 = []; } catch (e3) {}
    try {
        池锁.lock();
        try { 相册位图 = {}; 相册位图序 = []; 缩图缓存 = {}; 缩图顺序 = []; 图缓存 = {}; 缓存顺序 = []; } catch (e4) {}
    } catch (e5) {} finally { try { 池锁.unlock(); } catch (e6) {} }
    try { 全部图 = []; 列表 = []; 选中 = []; } catch (e7) {}
    try {
        var 跑销毁 = function () {
            try {
                for (var k = 0; k < 网页槽.length; k++) {
                    var wk = 网页槽[k] && 网页槽[k].w;
                    if (!wk) continue;
                    try { wk.stopLoading(); } catch (a1) {}
                    try { wk.loadUrl("about:blank"); } catch (a2) {}
                    try { wk.clearHistory(); } catch (a3) {}
                    try { var p1 = wk.getParent(); if (p1) p1.removeView(wk); } catch (a4) {}
                    try { wk.destroy(); } catch (a5) {}
                    网页槽[k].w = null;
                }
            } catch (eK) {}
            try {
                var sw = ui.单图web;
                if (sw) {
                    try { sw.stopLoading(); } catch (b1) {}
                    try { sw.loadUrl("about:blank"); } catch (b2) {}
                    try { var p2 = sw.getParent(); if (p2) p2.removeView(sw); } catch (b3) {}
                    try { sw.destroy(); } catch (b4) {}
                }
            } catch (eS) {}
        };
        if (!activity) return;
        if (android.os.Looper.myLooper() === android.os.Looper.getMainLooper()) {
            跑销毁();
        } else {
            var 闩 = new java.util.concurrent.CountDownLatch(1);
            activity.runOnUiThread(new java.lang.Runnable({
                run: function () { try { 跑销毁(); } catch (eR) {} finally { try { 闩.countDown(); } catch (eC) {} } }
            }));
            try { 闩.await(1500, java.util.concurrent.TimeUnit.MILLISECONDS); } catch (eA) {}
        }
    } catch (e8) {}
}
try { events.on("exit", function () { 已收摊 = true; try { 退出收尾(); } catch (eX) {} }); } catch (e0) {}
function 线程该死() {
    // v3.30：只靠 isInterrupted 不行 —— InterruptedException 会把中断标记清掉，判断恒为假，线程就永远转下去。
    //   12-07 实测：12s Pro 关掉下载器后 6 个 Spawn 线程空转 ~600% CPU、43~45℃，远程 interrupt 打不断。
    // v3.44：补第二判据——引擎已不在 engines.all() 里（forceStop 换版不触发 exit 事件，已收摊 永假）＝真死。
    if (已收摊) return true;
    try {
        var me = engines.myEngine();
        var all = engines.all();
        var 活 = false;
        for (var i = 0; i < all.length; i++) { if (all[i] === me) { 活 = true; break; } }
        if (!活) { 已收摊 = true; return true; }    // 引擎没了：就地立flag，别的循环也省得再查
    } catch (eE) { return true; }                    // 查不了引擎状态＝环境已崩，也该死
    try { return java.lang.Thread.currentThread().isInterrupted(); } catch (e) { return true; }
}
function 自身路径() {
    try { var s = String(engines.myEngine().source || ""); if (s) return s; } catch (e) {}
    return _目录 + "/" + 本脚本名;
}
function 现在() {
    var d = new Date();
    function 补(n) { return (n < 10 ? "0" : "") + n; }
    return d.getFullYear() + "-" + 补(d.getMonth() + 1) + "-" + 补(d.getDate()) + " " +
           补(d.getHours()) + ":" + 补(d.getMinutes()) + ":" + 补(d.getSeconds());
}
function 时分秒() {
    var d = new Date();
    function 补(n) { return (n < 10 ? "0" : "") + n; }
    return 补(d.getHours()) + ":" + 补(d.getMinutes()) + ":" + 补(d.getSeconds());
}
function 时间戳() {
    var d = new Date();
    function 补(n) { return (n < 10 ? "0" : "") + n; }
    return "" + d.getFullYear() + 补(d.getMonth() + 1) + 补(d.getDate()) + "_" +
           补(d.getHours()) + 补(d.getMinutes()) + 补(d.getSeconds());
}

var 日志行 = [];
var 最后日志刻 = Date.now();   // v3.46：最后一次记日志的时刻（后台闲置自杀的判据）
var 后台闲置刻 = 0;            // v3.46：进入后台的时刻（回到前台清零）
function 记日志(s) {
    最后日志刻 = Date.now();
    var 行 = "[" + 时分秒() + "] " + s;
    日志行.push(行);
    if (日志行.length > 400) 日志行 = 日志行.slice(日志行.length - 400);
    try { files.write(日志文件, 日志行.join("\n")); } catch (e) {}
    try { console.log(行); } catch (e) {}
}
//   下次再发生，日志里就能看到真凶是哪个函数。
var _主线程回声 = 0, _主线程卡已记 = false;
try {
    var _旧UncaughtHandler = java.lang.Thread.getDefaultUncaughtExceptionHandler();
    java.lang.Thread.setDefaultUncaughtExceptionHandler(
        new JavaAdapter(java.lang.Thread.UncaughtExceptionHandler, {
            uncaughtException: function (t, e) {
                try {
                    var 栈首 = "";
                    try { 栈首 = String(e.getStackTrace()[0]); } catch (eS) {}
                    日志行.push("[" + 时分秒() + "] 【未捕获异常·线程" + t.getName() + "】" + e + (栈首 ? " @ " + 栈首 : ""));
                    if (日志行.length > 400) 日志行 = 日志行.slice(日志行.length - 400);
                    files.write(日志文件, 日志行.join("\n"));
                    console.error(日志行[日志行.length - 1]);
                } catch (x) {}
                if (_旧UncaughtHandler) { try { _旧UncaughtHandler.uncaughtException(t, e); } catch (x2) {} }
            }
        }));
} catch (e) {}

// 一、单实例守卫：同一时间只许跑一份
var 运行锁文件 = 痕迹目录 + "/网页图片批量下载器_运行锁.txt";
var 我的引擎号 = (function () {
    try { var s = String(engines.myEngine().id || ""); if (s) return s; } catch (e) {}
    return "x" + Math.floor(Math.random() * 1e9);
})();
function 锁读() {
    try { if (files.exists(运行锁文件)) return String(files.read(运行锁文件) || ""); } catch (e) {}
    return "";
}
function 锁拆(s) {
    var p = String(s || "").split("|");
    return {
        谁: p[0] || "", 时: parseInt(p[1], 10) || 0,
        前: String(p[2] || "") === "1",
        有窗: p.length > 3 ? (String(p[3]) === "1") : null,
        任务ID: p.length > 4 ? parseInt(p[4], 10) : null
    };
}
function 锁别人活着() {
    var o = 锁拆(锁读());
    if (!o.谁 || o.谁 === 我的引擎号) return false;
    // v3.21：锁龄新≠人活着——换引擎/forceStop 杀掉的实例会留下新鲜锁，先到 engines.all() 点名
    var 在 = false;
    try {
        engines.all().forEach(function (e) {
            if (String(e.getSource()).indexOf("网页图片批量下载器") >= 0 && String(e.id) === o.谁) 在 = true;
        });
    } catch (eE) { 在 = true; }   // 点不了名的环境保守判活（旧口径）
    if (!在) return false;        // 锁上的人不在场＝僵尸锁 → 判死
    return (Date.now() - o.时) < 12000;
}
function 我在前台() {
    try { return !!activity.hasWindowFocus(); } catch (e) { return true; }
}
function 有窗口() {
    try {
        if (activity.isFinishing()) return false;
        try { if (activity.isDestroyed()) return false; } catch (e0) {}
        return !!activity.getWindow().getDecorView().getWindowToken();
    } catch (e) { return true; }
}
function 我的任务ID() { try { return activity.getTaskId(); } catch (e) { return -1; } }
var 锁我时 = 0;
function 锁心跳() {
    var o = 锁拆(锁读());
    var 别人活 = !!o.谁 && o.谁 !== 我的引擎号 && (Date.now() - o.时) < 12000;
    if (别人活 && o.时 > 锁我时) return false;      // 他比我先写/刚跳过 → 我认输
    锁我时 = Date.now();
    try { files.write(运行锁文件, 我的引擎号 + "|" + 锁我时 + "|" + (我在前台() ? "1" : "0") + "|" + (有窗口() ? "1" : "0") + "|" + 我的任务ID()); } catch (e) {}
    return true;
}
var 已让位 = false;
function 锁释放() {
    try { if (锁拆(锁读()).谁 === 我的引擎号) files.remove(运行锁文件); } catch (e) {}
}
function 让位退出() {
    if (已让位) return;
    已让位 = true;
    锁释放();
    try { 退出收尾(); } catch (eY) {}      // v3.88：退出前先销毁网页内核、清大缓存
    try { sleep(200); } catch (e) {}
    try { exit(); } catch (e) {}
}
function 锁别人有窗() {
    var o = 锁拆(锁读());
    if (!(o.谁 && o.谁 !== 我的引擎号 && (Date.now() - o.时) < 12000)) return false;
    if (o.有窗 === null) return !!o.前;
    return o.有窗;
}
var 唤前回执文件 = 痕迹目录 + "/网页图片批量下载器_唤前回执.txt";
function 接管锁(老号) {
    记日志("唤前喊不动（后台提窗被安卓拦或无回执）→ 本实例接管，老实例(" + 老号 + ")退场");
    try { files.write(命令文件, "退位 " + 老号); } catch (e0) {}
    锁我时 = Date.now();
    try { files.write(运行锁文件, 我的引擎号 + "|" + 锁我时 + "|1|" + (有窗口() ? "1" : "0") + "|" + 我的任务ID()); } catch (e1) {}
}
(function 启动裁决() {
    if (!锁别人活着()) {
        锁心跳();
        if (锁拆(锁读()).谁 === 我的引擎号) return;    // 干干净净，我是主人
    }
    var 老 = 锁拆(锁读());
    var 老号 = 老.谁 || "";
    if (老号 && 锁别人活着() && 锁别人有窗()) {
        // ui 模式主线程＝UI线程，这里绝不能 sleep（AutoX 抛「不能在UI线程执行阻塞操作」＝启动炸死）
        // 心跳 5s 一跳：锁龄 ≤6s ⇒ 老实例真活着 → 发唤前令让老实例自己提窗，新实例退场
        // 锁龄 >6s ⇒ 老实例多半已死（僵尸锁，如刚被最近任务划掉）→ 直接接管，最多等 6s 就能进
        var 锁龄 = Date.now() - (老.时 || 0);
        if (锁龄 <= 6000) {
            try { toast("「" + APP_NAME + "」已在运行，正在切回…"); } catch (e) {}
            try { files.write(命令文件, "唤前 " + 老号); } catch (e5) {}
            记日志("启动裁决：老实例(" + 老号 + ")锁龄" + 锁龄 + "ms 判活 → 唤前令，本实例让位");
            threads.start(function () { 让位退出(); });
        } else {
            记日志("启动裁决：老实例(" + 老号 + ")锁龄" + 锁龄 + "ms 判僵尸 → 本实例接管");
            接管锁(老号);
        }
        return;
    }
    if (老号 && 锁别人活着()) {                          // 活着但窗口没了＝真空壳 → 直接接管
        try { files.write(命令文件, "退位 " + 老号); } catch (e3) {}
        锁我时 = Date.now();
        try { files.write(运行锁文件, 我的引擎号 + "|" + 锁我时 + "|1|" + (有窗口() ? "1" : "0") + "|" + 我的任务ID()); } catch (e4) {}
        return;
    }
    锁心跳();                                           // 兜底：极罕见的同起互踩，再跳一次
})();

// 二、设置（存本机 JSON）
var 设置版本 = 3;
var 设置 = {
    设置版本: 2,
    最小宽: 0, 最小高: 0, 最大宽: 0, 最大高: 0,   // 0＝不限
    顺序: "网页",
    倒序: false,
    目录: "/storage/emulated/0/批量下载",
    带Referer: false,
    伪装UA: false,
    预存全页: true,
    实时搬图: true,
    缓存上限MB: 1024,
    下载后加密: true,
    夹加密偏好: {},
    全图排布: "剪裁",
    智能凑竖版: true,
    凑竖版N: 7,
    主视图: "原",
    历史URL: [],
    收藏: [],
    滚动位置: [],
    相册模式: "文件夹",
    相册夹样式: "列表",
    平铺样式: "图",          // v4.32：平铺的一级下二级——"图"＝全部图片平铺；"夹"＝文件夹平铺（4 个一行）
    并列只展: true,          // v4.04：true＝当前（并列夹只开一个，开新的关旧的）；false＝展开多少都不自动收
    上次页面: "网页",
    启动页: "自动",
    相册排序: "排序位",
    单图按钮: "底部",
    单图按钮X: -1,
    单图按钮Y: -1,
    单图按钮边: 54,
    看图播完: "下一个",
    裁剪比例: "自由",        // v4.30：剪切框比例预设（自由/1:1/4:3/3:4/16:9/9:16/2:3/3:2），记住最后一次
    看图解码上限: 2048,
    单图层型: "硬",
    缩略显示: "截取",        // v3.71：缩略图显示策略——"截取"＝铺满正方格裁边（默认）；"全比例"＝整张塞进格子、空处填咖啡底
    本地收藏: []
};
function 存设置() { try { files.write(设置文件, JSON.stringify(设置, null, 2)); } catch (e) {} }
function 读设置() {
    var o = null;
    try { o = JSON.parse(files.read(设置文件)); } catch (e) {}
    if (o) for (var k in 设置) if (typeof o[k] === typeof 设置[k]) 设置[k] = o[k];
    //   收藏夹确保是数组。老数据不丢。
    try {
        var _h = 设置.历史URL || [], _n = [];
        for (var _i = 0; _i < _h.length; _i++) {
            var _e = _h[_i];
            if (typeof _e === "string") { if (_e) _n.push({ u: _e, t: "" }); }
            else if (_e && _e.u) _n.push({ u: String(_e.u), t: String(_e.t || "") });
        }
        设置.历史URL = _n;
        var _f = 设置.收藏;
        if (!(_f && typeof _f.length === "number")) 设置.收藏 = [];
    } catch (e) {}
    try {
        if (!o || o.设置版本 !== 设置版本) {
            设置.顺序 = "网页";
            设置.倒序 = false;
            设置.相册排序 = "排序位";
            设置.设置版本 = 设置版本;
            存设置();
        }
    } catch (e) {}
    try { 迁移收藏为名键(); } catch (e) {}
    try {
        if (设置.相册排序 === "时间↓" || 设置.相册排序 === "时间↑") { 设置.相册排序 = "排序位"; 存设置(); }
    } catch (e) {}
}

//   规则（用户 2026-10-21 定）：
var 同步设置文件 = 痕迹目录 + "同步设置.json";
var 同步设置 = { 自动开: false, 间隔秒: 300, 节流秒: 30 };
(function 读同步设置() {
    try {
        var j = JSON.parse(files.read(同步设置文件));
        if (j && typeof j === "object") {
            if (typeof j.自动开 === "boolean") 同步设置.自动开 = j.自动开;
            if (typeof j.间隔秒 === "number" && j.间隔秒 >= 60) 同步设置.间隔秒 = j.间隔秒;
            if (typeof j.节流秒 === "number" && j.节流秒 >= 3 && j.节流秒 !== 10) 同步设置.节流秒 = j.节流秒;   // v5.29：节流默认30秒，旧默认10视为未设置
        }
    } catch (e) {}
})();
function 存同步设置() { try { files.write(同步设置文件, JSON.stringify(同步设置)); } catch (e) {} }

var 实例文件 = 痕迹目录 + "实例.json";
var 本机实例 = "";
(function 备实例号() {
    try {
        var j = JSON.parse(files.read(实例文件));
        if (j && j.实例号 && /^S3-[0-9A-Z]{4}-[0-9A-Z]{4}$/.test(String(j.实例号))) { 本机实例 = String(j.实例号); return; }
    } catch (e) {}
    var 字母 = "0123456789ABCDEFGHJKLMNPQRSTUVWXYZ";   // 去掉 I O，防看错
    var 随 = new java.util.Random(), a = "", b = "", i;
    for (i = 0; i < 4; i++) a += 字母.charAt(随.nextInt(字母.length));
    for (i = 0; i < 4; i++) b += 字母.charAt(随.nextInt(字母.length));
    本机实例 = "S3-" + a + "-" + b;
    try { files.write(实例文件, JSON.stringify({ 实例号: 本机实例, 生成时间: Date.now() })); } catch (e) {}
    记日志("云同步：生成实例号 " + 本机实例);
})();

var 同步态 = {
    忙: false, 阶段: "空闲", 说明: "",
    待上传: 0, 待下载: 0, 忽略: 0, 已传: 0, 已下: 0, 待搬: 0, 已搬: 0,
    上次: 0, 上次结果: "", 默认实例: "", 登记读到: false, 对账时: 0,
    本地数: 0, 账本数: 0, 云端数: 0, 扫描毫秒: 0, 线路: "",
    总: 0, 当前: "", 外部: false, 心跳时: 0,
    版本: 0, 云端版本: 0, 基线: "未读", 基线说明: "",
    待删云端: 0, 已删: 0, 我能写: false, 接管中: false
};

var 同_云端根 = "相册备份/";
var 同_镜像前缀 = "相册备份/";
var 同_登记键 = "相册备份/实例登记.json";
var 同_版本键 = "相册备份/版本.json";
var 同_资料前缀 = "相册备份/资料备份/";
var 同_UA = "rclone/v1.74.0";
var 同_R2候选 = ["/storage/emulated/0/脚本/r2_config.ini",
                 "/storage/emulated/0/r2_config.ini"];
var 同_凭据 = null, 同_凭据试过 = false;

var 同_封到 = 0, 同_退避档 = 0, 同_退避表 = [30, 60, 120, 240, 480, 900, 1800];

/* =====================================================================
 * ★v5.14 云相册内核（FOX云相册/ 单上传权模型）注入块
 * 云端键：FOX云相册/账本.json｜云端空账.json｜文件库/<代号>｜账本历史/账本_vNNNNN.json(留20)｜登记.json
 * 账本行：文件名(下载目录相对路径)/字节数/SHA256/修改时间/修改时间戳/终身代号(SHA256-字节数)/来源/代号来源/定格/类型
 * 代号=内容ID（明文口径：本地是密文就解密后算，落盘形态不摆布ID）
 * 加密沿用软件自带逻辑：上传侧读到明文先内存加密再上云（密文恒多9字节，云端永无明文）；
 * 下载落盘形态跟随本机夹加密偏好；单文件超50MB不传（自带规矩）
 * 上传=PUT(x-amz-meta-sha256)+HEAD回读校验；删除=1000/批+回列；跟随删超5%刹车；下载机最多5轮
 * ===================================================================== */
var 核_云端根 = "FOX云相册/";
var 核_账本键 = 核_云端根 + "账本.json";
var 核_空账键 = 核_云端根 + "云端空账.json";
var 核_库前缀 = 核_云端根 + "文件库/";
var 核_史前缀 = 核_云端根 + "账本历史/";
var 核_登记键 = 核_云端根 + "登记.json";
var 核_史保留 = 20;
var 核_批删上限 = 1000;
var 核_状态根 = "/storage/emulated/0/脚本/网页图片批量下载器_云相册内核";
var 核_本地仓 = 核_状态根 + "/本地仓";
var 核_留账数 = 5;
var 核_锁 = new java.util.concurrent.locks.ReentrantLock();
var 核_忙 = false;
var 核_凭据缓存 = null;
var 核_上次刷 = 0;

/* ---------- 小工具 ---------- */
function 核_读文本(路径) {
    try {
        var f = new java.io.File(路径);
        if (!f.exists()) return null;
        var 输入 = new java.io.FileInputStream(f);
        var 出 = new java.io.ByteArrayOutputStream();
        var 缓 = util.java.array("byte", 65536);
        var n;
        while ((n = 输入.read(缓)) > 0) 出.write(缓, 0, n);
        输入.close();
        return String(new java.lang.String(出.toByteArray(), "UTF-8"));
    } catch (e) { return null; }
}
function 核_写文本(路径, 文) {
    var f = new java.io.File(路径);
    var 父 = f.getParentFile();
    if (父 != null && !父.exists()) 父.mkdirs();
    var 输出 = new java.io.FileOutputStream(f);
    输出.write(new java.lang.String(文).getBytes("UTF-8"));
    输出.close();
}
function 核_读全字节(路径) {
    var 输入 = new java.io.FileInputStream(路径);
    var 出 = new java.io.ByteArrayOutputStream();
    var 缓 = util.java.array("byte", 65536);
    var n;
    while ((n = 输入.read(缓)) > 0) 出.write(缓, 0, n);
    输入.close();
    return 出.toByteArray();
}
function 核_取字节(串) { return new java.lang.String(String(串)).getBytes("UTF-8"); }
function 核_字节转文字(字节) { return String(new java.lang.String(字节, "UTF-8")); }
function 核_十六(字节) {
    var 甲 = "0123456789abcdef", 出 = "";
    for (var i = 0; i < 字节.length; i++) {
        var v = 字节[i] & 0xff;
        出 += 甲.charAt(v >> 4) + 甲.charAt(v & 0xf);
    }
    return 出;
}
function 核_补零(n, 宽) { var s = String(n); while (s.length < 宽) s = "0" + s; return s; }
function 核_字节SHA256(字节) {
    var md = java.security.MessageDigest.getInstance("SHA-256");
    md.update(字节);
    return 核_十六(md.digest());
}
function 核_字节MD5b64(字节) {
    var md = java.security.MessageDigest.getInstance("MD5");
    md.update(字节);
    return String(android.util.Base64.encodeToString(md.digest(), android.util.Base64.NO_WRAP));
}
function 核_字节MD5hex(字节) {
    var md = java.security.MessageDigest.getInstance("MD5");
    md.update(字节);
    return 核_十六(md.digest());
}
function 核_文件SHA256流式(路径) {
    var md = java.security.MessageDigest.getInstance("SHA-256");
    var 进 = new java.io.FileInputStream(路径);
    var 缓 = util.java.array("byte", 1048576);
    var n;
    while ((n = 进.read(缓)) > 0) md.update(缓, 0, n);
    进.close();
    return 核_十六(md.digest());
}
function 核_HMAC字节(密钥字节, 数据字节) {
    var mac = javax.crypto.Mac.getInstance("HmacSHA256");
    mac.init(new javax.crypto.spec.SecretKeySpec(密钥字节, "HmacSHA256"));
    return mac.doFinal(数据字节);
}
function 核_时间串(毫秒) {
    var d = new Date(毫秒);
    return d.getFullYear() + "-" + 核_补零(d.getMonth() + 1, 2) + "-" + 核_补零(d.getDate(), 2)
        + " " + 核_补零(d.getHours(), 2) + ":" + 核_补零(d.getMinutes(), 2) + ":" + 核_补零(d.getSeconds(), 2);
}
function 核_现在时间串() { return 核_时间串(Date.now()); }
function 核_现在账名后缀() {
    var d = new Date();
    return d.getFullYear() + 核_补零(d.getMonth() + 1, 2) + 核_补零(d.getDate(), 2)
        + "_" + 核_补零(d.getHours(), 2) + 核_补零(d.getMinutes(), 2) + 核_补零(d.getSeconds(), 2);
}
function 核_现UTC串() {
    var u = new Date();
    return u.getUTCFullYear() + 核_补零(u.getUTCMonth() + 1, 2) + 核_补零(u.getUTCDate(), 2)
        + "T" + 核_补零(u.getUTCHours(), 2) + 核_补零(u.getUTCMinutes(), 2) + 核_补零(u.getUTCSeconds(), 2) + "Z";
}
function 核_痕迹落盘(文) { try { 记日志("[云相册] " + 文); } catch (e) { } }

/* ---------- 环境 ---------- */
function 核_占根() {
    var 根 = String(设置.目录 || "").replace(/\/+$/, "");
    if (!根 || !new java.io.File(根).exists()) throw new Error("下载目录不存在：" + 根);
    return 根;
}
function 核_谁() {
    return (本机实例 && String(本机实例)) ? String(本机实例) : ("手机-" + String(android.os.Build.MODEL || "未知"));
}
function 核_取凭据() {
    if (核_凭据缓存) return 核_凭据缓存;
    var c = 同_取凭据();
    if (!c) throw new Error("没找到 R2 凭据（/脚本/r2_config.ini）");
    var 区域 = (c.区域 && String(c.区域) !== "auto") ? String(c.区域) : "us-east-1";
    核_凭据缓存 = { 访问键: c.ak, 密钥: c.sk, 端点: c.基址, 主机: c.主机, 桶: c.桶, 区域: 区域 };
    return 核_凭据缓存;
}
function 核_重读凭据() {
    核_凭据缓存 = null;
    try { 同_重读凭据(); } catch (e) { }
}
function 核_该跳过(名) {
    var n = String(名);
    if (!n) return true;
    if (n.charAt(0) === ".") return true;
    if (n === 回收站名 || n === 缩略图夹名) return true;
    if (n === "_缩略图镜像" || n === "_临时" || n === "_同步镜像") return true;
    return false;
}

/* ---------- 纯逻辑层（与电脑版内核逐条对齐） ---------- */
function 核_PY字符串(s) {
    var 出 = '"';
    for (var i = 0; i < s.length; i++) {
        var c = s.charAt(i), code = s.charCodeAt(i);
        if (c === '"') 出 += '\\"';
        else if (c === '\\') 出 += '\\\\';
        else if (c === '\n') 出 += '\\n';
        else if (c === '\r') 出 += '\\r';
        else if (c === '\t') 出 += '\\t';
        else if (code === 8) 出 += '\\b';
        else if (code === 12) 出 += '\\f';
        else if (code < 0x20) 出 += '\\u' + 核_补零(code.toString(16), 4);
        else 出 += c;
    }
    return 出 + '"';
}
function 核_py比较(a, b) {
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
function 核_规范JSON(v) {
    if (v === null || v === undefined) return "null";
    var t = typeof v;
    if (t === "string") return 核_PY字符串(v);
    if (t === "number") {
        if (v !== v || v === Infinity || v === -Infinity) return "null";
        return String(v);
    }
    if (t === "boolean") return v ? "true" : "false";
    if (v instanceof Array) {
        var 件 = [];
        for (var i = 0; i < v.length; i++) 件.push(核_规范JSON(v[i]));
        return "[" + 件.join(", ") + "]";
    }
    var 键 = Object.keys(v).sort(核_py比较), 项 = [];
    for (var j = 0; j < 键.length; j++) 项.push(核_PY字符串(键[j]) + ": " + 核_规范JSON(v[键[j]]));
    return "{" + 项.join(", ") + "}";
}
function 核_账本内容MD5(包) {
    var 区 = {}, 键 = Object.keys(包);
    for (var i = 0; i < 键.length; i++) if (键[i] !== "内容MD5") 区[键[i]] = 包[键[i]];
    return 核_字节MD5hex(核_取字节(核_规范JSON(区)));
}
function 核_可沿用(旧行, 新行) {
    if (!旧行) return false;
    if (Number(旧行["字节数"]) !== Number(新行["字节数"])) return false;
    return Math.abs(Number(旧行["修改时间戳"] || 0) - Number(新行["修改时间戳"] || 0)) < 0.002;
}
function 核_空夹行(相对路径) {
    return { "文件名": 相对路径, "字节数": 0, "SHA256": "", "修改时间": "", "修改时间戳": 0,
        "终身代号": "", "来源": "", "代号来源": "", "定格": "", "类型": "空文件夹" };
}
function 核_文件行(相对路径, 字节数, 修改毫秒值, sha256hex) {
    var 时串 = 核_时间串(修改毫秒值), 秒 = 修改毫秒值 / 1000;
    return { "文件名": 相对路径, "字节数": 字节数, "SHA256": sha256hex || "", "修改时间": 时串,
        "修改时间戳": 秒, "终身代号": sha256hex ? (sha256hex + "-" + 字节数) : "",
        "来源": "", "代号来源": "", "定格": 时串 + "|" + 字节数, "类型": "文件" };
}
function 核_镜像动作(云行, 本行, 本地同代号路径s) {
    if (云行["类型"] === "空文件夹") {
        if (!本行) return "建空夹";
        if (本行["类型"] === "空文件夹") return "一致";
        return "云空夹撤销·本地有文件";
    }
    var 代号 = 云行["终身代号"];
    if (本行 && 本行["终身代号"] === 代号) return "一致";
    if (本行) return Number(本行["字节数"]) !== Number(云行["字节数"]) ? "R2下载·云端更新" : "冲突·本地为准";
    if (本地同代号路径s && 本地同代号路径s.length === 1) return "流转 ← " + 本地同代号路径s[0];
    return "R2下载";
}
function 核_本地多出动作(本行, 云代号集, 云空夹路径集) {
    if (本行["类型"] === "空文件夹") return 云空夹路径集[本行["文件名"]] ? null : "跟随删（云空夹已撤）";
    if (本行["终身代号"] && !云代号集[本行["终身代号"]]) return "跟随删（云文件已删）";
    return null;
}
function 核_对账状态(云行, 本行, 我是上传机) {
    // ★ 新模型口径：上传机面前本地实时账是正身——云端有、本地没有＝本机删了该删云端，绝不是下载
    if (!云行) return "本地多出·不动";
    if (!本行) return 我是上传机 ? "本地已删·云端该删" : "云端独有";
    if ((云行["终身代号"] || "") !== (本行["终身代号"] || "")) return "不一致";
    return "一致";
}
function 核_删除刹车(待删数, 账本总行数) {
    if (账本总行数 <= 0) return false;
    return 待删数 > Math.max(1, Math.floor(账本总行数 * 5 / 100));
}
function 核_严格编码(s, 保斜杠) {
    var 出 = "", 甲 = "0123456789ABCDEF", 字节 = 核_取字节(s);
    for (var i = 0; i < 字节.length; i++) {
        var b = 字节[i] & 0xff;
        if ((b >= 65 && b <= 90) || (b >= 97 && b <= 122) || (b >= 48 && b <= 57)
            || b === 45 || b === 95 || b === 46 || b === 126) {
            出 += String.fromCharCode(b);
        } else if (b === 47 && 保斜杠) {
            出 += "/";
        } else {
            出 += "%" + 甲.charAt(b >> 4) + 甲.charAt(b & 0xf);
        }
    }
    return 出;
}
function 核_规范查询串(查询对) {
    var 键 = Object.keys(查询对).sort(核_py比较), 件 = [];
    for (var i = 0; i < 键.length; i++) 件.push(核_严格编码(键[i], false) + "=" + 核_严格编码(查询对[键[i]], false));
    return 件.join("&");
}
function 核_签名构造(方法, 主机, 桶, 对象键, 查询对, 头们, 载荷哈希, 访问键, 密钥, 区域, xAmzDate) {
    var 全头 = { "host": 主机 };
    var 键s = Object.keys(头们);
    for (var i = 0; i < 键s.length; i++) 全头[键s[i].toLowerCase()] = String(头们[键s[i]]).replace(/\s+/g, " ").replace(/^\s+|\s+$/g, "");
    var 头名s = Object.keys(全头).sort(核_py比较), 规范头 = "";
    for (var j = 0; j < 头名s.length; j++) 规范头 += 头名s[j] + ":" + 全头[头名s[j]] + "\n";
    var 签头串 = 头名s.join(";");
    var 规范URI = "/" + 桶 + (对象键 ? "/" + 核_严格编码(对象键, true) : "");
    var 规范请求 = 方法 + "\n" + 规范URI + "\n" + 核_规范查询串(查询对) + "\n" + 规范头 + "\n" + 签头串 + "\n" + 载荷哈希;
    var 日期 = xAmzDate.slice(0, 8);
    var 作用域 = 日期 + "/" + 区域 + "/s3/aws4_request";
    var 待签 = "AWS4-HMAC-SHA256\n" + xAmzDate + "\n" + 作用域 + "\n" + 核_字节SHA256(核_取字节(规范请求));
    var k日期 = 核_HMAC字节(核_取字节("AWS4" + 密钥), 核_取字节(日期));
    var k签名 = 核_HMAC字节(核_HMAC字节(核_HMAC字节(核_HMAC字节(k日期, 核_取字节(区域)), 核_取字节("s3")), 核_取字节("aws4_request")), 核_取字节(待签));
    var 签名 = 核_十六(k签名);
    return { 授权: "AWS4-HMAC-SHA256 Credential=" + 访问键 + "/" + 作用域 + ", SignedHeaders=" + 签头串 + ", Signature=" + 签名 };
}

/* ---------- R2 直连 ---------- */
function 核_裸连接(方法, url串, 头们, 体字节, 流源路径, 流长) {
    var 连 = new java.net.URL(url串).openConnection();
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
            var 进 = new java.io.FileInputStream(流源路径);
            var 缓 = util.java.array("byte", 1048576), n;
            while ((n = 进.read(缓)) > 0) 出.write(缓, 0, n);
            进.close(); 出.close();
        } else {
            连.setFixedLengthStreamingMode(体字节.length);
            var 出2 = 连.getOutputStream();
            出2.write(体字节);
            出2.close();
        }
    }
    var 码 = 连.getResponseCode();
    var 流 = (码 >= 200 && 码 < 300) ? 连.getInputStream() : 连.getErrorStream();
    var 体 = null;
    if (流 != null) {
        var 出3 = new java.io.ByteArrayOutputStream(), 缓3 = util.java.array("byte", 65536), n3;
        while ((n3 = 流.read(缓3)) > 0) 出3.write(缓3, 0, n3);
        流.close();
        体 = 出3.toByteArray();
    }
    var 响头 = {}, i2 = 0;
    while (true) {
        var 名 = 连.getHeaderFieldKey(i2), 值 = 连.getHeaderField(i2);
        if (名 == null && 值 == null) break;
        if (名 != null) 响头[String(名).toLowerCase()] = String(值);
        i2++;
    }
    连.disconnect();
    return { 状态: 码, 头: 响头, 体: 体 };
}
function 核_S3请求(方法, 对象键, 查询对, 额外头, 载荷哈希标记, 体字节, 流源路径, 流长) {
    var c = 核_取凭据();
    var xAmzDate = 核_现UTC串();
    var 头们 = { "x-amz-date": xAmzDate, "x-amz-content-sha256": 载荷哈希标记 };
    var 键s = Object.keys(额外头 || {});
    for (var i = 0; i < 键s.length; i++) 头们[键s[i].toLowerCase()] = 额外头[键s[i]];
    var 签 = 核_签名构造(方法, c.主机, c.桶, 对象键, 查询对 || {}, 头们, 载荷哈希标记, c.访问键, c.密钥, c.区域, xAmzDate);
    头们["Authorization"] = 签.授权;
    var url = c.端点 + "/" + c.桶 + (对象键 ? "/" + 核_严格编码(对象键, true) : "");
    if (查询对 && Object.keys(查询对).length) url += "?" + 核_规范查询串(查询对);
    return 核_裸连接(方法, url, 头们, 体字节 || null, 流源路径 || null, 流长 || 0);
}
function 核_XML反转义(s) {
    return s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'").replace(/&apos;/g, "'").replace(/&amp;/g, "&");
}
function 核_XML转义(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function 核_列举代号() {
    var 出 = {}, 令牌 = null;
    while (true) {
        var 查 = { "list-type": "2", "prefix": 核_库前缀, "max-keys": "1000" };
        if (令牌) 查["continuation-token"] = 令牌;
        var 响 = 核_S3请求("GET", null, 查, {}, 核_字节SHA256(核_取字节("")), null, null, 0);
        if (响.状态 !== 200) throw new Error("列举失败 HTTP " + 响.状态 + "：" + (响.体 ? 核_字节转文字(响.体).slice(0, 300) : ""));
        var 文 = 核_字节转文字(响.体), re = /<Key>([^<]+)<\/Key>/g, m;
        while ((m = re.exec(文)) !== null) {
            var 键 = 核_XML反转义(m[1]);
            if (键.indexOf(核_库前缀) === 0 && 键.length > 核_库前缀.length) 出[键.slice(核_库前缀.length)] = true;
        }
        var mt = /<NextContinuationToken>([^<]+)<\/NextContinuationToken>/.exec(文);
        if (/<IsTruncated>true<\/IsTruncated>/.test(文) && mt) 令牌 = 核_XML反转义(mt[1]);
        else break;
    }
    return 出;
}
function 核_取对象(键) {
    var 响 = 核_S3请求("GET", 键, {}, {}, 核_字节SHA256(核_取字节("")), null, null, 0);
    if (响.状态 === 404 || (响.状态 === 403 && 响.体 && /NoSuchKey/.test(核_字节转文字(响.体)))) return null;
    if (响.状态 !== 200) throw new Error("取对象失败 " + 键 + " HTTP " + 响.状态);
    return 响.体;
}
function 核_放对象(键, 数据) {
    var 响 = 核_S3请求("PUT", 键, {}, {}, 核_字节SHA256(数据), 数据, null, 0);
    if (响.状态 !== 200) throw new Error("放对象失败 " + 键 + " HTTP " + 响.状态 + "：" + (响.体 ? 核_字节转文字(响.体).slice(0, 200) : ""));
}
function 核_对象存在(键) {
    var 响 = 核_S3请求("HEAD", 键, {}, {}, 核_字节SHA256(核_取字节("")), null, null, 0);
    if (响.状态 === 200) return { 在: true, 头: 响.头 };
    if (响.状态 === 404) return { 在: false, 头: {} };
    throw new Error("HEAD " + 键 + " HTTP " + 响.状态);
}
function 核_上传文件(绝对路径, 代号) {
    // 原版加密闸：读到非 FOX 明文 → 内存加密再上云，明文绝不落云端；密文恒比明文多 9 字节
    var b = 核_读全字节(绝对路径);
    var 载荷 = b;
    if (!是FOX头(b)) {
        载荷 = 加密字节(b);
        if (载荷 === b && b.length >= 32) throw new Error("加密失败，此件不传：" + 代号);
    }
    var 响 = 核_S3请求("PUT", 核_库前缀 + 代号, {},
        { "x-amz-meta-sha256": 代号.split("-")[0], "x-amz-meta-bytes": 代号.split("-")[1] },
        核_字节SHA256(载荷), 载荷, null, 0);
    if (响.状态 !== 200) throw new Error("上传 HTTP " + 响.状态 + "：" + (响.体 ? 核_字节转文字(响.体).slice(0, 200) : ""));
    var 头 = 核_对象存在(核_库前缀 + 代号);
    if (!头.在) throw new Error("上传后 HEAD 404：" + 代号);
    if ((头.头["x-amz-meta-sha256"] || "") !== 代号.split("-")[0]) throw new Error("回读元数据 sha256 不符：" + 代号);
    var 云长 = parseInt(头.头["content-length"] || "-1", 10);
    if (云长 !== 载荷.length) throw new Error("回读字节数不符：" + 代号 + " 云端" + 云长 + " 发送" + 载荷.length);
    return 载荷.length;
}
function 核_下载对象(代号, 目标路径, 相对路径p) {
    var 期望sha = 代号.split("-")[0], 期望长 = parseInt(代号.split("-")[1], 10);
    var 响 = 核_S3请求("GET", 核_库前缀 + 代号, {}, {}, 核_字节SHA256(核_取字节("")), null, null, 0);
    if (响.状态 !== 200) throw new Error("下载 HTTP " + 响.状态 + "：" + 代号);
    var 明 = 解密字节(响.体);
    var sha = 核_字节SHA256(明);
    if (sha !== 期望sha || 明.length !== 期望长) throw new Error("下载校验不符：" + 代号 + " 得到" + sha + "/" + 明.length);
    // 落盘形态跟随本机自带加密偏好（夹加密偏好 / 下载后自动加密）
    var 落 = 明;
    try { if (夹要加密(String(相对路径p || ""))) 落 = 加密字节(明); } catch (eF) { 落 = 明; }
    var f = new java.io.File(目标路径), 父 = f.getParentFile();
    if (父 != null && !父.exists()) 父.mkdirs();
    var 输出 = new java.io.FileOutputStream(f);
    输出.write(落);
    输出.close();
    return 明.length;
}
function 核_批量删(键s, 进度) {
    var 总 = 0;
    for (var i = 0; i < 键s.length; i += 核_批删上限) {
        var 批 = 键s.slice(i, i + 核_批删上限);
        var xml = '<?xml version="1.0" encoding="UTF-8"?>\n<Delete xmlns="http://s3.amazonaws.com/doc/2006-03-01/"><Quiet>true</Quiet>';
        for (var j = 0; j < 批.length; j++) xml += "<Object><Key>" + 核_XML转义(批[j]) + "</Key></Object>";
        xml += "</Delete>";
        var 体 = 核_取字节(xml);
        var 响 = 核_S3请求("POST", null, { "delete": "" },
            { "content-md5": 核_字节MD5b64(体), "content-type": "application/xml" },
            核_字节SHA256(体), 体, null, 0);
        if (响.状态 !== 200) throw new Error("批量删 HTTP " + 响.状态 + "：" + (响.体 ? 核_字节转文字(响.体).slice(0, 300) : ""));
        总 += 批.length;
        if (进度) 进度("已删 " + 总 + "/" + 键s.length);
    }
    var 剩 = 核_列举代号(), 残 = [];
    for (var k = 0; k < 键s.length; k++) {
        if (键s[k].indexOf(核_库前缀) === 0 && 剩[键s[k].slice(核_库前缀.length)]) 残.push(键s[k]);
    }
    return { 总: 总, 残留: 残 };
}

/* ---------- 云端账本/登记 ---------- */
function 核_云端账本状态() {
    try {
        if (核_对象存在(核_空账键).在) return { 账: null, 坏: null };
    } catch (e0) { }
    try {
        var 数据 = 核_取对象(核_账本键);
        if (数据 == null) return { 账: null, 坏: null };
        var 包 = JSON.parse(核_字节转文字(数据));
        if (!包 || !包["清单"]) return { 账: null, 坏: "结构不对" };
        if (核_账本内容MD5(包) !== 包["内容MD5"]) return { 账: null, 坏: "内容MD5不符" };
        return { 账: 包, 坏: null };
    } catch (e) {
        var es = String(e);
        if (/取对象失败.*404/.test(es)) return { 账: null, 坏: null };
        if (/Interrupted|SocketException|SocketTimeout|Connection|SSL|stream was reset/i.test(es)) throw new Error("云端暂时读不上（" + es.substring(0, 80) + "），下轮再试");
        return { 账: null, 坏: es };
    }
}
function 核_取云端账本安全() { return 核_云端账本状态().账; }
function 核_取云端账本() {
    var s = 核_云端账本状态();
    if (s.坏) throw new Error("云端账本损坏: " + s.坏);
    return s.账;
}
function 核_读登记云() {
    try {
        var 数据 = 核_取对象(核_登记键);
        if (数据 == null) return {};
        return JSON.parse(核_字节转文字(数据));
    } catch (e) {
        // 网络瞬时错误不许当「没人持权」处理，原样抛给上层重试
        if (/Interrupted|SocketException|SocketTimeout|Connection|SSL|stream was reset|取对象失败/i.test(String(e))) throw e;
        return {};
    }
}
function 核_写登记云(册) { 核_放对象(核_登记键, 核_取字节(JSON.stringify(册))); }
function 核_登记持权(谁的) {
    var 册 = 核_读登记云();
    册["持上传权"] = 谁的;
    册["登记时间"] = 核_现在时间串();
    核_写登记云(册);
}
function 核_查持权() { return (核_读登记云()["持上传权"] || ""); }
function 核_刷权显() {
    try {
        var 持 = 核_查持权();
        同步态.默认实例 = 持 || "";
        同步态.我能写 = !!持 && 持 === 核_谁();
    } catch (e) { }
}

/* ---------- 本地账本仓 ---------- */
function 核_读登记册() {
    try {
        var 文 = 核_读文本(核_状态根 + "/下级模块/登记册.json");
        if (文) return JSON.parse(文);
    } catch (e) { }
    return {};
}
function 核_写登记册(册) {
    核_写文本(核_状态根 + "/下级模块/登记册.json", JSON.stringify(册));
}
function 核_登记来源(代号, 来源) {
    var 册 = 核_读登记册();
    if (册[代号] === 来源) return;
    册[代号] = 来源;
    核_写登记册(册);
}
function 核_账本清单() {
    if (!new java.io.File(核_本地仓).isDirectory()) return [];
    var arr = new java.io.File(核_本地仓).listFiles(), 出 = [];
    if (arr == null) return 出;
    for (var i = 0; i < arr.length; i++) {
        var 名 = String(arr[i].getName());
        if (名.indexOf("本地账_") === 0 && 名.indexOf(".json") === 名.length - 5) 出.push(String(arr[i].getAbsolutePath()));
    }
    出.sort();
    出.reverse();
    return 出;
}
function 核_清仓账本() {
    var 件 = 核_账本清单();
    for (var i = 核_留账数; i < 件.length; i++) { try { new java.io.File(件[i]).delete(); } catch (e) { } }
}
var 核_补丁缓存 = null;   // 直改账本内存缓存 { 路径, 包, 脏 }
var 核_补丁计时 = null;
var 核_账快 = null;        // v5.34 流水账快缓存 { 路径, 包, 刻 }——文件没换直接回内存包
var 核_近快 = null;        // v5.34 近同账快缓存 { 刻, 包 }
function 核_补丁落盘() {
    if (!核_补丁缓存 || !核_补丁缓存.脏) return;
    var c = 核_补丁缓存;
    c.包["定稿时间"] = 核_现在时间串();
    c.包["内容MD5"] = 核_账本内容MD5(c.包);
    核_写文本(c.路径, JSON.stringify(c.包, null, 1));
    c.脏 = false;
    try { 核_账快 = { 路径: c.路径, 包: c.包, 刻: new java.io.File(c.路径).lastModified() }; } catch (eK2) { }   // v5.34：排空后快缓存跟上，零重读
    核_痕迹落盘("直改账本落盘");
}
function 核_补丁排空() {
    if (核_补丁计时) { try { clearTimeout(核_补丁计时); } catch (eC) { } 核_补丁计时 = null; }
    核_锁.lock();
    try { 核_补丁落盘(); } finally { try { 核_锁.unlock(); } catch (eU) { } }
}
function 核_定稿账本(清单, 根目录) {
    核_补丁缓存 = null;   // 账本换代，直改缓存作废
    核_账快 = null;       // v5.34：换代作废快缓存
    核_锁.lock();
    try {
        var f = new java.io.File(核_本地仓);
        if (!f.exists()) f.mkdirs();
        var 账名 = "本地账_" + 核_现在账名后缀();
        var 包 = { "账名": 账名, "定稿时间": 核_现在时间串(), "根目录": 根目录, "文件数": 清单.length, "清单": 清单 };
        包["内容MD5"] = 核_账本内容MD5(包);
        核_写文本(核_本地仓 + "/" + 账名 + ".json", JSON.stringify(包, null, 1));
        核_清仓账本();
        return 核_本地仓 + "/" + 账名 + ".json";
    } finally { try { 核_锁.unlock(); } catch (eU) { } }
}
function 核_现行账路径() {
    try { 核_补丁排空(); } catch (eP) { }   // 直改缓存先落盘，保证读到最新
    try {   // v5.34 内存快缓存：最新账本文件没换（同名同刻）直接回内存包，不再反复解析5MB（老板令：操作零卡顿）
        if (核_账快 && 核_账快.包) {
            var 件0 = 核_账本清单();
            if (件0.length && 件0[0] === 核_账快.路径) {
                var f3 = new java.io.File(核_账快.路径);
                if (f3.exists() && f3.lastModified() === 核_账快.刻) return { 包: 核_账快.包, 路径: 核_账快.路径 };
            }
        }
    } catch (eQ0) { }
    var 件 = 核_账本清单();
    for (var i = 0; i < 件.length; i++) {
        try {
            var 包 = JSON.parse(核_读文本(件[i]));
            if (包 && 包["清单"] && 核_账本内容MD5(包) === 包["内容MD5"]) {
                try { 核_账快 = { 路径: 件[i], 包: 包, 刻: new java.io.File(件[i]).lastModified() }; } catch (eK3) { }
                return { 包: 包, 路径: 件[i] };
            }
        } catch (e) { }
    }
    return null;
}
function 核_现行账() {
    var r = 核_现行账路径();
    return r ? r.包 : null;
}

/* ---------- 普查/生本地账（含密文正身落盘） ---------- */
function 核_普查(根目录, 进度) {
    var 清单 = [], 计数 = 0;
    function 走(目录绝对, 相对目录) {
        var arr = new java.io.File(目录绝对).listFiles();
        if (arr == null) return;
        var 项 = [];
        for (var q = 0; q < arr.length; q++) 项.push(String(arr[q].getAbsolutePath()));
        项.sort();
        var i, 绝对, 名;
        for (i = 0; i < 项.length; i++) {
            绝对 = 项[i];
            名 = 绝对.replace(/^.*[\\/]/, "");
            if (!new java.io.File(绝对).isDirectory()) {
                if (核_该跳过(名)) continue;
                var 大小b = new java.io.File(绝对).length();
                if (大小b > 52428800) continue;   // 原版规矩：单文件超 50MB 不传
                var 相对 = 相对目录 ? (相对目录 + "/" + 名) : 名;
                清单.push(核_文件行(相对, 大小b, new java.io.File(绝对).lastModified(), ""));
                计数++;
                if (进度 && 计数 % 100 === 0) 进度("扫描 " + 计数);
            }
        }
        for (i = 0; i < 项.length; i++) {
            绝对 = 项[i];
            名 = 绝对.replace(/^.*[\\/]/, "");
            if (new java.io.File(绝对).isDirectory()) {
                if (核_该跳过(名)) continue;
                走(绝对, 相对目录 ? (相对目录 + "/" + 名) : 名);
            }
        }
    }
    走(根目录, "");
    var 全部目录 = [];
    function 收夹(目录绝对, 相对目录) {
        var arr = new java.io.File(目录绝对).listFiles();
        if (arr == null) return;
        var 有子夹 = false, 文件数 = 0;
        for (var q = 0; q < arr.length; q++) {
            if (arr[q].isDirectory()) 有子夹 = true;
            else 文件数++;
        }
        if (!有子夹 && 文件数 === 0) { 全部目录.push(相对目录); return; }
        for (var i = 0; i < arr.length; i++) {
            if (arr[i].isDirectory()) {
                var 名 = String(arr[i].getName());
                if (核_该跳过(名)) continue;
                收夹(String(arr[i].getAbsolutePath()), 相对目录 ? (相对目录 + "/" + 名) : 名);
            }
        }
    }
    收夹(根目录, "");
    全部目录.sort(核_py比较);
    for (var i2 = 0; i2 < 全部目录.length; i2++) 清单.push(核_空夹行(全部目录[i2]));
    return 清单;
}
var 核_进度存 = 核_状态根 + "/扫描继承点.json";
function 核_进度载(根目录) {
    try {
        var j = JSON.parse(核_读文本(核_进度存));
        if (j && j["根目录"] === 根目录 && j["行s"]) return j["行s"];
    } catch (e) { }
    return {};
}
function 核_进度落(根目录, 表) {
    try { 核_写文本(核_进度存, JSON.stringify({ "根目录": 根目录, "行s": 表 })); } catch (e) { }
}
function 核_生本地账(根目录, 进度, 精准云账) {
    // 精准云账=云端真账本：只信它里面 路径+字节数+修改时间完全没变 的优质行（继承SHA），其余全部重算，
    // 本地流水账/继承点/代号认领在精准模式一律不采信（老板令）；不传精准云账=普通模式（沿用+继承点+认领）
    var 登册 = 核_读登记册();
    var 清单 = 核_普查(根目录, 进度);
    var 旧 = 核_现行账();
    var 旧按路径 = {};
    if (!精准云账 && 旧) for (var q = 0; q < 旧["清单"].length; q++) 旧按路径[旧["清单"][q]["文件名"]] = 旧["清单"][q];
    var 精按 = null;
    if (精准云账) {
        精按 = {};
        for (var q2 = 0; q2 < 精准云账["清单"].length; q2++) 精按[精准云账["清单"][q2]["文件名"]] = 精准云账["清单"][q2];
    }
    var 重算 = 0, 沿用 = 0, 继承 = 0, 认领 = 0;
    var 认领集 = {};
    var 旧按指纹 = null;
    if (!精准云账 && 旧) {
        旧按指纹 = {};
        for (var q4 = 0; q4 < 旧["清单"].length; q4++) {
            var o4 = 旧["清单"][q4];
            if (o4["类型"] === "文件" && o4["SHA256"]) {
                var 键4 = (Number(o4["修改时间戳"]) || 0) + "|" + o4["字节数"];
                (旧按指纹[键4] = 旧按指纹[键4] || []).push(o4);
            }
        }
    }
    var 进表 = 核_进度载(根目录), 上次进存 = Date.now();
    for (var i = 0; i < 清单.length; i++) {
        var 行 = 清单[i];
        if (行["类型"] === "空文件夹") continue;
        var 绝对 = 根目录 + "/" + 行["文件名"];
        var 旧行 = 精按 ? (精按[行["文件名"]] || null) : 旧按路径[行["文件名"]];
        if (核_可沿用(旧行, 行) && 旧行["SHA256"]) {
            行["SHA256"] = 旧行["SHA256"];
            行["终身代号"] = 旧行["终身代号"] || (旧行["SHA256"] + "-" + 行["字节数"]);
            行["来源"] = 旧行["来源"] || "扫描";
            行["代号来源"] = 精按 ? "沿用" : (旧行["代号来源"] || "沿用");
            沿用++;
        } else {
            var 进 = 精按 ? null : 进表[行["文件名"]];      // 精准模式不采信继承点
            if (进 && 进["终身代号"] && Number(进["字节数"]) === Number(行["字节数"])
                && Math.abs(Number(进["修改时间戳"] || 0) - Number(行["修改时间戳"] || 0)) < 0.002) {
                // 继承点命中：App 中途被杀也不算第二遍
                行["SHA256"] = 进["SHA256"];
                行["终身代号"] = 进["终身代号"];
                行["来源"] = 登册[行["终身代号"]] || "扫描";
                行["代号来源"] = "沿用";
                继承++;
            } else {
                if (!精按) {
                    // 普通模式兜底：外部改名/搬夹/复制——同字节+同修改时间的旧行唯一 → 直接继承
                    var 候 = 旧按指纹 ? (旧按指纹[(Number(行["修改时间戳"]) || 0) + "|" + 行["字节数"]] || []) : [];
                    if (候.length === 1) {
                        var 疑 = 候[0], 代号 = String(疑["终身代号"] || "");
                        if (代号 && !认领集[代号]) {
                            行["SHA256"] = 疑["SHA256"];
                            行["终身代号"] = 代号;
                            行["来源"] = 登册[代号] || "扫描";
                            行["代号来源"] = "沿用";
                            认领集[代号] = true;
                            认领++;
                        }
                    }
                }
                if (!行["SHA256"]) {
                    // 差异账认领（v5.31）：平时钩子算过的（下载落盘/另存/替换）直接查，不重算
                    try {
                        var 增册 = 核_差异账载()["增"], 增键s = Object.keys(增册);
                        for (var za = 0; za < 增键s.length; za++) {
                            var 增行 = 增册[增键s[za]];
                            if (增行["文件名"] === 行["文件名"] && Number(增行["字节数"]) === Number(行["字节数"])
                                && Math.abs(Number(增行["修改时间戳"] || 0) - Number(行["修改时间戳"] || 0)) < 0.002) {
                                行["SHA256"] = 增键s[za].split("-")[0];
                                行["终身代号"] = 增键s[za];
                                行["来源"] = 登册[行["终身代号"]] || "扫描";
                                行["代号来源"] = "预记";
                                进表[行["文件名"]] = { "SHA256": 行["SHA256"], "终身代号": 行["终身代号"], "字节数": 行["字节数"], "修改时间戳": 行["修改时间戳"] };
                                if (!登册[行["终身代号"]]) 核_登记来源(行["终身代号"], 行["来源"]);
                                if (进度) 进度("算ID " + (i + 1) + "/" + 清单.length + " 预记认领（差异账）");
                                break;
                            }
                        }
                    } catch (eZa) { }
                }
                if (!行["SHA256"]) {
                    // 内容ID＝明文口径：本地是 FOX 密文就解密后算，明文直接算——落盘形态不摆布 ID
                    var b = null, 明 = null;
                    try {
                        b = 核_读全字节(绝对);
                        明 = 解密字节(b);
                    } catch (eHash) {
                        // 扫描途中文件被删/被占用：跳过此行，下轮自见分晓
                        清单.splice(i, 1);
                        i--;
                        continue;
                    }
                    行["SHA256"] = 核_字节SHA256(明);
                    行["终身代号"] = 行["SHA256"] + "-" + 明.length;
                    行["来源"] = 登册[行["终身代号"]] || "扫描";
                    行["代号来源"] = "重算";
                    重算++;
                    if (!登册[行["终身代号"]]) 核_登记来源(行["终身代号"], 行["来源"]);
                    进表[行["文件名"]] = { "SHA256": 行["SHA256"], "终身代号": 行["终身代号"], "字节数": 行["字节数"], "修改时间戳": 行["修改时间戳"] };
                    if (Date.now() - 上次进存 > 5000) {
                        核_进度落(根目录, 进表);
                        上次进存 = Date.now();
                        if (进度) 进度("算ID " + (i + 1) + "/" + 清单.length + " 重算" + 重算 + " 继承" + 继承 + "（继承点已落盘）");
                    }
                }
            }
        }
        if (进度 && i % 20 === 0) 进度("算ID " + (i + 1) + "/" + 清单.length + " 重算" + 重算 + " 沿用" + 沿用 + " 继承" + 继承 + " 认领" + 认领);
    }
    // 收尾剪枝：继承点只留本轮还在的文件
    var 新表 = {};
    for (var w = 0; w < 清单.length; w++) {
        if (清单[w]["类型"] !== "空文件夹" && 进表[清单[w]["文件名"]]) 新表[清单[w]["文件名"]] = 进表[清单[w]["文件名"]];
    }
    核_进度落(根目录, 新表);
    try {   // ★ 差异账兜底（v5.31）：旧流水账 vs 新清单，外部改动/漏网之鱼全进差异账
        if (旧 && String(旧["根目录"] || "") === String(根目录)) {
            var 旧按B = {}, 新按B = {};
            for (var b1 = 0; b1 < 旧["清单"].length; b1++) { var r1 = 旧["清单"][b1]; if (r1["类型"] === "文件" && r1["终身代号"]) 旧按B[r1["文件名"]] = r1; }
            for (var b2 = 0; b2 < 清单.length; b2++) { var r2 = 清单[b2]; if (r2["类型"] === "文件" && r2["终身代号"]) 新按B[r2["文件名"]] = r2; }
            var 变B = 0;
            for (var b3 in 新按B) {
                var 行3 = 新按B[b3], 旧行3 = 旧按B[b3];
                if (!旧行3) 核_记增(行3["终身代号"], b3, Number(行3["字节数"]), Number(行3["修改时间戳"]) * 1000);
                else if (String(旧行3["终身代号"]) !== String(行3["终身代号"])) {
                    核_删判(旧行3["终身代号"], b3);
                    核_记增(行3["终身代号"], b3, Number(行3["字节数"]), Number(行3["修改时间戳"]) * 1000);
                }
                else if (Number(旧行3["字节数"]) !== Number(行3["字节数"])
                    || Math.abs(Number(旧行3["修改时间戳"] || 0) - Number(行3["修改时间戳"] || 0)) >= 0.002) 变B++;   // v5.36：SHA没变但行变了
            }
            for (var b4 in 旧按B) {
                if (!新按B[b4]) {
                    var 代4 = 旧按B[b4]["终身代号"], 新引用4 = false;
                    for (var b7 in 新按B) if (新按B[b7]["终身代号"] === 代4) { 新引用4 = true; break; }   // v5.36：内容还在被新路径用（如解密改名）→ 不算删
                    if (!新引用4) 核_删判(代4, b4);
                }
            }
            核_账本变记(变B);
        }
    } catch (eBz) { }
    var 落点 = 核_定稿账本(清单, 根目录);
    return { 落点: 落点, 清单: 清单, 重算: 重算, 沿用: 沿用, 继承: 继承 };
}

/* ---------- 发布/传新/首次初始化 ---------- */
function 核_要求上传权() {
    var 谁 = 核_查持权();
    var 本机 = 核_谁();
    if (谁 && 谁 !== 本机) throw new Error("上传权在 [" + 谁 + "]，本机 [" + 本机 + "] 无权上传。请先申请上传权（镜像到零差异后）。");
    return 本机;
}
function 核_历史版本列表() {
    var 出 = [], 令牌 = null;
    while (true) {
        var 查 = { "list-type": "2", "prefix": 核_史前缀, "max-keys": "1000" };
        if (令牌) 查["continuation-token"] = 令牌;
        var 响 = 核_S3请求("GET", null, 查, {}, 核_字节SHA256(核_取字节("")), null, null, 0);
        if (响.状态 !== 200) break;
        var 文 = 核_字节转文字(响.体), re = /<Key>([^<]+)<\/Key>/g, m;
        while ((m = re.exec(文)) !== null) {
            var mm = /账本_v(\d+)\.json$/.exec(m[1]);
            if (mm) 出.push({ 版: parseInt(mm[1], 10), 键: 核_XML反转义(m[1]) });
        }
        var mt = /<NextContinuationToken>([^<]+)<\/NextContinuationToken>/.exec(文);
        if (/<IsTruncated>true<\/IsTruncated>/.test(文) && mt) 令牌 = 核_XML反转义(mt[1]);
        else break;
    }
    出.sort(function (a, b) { return a.版 - b.版; });
    return 出;
}
function 核_发布账本(账包, 进度) {
    var 本机 = 核_要求上传权();
    var 云账 = 核_取云端账本安全();
    var 版本号 = 云账 ? (parseInt(云账["版本号"] || 0, 10) || 0) : 0;
    var 新包 = {};
    var 键s = Object.keys(账包);
    for (var i = 0; i < 键s.length; i++) 新包[键s[i]] = 账包[键s[i]];
    新包["版本号"] = 版本号 + 1;
    新包["内容MD5"] = 核_账本内容MD5(新包);
    var 数据 = 核_取字节(JSON.stringify(新包, null, 1));
    核_放对象(核_账本键, 数据);
    var 回 = JSON.parse(核_字节转文字(核_取对象(核_账本键)));   // v5.36b：修复 账本键 未定义笔误（v5.14 换芯埋雷）
    if (核_账本内容MD5(回) !== 新包["内容MD5"] || 回["账名"] !== 新包["账名"]) throw new Error("账本发布回读校验失败");
    try { 核_写文本(核_状态根 + "/近同账.json", JSON.stringify(新包, null, 1)); } catch (eN) { }   // ★ 近同账：最后一次成功发布的云端账留本地底，云端该有几个随时可读
    核_放对象(核_史前缀 + "账本_v" + 核_补零(新包["版本号"], 5) + ".json", 核_取字节(JSON.stringify(新包, null, 1)));
    try {
        var 版s = 核_历史版本列表();
        if (版s.length > 核_史保留) {
            var 多余 = [];
            for (var j = 0; j < 版s.length - 核_史保留; j++) 多余.push(版s[j].键);
            if (多余.length) 核_批量删(多余, 进度);
        }
    } catch (e) { 核_痕迹落盘("剪历史失败(忽略): " + e); }
    var 册 = 核_读登记云();
    册["持上传权"] = 本机;
    册["账本版本"] = 新包["版本号"];
    册["登记时间"] = 核_现在时间串();
    核_写登记云(册);
    if (进度) 进度("账本 v" + 新包["版本号"] + " 已发布（登记=本机）");
    return 新包;
}
function 核_传新文件(清单, 根目录, 云代号集, 进度) {
    var 待传 = [];
    for (var i = 0; i < 清单.length; i++) {
        var 行 = 清单[i];
        if (行["类型"] === "空文件夹") continue;
        var 代号 = 行["终身代号"];
        if (代号 && !云代号集[代号]) 待传.push(行);
    }
    var 总 = 待传.length, 传了 = { n: 0 }, 失败 = [];
    if (总 === 0) return { 传了: 0, 失败: 失败, 总: 0 };
    if (进度) 进度("待传 " + 总 + " 个，八路并行开传");
    var 下一个 = { n: 0 };
    var 并发锁 = new java.util.concurrent.locks.ReentrantLock();
    function 工人() {
        while (true) {
            var 序 = -1;
            并发锁.lock();
            try { if (下一个.n < 待传.length) { 序 = 下一个.n; 下一个.n++; } } finally { try { 并发锁.unlock(); } catch (eL) { } }
            if (序 < 0) return;
            var 行 = 待传[序];
            try {
                核_上传文件(根目录 + "/" + 行["文件名"], 行["终身代号"]);
                并发锁.lock();
                try { 云代号集[行["终身代号"]] = true; 传了.n++; } finally { try { 并发锁.unlock(); } catch (eL2) { } }
            } catch (e) {
                并发锁.lock();
                try { 失败.push(行["文件名"] + "：" + e); } finally { try { 并发锁.unlock(); } catch (eL3) { } }
            }
            并发锁.lock();
            try { if (进度 && 传了.n % 5 === 0) 进度("已传 " + 传了.n + "/" + 总); } finally { try { 并发锁.unlock(); } catch (eL4) { } }
        }
    }
    var 线程们 = [];
    for (var w = 0; w < Math.min(8, 总); w++) 线程们.push(threads.start(工人));
    for (var j = 0; j < 线程们.length; j++) { try { 线程们[j].join(); } catch (eJ) { } }
    if (进度) 进度("上传完成 " + 传了.n + "/" + 总 + (失败.length ? "，失败 " + 失败.length + " 个" : ""));
    return { 传了: 传了.n, 失败: 失败, 总: 总 };
}
function 核_首次初始化上传(根目录, 进度) {
    var s = 核_云端账本状态();
    if (s.账) throw new Error("云端已有账本 v" + s.账["版本号"] + "，不需要首次初始化");
    if (s.坏) throw new Error("云端账本损坏（" + s.坏 + "）。请用校正内容ID。");
    核_要求上传权();
    if (进度) 进度("首次初始化：全量上传…");
    var r = 核_生本地账(根目录, 进度);
    var 云代号集 = 核_列举代号();
    var t = 核_传新文件(r.清单, 根目录, 云代号集, 进度);
    if (t.失败.length) throw new Error("首次初始化上传失败 " + t.失败.length + " 个：" + t.失败[0]);
    var 新包 = 核_发布账本({
        "账名": "云账_" + 核_现在账名后缀(),
        "定稿时间": 核_现在时间串(),
        "根目录": 根目录,
        "清单": r.清单,
        "文件数": r.清单.length
    }, 进度);
    核_痕迹落盘("首次初始化 v" + 新包["版本号"] + " 传" + t.传了);
    核_差异账清零();   // 首次初始化完＝全量已上云
    return { 角色: "上传机", 首次: true, 传了: t.传了, 账本版本: 新包["版本号"] };
}

/* ---------- 下载机镜像 ---------- */
function 核_镜像计划(云清单, 本地清单) {
    var 本按路径 = {}, 本按代号 = {};
    for (var i = 0; i < 本地清单.length; i++) {
        var 行 = 本地清单[i];
        本按路径[行["文件名"]] = 行;
        if (行["终身代号"]) {
            if (!本按代号[行["终身代号"]]) 本按代号[行["终身代号"]] = [];
            本按代号[行["终身代号"]].push(行["文件名"]);
        }
    }
    var 计划 = [], 云代号集 = {}, 云空夹路径集 = {};
    for (var j = 0; j < 云清单.length; j++) {
        var 云行 = 云清单[j];
        if (云行["类型"] === "空文件夹") 云空夹路径集[云行["文件名"]] = true;
        var 本行 = 本按路径[云行["文件名"]];
        var 动作 = 核_镜像动作(云行, 本行, 本行 ? null : (本按代号[云行["终身代号"]] || null));
        计划.push({ 行: 云行, 动作: 动作 });
        if (云行["类型"] === "文件" && 云行["终身代号"]) 云代号集[云行["终身代号"]] = true;
    }
    var 多出 = [];
    for (var k = 0; k < 本地清单.length; k++) {
        var 动 = 核_本地多出动作(本地清单[k], 云代号集, 云空夹路径集);
        if (动) 多出.push({ 行: 本地清单[k], 动作: 动 });
    }
    return { 计划: 计划, 多出: 多出 };
}
function 核_执行镜像(计划, 多出, 根目录, 账本总行数, 进度) {
    var 统 = { 流转: 0, 下载: 0, 建空夹: 0, 跟随删: 0, 刹车: 0 };
    for (var i = 0; i < 计划.length; i++) {
        var 云行 = 计划[i].行, 动作 = 计划[i].动作, 相对 = 云行["文件名"];
        try {
            if (动作.indexOf("流转 ← ") === 0) {
                var 源绝对 = 根目录 + "/" + 动作.slice("流转 ← ".length);
                var 目标绝对 = 根目录 + "/" + 相对;
                if (new java.io.File(源绝对).exists() && !new java.io.File(源绝对).isDirectory()) {
                    var 父 = new java.io.File(目标绝对).getParentFile();
                    if (父 != null && !父.exists()) 父.mkdirs();
                    var a = new java.io.File(源绝对), b = new java.io.File(目标绝对);
                    if (!a.renameTo(b)) { 核_痕迹落盘("流转失败 " + 相对); }
                    else { 统.流转++; if (进度) 进度("已流转 " + 统.流转 + " 个"); }
                }
            } else if (动作 === "建空夹") {
                var f = new java.io.File(根目录 + "/" + 相对);
                if (!f.exists()) f.mkdirs();
                统.建空夹++;
            } else if (动作 === "R2下载" || 动作 === "R2下载·云端更新") {
                核_下载对象(云行["终身代号"], 根目录 + "/" + 相对, 相对);
                统.下载++;
                if (进度) 进度("已下 " + 统.下载 + " 个");
            }
        } catch (e) { if (进度) 进度("失败 " + 相对 + "：" + e); }
    }
    var 待删 = [];
    for (var j = 0; j < 多出.length; j++) if (多出[j].动作.indexOf("跟随删") === 0) 待删.push(多出[j].行);
    if (核_删除刹车(待删.length, 账本总行数)) {
        统.刹车 = 待删.length;
        if (进度) 进度("待删 " + 待删.length + " 超 5%，刹车不删");
        return 统;
    }
    for (var k = 0; k < 待删.length; k++) {
        try {
            var 绝对 = 根目录 + "/" + 待删[k]["文件名"], f2 = new java.io.File(绝对);
            if (待删[k]["类型"] === "空文件夹") f2.delete();
            else f2.delete();
            统.跟随删++;
            if (进度) 进度("已跟删 " + 统.跟随删 + " 个");
        } catch (e2) { }
    }
    return 统;
}
function 核_下载机镜像(云账, 根目录, 进度, 最大轮数) {
    最大轮数 = 最大轮数 || 5;
    var 总 = { 流转: 0, 下载: 0, 建空夹: 0, 跟随删: 0, 刹车: 0, 轮数: 0 };
    for (var 轮 = 0; 轮 < 最大轮数; 轮++) {
        var r = 核_生本地账(根目录, 进度);
        var 计 = 核_镜像计划(云账["清单"], r.清单);
        var 待办 = 0;
        for (var i = 0; i < 计.计划.length; i++) if (计.计划[i].动作 !== "一致") 待办++;
        if (待办 === 0 && 计.多出.length === 0) break;
        var 统 = 核_执行镜像(计.计划, 计.多出, 根目录, 云账["清单"].length, 进度);
        总.流转 += 统.流转; 总.下载 += 统.下载; 总.建空夹 += 统.建空夹;
        总.跟随删 += 统.跟随删; 总.刹车 = 统.刹车;
        总.轮数 = 轮 + 1;
        var s = 核_云端账本状态();
        if (!s.账) break;
        云账 = s.账;
    }
    var r2 = 核_生本地账(根目录, 进度);
    var 云按路径 = {}, 登册 = 核_读登记册();
    for (var q = 0; q < 云账["清单"].length; q++) 云按路径[云账["清单"][q]["文件名"]] = 云账["清单"][q];
    for (var w = 0; w < r2.清单.length; w++) {
        var 行 = r2.清单[w], 云行 = 云按路径[行["文件名"]];
        if (云行 && 云行["终身代号"] === 行["终身代号"] && 行["SHA256"]) 行["来源"] = 云行["来源"] || "云端下载";
        if (!行["来源"]) 行["来源"] = 登册[行["终身代号"]] || "扫描";
    }
    核_定稿账本(r2.清单, 根目录);
    核_差异账清零();   // 下载机镜像完＝与云端一致，差异账重置
    总.账本版本 = 云账["版本号"];
    return 总;
}

/* ---------- 角色分流 + 上传机同步 ---------- */
function 核_同步本体(根目录, 进度) {
    var s = 核_云端账本状态();
    if (!s.账) return 核_首次初始化上传(根目录, 进度);
    var 云账 = s.账, 本机 = 核_谁(), 持权 = 核_查持权();
    try { 核_写文本(核_状态根 + "/近同账.json", JSON.stringify(云账, null, 1)); } catch (eN) { }   // ★ 见到云端真账就留底（下载机也留）
    if (进度) 进度("云端账本 v" + 云账["版本号"] + " · 持上传权=[" + 持权 + "] · 本机=[" + 本机 + "]");
    if (持权 === 本机) return 核_上传机同步(云账, 根目录, 进度);
    var 总 = 核_下载机镜像(云账, 根目录, 进度, 5);
    总.角色 = "下载机";
    return 总;
}
function 核_上传机同步(云账, 根目录, 进度) {
    var r = 核_生本地账(根目录, 进度);
    var 清单 = r.清单;
    var 云代号集 = 核_列举代号();
    var t = 核_传新文件(清单, 根目录, 云代号集, 进度);
    if (t.失败.length) throw new Error("上传失败 " + t.失败.length + " 个：" + t.失败[0]);
    var 相同 = false;
    if (云账 && 云账["文件数"] === 清单.length && 云账["清单"] && 云账["清单"].length === 清单.length) {
        相同 = true;
        for (var i2 = 0; i2 < 清单.length; i2++) {
            if (String(清单[i2]["文件名"]) !== String(云账["清单"][i2]["文件名"])
                || String(清单[i2]["终身代号"] || "") !== String(云账["清单"][i2]["终身代号"] || "")
                || String(清单[i2]["类型"]) !== String(云账["清单"][i2]["类型"])) { 相同 = false; break; }
        }
    }
    if (相同) {
        var 变0 = 0;
        try { 变0 = Number(核_差异账载()["账本变"]) || 0; } catch (eV0) { }
        if (变0 > 0) {
            if (进度) 进度("SHA零增删但账本有 " + 变0 + " 处变更 → 照常发布新账本");   // v5.36
        } else {
            核_差异账清零();
            核_痕迹落盘("同步(上传机) 内容与云端 v" + 云账["版本号"] + " 完全一致，跳过发布");
            if (进度) 进度("内容与云端 v" + 云账["版本号"] + " 完全一致，本轮不发布");
            return { 角色: "上传机", 跳发: true, 传了: 0, 重算: r.重算, 沿用: r.沿用, 账本版本: 云账["版本号"] };
        }
    }
    var 本代号集 = {};
    for (var i3 = 0; i3 < 清单.length; i3++) if (清单[i3]["终身代号"]) 本代号集[清单[i3]["终身代号"]] = true;
    var 孤儿 = [], 云键s = Object.keys(云代号集);
    for (var j = 0; j < 云键s.length; j++) if (!本代号集[云键s[j]]) 孤儿.push(核_库前缀 + 云键s[j]);
    if (孤儿.length) {
        // ★ 老板令：SHA 的增删必须全部实现之后，账本才能最后传上去
        if (进度) 进度("该删 " + 孤儿.length + " 个SHA，先删净再传账本");
        var d = 核_批量删(孤儿, 进度);
        if (d.残留.length) throw new Error("SHA删除有残留 " + d.残留.length + " 个");
    }
    var 新包 = 核_发布账本({
        "账名": "云账_" + 核_现在账名后缀(),
        "定稿时间": 核_现在时间串(),
        "根目录": 根目录,
        "清单": 清单,
        "文件数": 清单.length
    }, 进度);
    核_差异账清零();
    核_痕迹落盘("同步(上传机) v" + 新包["版本号"] + " 传" + t.传了 + " 删SHA" + 孤儿.length);
    return { 角色: "上传机", 传了: t.传了, 重算: r.重算, 沿用: r.沿用, 删SHA: 孤儿.length, 账本版本: 新包["版本号"] };
}

/* ---------- 申请上传权（零差异核验） ---------- */
function 核_申请上传权(根目录, 进度) {
    var s = 核_云端账本状态();
    if (!s.账) throw new Error("云端没有有效账本，无从对齐。先做同步（首次初始化）。");
    var 云账 = s.账;
    if (进度) 进度("镜像核验：重扫本地 vs 云端 v" + 云账["版本号"] + "…");
    var r = 核_生本地账(根目录, 进度);
    var 本地清单 = r.清单, 差异 = [];
    var 云按路径 = {}, 本按路径 = {};
    for (var i = 0; i < 云账["清单"].length; i++) 云按路径[云账["清单"][i]["文件名"]] = 云账["清单"][i];
    for (var j = 0; j < 本地清单.length; j++) 本按路径[本地清单[j]["文件名"]] = 本地清单[j];
    var 全路径 = {}, 键s = Object.keys(云按路径);
    for (var q = 0; q < 键s.length; q++) 全路径[键s[q]] = true;
    键s = Object.keys(本按路径);
    for (var w = 0; w < 键s.length; w++) 全路径[键s[w]] = true;
    var 路径s = Object.keys(全路径).sort(核_py比较);
    for (var k = 0; k < 路径s.length; k++) {
        var 云代号 = (云按路径[路径s[k]] || {})["终身代号"] || "";
        var 本代号 = (本按路径[路径s[k]] || {})["终身代号"] || "";
        if (云代号 !== 本代号) 差异.push(路径s[k] + "（云" + (云代号 || "无") + " / 本" + (本代号 || "无") + "）");
    }
    if (差异.length) throw new Error("镜像未对齐，" + 差异.length + " 处差异（例：" + 差异[0] + "）。先同步镜像到零差异再申请。");
    var 云代号集 = 核_列举代号(), 缺 = [];
    for (var m = 0; m < 本地清单.length; m++) {
        var 行 = 本地清单[m];
        if (行["类型"] === "文件" && 行["终身代号"] && !云代号集[行["终身代号"]]) 缺.push(行["文件名"]);
    }
    if (缺.length) throw new Error("文件库缺 " + 缺.length + " 个代号（例：" + 缺[0] + "），先同步上传。");
    核_登记持权(核_谁());
    核_刷权显();
    if (进度) 进度("零差异核验通过，上传权已登记给 [" + 核_谁() + "]");
    核_差异账清零();   // 零差异核验通过＝无差异
    核_痕迹落盘("申请上传权成功 v" + 云账["版本号"]);
    return { 账本版本: 云账["版本号"], 差异: 0 };
}

/* ---------- 校正内容ID（以本地为基准全量对齐云端） ---------- */
function 核_校正内容ID(根目录, 进度) {
    核_要求上传权();
    var 云账包 = 核_取云端账本安全();
    if (进度) 进度("精准上传：只信云端真账本，其余全量重算…");
    var r = 核_生本地账(根目录, 进度, 云账包 || { "清单": [] });
    var 清单 = r.清单, 本代号集 = {};
    for (var i = 0; i < 清单.length; i++) if (清单[i]["终身代号"]) 本代号集[清单[i]["终身代号"]] = true;
    var 云代号集 = 核_列举代号();
    var 待补 = 0;
    for (var w0 = 0; w0 < 清单.length; w0++) {
        var 行0 = 清单[w0];
        if (行0["类型"] !== "空文件夹" && 行0["终身代号"] && !云代号集[行0["终身代号"]]) 待补++;
    }
    if (进度) 进度("待补传 " + 待补 + " 个");
    var 传了 = 0;
    for (var j = 0; j < 清单.length; j++) {
        var 行 = 清单[j];
        if (行["类型"] === "空文件夹") continue;
        var 代号 = 行["终身代号"];
        if (!代号 || 云代号集[代号]) continue;
        try {
            核_上传文件(根目录 + "/" + 行["文件名"], 代号);
            云代号集[代号] = true;
            传了++;
            if (进度) 进度("已补传 " + 传了 + "/" + 待补);
        } catch (e) {
            throw new Error("校正补传失败（中止：账本不发、多余不删）：" + 行["文件名"] + "：" + e);
        }
    }
    var 新包 = 核_发布账本({
        "账名": "云账_" + 核_现在账名后缀(),
        "定稿时间": 核_现在时间串(),
        "根目录": 根目录,
        "清单": 清单,
        "文件数": 清单.length
    }, 进度);
    var 多余 = [], 云键s = Object.keys(云代号集);
    for (var k = 0; k < 云键s.length; k++) if (!本代号集[云键s[k]]) 多余.push(核_库前缀 + 云键s[k]);
    var 删了 = 0;
    if (多余.length) {
        if (进度) 进度("校正：删云端多余 " + 多余.length + " 个");
        var d = 核_批量删(多余, 进度);
        删了 = d.总;
        if (d.残留.length) throw new Error("校正删多余有残留 " + d.残留.length + " 个");
    }
    核_差异账清零();   // 精准上传完＝与云端一致
    核_痕迹落盘("校正 v" + 新包["版本号"] + " 传" + 传了 + " 删" + 删了);
    return { 补传: 传了, 删除: 删了, 账本版本: 新包["版本号"], 文件数: 清单.length };
}

/* ---------- 云端对账（纯对比） ---------- */
function 核_云端对账(根目录, 进度) {
    var s = 核_云端账本状态(), 持权 = 核_查持权(), 本机 = 核_谁();
    var 现账 = 核_现行账();
    var 备注 = [];
    if (持权) 备注.push("登记：持上传权=[" + 持权 + "]" + (持权 === 本机 ? "（本机）" : ""));
    try {
        var 版s = 核_历史版本列表();
        备注.push("账本历史 " + 版s.length + " 版");
    } catch (e) { }
    if (!s.账) {
        if (进度) 进度("云端空：先扫本地生账…");
        var r0 = 核_生本地账(根目录, 进度);
        备注.push("生账：沿用" + r0.沿用 + " 继承" + (r0.继承 || 0) + " 重算" + r0.重算);
        return { 云端: "空（" + (s.坏 || "无账本") + "）", 本地账: r0.落点 ? "本地账已生成" : (现账 ? 现账["账名"] : ""),
            明细: [], 统计: { "本地多出·不动": r0.清单.length }, 备注: 备注,
            本地数: r0.清单.length, 云端数: 0, 继承: r0.继承 || 0 };
    }
    var 云账 = s.账;
    if (进度) 进度("对账：重扫本地…");
    var r = 核_生本地账(根目录, 进度);
    备注.push("生账：沿用" + r.沿用 + " 继承" + (r.继承 || 0) + " 重算" + r.重算);
    var 本地清单 = r.清单;
    var 云代号集 = 核_列举代号();
    var 明细 = [], 云按路径 = {}, 本按路径 = {};
    for (var i = 0; i < 云账["清单"].length; i++) 云按路径[云账["清单"][i]["文件名"]] = 云账["清单"][i];
    for (var j = 0; j < 本地清单.length; j++) 本按路径[本地清单[j]["文件名"]] = 本地清单[j];
    var 全路径 = {}, 键s = Object.keys(云按路径);
    for (var q = 0; q < 键s.length; q++) 全路径[键s[q]] = true;
    键s = Object.keys(本按路径);
    for (var w = 0; w < 键s.length; w++) 全路径[键s[w]] = true;
    var 路径s = Object.keys(全路径).sort(核_py比较);
    for (var k = 0; k < 路径s.length; k++) {
        var 云行 = 云按路径[路径s[k]] || null, 本行 = 本按路径[路径s[k]] || null;
        var 状态 = 核_对账状态(云行, 本行, 持权 === 本机);
        if (状态 === "不一致" && 云行 && 云行["终身代号"] && !云代号集[云行["终身代号"]]) 状态 = "不一致（文件库缺，发布补传）";
        明细.push({ "文件路径": 路径s[k], "状态": 状态, "云端代号": 云行 ? (云行["终身代号"] || "") : "", "本地代号": 本行 ? (本行["终身代号"] || "") : "" });
    }
    var 统计 = {};
    for (var m = 0; m < 明细.length; m++) 统计[明细[m]["状态"]] = (统计[明细[m]["状态"]] || 0) + 1;
    return {
        云端: 云账["账名"] + " v" + 云账["版本号"] + "（" + 云账["定稿时间"] + "）",
        本地账: 现账 ? 现账["账名"] : "",
        明细: 明细, 统计: 统计, 备注: 备注,
        本地数: 本地清单.length, 云端数: 云账["文件数"],
        文件库代号数: Object.keys(云代号集).length
    };
}

/* ---------- 软件内直改账本（改名/搬夹/复制即时记账） ---------- */
function 核_规范相对(p) {
    var s = String(p || "").replace(/\\/g, "/");
    var 根 = "";
    try { 根 = String(设置.目录 || "").replace(/\/+$/, ""); } catch (e) { }
    if (根 && s.indexOf(根 + "/") === 0) s = s.substring(根.length + 1);
    while (s.charAt(0) === "/") s = s.substring(1);
    return s;
}
function 核_账本补丁(旧相, 新相, 是复制, 是夹) {
    核_锁.lock();
    try {
        var 旧 = 核_规范相对(旧相), 新 = 核_规范相对(新相);
        if (!旧 || !新 || 旧 === 新) return;
        if (!核_补丁缓存) {
            var r = 核_现行账路径();
            if (!r) return;
            核_补丁缓存 = { 路径: r.路径, 包: r.包, 脏: false };
        }
        var c = 核_补丁缓存;
        if (String(c.包["根目录"] || "") !== String(设置.目录 || "").replace(/\/+$/, "")) return;
        var 清单 = c.包["清单"], 改了 = 0, i;
        if (是复制) {
            var 原行 = null;
            for (i = 0; i < 清单.length; i++) {
                if (清单[i]["文件名"] === 旧 && 清单[i]["类型"] === "文件") { 原行 = 清单[i]; break; }
            }
            if (!原行) return;
            var 绝对 = 核_占根() + "/" + 新;
            var f = new java.io.File(绝对);
            if (!f.exists() || f.isDirectory()) return;
            var 行 = {};
            var 键s = Object.keys(原行);
            for (var q = 0; q < 键s.length; q++) 行[键s[q]] = 原行[键s[q]];
            delete 行["未密"];
            行["文件名"] = 新;
            行["字节数"] = f.length();
            var 毫 = f.lastModified();
            行["修改时间"] = 核_时间串(毫);
            行["修改时间戳"] = 毫 / 1000;
            行["终身代号"] = 原行["终身代号"];   // 复制＝同内容，内容ID不变
            行["来源"] = "扫描";
            行["代号来源"] = "沿用";
            行["定格"] = 行["修改时间"] + "|" + 行["字节数"];
            清单.push(行);
            改了++;
        } else if (是夹) {
            var 旧前 = 旧 + "/", 新前 = 新 + "/";
            for (i = 0; i < 清单.length; i++) {
                var 名 = String(清单[i]["文件名"]);
                if (名 === 旧) { 清单[i]["文件名"] = 新; 改了++; }
                else if (名.indexOf(旧前) === 0) { 清单[i]["文件名"] = 新前 + 名.substring(旧前.length); 改了++; }
            }
        } else {
            for (i = 0; i < 清单.length; i++) {
                if (清单[i]["文件名"] === 旧) { 清单[i]["文件名"] = 新; 改了++; break; }
            }
        }
        if (!改了) return;
        c.脏 = true;
        if (核_补丁计时) { try { clearTimeout(核_补丁计时); } catch (eC) { } }
        核_补丁计时 = setTimeout(function () { 核_补丁计时 = null; 核_补丁排空(); }, 800);
        核_痕迹落盘("直改账本 " + 改了 + " 行（" + 旧 + " → " + 新 + (是复制 ? " 复制" : "") + (是夹 ? " 夹" : "") + "）");
    } finally { try { 核_锁.unlock(); } catch (eU) { } }
}
function 核_账本撤行(相对) {
    // 本地实时账的删除登记：删一张撤一行（缓存+合并落盘，与补丁同款）
    核_锁.lock();
    try {
        var 相 = 核_规范相对(相对);
        if (!相) return;
        if (!核_补丁缓存) {
            var r = 核_现行账路径();
            if (!r) return;
            核_补丁缓存 = { 路径: r.路径, 包: r.包, 脏: false };
        }
        var c = 核_补丁缓存;
        if (String(c["包"]["根目录"] || "") !== String(设置.目录 || "").replace(/\/+$/, "")) return;
        var 清单 = c["包"]["清单"], 撤了 = 0, 撤代号s = [];
        for (var i = 清单.length - 1; i >= 0; i--) {
            if (清单[i]["文件名"] === 相) { if (清单[i]["终身代号"]) 撤代号s.push(清单[i]["终身代号"]); 清单.splice(i, 1); 撤了++; }
        }
        if (!撤了) return;
        try {   // ★ 差异账：真删无引用才记（v5.31）——缓存清单已撤，还剩引用＝有复制件在用，云端不删
            for (var z = 0; z < 撤代号s.length; z++) {
                var dz = 撤代号s[z], 还有 = 0;
                for (var y = 0; y < 清单.length; y++) if (清单[y]["终身代号"] === dz) { 还有++; break; }
                if (!还有) 核_记删(dz, 相);
            }
        } catch (eDz) { }
        c["脏"] = true;
        if (核_补丁计时器) { try { clearTimeout(核_补丁计时器); } catch (eC) { } }
        核_补丁计时器 = setTimeout(function () { 核_补丁计时器 = null; 核_补丁排空(); }, 800);
        核_痕迹落盘("实时账撤行 " + 撤了 + " 行（" + 相 + "）");
    } finally { try { 核_锁.unlock(); } catch (eU) { } }
}
/* ---------- 差异账（v5.31 老板令：平时每笔记账，检测零运算张口报数） ---------- */
var 核_差异账文件 = 核_状态根 + "/差异账.json";
var 核_差异账 = null;
function 核_差异账根对() {
    var 根 = "";
    try { 根 = String(设置.目录 || "").replace(/\/+$/, ""); } catch (e) { }
    return 根;
}
function 核_差异账载() {
    if (核_差异账) return 核_差异账;
    var d = null;
    try {
        var j = JSON.parse(核_读文本(核_差异账文件));
        if (j && j["增"] && j["删"]) d = j;
    } catch (e) { }
    if (!d) d = { "根目录": 核_差异账根对(), "增": {}, "删": {}, "账本变": 0, "累计": 0, "更新时间": 核_现在时间串() };
    核_差异账 = d;
    return 核_差异账;
}
function 核_差异账存() {
    try {
        核_差异账["更新时间"] = 核_现在时间串();
        核_写文本(核_差异账文件, JSON.stringify(核_差异账, null, 1));
    } catch (e) { }
}
var 核_近代号集 = null;
function 核_近代号集取() {
    // v5.35 近同账代号集（随近同账快缓存走）：记增/记删的源头过滤用，O(1) 查
    try {
        var 近 = 核_近同账读();
        if (!近) return null;
        if (核_近代号集 && 核_近快 && 核_近代号集.刻 === 核_近快.刻) return 核_近代号集.集;
        var 集 = {};
        for (var i = 0; i < 近["清单"].length; i++) {
            var r = 近["清单"][i];
            if (r["类型"] === "文件" && r["终身代号"]) 集[r["终身代号"]] = true;
        }
        核_近代号集 = { 刻: 核_近快 ? 核_近快.刻 : 0, 集: 集 };
        return 集;
    } catch (e) { return null; }
}
function 核_记增(代号, 相对, 字节数, 修改毫秒) {
    // 平时记账：新增/替换出的新代号 → 增（快速检测报数＋快速上传执行＋生账认领免重算）
    try {   // v5.36 源头过滤：云端早有这个代号=不用传文件——但该路径的账本行是新的/变了，记「账本变更」
        var 近集0 = 核_近代号集取();
        if (近集0 && 近集0[代号]) { 核_账本变记(1); return; }
    } catch (eZ0) { }
    if (!代号) return;
    try {
        var d = 核_差异账载(), 根 = 核_差异账根对();
        if (d["根目录"] && 根 && d["根目录"] !== 根) { d["增"] = {}; d["删"] = {}; d["累计"] = 0; }
        d["根目录"] = 根;
        if (d["删"][代号]) delete d["删"][代号];            // 删过又回来了（如回收站撤回）→ 抵消
        d["增"][代号] = { "文件名": String(相对 || ""), "字节数": Number(字节数) || 0, "修改时间戳": (Number(修改毫秒) || 0) / 1000 };
        d["累计"] = (d["累计"] || 0) + 1;
        核_差异账存();
    } catch (e) { }
}
function 核_记删(代号, 相对) {
    if (!代号) return;
    try {
        var d = 核_差异账载(), 根 = 核_差异账根对();
        if (d["根目录"] && 根 && d["根目录"] !== 根) { d["增"] = {}; d["删"] = {}; d["累计"] = 0; }
        d["根目录"] = 根;
        if (d["增"][代号]) delete d["增"][代号];            // 刚记的增还没传就删了 → 抵消（云上本来没有）
        else {
            try {   // v5.35 源头过滤：云端本来就没有这个代号（近同账里不在）=无从删，不记
                var 近集1 = 核_近代号集取();
                if (近集1 && !近集1[代号]) return;
            } catch (eZ1) { }
            d["删"][代号] = { "文件名": String(相对 || "") }; d["累计"] = (d["累计"] || 0) + 1;
        }
        核_差异账存();
    } catch (e) { }
}
function 核_删判(代号, 除相对) {
    // 删判：现行账里该代号除指定路径外还有引用 → 不记删（有复制件在用，云端不能删）
    if (!代号) return;
    var 还有 = 0;
    try {
        var 现 = (核_补丁缓存 && 核_补丁缓存.脏) ? 核_补丁缓存.包 : 核_现行账();
        if (现) for (var i = 0; i < 现["清单"].length; i++) {
            var 行 = 现["清单"][i];
            if (行["类型"] === "文件" && 行["终身代号"] === 代号 && 行["文件名"] !== 除相对) { 还有++; break; }
        }
    } catch (e) { }
    if (!还有) 核_记删(代号, 除相对);
}
function 核_差异账清零() {
    try {
        核_差异账 = { "根目录": 核_差异账根对(), "增": {}, "删": {}, "账本变": 0, "累计": 0, "更新时间": 核_现在时间串() };
        核_差异账存();
        核_痕迹落盘("差异账清零");
    } catch (e) { }
}
function 核_账本变记(n) {
    // v5.36 账本级变更：SHA没变但账本行变了（时间重排/加密转换/改名/解密换路径）→ 累计 N 处未同步
    if (!n) return;
    try {
        var d = 核_差异账载();
        d["账本变"] = (Number(d["账本变"]) || 0) + Number(n);
        d["累计"] = (d["累计"] || 0) + Number(n);
        核_差异账存();
    } catch (e) { }
}
function 核_近同账读() {
    // v5.34 近同账内存快缓存：文件没换直接回内存包（填面板/快速检测高频读，不再反复解析5MB）
    try {
        var p2 = 核_状态根 + "/近同账.json";
        var f5 = new java.io.File(p2);
        if (!f5.exists()) return null;
        var 刻5 = f5.lastModified();
        if (核_近快 && 核_近快.刻 === 刻5) return 核_近快.包;
        var 文5 = 核_读文本(p2);
        if (!文5) return null;
        var 包5 = JSON.parse(文5);
        if (包5 && 包5["清单"] && 核_账本内容MD5(包5) === 包5["内容MD5"]) { 核_近快 = { 刻: 刻5, 包: 包5 }; return 包5; }
    } catch (e0) { }
    return null;
}
function 核_填面板() {
    // 面板常显（全程只讲SHA）：本地照片数仅展示；SHA账=本地流水账 vs 近同账（上次成功上传留底）——纯本地零网络
    try {
        var 本 = 核_现行账();
        var 近 = 核_近同账读();   // v5.34 快缓存
        var 本代号集 = {}, 近代号集 = {};
        var 本张 = 0;
        if (本) {
            for (var i = 0; i < 本["清单"].length; i++) {
                var 行 = 本["清单"][i];
                if (行["类型"] !== "文件") continue;
                本张++;
                if (行["终身代号"]) 本代号集[行["终身代号"]] = true;
            }
        }
        if (近) {
            for (var j = 0; j < 近["清单"].length; j++) {
                var 行2 = 近["清单"][j];
                if (行2["类型"] !== "文件" || !行2["终身代号"]) continue;
                近代号集[行2["终身代号"]] = true;
            }
        }
        var 该传 = 0, 该删 = 0, 同个 = 0;
        for (var c1 in 本代号集) {
            if (!近代号集[c1]) 该传++;
            else 同个++;
        }
        for (var c2 in 近代号集) if (!本代号集[c2]) 该删++;
        同步态["本地数"] = 本张;
        同步态["本地SHA"] = Object.keys(本代号集).length;
        同步态["云端SHA"] = Object.keys(近代号集).length;
        同步态["账本数"] = 近 ? 近["文件数"] : 0;
        同步态["云端数"] = 近 ? 近["文件数"] : 0;
        同步态["待上传"] = 该传;
        同步态["待删云端"] = 该删;
        同步态["忽略"] = 同个;
        同步态["版本"] = 近 ? (近["版本号"] || 0) : 0;
        同步态["云端版本"] = 同步态["版本"];
        同步态["基线"] = 近 ? "一致" : "未读";
        同步态["基线说明"] = 近 ? ("近同账 v" + 同步态["版本"] + "（上次成功上传留底）") : "还没同步过";
        try {   // v5.31：待上传/待删以差异账为准（平时记账口径）；差异账空时保持流水账vs近同账口径
            var 差账 = 核_差异账载();
            var 增n = 0, 删n = 0;
            for (var k1 in 差账["增"]) 增n++;
            for (var k2 in 差账["删"]) 删n++;
            if (增n || 删n) { 同步态["待上传"] = 增n; 同步态["待删云端"] = 删n; }
            同步态["账本变"] = Number(差账["账本变"]) || 0;
            try { 同步态["云端账本"] = 核_云端账本摘要(false); } catch (eC0) { }   // v5.37：本地留底零网络
        } catch (e531) { }
    } catch (e) { }
}

function 核_云端账本摘要(联网) {
    // v5.37 云端账本信息：联网=false 用本地近同账留底（零网络，最后由本机发布时留底就是最新）；
    // true＝GET 云端真账本（拿真实大小/文件数/版本，并与留底对比）
    try {
        if (!联网) {
            var 近 = 核_近同账读();
            if (!近) { 同步态["云端账本详"] = null; return "云端账本：还没同步过（点↻云端查）"; }
            var 文件数0 = 0;
            for (var i = 0; i < 近["清单"].length; i++) if (近["清单"][i]["类型"] === "文件") 文件数0++;
            var 大小KB = 0;
            try { 大小KB = Math.round(new java.io.File(核_状态根 + "/近同账.json").length() / 1024); } catch (e1) { }
            var 我发 = "";
            try {
                var 册 = 核_读登记云() || {};
                if (核_查持权() === 核_谁() && Number(册["账本版本"] || 0) === Number(近["版本号"] || 0)) 我发 = " · 最后由本机发布（留底即最新）";
            } catch (e2) { }
            同步态["云端账本详"] = { "来源": "本地留底", "版本": 近["版本号"], "账名": 近["账名"], "定稿时间": 近["定稿时间"],
                "文件数": 文件数0, "大小KB": 大小KB, "持权": (function () { try { return 核_查持权() || "?"; } catch (e3) { return "?"; } })() };
            return "v" + 近["版本号"] + " · " + 文件数0 + " 文件 · " + 大小KB + "KB · " + 近["账名"] + 我发;
        }
        var 数据 = 核_取对象(核_账本键);
        if (!数据 || !数据.length) { 同步态["云端账本详"] = null; return "云端账本：云端没有账本"; }
        var 包 = JSON.parse(核_字节转文字(数据));
        if (!包 || !包["清单"] || 核_账本内容MD5(包) !== 包["内容MD5"]) { 同步态["云端账本详"] = null; return "云端账本：损坏（用精准上传修复）"; }
        var 文件数 = 0, 空夹 = 0;
        for (var j = 0; j < 包["清单"].length; j++) {
            if (包["清单"][j]["类型"] === "文件") 文件数++;
            else 空夹++;
        }
        var 留底版本 = 0;
        try { var 近2 = 核_近同账读(); 留底版本 = Number(近2["版本号"]) || 0; } catch (e4) { }
        var 比留底 = (Number(包["版本号"] || 0) > 留底版本) ? " · 比本地留底新（别的机器发过）" : " · 与本地留底一致";
        var 持权 = "?";
        try { 持权 = 核_查持权() || "?"; } catch (e5) { }
        同步态["云端账本详"] = { "来源": "云端实测", "版本": 包["版本号"], "账名": 包["账名"], "定稿时间": 包["定稿时间"],
            "文件数": 文件数, "空夹数": 空夹, "大小KB": Math.round(数据.length / 1024), "持权": 持权, "留底版本": 留底版本 };
        return "v" + 包["版本号"] + " · " + 文件数 + " 文件" + (空夹 ? " · " + 空夹 + " 空夹" : "") + " · " + Math.round(数据.length / 1024) + "KB · " + 包["账名"] + 比留底;
    } catch (e) { return "云端账本：读取失败 " + String(e).substring(0, 60); }
}
function 刷云端账本行(联网) {
    // v5.37：刷新面板上的云端账本信息行；联网=true 后台线程拉云端
    try {
        同步态["云端账本"] = 核_云端账本摘要(联网);
        try { 刷同步面板(); } catch (e1) { }
        try { 记日志("[云相册] 云端账本信息（" + (联网 ? "云端实测" : "本地留底") + "）：" + 同步态["云端账本"]); } catch (e2) { }
    } catch (e) { }
}
function 弹云端账本详情() {
    // v5.37：点信息行弹详细
    try {
        var d = 同步态["云端账本详"];
        if (!d) { toast("还没有信息，先点「↻云端」拉一次"); return; }
        var 话 = "来源：" + d["来源"] + "\n\n" +
            "版本号：v" + d["版本"] + "\n" +
            "账名：" + (d["账名"] || "—") + "\n" +
            "定稿时间：" + (d["定稿时间"] || "—") + "\n" +
            "文件数：" + d["文件数"] + (d["空夹数"] !== undefined ? ("（另有空夹 " + d["空夹数"] + " 个）") : "") + "\n" +
            "账本大小：" + d["大小KB"] + " KB\n" +
            "持上传权：[" + d["持权"] + "]" + (d["留底版本"] !== undefined ? ("\n本地留底版本：v" + d["留底版本"]) : "");
        dialogs.alert("云端账本详情", 话);
    } catch (e) { toast("弹详情失败：" + e); }
}

/* ---------- UI 接口（按钮调用） ---------- */
function 核_进度工厂(原因) {
    return function (文) {
        同步态.说明 = String(文);
        同步态.阶段 = 原因;
        var 现在 = Date.now();
        if (现在 - 核_上次刷 > 900) {
            核_上次刷 = 现在;
            try { 刷同步面板(); } catch (e) { }
        }
    };
}
function 核_跑同步(原因) {
    if (核_忙 || 同步态.忙) { toast("云同步正在跑，等这轮完"); return; }
    try { 核_取凭据(); } catch (e) { toast("云同步没凭据：" + e); return; }
    核_忙 = true;
    同步态.忙 = true;
    同步态.阶段 = "同步中（" + 原因 + "）";
    同步态.说明 = "准备…";
    try { 刷同步面板(); } catch (e0) { }
    threads.start(function () {
        try {
            try { 同_资料一轮(); } catch (eZ) { 记日志("资料同步：整体失败 " + eZ); }
            var r = 核_同步本体(核_占根(), 核_进度工厂(原因));
            同步态.上次 = Date.now();
            同步态.阶段 = "空闲";
            同步态.说明 = "完成：" + JSON.stringify(r).substring(0, 90);
            同步态.我能写 = (r.角色 === "上传机") || (核_查持权() === 核_谁());
            核_刷权显();
            记日志("[云相册] 同步完成（" + 原因 + "）" + JSON.stringify(r));
            try { if (typeof 刷新相册 === "function") 刷新相册(); } catch (eR) { }
        } catch (e) {
            同步态.阶段 = "空闲";
            同步态.说明 = "失败：" + String(e).substring(0, 80);
            记日志("[云相册] 同步失败（" + 原因 + "）：" + e);
            try { toast("云同步失败：" + String(e).substring(0, 100)); } catch (eT) { }
        } finally {
            核_忙 = false;
            同步态.忙 = false;
            try { 刷同步面板(); } catch (eF) { }
        }
    });
}
function 核_跑对账() {
    if (核_忙 || 同步态.忙) { toast("云同步正在跑，等这轮完"); return; }
    try { 核_取凭据(); } catch (e) { toast("没凭据：" + e); return; }
    核_忙 = true;
    同步态.忙 = true;
    同步态.阶段 = "对账中";
    同步态.说明 = "纯对比，不动任何文件";
    try { 刷同步面板(); } catch (e0) { }
    threads.start(function () {
        try {
            var r = 核_云端对账(核_占根(), 核_进度工厂("对账中"));
            同步态.对账时 = Date.now();
            同步态.本地数 = r.本地数 || 0;
            同步态.账本数 = r.云端数 || 0;
            同步态.忽略 = r.统计["一致"] || 0;
            同步态.待上传 = (r.统计["不一致"] || 0) + (r.统计["不一致（文件库缺，发布补传）"] || 0);
            同步态.待删云端 = r.统计["本地已删·云端该删"] || 0;
            同步态.待下载 = r.统计["云端独有"] || 0;
            同步态.待搬 = 0;
            同步态.阶段 = "空闲";
            同步态.说明 = "对账完：" + JSON.stringify(r.统计).substring(0, 80) + (r.备注.length ? " · " + r.备注.join(" · ") : "");
            var 烂 = [];
            for (var i = 0; i < r.明细.length && 烂.length < 8; i++) {
                if (r.明细[i]["状态"] !== "一致") 烂.push(r.明细[i]["状态"] + " " + r.明细[i]["文件路径"]);
            }
            记日志("[云相册] 对账完成 " + JSON.stringify(r.统计) + (烂.length ? "\n差异例：\n  " + 烂.join("\n  ") : ""));
            toast("对账完成：" + JSON.stringify(r.统计).substring(0, 80));
        } catch (e) {
            同步态.阶段 = "空闲";
            同步态.说明 = "对账失败：" + String(e).substring(0, 80);
            toast("对账失败：" + String(e).substring(0, 100));
        } finally {
            核_忙 = false;
            同步态.忙 = false;
            try { 刷同步面板(); } catch (eF) { }
        }
    });
}
function 核_跑申权() {
    if (核_忙 || 同步态.忙) { toast("云同步正在跑，等这轮完"); return; }
    try { 核_取凭据(); } catch (e) { toast("没凭据：" + e); return; }
    核_忙 = true;
    同步态.忙 = true;
    同步态.阶段 = "申请上传权";
    同步态.说明 = "零差异核验…";
    try { 刷同步面板(); } catch (e0) { }
    threads.start(function () {
        try {
            var r = 核_申请上传权(核_占根(), 核_进度工厂("申请上传权"));
            同步态.阶段 = "空闲";
            同步态.说明 = "上传权已到手（账本 v" + r.账本版本 + "）";
            toast("零差异核验通过，上传权已到手（v" + r.账本版本 + "）");
        } catch (e) {
            同步态.阶段 = "空闲";
            同步态.说明 = "申权未成：" + String(e).substring(0, 100);
            toast("申权未成：" + String(e).substring(0, 120));
        } finally {
            核_忙 = false;
            同步态.忙 = false;
            try { 刷同步面板(); } catch (eF) { }
        }
    });
}
function 核_快速检测(完了跑) {
    // 快速检测＝读差异账报数＋阻止排查（v5.31 老板令）：平时每笔操作已把增删SHA记进差异账，
    // 这里零扫盘零哈希零网络——只查三本留底（差异账/现行流水账/近同账）张口报数：
    //   该删的：本地还有别的文件用这个ID → 阻止删；近同账里没有（云端本来就没有）→ 阻止删
    //   该传的：近同账里已有（云端早有）→ 阻止传；本地流水账已没这个ID → 阻止传
    // 排查结果写回差异账，下次张口就是净数；实际执行以快速上传为准
    if (核_忙 || 同步态.忙) { toast("云同步正在跑，等这轮完"); return; }
    核_忙 = true;
    同步态.忙 = true;
    同步态.阶段 = "快速检测";
    同步态.说明 = "读差异账（零运算报数）…";
    try { 刷同步面板(); } catch (e0) { }
    threads.start(function () {
        var 成了 = false;
        try {
            var d = 核_差异账载();
            var 记增 = 0, 记删 = 0;
            for (var k0 in d["增"]) 记增++;
            for (var k0b in d["删"]) 记删++;
            var 近 = 核_近同账读();   // v5.34 快缓存
            var 近代号集 = {};
            if (近) for (var i = 0; i < 近["清单"].length; i++) { var 行 = 近["清单"][i]; if (行["类型"] === "文件" && 行["终身代号"]) 近代号集[行["终身代号"]] = true; }
            var 现 = 核_现行账();
            var 现代号集 = {}, 现引用 = {}, 本张 = 0;
            if (现) for (var j = 0; j < 现["清单"].length; j++) {
                var 行2 = 现["清单"][j];
                if (行2["类型"] !== "文件") continue;
                本张++;
                if (!行2["终身代号"]) continue;
                现代号集[行2["终身代号"]] = true;
                现引用[行2["终身代号"]] = (现引用[行2["终身代号"]] || 0) + 1;
            }
            var 该传 = {}, 该删 = {}, 阻传 = 0, 阻删 = 0;
            var 增键s = Object.keys(d["增"]);
            for (var a = 0; a < 增键s.length; a++) {
                var c1 = 增键s[a];
                if (近代号集[c1]) { 阻传++; continue; }            // 云端早有这个ID → 不用传
                if (现 && !现代号集[c1]) { 阻传++; continue; }     // 本地已没这个ID → 没东西可传
                该传[c1] = d["增"][c1];
            }
            var 删键s = Object.keys(d["删"]);
            for (var b = 0; b < 删键s.length; b++) {
                var c2 = 删键s[b];
                if (现 && 现引用[c2]) { 阻删++; continue; }        // 本地还有文件在用这个ID → 不能删
                if (近 && !近代号集[c2]) { 阻删++; continue; }     // 云端本来就没有 → 无从删
                该删[c2] = d["删"][c2];
            }
            核_差异账 = { "根目录": d["根目录"] || 核_差异账根对(), "增": 该传, "删": 该删, "账本变": Number(d["账本变"]) || 0, "累计": d["累计"] || 0, "更新时间": 核_现在时间串() };
            核_差异账存();
            同步态["本地数"] = 本张;
            同步态["本地SHA"] = Object.keys(现代号集).length;
            同步态["云端SHA"] = 近 ? Object.keys(近代号集).length : 0;
            同步态["待上传"] = Object.keys(该传).length;
            同步态["待删云端"] = Object.keys(该删).length;
            同步态["版本"] = 近 ? (近["版本号"] || 0) : 0;
            同步态["云端版本"] = 同步态["版本"];
            同步态["基线"] = 近 ? "一致" : "未读";
            同步态["基线说明"] = 近 ? ("近同账 v" + 同步态["版本"] + "（上次成功上传留底）") : "还没同步过";
            var 变Q = Number(d["账本变"]) || 0;
            var 说 = "快速检测：该上传 " + 同步态["待上传"] + " 个SHA · 该删 " + 同步态["待删云端"] + " 个SHA" + (变Q > 0 ? (" · 账本变更 " + 变Q + " 处未同步") : " · 账本无变更") + "（平时记增" + 记增 + "删" + 记删 + "笔，排查免传" + 阻传 + "免删" + 阻删 + "，零运算报数）";
            同步态["阶段"] = "空闲";
            同步态["说明"] = 说;
            同步态["对账时"] = Date.now();
            try { 记日志("[云相册] " + 说); } catch (e1) { }
            try { toast("快速检测：该传 " + 同步态["待上传"] + " · 该删 " + 同步态["待删云端"] + "（免传" + 阻传 + " 免删" + 阻删 + "）"); } catch (e2) { }
            成了 = true;
        } catch (e) {
            同步态["阶段"] = "空闲";
            同步态["说明"] = "快速检测失败：" + String(e).substring(0, 80);
            try { toast("快速检测失败：" + String(e).substring(0, 100)); } catch (e3) { }
        } finally {
            核_忙 = false;
            同步态.忙 = false;
            try { 刷同步面板(); } catch (eF) { }
        }
        if (完了跑 && 成了) { try { 核_跑同步("手动"); } catch (eG) { } }   // 快速上传链条：检测完自动接上传
    });
}
function 核_跑精准检测() {
    // 精准检测＝不信任何留底：云端真账本拉下来＋本地全量重算（只信云端优质行）→ 数云端真实SHA名单 → 只报真差异不动手
    if (核_忙 || 同步态.忙) { toast("云同步正在跑，等这轮完"); return; }
    try { 核_取凭据(); } catch (e) { toast("没凭据：" + e); return; }
    核_忙 = true;
    同步态.忙 = true;
    同步态.阶段 = "精准检测";
    同步态.说明 = "云端真账本＋本地全量重算…";
    try { 刷同步面板(); } catch (e0) { }
    threads.start(function () {
        try {
            var 根 = 核_占根();
            var 云账包 = 核_取云端账本安全();
            var r = 核_生本地账(根, 核_进度工厂("精准检测"), 云账包 || { "清单": [] });
            var 云代号集 = 核_列举代号();
            var 本代号集 = {};
            for (var i = 0; i < r.清单.length; i++) if (r.清单[i]["终身代号"]) 本代号集[r.清单[i]["终身代号"]] = true;
            var 该传 = 0, 该删 = 0, 同个 = 0;
            for (var c1 in 本代号集) { if (!云代号集[c1]) 该传++; else 同个++; }
            for (var c2 in 云代号集) if (!本代号集[c2]) 该删++;
            同步态.阶段 = "空闲";
            同步态.说明 = "精准检测：该上传 " + 该传 + " 个SHA · 该删 " + 该删 + " 个SHA · 已一致 " + 同个 + " 个";
            记日志("[云相册] 精准检测完成：该上传" + 该传 + " 该删" + 该删 + " 已一致" + 同个 + "（重算" + r.重算 + " 沿用" + r.沿用 + "）");
            toast("精准检测完成：该传 " + 该传 + " · 该删 " + 该删 + "（点精准上传执行）");
        } catch (e) {
            同步态.阶段 = "空闲";
            同步态.说明 = "精准检测失败：" + String(e).substring(0, 80);
            toast("精准检测失败：" + String(e).substring(0, 100));
        } finally {
            核_忙 = false;
            同步态.忙 = false;
            try { 刷同步面板(); } catch (eF) { }
        }
    });
}
function 核_跑校正() {
    if (核_忙 || 同步态.忙) { toast("云同步正在跑，等这轮完"); return; }
    try { 核_取凭据(); } catch (e) { toast("没凭据：" + e); return; }
    if (核_查持权() !== 核_谁()) { toast("上传权不在本机（" + (核_查持权() || "云端未登记") + "），校正需要上传权"); return; }
    var 行 = false;
    try {
        行 = dialogs.confirm("校正内容ID（危险操作）",
            "以【本机】为准，把【云端】掰成和本机一模一样：\n\n" +
            "· 云端缺的补传，云端多余的删除（不可恢复）\n" +
            "· 重发账本（版本号+1）\n\n确认执行？");
    } catch (eD) { toast("弹窗失败：" + eD); }
    if (!行) return;
    核_忙 = true;
    同步态.忙 = true;
    同步态.阶段 = "校正中";
    同步态.说明 = "以本地为准全量对齐云端…";
    try { 刷同步面板(); } catch (e0) { }
    threads.start(function () {
        try {
            var r = 核_校正内容ID(核_占根(), 核_进度工厂("校正中"));
            同步态.上次 = Date.now();
            同步态.阶段 = "空闲";
            同步态.说明 = "校正完成 v" + r.账本版本 + "：补传" + r.补传 + " 删" + r.删除;
            toast("校正完成 v" + r.账本版本 + "：补传" + r.补传 + " 删" + r.删除);
        } catch (e) {
            同步态.阶段 = "空闲";
            同步态.说明 = "校正失败：" + String(e).substring(0, 80);
            toast("校正失败：" + String(e).substring(0, 120));
        } finally {
            核_忙 = false;
            同步态.忙 = false;
            try { 刷同步面板(); } catch (eF) { }
        }
    });
}
function 核_跑镜像本地() {
    if (核_忙 || 同步态.忙) { toast("云同步正在跑，等这轮完"); return; }
    try { 核_取凭据(); } catch (e) { toast("没凭据：" + e); return; }
    if (核_查持权() === 核_谁()) { toast("本机就是上传机，不做云端→本地镜像"); return; }
    var 行 = false;
    try {
        行 = dialogs.confirm("镜像到本地（危险操作）",
            "以【云端账本】为准，把【本机】镜成和云端一模一样：\n\n" +
            "· 云端有的下载/更新，本地多出的跟随删（超过5%自动刹车）\n" +
            "· 改名/搬夹优先本地挪，不重下\n\n确认执行？");
    } catch (eD) { toast("弹窗失败：" + eD); }
    if (!行) return;
    核_忙 = true;
    同步态.忙 = true;
    同步态.阶段 = "镜像到本地";
    同步态.说明 = "以云端为准…";
    try { 刷同步面板(); } catch (e0) { }
    threads.start(function () {
        try {
            var 云账 = 核_取云端账本();
            var r = 核_下载机镜像(云账, 核_占根(), 核_进度工厂("镜像到本地"), 5);
            同步态.上次 = Date.now();
            同步态.阶段 = "空闲";
            同步态.说明 = "镜像完成：下" + r.下载 + " 转" + r.流转 + " 删" + r.跟随删 + (r.刹车 ? " 刹车" + r.刹车 : "");
            toast("镜像到本地完成：下" + r.下载 + " 删" + r.跟随删);
            try { if (typeof 刷新相册 === "function") 刷新相册(); } catch (eR) { }
        } catch (e) {
            同步态.阶段 = "空闲";
            同步态.说明 = "镜像失败：" + String(e).substring(0, 80);
            toast("镜像失败：" + String(e).substring(0, 120));
        } finally {
            核_忙 = false;
            同步态.忙 = false;
            try { 刷同步面板(); } catch (eF) { }
        }
    });
}

function 同_取字节(s) { return new java.lang.String(String(s)).getBytes("UTF-8"); }
function 同_十六(b) {
    var sb = "", i, v;
    for (i = 0; i < b.length; i++) { v = (b[i] & 0xff).toString(16); if (v.length < 2) v = "0" + v; sb += v; }
    return sb;
}
function 同_HMAC(密钥, 数据) {
    var mac = javax.crypto.Mac.getInstance("HmacSHA256");
    mac.init(new javax.crypto.spec.SecretKeySpec(密钥, "HmacSHA256"));
    return mac.doFinal(数据);
}
function 同_SHA256(字节) {
    var md = java.security.MessageDigest.getInstance("SHA-256");
    md.update(字节);
    return 同_十六(md.digest());
}
function 同_空字节() { return java.nio.ByteBuffer.allocate(0).array(); }
function 同_严格(s, 保斜杠) {
    var b = 同_取字节(s), 出 = "", i, c, ch, h;
    for (i = 0; i < b.length; i++) {
        c = b[i] & 0xff; ch = String.fromCharCode(c);
        if ((c >= 48 && c <= 57) || (c >= 65 && c <= 90) || (c >= 97 && c <= 122) ||
            ch === "-" || ch === "_" || ch === "." || ch === "~" || (保斜杠 && ch === "/")) 出 += ch;
        else { h = c.toString(16).toUpperCase(); 出 += "%" + (h.length < 2 ? "0" + h : h); }
    }
    return 出;
}
function 同_还原XML(s) {
    return String(s || "").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
}
function 同_标签值(s, 标签) {
    var m = String(s).match(new RegExp("<" + 标签 + ">([\\s\\S]*?)</" + 标签 + ">"));
    return m ? m[1] : "";
}
function 同_XML转义(s) {
    return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;")
        .replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
// v3.55：S3 批量删除（DeleteObjects，一次最多 1000 个 key）——3000 个删除从 3000 个请求压到 3 个
function 同_批量删(全键们) {
    var 出 = { 好: [], 坏: [] };
    if (!全键们 || !全键们.length) return 出;
    var xml = '<?xml version="1.0" encoding="UTF-8"?><Delete><Quiet>true</Quiet>';
    for (var i = 0; i < 全键们.length; i++) xml += "<Object><Key>" + 同_XML转义(全键们[i]) + "</Key></Object>";
    xml += "</Delete>";
    var 体 = 同_取字节(xml);
    var md5 = "";
    try {
        var d = java.security.MessageDigest.getInstance("MD5").digest(体);
        md5 = android.util.Base64.encodeToString(d, android.util.Base64.NO_WRAP);
    } catch (eM) { }
    var r = 同_请求("POST", "", [["delete", ""]], 体, { "content-md5": md5, "content-type": "application/xml" });
    if (!(r.码 >= 200 && r.码 < 300)) throw new Error("批量删 HTTP " + r.码 + " " + String(r.文).substring(0, 120));
    var 错块 = String(r.文 || "").match(/<Error>[\s\S]*?<\/Error>/g) || [];
    var 错集 = {};
    for (var k = 0; k < 错块.length; k++) {
        var kk = 同_还原XML(同_标签值(错块[k], "Key"));
        if (kk) 错集[kk] = true;
    }
    for (var j = 0; j < 全键们.length; j++) {
        if (错集[全键们[j]]) 出.坏.push(全键们[j]); else 出.好.push(全键们[j]);
    }
    return 出;
}

function 同_读INI(路径) {
    var 文本 = "";
    try { if (files.exists(路径)) 文本 = String(files.read(路径)); } catch (e) { return null; }
    文本 = 文本.replace(/^\uFEFF/, "");
    if (!文本) return null;
    var 段表 = {}, 当前 = "", 行们 = 文本.split(/\r?\n/), i, s, m, k;
    for (i = 0; i < 行们.length; i++) {
        s = String(行们[i]).replace(/^\s+|\s+$/g, "");
        if (!s || s.charAt(0) === "#" || s.charAt(0) === ";") continue;
        m = s.match(/^\[(.+?)\]$/);
        if (m) { 当前 = m[1].replace(/^\s+|\s+$/g, ""); if (!段表[当前]) 段表[当前] = {}; continue; }
        k = s.indexOf("=");
        if (k <= 0 || !当前) continue;
        段表[当前][s.substring(0, k).replace(/^\s+|\s+$/g, "")] = s.substring(k + 1).replace(/^\s+|\s+$/g, "");
    }
    return 段表;
}
function 同_重读凭据() { 同_凭据 = null; 同_凭据试过 = false; }
function 同_取凭据() {
    if (同_凭据试过) return 同_凭据;
    同_凭据试过 = true;
    var ini = null, i;
    for (i = 0; i < 同_R2候选.length; i++) { ini = 同_读INI(同_R2候选[i]); if (ini) break; }
    var r = (ini && (ini["R2"] || ini["r2"])) ? (ini["R2"] || ini["r2"]) : null;
    if (!r) { 同_凭据 = null; 同步态.线路 = "无"; return null; }
    var 取r = function (名们) {
        for (var q = 0; q < 名们.length; q++) if (r[名们[q]]) return String(r[名们[q]]);
        return "";
    };
    var 桶r = 取r(["bucket_name", "bucket"]), akr = 取r(["access_key", "access_key_id"]),
        skr = 取r(["secret_key", "secret_access_key"]);
    var 账号 = 取r(["account_id", "account"]);
    var 端点r = (取r(["endpoint_url", "endpoint"]) ||
                (账号 ? ("https://" + 账号 + ".r2.cloudflarestorage.com") : "")).replace(/\/+$/, "");
    var 区r = 取r(["region"]) || "auto";
    if (!桶r || !akr || !skr || !端点r) {
        记日志("云同步：r2_config.ini 字段不全（要 bucket_name / access_key / secret_key，加 endpoint 或 account_id）");
        同_凭据 = null; 同步态.线路 = "无"; return null;
    }
    同_凭据 = { 线路: "R2", 桶: 桶r, ak: akr, sk: skr, 基址: 端点r,
                主机: 端点r.replace(/^https?:\/\//i, ""), 区域: 区r };
    同步态.线路 = "R2";
    return 同_凭据;
}

function 同_读尽(流, 预计长) {
    if (!流) return 同_空字节();
    var 包 = (预计长 > 0) ? new java.io.ByteArrayOutputStream(预计长) : new java.io.ByteArrayOutputStream();
    var buf = java.nio.ByteBuffer.allocate(64 * 1024).array();
    try { var n; while ((n = 流.read(buf)) > 0) 包.write(buf, 0, n); }
    finally { try { 流.close(); } catch (e) {} }
    return 包.toByteArray();
}
function 同_裸HTTP(方法, url, 头, 体字节) {
    var 连 = null;
    try {
        连 = new java.net.URL(url).openConnection();
        连.setRequestMethod(方法);
        连.setConnectTimeout(20000);
        连.setReadTimeout(300000);
        连.setDoInput(true);
        // v3.56：PUT/POST 即使没有请求体也必须显式 doOutput + Content-Length: 0。
        //   原来只在「有体」时 setDoOutput(true)，于是 CopyObject（空体 PUT）连 Content-Length 都不发，
        //   R2 直接拒绝 → 日志长期误报「云端不支持复制，已改走上传」，搬家退化成整份重传。
        if (体字节) {
            连.setDoOutput(true);
        } else if (方法 === "PUT" || 方法 === "POST") {
            连.setDoOutput(true);
        }
        try { 连.setRequestProperty("User-Agent", 同_UA); } catch (e) {}
        for (var k in 头) {
            if (String(k).toLowerCase() === "host") continue;
            连.setRequestProperty(k, String(头[k]));
        }
        if (体字节) {
            连.setFixedLengthStreamingMode(体字节.length);
            var os = 连.getOutputStream();
            try { os.write(体字节); os.flush(); } finally { try { os.close(); } catch (e) {} }
        } else if (方法 === "PUT" || 方法 === "POST") {
            连.setFixedLengthStreamingMode(0);
            try { var os0 = 连.getOutputStream(); os0.flush(); os0.close(); } catch (e0) {}
        }
        var 码 = 连.getResponseCode();
        var 流 = (码 >= 200 && 码 < 300) ? 连.getInputStream() : 连.getErrorStream();
        var 体 = 同_读尽(流, 连.getContentLength());
        return { 码: 码, 体: 体, 文: 同_字节转文字(体) };
    } finally { try { if (连) 连.disconnect(); } catch (e) {} }
}
function 同_字节转文字(字节) {
    try { return String(new java.lang.String(字节, "UTF-8")); } catch (e) { return ""; }
}

function 同_签名请求(方法, 对象键, 查询对, 体字节, 额外头) {
    var 凭据 = 同_取凭据();
    if (!凭据) throw new Error("没找到 R2 凭据（看 /脚本/r2_config.ini）");
    var 载荷 = 体字节 || 同_空字节();
    var 载荷SHA = 同_SHA256(载荷);
    var 格式 = new java.text.SimpleDateFormat("yyyyMMdd'T'HHmmss'Z'");
    格式.setTimeZone(java.util.TimeZone.getTimeZone("UTC"));
    var 时刻 = 格式.format(new java.util.Date());
    var 日 = 时刻.substring(0, 8);

    var 键 = String(对象键 || "").replace(/\\/g, "/").replace(/^\/+/, "");
    var 路径 = "/" + 凭据.桶 + "/" + (键 ? 同_严格(键, true) : "");
    var 主机 = 凭据.主机;

    var 查询 = "", i;
    if (查询对 && 查询对.length) {
        var 排 = 查询对.slice(0).sort(function (a, b) { return a[0] < b[0] ? -1 : (a[0] > b[0] ? 1 : 0); });
        var 组 = [];
        for (i = 0; i < 排.length; i++) 组.push(同_严格(排[i][0], false) + "=" + 同_严格(排[i][1], false));
        查询 = 组.join("&");
    }

    var 头表 = { "host": 主机, "x-amz-content-sha256": 载荷SHA, "x-amz-date": 时刻 };
    if (额外头) {
        for (var eh in 额外头) {
            if (String(eh).toLowerCase() === "host") continue;
            头表[String(eh).toLowerCase()] = String(额外头[eh]);
        }
    }
    var 名表 = [], n;
    for (n in 头表) 名表.push(n);
    名表.sort();
    var 规范头 = "";
    for (i = 0; i < 名表.length; i++) 规范头 += 名表[i] + ":" + String(头表[名表[i]]).replace(/^\s+|\s+$/g, "") + "\n";
    var 签名头 = 名表.join(";");

    var 待签 = "AWS4-HMAC-SHA256\n" + 时刻 + "\n" + 日 + "/" + 凭据.区域 + "/s3/aws4_request\n" +
        同_SHA256(同_取字节(方法 + "\n" + 路径 + "\n" + 查询 + "\n" + 规范头 + "\n" + 签名头 + "\n" + 载荷SHA));
    var k = 同_HMAC(同_取字节("AWS4" + 凭据.sk), 同_取字节(日));
    k = 同_HMAC(k, 同_取字节(凭据.区域));
    k = 同_HMAC(k, 同_取字节("s3"));
    k = 同_HMAC(k, 同_取字节("aws4_request"));
    头表["Authorization"] = "AWS4-HMAC-SHA256 Credential=" + 凭据.ak + "/" + 日 + "/" +
        凭据.区域 + "/s3/aws4_request, SignedHeaders=" + 签名头 + ", Signature=" +
        同_十六(同_HMAC(k, 同_取字节(待签)));
    return 同_裸HTTP(方法, 凭据.基址 + 路径 + (查询 ? "?" + 查询 : ""), 头表, 体字节);
}

// v3.54：并发 8 路 + 令牌桶限速（每秒最多 30 个请求）。
//   R2 没有"并发名额"，只看带宽和「同一 key 每秒写 1 次」；8 路对它毫无压力。
//   撞 429 仍走原来的全局冷却（同_封到），冷却期间所有线程一律不发起新请求。
var 同_并发数 = 8;
var 同_每秒上限 = 30;
var 同_请求锁 = new java.util.concurrent.Semaphore(同_并发数);
var 同_桶锁 = new java.util.concurrent.Semaphore(1);
var 同_桶余 = 同_每秒上限, 同_桶刻 = Date.now();
function 同_取令牌() {
    while (true) {
        var 等 = 0;
        try {
            同_桶锁.acquire();
            try {
                var now = Date.now();
                var 过 = (now - 同_桶刻) / 1000;
                if (过 > 0) {
                    同_桶余 = Math.min(同_每秒上限, 同_桶余 + 过 * 同_每秒上限);
                    同_桶刻 = now;
                }
                if (同_桶余 >= 1) { 同_桶余 -= 1; return; }
                等 = Math.ceil((1 - 同_桶余) / 同_每秒上限 * 1000);
            } finally { 同_桶锁.release(); }
        } catch (e) { return; }
        try { sleep(Math.max(10, Math.min(200, 等))); } catch (e2) { return; }
    }
}
function 同_请求(方法, 对象键, 查询对, 体字节, 额外头) {
    var 剩余 = 同_封到 - Date.now();
    if (剩余 > 0) throw new Error("限流冷却中，还要 " + Math.ceil(剩余 / 1000) + " 秒");
    同_取令牌();
    var 拿到 = false;
    try {
        try { 拿到 = 同_请求锁.tryAcquire(300, java.util.concurrent.TimeUnit.SECONDS); } catch (e) { 拿到 = true; }
        var r = 同_签名请求(方法, 对象键, 查询对, 体字节, 额外头);
        if (r.码 === 429 || r.码 === 503) {
            var 秒 = 同_退避表[Math.min(同_退避档, 同_退避表.length - 1)];
            同_封到 = Date.now() + 秒 * 1000;
            同_退避档++;
            记日志("云同步撞限流 " + r.码 + "，冷却 " + 秒 + " 秒（第 " + 同_退避档 + " 档）");
            同步态.说明 = "被限流，冷却 " + 秒 + " 秒";
            throw new Error("限流 " + r.码 + "，冷却 " + 秒 + " 秒");
        }
        if (r.码 >= 200 && r.码 < 300) 同_退避档 = 0;
        return r;
    } finally { if (拿到) { try { 同_请求锁.release(); } catch (e) {} } }
}

// ---- 云端：列镜像 / 实例登记 ----
function 同_列镜像() {
    var 出 = {}, 令牌 = "", 轮;
    for (轮 = 0; 轮 < 40; 轮++) {
        var 查 = [["list-type", "2"], ["prefix", 同_镜像前缀], ["max-keys", "1000"]];
        if (令牌) 查.push(["continuation-token", 令牌]);
        var r = 同_请求("GET", "", 查, null);
        if (r.码 !== 200) throw new Error("列举失败 HTTP " + r.码 + " " + String(r.文).substring(0, 120));
        var 文 = r.文;
        var 块 = 文.match(/<Contents>[\s\S]*?<\/Contents>/g) || [], i;
        for (i = 0; i < 块.length; i++) {
            var k = 同_还原XML(同_标签值(块[i], "Key"));
            var s = parseInt(同_标签值(块[i], "Size") || "0", 10) || 0;
            if (!k || k.charAt(k.length - 1) === "/") continue;
            if (k.indexOf(同_镜像前缀) !== 0) continue;
            if (k === 同_登记键) continue;
            if (k === 同_版本键) continue;
            if (k.indexOf(同_资料前缀) === 0) continue;
            出[k.substring(同_镜像前缀.length)] = s;
        }
        if (!/<IsTruncated>\s*true\s*<\/IsTruncated>/.test(文)) break;
        令牌 = 同_还原XML(同_标签值(文, "NextContinuationToken"));
        if (!令牌) break;
    }
    return 出;
}
function 同_读登记() {
    try {
        var r = 同_请求("GET", 同_登记键, null, null);
        if (r.码 === 404) { 同步态.登记读到 = true; 同步态.默认实例 = ""; 同步态.我能写 = false; return {}; }
        if (r.码 !== 200) return null;
        var j = JSON.parse(String(r.文).replace(/^\uFEFF/, ""));
        同步态.登记读到 = true;
        同步态.默认实例 = (j && j.默认实例) ? String(j.默认实例) : "";
        同步态.我能写 = !!同步态.默认实例 && 同步态.默认实例 === 本机实例;
        return j || {};
    } catch (e) { 记日志("读实例登记失败：" + e); return null; }
}
function 同_写登记(默认实例) {
    var 体 = { 默认实例: String(默认实例 || ""), 更新时间: Date.now(),
               更新人: 本机实例, 说明: "只有这个实例允许自动上传" };
    var b = 同_取字节(JSON.stringify(体));
    var r = 同_请求("PUT", 同_登记键, null, b);
    if (r.码 < 200 || r.码 >= 300) throw new Error("写实例登记失败 HTTP " + r.码);
    同步态.默认实例 = 体.默认实例;
    同步态.登记读到 = true;
    return true;
}

var 同_版本文件 = 痕迹目录 + "云端版本.json";
var 同_版本信息 = { 版本: 0, 对象数: 0, 总字节: 0 };     // 本机账本停在哪一版
var 同_云端版本 = { 版本: 0, 对象数: 0, 总字节: 0, 写人: "" };
var 同_上次全量 = 0;                                     // 上次真列云端清单的时刻（ms）
var 同_全量复查间隔 = 12 * 3600 * 1000;
(function 读本地版本() {
    try {
        var j = JSON.parse(files.read(同_版本文件));
        if (j && typeof j === "object") {
            同_版本信息 = { 版本: parseInt(j.版本 || 0, 10) || 0,
                          对象数: parseInt(j.对象数 || 0, 10) || 0,
                          总字节: parseInt(j.总字节 || 0, 10) || 0 };
            同步态.版本 = 同_版本信息.版本;
        }
    } catch (e) {}
})();
function 同_存本地版本() {
    try {
        files.write(同_版本文件, JSON.stringify({
            版本: 同_版本信息.版本 || 0, 对象数: 同_版本信息.对象数 || 0,
            总字节: 同_版本信息.总字节 || 0, 时间: Date.now(), 实例: 本机实例
        }));
    } catch (e) {}
}
function 同_读版本() {
    try {
        var r = 同_请求("GET", 同_版本键, null, null);
        if (r.码 === 404) { 同_云端版本 = { 版本: 0, 对象数: 0, 总字节: 0, 写人: "" }; 同步态.云端版本 = 0; return {}; }
        if (r.码 !== 200) return null;
        var j = JSON.parse(String(r.文).replace(/^\uFEFF/, ""));
        同_云端版本 = { 版本: parseInt((j && j.版本) || 0, 10) || 0,
                     对象数: parseInt((j && j.对象数) || 0, 10) || 0,
                     总字节: parseInt((j && j.总字节) || 0, 10) || 0,
                     写人: String((j && j.写人) || "") };
        同步态.云端版本 = 同_云端版本.版本;
        return 同_云端版本;
    } catch (e) { 记日志("云同步：读版本号失败 —— " + e); return null; }
}
function 同_写版本(版本, 对象数, 总字节) {
    var 体 = { 版本: parseInt(版本, 10) || 0, 时间: Date.now(), 写人: 本机实例,
               对象数: parseInt(对象数, 10) || 0, 总字节: parseInt(总字节, 10) || 0,
               说明: "每成功写一轮 +1；对象数/总字节用来跟本机账本交叉校验" };
    var r = 同_请求("PUT", 同_版本键, null, 同_取字节(JSON.stringify(体)));
    if (r.码 < 200 || r.码 >= 300) throw new Error("写版本号失败 HTTP " + r.码);
    同_云端版本 = { 版本: 体.版本, 对象数: 体.对象数, 总字节: 体.总字节, 写人: 本机实例 };
    同_版本信息 = { 版本: 体.版本, 对象数: 体.对象数, 总字节: 体.总字节 };
    同步态.云端版本 = 体.版本; 同步态.版本 = 体.版本;
    同_存本地版本();
    return true;
}
function 同_判基线() {
    var 本 = parseInt(同_版本信息.版本 || 0, 10) || 0;
    var 云 = parseInt(同_云端版本.版本 || 0, 10) || 0;
    if (云 <= 0) return { 齐: false, 说: "云端还没有版本号（第一次建基线）" };
    if (本 !== 云) return { 齐: false, 说: "本机账本停在 v" + 本 + "，云端已到 v" + 云 };
    if ((parseInt(同_版本信息.对象数, 10) || -1) !== (parseInt(同_云端版本.对象数, 10) || -2))
        return { 齐: false, 说: "对象数对不上（本机 " + 同_版本信息.对象数 + " / 云端 " + 同_云端版本.对象数 + "）" };
    if ((parseInt(同_版本信息.总字节, 10) || -1) !== (parseInt(同_云端版本.总字节, 10) || -2))
        return { 齐: false, 说: "总字节数对不上" };
    return { 齐: true, 说: "v" + 云 };
}
function 同_采信云端版本() {
    if (!同_云端版本 || !同_云端版本.版本) return false;
    同_版本信息 = { 版本: 同_云端版本.版本, 对象数: 同_云端版本.对象数, 总字节: 同_云端版本.总字节 };
    同步态.版本 = 同_版本信息.版本;
    同_存本地版本();
    return true;
}
function 同_升版本(新增数, 新增字节) {
    var n = parseInt(同_云端版本.对象数 || 0, 10) || 0;
    var b = parseInt(同_云端版本.总字节 || 0, 10) || 0;
    var 加数 = parseInt(新增数 || 0, 10) || 0, 加字节 = parseInt(新增字节 || 0, 10) || 0;
    if (!n) {
        var ks = Object.keys(同_账本), i, t = 0;
        for (i = 0; i < ks.length; i++) t += parseInt(同_账本[ks[i]] || 0, 10) || 0;
        n = ks.length; b = t; 加数 = 0; 加字节 = 0;
    }
    return 同_写版本((parseInt(同_云端版本.版本 || 0, 10) || 0) + 1, n + 加数, b + 加字节);
}

function 同_该跳过(名) {
    var n = String(名);
    if (!n) return true;
    if (n.charAt(0) === ".") return true;
    if (n === 回收站名 || n === 缩略图夹名) return true;
    if (n === "_缩略图镜像" || n === "_临时" || n === "_同步镜像") return true;
    return false;
}
function 同_本地表() {
    var 出 = {}, 根 = String(设置.目录 || "").replace(/\/+$/, "");
    if (!根) return 出;
    (function 走(路, 相对) {
        var 名们 = [];
        try { 名们 = files.listDir(路); } catch (e) { return; }
        for (var i = 0; i < 名们.length; i++) {
            var n = String(名们[i]);
            if (同_该跳过(n)) continue;
            var 全 = 路 + "/" + n, 相 = 相对 ? (相对 + "/" + n) : n;
            var 是夹 = false;
            try { 是夹 = files.isDir(全); } catch (e) {}
            if (是夹) { 走(全, 相); continue; }
            var 大小 = 0;
            try { 大小 = new java.io.File(全).length(); } catch (e) {}
            出[相] = 大小;
        }
    })(根, "");
    return 出;
}

var 同_账本旧路 = _目录 + "/痕迹/软件痕迹/网页图片批量下载器同步账本.json";
var 同_账本文件 = 痕迹目录 + "/同步账本.json";
var 同_账本 = {};
var 同_占位键 = "__占位__";
var 同_占位 = {};                    // {相对路径: 云端字节}
var 同_占位基线 = 0;
(function 读账本() {
    var 候选 = [同_账本文件, 同_账本文件 + ".bak", 同_账本文件 + ".tmp", 同_账本旧路];
    for (var i = 0; i < 候选.length; i++) {
        try {
            var j = JSON.parse(files.read(候选[i]));
            if (j && typeof j === "object") {
                try {
                    var p = j[同_占位键];
                    if (p && typeof p === "object") {
                        同_占位基线 = parseInt(p[同_占位键 + "基线"], 10) || 0;
                        delete p[同_占位键 + "基线"];
                        同_占位 = p;
                    }
                    delete j[同_占位键];
                } catch (eP) {}
                同_账本 = j;
                if (i === 3) {
                    同_存账本();
                    try { if (files.exists(同_账本文件)) files.remove(同_账本旧路); } catch (e2) {}
                }
                return;
            }
        } catch (e) {}
    }
})();
var 同_账本脏 = false, 同_账本攒 = 0, 同_账本上次存 = 0;
var 同_账本锁 = new java.util.concurrent.locks.ReentrantLock();   // v3.54：搬家/上传改成多线程后，账本必须串行改
function 同_存账本() {
    同_账本锁.lock();
    try { 同_存账本实(); } finally { try { 同_账本锁.unlock(); } catch (eU) { } }
}
function 同_存账本实() {
    var s;
    try {
        var 体 = {}, qk;
        for (qk in 同_账本) 体[qk] = 同_账本[qk];
        var 占 = {}, pk;
        for (pk in 同_占位) 占[pk] = 同_占位[pk];
        占[同_占位键 + "基线"] = parseInt(同_占位基线 || 0, 10) || 0;
        体[同_占位键] = 占;
        s = JSON.stringify(体);
    } catch (e) { return; }
    var 夹 = 痕迹目录;
    var 主名 = "同步账本.json", 临名 = "同步账本.json.tmp", 备名 = "同步账本.json.bak";
    try {
        files.write(夹 + "/" + 临名, s);                                                       // ① 先写临时的
        try { if (files.exists(夹 + "/" + 备名)) files.remove(夹 + "/" + 备名); } catch (e0) {}
        try { if (files.exists(夹 + "/" + 主名)) files.rename(夹 + "/" + 主名, 备名); } catch (e1) {}   // ② 旧的转备份
        try { files.rename(夹 + "/" + 临名, 主名); } catch (e2) {}                             // ③ 临时的顶上
        var 好 = false;
        try { 好 = (files.read(夹 + "/" + 主名) === s); } catch (e3) {}
        if (!好) files.write(夹 + "/" + 主名, s);                                              // ④ 没成就直写
    } catch (e) {
        try { files.write(夹 + "/" + 主名, s); } catch (e4) { return; }
    }
    同_账本脏 = false; 同_账本攒 = 0; 同_账本上次存 = Date.now();
}
function 同_账本记(k, 大) {
    同_账本锁.lock();
    try {
        同_账本[k] = 大; 同_账本脏 = true; 同_账本攒++;
        if (同_账本攒 >= 20 || Date.now() - 同_账本上次存 > 3000) 同_存账本实();
    } finally { try { 同_账本锁.unlock(); } catch (eU1) { } }
}
// 搬家成功：新键上账、旧键销账，同样当场落盘
function 同_账本搬(旧, 新, 大) {
    同_账本锁.lock();
    try {
        同_账本[新] = 大; delete 同_账本[旧]; 同_账本脏 = true; 同_账本攒++;
        if (同_账本攒 >= 20 || Date.now() - 同_账本上次存 > 3000) 同_存账本实();
    } finally { try { 同_账本锁.unlock(); } catch (eU2) { } }
}

var 同_意图文件 = 痕迹目录 + "/同步意图.json";
var 同_意图 = [];
(function 读意图() {
    try {
        var j = JSON.parse(files.read(同_意图文件));
        if (j && j.length) 同_意图 = j;
    } catch (e) {}
})();
function 同_意图存() {
    try { files.write(同_意图文件, JSON.stringify(同_意图)); } catch (e) { 记日志("意图账落盘失败：" + e); }
}
function 同_意图记(旧相, 新相, 复制) {
    var 旧 = String(旧相 || ""), 新 = String(新相 || "");
    if (!旧 || !新 || 旧 === 新 || 旧.charAt(0) === "/" || 新.charAt(0) === "/") return;
    // v5.14：软件内操作直改云相册账本（改名/搬夹/复制即时记账，不再写意图账）
    try { 核_账本补丁(旧, 新, !!复制, false); } catch (e) { 记日志("直改账本失败：" + e); }
}
function 同_意图记夹(旧相, 新相, 复制) {
    var 旧 = String(旧相 || "").replace(/\/+$/, ""), 新 = String(新相 || "").replace(/\/+$/, "");
    if (!旧 || !新 || 旧 === 新 || 旧.charAt(0) === "/" || 新.charAt(0) === "/") return;
    try { 核_账本补丁(旧, 新, !!复制, true); } catch (e) { 记日志("直改账本失败：" + e); }
}
function 同_意图落盘() { 同_意图存(); }

function 同_末名(p) {
    var s = String(p || "");
    var i = s.lastIndexOf("/");
    return i >= 0 ? s.substring(i + 1) : s;
}
function 同_按名索引(表) {
    var 汇 = {}, k;
    for (k in 表) {
        var key = 同_末名(k) + "|" + 表[k];
        if (!汇.hasOwnProperty(key)) 汇[key] = [];
        汇[key].push(k);
    }
    return 汇;
}
function 同_挑旧路(候选, 本地, 已占) {
    var 命 = null, i, c;
    for (i = 0; i < 候选.length; i++) {
        c = 候选[i];
        if (已占[c]) continue;
        if (本地.hasOwnProperty(c)) continue;   // 旧路径本地还在＝这是复制一份，不是搬走
        if (命 !== null) return null;           // 多个候选 → 不敢猜
        命 = c;
    }
    return 命;
}
// 把成批搬移归纳成一句话，写日志用
function 同_搬移概览(搬) {
    if (!搬 || !搬.length) return "";
    var 对 = {}, i, a, b;
    for (i = 0; i < 搬.length; i++) {
        a = 搬[i].旧; b = 搬[i].新;
        a = a.indexOf("/") >= 0 ? a.substring(0, a.lastIndexOf("/")) : "(根)";
        b = b.indexOf("/") >= 0 ? b.substring(0, b.lastIndexOf("/")) : "(根)";
        var t = a + " → " + b;
        对[t] = (对[t] || 0) + 1;
    }
    var 最 = "", 数 = 0, k;
    for (k in 对) if (对[k] > 数) { 数 = 对[k]; 最 = k; }
    return 搬.length + " 个文件，主要在 " + 最 + "（" + 数 + " 个）";
}

function 同_算差异(消意图) {
    var 本地 = 同_本地表();
    var 名汇 = 同_按名索引(同_账本);
    var 本名汇 = 同_按名索引(本地);
    var 待上 = [], 搬 = [], 忽略 = 0, 已占 = {}, k;
    var 已配新 = {}, 映 = {}, 反映 = {}, 复映 = {}, 消单 = 0;
    try {
      if (消意图 !== false && 同步态.我能写) {
        for (var gi = 0; gi < 同_意图.length; gi++) {
            var g = 同_意图[gi];
            if (g.夹) {
                var 旧前 = g.旧 + "/", 新前 = g.新 + "/", L2;
                for (L2 in 同_账本) {
                    if (映.hasOwnProperty(L2)) continue;
                    if (L2.indexOf(旧前) !== 0) continue;
                    映[L2] = 新前 + L2.substring(旧前.length);
                    反映[映[L2]] = L2;
                    if (g.复制) 复映[L2] = 1;
                }
                for (var s2 in 映) {
                    var t2 = 映[s2];
                    if (t2.indexOf(旧前) === 0) { 映[s2] = 新前 + t2.substring(旧前.length); 反映[映[s2]] = s2; }
                }
                消单++;
            } else {
                var 源键 = null;
                if (同_账本.hasOwnProperty(g.旧)) 源键 = g.旧;
                else if (反映.hasOwnProperty(g.旧)) 源键 = 反映[g.旧];   // 这条旧路是前面某张单的落点 → 接力
                if (源键 === null) continue;
                映[源键] = g.新; 反映[g.新] = 源键;
                if (g.复制) 复映[源键] = 1;
                消单++;
            }
        }
        for (var s3 in 映) {
            var t3 = 映[s3], 大3 = 同_账本[s3];
            if (!本地.hasOwnProperty(t3) || 本地[t3] !== 大3) continue;   // 大小对不上 → 宁可作废重传，绝不搬错
            var 是复制 = 复映[s3] ? 1 : (本地.hasOwnProperty(s3) ? 1 : 0);   // 旧路径本地还在＝其实是一份复制
            搬.push({ 旧: s3, 新: t3, 大: 大3, 复制: 是复制 });
            已占[s3] = true; 已配新[t3] = true;
        }
        if (消单) {
            if (搬.length) 记日志("云同步：意图账照单 " + 搬.length + " 个走云端指令（不重传）" +
                (消单 > 搬.length ? "，作废过时单 " + (消单 - 搬.length) + " 张" : ""));
            同_意图 = []; 同_意图存();
        }
      }
    } catch (eG) { 记日志("意图账消费异常：" + eG); }
    for (k in 本地) {
        if (已配新.hasOwnProperty(k)) continue;
        if (同_占位.hasOwnProperty(k)) continue;
        if (同_账本.hasOwnProperty(k) && 同_账本[k] === 本地[k]) { 忽略++; continue; }
        var key = 同_末名(k) + "|" + 本地[k];
        var 旧 = null;
        if (名汇.hasOwnProperty(key) && 名汇[key].length === 1 && 本名汇[key].length === 1) {
            旧 = 同_挑旧路(名汇[key], 本地, 已占);
        }
        if (旧) { 已占[旧] = true; 搬.push({ 旧: 旧, 新: k, 大: 本地[k] }); }
        else 待上.push(k);
    }
    待上.sort();
    var 待删 = [], 搬源 = {}, mi;
    for (mi = 0; mi < 搬.length; mi++) 搬源[搬[mi].旧] = true;
    for (k in 同_账本) {
        if (!本地.hasOwnProperty(k) && !搬源.hasOwnProperty(k)) 待删.push(k);
    }
    待删.sort();
    同步态.待上传 = 待上.length;
    同步态.待搬 = 搬.length;
    同步态.忽略 = 忽略;
    同步态.待删云端 = 待删.length;
    return { 待上: 待上, 搬: 搬, 本地: 本地, 忽略: 忽略, 待删: 待删 };
}

function 同_是FOX字节(b) {
    try { return !!b && b.length >= 14 && b[0] === 70 && b[1] === 79 && b[2] === 88 && b[3] === 70 && b[4] === 49; }
    catch (e) { return false; }
}
function 同_尺寸合(云大, 本大) {
    try {
        var 本 = parseInt(本大, 10) || 0;
        return 云大 === 本 || 云大 === 本 + 9;
    } catch (e) { return false; }
}

// ===== v3.54：搬家作业簿 —— 断电/被杀/关机，下次接着干 =====
// 追加式日志（不是整份重写，避免 3000 条每次序列化）：
//   第 1 行：{"批":时间戳,"总":N}
//   随后每行：{"旧":..,"新":..,"大":..,"复制":0/1}
// 恢复时：读已完成集合，把待办里已完成的剔掉；剩下每条先 HEAD 新键确认——
//   新键在 = 上次复制已完成，只补删旧键；新键不在 = 重做。绝不会重复搬或搬丢。
var 同_作业文件 = 痕迹目录 + "/同步作业_搬家.jsonl";
var 同_作业锁 = new java.util.concurrent.locks.ReentrantLock();
function 同_作业头写(总) {
    try { files.write(同_作业文件, JSON.stringify({ 批: Date.now(), 总: 总 }) + "\n"); } catch (e) { }
}
function 同_作业追加(行) {
    if (!行 || !行.length) return;
    try {
        var s = "";
        for (var i = 0; i < 行.length; i++) s += JSON.stringify(行[i]) + "\n";
        files.append(同_作业文件, s);
    } catch (e) { }
}
function 同_作业恢复() {
    var 成集 = {};
    try {
        if (!files.exists(同_作业文件)) return 成集;
        var 文 = String(files.read(同_作业文件) || "");
        var 行 = 文.split("\n");
        for (var i = 1; i < 行.length; i++) {
            if (!行[i]) continue;
            try {
                var o = JSON.parse(行[i]);
                if (o && o.旧 && o.新) 成集[o.旧 + "\u0001" + o.新] = true;
            } catch (e1) { }
        }
    } catch (e) { }
    return 成集;
}
function 同_作业清() { try { if (files.exists(同_作业文件)) files.remove(同_作业文件); } catch (e) { } }

function 同_跑搬移(搬表) {
    if (!搬表 || !搬表.length) return { 成: 0, 败: 0, 净增: 0, 复字节: 0 };
    var 凭据 = 同_取凭据();
    if (!凭据) return { 成: 0, 败: 0, 净增: 0, 复字节: 0 };
    var 成 = 0, 败 = 0, 净增 = 0, 复字节 = 0, i;
    // ① 断点恢复：上次没搬完的，先把已完成的剔掉
    var 成集 = 同_作业恢复();
    var 待办 = [], 补数 = 0;
    for (i = 0; i < 搬表.length; i++) {
        if (成集[搬表[i].旧 + "\u0001" + 搬表[i].新]) { 补数++; continue; }
        待办.push(搬表[i]);
    }
    if (补数) 记日志("云同步：搬家作业簿续跑，跳过上次已完成 " + 补数 + " 个，剩 " + 待办.length + " 个");
    if (!待办.length) { 同_作业清(); return { 成: 0, 败: 0, 净增: 0, 复字节: 0 }; }
    记日志("云同步：识别到改名/移动/复制 " + 同_搬移概览(待办) + "，走云端指令不重传（" + 同_并发数 + " 路并发）");
    // 续跑时不能截断重写，否则上次已完成的记录就丢了（再断一次会白跑一遍）
    if (补数) 同_作业追加([{ 批续: Date.now(), 剩: 待办.length }]);
    else 同_作业头写(待办.length);
    同步态.已搬 = 0;
    var 计锁 = new java.util.concurrent.locks.ReentrantLock();
    var 游标 = 0, 完袋 = [], 停 = false;
    var 记大表 = [];
    for (i = 0; i < 待办.length; i++) 记大表.push(待办[i].大 || 0);
    function 做一件(j) {
        var it = 待办[j];
        if (同_封到 > Date.now()) { 计锁.lock(); try { 停 = true; } finally { try { 计锁.unlock(); } catch (e0) { } } return; }
        var 旧键 = 同_镜像前缀 + it.旧, 新键 = 同_镜像前缀 + it.新;
        var 记大2 = 记大表[j] || 0;
        try { var f2 = new java.io.File(String(设置.目录 || "").replace(/\/+$/, "") + "/" + it.新); if (f2.exists()) 记大2 = f2.length(); } catch (eL) { }
        var 好 = false;
        try {
            // 断点安全带：先确认新键在不在（上次可能复制完了没来得及删旧）
            var 已在 = false;
            try { var h = 同_请求("HEAD", 新键, null, null); 已在 = (h.码 >= 200 && h.码 < 300); } catch (eH) { }
            if (!已在) {
                var 源 = "/" + 凭据.桶 + "/" + 同_严格(旧键, true);
                var r = 同_请求("PUT", 新键, null, null, { "x-amz-copy-source": 源 });
                if (r.码 >= 200 && r.码 < 300) { 好 = true; }
                else {
                    try {
                        var 全路 = String(设置.目录 || "").replace(/\/+$/, "") + "/" + it.新;
                        var 退字节 = files.readBytes(全路);
                        if (!同_是FOX字节(退字节)) {
                            var 退密 = 加密字节(退字节);
                            if (同_是FOX字节(退密)) 退字节 = 退密; else throw new Error("加密失败，拒绝明文上云");
                        }
                        var r2 = 同_请求("PUT", 新键, null, 退字节);
                        好 = (r2.码 >= 200 && r2.码 < 300);
                        if (好) 记日志("云端不支持复制，已改走上传：" + it.旧 + " → " + it.新 +
                            "（复制码=" + r.码 + " 文=" + String(r.文 || "").substring(0, 200) + "）");
                    } catch (e3) { 记日志("搬家退回上传异常：" + it.新 + "：" + e3); }
                }
            } else 好 = true;
            if (好) {
                if (it.复制) {
                    同_账本记(it.新, 记大2);
                    计锁.lock(); try { 净增++; 复字节 += (it.大 || 0); } finally { try { 计锁.unlock(); } catch (eN) { } }
                } else {
                    同_账本搬(it.旧, it.新, it.大);
                    try {
                        var d = 同_请求("DELETE", 旧键, null, null);
                        if (d.码 >= 300 && d.码 !== 404) 记日志("搬家后删旧失败 " + d.码 + " " + it.旧);
                    } catch (e2) { 记日志("搬家后删旧异常：" + e2); }
                }
                计锁.lock();
                var 要写 = null;
                try {
                    成++; 同步态.已搬 = 成;
                    完袋.push({ 旧: it.旧, 新: it.新, 大: it.大, 复制: it.复制 ? 1 : 0 });
                    if (完袋.length >= 20) { 要写 = 完袋; 完袋 = []; }        // 每 20 条落一次作业簿
                } finally { try { 计锁.unlock(); } catch (eC) { } }
                if (要写) 同_作业追加(要写);
            } else { 计锁.lock(); try { 败++; } finally { try { 计锁.unlock(); } catch (eD) { } } 记日志("搬家失败（" + it.旧 + " → " + it.新 + "）"); }
        } catch (e) {
            计锁.lock(); try { 败++; } finally { try { 计锁.unlock(); } catch (eE) { } }
            记日志("搬家异常 " + it.新 + "：" + e);
            if (String(e).indexOf("冷却") >= 0 || String(e).indexOf("限流") >= 0) { 计锁.lock(); try { 停 = true; } finally { try { 计锁.unlock(); } catch (eF) { } } }
        }
    }
    function 取号() {
        计锁.lock();
        try {
            if (停) return -1;
            if (游标 >= 待办.length) return -1;
            var j = 游标++;
            return j;
        } finally { try { 计锁.unlock(); } catch (eG) { } }
    }
    var 工 = [];
    for (var w = 0; w < 同_并发数; w++) {
        工.push(threads.start(function () {
            while (true) {
                var j = 取号();
                if (j < 0) return;
                做一件(j);
            }
        }));
    }
    // 主线程边等边刷面板
    var 总 = 待办.length;
    while (true) {
        var 全完 = true;
        for (var k2 = 0; k2 < 工.length; k2++) { try { if (工[k2].isAlive()) { 全完 = false; break; } } catch (eK) { } }
        try { 同步态.阶段 = "云端指令 " + Math.min(游标, 总) + "/" + 总 + "（成" + 成 + " 败" + 败 + "）"; 刷同步面板(); } catch (eP) { }
        if (全完) break;
        try { sleep(500); } catch (eS) { break; }
    }
    try { 同_作业追加(完袋); 完袋 = []; } catch (eT) { }
    同_存账本();
    if (败 || 停) { 记日志("云同步：搬家未全部完成（成" + 成 + " 败" + 败 + "）→ 作业簿留着，下轮接着搬"); }
    else { 同_作业清(); 记日志("云同步：搬家全部完成 " + 成 + " 个，作业簿已清"); }
    同步态.阶段 = "空闲";
    return { 成: 成, 败: 败, 净增: 净增, 复字节: 复字节 };
}

function 同_对账云端() {
    var 本地 = 同_本地表();
    var 云端 = 同_列镜像();
    var 名汇 = 同_按名索引(本地);
    var 待下 = [], 搬 = [], 待删 = [], 已占 = {}, k, i;
    for (k in 云端) {
        if (本地.hasOwnProperty(k)) continue;
        var key = 同_末名(k) + "|" + 云端[k];
        var 新 = null;
        if (名汇.hasOwnProperty(key)) {
            var 候 = 名汇[key];
            for (i = 0; i < 候.length; i++) {
                if (已占[候[i]]) continue;
                if (新 !== null) { 新 = null; break; }   // 多个候选 → 不敢猜，退回"待下载"
                新 = 候[i];
            }
        }
        if (新) { 已占[新] = true; 搬.push({ 旧: k, 新: 新, 大: 云端[k] }); }
        else if (同_账本.hasOwnProperty(k)) 待删.push(k);
        else 待下.push(k);
    }
    同步态.待搬 = 搬.length;
    同步态.待删云端 = 待删.length;
    if (搬.length) 同_跑搬移(搬);
    var 新账 = {};
    for (k in 云端) if (本地.hasOwnProperty(k) && !同_占位.hasOwnProperty(k)) 新账[k] = 同_尺寸合(云端[k], 本地[k]) ? 本地[k] : 云端[k];
    for (k in 同_账本) if (本地.hasOwnProperty(k) && !新账.hasOwnProperty(k) && 同_尺寸合(同_账本[k], 本地[k]) && !同_占位.hasOwnProperty(k)) 新账[k] = 本地[k];
    同_账本 = 新账; 同_存账本();
    同_最近云表 = 云端;
    待下.sort();
    try {
        if (同步态.登记读到 && !同步态.我能写) 同_建占位(云端);
    } catch (eP) { 记日志("占位：对账后建壳失败 " + eP); }
    同步态.待下载 = 同_占位数();
    同步态.云端数 = (function () { var n = 0; for (var q in 云端) n++; return n; })();
    同步态.对账时 = Date.now();
    同步态.上次结果 = "待上" + 同步态.待上传 + " 待下" + 同步态.待下载 + " 待删" + 待删.length + " 搬" + 搬.length + " 相同" + 同步态.忽略;
    return 待下;
}

var 同_最近云表 = null;
function 同_占位数() { var n = 0; for (var q in 同_占位) n++; return n; }
function 同_占位路径(k) {
    var 根 = String(设置.目录 || "").replace(/\/+$/, "");
    return 根 ? (根 + "/" + k) : "";
}
function 同_建占位(云端) {
    if (!同_取凭据()) return 0;
    var 根 = String(设置.目录 || "").replace(/\/+$/, "");
    if (!根) return 0;
    if (云端 === null || typeof 云端 === "undefined") {
        if (同_占位基线 && 同_占位基线 === (parseInt(同_云端版本.版本, 10) || 0)) {
            var 补 = 0;
            for (var kb in 同_占位) {
                var pb = 同_占位路径(kb);
                try {
                    if (pb && !files.exists(pb)) {
                        files.createWithDirs(pb);
                        补++;
                    }
                } catch (eB) {}
            }
            if (补) 记日志("占位：云端 v" + 同_占位基线 + " 没变，只补壳 " + 补 + " 个（0 次网络）");
            同步态.待下载 = 同_占位数();
            return 补;
        }
        云端 = 同_列镜像();
    }
    var 本地 = 同_本地表();
    var 建 = 0, 拆 = 0, k;
    for (k in 云端) {
        if (本地.hasOwnProperty(k) && 同_尺寸合(云端[k], 本地[k])) {
            delete 同_占位[k];
            continue;
        }
        if (同_占位.hasOwnProperty(k)) {                        // 壳已在：被手滑删了就补一个
            var p0 = 同_占位路径(k);
            try { if (p0 && !files.exists(p0)) files.createWithDirs(p0); } catch (eC) {}
            continue;
        }
        var p = 同_占位路径(k);
        if (!p) continue;
        try {
            files.createWithDirs(p);                            // 0 字节空壳（连父夹一起建）
            同_占位[k] = 云端[k];
            建++;
        } catch (e) { 记日志("占位：建壳失败 " + k + "：" + e); }
    }
    for (k in 同_占位) {
        if (!云端.hasOwnProperty(k)) {
            var p1 = 同_占位路径(k);
            try {
                if (p1 && files.exists(p1) && new java.io.File(p1).length() === 0) files.remove(p1);
            } catch (eR) {}
            delete 同_占位[k];
            拆++;
        }
    }
    同_占位基线 = parseInt(同_云端版本.版本, 10) || 0;
    同_存账本();
    同步态.待下载 = 同_占位数();
    记日志("占位：本次新建 " + 建 + " 个、拆除 " + 拆 + " 个，现存 " + 同_占位数() + " 个待下载（基线 v" + 同_占位基线 + "）");
    刷同步面板();
    return 建;
}
function 同_下占位(k) {
    if (!同_取凭据()) return false;
    if (!同_占位.hasOwnProperty(k)) return true;   // 已经是真文件了
    var 根 = String(设置.目录 || "").replace(/\/+$/, "");
    if (!根) return false;
    try {
        var r = 同_请求("GET", 同_镜像前缀 + k, null, null);
        if (r.码 !== 200) { 记日志("占位下载失败 " + r.码 + " " + k); return false; }
        var 全 = 根 + "/" + k;
        var 父 = 全.substring(0, 全.lastIndexOf("/"));
        try { files.ensureDir(父 + "/x"); } catch (e) {}
        files.writeBytes(全, r.体);
        delete 同_占位[k];
        同_账本记(k, r.体.length);
        同_存账本();
        账本脏补();   // v4.41：占位下成真图 → 立即补账（3 秒合并，滚动连下不会反复扫盘）
        同步态.待下载 = 同_占位数();
        同步态.说明 = "已按需下载 " + 同_末名(k) + "（剩 " + 同_占位数() + " 个待下）";
        return true;
    } catch (e) {
        记日志("占位下载异常 " + k + "：" + e);
        return false;
    }
}
var 占位队列标 = {}, 占位队列 = [], 占位工忙 = false, 占位强制 = {};
function 排占位下载(k, 强制) {
    if (!k || 占位队列标[k]) return;
    if (强制) 占位强制[k] = true;
    占位队列标[k] = true;
    占位队列.push(k);
    起占位工();
}
function 占位在窗口(k) {
    try {
        for (var bi = 0; bi < 虚板表.length; bi++) {
            var 挂s = 虚板表[bi].挂;
            for (var r in 挂s) {
                var cells = 挂s[r].cells;
                for (var i = 0; i < cells.length; i++) {
                    var p = cells[i].p;
                    if (p && 是占位格(p) && 占位相对路径(p) === k) return true;
                }
            }
        }
    } catch (e) {}
    return false;
}
function 起占位工() {
    if (占位工忙) return;
    占位工忙 = true;
    threads.start(function () {
        while (true) {
            if (线程该死()) { 占位工忙 = false; return; }   // v3.30
            if (!占位队列.length) { 占位工忙 = false; return; }
            var k = 占位队列.shift();
            //   正在下的那张（已过这道检查）照常下完。
            if (!占位强制[k] && !占位在窗口(k)) {
                try { delete 占位队列标[k]; } catch (eS1) {}
                try { delete 占位强制[k]; } catch (eS2) {}
                continue;
            }
            var ok = false;
            var 全 = 同_占位路径(k);
            try { ok = 同_下占位(k); } catch (e) { ok = false; }
            try { delete 占位强制[k]; } catch (eF0) {}   // 点名豁免一次性，用完即焚
            if (ok) {
                try { 释放相册位图(全); } catch (e2) {}
            }
            ui.run(function () { try { 占位刷格(全, ok); } catch (e3) {} });
            try { sleep(80); } catch (e4) {}
        }
    });
}
function 占位刷格(全, 成了) {
    try { 虚拟刷(); } catch (e0) {}
    for (var i = 0; i < 相册格.length; i++) {
        var g = 相册格[i];
        if (g.path !== 全) continue;
        if (!成了) continue;
        try { 设图(g.img, null); } catch (e1) {}
        try { if (g.待) g.待.setVisibility(8); } catch (e1b) {}
        if (!g.需) { g.需 = true; g.代需 = 相册代; 入相册队(g); }
    }
    try { 刷同步面板(); } catch (e2) {}
}

function 同_接管(确认删本地) {
    if (同步态.忙) { toast("已经有一轮在跑"); return { ok: false, 说: "已经有一轮在跑" }; }
    同_重读凭据();
    if (!同_取凭据()) { toast("没找到 R2 凭据（/脚本/r2_config.ini）"); return { ok: false, 说: "没凭据" }; }
    try { 同_读登记(); } catch (eR) {}
    if (!同步态.登记读到) { toast("读不到云端实例登记"); return { ok: false, 说: "读不到登记" }; }
    if (!同步态.默认实例) {
        try {
            同_写登记(本机实例);
            同步态.我能写 = true;
            toast("云端原本没有上传机，本机直接登记为默认");
            return { ok: true, 说: "本机直接登记为默认上传机" };
        } catch (e0) { toast("登记失败：" + e0); return { ok: false, 说: String(e0) }; }
    }
    if (同步态.默认实例 === 本机实例) { toast("本机本来就是上传机"); return { ok: true, 说: "本机已是上传机" }; }
    同步态.忙 = true; 同步态.接管中 = true;
    var 结果 = { ok: false, 说: "" };
    try {
        var 本地 = 同_本地表();
        同步态.阶段 = "接管：拉云端清单";
        同步态.说明 = "正在以云端为准对齐本地…";
        刷同步面板();
        var 云表 = 同_列镜像();
        var 待下 = [], k;
        for (k in 云表) if (!本地.hasOwnProperty(k) || 同_占位.hasOwnProperty(k)) 待下.push(k);
        待下.sort();
        var 下成 = 0, 下败 = 0;
        if (待下.length) {
            同步态.阶段 = "接管：下载 " + 待下.length + " 个";
            同步态.说明 = "云端独有 " + 待下.length + " 个 → 下载覆盖本地";
            刷同步面板();
            记日志("接管：云端独有 " + 待下.length + " 个 → 下载覆盖本地");
            var 下结 = 同_跑下载(待下);
            下成 = 下结.成; 下败 = 下结.败;
        }
        var 云顶层 = {}, 本地独有 = [], 删单 = [], 删成 = 0, 保留独 = 0, k2;
        for (k2 in 云表) 云顶层[k2.split("/")[0]] = true;
        for (k2 in 本地) {
            if (云表.hasOwnProperty(k2) || 同_占位.hasOwnProperty(k2)) continue;
            本地独有.push(k2);
            if (云顶层[k2.split("/")[0]]) 删单.push(k2); else 保留独++;
        }
        删单.sort();
        if (删单.length) {
            if (!确认删本地) {
                同步态.忙 = false; 同步态.接管中 = false; 同步态.阶段 = "空闲";
                同步态.说明 = "接管预检：云端独有 " + 待下.length + " 个将下载，本地独有 " +
                    删单.length + " 个将被删除（另有 " + 保留独 + " 个云端没有的本地夹/文件保留不动）—— 需二次确认";
                刷同步面板();
                toast("接管预检：将下载 " + 待下.length + " 个、删除本地 " + 删单.length + " 个、保留本地独有 " + 保留独 + " 个。再点一次确认。");
                return { ok: false, 说: 同步态.说明 };
            }
            同步态.阶段 = "接管：删本地多余 " + 删单.length + " 个";
            同步态.说明 = "以云端为准，删除本地（云端管辖内）多余文件…";
            刷同步面板();
            记日志("接管：本地独有（云端管辖内）" + 删单.length + " 个 → 以云端为准删除本地；另有 " + 保留独 + " 个本地独有夹/文件保留，稍后随上传轮补传云端");
            var 根 = String(设置.目录 || "").replace(/\/+$/, "");
            for (var j2 = 0; j2 < 删单.length; j2++) {
                try {
                    var 全 = 根 + "/" + 删单[j2];
                    if (files.exists(全)) { files.remove(全); 删成++; }
                } catch (eD) { 记日志("接管：删本地失败 " + 删单[j2] + "：" + eD); }
            }
            if (删成) 账本脏补();   // v4.41：接管删了本地文件 → 立即补账
        }
        var 云独壳 = [];
        for (k in 同_占位) if (!云表.hasOwnProperty(k)) 云独壳.push(k);   // 云端都没了的壳 → 登记一并拆掉
        同_账本 = (function () { var c = {}; for (var q in 云表) { if (同_占位.hasOwnProperty(q)) continue;
            c[q] = (本地.hasOwnProperty(q) && 同_尺寸合(云表[q], 本地[q])) ? 本地[q] : 云表[q]; } return c; })();
        同_存账本();
        for (var kx = 0; kx < 云独壳.length; kx++) {
            var px = 同_占位路径(云独壳[kx]);
            try { if (px && files.exists(px) && new java.io.File(px).length() === 0) files.remove(px); } catch (eX) {}
            delete 同_占位[云独壳[kx]];
        }
        同_占位基线 = 0;
        同步态.待下载 = 同_占位数();
        同_上次全量 = Date.now();
        同_采信云端版本();
        同步态.基线 = "一致";
        同步态.基线说明 = "v" + 同步态.版本 + "（接管对齐后）";
        同步态.本地数 = (function () { var n = 0; for (var q2 in 云表) n++; return n; })();
        // ④ 一致了 → 写登记，上传权正式到手
        同步态.阶段 = "接管：写登记";
        刷同步面板();
        同_写登记(本机实例);
        同步态.我能写 = true;
        同步态.接管中 = false;
        同步态.说明 = "接管完成：下载" + 下成 + " 删本地" + 删成 + "，已与云端 v" + 同步态.版本 + " 彻底一致，上传权到手";
        记日志("接管：完成（下载 " + 下成 + "/败" + 下败 + "，删本地 " + 删成 + "）→ 本机 " + 本机实例 + " 正式获得上传权");
        toast("接管完成，上传权已到手");
        结果 = { ok: true, 说: 同步态.说明 };
    } catch (e) {
        同步态.接管中 = false;
        同步态.说明 = "接管失败：" + String(e).substring(0, 60);
        记日志("接管失败：" + e);
        toast("接管失败：" + String(e).substring(0, 60));
        结果 = { ok: false, 说: 同步态.说明 };
    } finally {
        try { if (同_账本脏) 同_存账本(); } catch (eS) {}
        同步态.忙 = false;
        刷同步面板();
    }
    return 结果;
}

//   改名/搬夹仍走服务端复制+删旧不重传。
function 同_强制镜像() {
    if (同步态.忙) { toast("已经有一轮在跑"); return { ok: false, 说: "忙" }; }
    同_重读凭据();
    if (!同_取凭据()) { toast("没找到 R2 凭据"); return { ok: false, 说: "没凭据" }; }
    try { 同_读登记(); } catch (eR) {}
    if (!同步态.我能写) {
        var 因 = "上传权不在本机（" + (同步态.默认实例 || "云端未登记") + "），强制镜像被拒绝";
        toast(因); 记日志("强制镜像：" + 因);
        return { ok: false, 说: 因 };
    }
    var n占 = 同_占位数();
    if (n占) {
        var 因占 = "本地还有 " + n占 + " 个「待下载」占位壳（没跟云端取得首次一致），强制镜像被拒绝；先把壳填满（接管）或下完再说";
        toast(因占); 记日志("强制镜像：" + 因占);
        return { ok: false, 说: 因占 };
    }
    同步态.忙 = true;
    var 结果 = { ok: false, 说: "" };
    try {
        var 本地 = 同_本地表();
        同步态.阶段 = "镜像：拉云端清单";
        同步态.说明 = "两项核查中：该删的、该补的…";
        刷同步面板();
        var 云表 = 同_列镜像();
        var 本独 = {}, k;
        for (k in 本地) if (!同_尺寸合(云表[k], 本地[k]) && !同_占位.hasOwnProperty(k)) 本独[k] = 本地[k];
        // 核查②：云端有、本地没有 → 该删除
        var 云独 = {};
        for (k in 云表) if (!本地.hasOwnProperty(k)) 云独[k] = 云表[k];
        var 已占 = {}, 搬 = [], 直拷 = [];
        try {
            var 映 = {}, 反映 = {}, 复映 = {}, gi, 意 = 同_意图 || [];
            for (gi = 0; gi < 意.length; gi++) {
                var g = 意[gi];
                if (!g || !g.旧 || !g.新) continue;
                if (g.夹) {
                    var 旧前 = g.旧 + "/", 新前 = g.新 + "/", L2;
                    for (L2 in 云表) {
                        if (映.hasOwnProperty(L2)) continue;
                        if (L2.indexOf(旧前) !== 0) continue;
                        映[L2] = 新前 + L2.substring(旧前.length);
                        反映[映[L2]] = L2;
                        if (g.复制) 复映[L2] = 1;
                    }
                    for (var s2 in 映) {
                        var t2 = 映[s2];
                        if (t2.indexOf(旧前) === 0) { 映[s2] = 新前 + t2.substring(旧前.length); 反映[映[s2]] = s2; }
                    }
                } else {
                    var 源键 = null;
                    if (云表.hasOwnProperty(g.旧)) 源键 = g.旧;
                    else if (反映.hasOwnProperty(g.旧)) 源键 = 反映[g.旧];   // 接力：旧路是前面某张单的落点
                    if (源键 === null) continue;
                    映[源键] = g.新; 反映[g.新] = 源键;
                    if (g.复制) 复映[源键] = 1;
                }
            }
            var 消搬 = 0, 消拷 = 0;
            for (var s3 in 映) {
                var t3 = 映[s3], 大3 = 云表[s3];
                if (!本独.hasOwnProperty(t3) || !同_尺寸合(大3, 本独[t3])) continue;
                if (复映[s3] || 本地.hasOwnProperty(s3)) {
                    直拷.push({ 源: s3, 目: t3, 大: 大3 }); 消拷++;   // 源还在＝复制一份：只复制不删旧
                } else {
                    搬.push({ 旧: s3, 新: t3, 大: 大3 }); 消搬++;      // 本地没旧路＝搬走：复制+删旧
                }
            }
            if (消搬 || 消拷) { 同_意图 = []; 同_意图存(); }
            if (消搬 || 消拷) 记日志("强制镜像：意图账照单 搬 " + 消搬 + " · 复制 " + 消拷 + "（不重传）");
        } catch (eI) { 记日志("强制镜像：意图账消费异常：" + eI); }
        var 拷结 = { 成: 0, 败: 0 };
        if (直拷.length) {
            同步态.阶段 = "镜像：云端复制队列"; 刷同步面板();
            var 凭 = 同_取凭据();
            for (var i4 = 0; i4 < 直拷.length; i4++) {
                try {
                    if (!凭) throw new Error("没凭据");
                    var 源r = "/" + 凭.桶 + "/" + 同_严格(同_镜像前缀 + 直拷[i4].源, true);
                    var rr = 同_请求("PUT", 同_镜像前缀 + 直拷[i4].目, null, null, { "x-amz-copy-source": 源r });
                    if (rr.码 >= 200 && rr.码 < 300) { 拷结.成++; delete 本独[直拷[i4].目]; }
                    else { 拷结.败++; 记日志("镜像复制失败 " + rr.码 + " " + 直拷[i4].目); }
                } catch (eC) { 拷结.败++; 记日志("镜像复制异常：" + eC); }
                try { sleep(120); } catch (e) {}
            }
        }
        var 云独名汇 = 同_按名索引(云独);
        for (k in 本独) {
            var 候 = 云独名汇[同_末名(k) + "|" + 本独[k]] || [];
            var 可 = [];
            for (var i2 = 0; i2 < 候.length; i2++) if (!已占[候[i2]]) 可.push(候[i2]);
            if (可.length === 1) { 已占[可[0]] = true; 搬.push({ 旧: 可[0], 新: k, 大: 本独[k] }); }
        }
        var 搬新 = {}, 搬源 = {}, i3;
        for (i3 = 0; i3 < 搬.length; i3++) { 搬新[搬[i3].新] = true; 搬源[搬[i3].旧] = true; }
        var 待上 = [];
        for (k in 本独) if (!搬新.hasOwnProperty(k)) 待上.push(k);
        待上.sort();
        var 待删 = [];
        for (k in 云独) if (!搬源.hasOwnProperty(k)) 待删.push(k);
        待删.sort();
        同步态.待上传 = 待上.length; 同步态.待删云端 = 待删.length; 同步态.待搬 = 搬.length;
        记日志("强制镜像：核查结果 增补 " + 待上.length + " · 删云端 " + 待删.length + " · 搬家 " + 搬.length);
        var 搬结 = { 成: 0, 败: 0 }, 上结 = { 成: 0, 败: 0 }, 删结 = { 成: 0, 败: 0, 字节: 0 };
        if (搬.length) { 同步态.阶段 = "镜像：搬家队列"; 刷同步面板(); 搬结 = 同_跑搬移(搬); }
        if (待上.length) { 同步态.阶段 = "镜像：增补队列"; 刷同步面板(); 上结 = 同_跑上传(待上, 本地, true); }
        if (待删.length) { 同步态.阶段 = "镜像：删除队列"; 刷同步面板(); 删结 = 同_跑删除(待删); }
        if ((上结.成 || 删结.成 || 搬结.成 || 拷结.成) && !(上结.败 || 搬结.败 || 删结.败 || 拷结.败)) {
            try {
                var 旧v = parseInt(同步态.云端版本 || 0, 10) || 0;
                var n = 0, b = 0, q3;
                for (q3 in 本地) { n++; b += (parseInt(本地[q3], 10) || 0); }
                同_写版本(旧v + 1, n, b);
                同步态.基线 = "一致";
                同步态.基线说明 = "v" + 同步态.版本 + "（镜像后）";
            } catch (eV) { 记日志("强制镜像：写版本失败（下轮全量对齐）—— " + eV); }
        } else if (上结.败 || 搬结.败 || 删结.败 || 拷结.败) {
            同步态.基线 = "待重试";
            同步态.基线说明 = "镜像有失败，版本不升，下轮全量对齐";
        }
        // 镜像后云端＝本地，账本直接对齐本地
        同_账本 = (function () { var c = {}; for (var q4 in 本地) c[q4] = 本地[q4]; return c; })();
        同_存账本();
        var 说 = "镜像完成：增补" + 上结.成 + " 删" + 删结.成 + " 搬" + 搬结.成 + " 拷" + 拷结.成 + " 败" + (上结.败 + 搬结.败 + 删结.败 + 拷结.败);
        同步态.说明 = 说;
        记日志("强制镜像：" + 说);
        toast(说);
        结果 = { ok: !(上结.败 || 搬结.败 || 删结.败), 说: 说 };
    } catch (e) {
        同步态.说明 = "镜像失败：" + String(e).substring(0, 60);
        记日志("强制镜像失败：" + e);
        toast("镜像失败：" + String(e).substring(0, 60));
        结果 = { ok: false, 说: 同步态.说明 };
    } finally {
        try { if (同_账本脏) 同_存账本(); } catch (eS) {}
        同步态.忙 = false;
        刷同步面板();
    }
    return 结果;
}

function 同_镜像预检云端() {
    var 本地 = 同_本地表(), 云表 = 同_列镜像(), k;
    var 传 = 0, 删 = 0;
    for (k in 本地) if (!同_尺寸合(云表[k], 本地[k]) && !同_占位.hasOwnProperty(k)) 传++;
    for (k in 云表) if (!本地.hasOwnProperty(k)) 删++;
    return { ok: true, 传: 传, 删: 删 };
}
function 同_镜像预检本地() {
    var 本地 = 同_本地表(), 云表 = 同_列镜像(), k;
    var 下 = 0, 删 = 0;
    for (k in 云表) if (!本地.hasOwnProperty(k) || 同_占位.hasOwnProperty(k)) 下++;
    for (k in 本地) if (!云表.hasOwnProperty(k) && !同_占位.hasOwnProperty(k)) 删++;
    return { ok: true, 下: 下, 删: 删 };
}

function 同_镜像本地() {
    if (同步态.忙) { toast("正在跑，等这轮完"); return { ok: false, 说: "忙" }; }
    同步态.忙 = true;
    var 结果2;
    try {
        var 本地 = 同_本地表();
        同步态.阶段 = "镜像到本地：拉云端清单"; 刷同步面板();
        var 云表 = 同_列镜像(), k;
        var 待下 = [];
        for (k in 云表) if (!本地.hasOwnProperty(k) || 同_占位.hasOwnProperty(k)) 待下.push(k);
        待下.sort();
        var 下成 = 0, 下败 = 0, 结;
        if (待下.length) {
            同步态.阶段 = "镜像到本地：下载 " + 待下.length + " 个"; 刷同步面板();
            结 = 同_跑下载(待下);
            下成 = 结.成; 下败 = 结.败;
        }
        var 本地多 = [], 删成 = 0, i2;
        for (k in 本地) if (!云表.hasOwnProperty(k) && !同_占位.hasOwnProperty(k)) 本地多.push(k);
        if (本地多.length) {
            同步态.阶段 = "镜像到本地：删本地多余 " + 本地多.length + " 个"; 刷同步面板();
            var 根 = String(设置.目录 || "").replace(/\/+$/, "");
            for (i2 = 0; i2 < 本地多.length; i2++) {
                try {
                    var 全 = 根 + "/" + 本地多[i2];
                    if (files.exists(全)) { files.remove(全); 删成++; }
                } catch (eD) { 记日志("镜像到本地：删本地失败 " + 本地多[i2] + "：" + eD); }
                delete 同_占位[本地多[i2]];   // 云端都没了的壳，登记一并拆掉
            }
        }
        同_账本 = (function () { var c = {}, q; for (q in 云表) { if (同_占位.hasOwnProperty(q)) continue;
            c[q] = (本地.hasOwnProperty(q) && 同_尺寸合(云表[q], 本地[q])) ? 本地[q] : 云表[q]; } return c; })();
        同_存账本();
        try { 同_采信云端版本(); } catch (eV) {}
        同步态.基线 = "一致";
        同步态.基线说明 = "v" + 同步态.版本 + "（镜像到本地后）";
        var 说 = "镜像到本地完成：下载" + 下成 + "/败" + 下败 + "，删本地" + 删成;
        同步态.说明 = 说;
        记日志("云同步：" + 说);
        toast(说);
        结果2 = { ok: 下败 === 0, 说: 说 };
    } catch (e) {
        同步态.说明 = "镜像到本地失败：" + String(e).substring(0, 60);
        记日志("镜像到本地失败：" + e);
        toast(同步态.说明);
        结果2 = { ok: false, 说: 同步态.说明 };
    } finally {
        同步态.忙 = false;
        同步态.阶段 = "空闲";
        刷同步面板();
    }
    return 结果2;
}

var 同_心跳文件 = 痕迹目录 + "/上传心跳.json";
function 同_写心跳(阶段, 序, 总, 成, 败, 当前) {
    try {
        files.write(同_心跳文件, JSON.stringify({
            阶段: 阶段, 序: 序, 总: 总, 成: 成, 败: 败,
            当前: String(当前 || "").substring(0, 120), 时间: Date.now(), 实例: 本机实例
        }));
    } catch (e) {}
}
function 同_读心跳() {
    try {
        var t = String(files.read(同_心跳文件) || "").replace(/^\uFEFF/, "");
        if (!t) return null;
        return JSON.parse(t);
    } catch (e) { return null; }
}

var 同_上次刷 = 0;
function 同_跑上传(清单, 本地表, 手动) {
    var 根 = String(设置.目录 || "").replace(/\/+$/, "");
    var 成 = 0, 败 = 0, i;
    同_本轮新增字节 = 0;
    同步态.已传 = 0;
    同步态.总 = 清单.length;
    同步态.阶段 = "上传 0/" + 清单.length;
    同步态.说明 = "开始上传…";
    同_写心跳("上传中", 0, 清单.length, 0, 0, "");
    刷同步面板();
    // v3.57：上传改 8 路并发（实测：单线程 1.5 秒/张 → 8 路 0.28 秒/张，5.5 倍）
    var 计锁 = new java.util.concurrent.locks.ReentrantLock();
    var 游 = 0, 停 = false, 完成 = 0;
    var 取 = function () {
        计锁.lock();
        try {
            if (停) return -1;
            if (同_封到 > Date.now()) { 停 = true; return -1; }
            return (游 < 清单.length) ? (游++) : -1;
        } finally { try { 计锁.unlock(); } catch (eG) { } }
    };
    var 工 = [];
    for (var w = 0; w < 同_并发数; w++) {
        工.push(threads.start(function () {
            while (true) {
                var i = 取();
                if (i < 0) return;
                var 键 = 清单[i];
                if (同_占位.hasOwnProperty(键)) {
                    计锁.lock(); try { 败++; 完成++; } finally { try { 计锁.unlock(); } catch (eA) { } }
                    记日志("跳过占位壳（还没下载，绝不传 0 字节上云）：" + 键);
                    continue;
                }
                try {
                    var 全 = 根 + "/" + 键;
                    var 大 = 本地表[键] || 0;
                    if (大 > 50 * 1024 * 1024) {
                        计锁.lock(); try { 败++; 完成++; } finally { try { 计锁.unlock(); } catch (eB) { } }
                        记日志("跳过超大文件（>50MB）：" + 键);
                        continue;
                    }
                    var 字节 = files.readBytes(全);
                    if (!同_是FOX字节(字节)) {
                        var 密字节 = 加密字节(字节);
                        if (同_是FOX字节(密字节)) 字节 = 密字节;
                        else {
                            计锁.lock(); try { 败++; 完成++; } finally { try { 计锁.unlock(); } catch (eC) { } }
                            记日志("拒绝上云（加密失败，宁可不传也不传明文）：" + 键);
                            continue;
                        }
                    }
                    var r = 同_请求("PUT", 同_镜像前缀 + 键, null, 字节);
                    if (r.码 >= 200 && r.码 < 300) {
                        同_账本记(键, 大);
                        计锁.lock();
                        try { 成++; 完成++; 同步态.已传 = 成; 同_本轮新增字节 += 字节.length; }
                        finally { try { 计锁.unlock(); } catch (eD) { } }
                    } else {
                        计锁.lock(); try { 败++; 完成++; } finally { try { 计锁.unlock(); } catch (eE) { } }
                        记日志("上传失败 " + r.码 + " " + 键 + " " + String(r.文).substring(0, 80));
                    }
                } catch (e) {
                    计锁.lock(); try { 败++; 完成++; } finally { try { 计锁.unlock(); } catch (eF) { } }
                    记日志("上传异常 " + 键 + "：" + e);
                    var es = String(e);
                    if (es.indexOf("冷却") >= 0 || es.indexOf("限流") >= 0) {
                        计锁.lock(); try { 停 = true; } finally { try { 计锁.unlock(); } catch (eH) { } }
                    }
                }
            }
        }));
    }
    // 主线程边等边刷面板/心跳
    while (true) {
        var 全完 = true;
        for (var k1 = 0; k1 < 工.length; k1++) { try { if (工[k1].isAlive()) { 全完 = false; break; } } catch (eK) { } }
        try {
            同步态.阶段 = "上传 " + Math.min(完成, 清单.length) + "/" + 清单.length + "（成" + 成 + " 败" + 败 + "）";
            同_写心跳("上传中", Math.min(完成, 清单.length), 清单.length, 成, 败, "");
            刷同步面板();
        } catch (eP) { }
        if (全完) break;
        try { sleep(500); } catch (eS) { break; }
    }
    同_存账本();
    同步态.阶段 = "空闲";
    同_写心跳("结束", 清单.length, 清单.length, 成, 败, "本轮结束");
    return { 成: 成, 败: 败 };
}

function 同_跑删除(清单) {
    if (!清单 || !清单.length) return { 成: 0, 败: 0, 字节: 0 };
    var 成 = 0, 败 = 0, 删字节 = 0, i;
    同步态.总 = 清单.length;
    同步态.已删 = 0;
    刷同步面板();
    // v3.55：按 1000 个一批走 DeleteObjects；某批失败才退回逐个删（并发 8 路）
    var 批大 = 1000;
    for (var s = 0; s < 清单.length; s += 批大) {
        var 段 = 清单.slice(s, s + 批大);
        var 全键 = [];
        for (i = 0; i < 段.length; i++) 全键.push(同_镜像前缀 + 段[i]);
        同步态.阶段 = "删云端 " + Math.min(s + 段.length, 清单.length) + "/" + 清单.length;
        刷同步面板();
        var 成集 = {}, 用批 = false;
        try {
            var 结 = 同_批量删(全键);
            for (i = 0; i < 结.好.length; i++) 成集[结.好[i]] = true;
            用批 = true;
        } catch (eB) {
            记日志("云同步：批量删这一批失败（改逐个删）：" + eB);
        }
        if (用批) {
            for (i = 0; i < 段.length; i++) {
                if (成集[全键[i]]) {
                    成++; 同步态.已删 = 成;
                    删字节 += Math.max(0, 同_账本.hasOwnProperty(段[i]) ? (parseInt(同_账本[段[i]], 10) || 0) : 0);
                    同_账本锁.lock();
                    try { delete 同_账本[段[i]]; 同_账本脏 = true; } finally { try { 同_账本锁.unlock(); } catch (eU) { } }
                } else {
                    败++; 记日志("删除同步失败（批内报错）" + 段[i]);
                }
            }
        } else {
            // 退回逐个删（8 路并发）
            var 计锁 = new java.util.concurrent.locks.ReentrantLock();
            var 游 = 0;
            var 取 = function () {
                计锁.lock();
                try { if (同_封到 > Date.now()) return -1; return (游 < 段.length) ? (游++) : -1; }
                finally { try { 计锁.unlock(); } catch (eG) { } }
            };
            var 工 = [];
            for (var w = 0; w < 同_并发数; w++) {
                工.push(threads.start(function () {
                    while (true) {
                        var j = 取();
                        if (j < 0) return;
                        var 相对 = 段[j], 键 = 全键[j], 好 = false;
                        try {
                            var r = 同_请求("DELETE", 键, null, null);
                            好 = (r.码 >= 200 && r.码 < 300) || r.码 === 404;
                        } catch (e1) { 好 = false; }
                        计锁.lock();
                        try {
                            if (好) {
                                成++; 同步态.已删 = 成;
                                删字节 += Math.max(0, 同_账本.hasOwnProperty(相对) ? (parseInt(同_账本[相对], 10) || 0) : 0);
                            } else 败++;
                        } finally { try { 计锁.unlock(); } catch (e2) { } }
                        if (好) {
                            同_账本锁.lock();
                            try { delete 同_账本[相对]; 同_账本脏 = true; } finally { try { 同_账本锁.unlock(); } catch (e3) { } }
                        }
                    }
                }));
            }
            var 全完 = false;
            while (!全完) {
                全完 = true;
                for (var k3 = 0; k3 < 工.length; k3++) { try { if (工[k3].isAlive()) { 全完 = false; break; } } catch (e4) { } }
                try { sleep(400); } catch (e5) { break; }
            }
        }
    }
    同_存账本();
    同步态.阶段 = "空闲";
    return { 成: 成, 败: 败, 字节: 删字节 };
}

function 同_跑下载(清单) {
    var 根 = String(设置.目录 || "").replace(/\/+$/, "");
    var 成 = 0, 败 = 0;
    同步态.已下 = 0; 同步态.总 = 清单.length;
    同步态.阶段 = "下载 0/" + 清单.length;
    刷同步面板();
    // v3.67：下载也改 8 路并发（与上传同款）——原来是一张一张串行 + sleep(50)，追不上上传
    var 计锁 = new java.util.concurrent.locks.ReentrantLock();
    var 游 = 0, 停 = false, 完成 = 0;
    var 取 = function () {
        计锁.lock();
        try {
            if (停) return -1;
            if (同_封到 > Date.now()) { 停 = true; return -1; }
            return (游 < 清单.length) ? (游++) : -1;
        } finally { try { 计锁.unlock(); } catch (eG) { } }
    };
    var 加败 = function () { 计锁.lock(); try { 败++; 完成++; } finally { try { 计锁.unlock(); } catch (eX) { } } };
    var 工 = [];
    for (var w = 0; w < 同_并发数; w++) {
        工.push(threads.start(function () {
            while (true) {
                var i = 取();
                if (i < 0) return;
                var 键 = 清单[i];
                try {
                    var r = 同_请求("GET", 同_镜像前缀 + 键, null, null);
                    if (r.码 === 200) {
                        var 全 = 根 + "/" + 键;
                        var 父 = 全.substring(0, 全.lastIndexOf("/"));
                        try { files.ensureDir(父 + "/x"); } catch (eD) {}
                        files.writeBytes(全, r.体);
                        同_账本记(键, r.体 ? r.体.length : 0);
                        计锁.lock();
                        try {
                            成++; 完成++; 同步态.已下 = 成;
                            if (同_占位.hasOwnProperty(键)) { delete 同_占位[键]; 同步态.待下载 = 同_占位数(); }
                        } finally { try { 计锁.unlock(); } catch (eE) { } }
                    } else { 加败(); 记日志("下载失败 " + r.码 + " " + 键); }
                } catch (e) {
                    加败();
                    记日志("下载异常 " + 键 + "：" + e);
                    var es = String(e);
                    if (es.indexOf("冷却") >= 0 || es.indexOf("限流") >= 0) {
                        计锁.lock(); try { 停 = true; } finally { try { 计锁.unlock(); } catch (eH) { } }
                    }
                }
            }
        }));
    }
    // 主线程边等边刷面板
    while (true) {
        var 全完 = true;
        for (var k1 = 0; k1 < 工.length; k1++) { try { if (工[k1].isAlive()) { 全完 = false; break; } } catch (eK) { } }
        try { 同步态.阶段 = "下载 " + Math.min(完成, 清单.length) + "/" + 清单.length + "（成" + 成 + " 败" + 败 + "）"; 刷同步面板(); } catch (eP) { }
        if (全完) break;
        try { sleep(500); } catch (eS) { break; }
    }
    同_存账本();
    try { if (成) 账本脏补(); } catch (eLB2) {}   // v4.41：批量下载落了新图 → 立即补账
    同步态.阶段 = "空闲";
    return { 成: 成, 败: 败 };
}

// ---- 一轮同步（自动/手动共用）----
function 同_资料上传(名, 数据) {
    try {
        var b = 同_取字节(JSON.stringify(数据));
        var r = 同_请求("PUT", 同_资料前缀 + 名 + "_" + 本机实例 + ".json", null, b);
        return r.码 >= 200 && r.码 < 300;
    } catch (e) { 记日志("资料同步：上传 " + 名 + " 失败 " + e); return false; }
}
function 同_资料读份(键) {
    try {
        var g = 同_请求("GET", 键, null, null);
        if (g.码 !== 200) return null;
        var j = JSON.parse(String(g.文).replace(/^\uFEFF/, ""));
        return (j && j.length) ? j : null;
    } catch (e) { 记日志("资料同步：读 " + 键 + " 失败 " + e); return null; }
}
function 同_资料一轮() {
    var t0 = Date.now(), i, k, m, j, e2, x;
    var 份 = { "浏览记录": [], "网址收藏": [], "图片收藏": [] };
    try {
        var 查 = [["list-type", "2"], ["prefix", 同_资料前缀], ["max-keys", "1000"]];
        var r = 同_请求("GET", "", 查, null);
        if (r.码 !== 200) { 记日志("资料同步：列清单 HTTP " + r.码); return; }
        var 块 = String(r.文).match(/<Contents>[\s\S]*?<\/Contents>/g) || [];
        for (i = 0; i < 块.length; i++) {
            k = 同_还原XML(同_标签值(块[i], "Key"));
            if (k.indexOf(同_资料前缀) !== 0) continue;
            m = k.substring(同_资料前缀.length).match(/^(浏览记录|网址收藏|图片收藏)_([^.]+)\.json$/);
            if (m && m[2] !== 本机实例) 份[m[1]].push(k);
        }
    } catch (e) { 记日志("资料同步：列清单失败 " + e); return; }
    // ② 本地现况快照 + 见过集合
    var 本历 = 设置.历史URL || [], 见历 = {};
    for (i = 0; i < 本历.length; i++) { if (本历[i] && 本历[i].u) 见历[本历[i].u] = 1; }
    var 本藏 = 设置.收藏 || [], 见藏 = {};
    for (i = 0; i < 本藏.length; i++) { if (本藏[i] && 本藏[i].u) 见藏[本藏[i].u] = 1; }
    var 本图 = 设置.本地收藏 || [], 见图 = {};
    for (i = 0; i < 本图.length; i++) 见图[本图[i]] = 1;
    function 并网列表(们, 本列, 见) {
        var 加 = 0;
        for (var a = 0; a < 们.length; a++) {
            j = 同_资料读份(们[a]);
            if (!j) continue;
            for (var b2 = 0; b2 < j.length; b2++) {
                e2 = j[b2];
                if (!e2 || !e2.u || 见[e2.u]) continue;
                见[e2.u] = 1; 本列.push({ u: String(e2.u), t: String(e2.t || "") }); 加++;
            }
        }
        return 加;
    }
    var 加历 = 并网列表(份["浏览记录"], 本历, 见历);
    var 加藏 = 并网列表(份["网址收藏"], 本藏, 见藏);
    var 加图 = 0;
    var 图们 = 份["图片收藏"] || [];
    for (i = 0; i < 图们.length; i++) {
        j = 同_资料读份(图们[i]);
        if (!j) continue;
        for (var c = 0; c < j.length; c++) {
            x = j[c];
            if (typeof x !== "string" || !x || 见图[x]) continue;
            见图[x] = 1; 本图.push(x); 加图++;
        }
    }
    if (本历.length > 30) 本历 = 本历.slice(0, 30);
    if (加历) 设置.历史URL = 本历;
    if (加藏) 设置.收藏 = 本藏;
    if (加图) 设置.本地收藏 = 本图;
    if (加历 || 加藏 || 加图) { 存设置(); if (加图) 清收藏索引(); }
    var 传 = 0;
    if (同_资料上传("浏览记录", 本历)) 传++;
    if (同_资料上传("网址收藏", 本藏)) 传++;
    if (同_资料上传("图片收藏", 本图)) 传++;
    记日志("资料同步：浏览记录+" + 加历 + " 网址收藏+" + 加藏 + " 图片收藏+" + 加图 +
           "（传 " + 传 + " 份，" + (Date.now() - t0) + "ms）");
}

function 同_跑一轮(选项) {
    if (同步态.忙) { 同步态.说明 = "已经有一轮在跑"; 刷同步面板(); return; }
    if (!同_取凭据()) {
        同步态.说明 = "没找到 R2 凭据：请把 r2_config.ini 放到 /脚本/";
        记日志("云同步：缺凭据，跳过"); 刷同步面板(); return;
    }
    if (同_封到 > Date.now()) {
        同步态.说明 = "限流冷却中，还要 " + Math.ceil((同_封到 - Date.now()) / 1000) + " 秒";
        刷同步面板(); return;
    }
    同步态.忙 = true;
    try {
        try { 同_资料一轮(); } catch (eZ) { 记日志("资料同步：整体失败 " + eZ); }
        // ---- ① 先出数（纯本地）----
        同步态.阶段 = "数本地";
        同步态.说明 = "正在数本地文件…";
        刷同步面板();
        var t0 = Date.now();
        var 差异 = 同_算差异(选项 !== "只算差异");
        var n本地 = 0, k;
        for (k in 差异.本地) n本地++;
        var n账 = 0;
        for (k in 同_账本) n账++;
        同步态.本地数 = n本地;
        同步态.账本数 = n账;
        同步态.扫描毫秒 = Date.now() - t0;
        同步态.阶段 = "已出数";
        同步态.说明 = "本地 " + n本地 + " 个 · 已传(账本) " + n账 + " 个 · 待传 " + 差异.待上.length + " 个（正在读云端真数…）";
        刷同步面板();
        记日志("云同步：本地 " + n本地 + " 个 · 账本 " + n账 + " 个 · 待传 " + 差异.待上.length +
               " · 待搬 " + 差异.搬.length + " · 相同 " + 差异.忽略 + "（数数 " + 同步态.扫描毫秒 + "ms）");
        if (选项 !== "只算差异") {
            同步态.阶段 = "问云端版本";
            同步态.说明 = "正在问云端版本号…";
            刷同步面板();
            var v云 = null;
            try { v云 = 同_读版本(); } catch (eV) { v云 = null; }
            var 判基 = (v云 === null) ? { 齐: false, 说: "云端版本号没读到" } : 同_判基线();
            var 超期 = (!同_上次全量) || (Date.now() - 同_上次全量 > 同_全量复查间隔);
            if (判基.齐 && !超期) {
                同步态.基线 = "一致";
                同步态.基线说明 = "v" + 同步态.云端版本 + "（免列清单）";
                同步态.云端数 = n账;
                记日志("云同步：基线一致 v" + 同步态.云端版本 + "，跳过全量列清单（账本 " +
                       n账 + " 条即云端真值）");
            } else {
            var 为何 = 判基.齐 ? "距上次全量已超 12 小时" : 判基.说;
            同步态.阶段 = "读云端清单";
            同步态.说明 = "基线不齐（" + 为何 + "），正在读云端真实文件数（R2）…";
            刷同步面板();
            try {
                var 云表 = 同_列镜像();
                var n云 = 0, qk;
                for (qk in 云表) n云++;
                同步态.云端数 = n云;
                var 销 = 0, 补 = 0;
                for (qk in 同_账本) {
                    if (!云表.hasOwnProperty(qk) || !同_尺寸合(云表[qk], 同_账本[qk])) { delete 同_账本[qk]; 销++; }
                }
                for (qk in 云表) {
                    if (差异.本地.hasOwnProperty(qk) && !同_账本.hasOwnProperty(qk)) {
                        var 本v3 = 差异.本地[qk];
                        同_账本[qk] = 同_尺寸合(云表[qk], 本v3) ? 本v3 : 云表[qk];
                        补++;
                    }
                }
                if (销 || 补) {
                    同_存账本();
                    差异 = 同_算差异(选项 !== "只算差异");
                    记日志("云同步：按云端真值校准账本 销" + 销 + " 补" + 补 + " → 待传 " + 差异.待上.length);
                }
                同步态.阶段 = "已出数";
                同步态.说明 = "本地 " + 同步态.本地数 + " 个 · 云端 " + n云 + " 个 · 待传 " + 差异.待上.length + " 个";
                刷同步面板();
                记日志("云同步：R2 云端实有 " + n云 + " 个（对账原因：" + 为何 + "）");
                同_最近云表 = 云表;
                同_上次全量 = Date.now();
                同步态.基线 = "已对账";
                同步态.基线说明 = 为何 + " → 已全量校准";
                try {
                    var 真b = 0, 旧v = 同_云端版本 || {};
                    for (qk in 云表) 真b += parseInt(云表[qk] || 0, 10) || 0;
                    if (旧v.版本 && (parseInt(旧v.对象数, 10) !== n云 || parseInt(旧v.总字节, 10) !== 真b)) {
                        记日志("云同步：云端版本 v" + 旧v.版本 + " 记的规模（" + 旧v.对象数 + "个/" +
                               旧v.总字节 + "字节）与真值（" + n云 + "个/" + 真b + "字节）不符 → 有人没升版本");
                        try { 同_读登记(); } catch (eR) {}
                        if (同步态.默认实例 === 本机实例) {
                            同_写版本((parseInt(旧v.版本, 10) || 0) + 1, n云, 真b);
                            同步态.基线说明 += "（版本已按真值修正+1）";
                        } else {
                            同步态.基线说明 += "（本机非上传机，留待上传机修正）";
                        }
                    } else {
                        同_采信云端版本();
                    }
                } catch (eF) {
                    记日志("云同步：校正版本号失败 " + eF);
                    同_采信云端版本();
                }
            } catch (eC) {
                记日志("云同步：读云端清单失败（照账本继续传）：" + eC);
                同步态.说明 = "云端清单没读到（" + String(eC).substring(0, 30) + "），照账本继续";
                同步态.基线 = "未读"; 同步态.基线说明 = "云端清单读挂，未校验";
            }
            }
        }
        if (选项 === "只算差异") {
            同步态.阶段 = "云端对账";
            同步态.说明 = "正在列举云端（R2）…";
            刷同步面板();
            try { 同_对账云端(); } catch (e) { 记日志("云端对账失败：" + e); 同步态.说明 = "对账失败：" + String(e).substring(0, 60); }
            同步态.阶段 = "空闲"; 同步态.上次 = Date.now();
            刷同步面板();
            记日志("云同步：算出 " + 同步态.上次结果);
            return;
        }
        同步态.阶段 = "读上传权";
        同步态.说明 = "问云端谁有上传权…";
        刷同步面板();
        var 我能传 = false, 拒因 = "";
        var 登记 = null;
        try { 登记 = 同_读登记(); } catch (e0) { 登记 = null; }
        if (登记 === null) {
            拒因 = "读不到云端实例登记，无法确认上传权";
        } else if (!同步态.默认实例) {
            try {
                同_写登记(本机实例);
                我能传 = true;
                记日志("云同步：云端没有默认上传机 → 本机 " + 本机实例 + " 登记为默认");
                try { toast("云端没有默认上传机，已把本机登记为默认"); } catch (e1) {}
            } catch (e2) { 拒因 = "登记默认上传机失败：" + String(e2).substring(0, 40); }
        } else if (同步态.默认实例 === 本机实例) {
            我能传 = true;
        } else {
            拒因 = "上传权在 " + 同步态.默认实例 + " 手上，本机（" + 本机实例 + "）没资格传";
        }
        同步态.上次 = Date.now();
        if (!我能传) {
            同步态.说明 = 拒因 + " · 要本机传就点「设为默认上传机」";
            记日志("云同步：拒绝上传 —— " + 拒因);
            try { toast("没上传： " + 拒因); } catch (e3) {}
            try { 同_建占位(同_最近云表); } catch (eP) { 记日志("云同步：自动建占位失败 " + eP); }
            同步态.阶段 = "空闲";
            刷同步面板(); return;
        }
        var 搬结 = { 成: 0, 败: 0 };
        if (差异.搬 && 差异.搬.length) {
            同步态.阶段 = "搬家队列";
            刷同步面板();
            搬结 = 同_跑搬移(差异.搬);
            记日志("云同步：本轮搬家 成" + 搬结.成 + " 败" + 搬结.败);
            同步态.待搬 = Math.max(0, 差异.搬.length - 搬结.成);
        }
        if (差异.待上.length) {
            同步态.阶段 = "上传队列";
            记日志("云同步：开始上传 " + 差异.待上.length + " 个");
            var 上结 = 同_跑上传(差异.待上, 差异.本地, true);
            记日志("云同步：本轮上传完成 成" + 上结.成 + " 败" + 上结.败);
            同步态.待上传 = Math.max(0, 差异.待上.length - 上结.成);
        } else {
            var 上结 = { 成: 0, 败: 0 };
            同步态.待上传 = 0;
        }

        var 删结 = { 成: 0, 败: 0, 字节: 0 };
        if (差异.待删 && 差异.待删.length) {
            同步态.阶段 = "删除队列";
            记日志("云同步：本地已删 " + 差异.待删.length + " 个 → 云端跟着删");
            刷同步面板();
            删结 = 同_跑删除(差异.待删);
            记日志("云同步：本轮删除同步 成" + 删结.成 + " 败" + 删结.败);
            同步态.待删云端 = Math.max(0, 差异.待删.length - 删结.成);
        }

        if (上结.成 || 删结.成) {
            同步态.说明 = "本轮 搬" + 搬结.成 + " 传" + 上结.成 + " 删" + 删结.成 +
                " 败" + (上结.败 + 搬结.败 + 删结.败);
        } else if (搬结.成) {
            同步态.说明 = "本轮 搬" + 搬结.成 + " 个（改名/移动，未重传）";
        } else if (差异.待删 && 差异.待删.length) {
            同步态.说明 = "本地已删 " + 差异.待删.length + " 个待同步删除（需上传权）";
        } else {
            同步态.说明 = "无差异，全部已同步";
        }

        if ((搬结.成 || 上结.成 || 删结.成) && !(上结.败 || 搬结.败 || 删结.败)) {
            try {
                var 旧v = parseInt(同步态.云端版本 || 0, 10) || 0;
                同_升版本(上结.成 - 删结.成 + (搬结.净增 || 0), (同_本轮新增字节 || 0) + (搬结.复字节 || 0) - (删结.字节 || 0));
                同步态.基线 = "一致";
                同步态.基线说明 = "v" + 同步态.版本 + "（本轮写入后）";
                记日志("云同步：版本 v" + 旧v + " → v" + 同步态.版本 + "，云端 " +
                    同_云端版本.对象数 + " 个 / " + 同_云端版本.总字节 + " 字节");
            } catch (eV) { 记日志("云同步：写版本号失败（下轮会走全量对账）—— " + eV); }
        } else if (上结.败 || 搬结.败 || 删结.败) {
            同步态.基线 = "待重试";
            同步态.基线说明 = "本轮有失败，版本不升，下轮先全量对齐";
        }
    } catch (e) {
        同步态.说明 = String(e).substring(0, 80);
        记日志("云同步出错：" + e);
    } finally {
        try { if (同_账本脏) 同_存账本(); } catch (eS) {}
        同步态.忙 = false;
        同步态.阶段 = "空闲";
        刷同步面板();
        落状态("云同步：" + (同步态.说明 || 同步态.阶段));
    }
}

var 同_上次触发 = 0, 同_待补跑 = false, 同_补跑计时 = null;
function 触发同步(原因) {
    if (!同步设置.自动开) return;
    try {   // v5.31 老板令：差异账空（平时没记到增删SHA）→ 自动不跑，不白扫盘不白连网
        if (核_现行账()) {
            var 差d = 核_差异账载();
            var 增n = 0, 删n = 0;
            for (var k1 in 差d["增"]) 增n++;
            for (var k2 in 差d["删"]) 删n++;
            var 变n = Number(差d["账本变"]) || 0;
            if (!增n && !删n && !变n) return;   // v5.36：账本变更>0 也要同步（发新账本）
        }
    } catch (eCk) { }
    var 现在 = Date.now();
    var 间隔 = 同步设置.节流秒 * 1000;
    if (现在 - 同_上次触发 < 间隔) {
        同_待补跑 = true;
        if (!同_补跑计时) {
            同_补跑计时 = setTimeout(function () {
                同_补跑计时 = null;
                if (!同_待补跑) return;
                同_待补跑 = false;
                同_上次触发 = Date.now();
                记日志("云同步：节流后补跑（" + 原因 + "）");
                核_跑同步("自动");
            }, 间隔 - (现在 - 同_上次触发) + 50);
        }
        return;
    }
    同_上次触发 = 现在;
    同_待补跑 = false;
    记日志("云同步：触发（" + 原因 + "）");
    核_跑同步("自动");
}

var 同_定时器 = null, 同_定时间隔 = 0;
function 同_重挂定时() {
    if (同_定时器) { try { clearInterval(同_定时器); } catch (e) {} 同_定时器 = null; }
    同_定时间隔 = 0;
    if (!同步设置.自动开) return;
    同_定时间隔 = 同步设置.间隔秒;
    同_定时器 = setInterval(function () {
        if (同步态.忙) return;
        核_跑同步("定时");
    }, 同步设置.间隔秒 * 1000);
    记日志("云同步：自动定时已开，每 " + 同步设置.间隔秒 + " 秒");
}

var 已绑同步面板 = false;
var 接管待确认 = 0;
function 同步时间串(t) {
    if (!t) return "从未";
    try { return new java.text.SimpleDateFormat("MM-dd HH:mm:ss").format(new java.util.Date(t)); } catch (e) { return "—"; }
}
function 刷同步面板() {
    try {
        ui.run(function () {
            try {
                ui.synId.setText("实例号 " + 本机实例);
                var 是我 = (同步态.默认实例 && 同步态.默认实例 === 本机实例);
                var 权 = 同步态.默认实例 ? (是我 ? "本机（可自动上传）" : 同步态.默认实例 + "（本机只能下载）") : "云端未登记";
                ui.synOwner.setText("上传权 " + 权);
                ui.synOwner.setTextColor(android.graphics.Color.parseColor(是我 ? "#7CFC00" : "#FF8A80"));
                var 对账尾巴 = 同步态.对账时 ? ("（对账于 " + 同步时间串(同步态.对账时) + "）") : "（还没对过账）";
                try {
                    if (ui.synLine) ui.synLine.setText("线路 " + (同步态.线路 === "R2" ? "R2（Cloudflare，不限流）· 云端目录 FOX云相册/" : (同步态.线路 === "无" ? "未配置（缺 r2_config.ini）" : "—")));
                } catch (eL) {}
                var 未同 = Number(同步态["账本变"]) || 0;
                ui.synDiff.setText("本地照片 " + 同步态.本地数 + " 张 · 本地SHA " + 同步态["本地SHA"] + " 个 · 云端SHA " + 同步态["云端SHA"] + " 个" + "\n" +
                    "该上传 " + 同步态.待上传 + " 个SHA · 该删 " + 同步态.待删云端 + " 个SHA · 已一致 " + 同步态.忽略 + " 个" + "\n" +
                    (未同 > 0 ? ("★ " + 未同 + " 处变更未同步（点快速上传发新账本）") : "无账本变更待同步") + "\n" + 对账尾巴);
                var 灰色 = "#888888";
                try {
                    var 能写 = !!同步态.我能写;
                    if (ui.synNow) {
                        ui.synNow.setTextColor(android.graphics.Color.parseColor("#7CFC00"));
                        ui.synNow.setText("快速上传");
                    }
                    if (ui.synMirror) {
                        ui.synMirror.setTextColor(android.graphics.Color.parseColor(能写 ? "#FF8A80" : 灰色));
                    }
                    if (ui.synSetDef) {
                        ui.synSetDef.setTextColor(android.graphics.Color.parseColor(能写 ? "#888888" : "#7CFC00"));
                        ui.synSetDef.setText(能写 ? "本机已是上传机" : "设为默认上传机");
                    }
                } catch (eG) {}
                try { if (ui.synCloudInfo) ui.synCloudInfo.setText(同步态["云端账本"] || "云端账本 —"); } catch (eCI) { }
                ui.synAuto.setText("自动同步 [" + (同步设置.自动开 ? "开" : "关") + "]");
                ui.synAuto.setTextColor(android.graphics.Color.parseColor(同步设置.自动开 ? "#7CFC00" : "#FFFFFF"));
                ui.synGapV.setText(同步设置.间隔秒 + "s");
                ui.synThrV.setText(同步设置.节流秒 + "s");
                ui.synAutoHint.setText(同步设置.自动开 ? "（触发后最快 " + 同步设置.节流秒 + " 秒一次）" : "（没勾＝只算不传，手动按钮仍可用）");
                ui.synLast.setText("上次同步 " + 同步时间串(同步态.上次));
                var 状 = 同步态.阶段 || "空闲";
                if (同步态.外部 && 同步态.总) 状 = "上传中（后台线程）" + 同步态.已传 + "/" + 同步态.总;
                var 尾 = 同步态.当前 ? ("\n" + String(同步态.当前).split("/").pop()) : "";
                ui.synState.setText("状态 " + 状 + (同步态.说明 ? " · " + 同步态.说明 : "") + 尾);
            } catch (e) {}
        });
    } catch (e) {}
}
function 绑同步面板() {
    if (已绑同步面板) return;
    已绑同步面板 = true;
    try {
        ui.run(function () {
            try { ui.synCopy.setOnClickListener(function () { threads.start(function () {
                try { setClipboard(本机实例); toast("已复制：" + 本机实例); } catch (e) { toast("复制失败：" + e); }
            }); }); } catch (e) {}
            try { ui.synSetDef.setOnClickListener(function () { threads.start(function () {
                // v5.14：申请上传权（零差异核验，不删任何东西）
                核_跑申权();
                刷同步面板();
            }); }); } catch (e) {}
            try { ui.synMirror.setOnClickListener(function () { threads.start(function () {
                同_上次触发 = Date.now();
                // v5.14：校正内容ID（以本机为准全量对齐云端）
                核_跑校正();
            }); }); } catch (e) {}
            try { ui.synCheck.setOnClickListener(function () { threads.start(function () {
                // v5.28：快速检测（流水账 vs 近同账，纯本地零网络）
                核_快速检测();
            }); }); } catch (e) {}
            try { ui.synPrec.setOnClickListener(function () { threads.start(function () {
                // v5.28：精准检测（云端真账本+全量重算，只报真差异）
                核_跑精准检测();
            }); }); } catch (e) {}
            try { ui.synNow.setOnClickListener(function () { threads.start(function () {
                同_上次触发 = Date.now();
                // v5.30：快速上传（先快速检测，检测完自动接上传）
                核_快速检测(true);
            }); }); } catch (e) {}
            try { ui.synPull.setOnClickListener(function () { threads.start(function () {
                同_上次触发 = Date.now();
                // v5.14：镜像到本地（以云端账本为准，跟随删超5%自动刹车）
                核_跑镜像本地();
            }); }); } catch (e) {}
            try { ui.synAuto.setOnClickListener(function () { threads.start(function () {
                同步设置.自动开 = !同步设置.自动开;
                存同步设置();
                同_重挂定时();
                记日志("云同步：自动同步 " + (同步设置.自动开 ? "打开" : "关闭"));
                刷同步面板();
            }); }); } catch (e) {}
            try { ui.synGapM.setOnClickListener(function () { threads.start(function () {
                同步设置.间隔秒 = Math.max(60, 同步设置.间隔秒 - 60); 存同步设置(); 同_重挂定时(); 刷同步面板();
            }); }); } catch (e) {}
            try { ui.synGapP.setOnClickListener(function () { threads.start(function () {
                同步设置.间隔秒 = Math.min(3600, 同步设置.间隔秒 + 60); 存同步设置(); 同_重挂定时(); 刷同步面板();
            }); }); } catch (e) {}
            try { ui.synThrM.setOnClickListener(function () { threads.start(function () {
                同步设置.节流秒 = Math.max(3, 同步设置.节流秒 - 1); 存同步设置(); 刷同步面板();
            }); }); } catch (e) {}
            try { ui.synThrP.setOnClickListener(function () { threads.start(function () {
                同步设置.节流秒 = Math.min(600, 同步设置.节流秒 + 1); 存同步设置(); 刷同步面板();
            }); }); } catch (e) {}
            try { ui.synCloudBtn.setOnClickListener(function () { toast("正在拉云端账本…"); threads.start(function () { try { 刷云端账本行(true); } catch (eCB1) { } }); }); } catch (eCB0) {}   // v5.37：↻云端＝手动联网刷新
            try { ui.synCloudInfo.setOnClickListener(function () { 弹云端账本详情(); }); } catch (eCB2) {}   // v5.37：点信息行弹详情
            try { ui.synClose.setOnClickListener(function () { 关同步面板(); }); } catch (e) {}
        });
    } catch (e) {}
}
function 开同步面板() {
    try { 同_重读凭据(); } catch (e) {}
    try { ui.synPanel.setVisibility(0); } catch (e) {}
    刷同步面板();
    绑同步面板();
    threads.start(function () {
        try { 核_填面板(); 核_刷权显(); } catch (e) {}
        刷同步面板();
    });
}
function 关同步面板() {
    try { ui.synPanel.setVisibility(8); } catch (e) {}
}


// 三、界面
try {
ui.layout(
    '<frame>' +
    '<vertical layout_width="match_parent" layout_height="match_parent" bg="#000000">' +
      // ---- 顶部地址栏（v3.45：留白统一减半——行 padding 四向=1、钮 margin=1、输入框 38→34、三钮 36→34，省出的高度全给网页显示区）----
      '<horizontal layout_width="match_parent" layout_height="wrap_content"' +
      ' bg="#FF1E1E1E" gravity="center_vertical" padding="1">' +
        '<TextView id="btnBack" text="←" textSize="16" textColor="#FFFFFF" padding="1"/>' +
        '<EditText id="urlBox" layout_weight="1" layout_height="34"' +
        ' textSize="11" textColor="#FFFFFF" bg="#FF333333" paddingLeft="3" paddingRight="3"' +
        ' paddingTop="0" paddingBottom="0" gravity="center_vertical"' +
        ' singleLine="true" hint="输入网址…"/>' +
        '<TextView id="btnSmart" text="智" layout_width="34" layout_height="34"' +
        ' textSize="13" textColor="#FFFFFF" gravity="center" bg="#FF444444" margin="1"/>' +
        //   长按＝把当前页加入/移出收藏。
        '<TextView id="btnFav" text="★" layout_width="34" layout_height="34"' +
        ' textSize="13" textColor="#FFD24D" gravity="center" bg="#FF444444" margin="1"/>' +
        '<TextView id="btnReload" text="↻" layout_width="34" layout_height="34"' +
        ' textSize="13" textColor="#FFFFFF" gravity="center" bg="#FF444444" margin="1"/>' +
        '<TextView id="btnGo" text="打开" textSize="13" textColor="#FFFFFF" paddingLeft="5" paddingRight="1"/>' +
      '</horizontal>' +
      // v3.43：标题行回归纯标题（胶囊提到布局最外层最后一位，见布局末尾 toastCapsule）
      '<TextView id="pageTitle" layout_width="match_parent" layout_height="wrap_content"' +
      ' textSize="10" textColor="#8FA3B8" bg="#FF1E1E1E" paddingLeft="2" paddingRight="2"' +
      ' paddingTop="0" paddingBottom="0" singleLine="true" ellipsize="end" text=""/>' +
      '<frame layout_width="match_parent" layout_height="0" layout_weight="1">' +
        '<webview id="web" layout_width="match_parent" layout_height="match_parent"/>' +
        '<vertical id="gridPanel" layout_width="match_parent" layout_height="match_parent"' +
        ' bg="#FF000000" padding="8" visibility="gone">' +
          '<scroll id="gScroll" layout_width="match_parent" layout_height="0" layout_weight="1" bg="#FF000000">' +
            '<vertical id="gList"/>' +
          '</scroll>' +
        '</vertical>' +
      '</frame>' +
    '</vertical>' +
    '<vertical id="rightBar" layout_width="wrap_content" layout_height="wrap_content"' +
    ' layout_gravity="right|center_vertical" margin="14">' +
      '<TextView id="btnGrab" text="抓" layout_width="53" layout_height="53"' +
      ' textSize="21" textColor="#FFFFFF" gravity="center"/>' +
      '<TextView id="btnView" text="缩" layout_width="53" layout_height="53" marginTop="5"' +
      ' textSize="21" textColor="#FFFFFF" gravity="center"/>' +
      '<TextView id="btnSingle" text="单" layout_width="53" layout_height="53" marginTop="5"' +
      ' textSize="21" textColor="#FFFFFF" gravity="center"/>' +
      '<TextView id="btnAlbum" text="册" layout_width="53" layout_height="53" marginTop="5"' +
      ' textSize="21" textColor="#FFFFFF" gravity="center"/>' +
      '<TextView id="btnSet" text="⚙" layout_width="53" layout_height="53" marginTop="5"' +
      ' textSize="21" textColor="#FFFFFF" gravity="center"/>' +
    '</vertical>' +
    // ---- 设置面板 ----
    '<vertical id="setPanel" layout_width="300" layout_height="wrap_content"' +
    ' layout_gravity="center" bg="#CC000000" padding="12" visibility="gone">' +
      '<TextView text="网页图片批量下载器 设置" textSize="13" textColor="#FFFFFF" gravity="center"/>' +
      '<TextView id="verText" text="版本 ' + APP_VERSION + '" textSize="11" textColor="#9E9E9E" gravity="center" paddingBottom="2"/>' +
      '<TextView id="heapLine" text="堆内存：－" textSize="11" textColor="#4FC3F7" gravity="center" paddingBottom="4"/>' +
      '<horizontal layout_width="match_parent" gravity="center_vertical">' +
        '<horizontal layout_width="0" layout_weight="1" gravity="center_vertical">' +
          '<TextView text="最小宽" layout_width="42" textSize="11" textColor="#FFFFFF"/>' +
          '<TextView id="mwM" text="－" textSize="15" textColor="#FFFFFF" padding="4"/>' +
          '<TextView id="mwV" layout_width="40" textSize="11" textColor="#BDBDBD" gravity="center"/>' +
          '<TextView id="mwP" text="＋" textSize="15" textColor="#FFFFFF" padding="4"/>' +
        '</horizontal>' +
        '<horizontal layout_width="0" layout_weight="1" gravity="center_vertical">' +
          '<TextView text="最小高" layout_width="42" textSize="11" textColor="#FFFFFF"/>' +
          '<TextView id="mhM" text="－" textSize="15" textColor="#FFFFFF" padding="4"/>' +
          '<TextView id="mhV" layout_width="40" textSize="11" textColor="#BDBDBD" gravity="center"/>' +
          '<TextView id="mhP" text="＋" textSize="15" textColor="#FFFFFF" padding="4"/>' +
        '</horizontal>' +
      '</horizontal>' +
      '<horizontal layout_width="match_parent" gravity="center_vertical">' +
        '<horizontal layout_width="0" layout_weight="1" gravity="center_vertical">' +
          '<TextView text="最大宽" layout_width="42" textSize="11" textColor="#FFFFFF"/>' +
          '<TextView id="xwM" text="－" textSize="15" textColor="#FFFFFF" padding="4"/>' +
          '<TextView id="xwV" layout_width="40" textSize="11" textColor="#BDBDBD" gravity="center"/>' +
          '<TextView id="xwP" text="＋" textSize="15" textColor="#FFFFFF" padding="4"/>' +
        '</horizontal>' +
        '<horizontal layout_width="0" layout_weight="1" gravity="center_vertical">' +
          '<TextView text="最大高" layout_width="42" textSize="11" textColor="#FFFFFF"/>' +
          '<TextView id="xhM" text="－" textSize="15" textColor="#FFFFFF" padding="4"/>' +
          '<TextView id="xhV" layout_width="40" textSize="11" textColor="#BDBDBD" gravity="center"/>' +
          '<TextView id="xhP" text="＋" textSize="15" textColor="#FFFFFF" padding="4"/>' +
        '</horizontal>' +
      '</horizontal>' +
      '<horizontal gravity="center_vertical" paddingTop="2">' +
        '<TextView text="顺序" layout_width="64" textSize="12" textColor="#FFFFFF"/>' +
        '<TextView id="oPage" text="网页" textSize="12" textColor="#FFFFFF" padding="8"/>' +
        '<TextView id="oW"    text="宽"   textSize="12" textColor="#FFFFFF" padding="8"/>' +
        '<TextView id="oH"    text="高"   textSize="12" textColor="#FFFFFF" padding="8"/>' +
        '<TextView id="oA"    text="面积" textSize="12" textColor="#FFFFFF" padding="8"/>' +
        '<TextView id="oRev"  text="倒序" textSize="12" textColor="#FFFFFF" padding="8"/>' +
        '<TextView id="qOrder" text="?" textSize="12" textColor="#FFD54F" padding="6" bg="#33FFFFFF" marginLeft="2"/>' +
      '</horizontal>' +
      '<horizontal gravity="center_vertical" paddingTop="4">' +
        '<TextView text="带Referer" layout_width="64" textSize="12" textColor="#FFFFFF"/>' +
        '<TextView id="refTog" text="关" textSize="12" textColor="#FFFFFF" padding="8"/>' +
        '<TextView id="qRef" text="?" textSize="12" textColor="#FFD54F" padding="6" bg="#33FFFFFF" marginLeft="2"/>' +
      '</horizontal>' +
      '<horizontal gravity="center_vertical" paddingTop="4">' +
        '<TextView text="伪装UA" layout_width="64" textSize="12" textColor="#FFFFFF"/>' +
        '<TextView id="uaTog" text="关" textSize="12" textColor="#FFFFFF" padding="8"/>' +
        '<TextView id="qUA" text="?" textSize="12" textColor="#FFD54F" padding="6" bg="#33FFFFFF" marginLeft="2"/>' +
      '</horizontal>' +
      '<horizontal gravity="center_vertical" paddingTop="4">' +
        '<TextView text="预存全页" layout_width="64" textSize="12" textColor="#FFFFFF"/>' +
        '<TextView id="preTog" text="开" textSize="12" textColor="#FFFFFF" padding="8"/>' +
        '<TextView id="qPre" text="?" textSize="12" textColor="#FFD54F" padding="6" bg="#33FFFFFF" marginLeft="2"/>' +
      '</horizontal>' +
      '<horizontal gravity="center_vertical" paddingTop="4">' +
        '<TextView text="启动打开" layout_width="64" textSize="12" textColor="#FFFFFF"/>' +
        '<TextView id="stWeb"   text="网页" textSize="12" textColor="#FFFFFF" padding="8"/>' +
        '<TextView id="stAlbum" text="相册" textSize="12" textColor="#FFFFFF" padding="8"/>' +
        '<TextView id="stAuto"  text="自动" textSize="12" textColor="#FFFFFF" padding="8"/>' +
        '<TextView id="qSt" text="?" textSize="12" textColor="#FFD54F" padding="6" bg="#33FFFFFF" marginLeft="2"/>' +
      '</horizontal>' +
      '<horizontal gravity="center_vertical" paddingTop="4">' +
        '<TextView text="全图排布" layout_width="64" textSize="12" textColor="#FFFFFF"/>' +
        '<TextView id="layFit"  text="填充"   textSize="12" textColor="#FFFFFF" padding="8"/>' +
        '<TextView id="layCrop" text="剪裁"   textSize="12" textColor="#FFFFFF" padding="8"/>' +
        '<TextView id="layOrig" text="原比例" textSize="12" textColor="#FFFFFF" padding="8"/>' +
        '<TextView id="qLay" text="?" textSize="12" textColor="#FFD54F" padding="6" bg="#33FFFFFF" marginLeft="2"/>' +
      '</horizontal>' +
      '<horizontal gravity="center_vertical" paddingTop="4">' +
        '<TextView text="凑竖版" layout_width="64" textSize="12" textColor="#FFFFFF"/>' +
        '<TextView id="smartTog" text="开" textSize="12" textColor="#FFFFFF" padding="8"/>' +
        '<TextView text="N" textSize="11" textColor="#9E9E9E" paddingLeft="4"/>' +
        '<TextView id="smartM" text="－" textSize="16" textColor="#FFFFFF" padding="8"/>' +
        '<TextView id="smartN" layout_width="34" textSize="12" textColor="#BDBDBD" gravity="center"/>' +
        '<TextView id="smartP" text="＋" textSize="16" textColor="#FFFFFF" padding="8"/>' +
        '<TextView id="qSmart" text="?" textSize="12" textColor="#FFD54F" padding="6" bg="#33FFFFFF" marginLeft="2"/>' +
      '</horizontal>' +
      '<horizontal gravity="center_vertical" paddingTop="4">' +
        '<TextView text="缓存上限" layout_width="64" textSize="12" textColor="#FFFFFF"/>' +
        '<TextView id="capM" text="－" textSize="16" textColor="#FFFFFF" padding="8"/>' +
        '<TextView id="capV" layout_width="58" textSize="12" textColor="#BDBDBD" gravity="center"/>' +
        '<TextView id="capP" text="＋" textSize="16" textColor="#FFFFFF" padding="8"/>' +
        '<TextView id="qCap" text="?" textSize="12" textColor="#FFD54F" padding="6" bg="#33FFFFFF" marginLeft="2"/>' +
      '</horizontal>' +
      '<TextView id="dirText" text="" textSize="11" textColor="#BDBDBD" paddingTop="6"/>' +
      '<TextView id="synOpen" text="☁ 云同步（R2）" layout_width="match_parent" layout_height="40"' +
      ' marginTop="8" textSize="13" textColor="#7CFC00" gravity="center" bg="#CC333333"/>' +
      '<TextView id="btnExit" text="退出软件" layout_width="match_parent" layout_height="40"' +
      ' marginTop="8" textSize="14" textColor="#FF5252" gravity="center" bg="#CC333333"/>' +
      '<TextView id="setClose" text="关闭" layout_width="match_parent" layout_height="40"' +
      ' marginTop="8" textSize="14" textColor="#FFFFFF" gravity="center" bg="#CC333333"/>' +
    '</vertical>' +
    '<vertical id="pvPanel" layout_width="match_parent" layout_height="match_parent"' +
    ' bg="#F0000000" padding="8" visibility="gone">' +
      '<horizontal gravity="center_vertical">' +
        '<TextView text="抓取清单" textSize="14" textColor="#FFFFFF" paddingLeft="6"/>' +
        '<TextView id="pvInfo" layout_weight="1" text="" textSize="11" textColor="#BDBDBD" paddingLeft="8"/>' +
        '<TextView id="pvClose" text="关闭" textSize="13" textColor="#FFFFFF" padding="8"/>' +
      '</horizontal>' +
      '<scroll id="pvScroll" layout_width="match_parent" layout_height="0" layout_weight="1" bg="#22000000">' +
        '<vertical id="pvList"/>' +
      '</scroll>' +
      '<horizontal gravity="center" paddingTop="6">' +
        '<TextView id="pvAll"  text="全选" textSize="13" textColor="#FFFFFF" padding="9"/>' +
        '<TextView id="pvNone" text="全不" textSize="13" textColor="#FFFFFF" padding="9"/>' +
        '<TextView id="pvInv"  text="反选" textSize="13" textColor="#FFFFFF" padding="9"/>' +
        '<TextView id="pvGo"   text="开始下载" textSize="13" textColor="#FFFFFF" padding="9" bg="#CC2E7D32"/>' +
      '</horizontal>' +
      '<TextView id="pvSingle" text="▶ 进入单图模式（长按某张＝从这张进）" layout_width="match_parent" layout_height="40"' +
      ' marginTop="4" textSize="13" textColor="#FFFFFF" gravity="center" bg="#CC1565C0"/>' +
      '<TextView id="pvProgress" text="" textSize="11" textColor="#9E9E9E" gravity="center" paddingTop="4"/>' +
    '</vertical>' +
    '<vertical id="singlePanel" layout_width="match_parent" layout_height="match_parent"' +
    ' bg="#000000" visibility="gone">' +
      '<frame layout_width="match_parent" layout_height="0" layout_weight="1" bg="#000000">' +
        '<img id="imgA" layout_width="match_parent" layout_height="match_parent" scaleType="fitCenter"/>' +
        '<img id="imgB" layout_width="match_parent" layout_height="match_parent" scaleType="fitCenter"/>' +
        '<webview id="单图web" layout_width="match_parent" layout_height="match_parent" visibility="gone"/>' +
        '<TextView id="singleInfo" layout_width="match_parent" layout_height="wrap_content" layout_gravity="top" text="" textSize="12" textColor="#BDBDBD" gravity="center" padding="6" bg="#00000000" singleLine="true" ellipsize="end"/>' +
      '</frame>' +
    '</vertical>' +
    '<vertical id="albumPanel" layout_width="match_parent" layout_height="match_parent"' +
    ' bg="#FF000000" visibility="gone">' +
      '<frame layout_width="match_parent" layout_height="wrap_content">' +
      '<horizontal layout_width="match_parent" layout_height="wrap_content"' +
      ' bg="#FF1E1E1E" gravity="center_vertical" padding="6">' +
        '<TextView id="alClose" layout_height="34dp" gravity="center" paddingLeft="8" paddingRight="8" text="网页" textSize="15" textColor="#FFFFFF"/>' +
        '<TextView id="alTitle" layout_width="0" layout_height="34dp" layout_weight="1" text="相册" textSize="15"' +
        ' textColor="#FFFFFF" gravity="center" singleLine="true"/>' +
        '<TextView id="alSet" layout_height="34dp" gravity="center" paddingLeft="8" paddingRight="8" text="⚙" textSize="15" textColor="#FFFFFF" bg="#FF444444"/>' +
        '<TextView id="alFav" layout_height="34dp" gravity="center" paddingLeft="8" paddingRight="8" text="★" textSize="15" textColor="#FFFFFF" bg="#FF444444"/>' +
        '<TextView id="alBin" layout_height="34dp" gravity="center" paddingLeft="8" paddingRight="8" text="🗑" textSize="15" textColor="#FFFFFF" bg="#FF444444"/>' +
        '<TextView id="alSync" layout_height="34dp" gravity="center" paddingLeft="8" paddingRight="8" text="☁" textSize="15" textColor="#7CFC00" bg="#FF444444"/>' +
        '<TextView id="alFold" layout_height="34dp" gravity="center" paddingLeft="8" paddingRight="8" text="≡" textSize="22" textColor="#FFFFFF" bg="#FF444444" visibility="gone"/>' +
        '<TextView id="alMode" layout_height="34dp" gravity="center" paddingLeft="8" paddingRight="8" text="折叠" textSize="15" textColor="#FFFFFF" bg="#FF444444"/>' +
      '</horizontal>' +
      '<TextView id="alCapsule" textSize="12" textColor="#FFFFFF" gravity="center"' +
      ' singleLine="true" ellipsize="end" visibility="gone" layout_gravity="center"' +
      ' paddingLeft="12" paddingRight="12" paddingTop="2" paddingBottom="2"/>' +
      '</frame>' +
      '<horizontal id="alPathBar" layout_width="match_parent" layout_height="wrap_content"' +
      ' bg="#FF151515" gravity="center_vertical" padding="4">' +
        '<TextView id="alUp" text="↑ 上级" textSize="13" textColor="#FFFFFF" padding="8"/>' +
        '<TextView id="alPath" layout_width="0" layout_weight="1" text="" textSize="12"' +
        ' textColor="#BDBDBD" paddingLeft="6" singleLine="true"/>' +
        '<TextView id="alEncInfo" text="" textSize="12" textColor="#FFD54F" paddingLeft="6" paddingRight="4" singleLine="true"/>' +
        '<TextView id="alNewDir" text="＋夹" textSize="13" textColor="#7CFC00" paddingLeft="4" paddingRight="8"/>' +
        '<TextView id="dupTog" text="查重" textSize="13" textColor="#FFD54F" paddingLeft="12" paddingRight="8"/>' +
      '</horizontal>' +
      '<frame layout_width="match_parent" layout_height="0" layout_weight="1" bg="#FF000000">' +
        '<scroll id="alScroll" layout_width="match_parent" layout_height="match_parent">' +
          '<vertical id="alList"/>' +
        '</scroll>' +
        '<View id="alThumb" layout_width="9dp" layout_height="60dp" layout_gravity="right" marginTop="0" visibility="gone"/>' +
        '<horizontal id="alSelBar" layout_width="match_parent" layout_height="wrap_content"' +
        ' layout_gravity="bottom" bg="#A0000000" gravity="center_vertical" padding="4" visibility="gone">' +
          '<TextView text="图片" textSize="11" textColor="#A5D6A7" padding="6"/>' +
          '<TextView id="asAll"  text="全选" textSize="13" textColor="#FFFFFF" padding="8"/>' +
          '<TextView id="asUndo" text="撤回" textSize="13" textColor="#7CFC00" padding="8" visibility="gone"/>' +
          '<TextView id="asMk"   text="建夹" textSize="13" textColor="#00E5FF" padding="8"/>' +
          '<TextView id="asSort" text="排序位" textSize="13" textColor="#FFD54F" padding="8"/>' +
          '<TextView id="asMove" text="移动" textSize="13" textColor="#FFFFFF" padding="8"/>' +
          '<TextView id="asCopy" text="复制" textSize="13" textColor="#FFFFFF" padding="8"/>' +
          '<TextView id="asDel"  text="删除" textSize="13" textColor="#FFFFFF" padding="8"/>' +
          '<TextView id="asUndoDel" text="撤回" textSize="13" textColor="#7CFC00" padding="8" visibility="gone"/>' +
          '<TextView id="asInfo" layout_width="0" layout_weight="1" text="" textSize="11" textColor="#BDBDBD" gravity="right" paddingRight="6"/>' +
          '<TextView id="asCancel" text="取消" textSize="13" textColor="#FFD54F" padding="8"/>' +
        '</horizontal>' +
        '<horizontal id="fdSelBar" layout_width="match_parent" layout_height="wrap_content"' +
        ' layout_gravity="bottom" bg="#A0152A44" gravity="center_vertical" padding="4" visibility="gone">' +
          '<TextView text="文件夹" textSize="11" textColor="#7FD4FF" padding="6"/>' +
          '<TextView id="fsAll"   text="全选" textSize="13" textColor="#FFFFFF" padding="8"/>' +
          '<TextView id="fsMove"  text="移动" textSize="13" textColor="#FFFFFF" padding="8"/>' +
          '<TextView id="fsCopy"  text="复制" textSize="13" textColor="#FFFFFF" padding="8"/>' +
          '<TextView id="fsDel"   text="删除" textSize="13" textColor="#FFFFFF" padding="8"/>' +
          '<TextView id="fsMerge" text="合并" textSize="13" textColor="#FFD54F" padding="8"/>' +
          '<TextView id="fsSort"  text="排序位" textSize="13" textColor="#00E5FF" padding="8"/>' +
          '<TextView id="fsInfo" layout_width="0" layout_weight="1" text="" textSize="11" textColor="#BDBDBD" gravity="right" paddingRight="6"/>' +
          '<TextView id="asCancel" text="取消" textSize="13" textColor="#FFD54F" padding="8"/>' +
        '</horizontal>' +
      '</frame>' +
      '<horizontal id="clipBar" layout_width="match_parent" layout_height="wrap_content"' +
      ' bg="#A0332A10" gravity="center_vertical" padding="2" visibility="gone">' +
        '<TextView id="clipPaste" text="粘贴" textSize="11" textColor="#7CFC00" padding="4"/>' +
        '<TextView id="clipText" layout_width="0" layout_weight="1" text="" textSize="10" textColor="#FFFFFF" singleLine="true" maxLines="1" ellipsize="end" paddingLeft="6" paddingRight="6" gravity="center"/>' +
        '<TextView id="clipRoot" text="根" textSize="11" textColor="#FFD54F" padding="3"/>' +
        '<TextView id="clipDrop" text="放弃" textSize="11" textColor="#FF8A65" padding="4"/>' +
      '</horizontal>' +
    '</vertical>' +
    '<vertical id="sgBar" layout_width="wrap_content" layout_height="wrap_content"' +
    ' gravity="center_vertical" baselineAligned="false" visibility="gone">' +
      '<TextView id="sbPrev" text="◀" layout_width="54" layout_height="54" textSize="22" textColor="#FFFFFF" gravity="center" margin="3"/>' +
      '<TextView id="sbFav"  text="☆" layout_width="54" layout_height="54" textSize="22" textColor="#FFFFFF" gravity="center" margin="3"/>' +
      '<TextView id="sbDel"  text="删" layout_width="54" layout_height="54" textSize="18" textColor="#FFFFFF" gravity="center" margin="3"/>' +
      '<TextView id="sbDl"   text="⬇" layout_width="54" layout_height="54" textSize="22" textColor="#FFFFFF" gravity="center" margin="3"/>' +
      '<TextView id="sbLoop" text="下一夹" layout_width="54" layout_height="54" textSize="12" textColor="#FFFFFF" gravity="center" margin="3"/>' +
      '<TextView id="sbNext" text="▶" layout_width="54" layout_height="54" textSize="22" textColor="#FFFFFF" gravity="center" margin="3"/>' +
    '</vertical>' +
    '<TextView id="sbExit" text="✕" layout_width="54" layout_height="54" textSize="20" textColor="#FFFFFF"' +
    ' gravity="center" layout_gravity="top|left" margin="8" visibility="gone"/>' +
    '<TextView id="sbCrop" text="剪切" layout_width="54" layout_height="54" textSize="13" textColor="#FFFFFF"' +
    ' gravity="center" layout_gravity="top|right" margin="8" visibility="gone"/>' +
    '<vertical id="alSetPanel" layout_width="300" layout_height="wrap_content"' +
    ' layout_gravity="center" bg="#EE000000" padding="14" visibility="gone">' +
      '<TextView text="相册 / 看图 设置" textSize="13" textColor="#FFFFFF" gravity="center"/>' +
      '<TextView id="alVerText" text="版本 ' + APP_VERSION + '" textSize="11" textColor="#9E9E9E" gravity="center" paddingBottom="4"/>' +
      '<horizontal id="soRow" gravity="center_vertical" paddingTop="10">' +
        '<TextView id="qSort" text="?" textSize="11" textColor="#FFD54F" padding="6" bg="#33FFFFFF" marginRight="4"/>' +
        '<TextView text="排序方式" textSize="13" textColor="#FFFFFF" paddingRight="4"/>' +
        '<TextView id="soSlot"  text="排序位" textSize="13" textColor="#FFFFFF" padding="9"/>' +
        '<TextView id="soName"  text="名称" textSize="13" textColor="#FFFFFF" padding="9"/>' +
        '<TextView id="soSize"  text="大小" textSize="13" textColor="#FFFFFF" padding="9"/>' +
      '</horizontal>' +
      '<horizontal gravity="center_vertical" paddingTop="6">' +
        '<TextView id="qMode" text="?" textSize="11" textColor="#FFD54F" padding="6" bg="#33FFFFFF" marginRight="4"/>' +
        '<TextView text="单图按钮" textSize="13" textColor="#FFFFFF" paddingRight="4"/>' +
        '<TextView id="sbModeBottom" text="底部横向" textSize="13" textColor="#FFFFFF" padding="9"/>' +
        '<TextView id="sbModeV" text="竖版自由" textSize="13" textColor="#FFFFFF" padding="9"/>' +
      '</horizontal>' +
      '<horizontal gravity="center_vertical" paddingTop="6">' +
        '<TextView id="qSize" text="?" textSize="11" textColor="#FFD54F" padding="6" bg="#33FFFFFF" marginRight="4"/>' +
        '<TextView text="按钮边长" textSize="13" textColor="#FFFFFF" paddingRight="4"/>' +
        '<TextView id="sbSizeM" text="－" textSize="16" textColor="#FFFFFF" padding="9"/>' +
        '<TextView id="sbSizeV" layout_width="44" text="54" textSize="12" textColor="#BDBDBD" gravity="center"/>' +
        '<TextView id="sbSizeP" text="＋" textSize="16" textColor="#FFFFFF" padding="9"/>' +
      '</horizontal>' +
      '<horizontal gravity="center_vertical" paddingTop="6">' +
        '<TextView id="qThumb" text="?" textSize="11" textColor="#FFD54F" padding="6" bg="#33FFFFFF" marginRight="4"/>' +
        '<TextView text="缩略缓存" textSize="13" textColor="#FFFFFF" paddingRight="4"/>' +
        '<TextView id="thumbInfo" layout_width="0" layout_weight="1" text="正在统计…" textSize="11" textColor="#BDBDBD" singleLine="true" ellipsize="end"/>' +
        '<TextView id="thumbClean" text="清无用" textSize="13" textColor="#FFD54F" padding="9" bg="#33FFFFFF" marginRight="4"/>' +
        '<TextView id="thumbClear" text="清空" textSize="13" textColor="#FF8A80" padding="9" bg="#33FFFFFF"/>' +
      '</horizontal>' +
      '<horizontal gravity="center_vertical" paddingTop="6">' +
        '<TextView id="qThumbMode" text="?" textSize="11" textColor="#FFD54F" padding="6" bg="#33FFFFFF" marginRight="4"/>' +
        '<TextView text="缩略显示" textSize="13" textColor="#FFFFFF" paddingRight="4"/>' +
        '<TextView id="tmCrop" text="截取 ✓" textSize="13" textColor="#7CFC00" padding="9" bg="#33FFFFFF"/>' +
        '<TextView id="tmFull" text="全比例" textSize="13" textColor="#FFFFFF" padding="9" bg="#33FFFFFF"/>' +
      '</horizontal>' +
      '<horizontal gravity="center_vertical" paddingTop="6">' +
        '<TextView id="parTog" text="并列只展开一个 ✓" textSize="13" textColor="#7CFC00" padding="9" bg="#33FFFFFF"/>' +
        '<TextView text="关＝并列展开多少都不自动收" textSize="10" textColor="#9E9E9E" paddingLeft="4"/>' +
      '</horizontal>' +
      '<horizontal gravity="center_vertical" paddingTop="6">' +
        '<TextView id="qEnc" text="?" textSize="11" textColor="#FFD54F" padding="6" bg="#33FFFFFF" marginRight="4"/>' +
        '<TextView id="encAuto" text="下载后自动加密 ✓" textSize="13" textColor="#7CFC00" padding="9" bg="#33FFFFFF"/>' +
      '</horizontal>' +
      '<horizontal gravity="center_vertical" paddingTop="6">' +
        '<TextView id="qEncAll" text="?" textSize="11" textColor="#FFD54F" padding="6" bg="#33FFFFFF" marginRight="4"/>' +
        '<TextView id="encAll" text="全局加密" textSize="13" textColor="#FFFFFF" padding="9" bg="#33FFFFFF" marginRight="10"/>' +
        '<TextView id="decAll" text="全局解密" textSize="13" textColor="#FF8A80" padding="9" bg="#33FFFFFF"/>' +
      '</horizontal>' +
      '<horizontal gravity="center_vertical" paddingTop="6">' +
        '<TextView id="qNewDir" text="?" textSize="11" textColor="#FFD54F" padding="6" bg="#33FFFFFF" marginRight="4"/>' +
        '<TextView id="newDir" text="＋ 新建文件夹" textSize="13" textColor="#7CFC00" padding="9" bg="#33FFFFFF"/>' +
      '</horizontal>' +
      '<TextView id="alSetClose" text="关闭" layout_width="match_parent" layout_height="40"' +
      ' marginTop="10" textSize="14" textColor="#FFFFFF" gravity="center" bg="#CC333333"/>' +
    '</vertical>' +
    '<vertical id="synPanel" layout_width="320" layout_height="wrap_content"' +
    ' layout_gravity="center" bg="#EE000000" padding="14" visibility="gone">' +
      '<TextView text="云同步" textSize="13" textColor="#FFFFFF" gravity="center"/>' +
      '<TextView id="synLine" text="线路 —" textSize="11" textColor="#7CFC00" gravity="center" paddingTop="2"/>' +
      '<TextView id="synId" text="实例号 —" textSize="12" textColor="#FFD54F" paddingTop="10"/>' +
      '<horizontal gravity="center_vertical" paddingTop="2">' +
        '<TextView id="synCopy" text="复制实例号" textSize="12" textColor="#FFFFFF" padding="8" bg="#33FFFFFF" marginRight="8"/>' +
        '<TextView id="synSetDef" text="设为默认上传机" textSize="12" textColor="#7CFC00" padding="8" bg="#33FFFFFF"/>' +
      '</horizontal>' +
      '<horizontal gravity="center_vertical" paddingTop="8">' +
        '<TextView id="qSyn" text="?" textSize="11" textColor="#FFD54F" padding="6" bg="#33FFFFFF" marginRight="4"/>' +
        '<TextView id="synOwner" text="上传权 —" textSize="12" textColor="#BDBDBD"/>' +
      '</horizontal>' +
      '<TextView id="synDiff" text="差异 —" textSize="13" textColor="#FFFFFF" paddingTop="10"/>' +
      '<horizontal gravity="center_vertical" paddingTop="4">' +
        '<TextView id="synCloudInfo" text="云端账本 —" textSize="11" textColor="#7FD4FF" layout_weight="1" singleLine="true" ellipsize="end" paddingRight="6"/>' +
        '<TextView id="synCloudBtn" text="↻云端" textSize="12" textColor="#FFD54F" padding="8" bg="#33FFFFFF"/>' +
      '</horizontal>' +
      '<horizontal gravity="center_vertical" paddingTop="4">' +
        '<TextView id="synCheck" text="快速检测" textSize="13" textColor="#FFFFFF" padding="9" bg="#33FFFFFF" layout_weight="1" gravity="center" marginRight="8"/>' +
        '<TextView id="synNow" text="快速上传" textSize="13" textColor="#7CFC00" padding="9" bg="#33FFFFFF" layout_weight="1" gravity="center"/>' +
      '</horizontal>' +
      '<horizontal gravity="center_vertical" paddingTop="6">' +
        '<TextView id="synPrec" text="精准检测" textSize="13" textColor="#FFB74D" padding="9" bg="#33FFFFFF" layout_weight="1" gravity="center" marginRight="8"/>' +
        '<TextView id="synMirror" text="精准上传" textSize="13" textColor="#FF8A80" padding="9" bg="#33FFFFFF" layout_weight="1" gravity="center"/>' +
      '</horizontal>' +
      '<horizontal gravity="center_vertical" paddingTop="6">' +
        '<TextView id="synPull" text="镜像到本地（仅备用机）" textSize="12" textColor="#FFB74D" padding="9" bg="#33FFFFFF" layout_width="match_parent" gravity="center"/>' +
      '</horizontal>' +
      '<horizontal gravity="center_vertical" paddingTop="10">' +
        '<TextView id="synAuto" text="自动同步 [关]" textSize="12" textColor="#FFFFFF" padding="8" bg="#33FFFFFF" marginRight="10"/>' +
        '<TextView text="间隔" textSize="11" textColor="#BDBDBD"/>' +
        '<TextView id="synGapM" text="－" textSize="15" textColor="#FFFFFF" padding="6"/>' +
        '<TextView id="synGapV" layout_width="52" text="300s" textSize="11" textColor="#BDBDBD" gravity="center"/>' +
        '<TextView id="synGapP" text="＋" textSize="15" textColor="#FFFFFF" padding="6"/>' +
      '</horizontal>' +
      '<horizontal gravity="center_vertical" paddingTop="2">' +
        '<TextView text="节流" textSize="11" textColor="#BDBDBD" paddingRight="6"/>' +
        '<TextView id="synThrM" text="－" textSize="15" textColor="#FFFFFF" padding="6"/>' +
        '<TextView id="synThrV" layout_width="52" text="10s" textSize="11" textColor="#BDBDBD" gravity="center"/>' +
        '<TextView id="synThrP" text="＋" textSize="15" textColor="#FFFFFF" padding="6"/>' +
        '<TextView id="synAutoHint" text="（触发后最快 10 秒一次）" textSize="10" textColor="#9E9E9E" paddingLeft="6"/>' +
      '</horizontal>' +
      '<TextView id="synLast" text="上次同步 从未" textSize="11" textColor="#9E9E9E" paddingTop="8"/>' +
      '<TextView id="synState" text="状态 空闲" textSize="12" textColor="#FFFFFF" paddingTop="4"/>' +
      '<TextView id="synClose" text="关闭" layout_width="match_parent" layout_height="40"' +
      ' marginTop="10" textSize="14" textColor="#FFFFFF" gravity="center" bg="#CC333333"/>' +
    '</vertical>' +
    '<vertical id="loadingOverlay" layout_width="match_parent" layout_height="wrap_content"' +
    ' bg="#B3000000" visibility="gone">' +
      '<TextView id="loadingText" text="" textSize="11" textColor="#FFFFFF" singleLine="true" ellipsize="end"' +
      ' paddingTop="3" paddingBottom="3" paddingLeft="8" paddingRight="8" gravity="center_vertical"/>' +
    '</vertical>' +
    '<TextView id="flashBar" layout_width="match_parent" layout_height="wrap_content"' +
    ' bg="#B3000000" visibility="gone" textSize="11" textColor="#FFFFFF" singleLine="true" ellipsize="end"' +
    ' paddingTop="3" paddingBottom="3" paddingLeft="8" paddingRight="8" gravity="center_vertical"/>' +
    // v3.43：提醒胶囊＝布局最外层最后一位（永远压在所有面板/横幅之上），
    //   叠在标题横幅正上方居中（地址栏≈40px，标题行 40~54px），半透明琥珀胶囊，到点归还。
    '<TextView id="toastCapsule" textSize="12" textColor="#FFFFFF" gravity="center"' +
    ' singleLine="true" ellipsize="end" visibility="gone"' +
    ' layout_gravity="top|center_horizontal" marginTop="38"' +
    ' paddingLeft="14" paddingRight="14" paddingTop="3" paddingBottom="3"/>' +
    '</frame>'
);
} catch (_布局错) {
    try { files.write(痕迹目录 + "/网页图片批量下载器_崩溃.txt", "ui.layout 失败：\n" + String(_布局错) + "\n" + (_布局错 && _布局错.stack ? _布局错.stack : "")); } catch (x) {}
    threads.start(function () { 让位退出(); });
}

var wv = ui.web;
var 页面就绪 = false;

try { ui.setPanel.setVisibility(8); } catch (e) {}
try { ui.pvPanel.setVisibility(8); } catch (e) {}
try { ui.gridPanel.setVisibility(8); } catch (e) {}
try { ui.singlePanel.setVisibility(8); } catch (e) {}
try { ui.loadingOverlay.setVisibility(8); } catch (e) {}
try { ui.flashBar.setVisibility(8); } catch (e) {}
try { ui.sgBar.setVisibility(8); } catch (e) {}
try { ui.alSetPanel.setVisibility(8); } catch (e) {}
try { ui.alSelBar.setVisibility(8); } catch (e) {}
try { ui.synPanel.setVisibility(8); } catch (e) {}

try {
    var _act = wv.getContext();
    _act.getWindow().getDecorView().setSaveEnabled(false);
    记日志("v1.76 系统视图存档已禁用（防退后台被杀）");
} catch (e) { 记日志("v1.76 禁视图存档失败：" + e); }

function 设网页设置(v) {
    var st = v.getSettings();
    st.setJavaScriptEnabled(true);
    st.setDomStorageEnabled(true);
    try { if (设置.伪装UA) 应用UA(v); } catch (eUA) {}
    try { if (设置.伪装UA) CookieManager.getInstance().setAcceptThirdPartyCookies(v, true); } catch (eCk) {}
    st.setUseWideViewPort(true);
    st.setLoadWithOverviewMode(true);
    st.setSupportZoom(true);
    st.setBuiltInZoomControls(false);
    st.setTextZoom(100);
    try { v.setSaveEnabled(false); } catch (e) {}
}
var 原生UA = "";
try { 原生UA = String(wv.getSettings().getUserAgentString() || ""); } catch (e) {}
设网页设置(wv);

var 缓存UA = "";
try { 缓存UA = String(wv.getSettings().getUserAgentString() || ""); } catch (e) {}

function 挂网页客户端(v) {
v.setWebViewClient(new JavaAdapter(WebViewClient, {
    shouldInterceptRequest: function (view, req) {
        return 拦截取图(req);
    },
    shouldOverrideUrlLoading: function (view, req) {
        try {
            var u = String((req && req.getUrl) ? req.getUrl() : req);
            if (!/^(https?|file):/i.test(u)) {
                记日志("已拦截自定义跳转：" + u.substring(0, 60));
                return true;   // 由我们处理＝忽略
            }
            var 主框架 = true;
            try { if (req && typeof req.isForMainFrame === "function") 主框架 = !!req.isForMainFrame(); } catch (e) {}
            if (主框架) {
                重开池 = true; 刚点了后退 = false;
                if (网页槽.length && 同视图(view, wv) && 页面就绪) { 池前进(u); return true; }
            }
        } catch (e) {}
        return false;
    },
    onPageFinished: function (view, url) {
        if (!同视图(view, wv)) return;
        页面就绪 = true;
        ui.run(function () {
            try { 隐藏遮罩(); } catch (e) {}
            try { if (!单图模式 && !相册可见) ui.rightBar.setVisibility(0); } catch (e) {}
        });
        var _u = String(url || "");
        try { if (/^https?:/i.test(_u)) 当前页 = _u; } catch (e) {}
        try { if (网页槽[当前槽]) { 网页槽[当前槽].就绪 = true; if (/^https?:/i.test(_u)) 网页槽[当前槽].u = _u; } } catch (e) {}
        if (单图待刷新) {
            单图待刷新 = false;
            记日志("单图待刷新：页面加载完成 → 自动补抓一次（把新页面的图换进来）");
            setTimeout(function () { try { 抓图(); } catch (e) {} }, 300);
        }
        if (刚点了后退) { 刚点了后退 = false; 恢复滚动位置(_u); }
        滚动位置落盘();
        var _t = "";
        try { _t = String(view.getTitle() || "").replace(/^\s+|\s+$/g, ""); } catch (e) {}
        if (_t) {
            try { for (var _si = 0; _si < 网页槽.length; _si++) if (同视图(view, 网页槽[_si].w)) { 网页槽[_si].标 = _t; break; } } catch (eSt) {}
            当前标题 = _t;
            try { 标题缓存[_u] = _t; } catch (e) {}
            try { 回填历史标题(_u, _t); } catch (e) {}
        }
        ui.run(function () {
            try { if (/^https?:/i.test(_u)) ui.urlBox.setText(_u); } catch (e) {}
            try { 刷页标题(_t); } catch (eT) {}      // v3.35：标题行同步
        });
        记日志("页面加载完成：" + _u + (_t ? ("  标题=" + _t) : ""));
        落状态("页面完成");
        记历史_导航(_u);
        if (刷新后重抓) { 刷新后重抓 = false; if (设置.主视图 === "缩") 抓图页 = ""; }
        缩略跟随();
    },
    doUpdateVisitedHistory: function (view, url, isReload) {
        if (!同视图(view, wv)) return;
        var _u = String(url || "");
        try { if (/^https?:/i.test(_u)) 当前页 = _u; } catch (e) {}
        try { ui.run(function () { ui.urlBox.setText(_u); }); } catch (e) {}
        var _t = "";
        try { _t = String(view.getTitle() || "").replace(/^\s+|\s+$/g, ""); } catch (e) {}
        if (_t) {
            try { for (var _sj = 0; _sj < 网页槽.length; _sj++) if (同视图(view, 网页槽[_sj].w)) { 网页槽[_sj].标 = _t; break; } } catch (eSu) {}
            当前标题 = _t;
            try { 标题缓存[_u] = _t; } catch (e) {}
            try { 回填历史标题(_u, _t); } catch (e) {}
        }
        try { 刷页标题(_t); } catch (eT2) {}      // v3.35：标题行同步
        记历史_导航(_u);
        缩略跟随();
    },
    onReceivedError: function (a, b, c) {
        var 主框架 = true, 码 = "", 述 = "";
        try {
            if (b && typeof b.isForMainFrame === "function") {
                主框架 = !!b.isForMainFrame();
                码 = c ? c.getErrorCode() : "";
                述 = c ? String(c.getDescription()) : "";
            } else { 码 = b; 述 = c; }
        } catch (e) {}
        if (主框架) {
            if (!同视图(a, wv)) return;
            页面就绪 = false;
            ui.run(function () { try { 隐藏遮罩(); } catch (e) {} });
            if (重开池) { 重开池 = false; 记日志("页面加载失败 → 保留原图片池（" + 全部图.length + " 张），不因错误页清池"); }
            记日志("页面错误(主框架)：" + 码 + " " + 述);
            落状态("页面错误 " + 述);
        } else {
            记日志("子资源加载失败(忽略)：" + 述);
        }
    }
}));
v.setWebChromeClient(new JavaAdapter(WebChromeClient, {
    onProgressChanged: function (view, p) {
        if (p >= 100 && 同视图(view, wv)) { 页面就绪 = true; ui.run(function () { 隐藏遮罩(); }); }
    },
    onReceivedTitle: function (view, title) {
        var tS = String(title || "").replace(/^\s+|\s+$/g, "");
        if (tS) { try { for (var _sk = 0; _sk < 网页槽.length; _sk++) if (同视图(view, 网页槽[_sk].w)) { 网页槽[_sk].标 = tS; break; } } catch (eSv) {} }
        if (!同视图(view, wv)) return;
        var t = String(title || "").replace(/^\s+|\s+$/g, "");
        if (!t) return;
        当前标题 = t;
        var u = "";
        try { u = String(view.getUrl() || ""); } catch (e) {}
        if (!/^https?:/i.test(u)) u = String(当前页 || "");
        try { 标题缓存[u] = t; } catch (e) {}
        try { 回填历史标题(u, t); } catch (e) {}
        try { 刷页标题(t); } catch (eT3) {}   // v3.40：真标题到了立刻刷标题行——和收藏同源同时刻，不再停留在站点总名
    }
}));
}

var 网页槽 = [];
var 当前槽 = 0;
var 池序 = [];
var 网页槽上限 = 3;

function 同视图(a, b) { try { return !!(a && b && a.equals(b)); } catch (e) { return false; } }
function 同步网页可见() {
    for (var i = 0; i < 网页槽.length; i++) {
        if (!网页槽[i].w) continue;
        try { 网页槽[i].w.setVisibility(i === 当前槽 ? 0 : 8); } catch (e) {}
    }
}
function 激活槽(i) {
    当前槽 = i;
    if (!网页槽[i].w) 建槽(i);
    wv = 网页槽[i].w || wv;
    if (网页槽[i].u) 当前页 = 网页槽[i].u;
    页面就绪 = !!网页槽[i].就绪;
    try {
        var _ts = String(网页槽[i].标 || "").replace(/^\s+|\s+$/g, "");
        if (!_ts && 网页槽[i].u) _ts = String(标题缓存[网页槽[i].u] || "").replace(/^\s+|\s+$/g, "");
        当前标题 = _ts;
    } catch (eTs) {}
    try { ui.urlBox.setText(String(当前页 || "")); } catch (e) {}
    try { 刷页标题(_ts); } catch (eTt) {}   // v3.40：换槽也同步标题行，别留上一个槽的旧标题
    同步网页可见();
}
function 池前进(u) {
    var 目 = -1;
    for (var i = 0; i < 网页槽.length; i++) if (池序.indexOf(i) < 0) { 目 = i; break; }
    if (目 < 0) { 目 = 池序.shift(); 记日志("页面池满3，挤掉最旧：" + String(网页槽[目].u || "").substring(0, 56)); }
    网页槽[目].u = u; 网页槽[目].就绪 = false; 网页槽[目].标 = "";
    var k = 池序.indexOf(目); if (k >= 0) 池序.splice(k, 1);
    激活槽(目);
    池序.push(目);
    刚点了后退 = false;
    try { 网页槽[目].w.loadUrl(u); } catch (e) { 隐藏遮罩(); toast("打开失败：" + e); }
    记日志("前进[槽" + 目 + "/池" + 池序.length + "]：" + String(u).substring(0, 56));
}
function 池后退() {
    if (池序.length <= 1) return false;
    var 目 = 池序[池序.length - 2];
    var s = 网页槽[目];
    if (!s.u || String(s.u) === "about:blank") return false;
    池序.pop();
    激活槽(目);
    刚点了后退 = false;   // 池切换不重载，位置原样，无需恢复滚动
    记日志("后退[槽" + 目 + "/池" + 池序.length + "]：" + String(s.u).substring(0, 56) + "（免重载秒回）");
    落状态("后退(池切换)");
    return true;
}
function 建槽(i) {
    if (网页槽[i] && 网页槽[i].w) return 网页槽[i].w;
    try {
        var nw = new android.webkit.WebView(activity);
        nw.setLayoutParams(new android.widget.FrameLayout.LayoutParams(-1, -1));
        nw.setVisibility(android.view.View.GONE);
        var fm = ui.web.getParent();
        fm.addView(nw);
        网页槽[i].w = nw;
        设网页设置(nw);
        挂网页客户端(nw);
        try { 挂网页长按(nw); } catch (eLp) {}
        try { if (设置.伪装UA) { 应用UA(nw); CookieManager.getInstance().setAcceptThirdPartyCookies(nw, true); } } catch (eUA) {}
        记日志("懒建备用槽" + (i + 1) + "（首次用到）");
        return nw;
    } catch (eB) { 记日志("建槽" + i + "失败：" + eB); return null; }
}
网页槽 = [
    { w: wv, u: "", 就绪: false },
    { w: null, u: "", 就绪: false },
    { w: null, u: "", 就绪: false }
];
池序 = [0];
同步网页可见();

//   做法：
var 滚动位置表 = {};
var 刚点了后退 = false;
var 滚动位置上限 = 60;

function 记滚动位置(u, y, di) {
    try {
        if (/^https?:/i.test(u || "")) {
            var d = (typeof di === "number" && !isNaN(di) && di >= 0) ? di : -1;
            滚动位置表[u] = { y: (typeof y === "number" ? y : 0), di: d };
        }
    } catch (e) {}
}
function 滚动位置落盘() {
    try {
        var 列 = [];
        for (var k in 滚动位置表) {
            var e = 滚动位置表[k];
            if (e && typeof e === "object") 列.push({ u: k, y: e.y, di: e.di });
            else 列.push({ u: k, y: e, di: -1 });   // 兼容旧数字格式
        }
        设置.滚动位置 = 列.slice(0, 滚动位置上限);
        存设置();
    } catch (e) {}
}
function 滚动位置读盘() {
    try {
        var 列 = 设置.滚动位置 || [];
        for (var i = 0; i < 列.length && i < 滚动位置上限; i++) {
            var it = 列[i];
            if (it && it.u) {
                if (typeof it === "object" && typeof it.y !== "undefined")
                    滚动位置表[String(it.u)] = { y: Number(it.y) || 0, di: (typeof it.di === "number" ? it.di : -1) };
                else 滚动位置表[String(it.u)] = { y: Number(it) || 0, di: -1 };
            }
        }
    } catch (e) {}
}
var 上次记账日志 = 0;
threads.start(function () {
    while (true) {
        try { sleep(800); } catch (e) { return; }
        if (线程该死()) return;   // v3.44：引擎不在册/已收摊就退，别当僵尸
        try {
            if (!页面就绪) continue;
            ui.run(function () {
                try {
                    var u = String(wv.getUrl() || "");
                    if (!/^https?:/i.test(u)) return;
                    if (u !== String(当前页 || "")) return;   // 导航中，跳过这次采样
                    var y = 0;
                    try { y = wv.getScrollY(); } catch (e) {}
                    var u0 = u, y0 = y;
                    网页首图(function (s) {
                        try {
                            if (String(wv.getUrl() || "") !== u0) return;   // 回调落地时已跳页 → 丢弃
                            var di = (s === "" || s == null) ? -1 : parseInt(s, 10);
                            if (isNaN(di)) di = -1;
                            if (di < 0 && y0 <= 0) return;    // 既没锚点也没滚过，不用记
                            var 旧 = 滚动位置表[u0];
                            var 旧di = (旧 && typeof 旧 === "object") ? 旧.di : -9;
                            滚动位置表[u0] = { y: y0, di: di };
                            var now = Date.now();
                            if (di !== 旧di && now - 上次记账日志 > 3000) {
                                上次记账日志 = now;
                                记日志("记账[" + u0.substring(0, 46) + "] y=" + y0 + " 图#" + di);
                            }
                        } catch (e) {}
                    });
                } catch (e) {}
            });
        } catch (e) { return; }
    }
});
function 恢复滚动位置(u) {
    var e0 = 滚动位置表[u];
    var 短u = String(u || "").substring(0, 46);
    if (!e0) { 记日志("后退恢复[" + 短u + "]：无记账（整个浏览期没采到过锚点）"); return; }
    var 目标di = (typeof e0 === "object" && typeof e0.di === "number") ? e0.di : -1;
    var 目标y = (typeof e0 === "object" && typeof e0.y === "number") ? e0.y : ((typeof e0 === "number") ? e0 : 0);
    if (目标di < 0 && 目标y <= 0) { 记日志("后退恢复[" + 短u + "]：记账是顶(0)，不用动"); return; }
    记日志("后退恢复[" + 短u + "]：目标 y=" + 目标y + " 图#" + 目标di);
    threads.start(function () {
        for (var i = 1; i <= 12; i++) {
            try { sleep(450); } catch (e) { return; }
            var 同页 = false;
            try {
                ui.run(function () { try { 同页 = (String(wv.getUrl() || "") === u); } catch (e) {} });
            } catch (e) { return; }
            if (!同页) { 记日志("后退恢复：期间又跳页，中止"); return; }
            if (目标di >= 0) {
                var 盒 = { s: "" };
                网页滚到DOM(目标di, function (s) { 盒.s = String(s || ""); });
                for (var j = 0; j < 10 && 盒.s === ""; j++) { try { sleep(100); } catch (e) { return; } }
                var r = 盒.s;
                if (r.charAt(0) === "1") { 记日志("后退恢复：滚回图#" + 目标di + " 成功（第" + i + "探）"); return; }
                if (i >= 12) { 记日志("后退恢复：12探未中，最后回值=" + r); return; }
            } else {
                var 探 = { 高: 0, 可见: 0 };
                try {
                    ui.run(function () {
                        try { 探.高 = Math.floor(wv.getContentHeight() * wv.getScale()); } catch (e) {}
                        try { 探.可见 = wv.getHeight(); } catch (e) {}
                    });
                } catch (e) { return; }
                if (探.高 > 0 && (探.高 - 探.可见) >= 目标y) {
                    ui.run(function () { try { wv.scrollTo(0, 目标y); 记日志("后退恢复(仅y)：" + 目标y); } catch (e) {} });
                    return;
                }
                if (i >= 12) {
                    ui.run(function () { try { wv.scrollTo(0, 目标y); 记日志("后退恢复(仅y·截短)：" + 目标y); } catch (e) {} });
                    return;
                }
            }
        }
    });
}

function 显示遮罩(文字) {
    ui.run(function () {
        try { ui.loadingOverlay.setVisibility(0); if (文字) ui.loadingText.setText(文字); } catch (e) {}
    });
}
function 隐藏遮罩() { try { ui.loadingOverlay.setVisibility(8); } catch (e) {} }

var 闪条代 = 0, 上次闪文 = "", 上次闪时 = 0;
function 顶条闪(文字) {
    var 文 = String(文字 == null ? "" : 文字);
    var 现 = Date.now();
    if (文 === 上次闪文 && (现 - 上次闪时) < 1200) return;   // 去重：同文 1.2 秒内只闪一次
    上次闪文 = 文; 上次闪时 = 现;
    var 代 = ++闪条代;
    ui.run(function () {
        try { ui.flashBar.setText(文); ui.flashBar.setVisibility(0); } catch (e) {}
    });
    threads.start(function () {
        try { sleep(1000); } catch (e) { return; }
        if (代 === 闪条代) ui.run(function () { try { ui.flashBar.setVisibility(8); } catch (e) {} });
    });
}
function toast(文字) {
    try { 顶条闪(文字); } catch (e) {}
}

function 单张下载(url) {
    threads.start(function () {
        var 批目录 = 相册目录();
        try { files.ensureDir(批目录 + "/"); } catch (e) {}
        var 名 = 换成fox名(下一前缀() + "_" + 取文件名({ u: url }));
        var 路径 = 防覆盖(批目录, 名);
        显示遮罩("正在下载这张图…");
        try {
            var r = http.get(url, { headers: 选头(url) });
            var b = r.body.bytes();
            if (r.statusCode !== 200) throw new Error("HTTP " + r.statusCode);
            if (!落盘加密图(路径, b)) throw new Error("加密落盘失败（见日志）");
            try { media.scanFile(路径); } catch (e) {}
            记日志("长按保存成功：" + 名 + " " + b.length + "B → " + 批目录);
            隐藏遮罩();
            toast("已保存：" + 名);
        } catch (e) {
            隐藏遮罩();
            记日志("长按保存失败：" + e);
            toast("下载失败：" + e);
        }
    });
}
function 按URL找索引(u) {
    if (!u) return -1;
    var i;
    for (i = 0; i < 列表.length; i++) if (列表[i].u === u) return i;
    var 名 = 从URL取显示名(u);
    for (i = 0; i < 列表.length; i++) if (从URL取显示名(列表[i].u) === 名) return i;
    return -1;
}
function 从图进单图(u) {
    var k = 按URL找索引(u);
    if (k >= 0) { 记日志("长按图片→从第 " + (k + 1) + " 张进单图：" + 从URL取显示名(u)); 进入单图(k); return; }
    var 现页 = "";
    try { 现页 = String(wv.getUrl() || ""); } catch (e) {}
    var 会重抓 = (!列表.length) || (抓图页 && 现页 && /^https?:/i.test(现页) && 现页 !== 抓图页);
    if (会重抓) {
        待定位URL = String(u || "");
        记日志("长按图片→已抓列表里没这张，先自动抓图再按地址定位：" + u);
        进入单图();
    } else {
        记日志("长按图片→已抓列表里没这张（可能被尺寸筛选掉），改从第 1 张进：" + u);
        toast("这张没在已抓列表里（网页占位缩略图 / 被尺寸筛选掉），从第 1 张开始");
        进入单图();
    }
}
var 弹菜单上次刻 = 0, 弹菜单上次URL = "";
function 弹图片菜单(url, i, src) {
    var now = Date.now();
    if (now - 弹菜单上次刻 < 1000 && String(url) === 弹菜单上次URL) {
        记日志("弹菜单去重：1 秒内重复（来源=" + (src || "?") + "），拦掉第二次 " + String(url).substring(0, 80));
        return;
    }
    弹菜单上次刻 = now; 弹菜单上次URL = String(url);
    记日志("弹图片菜单 来源=" + (src || "?") + " i=" + i + " " + String(url).substring(0, 90));
    threads.start(function () {
        var 有格 = (i >= 0 && i < 列表.length);
        var 项 = ["▶ 进入单图模式（从这张开始）", "⬇ 下载这张图片", "📋 复制图片地址", "🌐 用系统浏览器打开"];
        if (有格) 项.push(选中[i] ? "✓ 取消勾选" : "○ 勾选这张");   // 缩略网格特有（单击已改成进单图）
        项.push("取消");
        var 头;
        if (有格) {
            var it = 列表[i] || {};
            var 尺 = (it.w && it.h) ? (it.w + "x" + it.h) : "尺寸?";
            头 = "第 " + (i + 1) + " / " + 列表.length + " 张   " + 尺 + "\n" + 从URL取显示名(url);
        } else {
            头 = "图片：" + 从URL取显示名(url);
        }
        var k = dialogs.select(头, 项);
        if (k === 0) { if (有格) 进入单图(i); else 从图进单图(url); }
        else if (k === 1) 单张下载(url);
        else if (k === 2) { setClip(url); toast("已复制图片地址"); }
        else if (k === 3) { try { app.openUrl(url); } catch (e) { toast("打不开：" + e); } }
        else if (k === 4 && 有格) 切换勾选(i);
    });
}
function 长按图片菜单(url) { 弹图片菜单(url, -1, "网页"); }
var 按下X = 0, 按下Y = 0;

function 取按下处的图(w, cb) {
    try {
        var loc = java.lang.reflect.Array.newInstance(java.lang.Integer.TYPE, 2);
        w.getLocationOnScreen(loc);
        var 密 = context.getResources().getDisplayMetrics().density;
        var cx = (按下X - loc[0]) / 密, cy = (按下Y - loc[1]) / 密;
        var js = "(function(){var x=" + cx + ",y=" + cy + ";" +
                 "function ok(s){return (s&&String(s).indexOf('data:')!==0)?String(s):'';}" +
                 "function U(e){return ok(e.currentSrc||e.src||e.getAttribute('data-src')||e.getAttribute('data-original')||'');}" +
                 "var e=document.elementFromPoint(x,y),i,u='';" +
                 "for(i=0;i<6&&e;i++){ if(e.tagName==='IMG'){ u=U(e); if(u) return u; } e=e.parentElement; }" +
                 "var a=document.querySelectorAll('img'),bd=1e9;" +
                 "for(i=0;i<a.length;i++){var r=a[i].getBoundingClientRect();" +
                 "if(r.width<=0||r.height<=0) continue;" +
                 "if(x>=r.left-8&&x<=r.right+8&&y>=r.top-8&&y<=r.bottom+8){" +
                 "var s=U(a[i]); if(!s) continue;" +
                 "var d=Math.abs((r.left+r.right)/2-x)+Math.abs((r.top+r.bottom)/2-y);" +
                 "if(d<bd){bd=d;u=s;}}}return u;})()";
        w.evaluateJavascript(js, new JavaAdapter(ValueCallback, {
            onReceiveValue: function (v) {
                var s = String(v == null ? "" : v);
                try { s = String(JSON.parse(s)); } catch (e) {}
                s = (s === "null") ? "" : s;
                记日志("长按的是占位图 → 按坐标找真图：" + (s ? s.substring(0, 110) : "(没找到，可能整块本来就是占位缩略图)"));
                cb(s);
            }
        }));
    } catch (e) { 记日志("取按下处的图失败：" + e); cb(""); }
}

function 挂网页长按(v) {
    try {
        v.setOnTouchListener(new JavaAdapter(android.view.View.OnTouchListener, {
            onTouch: function (vv, ev) {
                try { if (ev.getActionMasked() === 0) { 按下X = ev.getRawX(); 按下Y = ev.getRawY(); } } catch (e) {}
                return false;   // 不消费事件 → 网页照常滚动/点击
            }
        }));
    } catch (e) { 记日志("触点监听挂载失败：" + e); }
    try {
        v.setLongClickable(true);
        v.setOnLongClickListener(new JavaAdapter(android.view.View.OnLongClickListener, {
            onLongClick: function (vv) {
                try {
                    try { if (ui.gridPanel.getVisibility() === 0) return false; } catch (e2) {}   // 缩略模式：网格的事，网页不插手
                    var r = v.getHitTestResult();
                    var t = r ? r.getType() : 0;
                    if (t === android.webkit.WebView.HitTestResult.IMAGE_TYPE ||
                        t === android.webkit.WebView.HitTestResult.SRC_IMAGE_ANCHOR_TYPE) {
                        var u = String(r.getExtra() || "");
                        if (/^data:/i.test(u)) {
                            取按下处的图(v, function (真) { 长按图片菜单(真 || u); });
                            return true;
                        }
                        if (u) { 长按图片菜单(u); return true; }
                    }
                } catch (e) { 记日志("长按处理异常：" + e); }
                return false;
            }
        }));
    } catch (e) { 记日志("长按菜单挂载失败：" + e); }
}
try { for (var _i = 0; _i < 网页槽.length; _i++) { if (!网页槽[_i].w) continue; 挂网页长按(网页槽[_i].w); } } catch (e) { 记日志("三槽长按挂载失败：" + e); }

function 规范化(url) {
    url = String(url || "").replace(/^\s+|\s+$/g, "");
    if (!url) return "";
    if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(url)) url = "https://" + url;
    return url;
}
function 打开(url) {
    var u = 规范化(url);
    if (!u) { toast("网址为空"); return; }
    记历史(u);
    重开池 = true;
    显示遮罩("正在打开…");
    记日志("打开：" + u);
    池前进(u);
}
var 当前页 = "";

var 刷新后重抓 = false;
function 刷新页() {
    var u = ""; try { u = String(wv.getUrl() || ""); } catch (e) {}
    if (!/^https?:/i.test(u)) u = 当前页;
    if (!/^https?:/i.test(u)) { toast("还没有打开网页"); return; }
    记日志("刷新页面：" + u);
    刷新后重抓 = (设置.主视图 === "缩");    // 缩略模式：重载完以同址重抓、刷新网格
    页面就绪 = false;
    显示遮罩("正在刷新…");
    try { wv.reload(); } catch (e) { 隐藏遮罩(); toast("刷新失败：" + e); }
}

function 读剪贴板() {
    try {
        var cm = context.getSystemService(android.content.Context.CLIPBOARD_SERVICE);
        if (!cm) return "";
        var clip = cm.getPrimaryClip();
        if (!clip || clip.getItemCount() <= 0) return "";
        var it = clip.getItemAt(0);
        var t = it ? it.getText() : null;
        return t == null ? "" : String(t);
    } catch (e) { 记日志("读剪贴板失败：" + e); return ""; }
}
function 是网址(s) {
    s = String(s || "").replace(/^\s+|\s+$/g, "");
    if (!s || /\s/.test(s)) return false;
    if (/^https?:\/\/[^\s]+$/i.test(s)) return true;                                  // 带协议头的
    if (/^[a-zA-Z0-9][a-zA-Z0-9.-]*\.[a-zA-Z]{2,}(:\d+)?([\/?#].*)?$/.test(s)) return true;   // 裸域名（foo.com/xxx）
    return false;
}
function 记历史(u, t) {
    try {
        u = String(u || "").replace(/^\s+|\s+$/g, "");
        if (!u) return;
        t = String(t || "");
        if (!t) { try { t = String(标题缓存[u] || ""); } catch (e) {} }
        var 老 = 设置.历史URL || [], 新 = [], 旧标题 = "";
        for (var i = 0; i < 老.length; i++) {
            var e = 老[i];
            var eu = (typeof e === "string") ? e : (e && e.u ? e.u : "");
            var et = (typeof e === "string") ? "" : ((e && e.t) ? e.t : "");
            if (!eu) continue;
            if (eu === u) { if (et) 旧标题 = et; continue; }
            新.push({ u: eu, t: et });
        }
        新.unshift({ u: u, t: t || 旧标题 || "" });
        if (新.length > 10) 新 = 新.slice(0, 10);
        设置.历史URL = 新;
        存设置();
    } catch (e) {}
}
function 历史首条() {
    var a = 设置.历史URL || [], e = a[0];
    if (!e) return "";
    return (typeof e === "string") ? e : (e && e.u ? e.u : "");
}
function 回填历史标题(u, t) {
    u = String(u || "").replace(/^\s+|\s+$/g, "");
    t = String(t || "").replace(/^\s+|\s+$/g, "");
    if (!u || !t) return;
    var 列 = 设置.历史URL || [], 改 = false;
    for (var i = 0; i < 列.length; i++) {
        var e = 列[i];
        if (!e) continue;
        var eu = (typeof e === "string") ? e : e.u;
        if (eu === u) {
            if (typeof e === "string") { 列[i] = { u: u, t: t }; 改 = true; }
            else if (e.t !== t) { e.t = t; 改 = true; }
            break;
        }
    }
    if (改) { 设置.历史URL = 列; 存设置(); }
}
var 标题缓存 = {};
var 导航历史计时 = null, 导航历史待 = "";
function 记历史_导航(u) {
    u = String(u || "").replace(/^\s+|\s+$/g, "");
    if (!/^https?:/i.test(u)) return;
    if (u === 历史首条()) return;   // 已经是最新那条 → 不必再记
    导航历史待 = u;
    if (导航历史计时) { try { clearTimeout(导航历史计时); } catch (e) {} }
    导航历史计时 = setTimeout(function () {
        导航历史计时 = null;
        var x = 导航历史待; 导航历史待 = "";
        if (!x) return;
        if (x === 历史首条()) return;
        记日志("历史（自动访问）：" + String(x).substring(0, 90));
        记历史(x);
    }, 900);
}
// 弹"最近打开（浏览记录）"列表，选一条重开
function 选历史() {
    var 列 = (设置.历史URL || []).slice(0, 10);
    if (!列.length) { toast("还没有打开记录"); return; }
    弹网址列表("最近打开 · 浏览记录", 列, null);
}
function 弹网址列表(标题, 列, 长按删, 点菜单, 说明钮) {
    ui.run(function () {
        try {
            var act = (typeof activity !== "undefined" && activity) ? activity : context;
            var 密 = 1;
            try { 密 = act.getResources().getDisplayMetrics().density || 1; } catch (e) {}
            function dp(v) { return Math.round(v * 密); }
            var b = new android.app.AlertDialog.Builder(act);
            b.setTitle(标题);
            var sv = new android.widget.ScrollView(act);
            var ll = new android.widget.LinearLayout(act);
            ll.setOrientation(android.widget.LinearLayout.VERTICAL);
            for (var i = 0; i < 列.length; i++) {
                (function (idx, 项) {
                    var u = String(项 && 项.u ? 项.u : (项 || ""));
                    var t = String(项 && 项.t ? 项.t : "");
                    if (项 && 项.顶) t = "📌 " + t;
                    var tv = new android.widget.TextView(act);
                    tv.setText(t ? (t + "\n" + u) : u);
                    tv.setTextSize(14);
                    tv.setTextColor(android.graphics.Color.parseColor("#222222"));
                    tv.setMaxLines(2);
                    tv.setEllipsize(android.text.TextUtils.TruncateAt.END);
                    // v3.49：行间留白压到最小，靠下面的分隔线区分（原上下各 13dp → 2dp）
                    tv.setIncludeFontPadding(false);
                    tv.setPadding(dp(14), dp(2), dp(14), dp(2));
                    tv.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
                        onClick: function (v) {
                            try { 弹.dismiss(); } catch (e) {}
                            if (点菜单) {
                                try { 点菜单(idx); } catch (e2) { 记日志("条目菜单回调失败：" + e2); }
                                return;
                            }
                            try { ui.urlBox.setText(u); } catch (e) {}
                            打开(u);
                        }
                    }));
                    if (长按删) {
                        tv.setOnLongClickListener(new JavaAdapter(android.view.View.OnLongClickListener, {
                            onLongClick: function (v) {
                                try { 弹.dismiss(); } catch (e) {}
                                try { 长按删(idx); } catch (e) {}
                                return true;
                            }
                        }));
                    }
                    ll.addView(tv, new android.widget.LinearLayout.LayoutParams(-1, -2));
                    var 线 = new android.view.View(act);
                    线.setBackgroundColor(android.graphics.Color.parseColor("#22000000"));
                    ll.addView(线, new android.widget.LinearLayout.LayoutParams(-1, 1));
                })(i, 列[i]);
            }
            sv.addView(ll, new android.widget.FrameLayout.LayoutParams(-1, -2));
            b.setView(sv);
            if (说明钮) b.setNeutralButton("说明", new JavaAdapter(android.content.DialogInterface.OnClickListener, {
                onClick: function (d2, w2) { try { 说明钮(); } catch (e3) { 记日志("列表说明钮失败：" + e3); } }
            }));
            b.setNegativeButton("取消", null);
            var 弹 = b.show();
        } catch (e) { 记日志("列表对话框失败：" + e); toast("打开列表失败：" + e); }
    });
}

var 胶囊还原 = null;     // v3.42：胶囊提醒的归还定时器（非空=占用中）
var 胶囊底就绪 = false;  // 胶囊半透明圆角底只初始化一次
function 胶囊提示(文) {
    ui.run(function () {
        try {
            // v3.42：相册面板是全屏黑底，会把网页侧标题行盖住——
            //   网页侧 toastCapsule + 相册顶栏 alCapsule 两枚胶囊同时点亮，
            //   哪个面板在屏幕上就看见哪个；到点 1.6 秒一起归还，不碍标题主任务。
            var 表 = [];
            try { if (typeof ui !== "undefined" && ui.toastCapsule) 表.push(ui.toastCapsule); } catch (eA) {}
            try { if (typeof ui !== "undefined" && ui.alCapsule) 表.push(ui.alCapsule); } catch (eB) {}
            if (!表.length) { toast(文); return; }
            if (!胶囊底就绪) {
                for (var i = 0; i < 表.length; i++) {
                    var 底 = new android.graphics.drawable.GradientDrawable();
                    底.setCornerRadius(18);
                    底.setColor(0xBFE07A00);              // 琥珀 75% 不透明圆角底（够醒目又透出标题）
                    表[i].setBackgroundDrawable(底);
                }
                胶囊底就绪 = true;
            }
            if (胶囊还原) { try { clearTimeout(胶囊还原); } catch (e0) {} }
            var 亮 = 0;
            for (var j = 0; j < 表.length; j++) {
                try {
                    表[j].setText(String(文));
                    表[j].setVisibility(android.view.View.VISIBLE);
                    亮++;
                } catch (e1) {}
            }
            try { 记日志("胶囊提示：「" + 文 + "」点亮 " + 亮 + "/" + 表.length); } catch (eL) {}
            胶囊还原 = setTimeout(function () {
                胶囊还原 = null;
                for (var k = 0; k < 表.length; k++) { try { 表[k].setVisibility(android.view.View.GONE); } catch (e2) {} }
            }, 1600);
        } catch (e) { try { toast(文); } catch (e2) {} }
    });
}

function 是收藏(u) {
    u = String(u || "");
    var 列 = 设置.收藏 || [];
    for (var i = 0; i < 列.length; i++) if (列[i] && 列[i].u === u) return true;
    return false;
}
function 当前网址() {
    var u = String(当前页 || "");
    try { var w = String(wv.getUrl() || ""); if (/^https?:/i.test(w)) u = w; } catch (e) {}
    return u;
}
// v3.35：把当前页标题刷到地址栏下方的标题行（=长按收藏会保存的那个名字）
function 刷页标题(t) {
    ui.run(function () {
        try {
            var s = String(t || 当前标题 || "");
            if (s.length > 60) s = s.substring(0, 60) + "…";
            ui.pageTitle.setText(s);
        } catch (e) {}
    });
}
function 切换收藏() {
    var u = 当前网址();
    if (!/^https?:/i.test(u)) { toast("当前没有可收藏的网页"); return; }
    var 列 = (设置.收藏 || []).slice(), 新 = [];
    if (是收藏(u)) {
        for (var i = 0; i < 列.length; i++) if (!(列[i] && 列[i].u === u)) 新.push(列[i]);
        设置.收藏 = 新; 存设置();
        记日志("已取消收藏：" + u);
        胶囊提示("已取消收藏");
    } else {
        var t = "";
        try { t = String(wv.getTitle() || "").replace(/^\s+|\s+$/g, ""); } catch (e) {}
        if (!t) t = String(当前标题 || "");
        if (!t) { try { t = String(标题缓存[u] || ""); } catch (e) {} }
        列.unshift({ u: u, t: t });
        if (列.length > 100) 列 = 列.slice(0, 100);
        设置.收藏 = 列; 存设置();
        记日志("已收藏：" + (t || u));
        胶囊提示("收藏成功");
    }
    落状态("收藏变更");
}
function 删网址收藏(u) {
    var 剩 = [];
    for (var i = 0; i < (设置.收藏 || []).length; i++) if (设置.收藏[i] && 设置.收藏[i].u !== u) 剩.push(设置.收藏[i]);
    设置.收藏 = 剩; 存设置();
    记日志("已删除收藏：" + u);
    胶囊提示("已删除收藏");
    落状态("删收藏");
}
function 弹收藏项菜单(idx, 列) {
    var 项 = 列[idx] || {};
    var u = String(项.u || ""), t = String(项.t || "");
    ui.run(function () {
        try {
            var act = (typeof activity !== "undefined" && activity) ? activity : context;
            var 标 = t || u;
            if (标.length > 24) 标 = 标.substring(0, 24) + "…";
            var 项名 = ["打开", "重命名", 项.顶 ? "取消置顶" : "置顶", "取消收藏"];
            new android.app.AlertDialog.Builder(act)
                .setTitle(标)
                .setItems(项名, new JavaAdapter(android.content.DialogInterface.OnClickListener, {
                    onClick: function (d, which) {
                        if (which === 0) {                       // 打开：填地址栏 → 打开
                            try { ui.urlBox.setText(u); } catch (e) {}
                            打开(u);
                        } else if (which === 1) {                // 重命名：输入新标题（空串/取消＝不改）
                            dialogs.rawInput("重命名收藏", t, function (新名) {
                                新名 = String(新名 || "").replace(/^\s+|\s+$/g, "");
                                if (!新名 || 新名 === t) return;
                                for (var i = 0; i < (设置.收藏 || []).length; i++) {
                                    if (设置.收藏[i] && 设置.收藏[i].u === u) { 设置.收藏[i].t = 新名; break; }
                                }
                                存设置();
                                记日志("收藏已重命名：" + t + " → " + 新名);
                                胶囊提示("已重命名");
                                落状态("收藏改名");
                                弹收藏列表();                     // 重弹列表，立刻看到新名字
                            });
                        } else if (which === 2) {
                            for (var i2 = 0; i2 < (设置.收藏 || []).length; i2++) {
                                if (设置.收藏[i2] && 设置.收藏[i2].u === u) {
                                    if (项.顶) delete 设置.收藏[i2].顶;
                                    else 设置.收藏[i2].顶 = true;
                                    break;
                                }
                            }
                            存设置();
                            记日志("收藏置顶切换：" + u + " → " + (项.顶 ? "取消" : "置顶"));
                            胶囊提示(项.顶 ? "已取消置顶" : "已置顶");
                            落状态("收藏置顶");
                            弹收藏列表();
                        } else {                                  // 删除：删完重弹列表，列表保持可见
                            删网址收藏(u);
                            弹收藏列表();
                        }
                    }
                }))
                .setNegativeButton("取消", null)
                .show();
        } catch (e) { 记日志("收藏条目菜单失败：" + e); toast("菜单失败：" + e); }
    });
}
function 收藏说明() {
    dialogs.alert("收藏用法说明",
        "【收藏当前页】\n" +
        "· 长按地址栏 ★ 五角星（按住约半秒）＝收藏 / 取消收藏当前网页，标题行正中会有胶囊提示，1.6秒后自动消失。\n" +
        "· 点 ★ 一下＝打开收藏列表。\n" +
        "【列表里每一条】\n" +
        "· 点一下某一条＝直接打开该网址。\n" +
        "· 长按某一条＝出菜单：打开 / 重命名 / 置顶 / 取消收藏。\n" +
        "· 置顶的会带 📌 排在最前，再点一次「取消置顶」恢复。\n" +
        "【其它】\n" +
        "· 列表太长可以上下滚动。");
}
function 弹收藏列表() {
    var 原 = (设置.收藏 || []).slice(0, 200);
    var 顶 = [], 普 = [];
    for (var i = 0; i < 原.length; i++) (原[i] && 原[i].顶 ? 顶 : 普).push(原[i]);
    var 列 = 顶.concat(普);
    if (!列.length) { toast("还没有收藏（在网页上长按 ★ 即可收藏本页）"); return; }
    弹网址列表("收藏（点一条直接打开；长按出菜单）", 列, function (idx) {
        弹收藏项菜单(idx, 列);
    }, null,
        收藏说明);
}

function 智能按钮() {
    var 文 = 读剪贴板();
    if (是网址(文)) {
        var u = 规范化(文);
        try { ui.urlBox.setText(u); } catch (e) {}
        记日志("智能按钮：剪贴板是网址 → " + u);
        打开(u);
        toast("已打开剪贴板里的网址");
    } else {
        try { ui.urlBox.setText(""); } catch (e) {}
        记日志("智能按钮：剪贴板不是网址（" + (文 ? 文.substring(0, 40) : "空") + "）→ 已清空输入框");
        toast("剪贴板不是网址，已清空输入框");
    }
}

// 四、抓图：注入 JS 抠 DOM（按网页顺序）
var 取值脚本 =
    "(function(){" +
    " try{" +
    "  var seen={}, out=[];" +
    "  function add(u,w,h,a,di){" +
    "    if(!u) return; u=String(u).replace(/^\\s+|\\s+$/g,'');" +
    "    if(!u||u.indexOf('data:')===0) return;" +
    "    if(seen[u]) return; seen[u]=1;" +
    "    out.push({u:u,w:w||0,h:h||0,a:a||'',di:(di||0)});" +
    "  }" +
    "  var im=document.images||[];" +
    "  for(var i=0;i<im.length;i++){" +
    "    var e=im[i];" +
    "    var u=e.currentSrc||e.src||e.getAttribute('data-src')||e.getAttribute('data-original')||e.getAttribute('data-lazy')||'';" +
    "    var w=e.naturalWidth||0,h=e.naturalHeight||0;" +
    "    if(!w){var aw=parseInt(e.getAttribute('width'));if(aw>0)w=aw;}" +
    "    if(!h){var ah=parseInt(e.getAttribute('height'));if(ah>0)h=ah;}" +
    "    add(u,w,h,e.alt||'',i);" +
    "  }" +
    "  return JSON.stringify({ok:true,list:out,title:document.title||'',url:location.href});" +
    " }catch(err){ return JSON.stringify({ok:false,err:String(err)}); }" +
    "})()";

var 全部图 = [];      // 抓到的全部（网页顺序）
var 列表 = [];        // 过滤+排序后、真正展示/待下的
var 选中 = [];        // 与 列表 对齐
var 抓图页 = "";
var 待进单图 = null;
var 待定位URL = "";
var 重开池 = false;
function 并入池(新列) {
    var 有 = {}, i, 增 = 0;
    for (i = 0; i < 全部图.length; i++) 有[全部图[i].u] = 全部图[i];
    for (i = 0; i < 新列.length; i++) {
        var it = 新列[i];
        if (!it || !it.u) continue;
        var 旧 = 有[it.u];
        if (旧) {
            try {
                if (it.w > 0 && it.h > 0 && ((旧.w || 0) !== it.w || (旧.h || 0) !== it.h)) { 旧.w = it.w; 旧.h = it.h; }
            } catch (e) {}
            continue;
        }
        有[it.u] = it; 全部图.push(it); 增++;
    }
    return 增;
}

function 抓图() {
    if (!页面就绪) 记日志("抓图：页面还没就绪，先抓当前已加载的（v1.43 起不再拦人）");
    记日志("开始抓图…");
    ui.run(function () {
        try {
            wv.evaluateJavascript(取值脚本, new JavaAdapter(ValueCallback, {
                onReceiveValue: function (v) {
                    var o = null;
                    try { var s = JSON.parse(String(v)); o = JSON.parse(s); } catch (e) { o = null; }
                    if (!o || !o.ok) {
                        var msg = (o && o.err) ? o.err : "解析失败";
                        记日志("本次抓图没拿到（页面多半还在加载/正在跳转）：" + msg);
                        toast("页面还没出图，先用现有的看");
                        if (待进单图 !== null) {
                            var _起0 = 待进单图; 待进单图 = null; 待定位URL = "";
                            if (列表.length) { 进入单图(_起0 >= 0 ? _起0 : undefined, true); return; }
                        }
                        待进单图 = null; 待定位URL = "";
                        return;
                    }
                    var 新列 = o.list || [];
                    抓图页 = o.url || 当前页 || 抓图页;   // 记下这份列表是从哪个页面抓的
                    if (!/^https?:/i.test(String(抓图页))) {
                        重开池 = false;
                        记日志("图片池：页面还没落地（" + String(抓图页).substring(0, 40) + "）→ 本次不换池，保留原池 " + 全部图.length + " 张");
                    } else if (重开池 || !全部图.length) {
                        if (!新列.length && 全部图.length) {
                            重开池 = false;
                            记日志("图片池：本次 0 张（新页还没出图）→ 保留原池 " + 全部图.length + " 张，待页面加载完自动补抓");
                        } else {
                            重开池 = false;
                            全部图 = 新列;
                            记日志("图片池：换新 " + 全部图.length + " 张  页=" + 抓图页);
                        }
                    } else {
                        var _增 = 并入池(新列);
                        记日志("图片池：并入 " + _增 + " 张（累计 " + 全部图.length + "）  页=" + 抓图页);
                    }
                    当前标题 = o.title || "";
                    当前页 = o.url || 当前页;
                    重新计算列表();
                    启动预热();
                    if (待定位URL) {
                        var _u = 待定位URL; 待定位URL = "";
                        var _k = 按URL找索引(_u);
                        if (_k >= 0) {
                            记日志("抓完按地址定位 → 第 " + (_k + 1) + " 张");
                            待进单图 = null;
                            进入单图(_k, true);
                            return;
                        }
                        记日志("抓完仍没找到长按的那张图（可能被尺寸筛选掉）→ 改从第 1 张进");
                    }
                    if (待进单图 !== null) {
                        var _起 = 待进单图; 待进单图 = null;
                        进入单图(_起 >= 0 ? _起 : undefined, true);   // -1＝从第 1 张进
                        return;
                    }
                    ui.run(function () { 抓完显示(); });
                }
            }));
        } catch (e) { 记日志("抓图异常：" + e); }
    });
}
var 当前标题 = "";

function 通过筛选(it) {
    if (设置.最小宽 > 0 && it.w > 0 && it.w < 设置.最小宽) return false;
    if (设置.最小高 > 0 && it.h > 0 && it.h < 设置.最小高) return false;
    if (设置.最大宽 > 0 && it.w > 0 && it.w > 设置.最大宽) return false;
    if (设置.最大高 > 0 && it.h > 0 && it.h > 设置.最大高) return false;
    return true;
}
function 重新计算列表() {
    列表 = 全部图.filter(通过筛选);
    var i, idx = {};
    for (i = 0; i < 全部图.length; i++) idx[全部图[i].u] = i;
    列表.sort(function (a, b) {
        var r = 0;
        if (设置.顺序 === "宽") r = (a.w || 0) - (b.w || 0);
        else if (设置.顺序 === "高") r = (a.h || 0) - (b.h || 0);
        else if (设置.顺序 === "面积") r = (a.w * a.h) - (b.w * b.h);
        else r = (idx[a.u] || 0) - (idx[b.u] || 0);        // 网页顺序（默认）
        if (r === 0) r = (idx[a.u] || 0) - (idx[b.u] || 0); // 同键时退回网页顺序（稳定）
        return 设置.倒序 ? -r : r;
    });
    选中 = 列表.map(function () { return true; });
    if (单图模式) { try { 单图显示(Math.min(单图索引, 列表.length - 1)); } catch (e) {} }
    记日志("筛选后 " + 列表.length + " 张（顺序=" + 设置.顺序 + (设置.倒序 ? " 倒序" : "") + "）");
}

// 五、全图模式（结果面板）＝图片网格
var 色选中   = android.graphics.Color.parseColor("#7CFC00");
var 色普通   = android.graphics.Color.parseColor("#9E9E9E");
var 格底色   = android.graphics.Color.parseColor("#26FFFFFF");
var 格边选中 = android.graphics.Color.parseColor("#7CFC00");
var 格边普通 = android.graphics.Color.parseColor("#33FFFFFF");
var 网格圆角dp = 12;

var 网格 = [];
var 格宽竖px = 0, 行高竖px = 0, 行高横px = 0, 缝隙px = 0;
var 网格代 = 0, 待载 = [], 载图工已起 = false;

var 解码失败上次 = 0;
var 缩图缓存 = {}, 缩图顺序 = [], 缩图上限 = 140;
// v3.50：在屏位图改成「按对象身份记号的强引用集合」。
//   原来用 java.util.WeakHashMap：键是 Rhino 给 Bitmap 包的 JS 壳，壳一旦被 GC，
//   表里这条就没了——可真正的 Bitmap 还挂在 ImageView 上画着，于是「在屏保护」失效，
//   位图被回收后 View 再画就抛 Canvas: trying to use a recycled bitmap（老板 12-09 报的崩溃）。
//   现在用 identityHashCode 做键、只存 int 记号、不持有位图本身：位图没人用了照旧能被 GC，内存不吃亏。
var 在屏记号 = {};
var 在屏位图 = {
    put: function (bm) { try { if (bm) 在屏记号[String(java.lang.System.identityHashCode(bm))] = Date.now(); } catch (e) { } },
    containsKey: function (bm) {
        try {
            if (!bm) return false;
            var t = 在屏记号[String(java.lang.System.identityHashCode(bm))];
            return !!t && (Date.now() - t) < 3000;
        } catch (e) { return true; }
    }
};
// v3.64：引用计数——「有几个视图正显示这张图」。只有计数为 0 且过了 3 秒在途窗口，才允许回收。
//   之前两次翻车：永久登记→行池里的 ImageView 一直攥着图→永不释放→OOM；
//   只留 3 秒→显示很久的图被回收→recycled bitmap 崩溃。计数才是正解。
var 图挂数 = new java.util.IdentityHashMap();   // Bitmap -> Integer
var 视图图 = new java.util.IdentityHashMap();   // View -> Bitmap
// v3.64：贴图（UI 线程）与回收工（后台线程）会同时碰 图挂数，必须串行，别再把内部表弄坏
var 图锁 = new java.util.concurrent.locks.ReentrantLock();
function 图挂计(bm) { 图锁.lock(); try { var n = 图挂数.get(bm); return n ? Number(n) : 0; } catch (e) { return 0; } finally { 图锁.unlock(); } }
function 图挂加(bm) { 图锁.lock(); try { 图挂数.put(bm, 图挂计(bm) + 1); } catch (e) { } finally { 图锁.unlock(); } }
function 图挂减(bm) { 图锁.lock(); try { var n = 图挂计(bm); if (n <= 1) 图挂数.remove(bm); else 图挂数.put(bm, n - 1); } catch (e) { } finally { 图锁.unlock(); } }
// 统一贴图入口：换图前先把旧图的计数还回去，贴新图再记一笔
function 设图(v, bm) {
    if (!v) return;
    try { if (bm && bm.isRecycled()) bm = null; } catch (eR0) { bm = null; }   // v3.64：已回收的图绝不贴上视图（贴上必崩）
    try {
        var 旧 = 视图图.get(v);
        if (旧 && 旧 !== bm) 图挂减(旧);
        if (bm) {
            // v3.64：先记数再贴——反过来的话，贴完到记数之间有个缝，回收工正好能把这张图回收掉 → 一画就崩
            if (旧 !== bm) { 图挂加(bm); try { 视图图.put(v, bm); } catch (e1) { } }
            在屏位图.put(bm);
        }
        v.setImageBitmap(bm);
        if (!bm) { try { 视图图.remove(v); } catch (e0) { } }
    } catch (e) { try { v.setImageBitmap(bm); } catch (e2) { } }
}
// v3.87：把一棵视图树里所有 ImageView 上的图逐个摘下（走 设图 → 退引用计数）。
//   整树重建 / 虚拟板退役前必须先摘：否则这些 ImageView 会被 视图图 / 图挂数 永远攥着，
//   位图进不了回收，Java 堆每重建一次就涨一截（老板 12-10 报的「切出去再回来堆暴增」）。
function 摘图树(v) {
    if (!v) return;
    try {
        if (v instanceof android.widget.ImageView) { 设图(v, null); return; }
    } catch (e) { return; }
    try {
        if (v instanceof android.view.ViewGroup) {
            var n = v.getChildCount();
            for (var i = 0; i < n; i++) 摘图树(v.getChildAt(i));
        }
    } catch (e2) {}
}
function 图在屏(bm) {
    try { return bm && 图挂计(bm) > 0; } catch (e) { return true; }
}
// v3.27：全局共享结构互斥锁（相册位图 / 缩图缓存 / 位图回收 都走它）
//   起因：logcat 抓到 Rhino 内部表损坏（EmbeddedSlotMap.remove 的 NPE）→ 脚本直接停＝用户看到的"崩溃"。
//   两个来源：①for-in 遍历里 delete；②多线程同时改同一个 JS 对象。本版两样都治。
var 池锁 = new java.util.concurrent.locks.ReentrantLock();
function 在屏位图查(bm) {
    try { return !!bm && (图在屏(bm) || 在屏位图.containsKey(bm)); } catch (e) { return true; }   // 出错宁可不敢回收
}
// v3.53：回收改成「延迟 3 秒再回收」。
//   真凶：载图工刚解码完、ui.run 还没把图贴到格子上（就差几毫秒），UI 线程那边
//   先判定这格滚出视野 → 释放→回收；随后那条 ui.run 才跑到，把一张「已被回收的图」
//   贴到 ImageView 上 → 一画就崩 Canvas: trying to use a recycled bitmap。
//   现在先压进待回收队列，3 秒后仍不在屏才真回收，飞在半路的图一律放过。
var 待回收 = [];
function 回收位图(bm) {            // 只入队，不立刻回收
    try {
        if (!bm) return 0;
        if (bm.isRecycled()) return 0;
        if (在屏位图查(bm)) return 0;
        if (待回收.length > 4000) 待回收.shift();
        待回收.push({ bm: bm, 刻: Date.now() });
        return 1;
    } catch (e) { return 0; }
}
function 清待回收() {
    try {
        var now = Date.now(), 留 = [];
        for (var i = 0; i < 待回收.length; i++) {
            var it = 待回收[i];
            if (!it || !it.bm) continue;
            if (now - it.刻 < 3000) { 留.push(it); continue; }     // 还没过观察期 → 留着
            try {
                if (it.bm.isRecycled()) continue;
                if (在屏位图查(it.bm)) continue;                    // 已经在屏上 → 永不回收
                it.bm.recycle();
            } catch (e) { }
        }
        待回收 = 留;
        // v3.64：顺手清掉 60 秒前的在屏记号，别让这张表无限长大（v3.27 的规矩：for-in 里不许 delete，先收集）
        var 过期 = [];
        for (var k in 在屏记号) { if (now - 在屏记号[k] > 60000) 过期.push(k); }
        for (var j = 0; j < 过期.length; j++) { try { delete 在屏记号[过期[j]]; } catch (eP) { } }
    } catch (e) { }
}
threads.start(function () {
    while (true) {
        try { sleep(2000); } catch (e) { return; }
        try { 清待回收(); } catch (e2) { }
    }
});
function 记入缩图(u, bmp) {          // v3.27：缩图缓存也同锁写入（多线程并发改同一个 JS 对象会弄坏 Rhino 内部表）
    if (!u || !bmp) return;
    池锁.lock();
    try {
        if (缩图顺序.indexOf(u) < 0) 缩图顺序.push(u);
        缩图缓存[u] = bmp;
    } catch (eU0) {} finally { 池锁.unlock(); }
    清缩图缓存();
}
function 清缩图缓存() {
    池锁.lock();
    try {
        while (缩图顺序.length > 缩图上限) {
            var 老 = 缩图顺序.shift();
            if (老 && 缩图顺序.indexOf(老) < 0) {
                var bm0 = 缩图缓存[老];
                delete 缩图缓存[老];
                回收位图(bm0);
            }
        }
    } catch (e) {} finally { 池锁.unlock(); }
}

// v3.71：缩略图显示策略（老板令）
//   "截取"＝CENTER_CROP 铺满正方格（现有行为，默认）
//   "全比例"＝FIT_CENTER 整张塞进正方格，空处填折叠列表「展开夹标题」那款暗咖啡色（不是纯黑，纯黑太硬）
function 缩略图填色() { return android.graphics.Color.parseColor("#FF26341F"); }
function 缩略图缩放型() {
    return (设置.缩略显示 === "全比例")
        ? android.widget.ImageView.ScaleType.FIT_CENTER
        : android.widget.ImageView.ScaleType.CENTER_CROP;
}
function 缩略图底色() {
    return (设置.缩略显示 === "全比例") ? 缩略图填色() : android.graphics.Color.BLACK;
}
// v4.82：图片格的留白底色——同色系再深一档，和文件夹封面区分开
function 图片底色() {
    if (设置.缩略显示 !== "全比例") return android.graphics.Color.BLACK;
    try {
        var c = 缩略图填色();
        var a = android.graphics.Color.alpha(c), r = android.graphics.Color.red(c), g = android.graphics.Color.green(c), b = android.graphics.Color.blue(c);
        return android.graphics.Color.argb(a, Math.round(r * 0.7), Math.round(g * 0.7), Math.round(b * 0.7));
    } catch (e) { return 缩略图底色(); }
}
// v3.72：搬图/改名时把缩略图缓存一起挪（同盘 rename，不重新生成）
//   文件：镜像目录里那张「mtime_基名」直接改名；
//   整夹：整个镜像子目录一起搬（目标已有同名镜像目录＝合并，逐个文件挪，不覆盖）
function 缩略图跟搬(旧路, 新路, 是夹) {
    try {
        var 旧缩 = 缩略图目录(旧路), 新缩 = 缩略图目录(新路);
        if (是夹) {
            if (!旧缩 || !新缩 || 旧缩 === 新缩) return;
            try { files.ensureDir(新缩.substring(0, 新缩.lastIndexOf("/")) + "/"); } catch (e0) {}
            if (!files.exists(新缩)) {
                try { new java.io.File(旧缩).renameTo(new java.io.File(新缩)); } catch (e1) {}
            } else {
                var 列 = []; try { 列 = files.listDir(旧缩); } catch (e2) {}
                for (var i = 0; i < 列.length; i++) {
                    var a = 旧缩 + "/" + 列[i], b = 新缩 + "/" + 列[i];
                    try { if (!files.exists(b)) new java.io.File(a).renameTo(new java.io.File(b)); } catch (e3) {}
                }
            }
        } else {
            var 旧 = 缩略图精确路(旧路), 新 = 缩略图精确路(新路);
            if (!旧 || !新 || 旧 === 新) return;
            try { if (!files.exists(旧)) return; } catch (e4) { return; }
            try { files.ensureDir(新.substring(0, 新.lastIndexOf("/")) + "/"); } catch (e5) {}
            try { new java.io.File(旧).renameTo(new java.io.File(新)); } catch (e6) {}
        }
        缩图索引 = {}; 缩图索引夹文件 = {};   // 索引作废，下次现建（否则还指着老路径）
    } catch (e) {}
}
function 全图排布scaleType() {
    var m = String(设置.全图排布 || "剪裁");
    if (m === "填充") return android.widget.ImageView.ScaleType.FIT_XY;       // 拉伸铺满
    if (m === "原比例") return android.widget.ImageView.ScaleType.FIT_CENTER; // 全图可见，可留白
    return android.widget.ImageView.ScaleType.CENTER_CROP;                    // 剪裁（默认）
}
function 是横图(it) {
    var w = it.w || 0, h = it.h || 0;
    if (w > 0 && h > 0) return w >= h;   // 横图（含正方）＝整宽一行
    return false;
}
function 格背景(选) {
    var d = new android.graphics.drawable.GradientDrawable();
    d.setShape(android.graphics.drawable.GradientDrawable.RECTANGLE);
    d.setCornerRadius(网格圆角dp * 密度());
    d.setColor(格底色);
    d.setStroke(选 ? 3 : 1, 选 ? 格边选中 : 格边普通);
    return d;
}
function 造格(idx, it, 宽px, 高px, 左距px, 行, 顶px) {
    var frame = new android.widget.FrameLayout(context);
    var lp = new android.widget.LinearLayout.LayoutParams(宽px, 高px);
    lp.leftMargin = 左距px || 0;
    frame.setLayoutParams(lp);
    frame.setBackground(格背景(!!选中[idx]));
    try { frame.setClipToOutline(true); } catch (e) {}
    var img = new android.widget.ImageView(context);
    img.setLayoutParams(new android.widget.FrameLayout.LayoutParams(-1, -1));
    try { img.setScaleType(全图排布scaleType()); } catch (e) {}
    frame.addView(img);
    frame.setClickable(true);
    frame.setOnClickListener(function () { 进入单图(idx); });
    frame.setOnLongClickListener(function () { 弹出单图菜单(idx, it); return true; });   // 长按＝菜单（含勾选）
    网格.push({ frame: frame, img: img, i: idx, it: it, 行: 行, 顶: 顶px, 高: 高px, 需要: false, 代需: -1 });
    return frame;
}
function 造空位(宽px, 高px, 左距px) {
    var v = new android.widget.FrameLayout(context);
    var lp = new android.widget.LinearLayout.LayoutParams(宽px, 高px);
    lp.leftMargin = 左距px || 0;
    v.setLayoutParams(lp);
    return v;
}
function 造行(高px) {
    var row = new android.widget.LinearLayout(context);
    row.setOrientation(android.widget.LinearLayout.HORIZONTAL);
    var lp = new android.widget.LinearLayout.LayoutParams(-1, 高px);
    lp.bottomMargin = 缝隙px;
    row.setLayoutParams(lp);
    return row;
}
function 智能凑序(上限) {
    var 原序 = [];
    for (var t = 0; t < 上限; t++) 原序.push(t);
    if (!设置.智能凑竖版) return 原序;
    var N = parseInt(设置.凑竖版N, 10); if (!(N > 0)) N = 7;
    var 池 = 原序, 出 = [], 借了几张 = 0;
    while (池.length) {
        var i0 = 池.shift();
        if (是横图(列表[i0])) { 出.push(i0); continue; }   // 横图：整宽独占一行，照旧
        if (池.length && !是横图(列表[池[0]])) { 出.push(i0); 出.push(池.shift()); continue; }
        var 借 = -1, 限 = Math.min(池.length, N);
        for (var k = 0; k < 限; k++) { if (!是横图(列表[池[k]])) { 借 = k; break; } }
        if (借 >= 0) { 出.push(i0); 出.push(池[借]); 池.splice(借, 1); 借了几张++; }   // 借走 → 原位摘除
        else { 出.push(i0); }                                                          // 没人可借 → 右格留空
    }
    if (借了几张) 记日志("智能凑竖版：从下方 N=" + N + " 张内借了 " + 借了几张 + " 张竖图上来凑行");
    return 出;
}
var 列表行 = [];


// 抓完 → 按当前主视图决定展示哪一面：
function 抓完显示() {
    var 在缩略 = false;
    try { 在缩略 = (ui.gridPanel.getVisibility() === 0); } catch (e) {}
    if (在缩略 && 设置.主视图 === "缩") { 刷新缩略(true); 刷新信息(); }
    else { 刷新清单(true); }
}

//   显示它的缩略图情况。"
var 跟随计时 = null, 上次跟随刻 = 0;
function 缩略跟随() {
    if (设置.主视图 !== "缩") return;          // 只在这张面孔亮着时跟着浏览器走
    if (单图模式) return;                       // 单图模式里别打扰
    if (跟随计时) { clearTimeout(跟随计时); 跟随计时 = null; }
    跟随计时 = setTimeout(缩略跟随落锤, 1500);
}
function 缩略跟随落锤() {
    跟随计时 = null;
    if (设置.主视图 !== "缩" || 单图模式 || !页面就绪) return;
    var 现页 = ""; try { 现页 = String(wv.getUrl() || ""); } catch (e) {}
    if (!/^https?:/i.test(现页)) return;
    if (现页 === 抓图页) return;                             // 就是当前列表的来源页 → 不动
    var 等 = 3000 - (Date.now() - 上次跟随刻);
    if (等 > 0) { 跟随计时 = setTimeout(缩略跟随落锤, 等); return; }   // 冷却中 → 顺延再看
    上次跟随刻 = Date.now();
    记日志("缩略模式：监控到浏览器地址变化 → 以新地址为锚重抓：" + 现页);
    抓图();
}

//   两边互相锁定。"
var 网页首图脚本 = "(function(){try{" +
    "function ok(s){return (s&&String(s).indexOf('data:')!==0)?String(s):'';}" +
    "function U(e){return ok(e.currentSrc||e.src||e.getAttribute('data-src')||e.getAttribute('data-original')||'');}" +
    "function FX(e){var p=e;while(p&&p.nodeType===1){var ps='';try{ps=getComputedStyle(p).position;}catch(x){}" +
    "if(ps==='fixed'||ps==='sticky')return true;p=p.parentElement;}return false;}" +
    "var im=document.images||[],best='',bd=1e9;" +
    "for(var i=0;i<im.length;i++){var e=im[i],r=e.getBoundingClientRect();" +
    "if(r.width<60||r.height<60)continue;" +
    "if(r.bottom<=0)continue;" +                   // 已整个滚出上方
    "if(!U(e))continue;" +
    "if(FX(e))continue;" +                         // 固定浮层（顶部 logo/导航）不算
    "var d=Math.abs(r.top);" +                     // 顶边离视口顶最近＝正在看的第一张
    "if(d<bd){bd=d;best=''+i;}}" +
    "return best;}catch(err){return '';}})()";
function 网页滚到DOM(di, cb) {
    if (di === null || di === undefined || di < 0) return;
    var n = parseInt(di, 10); if (isNaN(n)) return;
    var js = "(function(){try{var e=document.images[" + n + "];" +
        "if(!e)return '0';" +
        "function T(){try{return e.getBoundingClientRect().top;}catch(x){return 0;}}" +
        "for(var pass=0;pass<3;pass++){" +
        "var t=T(); if(Math.abs(t)<=20) break;" +
        // ① 最近的"能滚的祖先"
        "var p=e.parentNode;" +
        "while(p&&p.nodeType===1){" +
        "var ov='';try{ov=getComputedStyle(p).overflowY;}catch(x){}" +
        "if((ov==='auto'||ov==='scroll')&&p.scrollHeight>p.clientHeight+4){" +
        "var pr=p.getBoundingClientRect(); p.scrollTop+=(T()-pr.top)-8; break;}" +
        "p=p.parentNode;}" +
        // ② 文档滚动器（最通用）
        "try{var de=document.scrollingElement||document.documentElement||document.body;" +
        "var cur=de.scrollTop||window.pageYOffset||0;" +
        "de.scrollTop=cur+T()-8;}catch(x){}" +
        "try{var de2=document.scrollingElement||document.documentElement||document.body;" +
        "window.scrollTo(0,de2.scrollTop||window.pageYOffset||0);}catch(x){}" +
        // ③ 兜底 scrollIntoView
        "if(Math.abs(T())>20){try{e.scrollIntoView(true);}catch(x){}}" +
        "}" +
        "var f=T(); return (Math.abs(f)<=24?'1':'?')+'@'+Math.round(f);" +
        "}catch(err){return 'E';}})()";
    try {
        ui.run(function () {
            try { wv.evaluateJavascript(js, new JavaAdapter(ValueCallback, {
                onReceiveValue: function (v) {
                    if (!cb) 记日志("缩略→原版：网页滚到第 " + n + " 个 <img>（" + String(v) + "）");
                    try { if (cb) cb(String(v)); } catch (e) {}
                }
            })); } catch (e) {}
        });
    } catch (e) {}
}
function 网页首图(cb) {
    var 回 = function (s) { try { cb(String(s == null ? "" : s)); } catch (e) {} };
    try {
        ui.run(function () {
            try {
                wv.evaluateJavascript(网页首图脚本, new JavaAdapter(ValueCallback, {
                    onReceiveValue: function (v) {
                        var s = String(v == null ? "" : v);
                        try { s = String(JSON.parse(s)); } catch (e) {}
                        if (s === "null") s = "";
                        回(s);
                    }
                }));
            } catch (e) { 回(""); }
        });
    } catch (e) { 回(""); }
}
function 按DOM找索引(di) {
    for (var i = 0; i < 列表.length; i++) if (列表[i] && 列表[i].di === di) return i;
    return -1;
}
function 网格首格() {
    if (!网格.length) return null;
    var sy = 0; try { sy = ui.gScroll.getScrollY(); } catch (e) {}
    var 最优 = null, bd = 1e9;
    for (var k = 0; k < 网格.length; k++) {
        var g = 网格[k], 顶 = g.顶 || 0, 底 = 顶 + (g.高 || 0);
        if (底 <= sy) continue;                     // 已整个滚出上方
        var d = Math.abs(顶 - sy);
        if (d < bd) { bd = d; 最优 = g; }
    }
    return 最优 || 网格[0];
}
var 对齐代 = 0;
function 缩略对齐到原版() {
    if (!列表.length || !网格.length) return;
    var 代 = ++对齐代;
    网页首图(function (di) {
        if (代 !== 对齐代) return;                    // 又切了一次视图 → 这次作废
        if (di === "") { 记日志("原版→缩略：网页没定位到首图，略过对齐"); return; }
        var idx = 按DOM找索引(parseInt(di, 10));
        if (idx < 0) { 记日志("原版→缩略：网页首图(<img>#" + di + ")不在已抓列表里，略过对齐"); return; }
        var 命中 = null;
        for (var k = 0; k < 网格.length; k++) if (网格[k].i === idx) { 命中 = 网格[k]; break; }
        if (!命中) return;
        var 顶 = 命中.顶 || 0;
        try { ui.gScroll.post(function () { try { ui.gScroll.scrollTo(0, 顶); 刷新可见窗口(); } catch (e) {} }); } catch (e) {}
        记日志("原版→缩略：网页正看第 " + (idx + 1) + " 张 → 网格滚到它（顶=" + 顶 + "px）");
    });
}
function 原版对齐到缩略(锚格) {
    if (!锚格) return;
    var di = (锚格.it && typeof 锚格.it.di === "number") ? 锚格.it.di : null;
    if (di === null) { 记日志("缩略→原版：这一格没记 DOM 下标（旧列表），略过对齐"); return; }
    记日志("缩略→原版：网格正看第 " + ((锚格.i || 0) + 1) + " 张 → 网页滚到它（<img>#" + di + "）");
    网页滚到DOM(di);
}

function 刷新清单(显示) {
    列表行 = [];
    var 容器 = ui.pvList;
    try { 容器.removeAllViews(); } catch (e) {}
    建原版列表(容器, Math.min(列表.length, 200));
    刷新信息();
    if (显示) { try { ui.pvPanel.setVisibility(0); } catch (e) {} try { ui.pvProgress.setText(""); } catch (e) {} }
}
function 刷新缩略(显示) {
    for (var gi = 0; gi < 网格.length; gi++) { try { 设图(网格[gi].img, null); } catch (eGG) {} }   // v3.64：整表重建前先摘图，退掉引用计数，否则旧格攥着位图永不释放
    网格 = [];
    var 容器 = ui.gList;
    try { 容器.removeAllViews(); } catch (e) {}
    var 上限 = Math.min(列表.length, 200);
    建缩略网格(容器, 智能凑序(上限));
    刷新信息();
    if (显示) {
        try { ui.gridPanel.setVisibility(0); } catch (e) {}
        启动网格载图();
    } else { 网格代++; 待载 = []; }
}
function 重刷视图() {
    if (!列表.length) { 刷新信息(); return; }
    if (设置.主视图 === "缩") 刷新缩略(true); else 刷新清单(true);
}
function 重刷网格() {
    if (设置.主视图 === "缩" && 列表.length) 刷新缩略(true);
}
function 切换主视图() { 设主视图(设置.主视图 === "缩" ? "原" : "缩"); }
function 设主视图(目标) {
    目标 = (目标 === "缩") ? "缩" : "原";
    var 转缩 = (目标 === "缩");
    var 没变 = (设置.主视图 === 目标);
    设置.主视图 = 目标;
    存设置();
    if (没变) { 应用主视图(); return; }        // 没换面 → 只重刷，不做对齐
    记日志("主视图 → " + (转缩 ? "缩略模式(图片网格)" : "原版模式(浏览器)"));
    var 锚格 = 转缩 ? null : 网格首格();
    应用主视图();
    if (转缩) 缩略对齐到原版();
    else 原版对齐到缩略(锚格);
}
function 应用主视图() {
    var 缩 = (设置.主视图 === "缩");
    try { ui.btnView.setText("缩"); } catch (e) {}
    try { ui.btnBack.setText(缩 ? "退出" : "←"); } catch (e) {}
    try { ui.pvPanel.setVisibility(8); } catch (e) {}   // 切主视图时先把"抓取清单"面板收起
    try { 同步网页可见(); } catch (e) {}
    if (缩) {
        if (列表.length) 刷新缩略(true);
        else { try { ui.gridPanel.setVisibility(0); } catch (e) {} 刷新信息(); }
        缩略跟随();
    } else {
        try { ui.gridPanel.setVisibility(8); } catch (e) {}
    }
    落状态("主视图 " + 设置.主视图);
}
function 建缩略网格(容器, 序) {
    var dm = context.getResources().getDisplayMetrics();
    var 密 = dm.density || 1;
    var 内容宽px = Math.floor(dm.widthPixels - 16 * 密 - 8);
    缝隙px = Math.round(6 * 密);
    格宽竖px = Math.floor((内容宽px - 缝隙px) / 2);
    行高竖px = 内容宽px;
    行高横px = 格宽竖px;
    var 行号 = 0, 顶 = 0, p = 0;
    while (p < 序.length) {
        var idx = 序[p], it = 列表[idx];
        if (是横图(it)) {
            var r1 = 造行(行高横px);
            r1.addView(造格(idx, it, 内容宽px, 行高横px, 0, 行号, 顶));
            容器.addView(r1); 行号++; 顶 += 行高横px + 缝隙px; p++;
        } else {
            var r2 = 造行(行高竖px);
            r2.addView(造格(idx, it, 格宽竖px, 行高竖px, 0, 行号, 顶));
            var 下 = (p + 1 < 序.length) ? 列表[序[p + 1]] : null;
            if (下 && !是横图(下)) {
                r2.addView(造格(序[p + 1], 下, 格宽竖px, 行高竖px, 缝隙px, 行号, 顶));
                p += 2;
            } else {
                r2.addView(造空位(格宽竖px, 行高竖px, 缝隙px));   // 奇数个竖图：右格留空
                p += 1;
            }
            容器.addView(r2); 行号++; 顶 += 行高竖px + 缝隙px;
        }
    }
}
function 建原版列表(容器, 上限) {
    var 密 = 1; try { 密 = context.getResources().getDisplayMetrics().density || 1; } catch (e) {}
    var 空背景 = android.graphics.Color.parseColor("#00000000");
    var 选背景 = android.graphics.Color.parseColor("#332E7D32");
    for (var idx = 0; idx < 上限; idx++) {
        (function (序号, idx, it) {
            var row = new android.widget.LinearLayout(context);
            row.setOrientation(android.widget.LinearLayout.HORIZONTAL);
            var lp = new android.widget.LinearLayout.LayoutParams(-1, -2);
            lp.bottomMargin = Math.round(2 * 密);
            row.setLayoutParams(lp);
            row.setPadding(Math.round(4 * 密), Math.round(3 * 密), Math.round(6 * 密), Math.round(3 * 密));
            row.setClickable(true);
            row.setBackgroundColor(选中[idx] ? 选背景 : 空背景);
            var chk = new android.widget.CheckBox(context);
            chk.setChecked(!!选中[idx]);
            chk.setClickable(false);
            chk.setFocusable(false);
            row.addView(chk);
            var tv = new android.widget.TextView(context);
            var 尺 = (it.w && it.h) ? (it.w + "×" + it.h) : "尺寸?";
            tv.setText(序号 + ".  " + 尺 + "   " + 从URL取显示名(it.u));
            tv.setTextSize(12);
            tv.setTextColor(android.graphics.Color.parseColor("#FFFFFF"));
            tv.setSingleLine(true);
            try { tv.setEllipsize(android.text.TextUtils.TruncateAt.END); } catch (e) {}
            var tvlp = new android.widget.LinearLayout.LayoutParams(-1, -2);
            tvlp.leftMargin = Math.round(4 * 密);
            tv.setLayoutParams(tvlp);
            row.addView(tv);
            row.setOnClickListener(function () { 切换勾选(idx); });                          // 单击＝勾选/取消（与网格一致）
            row.setOnLongClickListener(function () { 弹出单图菜单(idx, it, "清单行"); return true; });  // 长按＝菜单（可从这张进单图）
            列表行.push({ row: row, chk: chk, idx: idx, 选背景: 选背景, 空背景: 空背景 });
            容器.addView(row);
        })(idx + 1, idx, 列表[idx]);
    }
}
function 切换勾选(i) {
    选中[i] = !选中[i];
    for (var k = 0; k < 网格.length; k++) {
        if (网格[k].i === i) { try { 网格[k].frame.setBackground(格背景(!!选中[i])); } catch (e) {} }
    }
    for (var j = 0; j < 列表行.length; j++) {
        var r = 列表行[j];
        if (r.idx === i) {
            try { r.chk.setChecked(!!选中[i]); } catch (e) {}
            try { r.row.setBackgroundColor(选中[i] ? r.选背景 : r.空背景); } catch (e) {}
        }
    }
    刷新信息();
}
function 刷新全部边框() {
    for (var k = 0; k < 网格.length; k++) {
        var g = 网格[k];
        try { g.frame.setBackground(格背景(!!选中[g.i])); } catch (e) {}
    }
    for (var j = 0; j < 列表行.length; j++) {
        var r = 列表行[j];
        try { r.chk.setChecked(!!选中[r.idx]); } catch (e) {}
        try { r.row.setBackgroundColor(选中[r.idx] ? r.选背景 : r.空背景); } catch (e) {}
    }
}
function 启动网格载图() {
    网格代++;
    待载 = [];
    刷新可见窗口();
    try { ui.gScroll.post(function () { 刷新可见窗口(); }); } catch (e) {}
    if (!载图工已起) { 载图工已起 = true; 起动载图工(); }
}
function 网格视口高() {
    var h = 0;
    try { h = ui.gScroll.getHeight(); } catch (e) {}
    if (!h) { try { h = context.getResources().getDisplayMetrics().heightPixels; } catch (e) { h = 2000; } }
    return h;
}
function 刷新可见窗口() {
    var 代 = 网格代;
    var sy = 0; try { sy = ui.gScroll.getScrollY(); } catch (e) {}
    var 视口 = 网格视口高();
    if (!视口) return;
    var 上 = sy - 视口;
    var 下 = sy + 视口 * 2;
    for (var k = 0; k < 网格.length; k++) {
        var g = 网格[k];
        var 顶 = g.顶 || 0, 底 = 顶 + (g.高 || 0);
        if (底 >= 上 && 顶 <= 下) {
            if (!g.需要) { g.需要 = true; g.代需 = 代; g.空轮 = 0; g.半长 = 0; 待载.push(g); }
        } else if (g.需要) {
            g.需要 = false;
            g.有图 = 0;
            try { 设图(g.img, null); } catch (e) {}   // v3.64：走 设图 归还引用计数，不然图永远算"在屏"→回收不掉→OOM
        }
    }
}
function 起动载图工() {
    threads.start(function () {
        while (true) {
            if (线程该死()) return;   // v3.30
            try {
                if (!待载.length) {
                    try { 清半图(); } catch (eC) {}
                    if (尺寸回写需重排 && Date.now() - 尺寸回写需重排 > 1200) {
                        尺寸回写需重排 = 0;
                        ui.run(function () {
                            try {
                                重刷网格();
                                记日志("网格：解码回写真尺寸后自动重排（横竖归位）");
                            } catch (e) {}
                        });
                    }
                    sleep(220); continue;
                }
                var 代 = 网格代;
                var g = 待载.shift();
                if (!g || g.代需 !== 代 || !g.需要) continue;
                var bmp = 试载网格一图(g);
                if (代 !== 网格代) continue;
                if (bmp) {
                    g.有图 = 1;
                    ui.run(function () {
                        if (代 !== 网格代 || !g.需要) return;
                        try {
                            if (!bmp || bmp.isRecycled()) return;   // v3.53
                            设图(g.img, bmp);
                        } catch (e) {}
                    });
                    if (g.半) {
                        g.半轮 = (g.半轮 || 0) + 1;
                        if (g.半轮 <= 200 && g.代需 === 网格代 && g.需要) {
                            待载.push(g);
                            try { sleep(260); } catch (e) {}
                        }
                    } else {
                        g.空轮 = 0; g.半轮 = 0;
                    }
                } else {
                    g.空轮 = (g.空轮 || 0) + 1;
                    if (g.空轮 <= 60 && g.代需 === 网格代 && g.需要) {
                        待载.push(g);
                        try { sleep(20); } catch (e) {}
                    }
                }
            } catch (e) { if (线程该死()) return; try { sleep(120); } catch (x) { return; } }
        }
    });
}
function 补格巡线() {
    try {
        if (设置.主视图 !== "缩" || !网格.length) return;
        var 代 = 网格代, now = Date.now(), 干 = 0;
        for (var k = 0; k < 网格.length && 干 < 12; k++) {
            var g = 网格[k];
            if (!g || !g.需要 || g.有图 || !g.it || !g.it.u) continue;   // 不需要/已有图 → 跳过
            if (now - (g.巡线上次 || 0) < 2500) continue;
            g.巡线上次 = now; 干++;
            var u = g.it.u;
            var bmp = 缩图缓存[u];
            if (!bmp) {
                var b = 读本地缓存(u);
                if (!b) continue;
                bmp = 解码缩略(b, Math.max(240, 是横图(g.it) ? 行高竖px : 格宽竖px), g);
                if (!bmp) continue;
                记入缩图(u, bmp);
            }
            g.有图 = 1;
            (function (gg, bb, 我代) {
                ui.run(function () {
                    if (我代 !== 网格代 || !gg.需要) return;
                    try {
                        if (!bb || bb.isRecycled()) return;   // v3.53
                        设图(gg.img, bb);
                    } catch (e) {}
                });
            })(g, bmp, 代);
        }
    } catch (e) {}
}
threads.start(function () {          // 常驻：只在缩略网格有货要看时才真干活
    while (true) {
        if (线程该死()) return;                                // v3.29：不然被中断后 sleep 秒抛秒吞＝死循环空转
        try { sleep(1000); } catch (e) { return; }
        if (线程该死()) return;
        try { 补格巡线(); } catch (e) {}
    }
});

var 等网页版命中 = 0, 等网页版空手 = 0;
var 网格无货上次 = 0;
function 试载网格一图(g) {
    //   ② 单图同一份磁盘池子（读本地缓存）
    g.半 = 0;
    try {
        var u = g.it.u;
        var 目标宽 = Math.max(240, 是横图(g.it) ? 行高竖px : 格宽竖px);
        if (缩图缓存[u]) { 等网页版命中++; return 缩图缓存[u]; }
        var b = 读本地缓存(u);
        if (b) {
            等网页版命中++;
            var bmp = 解码缩略(b, 目标宽, g);
            if (bmp) { 记入缩图(u, bmp); }
            return bmp;
        }
        var 半 = 取半图字节(u);
        if (半 && 半.length > (g.半长 || 0) * 1.15 + 8192) {   // 攒够一截才重解（省算力）
            var pb = 解码缩略(半, 目标宽, g);
            if (pb) { g.半 = 1; g.半长 = 半.length; return pb; }
        }
        催网页版下载(u);
        等网页版空手++;
        var now = Date.now();
        if (now - 网格无货上次 > 8000) {
            网格无货上次 = now;
            记日志("缩略无货(已催网页版,等它落池)：" + String(u).substring(0, 100));
        }
        return null;
    } catch (e) {
        try {
            var now2 = Date.now();
            if (now2 - (网格取图失败上次 || 0) > 5000) {
                网格取图失败上次 = now2;
                记日志("网格取图失败(缓存未命中且联网失败,可能离线)：" + String(g.it.u).substring(0, 110) + "  " + e);
            }
        } catch (e2) {}
        return null;
    }
}
var 网格取图失败上次 = 0;
var 尺寸回写需重排 = 0;
function 解码缩略(b, 目标宽, g) {
    try {
        if (!图字节完整(b)) return null;
        var opt = new android.graphics.BitmapFactory.Options();
        opt.inJustDecodeBounds = true;
        android.graphics.BitmapFactory.decodeByteArray(b, 0, b.length, opt);
        try {
            if (g && g.it && opt.outWidth > 0 && opt.outHeight > 0 &&
                ((g.it.w || 0) !== opt.outWidth || (g.it.h || 0) !== opt.outHeight)) {
                g.it.w = opt.outWidth; g.it.h = opt.outHeight;
                if (是横图(g.it) !== (g.高 === 行高横px)) 尺寸回写需重排 = Date.now();
            }
        } catch (e2) {}
        var s = 1;
        while (opt.outWidth > 0 && opt.outWidth / s > 目标宽) s *= 2;
        var o2 = new android.graphics.BitmapFactory.Options();
        o2.inSampleSize = s;
        try { o2.inPreferredConfig = android.graphics.Bitmap.Config.RGB_565; } catch (e) {}
        return android.graphics.BitmapFactory.decodeByteArray(b, 0, b.length, o2);
    } catch (e) {
        try {
            var _s = String(e);
            if (/OutOfMemory|heap|memory/i.test(_s)) {
                缩图顺序 = []; 缩图缓存 = {};
                try { java.lang.System.gc(); } catch (eG) {}
                记日志("解码缩略 OOM → 已清空缩图缓存自救 " + _s.substring(0, 80));
            } else if (解码失败上次 === 0 || Date.now() - 解码失败上次 > 8000) {
                解码失败上次 = Date.now();
                记日志("解码缩略失败(节流8s)：" + _s.substring(0, 80));
            }
        } catch (eL) {}
        return null;
    }
}
function 弹出单图菜单(i, it, src) {
    var u = (it && it.u) || (列表[i] && 列表[i].u) || "";
    弹图片菜单(u, i, src || "缩略格");
}
function 刷新信息() {
    var n = 0;
    for (var i = 0; i < 选中.length; i++) if (选中[i]) n++;
    var 基础 = "共 " + 全部图.length + " → 符合 " + 列表.length + " → 勾选 " + n;
    try { ui.pvInfo.setText(基础 + "   (点=勾选 / 长按=菜单)"); } catch (e) {}   // 抓取清单面板
}
function 从URL取显示名(u) {
    try {
        var s = String(u).split('#')[0].split('?')[0];
        var n = s.substring(s.lastIndexOf('/') + 1);
        try { n = decodeURIComponent(n); } catch (e2) {}
        if (!n) n = s;
        if (n.length > 48) n = "…" + n.substring(n.length - 46);
        return n;
    } catch (e) { return String(u); }
}

// 六、下载
var 下载中 = false;

function 选头(url) {
    var UA = "", cookie = "";
    try { UA = String(wv.getSettings().getUserAgentString() || 缓存UA); } catch (e) { UA = 缓存UA; }
    try {
        var c1 = String(CookieManager.getInstance().getCookie(String(url || "")) || "");
        var c2 = String(CookieManager.getInstance().getCookie(当前页) || "");
        cookie = c1;
        if (c2 && c1.indexOf(c2) < 0) cookie = c1 ? (c1 + "; " + c2) : c2;
    } catch (e) {}
    var h = {};
    if (UA) h["User-Agent"] = UA;
    if (设置.带Referer && 当前页) h["Referer"] = 当前页;
    if (cookie) h["Cookie"] = cookie;
    h["Accept"] = "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8";
    h["Accept-Language"] = "zh-CN,zh;q=0.9,en;q=0.8";
    h["Sec-Fetch-Dest"] = "image";
    h["Sec-Fetch-Mode"] = "no-cors";
    h["Sec-Fetch-Site"] = "cross-site";
    return h;
}
function 猜扩展(it) {
    var u = String(it.u).split('#')[0].split('?')[0];
    var m = u.match(/\.([a-zA-Z0-9]{2,5})$/);
    if (m) return "." + m[1].toLowerCase();
    return ".jpg";
}
function 取文件名(it) {
    var u = String(it.u).split('#')[0].split('?')[0];
    var n = u.substring(u.lastIndexOf('/') + 1);
    try { n = decodeURIComponent(n); } catch (e) {}
    n = n.replace(/[\\/:*?"<>|\r\n\t]+/g, "_");
    if (!n || n === "_") n = "img";
    if (!/\.[a-zA-Z0-9]{2,5}$/.test(n)) n = n + 猜扩展(it);
    return n;
}
function 主机名(u) {
    try {
        var m = String(u).match(/^[a-zA-Z]+:\/\/([^\/]+)/);
        if (m) return m[1].replace(/[:].*$/, "").replace(/\./g, "_");
    } catch (e) {}
    return "page";
}

function 时间戳12(d) {
    try { return new java.text.SimpleDateFormat("yyMMddHHmmss").format(d); } catch (e) { return ""; }
}
var _号基秒 = 0, _号序 = 0;
function 下一前缀() {
    var now = Math.floor(Date.now() / 1000) * 1000;
    if (now > _号基秒) { _号基秒 = now; _号序 = 0; }        // 进入新的一秒 → 重新从 0 起
    if (_号序 >= 100) { _号基秒 += 1000; _号序 = 0; }        // 本秒满 100 张 → 顺延到下一秒
    var ts = 时间戳12(new java.util.Date(_号基秒));
    var 号 = _号序 * 10000;
    _号序++;
    return ts + "-" + ("000000" + 号).slice(-6);
}
function 取排序键(名) {
    var m = String(名).match(/^(\d{12})-(\d{6})_/);
    return m ? (m[1] + m[2]) : null;
}
function 是合规名(名) { return 取排序键(名) !== null; }
function 去前缀(名) { return String(名).replace(/^\d{12}-\d{6}_/, ""); }   // 不合规原样返回

function 标题安全(s) {
    var t = String(s == null ? "" : s);
    t = t.replace(/[\r\n\t]+/g, " ").replace(/[\\/:*?"<>|]+/g, "_");
    t = t.replace(/^\s+|\s+$/g, "").replace(/\s{2,}/g, " ");
    if (t.length > 60) t = t.substring(0, 60);
    return t;
}
function 找已有夹(名) {
    var 根 = 设置.目录, 列 = [], 命中 = "", 命键 = "";
    try { 列 = files.listDir(根); } catch (e) { return ""; }
    for (var i = 0; i < 列.length; i++) {
        var p = 拼路径(根, 列[i]), isD = false;
        try { isD = files.isDir(p); } catch (e) {}
        if (!isD) continue;
        if (列[i] === "_回收站") continue;                       // 回收站不是下载夹
        if (列[i] === 缩略图夹名) continue;
        var 真名 = 列[i], 键 = "";
        var m = String(列[i]).match(/^(\d{12})(?:-(\d{6}))?_(.+)$/);   // v4.68：新格式 12位-6位，兼容旧的 12位
        if (m) { 键 = m[1] + (m[2] || "000000"); 真名 = m[3]; }        // 有前缀 → 比"前缀后面的真名"
        if (真名 !== 名) continue;
        if (!命中 || 键 > 命键) { 命键 = 键; 命中 = p; }
    }
    return 命中;
}
var _夹缓存页 = "", _夹缓存路 = "";
function 相册目录() {
    if (当前页 && 当前页 === _夹缓存页 && _夹缓存路) return _夹缓存路;
    var 名 = 标题安全(当前标题);
    if (!名) { try { 名 = 主机名(当前页); } catch (e) {} }
    if (!名) 名 = "未命名";
    var 路 = 找已有夹(名);
    if (!路) 路 = 设置.目录 + "/" + 夹新前缀() + "_" + 名;   // v4.68：下载建夹＝12位-000000_名（与图片同一套编码）
    _夹缓存页 = 当前页; _夹缓存路 = 路;
    return 路;
}
function 防覆盖(目录, 名) {
    var 全 = 目录 + "/" + 名;
    try { if (!files.exists(全)) return 全; } catch (e) { return 全; }
    var m = String(名).match(/^(.*?)(\.[^.\/]+)?$/);
    var 基 = m && m[1] ? m[1] : String(名), 扩 = (m && m[2]) ? m[2] : "";
    for (var i = 1; i < 9999; i++) {
        var q = 目录 + "/" + 基 + "_" + i + 扩;
        try { if (!files.exists(q)) return q; } catch (e) { return q; }
    }
    return 目录 + "/" + 基 + "_" + Date.now() + 扩;
}

var FOX魔数 = [70, 79, 88, 70, 49];   // 'F','O','X','F','1'
function 是FOX头(b) {
    if (!b || b.length < 14) return false;
    for (var i = 0; i < 5; i++) if ((b[i] & 255) !== FOX魔数[i]) return false;
    return true;
}
function 加密字节(b) {
    try {
        var n = b.length;
        if (n < 32) return b;
        var 切 = n >> 1;             // 中点
        var out = java.util.Arrays.copyOf(b, n + 9);
        var c = java.util.Arrays.copyOf(b, n);         // 原数据备份（避免重排时自我覆盖）
        java.lang.System.arraycopy(c, 切, out, 9, n - 切);            // 后半段（含原始头部）先落
        java.lang.System.arraycopy(c, 0, out, 9 + (n - 切), 切);      // 前半段随后
        var h5 = new java.lang.String("FOXF1").getBytes("US-ASCII");
        var h4 = java.nio.ByteBuffer.allocate(4).putInt(n).array();    // 长度 4 字节，大端
        java.lang.System.arraycopy(h5, 0, out, 0, 5);
        java.lang.System.arraycopy(h4, 0, out, 5, 4);
        return out;
    } catch (e) { return b; }
}
function 解密字节(b) {
    try {
        if (!是FOX头(b)) return b;
        var n = java.nio.ByteBuffer.wrap(b, 5, 4).getInt();
        if (n <= 0 || n + 9 !== b.length) return b;
        var 切 = n >> 1, 后段长 = n - 切;
        var out = java.util.Arrays.copyOf(b, n);
        java.lang.System.arraycopy(b, 9 + 后段长, out, 0, 切);   // 前半段复位
        java.lang.System.arraycopy(b, 9, out, 切, 后段长);       // 后半段复位
        return out;
    } catch (e) { return b; }
}
function 规范夹键(相对夹) { return String(相对夹 || "").replace(/\\/g, "/").replace(/^\/+|\/+$/g, ""); }
function 夹要加密(相对夹) {
    var 键 = 规范夹键(相对夹), 表 = 设置.夹加密偏好 || {};
    while (true) {
        var v = 表[键];
        if (v === "密" || v === "明") return v === "密";
        if (!键) return !!设置.下载后加密;
        var i = 键.lastIndexOf("/");
        键 = i >= 0 ? 键.substring(0, i) : "";
    }
}
function 设夹偏好(相对夹, 值) {
    var 键 = 规范夹键(相对夹);
    if (!设置.夹加密偏好) 设置.夹加密偏好 = {};
    var 表 = 设置.夹加密偏好;
    if (键) {
        var 前缀 = 键 + "/";
        var 删偏 = [];                                  // v3.27：先收集再删
        for (var k in 表) if (k.indexOf(前缀) === 0) 删偏.push(k);
        for (var kd1 = 0; kd1 < 删偏.length; kd1++) delete 表[删偏[kd1]];
        if (值 === "密" || 值 === "明") 表[键] = 值; else delete 表[键];
    } else {
        var 删全 = [];                                  // v3.27：根夹=全表重置（先收集再删）
        for (var k2 in 表) 删全.push(k2);
        for (var kd2 = 0; kd2 < 删全.length; kd2++) delete 表[删全[kd2]];
        if (值 === "密" || 值 === "明") 表[""] = 值;
    }
    存设置();
    var 说法 = 值 === "密" ? "加密夹（现存明文图一并转加密）" : 值 === "明" ? "明文夹（现存 .fox 一并解密）" : "清除（不动现存图，之后跟上级/全局）";
    toast("夹偏好已设：" + (相对夹 || "全部") + " → " + 说法);
    记日志("夹加密偏好：" + (相对夹 || "全部") + " → " + (值 || "清除"));
}
function 根偏好值() {
    var v = "";
    try { v = (设置.夹加密偏好 || {})[""] || ""; } catch (e) {}
    if (v !== "密" && v !== "明") v = 设置.下载后加密 ? "密" : "明";
    return v;
}
function 设根偏好(值) {
    if (!设置.夹加密偏好) 设置.夹加密偏好 = {};
    if (值 === "密" || 值 === "明") 设置.夹加密偏好[""] = 值; else delete 设置.夹加密偏好[""];
    设置.下载后加密 = 值 === "密";                     // 旧开关跟着走，老设置页显示才一致
    存设置();
    记日志("全局加密偏好（根目录）：" + (值 === "密" ? "加密" : "明文"));
}
function 夹相对键(p) {
    try {
        var 根 = String(设置.目录 || "").replace(/\/+$/, "");
        var s = String(p);
        return (根 && s.indexOf(根) === 0) ? 规范夹键(s.substring(根.length)) : "";
    } catch (e) { return ""; }
}
function 收集按偏好转换(根) {
    var 待加 = [], 待解 = [];
    (function 收(d) {
        var list = []; try { list = files.listDir(d); } catch (e) { return; }
        for (var i = 0; i < list.length; i++) {
            var p = 拼路径(d, list[i]), isD = false;
            try { isD = files.isDir(p); } catch (e) {}
            if (isD) { if (末段名(p) !== 回收站名 && 末段名(p) !== 缩略图夹名) 收(p); continue; }
            if (夹要加密(夹相对键(d))) { if (需加密(p)) 待加.push(p); }
            else if (/\.fox$/i.test(p) || 头是FOX文件(p)) 待解.push(p);
        }
    })(根);
    return { 待加: 待加, 待解: 待解 };
}
function 改偏好并转换(相对, 值) {
    设夹偏好(相对, 值);
    var 根 = String(设置.目录 || "").replace(/\/+$/, "");
    var 目标夹 = 相对 ? (根 + "/" + 相对) : 根;
    偏好转换批(收集按偏好转换(目标夹));
}
function 改全局偏好并转换(值) {
    设根偏好(值);
    偏好转换批(收集按偏好转换(String(设置.目录 || "")));
}
function 偏好转换批(清单) {
    var 待加 = (清单 && 清单.待加) || [], 待解 = (清单 && 清单.待解) || [];
    var 总数 = 待加.length + 待解.length;
    if (!总数) { try { toast("现存图已经和偏好一致，不用转"); } catch (e) {} return; }
    if (加密中) { toast("正在加密/解密中…"); return; }
    加密中 = true;
    记日志("偏好转换开始：转加密 " + 待加.length + " · 转明文 " + 待解.length);
    提示加密信息("共 " + 总数 + " 个 · 按新偏好转换…");
    toast("开始转换 " + 总数 + " 张");
    var 夹时 = {};
    for (var q0 = 0; q0 < 待加.length; q0++) {
        var dp = String(待加[q0]).replace(/\/[^\/]*$/, "");
        if (dp && !(dp in 夹时)) { try { 夹时[dp] = new java.io.File(dp).lastModified(); } catch (e) { 夹时[dp] = 0; } }
    }
    for (var q1 = 0; q1 < 待解.length; q1++) {
        var dp1 = String(待解[q1]).replace(/\/[^\/]*$/, "");
        if (dp1 && !(dp1 in 夹时)) { try { 夹时[dp1] = new java.io.File(dp1).lastModified(); } catch (e) { 夹时[dp1] = 0; } }
    }
    threads.start(function () {
        var 成 = 0, 败 = 0;
        for (var i = 0; i < 待解.length; i++) {
            var p = 待解[i];
            提示加密信息("共 " + 总数 + " 个 · 正在解密第 " + (i + 1) + " 个");
            try {
                var 原时 = 0;
                try { 原时 = new java.io.File(p).lastModified(); } catch (e) {}
                var b = files.readBytes(p);
                if (!头是FOX文件(p)) continue;
                var 明 = 解密字节(b);
                var 父 = String(p).replace(/\/[^\/]*$/, "");
                var 基 = 末段名(p).replace(/\.fox$/i, "");
                var 目标 = 防覆盖(父, 基 + 猜图扩展(明));
                var fos = new java.io.FileOutputStream(目标);
                try { fos.write(明); } finally { try { fos.close(); } catch (e2) {} }
                if (目标 !== p) { try { files.remove(p); } catch (e3) {} ; try { 收藏改名(p, 目标); } catch (e3b) {} }
                if (原时 > 0) { try { new java.io.File(目标).setLastModified(原时); } catch (e4) {} }
                成++;
            } catch (e) { 败++; try { 记日志("偏好转换解密失败 " + p + "：" + e); } catch (e5) {} }
        }
        for (var j = 0; j < 待加.length; j++) {
            var p2 = 待加[j];
            提示加密信息("共 " + 总数 + " 个 · 正在加密第 " + (待解.length + j + 1) + " 个");
            try {
                var 原时2 = 0;
                try { 原时2 = new java.io.File(p2).lastModified(); } catch (e) {}
                var b2 = files.readBytes(p2);
                var 目标2 = 加密目标名(p2);
                if (落盘加密图(目标2, b2)) {
                    if (目标2 !== p2) {
                        try { files.remove(p2); } catch (e) {}
                        try { 收藏改名(p2, 目标2); } catch (e) {}
                    }
                    if (原时2 > 0) { try { new java.io.File(目标2).setLastModified(原时2); } catch (e) {} }
                    成++;
                } else 败++;
            } catch (e) { 败++; }
        }
        for (var d5 in 夹时) { if (夹时[d5] > 0) { try { new java.io.File(d5).setLastModified(夹时[d5]); } catch (e6) {} } }
        加密中 = false;
        夹计数清账();
        提示加密信息("偏好转换完成：成功 " + 成 + (败 ? " · 失败 " + 败 : ""));
        核_账本变记(成);   // v5.36：加密/解密转换＝账本行字节数/路径变，SHA明文口径零差异也要同步
        记日志("偏好转换完成：成功 " + 成 + " 失败 " + 败);
        toast("转换完成：成功 " + 成 + (败 ? " 失败 " + 败 : ""));
        ui.run(function () { try { 刷新相册(); } catch (e) {} });
        try { 触发同步("偏好转换完成"); } catch (e) {}
    });
}
function 头是FOX文件(p) {
    try {
        var fis = new java.io.FileInputStream(p);
        try {
            var h = java.lang.reflect.Array.newInstance(java.lang.Byte.TYPE, 5);
            var 读到 = 0, n;
            while (读到 < 5 && (n = fis.read(h, 读到, 5 - 读到)) > 0) 读到 += n;
            if (读到 < 5) return true;
            return h[0] === 0x46 && h[1] === 0x4F && h[2] === 0x58 && h[3] === 0x46 && h[4] === 0x31;   // "FOXF1"
        } finally { try { fis.close(); } catch (e1) {} }
    } catch (e) { return true; }
}
function 落盘加密图(路径, b) {
    var e = 加密字节(b);
    if (!是FOX头(e)) { 记日志("加密异常，已放弃落盘：" + 路径); return false; }
    try { files.writeBytes(路径, e); return true; } catch (x) { 记日志("写盘失败：" + x); return false; }
}
function 换成fox名(名) {
    var m = String(名).match(/^(.*?)(\.[^.\/]+)?$/);
    var 基 = (m && m[1]) ? m[1] : String(名);
    if (!基) 基 = "img";
    return 基 + ".fox";
}
function 读图字节(p) {
    try {
        var f = new java.io.File(p);
        var 长 = f.length();
        if (长 <= 0) return null;
        var fis = new java.io.FileInputStream(f);
        var buf = java.lang.reflect.Array.newInstance(java.lang.Byte.TYPE, 长);
        var 已 = 0, n = 0;
        while (已 < 长 && (n = fis.read(buf, 已, 长 - 已)) > 0) 已 += n;
        fis.close();
        if (已 !== 长) return null;   // 没读满＝不完整
        return 解密字节(buf);
    } catch (e) { return null; }
}

function 开始下载() {
    if (下载中) { toast("正在下载中…"); return; }
    var 待下 = [];
    for (var i = 0; i < 列表.length; i++) if (选中[i]) 待下.push({ i: i, it: 列表[i] });
    if (待下.length === 0) { toast("没有选中的图片"); return; }

    var 批目录 = 相册目录();
    var 批相对 = "";
    try {
        var 根0 = String(设置.目录 || "").replace(/\/+$/, "");
        var s0 = String(批目录);
        批相对 = (根0 && s0.indexOf(根0) === 0) ? 规范夹键(s0.substring(根0.length)) : "";
    } catch (e0) {}
    var 批要加密 = 夹要加密(批相对);
    下载中 = true;
    记日志("开始下载：共 " + 待下.length + " 张 → " + 批目录);
    显示遮罩("准备下载 0/" + 待下.length);

    threads.start(function () {
        var 开始刻 = Date.now();
        var 成功 = 0, 失败 = 0, 已用 = {}, 总字节 = 0;
        try { files.ensureDir(批目录 + "/"); } catch (e) {}
        for (var k = 0; k < 待下.length; k++) {
            var it = 待下[k].it;
            var 序号 = 待下[k].i + 1;
            显示遮罩("正在下载 " + (k + 1) + "/" + 待下.length + " · " + 从URL取显示名(it.u));
            var 名 = 下一前缀() + "_" + 取文件名(it);
            if (批要加密) 名 = 换成fox名(名);
            if (已用[名]) { 名 = 名.replace(/(\.[^.]+)$/, "_" + (++已用[名]) + "$1"); } else 已用[名] = 1;
            var 路径 = 防覆盖(批目录, 名);
            try {
                var b = 读本地缓存(it.u);
                if (b) {
                    缓存命中++;
                    记日志("  · 本地缓存命中 " + String(it.u).substring(0, 180) + "  " + b.length + "B");
                } else {
                    缓存未命中++;
                    var r = http.get(it.u, { headers: 选头(it.u) });   // 按每张图自己的域取 Cookie
                    b = r.body.bytes();
                    var ctype = "";
                    try { ctype = String(r.headers["Content-Type"] || r.headers["content-type"] || ""); } catch (e) {}
                    var 指纹 = "";
                    try { for (var q = 0; q < Math.min(12, b.length); q++) 指纹 += ("0" + (b[q] & 0xff).toString(16)).slice(-2); } catch (e) {}
                    记日志("  · 请求 " + String(it.u).substring(0, 180) + " → " + r.statusCode + " " + ctype + " " + b.length + "B [" + 指纹 + "]");
                    if (r.statusCode !== 200) throw new Error("HTTP " + r.statusCode);
                    写本地缓存(it.u, b);
                }
                if (批要加密) {
                    if (!落盘加密图(路径, b)) throw new Error("加密落盘失败（见日志）");
                } else {
                    var fos0 = new java.io.FileOutputStream(路径);
                    try { fos0.write(b); } finally { try { fos0.close(); } catch (e9) {} }
                }
                try { 核_记增(核_字节SHA256(b) + "-" + b.length, 相对路径(路径), b.length, new java.io.File(路径).lastModified()); } catch (eDzD) { }   // ★ 差异账：下载落盘＝增（平时算好，快速上传直接查）
                var sz = 0; try { sz = new java.io.File(路径).length(); } catch (e) {}
                总字节 += sz;
                成功++;
                记日志("  ✓ " + (k + 1) + "/" + 待下.length + "  " + 名 + "  " + sz + "B");
                try { media.scanFile(路径); } catch (e) {}
            } catch (e) {
                失败++;
                记日志("  ✗ " + (k + 1) + "/" + 待下.length + "  " + 名 + "  " + e);
            }
            var 进度 = "已下 " + (k + 1) + "/" + 待下.length + "  成功" + 成功 + " 失败" + 失败;
            ui.run(function () { try { ui.pvProgress.setText(进度); } catch (e) {} });
            落状态("下载中 " + 进度);
        }
        var 耗时 = Math.round((Date.now() - 开始刻) / 1000);
        隐藏遮罩();
        下载中 = false;
        记日志("下载完成：成功 " + 成功 + " / 失败 " + 失败 + "，共 " + 总字节 + " 字节，总耗时 " + 耗时 + " 秒");
        ui.run(function () {
            try { ui.pvProgress.setText("完成：成功 " + 成功 + "，失败 " + 失败 + "，耗时 " + 耗时 + "s\n→ " + 批目录); } catch (e) {}
        });
        toast("下载完成：成功 " + 成功 + "，失败 " + 失败);
        夹计数清账();
        落状态("下载完成 成功" + 成功 + " 失败" + 失败 + " 耗时" + 耗时 + "s");
        try { 触发同步("下载完成"); } catch (e) {}
    });
}

var 单图模式 = false;
var 单图待刷新 = false;
var 单图索引 = 0;
var 单图令牌 = 0;        // 防快速翻页时"后到的旧请求"覆盖新图
var 单图批目录 = "";
var 单图载入中 = false;
var 单图看门狗 = null;
function 单图开锁() {
    单图载入中 = false;
    try { if (单图看门狗) clearTimeout(单图看门狗); } catch (e) {}
    单图看门狗 = null;
}
function 单图上锁() {
    单图载入中 = true;
    try { if (单图看门狗) clearTimeout(单图看门狗); } catch (e) {}
    var 我这张 = 单图索引;
    单图看门狗 = setTimeout(function () {
        单图看门狗 = null;
        if (!单图载入中) return;
        var it = 列表[单图索引];
        var u = (it && it.u) || "";
        记日志("单图看门狗：这张还在取（不解锁）→ 催网页版 ＋ 兜底自下救援：" + String(u).substring(0, 90));
        催网页版下载(u);
        if (u) threads.start(function () {
            var ok = 自下兜底(u);
            if (ok && 单图模式 && 单图索引 === 我这张)
                ui.run(function () { if (单图模式 && 单图索引 === 我这张) 单图显示(我这张); });   // 重进 → 新循环读到缓存即显示
        });
        单图上锁();   // 重挂看门狗，继续盯
    }, 20000);
}

var 翻页提醒已给 = false;

function 单图自愈() {
    if (!单图模式 || !单图载入中) return;
    var i = 单图索引, it = 列表[i];
    if (!it || !it.u) return;
    var 令 = 单图令牌;
    var bmp = 图缓存[it.u];
    if (!bmp) {
        var b0 = 读本地缓存(it.u);
        if (b0) {
            bmp = 解码图(b0);
            if (bmp) { 图缓存[it.u] = bmp; 缓存顺序.push(it.u); 清缓存(); 缓存命中++; }
        }
    }
    if (!bmp) return;   // 还没好 → 下一轮再看
    ui.run(function () {
        if (!单图模式 || !单图载入中 || 单图索引 !== i || 单图令牌 !== 令) return;
        显示位图(bmp);
        单图开锁();   // 看到了 → 允许翻下一张
        try {
            var 尺 = (it.w && it.h) ? (it.w + "x" + it.h) : "尺寸?";
            ui.singleInfo.setText("第 " + (i + 1) + " / " + 列表.length + " 张   " + 尺 + "   " + 从URL取显示名(it.u));
        } catch (e) {}
    });
    记日志("单图自愈：背景已就绪，自动补显示第 " + (i + 1) + " 张（无需手动后退再前进）");
}
threads.start(function () {
    while (true) {
        if (线程该死()) return;                                // v3.29
        try { sleep(1200); } catch (e) { return; }
        if (线程该死()) return;
        try { 单图自愈(); } catch (e) {}
    }
});

var 图缓存 = {};
var 缓存顺序 = [];
var 缓存上限 = 4;
function 清缓存() {
    try {
        while (缓存顺序.length > 缓存上限) {
            var 老 = 缓存顺序.shift();
            if (老 && 缓存顺序.indexOf(老) < 0) { try { delete 图缓存[老]; } catch (e) {} }
        }
    } catch (e) {}
}
function 彻底清缓存() { try { 图缓存 = {}; 缓存顺序 = []; } catch (e) {} }

//     所以只能"自己下过一次就自己留着"。
var 本地缓存目录 = (function () {
    try { var p = context.getExternalCacheDir(); if (p) return String(p) + "/图片缓存"; } catch (e) {}
    try { return files.getSdcardPath() + "/Android/data/" + context.getPackageName() + "/cache/图片缓存"; } catch (e) {}
    return 设置.目录 + "/.图片缓存";
})();
var 缓存命中 = 0, 缓存未命中 = 0;
function md5十六(s) {
    try {
        var md = java.security.MessageDigest.getInstance("MD5");
        var bs = md.digest(new java.lang.String(String(s)).getBytes("UTF-8"));
        var o = "";
        for (var i = 0; i < bs.length; i++) o += ("0" + (bs[i] & 0xff).toString(16)).slice(-2);
        return o;
    } catch (e) { return "x" + String(s).length; }
}
function 本地缓存文件名(url) { return md5十六(url) + 猜扩展({ u: url }); }
function 读本地缓存(url) {
    try {
        var f = new java.io.File(本地缓存目录, 本地缓存文件名(url));
        if (!f.exists() || f.length() <= 0) return null;
        return java.nio.file.Files.readAllBytes(java.nio.file.Paths.get(String(f.getAbsolutePath())));
    } catch (e) { return null; }
}
function 写本地缓存(url, bytes) {
    var ok = false;
    try {
        files.ensureDir(本地缓存目录 + "/");
        var f = new java.io.File(本地缓存目录, 本地缓存文件名(url));
        java.nio.file.Files.write(java.nio.file.Paths.get(String(f.getAbsolutePath())), bytes);
        ok = true;
    } catch (e) {}
    if (ok) {
        try {
            if (缓存字节 < 0) 算缓存字节();
            else 缓存字节 += bytes.length;
        } catch (e) { 缓存字节 = -1; }
        整理缓存();
    }
    return ok;
}
var 缓存字节 = -1;
var 缓存上次整理 = 0;      // 整理节流：60 秒最多整一次
function 算缓存字节() {
    try {
        var fs = new java.io.File(本地缓存目录).listFiles();
        var 总 = 0;
        if (fs) for (var i = 0; i < fs.length; i++) 总 += fs[i].length();
        缓存字节 = 总;
    } catch (e) { 缓存字节 = 0; }
    return 缓存字节;
}
function 本地缓存MB() {
    if (缓存字节 < 0) 算缓存字节();
    return Math.round(缓存字节 / 1048576);
}
function 整理缓存() {
    try {
        var 上限MB = parseInt(设置.缓存上限MB, 10) || 0;
        if (上限MB <= 0) return;
        var now = Date.now();
        if (now - 缓存上次整理 < 60000) return;   // 节流：写图很频繁，别每张都全目录扫一遍
        缓存上次整理 = now;
        if (缓存字节 < 0) 算缓存字节();
        var 上限字节 = 上限MB * 1048576;
        if (缓存字节 <= 上限字节) return;
        var fs = new java.io.File(本地缓存目录).listFiles();
        if (!fs || fs.length === 0) return;
        var arr = [];
        for (var i = 0; i < fs.length; i++) arr.push(fs[i]);
        arr.sort(function (a, b) { return a.lastModified() - b.lastModified(); });   // 最旧在前
        var 删 = 0, 删字节 = 0;
        for (var i = 0; i < arr.length && 缓存字节 > 上限字节; i++) {
            var L = arr[i].length();
            if (arr[i].delete()) { 缓存字节 -= L; 删++; 删字节 += L; }
        }
        if (删 > 0) 记日志("缓存整理：超 " + 上限MB + "MB 上限，删了最旧的 " + 删 + " 张（腾出 " + Math.round(删字节 / 1048576) + "MB）");
    } catch (e) {}
}
var 缓存数缓存 = -1, 缓存数上次 = 0;
function 本地缓存文件数() {
    var now = Date.now();
    if (缓存数缓存 >= 0 && now - 缓存数上次 < 60000) return 缓存数缓存;
    try { var a = files.listDir(本地缓存目录); 缓存数缓存 = a ? a.length : 0; } catch (e) { 缓存数缓存 = 0; }
    缓存数上次 = now;
    return 缓存数缓存;
}
function 清本地缓存() {
    var n = 0;
    try {
        var a = files.listDir(本地缓存目录);
        for (var i = 0; i < a.length; i++) { try { if (new java.io.File(本地缓存目录, a[i]).delete()) n++; } catch (e) {} }
    } catch (e) {}
    缓存字节 = 0;
    return n;
}

var 搬图数 = 0;            // 累计"代下并落缓存"张数
var 缓存喂网页数 = 0;
var 拦截锁 = new java.util.concurrent.locks.ReentrantLock();
var 搬图在途 = {};
var 搬图并发 = 0;
var 搬图并发上限 = 3;
var 图扩展名正则 = /\.(jpg|jpeg|png|webp|gif|bmp|avif|heic|svg)(\?|#|$)/i;
var 图MIME表 = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp",
                 gif: "image/gif", bmp: "image/bmp", avif: "image/avif", heic: "image/heic",
                 svg: "image/svg+xml", ico: "image/x-icon" };
function 按URL猜MIME(u) {
    var m = String(u).split("#")[0].split("?")[0].toLowerCase().match(/\.([a-z0-9]+)$/);
    return (m && 图MIME表[m[1]]) || "application/octet-stream";
}
function 响应头取(r, 名) {
    try {
        var h = r.headers; if (!h) return "";
        var v = h[名] || h[String(名).toLowerCase()];
        if (v) return String(v).split(";")[0].trim();
        return String(h.get(名) || "").split(";")[0].trim();
    } catch (e) { return ""; }
}
var 半图 = {};
var 半图上次清 = 0;
function 取半图字节(url) {
    var e = 半图[url];
    if (!e || !e.流) return null;
    try { var b = e.流.toByteArray(); return (b && b.length > 0) ? b : null; } catch (x) { return null; }
}
function 清半图() {
    var now = Date.now();
    if (now - 半图上次清 < 5000) return;
    半图上次清 = now;
    拦截锁.lock();
    try {
        var 删半 = [];                       // v3.27：先收集再删（for-in 里 delete 会弄坏 Rhino 内部表）
        for (var k in 半图) {
            var e = 半图[k];
            if (!e) { 删半.push(k); continue; }
            if ((e.完 && now - e.到 > 8000) || now - e.到 > 90000) 删半.push(k);
        }
        for (var kd = 0; kd < 删半.length; kd++) delete 半图[删半[kd]];
    } finally { 拦截锁.unlock(); }
}
function 是图片类型(ct) {
    if (!ct) return true;
    ct = String(ct).toLowerCase();
    return ct.indexOf("image/") === 0 || ct.indexOf("octet-stream") >= 0 || ct.indexOf("binary") >= 0;
}
function 流式取图(url, 每块) {
    var conn = null, ins = null;
    try {
        conn = new java.net.URL(url).openConnection();
        try { conn.setInstanceFollowRedirects(true); } catch (e0) {}
        try { conn.setConnectTimeout(15000); } catch (e1) {}
        try { conn.setReadTimeout(25000); } catch (e2) {}
        try { conn.setRequestMethod("GET"); } catch (e3) {}
        var h = 选头(url);
        for (var k in h) { try { conn.setRequestProperty(k, String(h[k])); } catch (e4) {} }
        var 码 = 0;
        try { 码 = conn.getResponseCode(); } catch (e5) { return { 码: 0, 类型: "", 总: 0, 错: String(e5) }; }
        var 类型 = "";
        try { 类型 = String(conn.getContentType() || ""); } catch (e6) {}
        if (码 !== 200) return { 码: 码, 类型: 类型, 总: 0 };
        ins = conn.getInputStream();
        try {
            var 编码 = String(conn.getContentEncoding() || "");
            if (/gzip/i.test(编码)) ins = new java.util.zip.GZIPInputStream(ins);
            else if (/deflate/i.test(编码)) ins = new java.util.zip.InflaterInputStream(ins);
        } catch (e7) {}
        var buf = java.lang.reflect.Array.newInstance(java.lang.Byte.TYPE, 16384);
        var 总 = 0;
        while (true) {
            var n = ins.read(buf, 0, 16384);
            if (n < 0) break;
            if (n > 0) { 总 += n; try { 每块(buf, n); } catch (ec) {} }
        }
        return { 码: 码, 类型: 类型, 总: 总 };
    } catch (e) {
        return { 码: 0, 类型: "", 总: 0, 错: String(e) };
    } finally {
        try { if (ins) ins.close(); } catch (c1) {}
        try { if (conn) conn.disconnect(); } catch (c2) {}
    }
}
function 搬图一个(url, pout) {
    var 流 = new java.io.ByteArrayOutputStream();
    拦截锁.lock();
    try { 半图[url] = { 流: 流, 到: Date.now(), 完: false }; } finally { 拦截锁.unlock(); }
    var 喂队 = new java.util.concurrent.LinkedBlockingQueue(512);
    var 喂毒 = "::喂完::";
    var 喂死 = false;
    threads.start(function () {
        while (true) {
            var c;
            try { c = 喂队.take(); } catch (eT) { break; }
            if (String(c) === 喂毒) break;
            if (喂死) continue;                      // 已放弃喂 → 只把队列抽空
            try { pout.write(c, 0, c.length); pout.flush(); }
            catch (eP) { 喂死 = true; 记日志("搬图：喂网页被提前关流（缓存不受影响）：" + String(url).substring(0, 70)); }
        }
        try { pout.close(); } catch (eC) {}
    });
    var 记块 = function (buf, n) {
        var arr;
        try { arr = java.util.Arrays.copyOfRange(buf, 0, n); } catch (eA) { return; }
        if (!arr || !arr.length) return;
        try { 流.write(arr, 0, n); } catch (x) {}
        拦截锁.lock();
        try { var e = 半图[url]; if (e) e.到 = Date.now(); } finally { 拦截锁.unlock(); }
        if (!喂死) { try { 喂队.offer(arr); } catch (eO) {} }
    };
    var 落缓存 = false;
    try {
        var res = 流式取图(url, 记块);
        if (res && res.码 === 200 && res.总 > 0 && 是图片类型(res.类型)) {
            var 全部 = 流.toByteArray();
            if (写本地缓存(url, 全部)) { 搬图数++; 落缓存 = true; }
        }
        if (!落缓存) {
            try {
                var r = http.get(url, { headers: 选头(url) });
                if (r && r.statusCode === 200 && 是图片类型(响应头取(r, "Content-Type"))) {
                    var 全部2 = r.body.bytes();
                    if (全部2 && 全部2.length > 0) {
                        if (写本地缓存(url, 全部2)) { 搬图数++; 落缓存 = true; }
                        try { 流.reset(); 流.write(全部2); } catch (x2) {}   // 换成整包（别在残块后面叠加）
                        if (!喂死) { try { 喂队.offer(全部2); } catch (eO2) {} }
                    }
                }
            } catch (e3) { 记日志("搬图：下载失败 " + String(url).substring(0, 60) + " " + e3); }
        }
        if (落缓存 && (搬图数 === 1 || 搬图数 % 20 === 0)) 记日志("实时搬图：已代下并落缓存 " + 搬图数 + " 张  " + 从URL取显示名(url));
    } catch (e) { 记日志("搬图异常：" + String(url).substring(0, 60) + " " + e); }
    try { if (!喂队.offer(喂毒)) { 喂队.clear(); 喂队.offer(喂毒); } } catch (eF) {}
    拦截锁.lock();
    try {
        var e2 = 半图[url];
        if (e2) { e2.到 = Date.now(); e2.完 = true; }
        delete 搬图在途[url]; 搬图并发--;
    } finally { 拦截锁.unlock(); }
}
function 拦截取图(req) {
    try {
        if (!设置.实时搬图) return null;
        if (!req || !req.getUrl) return null;
        var url = String(req.getUrl());
        if (url.indexOf("challenges.cloudflare.com") >= 0) return null;
        if (!/^https?:/i.test(url)) return null;
        try { if (req.isForMainFrame()) return null; } catch (e0) {}   // 主框架（网页本身）不拦
        try { if (String(req.getMethod() || "GET").toUpperCase() !== "GET") return null; } catch (e1) {}
        var accept = "";
        try { var hs = req.getRequestHeaders(); if (hs) accept = String(hs.get("Accept") || ""); } catch (e2) {}
        if (accept.indexOf("image/") < 0 && !图扩展名正则.test(url.split("#")[0])) return null;
        var 缓存文件 = null;
        拦截锁.lock();
        try {
            var cf = new java.io.File(本地缓存目录, 本地缓存文件名(url));
            if (cf.exists() && cf.length() > 0) 缓存文件 = cf;
        } finally { 拦截锁.unlock(); }
        if (缓存文件) {
            try {
                缓存喂网页数++;
                try { if (催下载上次[url]) 记日志("催命中·池里已有（秒喂）：" + String(url).substring(0, 80)); } catch (eC0) {}
                return new android.webkit.WebResourceResponse(按URL猜MIME(url), null,
                        new java.io.FileInputStream(缓存文件));
            } catch (eS) {
                记日志("秒喂开流失败（交还网页自下）：" + String(url).substring(0, 60) + " " + eS);
                return null;
            }
        }
        var 开工 = false;
        拦截锁.lock();
        try {
            if (!搬图在途[url] && 搬图并发 < 搬图并发上限) {
                搬图在途[url] = true; 搬图并发++; 开工 = true;
            }
        } finally { 拦截锁.unlock(); }
        if (!开工) {
            try { if (催下载上次[url]) 记日志("催未接单（在途/并发满，交还网页自己下）：" + String(url).substring(0, 80)); } catch (eC1) {}
            return null;
        }
        try { if (催下载上次[url]) 记日志("催命中：网页版已接单开始取这张 → " + String(url).substring(0, 80)); } catch (eC2) {}
        var pin = new java.io.PipedInputStream();
        try {
            var pout = new java.io.PipedOutputStream(pin);
            threads.start(function () { 搬图一个(url, pout); });
        } catch (e6) {
            记日志("搬图：线程/管道启动失败 " + e6);
            try { pin.close(); } catch (e7) {}
            拦截锁.lock();
            try { delete 搬图在途[url]; 搬图并发--; } finally { 拦截锁.unlock(); }
            return null;
        }
        return new android.webkit.WebResourceResponse(按URL猜MIME(url), null, pin);
    } catch (e) {
        try { 记日志("拦截取图异常（交还网页自下）：" + String(url || "").substring(0, 60) + " " + e); } catch (eL) {}
        return null;
    }
}

function 图字节完整(b) {
    try {
        if (!b || b.length < 8) return false;
        var n = b.length;
        var h0 = b[0] & 255, h1 = b[1] & 255;
        if (h0 === 0xFF && h1 === 0xD8) {
            for (var k = 2; k <= 6 && k <= n; k++) {
                if ((b[n - k] & 255) === 0xFF && (b[n - k + 1] & 255) === 0xD9) return true;
            }
            return false;
        }
        if (h0 === 0x89 && h1 === 0x50) {                 // PNG：尾部 IEND
            return (b[n - 8] & 255) === 0x49 && (b[n - 7] & 255) === 0x45 && (b[n - 6] & 255) === 0x4E && (b[n - 5] & 255) === 0x44;
        }
        return true;
    } catch (e) { return true; }
}

function 解码图(b) {
    try {
        if (!图字节完整(b)) return null;
        var opt = new android.graphics.BitmapFactory.Options();
        opt.inJustDecodeBounds = true;
        android.graphics.BitmapFactory.decodeByteArray(b, 0, b.length, opt);
        var 上限 = 2200, s = 1;
        while (opt.outWidth > 0 && (opt.outWidth / s > 上限 || opt.outHeight / s > 上限)) s *= 2;
        var o2 = new android.graphics.BitmapFactory.Options();
        o2.inSampleSize = s;
        return android.graphics.BitmapFactory.decodeByteArray(b, 0, b.length, o2);
    } catch (e) {
        try {
            var _s = String(e);
            if (/OutOfMemory|heap|memory/i.test(_s)) {
                try { 缩图顺序 = []; 缩图缓存 = {}; } catch (e1) {}
                try { 图缓存 = {}; 缓存顺序 = []; } catch (e2) {}
                try { java.lang.System.gc(); } catch (eG) {}
                记日志("解码图 OOM → 已清空图缓存自救 " + _s.substring(0, 80));
            } else { try { 记日志("解码图失败：" + _s.substring(0, 80)); } catch (eL2) {} }
        } catch (eL) {}
        return null;
    }
}
var 催下载上次 = {};
function 催网页版下载(url) {
    if (!url) return false;
    var now = Date.now();
    if (催下载上次[url] && now - 催下载上次[url] < 3000) return false;
    催下载上次[url] = now;
    var js = "(function(){try{var d=document,i=new Image();" +
             "i.referrerPolicy='no-referrer';" +
             "i.style.cssText='position:absolute;width:1px;height:1px;opacity:0;pointer-events:none;';" +
             "i.onload=function(){};i.onerror=function(){};" +
             "try{(d.body||d.documentElement).appendChild(i);}catch(eA){}" +
             "if(!window.__催下载)window.__催下载=[];window.__催下载.push(i);" +
             "while(window.__催下载.length>16)window.__催下载.shift();" +
             "i.src=" + JSON.stringify(String(url)) + ";return 'ok';}catch(e){return 'err:'+e;}})()";
    try {
        ui.run(function () {
            try {
                wv.evaluateJavascript(js, new JavaAdapter(ValueCallback, {
                    onReceiveValue: function (v) {
                        var s = String(v == null ? "" : v);
                        if (s.indexOf("err") >= 0) 记日志("催网页版下载·注入报错：" + s.substring(0, 120));
                    }
                }));
                记日志("催网页版下载（UI线程已注入隐藏图）：" + String(url).substring(0, 100));
            } catch (e) { 记日志("催网页版下载·UI内调用失败：" + e); }
        });
        return true;
    } catch (e) { 记日志("催下载投递失败：" + e); return false; }
}
var 兜底自下数 = 0;
function 自下兜底(url) {
    if (!url) return false;
    try {
        var r = http.get(url, { headers: 选头(url) });
        if (!r || r.statusCode !== 200) { 记日志("兜底自下：HTTP " + (r ? r.statusCode : "?") + " " + String(url).substring(0, 80)); return false; }
        var ct = 响应头取(r, "Content-Type");
        if (ct && ct.indexOf("image/") !== 0 && ct.indexOf("octet-stream") < 0 && ct.indexOf("binary") < 0) {
            记日志("兜底自下：不是图（" + ct + "）→ 不收 " + String(url).substring(0, 80)); return false;
        }
        var b = r.body.bytes();
        if (!b || !b.length) { 记日志("兜底自下：空内容 " + String(url).substring(0, 80)); return false; }
        var ok = 写本地缓存(url, b);
        兜底自下数++;
        记日志("兜底自下" + (ok ? "成功" : "落盘失败") + "（网页版没跟上）：" + 从URL取显示名(url) + " " + b.length + "B");
        return ok;
    } catch (e) { 记日志("兜底自下失败：" + e); return false; }
}
function 载图到缓存(url) {
    if (!url) return null;
    if (图缓存[url]) { 缓存命中++; return 图缓存[url]; }
    try {
        var b = 读本地缓存(url);
        if (b) 缓存命中++; else 缓存未命中++;
        if (!b) {
            催网页版下载(url);
            for (var i = 0; i < 6; i++) {
                var 在途 = false;
                拦截锁.lock();
                try { 在途 = !!搬图在途[url]; } finally { 拦截锁.unlock(); }
                if (!在途 && i > 0) break;
                try { sleep(500); } catch (e) { return null; }
                b = 读本地缓存(url);
                if (b) { 等网页版命中++; break; }
            }
        }
        if (!b) {
            等网页版空手++;
            记日志("取图：池子里暂时没有（已催网页版）：" + String(url).substring(0, 100));
            return null;
        }
        var bmp = 解码图(b);
        if (!bmp) throw new Error("解码失败");
        图缓存[url] = bmp;
        缓存顺序.push(url);
        清缓存();
        return bmp;
    } catch (e) {
        记日志("取图失败：" + e);
        return null;
    }
}
function 预取邻居(i) {
    var 目标 = [i + 1, i + 2, i - 1, i - 2];
    threads.start(function () {
        for (var k = 0; k < 目标.length; k++) {
            var j = 目标[k];
            if (j < 0 || j >= 列表.length) continue;
            var u = 列表[j].u;
            if (图缓存[u]) continue;
            载图到缓存(u);
        }
    });
}

var 预热代 = 0;
function 启动预热() {
    try {
        if (!设置.预存全页) { 记日志("预热：已关闭（设置.预存全页=false）"); return; }
        var urls = [];
        for (var i = 0; i < 列表.length; i++) urls.push(列表[i].u);
        if (!urls.length) return;
        预热代++;
        var 我的代 = 预热代;
        记日志("开始预热整页到本地缓存：共 " + urls.length + " 张");
        threads.start(function () {
            var 新存 = 0, 跳过 = 0, 失败 = 0;
            try {
                var _ck = ""; try { _ck = String(CookieManager.getInstance().getCookie(urls[0]) || ""); } catch (e1) {}
                记日志("预热体检：示例图 Cookie长度=" + _ck.length + "  UA长度=" + String(缓存UA || "").length +
                    "  示例URL=" + String(urls[0]).substring(0, 140));
            } catch (e0) {}
            for (var k = 0; k < urls.length; k++) {
                if (我的代 !== 预热代) { 记日志("预热中止（列表已换）：已新存 " + 新存); return; }
                while (下载中) { if (我的代 !== 预热代) return; sleep(1000); }
                var u = urls[k];
                if (读本地缓存(u)) { 跳过++; continue; }
                var 让路 = false;
                拦截锁.lock();
                try { 让路 = !!搬图在途[u]; } finally { 拦截锁.unlock(); }
                if (让路) { 跳过++; continue; }
                try {
                    var r = http.get(u, { headers: 选头(u) });
                    var 码 = (r && r.statusCode) ? r.statusCode : 0;
                    var 字节 = (r && r.body) ? r.body.bytes() : null;
                    if (码 === 200 && 字节 && 写本地缓存(u, 字节)) { 新存++; }
                    else {
                        失败++;
                        if (失败 <= 8) 记日志("预热失败#" + 失败 + " 码=" + 码 + " 字节=" + (字节 ? 字节.length : 0) +
                            "  " + String(u).substring(0, 140));
                    }
                } catch (e) {
                    失败++;
                    if (失败 <= 8) 记日志("预热异常#" + 失败 + " " + String(u).substring(0, 140) + " :: " + e);
                }
                if (k % 5 === 0) 落状态("预热 " + (k + 1) + "/" + urls.length);
            }
            记日志("预热完成：新存 " + 新存 + " 张，已在缓存跳过 " + 跳过 + " 张，失败 " + 失败 + " 张");
            落状态("预热完成");
        });
    } catch (e) { 记日志("预热异常：" + e); }
}

var 前层 = true;   // true＝当前 imgA 在前（可见）
var 淡入动画开 = false;
function 显示位图(bmp) {
    单图缩放全部复位();
    var 前 = 前层 ? ui.imgA : ui.imgB;
    var 后 = 前层 ? ui.imgB : ui.imgA;
    try { 设图(后, bmp); } catch (e) {}   // v3.64：统一走 设图（旧图退计数、新图记在屏）
    if (淡入动画开) {
        try { 后.setAlpha(0.0); } catch (e) {}
        var 好 = false;
        try {
            后.animate().alpha(1.0).setDuration(180).start();
            前.animate().alpha(0.0).setDuration(180).start();
            好 = true;
        } catch (e) {}
        if (!好) { try { 后.setAlpha(1.0); 前.setAlpha(0.0); } catch (e) {} }
    } else {
        try { 后.setAlpha(1.0); 前.setAlpha(0.0); } catch (e) {}
    }
    前层 = !前层;
    try { if (裁剪模式) { 单图缩视图 = 后; 单图应用缩放(后); } } catch (eCrop) {}   // v4.30：剪切态重建矩阵，保存时才能正确反算坐标
}
function 单图活动图() {   // 当前真正显示画面那一层（前层有图优先）
    try { if (前层 && ui.imgA.getDrawable()) return ui.imgA; } catch (e) {}
    try { if (!前层 && ui.imgB.getDrawable()) return ui.imgB; } catch (e) {}
    try { if (ui.imgA.getDrawable()) return ui.imgA; } catch (e) {}
    try { if (ui.imgB.getDrawable()) return ui.imgB; } catch (e) {}
    return null;
}
function 单图缩放复位(v) {   // 单层还原
    try { v.setScaleType(android.widget.ImageView.ScaleType.FIT_CENTER); v.setImageMatrix(new android.graphics.Matrix()); } catch (e) {}
}
function 单图缩放全部复位() {
    单图缩倍 = 1; 单图移X = 0; 单图移Y = 0; 单图缩视图 = null;
    单图区底信息 = null;
    单图缩放复位(ui.imgA); 单图缩放复位(ui.imgB);
}
var _缩放矩阵 = null, _缩放矩形 = null;
function 应用图层型() {
    try {
        var 软 = (设置.单图层型 === "软");
        var t = 软 ? android.view.View.LAYER_TYPE_SOFTWARE : android.view.View.LAYER_TYPE_NONE;
        try { ui.imgA.setLayerType(t, null); } catch (e1) {}
        try { ui.imgB.setLayerType(t, null); } catch (e2) {}
    } catch (e) {}
}
function 缩放体检() {
    var v = 单图活动图();
    if (!v) { 记日志("缩放体检：无活动图（先打开一张图）"); return; }
    var d0 = null; try { d0 = v.getDrawable(); } catch (e) {}
    if (!d0) { 记日志("缩放体检：drawable 空"); return; }
    var vw = 0, vh = 0, dw = 0, dh = 0;
    try { vw = v.getWidth(); vh = v.getHeight(); dw = d0.getIntrinsicWidth(); dh = d0.getIntrinsicHeight(); } catch (e) {}
    var s = "缩放体检：层=" + (v === ui.imgA ? "A" : "B") + " 视=" + vw + "x" + vh + " 图=" + dw + "x" + dh
        + " 倍=" + (单图缩倍 || 0).toFixed(3) + " 移=" + Math.round(单图移X) + "," + Math.round(单图移Y);
    try {
        if (单图缩倍 <= 1.005) s += " 映射=（1倍适配态，未落矩阵）";
        else {
            var r = new android.graphics.RectF(0, 0, dw, dh);
            v.getImageMatrix().mapRect(r);
            s += " 映射=" + Math.round(r.left) + "," + Math.round(r.top) + "~" + Math.round(r.right) + "," + Math.round(r.bottom)
                + " 尺寸=" + Math.round(r.width()) + "x" + Math.round(r.height())
                + " 露白=" + ((r.left > 0.6 || r.top > 0.6 || r.right < vw - 0.6 || r.bottom < vh - 0.6) ? "是" : "否");
        }
    } catch (e) {}
    s += " 解码上限=" + 设置.看图解码上限 + " 层型=" + 设置.单图层型;
    记日志(s);
}
function 单图应用缩放(v) {
    try {
        var d = v.getDrawable(); if (!d) return;
        var vw = v.getWidth(), vh = v.getHeight(), dw = d.getIntrinsicWidth(), dh = d.getIntrinsicHeight();
        if (vw <= 0 || vh <= 0 || dw <= 0 || dh <= 0) return;
        var s0 = Math.min(vw / dw, vh / dh);
        try {
            var 映长 = Math.max(dw, dh) * s0 * 单图缩倍;
            var 换了 = false;
            if (单图区路径 && 映长 > 4096) {
                换了 = 单图换底执行(v, d, vw, vh, dw, dh, s0, false);
            } else if (单图区路径 && 单图区底信息 && 单图缩倍 < 0.85) {
                换了 = 单图换底执行(v, d, vw, vh, dw, dh, s0, true);
            } else if (单图区路径 && 单图区底信息 && 单图区需扩 && Date.now() - 单图区换底时 > 250) {
                换了 = 单图换底执行(v, d, vw, vh, dw, dh, s0, false);
            }
            if (换了) {
                d = v.getDrawable(); if (!d) return;
                dw = d.getIntrinsicWidth(); dh = d.getIntrinsicHeight();
                if (dw <= 0 || dh <= 0) return;
                s0 = Math.min(vw / dw, vh / dh);
            } else if (映长 > 4096) {
                var 倍上 = 4096 / (Math.max(dw, dh) * s0);
                if (倍上 < 1) 倍上 = 1;
                try { 记日志("缩放封顶：倍 " + 单图缩倍.toFixed(2) + " → " + 倍上.toFixed(2) + "（映射 " + Math.round(映长) + " 超纹理上限 4096）"); } catch (eT) {}
                单图缩倍 = 倍上;
            }
        } catch (eC) {}
        if (_缩放矩阵 === null) {
            _缩放矩阵 = new android.graphics.Matrix();
            _缩放矩形 = new android.graphics.RectF();
        }
        var m = _缩放矩阵, r = _缩放矩形;
        m.reset();
        m.setScale(s0, s0);
        m.postTranslate((vw - dw * s0) / 2, (vh - dh * s0) / 2);   // 底座＝适配 + 居中
        m.postScale(单图缩倍, 单图缩倍, vw / 2, vh / 2);            // 以视图中心为轴放大
        m.postTranslate(单图移X, 单图移Y);                          // 用户平移（视图像素，不受倍数影响）
        r.set(0, 0, dw, dh); m.mapRect(r);
        var dx = 0, dy = 0;
        if (!裁剪模式) {                                            // v4.39：剪切态不自动回中，整张图可自由上下左右拖动对位
            if (r.width() <= vw) dx = (vw - r.width()) / 2 - r.left;
            else { if (r.left > 0) dx = -r.left; else if (r.right < vw) dx = vw - r.right; }
            if (r.height() <= vh) dy = (vh - r.height()) / 2 - r.top;
            else { if (r.top > 0) dy = -r.top; else if (r.bottom < vh) dy = vh - r.bottom; }
        }
        if (dx || dy) {                                             // 补的 delta 直接记账并落到矩阵上
            单图移X += dx; 单图移Y += dy;
            m.postTranslate(dx, dy);
            try { if (单图区底信息 && (Math.abs(dx) > vw * 0.1 || Math.abs(dy) > vh * 0.1)) 单图区需扩 = true; } catch (eZ) {}
        }
        v.setScaleType(android.widget.ImageView.ScaleType.MATRIX);
        v.setImageMatrix(m);
    } catch (e) { try { 记日志("单图应用缩放异常：" + e); } catch (e2) {} }
}

var 单图区解 = null;
var 单图区路径 = null;
var 单图区全图 = null;
var 单图区底信息 = null;
var 单图区需扩 = false;
var 单图区换底时 = 0;
function 单图区释放() {
    try { if (单图区解) 单图区解.recycle(); } catch (e) {}
    单图区解 = null; 单图区路径 = null; 单图区全图 = null; 单图区底信息 = null;
}
function 单图区平移分量(vw, vh, dw, dh, s0, 倍, 移X, 移Y) {
    var Cx = (vw - dw * s0) / 2, Cy = (vh - dh * s0) / 2;
    return { x: Cx * 倍 + vw / 2 * (1 - 倍) + 移X, y: Cy * 倍 + vh / 2 * (1 - 倍) + 移Y };
}
function 单图换底执行(v, d, vw, vh, dw, dh, s0, 换回) {
    try {
        var t = 单图区平移分量(vw, vh, dw, dh, s0, 单图缩倍, 单图移X, 单图移Y);
        var k = s0 * 单图缩倍;
        if (换回) {
            if (!单图区底信息 || !单图区底信息.全图) return false;
            var 全宽 = 单图区底信息.全宽, 全高 = 单图区底信息.全高, 采样 = 单图区底信息.采样;
            var a = k;
            var s0f = Math.min(vw / 全宽, vh / 全高);
            var 倍f = a * 采样 / s0f;
            if (Math.max(全宽, 全高) * s0f * 倍f > 4096) return false;   // 换回去仍超限 → 再缩缩再说
            try { if (!单图区底信息.全图 || 单图区底信息.全图.isRecycled()) return false; 设图(v, 单图区底信息.全图); } catch (e0) { return false; }
            var Cxf = (vw - 全宽 * s0f) / 2, Cyf = (vh - 全高 * s0f) / 2;
            单图缩倍 = 倍f;
            单图移X = t.x - (Cxf * 倍f + vw / 2 * (1 - 倍f));
            单图移Y = t.y - (Cyf * 倍f + vh / 2 * (1 - 倍f));
            单图区底信息 = null;
            try { 记日志("换底：区域 → 整图（倍=" + 倍f.toFixed(2) + "，画面无缝）"); } catch (eL) {}
            return true;
        }
        if (!单图区解) {
            if (!单图区路径) return false;
            var bb = 读图字节(单图区路径);
            if (!bb) return false;
            单图区解 = android.graphics.BitmapRegionDecoder.newInstance(bb, 0, bb.length);
            if (!单图区解) return false;
        }
        var 源宽 = 单图区解.getWidth(), 源高 = 单图区解.getHeight();
        var f = 单图区底信息 ? 1 : (源宽 / dw);
        var a = k / f;                                     // 视图像素/源像素
        var 偏x = 单图区底信息 ? 单图区底信息.左 : 0, 偏y = 单图区底信息 ? 单图区底信息.上 : 0;   // 旧区域原点（连环换底要加回去）
        var sx1 = (0 - t.x) / a + 偏x, sx2 = (vw - t.x) / a + 偏x;
        var sy1 = (0 - t.y) / a + 偏y, sy2 = (vh - t.y) / a + 偏y;
        var cx = (sx1 + sx2) / 2, cy = (sy1 + sy2) / 2;
        var rw = (sx2 - sx1) * 1.3, rh = (sy2 - sy1) * 1.3;
        var 长边 = Math.max(rw, rh);
        if (a * 长边 > 4096) { var 收 = 4096 / (a * 长边); rw *= 收; rh *= 收; }   // 保险丝：区域映射=a×区域尺寸
        rw = Math.min(rw, 源宽); rh = Math.min(rh, 源高);
        if (rw < 8 || rh < 8) return false;
        var 左 = Math.round(Math.max(0, Math.min(cx - rw / 2, 源宽 - rw)));
        var 上 = Math.round(Math.max(0, Math.min(cy - rh / 2, 源高 - rh)));
        rw = Math.round(Math.min(rw, 源宽 - 左)); rh = Math.round(Math.min(rh, 源高 - 上));
        var 旧 = 单图区底信息;
        if (旧 && Math.abs(左 - 旧.左) < 3 && Math.abs(上 - 旧.上) < 3 && Math.abs(rw - 旧.宽) < 3 && Math.abs(rh - 旧.高) < 3) return false;
        var opt = new android.graphics.BitmapFactory.Options();
        opt.inSampleSize = 1;
        try { opt.inPreferredConfig = android.graphics.Bitmap.Config.ARGB_8888; } catch (eO) {}
        var rb = 单图区解.decodeRegion(new android.graphics.Rect(左, 上, 左 + rw, 上 + rh), opt);
        if (!rb) return false;
        if (!单图区底信息) { try { 单图区全图 = d.getBitmap(); } catch (eB) { 单图区全图 = null; } }
        try { if (!rb || rb.isRecycled()) return false; 设图(v, rb); } catch (e1) { return false; }
        var s0n = Math.min(vw / rw, vh / rh);
        var 倍n = a / s0n;
        var Cxn = (vw - rw * s0n) / 2, Cyn = (vh - rh * s0n) / 2;
        var tn = { x: t.x + a * (左 - 偏x), y: t.y + a * (上 - 偏y) };
        单图缩倍 = 倍n;
        单图移X = tn.x - (Cxn * 倍n + vw / 2 * (1 - 倍n));
        单图移Y = tn.y - (Cyn * 倍n + vh / 2 * (1 - 倍n));
        单图区底信息 = {
            左: 左, 上: 上, 宽: rw, 高: rh,
            全宽: 旧 ? 旧.全宽 : dw, 全高: 旧 ? 旧.全高 : dh,
            采样: 旧 ? 旧.采样 : f, 全图: 旧 ? 旧.全图 : 单图区全图
        };
        单图区换底时 = Date.now(); 单图区需扩 = false;
        try { 记日志("换底：→ 区域 " + rw + "x" + rh + " 源@(" + 左 + "," + 上 + ") a=" + a.toFixed(2) + "（放大不封顶）"); } catch (eL2) {}
        return true;
    } catch (e) { try { 记日志("换底异常：" + e); } catch (e2) {} return false; }
}

function 涂半透明(控件, 圆角) {
    try {
        var d = new android.graphics.drawable.GradientDrawable();
        d.setShape(android.graphics.drawable.GradientDrawable.RECTANGLE);
        d.setCornerRadius(圆角);
        d.setColor(android.graphics.Color.argb(0xB4, 0, 0, 0));       // 半透明黑
        d.setStroke(2, android.graphics.Color.parseColor("#59FFFFFF"));
        控件.setBackground(d);
    } catch (e) {}
}
function 美化单图按钮() {
    var 圆角 = Math.floor(生效单图按钮边() * 0.3);
    [ui.sbPrev, ui.sbFav, ui.sbDel, ui.sbDl, ui.sbLoop, ui.sbNext, ui.sbExit, ui.sbCrop].forEach(function (b) { 涂半透明(b, 圆角); });
}
function 刷新单图收藏钮() {
    try {
        if (!(本地看图 && 看图列表.length)) return;
        var p = 看图列表[看图索引];
        var on = p ? 是本地收藏(p) : false;
        ui.sbFav.setText(on ? "★" : "☆");
        ui.sbFav.setTextColor(android.graphics.Color.parseColor(on ? "#FFD24D" : "#FFFFFF"));
    } catch (e) {}
}
function 刷新看图循环钮() {
    try {
        if (!ui.sbLoop) return;
        var 循 = (设置.看图播完 === "循环");
        ui.sbLoop.setText(循 ? "循环" : "下一夹");
        ui.sbLoop.setTextColor(android.graphics.Color.parseColor(循 ? "#FFD24D" : "#FFFFFF"));
    } catch (e) {}
}
function 切换看图循环() {
    设置.看图播完 = (设置.看图播完 === "循环") ? "下一个" : "循环";
    存设置();
    刷新看图循环钮();
    var 循 = (设置.看图播完 === "循环");
    toast(循 ? "本夹最后一张之后 → 回到本夹第一张（循环）" : "本夹最后一张之后 → 跳到下一个文件夹");
    记日志("看图播完 → " + (循 ? "循环" : "下一个") + "（已记住）");
}
// 按上下文决定显示哪些按钮
function 显示单图按钮() {
    try {
        var 本地 = 本地看图;
        ui.sbFav.setVisibility(本地 ? 0 : 8);
        ui.sbDel.setVisibility(本地 ? 0 : 8);
        ui.sbDl.setVisibility(本地 ? 8 : 0);
        try { ui.sbLoop.setVisibility(本地 ? 0 : 8); } catch (e2) {}
        try { ui.sbExit.setVisibility(0); } catch (e2) {}
        try { ui.sbCrop.setVisibility(本地 ? 0 : 8); } catch (eC0) {}
        刷新单图收藏钮();
        刷新看图循环钮();
        应用单图按钮尺寸();
    } catch (e) {}
}
function 单图按钮夹界(x, y) {
    var dm = context.getResources().getDisplayMetrics();
    var w = dm.widthPixels, h = dm.heightPixels;
    var 自宽 = 0, 自高 = 0;
    try { 自宽 = ui.sgBar.getWidth() || ui.sgBar.getMeasuredWidth() || 0; 自高 = ui.sgBar.getHeight() || ui.sgBar.getMeasuredHeight() || 0; } catch (e) {}
    if (!(自宽 > 0)) { 自宽 = Math.round(64 * 密度()); 自高 = Math.round(300 * 密度()); }   // 兜底估算
    x = Math.min(Math.max(0, x), Math.max(0, w - 自宽));   // 整组必须全在屏内
    y = Math.min(Math.max(0, y), Math.max(0, h - 自高));
    return [Math.round(x), Math.round(y)];
}
function 放单图浮层(x, y, 贴底) {
    try {
        var lp = new android.widget.FrameLayout.LayoutParams(-2, -2);   // WRAP_CONTENT
        if (贴底) {
            lp.gravity = android.view.Gravity.BOTTOM | android.view.Gravity.CENTER_HORIZONTAL;
            lp.bottomMargin = Math.round(24 * 密度());
        } else {
            var 界 = 单图按钮夹界(x, y);
            lp.gravity = android.view.Gravity.TOP | android.view.Gravity.LEFT;
            lp.leftMargin = 界[0];
            lp.topMargin = 界[1];
        }
        ui.sgBar.setLayoutParams(lp);
    } catch (e) {}
}
function 单图按钮可见数() { return 本地看图 ? 5 : 3; }
function 屏宽dp() { try { var dm = context.getResources().getDisplayMetrics(); return dm.widthPixels / (dm.density || 2.625); } catch (e) { return 360; } }
function 屏高dp() { try { var dm = context.getResources().getDisplayMetrics(); return dm.heightPixels / (dm.density || 2.625); } catch (e) { return 640; } }
function 单图按钮上限dp() {
    var n = 单图按钮可见数();
    var 限 = (设置.单图按钮 === "竖版")
        ? Math.floor((屏高dp() - 120) / n) - 6      // 竖版：留出状态栏/提示/边距
        : Math.floor((屏宽dp() - 14) / n) - 6;      // 横版：两边各留 7dp
    return Math.max(38, Math.min(90, 限));
}
function 生效单图按钮边() {
    var 想 = parseInt(设置.单图按钮边, 10); if (!(想 > 0)) 想 = 54;
    想 = Math.max(38, Math.min(90, 想));
    return Math.min(想, 单图按钮上限dp());          // 超了就用屏幕允许的最大值，绝不撑出去
}
function 应用单图按钮尺寸() {
    var 边 = 生效单图按钮边(), 边px = Math.round(边 * 密度());
    var 表 = [ui.sbPrev, ui.sbFav, ui.sbDel, ui.sbDl, ui.sbLoop, ui.sbNext, ui.sbExit, ui.sbCrop];
    for (var i = 0; i < 表.length; i++) {
        var b = 表[i]; if (!b) continue;
        try {
            var lp = b.getLayoutParams();
            if (lp) { lp.width = 边px; lp.height = 边px; b.setLayoutParams(lp); }
        } catch (e) {}
        try {
            var 比 = (b === ui.sbDel) ? 0.33 : (b === ui.sbExit ? 0.37 : (b === ui.sbLoop ? 0.24 : (b === ui.sbCrop ? 0.26 : 0.40)));
            b.setTextSize(边 * 比);
        } catch (e) {}
    }
    美化单图按钮();
}
function 应用单图按钮布局() {
    try {
        ui.sgBar.setVisibility(0);
        try { ui.sbExit.setVisibility(0); } catch (e2) {}
        try { if (本地看图) ui.sbCrop.setVisibility(0); } catch (eC1) {}
        try { ui.sgBar.setBaselineAligned(false); } catch (e) {}
        应用单图按钮尺寸();
        if (设置.单图按钮 === "竖版") {
            ui.sgBar.setOrientation(1);                       // 纵向
            var x = parseInt(设置.单图按钮X, 10), y = parseInt(设置.单图按钮Y, 10);
            if (!(x >= 0) || !(y >= 0)) {
                var dm = context.getResources().getDisplayMetrics();
                x = Math.max(0, Math.round(dm.widthPixels - 62 * (dm.density || 2.6)));
                y = Math.round(dm.heightPixels * 0.42);
            }
            放单图浮层(x, y, false);
        } else {
            ui.sgBar.setOrientation(0);                        // 横向
            放单图浮层(0, 0, true);
        }
    } catch (e) { 记日志("应用单图按钮布局失败：" + e); }
}
function 收起单图浮层() {
    结束单图按钮移动(false);
    try { ui.sgBar.setVisibility(8); } catch (e) {}
    try { ui.sbExit.setVisibility(8); } catch (e) {}
    try { ui.sbCrop.setVisibility(8); } catch (eC2) {}
}
var 单图按钮移动中 = false, _拖开始X = 0, _拖开始Y = 0, _拖起左 = 0, _拖起上 = 0, _拖动了 = false, _本手势可拖 = false;
function 进入单图按钮移动() {
    if (设置.单图按钮 !== "竖版") { toast("先到 相册(册) → ⚙ 里把「单图按钮」设为「竖版自由」，再长按拖动"); return; }
    单图按钮移动中 = true;
    try { ui.sbPrev.setAlpha(0.5); ui.sbNext.setAlpha(0.5); } catch (e) {}
    toast("移动模式：按住拖动摆好位置（不拖动＝点一下取消）");
    记日志("单图按钮：进入移动模式");
}
function 结束单图按钮移动(保存) {
    单图按钮移动中 = false;
    try { ui.sbPrev.setAlpha(1.0); ui.sbNext.setAlpha(1.0); } catch (e) {}
    if (保存) {
        try {
            var lp = ui.sgBar.getLayoutParams();
            设置.单图按钮X = lp.leftMargin; 设置.单图按钮Y = lp.topMargin; 存设置();
        } catch (e) {}
        toast("按钮位置已记住");
        记日志("单图按钮：位置已保存 (" + 设置.单图按钮X + "," + 设置.单图按钮Y + ")");
    }
}
function 挂单图按钮(b) {
    try { b.setOnLongClickListener(function () { 进入单图按钮移动(); return true; }); } catch (e) {}
    try {
        b.setOnTouchListener(new JavaAdapter(android.view.View.OnTouchListener, {
            onTouch: function (v, ev) {
                var a = ev.getAction();
                if (a === 0) {                               // DOWN
                    _本手势可拖 = (单图按钮移动中 === true);
                    if (!_本手势可拖) return false;          // 交回默认 → 点击/长按照常
                    _拖开始X = ev.getRawX(); _拖开始Y = ev.getRawY();
                    try { var lp = ui.sgBar.getLayoutParams(); _拖起左 = lp.leftMargin; _拖起上 = lp.topMargin; } catch (e) {}
                    _拖动了 = false; return true;
                }
                if (!_本手势可拖) return false;
                if (a === 2) {                               // MOVE
                    var dx = ev.getRawX() - _拖开始X, dy = ev.getRawY() - _拖开始Y;
                    if (Math.abs(dx) > 8 || Math.abs(dy) > 8) _拖动了 = true;
                    放单图浮层(_拖起左 + dx, _拖起上 + dy, false);
                    return true;
                }
                if (a === 1 || a === 3) {                    // UP / CANCEL
                    if (_拖动了) 结束单图按钮移动(true);      // 拖了 → 记住位置并结束
                    else 结束单图按钮移动(false);             // 没拖（点一下）→ 取消移动模式
                    return true;
                }
                return false;
            }
        }));
    } catch (e) {}
}

function 进入单图(起, 跳过检查) {
    var i = (typeof 起 === "number" && !isNaN(起) && 起 >= 0) ? 起 : 0;
    var 现页 = "";
    try { 现页 = String(wv.getUrl() || ""); } catch (e) {}
    var 本槽址 = "";
    try { if (网页槽[当前槽]) 本槽址 = String(网页槽[当前槽].u || ""); } catch (e) {}
    var 页身份 = /^https?:/i.test(现页) ? 现页 : (本槽址 || 现页);
    var 页面变了 = !!(抓图页 && 页身份 && /^https?:/i.test(页身份) && 页身份 !== 抓图页);
    if (!跳过检查 && (!列表.length || 页面变了)) {
        记日志("单图前检查：现页=" + 现页 + "  本槽=" + 本槽址 + "  抓图页=" + 抓图页 +
               "  列表=" + 列表.length +
               (页面变了 ? "  → 页面已换，先抓一次再进单图" : "  → 无列表，先抓一次再进单图"));
        待进单图 = -1;
        if (页面变了 && !页面就绪) 单图待刷新 = true;
        抓图();
        return;
    }
    if (!列表.length) { toast("这一页没抓到图片"); return; }
    if (i < 0 || i >= 列表.length) i = 0;
    懒挂单图();
    单图模式 = true;
    单图批目录 = "";
    try { 设图(ui.imgA, null); 设图(ui.imgB, null); } catch (e) {}
    try { ui.imgA.setAlpha(1.0); ui.imgB.setAlpha(1.0); } catch (e) {}
    前层 = true;
    try { ui.rightBar.setVisibility(8); } catch (e) {}
    try { ui.pvPanel.setVisibility(8); } catch (e) {}     // 抓取清单面板盖在下面，进来先收起
    try { ui.gridPanel.setVisibility(8); } catch (e) {}
    try { ui.singlePanel.setVisibility(0); } catch (e) {}
    本地看图 = false;
    单图Web开关(false);
    应用单图按钮布局(); 显示单图按钮();
    记日志("进入单图模式（共 " + 列表.length + " 张，起=" + (i + 1) + "）");
    落状态("进入单图");
    单图显示(i);
}
function 退出单图() {
    if (本地看图) {
        本地看图 = false;
        单图Web开关(false);
        单图模式 = false;
        单图令牌++;
        单图区释放();
        try { 设图(ui.imgA, null); 设图(ui.imgB, null); } catch (e) {}
        try { ui.imgA.setAlpha(1.0); ui.imgB.setAlpha(1.0); } catch (e) {}
        前层 = true;
        收起单图浮层();
        try { ui.singlePanel.setVisibility(8); } catch (e) {}
        try { ui.rightBar.setVisibility(0); } catch (e) {}
        if (相册可见) {
            try { ui.albumPanel.setVisibility(0); } catch (e) {}
            if (看图有改动) 刷新相册();
            else { try { 相册滚动触发(); } catch (e) {} }
        }
        else { ui.run(function () { 应用主视图(); }); }
        记日志("退出相册看图（回到相册）");
        return;
    }
    单图模式 = false;
    单图开锁();
    单图令牌++;
    try { 设图(ui.imgA, null); 设图(ui.imgB, null); } catch (e) {}
    try { ui.imgA.setAlpha(1.0); ui.imgB.setAlpha(1.0); } catch (e) {}
    前层 = true;
    彻底清缓存();       // 释放内存
    收起单图浮层();
    try { ui.singlePanel.setVisibility(8); } catch (e) {}
    try { ui.rightBar.setVisibility(0); } catch (e) {}
    ui.run(function () { 应用主视图(); });
    记日志("退出单图模式");
    落状态("退出单图");
}
function 单图显示(i) {
    if (本地看图) return;
    if (!列表.length) return;
    if (i < 0) { toast("已是第一张"); return; }
    if (i >= 列表.length) { toast("已是最后一张"); return; }
    单图索引 = i;
    翻页提醒已给 = false;
    单图上锁();
    var it = 列表[i];
    var 令牌 = ++单图令牌;
    var 尺 = (it.w && it.h) ? (it.w + "x" + it.h) : "尺寸?";
    var 名 = 从URL取显示名(it.u);
    var 已缓存 = !!图缓存[it.u];
    ui.run(function () {
        if (令牌 !== 单图令牌) return;
        try { 记日志("切图 " + (i + 1) + "/" + 列表.length + "  切之前屏上有旧图=" + (!!(ui.imgA.getDrawable() || ui.imgB.getDrawable()))); } catch (e) {}
        try { ui.singleInfo.setText("第 " + (i + 1) + " / " + 列表.length + " 张   " + 尺 + "   " + 名 + (已缓存 ? "" : "   （取图中…）")); } catch (e) {}
    });
    threads.start(function () {
      try {
        var bmp = 图缓存[it.u];
        var 轮 = 0, 兜底过 = false, 上次半长 = 0;
        while (!bmp) {
            if (令牌 !== 单图令牌) return;              // 已退出/翻页 → 让位
            bmp = 图缓存[it.u];
            if (!bmp) {
                var b0 = 读本地缓存(it.u);
                if (b0) {
                    bmp = 解码图(b0);
                    if (bmp) { 图缓存[it.u] = bmp; 缓存顺序.push(it.u); 清缓存(); 缓存命中++; }
                    else 缓存未命中++;
                } else 缓存未命中++;
            }
            if (bmp) break;
            if (令牌 !== 单图令牌) return;
            try {
                var 半 = 取半图字节(it.u);
                if (半 && 半.length > 上次半长 * 1.15 + 8192) {
                    var pb = 解码图(半);
                    if (pb) {
                        上次半长 = 半.length;
                        var 半KB = Math.round(半.length / 1024);
                        ui.run(function () { if (令牌 === 单图令牌) 显示位图(pb); });
                        单图提示(i, "半张渐显…（已收 " + 半KB + "KB，继续下）");
                    }
                }
            } catch (eS) {}
            轮++;
            if (轮 <= 4) {
                催网页版下载(it.u);
                if (轮 === 1) 单图提示(i, "正在取图…（已请网页版协助下载）");
                try { sleep(700); } catch (e) { return; }
            } else if (轮 <= 8) {
                if (!兜底过) { 兜底过 = true; 单图提示(i, "网页版还没送到 → 兜底自己下这一张…"); }
                自下兜底(it.u);
                if (轮 % 2 === 0) 催网页版下载(it.u);
                try { sleep(900); } catch (e) { return; }
            } else {
                催网页版下载(it.u);
                if (轮 % 4 === 0) 自下兜底(it.u);
                if (轮 % 4 === 0) 单图提示(i, "仍在取图…（第 " + 轮 + " 次，没看到不会跳下一张）");
                try { sleep(1500); } catch (e) { return; }
            }
        }
        if (令牌 !== 单图令牌) return;
        ui.run(function () {
            if (令牌 !== 单图令牌) return;
            显示位图(bmp);
            单图开锁();
            try { ui.singleInfo.setText("第 " + (i + 1) + " / " + 列表.length + " 张   " + 尺 + "   " + 名); } catch (e) {}
        });
        记日志("单图 " + (i + 1) + "/" + 列表.length + " 载入 " + 名 + (轮 ? ("（等了 " + 轮 + " 轮）") : ""));
        落状态("单图载入 " + (i + 1));
        预取邻居(i);
      } catch (eLoop) {
        记日志("单图载入循环异常（已兜住，交给自愈巡线/看门狗）：" + eLoop);
      }
    });
}
function 单图提示(i, 尾注) {
    try {
        ui.run(function () {
            if (!单图模式) return;
            var it = 列表[i]; if (!it) return;
            var 尺 = (it.w && it.h) ? (it.w + "x" + it.h) : "尺寸?";
            try { ui.singleInfo.setText("第 " + (i + 1) + " / " + 列表.length + " 张   " + 尺 + "   " + 从URL取显示名(it.u) + "   " + 尾注); } catch (e) {}
        });
    } catch (e) {}
}
function 单图上一张() {
    if (本地看图) { 看图上一张(); return; }
    if (单图载入中) 记日志("后退：第 " + (单图索引 + 1) + " 张还在载入，照退（用户口径：后退不许拦）");
    单图显示(单图索引 - 1);
}
function 单图下一张() {
    if (本地看图) { 看图下一张(); return; }
    if (单图载入中) {
        记日志("翻页被拦：第 " + (单图索引 + 1) + " 张还在载入，暂不跳到第 " + (单图索引 + 2) + " 张");
        if (!翻页提醒已给) { 翻页提醒已给 = true; toast("这张还在载入，请稍候…"); }
        return;
    }
    单图显示(单图索引 + 1);
}
// 存下当前这张 → 自动跳下一张
function 单图下载下一张() {
    if (本地看图) return;
    if (!列表.length) return;
    var it = 列表[单图索引];
    if (!it) return;
    if (下载中) { toast("正在下载中…"); return; }
    var 位置 = 单图索引;
    var 单图要加密 = true;
    下载中 = true;
    显示遮罩("正在下载这张…");
    threads.start(function () {
        try {
            if (!单图批目录) {
                单图批目录 = 相册目录();
                try { files.ensureDir(单图批目录 + "/"); } catch (e) {}
                try {
                    var 根9 = String(设置.目录 || "").replace(/\/+$/, "");
                    var s9 = String(单图批目录);
                    单图要加密 = 夹要加密((根9 && s9.indexOf(根9) === 0) ? 规范夹键(s9.substring(根9.length)) : "");
                } catch (e9) {}
            }
            var 名 = 下一前缀() + "_" + 取文件名(it);
            if (单图要加密) 名 = 换成fox名(名);
            var 路径 = 防覆盖(单图批目录, 名);
            var r = null, b = 读本地缓存(it.u);
            if (b) { 缓存命中++; }
            else {
                缓存未命中++;
                r = http.get(it.u, { headers: 选头(it.u) });
                b = r.body.bytes();
                if (r.statusCode !== 200) throw new Error("HTTP " + r.statusCode);
                写本地缓存(it.u, b);
            }
            if (单图要加密) {
                if (!落盘加密图(路径, b)) throw new Error("加密落盘失败（见日志）");
            } else {
                var fos9 = new java.io.FileOutputStream(路径);
                try { fos9.write(b); } finally { try { fos9.close(); } catch (e91) {} }
            }
            try { media.scanFile(路径); } catch (e) {}
            记日志("单图保存成功：" + 名 + " " + b.length + "B → " + 单图批目录);
            toast("已保存：" + 名);
        } catch (e) {
            记日志("单图保存失败：" + e);
            toast("下载失败：" + e);
        }
        隐藏遮罩();
        下载中 = false;
        ui.run(function () { if (单图模式) { 单图开锁(); 单图显示(单图索引 + 1); } });
    });
}

// 七、状态文件（供电脑端读取验收）
function 落状态(备注) {
    try {
        var 选中数 = 0;
        for (var i = 0; i < 选中.length; i++) if (选中[i]) 选中数++;
        var 快照 = {
            版本: APP_VERSION,
            页面就绪: 页面就绪,
            当前页: 当前页,
            抓图页: 抓图页,
            标题: 当前标题,
            收藏数: (设置.收藏 || []).length,
            收藏: (设置.收藏 || []).slice(0, 20),
            全部图: 全部图.length,
            列表: 列表.length,
            选中: 选中数,
            顺序: 设置.顺序,
            倒序: 设置.倒序,
            主视图: 设置.主视图,
            单图模式: 单图模式,
            单图索引: 单图索引,
            单图载入中: 单图载入中,
            单图批目录: 单图批目录,
            单图按钮: 设置.单图按钮,
            相册模式: 设置.相册模式,
            相册排序: 设置.相册排序,
            相册多选: 相册选择模式,
            相册选中数: 相册选中数(),
            相册展开夹: 相册展开夹,
            收藏视图: 相册收藏视图,
            右栏: (function () { try { return ui.rightBar.getVisibility(); } catch (e) { return -1; } })(),
            本地收藏数: (设置.本地收藏 || []).length,
            本地收藏可显: 有效收藏数(),
            缓存张数: (function () { var n = 0; for (var k in 图缓存) n++; return n; })(),
            缓存命中: 缓存命中,
            缓存未命中: 缓存未命中,
            相册缩图命中: 相册缩图命中,
            相册缩图未命中: 相册缩图未命中,
            缩图待做: 缩图队列.length + 缩图缓队.length,
            本地缓存文件数: 本地缓存文件数(),
            缓存MB: 本地缓存MB(),
            缓存上限MB: (parseInt(设置.缓存上限MB, 10) || 0),
            实时搬图: 搬图数,
            缓存喂网页: 缓存喂网页数,
            等网页版命中: 等网页版命中,
            等网页版空手: 等网页版空手,
            预热代: 预热代,
            下载中: 下载中,
            云同步: {
                实例号: 本机实例,
                默认上传机: 同步态.默认实例,
                我是上传机: (同步态.默认实例 === 本机实例),
                自动开: 同步设置.自动开,
                间隔秒: 同步设置.间隔秒,
                节流秒: 同步设置.节流秒,
                待上传: 同步态.待上传,
                待下载: 同步态.待下载,
                已忽略: 同步态.忽略,
                已传: 同步态.已传,
                忙: 同步态.忙,
                阶段: 同步态.阶段,
                说明: 同步态.说明,
                上次: 同步态.上次
            },
            设置: 设置,
            日志尾部: 日志行.slice(-6),
            备注: 备注 || "",
            时间: 现在()
        };
        threads.start(function () {
            try { files.write(状态文件, JSON.stringify(快照, null, 2)); } catch (e) {}
        });
    } catch (e) {}
}

// 八、面板与按钮
function 密度() { try { return context.getResources().getDisplayMetrics().density; } catch (e) { return 2.625; } }
function 涂(控件, 圆角) {
    try {
        var d = new android.graphics.drawable.GradientDrawable();
        d.setShape(android.graphics.drawable.GradientDrawable.RECTANGLE);
        d.setCornerRadius(圆角);
        d.setColor(android.graphics.Color.argb(0xE6, 0, 0, 0));
        d.setStroke(2, android.graphics.Color.parseColor("#80FFFFFF"));
        控件.setBackground(d);
    } catch (e) {}
}
function 美化按钮() {
    var 圆角 = Math.floor(53 * 0.25);
    [ui.btnGrab, ui.btnView, ui.btnSingle, ui.btnAlbum, ui.btnSet].forEach(function (b) { 涂(b, 圆角); });
    try { ui.btnView.setText("缩"); } catch (e) {}
}
var CPU上次样本 = null, 温上次刻 = 0, 温缓存值 = "--";
function 读文件文本(p) {
    try {
        var fis = new java.io.FileInputStream(p);
        var bos = new java.io.ByteArrayOutputStream();
        var b = java.lang.reflect.Array.newInstance(java.lang.Byte.TYPE, 4096), n;
        while ((n = fis.read(b)) > 0) bos.write(b, 0, n);
        fis.close();
        return new java.lang.String(bos.toByteArray(), "UTF-8");
    } catch (e) { return ""; }
}
function 采CPU样本() {          // v5.13：差分采样，借5秒一刷天然分拍，零阻塞；首次无基线返回 null
    var 自s = 读文件文本("/proc/self/stat"), 首 = 读文件文本("/proc/stat");
    var now = java.lang.System.currentTimeMillis(), 本秒 = 0, 全忙 = 0, 全总 = 0;
    try {
        var fld = 自s.substring(自s.lastIndexOf(")") + 2).split(" ");
        本秒 = (parseInt(fld[11], 10) + parseInt(fld[12], 10)) / 100;   // utime+stime，tick=100/s
    } catch (e1) {}
    try {
        var t = 首.substring(0, 首.indexOf("\n") + 1).trim().split(/\s+/);
        for (var i = 1; i < t.length; i++) 全总 += parseInt(t[i], 10);
        全忙 = 全总 - parseInt(t[4], 10) - parseInt(t[5], 10);   // 减 idle 与 iowait
    } catch (e2) {}
    var r = null;
    if (CPU上次样本 && now > CPU上次样本.t) {
        var dt = (now - CPU上次样本.t) / 1000;
        var 全d = 全总 - CPU上次样本.总;
        r = { 本: Math.min(999, Math.round((本秒 - CPU上次样本.本) / dt * 100) / 100),
              全: (全d > 0) ? Math.round((全忙 - CPU上次样本.忙) / 全d * 1000) / 10 : 0 };
    }
    CPU上次样本 = { t: now, 本: 本秒, 忙: 全忙, 总: 全总 };
    return r;
}
function 读CPU温度() {          // v5.13：thermal_zone 找 cpu/soc 最热一颗，30 秒缓存
    var now = Date.now();
    if (now - 温上次刻 < 30000) return 温缓存值;
    var 最热 = null;
    for (var i = 0; i <= 15; i++) {
        try {
            var ty = 读文件文本("/sys/class/thermal/thermal_zone" + i + "/type").trim().toLowerCase();
            if (ty && (ty.indexOf("cpu") >= 0 || ty.indexOf("soc") >= 0)) {
                var tv = parseInt(读文件文本("/sys/class/thermal/thermal_zone" + i + "/temp").trim(), 10);
                if (tv > 20000 && (最热 === null || tv > 最热)) 最热 = tv;
            }
        } catch (eT) {}
    }
    温缓存值 = (最热 !== null) ? (Math.round(最热 / 100) / 10) + "℃" : "--";
    温上次刻 = now;
    return 温缓存值;
}
function 堆行文本() {
    var rt = java.lang.Runtime.getRuntime();
    var 限 = Math.round(rt.maxMemory() / 1048576), 分 = Math.round(rt.totalMemory() / 1048576);
    var 用 = Math.round((rt.totalMemory() - rt.freeMemory()) / 1048576);
    var 补 = "";
    try { var c = 采CPU样本(); if (c) 补 += " | CPU：本" + c.本 + "% 全" + c.全 + "% 温" + 读CPU温度(); } catch (eC) {}
    return "堆内存：限" + 限 + "M 分" + 分 + "M 用" + 用 + "M 空" + (分 - 用) + "M · " + (typeof 是打包壳 !== "undefined" && 是打包壳 ? "独立APK" : "主壳") + 补;
}
function 刷新设置显示() {
    try { ui.mwV.setText(设置.最小宽 === 0 ? "不限" : (设置.最小宽 + "")); } catch (e) {}
    try { ui.mhV.setText(设置.最小高 === 0 ? "不限" : (设置.最小高 + "")); } catch (e) {}
    try { ui.xwV.setText(设置.最大宽 === 0 ? "不限" : (设置.最大宽 + "")); } catch (e) {}
    try { ui.xhV.setText(设置.最大高 === 0 ? "不限" : (设置.最大高 + "")); } catch (e) {}
    try { ui.dirText.setText("保存到：" + 设置.目录); } catch (e) {}
    try { ui.heapLine.setText(堆行文本()); } catch (eH) {}
    try {
        var _单 = (设置.并列只展 !== false);
        ui.parTog.setText(_单 ? "开✓" : "关");
        ui.parTog.setTextColor(android.graphics.Color.parseColor(_单 ? "#7CFC00" : "#FFFFFF"));
    } catch (eP0) {}
    try {
        ui.refTog.setText(设置.带Referer ? "开✓" : "关");
        ui.refTog.setTextColor(设置.带Referer
            ? android.graphics.Color.parseColor("#7CFC00")
            : android.graphics.Color.parseColor("#FFFFFF"));
    } catch (e) {}
    try {
        ui.uaTog.setText(设置.伪装UA ? "开✓" : "关");
        ui.uaTog.setTextColor(设置.伪装UA
            ? android.graphics.Color.parseColor("#7CFC00")
            : android.graphics.Color.parseColor("#FFFFFF"));
    } catch (e) {}
    try {
        ui.preTog.setText(设置.预存全页 ? "开✓" : "关");
        ui.preTog.setTextColor(设置.预存全页
            ? android.graphics.Color.parseColor("#7CFC00")
            : android.graphics.Color.parseColor("#FFFFFF"));
    } catch (e) {}
    try {
        var 高 = android.graphics.Color.parseColor("#7CFC00"), 常 = android.graphics.Color.parseColor("#FFFFFF");
        var 启 = (设置.启动页 === "网页" || 设置.启动页 === "相册") ? 设置.启动页 : "自动";
        ui.stWeb.setTextColor(启 === "网页" ? 高 : 常);
        ui.stAlbum.setTextColor(启 === "相册" ? 高 : 常);
        ui.stAuto.setTextColor(启 === "自动" ? 高 : 常);
    } catch (e) {}
    try {
        ui.smartTog.setText(设置.智能凑竖版 ? "开✓" : "关");
        ui.smartTog.setTextColor(设置.智能凑竖版
            ? android.graphics.Color.parseColor("#7CFC00")
            : android.graphics.Color.parseColor("#FFFFFF"));
    } catch (e) {}
    try { ui.smartN.setText("" + (parseInt(设置.凑竖版N, 10) || 7)); } catch (e) {}
    try {
        var 上限MB = parseInt(设置.缓存上限MB, 10) || 0;
        ui.capV.setText(上限MB <= 0 ? "不限" : (上限MB + "MB"));
    } catch (e) {}
    高亮排布();
    高亮顺序();
}
function 高亮排布() {
    var 高 = android.graphics.Color.parseColor("#7CFC00"), 常 = android.graphics.Color.parseColor("#FFFFFF");
    try { ui.layFit.setTextColor(设置.全图排布 === "填充" ? 高 : 常); } catch (e) {}
    try { ui.layCrop.setTextColor(设置.全图排布 === "剪裁" ? 高 : 常); } catch (e) {}
    try { ui.layOrig.setTextColor(设置.全图排布 === "原比例" ? 高 : 常); } catch (e) {}
}
function 设全图排布(m) {
    if (m !== "填充" && m !== "剪裁" && m !== "原比例") return;
    设置.全图排布 = m; 存设置(); 刷新设置显示();
    if (全部图.length) ui.run(function () { 重刷网格(); });   // 只影响网格长相：重建网格，立刻看到效果
}
function 设智能凑竖版(开) {
    设置.智能凑竖版 = !!开; 存设置(); 刷新设置显示();
    if (全部图.length) ui.run(function () { 重刷网格(); });   // 只影响网格长相：重建网格，立刻看到效果
}
function 改凑竖版N(步) {
    var v = (parseInt(设置.凑竖版N, 10) || 7) + 步;
    if (v < 1) v = 1;
    if (v > 50) v = 50;
    设置.凑竖版N = v; 存设置(); 刷新设置显示();
    if (全部图.length) ui.run(function () { 重刷网格(); });
}
function 设缓存上限(mb) {
    mb = parseInt(mb, 10) || 0;
    if (mb < 0) mb = 0;
    if (mb > 8192) mb = 8192;
    设置.缓存上限MB = mb; 存设置(); 刷新设置显示();
    缓存上次整理 = 0;          // 解除节流，马上按新上限整一次
    整理缓存();
    toast(mb <= 0 ? "缓存上限：不限制" : "缓存上限：" + mb + "MB");
}
function 改缓存上限(步) {
    var v = (parseInt(设置.缓存上限MB, 10) || 0) + 步;
    if (v < 0) v = 0;
    if (v > 8192) v = 8192;
    设缓存上限(v);
}
function 高亮顺序() {
    var 选中色 = "#7CFC00", 普通色 = "#FFFFFF";
    try { ui.oPage.setTextColor(设置.顺序 === "网页" ? android.graphics.Color.parseColor(选中色) : android.graphics.Color.parseColor(普通色)); } catch (e) {}
    try { ui.oW.setTextColor(设置.顺序 === "宽" ? android.graphics.Color.parseColor(选中色) : android.graphics.Color.parseColor(普通色)); } catch (e) {}
    try { ui.oH.setTextColor(设置.顺序 === "高" ? android.graphics.Color.parseColor(选中色) : android.graphics.Color.parseColor(普通色)); } catch (e) {}
    try { ui.oA.setTextColor(设置.顺序 === "面积" ? android.graphics.Color.parseColor(选中色) : android.graphics.Color.parseColor(普通色)); } catch (e) {}
    try { ui.oRev.setText(设置.倒序 ? "倒序✓" : "倒序"); } catch (e) {}
}

function 改尺寸(键, 步) {
    var v = 设置[键] + 步;
    if (v < 0) v = 0;
    if (v > 20000) v = 20000;
    设置[键] = v;
    存设置(); 刷新设置显示();
    if (全部图.length) { 重新计算列表(); ui.run(function () { 重刷视图(); }); }
}
function 设顺序(o) {
    设置.顺序 = o; 存设置(); 刷新设置显示();
    if (全部图.length) { 重新计算列表(); ui.run(function () { 重刷视图(); }); }
}
function 切倒序() {
    设置.倒序 = !设置.倒序; 存设置(); 刷新设置显示();
    if (全部图.length) { 重新计算列表(); ui.run(function () { 重刷视图(); }); }
}
function 改目录() {
    threads.start(function () {
        var v = dialogs.rawInput("保存目录（绝对路径）", 设置.目录);
        if (!v) return;
        var 旧 = String(设置.目录 || "").replace(/\/+$/, "");
        var 新 = String(v).replace(/\s+$/, "").replace(/\/+$/, "");
        if (!新) return;
        if (旧 && 新 !== 旧 && files.isDir(旧)) {
            var 有货 = false;
            try { 有货 = files.listDir(旧).length > 0; } catch (e0) {}
            if (有货) {
                var 搬 = false;
                dialogs.confirm("迁移下载文件夹",
                    "要把旧目录里现有的图和文件夹搬过去吗？\n\n旧：" + 旧 + "\n新：" + 新 +
                    "\n\n「确定」＝迁移/重命名（全部搬进新目录）\n「取消」＝只改设置，旧文件留在原地",
                    function (ok) {
                        if (ok) { 搬 = true; 搬下载根(旧, 新); }
                        设置.目录 = 新; 存设置();
                        ui.run(function () { try { 刷新设置显示(); 刷新相册(); } catch (e1) {} });
                        if (搬) { try { toast("迁移完成"); } catch (e2) {} }
                    });
                return;
            }
        }
        设置.目录 = 新; 存设置();
        ui.run(function () { try { 刷新设置显示(); } catch (e1) {} });
    });
}
function 搬下载根(旧, 新) {
    try {
        files.ensureDir(新 + "/");
        var 们 = files.listDir(旧);
        var 成 = 0;
        for (var i = 0; i < 们.length; i++) {
            var 源 = 拼路径(旧, 们[i]);
            var 落 = 拼路径(新, 们[i]);
            if (files.exists(落)) {   // 新根已有同名 → 自动加序号，绝不覆盖
                var 后 = 1;
                while (files.exists(拼路径(新, 们[i] + "_" + 后))) 后++;
                落 = 拼路径(新, 们[i] + "_" + 后);
            }
            if (!files.move(源, 落)) 记日志("迁移失败：" + 源 + " → " + 落);
            else 成++;
        }
        记日志("下载根迁移完成：搬 " + 成 + "/" + 们.length + " 项  " + 旧 + " → " + 新);
        夹计数清账();
    } catch (e) { 记日志("下载根迁移异常：" + e); }
}

try { ui.btnGo.on("click", function () { 打开(ui.urlBox.getText().toString()); }); } catch (e) {}
try { ui.urlBox.setOnEditorActionListener(new JavaAdapter(android.widget.TextView.OnEditorActionListener, {
    onEditorAction: function (v, actionId, event) { 打开(v.getText().toString()); try { 隐藏键盘(); } catch (e) {} return true; }
})); } catch (e) {}
try { ui.btnSmart.on("click", function () { 智能按钮(); }); } catch (e) {}
try { ui.btnFav.on("click", function () { 弹收藏列表(); }); } catch (e) {}
try { ui.btnFav.on("long_click", function () { 切换收藏(); }); } catch (e) {}
try { ui.btnReload.on("click", function () { 刷新页(); }); } catch (e) {}
try { ui.urlBox.on("click", function () {
    var 现 = ""; try { 现 = ui.urlBox.getText().toString(); } catch (e) {}
    if (现 && 现.length) return;                                  // 有内容＝正常编辑，不打扰
    if (!(设置.历史URL && 设置.历史URL.length)) return;
    选历史();
}); } catch (e) {}
try { ui.urlBox.on("long_click", function () { 选历史(); }); } catch (e) {}
function 隐藏键盘() { try { var im = context.getSystemService(context.INPUT_METHOD_SERVICE); im.hideSoftInputFromWindow(ui.urlBox.getWindowToken(), 0); } catch (e) {} }

//   原版模式下＝浏览器"后退"（照旧）。
try { ui.btnBack.on("click", function () {
    var 在缩略 = false;
    try { 在缩略 = (ui.gridPanel.getVisibility() === 0); } catch (e) {}
    if (在缩略) { 切换主视图(); return; }
    if (池后退()) { }
    else if (wv.canGoBack()) { 刚点了后退 = true; wv.goBack(); }
    else toast("已是第一页");
}); } catch (e) {}
try { ui.btnGrab.on("click", function () { 抓图(); }); } catch (e) {}
try { ui.btnSingle.on("click", function () { 进入单图(); }); } catch (e) {}
try { ui.btnSet.on("click", function () { 刷新设置显示(); ui.setPanel.setVisibility(0); }); } catch (e) {}
try { setInterval(function () { ui.run(function () { try { if (ui.setPanel.getVisibility() === 0) ui.heapLine.setText(堆行文本()); } catch (eHv) {} }); }, 5000); } catch (eHi) {}
try { ui.setClose.on("click", function () { ui.setPanel.setVisibility(8); }); } catch (e) {}
try {
    ui.parTog.on("click", function () {
        设置.并列只展 = (设置.并列只展 === false);   // 开↔关
        存设置();
        try { 刷新相册设置显示(); } catch (eR1) {}
        if (设置.并列只展) {                          // 切回单展：把多开的都收掉，立刻回到"只开一个"
            try { 清展开(); 相册展开夹 = ""; 相册当前图组 = []; 刷新相册(); } catch (eR2) {}
        }
        try { toast(设置.并列只展 ? "并列夹只展开一个（开新的会关旧的）" : "并列夹同展：展开多少都不自动收"); } catch (eR3) {}
    });
} catch (e) {}
try {
    ui.btnExit.on("click", function () {
        try {
            dialogs.confirm("退出软件", "会销毁网页内核、释放内存，并结束整个 AutoX 进程（狐狸助手也会一起关闭，下次需重新打开）。", function (ok) {
                if (ok) { try { 真退出(); } catch (eX0) {} }
            });
        } catch (eX1) { try { 真退出(); } catch (eX2) {} }
    });
} catch (e) {}
try { ui.synOpen.on("click", function () { ui.setPanel.setVisibility(8); 开同步面板(); }); } catch (e) {}
try { ui.alSync.on("click", function () { 开同步面板(); }); } catch (e) {}
try { ui.btnView.on("click", function () { 切换主视图(); }); } catch (e) {}

try { ui.sbPrev.on("click", function () { 单图上一张(); }); } catch (e) {}
try { ui.sbNext.on("click", function () { 单图下一张(); }); } catch (e) {}
try { ui.sbDl.on("click", function () { 单图下载下一张(); }); } catch (e) {}
try { ui.sbLoop.on("click", function () { 切换看图循环(); }); } catch (e) {}
try { ui.sbExit.on("click", function () { 退出单图(); }); } catch (e) {}
try { ui.sbFav.on("click", function () { 单图收藏(); }); } catch (e) {}
try { ui.sbDel.on("click", function () { 单图删除(); }); } catch (e) {}
try { ui.sbCrop.on("click", function () { 进入裁剪(); }); } catch (e) {}

var _swX = 0, _swY = 0, _swT = 0, _上次滑动 = 0;
var 单图缩倍 = 1, 单图移X = 0, 单图移Y = 0, 单图缩视图 = null;
var 本轮捏合 = false, 本轮平移 = false, _平X = 0, _平Y = 0, 上轮缩中 = false;
var _起倍 = 1, _起距 = 1, _起中X = 0, _起中Y = 0, _起移X = 0, _起移Y = 0;
var 缩放检测 = null;
var 单图手势已挂 = false;
function 懒挂单图() {
    if (单图手势已挂) return;
    单图手势已挂 = true;
    try { [ui.sbPrev, ui.sbFav, ui.sbDel, ui.sbDl, ui.sbLoop, ui.sbNext].forEach(挂单图按钮); } catch (eG0) {}
    try { 美化单图按钮(); } catch (eG1) {}
    try { 应用图层型(); } catch (eG2) {}
    try {
    缩放检测 = new android.view.ScaleGestureDetector(context, new JavaAdapter(android.view.ScaleGestureDetector.OnScaleGestureListener, {
        onScaleBegin: function (d) {
            try {
                var v0 = 单图活动图();
                _起倍 = 单图缩倍 > 0 ? 单图缩倍 : 1;
                _起距 = d.getCurrentSpan(); if (!(_起距 > 0)) _起距 = 1;
                _起中X = d.getFocusX(); _起中Y = d.getFocusY();
                _起移X = 单图移X; _起移Y = 单图移Y;
                单图缩视图 = v0;
                本轮捏合 = true;
                if (v0 && v0.getDrawable()) {
                    var d0 = v0.getDrawable();
                    记日志("捏合开始 层=" + (v0 === ui.imgA ? "A" : "B") + " 视=" + v0.getWidth() + "x" + v0.getHeight()
                        + " 图=" + d0.getIntrinsicWidth() + "x" + d0.getIntrinsicHeight()
                        + " 倍=" + 单图缩倍.toFixed(2) + " 移=" + Math.round(单图移X) + "," + Math.round(单图移Y)
                        + " 起距=" + Math.round(_起距));
                } else 记日志("捏合开始 无活动图");
            } catch (eD) {}
            return true;
        },
        onScale: function (d) {
            try {
                var v = 单图活动图(); if (!v) return true;
                var vw = v.getWidth(), vh = v.getHeight();
                if (vw <= 0 || vh <= 0) return true;
                var 距 = d.getCurrentSpan();
                var 比 = (距 > 0 && _起距 > 0) ? 距 / _起距 : 1;
                var 倍 = _起倍 * 比;
                if (倍 < 1) 倍 = 1;
                if (倍 > 6) 倍 = 6;
                var k = 倍 / _起倍;
                var 中X = d.getFocusX(), 中Y = d.getFocusY();
                单图移X = k * _起移X + (中X - k * _起中X) + (k - 1) * vw / 2;
                单图移Y = k * _起移Y + (中Y - k * _起中Y) + (k - 1) * vh / 2;
                单图缩倍 = 倍; 单图缩视图 = v; 本轮捏合 = true;
                if (单图缩倍 <= 1.02) { 单图缩倍 = 1; 单图移X = 0; 单图移Y = 0; 单图缩放复位(v); }
                else 单图应用缩放(v);
            } catch (e) {}
            return true;
        },
        onScaleEnd: function (d) {
            try {
                var v0 = 单图活动图();
                var dm = context.getResources().getDisplayMetrics();
                if (v0) 记日志("捏合结束 倍=" + 单图缩倍.toFixed(2) + " 视=" + v0.getWidth() + "x" + v0.getHeight()
                    + " 屏=" + dm.widthPixels + "x" + dm.heightPixels);
                else 记日志("捏合结束（无活动图）");
            } catch (eD) {}
        }
    }));
} catch (e) { 缩放检测 = null; try { 记日志("缩放手势初始化失败：" + e); } catch (e2) {} }
try {
    var 滑监听 = new JavaAdapter(android.view.View.OnTouchListener, {
        onTouch: function (v, ev) {
            try { if (缩放检测) 缩放检测.onTouchEvent(ev); } catch (e) {}
            var 缩中 = false; try { 缩中 = 缩放检测 && 缩放检测.isInProgress(); } catch (e) {}
            var a = ev.getAction() & 255;
            if (a === 0) {                  // ACTION_DOWN
                _swX = ev.getRawX(); _swY = ev.getRawY(); _swT = Date.now();
                _平X = ev.getX(); _平Y = ev.getY();
                本轮捏合 = false; 本轮平移 = (单图缩倍 > 1);
                return true;
            }
            if (a === 2) {                  // ACTION_MOVE
                if (上轮缩中 && !缩中) { _平X = ev.getX(); _平Y = ev.getY(); }
                上轮缩中 = 缩中;
                if (缩中) return true;
                if ((单图缩倍 > 1 || 裁剪模式) && 单图缩视图) {   // 放大态或剪切态：单指拖动＝平移
                    var pdx = ev.getX() - _平X, pdy = ev.getY() - _平Y;
                    if (Math.abs(pdx) + Math.abs(pdy) > 2) 本轮平移 = true;
                    单图移X += pdx; 单图移Y += pdy;
                    _平X = ev.getX(); _平Y = ev.getY();
                    单图应用缩放(单图缩视图);
                }
                return true;
            }
            if (a === 1 || a === 3) {       // ACTION_UP / CANCEL
                if (缩中) return true;
                if (本轮捏合) {
                    if (单图缩倍 <= 1.02 && 单图缩视图) 单图缩放复位(单图缩视图);
                    return true;
                }
                if (裁剪模式) return true;   // v4.39：剪切态禁止翻页，滑屏只平移图片，退出剪切才能翻页
                if (单图缩倍 > 1 || 本轮平移) return true;   // 放大态松手＝只是平移结束
                var dx = ev.getRawX() - _swX;
                var dy = ev.getRawY() - _swY;
                var dt = Date.now() - _swT;
                var 够横 = Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.3 && dt < 900;
                var 够竖 = Math.abs(dy) > 70 && Math.abs(dy) > Math.abs(dx) * 1.3 && dt < 900;
                if (够横 || 够竖) {
                    var nowT = Date.now();
                    if (nowT - _上次滑动 > 350) {
                        _上次滑动 = nowT;
                        if (够横) {
                            记日志("滑动触发 " + (dx < 0 ? "左→下一张" : "右→上一张") + "  dx=" + Math.round(dx) + " dy=" + Math.round(dy) + " dt=" + dt);
                            if (dx < 0) 单图下一张(); else 单图上一张();
                        } else {
                            记日志("滑动触发(抖音) " + (dy < 0 ? "上滑→下一张" : "下滑→上一张") + "  dx=" + Math.round(dx) + " dy=" + Math.round(dy) + " dt=" + dt);
                            if (dy < 0) 单图下一张(); else 单图上一张();
                        }
                    } else {
                        记日志("滑动去抖忽略  dx=" + Math.round(dx) + " dy=" + Math.round(dy) + " dt=" + dt);
                    }
                }
                return true;
            }
            return false;
        }
    });
    [ui.imgA, ui.imgB].forEach(function (v) {
        try { v.setClickable(true); v.setOnTouchListener(滑监听); } catch (e) {}
    });
} catch (e) { 记日志("滑动监听挂载失败：" + e); }
}

try { ui.mwM.on("click", function () { 改尺寸("最小宽", -50); }); } catch (e) {}
try { ui.mwP.on("click", function () { 改尺寸("最小宽", +50); }); } catch (e) {}
try { ui.mhM.on("click", function () { 改尺寸("最小高", -50); }); } catch (e) {}
try { ui.mhP.on("click", function () { 改尺寸("最小高", +50); }); } catch (e) {}
try { ui.xwM.on("click", function () { 改尺寸("最大宽", -50); }); } catch (e) {}
try { ui.xwP.on("click", function () { 改尺寸("最大宽", +50); }); } catch (e) {}
try { ui.xhM.on("click", function () { 改尺寸("最大高", -50); }); } catch (e) {}
try { ui.xhP.on("click", function () { 改尺寸("最大高", +50); }); } catch (e) {}
try { ui.oPage.on("click", function () { 设顺序("网页"); }); } catch (e) {}
try { ui.oW.on("click", function () { 设顺序("宽"); }); } catch (e) {}
try { ui.oH.on("click", function () { 设顺序("高"); }); } catch (e) {}
try { ui.oA.on("click", function () { 设顺序("面积"); }); } catch (e) {}
try { ui.oRev.on("click", function () { 切倒序(); }); } catch (e) {}
try { ui.dirText.on("click", function () { 改目录(); }); } catch (e) {}
try { ui.refTog.on("click", function () {
    设置.带Referer = !设置.带Referer;
    存设置(); 刷新设置显示();
    toast("Referer：" + (设置.带Referer ? "带" : "不带"));
}); } catch (e) {}

function 应用UA(v) {
    try {
        if (!v || !v.getSettings) return;
        var st = v.getSettings();
        if (!设置.伪装UA) {
            if (typeof 原生UA === "string" && 原生UA) st.setUserAgentString(原生UA);
            return;
        }
        var u0 = String(st.getUserAgentString() || 原生UA || "");
        if (u0.indexOf("Chrome/") >= 0 && (u0.indexOf("; wv)") >= 0 || u0.indexOf("Version/4.0") >= 0)) {
            st.setUserAgentString(u0.replace("; wv)", ")").replace(/Version\/[\d.]+\s*/g, "").trim());
        }
    } catch (e) {}
}
function 切伪装UA() {
    设置.伪装UA = !设置.伪装UA;
    存设置(); 刷新设置显示();
    try {
        for (var i = 0; i < (网页槽 || []).length; i++) {
            if (!网页槽[i].w) continue;
            应用UA(网页槽[i].w);
            if (设置.伪装UA) CookieManager.getInstance().setAcceptThirdPartyCookies(网页槽[i].w, true);
        }
        应用UA(wv);
        if (设置.伪装UA) CookieManager.getInstance().setAcceptThirdPartyCookies(wv, true);
        CookieManager.getInstance().removeAllCookies(null);
        CookieManager.getInstance().flush();
        wv.reload();
    } catch (e) {}
    toast("伪装UA：" + (设置.伪装UA ? "开（正常 Chrome + 放行第三方 Cookie，已清旧登录态，重考验证）" : "关（恢复原生 UA）"));
    记日志("伪装UA 开关 → " + (设置.伪装UA ? "开" : "关"));
}
try { ui.uaTog.on("click", function () { 切伪装UA(); }); } catch (e) {}

function 弹帮助(键) {
    var 帮 = {
        顺序: "抓到的图按什么排：网页 / 宽 / 高 / 面积，可倒序。低频设置，默认网页顺序。",
        带Referer: "关＝更像页面原本的取图方式（默认）。实测非带不可的站才打开。",
        伪装UA: "开＝装成正常 Chrome 手机浏览器＋放行验证 Cookie，治「正在进行安全验证」无限转圈；切换时会清一次各站登录态。默认关＝原生 UA 不动，不影响现有功能。",
        预存全页: "开＝抓图后先把整页图存本地缓存（进单图模式秒开，费流量）。默认开。",
        启动打开: "开机先开哪页：网页 / 相册 / 自动＝停在哪儿下次开哪儿。默认自动。",
        全图排布: "填充＝拉伸铺满 / 剪裁＝居中裁满（默认） / 原比例＝全图可见、可留白。",
        凑竖版: "一行凑不满两张竖图时，从下方 N 张内借最近的竖图上来凑。默认 7。",
        缓存上限: "本地图片缓存超上限自动删最旧的（磁盘 LRU），0＝不限。默认 1024MB，±128 调节。"
    };
    try { dialogs.alert(键, 帮[键] || "暂无说明"); } catch (e) { toast(帮[键] || "暂无说明"); }
}
try { ui.qOrder.on("click", function () { 弹帮助("顺序"); }); } catch (e) {}
try { ui.qRef.on("click", function () { 弹帮助("带Referer"); }); } catch (e) {}
try { ui.qUA.on("click", function () { 弹帮助("伪装UA"); }); } catch (e) {}
try { ui.qPre.on("click", function () { 弹帮助("预存全页"); }); } catch (e) {}
try { ui.qSt.on("click", function () { 弹帮助("启动打开"); }); } catch (e) {}
try { ui.qLay.on("click", function () { 弹帮助("全图排布"); }); } catch (e) {}
try { ui.qSmart.on("click", function () { 弹帮助("凑竖版"); }); } catch (e) {}
try { ui.qCap.on("click", function () { 弹帮助("缓存上限"); }); } catch (e) {}

try { ui.preTog.on("click", function () {
    设置.预存全页 = !设置.预存全页;
    存设置(); 刷新设置显示();
    toast("预存全页：" + (设置.预存全页 ? "开（抓图后先存整页）" : "关"));
    if (设置.预存全页) 启动预热();   // 打开就马上把当前这页预热一遍
}); } catch (e) {}

function 设启动页(m) {
    if (m !== "网页" && m !== "相册" && m !== "自动") return;
    设置.启动页 = m; 存设置(); 刷新设置显示();
    toast("启动打开：" + (m === "自动" ? "自动（停在哪儿下次开哪儿）" : m));
}
try { ui.stWeb.on("click",   function () { 设启动页("网页"); }); } catch (e) {}
try { ui.stAlbum.on("click", function () { 设启动页("相册"); }); } catch (e) {}
try { ui.stAuto.on("click",  function () { 设启动页("自动"); }); } catch (e) {}

try { ui.layFit.on("click",  function () { 设全图排布("填充"); }); } catch (e) {}
try { ui.layCrop.on("click", function () { 设全图排布("剪裁"); }); } catch (e) {}
try { ui.layOrig.on("click", function () { 设全图排布("原比例"); }); } catch (e) {}
try { ui.smartTog.on("click", function () {
    设智能凑竖版(!设置.智能凑竖版);
    toast("智能凑竖版：" + (设置.智能凑竖版 ? "开" : "关"));
}); } catch (e) {}
try { ui.smartM.on("click", function () { 改凑竖版N(-1); }); } catch (e) {}
try { ui.smartP.on("click", function () { 改凑竖版N(1); }); } catch (e) {}
try { ui.capM.on("click", function () { 改缓存上限(-128); }); } catch (e) {}
try { ui.capP.on("click", function () { 改缓存上限(+128); }); } catch (e) {}
try {
    ui.gScroll.setOnScrollChangeListener(new JavaAdapter(android.view.View.OnScrollChangeListener, {
        onScrollChange: function (v, x, y, ox, oy) { 刷新可见窗口(); }
    }));
} catch (e) { 记日志("网格滚动监听挂载失败：" + e); }

try { ui.pvAll.on("click", function () { for (var i = 0; i < 选中.length; i++) 选中[i] = true; 刷新全部边框(); 刷新信息(); }); } catch (e) {}
try { ui.pvNone.on("click", function () { for (var i = 0; i < 选中.length; i++) 选中[i] = false; 刷新全部边框(); 刷新信息(); }); } catch (e) {}
try { ui.pvInv.on("click", function () { for (var i = 0; i < 选中.length; i++) 选中[i] = !选中[i]; 刷新全部边框(); 刷新信息(); }); } catch (e) {}
try { ui.pvSingle.on("click", function () { 进入单图(); }); } catch (e) {}
try { ui.pvGo.on("click", function () { 开始下载(); }); } catch (e) {}
try { ui.pvClose.on("click", function () { ui.pvPanel.setVisibility(8); }); } catch (e) {}

var 相册可见 = false;
var 相册模式 = "文件夹";       // "文件夹" | "平铺"
var 相册夹样式 = "列表";
var 相册展开集 = {};
var 相册展开夹 = "";
function 夹是否展开(p) { return !!相册展开集[p]; }
function 清展开() { 相册展开集 = {}; 相册展开夹 = ""; }
function 展开枝数() {
    var n = 0;
    for (var k in 相册展开集) {
        var 有子 = false;
        for (var j in 相册展开集) {
            if (j !== k && j.indexOf(k + "/") === 0) { 有子 = true; break; }
        }
        if (!有子) n++;
    }
    return n;
}
function 展开加枝(p) {
    var s = String(p).replace(/\/+$/, "");
    var 根 = String(设置.目录 || "").replace(/\/+$/, "");
    if (相册回收视图) { try { 根 = 回收站根(); } catch (e) {} }
    while (s && s !== 根 && s.length > 根.length) {
        相册展开集[s] = true;
        var k = s.lastIndexOf("/");
        if (k <= 0) break;
        s = s.substring(0, k);
    }
}
function 收起枝(p) {
    var 删展 = [];                                   // v3.27：先收集再删（for-in 里 delete 会弄坏 Rhino 内部表）
    for (var k in 相册展开集) {
        if (k === p || k.indexOf(p + "/") === 0) 删展.push(k);
    }
    for (var kz = 0; kz < 删展.length; kz++) delete 相册展开集[删展[kz]];
    if (相册展开夹 === p || 相册展开夹.indexOf(p + "/") === 0) 相册展开夹 = "";
    var n = 释放枝位图(p);            // v3.16：眼睛看不见了 → 整枝缩略图仓位立刻释放
    if (n > 0) 记日志("收起释放：清掉 " + n + " 个缩略图仓位（" + 末段名(p) + "）");
}
var 相册收藏视图 = false;
var 相册回收视图 = false;
var 相册格 = [];               // 格子 {img,path,框,圈,需}
var 相册代 = 0;
var 相册待载 = [];
var 相册队列集 = (function () {
    try { return java.util.Collections.synchronizedSet(new java.util.HashSet()); }
    catch (e) { try { return java.util.concurrent.ConcurrentHashMap.newKeySet(); } catch (e2) { return {}; } }
})();
// v3.32：相册待载 是 JS 数组，UI 线程 push、2 个载图工 shift，多线程同改一个 JS 对象会把 Rhino 内部属性表弄坏
//   → 之后任何属性查找都可能原地死转（卡在 EmbeddedSlotMap.query，UI 心跳停、每线程 100% CPU）。
//   实测 12-07：v3.31 打开平铺相册 3 秒后 UI 心跳停、2 个线程各烧 100%。所有队列读写一律上锁，且集合判重也在锁里。
var 相册队锁 = new java.util.concurrent.locks.ReentrantLock();
function 入相册队(g) {
    if (!g) return;
    相册队锁.lock();
    try {
        if (相册队列集.contains(g)) return;
        相册队列集.add(g);
        g.在队 = true;
        相册待载.push(g);
    } catch (eS) {} finally { 相册队锁.unlock(); }
}
function 出相册队销账(g) {
    if (!g) return;
    相册队锁.lock();
    try { 相册队列集.remove(g); g.在队 = false; } catch (eS) {} finally { 相册队锁.unlock(); }
}
function 相册队取() {
    相册队锁.lock();
    try { return 相册待载.length ? 相册待载.shift() : null; } catch (eS2) { return null; } finally { 相册队锁.unlock(); }
}
function 相册队清() {
    相册队锁.lock();
    try { 相册待载 = []; 相册队列集.clear(); } catch (eS3) {} finally { 相册队锁.unlock(); }
}
var 相册载图工已起 = false;
var 相册位图 = {};             // 路径→位图 内存小库
var 相册位图序 = [];
var 相册格宽px = 320;
var 相册选择模式 = false;
var 相册选中 = {};
var 相册选序 = [];   // v3.74：勾选的先后顺序（插入时就按这个顺序排，1＝紧跟目标）
var 夹选择模式 = false;
var 夹选中 = {};
var 夹选序 = [];          // v4.68：夹的勾选先后顺序（排序位按这个顺序插）
var 夹排序模式 = false;   // v4.68：文件夹排序位——点夹＝插到它后面，第一张可点「此前」
var 夹当前组 = [];        // v4.68：当前显示层的夹顺序（第一张挂「此前」）
var 夹格表 = [];
var 上次删除 = null;
var 相册排序模式 = false;
var 相册区间起 = null;   // v4.66：连选起点——点第一张右上角的小「起」徽后，再点另一张自动选中中间全部
var 相册锚 = null;
var 相册当前图组 = [];
var 图扩展 = /\.(jpe?g|png|webp|gif|bmp|fox)$/i;
function 是图片文件(p) { return 图扩展.test(String(p)); }
function 拼路径(根, 项) {
    var s = String(项);
    if (s.indexOf("/") >= 0) return s;                       // 已是绝对路径
    return String(根).replace(/\/+$/, "") + "/" + s;         // listDir 只给了名字 → 拼上
}
function 数图(夹, 递归) {
    var n = 0, list = [];
    try { list = files.listDir(夹); } catch (e) { return 0; }
    for (var i = 0; i < list.length; i++) {
        var p = 拼路径(夹, list[i]), isD = false;
        try { isD = files.isDir(p); } catch (e) {}
        if (isD) { if (递归) n += 数图(p, true); }
        else if (是图片文件(p)) n++;
    }
    return n;
}
var 夹计数账 = new Object();   // 路径 → {总, 未, 刻}
var 夹扫描序 = 0;
var 夹填表 = [];
var 夹卡表 = [];
var 展开填表 = [];
var 夹填工在跑 = false;
var 展开填工在跑 = false;
function 夹计数清账(勿脏) { 夹计数账 = new Object(); if (!勿脏) 账本脏补(); }   // v4.41：内容真变了→标脏并立即后台补账
function 夹图计数(夹) {
    var 记 = 夹计数账[夹];
    var now = Date.now();
    if (记 && now - 记.刻 < 60000) return 记;
    // v3.28：全树快照命中 → 0 次扫盘，直接给数（以前每个夹各自递归扫子树，所以数字一个个蹦）
    // v4.40：账本不再按 10 分钟过期直接作废——旧账本先顶着用，过期由后台校验无声替换
    if (快照 && 快照.夹) {
        var 快 = 快照.夹[夹];
        if (快) {
            var 出快 = { 总: 快.总, 未: 快.未, 自子: 快.自子, 刻: now };
            夹计数账[夹] = 出快;
            return 出快;
        }
    }
    var 总 = 0, 未 = 0, 自子 = 0, list = [];
    try { list = files.listDir(夹); } catch (e) { return { 总: 0, 未: 0, 自子: 0 }; }
    for (var i = 0; i < list.length; i++) {
        var p = 拼路径(夹, list[i]), isD = false;
        try { isD = files.isDir(p); } catch (e) {}
        if (isD) { 自子++; var s = 夹图计数(p); 总 += s.总; 未 += s.未; }
        else if (是图片文件(p)) { 总++; if (!/\.fox$/i.test(p)) 未++; }
    }
    记 = { 总: 总, 未: 未, 刻: now, 自子: 自子 };
    夹计数账[夹] = 记;
    return 记;
}
function 打开相册() {
    try {
        相册可见 = true;
        try { 设置.上次页面 = "相册"; 存设置(); } catch (e0) {}
        清展开();
        相册收藏视图 = false;
        相册回收视图 = false;
        相册模式 = (设置.相册模式 === "平铺") ? "平铺" : "文件夹";
        相册夹样式 = (设置.相册夹样式 === "大图") ? "大图" : "列表";
        相册退出选择();
        try { ui.albumPanel.setVisibility(0); } catch (e) {}
        // v4.40：进相册先上盘上旧账本（秒开），随后 要快照 会在后台重建校验、有差异再无声替换
        try {
            if (!(快照 && 快照.根 === 设置.目录 && 快照.回 === !!相册回收视图)) {
                var 账0 = 读账本(设置.目录, !!相册回收视图);
                if (账0) { 快照 = 账0; 快照脏 = true; }
            }
        } catch (eL0) {}
        try { 要快照(设置.目录, 相册回收视图, null); } catch (eKS) {}     // v3.28：进相册就后台建表（夹数量 + 跨夹夹序）
        threads.start(function () { try { sleep(5 * 1000); 预热缩略图(); } catch (e) {} });
        刷新相册();
        try { 刷新剪贴板条(); } catch (eCB) {}   // v4.77：重开相册恢复剪贴板工具条
        try { 起滑块看守(); } catch (eSB) {}   // v5.04：无滚动时右侧滑块自动隐藏
        try { ui.alScroll.postDelayed(function () { try { 相册滑块刷(); } catch (e) {} }, 400); } catch (e) {}
        记日志("打开相册（模式=" + 模式显示名(相册模式) + "）");
    } catch (e) {
        try { 记日志("打开相册异常：" + e); } catch (e2) {}
        try { toast("打开相册异常：" + e); } catch (e2) {}
    }
}
function 关闭相册() {
    相册可见 = false;
    try { 设置.上次页面 = "网页"; 存设置(); } catch (e0) {}
    相册代++;
    虚拟清理();
    相册退出选择();
    // v3.91：关相册＝这批本地缩略图暂时不用了，立即退引用并回收，别等内存快满了才放
    try { for (var i = 0; i < 相册格.length; i++) 设图(相册格[i].img, null); } catch (eC1) {}
    try { 相册格 = []; 相册队清(); 相册当前图组 = []; } catch (eC2) {}
    try {
        池锁.lock();
        try {
            for (var q in 相册位图) { try { 回收位图(相册位图[q]); } catch (eB) {} }
        } catch (eC3) {} finally { 相册位图 = {}; 相册位图序 = []; }
    } catch (eC4) {} finally { try { 池锁.unlock(); } catch (eC5) {} }
    try { ui.albumPanel.setVisibility(8); } catch (e) {}
    try { ui.rightBar.setVisibility(0); } catch (e) {}
}
function 模式显示名(m) { return (m === "平铺") ? "平铺" : "折叠"; }
function 切相册模式() {
    相册模式 = (相册模式 === "文件夹") ? "平铺" : "文件夹";
    设置.相册模式 = 相册模式; 存设置();
    清展开();
    if (!相册回收视图) 相册收藏视图 = false;
    相册退出选择();
    刷新相册();
    记日志("相册模式 → " + 模式显示名(相册模式) + "（已记住）");
}
function 切夹样式() {
    if (相册模式 === "平铺") {   // v4.32：平铺的一级下二级——全部图片 / 文件夹平铺，各自记住
        设置.平铺样式 = (设置.平铺样式 === "夹") ? "图" : "夹";
        存设置();
        相册退出选择();
        刷新相册();
        try { toast(设置.平铺样式 === "夹" ? "平铺 · 文件夹（4 个一行）" : "平铺 · 全部图片"); } catch (e) {}
        记日志("平铺样式 → " + 设置.平铺样式);
        return;
    }
    var 折中 = (相册模式 === "文件夹") && !相册收藏视图 && !相册回收视图;
    相册夹样式 = (相册夹样式 === "大图") ? "列表" : "大图";
    设置.相册夹样式 = 相册夹样式; 存设置();
    相册退出选择();
    刷新相册();
    try {
        toast(折中 ? (相册夹样式 === "大图" ? "文件夹 · 大图模式（3 张一行）" : "文件夹 · 列表模式")
            : ("已记住文件夹样式：" + (相册夹样式 === "大图" ? "大图" : "列表") + "（回折叠视图生效）"));
    } catch (e) {}
    记日志("相册夹样式 → " + 相册夹样式 + "（已记住）");
}
function 相册文件时间(p) { try { return new java.io.File(p).lastModified(); } catch (e) { return 0; } }
function 相册文件大小(p) { try { return new java.io.File(p).length(); } catch (e) { return 0; } }
var 夹键账 = new Object();   // v4.44：夹前缀键记忆化——上万夹排序不再反复做正则/取文件时间
function 夹前缀键(p) {
    var 记 = 夹键账[p];
    if (记 !== undefined) return 记;
    var nm = String(末段名(p));
    var m = nm.match(/^(\d{12})-(\d{6})_/);   // v4.68：新格式——12位时间 + 6位序号都算进排序键
    var v;
    if (m) v = m[1] + m[2];
    else {
        var m2 = nm.match(/^(\d{12})_/);      // 兼容旧格式：12位时间 + 补 000000
        if (m2) v = m2[1] + "000000";
        else {
            var ms = 相册文件时间(p);
            v = ms ? (时间戳12(new java.util.Date(ms)) + "000000") : "000000000000000000";
        }
    }
    夹键账[p] = v;
    return v;
}
// v4.37：全局唯一的文件夹排序规则——有子夹的优先，同档按夹前缀键倒序（新夹在前）。
//   列表 / 折叠展开体 / 文件夹平铺 / 整理时间 / 选目标 / 合并 全部只调这一套。
function 夹排序比(有子A, 键A, 有子B, 键B) {
    if (有子A !== 有子B) return 有子B - 有子A;
    return 键A > 键B ? -1 : (键A < 键B ? 1 : 0);
}
function 排夹项(表) {   // 元素含 {c:{自子}, k}
    表.sort(function (a, b) {
        return 夹排序比((a.c && (a.c.自子 || 0) > 0) ? 1 : 0, a.k || "", (b.c && (b.c.自子 || 0) > 0) ? 1 : 0, b.k || "");
    });
    return 表;
}
function 排夹路(表) {   // 元素是文件夹路径
    表.sort(function (a, b) {
        return 夹排序比((夹图计数(a).自子 || 0) > 0 ? 1 : 0, 夹前缀键(a), (夹图计数(b).自子 || 0) > 0 ? 1 : 0, 夹前缀键(b));
    });
    return 表;
}
// v4.38：相册根目录专用例外——不带子夹的（还没归类）整块排最前；带子夹的整块排后；块内仍按时间键倒序。
//   只用于根目录这一层；子目录、展开体、平铺夹的深层一律用上面的全局规则。
function 夹排序比根(有子A, 键A, 有子B, 键B) {
    if (有子A !== 有子B) return 有子A - 有子B;
    return 键A > 键B ? -1 : (键A < 键B ? 1 : 0);
}
function 排夹项根(表) {
    表.sort(function (a, b) {
        return 夹排序比根((a.c && (a.c.自子 || 0) > 0) ? 1 : 0, a.k || "", (b.c && (b.c.自子 || 0) > 0) ? 1 : 0, b.k || "");
    });
    return 表;
}
function 排夹路根(表) {
    表.sort(function (a, b) {
        return 夹排序比根((夹图计数(a).自子 || 0) > 0 ? 1 : 0, 夹前缀键(a), (夹图计数(b).自子 || 0) > 0 ? 1 : 0, 夹前缀键(b));
    });
    return 表;
}
function 夹子时间短(p) {
    var m = String(末段名(p)).match(/^(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})[_-]/);
    var y, mo, d, hh, mi, ss;
    if (m) {
        y = "20" + m[1]; mo = m[2]; d = m[3]; hh = m[4]; mi = m[5]; ss = m[6];
    } else {
        var ms = 相册文件时间(p);
        if (!ms) return "";
        try {
            var s = new java.text.SimpleDateFormat("yyyy-MM-dd HH:mm:ss").format(new java.util.Date(ms));
            y = s.substring(0, 4); mo = s.substring(5, 7); d = s.substring(8, 10);
            hh = s.substring(11, 13); mi = s.substring(14, 16); ss = s.substring(17, 19);
        } catch (e) { return ""; }
    }
    var 今年 = new java.text.SimpleDateFormat("yyyy").format(new java.util.Date());
    if (y === 今年) return mo + "-" + d + " " + hh + ":" + mi + ":" + ss;   // 本年 → 省年份
    return y + "-" + mo + "-" + d + " " + hh + ":" + mi + ":" + ss;
}
function 取文件排序键(p) {
    var k = 取排序键(末段名(p));
    if (k) return k;
    var ms = 相册文件时间(p);
    if (!ms) return "000000000000000000";
    return 时间戳12(new java.util.Date(ms)) + ("000000" + ((ms % 1000) * 1000)).slice(-6);
}
function 夹排序键(p) {
    try { return 文件父夹(p); } catch (e) { return ""; }
}
function 排序图片(表) {
    var arr = 表.slice();
    var 键 = 设置.相册排序 || "排序位";
    try {
        // 先看这张表是不是跨夹（单夹走老路，零风险）
        var 跨夹 = false, 首夹 = "";
        for (var q = 0; q < arr.length; q++) {
            var fq = ""; try { fq = 文件父夹(arr[q]); } catch (e) {}
            if (q === 0) 首夹 = fq;
            else if (fq !== 首夹) { 跨夹 = true; break; }
        }
        var 夹键 = null;
        if (跨夹) {
            夹键 = new Array(arr.length);
            for (var q2 = 0; q2 < arr.length; q2++) 夹键[q2] = 夹排序键(arr[q2]);
        }
        if (键 === "名称") {
            var 名键 = new Array(arr.length);
            for (var n0 = 0; n0 < arr.length; n0++) 名键[n0] = { p: arr[n0], j: 跨夹 ? 夹键[n0] : "" };
            名键.sort(function (a, b) {
                if (跨夹 && a.j !== b.j) return a.j > b.j ? -1 : 1;
                return String(a.p).localeCompare(String(b.p));
            });
            var 出N = new Array(名键.length);
            for (var n1 = 0; n1 < 名键.length; n1++) 出N[n1] = 名键[n1].p;
            return 出N;
        }
        var 带键 = new Array(arr.length);
        var 用m = (键 === "大小") ? 相册文件大小 : 相册文件时间;
        var i;
        for (i = 0; i < arr.length; i++) {
            带键[i] = {
                p: arr[i],
                k: (键 === "排序位") ? 取文件排序键(arr[i]) : 用m(arr[i]),
                j: 跨夹 ? 夹键[i] : ""
            };
        }
        //   只有「大小」不是在比时间，保持大→小。
        var 降 = (键 === "大小");
        带键.sort(function (a, b) {
            if (跨夹 && a.j !== b.j) return a.j > b.j ? -1 : 1;
            if (键 === "排序位") return a.k < b.k ? -1 : (a.k > b.k ? 1 : 0);
            return 降 ? (b.k - a.k) : (a.k - b.k);
        });
        var 出 = new Array(带键.length);
        for (i = 0; i < 带键.length; i++) 出[i] = 带键[i].p;
        return 出;
    } catch (e) {}
    return arr;
}
var 收藏夹序靠新 = true;
function 排序收藏(表) {
    var arr = 表.slice();
    try {
        var 序 = {}, i;
        for (i = 0; i < arr.length; i++) if (序[arr[i]] === undefined) 序[arr[i]] = i;
        var 夹锚 = {};
        for (i = 0; i < arr.length; i++) {
            var f = ""; try { f = 文件父夹(arr[i]); } catch (e1) {}
            var n = 序[arr[i]];
            if (夹锚[f] === undefined) 夹锚[f] = n;
            else if (收藏夹序靠新 ? (n > 夹锚[f]) : (n < 夹锚[f])) 夹锚[f] = n;
        }
        var 带 = new Array(arr.length);
        for (i = 0; i < arr.length; i++) {
            var f2 = ""; try { f2 = 文件父夹(arr[i]); } catch (e2) {}
            带[i] = { p: arr[i], j: 夹锚[f2], k: 取文件排序键(arr[i]) };
        }
        带.sort(function (a, b) {
            if (a.j !== b.j) return 收藏夹序靠新 ? (b.j - a.j) : (a.j - b.j);
            return a.k < b.k ? -1 : (a.k > b.k ? 1 : 0);   // 夹内：先老后旧
        });
        var 出 = new Array(带.length);
        for (i = 0; i < 带.length; i++) 出[i] = 带[i].p;
        return 出;
    } catch (e) {}
    return arr;
}
function 刷新相册() {
    平铺序列缓存 = null;
    // v4.40：切模式不再撕账本——账本只与磁盘内容有关，脏不脏由内容操作（夹计数清账）标记
    try { 要快照(设置.目录, 相册回收视图, null); } catch (eF5) {}
    ui.run(真刷新相册);
}
function 相册取锚() {
    try { return { y: ui.alScroll.getScrollY() }; } catch (e) {}
    return null;
}
function 相册回锚(a) {
    if (!a) return;
    var n = 0;
    var f = function () {
        try { ui.alScroll.scrollTo(0, a.y); } catch (e) {}
        var got = 0; try { got = ui.alScroll.getScrollY(); } catch (e2) {}
        if (got < a.y - 4 && n++ < 15) { try { ui.alScroll.postDelayed(f, 120); } catch (e3) {} }
        else {
            try { 虚拟刷(); } catch (e4) {}
            try { 记日志("排序锚定：滚回 y=" + got + "（目标 " + a.y + "）"); } catch (e5) {}
        }
    };
    try { ui.alScroll.post(f); } catch (e) {}
}
// v4.87：滚到指定图——等目标格真正出现后“一次跳到位”，不平滑、不来回追，避免连跳好几轮
function 滚动到图(p, 试) {
    if (!p) return;
    试 = 试 || 0;
    var 框 = null;
    try {
        for (var i = 0; i < 相册格.length; i++) {
            if (相册格[i].path === p && 相册格[i].框) { 框 = 相册格[i].框; break; }
        }
    } catch (e) {}
    if (!框) {
        try {
            var V = (typeof 虚板表 !== "undefined" && 虚板表) ? 虚板表 : [];
            for (var j = 0; j < V.length && !框; j++) {
                var 挂 = V[j].挂 || {};
                for (var k in 挂) {
                    var cs = 挂[k].cells || [];
                    for (var m = 0; m < cs.length; m++) {
                        if (cs[m].p === p && cs[m].框) { 框 = cs[m].框; break; }
                    }
                    if (框) break;
                }
            }
        } catch (e2) {}
    }
    if (框) {
        var y = 夹卡内容Y(框);
        if (y > 0) { try { ui.alScroll.scrollTo(0, Math.max(0, y - 130)); } catch (eS) {} }
        return;
    }
    if (试 < 8) {
        try { ui.alScroll.postDelayed(function () { try { 滚动到图(p, 试 + 1); } catch (e3) {} }, 250); } catch (e4) {}
    }
}
// v4.87：滚到指定夹卡——同上一套：等卡出现，一次跳到位
function 滚动到夹卡(p, 试) {
    if (!p) return;
    试 = 试 || 0;
    var 卡 = null;
    try {
        for (var i = 0; i < 夹卡表.length; i++) {
            if (夹卡表[i].p === p) { 卡 = 夹卡表[i]; break; }
        }
    } catch (e) {}
    if (卡) {
        var y = 夹卡内容Y(卡.框 || 卡.头);
        if (y > 0) { try { ui.alScroll.scrollTo(0, Math.max(0, y - 80)); } catch (eS) {} }
        return;
    }
    if (试 < 8) {
        try { ui.alScroll.postDelayed(function () { try { 滚动到夹卡(p, 试 + 1); } catch (e3) {} }, 250); } catch (e4) {}
    }
}
function 相册载入提示() {
    try {
        var tv = new android.widget.TextView(context);
        tv.setText("载入中…（正在数图库）");
        tv.setTextSize(14);
        tv.setTextColor(android.graphics.Color.parseColor("#9E9E9E"));
        tv.setPadding(30, 60, 30, 30);
        ui.alList.addView(tv);
    } catch (e) {}
}
function 真刷新相册() {
    try {
        var 锚 = 相册锚; 相册锚 = null;
        try { ui.alMode.setText(模式显示名(相册模式)); } catch (e) {}
        try {
            ui.alFold.setVisibility(0);
            // v4.32：二级图标各自锚定一级模式——平铺：▦=全部图片 / ≡=文件夹平铺；折叠：▦=大图 / ≡=列表
            var 折图标 = "≡";
            if (相册模式 === "平铺") 折图标 = (设置.平铺样式 === "夹") ? "≡" : "▦";
            else 折图标 = (相册夹样式 === "大图") ? "▦" : "≡";
            ui.alFold.setText(折图标);
            try { ui.alFold.setTypeface(null, android.graphics.Typeface.BOLD); } catch (eTF) {}   // 三条杠加粗一点，别太单薄
        } catch (e) {}
        try {
            ui.alTitle.setText(相册回收视图 ? "相册 · 回收站"
                : (相册收藏视图 ? "相册 · ★我的收藏" : ("相册 · " + 模式显示名(相册模式))));
        } catch (e) {}
        try { ui.alFav.setTextColor(相册收藏视图 ? android.graphics.Color.parseColor("#FFD54F") : android.graphics.Color.parseColor("#FFFFFF")); } catch (e) {}
        try { ui.alBin.setTextColor(相册回收视图 ? android.graphics.Color.parseColor("#FFD54F") : android.graphics.Color.parseColor("#FFFFFF")); } catch (e) {}
        相册代++;
        for (var ci = 0; ci < 相册格.length; ci++) { try { 设图(相册格[ci].img, null); } catch (eIC) {} }   // v3.64：旧格摘图退计数（整表重建后旧格被丢弃，不退计数就永远攥着位图）
        相册格 = []; 相册队清(); 相册当前图组 = [];   // v3.32：清队列必须上锁（UI 与载图工同时在动它）
        try { 摘图树(ui.alList); } catch (eT0) {}     // v3.87：文件夹卡封面等也在整棵树里，重建前统一摘图
        虚拟清理();
        try { ui.alList.removeAllViews(); } catch (e) {}
        var 根 = 设置.目录;
        if (查重开) 查重算组后台();   // ★ v5.18 查重开：后台翻账本刷新过滤集，集变了自动再刷一遍（界面照常渲染不冻结）
        if (相册回收视图) { 渲染回收站(); 相册回锚(锚); }
        else if (相册模式 === "文件夹" && !相册收藏视图) { 渲染相册文件夹(根, "", function () { 相册回锚(锚); }); }
        else if (相册模式 === "平铺" && 设置.平铺样式 === "夹" && !相册收藏视图) {   // v4.35：文件夹平铺直接渲染，不再先扫全部图片
            渲染相册夹平铺(根, "文件夹平铺");
            相册回锚(锚);
        }
        else {
            var 我代 = 相册代, 是收藏 = 相册收藏视图;
            相册载入提示();
            threads.start(function () {
                var 表 = [];
                try {
                    if (是收藏) {
                        表 = 排序收藏(收藏文件表());
                        if (!表.length && (设置.本地收藏 || []).length && !收藏索引新鲜()) { 补扫收藏名(true); return; }
                    } else 表 = 排序图片(收集相册图(根, true));
                }
                catch (eS) { try { 记日志("相册后台扫图异常：" + eS); } catch (x) {} }
                if (我代 !== 相册代) return;
                ui.run(function () {
                    if (我代 !== 相册代) return;
                    try {
                        if (是收藏) { 渲染相册平铺(根, false, "★ 我的收藏", 表, true); 收藏自愈(); }
                        else 渲染相册平铺(根, true, "全部照片", 表, true);
                        相册回锚(锚);
                    } catch (e2) { try { 记日志("相册铺图异常：" + e2); } catch (x2) {} }
                });
            });
        }
    } catch (e) {
        try { 记日志("刷新相册异常：" + e); } catch (e2) {}
        try { toast("刷新相册异常：" + e); } catch (e2) {}
    }
}
function 末段名(p) {
    var s = String(p).replace(/\/+$/, "");
    var k = s.lastIndexOf("/");
    return k >= 0 ? s.substring(k + 1) : s;
}
function 夹显名(名) { return String(名).replace(/^\d{12}[_-](?:\d{6}[_-])?/, ""); }
// v4.68：文件夹编码与图片完全一致——12位时间 + "-" + 6位序号；新建一律给 -000000，排序位可自由分配
function 夹新前缀() { return 时间戳12(new java.util.Date()) + "-000000"; }
function 夹取键(p) {   // 可排序的夹键：新格式取 12+6，旧格式取 12+000000，无前缀返回 null
    var nm = String(末段名(p));
    var m = nm.match(/^(\d{12})-(\d{6})_/);
    if (m) return m[1] + m[2];
    var m2 = nm.match(/^(\d{12})_/);
    if (m2) return m2[1] + "000000";
    return null;
}
function 夹路显(p) {   // 路径显示器：逐段只显示纯文件夹名，时间前缀全部屏蔽
    var 根 = String(设置.目录 || "").replace(/\/+$/, "");
    var s = String(p).replace(/\/+$/, "");
    if (!根 || s.indexOf(根 + "/") !== 0) return s;
    var 余 = s.substring(根.length + 1).split("/");
    for (var i = 0; i < 余.length; i++) 余[i] = 夹显名(余[i]);
    return 根 + "/" + 余.join("/");
}
function 夹首图(p) {
    // v4.42：账本里存了本夹首图 → 直接给，零扫盘
    try { if (快照 && 快照.夹 && 快照.夹[p] && 快照.夹[p].首) return 快照.夹[p].首; } catch (eF1) {}
    var list = []; try { list = files.listDir(p); } catch (e) { return ""; }
    var 图名 = [];
    for (var i = 0; i < list.length; i++) {
        var q = 拼路径(p, list[i]), isD = false;
        try { isD = files.isDir(q); } catch (e2) {}
        if (!isD && 是图片文件(q)) 图名.push(list[i]);
    }
    if (!图名.length) return "";
    图名.sort();
    return 拼路径(p, 图名[0]);
}
function 夹代表图(p, 深, 计) {
    if (!计) 计 = { n: 0 };
    if (计.n++ > 200) return "";
    var 首 = 夹首图(p);
    if (首) return 首;
    if ((深 || 0) >= 4) return "";
    var list = []; try { list = files.listDir(p); } catch (e) { return ""; }
    var 表 = [];
    for (var i = 0; i < list.length; i++) {
        var q = 拼路径(p, list[i]), isD = false;
        try { isD = files.isDir(q); } catch (e) {}
        if (!isD) continue;
        var 名 = 末段名(q);
        if (名 === 回收站名 || 名 === 缩略图夹名) continue;
        表.push({ p: q, k: 夹前缀键(q) });
    }
    表.sort(function (a, b) { return a.k < b.k ? -1 : (a.k > b.k ? 1 : 0); });
    for (var j = 0; j < 表.length; j++) {
        var r = 夹代表图(表[j].p, (深 || 0) + 1, 计);
        if (r) return r;
    }
    return "";
}
function 夹宫格图(p, 最多) {
    var list = []; try { list = files.listDir(p); } catch (e) { return []; }
    var 表 = [];
    for (var i = 0; i < list.length; i++) {
        var q = 拼路径(p, list[i]), isD = false;
        try { isD = files.isDir(q); } catch (e) {}
        if (!isD) continue;
        var 名 = 末段名(q);
        if (名 === 回收站名 || 名 === 缩略图夹名) continue;
        if (夹图计数(q).总 <= 0) continue;
        表.push({ p: q, k: 夹前缀键(q) });
    }
    if (!表.length) return [];
    表.sort(function (a, b) { return a.k < b.k ? -1 : (a.k > b.k ? 1 : 0); });
    var 顶 = 最多 || 4;
    if (表.length > 顶) 表 = 表.slice(0, 顶);
    var 出 = [], 计 = { n: 0 };
    for (var j = 0; j < 表.length; j++) 出.push(夹代表图(表[j].p, 0, 计));
    return 出;
}
function 夹封面格(p, 最多) {
    var 顶 = 最多 || 4;
    // v4.40：账本里有预算好的封面候选 → 直接给，零扫盘（渲染卡片不再逐夹 listDir）
    try { if (快照 && 快照.夹 && 快照.夹[p] && 快照.夹[p].封) return 快照.夹[p].封.slice(0, 顶); } catch (eF0) {}
    var list = []; try { list = files.listDir(p); } catch (e) { return []; }
    var 子夹 = [], 自图 = [], i;
    for (i = 0; i < list.length; i++) {
        var q = 拼路径(p, list[i]), isD = false;
        try { isD = files.isDir(q); } catch (e) {}
        if (isD) {
            var 名 = 末段名(q);
            if (名 === 回收站名 || 名 === 缩略图夹名) continue;
            if (夹图计数(q).总 <= 0) continue;
            子夹.push({ p: q, k: 夹前缀键(q) });
        } else if (是图片文件(q)) 自图.push(q);
    }
    if (!子夹.length) return [];   // 纯图片夹 → 空数组＝旧规矩单图门面
    子夹.sort(function (a, b) { return a.k < b.k ? -1 : (a.k > b.k ? 1 : 0); });
    自图.sort();
    var 出 = [], 计 = { n: 0 };
    for (var j = 0; j < 子夹.length && 出.length < 顶; j++) {
        var r = 夹代表图(子夹[j].p, 0, 计);   // 子夹自己的门面（纯容器会往里找一张）
        if (r) 出.push(r);
    }
    for (var m = 0; m < 自图.length && 出.length < 顶; m++) 出.push(自图[m]);
    return 出;
}
function 有含图子夹(p) {
    var list = []; try { list = files.listDir(p); } catch (e) { return false; }
    for (var i = 0; i < list.length; i++) {
        var q = 拼路径(p, list[i]), isD = false;
        try { isD = files.isDir(q); } catch (e) {}
        if (!isD) continue;
        var 名 = 末段名(q);
        if (名 === 回收站名 || 名 === 缩略图夹名) continue;
        if (夹图计数(q).总 > 0) return true;
    }
    return false;
}
function 全展开枝(p) {
    展开加枝(p);
    (function 加(d) {
        var list = []; try { list = files.listDir(d); } catch (e) { return; }
        for (var i = 0; i < list.length; i++) {
            var q = 拼路径(d, list[i]), isD = false;
            try { isD = files.isDir(q); } catch (e) {}
            if (!isD) continue;
            var 名 = 末段名(q);
            if (名 === 回收站名 || 名 === 缩略图夹名) continue;
            if (夹图计数(q).总 <= 0) continue;
            相册展开集[q] = true;
            加(q);
        }
    })(p);
    相册展开夹 = p;
}
function 夹前缀日(名) {
    var m = String(名).match(/^(\d{12})[_-]/);
    return m ? m[1].substring(0, 6) : "";
}
function 秒值(十二) {
    try {
        return parseInt(十二.substring(6, 8), 10) * 3600
             + parseInt(十二.substring(8, 10), 10) * 60
             + parseInt(十二.substring(10, 12), 10);
    } catch (e) { return -1; }
}
function 收集夹组(父, 出, 深) {
    if ((深 || 0) > 8) return;
    var list = []; try { list = files.listDir(父); } catch (e) { return; }
    var 子 = [];
    for (var i = 0; i < list.length; i++) {
        var q = 拼路径(父, list[i]), isD = false;
        try { isD = files.isDir(q); } catch (e) {}
        if (!isD) continue;
        var nm = 末段名(q);
        if (nm === 回收站名 || nm === 缩略图夹名) continue;
        子.push(q);
    }
    if (!子.length) return;
    if (String(父).replace(/\/+$/, "") === String(设置.目录 || "").replace(/\/+$/, "")) 排夹路根(子);   // v4.38：根层走例外规则
    else 排夹路(子);
    出.push({ 父: 父, 子: 子 });
    for (var j = 0; j < 子.length; j++) 收集夹组(子[j], 出, (深 || 0) + 1);
}
function 全树用日(跳过) {
    var 集 = {};
    (function 走(d, 深) {
        if (深 > 8) return;
        var l = []; try { l = files.listDir(d); } catch (e) { return; }
        for (var i = 0; i < l.length; i++) {
            var q = 拼路径(d, l[i]), isD = false;
            try { isD = files.isDir(q); } catch (e) {}
            if (!isD) continue;
            var nm = 末段名(q);
            if (nm === 回收站名 || nm === 缩略图夹名) continue;
            if (!跳过[q]) { var dd = 夹前缀日(nm); if (dd) 集[dd] = 1; }
            走(q, 深 + 1);
        }
    })(String(设置.目录 || "").replace(/\/+$/, ""), 0);
    return 集;
}
function 取空闲日(用日) {
    var t = new java.util.Date();
    for (var k = 0; k < 3650; k++) {
        var s = 时间戳12(t).substring(0, 6);
        if (!用日[s]) return s;
        t = new java.util.Date(t.getTime() - 86400000);
    }
    return 时间戳12(new java.util.Date()).substring(0, 6);
}
function 组规整日(组) {
    var 日 = "";
    for (var i = 0; i < 组.子.length; i++) {
        var m = String(末段名(组.子[i])).match(/^(\d{12})[_-]/);
        if (!m) return "";
        if (i === 0) { 日 = m[1].substring(0, 6); continue; }
        if (m[1].substring(0, 6) !== 日) return "";
        var 前 = String(末段名(组.子[i - 1])).match(/^(\d{12})[_-]/)[1];
        if (秒值(m[1]) - 秒值(前) !== 1) return "";
    }
    return 日;
}
function 重排一组(组, 日, 台账, 父实, 父映) {
    var n = 0, 起 = 9 * 3600;
    for (var i = 0; i < 组.子.length; i++) {
        var p = 组.子[i], 旧 = 末段名(p);
        var 秒 = 起 + i;
        var 时分秒 = ("0" + Math.floor(秒 / 3600)).slice(-2)
                   + ("0" + Math.floor((秒 % 3600) / 60)).slice(-2)
                   + ("0" + (秒 % 60)).slice(-2);
        var 新 = 日 + 时分秒 + "-000000_" + 夹显名(旧);   // v4.68：整理时间也按新编码（12位-6位_名）
        if (新 === 旧) { n++; continue; }
        var src = 父实 + "/" + 旧, dst = 父实 + "/" + 新;
        try { if (!files.exists(src)) { 记日志("时间重排跳过（源不在）：" + src); continue; } } catch (e0) {}
        try { if (files.exists(dst)) { 记日志("时间重排跳过（同名已存在）：" + 新); continue; } } catch (e1) {}
        if (!夹改名(src, 新)) { 记日志("时间重排失败：" + src); continue; }
        台账.push({ 旧: 相对路径(src), 新: 相对路径(dst) });
        父映[p] = dst;
        n++;
    }
    return n;
}
var _图扩 = { fox: 1, jpg: 1, jpeg: 1, png: 1, webp: 1, gif: 1, bmp: 1, jfif: 1, avif: 1, heic: 1 };
function 是图文件(名) {
    var m = String(名).toLowerCase().match(/\.([a-z0-9]+)$/);
    return !!(m && _图扩[m[1]]);
}
function 重排图片(夹p, 账) {
    var 夹名 = 末段名(夹p);
    var m = String(夹名).match(/^(\d{12})[_-]/);
    var 日 = "", 基 = -1;
    if (m) { var 十二 = m[1]; 日 = 十二.substring(0, 6); 基 = 秒值(十二); }
    var 列 = []; try { 列 = files.listDir(夹p); } catch (e) { return 0; }
    var 图 = [];
    for (var i = 0; i < 列.length; i++) {
        var p = 拼路径(夹p, 列[i]), isD = false;
        try { isD = files.isDir(p); } catch (e) {}
        if (isD) continue;
        if (!是图文件(列[i])) continue;          // 非图片（txt/json 等）一律不碰
        图.push({ p: p, 名: 列[i], 键: 取文件排序键(p) });
    }
    if (!图.length) return 0;
    // v4.25：夹名没有时间前缀（如"合并"）也能整理——用夹里最早一张图的时间当基准，再没有就用今天
    if (!(基 >= 0)) {
        var 最早 = null;
        for (var ie = 0; ie < 图.length; ie++) {
            var ke = String(图[ie].键 || "");
            if (ke.length >= 12 && (最早 === null || ke < 最早)) 最早 = ke;
        }
        if (最早) { 日 = 最早.substring(0, 6); 基 = 0; }   // 从当天 0 点起排，留最多空位，避免一天放不下
        else { 日 = 时间戳12(new java.util.Date()).substring(0, 6); 基 = 0; }
    }
    if (!日 || !(基 >= 0)) return 0;
    图.sort(function (a, b) { return a.键 < b.键 ? -1 : (a.键 > b.键 ? 1 : 0); });
    var n = 0;
    for (var k = 0; k < 图.length; k++) {
        var 秒 = 基 + k + 1;
        if (秒 > 86399) break;                   // 一天放不下就收手（8 万多张才会遇到）
        var 时分秒 = ("0" + Math.floor(秒 / 3600)).slice(-2)
                   + ("0" + Math.floor((秒 % 3600) / 60)).slice(-2)
                   + ("0" + (秒 % 60)).slice(-2);
        var 新名 = 日 + 时分秒 + "-000000_" + 去前缀(图[k].名);
        if (新名 === 图[k].名) { continue; }
        var src = 图[k].p, dst = 拼路径(夹p, 新名);
        try { if (files.exists(dst)) { 记日志("图片跳过（同名已存在）：" + 新名); continue; } } catch (e1) {}
        if (!夹改名(src, 新名)) { 记日志("图片改名失败：" + 新名); continue; }
        if (账) 账[src] = dst;
        n++;
    }
    return n;
}
// v4.26：全树图片秒距重排——把根夹及所有子目录里的图片，按相册文件夹顺序排成一条
//   全局序列，每张精确间隔 1 秒（跨天自动进位）。这样即使平铺（递归收全树）任意两张
//   也至少差 1 秒，且同一文件夹的图成块、不同文件夹不交叉。
function 全树排秒(根p, 账) {
    var 计划 = [];   // { dir, 名, 键 }
    (function 走(d, 深) {
        if (深 > 8) return;
        var 列 = []; try { 列 = files.listDir(d) || []; } catch (e0) { return; }
        var 本图 = [];
        for (var i = 0; i < 列.length; i++) {
            var p = 拼路径(d, 列[i]), isD = false;
            try { isD = files.isDir(p); } catch (e1) {}
            if (isD) continue;
            if (!是图文件(列[i])) continue;
            // v4.28：全部图片都参与——已有前缀的改前缀，没前缀的补前缀；排序键用文件时间兜底
            本图.push({ dir: d, 名: 列[i], 键: 取文件排序键(p) });
        }
        本图.sort(function (a, b) { return a.键 < b.键 ? -1 : (a.键 > b.键 ? 1 : 0); });
        for (var j = 0; j < 本图.length; j++) 计划.push(本图[j]);
        var 子 = [];
        for (var i2 = 0; i2 < 列.length; i2++) {
            var q = 拼路径(d, 列[i2]), isD2 = false;
            try { isD2 = files.isDir(q); } catch (e2) {}
            if (!isD2) continue;
            var nm = 末段名(q);
            if (nm === 回收站名 || nm === 缩略图夹名) continue;
            子.push(q);
        }
        if (String(d).replace(/\/+$/, "") === String(设置.目录 || "").replace(/\/+$/, "")) 排夹路根(子);   // v4.38：根层走例外规则
        else 排夹路(子);
        for (var j2 = 0; j2 < 子.length; j2++) 走(子[j2], 深 + 1);
    })(根p, 0);
    if (!计划.length) return 0;
    // 起点＝全树最早一张图那天的 00:00:00；解析失败就用今天 0 点
    var 起ms = 0;
    try {
        var 最早 = null;
        for (var e = 0; e < 计划.length; e++) { var kv = 取排序键(计划[e].名); if (kv && (最早 === null || kv < 最早)) 最早 = kv; }   // v4.28：基准只取原本有前缀的图，避免被无前缀老文件的旧时间拖偏
        var f = new java.text.SimpleDateFormat("yyMMddHHmmss");
        try { f.setLenient(false); } catch (eL) {}
        起ms = f.parse(String(最早).substring(0, 12)).getTime();
        var cal = java.util.Calendar.getInstance();
        cal.setTimeInMillis(起ms);
        cal.set(java.util.Calendar.HOUR_OF_DAY, 0);
        cal.set(java.util.Calendar.MINUTE, 0);
        cal.set(java.util.Calendar.SECOND, 0);
        cal.set(java.util.Calendar.MILLISECOND, 0);
        起ms = cal.getTimeInMillis();
    } catch (eB) { 起ms = 0; }
    if (!起ms) {
        try {
            var cal0 = java.util.Calendar.getInstance();
            cal0.set(java.util.Calendar.HOUR_OF_DAY, 0); cal0.set(java.util.Calendar.MINUTE, 0);
            cal0.set(java.util.Calendar.SECOND, 0); cal0.set(java.util.Calendar.MILLISECOND, 0);
            起ms = cal0.getTimeInMillis();
        } catch (eC) { 起ms = Date.now(); }
    }
    // 两阶段改名（先全改临时名，再改目标名），避免新键和旧键撞名
    var 暂 = [];
    for (var s = 0; s < 计划.length; s++) {
        var src = 计划[s].dir + "/" + 计划[s].名;
        var 名0 = 计划[s].名, dot0 = 名0.lastIndexOf(".");
        var 基0 = dot0 >= 0 ? 名0.substring(0, dot0) : 名0;
        var 扩0 = dot0 >= 0 ? 名0.substring(dot0) : "";
        var tmp = 计划[s].dir + "/" + 基0 + ".rt" + 扩0;   // 保留图片扩展名：万一中断，重跑仍能识别
        try { if (new java.io.File(src).renameTo(new java.io.File(tmp))) 暂.push({ tmp: tmp, dir: 计划[s].dir, 名: 计划[s].名, i: s, src: src }); } catch (e3) {}
    }
    var 成 = 0;
    for (var t2 = 0; t2 < 暂.length; t2++) {
        var it = 暂[t2];
        var k12 = 时间戳12(new java.util.Date(起ms + it.i * 1000));
        if (!k12) continue;
        var dst = it.dir + "/" + k12 + "-000000_" + 去前缀(it.名);
        try {
            if (files.exists(dst)) dst = 防覆盖(it.dir, k12 + "-000000_" + 去前缀(it.名));
            if (new java.io.File(it.tmp).renameTo(new java.io.File(dst))) {
                成++;
                if (账) 账[it.src] = dst;
                try { 收藏改名(it.src, dst); } catch (eF) {}
                try { 同_意图记(相对路径(it.src), 相对路径(dst), false); } catch (eI) {}
            }
        } catch (e4) {}
    }
    return 成;
}
// v4.29：搬入兜底——刚移动/复制进目标夹的一批图（或整个文件夹里的图），
//   如果和目标夹（含子目录）现有图在时间上发生交叉，就整批挪到现有最晚时间之后，
//   每张隔 1 秒，成为连续的一块，绝不和现有图交叉。
function 搬入防交叉(目标夹, 搬入根们) {
    if (!搬入根们 || !搬入根们.length) return 0;
    var 搬入图 = [], 搬入集 = {};
    function 收夹(p) {
        var 列 = []; try { 列 = files.listDir(p) || []; } catch (e) { return; }
        var 本图 = [];
        for (var i = 0; i < 列.length; i++) {
            var q = p + "/" + 列[i], qd = false;
            try { qd = files.isDir(q); } catch (e1) {}
            if (!qd && 是图文件(列[i])) 本图.push(q);
        }
        本图.sort(function (a, b) { var ka = 取文件排序键(a), kb = 取文件排序键(b); return ka < kb ? -1 : (ka > kb ? 1 : 0); });
        for (var j = 0; j < 本图.length; j++) { 搬入图.push(本图[j]); 搬入集[本图[j]] = 1; }
        var 子 = [];
        for (var i2 = 0; i2 < 列.length; i2++) {
            var q2 = p + "/" + 列[i2], d2 = false;
            try { d2 = files.isDir(q2); } catch (e2) {}
            if (!d2) continue;
            var nm = 末段名(q2);
            if (nm === 回收站名 || nm === 缩略图夹名) continue;
            子.push(q2);
        }
        子.sort(function (a, b) { var ka = 夹前缀键(a), kb = 夹前缀键(b); return ka > kb ? -1 : (ka < kb ? 1 : 0); });
        for (var j2 = 0; j2 < 子.length; j2++) 收夹(子[j2]);
    }
    for (var r = 0; r < 搬入根们.length; r++) {
        var p0 = 搬入根们[r], isD0 = false;
        try { isD0 = files.isDir(p0); } catch (e3) {}
        if (isD0) 收夹(p0);
        else if (是图文件(末段名(p0))) { 搬入图.push(p0); 搬入集[p0] = 1; }
    }
    if (!搬入图.length) return 0;
    var 现键 = [];
    var 防叉截止 = Date.now() + 2500;   // v5.02：最多扫 2.5 秒；超时用手头已有的键判断，别让粘贴卡十几秒
    (function 走(d, 深) {
        if (深 > 8) return;
        if (Date.now() > 防叉截止) return;
        var 列 = []; try { 列 = files.listDir(d) || []; } catch (e) { return; }
        for (var i = 0; i < 列.length; i++) {
            var q = d + "/" + 列[i], qd = false;
            try { qd = files.isDir(q); } catch (e1) {}
            if (!qd) {
                if (!搬入集[q] && 是图文件(列[i])) { var k = 取排序键(列[i]); if (k) 现键.push(k); }
                continue;
            }
            var nm = 末段名(q);
            if (nm === 回收站名 || nm === 缩略图夹名) continue;
            走(q, 深 + 1);
        }
    })(目标夹, 0);
    if (!现键.length) return 0;                          // 目标里没有别的图 → 不存在交叉
    var 搬入键 = [];
    for (var i3 = 0; i3 < 搬入图.length; i3++) { var k3 = 取排序键(末段名(搬入图[i3])); if (k3) 搬入键.push(k3); }
    if (搬入键.length) {
        现键.sort(); 搬入键.sort();
        var 现最小 = 现键[0], 现最大 = 现键[现键.length - 1];
        var 搬最小 = 搬入键[0], 搬最大 = 搬入键[搬入键.length - 1];
        if (搬最小 > 现最大 || 搬最大 < 现最小) return 0;   // 整批在现有之后 / 之前 → 没交叉
    }
    // 有交叉 → 整批排到现有最晚之后，每张隔 1 秒（保持搬入顺序）
    现键.sort();
    var 现最大2 = 现键[现键.length - 1];
    var 起ms = 0;
    try {
        var f = new java.text.SimpleDateFormat("yyMMddHHmmss");
        try { f.setLenient(false); } catch (eL) {}
        起ms = f.parse(String(现最大2).substring(0, 12)).getTime() + 1000;
    } catch (eB) { 起ms = 0; }
    if (!起ms) 起ms = Date.now();
    var 暂 = [];
    for (var s = 0; s < 搬入图.length; s++) {
        var src = 搬入图[s], 名 = 末段名(src), dir = src.substring(0, src.lastIndexOf("/"));
        var dot = 名.lastIndexOf("."), 基 = dot >= 0 ? 名.substring(0, dot) : 名, 扩 = dot >= 0 ? 名.substring(dot) : "";
        var tmp = dir + "/" + 基 + ".rt" + 扩;          // 保留图片扩展名，中断可恢复
        try { if (new java.io.File(src).renameTo(new java.io.File(tmp))) 暂.push({ tmp: tmp, dir: dir, 名: 名, i: s, src: src }); } catch (e4) {}
    }
    var 成 = 0;
    for (var t = 0; t < 暂.length; t++) {
        var it = 暂[t];
        var k12 = 时间戳12(new java.util.Date(起ms + it.i * 1000));
        if (!k12) continue;
        var dst = it.dir + "/" + k12 + "-000000_" + 去前缀(it.名);
        try {
            if (files.exists(dst)) dst = 防覆盖(it.dir, k12 + "-000000_" + 去前缀(it.名));
            if (new java.io.File(it.tmp).renameTo(new java.io.File(dst))) {
                成++;
                try { 收藏改名(it.src, dst); } catch (eF) {}
                try { 同_意图记(相对路径(it.src), 相对路径(dst), false); } catch (eI) {}
            }
        } catch (e5) {}
    }
    if (成) { try { 同_意图落盘(); } catch (eS) {} }
    return 成;
}
function 存重排台账(夹账, 图账) {
    try {
        var 图行 = [], n = 0;
        for (var k in 图账) { 图行.push({ 旧: 相对路径(k), 新: 相对路径(图账[k]) }); n++; }
        if (!n && !(夹账 && 夹账.length)) return;
        var 名 = String(时分秒()).replace(/:/g, "-");
        var p = 痕迹目录 + "/时间重排台账_" + 名 + ".json";
        files.write(p, JSON.stringify({ 时间: 现在(), 夹: 夹账 || [], 图: 图行 }, null, 1));
        记日志("重排台账已存：" + p + "（夹 " + ((夹账 || []).length) + " 个 / 图 " + n + " 张）");
    } catch (e) { 记日志("重排台账写盘失败：" + e); }
}
function 迁移收藏前缀(父映) {
    try {
        var 表 = [], 名表 = {};
        for (var k in 父映) {
            表.push({ 旧: 相对路径(k), 新: 相对路径(父映[k]) });
            var a = 末段名(k), b = 末段名(父映[k]);
            if (a !== b) 名表[a] = b;
        }
        表.sort(function (a, b) { return b.旧.length - a.旧.length; });   // 深的先匹配
        var 收 = 设置.本地收藏 || [], 改 = 0;
        for (var j = 0; j < 收.length; j++) {
            var s = String(收[j]);
            if (s.indexOf("/") < 0) {                        // 名键：只按文件名换
                if (名表[s] && 名表[s] !== s) { 收[j] = 名表[s]; 改++; }
                continue;
            }
            for (var i = 0; i < 表.length; i++) {
                var o = 表[i];
                if (s === o.旧) { 收[j] = o.新; 改++; break; }
                if (s.indexOf(o.旧 + "/") === 0) { 收[j] = o.新 + s.substring(o.旧.length); 改++; break; }
            }
        }
        设置.本地收藏 = 收;
        if (改) { 存设置(); 清收藏索引(); }
        记日志("收藏同步：" + 改 + " 条改了前缀");
    } catch (e) { try { 记日志("收藏前缀迁移异常：" + e); } catch (x) {} }
}
function 模拟批量下载(根p) {
    threads.start(function () {
        var t0 = Date.now();
        try {
            var 组表 = []; 收集夹组(根p, 组表, 0);
            if (!组表.length) {
                // v4.25：纯图夹（没有子文件夹）也要能整理——只重排它自己的图
                var 图映0 = {}, 图数0 = 0;
                try { 图数0 = 全树排秒(根p, 图映0); } catch (eM0) { 记日志("纯图夹重排异常：" + eM0); }
                try {
                    存重排台账([], 图映0);
                    迁移收藏前缀(图映0);
                    for (var zk0 in 图映0) 同_意图记(相对路径(zk0), 相对路径(图映0[zk0]), false);
                    同_意图落盘();
                    核_账本变记(图数0);   // v5.36：时间重排＝账本行时间变，SHA零差异也要同步
                    threads.start(function () { try { 触发同步("时间重排"); } catch (eT6) {} });
                } catch (eI0) { 记日志("纯图夹记意图失败：" + eI0); }
                夹计数清账();
                _夹缓存页 = ""; _夹缓存路 = "";
                try { 存设置(); } catch (eSM) {}
                ui.run(function () { try { if (相册可见) 刷新相册(); } catch (e) {} });
                记日志("模拟重新下载（纯图夹）：" + 夹显名(末段名(根p)) + " → 重排 " + 图数0 + " 张图，耗时 " + ((Date.now() - t0) / 1000).toFixed(1) + " 秒");
                ui.run(function () { try { toast(图数0 ? ("时间已整理：图 " + 图数0 + " 张") : "时间本来就是规整的，没动"); } catch (e) {} });
                return;
            }
            ui.run(function () { try { toast("正在整理时间…（" + 组表.length + " 组）"); } catch (e) {} });
            var 跳过 = {};
            for (var i = 0; i < 组表.length; i++) for (var j = 0; j < 组表[i].子.length; j++) 跳过[组表[i].子[j]] = 1;
            var 用日 = 全树用日(跳过);
            var 已规整 = 0, 待分 = [], 已占日 = {};
            for (var k = 0; k < 组表.length; k++) {
                var 规 = 组规整日(组表[k]);
                if (规 && !已占日[规]) { 已占日[规] = 1; 用日[规] = 1; 已规整++; }
                else 待分.push(k);
            }
            var 池 = [];
            for (var kd = 0; kd < 3650 && 池.length < 待分.length; kd++) {
                var dd = 时间戳12(new java.util.Date(Date.now() - kd * 86400000)).substring(0, 6);
                if (!用日[dd]) 池.push(dd);
            }
            池.reverse();
            var 计划 = [];
            for (var ti = 0; ti < 组表.length; ti++) 计划.push("");
            for (var u = 0; u < 待分.length; u++) { 计划[待分[u]] = 池[u] || 取空闲日(用日); 用日[计划[待分[u]]] = 1; }
            var 台账 = [], 组数 = 0, 父映 = {};
            for (var q = 0; q < 组表.length; q++) {
                if (!计划[q]) continue;
                var 父实 = 父映[组表[q].父] || 组表[q].父;
                重排一组(组表[q], 计划[q], 台账, 父实, 父映);
                组数++;
            }
            // v4.26：图片改走「全树一条全局序列」，每张精确 1 秒，杜绝兄弟夹互相插
            var 图映 = {}, 图数 = 0;
            try { 图数 = 全树排秒(根p, 图映); } catch (eG) { 记日志("全树秒距重排异常：" + eG); }
            存重排台账(台账, 图映);
            迁移收藏前缀(父映);
            迁移收藏前缀(图映);
            try {
                for (var zi = 0; zi < 台账.length; zi++) 同_意图记夹(台账[zi].旧, 台账[zi].新, false);
                for (var zk in 图映) 同_意图记(相对路径(zk), 相对路径(图映[zk]), false);
                同_意图落盘();
                核_账本变记(台账.length + 图数);   // v5.36：夹改名+图重排＝账本变更
                threads.start(function () { try { 触发同步("时间重排"); } catch (eT5) {} });
            } catch (eI4) { 记日志("时间重排记意图失败：" + eI4); }
            夹计数清账();
            清展开();
            _夹缓存页 = ""; _夹缓存路 = "";
            if (台账.length || 图数) 存设置();
            ui.run(function () { try { if (相册可见) 刷新相册(); } catch (e) {} });
            记日志("模拟批量下载：" + 夹显名(末段名(根p)) + " → 待整理 " + 组数 + " 组 / 改名 " + 台账.length + " 个夹 / 重排 " + 图数 + " 张图"
                + (已规整 ? "（已规整跳过 " + 已规整 + " 组）" : "") + "，耗时 " + ((Date.now() - t0) / 1000).toFixed(1) + " 秒");
            ui.run(function () {
                try {
                    toast((台账.length || 图数) ? ("时间已整理：夹 " + 台账.length + " 个、图 " + 图数 + " 张")
                        : (组数 ? "整理完毕：没有能改的" : "时间本来就是规整的，没动"));
                } catch (e) {}
            });
        } catch (e) {
            记日志("模拟批量下载异常：" + e);
            ui.run(function () { try { toast("整理失败：" + e); } catch (x) {} });
        }
    });
}
function 夹更多菜单(p, 锚) {
    if (剪贴板) {   // v4.85：剪贴板待命时，右键某个夹＝把它选作粘贴目标（不再点了没反应）
        剪贴目标 = p;
        刷新剪贴板条();
        toast("目标＝「" + (夹显名(末段名(p)) || "根目录") + "」：点「粘贴」或「放弃」");
        return;
    }
    if (夹选择模式) { 夹批量菜单(锚); return; }   // 多选模式：任何夹的⋮都弹批量菜单
    var pm = new android.widget.PopupMenu(context, 锚);
    var m = pm.getMenu();
    if (相册回收视图 && 是回收路径(p)) {
        m.add(0, 21, 0, "撤销删除（整批还原）");
        m.add(0, 22, 1, "彻底删除这一批");
        m.add(0, 23, 2, "清空整个回收站");
        pm.setOnMenuItemClickListener(new JavaAdapter(android.widget.PopupMenu.OnMenuItemClickListener, {
            onMenuItemClick: function (it) {
                var id = it.getItemId();
                if (id === 21) 回收站还原批(p);
                else if (id === 22) 回收站删批(p);
                else if (id === 23) 回收站清空();
                return true;
            }
        }));
        pm.show();
        return;
    }
    var 可全展 = false;
    try { 可全展 = 有含图子夹(p); } catch (e) {}
    if (可全展) m.add(0, 5, 0, "全部展开（这个夹里的所有层）");
    m.add(0, 6, 1, "模拟重新下载（整理时间）");   // v4.25：任何文件夹都有（含子目录 / 纯图夹）
    m.add(0, 3, 2, "新建子文件夹…");
    m.add(0, 1, 3, "重命名");
    m.add(0, 7, 3, "移动到…");
    m.add(0, 9, 4, "本夹加密偏好（已有图一并转换）");
    m.add(0, 10, 5, "全局加密偏好（根目录默认）");
    m.add(0, 4, 6, "删除（进回收站）");
    m.add(0, 8, 7, "删除未藏（没收藏的进回收站）");
    pm.setOnMenuItemClickListener(new JavaAdapter(android.widget.PopupMenu.OnMenuItemClickListener, {
        onMenuItemClick: function (it) {
            var id = it.getItemId();
            if (id === 6) {
                dialogs.confirm("模拟重新下载（整理时间）",
                    "把【" + 夹显名(末段名(p)) + "】及其所有子目录里的图片，重排成一条全局时间序列？\n\n"
                    + "· 全树所有图片按顺序每张精确间隔 1 秒（跨天自动进位）\n"
                    + "· 同一文件夹的图成块，不同文件夹绝不交叉\n"
                    + "· 平铺后任意两张至少差 1 秒，永远有空位可插\n"
                    + "· 本地收藏会跟着改前缀，不会丢",
                    function (ok) { if (ok) 模拟批量下载(p); });
            }
            else if (id === 5) {
                try {
                    全展开枝(p);
                    刷新相册();
                    toast("已全部展开");
                    记日志("全部展开：" + 夹显名(末段名(p)));
                } catch (e) { try { toast("全部展开异常：" + e); } catch (x) {} }
            }
            else if (id === 3) 新建空夹框(p);
            else if (id === 1) 夹重命名(p);
            else if (id === 7) 夹移动到(p);
            else if (id === 4) 夹删除(p);
            else if (id === 8) 夹删除未藏(p);
            else if (id === 9) {
                var 相对 = 夹相对键(p);
                var 现状 = "";
                try { 现状 = (设置.夹加密偏好 || {})[相对] || ""; } catch (e9) {}
                dialogs.select("本夹加密偏好【" + 夹显名(末段名(p)) + "】\n当前：" + (现状 === "密" ? "加密夹" : 现状 === "明" ? "明文夹" : "没单独设置（跟上级/全局）"),
                    ["加密夹（现存明文图马上转加密，新图也加密）", "明文夹（现存 .fox 马上解密，新图也明文）", "清除设置（不动现存图，之后跟上级/全局）"], function (i) {
                        if (i === 0) 改偏好并转换(相对, "密");
                        else if (i === 1) 改偏好并转换(相对, "明");
                        else if (i === 2) 设夹偏好(相对, "");
                    });
            }
            else if (id === 10) {
                var 现根 = 根偏好值();
                dialogs.select("全局加密偏好（根目录）\n当前：" + (现根 === "密" ? "加密" : "明文") + "\n\n改了就连现存图一起转换；单独设过偏好的夹不受影响",
                    ["全局加密（新图落盘都加密）", "全局明文（新图落盘都是明文）"], function (i) {
                        if (i === 0 && 现根 !== "密") 改全局偏好并转换("密");
                        else if (i === 1 && 现根 !== "明") 改全局偏好并转换("明");
                    });
            }
            return true;
        }
    }));
    pm.show();
}
function 夹批量菜单(锚) {
    var n = 夹选中数();
    if (!n) { toast("先长按勾选要批量操作的文件夹"); return; }
    var pm = new android.widget.PopupMenu(context, 锚);
    var m = pm.getMenu();
    m.add(0, 1, 0, "移动到…（选中的 " + n + " 个夹）");
    m.add(0, 2, 1, "复制到…（选中的 " + n + " 个夹）");
    m.add(0, 3, 2, "删除（进回收站，选中的 " + n + " 个夹）");
    if (n >= 2) m.add(0, 4, 3, "合并成一个夹（" + n + " 个）");
    pm.setOnMenuItemClickListener(new JavaAdapter(android.widget.PopupMenu.OnMenuItemClickListener, {
        onMenuItemClick: function (it) {
            var id = it.getItemId();
            if (id === 1) 夹批量移动();
            else if (id === 2) 夹批量复制();
            else if (id === 3) 夹批量删除();
            else if (id === 4) 夹批量合并();
            return true;
        }
    }));
    pm.show();
}
function 多行输入(标题, 预填, 回调) {
    ui.run(function () {
        try {
            var act = (typeof activity !== "undefined" && activity) ? activity : context;
            var 密 = 1; try { 密 = act.getResources().getDisplayMetrics().density || 1; } catch (e0) {}
            var et = new android.widget.EditText(act);
            et.setText(String(预填 || ""));
            et.setMinLines(4); et.setMaxLines(8);
            et.setGravity(android.view.Gravity.TOP);
            et.setSelectAllOnFocus(true);          // 点进去全选＝改起来快
            et.setTextSize(14);
            var box = new android.widget.LinearLayout(act);
            box.setOrientation(android.widget.LinearLayout.VERTICAL);
            box.setPadding(Math.round(22 * 密), Math.round(10 * 密), Math.round(22 * 密), 0);
            box.addView(et, new android.widget.LinearLayout.LayoutParams(-1, -2));
            var b = new android.app.AlertDialog.Builder(act);
            b.setTitle(标题);
            b.setView(box);
            b.setPositiveButton("确定", new JavaAdapter(android.content.DialogInterface.OnClickListener, {
                onClick: function (d, w) { try { 回调(String(et.getText().toString())); } catch (e) {} }
            }));
            b.setNegativeButton("取消", new JavaAdapter(android.content.DialogInterface.OnClickListener, {
                onClick: function (d, w) {}
            }));
            b.show();
        } catch (e) {
            try { 记日志("多行输入异常：" + e); } catch (e2) {}
            dialogs.rawInput(标题, 预填, 回调);   // 兜底：自建失败退回单行
        }
    });
}
function 夹改名(p, 新名) {
    var s = String(p).replace(/\/+$/, "");
    var k = s.lastIndexOf("/");
    var dst = (k > 0 ? s.substring(0, k) : "") + "/" + 新名;
    var ok = false;
    try { if (new java.io.File(s).renameTo(new java.io.File(dst))) ok = true; } catch (e) {}
    if (!ok) { try { ok = !!files.rename(s, 新名); } catch (e2) { ok = false; } }
    if (ok) {   // v3.72：缩略图跟着改名/搬走（夹、图都走这里；按新路径是不是目录判断）
        try { var 是夹 = false; try { 是夹 = files.isDir(dst); } catch (eD) {} 缩略图跟搬(s, dst, 是夹); } catch (eS) {}
    }
    return ok;
}
function 树统计(p) {   // v4.79：文件数 + 总字节，用于跨卷搬运校验
    var 件 = 0, 字节 = 0;
    (function 走(d) {
        var 名 = []; try { 名 = files.listDir(d) || []; } catch (e) { return; }
        for (var i = 0; i < 名.length; i++) {
            var q = d + "/" + 名[i], isD = false;
            try { isD = files.isDir(q); } catch (e2) {}
            if (isD) 走(q);
            else { 件++; try { 字节 += new java.io.File(q).length(); } catch (e3) {} }
        }
    })(p);
    return { 件: 件, 字节: 字节 };
}
function 夹移动(p, dst) {
    var s = String(p).replace(/\/+$/, "");
    var ok = false;
    try { if (new java.io.File(s).renameTo(new java.io.File(dst))) ok = true; } catch (e) {}
    if (!ok) {
        // v4.79：跨卷兜底——整树复制，校验文件数与总字节一致，才删原件；校验不过就撤副本
        var 件 = 夹复制整树(s, dst);
        if (件 >= 0) {
            try {
                var a = 树统计(s), b = 树统计(dst);
                if (a.件 === b.件 && a.字节 === b.字节) ok = files.remove(s);
                else { try { files.remove(dst); } catch (eRB) {} }
            } catch (eT) {}
        }
    }
    if (ok) { try { 缩略图跟搬(s, dst, true); } catch (eS) {} }   // v3.72：整夹缩略图镜像一起搬
    return ok;
}
function 是自己子孙(源, 目标) {
    var s = String(源).replace(/\/+$/, ""), d = String(目标).replace(/\/+$/, "");
    return d === s || d.indexOf(s + "/") === 0;
}
function 执行夹移动(p, 目标) {
    try {
        var sP = String(p).replace(/\/+$/, ""), dP = String(目标 || "").replace(/\/+$/, "");
        if (!dP || dP === sP || dP.indexOf(sP + "/") === 0) return "";   // v4.96：内联判断，线程里也不怕“未定义”
        var dst = 防覆盖(目标, 末段名(p));
        if (!夹移动(p, dst)) return "";
        try {
            var 旧r = 相对路径(p).replace(/\/+$/, ""), 新r = 相对路径(dst).replace(/\/+$/, "");
            var 表 = 设置.本地收藏 || [];
            for (var i = 0; i < 表.length; i++) {
                var s2 = String(表[i] || "").replace(/\/+$/, "");
                if (s2.indexOf("/") < 0) continue;
                if (s2 === 旧r) 表[i] = 新r;
                else if (s2.indexOf(旧r + "/") === 0) 表[i] = 新r + s2.substring(旧r.length);
            }
            清收藏索引();
        } catch (eF) {}
        try {
            var 新集 = {};
            for (var k in 相册展开集) {
                if (k === p) 新集[dst] = true;
                else if (k.indexOf(p + "/") === 0) 新集[dst + k.substring(p.length)] = true;
                else 新集[k] = true;
            }
            相册展开集 = 新集;
        } catch (eR) {}
        try {
            var 旧相2 = 相对路径(p).replace(/\/+$/, ""), 新相2 = 相对路径(dst).replace(/\/+$/, "");
            if (旧相2 && 旧相2.charAt(0) !== "/") {
                同_意图记夹(旧相2, 新相2, false);
                同_意图落盘();
                threads.start(function () { try { 触发同步("夹移动"); } catch (eT2) {} });
            }
        } catch (eI2) {}
        夹计数清账();
        return dst;
    } catch (e) { return ""; }
}
// v4.79：搬一个文件——同卷改名；跨卷复制后比对大小，一致才删原件，绝不先删
function 搬一项图(src, dst) {
    try { if (new java.io.File(src).renameTo(new java.io.File(dst))) return true; } catch (eR) {}
    var 源大 = -1;
    try { 源大 = new java.io.File(src).length(); } catch (eL) {}
    try {
        try { files.ensureDir(String(dst).replace(/\/[^\/]*$/, "") + "/"); } catch (eD0) {}
        var fin = new java.io.FileInputStream(src), fout = new java.io.FileOutputStream(dst);
        try {
            var buf = java.lang.reflect.Array.newInstance(java.lang.Byte.TYPE, 65536), n;
            while ((n = fin.read(buf)) > 0) fout.write(buf, 0, n);
            try { fout.flush(); } catch (eFl) {}
        } finally {
            try { fin.close(); } catch (eC1) {}
            try { fout.close(); } catch (eC2) {}
        }
        var 新大 = -1;
        try { 新大 = new java.io.File(dst).length(); } catch (eL2) {}
        if (新大 > 0 && 新大 === 源大) {
            if (new java.io.File(src).delete() || !files.exists(src)) return true;
        }
        try { files.remove(dst); } catch (eRd) {}   // 校验不过＝删掉残缺副本，原件原封不动
        return false;
    } catch (e) { try { files.remove(dst); } catch (eRd2) {} return false; }
}
function 移一张图(src, 目标) {
    try {
        var 源目录 = String(src).replace(/\/[^\/]*$/, "");
        if (源目录 === String(目标).replace(/\/+$/, "")) return src;
        var dst = 防覆盖(目标, 末段名(src));
        var ok = false;
        try { ok = new java.io.File(src).renameTo(new java.io.File(dst)); } catch (e1) {}
        if (!ok) ok = 搬一项图(src, dst);   // v4.79：跨卷兜底，复制完校验大小一致才删原件
        if (!ok) return "";
        try { 缩略图跟搬(src, dst, false); } catch (eS2) {}   // v3.72：这一张的缩略图跟着搬，不重生成
        try { 收藏改名(src, dst); } catch (e3) {}
        try { 同_意图记(相对路径(src), 相对路径(dst), false); 同_意图落盘(); } catch (eI3) {}
        try { 触发同步("移动图片"); } catch (e4) {}
        账本脏补();   // v4.41：单图搬家立即补账
        return dst;
    } catch (e) { return ""; }
}
function 弹夹选择器(标题, 回调, 确认字) {
    // v4.99（老板定的架构）：这个弹窗式选择器是“主干”，永远健全——任何要选路径的场合都能用它。
    //   可视化剪贴板是“蹭车的”附加通道，只服务复制/移动（图片 + 文件夹），坏了也不影响这里。
    var 确 = String(确认字 || "移动到这里");
    ui.run(function () {
        try {
            var act = (typeof activity !== "undefined" && activity) ? activity : context;
            var 密 = 1; try { 密 = act.getResources().getDisplayMetrics().density || 1; } catch (e0) {}
            var 根目录 = String(设置.目录 || "").replace(/\/+$/, "");
            var box = new android.widget.LinearLayout(act);
            box.setOrientation(android.widget.LinearLayout.VERTICAL);
            box.setPadding(Math.round(22 * 密), Math.round(10 * 密), Math.round(22 * 密), 0);
            var 路标 = new android.widget.TextView(act);
            路标.setTextSize(12); 路标.setTextColor(android.graphics.Color.parseColor("#9E9E9E"));
            box.addView(路标, new android.widget.LinearLayout.LayoutParams(-1, -2));
            var 滚 = new android.widget.ScrollView(act);
            var 列 = new android.widget.LinearLayout(act);
            列.setOrientation(android.widget.LinearLayout.VERTICAL);
            滚.addView(列, new android.widget.LinearLayout.LayoutParams(-1, -2));
            box.addView(滚, new android.widget.LinearLayout.LayoutParams(-1, Math.max(Math.round(280 * 密), Math.round((function () { var h = 0; try { h = act.getResources().getDisplayMetrics().heightPixels; } catch (eH) { h = 0; } return h * 0.68; })()))));
            var 我 = { 目录: 根目录 };   // 当前浏览到哪（从下载根起步，出不了根）
            var 新钮 = new android.widget.TextView(act);
            新钮.setText("＋ 新建文件夹（在当前这层）");
            新钮.setTextSize(13);
            新钮.setTextColor(android.graphics.Color.parseColor("#7CFC00"));
            新钮.setPadding(0, Math.round(10 * 密), 0, Math.round(4 * 密));
            新钮.setClickable(true);
            box.addView(新钮, new android.widget.LinearLayout.LayoutParams(-1, -2));
            新钮.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
                onClick: function () {
                    try {
                        dialogs.rawInput("新建文件夹（在【" + 我.目录 + "】里）", "", function (名) {
                            try {
                                名 = String(名 || "").trim();
                                if (!名) return;
                                if (/[\\\/:*?"<>|]/.test(名)) { toast("名字里有非法字符"); return; }
                                var p = String(我.目录).replace(/\/+$/, "") + "/" + 夹新前缀() + "_" + 名;   // v4.68：新建夹统一带 12位-000000 前缀
                                if (files.exists(p)) { toast("已经有同名的了"); return; }
                                files.createWithDirs(p + "/");
                                夹计数清账();
                                try { 铺(); } catch (e2) {}
                                toast("已新建：" + 名);
                                记日志("选夹器新建空文件夹：" + 相对路径(p));
                            } catch (e1) { toast("新建失败：" + e1); }
                        });
                    } catch (e0) { toast("新建入口异常：" + e0); }
                }
            }));
            function 铺() {
                try {
                    列.removeAllViews();
                    路标.setText(确 + "＝【" + 夹路显(我.目录) + "】");
                    var 项 = [];
                    if (我.目录 !== 根目录) 项.push("..");
                    var 名 = [];
                    try { 名 = files.listDir(我.目录) || []; } catch (e) {}
                    名.sort();
                    var 子集 = {};   // 内含子文件夹的夹 → ▸ 标记
                    var 表2 = [];    // v4.23：目标选择器改用和相册列表完全同一套排序（有子夹优先 + 夹前缀键倒序）
                    for (var i = 0; i < 名.length; i++) {
                        try {
                            if (同_该跳过(名[i])) continue;   // v4.71：回收站/缩略图等内部夹不出现在可选项里
                            var 全p = 我.目录 + "/" + 名[i];
                            if (!files.isDir(全p)) continue;
                            var 有 = false;
                            var 孙 = [];
                            try { 孙 = files.listDir(全p) || []; } catch (eS1) {}
                            for (var s2 = 0; s2 < 孙.length; s2++) {
                                if (同_该跳过(孙[s2])) continue;
                                try { if (files.isDir(全p + "/" + 孙[s2])) { 有 = true; break; } } catch (eS2) {}
                            }
                            if (有) 子集[名[i]] = true;
                            表2.push({ n: 名[i], k: 夹前缀键(全p), sub: 有 ? 1 : 0 });
                        } catch (e2) {}
                    }
                    var 是根层 = String(我.目录).replace(/\/+$/, "") === 根目录;
                    表2.sort(function (a, b) { return 是根层 ? 夹排序比根(a.sub, a.k, b.sub, b.k) : 夹排序比(a.sub, a.k, b.sub, b.k); });   // v4.38：根层例外——未归类夹整块在前
                    for (var i2 = 0; i2 < 表2.length; i2++) 项.push(表2[i2].n);
                    if (项.length === 0) {
                        var 空 = new android.widget.TextView(act);
                        空.setText("（这层没有子文件夹）"); 空.setTextSize(13);
                        空.setTextColor(android.graphics.Color.parseColor("#9E9E9E"));
                        列.addView(空, new android.widget.LinearLayout.LayoutParams(-1, -2));
                    }
                    for (var k = 0; k < 项.length; k++) (function (名2) {
                        var tv = new android.widget.TextView(act);
                        tv.setText(名2 === ".." ? "↑ 上一级" : "📁 " + 夹显名(名2) + (子集[名2] ? " ▸" : ""));   // v4.68：路径显示器屏蔽时间前缀
                        tv.setTextSize(15); tv.setPadding(6, 16, 6, 16);
                        列.addView(tv, new android.widget.LinearLayout.LayoutParams(-1, -2));
                        tv.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
                            onClick: function () {
                                if (名2 === "..") 我.目录 = 我.目录.replace(/\/+$/, "").replace(/\/[^\/]*$/, "") || 根目录;
                                else 我.目录 = 我.目录.replace(/\/+$/, "") + "/" + 名2;
                                铺();
                            }
                        }));
                    })(项[k]);
                } catch (e3) {}
            }
            铺();
            var b = new android.app.AlertDialog.Builder(act);
            b.setTitle(标题);
            b.setView(box);
            b.setPositiveButton(确, new JavaAdapter(android.content.DialogInterface.OnClickListener, {
                onClick: function (d, w) { try { 回调(String(我.目录).replace(/\/+$/, "")); } catch (e) {} }
            }));
            b.setNegativeButton("取消", new JavaAdapter(android.content.DialogInterface.OnClickListener, {
                onClick: function (d, w) {}
            }));
            b.show();
        } catch (e) { try { toast("选择器异常：" + e); } catch (x) {} }
    });
}
// 夹子 ⋮「移动到…」入口
function 夹移动到(p) {
    进剪贴板("移动", [p], true);   // v4.77：单夹移动也走图形化剪贴板
}
// 多选条「移动」：把选中的图搬进目标夹
// v4.77：复制/移动改图形化剪贴板——点按钮后菜单消失，自己点开目标夹，底条上「粘贴」或「放弃」
var 剪贴板 = null;     // { 动作:"移动"|"复制", 表:[路径], 夹:bool }
var 粘贴中 = false;    // v4.97：粘贴进行中，防重复点、防“没点粘贴却弹结果”的错位
var 剪贴目标 = "";
function 复制一张图(src, 目标) {
    try {
        var dst = 防覆盖(目标, 末段名(src));
        var fin = new java.io.FileInputStream(src), fout = new java.io.FileOutputStream(dst);
        try {
            var buf = java.lang.reflect.Array.newInstance(java.lang.Byte.TYPE, 65536), n;
            while ((n = fin.read(buf)) > 0) fout.write(buf, 0, n);
        } finally {
            try { fin.close(); } catch (eC1) {}
            try { fout.close(); } catch (eC2) {}
        }
        return files.exists(dst) ? dst : "";
    } catch (e) { return ""; }
}
function 进剪贴板(动作, 表, 是夹) {
    if (粘贴中) { toast("上一次粘贴还没完成，请等结果出来再操作"); return; }   // v4.97
    if (!表 || !表.length) { toast("先选中要" + 动作 + "的" + (是夹 ? "文件夹" : "图")); return; }
    剪贴板 = { 动作: 动作, 表: 表.slice(), 夹: !!是夹 };
    var 量0 = 表.length + (是夹 ? " 个夹" : " 张图");
    var 首 = String(表[0] || "").replace(/\/+$/, "");
    剪贴目标 = 首.replace(/\/[^\/]*$/, "") || 设置.目录;
    try { 相册退出选择(); } catch (e1) {}
    try { 夹退出选择(); } catch (e2) {}
    刷新剪贴板条();
    胶囊提示("已" + 动作 + " " + 量0 + "：点开目标夹后点「粘贴」，「放弃」取消");   // v5.32：提示走顶部胶囊，不占横幅
    记日志("剪贴板：" + 动作 + " " + 表.length + (是夹 ? " 个夹" : " 张图") + "，默认目标=" + 剪贴目标 + "，首个源=" + 表[0]);
}
function 刷新剪贴板条() {
    try {
        try {   // v4.93：每次刷新都重设原生监听，避免 ui.on 绑定丢失
            ui.clipPaste.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
                onClick: function (v) { 粘贴剪贴板(); }
            }));
            ui.clipDrop.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
                onClick: function (v) { 放弃剪贴板(); }
            }));
        } catch (ePB) { 记日志("剪贴条绑定异常：" + ePB); }
        if (!剪贴板) { try { ui.clipBar.setVisibility(8); } catch (eH) {} return; }
        var 根 = String(设置.目录 || "").replace(/\/+$/, "");
        var 目标 = String(剪贴目标 || 根).replace(/\/+$/, "");
        var 名 = (目标 === 根) ? "根目录" : (夹显名(末段名(目标)) || "根目录");
        var 量 = 剪贴板.表.length + (剪贴板.夹 ? " 个夹" : " 张图");
        try { ui.clipText.setText(量 + " → 「" + 名 + "」"); } catch (eT) {}
        try { ui.clipBar.setVisibility(0); } catch (eB) {}   // v5.32：实体占位，不再 bringToFront
    } catch (e) {}
}
function 粘贴剪贴板() {
    var C = 剪贴板;
    记日志("粘贴：进入，剪贴板=" + (C ? (C.动作 + "/" + C.表.length + (C.夹 ? "个夹" : "张图")) : "空") + "，目标=" + 剪贴目标);
    if (粘贴中) { toast("正在粘贴，请稍等…"); return; }   // v4.97
    if (!C) { toast("剪贴板是空的，请重新点「移动/复制」"); return; }
    var 根 = String(设置.目录 || "").replace(/\/+$/, "");
    var 目标 = String(剪贴目标 || 根).replace(/\/+$/, "");
    try {
        if (!目标 || !files.exists(目标) || !files.isDir(目标)) { 记日志("粘贴：目标无效 → " + 目标); toast("目标文件夹不在了"); return; }
    } catch (eX) { 记日志("粘贴：目标检查异常 → " + eX); toast("目标文件夹不在了"); return; }
    var 表 = C.表.slice(), 动作 = C.动作, 是夹 = C.夹;
    剪贴板 = null;
    粘贴中 = true;   // v4.97：工具条保留并显示“正在粘贴”，不再立刻消失
    try {
        ui.clipText.setText("粘贴中…");   // v5.32：横幅只留短句，提示走顶部胶囊
        ui.clipBar.setVisibility(0);
    } catch (eW) {}
    胶囊提示("正在粘贴 " + 表.length + (是夹 ? " 个夹" : " 张图") + " → 「" + (目标 === 根 ? "根目录" : (夹显名(末段名(目标)) || "目标")) + "」");
    toast("正在粘贴，请稍等…");
    threads.start(function () {
      try {
        var 成 = 0, 败 = 0, 跳 = 0, 套娃 = 0, 搬入路 = [];
        for (var i = 0; i < 表.length; i++) {
            var p = 表[i];
            try { if (!files.exists(p)) { 败++; continue; } } catch (e0) { 败++; continue; }
            if (是夹) {
                var sPz = String(p).replace(/\/+$/, ""), dPz = String(目标 || "").replace(/\/+$/, "");
                if (!dPz || dPz === sPz || dPz.indexOf(sPz + "/") === 0) {   // v4.96：内联判断
                    跳++;
                    if (p !== 目标) 套娃++;
                    记日志("粘贴跳过：" + p + " → 目标 " + 目标 + (p === 目标 ? "（源就是目标，原地）" : "（目标在源内部）"));
                    continue;
                }
                if (动作 === "移动") {
                    var d = 执行夹移动(p, 目标);
                    if (d) { 成++; 搬入路.push(d); } else { 败++; 记日志("粘贴夹移动失败：" + p + " → " + 目标); }
                } else {
                    var d2 = 防覆盖(目标, 末段名(p));
                    var n = 夹复制整树(p, d2);
                    if (n >= 0) { 成++; 搬入路.push(d2); try { 同_意图记夹(相对路径(p), 相对路径(d2), true); } catch (eI7) {} }
                    else 败++;
                }
            } else {
                if (动作 === "移动") {
                    var d3 = 移一张图(p, 目标);
                    if (d3 && d3 !== p) { 成++; 搬入路.push(d3); }
                    else if (!d3) 败++;
                    else 跳++;
                } else {
                    var d4 = 复制一张图(p, 目标);
                    if (d4) { 成++; 搬入路.push(d4); try { 同_意图记(相对路径(p), 相对路径(d4), true); } catch (eI3) {} }
                    else 败++;
                }
            }
        }
        var 重排 = 0;
        try { 重排 = 搬入防交叉(目标, 搬入路); } catch (eFb) { 记日志("搬入防交叉异常：" + eFb); }
        try { if (成) { 同_意图落盘(); 存设置(); 夹计数清账(); } } catch (eS) {}
        try { if (成) threads.start(function () { try { 触发同步("剪贴粘贴"); } catch (eT) {} }); } catch (eS2) {}
        记日志("剪贴粘贴：" + 动作 + " 成 " + 成 + " / 败 " + 败 + " / 跳 " + 跳 + "；防交叉重排 " + 重排 + " → " + 目标);
        ui.run(function () {
            try { 相册退出选择(); } catch (e5) {}
            try { 夹退出选择(); } catch (e6) {}
            刷新相册();
            粘贴中 = false;
            刷新剪贴板条();
            var 根2 = String(设置.目录 || "").replace(/\/+$/, "");
            var 名2 = (目标 === 根2) ? "根目录" : (夹显名(末段名(目标)) || 目标);
            var 话 = 动作 + "结果\n\n成功：" + 成 + " " + (是夹 ? "个夹" : "张") +
                (跳 ? ("\n跳过：" + 跳 + (是夹 ? " 个" : " 张") + (套娃 ? ("（其中 " + 套娃 + " 个是目标在它自己内部，不能套娃）") : "（目标就是原位置，没动）")) : "") +
                (败 ? ("\n失败：" + 败 + (是夹 ? " 个" : " 张") + "（原件原封不动，没删）") : "") +
                (重排 ? ("\n已重排时间防交叉：" + 重排) : "") +
                "\n\n目标文件夹：「" + 名2 + "」\n" + 目标;
            try { dialogs.alert("粘贴结果", 话); }
            catch (eA) { toast("已" + 动作 + " " + 成 + (是夹 ? " 个夹" : " 张") + " → " + 名2 + (败 ? "（失败 " + 败 + "，原件没删）" : "")); }
        });
      } catch (eT) {
        记日志("粘贴线程异常：" + eT);
        粘贴中 = false;
        ui.run(function () { try { 刷新剪贴板条(); } catch (eR) {} try { toast("粘贴异常：" + eT); } catch (x) {} });
      }
    });
}
function 放弃剪贴板() {
    if (!剪贴板) return;
    剪贴板 = null; 剪贴目标 = "";
    刷新剪贴板条();
    toast("已放弃");
    记日志("剪贴板：放弃");
}
function 相册批量移动() {
    var 表 = 相册选中路径们();
    if (!表.length) { toast("先长按选中要移动的图"); return; }
    进剪贴板("移动", 表, false);
}
function 相册批量复制() {
    var 表 = 相册选中路径们();
    if (!表.length) { toast("先长按选中要复制的图"); return; }
    进剪贴板("复制", 表, false);
}
// v4.62：多选"建夹"——选中的图移动进新建文件夹；默认名＝所在夹显示名+数字；位置三选一，永不出图库根
function 相册建夹() {
    var 表 = 相册选中路径们();
    if (!表.length) { toast("先长按选中要归入新夹的图"); return; }
    var 根 = 设置.目录;
    var 首 = 表[0], 斜 = 首.lastIndexOf("/");
    var 首父 = 斜 > 0 ? 首.substring(0, 斜) : 根;
    if (首父 !== 根 && 首父.indexOf(根 + "/") !== 0) { toast("只能整理图库目录内的图片"); return; }
    var 基 = 夹显名(末段名(首父)) || "新文件夹";   // v4.68：默认名取纯名（新旧前缀都屏蔽）
    建夹框(基, 首父, 表);
}
function 建夹框(基, 首父, 表) {
    var act = (typeof activity !== "undefined" && activity) ? activity : context;
    var 盒 = new android.widget.LinearLayout(act);
    盒.setOrientation(android.widget.LinearLayout.VERTICAL);
    var 边 = Math.round(14 * 密度());
    盒.setPadding(边, 边, 边, 0);
    var 说 = new android.widget.TextView(act);
    说.setText("把选中的 " + 表.length + " 张图移进新文件夹");
    说.setTextSize(13); 说.setTextColor(android.graphics.Color.parseColor("#9E9E9E"));
    盒.addView(说);
    var 号 = 1, 试名 = 基 + 号;
    try { while (files.exists(首父 + "/" + 试名) && 号 < 999) { 号++; 试名 = 基 + 号; } } catch (e0) {}
    var 名框 = new android.widget.EditText(act);
    名框.setText(试名); 名框.setTextSize(15); 名框.setSingleLine(true);
    盒.addView(名框);
    var 组 = new android.widget.RadioGroup(act);
    组.setOrientation(android.widget.RadioGroup.VERTICAL);
    function 单选(t, id, 选) { var r = new android.widget.RadioButton(act); r.setId(id); r.setText(t); r.setTextSize(14); r.setChecked(!!选); 组.addView(r); }
    单选("所在夹内（" + 夹显名(末段名(首父)) + " 里）", 1, true);
    单选("所在夹外（与母文件夹并列，最多到图库根）", 2, false);
    单选("自定位置（另选目标夹）", 3, false);
    盒.addView(组);
    var 注 = new android.widget.TextView(act);
    注.setText("新夹不会超出图库根目录");
    注.setTextSize(11); 注.setTextColor(android.graphics.Color.parseColor("#757575"));
    注.setPadding(0, Math.round(6 * 密度()), 0, 0);
    盒.addView(注);
    var 弹 = new android.app.AlertDialog.Builder(act)
        .setTitle("建夹").setView(盒)
        .setPositiveButton("确定", null).setNegativeButton("取消", null).create();
    弹.setOnShowListener(new JavaAdapter(android.content.DialogInterface.OnShowListener, {
        onShow: function () {
            try {
                弹.getButton(android.content.DialogInterface.BUTTON_POSITIVE).setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
                    onClick: function () {
                        var 名 = 标题安全(String(名框.getText().toString()));
                        if (!名) { toast("名字不能为空"); return; }
                        弹.dismiss();
                        var 选 = 组.getCheckedRadioButtonId();
                        if (选 === 3) { 弹夹选择器("新夹放在哪个位置？", function (目) { 建夹落位(目, 名, 表); }); return; }
                        if (选 === 2) {
                            var 根 = 设置.目录;
                            var 上 = 首父.substring(0, 首父.lastIndexOf("/"));
                            if (!上 || (上 !== 根 && 上.indexOf(根 + "/") !== 0)) 上 = 根;
                            建夹落位(上, 名, 表); return;
                        }
                        建夹落位(首父, 名, 表);
                    }
                }));
            } catch (e1) {}
        }
    }));
    try { 弹.show(); } catch (e2) { toast("打不开建夹框：" + e2); }
}
// v4.81：建夹后把视图滚到新夹——逐级展开它的上级，再把滚动条对到新夹卡
function 定位到夹(新夹) {
    try {
        var 根 = String(设置.目录 || "").replace(/\/+$/, "");
        var 新s = String(新夹).replace(/\/+$/, "");
        var 父 = 新s.replace(/\/[^\/]*$/, "");
        if (!父 || (父 !== 根 && 父.indexOf(根 + "/") !== 0)) { 刷新相册(); return; }
        if (设置.并列只展 !== false) 清展开();
        if (父 !== 根) { 展开加枝(父); 相册展开夹 = 父; }
        刷新相册();
        ui.run(function () { try { 滚动到夹卡(新s, 0); } catch (e1) {} });   // v4.87：等新夹卡出现再一次跳到位
    } catch (e) { try { 刷新相册(); } catch (e3) {} }
}
// v4.92：只建空文件夹（不搬图）——根目录/任意夹都能建，建完定位到它
function 新建空夹框(目录) {
    try {
        if (剪贴板) toast("剪贴板还挂着：建好夹后记得点「粘贴」或「放弃」");   // v4.98：只提醒，不拦（建夹不改目标）
        var 根 = String(设置.目录 || "").replace(/\/+$/, "");
        var 目 = String(目录 || "").replace(/\/+$/, "");
        if (!目 || (目 !== 根 && 目.indexOf(根 + "/") !== 0)) 目 = 根;
        var act = (typeof activity !== "undefined" && activity) ? activity : context;
        var 密 = 1; try { 密 = act.getResources().getDisplayMetrics().density || 1; } catch (e0) {}
        var 盒 = new android.widget.LinearLayout(act);
        盒.setOrientation(android.widget.LinearLayout.VERTICAL);
        var 边 = Math.round(14 * 密);
        盒.setPadding(边, 边, 边, 0);
        var 说 = new android.widget.TextView(act);
        说.setText("在「" + (夹显名(末段名(目)) || "根目录") + "」里新建空文件夹" + (目 === 根 ? "（顶部＋夹固定建在根目录）" : ""));
        说.setTextSize(13); 说.setTextColor(android.graphics.Color.parseColor("#9E9E9E"));
        盒.addView(说);
        var 名框 = new android.widget.EditText(act);
        名框.setText("新文件夹"); 名框.setTextSize(15); 名框.setSingleLine(true);
        名框.setSelectAllOnFocus(true);
        盒.addView(名框);
        var 弹 = new android.app.AlertDialog.Builder(act)
            .setTitle("新建文件夹").setView(盒)
            .setPositiveButton("确定", null).setNegativeButton("取消", null).create();
        弹.setOnShowListener(new JavaAdapter(android.content.DialogInterface.OnShowListener, {
            onShow: function () {
                try {
                    弹.getButton(android.content.DialogInterface.BUTTON_POSITIVE).setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
                        onClick: function () {
                            var 名 = 标题安全(String(名框.getText().toString()));
                            if (!名) { toast("名字不能为空"); return; }
                            弹.dismiss();
                            var 前 = 夹新前缀();
                            var 新 = 目 + "/" + 前 + "_" + 名, n = 2;
                            try { while (files.exists(新) && n < 999) { 新 = 目 + "/" + 前 + "_" + 名 + "_" + n; n++; } } catch (e1) {}
                            try { files.ensureDir(新 + "/."); } catch (e2) { toast("建夹失败：" + e2); return; }
                            作废快照();
                            记日志("新建空夹：" + 夹显名(末段名(新)) + " → " + 目);
                            if (剪贴板) 剪贴目标 = 新;   // v5.01：正在粘贴模式，建好就顺手设成目标
                            try { 刷新相册(); } catch (e3) {}
                            try { 滚动到夹卡(新, 0); } catch (e4) {}
                            if (剪贴板) {
                                try { 刷新剪贴板条(); } catch (e6) {}
                                toast("已新建「" + 夹显名(末段名(新)) + "」，粘贴目标已切到它");
                            } else toast("已新建文件夹「" + 夹显名(末段名(新)) + "」");
                        }
                    }));
                } catch (e5) {}
            }
        }));
        弹.show();
    } catch (e) { try { toast("打不开新建框：" + e); } catch (x) {} }
}
function 建夹落位(目, 名, 表) {
    var 根 = 设置.目录;
    if (!目 || (目 !== 根 && 目.indexOf(根 + "/") !== 0)) 目 = 根;   // 永不捅出图库根
    var 前 = 夹新前缀();   // v4.68：新建夹统一 12位-000000_名
    var 新 = 目 + "/" + 前 + "_" + 名, n = 2;
    try { while (files.exists(新) && n < 999) { 新 = 目 + "/" + 前 + "_" + 名 + "_" + n; n++; } } catch (e0) {}
    try { files.ensureDir(新 + "/."); } catch (e1) { toast("建夹失败：" + e1); return; }
    作废快照();   // v4.81：新夹马上可见，不等后台重建
    threads.start(function () {
        var 成 = 0, 败 = 0, 搬入路 = [];
        for (var i = 0; i < 表.length; i++) {
            var dst = 移一张图(表[i], 新);
            if (dst && dst !== 表[i]) { 成++; 搬入路.push(dst); } else if (!dst) 败++;
        }
        var 重排 = 0;
        try { 重排 = 搬入防交叉(新, 搬入路); } catch (eFb) {}
        记日志("建夹：新建 " + 夹显名(末段名(新)) + "，移动 " + 成 + " 张，失败 " + 败 + "，防交叉重排 " + 重排);
        ui.run(function () {
            try { 相册退出选择(); } catch (e2) {}
            定位到夹(新);   // v4.81：建完自动展开上级并滚到新夹，不用退出重进
            toast("已建夹「" + 夹显名(末段名(新)) + "」并移入 " + 成 + " 张" + (败 ? "（失败 " + 败 + "）" : "") + "，已定位");
        });
    });
}
function 夹重命名(p) {
    var 旧名 = 末段名(p);
    var m = 旧名.match(/^(\d{12}[_-](?:\d{6}[_-])?)(.*)$/);
    var 前 = m ? m[1] : (夹新前缀() + "_"), 显 = m ? m[2] : 旧名;   // v4.68：老夹没前缀的，改名时补新前缀
    多行输入("重命名文件夹", 显, function (新名) {
        try {
            新名 = 标题安全(新名);
            if (!新名 || 新名 === 显) return;
            var 父 = p.substring(0, p.lastIndexOf("/"));
            var dst = 父 + "/" + 前 + 新名;
            if (files.exists(dst)) { toast("已存在同名文件夹：" + 新名); return; }
            if (!夹改名(p, 前 + 新名)) { toast("重命名失败"); return; }
            夹计数清账();
            try {
                var 新集 = {};
                for (var k in 相册展开集) {
                    if (k === p) 新集[dst] = true;
                    else if (k.indexOf(p + "/") === 0) 新集[dst + k.substring(p.length)] = true;
                    else 新集[k] = true;
                }
                相册展开集 = 新集;
                if (相册展开夹 === p) 相册展开夹 = dst;
                else if (相册展开夹.indexOf(p + "/") === 0) 相册展开夹 = dst + 相册展开夹.substring(p.length);
            } catch (eR) {}
            try {
                var 旧相3 = 相对路径(p).replace(/\/+$/, ""), 新相3 = 相对路径(dst).replace(/\/+$/, "");
                if (旧相3 && 旧相3.charAt(0) !== "/") {
                    同_意图记夹(旧相3, 新相3, false);
                    同_意图落盘();
                    threads.start(function () { try { 触发同步("夹改名"); } catch (eT3) {} });
                }
            } catch (eI3) {}
            刷新相册();
            记日志("夹重命名：" + 旧名 + " → " + 前 + 新名);
            toast("已重命名");
        } catch (e) { try { toast("重命名异常：" + e); } catch (x) {} }
    });
}
function 夹删除(p) {
    dialogs.confirm("删除文件夹", "把【" + 夹显名(末段名(p)) + "】整个移进回收站？\n（可在相册的回收站里随时撤回）", function (ok) {
        if (!ok) return;
        try {
            var 批 = 新建回收批();
            var dst = 防覆盖(批, 末段名(p));
            if (!夹移动(p, dst)) { toast("删除失败（挪不动这个夹）"); return; }
            夹计数清账();
            收起枝(p);
            刷新相册();
            记日志("夹删除（进回收站）：" + 末段名(p));
            toast("已移入回收站");
            threads.start(function () { try { 触发同步("夹删除"); } catch (eT4) {} });
        } catch (e) { try { toast("删除异常：" + e); } catch (x) {} }
    });
}
function 夹收集未藏(根) {
    var 待 = [];
    (function 收(d) {
        var list = []; try { list = files.listDir(d); } catch (e) { return; }
        for (var i = 0; i < list.length; i++) {
            var p = 拼路径(d, list[i]), isD = false;
            try { isD = files.isDir(p); } catch (e) {}
            if (isD) { if (末段名(p) !== 回收站名 && 末段名(p) !== 缩略图夹名) 收(p); }
            else if (是图片文件(p) && !是本地收藏(p)) 待.push(p);
        }
    })(根);
    return 待;
}
function 夹删除未藏(p) {
    var 待 = 夹收集未藏(p);
    if (!待.length) { toast("这个夹里没有未收藏的图（全收藏了，或空夹）"); return; }
    dialogs.confirm("删除未藏",
        "把【" + 夹显名(末段名(p)) + "】里 " + 待.length + " 张【没被收藏】的图移进回收站？\n"
        + "收藏过的图全部保留；可在相册回收站里随时撤回",
        function (ok) {
            if (!ok) return;
            try {
                var 批 = 新建回收批(), 成 = 0;
                for (var i = 0; i < 待.length; i++) { if (移入回收站(待[i], 批)) 成++; }
                夹计数清账();
                收起枝(p);
                刷新相册();
                记日志("删除未藏：" + 夹显名(末段名(p)) + " → 删 " + 成 + " / 败 " + (待.length - 成));
                toast("已删未收藏 " + 成 + " 张（收藏的都留着）");
                threads.start(function () { try { 触发同步("删除未藏"); } catch (eT9) {} });
            } catch (e) { try { toast("删除未藏异常：" + e); } catch (x) {} }
        });
}
function 渲染相册文件夹(根, 标题, 数完回锚) {
    夹格表 = [];
    夹卡表 = [];
    展开填表 = [];
    夹封面表 = [];       // v4.07：整树重建，旧封面登记全作废
    try { ui.alList.setBackgroundColor(android.graphics.Color.BLACK); } catch (e) {}
    try { ui.alUp.setVisibility(8); } catch (e) {}
    try { ui.alPath.setText(标题 || ("根目录：" + 夹路显(根))); } catch (e) {}
    夹扫描序++;
    var 本序 = 夹扫描序;
    相册当前图组 = [];
    夹填表 = [];
    var 夹表 = [];
    try {
        // v3.28：快照已备好 → 直接用（子夹清单 + 每夹总图数都现成），零扫盘、数字一上来就在
        // v4.40：账本不按 10 分钟作废——有就用（旧账本先上），过期由后台校验无声替换
        var 快根 = (快照 && 快照.夹 && 快照.夹[根]) ? 快照.夹[根] : null;
        if (快根) {
            for (var i1 = 0; i1 < 快根.子.length; i1++) {
                var p1 = 快根.子[i1];
                var c1 = 快照.夹[p1] || { 总: 0, 未: 0, 自子: 0 };
                夹表.push({ p: p1, c: { 总: c1.总, 未: c1.未, 自子: c1.自子, 待数: false }, k: 夹前缀键(p1) });
            }
        } else {
        var dirs = [];
        try { dirs = files.listDir(根); } catch (eL) { dirs = []; }
        for (var i0 = 0; i0 < dirs.length; i0++) {
            var p0 = 拼路径(根, dirs[i0]), isD0 = false;
            try { isD0 = files.isDir(p0); } catch (e) {}
            if (!isD0) continue;
            if (末段名(p0) === 回收站名) continue;
            if (末段名(p0) === 缩略图夹名) continue;
            var 自子0 = 0, 列0 = [];
            try { 列0 = files.listDir(p0); } catch (eS0) {}
            for (var j0 = 0; j0 < 列0.length; j0++) {
                var q0 = 拼路径(p0, 列0[j0]), isQ = false;
                try { isQ = files.isDir(q0); } catch (eS1) {}
                if (isQ && 末段名(q0) !== 回收站名 && 末段名(q0) !== 缩略图夹名) 自子0++;
            }
            夹表.push({ p: p0, c: { 总: null, 未: null, 自子: 自子0, 待数: true }, k: 夹前缀键(p0) });
        }
        }
    } catch (eS) { 记日志("文件夹清点异常：" + eS); }
    if (查重开 && 查重路径集) {
        var 夹留 = [];
        for (var iF = 0; iF < 夹表.length; iF++) if (查重夹留(夹表[iF].p)) 夹留.push(夹表[iF]);
        夹表 = 夹留;
    }
    if (String(根).replace(/\/+$/, "") === String(设置.目录 || "").replace(/\/+$/, "")) 排夹项根(夹表);   // v4.38：相册根目录例外——未归类夹整块在前
    else 排夹项(夹表);
    夹当前组 = [];
    for (var ig = 0; ig < 夹表.length; ig++) 夹当前组.push(夹表[ig].p);   // v4.68：当前层顺序，第一张挂「此前」
    var 缓冲 = new android.widget.LinearLayout(context);
    缓冲.setOrientation(android.widget.LinearLayout.VERTICAL);
    if (夹表.length > 0) {
        if (相册夹样式 === "大图") 渲夹格行(夹表, 缓冲);
        else for (var i2 = 0; i2 < 夹表.length; i2++) 造夹卡(夹表[i2].p, 夹表[i2].c, 缓冲, 0);
    } else {
        var tv = new android.widget.TextView(context);
        tv.setText(相册回收视图 ? "回收站是空的\n（在相册里删图＝把图【剪切】到这里，随时能撤回）"
            : "这里还没有下载结果\n（下载图片会按网页标题建文件夹，出现在这里）");
        tv.setTextSize(14);
        tv.setTextColor(android.graphics.Color.parseColor("#9E9E9E"));
        tv.setPadding(30, 60, 30, 30);
        try { 缓冲.addView(tv); } catch (e) {}
    }
    try { ui.alList.removeAllViews(); } catch (eR0) {}
    try { ui.alList.addView(缓冲); } catch (eR1) {}
    try { if (数完回锚) 数完回锚(); } catch (eA0) {}
    try { if (夹选择模式 || 夹排序模式) 刷新夹卡外观(); } catch (eFR) {}
    启动相册载图();
    起夹填工();
}
function 起夹填工() {
    if (夹填工在跑) return;
    夹填工在跑 = true;
    threads.start(function () {
        // v3.28：先等全树快照（最多 6 秒）。等到了每个夹都是 0 次扫盘 → 数字一次全出，不再一个个蹦
        if (快照建中) {
            var 等快 = 0;
            while (快照建中 && 等快 < 6000) { try { sleep(50); } catch (eW) { break; } 等快 += 50; }
        }
        while (true) {
            if (线程该死()) { 夹填工在跑 = false; return; }   // v3.30
            var 项 = null;
            try { 项 = 夹填表.shift(); } catch (eF) {}
            if (!项) { 夹填工在跑 = false; return; }
            if (项.序 !== 夹扫描序) continue;
            var 计 = null;
            try { 计 = 夹图计数(项.p); } catch (eF2) {}
            if (!计) continue;
            (function (项2, 计2) {
                ui.run(function () {
                    try {
                        if (项2.序 !== 夹扫描序) return;
                        if (项2.tv2) {   // 列表卡：回填「N 张 · 加密态」
                            项2.tv2.setText(计2.总 > 0 ? (计2.总 + " 张 · " + (计2.未 > 0 ? "未加密" : "已加密")) : "空 · 没有图");
                            项2.tv2.setTextColor(android.graphics.Color.parseColor(计2.总 <= 0 ? "#FF90A4AE" : (计2.未 > 0 ? "#EF9A9A" : "#A5D6A7")));
                        }
                        if (计2.总 <= 0 && !项2.空已加) {
                            项2.空已加 = true;
                            var 空字2 = new android.widget.TextView(context);
                            空字2.setText("空");
                            空字2.setTextSize(15);
                            空字2.setTextColor(android.graphics.Color.parseColor("#FF90A4AE"));
                            空字2.setGravity(android.view.Gravity.CENTER);
                            try { 空字2.setLayoutParams(new android.widget.FrameLayout.LayoutParams(-1, -1)); } catch (eK0) {}
                            try { 项2.封.addView(空字2); } catch (eK1) {}
                            try { 空字2.bringToFront(); } catch (eK2) {}
                        }
                        if (计2.总 > 0 && !项2.封已填) {
                            项2.封已填 = true;
                            var 子 = [];
                            try { 子 = 夹封面格(项2.p, 4); } catch (eC0) {}
                            var 边长 = 0; try { 边长 = 项2.封.getWidth(); } catch (eC1) {}
                            if (边长 <= 0) 边长 = Math.round(46 * 项2.密);
                            var 半 = Math.round(边长 / 2);
                            var 位 = [
                                android.view.Gravity.TOP | android.view.Gravity.LEFT,
                                android.view.Gravity.TOP | android.view.Gravity.RIGHT,
                                android.view.Gravity.BOTTOM | android.view.Gravity.LEFT,
                                android.view.Gravity.BOTTOM | android.view.Gravity.RIGHT
                            ];
                            var n2 = 子.length || 1;
                            for (var k2 = 0; k2 < n2; k2++) {
                                var iv = new android.widget.ImageView(context);
                                iv.setScaleType(缩略图缩放型()); iv.setBackgroundColor(缩略图底色());
                                try {
                                    iv.setLayoutParams(子.length
                                        ? new android.widget.FrameLayout.LayoutParams(半, 半, 位[k2])
                                        : new android.widget.FrameLayout.LayoutParams(边长, 边长, 位[0]));
                                } catch (eL2) {}
                                try { 项2.封.addView(iv, 0); } catch (eA2) {}   // v4.88：封面插最底，不盖住勾选圈
                                var 图路 = 子.length ? 子[k2] : 夹首图(项2.p);
                                if (图路) { 入相册队({ img: iv, path: 图路, 需: true, 代需: 相册代, 有图: false, 在队: false }); try { 夹封面表.push({ iv: iv, p: 图路 }); } catch (eFC0) {} }
                            }
                        }
                    } catch (eF3) {}
                });
            })(项, 计);
        }
    });
}
function 铺展开体内容(体, p, 缩进) {
    // v3.63：不再插「正在打开…」占位行。它只存在几十毫秒，肉眼只看到一次抖动，
    //   属于纯干扰；展开体先留空，填工算完直接把内容铺进去就行。
    展开填表.push({ p: p, 体: 体, 缩进: 缩进 || 0, 序: 夹扫描序, 回收: 相册回收视图 });
    起展开填工();
}
function 起展开填工() {
    if (展开填工在跑) return;
    展开填工在跑 = true;
    threads.start(function () {
        while (true) {
            if (线程该死()) { 展开填工在跑 = false; return; }   // v3.30
            var 项 = null;
            try { 项 = 展开填表.shift(); } catch (eE) {}
            if (!项) { 展开填工在跑 = false; return; }
            var 回 = !!项.回收;
            var 夹平铺 = (相册模式 === "平铺" && 设置.平铺样式 === "夹" && !回);   // v4.43：文件夹平铺展开只出本夹根目录的图，不扫子夹
            var 子夹表 = [];
            if (!夹平铺) try {
                var dirs = [];
                try { dirs = files.listDir(项.p); } catch (eE2) {}
                for (var i = 0; i < dirs.length; i++) {
                    var p0 = 拼路径(项.p, dirs[i]), isD0 = false;
                    try { isD0 = files.isDir(p0); } catch (e) {}
                    if (!isD0) continue;
                    if (末段名(p0) === 回收站名 || 末段名(p0) === 缩略图夹名) continue;
                    var 自子0 = 0, 列0 = [];
                    try { 列0 = files.listDir(p0); } catch (eE3) {}
                    for (var j0 = 0; j0 < 列0.length; j0++) {
                        var q0 = 拼路径(p0, 列0[j0]), isQ = false;
                        try { isQ = files.isDir(q0); } catch (eE4) {}
                        if (isQ && 末段名(q0) !== 回收站名 && 末段名(q0) !== 缩略图夹名) 自子0++;
                    }
                    子夹表.push({ p: p0, c: { 总: null, 未: null, 自子: 自子0, 待数: true }, k: 夹前缀键(p0) });
                }
            } catch (eE5) {}
            排夹项(子夹表);
            if (查重开 && 查重前缀集) {
                var 子留 = [];
                for (var iS = 0; iS < 子夹表.length; iS++) if (查重夹留(子夹表[iS].p)) 子留.push(子夹表[iS]);
                子夹表 = 子留;               // ★ 查重减法：展开体里的子夹同样只留有重复内容的
            }
            var 图 = [];
            try { 图 = 排序图片(收集相册图(项.p, 回)); } catch (eE6) {}
            (function (项2, 子夹表2, 图2) {
                ui.run(function () {
                    try {
                        if (项2.序 !== 夹扫描序) return;   // 整树已换装 → 这张展开体已不在屏上
                        if (!夹是否展开(项2.p)) return;
                        try { 项2.体.removeAllViews(); } catch (eE7) {}
                        if (!回 && 子夹表2.length && !(相册模式 === "平铺" && 设置.平铺样式 === "夹")) {   // v4.32：文件夹平铺展开只出本夹图片，不铺子夹卡
                            if (相册夹样式 === "大图") 渲夹格行(子夹表2, 项2.体);
                            else for (var i2 = 0; i2 < 子夹表2.length; i2++) 造夹卡(子夹表2[i2].p, 子夹表2[i2].c, 项2.体, 项2.缩进);
                        }
                        相册当前图组 = 相册当前图组.concat(图2);
                        if (图2.length) {
                            if (虚拟开) 虚拟铺(项2.体, 图2);
                            else 铺相册网格(项2.体, 图2);
                        }
                        try { 夹板体对账(项2.体, 图2.length); } catch (eBJ) {}   // v4.44：夹板展开体按真实张数校正高度
                        起夹填工();
                        try { 虚板顶失效(); } catch (eV1) {}   // v4.08：铺完内容后板整体下移，缓存作废
                        启动相册载图();
                        try { 相册滑块刷(); } catch (eE8) {}
                    } catch (eE9) {}
                });
            })(项, 子夹表, 图);
        }
    });
}
function 夹卡内容Y(v) {
    var y = 0;
    try {
        var c = v;
        while (c && c !== ui.alList) { y += c.getTop(); c = c.getParent(); }
    } catch (e) {}
    return y;
}
function 夹卡挑(p) {                        // v3.33：同路径出现多张卡时，挑屏幕上看得见的那张；
    var 首 = null;                          //   钉屏跟错屏外那张＝点 A 却按 B 的位置补偿（老板实测的"跳动"）
    try {
        var rc = new android.graphics.Rect();
        for (var i = 0; i < 夹卡表.length; i++) {
            var c = 夹卡表[i];
            if (c.p !== p) continue;
            if (!首) 首 = c;
            var v = c.框 || c.头;
            var 看得见 = false;
            try { 看得见 = v.getGlobalVisibleRect(rc); } catch (e0) {}
            if (看得见) return c;
        }
    } catch (e) {}
    return 首;
}
function 夹卡钉屏(p, 屏钉) {
    if (屏钉 < 0) return;
    // v3.51（老板 12-09 报「第二次展开就狂闪」的真凶）：
    //   每展开一个夹就起一个盯循环、各管一个锚（日志实证：两个循环 锚1045/锚1846 对着滚，
    //   1451→2095→1451 来回互抢 30 轮）——屏幕当然狂闪，顺便把缩略图反复拆挂。
    //   规矩改成：同一时刻只准一个钉屏循环干活，新的一来就接管、旧的自退。
    钉屏令牌++;
    var 我 = 钉屏令牌;
    var 稳次 = 0, 轮次 = 0, 纠偏 = 0, 够不着 = 0;
    var 盯 = function () {
        if (我 !== 钉屏令牌) return;          // 已被新的钉屏接管 → 立刻收工
        轮次++;
        var 还盯 = 轮次 < 30 && 纠偏 < 8;
        try {
            var 卡 = 夹卡挑(p);           // v3.41：每轮重新认卡，防整树换装后拿死对象量死数
            if (!卡) { 稳次 = 0; if (还盯) ui.alScroll.postDelayed(盯, 100); return; }
            var 新Y = 夹卡内容Y(卡.框 || 卡.头);
            var 屏 = 新Y - ui.alScroll.getScrollY();   // 当前屏幕位置
            if (Math.abs(屏 - 屏钉) < 3) {
                稳次++;
                if (稳次 >= 3) return;    // 连续 300ms 不动才算真稳
            } else {
                稳次 = 0;
                纠偏++;
                var 滚 = ui.alScroll.getScrollY();
                var 需 = 滚 + (屏 - 屏钉);             // 卡在屏上飘多少，滚屏补多少
                var 目 = Math.max(0, 需);
                ui.alScroll.scrollTo(0, 目);
                // v3.51：最后几个夹展开时，目标位置在屏幕下巴以外、滚到底也够不着 →
                //   scrollTo 被夹住原地不动，再纠也白纠，直接收工，别死循环
                var 实 = 0; try { 实 = ui.alScroll.getScrollY(); } catch (eS0) {}
                if (Math.abs(实 - 目) > 2) {
                    够不着++;
                    if (够不着 >= 2) {
                        try { 记日志("钉屏放弃：滚不动了（" + 末段名(p) + " 要" + 目 + " 实" + 实 + "）"); } catch (eL9) {}
                        return;
                    }
                }
                try { 虚拟刷(); } catch (e2) {}
                try { 相册滑块刷(); } catch (e3) {}
                if (需 < -1) {                        // 到顶也填不满 → 按老板规矩弹上去，就地重钉
                    // v4.18：真凶——以前拿"滚动前"算出的 屏 当新锚点。顶部夹一塌缩，这个值可能是负的，
                    //   等于把卡钉到屏幕外，还照着负锚点继续滚，于是"把自己甩出屏幕"。
                    //   改成用滚动真正停下后的位置（新Y - 实）重新量，并夹在可视范围内，保证永远在屏内。
                    屏钉 = 新Y - 实;
                    var 视口C = 0; try { 视口C = ui.alScroll.getHeight(); } catch (eVc) {}
                    if (视口C > 0) {
                        var 密C = 1; try { 密C = context.getResources().getDisplayMetrics().density || 1; } catch (eDc) {}
                        var 上限C = Math.max(0, 视口C - Math.round(70 * 密C));   // 至少露出卡头
                        if (屏钉 > 上限C) 屏钉 = 上限C;
                    }
                    if (屏钉 < 0) 屏钉 = 0;
                    try { 记日志("钉屏放行：" + 末段名(p) + " 上面填不满，弹上去后原地重钉（屏" + Math.round(屏钉) + "）"); } catch (eL1) {}
                } else {
                    try { 记日志("钉屏盯" + 轮次 + "：" + 末段名(p) + " 锚" + Math.round(屏钉) + " 现屏" + Math.round(屏) + " 滚" + 滚 + "→" + 目); } catch (eL0) {}
                }
            }
            if (还盯) ui.alScroll.postDelayed(盯, 100);
        } catch (e) { if (还盯) try { ui.alScroll.postDelayed(盯, 100); } catch (e7) {} }
    };
    try { ui.alScroll.post(盯); } catch (e0) {}
}
var 钉屏令牌 = 0;
function 夹卡登记(项) {
    for (var i = 夹卡表.length - 1; i >= 0; i--) if (夹卡表[i].p === 项.p) 夹卡表.splice(i, 1);
    夹卡表.push(项);
}
function 局部收卡(p) {
    // v3.16：先销毁这枝的幽灵虚拟板（板已脱离窗口还赖在虚板表里，会抢载图工）
    try {
        var 卡体 = null;
        for (var ci = 0; ci < 夹卡表.length; ci++) { if (夹卡表[ci].p === p) { 卡体 = 夹卡表[ci].体; break; } }
        for (var bi = 虚板表.length - 1; bi >= 0; bi--) {
            var B = 虚板表[bi];
            var 属 = false, cur = B.容器;
            while (cur) { if (cur === 卡体) { 属 = true; break; } try { cur = cur.getParent(); } catch (eG4) { break; } }
            if (卡体 && 属) {
                for (var k in B.待) {
                    var g = B.待[k];
                    try { g.需 = false; 出相册队销账(g); } catch (eG1) {}
                }
                try { B.板.removeAllViews(); } catch (eG2) {}
                B.激活 = false; B.板 = null;
                虚板表.splice(bi, 1);
            }
        }
        var 释n = 释放枝位图(p);       // 眼睛看不见了 → 缩略图仓位立刻释放
        if (释n > 0) 记日志("收卡释放：清掉 " + 释n + " 个缩略图仓位（" + 末段名(p) + "）");
    } catch (eG0) { try { 记日志("收卡清理异常：" + eG0); } catch (eG3) {} }
    for (var i = 0; i < 夹卡表.length; i++) {
        var c = 夹卡表[i];
        if (c.p !== p) continue;
        try { c.体.removeAllViews(); } catch (e1) {}
        try { c.体.setVisibility(8); } catch (e2) {}
        if (c.大图) {   // 大图格：撤琥珀描边（背景换回透明，四角圆角一并归零）
            try {
                var 空底 = new android.graphics.drawable.GradientDrawable();
                空底.setShape(android.graphics.drawable.GradientDrawable.RECTANGLE);
                空底.setCornerRadius(0);
                空底.setColor(android.graphics.Color.parseColor("#00000000"));
                c.框.setBackground(空底);
            } catch (e3) { try { c.框.setBackgroundColor(android.graphics.Color.parseColor("#00000000")); } catch (e3b) { } }
            try { c.框.setPadding(0, 0, 0, 0); } catch (e4) {}
        } else {        // 列表卡：箭头 ▶、底色还原
            var 级 = Math.round((c.缩进 || 0) / 10);
            try { c.ar.setText((级 > 0 ? new Array(级 + 1).join("－") : "") + "▶"); } catch (e5) {}
            try { c.头.setBackgroundColor(android.graphics.Color.parseColor("#FF1C1C1C")); } catch (e6) {}
        }
        break;
    }
}
function 局部展卡(p) {
    for (var i = 0; i < 夹卡表.length; i++) {
        var c = 夹卡表[i];
        if (c.p !== p) continue;
        if (c.大图 && !c.体) {
            try {
                var 行p = c.框.getParent();
                var 容p = 行p.getParent();
                var 格宽 = 0;
                try { 格宽 = c.框.getLayoutParams().width; } catch (eG0) {}
                while (格宽 > 0 && 行p.getChildCount() < 3) {
                    var 空 = new android.widget.FrameLayout(context);
                    空.setLayoutParams(new android.widget.LinearLayout.LayoutParams(格宽, 格宽));
                    try { 行p.addView(空); } catch (eG1) {}
                }
                var 体n = new android.widget.LinearLayout(context);
                体n.setOrientation(android.widget.LinearLayout.VERTICAL);
                体n.setLayoutParams(new android.widget.LinearLayout.LayoutParams(-1, -2));
                try { 体n.setBackgroundColor(android.graphics.Color.BLACK); } catch (eG2) {}
                容p.addView(体n, 容p.indexOfChild(行p) + 1);
                c.体 = 体n;
            } catch (eG3) {}
        }
        try { c.体.setVisibility(0); } catch (e1) {}
        铺展开体内容(c.体, p, (c.缩进 || 0) + 10);
        if (c.大图) {
            try {
                var 描 = Math.round(3 * (c.密 || 1));
                c.框.setPadding(描, 描, 描, 描);
                // v3.61：这里原来是 setBackgroundColor 纯色 → 四角是直角，且把造夹格里的圆角底覆盖掉。
                //   改圆角矩形（半径＝封面 8dp + 描边宽），与造夹格保持同一口径。
                var 展底 = new android.graphics.drawable.GradientDrawable();
                展底.setShape(android.graphics.drawable.GradientDrawable.RECTANGLE);
                展底.setCornerRadius(Math.round(8 * (c.密 || 1)) + 描);
                展底.setColor(android.graphics.Color.parseColor("#FFD54F"));
                c.框.setBackground(展底);
            } catch (e2) { try { c.框.setBackgroundColor(android.graphics.Color.parseColor("#FFD54F")); } catch (e2b) { } }
        } else {        // 列表卡：箭头 ▼、底色点亮
            var 级 = Math.round((c.缩进 || 0) / 10);
            try { c.ar.setText((级 > 0 ? new Array(级 + 1).join("－") : "") + "▼"); } catch (e3) {}
            try { c.头.setBackgroundColor(android.graphics.Color.parseColor("#FF26341F")); } catch (e4) {}
        }
        break;
    }
}
function 造夹卡(p, 计夹, 容器, 缩进dp) {
    var 数 = 计夹.总;
    var 待数 = 计夹 && 计夹.待数;
    var 展开 = 夹是否展开(p);
    var 密 = 1; try { 密 = context.getResources().getDisplayMetrics().density || 1; } catch (eM) {}
        var wrap = new android.widget.LinearLayout(context);
        wrap.setOrientation(android.widget.LinearLayout.VERTICAL);
        var wlp = new android.widget.LinearLayout.LayoutParams(-1, -2);
        wlp.bottomMargin = Math.round(2 * 密);   // v3.19：卡间黑线 6→2（-66%），省出的高度给封面图
        wrap.setLayoutParams(wlp);
        // 夹头（可点＝展开 / 收起这一个）
        var 头 = new android.widget.LinearLayout(context);
        头.setOrientation(android.widget.LinearLayout.HORIZONTAL);
        头.setGravity(android.view.Gravity.CENTER_VERTICAL);
        var 头高px = Math.round(58 * 密);   // v3.19：1(上留白) + 56(封面) + 1(下留白)
        头.setLayoutParams(new android.widget.LinearLayout.LayoutParams(-1, 头高px));
        头.setPadding(Math.round(14 * 密), Math.round(1 * 密), Math.round(14 * 密), Math.round(1 * 密));
        头.setBackgroundColor(android.graphics.Color.parseColor(展开 ? "#FF26341F" : "#FF1C1C1C"));
        头.setClickable(true);
        var ar = new android.widget.TextView(context);
        var 级 = Math.round((缩进dp || 0) / 10);
        ar.setText((级 > 0 ? new Array(级 + 1).join("－") : "") + (展开 ? "▼" : "▶"));
        ar.setTextSize(11); ar.setTextColor(android.graphics.Color.parseColor("#FFD54F"));
        ar.setGravity(android.view.Gravity.CENTER);
        ar.setLayoutParams(new android.widget.LinearLayout.LayoutParams(-2, -2));
        头.addView(ar);
        var 边 = Math.round(56 * 密);     // v3.20：宽跟高走，封面保持正方形 56×56
        var 封高 = 边;                    // v3.19：封面加高（黑线+留白省出的空间全给图）
        var 封 = new android.widget.FrameLayout(context);
        var flp = new android.widget.LinearLayout.LayoutParams(边, 封高);
        flp.leftMargin = Math.round(6 * 密);
        封.setLayoutParams(flp);
        try { 封.setBackgroundColor(android.graphics.Color.parseColor("#FF37474F")); } catch (e) {}
        try {
            封.setOutlineProvider(new JavaAdapter(android.view.ViewOutlineProvider, {
                getOutline: function (v, o) {
                    try { o.setRoundRect(0, 0, v.getWidth(), v.getHeight(), Math.round(8 * 密)); } catch (e) {}
                }
            }));
            封.setClipToOutline(true);
        } catch (e) {}
        头.addView(封);
        var 徽 = new android.widget.TextView(context);
        徽.setTextSize(13); 徽.setTextColor(android.graphics.Color.WHITE);
        徽.setGravity(android.view.Gravity.CENTER);
        徽.setVisibility(夹选择模式 ? 0 : 8);
        徽.setBackground(圈背景(false));
        try { 徽.setLayoutParams(new android.widget.FrameLayout.LayoutParams(Math.round(22 * 密), Math.round(22 * 密), android.view.Gravity.TOP | android.view.Gravity.LEFT)); } catch (eB0) {}
        try { 封.addView(徽); } catch (eB1) {}
        try { 徽.bringToFront(); } catch (eB2) {}
        夹格表.push({ 徽: 徽, p: p, 封: 封 });
        try { if (夹排序模式) { 设夹徽(徽, false, true, p); 刷夹此前徽({ 徽: 徽, p: p, 封: 封 }, p === 夹当前组[0]); } } catch (eSR) {}
        (function (盒, 路径, 边长, 边高) {
            if (待数) return;
            var 子 = [];
            try { 子 = 夹封面格(路径, 4); } catch (e) {}
            var 半W = Math.round(边长 / 2);
            var 半H = Math.round(边高 / 2);
            var 位 = [
                android.view.Gravity.TOP | android.view.Gravity.LEFT,
                android.view.Gravity.TOP | android.view.Gravity.RIGHT,
                android.view.Gravity.BOTTOM | android.view.Gravity.LEFT,
                android.view.Gravity.BOTTOM | android.view.Gravity.RIGHT
            ];
            var n = 子.length || 1;
            for (var k = 0; k < n; k++) {
                var iv = new android.widget.ImageView(context);
                iv.setScaleType(缩略图缩放型()); iv.setBackgroundColor(缩略图底色());
                try {
                    iv.setLayoutParams(子.length
                        ? new android.widget.FrameLayout.LayoutParams(半W, 半H, 位[k])
                        : new android.widget.FrameLayout.LayoutParams(边长, 边高, 位[0]));
                } catch (eL) {}
                try { 盒.addView(iv, 0); } catch (eA) {}   // v4.88：封面插最底，不盖住勾选圈
                var 图路 = 子.length ? 子[k] : 夹首图(路径);
                if (图路) { 入相册队({ img: iv, path: 图路, 需: true, 代需: 相册代, 有图: false, 在队: false }); try { 夹封面表.push({ iv: iv, p: 图路 }); } catch (eFC0) {} }
            }
        })(封, p, 边, 封高);
        if (数 <= 0 && !待数) {
            var 空字 = new android.widget.TextView(context);
            空字.setText("空");
            空字.setTextSize(15);
            空字.setTextColor(android.graphics.Color.parseColor("#FF90A4AE"));
            空字.setGravity(android.view.Gravity.CENTER);
            try { 空字.setLayoutParams(new android.widget.FrameLayout.LayoutParams(-1, -1)); } catch (eK0) {}
            try { 封.addView(空字); } catch (eK1) {}
            try { 空字.bringToFront(); } catch (eK2) {}
        }
        try { 徽.bringToFront(); } catch (eB7) {}
        var tv = new android.widget.TextView(context);
        tv.setText(夹显名(末段名(p)));
        tv.setTextSize(13);
        tv.setTextColor(android.graphics.Color.parseColor("#FFFFFF"));
        tv.setMaxLines(2);
        try { tv.setEllipsize(android.text.TextUtils.TruncateAt.END); } catch (e) {}
        tv.setGravity(android.view.Gravity.CENTER_VERTICAL);
        var tlp = new android.widget.LinearLayout.LayoutParams(0, -2, 1);
        tlp.leftMargin = Math.round(8 * 密);
        tv.setLayoutParams(tlp);
        头.addView(tv);
        var 面 = new android.widget.LinearLayout(context);
        面.setOrientation(android.widget.LinearLayout.VERTICAL);
        面.setGravity(android.view.Gravity.CENTER_VERTICAL);
        var mlp = new android.widget.LinearLayout.LayoutParams(-2, -2);
        mlp.leftMargin = Math.round(6 * 密);
        面.setLayoutParams(mlp);
        var 行1 = new android.widget.LinearLayout(context);
        行1.setOrientation(android.widget.LinearLayout.HORIZONTAL);
        行1.setGravity(android.view.Gravity.CENTER_VERTICAL);
        行1.setLayoutParams(new android.widget.LinearLayout.LayoutParams(-2, -2));
        var tv2 = new android.widget.TextView(context);
        tv2.setText(待数 ? "…"
            : (数 > 0 ? (数 + " 张 · " + (计夹.未 > 0 ? "未加密" : "已加密")) : "空 · 没有图"));
        tv2.setTextSize(10);
        tv2.setTextColor(android.graphics.Color.parseColor(待数 ? "#B0BEC5"
            : (数 <= 0 ? "#FF90A4AE" : (计夹.未 > 0 ? "#EF9A9A" : "#A5D6A7"))));
        行1.addView(tv2);
        if (待数) 夹填表.push({ p: p, tv2: tv2, 封: 封, 密: 密, 序: 夹扫描序 });
        var 更多 = new android.widget.TextView(context);
        更多.setText("⋮");
        更多.setTextSize(18);
        更多.setTextColor(android.graphics.Color.parseColor("#B0BEC5"));
        更多.setPadding(Math.round(6 * 密), 0, Math.round(2 * 密), 0);
        更多.setClickable(true);
        行1.addView(更多);
        面.addView(行1);
        var tv3 = new android.widget.TextView(context);
        tv3.setText(夹子时间短(p));
        tv3.setTextSize(10);
        tv3.setTextColor(android.graphics.Color.parseColor("#B0BEC5"));
        tv3.setGravity(android.view.Gravity.RIGHT);
        var t3lp = new android.widget.LinearLayout.LayoutParams(-2, -2);
        t3lp.topMargin = Math.round(2 * 密);
        tv3.setLayoutParams(t3lp);
        面.addView(tv3);
        头.addView(面);
        wrap.addView(头);
        (function (路径, 锚) {
            锚.setOnClickListener(function () {
                try { 夹更多菜单(路径, 锚); } catch (e) { try { toast("菜单异常：" + e); } catch (x) {} }
            });
        })(p, 更多);
        // 内容容器（展开时把这一夹的图铺进来）
        var 体 = new android.widget.LinearLayout(context);
        体.setOrientation(android.widget.LinearLayout.VERTICAL);
        体.setLayoutParams(new android.widget.LinearLayout.LayoutParams(-1, -2));
        体.setVisibility(展开 ? 0 : 8);
        try { 体.setBackgroundColor(android.graphics.Color.BLACK); } catch (e) {}
        wrap.addView(体);
        夹卡登记({ p: p, ar: ar, 头: 头, 体: 体, 缩进: 缩进dp || 0, 大图: false, 密: 密 });
        (function (路径) {
            头.setOnClickListener(function () {
                if (夹排序模式) { 夹执行插入(路径); return; }
                if (夹选择模式) { 夹切换选中(路径); return; }
                展开相册夹(路径);
            });
            头.setOnLongClickListener(function () {
                if (夹排序模式) { 夹切换选中(路径); return true; }
                if (!夹选择模式) 夹进入选择(路径); else 夹切换选中(路径);
                return true;
            });
        })(p);
        try { 容器.addView(wrap); } catch (e) {}
        if (展开) 铺展开体内容(体, p, (缩进dp || 0) + 10);
}
//   长按＝夹更多菜单（⋮ 的功能不丢）。
function 渲夹格行(表, 容器, 列数, 单封) {
    var 列 = parseInt(列数, 10); if (!(列 > 0)) 列 = 3;
    var dm = context.getResources().getDisplayMetrics();
    var 密 = dm.density || 1;
    var 左pad = Math.round(8 * 密);
    var 边 = Math.max(1, Math.round(密));
    var 间 = 边;   // v4.82：夹格与图片格同几何，列线才对得齐
    var W = 0; try { W = 容器.getWidth(); } catch (e) {}
    if (W <= 0) { try { W = dm.widthPixels; } catch (e2) {} }
    var 格 = Math.floor((W - 2 * 左pad - (列 + 1) * 边) / 列);
    if (格 < 1) 格 = 1;
    var cur = null;
    for (var i = 0; i < 表.length; i++) {
        if (i % 列 === 0) {
            cur = new android.widget.LinearLayout(context);
            cur.setOrientation(android.widget.LinearLayout.HORIZONTAL);
            var rlp = new android.widget.LinearLayout.LayoutParams(-1, -2);
            rlp.leftMargin = 左pad; rlp.rightMargin = 左pad;   // v4.82：行不再吃底边，格自带下1dp
            cur.setLayoutParams(rlp);
            try { 容器.addView(cur); } catch (e) {}
        }
        var 框格 = 造夹格(表[i].p, 表[i].c, cur, 格, 间, 单封);
        var 已体 = null;
        if (夹是否展开(表[i].p)) {
            var 余 = 列 - (i % 列) - 1;
            for (var r = 0; r < 余; r++) {
                var 空 = new android.widget.FrameLayout(context);
                var 空lp = new android.widget.LinearLayout.LayoutParams(格, 格);
                空lp.leftMargin = 边;
                空.setLayoutParams(空lp);
                try { cur.addView(空); } catch (e3) {}
            }
            var 体 = new android.widget.LinearLayout(context);
            体.setOrientation(android.widget.LinearLayout.VERTICAL);
            体.setLayoutParams(new android.widget.LinearLayout.LayoutParams(-1, -2));
            try { 体.setBackgroundColor(android.graphics.Color.BLACK); } catch (e4) {}
            try { 容器.addView(体); } catch (e5) {}
            铺展开体内容(体, 表[i].p, 10);
            已体 = 体;
            cur = null;   // 行已断，后面的夹从新行起
        }
        夹卡登记({ p: 表[i].p, 框: 框格, 体: 已体, 缩进: 0, 大图: true, 密: 密 });
    }
}
// v4.44：文件夹平铺虚拟板——跟图片平铺同一思路：整板先占高，只挂可见±2屏的行，滚出拆行释放封面，进屏再补。
var 夹板 = null;
var 夹板粘 = null;   // {p, 屏Y, 刻} 展开/收起后让被点的行留在原来的屏幕位置
function 夹板清理() {
    var B = 夹板;
    夹板 = null;
    if (!B) return;
    try { 摘图树(B.板); } catch (eT) {}
    try { B.板.removeAllViews(); } catch (e2) {}
    try { B.容器.removeView(B.板); } catch (e3) {}
    B.挂 = {}; B.激活 = false; B.板 = null;
}
function 夹板顶失效() { try { if (夹板) 夹板.顶 = null; } catch (e) {} }
function 夹封面首(p) {
    try {
        if (快照 && 快照.夹 && 快照.夹[p]) {
            var c = 快照.夹[p];
            if (c.封 && c.封.length) return c.封[0];
            if (c.首) return c.首;
        }
    } catch (e0) {}
    return 夹首图(p);
}
function 夹行顶(B, r) {
    var y = r * B.行高;
    for (var i = 0; i < B.体序.length; i++) {
        var e = B.体序[i];
        if (e.r < r) y += e.h;
    }
    return y;
}
function 夹行查(B, y) {   // 内容 Y → 行号（行顶单调递增，二分）
    var lo = 0, hi = B.行数 - 1, ans = 0;
    while (lo <= hi) {
        var m = (lo + hi) >> 1;
        if (夹行顶(B, m) <= y) { ans = m; lo = m + 1; } else hi = m - 1;
    }
    return ans;
}
function 夹虚拟铺(容器, 表) {
    夹板清理();
    var dm = context.getResources().getDisplayMetrics();
    var B = {
        板: null, 容器: 容器, 表: 表 || [], 代: 相册代,
        密: dm.density || 1, 边: 1, 左pad: 0, 间: 0, 列: 4,
        格px: 0, 行高: 0, 行数: 0, 挂: {}, 激活: false, 顶: null, 体序: [], 试: 0
    };
    B.边 = Math.max(1, Math.round(B.密));
    B.间 = Math.max(1, Math.round(B.密));   // v4.82：与图片板同间距
    B.左pad = Math.round(8 * B.密);
    B.板 = new android.widget.FrameLayout(context);
    B.板.setLayoutParams(new android.widget.LinearLayout.LayoutParams(-1, 1));
    try { B.板.setBackgroundColor(android.graphics.Color.BLACK); } catch (e) {}
    try { 容器.addView(B.板); } catch (e2) {}
    夹板 = B;
    try { 容器.post(function () { 夹虚拟定尺寸(B); }); } catch (e3) { 夹虚拟定尺寸(B); }
}
function 夹虚拟定尺寸(B) {
    if (夹板 !== B || B.代 !== 相册代 || !B.板) return;
    var dm = context.getResources().getDisplayMetrics();
    var W = 0; try { W = B.板.getWidth(); } catch (e) {}
    if (W <= 0) { try { W = B.容器.getWidth(); } catch (e2) {} }
    if (W <= 0 && B.试 < 3) {
        B.试++;
        try { B.容器.postDelayed(function () { 夹虚拟定尺寸(B); }, 120); } catch (e3) { 夹虚拟定尺寸(B); }
        return;
    }
    if (W <= 0) { try { W = dm.widthPixels; } catch (e4) {} }
    B.格px = Math.max(1, Math.floor((W - 2 * B.左pad - (B.列 + 1) * B.边) / B.列));   // v4.82：与图片板同算法
    B.行高 = B.格px + B.边;
    B.行数 = Math.ceil(B.表.length / B.列);
    // 展开体：按账本张数预先算高，作为固定块插在该行下方
    B.体序 = [];
    var 图格 = Math.max(1, Math.floor((W - 2 * B.左pad - (B.列 + 1) * B.边) / B.列));
    var 图行高 = 图格 + B.边;
    var 体高总 = 0;
    for (var i = 0; i < B.表.length; i++) {
        var p = B.表[i].p;
        if (!夹是否展开(p)) continue;
        var n = -1;
        try { var c = (快照 && 快照.夹) ? 快照.夹[p] : null; if (c) n = (typeof c.自 === "number") ? c.自 : ((c.图 && c.图.length) || 0); } catch (eN) {}
        if (n < 0) { try { n = 收集相册图(p, false).length; } catch (eN2) { n = 0; } }
        var h = Math.ceil(n / B.列) * 图行高 + B.边;
        var 体 = new android.widget.FrameLayout(context);
        var 体lp = new android.widget.FrameLayout.LayoutParams(-1, h);
        体lp.topMargin = 夹行顶(B, Math.floor(i / B.列)) + B.行高;   // v4.48：学折叠大图——真实的布局边距摆位，getTop 就是真位置，不玩 translationY
        体.setLayoutParams(体lp);
        try { 体.setBackgroundColor(android.graphics.Color.BLACK); } catch (eB2) {}
        try { B.板.addView(体); } catch (eB3) {}
        B.体序.push({ p: p, r: Math.floor(i / B.列), h: h, 体: 体 });
        体高总 += h;
    }
    try {
        B.板.getLayoutParams().height = B.行数 * B.行高 + 体高总 + B.边;
        B.板.requestLayout();
    } catch (eH) {}
    // v4.48：展开体已用 topMargin 真实摆位，这里不再需要补 translationY
    B.激活 = true;
    try { 夹虚拟刷板(B); } catch (eR) {}
    // 展开/收起后：让被点的行留回原来的屏幕位置
    try {
        if (夹板粘 && 夹板粘.p && (Date.now() - (夹板粘.刻 || 0) < 3000)) {
            var 目 = -1;
            for (var q = 0; q < B.表.length; q++) { if (B.表[q].p === 夹板粘.p) { 目 = q; break; } }
            if (目 >= 0) {
                var 目Y = 夹行顶(B, Math.floor(目 / B.列));
                try { ui.alScroll.scrollTo(0, Math.max(0, Math.round(夹板粘.屏Y + 目Y))); } catch (eSc) {}
                try { 夹虚拟刷板(B); } catch (eSc2) {}
            }
            夹板粘 = null;
        }
    } catch (eSt) {}
    // 展开体的图片内容（异步铺，只出本夹根目录的图）
    for (var t = 0; t < B.体序.length; t++) {
        (function (e2) {
            try { e2.体.post(function () { try { 铺展开体内容(e2.体, e2.p, 0); } catch (eP) {} }); } catch (eP2) {}
        })(B.体序[t]);
    }
    try { 记日志("夹板就绪：宽" + W + "·行高" + B.行高 + "·共" + B.行数 + " 行·展开体 " + B.体序.length + " 块"); } catch (eL) {}
}
function 夹虚拟刷板(B) {
    if (!B || 夹板 !== B || !B.激活 || !B.板) return;
    try {
        var att = B.板, 到位 = false;
        while (att) { if (att === ui.alList) { 到位 = true; break; } att = att.getParent(); }
        if (!到位) { 夹板清理(); return; }
    } catch (eX0) {}
    var sy = 0; try { sy = ui.alScroll.getScrollY(); } catch (e) {}
    var 视口 = 0; try { 视口 = ui.alScroll.getHeight(); } catch (e2) {}
    if (!视口) { try { 视口 = context.getResources().getDisplayMetrics().heightPixels; } catch (e3) { 视口 = 2000; } }
    var 板顶 = B.顶;
    if (板顶 === null || 板顶 === undefined) {
        板顶 = 0;
        try {
            var v = B.板, sv = ui.alScroll;
            while (v != null && v !== sv) { 板顶 += v.getTop(); v = v.getParent(); }
        } catch (e4) {}
        B.顶 = 板顶;
    }
    if (!B.行数) return;
    // v4.46：挂载窗口比可视窗口再外扩两行、保留窗口再外扩一行——
    //   快速滑动时下一行早已在位，不会先露一条黑缝再补上（忽闪的毛刺横线就是它）
    var r0 = 夹行查(B, sy - 板顶 - 视口) - 2;
    var r1 = 夹行查(B, sy - 板顶 + 视口 * 2) + 2;
    if (r0 < 0) r0 = 0;
    if (r1 > B.行数 - 1) r1 = B.行数 - 1;
    var 拆键 = [];
    for (var r in B.挂) {
        var ri = parseInt(r, 10);
        if (ri < r0 - 2 || ri > r1 + 2) 拆键.push(r);   // v4.46：保留窗口再宽一圈，来回轻扫不拆行、不闪
    }
    for (var dk = 0; dk < 拆键.length; dk++) 拆夹行(B, parseInt(拆键[dk], 10));
    for (var rr = r0; rr <= r1; rr++) {
        if (B.挂[rr]) continue;
        try { 挂夹行(B, rr); } catch (eM) { try { 记日志("夹板挂行失败 r" + rr + "：" + eM); } catch (eM2) {} }
    }
}
function 挂夹行(B, r) {
    var 行 = new android.widget.LinearLayout(context);
    行.setOrientation(android.widget.LinearLayout.HORIZONTAL);
    行.setLayoutParams(new android.widget.FrameLayout.LayoutParams(-1, B.行高));
    行.setPadding(B.左pad, 0, B.左pad, 0);
    var 表 = B.表;
    for (var c = 0; c < B.列; c++) {
        var idx = r * B.列 + c;
        if (idx >= 表.length) {
            var 空 = new android.widget.FrameLayout(context);
            var 空lp = new android.widget.LinearLayout.LayoutParams(B.格px, B.格px);
            空lp.leftMargin = B.间;
            空.setLayoutParams(空lp);
            try { 行.addView(空); } catch (e0) {}
            continue;
        }
        try { 造夹格(表[idx].p, 表[idx].c, 行, B.格px, B.间, true); } catch (e1) {}
    }
    try { B.板.addView(行); } catch (e2) { return; }
    try { 行.setTranslationY(夹行顶(B, r)); } catch (e3) {}
    B.挂[r] = { v: 行 };
}
function 拆夹行(B, r) {
    var 挂 = B.挂[r];
    if (!挂) return;
    delete B.挂[r];
    // 先摘图（退引用计数），再释放这几张封面的位图仓位
    try { 摘图树(挂.v); } catch (e1) {}
    try { B.板.removeView(挂.v); } catch (e2) {}
    var i0 = r * B.列, i1 = Math.min(B.表.length, i0 + B.列);
    for (var q = i0; q < i1; q++) {
        try { var cp = 夹封面首(B.表[q].p); if (cp) 释放相册位图(cp); } catch (e3) {}
    }
    // 清掉这行在封面登记/夹格登记里的残留，防快速滚动时表无限变长
    try {
        var 丢集 = {};
        for (var q2 = i0; q2 < i1; q2++) 丢集[B.表[q2].p] = true;
        var 留封 = [];
        for (var f = 0; f < 夹封面表.length; f++) { if (!丢集[夹封面表[f].p]) 留封.push(夹封面表[f]); }
        夹封面表 = 留封;
        var 留格 = [];
        for (var g = 0; g < 夹格表.length; g++) { if (!丢集[夹格表[g].p]) 留格.push(夹格表[g]); }
        夹格表 = 留格;
    } catch (eP) {}
}
function 夹板切展开(p) {
    if (夹排序模式) { 夹执行插入(p); return; }
    if (相册排序模式) { 相册退出选择(); return; }
    var B = 夹板;
    var 屏Y = 0;
    if (B && B.激活) {
        var idx = -1;
        for (var i = 0; i < B.表.length; i++) { if (B.表[i].p === p) { idx = i; break; } }
        if (idx >= 0) {
            try { 屏Y = 夹行顶(B, Math.floor(idx / B.列)) - ui.alScroll.getScrollY(); } catch (e) {}
        }
    }
    if (相册展开集[p]) {
        收起枝(p);
    } else {
        if (设置.并列只展 !== false) 清展开();
        相册展开集[p] = true;   // v4.44：平铺夹不嵌套，只展开自己，不标祖先（否则祖辈的夹也会冒出展开体）
        相册展开夹 = p;
    }
    相册当前图组 = [];
    夹板粘 = { p: p, 屏Y: 屏Y, 刻: Date.now() };
    if (剪贴板) {   // v5.00：点夹照常展开/收起（这样能逐级钻到子夹），目标永远＝刚点的这个夹
        剪贴目标 = p;
        记日志("剪贴目标切换 → " + 剪贴目标 + "（点的是 " + p + "，展开=" + !!相册展开集[p] + "）");
        刷新剪贴板条();
        toast("粘贴目标＝「" + (夹显名(末段名(p)) || "根目录") + "」");
    }
    刷新相册();
    记日志("夹板：" + (相册展开集[p] ? "展开 " + 末段名(p) : "收起 " + 末段名(p)));
}
function 夹板体对账(体, 图数) {   // v4.44：展开体真铺出来后按真实张数校正体高（账本若短暂过期）
    var B = 夹板;
    if (!B || !B.激活) return;
    for (var i = 0; i < B.体序.length; i++) {
        var e = B.体序[i];
        if (e.体 !== 体) continue;
        var W = 0; try { W = B.板.getWidth(); } catch (x0) {}
        if (W <= 0) return;
        var 图格 = Math.max(1, Math.floor((W - 2 * B.左pad - (B.列 + 1) * B.边) / B.列));
        var 图行高 = 图格 + B.边;
        var h = Math.ceil((图数 || 0) / B.列) * 图行高 + B.边;
        if (Math.abs(h - e.h) < 2) return;
        e.h = h;
        var elp = e.体.getLayoutParams();
        elp.height = h;
        e.体.setLayoutParams(elp);
        var 体高总 = 0;
        for (var j = 0; j < B.体序.length; j++) 体高总 += B.体序[j].h;
        try {
            B.板.getLayoutParams().height = B.行数 * B.行高 + 体高总 + B.边;
            B.板.requestLayout();
        } catch (x2) {}
        for (var j2 = 0; j2 < B.体序.length; j2++) {   // v4.48：体高变了 → 所有体的 topMargin 按新偏移重摆
            try {
                var e4 = B.体序[j2];
                var lp4 = e4.体.getLayoutParams();
                lp4.topMargin = 夹行顶(B, e4.r) + B.行高;
                e4.体.setLayoutParams(lp4);
            } catch (x4) {}
        }
        try { 虚板顶失效(); } catch (x5) {}
        try { 夹虚拟刷板(B); } catch (x3) {}
        return;
    }
}
function 造夹格(p, 计夹, 行容器, 格, 间, 单封) {
    var 密 = 1; try { 密 = context.getResources().getDisplayMetrics().density || 1; } catch (eM) {}
    var 展开 = 夹是否展开(p);
    var 描 = 展开 ? Math.round(3 * 密) : 0;
    var 框 = new android.widget.FrameLayout(context);
    var flp = new android.widget.LinearLayout.LayoutParams(格, 格);
    flp.leftMargin = 间; flp.bottomMargin = 间;   // v4.82：与图片格同边距，列线对齐
    框.setLayoutParams(flp);
    框.setPadding(描, 描, 描, 描);
    // v3.59：展开的琥珀描边原来是「纯色底 + 内缩」画出来的，四角必然是直角尖角；
    //   改成圆角矩形底（半径＝封面圆角 8dp + 描边宽，与外框同心），四角就都是圆的
    try {
        // 注意：这个文件没有 importClass GradientDrawable，必须写全限定名，
        //   否则 ReferenceError 被下面 catch 吞掉 → 静默回退纯色底 → 看起来「完全没变化」（v3.59 的坑）
        var 圆底 = new android.graphics.drawable.GradientDrawable();
        圆底.setShape(android.graphics.drawable.GradientDrawable.RECTANGLE);
        圆底.setCornerRadius(Math.round(8 * 密) + 描);
        圆底.setColor(android.graphics.Color.parseColor(展开 ? "#FFD54F" : "#00000000"));
        框.setBackground(圆底);
    } catch (eBg) {
        框.setBackgroundColor(android.graphics.Color.parseColor(展开 ? "#FFD54F" : "#00000000"));
    }
    框.setClickable(true);
    try { 行容器.addView(框); } catch (e) {}
    var 边内 = 格 - 描 * 2;
    var 封 = new android.widget.FrameLayout(context);
    封.setLayoutParams(new android.widget.FrameLayout.LayoutParams(-1, -1));
    try { 封.setBackgroundColor(android.graphics.Color.parseColor("#FF37474F")); } catch (e) {}
    try {
        封.setOutlineProvider(new JavaAdapter(android.view.ViewOutlineProvider, {
            getOutline: function (v, o) {
                try { o.setRoundRect(0, 0, v.getWidth(), v.getHeight(), Math.round(8 * 密)); } catch (e) {}
            }
        }));
        封.setClipToOutline(true);
    } catch (e) {}
    try { 框.addView(封); } catch (e) {}
    var 徽2 = new android.widget.TextView(context);
    徽2.setTextSize(13); 徽2.setTextColor(android.graphics.Color.WHITE);
    徽2.setGravity(android.view.Gravity.CENTER);
    徽2.setVisibility(夹选择模式 ? 0 : 8);
    徽2.setBackground(圈背景(false));
    try { 徽2.setLayoutParams(new android.widget.FrameLayout.LayoutParams(Math.round(22 * 密), Math.round(22 * 密), android.view.Gravity.TOP | android.view.Gravity.LEFT)); } catch (eB3) {}
    try { 封.addView(徽2); } catch (eB4) {}
    try { 徽2.bringToFront(); } catch (eB5) {}
    夹格表.push({ 徽: 徽2, p: p, 封: 封 });
    try { if (夹排序模式) { 设夹徽(徽2, false, true, p); 刷夹此前徽({ 徽: 徽2, p: p, 封: 封 }, p === 夹当前组[0]); } } catch (eSR2) {}
    var 更多格 = new android.widget.TextView(context);
    更多格.setText("⋮");
    更多格.setTextSize(16);
    更多格.setTextColor(android.graphics.Color.parseColor("#CCB0BEC5"));
    更多格.setPadding(Math.round(8 * 密), 0, Math.round(8 * 密), 0);
    更多格.setClickable(true);
    try { 更多格.setLayoutParams(new android.widget.FrameLayout.LayoutParams(-2, -2, android.view.Gravity.TOP | android.view.Gravity.RIGHT)); } catch (eM0) {}
    try { 封.addView(更多格); } catch (eM1) {}
    (function (盒, 路径, 边长) {
        if (计夹 && 计夹.待数) { 夹填表.push({ p: 路径, 封: 盒, 密: 密, 序: 夹扫描序 }); return; }
        var 子 = [];
        if (单封) 子 = [];   // v4.42：文件夹平铺——不管有没有子夹，只显示本夹一张整图（根层没图的夹根本不会进来）
        else try { 子 = 夹封面格(路径, 4); } catch (e) {}
        var 半 = Math.round(边长 / 2);
        var 位 = [
            android.view.Gravity.TOP | android.view.Gravity.LEFT,
            android.view.Gravity.TOP | android.view.Gravity.RIGHT,
            android.view.Gravity.BOTTOM | android.view.Gravity.LEFT,
            android.view.Gravity.BOTTOM | android.view.Gravity.RIGHT
        ];
        var n = 子.length || 1;
        for (var k = 0; k < n; k++) {
            var iv = new android.widget.ImageView(context);
            iv.setScaleType(缩略图缩放型()); iv.setBackgroundColor(缩略图底色());   // v4.59：文件夹封面也吃"截取/全比例"开关（原来写死 CENTER_CROP）
            try {
                iv.setLayoutParams(子.length
                    ? new android.widget.FrameLayout.LayoutParams(半, 半, 位[k])
                    : new android.widget.FrameLayout.LayoutParams(边长, 边长, 位[0]));
            } catch (eL) {}
            try { 盒.addView(iv, 0); } catch (eA) {}   // v4.88：封面插最底，不盖住勾选圈
            var 图路 = 子.length ? 子[k] : 夹首图(路径);
            if (图路) { 入相册队({ img: iv, path: 图路, 需: true, 代需: 相册代, 有图: false, 在队: false }); try { 夹封面表.push({ iv: iv, p: 图路 }); } catch (eFC0) {} }
        }
    })(封, p, 边内);
    if (计夹.总 <= 0 && !(计夹 && 计夹.待数)) {
        var 空字格 = new android.widget.TextView(context);
        空字格.setText("空");
        空字格.setTextSize(16);
        空字格.setTextColor(android.graphics.Color.parseColor("#FF90A4AE"));
        空字格.setGravity(android.view.Gravity.CENTER);
        try { 空字格.setLayoutParams(new android.widget.FrameLayout.LayoutParams(-1, -1)); } catch (eK3) {}
        try { 封.addView(空字格); } catch (eK4) {}
    }
    try { 徽2.bringToFront(); } catch (eB6) {}
    try { 更多格.bringToFront(); } catch (eM2) {}
    // v3.66：底部名字条（老板令）——选中/展开的那张大图，最底部压一条极窄半透明黑底写文件夹名；
    //   短名居中，长名单行截断「能显示几个显示几个」；字用最小号（8sp），上下只留 1px。
    var 名条 = new android.widget.TextView(context);
    名条.setText(夹显名(末段名(p)));
    名条.setTextSize(8);
    名条.setTextColor(android.graphics.Color.parseColor("#FFFFFFFF"));
    名条.setSingleLine(true);
    名条.setGravity(android.view.Gravity.CENTER);
    try { 名条.setEllipsize(android.text.TextUtils.TruncateAt.END); } catch (eN1) {}
    try { 名条.setBackgroundColor(android.graphics.Color.parseColor("#99000000")); } catch (eN2) {}   // 半透明黑
    名条.setPadding(Math.round(2 * 密), 1, Math.round(2 * 密), 1);      // 上下各 1px
    try { 名条.setLayoutParams(new android.widget.FrameLayout.LayoutParams(-1, -2, android.view.Gravity.BOTTOM)); } catch (eN3) {}
    名条.setVisibility((展开 || 夹选中[p]) ? 0 : 8);
    try { 封.addView(名条); } catch (eN4) {}
    try { 名条.bringToFront(); } catch (eN5) {}
    try { 夹格表[夹格表.length - 1].名 = 名条; } catch (eN6) {}
    (function (路径, 锚) {
        锚.setOnClickListener(function () {
            try { 夹更多菜单(路径, 锚); } catch (e) { try { toast("菜单异常：" + e); } catch (x) {} }
        });
    })(p, 更多格);
    (function (路径) {
        框.setOnClickListener(function () {
            if (夹排序模式) { 夹执行插入(路径); return; }
            if (夹选择模式) { 夹切换选中(路径); return; }
            if (夹板 && 夹板.激活 && 相册模式 === "平铺" && 设置.平铺样式 === "夹") { 夹板切展开(路径); return; }   // v4.44：虚拟夹板自己管展开/收起
            展开相册夹(路径);
        });
        框.setOnLongClickListener(function () {
            if (夹排序模式) { 夹切换选中(路径); return true; }
            if (!夹选择模式) 夹进入选择(路径); else 夹切换选中(路径);
            return true;
        });
    })(p);
    return 框;
}
function 夹父路径(p) {
    var s = String(p).replace(/\/+$/, "");
    var k = s.lastIndexOf("/");
    if (k <= 0) return "";
    var 父 = s.substring(0, k);
    var 根 = String(设置.目录 || "").replace(/\/+$/, "");
    if (相册回收视图) { try { 根 = 回收站根(); } catch (e) {} }
    return (父 === 根) ? "" : 父;
}
// v4.19：顶栏占位按钮 ▦（alAll）及其空函数 夹全展开切换 已整体删除（老板令）。
function 展开相册夹(p) {
    if (夹排序模式) { 夹执行插入(p); return; }   // v4.68：排序位里点夹＝插到它后面
    if (相册排序模式) { 相册退出选择(); return; }
    var 卡 = 夹卡挑(p);                                    // v3.33：同路径多卡时挑屏幕上可见的那张，别钉到屏外的
    var 双卡 = 0;
    for (var i0 = 0; i0 < 夹卡表.length; i0++) { if (夹卡表[i0].p === p) 双卡++; }
    if (双卡 > 1) try { 记日志("夹卡重影：" + 末段名(p) + " 在夹卡表里出现 " + 双卡 + " 张"); } catch (eD0) {}
    var 钉Y = 卡 ? 夹卡内容Y(卡.框 || 卡.头) : -1;   // 变化前：被点卡在内容里的绝对 Y
    var 屏钉 = (卡 && 钉Y >= 0) ? 钉Y - ui.alScroll.getScrollY() : -1;   // v3.41：锚＝点击瞬间它在屏上的 Y（收展之后滚屏补回这个位）
    if (相册展开集[p]) {
        收起枝(p);
        局部收卡(p);
        if (设置.并列只展 !== false) 相册当前图组 = [];   // v4.04：单展才清；多展时保留，免得其它已展开夹的图点不开
    } else if (设置.并列只展 === false) {
        // v4.04：并列同展——不碰其它已展开的枝，直接把这一枝接上
        展开加枝(p);
        相册展开夹 = p;
        局部展卡(p);
    } else {
        var 旧集 = [];                                       // v3.33：清空前先把所有开着的枝记下来
        for (var kz4 in 相册展开集) 旧集.push(kz4);
        var 旧枝 = 相册展开夹;
        清展开();
        相册当前图组 = [];
        if (旧枝 && String(p).indexOf(旧枝 + "/") !== 0) 局部收卡(旧枝);
        for (var kz5 = 0; kz5 < 旧集.length; kz5++) {        // v3.33：链式展开留下的祖先残体一并收干净，
            var q5 = 旧集[kz5];                              //   否则列表里躺着看不见的展开体，高度算不准、新夹乱跳
            if (q5 === 旧枝) continue;                       //   （旧枝上面已收过）
            if (String(p).indexOf(q5 + "/") === 0) continue; //   p 在它体内 → 本来就要保留展开
            局部收卡(q5);
        }
        展开加枝(p);
        相册展开夹 = p;
        局部展卡(p);
    }
    if (剪贴板) {   // v5.00：点夹照常展开/收起（这样能逐级钻到子夹），目标永远＝刚点的这个夹
        剪贴目标 = p;
        记日志("剪贴目标切换 → " + 剪贴目标 + "（点的是 " + p + "，展开=" + !!相册展开集[p] + "）");
        刷新剪贴板条();
        toast("粘贴目标＝「" + (夹显名(末段名(p)) || "根目录") + "」");
    }
    夹卡钉屏(p, 屏钉);
    try { 虚板顶失效(); } catch (eV0) {}   // v4.08：展开/收起后所有板位置都变了，缓存作废
    相册退出选择();
    try { 刷新夹卡外观(); } catch (eRw) {}   // v3.66：展开/收起后同步底部名字条显隐
    启动相册载图();
    try { 相册滑块刷(); } catch (eS0) {}
    记日志("相册夹：" + (相册展开集[p] ? "展开 " + 末段名(p) : "收起 " + 末段名(p)) +
        "（当前打开 " + 展开枝数() + " 条枝）");
}
function 相册上级() { 关闭相册(); }
// ==================== 查重模式（v5.18）：不做新界面——原有文件夹/平铺/列表视图全部照旧，只在数据源头做减法，只显示内容ID重复的 ====================
var 查重开 = false;
var 查重路径集 = null;     // 根相对路径 → true（重复且盘上还在）；null=还没算好（算好前视图原样放行）
var 查重前缀集 = null;     // 重复文件的各级父夹前缀 → true（文件夹去留 O(1) 查表）
var 查重代号表 = null;     // 代号 → [相对路径...]（组内≥2且盘上还在）——删除时动态收缩的依据
var 查重遮蔽集 = {};       // 运行时遮蔽：被删的 + 组里活口不足2张连坐的（下次后台重算时归零重来）
var 查重算中 = false;
function 查重刷前缀() {
    查重前缀集 = {};
    for (var k in 查重路径集) {
        var 段 = k.split("/");
        for (var d = 0; d < 段.length - 1; d++) 查重前缀集[段.slice(0, d + 1).join("/")] = true;
    }
}
function 查重算组后台() {
    if (查重算中) return;
    查重算中 = true;
    threads.start(function () {
        var 集 = null, 表2 = null;
        try {
            var 账 = 核_现行账();
            if (账) {
                var 根 = String(设置.目录 || "").replace(/\/+$/, "");
                var 表 = {};
                for (var i = 0; i < 账["清单"].length; i++) {
                    var 行 = 账["清单"][i];
                    if (行["类型"] !== "文件" || !行["终身代号"]) continue;
                    if (!表[行["终身代号"]]) 表[行["终身代号"]] = [];
                    表[行["终身代号"]].push(行["文件名"]);
                }
                // 只数盘上还存在的：边看边删，删一张少一张，一组剩一张自动退出
                集 = {};
                表2 = {};
                for (var k in 表) {
                    if (表[k].length < 2) continue;
                    var 在件 = [];
                    for (var w = 0; w < 表[k].length; w++) {
                        if (new java.io.File(根 + "/" + 表[k][w]).exists()) 在件.push(表[k][w]);
                    }
                    if (在件.length > 1) {
                        表2[k] = 在件;
                        for (var w2 = 0; w2 < 在件.length; w2++) 集[在件[w2]] = true;
                    }
                }
            }
        } catch (e) { try { 记日志("查重算组失败：" + e); } catch (e2) {} }
        查重算中 = false;
        查重代号表 = 表2;
        查重遮蔽集 = {};      // 后台重算是权威账，运行时遮蔽清零重来
        if (!查重开) return;
        var 变了 = ((集 === null) !== (查重路径集 === null)) ||
                   (!!集 && !!查重路径集 && Object.keys(集).length !== Object.keys(查重路径集).length);
        查重路径集 = 集;
        查重刷前缀();
        if (变了) { try { ui.run(function () { 刷新相册(); }); } catch (e3) {} }
    });
}
function 查重遮蔽一个(相对) {
    // 删除当场登记：被删的遮掉；同代号组活口不足2张 → 剩下的整组连坐遮掉（3张删1张剩2张还在，再删1张全没）
    if (!查重开) return;
    try {
        var 相 = String(相对 || "").replace(/\\/g, "/");
        if (!相 || 相.charAt(0) === "/") return;
        var 代号 = null;
        if (查重代号表) {
            for (var k in 查重代号表) {
                var 件 = 查重代号表[k];
                for (var i = 0; i < 件.length; i++) if (件[i] === 相) { 代号 = k; break; }
                if (代号) break;
            }
        }
        查重遮蔽集[相] = true;
        if (查重路径集) delete 查重路径集[相];
        if (代号 && 查重代号表[代号]) {
            var 件2 = 查重代号表[代号], 剩 = [];
            for (var j = 0; j < 件2.length; j++) if (!查重遮蔽集[件2[j]]) 剩.push(件2[j]);
            if (剩.length < 2) {
                for (var m = 0; m < 剩.length; m++) {
                    查重遮蔽集[剩[m]] = true;
                    if (查重路径集) delete 查重路径集[剩[m]];
                }
            }
        }
        if (查重路径集) 查重刷前缀();       // 夹速查表跟着缩，空夹自动隐身
    } catch (e) { try { 记日志("查重遮蔽失败：" + e); } catch (e2) {} }
}
function 查重滤图(图) {
    // 收集相册图出口统一过闸：查重开=只留重复的且没被运行时遮蔽的；账本没算好=先原样放行
    if (!查重开 || !查重路径集) return 图;
    var 出 = [];
    for (var i = 0; i < 图.length; i++) {
        var 相 = 占位相对路径(图[i]);
        if (相 && 查重路径集[相] && !查重遮蔽集[相]) 出.push(图[i]);
    }
    return 出;
}
function 查重夹留(夹绝) {
    // 文件夹去留：查速查表 O(1)——子树里有重复文件才留
    if (!查重开) return true;
    if (!查重前缀集) return true;      // 没算好先原样放行
    var 相 = 占位相对路径(夹绝);
    if (!相) return true;
    return !!查重前缀集[相.replace(/\/+$/, "")];
}
function 查重切换() {
    if (!查重开) {
        查重开 = true;
        查重路径集 = null;
        try { ui.alSetPanel.setVisibility(8); } catch (eS) {}
        toast("查重开：正在翻账本，马上只显示有重复的（再点一次恢复）");
        刷新相册();
        查重算组后台();
    } else {
        查重开 = false;
        查重路径集 = null;
        查重前缀集 = null;
        刷新相册();
        toast("查重关：恢复正常");
    }
}

function 收集相册图(目录, 递归) {
    var 图 = [];
    // v4.40：账本命中 → 直接拼有图夹的图组，零扫盘（回收站里的组跳过，和扫盘口径一致）
    try {
        var dd = String(目录).replace(/\/+$/, "");
        if (快照 && !快照.回 && 快照.根 === String(设置.目录 || "").replace(/\/+$/, "") && 快照.序 && 快照.序.length) {
            var 整树 = (dd === 快照.根);
            var 只看本夹 = !整树 && !递归;   // v4.43：展开体只看本夹根目录自己的图，不管下级
            if (整树 || 只看本夹 || (递归 && 快照.索引 && typeof 快照.索引[dd] === "number")) {
                var 前缀 = dd + "/";
                for (var q = 0; q < 快照.序.length; q++) {
                    var grp = 快照.序[q], gp = String(grp.夹);
                    if (只看本夹) { if (gp !== dd) continue; }
                    else if (!整树 && gp !== dd && gp.indexOf(前缀) !== 0) continue;
                    if (整树 && (末段名(gp) === 回收站名 || gp.indexOf("/" + 回收站名 + "/") >= 0)) continue;
                    for (var w = 0; w < grp.图.length; w++) 图.push(grp.图[w]);
                }
                if (图.length) return 查重滤图(图);
            }
        }
    } catch (eG0) {}
    (function 收集(d) {
        var list = []; try { list = files.listDir(d); } catch (e) { return; }
        for (var i = 0; i < list.length; i++) {
            var p = 拼路径(d, list[i]), isD = false;
            try { isD = files.isDir(p); } catch (e) {}
            if (isD) { if (递归 && 末段名(p) !== 回收站名 && 末段名(p) !== 缩略图夹名) 收集(p); }
            else if (是图片文件(p)) 图.push(p);
        }
    })(目录);
    return 查重滤图(图);
}
function 占位相对路径(p) {
    var 根 = String(设置.目录 || "").replace(/\/+$/, "");
    var s = String(p);
    return (根 && s.indexOf(根 + "/") === 0) ? s.substring(根.length + 1) : "";
}
function 是占位格(p) {
    var r = 占位相对路径(p);
    return !!r && 同_占位.hasOwnProperty(r);
}
// v4.32：文件夹平铺——整棵树扁平化，只收「自己第一层有图」的夹，按第一张图的时间排序，
//   像图片一样参与平铺；4 个夹一行，复用大图夹格（倒角/封面/点开内联展开）。
function 收集夹平铺(根) {
    var 出 = [];
    // v4.40：有账本就用内存遍历，零扫盘（无账本首启动才走下面的磁盘兜底）
    try {
        if (快照 && 快照.夹 && 快照.夹[根]) {
            (function 走账(d, 深, 是根) {
                if (深 > 8) return;
                var c = 快照.夹[d];
                if (!c) return;
                if (!是根) { var nm0 = 末段名(d); if (nm0 === 回收站名 || nm0 === 缩略图夹名) return; }   // 与扫盘口径一致
                var 图数 = (typeof c.自 === "number") ? c.自 : ((c.图 && c.图.length) || 0);
                if (!是根 && 图数 > 0) 出.push({ p: d, c: { 总: 图数, 未: 0, 待数: false } });
                var 子 = (c.子 || []).slice();
                if (是根) 排夹路根(子);
                else 排夹路(子);
                for (var j = 0; j < 子.length; j++) 走账(子[j], 深 + 1, false);
            })(根, 0, true);
            if (查重开 && 查重路径集) {
                var 留A = [];
                for (var fA = 0; fA < 出.length; fA++) if (查重夹留(出[fA].p)) 留A.push(出[fA]);
                出 = 留A;
            }
            return 出;
        }
    } catch (eL0) { try { 记日志("账本平铺异常：" + eL0); } catch (x0) {} 出 = []; }
    try {
        (function 走(d, 深, 是根) {
            if (深 > 8) return;
            var 列 = []; try { 列 = files.listDir(d) || []; } catch (e) { return; }
            var 图数 = 0, 子 = [];
            for (var i = 0; i < 列.length; i++) {
                var p = 拼路径(d, 列[i]), isD = false;
                try { isD = files.isDir(p); } catch (e) {}
                if (isD) {
                    var nm = 末段名(p);
                    if (nm === 回收站名 || nm === 缩略图夹名) continue;
                    子.push(p);
                } else if (是图片文件(列[i])) {
                    图数++;
                }
            }
            // v4.36：顺序完全照列表模式全展开——深度优先；同层按（有子夹优先 + 夹前缀键倒序）；
            //   父夹在前，紧跟它的子夹块，再下一个同级；不再做任何全局重排。
            if (!是根 && 图数 > 0) 出.push({ p: d, c: { 总: 图数, 未: 0, 待数: false } });
            if (是根) 排夹路根(子);   // v4.38：相册根层例外——未归类夹整块在前
            else 排夹路(子);
            for (var j = 0; j < 子.length; j++) 走(子[j], 深 + 1, false);
        })(根, 0, true);
    } catch (e) { try { 记日志("收集夹平铺异常：" + e); } catch (x) {} }
    if (查重开 && 查重路径集) {
        var 留B = [];
        for (var fB = 0; fB < 出.length; fB++) if (查重夹留(出[fB].p)) 留B.push(出[fB]);
        出 = 留B;
    }
    return 出;
}
// v4.50：文件夹平铺分批加载——老卡片代码（渲夹格行/造夹格/展开体）一行不改，只是先铺前几行，滑近底部再续铺
var 夹批 = null;
function 夹批清理() { 夹批 = null; }
function 夹批续铺() {
    var J = 夹批;
    if (!J) return;
    var 总行 = Math.ceil(J.表.length / 4);
    if (J.已建 >= 总行) return;
    var 止 = Math.min(总行, J.已建 + (J.步行 || 12));
    var 段 = J.表.slice(J.已建 * 4, 止 * 4);
    try { 渲夹格行(段, J.缓冲, 4, true); } catch (e) { try { 记日志("夹批续铺异常：" + e); } catch (x) {} }
    J.已建 = 止;
}
function 夹批检查() {
    var J = 夹批;
    if (!J) return;
    try {
        var sy = ui.alScroll.getScrollY(), 视口 = ui.alScroll.getHeight() || 2000, 内容 = ui.alList.getHeight();
        if (内容 - (sy + 视口) < 视口 * 1.5) 夹批续铺();
    } catch (e) {}
}
function 渲染相册夹平铺(目录, 展示名) {
    try { ui.alList.setBackgroundColor(android.graphics.Color.BLACK); } catch (e) {}
    try { ui.alList.removeAllViews(); } catch (e) {}
    夹格表 = []; 夹卡表 = []; 展开填表 = []; 夹封面表 = []; 夹填表 = [];
    夹扫描序++;
    相册当前图组 = [];
    var 表 = 收集夹平铺(目录);
    夹当前组 = [];
    for (var ig2 = 0; ig2 < 表.length; ig2++) 夹当前组.push(表[ig2].p);   // v4.68：平铺全序，第一张挂「此前」
    try { ui.alPath.setText("文件夹平铺   共 " + 表.length + " 个夹（4 个一行）"); } catch (e) {}
    try { ui.alUp.setVisibility(8); } catch (e) {}
    if (!表.length) {
        var tv = new android.widget.TextView(context);
        tv.setText("这里没有带图的文件夹\n（只看文件夹第一层有没有图）");
        tv.setTextSize(14);
        tv.setTextColor(android.graphics.Color.parseColor("#9E9E9E"));
        tv.setPadding(30, 60, 30, 30);
        try { ui.alList.addView(tv); } catch (e) {}
        启动相册载图();
        try { 相册滑块刷(); } catch (e) {}
        return;
    }
    // v4.49：不再另起引擎——直接复用折叠大图那套成熟的夹格+展开体代码（渲夹格行/造夹格/铺展开体内容），
    //   只做两点改动：4 个一行、整树扁平（表来自 收集夹平铺）。v4.50：分批加载。
    var 缓冲 = new android.widget.LinearLayout(context);
    缓冲.setOrientation(android.widget.LinearLayout.VERTICAL);
    try { ui.alList.addView(缓冲); } catch (e) {}
    夹批 = { 表: 表, 缓冲: 缓冲, 已建: 0, 步行: 12 };
    夹批续铺();
    try { if (夹选择模式 || 夹排序模式) 刷新夹卡外观(); } catch (eFR2) {}
    启动相册载图();
    try { 相册滑块刷(); } catch (e) {}
}
function 渲染相册平铺(目录, 递归, 展示名, 指定表, 已排序) {
    if (相册模式 === "平铺" && 设置.平铺样式 === "夹" && !相册收藏视图 && !相册回收视图) {
        渲染相册夹平铺(目录, 展示名); return;
    }
    if (夹选择模式) { 夹选择模式 = false; 夹选中 = {}; try { ui.fdSelBar.setVisibility(8); } catch (eF0) {} }
    try {
        // v3.65：整块列表底改黑（老板令：白底太跳，要和相册一体）；格间那 1dp 缝也跟着变黑，不再出现白线
        try { ui.alList.setBackgroundColor(android.graphics.Color.BLACK); } catch (e) {}
        try { ui.alList.removeAllViews(); } catch (e) {}
        var 图 = 指定表 ? 指定表.slice() : 收集相册图(目录, 递归);
        if (!已排序) 图 = 相册收藏视图 ? 排序收藏(图) : 排序图片(图);
        相册当前图组 = 图;
        try { ui.alPath.setText(展示名 + "   共 " + 图.length + " 张" + (相册收藏视图 ? "" : ("   · " + (设置.相册排序 || "排序位")))); } catch (e) {}
        try { ui.alUp.setVisibility(8); } catch (e) {}
        if (!图.length) {
            var tv = new android.widget.TextView(context);
            tv.setText(相册回收视图 ? "回收站是空的\n（在相册里删图＝把图【剪切】到这里，随时能撤回）"
                : (相册收藏视图 ? "还没有收藏的图片\n（单图里点 ☆ 收藏 / 取消收藏）" : "这里没有图片"));
            tv.setTextSize(14);
            tv.setTextColor(android.graphics.Color.parseColor("#9E9E9E"));
            tv.setPadding(30, 60, 30, 30);
            try { ui.alList.addView(tv); } catch (e) {}
            启动相册载图();
            return;
        }
        if (虚拟开) 虚拟铺(ui.alList, 图);
        else 铺相册网格(ui.alList, 图);
        启动相册载图();
    } catch (e) {
        try { 记日志("渲染平铺异常：" + e); } catch (e2) {}
        try { toast("渲染平铺异常：" + e); } catch (e2) {}
    }
}
function 铺相册网格(容器, 图) {
    var dm = context.getResources().getDisplayMetrics();
    var 密 = dm.density || 1;
    var 边 = Math.max(1, Math.round(密));       // 白线 ≈1dp
    var 列 = 4;
    var 左pad = Math.round(8 * 密);
    var W = 0;
    try { W = 容器.getWidth(); } catch (e) {}
    if (W <= 0) { try { W = dm.widthPixels; } catch (e) {} }
    var 格 = Math.floor((W - 2 * 左pad - (列 + 1) * 边) / 列);
    if (格 < 1) 格 = 1;
    相册格宽px = 格;
    var 我代 = 相册代;
    var i = 0, cur = null;
    var 每批 = 列 * 12;
    function 铺一批() {
        try {
            if (我代 !== 相册代) return;
            var 结束 = Math.min(i + 每批, 图.length);
            for (; i < 结束; i++) {
                if (i % 列 === 0) {
                    cur = new android.widget.LinearLayout(context);
                    cur.setOrientation(android.widget.LinearLayout.HORIZONTAL);
                    cur.setLayoutParams(new android.widget.LinearLayout.LayoutParams(-1, -2));
                    cur.setPadding(左pad, 0, 左pad, 0);
                    try { 容器.addView(cur); } catch (e) {}
                }
                var 框 = new android.widget.FrameLayout(context);
                var lp2 = new android.widget.LinearLayout.LayoutParams(格, 格);   // 定长（正方）
                lp2.setMargins(边, 0, 0, 边);           // 左一条白线、下一条白线
                框.setLayoutParams(lp2);
                var img = new android.widget.ImageView(context);
                img.setLayoutParams(new android.widget.FrameLayout.LayoutParams(-1, -1));
                img.setScaleType(缩略图缩放型());
                try { img.setBackgroundColor(图片底色()); } catch (e) {}
                try { 框.addView(img); } catch (e) {}
                var 待 = new android.widget.TextView(context);
                待.setLayoutParams(new android.widget.FrameLayout.LayoutParams(-2, -2));
                待.setText("待下载");
                待.setTextSize(12);
                待.setTextColor(android.graphics.Color.parseColor("#607D8B"));
                try { 待.setBackgroundColor(android.graphics.Color.parseColor("#E6ECEFF1")); } catch (eT1) {}
                待.setPadding(Math.round(6 * 密), Math.round(3 * 密), Math.round(6 * 密), Math.round(3 * 密));
                try { (function (lpT) { lpT.gravity = android.view.Gravity.CENTER; 待.setLayoutParams(lpT); })(待.getLayoutParams()); } catch (eT2) {}
                待.setVisibility(8);
                try { 框.addView(待); } catch (eT3) {}
                框.setClickable(true);
                var 路径 = 图[i];
                if (是占位格(路径)) { try { 待.setVisibility(0); } catch (eT4) {} }
                var 合规 = 是合规名(末段名(路径));
                var 藏图 = (相册排序模式 && !合规);
                if (藏图) { try { img.setBackgroundColor(android.graphics.Color.parseColor("#FF222222")); } catch (e) {} }
                (function (idx, 格框, pth, ok) {
                    格框.setOnClickListener(function () {
                        if (相册排序模式) {
                            if (!ok) { toast("这张没有时间前缀，不能当插入点"); return; }
                            相册执行插入(pth); return;
                        }
                        // v3.76：多选时点图片本体＝看大图（勾选只认那个小圆圈）；返回后选中状态保留
                        if (是占位格(pth)) { 排占位下载(占位相对路径(pth), true); try { toast("已排队下载：" + 末段名(pth)); } catch (eD1) {} return; }
                        try { 进入看图(相册当前图组, idx); } catch (e) { toast("打不开这张图：" + e); }
                    });
                    // 长按：进入多选（再长按＝切换这一张）
                    格框.setOnLongClickListener(function () {
                        if (相册排序模式) { if (pth) 相册切换选中(pth); return true; }   // v4.67：排序中长按＝继续累加选图
                        if (!相册选择模式) 相册进入选择(pth); else 相册切换选中(pth);
                        return true;
                    });
                })(i, 框, 路径, 合规);
                try { cur.addView(框); } catch (e) {}
                if (!藏图) 相册格.push({ img: img, path: 路径, 框: 框, 圈: null, 待: 待 });
            }
            if (i < 图.length) {
                try { 容器.postDelayed(铺一批, 16); } catch (e) { 铺一批(); }
            } else {
                刷新相册圈外观();
                记日志("平铺铺完 " + 图.length + " 格");
                启动相册载图();
            }
        } catch (e) { try { 记日志("铺格异常：" + e); } catch (e2) {} }
    }
    铺一批();
}
var 虚拟开 = true;
var 虚板表 = [];
function 虚拟清理() {
    try { 夹板清理(); } catch (eJB) {}
    try { 夹批清理(); } catch (eJB2) {}
    for (var i = 0; i < 虚板表.length; i++) {
        var B = 虚板表[i];
        for (var k in B.待) { try { B.待[k].需 = false; } catch (e) {} }
        try { 摘图树(B.板); } catch (eT) {}       // v3.87：退役前摘掉行里各格子的图，退引用计数
        try { B.板.removeAllViews(); } catch (e) {}
    }
    虚板表 = [];
}
function 虚板顶失效() {
    try { 夹板顶失效(); } catch (eJ) {}
    for (var i = 0; i < 虚板表.length; i++) { try { 虚板表[i].顶 = null; } catch (e) {} }
}
function 虚拟铺(容器, 图) {
    var dm = context.getResources().getDisplayMetrics();
    var B = {
        板: null, 容器: 容器, 图: 图 || [], 代: 相册代,
        密: dm.density || 1, 边: 1, 左pad: 0, 列: 4,
        格px: 0, 行高: 0, 行数: 0, 试: 0,
        行池: [], 挂: {}, 待: {}, 激活: false, 顶: null   // v4.08：板顶缓存，滚动时不再走父链
    };
    B.边 = Math.max(1, Math.round(B.密));
    B.左pad = Math.round(8 * B.密);
    B.板 = new android.widget.FrameLayout(context);
    B.板.setLayoutParams(new android.widget.LinearLayout.LayoutParams(-1, 1));
    try { B.板.setBackgroundColor(android.graphics.Color.BLACK); } catch (e) {}
    try { 容器.addView(B.板); } catch (e) {}
    虚板表.push(B);
    try { 容器.post(function () { 虚拟定尺寸(B); }); } catch (e) { 虚拟定尺寸(B); }
}
function 虚拟定尺寸(B) {
    if (B.代 !== 相册代 || !B.板) return;      // 重建过 → 作废
    var dm = context.getResources().getDisplayMetrics();
    var W = 0; try { W = B.板.getWidth(); } catch (e) {}
    if (W <= 0) { try { W = B.容器.getWidth(); } catch (e) {} }
    if (W <= 0 && B.试 < 3) {
        B.试++;
        try { B.容器.postDelayed(function () { 虚拟定尺寸(B); }, 120); } catch (e) { 虚拟定尺寸(B); }
        return;
    }
    if (W <= 0) { try { W = dm.widthPixels; } catch (e) {} }
    B.格px = Math.max(1, Math.floor((W - 2 * B.左pad - (B.列 + 1) * B.边) / B.列));
    B.行高 = B.格px + B.边;
    B.行数 = Math.ceil(B.图.length / B.列);
    相册格宽px = B.格px;                 // 解码目标尺寸跟着走（各板同一档）
    try { B.板.getLayoutParams().height = B.行数 * B.行高 + B.边; B.板.requestLayout(); } catch (e) {}
    B.激活 = true;
    try { 记日志("虚拟铺就绪：宽" + W + "·行高" + B.行高 + "·共" + B.行数 + " 行"); } catch (e) {}
    try { 虚拟刷板(B); } catch (e) {}
    try {
        B.板.postDelayed(function () {
            if (B.代 !== 相册代 || !B.板) return;
            if (挂行数(B) > 0) return;
            try { 虚拟刷板(B); } catch (e1) {}
            if (挂行数(B) === 0) {
                try { 记日志("相册自检：板 0 行挂载 → 重刷（行数 " + B.行数 + "·视口 " + ui.alScroll.getHeight() + "）"); } catch (e2) {}
                try { 虚拟刷(); } catch (e3) {}
            }
        }, 400);
    } catch (e4) {}
}
function 挂行数(B) { var n = 0; try { for (var k in B.挂) n++; } catch (e) {} return n; }
function 虚建行(B) {
    var 行 = new android.widget.LinearLayout(context);
    行.setOrientation(android.widget.LinearLayout.HORIZONTAL);
    行.setLayoutParams(new android.widget.FrameLayout.LayoutParams(-1, B.行高));
    行.setPadding(B.左pad, 0, B.左pad, 0);
    var cells = [];
    for (var c = 0; c < B.列; c++) {
        var 框 = new android.widget.FrameLayout(context);
        var lp2 = new android.widget.LinearLayout.LayoutParams(B.格px, B.格px);
        lp2.setMargins(B.边, 0, 0, B.边);
        框.setLayoutParams(lp2);
        var img = new android.widget.ImageView(context);
        img.setLayoutParams(new android.widget.FrameLayout.LayoutParams(-1, -1));
        img.setScaleType(缩略图缩放型());
        try { img.setBackgroundColor(图片底色()); } catch (e) {}
        try { 框.addView(img); } catch (e) {}
        var 圈边 = Math.round(41 * B.密);       // v3.93：33→41（再 +25%）
        var 圈 = new android.widget.TextView(context);
        var clp = new android.widget.FrameLayout.LayoutParams(圈边, 圈边);
        clp.gravity = android.view.Gravity.BOTTOM | android.view.Gravity.LEFT;
        clp.leftMargin = Math.round(5 * B.密); clp.bottomMargin = Math.round(5 * B.密);
        圈.setLayoutParams(clp);
        圈.setTextSize(24); 圈.setTextColor(android.graphics.Color.WHITE);
        圈.setGravity(android.view.Gravity.CENTER);
        圈.setVisibility(8);
        try { 框.addView(圈); } catch (e) {}
        var 待 = new android.widget.TextView(context);
        var 待lp = new android.widget.FrameLayout.LayoutParams(-2, -2);
        待lp.gravity = android.view.Gravity.CENTER;
        待.setLayoutParams(待lp);
        待.setText("待下载");
        待.setTextSize(12);
        待.setTextColor(android.graphics.Color.parseColor("#607D8B"));
        try { 待.setBackgroundColor(android.graphics.Color.parseColor("#E6ECEFF1")); } catch (eT1) {}
        待.setPadding(Math.round(6 * B.密), Math.round(3 * B.密), Math.round(6 * B.密), Math.round(3 * B.密));
        待.setVisibility(8);
        try { 框.addView(待); } catch (eT2) {}
        框.setClickable(true);
        cells.push({ 框: 框, img: img, 圈: 圈, 待: 待, g: null, p: "" });
        行.addView(框);
    }
    return { v: 行, cells: cells };
}
function 虚拟刷板(B) {
    if (!B.激活 || !B.板) return;
    // v3.16 保险：板已不在滚动窗层级（幽灵板）→ 销账、退役，绝不入队载图
    try {
        var att = B.板, 到位 = false;
        while (att) { if (att === ui.alList) { 到位 = true; break; } att = att.getParent(); }
        if (!到位) {
            for (var kg in B.待) { var gg = B.待[kg]; try { gg.需 = false; 出相册队销账(gg); } catch (eX1) {} }
            B.激活 = false; B.板 = null;
            var bi2 = 虚板表.indexOf(B);
            if (bi2 >= 0) 虚板表.splice(bi2, 1);
            return;
        }
    } catch (eX0) {}
    var sy = 0; try { sy = ui.alScroll.getScrollY(); } catch (e) {}
    var 视口 = 0; try { 视口 = ui.alScroll.getHeight(); } catch (e) {}
    if (!视口) { try { 视口 = context.getResources().getDisplayMetrics().heightPixels; } catch (e) { 视口 = 2000; } }
    var 板顶 = B.顶;
    if (板顶 === null || 板顶 === undefined) {
        板顶 = 0;
        try {
            // v3.58：以前是从「父级」开始累加，漏掉了板子自己的 top。
            //   只在「这个夹既有子夹卡、又有自己的图」时暴露：子夹卡占掉的几十像素没算进来，
            //   板子的真实位置被算高了 → 可视行区间 r0/r1 全错位 → 图那一行永远不挂载，
            //   看着就是一片白底、点了也没反应（老板 12-09 报的就是这个）。
            var v = B.板, sv = ui.alScroll;
            while (v != null && v !== sv) {
                板顶 += v.getTop();
                try { 板顶 += Math.round(v.getTranslationY()); } catch (eTY) {}   // v4.47：父级用 translationY 摆位时 getTop 不算数，必须叠加——否则夹板展开体里的图片板以为自己在板顶，永远一片黑
                v = v.getParent();
            }
        } catch (e) {}
        B.顶 = 板顶;   // v4.08：缓存；展开/收起/铺内容时由 虚板顶失效() 清掉重算
    }
    var r0 = Math.floor((sy - 板顶 - 视口) / B.行高);
    var r1 = Math.ceil((sy - 板顶 + 视口 * 2) / B.行高);   // v4.12：恢复和平铺一样的 2 屏预载，格子进屏前就载好，不再"进来才补"
    if (r0 < 0) r0 = 0;
    if (r1 > B.行数 - 1) r1 = B.行数 - 1;
    var 拆键 = [];                              // v3.31：Rhino 里 for-in 中 delete 会弄坏内部属性表（查属性直接死转），先收集再删
    for (var r in B.挂) {
        var ri = parseInt(r, 10);
        // v3.50：多留上下各一行当缓冲——原来正好卡在边界上的行会被每帧拆了再挂，
        //   缩略图跟着丢了又重解，看着就是「最后几行狂闪、像在重新生成格子」
        if (ri < r0 - 1 || ri > r1 + 1) 拆键.push(r);
    }
    for (var dk = 0; dk < 拆键.length; dk++) {
        var r = 拆键[dk];
        {
            var 挂 = B.挂[r];
            try { B.板.removeView(挂.v); } catch (e) {}
            for (var i2 = 0; i2 < 挂.cells.length; i2++) {
                var cc2 = 挂.cells[i2];
                if (cc2.g) { try { cc2.g.需 = false; } catch (e) {} cc2.g = null; }
                // v3.51：先把格子上的图摘掉再释放——这行会被塞进行池复用，
                //   若留着已释放的图，下次挂上去那一瞬间画到它就是 recycled bitmap 崩溃
                try { 设图(cc2.img, null); } catch (eN) {}
                if (cc2.p) { 释放相册位图(cc2.p); cc2.p = ""; }   // v3.16：滚出窗口 → 缩略图仓位立刻释放
            }
            if (B.行池.length < 8) B.行池.push(挂);
            delete B.挂[r];
        }
    }
    var 代 = B.代;
    for (var rr = r0; rr <= r1; rr++) {          // 挂上窗口内的行（bind）
        if (B.挂[rr]) continue;
        var 挂 = null;
        try { 挂 = B.行池.pop() || 虚建行(B); } catch (eB) { try { 记日志("虚拟刷板：造行失败 r" + rr + " " + eB); } catch (eB2) {} continue; }
        try { 挂.v.setTranslationY(rr * B.行高); } catch (e) {}
        try { B.板.addView(挂.v); } catch (e) { try { 记日志("虚拟刷板：挂行失败 r" + rr + " " + e); } catch (e2) {} continue; }
        B.挂[rr] = 挂;
        for (var c = 0; c < 挂.cells.length; c++) {
            var cc = 挂.cells[c];
            var idx = rr * B.列 + c;
            var pth = B.图[idx] || "";
            cc.p = pth;
            (function (cell, i3, p3) {
                cell.框.setOnClickListener(function () {
                    if (相册排序模式) {
                        if (!p3 || !是合规名(末段名(p3))) { try { toast("这张没有时间前缀，不能当插入点"); } catch (e) {} return; }
                        相册执行插入(p3); return;
                    }
                    // v3.76：多选时点图片本体＝看大图（勾选只认那个小圆圈）；返回后选中状态保留
                    if (p3 && 是占位格(p3)) { 排占位下载(占位相对路径(p3), true); try { toast("已排队下载：" + 末段名(p3)); } catch (eD1) {} return; }
                    var 全局序 = -1;
                    try { 全局序 = 相册当前图组.indexOf(p3); } catch (e) {}
                    try { 进入看图(相册当前图组, 全局序 >= 0 ? 全局序 : i3); } catch (e) { try { toast("打不开这张图：" + e); } catch (x) {} }
                });
                cell.框.setOnLongClickListener(function () {
                    if (相册排序模式) { if (p3) 相册切换选中(p3); return true; }   // v4.67：排序中长按＝继续累加选图
                    if (!p3) return true;
                    if (!相册选择模式) 相册进入选择(p3); else 相册切换选中(p3);
                    return true;
                });
            })(cc, idx, pth);
            // v3.76：虚拟板格子的圈也只认精确点击（每次 bind 路径会变，监听跟着重绑）
            (function (cell, p4) {
                try {
                    cell.圈.setClickable(true);
                    cell.圈.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
                        onClick: function (v) { try { if (相册排序模式) { if (p4) 相册执行插入(p4); return; } if (p4) 相册切换选中(p4); } catch (eC2) { } }
                    }));
                } catch (eL2) {}
            })(cc, pth);
            var 合规 = pth ? 是合规名(末段名(pth)) : false;
            var 藏图 = 相册排序模式 && !合规;
            var 占 = pth ? 是占位格(pth) : false;
            try { if (cc.待) cc.待.setVisibility(占 ? 0 : 8); } catch (eO1) {}
            try { if (占) { 排占位下载(占位相对路径(pth)); } } catch (eO2) { try { 记日志("bind占位入队失败：" + eO2); } catch (eO3) {} }
            try { cc.img.setBackgroundColor(android.graphics.Color.parseColor(藏图 ? "#FF222222" : ((设置.缩略显示 === "全比例") ? "#FF26341F" : "#FF000000"))); } catch (e) {}
            try { 设图(cc.img, null); } catch (e) {}
            if (cc.g) { try { cc.g.需 = false; } catch (e) {} cc.g = null; }
            if (pth && !藏图 && !占) {
                var bmp = 相册位图[pth];
                if (bmp) { try { if (!bmp.isRecycled()) 设图(cc.img, bmp); } catch (e) {} }
                else {
                    var g = B.待[pth];
                    if (!g) { g = { img: cc.img, path: pth, 需: true, 代需: 代, 有图: false, 在队: false }; B.待[pth] = g; 入相册队(g); }
                    else {
                        g.img = cc.img; g.需 = true; g.代需 = 代; g.败 = 0;
                        入相册队(g);                        // v3.32：判重挪进入队函数（锁里判，避免和载图工抢着 add）
                    }
                    cc.g = g;
                }
            }
            var 选 = pth ? !!相册选中[pth] : false;
            var 可前 = (pth && 相册排序模式 && 相册当前图组 && 相册当前图组.length && 相册当前图组[0] === pth) ? pth : null;
            try { 设格徽(cc.圈, 选, 相册排序模式 && 合规 && !选, 可前, 选 ? (相册选序.indexOf(pth) + 1) : 0); } catch (e) {}
            try { 刷起徽(cc.圈, pth); } catch (eQb) {}   // v4.66
        }
    }
}
function 虚拟刷() {
    try { if (夹板 && 夹板.激活) 夹虚拟刷板(夹板); } catch (eJ) {}
    for (var i = 0; i < 虚板表.length; i++) { try { 虚拟刷板(虚板表[i]); } catch (e) {} }
}
function 启动相册载图() {
    try { ui.alScroll.post(function () { 量相册格顶(); 相册刷新可见(); }); }
    catch (e) { 量相册格顶(); 相册刷新可见(); }
    try { ui.alScroll.postDelayed(function () { 量相册格顶(); 相册刷新可见(); }, 80); } catch (e) {}
    if (!相册载图工已起) 起动相册载图工();   // v3.47：别再先挂牌再起动——v3.46 守卫见牌已挂会直接 return，工人一个都起不来＝缩略图全瞎；防重复交给守卫自己管
}
function 相册格的顶(v) {
    var y = 0, cur = v;
    try {
        while (cur && cur !== ui.alList) { y += cur.getTop(); cur = cur.getParent(); }
        if (cur !== ui.alList) return -1;   // 不在这个滚动区里 → 当没位置
    } catch (e) { return -1; }
    return y;
}
function 量相册格顶() {
    var n = 相册格.length;
    for (var k = 0; k < n; k++) {
        var g = 相册格[k];
        g.顶 = g.框 ? 相册格的顶(g.框) : -1;
    }
}
var 相册滚待办 = false;
var 相册停锤 = null;   // v4.09：滚动停下后再补刷一次，填满最后露出但没挂上的可见行
var 滚动会话 = false;  // v4.11：一次滑动手势只重算一次板顶，避免旧缓存让屏外板误挂一堆图、把可见区饿死
var 相册滚武装刻 = 0;
var 载图心跳刻 = Date.now();
var 载图完成数 = 0;
var 载图看门狗漏 = 0;
var 载图重启数 = 0;
function 相册滚动触发() {
    // v4.09：滚动停了再补刷一次——以前只靠最后一条滚动事件，滑停时最后露出的几格经常没挂上，
    //   要再滑几十像素才触发；平铺那边一直很及时就是因为有“停锤补刷”。这里补上。
    try { if (相册停锤) { clearTimeout(相册停锤); 相册停锤 = null; } } catch (eT0) {}
    if (!滚动会话) { 滚动会话 = true; try { 虚板顶失效(); } catch (eTS) {} }   // v4.11：手势开始先校一次板顶
    相册停锤 = setTimeout(function () {
        相册停锤 = null;
        滚动会话 = false;                       // v4.11：这次手势结束
        try { 虚板顶失效(); } catch (eT3) {}   // v4.10：停锤时按真实布局重算板顶，别拿旧缓存算错区间
        try { 相册刷新可见(); } catch (eT1) {}
        try { 相册滑块刷(); } catch (eT2) {}
        setTimeout(function () {                  // v4.10：布局常晚一拍，再兜底补一次
            try { 虚板顶失效(); 相册刷新可见(); } catch (eT4) {}
        }, 450);
    }, 180);
    if (相册滚待办) return;
    相册滚待办 = true;
    相册滚武装刻 = Date.now();
    var 跑 = function () {
        相册滚待办 = false;
        try { 相册刷新可见(); } catch (e) {}
        try { 相册滑块刷(); } catch (e) {}
    };
    try { ui.alScroll.post(跑); } catch (e) { 跑(); }
}
// v4.10：可见区轮询兜底——相册开着、没在滚动时，每 800ms 补刷一次，
//   防止停锤漏触发或布局晚到导致"明明可见却一直空着"。板顶有缓存，这一下很便宜。
setInterval(function () {
    try {
        if (!相册可见) return;
        if (相册滚待办) return;
        try { 虚板顶失效(); 相册刷新可见(); } catch (eP1) {}
    } catch (eP0) {}
}, 800);
// v4.14：退回「文件夹封面不随滚动释放」。
//   之前 v4.07 学平铺那样「滚出屏幕就摘图、滚回来再补」，结果封面经常空着补不及时
//   （老板强烈反馈：以前从不担心封面不填充，一加释放就总慢半拍）。封面每个文件夹只一张、
//   体积小，常驻不释放；真正的内存兜底交给 62% 内存哨兵。这里只保留「可见且还空着 → 补载」+「死卡片剔除」。
var 夹封面表 = [];
var 夹封面扫刻 = 0;
function 夹封面扫() {
    var now = Date.now();
    if (now - 夹封面扫刻 < 1200) return;
    夹封面扫刻 = now;
    if (!夹封面表.length) return;
    var 留 = [], rc = new android.graphics.Rect();
    for (var i = 0; i < 夹封面表.length; i++) {
        var e = 夹封面表[i], iv = e.iv;
        if (!iv) continue;
        var 有父 = false;
        try { 有父 = (iv.getParent() != null); } catch (e1) {}
        if (!有父) continue;                                  // 卡片已被整树丢弃 → 不留在表里
        留.push(e);
        var 见 = false;
        try { 见 = iv.getGlobalVisibleRect(rc); } catch (e2) { 见 = false; }
        if (!见) continue;                                    // v4.14：不可见也不摘图，封面留着不释放
        var 有图 = false;
        try { 有图 = 视图图.containsKey(iv); } catch (e3) {}
        if (!有图 && e.p) {
            try { 入相册队({ img: iv, path: e.p, 需: true, 代需: 相册代, 有图: false, 在队: false }); } catch (e5) {}
        }
    }
    夹封面表 = 留;
}
function 相册刷新可见() {
    try { 夹封面扫(); } catch (eFC) {}
    try { 夹批检查(); } catch (eJB3) {}   // v4.50：文件夹平铺滑近底部 → 续铺下一批
    try { if (夹板 && 夹板.激活) 夹虚拟刷板(夹板); } catch (eJC) {}   // v4.44：夹板跟随滚动挂行/拆行
    if (虚板表.length) { try { 虚拟刷(); } catch (e) {} return; }
    var sy = 0; try { sy = ui.alScroll.getScrollY(); } catch (e) {}
    var 视口 = 0; try { 视口 = ui.alScroll.getHeight(); } catch (e) {}
    if (!视口) { try { 视口 = context.getResources().getDisplayMetrics().heightPixels; } catch (e) { 视口 = 2000; } }
    var 上 = sy - 视口, 下 = sy + 视口 * 2;
    var 行高 = 相册格宽px;
    var 代 = 相册代;
    var n = 相册格.length;
    var 起 = 0;
    (function () {
        var a = 0, b = n - 1, ans = n;
        while (a <= b) {
            var m = (a + b) >> 1, t = 相册格[m].顶;
            if (t === undefined || t < 0) return;
            if (t + 行高 >= 上) { ans = m; b = m - 1; } else a = m + 1;
        }
        起 = ans;
    })();
    for (var k = 起; k < n; k++) {
        var g = 相册格[k];
        var t = g.顶;
        if (t === undefined || t < 0) continue;
        if (t > 下) break;
        var b2 = t + 行高;
        if (b2 >= 上 && t <= 下) {
            if (是占位格(g.path)) { 排占位下载(占位相对路径(g.path)); continue; }
            if (!g.需) { g.需 = true; g.代需 = 代; 入相册队(g); }
        } else if (g.需) {
            g.需 = false;
            if (g.有图) { g.有图 = false; try { 设图(g.img, null); } catch (e) {} }   // v3.64：走 设图 退计数（不然这张图永远回收不掉）
            释放相册位图(g.path);            // v3.16：看不见了 → 缩略图仓位立刻释放
        }
    }
}
function 起动相册载图工() {
    if (相册载图工已起) return;   // v3.46：内部守卫——看门狗直接调这里时别再叠加一对工人
    相册载图工已起 = true;
    for (var w = 0; w < 3; w++) {   // v4.13：2→3 个解码工，多展时并行更快铺满
        threads.start(function () {
            while (true) {
                if (线程该死()) return;                            // v3.29
                try {
                    载图心跳刻 = Date.now();
                    // v4.13：原来空队要 sleep(240)，新格进队后最多干等 240ms 才开解——
                    //   这正是"一滑空出五六格、停一下才一口气补"的主因。缩到 25ms，进队几乎立刻开解、一张张快补。
                    if (!相册待载.length) { sleep(25); continue; }
                    var 代 = 相册代;
                    var g = 相册队取();                 // v3.32：队列读也上锁，别和 UI/另一个工抢着改数组
                    if (!g) { try { sleep(120); } catch (eQ) { return; } continue; }   // v3.46：幽灵占位时必须睡，否则两个工满速空转各烧 1 核
                    出相册队销账(g);
                    if (g.代需 !== 代 || !g.需) continue;
                    var bmp = 相册取图(g.path);
                    if (代 !== 相册代) continue;
                    载图完成数++;
                    if (载图完成数 % 50 === 0) 记日志("载图进度=" + 载图完成数);
                    if (bmp) {
                        ui.run(function () {
                            if (代 !== 相册代 || !g.需) return;
                            try {
                                if (!bmp || bmp.isRecycled()) { g.需 = false; return; }   // v3.53
                                设图(g.img, bmp); g.有图 = true;
                            } catch (e) {}
                        });
                    } else if (g.需 && (g.败 || 0) < 2) {
                        g.败 = (g.败 || 0) + 1;
                        try { sleep(g.败 * 300); } catch (eR) {}
                        if (g.需) { 入相册队(g); }
                    }
                } catch (e) {
                    if (线程该死()) return;                    // v3.29：引擎已停 → 线程必须退，别再空转死抱作用域
                    try { 记日志("载图工异常：" + e); } catch (x) {}
                    try { sleep(120); } catch (x2) { return; }
                }
            }
        });
    }
}
function 相册取图(p) {
    if (相册位图[p]) return 相册位图[p];
    相册取图最近刻 = Date.now();
    var oom = 0;
    while (true) {
        if (线程该死()) return null;   // v3.30：引擎已停就收手，别在旧作用域里死转
        try {
            if (缩略图缓存开 && !是回收路径(p) && !是缩略图路径(p)) {
                var 缩 = 缩略图找(p);
                if (缩.路) {
                    相册缩图命中++;
                    var 小 = 读图字节(缩.路);
                    if (小) {
                        var o3 = new android.graphics.BitmapFactory.Options();   // v3.25：缩略图缓存解码用 RGB_565，内存减半
                        try { o3.inPreferredConfig = android.graphics.Bitmap.Config.RGB_565; } catch (eO3) {}
                        var bm = android.graphics.BitmapFactory.decodeByteArray(小, 0, 小.length, o3);
                        if (bm) {
                            记入池(p, bm);
                            if (缩.旧) 排缩略图(p);
                            return bm;
                        }
                    }
                }
            }
            相册缩图未命中++;
            var b = 读图字节(p);
            if (!b) return null;
            var opt = new android.graphics.BitmapFactory.Options();
            opt.inJustDecodeBounds = true;
            android.graphics.BitmapFactory.decodeByteArray(b, 0, b.length, opt);
            var 目标 = 相册格宽px || 320;
            var s = 1;
            while (opt.outWidth > 0 && opt.outWidth / s > 目标) s *= 2;
            var o2 = new android.graphics.BitmapFactory.Options();
            o2.inSampleSize = s;
            try { o2.inPreferredConfig = android.graphics.Bitmap.Config.RGB_565; } catch (e) {}
            var bmp = android.graphics.BitmapFactory.decodeByteArray(b, 0, b.length, o2);
            if (bmp) {
                记入池(p, bmp);
                try { if (!是回收路径(p)) 排缩略图(p); } catch (e) {}
            }
            return bmp;
        } catch (e) {
            var _s = String(e);
            if (/OutOfMemory|heap|memory/i.test(_s) && oom === 0) {
                oom = 1;
                try { 相册位图 = {}; 相册位图序 = []; } catch (e1) {}
                try { java.lang.System.gc(); } catch (eG) {}
                try { sleep(60); } catch (eS) {}
                记日志("相册取图 OOM → 清位图缓存重试 " + String(p).substring(0, 60));
                continue;
            }
            if (相册取图报上次 === 0 || Date.now() - 相册取图报上次 > 8000) {
                相册取图报上次 = Date.now();
                try { 记日志("相册取图失败(节流8s)：" + String(p).substring(0, 60) + " " + _s.substring(0, 60)); } catch (eL) {}
            }
            return null;
        }
    }
}
var 相册取图报上次 = 0;
// v3.27：v3.25 堆到 512MB 崩死的真凶＝Rhino 内部表被弄坏（logcat 实证 EmbeddedSlotMap.remove 的 NPE）。
//   两个来源：①在 for-in 遍历里 delete 属性（Rhino 会崩，必须"先收集键、再删"）；②多线程同时改同一个 JS 对象。
//   所以：共享池一律加互斥锁；凡整枝删，一律先收集再删。
function 记入池(p, bm) {            // v3.27：入池统一走这里，写 map 与记账同锁，避免多线程改坏 Rhino 内部表
    if (!bm) return;
    池锁.lock();
    try {
        if (相册位图序.indexOf(p) < 0) 相册位图序.push(p);
        相册位图[p] = bm;
    } catch (eI0) {} finally { 池锁.unlock(); }
    清相册位图();
}
function 清相册位图() {
    池锁.lock();
    try {
        while (相册位图序.length > 320) {
            var k = 相册位图序.shift();
            var bm0 = 相册位图[k];
            delete 相册位图[k];
            回收位图(bm0);
        }
    } catch (eC0) {} finally { 池锁.unlock(); }
}
function 释放相册位图(p) {          // v3.16：map 与序同步删，记账不失真；v3.25 补回收
    池锁.lock();
    try {
        var bm = 相册位图[p];
        if (!(p in 相册位图)) {      // 没在 map → 只把残留序号清掉
            var k0 = 相册位图序.indexOf(p);
            if (k0 >= 0) 相册位图序.splice(k0, 1);
            return false;
        }
        delete 相册位图[p];
        var k = 相册位图序.indexOf(p);
        if (k >= 0) 相册位图序.splice(k, 1);
        回收位图(bm);
        return true;
    } catch (e) { return false; } finally { 池锁.unlock(); }
}
function 释放枝位图(p) {            // v3.16：收起折叠 → 这枝下所有缩略图仓位立刻释放；v3.25 补回收
    var 前 = String(p).replace(/\/+$/, "") + "/";
    var n = 0;
    池锁.lock();
    try {
        var 删 = [];                 // v3.27：先收集键，绝不在 for-in 里 delete
        for (var k in 相册位图) {
            if (k === p || k.indexOf(前) === 0) 删.push(k);
        }
        for (var i2 = 0; i2 < 删.length; i2++) {
            var kk = 删[i2];
            回收位图(相册位图[kk]);
            delete 相册位图[kk];
            n++;
        }
        for (var i = 相册位图序.length - 1; i >= 0; i--) {
            var q = 相册位图序[i];
            if (q === p || q.indexOf(前) === 0) 相册位图序.splice(i, 1);
        }
    } catch (e) {} finally { 池锁.unlock(); }
    return n;
}
// v3.25 内存哨兵：堆用满 → 紧急收缩两个位图池；v3.27 阈值 0.86→0.78（实测崩时已 369MB，0.86 太晚）
threads.start(function () {
    while (true) {
        if (线程该死()) return;                                // v3.29
        try {
            var rt = java.lang.Runtime.getRuntime();
            var mx = rt.maxMemory(), tot = rt.totalMemory(), fre = rt.freeMemory();
            var 用 = tot - fre;
            if (mx > 0 && 用 / mx > 0.62) {                     // v3.91：78%→62%，别等快满了才动
                var 硬 = (用 / mx > 0.80), 保 = (用 / mx > 0.80) ? 4 : 16, 收 = 0;   // v5.13：80% 硬档，池子收到 4
                池锁.lock();
                try {
                    while (相册位图序.length > 保) {
                        var k1 = 相册位图序.shift();
                        var b1 = 相册位图[k1];
                        delete 相册位图[k1];
                        收 += 回收位图(b1);
                    }
                } catch (eS1) {} finally { 池锁.unlock(); }
                try {
                    while (缩图顺序.length > 保) {
                        var u1 = 缩图顺序.shift();
                        var b2 = 缩图缓存[u1];
                        delete 缩图缓存[u1];
                        收 += 回收位图(b2);
                    }
                } catch (eS2) {}
                try { if (用 / mx > 0.72) java.lang.System.gc(); } catch (eG2) {}   // v3.91：真让 JVM 收一遍，别只登记
                try { if (硬) java.lang.System.gc(); } catch (eG3) {}   // v5.13：80% 硬档再收一遍
                try { 记日志("内存哨兵" + (硬 ? "(80%硬档)" : "") + "：堆用 " + Math.round(用 / 1048576) + "MB/" + Math.round(mx / 1048576) + "MB，释放 " + 收 + " 个位图"); } catch (e3) {}
            }
        } catch (e0) {}
        try { sleep(12000); } catch (e4) { break; }   // v5.13：20秒→12秒，硬档反应更快
    }
});

var 缩略图夹名 = "_缩略图";
var 缩略图缓存开 = true;
var 缩图启动刻 = Date.now();
var 相册取图最近刻 = 0;      // 最近一次取图 → 判"程序忙不忙"
var 缩图队列 = [];
var 缩图队列集 = {};
var 缩图缓队 = [];
var 缩图缓队集 = {};
var 预热正在扫 = false;
var 缩图工已起 = false;
var 缩图巡线已起 = false;
var 相册缩图命中 = 0;
var 相册缩图未命中 = 0;
function 缩略图根() { return String(设置.目录 || "").replace(/\/+$/, "") + "/" + 缩略图夹名; }
function 是缩略图路径(p) { return String(p).indexOf(缩略图根() + "/") === 0; }
function 缩图基名(p) {
    var 名 = 末段名(p);
    if (名.length > 96) {
        var h = 0;
        for (var i = 0; i < 名.length; i++) h = (h * 31 + 名.charCodeAt(i)) | 0;
        var m = 名.match(/^(.*?)(\.[^.\/]+)?$/);
        var 扩 = (m && m[2]) ? m[2] : "";
        var 基 = (m && m[1]) ? m[1] : 名;
        名 = 基.substring(0, 80) + "~" + (h >>> 0).toString(16) + 扩;
    }
    return 名;
}
function 缩略图目录(p) {
    var rel = 相对路径(p), k = rel.lastIndexOf("/");
    var 子 = k >= 0 ? rel.substring(0, k) : "";
    return 缩略图根() + (子 ? "/" + 子 : "");
}
function 缩略图精确路(p) {
    var ms = 相册文件时间(p);
    if (!ms) return "";
    return 缩略图目录(p) + "/" + ("0000000000000" + ms).slice(-13) + "_" + 缩图基名(p);
}
var 缩图索引 = {};
var 缩图索引夹文件 = {};
var 缩图索引锁 = new java.util.concurrent.locks.ReentrantLock();   // v3.48：12-09 案真凶——载图工×2 与缩略图生成工无锁并发读写这两个裸 JS 对象＝Rhino 属性表坏转（EmbeddedSlotMap.query 死转烧核）；全部访问一律过此锁
function 建缩图索引(目) {
    缩图索引锁.lock();
    try {
        if (缩图索引夹文件[目]) return;
        var 集 = {};
        var 列 = []; try { 列 = files.listDir(目); } catch (e) {}
        var 根缩 = 缩略图根(), 根图 = String(设置.目录 || "").replace(/\/+$/, "");
        for (var i = 0; i < 列.length; i++) {
            var s = String(列[i]);
            集[s] = true;
            if (s.length <= 14 || !/^\d{13}_/.test(s)) continue;
            var 原 = 根图 + 目.substring(根缩.length) + "/" + s.substring(14);
            var old = 缩图索引[原];
            if (!old || s > String(末段名(old.路))) 缩图索引[原] = { 路: 目 + "/" + s, 旧: true };
        }
        缩图索引夹文件[目] = 集;
    } finally { 缩图索引锁.unlock(); }
}
function 是加密缩略(路) {   // v5.05：缩略图必须一律加密，不看主图状态
    try {
        var b = files.readBytes(路);
        if (!b || b.length < 8) return false;
        return !!是FOX头(b);
    } catch (e) { return false; }
}
function 缩略图找(p) {
    if (缩略图缓存开) {
        var e2 = null;
        缩图索引锁.lock();
        try { 建缩图索引(缩略图目录(p)); e2 = 缩图索引[p]; } catch (e) {} finally { 缩图索引锁.unlock(); }   // v3.48：建+读同锁，别让别的线程写表时我正好在读
        if (e2) {
            var ms = 相册文件时间(p);
            if (ms && 末段名(e2.路) === ("0000000000000" + ms).slice(-13) + "_" + 缩图基名(p)) return { 路: e2.路, 旧: false };
            return { 路: e2.路, 旧: true };
        }
        return { 路: "", 旧: false };
    }
    var 精 = 缩略图精确路(p);
    if (精) { try { if (files.exists(精)) return { 路: 精, 旧: false }; } catch (e) {} }
    var 目 = 缩略图目录(p), 尾 = "_" + 缩图基名(p), 列 = [], 中 = "";
    try { 列 = files.listDir(目); } catch (e) { return { 路: "", 旧: false }; }
    for (var i = 0; i < 列.length; i++) {
        var s = String(列[i]);
        if (s.length <= 14 || s.substring(s.length - 尾.length) !== 尾) continue;
        if (!/^\d{13}_/.test(s)) continue;
        if (!中 || s > 中) 中 = s;
    }
    if (中) return { 路: 目 + "/" + 中, 旧: true };
    return { 路: "", 旧: false };
}
function 生成缩略图(p) {
    var 精 = 缩略图精确路(p);
    if (!精) return false;
    var 目标 = Math.max(220, Math.min(420, 相册格宽px || 320));
    try {
        var b = 读图字节(p);
        if (!b) return false;
        var opt = new android.graphics.BitmapFactory.Options();
        opt.inJustDecodeBounds = true;
        android.graphics.BitmapFactory.decodeByteArray(b, 0, b.length, opt);
        if (!opt.outWidth || !opt.outHeight) return false;
        var s = 1;
        while (opt.outWidth / s > 目标 * 2 || opt.outHeight / s > 目标 * 2) s *= 2;
        var o2 = new android.graphics.BitmapFactory.Options();
        o2.inSampleSize = s;
        try { o2.inPreferredConfig = android.graphics.Bitmap.Config.RGB_565; } catch (e) {}
        var 大 = android.graphics.BitmapFactory.decodeByteArray(b, 0, b.length, o2);
        if (!大) return false;
        var 宽 = 大.getWidth(), 高 = 大.getHeight(), 小 = 大;
        if (宽 > 目标 || 高 > 目标) {
            var 比 = Math.min(目标 / 宽, 目标 / 高);
            小 = android.graphics.Bitmap.createScaledBitmap(大, Math.max(1, Math.round(宽 * 比)), Math.max(1, Math.round(高 * 比)), true);
            try { if (小 !== 大) 大.recycle(); } catch (e) {}
        }
        var bos = new java.io.ByteArrayOutputStream();
        小.compress(android.graphics.Bitmap.CompressFormat.JPEG, 80, bos);
        var 字节 = bos.toByteArray();
        try { 小.recycle(); } catch (e) {}
        try { bos.close(); } catch (e) {}
        try { files.ensureDir(缩略图目录(p) + "/"); } catch (e) {}
        var ok = 落盘加密图(精, 字节);
        if (ok) {
            缩图索引锁.lock();
            try {
                var 目 = 缩略图目录(p);
                if (!缩图索引夹文件[目]) { try { 建缩图索引(目); } catch (e2) { 缩图索引夹文件[目] = {}; } }   // v3.48：锁内调用（Reentrant 同线程可重入）
                var 集 = 缩图索引夹文件[目] || {};
                var 尾 = "_" + 缩图基名(p);
                var 新名 = 精.substring(精.lastIndexOf("/") + 1);
                var 删索 = [];                    // v3.27：先收集再删（for-in 里 delete 会弄坏 Rhino 内部表）
                for (var f in 集) {
                    if (f === 新名) continue;
                    if (!/^\d{13}_/.test(f)) continue;
                    if (f.substring(f.length - 尾.length) !== 尾) continue;
                    try { new java.io.File(目 + "/" + f).delete(); } catch (e3) {}
                    删索.push(f);
                }
                for (var fs = 0; fs < 删索.length; fs++) { try { delete 集[删索[fs]]; } catch (e4) {} }
                集[新名] = true;
                缩图索引[p] = { 路: 精, 旧: false };
            } catch (e) {} finally { 缩图索引锁.unlock(); }
        }
        return ok;
    } catch (e) { return false; }
}
function 排缩略图(p) {
    if (!缩略图缓存开) return;
    if (!p) return;
    try { if (是回收路径(p) || 是缩略图路径(p)) return; } catch (e) { return; }
    if (缩图队列集[p]) return;
    缩图队列集[p] = true;
    缩图队列.push(p);
    if (!缩图工已起) { 缩图工已起 = true; 起动缩图工(); }
}
function 起动缩图工() {
    threads.start(function () {
        var 缩图计 = 0;
        while (true) {
            if (线程该死()) return;                            // v3.29
            try {
                if (缩图队列.length) {
                    var p = 缩图队列.shift();
                    try { delete 缩图队列集[p]; } catch (e) {}
                } else if (缩图缓队.length) {
                    var p = 缩图缓队.shift();
                    try { delete 缩图缓队集[p]; } catch (e) {}
                } else { sleep(600); continue; }
                try {
                    var 现 = 缩略图找(p);
                    if (!(现.路 && !现.旧)) 生成缩略图(p);   // 已经是最新的就跳过
                    else if (!是加密缩略(现.路)) {   // v5.05：明文旧缓存 → 删掉重画成加密版
                        try { files.remove(现.路); } catch (eDm) {}
                        try { delete 缩图索引[p]; } catch (eDx) {}
                        生成缩略图(p);
                    }
                } catch (e) { try { 记日志("生成缩略图异常：" + e); } catch (x) {} }
                缩图计++;
                if (缩图计 % 50 === 0) 记日志("缩图进度=" + 缩图计);
                sleep((Date.now() - 相册取图最近刻 < 3000) ? 400 : 80);
            } catch (e) { if (线程该死()) return; try { sleep(400); } catch (x) { return; } }
        }
    });
}
var 上次预热刻 = 0;
function 预热缩略图() {
    if (!缩略图缓存开) return;
    if (预热正在扫) return;
    if (Date.now() - 上次预热刻 < 15000) return;   // v5.09：15 秒内整树扫过就不再重扫（开机两条预热只走一条）
    上次预热刻 = Date.now();
    预热正在扫 = true;
    threads.start(function () {
        try {
            var 根图 = String(设置.目录 || "").replace(/\/+$/, "");
            var 补 = 0;
            (function 走(d) {
                var 列 = []; try { 列 = files.listDir(d); } catch (e) { return; }
                for (var i = 0; i < 列.length; i++) {
                    var p = 拼路径(d, 列[i]), isD = false;
                    try { isD = files.isDir(p); } catch (e) {}
                    if (isD) {
                        var 名 = 末段名(p);
                        if (名 !== 回收站名 && 名 !== 缩略图夹名) 走(p);
                    } else if (是图片文件(p) && !是回收路径(p) && !是缩略图路径(p)) {
                        var q = "";
                        try { q = 缩略图精确路(p); } catch (e) {}
                        var 有 = false;
                        try { 有 = q && files.exists(q); } catch (e) {}
                        if (!有 && !缩图队列集[p] && !缩图缓队集[p]) {
                            缩图缓队集[p] = true; 缩图缓队.push(p); 补++;
                        }
                    }
                }
            })(根图);
            if (补) {
                记日志("缩略图预热：发现 " + 补 + " 张没小图，后台补做（你看图优先，不抢路）");
                if (!缩图工已起) { 缩图工已起 = true; 起动缩图工(); }
            }
        } catch (e) { try { 记日志("预热异常：" + e); } catch (x) {} }
        预热正在扫 = false;
    });
}
function 程序闲置() {
    try {
        if (下载中) return false;
        if (加密中) return false;
    } catch (e) {}
    if (Date.now() - 缩图启动刻 < 10 * 60 * 1000) return false;      // 刚开机，别乱动
    if (Date.now() - 相册取图最近刻 < 60 * 1000) return false;       // 刚滑过图，等它闲下来
    return true;
}
function 缩略图统计() {
    var n = 0, 字节 = 0;
    (function 扫(d) {
        var 列 = []; try { 列 = files.listDir(d); } catch (e) { return; }
        for (var i = 0; i < 列.length; i++) {
            var p = 拼路径(d, 列[i]), isD = false;
            try { isD = files.isDir(p); } catch (e) {}
            if (isD) 扫(p);
            else { n++; try { 字节 += new java.io.File(p).length(); } catch (e) {} }
        }
    })(缩略图根());
    return { n: n, mb: Math.round(字节 / 1048576 * 10) / 10 };
}
function 清理缩略图() {
    var 根缩 = 缩略图根(), 根图 = String(设置.目录 || "").replace(/\/+$/, "");
    try { if (!files.exists(根缩)) return 0; } catch (e) { return 0; }
    var 有效 = {};
    (function 走(d) {
        var 列 = []; try { 列 = files.listDir(d); } catch (e) { return; }
        for (var i = 0; i < 列.length; i++) {
            var p = 拼路径(d, 列[i]), isD = false;
            try { isD = files.isDir(p); } catch (e) {}
            if (isD) {
                var 名 = 末段名(p);
                if (名 !== 回收站名 && 名 !== 缩略图夹名) 走(p);
            } else if (是图片文件(p)) {
                var q = 缩略图精确路(p);
                if (q) 有效[q] = true;
            }
        }
    })(根图);
    var 删 = 0;
    (function 扫(d) {
        var 列 = []; try { 列 = files.listDir(d); } catch (e) { return; }
        for (var i = 0; i < 列.length; i++) {
            var p = 拼路径(d, 列[i]), isD = false;
            try { isD = files.isDir(p); } catch (e) {}
            if (isD) {
                扫(p);
                try { if (files.listDir(p).length === 0) new java.io.File(p).delete(); } catch (e) {}
            } else if (!有效[p]) {
                try { if (new java.io.File(p).delete()) 删++; } catch (e) {}
            }
        }
    })(根缩);
    缩图索引 = {}; 缩图索引夹文件 = {};
    if (删) 记日志("缩略图清理：删了 " + 删 + " 个无用缓存（原图没了或版本过期）");
    return 删;
}
function 起动缩图巡线() {
    if (!缩略图缓存开) return;
    if (缩图巡线已起) return;
    缩图巡线已起 = true;
    threads.start(function () {
        var 下次 = Date.now() + 60 * 60 * 1000;
        while (true) {
            if (线程该死()) return;                            // v3.29
            try {
                sleep(60 * 1000);
                if (Date.now() < 下次) continue;
                if (!程序闲置()) continue;        // 忙 → 这一轮跳过，一分钟后再看
                清理缩略图();
                下次 = Date.now() + 60 * 60 * 1000;
            } catch (e) { if (线程该死()) return; try { sleep(60 * 1000); } catch (x) { return; } }
        }
    });
}
function 删目录内容(d) {
    var 列 = []; try { 列 = files.listDir(d); } catch (e) { return; }
    for (var i = 0; i < 列.length; i++) {
        var p = 拼路径(d, 列[i]), isD = false;
        try { isD = files.isDir(p); } catch (e) {}
        if (isD) { 删目录内容(p); try { new java.io.File(p).delete(); } catch (e) {} }
        else { try { new java.io.File(p).delete(); } catch (e) {} }
    }
}
function 清空缩略图缓存() {
    var 统 = 缩略图统计();
    threads.start(function () {
        var ok = false;
        try { ok = dialogs.confirm("清空全部缩略图缓存？", "共 " + 统.n + " 个 / " + 统.mb + "MB\n（只删缩略图，原图一张不动；之后再看会重新生成）"); } catch (e) {}
        if (!ok) return;
        删目录内容(缩略图根());
        相册位图 = {}; 相册位图序 = [];
        记日志("缩略图缓存：手动清空（" + 统.n + " 个 / " + 统.mb + "MB）");
        ui.run(function () {
            toast("缩略图缓存已清空");
            try { 刷新相册设置显示(); } catch (e) {}
            try { 刷新相册(); } catch (e) {}
        });
    });
}
var 加密中 = false;
function 提示加密信息(s) { try { ui.run(function () { try { ui.alEncInfo.setText(s); } catch (e) {} }); } catch (e) {} }
function 头是FOX(p) {
    var fis = null;
    try {
        fis = new java.io.FileInputStream(p);
        var b = java.lang.reflect.Array.newInstance(java.lang.Byte.TYPE, 5);
        var n = fis.read(b);
        if (n < 5) return true;
        for (var i = 0; i < 5; i++) if ((b[i] & 255) !== FOX魔数[i]) return false;
        return true;
    } catch (e) { return true; }
    finally { try { if (fis) fis.close(); } catch (e) {} }
}
function 需加密(p) {
    if (!是图片文件(p)) return false;
    if (!/\.fox$/i.test(p)) return true;   // 非 .fox 的图片 → 一律加密
    return !头是FOX(p);
}
function 加密目标名(p) {
    if (/\.fox$/i.test(p)) return p;
    var 切 = String(p).replace(/\.[^.\/]+$/, "");
    var k = 切.lastIndexOf("/");
    var 目录 = k >= 0 ? 切.substring(0, k) : "";
    var 基 = k >= 0 ? 切.substring(k + 1) : 切;
    return 防覆盖(目录, 基 + ".fox");
}
function 批量加密() {
    if (加密中) { toast("正在加密中…"); return; }
    var 根 = 设置.目录;
    var 待加 = [];
    (function 收集(d) {
        var list = []; try { list = files.listDir(d); } catch (e) { return; }
        for (var i = 0; i < list.length; i++) {
            var p = 拼路径(d, list[i]), isD = false;
            try { isD = files.isDir(p); } catch (e) {}
            if (isD) { if (末段名(p) !== 回收站名 && 末段名(p) !== 缩略图夹名) 收集(p); }
            else if (需加密(p)) 待加.push(p);
        }
    })(根);
    if (!待加.length) { 提示加密信息("没有需要加密的图片"); toast("没有需要加密的图片"); 记日志("批量加密：无可加密项"); return; }
    加密这批(待加);
}
function 相册收集待加(根) {
    var 待 = [];
    (function 收(d) {
        var list = []; try { list = files.listDir(d); } catch (e) { return; }
        for (var i = 0; i < list.length; i++) {
            var p = 拼路径(d, list[i]), isD = false;
            try { isD = files.isDir(p); } catch (e) {}
            if (isD) { if (末段名(p) !== 回收站名 && 末段名(p) !== 缩略图夹名) 收(p); }
            else if (需加密(p)) 待.push(p);
        }
    })(根);
    return 待;
}
function 相册收集待解(根) {
    var 待 = [];
    (function 收(d) {
        var list = []; try { list = files.listDir(d); } catch (e) { return; }
        for (var i = 0; i < list.length; i++) {
            var p = 拼路径(d, list[i]), isD = false;
            try { isD = files.isDir(p); } catch (e) {}
            if (isD) { if (末段名(p) !== 回收站名 && 末段名(p) !== 缩略图夹名) 收(p); }
            else if (/\.fox$/i.test(p) || 头是FOX文件(p)) 待.push(p);
        }
    })(根);
    return 待;
}
function 猜图扩展(b) {
    try {
        if (b.length > 3 && (b[0] & 0xff) === 0xFF && (b[1] & 0xff) === 0xD8) return ".jpg";
        if (b.length > 3 && (b[0] & 0xff) === 0x89 && (b[1] & 0xff) === 0x50) return ".png";
        if (b.length > 5 && (b[0] & 0xff) === 0x47 && (b[1] & 0xff) === 0x49 && (b[2] & 0xff) === 0x46) return ".gif";
        if (b.length > 11 && (b[0] & 0xff) === 0x52 && (b[1] & 0xff) === 0x49 && (b[8] & 0xff) === 0x57) return ".webp";
    } catch (e) {}
    return ".jpg";
}
function 解密这批(待解) {
    if (加密中) { toast("正在加密/解密中…"); return; }
    if (!待解 || !待解.length) return;
    加密中 = true;
    记日志("批量解密开始：共 " + 待解.length + " 个");
    提示加密信息("共 " + 待解.length + " 个 · 准备解密…");
    toast("开始解密 " + 待解.length + " 张");
    var 夹时 = {};
    for (var q0 = 0; q0 < 待解.length; q0++) {
        var dp = String(待解[q0]).replace(/\/[^\/]*$/, "");
        if (dp && !(dp in 夹时)) { try { 夹时[dp] = new java.io.File(dp).lastModified(); } catch (e) { 夹时[dp] = 0; } }
    }
    threads.start(function () {
        var 成 = 0, 败 = 0;
        for (var i = 0; i < 待解.length; i++) {
            var p = 待解[i];
            提示加密信息("共 " + 待解.length + " 个 · 正在解密第 " + (i + 1) + " 个");
            try {
                var 原时 = 0;
                try { 原时 = new java.io.File(p).lastModified(); } catch (e) {}   // 先记原始修改时间（与加密同口径）
                var b = files.readBytes(p);
                if (!头是FOX文件(p)) continue;
                var 明 = 解密字节(b);
                var 父 = String(p).replace(/\/[^\/]*$/, "");
                var 基 = 末段名(p).replace(/\.fox$/i, "");
                var 目标 = 防覆盖(父, 基 + 猜图扩展(明));
                var fos = new java.io.FileOutputStream(目标);
                try { fos.write(明); } finally { try { fos.close(); } catch (e2) {} }
                if (目标 !== p) { try { files.remove(p); } catch (e3) {} ; try { 收藏改名(p, 目标); } catch (e3b) {} }
                if (原时 > 0) { try { new java.io.File(目标).setLastModified(原时); } catch (e4) {} }
                成++;
            } catch (e) { 败++; try { 记日志("解密失败 " + p + "：" + e); } catch (e5) {} }
        }
        for (var d5 in 夹时) { if (夹时[d5] > 0) { try { new java.io.File(d5).setLastModified(夹时[d5]); } catch (e6) {} } }
        加密中 = false;
        夹计数清账();
        提示加密信息("解密完成：成功 " + 成 + (败 ? " · 失败 " + 败 : ""));
        记日志("批量解密完成：成功 " + 成 + " 失败 " + 败);
        toast("解密完成：成功 " + 成 + (败 ? " 失败 " + 败 : ""));
        ui.run(function () { try { 刷新相册(); } catch (e) {} });
        try { 触发同步("解密完成"); } catch (e) {}
    });
}
function 全局解密() {
    if (加密中) { toast("正在加密/解密中…"); return; }
    var 待 = 相册收集待解(设置.目录);
    if (!待.length) { toast("没有需要解密的图片"); 记日志("全局解密：无可解密项"); return; }
    dialogs.confirm("全局解密", "把下载目录里全部 " + 待.length + " 个 .fox 解密回普通图片？\n（不含回收站；解密后谁都能直接打开）", function (ok) {
        if (ok) 解密这批(待);
    });
}
function 加密这批(待加) {
    if (加密中) { toast("正在加密中…"); return; }
    if (!待加 || !待加.length) return;
    加密中 = true;
    记日志("批量加密开始：共 " + 待加.length + " 个未加密");
    提示加密信息("共 " + 待加.length + " 个 · 准备加密…");
    toast("开始加密 " + 待加.length + " 张");
    var 夹时 = {};
    for (var q0 = 0; q0 < 待加.length; q0++) {
        var dp = String(待加[q0]).replace(/\/[^\/]*$/, "");
        if (dp && !(dp in 夹时)) { try { 夹时[dp] = new java.io.File(dp).lastModified(); } catch (e) { 夹时[dp] = 0; } }
    }
    threads.start(function () {
        var 成 = 0, 败 = 0;
        for (var i = 0; i < 待加.length; i++) {
            var p = 待加[i];
            提示加密信息("共 " + 待加.length + " 个 · 正在加密第 " + (i + 1) + " 个");
            try {
                var 原时 = 0;
                try { 原时 = new java.io.File(p).lastModified(); } catch (e) {}
                var b = files.readBytes(p);
                var 目标 = 加密目标名(p);
                if (落盘加密图(目标, b)) {
                    if (目标 !== p) {
                        try { files.remove(p); } catch (e) {}
                        try { 收藏改名(p, 目标); } catch (e) {}
                    }
                    if (原时 > 0) { try { new java.io.File(目标).setLastModified(原时); } catch (e) {} }
                    成++;
                } else 败++;
            } catch (e) { 败++; }
        }
        for (var d5 in 夹时) { if (夹时[d5] > 0) { try { new java.io.File(d5).setLastModified(夹时[d5]); } catch (e) {} } }
        加密中 = false;
        夹计数清账();
        提示加密信息("加密完成：成功 " + 成 + (败 ? " · 失败 " + 败 : ""));
        记日志("批量加密完成：成功 " + 成 + " 失败 " + 败);
        toast("加密完成：成功 " + 成 + (败 ? " 失败 " + 败 : ""));
        ui.run(function () { try { 刷新相册(); } catch (e) {} });
        try { 触发同步("加密完成"); } catch (e) {}
    });
}
var 本地看图 = false;
var 看图列表 = [];
var 看图索引 = 0;
var 看图有改动 = false;
// ===== 单图 WebView 显示（v3.08 治放大拉丝，移植云版 FOX手机看图器路线）=====
//   原生路线解码上限把位图采样到"屏幕×2"，放大超过 2 倍就没像素可放大 → 拉丝。
//   WebView 由浏览器按原图分辨率解码 + 系统级滤波，放大到原始像素为止都清晰。
//   加密图不落盘：壳拦 kantu.local/img 假地址，把解密字节流直接喂给浏览器。
var 单图Web就绪 = false;
var 单图Web模式 = false;
var 单图Web页就绪 = false;      // onPageFinished 才置真：页面脚本没就绪时喂图会被丢（首图黑屏真凶）
var 单图Web待喂 = null;         // {令:token, 路径:path} 页面未就绪时先挂起
var 单图字节缓存 = null;
function 单图MIME(p) {
    if (/\.fox$/i.test(p)) {
        var b = 单图字节缓存;
        if (b) {
            var e = 猜图扩展(b);
            if (e === ".png") return "image/png";
            if (e === ".gif") return "image/gif";
            if (e === ".webp") return "image/webp";
        }
        return "image/jpeg";
    }
    var n = String(p).toLowerCase();
    if (/\.png$/.test(n)) return "image/png";
    if (/\.gif$/.test(n)) return "image/gif";
    if (/\.webp$/.test(n)) return "image/webp";
    if (/\.bmp$/.test(n)) return "image/bmp";
    return "image/jpeg";
}
function 单图取图响应() {
    try {
        var b = 单图字节缓存;
        if (!b) return null;
        importClass(android.webkit.WebResourceResponse);
        return new WebResourceResponse(单图MIME(单图区路径), "utf-8", new java.io.ByteArrayInputStream(b));
    } catch (e) {
        try { 记日志("单图喂图失败：" + e); } catch (e2) {}
        return null;
    }
}
function 单图大图HTML() {
    return '<!doctype html><html><head><meta charset="utf-8">'
        + '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
        + '<style>html,body{margin:0;width:100%;height:100%;background:#000;overflow:hidden}'
        + '#stage{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;touch-action:none}'
        + '#big,#big2{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;transform-origin:center center;opacity:0}</style></head>'
        + '<body><div id="stage"><img id="big" draggable="false"><img id="big2" draggable="false"></div><script>'
        + 'var 甲=document.getElementById("big"),乙=document.getElementById("big2"),舞台=document.getElementById("stage");'
        + 'var 活=甲,备=乙;'   // v3.69：双缓冲——新图在「备」里悄悄解码，好了才和「活」换，中间旧图一直在，不会黑也不会闪
        + 'var 缩放=1,平移X=0,平移Y=0,手势=null,起距=0,起缩放=1,起X=0,起Y=0,起平X=0,起平Y=0,上次点=0,起刻=0;'
        + 'function 应用变换(动){var tr=动?"transform .18s ease":"none";var t="translate("+平移X+"px,"+平移Y+"px) scale("+缩放+")";甲.style.transition=tr;乙.style.transition=tr;甲.style.transform=t;乙.style.transform=t;}'
        + 'function 复位(){缩放=1;平移X=0;平移Y=0;应用变换(true);}'
        + 'function 清(){[甲,乙].forEach(function(e){e.removeAttribute("src");e.style.opacity="0";});}'
        + 'function 载图(a){缩放=1;平移X=0;平移Y=0;应用变换(false);备.style.opacity="0";备.onload=function(){备.onload=null;备.style.opacity="1";活.style.opacity="0";var t=活;活=备;备=t;};备.src=a;}'
        + 'function 两点距(t){var dx=t[0].clientX-t[1].clientX,dy=t[0].clientY-t[1].clientY;return Math.sqrt(dx*dx+dy*dy)||1;}'
        + '舞台.addEventListener("touchstart",function(e){起刻=Date.now();if(e.touches.length>=2){手势="缩放";起距=两点距(e.touches);起缩放=缩放;}else{手势="拖";起X=e.touches[0].clientX;起Y=e.touches[0].clientY;起平X=平移X;起平Y=平移Y;}},{passive:true});'
        + '舞台.addEventListener("touchmove",function(e){if(手势==="缩放"&&e.touches.length>=2){e.preventDefault();缩放=Math.max(1,Math.min(8,起缩放*(两点距(e.touches)/起距)));应用变换(false);}else if(手势==="拖"&&缩放>1&&e.touches.length===1){e.preventDefault();平移X=起平X+(e.touches[0].clientX-起X);平移Y=起平Y+(e.touches[0].clientY-起Y);应用变换(false);}},{passive:false});'
        + '舞台.addEventListener("touchend",function(e){if(手势==="拖"&&e.changedTouches.length===1){var dx=e.changedTouches[0].clientX-起X,dy=e.changedTouches[0].clientY-起Y,扫=Date.now()-起刻;if(缩放<=1){if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)){location.href="foxswipe:"+(dx<0?"next":"prev");}else if(Math.abs(dy)>55&&Math.abs(dy)>Math.abs(dx)){location.href="foxswipe:"+(dy<0?"next":"prev");}}else if(扫<260&&Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)){location.href="foxswipe:"+(dx<0?"next":"prev");}else if(扫<260&&Math.abs(dy)>60&&Math.abs(dy)>Math.abs(dx)){location.href="foxswipe:"+(dy<0?"next":"prev");}}if(缩放<=1.02)复位();手势=null;},{passive:true});'
        + '舞台.addEventListener("click",function(){var n=Date.now();if(n-上次点<300){if(缩放>1)复位();else{缩放=2.5;平移X=0;平移Y=0;应用变换(true);}上次点=0;}else{上次点=n;}});'
        + '<\/script></body></html>';
}
function 懒挂单图Web() {
    if (单图Web就绪) return;
    try {
        importClass(android.webkit.WebViewClient);
        var wv = ui.单图web;
        var 设 = wv.getSettings();
        设.setJavaScriptEnabled(true);
        设.setDomStorageEnabled(true);
        设.setUseWideViewPort(true);
        设.setLoadWithOverviewMode(true);
        设.setSupportZoom(false);
        设.setTextZoom(100);
        设.setBlockNetworkImage(false);
        wv.setWebViewClient(new JavaAdapter(WebViewClient, {
            onPageFinished: function (view, url) {
                单图Web页就绪 = true;
                var 待 = 单图Web待喂; 单图Web待喂 = null;
                if (待) 喂Web看图(待.路径, 待.令);
            },
            shouldOverrideUrlLoading: function (view, req) {
                try {
                    var u = "";
                    try { u = String(req && req.getUrl ? req.getUrl() : req); } catch (e1) {}
                    if (u.indexOf("foxswipe:next") >= 0) { ui.run(function () { try { 看图下一张(); } catch (e2) {} }); return true; }
                    if (u.indexOf("foxswipe:prev") >= 0) { ui.run(function () { try { 看图上一张(); } catch (e2) {} }); return true; }
                } catch (e) {}
                return false;
            },
            shouldInterceptRequest: function (view, request) {
                try {
                    var u = String(request.getUrl());
                    if (u.indexOf("kantu.local/img") >= 0) {
                        var resp = 单图取图响应();
                        if (resp) return resp;
                    }
                } catch (e) {}
                return null;
            }
        }));
        wv.loadDataWithBaseURL("https://kantu.local/", 单图大图HTML(), "text/html", "utf-8", null);
        单图Web就绪 = true;
        记日志("单图WebView已挂（kantu.local 拦截喂解密字节）");
    } catch (e) {
        try { 记日志("单图WebView挂载失败：" + e); } catch (e2) {}
        单图Web就绪 = false;
    }
}
function 单图Web开关(开) {
    单图Web模式 = !!开 && 单图Web就绪;
    try { ui.单图web.setVisibility(单图Web模式 ? 0 : 8); } catch (e) {}
    try { ui.imgA.setVisibility(单图Web模式 ? 8 : 0); } catch (e) {}
    try { ui.imgB.setVisibility(单图Web模式 ? 8 : 0); } catch (e) {}
    if (!单图Web模式) { 单图字节缓存 = null; 单图预读 = {}; 单图预读序 = []; }   // v3.69：退出看图顺手放掉预读的字节
}
// v3.27：读图改成"常驻 1 个工 + 队列 + 预读下一张"
//   以前每切一张就 threads.start 一个新线程 → logcat 实测 JS 上下文一路涨到 68 个，内存被吃掉一大块。
var 单图读队 = [], 单图读工起 = false;
// v3.69：预读从「只备下一张」升级成「前后各备几张」（老板：快速连翻时提前下五六张）
var 单图预读 = {}, 单图预读序 = [], 单图预读上限 = 6;
function 单图预读取(p) {
    var b = 单图预读[p];
    if (b) { try { delete 单图预读[p]; } catch (e0) {} var k = 单图预读序.indexOf(p); if (k >= 0) 单图预读序.splice(k, 1); }
    return b || null;
}
function 单图预读放(p, b) {
    if (!p || !b || !b.length) return;
    if (!单图预读[p]) 单图预读序.push(p);
    单图预读[p] = b;
    while (单图预读序.length > 单图预读上限) { var k = 单图预读序.shift(); try { delete 单图预读[k]; } catch (e1) {} }
}
function 单图预读补() {   // 以当前这张为中心：往后 3 张、往前 1 张
    try {
        for (var d = 1; d <= 3; d++) {
            var nx = 看图列表[看图索引 + d];
            if (nx && !单图预读[nx]) 单图预读放(nx, 读图字节(nx));
            var pv = 看图列表[看图索引 - d];
            if (d <= 1 && pv && !单图预读[pv]) 单图预读放(pv, 读图字节(pv));
        }
    } catch (e2) {}
}
function 排单图读(p, 令) {
    try { 单图读队.push({ p: p, 令: 令 }); } catch (eQ) {}
    起单图读工();
}
function 起单图读工() {
    if (单图读工起) return;
    单图读工起 = true;
    threads.start(function () {
        while (true) {
            if (线程该死()) return;                            // v3.30
            var 项 = null;
            try { 项 = 单图读队.shift(); } catch (e0) { 项 = null; }
            if (!项) { try { sleep(40); } catch (eS) { return; } continue; }
            try {
                var b = null;
                b = 单图预读取(项.p);
                if (!b) b = 读图字节(项.p);
                if (项.令 !== 单图令牌) continue;
                if (!b) { 记日志("Web读图失败：" + 项.p); continue; }
                单图字节缓存 = b;
                (function (我令) {
                    ui.run(function () {
                        if (我令 !== 单图令牌) return;
                        try { ui.单图web.evaluateJavascript('载图("https://kantu.local/img?i=' + Date.now() + '")', null); }
                        catch (e1) { try { 记日志("喂Web失败：" + e1); } catch (e2) {} }
                    });
                })(项.令);
                // v3.69：围绕当前这张补预读（后 3 张 + 前 1 张），连翻不用等读盘
                try { 单图预读补(); } catch (e3) {}
            } catch (e4) { try { 记日志("Web读图异常：" + 项.p + " " + e4); } catch (e5) {} }
        }
    });
}
function 喂Web看图(p, 令) {
    if (!单图Web页就绪) { 单图Web待喂 = { 令: 令, 路径: p }; return; }
    排单图读(p, 令);
}
function 解码看图(p) {
    try {
        var b = 读图字节(p);
        if (!b) return null;
        var opt = new android.graphics.BitmapFactory.Options();
        opt.inJustDecodeBounds = true;
        android.graphics.BitmapFactory.decodeByteArray(b, 0, b.length, opt);
        var dm = context.getResources().getDisplayMetrics();
        var 上限 = parseInt(设置.看图解码上限, 10);
        if (!(上限 >= 512)) 上限 = Math.max(dm.widthPixels, dm.heightPixels) * 2;
        var s = 1;
        while (opt.outWidth > 0 && opt.outHeight > 0 && (opt.outWidth / s > 上限 || opt.outHeight / s > 上限)) s *= 2;
        var o2 = new android.graphics.BitmapFactory.Options();
        o2.inSampleSize = s;
        try { o2.inPreferredConfig = android.graphics.Bitmap.Config.ARGB_8888; } catch (e) {}
        var bm2 = android.graphics.BitmapFactory.decodeByteArray(b, 0, b.length, o2);
        try { if (bm2) 记日志("看图解码 " + bm2.getWidth() + "x" + bm2.getHeight() + " 采样=" + s + " " + 末段名(p)); } catch (eL) {}
        return bm2;
    } catch (e) { return null; }
}
function 进入看图(路径表, 起点) {
    看图列表 = (路径表 && 路径表.length) ? 路径表 : [];
    if (!看图列表.length) { toast("这里没有图片"); return; }
    var i = (typeof 起点 === "number" && 起点 >= 0 && 起点 < 看图列表.length) ? 起点 : 0;
    懒挂单图();
    懒挂单图Web();
    单图Web开关(true);
    本地看图 = true;
    单图模式 = true;
    看图有改动 = false;
    单图批目录 = "";
    前层 = true;
    try { 设图(ui.imgA, null); 设图(ui.imgB, null); } catch (e) {}
    try { ui.imgA.setAlpha(1.0); ui.imgB.setAlpha(1.0); } catch (e) {}
    单图令牌++;
    try { ui.singleInfo.setText(""); } catch (e) {}
    // v3.70：顶部信息栏死守一行（长文件名就截断），否则换行会把底下的图往下挤、翻页时抖
    try { ui.singleInfo.setSingleLine(true); ui.singleInfo.setMaxLines(1); ui.singleInfo.setEllipsize(android.text.TextUtils.TruncateAt.END); } catch (eSL) {}
    try {   // v4.52：看图信息改成无底纹镂空浮字——压在图上不占版面、不挡图
        ui.singleInfo.setBackgroundColor(android.graphics.Color.TRANSPARENT);
        ui.singleInfo.setTextColor(android.graphics.Color.parseColor("#E6FFFFFF"));
        ui.singleInfo.setShadowLayer(4, 0, 1, android.graphics.Color.parseColor("#CC000000"));
        try {   // v4.53：钉回图片顶部（frame 默认可能居中）
            var lp0 = ui.singleInfo.getLayoutParams();
            if (lp0 && lp0 instanceof android.widget.FrameLayout.LayoutParams) { lp0.gravity = android.view.Gravity.TOP; ui.singleInfo.setLayoutParams(lp0); }
        } catch (eG0) {}
    } catch (eSH) {}
    try { ui.albumPanel.setVisibility(8); } catch (e) {}    // 单图面板在相册之下 → 先把相册藏起来
    try { ui.rightBar.setVisibility(8); } catch (e) {}
    try { ui.singlePanel.setVisibility(0); } catch (e) {}
    // v3.68：进看图先把 WebView 里的上一张清掉——否则面板一亮就是上次那张「残影」，等新图加载完才跳过去
    try { if (单图Web模式) ui.单图web.evaluateJavascript('清()', null); } catch (eW0) {}
    应用单图按钮布局(); 显示单图按钮();
    记日志("相册看图（共 " + 看图列表.length + " 张，起=" + (i + 1) + "）");
    try {     // v3.28：一进单图就在后台把"下一夹是谁"备好，等滑到最后一张时直接查表，不再现扫整棵树
        if (!(相册收藏视图 || 相册回收视图)) 要快照(设置.目录, false, null);
    } catch (eKS2) {}
    看图显示(i);
}
function 文件父夹(p) {
    var s = String(p).replace(/\/+$/, "");
    var k = s.lastIndexOf("/");
    return k > 0 ? s.substring(0, k) : "";
}
//   能一路跨出父夹，不是只在并列兄弟里打转。
// ===== v3.28 全树快照：一次扫盘，夹数量与平铺夹序一次算全 =====
//   以前没有表：①折叠模式的"N 张"是每个夹各自递归扫盘、一个线程串行做 → 数字一个个蹦；
//   ②跨夹的夹序只到最后一张才现扫整棵树（缓存 60 秒就过期）→ UI 线程被堵住＝卡很久。
//   现在：进相册/进看图就后台扫一遍，产出「每夹总图数/未加密数 + 有图夹的 DFS 先序」。之后全是查表。
var 快照 = null;             // {根, 回, 刻, 夹:{p:{图,子,总,未,自子,自,封,代}}, 序:[{夹,图}], 索引:{p:i}}
var 快照建中 = false, 快照等 = [];
var 快照脏 = false, 快照脏序 = 0, 建快照令 = 0;
function 作废快照() { 快照脏 = true; 快照脏序 = (快照脏序 || 0) + 1; try { 夹键账 = new Object(); } catch (e) {} }   // v4.40：不撕账本，只标脏——旧账本先顶着显示，后台重建完再无声替换
var 账本补刻 = 0;
function 账本脏补() {   // v4.41：标脏 + 立即后台补账（3 秒内的连批操作合并成一次，避免反复扫盘）
    作废快照();
    try { if (快照) { 快照.序 = []; 快照.索引 = {}; } } catch (eQ) {}   // v4.60：改名/换序后旧图名作废——先丢序，渲染立刻回退扫盘拿新顺序
    try {
        if (快照建中) return;
        if (Date.now() - (账本补刻 || 0) < 3000) return;
        账本补刻 = Date.now();
        if (设置.目录) 建快照(设置.目录, !!相册回收视图);
    } catch (e) {}
}
function 账本目录() {
    try { var d = context.getCacheDir(); if (d) return d.getAbsolutePath(); } catch (e) {}
    return files.getSdcardPath() + "/脚本/缓存";
}
function 账本路径(根, 回) {
    var h = 0, s = String(根) + (回 ? "|回" : "");
    for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
    return 账本目录() + "/相册账本_" + (h >>> 0).toString(16) + ".json";
}
function 存账本(s) {
    try {
        var 夹2 = {};
        for (var k in s.夹) {
            var c = s.夹[k];
            夹2[k] = { 子: c.子 || [], 总: c.总 || 0, 未: c.未 || 0, 自子: c.自子 || 0, 自: c.自 || 0, 封: c.封 || [], 首: c.首 || "" };
        }
        try { files.ensureDir(账本目录() + "/x"); } catch (eD) {}
        files.write(账本路径(s.根, s.回), JSON.stringify({ 根: s.根, 回: s.回, 刻: s.刻, 夹: 夹2 }), "utf-8");
    } catch (e) { try { 记日志("存账本失败：" + e); } catch (x) {} }
}
function 读账本(根, 回) {
    try {
        var t = files.read(账本路径(根, 回));
        if (!t) return null;
        var o = JSON.parse(t);
        if (!o || o.根 !== 根 || (!!o.回) !== !!回 || !o.夹 || !o.夹[根]) return null;
        return { 根: 根, 回: !!回, 刻: o.刻 || 0, 夹: o.夹, 序: [], 索引: {} };
    } catch (e) { return null; }
}
function 账本同(a, b) {
    if (!a || !b || !a.夹 || !b.夹) return false;
    var ka = 0, kb = 0, k;
    for (k in a.夹) ka++;
    for (k in b.夹) kb++;
    if (ka !== kb) return false;
    for (k in b.夹) {
        var x = a.夹[k], y = b.夹[k];
        if (!x || !y) return false;
        if (x.总 !== y.总 || x.未 !== y.未 || x.自子 !== y.自子) return false;
        if ((x.封 || []).join("|") !== (y.封 || []).join("|")) return false;
        if ((x.子 || []).length !== (y.子 || []).length) return false;
    }
    // v4.60：顺序也算变化——排序位调整/整理时间只改名不增减，旧比法认为"没变"不重铺，缩略图就停在旧顺序
    var 序a = a.序, 序b = b.序;
    // v5.09：两边都有序才比序——盘上账本不存序、脏补还会清空旧序；旧序为空就判"不同"＝每次进软件、每次操作后台补完账都必白铺一遍
    //   旧序为空时界面本来就是按扫盘新序铺的（脏补丢序→渲染回退扫盘），只比夹结构/键集/计数/封面就够判有没有真变化
    if (序a && 序a.length && 序b && 序b.length) {
        if (序a.length !== 序b.length) return false;
        for (var q = 0; q < 序b.length; q++) {
            var ga = 序a[q], gb = 序b[q];
            if (!ga || !gb || String(ga.夹) !== String(gb.夹)) return false;
            var ta = ga.图 || [], tb = gb.图 || [];
            if (ta.length !== tb.length) return false;
            if (ta.length) {
                var ma = Math.floor(ta.length / 2);
                if (String(ta[0]) !== String(tb[0])
                    || String(ta[ma]) !== String(tb[ma])
                    || String(ta[ta.length - 1]) !== String(tb[tb.length - 1])) return false;
            }
        }
    }
    return true;
}
function 要快照(根, 回, 回调) {
    if (typeof 回调 === "function") 快照等.push(回调);
    var 匹配 = 快照 && 快照.根 === 根 && 快照.回 === !!回;
    if (匹配 && !快照脏 && (Date.now() - 快照.刻) < 600000) {
        交快照();
        return 快照;
    }
    if (!快照建中) 建快照(根, 回);
    return 匹配 ? 快照 : null;   // v4.40：就算过期/脏了，也先把旧账本交出去，界面不等扫盘
}
function 建快照(根, 回) {
    快照建中 = true;
    var 令 = ++建快照令, 脏起 = 快照脏序 || 0;
    threads.start(function () {
        var t0 = Date.now(), 表 = {}, 序 = [], 索引 = {}, 夹数 = 0;
        try {
            (function 走(d) {
                var list = [];
                try { list = files.listDir(d); } catch (e) { return; }
                var 自图 = [], 子 = [];
                for (var i = 0; i < list.length; i++) {
                    var p = 拼路径(d, list[i]), isD = false;
                    try { isD = files.isDir(p); } catch (e) {}
                    if (isD) {
                        var n = 末段名(p);
                        if (n === 缩略图夹名 || n === 回收站名) continue;   // v4.65：回收站永远不算图库成员——不再混进文件夹列表、计数和封面
                        子.push(p);
                    } else if (是图片文件(p)) 自图.push(p);
                }
                子.sort(function (a, b) {
                    var ka = 夹前缀键(a), kb = 夹前缀键(b);
                    return ka > kb ? -1 : (ka < kb ? 1 : 0);
                });
                var 排 = [];
                try { 排 = 排序图片(自图); } catch (eS) { 排 = 自图; }
                if (排.length) { 索引[d] = 序.length; 序.push({ 夹: d, 图: 排 }); }
                var 总 = 排.length, 未 = 0;
                for (var w = 0; w < 排.length; w++) if (!/\.fox$/i.test(排[w])) 未++;
                for (var j = 0; j < 子.length; j++) {
                    走(子[j]);
                    var c = 表[子[j]];
                    if (c) { 总 += c.总; 未 += c.未; }
                }
                // v4.40：封面候选预先生成进账本——卡片渲染只读账本，不再逐夹 listDir 找封面
                var 自首 = "";
                if (自图.length) { var 自升 = 自图.slice().sort(); 自首 = 自升[0]; }
                var 有图升 = [];
                for (var j2 = 0; j2 < 子.length; j2++) {
                    var c2 = 表[子[j2]];
                    if (c2 && c2.总 > 0) 有图升.push({ p: 子[j2], k: 夹前缀键(子[j2]) });
                }
                有图升.sort(function (a, b) { return a.k < b.k ? -1 : (a.k > b.k ? 1 : 0); });
                var 代 = 自首;
                if (!代) for (var j3 = 0; j3 < 有图升.length; j3++) { var r0 = 表[有图升[j3].p].代; if (r0) { 代 = r0; break; } }
                var 封 = [];
                if (有图升.length) {
                    for (var j4 = 0; j4 < 有图升.length && 封.length < 4; j4++) { var r1 = 表[有图升[j4].p].代; if (r1) 封.push(r1); }
                    if (自图.length) { var 自升2 = 自图.slice().sort(); for (var j5 = 0; j5 < 自升2.length && 封.length < 4; j5++) 封.push(自升2[j5]); }
                }
                // v4.42：纯图夹（没有有图子夹）封=[] → 渲染按单张整图走；首图另存 首，渲染时免扫盘
                表[d] = { 图: 排, 子: 子, 总: 总, 未: 未, 自子: 子.length, 自: 排.length, 代: 代, 封: 封, 首: 自首 };
                夹数++;
            })(根);
        } catch (eB) {}
        var 新 = 表[根] ? { 根: 根, 回: !!回, 刻: Date.now(), 夹: 表, 序: 序, 索引: 索引 } : null;
        快照建中 = false;
        if (新 && 令 === 建快照令) {
            var 旧 = 快照;
            快照 = 新;
            快照脏 = ((快照脏序 || 0) !== 脏起);   // 建的过程中又有写操作 → 保持脏，下次再校验
            try { 夹计数账 = new Object(); } catch (eCC) {}   // 补账完成：只清计数缓存，不再标脏
            try { 存账本(新); } catch (eSV) {}
            try { 记日志("全树快照：" + 夹数 + " 个夹 / " + 序.length + " 个有图夹，耗时 " + (Date.now() - t0) + " ms"); } catch (e2) {}
            交快照();
            try {
                if (相册可见 && !账本同(旧, 新)) {
                    ui.run(function () {
                        try {
                            if (!相册可见) return;
                            if (相册锚 === null) 相册锚 = 相册取锚();
                            刷新相册();
                        } catch (eR) {}
                    });
                }
            } catch (eQ) {}
        } else {
            if (新) { try { 存账本(新); } catch (eSV2) {} }   // 不是最新令也留个账本，下次冷启动能用
            交快照();
        }
    });
}
function 交快照() {
    var 等 = 快照等; 快照等 = [];
    if (!等.length) return;
    ui.run(function () {
        for (var i = 0; i < 等.length; i++) { try { 等[i](快照); } catch (e) {} }
    });
}
var 平铺序列缓存 = null;
function 平铺夹序列() {
    var 根 = 设置.目录, 现 = Date.now();
    if (平铺序列缓存 && 平铺序列缓存.根 === 根 && (现 - 平铺序列缓存.时) < 60000) return 平铺序列缓存.表;
    // v3.28：有全树快照就直接用（后台早就算好了），不再在 UI 线程整树扫
    var 快 = (快照 && 快照.根 === 根 && !快照.回 && (现 - 快照.刻) < 600000) ? 快照 : null;
    if (快) {
        平铺序列缓存 = { 根: 根, 时: 现, 表: 快.序 };
        try { 记日志("平铺夹序列：直接用快照 " + 快.序.length + " 个有图夹（0 次扫盘）"); } catch (eK) {}
        return 快.序;
    }
    var t0 = Date.now(), 表 = [];
    (function 走(d) {
        var 图 = [];
        try { 图 = 排序图片(收集相册图(d, false)); } catch (e) { 图 = []; }   // 只收本层，子夹另行递归
        if (图.length) 表.push({ 夹: d, 图: 图 });
        var list = []; try { list = files.listDir(d); } catch (e) { return; }
        var 子 = [];
        for (var i = 0; i < list.length; i++) {
            var p = 拼路径(d, list[i]), isD = false;
            try { isD = files.isDir(p); } catch (e) {}
            if (!isD) continue;
            var n = 末段名(p);
            if (n === 回收站名 || n === 缩略图夹名) continue;
            子.push({ p: p, k: 夹前缀键(p) });
        }
        子.sort(function (a, b) { return a.k > b.k ? -1 : (a.k < b.k ? 1 : 0); });
        for (var j = 0; j < 子.length; j++) 走(子[j].p);
    })(根);
    平铺序列缓存 = { 根: 根, 时: 现, 表: 表 };
    try { 记日志("平铺夹序列：" + 表.length + " 个有图夹（DFS 先序），耗时 " + (Date.now() - t0) + " ms"); } catch (e2) {}
    return 表;
}
function 平铺下一夹(我夹) {
    var 根 = 设置.目录;
    if (快照 && 快照.根 === 根 && !快照.回 && (Date.now() - 快照.刻) < 600000) {   // v3.28：查表 O(1)
        var ix = 快照.索引[我夹];
        if (typeof ix === "number") return (ix + 1 < 快照.序.length) ? 快照.序[ix + 1] : null;
    }
    var 表 = 平铺夹序列();
    for (var i = 0; i < 表.length; i++) {
        if (表[i].夹 === 我夹) return (i + 1 < 表.length) ? 表[i + 1] : null;
    }
    return null;
}
function 平铺上一夹(我夹) {
    var 根 = 设置.目录;
    if (快照 && 快照.根 === 根 && !快照.回 && (Date.now() - 快照.刻) < 600000) {   // v3.28：查表 O(1)
        var ix = 快照.索引[我夹];
        if (typeof ix === "number") return (ix > 0) ? 快照.序[ix - 1] : null;
    }
    var 表 = 平铺夹序列();
    for (var i = 0; i < 表.length; i++) {
        if (表[i].夹 === 我夹) return (i > 0) ? 表[i - 1] : null;
    }
    return null;
}
function 看图本夹首(f) {
    for (var i = 0; i < 看图列表.length; i++) if (文件父夹(看图列表[i]) === f) return i;
    return -1;
}
function 看图本夹末(f) {
    var r = -1;
    for (var i = 0; i < 看图列表.length; i++) if (文件父夹(看图列表[i]) === f) r = i;
    return r;
}
function 看图下一张() {
    if (!看图列表.length) return;
    var i = 看图索引; if (i < 0) i = 0; if (i >= 看图列表.length) i = 看图列表.length - 1;
    var 我夹 = 文件父夹(看图列表[i]);
    var j = i + 1;
    try { 记日志("看图下一张：i=" + i + "/" + 看图列表.length + " 夹=" + 末段名(我夹) + " → j=" + j + " 模式=" + 设置.看图播完); } catch (e0) {}
    if (j < 看图列表.length && 文件父夹(看图列表[j]) === 我夹) { 看图显示(j); return; }
    if ((设置.看图播完 || "下一个") === "循环") {
        var k = 看图本夹首(我夹);
        看图显示(k >= 0 ? k : 0);
        return;
    }
    var 下一 = (相册收藏视图 || 相册回收视图) ? null : 平铺下一夹(我夹);
    if (下一) {
        try { 记日志("播完跳夹：" + 末段名(我夹) + " → " + 末段名(下一.夹) + "（" + 下一.图.length + " 张）"); } catch (e1) {}
        看图列表 = 下一.图.slice();
        看图显示(0);
        return;
    }
    // v3.28：表还没建好就异步等，绝不在这里同步扫整棵树（那是"最后一张卡很久"的根源）
    if (!(相册收藏视图 || 相册回收视图) && 快照建中) {
        try { toast("正在整理下一夹…"); } catch (eT0) {}
        var 我夹W = 我夹, 令W = 单图令牌;
        快照等.push(function () {
            try {
                if (令W !== 单图令牌) return;
                var ixW = (快照 && 快照.索引) ? 快照.索引[我夹W] : undefined;
                if (typeof ixW !== "number" || ixW + 1 >= 快照.序.length) { toast("已经是最后一张"); return; }
                var nxW = 快照.序[ixW + 1];
                记日志("播完跳夹（等表后跳）：" + 末段名(我夹W) + " → " + 末段名(nxW.夹));
                看图列表 = nxW.图.slice();
                看图显示(0);
            } catch (eW0) {}
        });
        return;
    }
    if (j < 看图列表.length) {
        看图显示(j);
    } else {
        toast("已经是最后一张");
    }
}
function 看图上一张() {
    if (!看图列表.length) return;
    var i = 看图索引; if (i < 0) i = 0; if (i >= 看图列表.length) i = 看图列表.length - 1;
    var 我夹 = 文件父夹(看图列表[i]);
    var j = i - 1;
    if (j >= 0 && 文件父夹(看图列表[j]) === 我夹) { 看图显示(j); return; }
    if ((设置.看图播完 || "下一个") === "循环") {
        var k = 看图本夹末(我夹);
        看图显示(k >= 0 ? k : 0);
        return;
    }
    var 上 = (相册收藏视图 || 相册回收视图) ? null : 平铺上一夹(我夹);
    if (上) {
        try { 记日志("往前跳夹：" + 末段名(我夹) + " → " + 末段名(上.夹) + "（" + 上.图.length + " 张）"); } catch (e2) {}
        看图列表 = 上.图.slice();
        看图显示(看图列表.length - 1);
        return;
    }
    if (!(相册收藏视图 || 相册回收视图) && 快照建中) {   // v3.28：同上，异步等表，不堵 UI
        try { toast("正在整理上一夹…"); } catch (eT1) {}
        var 我夹V = 我夹, 令V = 单图令牌;
        快照等.push(function () {
            try {
                if (令V !== 单图令牌) return;
                var ixV = (快照 && 快照.索引) ? 快照.索引[我夹V] : undefined;
                if (typeof ixV !== "number" || ixV < 1) { toast("已经是第一张"); return; }
                var pvV = 快照.序[ixV - 1];
                看图列表 = pvV.图.slice();
                看图显示(看图列表.length - 1);
            } catch (eV0) {}
        });
        return;
    }
    if (j >= 0) {
        看图显示(j);                 // 不在全树里 → 退回"列表上一条"
    } else {
        toast("已经是第一张");
    }
}
function 看图显示(i) {
    if (!看图列表.length) return;
    if (i < 0) { toast("已是第一张"); return; }
    if (i >= 看图列表.length) { toast("已是最后一张"); return; }
    看图索引 = i;
    var p = 看图列表[i];
    单图区释放(); 单图区路径 = p;
    try { 记日志("看图位置 " + (i + 1) + "/" + 看图列表.length + " 夹=" + 末段名(文件父夹(p)) + " 文件=" + 末段名(p).slice(0, 36)); } catch (e0) {}
    var 令 = ++单图令牌;
    ui.run(function () {
        if (令 !== 单图令牌) return;
        try { ui.singleInfo.setText("第 " + (i + 1) + " / " + 看图列表.length + " 张    " + 末段名(p)); } catch (e) {}
        刷新单图收藏钮();
    });
    if (单图Web模式) { 喂Web看图(p, 令); return; }
    threads.start(function () {
        try {
            var bmp = 解码看图(p);
            if (令 !== 单图令牌) return;
            if (bmp) ui.run(function () { if (令 === 单图令牌) 显示位图(bmp); });
            else 记日志("看图解码失败：" + p);
        } catch (e) {}
    });
}
// ===== v4.30：单图剪切（黄色最大化框，上下边长按拖动，覆盖原图） =====
var 裁剪模式 = false, 裁剪Y1 = 0, 裁剪Y2 = 0, 裁剪已挂 = false, 裁剪继承 = null;
var 裁剪本地继承 = null;   // v4.84：本地 ImageView 引擎进裁剪时也继承浏览缩放
var 裁剪按下Y = 0, 裁剪起Y = 0, 裁剪按下刻 = 0;
function 当前图视图() {
    try { if (前层 && ui.imgA.getDrawable()) return ui.imgA; } catch (e) {}
    try { if (ui.imgB.getDrawable()) return ui.imgB; } catch (e) {}
    try { if (ui.imgA.getDrawable()) return ui.imgA; } catch (e) {}
    return null;
}
function 裁剪布局() {
    try {
        var H = ui.cropLayer.getHeight();
        if (!H) return;
        var 顶 = 0, 底 = H;
        // v4.52：按钮改镂空悬浮，不再扣掉上下条高度——可选区域＝整张图
        if (底 - 顶 < 80) { 顶 = 0; 底 = H; }
        var 最小 = Math.round(48 * 密度());
        if (裁剪Y2 - 裁剪Y1 < 最小) 裁剪Y2 = 裁剪Y1 + 最小;
        if (裁剪Y1 < 顶) 裁剪Y1 = 顶;
        if (裁剪Y2 > 底) 裁剪Y2 = 底;
        if (裁剪Y2 - 裁剪Y1 < 最小) 裁剪Y1 = Math.max(顶, 裁剪Y2 - 最小);
        var 线 = Math.max(2, Math.round(3 * 密度()));
        var 把 = Math.round(34 * 密度());
        function 放(v, top, h) {
            try { var lp = v.getLayoutParams(); lp.topMargin = Math.round(top); lp.height = Math.max(0, Math.round(h)); v.setLayoutParams(lp); } catch (e) {}
        }
        放(ui.cropMaskT, 0, 裁剪Y1);
        放(ui.cropMaskB, 裁剪Y2, H - 裁剪Y2);
        放(ui.cropEdgeT, 裁剪Y1 - 线 / 2, 线);
        放(ui.cropEdgeB, 裁剪Y2 - 线 / 2, 线);
        放(ui.cropGrabT, Math.max(0, 裁剪Y1 - 把 / 2), 把);
        放(ui.cropGrabB, Math.min(H - 把, 裁剪Y2 - 把 / 2), 把);
    } catch (e) {}
}
function 裁剪套自动() {   // v4.58：自动模式——上下边自动贴住图片内容的上下沿，不留黑边
    try {
        var v = 当前图视图(); if (!v) return;
        var d = v.getDrawable(); if (!d) return;
        var vw = v.getWidth(), vh = v.getHeight(), dw = d.getIntrinsicWidth(), dh = d.getIntrinsicHeight();
        if (!vw || !vh || !dw || !dh) return;
        var r = new android.graphics.RectF(0, 0, dw, dh);
        try { v.getImageMatrix().mapRect(r); } catch (e0) { return; }
        var H = 0; try { H = ui.cropLayer.getHeight(); } catch (e1) {}
        if (!H) H = vh;
        var 上 = Math.max(0, Math.round(r.top));
        var 下 = Math.min(H, Math.round(r.bottom));
        var 最小 = Math.round(48 * 密度());
        if (下 - 上 < 最小) { 上 = Math.max(0, Math.min(上, H - 最小)); 下 = Math.min(H, 上 + 最小); }
        裁剪Y1 = 上; 裁剪Y2 = 下;
        裁剪布局();
    } catch (e) {}
}
function 裁剪定比例(比) {
    try { 设置.裁剪比例 = 比; 存设置(); } catch (e) {}
    try { ui.cropRatio.setText("比例：" + 比); } catch (eR) {}
    try {
        var H = ui.cropLayer.getHeight(), W = ui.cropLayer.getWidth();
        if (!H || !W) return;
        var 顶 = 0, 底 = H;
        // v4.52：按钮改镂空悬浮，不再扣掉上下条高度——可选区域＝整张图
        if (底 - 顶 < 80) { 顶 = 0; 底 = H; }
        var 可用 = 底 - 顶;
        var 最小 = Math.round(48 * 密度());
        if (比 === "自动") { 裁剪套自动(); return; }   // v4.58：上下自动贴图片内容，不留黑边
        if (比 === "撑满") { 裁剪Y1 = 顶; 裁剪Y2 = 底; 裁剪布局(); return; }   // v4.57：撑满＝真正的整幅
        if (比 === "自由") {   // v4.57：自由＝记住上次手动调的上下位置（按比例存）
            var 上r = 设置.裁剪自由上, 下r = 设置.裁剪自由下;
            if (!(typeof 上r === "number" && 上r >= 0 && 上r < 0.95)) 上r = 0;
            if (!(typeof 下r === "number" && 下r <= 1 && 下r > 0.05)) 下r = 1;
            裁剪Y1 = 顶 + Math.round(可用 * 上r);
            裁剪Y2 = 顶 + Math.round(可用 * 下r);
            if (裁剪Y2 - 裁剪Y1 < 最小) { 裁剪Y1 = 顶; 裁剪Y2 = 底; }
            裁剪布局(); return;
        }
        var mm = String(比).match(/^(\d+):(\d+)$/);
        if (!mm) return;
        var h = Math.round(W * parseInt(mm[2], 10) / parseInt(mm[1], 10));
        if (h > 可用) h = 可用;
        if (h < 最小) h = 最小;
        裁剪Y1 = 顶 + Math.round((可用 - h) / 2);
        裁剪Y2 = 裁剪Y1 + h;
        裁剪布局();
    } catch (e) {}
}
function 挂裁剪拖() {
    function 挂把(v, 边) {
        try {
            v.setOnTouchListener(new JavaAdapter(android.view.View.OnTouchListener, {
                onTouch: function (vv, ev) {
                    var a = ev.getAction() & 255;
                    if (a === 0) {
                        裁剪按下Y = ev.getRawY();
                        裁剪起Y = (边 === "T" ? 裁剪Y1 : 裁剪Y2);
                        裁剪按下刻 = Date.now();
                        return true;
                    }
                    if (a === 2) {
                        if (Date.now() - 裁剪按下刻 < 180) return true;   // 长按约 0.18 秒后才允许拖
                        var dy = ev.getRawY() - 裁剪按下Y;
                        var H = ui.cropLayer.getHeight() || 1;
                        var 顶 = 0, 底 = H;
                        // v4.52：黄边把手也可拖到整屏上下边缘（按钮已悬浮，不再让位）
                        if (底 - 顶 < 80) { 顶 = 0; 底 = H; }
                        var 最小 = Math.round(48 * 密度());
                        if (边 === "T") 裁剪Y1 = Math.max(顶, Math.min(裁剪起Y + dy, 裁剪Y2 - 最小));
                        else 裁剪Y2 = Math.min(底, Math.max(裁剪起Y + dy, 裁剪Y1 + 最小));
                        // v4.34：手动拖边改比例 → 立刻变“自由”，并记住这次选择
                        try { if (设置.裁剪比例 !== "自由") { 设置.裁剪比例 = "自由"; 存设置(); ui.cropRatio.setText("比例：自由"); } } catch (eR) {}
                        裁剪布局();
                        return true;
                    }
                    if (a === 1 || a === 3) {   // v4.57：自由模式松手即记住这次调的上下位置（按比例）
                        try {
                            if (设置.裁剪比例 === "自由") {
                                var HH = ui.cropLayer.getHeight() || 1;
                                设置.裁剪自由上 = 裁剪Y1 / HH;
                                设置.裁剪自由下 = 裁剪Y2 / HH;
                                存设置();
                            }
                        } catch (eS2) {}
                        return true;
                    }
                    return true;
                }
            }));
        } catch (e) {}
    }
    挂把(ui.cropGrabT, "T");
    挂把(ui.cropGrabB, "B");
}
// v4.30：剪切层懒加载——第一次点“剪切”才现场创建，平时不建任何一个多余控件。
function 造裁剪层() {
    if (ui.cropLayer) return;
    try {
        var 密d = 密度();
        function dp(n) { return Math.round(n * 密d); }
        var 框 = new android.widget.FrameLayout(context);
        框.setLayoutParams(new android.widget.FrameLayout.LayoutParams(-1, -1));
        框.setVisibility(8);
        function 加View(bg, h, top) {
            var v = new android.view.View(context);
            try { if (bg) v.setBackgroundColor(bg); } catch (e) {}
            var lp = new android.widget.FrameLayout.LayoutParams(-1, h);
            lp.topMargin = top || 0;
            框.addView(v, lp);
            return v;
        }
        var 遮 = android.graphics.Color.argb(0x99, 0, 0, 0);
        var 黄 = android.graphics.Color.parseColor("#FFFFD54F");
        ui.cropMaskT = 加View(遮, 0, 0);
        ui.cropMaskB = 加View(遮, 0, 0);
        ui.cropEdgeT = 加View(黄, dp(3), 0);
        ui.cropEdgeB = 加View(黄, dp(3), 0);
        ui.cropGrabT = 加View(0, dp(34), 0);
        ui.cropGrabB = 加View(0, dp(34), 0);
        var 顶 = new android.widget.LinearLayout(context);
        顶.setOrientation(android.widget.LinearLayout.HORIZONTAL);
        顶.setGravity(android.view.Gravity.CENTER_VERTICAL);
        顶.setPadding(dp(4), dp(4), dp(4), dp(4));   // v4.52：不再压黑底条——按钮全部镂空悬浮，可选区域＝整张图
        var 取消 = new android.widget.TextView(context);
        取消.setText("取消"); 取消.setTextSize(14); 取消.setTextColor(android.graphics.Color.WHITE);
        取消.setPadding(dp(10), dp(10), dp(10), dp(10));
        取消.setBackgroundColor(android.graphics.Color.parseColor("#66444444"));
        取消.setClickable(true);
        取消.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, { onClick: function () { 退出裁剪(); } }));
        try {   // v5.03：顶部提示词已删，留一个空的弹簧位把按钮顶到右边
            var 弹 = new android.widget.TextView(context);
            弹.setText("");
            顶.addView(弹, new android.widget.LinearLayout.LayoutParams(0, -2, 1));
        } catch (eSp) {}
        var 保存 = new android.widget.TextView(context);
        保存.setText("替换"); 保存.setTextSize(14); 保存.setTextColor(android.graphics.Color.WHITE);
        保存.setPadding(dp(10), dp(10), dp(10), dp(10));
        保存.setBackgroundColor(android.graphics.Color.parseColor("#CC2E7D32"));
        保存.setClickable(true);
        保存.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, { onClick: function () { 裁剪保存(); } }));
        顶.addView(保存);
        var 另存钮 = new android.widget.TextView(context);   // v4.54：另存——继承排序号另起一张
        另存钮.setText("另存"); 另存钮.setTextSize(14); 另存钮.setTextColor(android.graphics.Color.WHITE);
        另存钮.setPadding(dp(10), dp(10), dp(10), dp(10));
        另存钮.setBackgroundColor(android.graphics.Color.parseColor("#CC1565C0"));
        另存钮.setClickable(true);
        另存钮.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, { onClick: function () { 裁剪保存(true); } }));
        顶.addView(另存钮);
        顶.addView(取消);   // v4.56：取消挪到最右边（提示 | 替换 | 另存 | 取消）
        ui.cropSaveAs = 另存钮;
        框.addView(顶, new android.widget.FrameLayout.LayoutParams(-1, -2, android.view.Gravity.TOP));
        ui.cropTopBar = 顶; ui.cropCancel = 取消; ui.cropSave = 保存;
        var 底 = new android.widget.LinearLayout(context);
        底.setOrientation(android.widget.LinearLayout.HORIZONTAL);
        底.setGravity(android.view.Gravity.CENTER_VERTICAL);
        底.setPadding(dp(4), dp(2), dp(4), dp(4));   // v4.52：底条也去黑底，按钮镂空悬浮
        var 比例 = new android.widget.TextView(context);
        比例.setText("比例：自由"); 比例.setTextSize(13); 比例.setTextColor(android.graphics.Color.parseColor("#FFD54F"));
        比例.setPadding(dp(9), dp(9), dp(9), dp(9));
        比例.setBackgroundColor(android.graphics.Color.parseColor("#66444444"));
        比例.setClickable(true);
        比例.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
            onClick: function () {
                var 比们 = ["自动", "撑满", "自由", "1:1", "4:3", "3:4", "16:9", "9:16", "2:3", "3:2"];
                try { dialogs.select("剪切比例（记住上次）", 比们, function (i) { if (i >= 0 && i < 比们.length) 裁剪定比例(比们[i]); }); } catch (e) {}
            }
        }));
        底.addView(比例);
        try {   // v5.03：底部提示词已删，只留弹簧位
            var 弹2 = new android.widget.TextView(context);
            弹2.setText("");
            底.addView(弹2, new android.widget.LinearLayout.LayoutParams(0, -2, 1));
        } catch (eSp2) {}
        框.addView(底, new android.widget.FrameLayout.LayoutParams(-1, -2, android.view.Gravity.BOTTOM));
        ui.cropRatioBar = 底; ui.cropRatio = 比例;
        ui.cropLayer = 框;
        try { ui.imgA.getParent().addView(框); } catch (e) {}
    } catch (e) { try { 记日志("造裁剪层失败：" + e); } catch (x) {} }
}
function 进入裁剪() {
    if (!本地看图) { toast("只在相册看图里可剪切"); return; }
    var p = 单图区路径 || (看图列表[看图索引] || "");
    if (!p) { toast("没有可剪切的图"); return; }
    var m = String(末段名(p)).toLowerCase().match(/\.([a-z0-9]+)$/);
    var e = m ? m[1] : "";
    if (!(e === "jpg" || e === "jpeg" || e === "png" || e === "webp" || e === "fox")) {
        toast("这个格式暂不支持剪切（支持 jpg/png/webp/fox）"); return;
    }
    if (!ui.cropLayer) 造裁剪层();
    if (!ui.cropLayer) { toast("剪切层创建失败"); return; }
    if (!裁剪已挂) { 裁剪已挂 = true; 挂裁剪拖(); }
    裁剪继承 = null;
    裁剪本地继承 = { 倍: 单图缩倍, x: 单图移X, y: 单图移Y, 有: (单图缩倍 > 1.02 || Math.abs(单图移X) > 2 || Math.abs(单图移Y) > 2) };   // v4.84：本地引擎也继承
    // v4.51：先把网页层当前图片的显示矩形问出来，进剪切后按它还原缩放/位置（浏览时调好的范围不白调）
    if (单图Web模式) {
        // v4.89：量框改成“量不到就重试”（最多约 1.2 秒）——刚滑到下一张/刚缩放时网页内核还没同步好，
        //   一次量不到就直接进裁剪，就会误判成“不继承”。重试后一般都能量到。
        var 已进 = false;
        var 进裁 = function () { if (已进) return; 已进 = true; try { 裁剪真进(p); } catch (e1) {} };
        var 量框 = function (试) {
            try {
                ui.单图web.evaluateJavascript(
                    // v4.55：元素框≠图像内容框（img 是整屏铺满 + object-fit:contain）——按 naturalWidth/Height 算真正的显示内容框
                    "(function(){var i=(typeof 活!=='undefined'&&活)?活:document.getElementById('big');if(!i)return '';var r=i.getBoundingClientRect();var d=window.devicePixelRatio||1;var nw=i.naturalWidth||0,nh=i.naturalHeight||0;if(!nw||!nh)return '';var sc=Math.min(r.width/nw,r.height/nh);var w=nw*sc,h=nh*sc;var cx=r.left+r.width/2,cy=r.top+r.height/2;return [(cx-w/2)*d,(cy-h/2)*d,w*d,h*d].join(',');})()",
                    new JavaAdapter(android.webkit.ValueCallback, {
                        onReceiveValue: function (v) {
                            var 成 = false;
                            try {
                                var t = String(v || "").replace(/^"|"$/g, "");
                                var a = t.split(",");
                                if (a.length === 4) {
                                    var x = parseFloat(a[0]), y = parseFloat(a[1]), w = parseFloat(a[2]), h = parseFloat(a[3]);
                                    if (w > 1 && h > 1) { 裁剪继承 = { x: x, y: y, w: w, h: h }; 成 = true; }
                                }
                            } catch (e0) {}
                            if (成 || 试 >= 8) { 进裁(); return; }
                            try { ui.单图web.postDelayed(function () { 量框(试 + 1); }, 150); } catch (e2) { 进裁(); }
                        }
                    }));
            } catch (eQ) { 进裁(); }
        };
        量框(0);
        return;
    }
    裁剪真进(p);
}
function 裁剪真进(p) {
    裁剪模式 = true;
    try { 单图Web开关(false); } catch (eW1) {}   // v4.50：相册看图默认走 WebView，截图必须切回本地 ImageView，否则"没有可剪切的图"
    try { ui.cropRatio.setText("比例：" + (设置.裁剪比例 || "自由")); } catch (eRT) {}
    单图缩倍 = 1; 单图移X = 0; 单图移Y = 0;
    try { 单图缩放复位(ui.imgA); 单图缩放复位(ui.imgB); } catch (eS) {}
    try { var v = 当前图视图(); if (v) 单图应用缩放(v); } catch (eA) {}
    try { ui.cropLayer.setVisibility(0); } catch (eL) {}
    try { ui.singleInfo.setVisibility(8); } catch (eSI) {}   // v5.08：剪切时藏掉顶部文件名，视野干净
    try { 收起单图浮层(); } catch (eH) {}
    try { ui.imgA.setImageDrawable(null); ui.imgB.setImageDrawable(null); } catch (eClr) {}   // v4.90：清旧图，免得等到上一张的尺寸
    try { 看图显示(看图索引); } catch (eRL) {}   // 重新按整图载入，保证取图坐标系是整张（不是放大用的分区底）
    // v4.51：位图落屏后，把浏览时的放大/位置还原过来 → 直接就能点保存；v4.58：自动模式也在这里等图再套框
    (function () {
        var jj = 裁剪继承; 裁剪继承 = null;
        var 本继 = 裁剪本地继承; 裁剪本地继承 = null;   // v4.84
        var 要自动 = (设置.裁剪比例 === "自动");
        if (!jj && !要自动 && !(本继 && 本继.有)) return;
        try {
            threads.start(function () {
                var ok = false;
                for (var t = 0; t < 40 && !ok; t++) {
                    try { sleep(100); } catch (e0) { return; }
                    ui.run(function () {
                        try {
                            var v2 = 当前图视图(); if (!v2) return;
                            var d2 = v2.getDrawable(); if (!d2) return;
                            var vw = v2.getWidth(), vh = v2.getHeight(), dw = d2.getIntrinsicWidth(), dh = d2.getIntrinsicHeight();
                            if (!vw || !vh || !dw || !dh) return;
                            if (jj) {
                                var s0 = Math.min(vw / dw, vh / dh);
                                var k1 = jj.w / (dw * s0), k2 = jj.h / (dh * s0);
                                var k = (k1 + k2) / 2;
                                if (!(k > 0.05) || k > 20) return;
                                单图缩倍 = k;
                                单图移X = (jj.x + jj.w / 2) - vw / 2;
                                单图移Y = (jj.y + jj.h / 2) - vh / 2;
                                单图应用缩放(v2);
                            } else if (本继 && 本继.有) {
                                单图缩倍 = 本继.倍;   // v4.84：网页内核量不到尺寸时，用本地记下的缩放/位移直接还原
                                单图移X = 本继.x;
                                单图移Y = 本继.y;
                                单图应用缩放(v2);
                            }
                            if (要自动) 裁剪套自动();
                            ok = true;
                        } catch (e1) {}
                    });
                }
                if (!ok) { try { 记日志("裁剪继承：等整图落屏超时（4 秒），这次没套上缩放"); } catch (eG) {} }
            });
        } catch (e2) {}
    })();
    try {
        ui.cropLayer.post(function () {
            try {
                var 比 = 设置.裁剪比例 || "自由";
                裁剪定比例(比);   // v4.57：撑满/自由/固定比例统一走这里；自由会恢复上次记住的位置
            } catch (e) {}
        });
    } catch (eP) {}
    try { 记日志("进入剪切：比例=" + (设置.裁剪比例 || "自由") + " 文件=" + 末段名(p)); } catch (eG) {}
}
function 退出裁剪() {
    裁剪模式 = false;
    try { ui.cropLayer.setVisibility(8); } catch (e) {}
    try { ui.singleInfo.setVisibility(0); } catch (eSI2) {}   // v5.08：退出剪切恢复顶部文件名
    try { 应用单图按钮布局(); } catch (e2) {}
    try { var v = 当前图视图(); if (v) 单图应用缩放(v); } catch (e3) {}
    // v4.50：恢复 WebView 看图模式，并让它重新载入当前这张
    try { 单图Web开关(true); } catch (eW2) {}
    try { 看图显示(看图索引); } catch (e4) {}
}
function 另存目标(p) {   // v4.54：另存命名——继承排序号，后 6 位每次 +2000；爆表或撞名则完全继承排序号、名字后加流水号兜底
    try {
        var 名 = 末段名(p), 目录 = String(p).replace(/\/[^\/]*$/, "");
        var m = 名.match(/^(\d{12})([_-])(\d{6})([_-])(.+)$/);
        if (m) {
            var 原号 = parseInt(m[3], 10);
            for (var n = 1; n <= 400; n++) {
                var 新号 = 原号 + 2000 * n;
                if (新号 > 999999) break;
                var 新名 = m[1] + m[2] + ("000000" + 新号).slice(-6) + m[4] + m[5];
                var q = 目录 + "/" + 新名;
                if (!files.exists(q)) return q;
            }
            var 前缀 = m[1] + m[2] + m[3] + m[4], 基 = m[5];
            var 点 = 基.lastIndexOf(".");
            var 主 = 点 >= 0 ? 基.substring(0, 点) : 基, 扩名 = 点 >= 0 ? 基.substring(点) : "";
            for (var k = 2; k <= 999; k++) {
                var q2 = 目录 + "/" + 前缀 + 主 + "_" + k + 扩名;
                if (!files.exists(q2)) return q2;
            }
            return "";
        }
        var 点2 = 名.lastIndexOf(".");
        var 主2 = 点2 >= 0 ? 名.substring(0, 点2) : 名, 扩2 = 点2 >= 0 ? 名.substring(点2) : "";
        for (var k2 = 2; k2 <= 999; k2++) {
            var q3 = 目录 + "/" + 主2 + "_剪" + k2 + 扩2;
            if (!files.exists(q3)) return q3;
        }
        return "";
    } catch (e) { return ""; }
}
function 裁剪保存(另存) {
    if (!裁剪模式) return;
    var p = 单图区路径 || (看图列表[看图索引] || "");
    if (!p) { toast("找不到原图路径"); return; }
    var v = 当前图视图();
    if (!v) { toast("没有可剪切的图"); return; }
    var d = null; try { d = v.getDrawable(); } catch (e) {}
    if (!d) { toast("图还没加载好"); return; }
    var W = v.getWidth(), H = v.getHeight(), dw = d.getIntrinsicWidth(), dh = d.getIntrinsicHeight();
    if (!W || !H || !dw || !dh) { toast("图像尺寸异常"); return; }
    try { if (单图区底信息) { 看图显示(看图索引); toast("正在准备整张原图，请稍后再点保存"); return; } } catch (eZ) {}
    var 逆 = new android.graphics.Matrix();
    try { if (!v.getImageMatrix().invert(逆)) { toast("取图坐标失败"); return; } } catch (e) { toast("取图坐标失败"); return; }
    var rf = new android.graphics.RectF(0, 裁剪Y1, W, 裁剪Y2);
    try { 逆.mapRect(rf); } catch (e) { toast("取图坐标失败"); return; }
    if (rf.left < 0) rf.left = 0;
    if (rf.top < 0) rf.top = 0;
    if (rf.right > dw) rf.right = dw;
    if (rf.bottom > dh) rf.bottom = dh;
    if (rf.right - rf.left < 4 || rf.bottom - rf.top < 4) { toast("选区太小"); return; }
    var 原始 = null;
    try { 原始 = files.readBytes(p); } catch (e) { 原始 = null; }
    if (!原始 || 原始.length <= 0) { toast("读原图失败"); return; }
    var 是密 = false;
    try { 是密 = 是FOX头(原始); } catch (eH) { 是密 = false; }
    var 字节 = 是密 ? 解密字节(原始) : 原始;
    if (!字节) { toast("读原图失败"); return; }
    var o = new android.graphics.BitmapFactory.Options(); o.inJustDecodeBounds = true;
    try { android.graphics.BitmapFactory.decodeByteArray(字节, 0, 字节.length, o); } catch (e) { toast("读原图失败"); return; }
    var s = 1, 最长 = Math.max(o.outWidth || 0, o.outHeight || 0);
    while (最长 / s > 2560) s *= 2;   // v4.30：剪切解码限最长边 2560，手机显示足够，避免大图爆堆
    var o2 = new android.graphics.BitmapFactory.Options(); o2.inSampleSize = s;
    var 原图 = null;
    try { 原图 = android.graphics.BitmapFactory.decodeByteArray(字节, 0, 字节.length, o2); } catch (e) { 原图 = null; }
    if (!原图) { toast("解码原图失败"); return; }
    var sx = 原图.getWidth() / dw, sy = 原图.getHeight() / dh;
    var x = Math.max(0, Math.round(rf.left * sx)), y = Math.max(0, Math.round(rf.top * sy));
    var cw = Math.max(1, Math.min(原图.getWidth() - x, Math.round((rf.right - rf.left) * sx)));
    var ch = Math.max(1, Math.min(原图.getHeight() - y, Math.round((rf.bottom - rf.top) * sy)));
    var 裁图 = null;
    try { 裁图 = android.graphics.Bitmap.createBitmap(原图, x, y, cw, ch); } catch (e) { 裁图 = null; }
    if (!裁图) { toast("裁剪失败"); try { 原图.recycle(); } catch (e) {} return; }
    var 名 = 末段名(p), 点 = 名.lastIndexOf(".");
    var 扩 = 点 >= 0 ? 名.substring(点 + 1).toLowerCase() : "";
    var 出 = null;
    try {
        var bos = new java.io.ByteArrayOutputStream();
        var fmt = android.graphics.Bitmap.CompressFormat.JPEG;
        if (扩 === "png") fmt = android.graphics.Bitmap.CompressFormat.PNG;
        else if (扩 === "webp") { try { fmt = android.graphics.Bitmap.CompressFormat.WEBP; } catch (eW) { fmt = android.graphics.Bitmap.CompressFormat.JPEG; } }
        else if (扩 === "fox") {
            try { if (字节.length > 8 && 字节[0] === 0x89 && 字节[1] === 0x50) fmt = android.graphics.Bitmap.CompressFormat.PNG; } catch (eM) {}
        }
        裁图.compress(fmt, 92, bos);
        出 = bos.toByteArray();
        bos.close();
    } catch (eC) { toast("编码失败：" + eC); try { 裁图.recycle(); 原图.recycle(); } catch (e) {} return; }
    if (!出 || 出.length <= 0) { toast("编码结果为空"); try { 裁图.recycle(); 原图.recycle(); } catch (e) {} return; }
    var 目标 = p;
    if (另存) {
        目标 = 另存目标(p);
        if (!目标) { toast("另存失败：找不到可用的新名字"); try { 裁图.recycle(); 原图.recycle(); } catch (eR0) {} return; }
    }
    var ok = false;
    try {
        if (扩 === "fox" && 是密) ok = 落盘加密图(目标, 出);
        else { files.writeBytes(目标, 出); ok = true; }
    } catch (eW2) { ok = false; }
    try { 裁图.recycle(); } catch (e1) {}
    try { 原图.recycle(); } catch (e2) {}
    if (!ok) { toast(另存 ? "另存失败" : "写回原图失败"); return; }
    if (另存) {
        threads.start(function () { try { 核_记增(核_字节SHA256(出) + "-" + 出.length, 相对路径(目标), 出.length, new java.io.File(目标).lastModified()); } catch (eDzS) { } });   // ★ 差异账：另存＝增（v5.33 后台算不卡UI）
        账本脏补();   // 新增一张 → 立即补账
        退出裁剪();
        try { 看图显示(看图索引); } catch (e3b) {}
        try { 刷新相册(); } catch (e4b) {}
        toast("已另存：" + 末段名(目标));
        try { 记日志("剪切另存：" + 末段名(p) + " → " + 末段名(目标) + " · " + cw + "x" + ch); } catch (e5b) {}
    } else {
        try { 释放相册位图(p); } catch (eR) {}
        threads.start(function () {   // ★ 差异账：替换＝删旧代号＋增新代号（v5.33 全后台：SHA＋读流水账查引用都不占UI线程，截图零卡顿）
            try {
                var 相T = 相对路径(p), 旧代T = "";
                try {
                    var 现账T = 核_现行账();
                    if (现账T) for (var qi = 0; qi < 现账T["清单"].length; qi++) {
                        if (现账T["清单"][qi]["文件名"] === 相T && 现账T["清单"][qi]["类型"] === "文件") { 旧代T = String(现账T["清单"][qi]["终身代号"] || ""); break; }
                    }
                } catch (eQ1) { }
                var 新代T = 核_字节SHA256(出) + "-" + 出.length;   // 出＝明文字节，内容ID明文口径
                if (新代T !== 旧代T) {
                    if (旧代T) 核_删判(旧代T, 相T);
                    核_记增(新代T, 相T, 出.length, new java.io.File(目标).lastModified());
                }
            } catch (eDzT) { }
        });
        退出裁剪();
        try { 看图显示(看图索引); } catch (e3) {}
        try { 刷新相册(); } catch (e4) {}
        toast("已剪切并替换原图");
        try { 记日志("剪切替换：" + 末段名(p) + " → " + cw + "x" + ch + "（" + 扩 + "）"); } catch (e5) {}
    }
}
function 相对路径(p) {
    var s = String(p);
    var 根 = String(设置.目录 || "").replace(/\/+$/, "");
    if (根 && s.indexOf(根 + "/") === 0) return s.substring(根.length + 1);
    return s;
}
function 绝对路径(rel) {
    var s = String(rel);
    if (s.charAt(0) === "/") return s;
    return String(设置.目录 || "").replace(/\/+$/, "") + "/" + s;
}
// 收藏键：合规名 → 文件名；否则 → 相对路径
function 收藏键(p) {
    var nm = "";
    try { nm = 末段名(p); } catch (e) { nm = String(p).replace(/^.*\//, ""); }
    return 是合规名(nm) ? nm : 相对路径(p);
}
function 收藏项是名(s) { return String(s).indexOf("/") < 0; }

var 收藏名索引 = null, 收藏名索引时 = 0, 收藏补扫中 = false, 收藏补扫上次 = 0;
function 清收藏索引() { 收藏名索引 = null; 收藏名索引时 = 0; }
function 收藏索引新鲜() { return !!收藏名索引 && (Date.now() - 收藏名索引时 < 1800000); }

// 一项收藏 → 绝对路径（找不到＝null）
function 收藏解析项(s) {
    try {
        var k = String(s);
        if (!收藏项是名(k)) {                      // 路径型（老图）
            var p = 绝对路径(k);
            return files.exists(p) ? p : null;
        }
        if (!收藏索引新鲜()) return null;          // 名字型：要等索引
        var hit = 收藏名索引[k];
        if (!hit || !hit.length) return null;
        var best = hit[0];
        for (var i = 1; i < hit.length; i++) if (String(hit[i]).length < String(best).length) best = hit[i];
        var full = 绝对路径(best);
        if (files.exists(full)) return full;
        清收藏索引();                               // 索引过期（删了/改名了）→ 让下次重扫
        return null;
    } catch (e) { return null; }
}

function 补扫收藏名(强制) {
    try {
        if (收藏补扫中) return;
        if (!强制 && 收藏索引新鲜()) return;
        if (!强制 && Date.now() - 收藏补扫上次 < 10000) return;   // 10 秒内别反复扫
        var 表 = 设置.本地收藏 || [], 名表 = {}, 缺 = 0;
        for (var i = 0; i < 表.length; i++) {
            if (收藏项是名(表[i])) { 名表[String(表[i])] = 1; 缺++; }
        }
        if (!缺) { 收藏名索引 = {}; 收藏名索引时 = Date.now(); return; }
        var 根 = String(设置.目录 || "").replace(/\/+$/, "");
        if (!根) return;
        收藏补扫中 = true; 收藏补扫上次 = Date.now();
        记日志("收藏索引：开始按文件名扫库（缺 " + 缺 + " 个）");
        threads.start(function () {
            try {
                var 命中 = {};
                function 扫(p, r, 深) {
                    if (深 > 9) return;
                    var ls = null;
                    try { ls = files.listDir(p); } catch (e) { return; }
                    for (var j = 0; j < ls.length; j++) {
                        var n = String(ls[j]);
                        if (n === 回收站名 || n === "_缩略图镜像" || n === "_临时") continue;
                        var full = p + "/" + n, rr = r ? (r + "/" + n) : n;
                        var isD = false;
                        try { isD = files.isDir(full); } catch (e) {}
                        if (isD) 扫(full, rr, 深 + 1);
                        else if (名表[n]) { if (!命中[n]) 命中[n] = []; 命中[n].push(rr); }
                    }
                }
                扫(根, "", 0);
                收藏名索引 = 命中; 收藏名索引时 = Date.now();
                var 到 = 0; for (var q in 命中) 到++;
                记日志("收藏索引：按文件名扫到 " + 到 + " / " + 缺 + " 个");
                ui.run(function () { try { if (相册收藏视图) 刷新相册(); } catch (e) {} });
            } catch (e) { 记日志("收藏索引异常：" + e); }
            finally { 收藏补扫中 = false; }
        });
    } catch (e) {}
}

function 是本地收藏(p) { try { return 设置.本地收藏.indexOf(收藏键(p)) >= 0; } catch (e) { return false; } }
function 切换本地收藏(p) {   // 返回 true＝现在已收藏
    var k = 收藏键(p), i = 设置.本地收藏.indexOf(k);
    if (i >= 0) {
        设置.本地收藏.splice(i, 1);
        if (收藏项是名(k) && 收藏名索引 && 收藏名索引[k]) delete 收藏名索引[k];
    } else {
        设置.本地收藏.push(k);
        if (收藏项是名(k) && 收藏索引新鲜()) {
            var rel = 相对路径(p);
            if (!收藏名索引[k]) 收藏名索引[k] = [];
            if (收藏名索引[k].indexOf(rel) < 0) 收藏名索引[k].push(rel);
        }
    }
    存设置();
    return i < 0;
}
function 收藏改名(旧p, 新p) {
    try {
        var 收 = 设置.本地收藏 || [], 旧键 = 收藏键(旧p), 新键 = 收藏键(新p);
        var i = 收.indexOf(旧键);
        if (i < 0) {
            var 旧路 = 相对路径(旧p);
            i = 收.indexOf(旧路);
            if (i >= 0) 旧键 = 旧路;
        }
        if (i < 0) return false;
        if (旧键 === 新键) return true;
        var j = 收.indexOf(新键);
        if (j >= 0 && j !== i) 收.splice(i, 1); else 收[i] = 新键;
        清收藏索引();
        return true;
    } catch (e) { return false; }
}
function 有效收藏数() { return 收藏文件表().length; }
function 收藏文件表() {
    var out = [], 表 = 设置.本地收藏 || [], 缺 = false;
    for (var i = 0; i < 表.length; i++) {
        try {
            var p = 收藏解析项(表[i]);
            if (p && 是图片文件(p)) out.push(p);
            else if (收藏项是名(表[i])) 缺 = true;   // 名键没解析到 → 需要扫一遍
        } catch (e) {}
    }
    if (缺) 补扫收藏名();
    return out;
}
function 迁移收藏为名键() {
    try {
        var 收 = 设置.本地收藏 || [], out = [], 见 = {}, 改 = 0;
        for (var i = 0; i < 收.length; i++) {
            var s = String(收[i]);
            if (s.indexOf("/") >= 0) {
                var nm = s.substring(s.lastIndexOf("/") + 1);
                if (是合规名(nm)) { s = nm; 改++; }
            }
            if (见[s]) { 改++; continue; }
            见[s] = 1; out.push(s);
        }
        if (改) {
            设置.本地收藏 = out; 存设置(); 清收藏索引();
            记日志("收藏已转成【按文件名】：改 " + 改 + " 条，现共 " + out.length + " 条");
        }
    } catch (e) { try { 记日志("收藏迁移异常：" + e); } catch (x) {} }
}
var 收藏自愈上次 = 0;
function 收藏自愈(强制) {
    try {
        if (!强制 && Date.now() - 收藏自愈上次 < 60000) return;
        var 收 = 设置.本地收藏 || [];
        if (!收.length) return;
        var 待 = [], 名表 = {};
        for (var i = 0; i < 收.length; i++) {
            var rel = String(收[i]);
            if (收藏项是名(rel)) continue;
            try { if (files.exists(绝对路径(rel))) continue; } catch (e) { continue; }
            var nm = rel.substring(rel.lastIndexOf("/") + 1);
            待.push(rel); 名表[nm] = 1;
        }
        if (!待.length) return;
        收藏自愈上次 = Date.now();
        threads.start(function () {
            try {
                var 命中 = {};   // 文件名 -> [相对路径...]
                var 根 = String(设置.目录 || "").replace(/\/+$/, "");
                if (!根) return;
                function 扫(p, r, 深) {
                    if (深 > 9) return;
                    var ls = null;
                    try { ls = files.listDir(p); } catch (e) { return; }
                    for (var i = 0; i < ls.length; i++) {
                        var n = String(ls[i]);
                        if (n === 回收站名 || n === "_缩略图镜像" || n === "_临时") continue;   // 别把删掉的/缓存当成真图
                        var full = p + "/" + n, rr = r ? (r + "/" + n) : n;
                        var isD = false;
                        try { isD = files.isDir(full); } catch (e) {}
                        if (isD) { 扫(full, rr, 深 + 1); }
                        else if (名表[n]) {
                            if (!命中[n]) 命中[n] = [];
                            命中[n].push(rr);
                        }
                    }
                }
                扫(根, "", 0);
                var 改 = 0;
                for (var k = 0; k < 待.length; k++) {
                    var old = 待[k], nm2 = old.substring(old.lastIndexOf("/") + 1);
                    var hit = 命中[nm2] || [];
                    if (hit.length !== 1) continue;                  // 重名/没找到 → 不猜
                    var idx = 设置.本地收藏.indexOf(old);
                    if (idx < 0) continue;
                    var 新键 = 是合规名(nm2) ? nm2 : hit[0];
                    if (设置.本地收藏.indexOf(新键) >= 0) { 设置.本地收藏.splice(idx, 1); continue; }
                    设置.本地收藏[idx] = 新键; 改++;
                }
                if (改 > 0) {
                    存设置();
                    记日志("收藏自愈：按文件名找回 " + 改 + " 条（原失效 " + 待.length + " 条）");
                    ui.run(function () { try { toast("收藏已自动找回 " + 改 + " 张"); } catch (e) {} });
                    ui.run(function () { try { 刷新相册(); } catch (e) {} });
                }
            } catch (e) { 记日志("收藏自愈异常：" + e); }
        });
    } catch (e) {}
}

var 回收站名 = "_回收站";
function 回收站根() { return String(设置.目录 || "").replace(/\/+$/, "") + "/" + 回收站名; }
function 是回收路径(p) { return String(p).indexOf(回收站根() + "/") === 0; }
function 新建回收批() {
    var 基 = 回收站根();
    try { files.ensureDir(基 + "/"); } catch (e) {}
    var ts = 时间戳12(new java.util.Date());
    var p = 基 + "/" + ts + "_回收";
    for (var i = 1; i < 999 && files.exists(p); i++) p = 基 + "/" + ts + "_回收_" + i;
    try { files.ensureDir(p + "/"); } catch (e) {}
    return p;
}
function 移入回收站(p, 批) {
    if (!是图片文件(p)) return false;
    if (!批) 批 = 新建回收批();
    var rel = 相对路径(p);
    if (rel.charAt(0) === "/") rel = 末段名(p);            // 不在下载根下的（极少）→ 只留文件名
    var k = rel.lastIndexOf("/");
    var 子 = k >= 0 ? rel.substring(0, k) : "";
    var 目标目录 = 子 ? (批 + "/" + 子) : 批;
    try { files.ensureDir(目标目录 + "/"); } catch (e) {}
    var dst = 防覆盖(目标目录, 末段名(p));
    var 原字节 = null;
    try { 原字节 = files.readBytes(p); } catch (eRb) { 原字节 = null; }
    var 已加密 = false;
    try { 已加密 = !!(原字节 && 是FOX头(原字节)); } catch (eHd) { 已加密 = false; }
    if (!已加密) {   // v5.07：回收站不留明文——先加密落盘，再删原件
        if (!原字节) return false;
        try {
            if (落盘加密图(dst, 原字节)) {
                try { files.remove(p); } catch (eDl) {}
                账本脏补();
                查重遮蔽一个(rel);              // ★ 查重动态收缩：删一张当场登记，同组活口不足2张整组连坐
                核_账本撤行(rel);               // ★ 本地实时账同步撤行：删除也进实时账（老板令）
                记日志("回收站加密入库：" + 末段名(p));
                return true;
            }
        } catch (eEc) {}
        return false;
    }
    try { if (new java.io.File(p).renameTo(new java.io.File(dst))) { 账本脏补(); 查重遮蔽一个(rel); 核_账本撤行(rel); return true; } } catch (e) {}
    try {
        if (files.copy(p, dst)) { try { new java.io.File(p).delete(); } catch (e2) {} 账本脏补(); 查重遮蔽一个(rel); 核_账本撤行(rel); return true; }
    } catch (e) {}
    return false;
}
function 撤回文件(p) {
    var 根 = 回收站根() + "/";
    var s = String(p);
    if (s.indexOf(根) !== 0) return false;
    var 内 = s.substring(根.length);
    var k = 内.indexOf("/");
    if (k < 0) return false;                      // 直接躺在回收站根下的（不该有）
    var rel = 内.substring(k + 1);                // <原夹>/<文件> 或 <文件>
    var j = rel.lastIndexOf("/");
    var 子 = j >= 0 ? rel.substring(0, j) : "";
    var 目的目录 = String(设置.目录).replace(/\/+$/, "") + (子 ? "/" + 子 : "");
    try { files.ensureDir(目的目录 + "/"); } catch (e) {}
    var dst = 防覆盖(目的目录, 末段名(p));
    try { if (new java.io.File(p).renameTo(new java.io.File(dst))) { 夹计数清账(); return true; } } catch (e) {}
    try { if (搬一项图(p, dst)) { 夹计数清账(); return true; } } catch (e) {}   // v4.80：撤回也走"校验一致才删源"
    return false;
}
// 撤回完把空的批次夹/子夹清掉（只删空目录）
function 清理空目录(p) {
    var list = []; try { list = files.listDir(p); } catch (e) { return; }
    for (var i = 0; i < list.length; i++) {
        var q = 拼路径(p, list[i]), isD = false;
        try { isD = files.isDir(q); } catch (e) {}
        if (isD) 清理空目录(q);
    }
    try { if (files.listDir(p).length === 0) new java.io.File(p).delete(); } catch (e) {}
}
function 回收站张数() { return 数图(回收站根(), true); }
function 相册看回收站(强制开) {
    if (!相册可见) 打开相册();
    var 开 = (强制开 === true) ? true : !相册回收视图;
    相册回收视图 = 开;
    if (开) 相册收藏视图 = false;
    清展开();
    相册退出选择();
    刷新相册();
    记日志("回收站视图 → " + (相册回收视图 ? "开" : "关") + "（" + 回收站张数() + " 张）");
}
function 渲染回收站() {
    if (相册模式 === "文件夹") 渲染相册文件夹(回收站根(), "回收站：" + 回收站根());
    else 渲染相册平铺(回收站根(), true, "回收站 · 全部照片");
}
// 撤回多选中的图（按原结构搬回去）
function 相册撤回() {
    var 表 = 相册选中路径们();
    if (!表.length) { toast("先长按选中要撤回的图"); return; }
    threads.start(function () {
        var 成 = 0, 败 = 0, 批集 = {};
        var 根 = 回收站根() + "/";
        for (var i = 0; i < 表.length; i++) {
            var s = String(表[i]);
            if (s.indexOf(根) === 0) {
                var 内 = s.substring(根.length), k = 内.indexOf("/");
                if (k > 0) 批集[根 + 内.substring(0, k)] = true;
            }
            if (撤回文件(表[i])) 成++; else 败++;
        }
        for (var b in 批集) { try { 清理空目录(b); } catch (e) {} }
        记日志("回收站撤回：成功 " + 成 + " 张，失败 " + 败 + " 张");
        if (成) threads.start(function () { try { 触发同步("回收站撤回"); } catch (eT7) {} });
        ui.run(function () {
            toast("已撤回 " + 成 + " 张" + (败 ? "（失败 " + 败 + "）" : ""));
            相册退出选择();
            刷新相册();
        });
    });
}
function 撤回上次删除() {
    var s = 上次删除;
    if (!s) { toast("没有可撤回的删除"); return; }
    if (!可撤回上次删除()) { 上次删除 = null; 刷新相册选择条(); toast("超过 60 秒，撤回已失效"); return; }
    上次删除 = null;                 // 先清掉快照，防连点两次重复搬
    刷新相册选择条();
    threads.start(function () {
        var 表 = [];
        (function 收(d) {
            var L = []; try { L = files.listDir(d); } catch (e) { return; }
            for (var i = 0; i < L.length; i++) {
                var p = d + "/" + L[i], isD = false;
                try { isD = files.isDir(p); } catch (e) {}
                if (isD) 收(p); else if (是图片文件(p)) 表.push(p);
            }
        })(s.批);
        var 成 = 0, 败 = 0;
        for (var i = 0; i < 表.length; i++) { if (撤回文件(表[i])) 成++; else 败++; }
        try { 清理空目录(s.批); } catch (e) {}
        记日志("撤回上次删除：成功 " + 成 + " 张，失败 " + 败);
        if (成) threads.start(function () { try { 触发同步("撤回上次删除"); } catch (eT8) {} });
        ui.run(function () {
            相册退出选择();
            刷新相册();
            toast("已撤回 " + 成 + " 张" + (败 ? "（失败 " + 败 + "）" : ""));
        });
    });
}
// 递归真删一枝（回收站里用；不进回收站、不复制）
function 删整枝(p) {
    var L = []; try { L = files.listDir(p); } catch (e) { return; }
    for (var i = 0; i < L.length; i++) {
        var q = 拼路径(p, L[i]), isD = false;
        try { isD = files.isDir(q); } catch (e) {}
        if (isD) 删整枝(q); else { try { new java.io.File(q).delete(); } catch (e2) {} }
    }
    try { new java.io.File(p).delete(); } catch (e3) {}
}
function 回收站还原批(p) {
    dialogs.confirm("撤销删除（整批还原）",
        "把这一批的所有图按原结构搬回下载目录？", function (ok) {
            if (!ok) return;
            threads.start(function () {
                var 表 = [];
                (function 收(d) {
                    var L = []; try { L = files.listDir(d); } catch (e) { return; }
                    for (var i = 0; i < L.length; i++) {
                        var q = 拼路径(d, L[i]), isD = false;
                        try { isD = files.isDir(q); } catch (e) {}
                        if (isD) 收(q); else if (是图片文件(q)) 表.push(q);
                    }
                })(p);
                var 成 = 0, 败 = 0;
                for (var i = 0; i < 表.length; i++) { if (撤回文件(表[i])) 成++; else 败++; }
                try { 清理空目录(p); } catch (eC0) {}
                记日志("回收站还原整批：" + 末段名(p) + " 成 " + 成 + " 败 " + 败);
                if (成) threads.start(function () { try { 触发同步("回收站撤回"); } catch (eT) {} });   // 撤回后对账
                ui.run(function () {
                    toast("已还原 " + 成 + " 张" + (败 ? "（失败 " + 败 + "）" : ""));
                    相册退出选择();
                    刷新相册();
                });
            });
        });
}
function 回收站删批(p) {
    var n = 0; try { n = 数图(p, true); } catch (e) {}
    dialogs.confirm("彻底删除这一批",
        "把【" + 夹显名(末段名(p)) + "】的 " + n + " 张图彻底删除？\n（不可恢复，回收站里也没有了）", function (ok) {
            if (!ok) return;
            threads.start(function () {
                删整枝(p);
                夹计数清账();
                记日志("回收站彻底删除整批：" + 末段名(p));
                threads.start(function () { try { 触发同步("彻底删除"); } catch (eT2) {} });   // 云端对账（口径同图片彻底删除）
                ui.run(function () {
                    toast("已彻底删除");
                    相册退出选择();
                    刷新相册();
                });
            });
        });
}
function 回收站清空() {
    var 根 = 回收站根();
    var n = 0; try { n = 回收站张数(); } catch (e) {}
    if (n <= 0) { try { toast("回收站本来就是空的"); } catch (e2) {} return; }
    dialogs.confirm("清空整个回收站",
        "把回收站里全部批次（共 " + n + " 张图）彻底删除？\n（不可恢复）", function (ok) {
            if (!ok) return;
            threads.start(function () {
                var L = []; try { L = files.listDir(根); } catch (e) { L = []; }
                for (var i = 0; i < L.length; i++) {
                    var q = 拼路径(根, L[i]), isD = false;
                    try { isD = files.isDir(q); } catch (e3) {}
                    if (isD) 删整枝(q); else { try { new java.io.File(q).delete(); } catch (e4) {} }   // 散文件也清
                }
                夹计数清账();
                记日志("清空回收站：删 " + L.length + " 个批次、约 " + n + " 张");
                threads.start(function () { try { 触发同步("彻底删除"); } catch (eT3) {} });
                ui.run(function () {
                    toast("回收站已清空");
                    相册退出选择();
                    刷新相册();
                });
            });
        });
}
function 相册看收藏() {
    if (!相册可见) 打开相册();
    相册收藏视图 = !相册收藏视图;
    if (相册收藏视图) 相册回收视图 = false;
    清展开();
    相册退出选择();
    刷新相册();
    记日志("相册收藏视图 → " + (相册收藏视图 ? "开" : "关") + "（有效 " + 收藏文件表().length + " 张）");
}
function 单图收藏() {
    if (!(本地看图 && 看图列表.length)) return;
    var p = 看图列表[看图索引];
    if (!p) return;
    var on = 切换本地收藏(p);
    if (相册收藏视图) 看图有改动 = true;
    toast(on ? "已收藏（锚定文件名）" : "已取消收藏");
    刷新单图收藏钮();
    记日志("本地收藏：" + (on ? "+" : "-") + 相对路径(p));
}
function 单图删除() {
    if (!(本地看图 && 看图列表.length)) return;
    var p = 看图列表[看图索引];
    threads.start(function () {
        var ok = false, 回收 = 是回收路径(p);
        try {
            ok = dialogs.confirm(回收 ? "从回收站彻底删除这张？" : "删除这张图片？",
                末段名(p) + (回收 ? "\n（彻底删除，不可恢复）" : "\n（移入回收站，可在回收站撤回；会同时移出收藏）"));
        } catch (e) {}
        if (!ok) return;
        看图有改动 = true;
        删本地图文件(p);
        ui.run(function () {
            var k = 看图列表.indexOf(p);
            if (k >= 0) 看图列表.splice(k, 1);
            if (!看图列表.length) { toast("已删完最后一张，退出看图"); 退出单图(); return; }
            if (看图索引 >= 看图列表.length) 看图索引 = 看图列表.length - 1;
            看图显示(看图索引);
        });
    });
}
function 删本地图文件(p, 批) {
    var ok = false;
    if (是回收路径(p)) { try { ok = new java.io.File(p).delete(); } catch (e) {} }
    else ok = 移入回收站(p, 批);
    夹计数清账();
    try {
        var k = 收藏键(p), idx = 设置.本地收藏.indexOf(k);
        if (idx >= 0) { 设置.本地收藏.splice(idx, 1); 存设置(); }
    } catch (e) {}
    try { 释放相册位图(p); } catch (e) {}
    return ok;
}
function 相册进入选择(p) {
    if (剪贴板) { 刷新剪贴板条(); toast("先点「粘贴」或「放弃」，再做别的"); return; }   // v4.77：剪贴板待命时锁住其他动作
    if (夹选择模式) 夹退出选择();
    相册选择模式 = true;
    相册选中 = {}; 相册选序 = [];
    相册区间起 = null;   // v4.73：每次进入多选都从"没定起点"开始，防上次残留劫持
    if (p) { 相册选中[p] = true; 相册选序.push(p); }
    刷新相册选择显示();
    记日志("相册：进入多选");
}
function 相册退出选择() {
    相册选择模式 = false;
    相册排序模式 = false;
    相册选中 = {}; 相册选序 = [];
    相册区间起 = null;   // v4.66：退出多选清掉连选起点
    夹选择模式 = false; 夹排序模式 = false; 夹选中 = {}; 夹选序 = [];   // v4.68：图片/夹两组选择互斥，一起清干净
    try { ui.alSelBar.setVisibility(8); } catch (e) {}
    try { ui.fdSelBar.setVisibility(8); } catch (eFd) {}
    刷新相册圈外观();                              // v4.83：取消排序只撤「此前/此后」徽，不重铺、不跳屏
    try { 刷新夹卡外观(); } catch (eFd2) {}
}
function 相册选区间(a, b) {   // v4.66：把 a 到 b 之间（含两端）全部勾上，按列表顺序编号
    var 组 = 相册当前图组 || [], ia = -1, ib = -1;
    for (var i = 0; i < 组.length; i++) {
        if (组[i] === a) ia = i;
        if (组[i] === b) ib = i;
    }
    if (ia < 0 || ib < 0) {
        记日志("连选失败：组=" + 组.length + " 起点在组=" + ia + " 终点在组=" + ib);
        相册区间起 = null;
        try { toast("连选没成：起点或终点不在当前图组，已取消起点，请重新点「起」再选"); } catch (eT) {}
        刷新相册圈外观(); 刷新相册选择条();
        return false;
    }
    var 低 = Math.min(ia, ib), 高 = Math.max(ia, ib);
    for (var j = 低; j <= 高; j++) {
        var pp = 组[j];
        if (!相册选中[pp]) { 相册选中[pp] = true; 相册选序.push(pp); }
    }
    相册区间起 = null;
    记日志("连选：起" + ia + "→终" + ib + "，共 " + (高 - 低 + 1) + " 张（组 " + 组.length + " 张）");
    try { toast("已连选 " + (高 - 低 + 1) + " 张"); } catch (eT2) {}
    刷新相册圈外观(); 刷新相册选择条();
    return true;
}
function 相册切换选中(p) {
    if (相册区间起 && p && p !== 相册区间起 && 相册选中[相册区间起]) {   // v4.69：已点「起」→ 点哪张都以它为终点，中间全选
        相册选区间(相册区间起, p);   // v4.73：成功/失败都有提示，这一下不再落回单张勾选
        return;
    }
    if (相册选中[p]) {
        delete 相册选中[p];
        var k = 相册选序.indexOf(p); if (k >= 0) 相册选序.splice(k, 1);   // v3.74：取消勾选把它从顺序里摘掉
        if (相册区间起 === p) 相册区间起 = null;
    } else { 相册选中[p] = true; 相册选序.push(p); }                        // v3.74：先勾的排在前面
    刷新相册圈外观(); 刷新相册选择条();
}
function 相册选中数() { var n = 0; for (var k in 相册选中) if (相册选中[k]) n++; return n; }
// v3.93：球内文字画成半透明镂空（描边字）——字心透明，只描一圈半透明白边
function 镂空文(s) {
    try {
        var ss = new android.text.SpannableString(String(s));
        var span = new JavaAdapter(android.text.style.CharacterStyle, {
            updateDrawState: function (tp) {
                try {
                    tp.setStyle(android.graphics.Paint.Style.STROKE);
                    tp.setStrokeWidth(Math.max(2, Math.round(2.2 * (context.getResources().getDisplayMetrics().density || 1))));
                    tp.setColor(android.graphics.Color.argb(0xAA, 255, 255, 255));
                } catch (e) {}
            }
        });
        ss.setSpan(span, 0, ss.length, android.text.Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
        return ss;
    } catch (e) { return String(s); }
}
function 圈背景(选) {
    var d = new android.graphics.drawable.GradientDrawable();
    d.setShape(android.graphics.drawable.GradientDrawable.OVAL);
    if (选) { d.setColor(android.graphics.Color.argb(0xAA, 0x1F, 0xA5, 0x3C)); d.setStroke(2, android.graphics.Color.WHITE); }   // v3.93：选中态也半透明
    else { d.setStroke(3, android.graphics.Color.WHITE); }   // v3.94：未选中不要底纹，只留一个白圈，不遮原图
    return d;
}
function 此后背景() {
    var d = new android.graphics.drawable.GradientDrawable();
    d.setShape(android.graphics.drawable.GradientDrawable.RECTANGLE);
    try { d.setCornerRadius(Math.round(4 * (context.getResources().getDisplayMetrics().density || 1))); } catch (e) {}
    d.setColor(android.graphics.Color.argb(0xF0, 0x18, 0x18, 0x18));
    d.setStroke(2, android.graphics.Color.WHITE);
    return d;
}
function 此前背景() {
    var d = new android.graphics.drawable.GradientDrawable();
    d.setShape(android.graphics.drawable.GradientDrawable.RECTANGLE);
    try { d.setCornerRadius(Math.round(4 * (context.getResources().getDisplayMetrics().density || 1))); } catch (e) {}
    d.setColor(android.graphics.Color.argb(0xF0, 0x1F, 0xA5, 0x3C));
    d.setStroke(2, android.graphics.Color.WHITE);
    return d;
}
// v3.52：排序模式的第一张多一个「此前」徽（原来只有「此后」，第一张前面插不进去）
function 取或建此前徽(圈) {
    try {
        var box = 圈.getParent();
        if (!box) return null;
        for (var i = 0; i < box.getChildCount(); i++) {
            var v = box.getChildAt(i);
            try { if (v && v.getContentDescription && String(v.getContentDescription()) === "此前徽") return v; } catch (e0) {}
        }
        var 密 = context.getResources().getDisplayMetrics().density || 1;
        var bad = new android.widget.TextView(context);
        var lp = new android.widget.FrameLayout.LayoutParams(-2, Math.round(22 * 密));
        lp.gravity = android.view.Gravity.TOP | android.view.Gravity.LEFT;
        lp.leftMargin = Math.round(5 * 密); lp.topMargin = Math.round(5 * 密);
        bad.setLayoutParams(lp);
        bad.setPadding(Math.round(7 * 密), 0, Math.round(7 * 密), 0);
        bad.setTextSize(12);
        bad.setText("此前");
        bad.setTextColor(android.graphics.Color.WHITE);
        bad.setGravity(android.view.Gravity.CENTER);
        bad.setBackground(此前背景());
        bad.setContentDescription("此前徽");
        bad.setVisibility(8);
        box.addView(bad);
        return bad;
    } catch (e) { return null; }
}
// v4.66：连选起点「起」徽——右上角小圆，只有一张被选中且未定起点时出现；点它定起点
// v4.69：起徽分两态——未启用＝镂空白圈；已启用＝深色实底＋亮青描边；再点一次取消，回到逐张选
function 起徽背景(启) {
    var d = new android.graphics.drawable.GradientDrawable();
    d.setShape(android.graphics.drawable.GradientDrawable.OVAL);
    if (启) {
        d.setColor(android.graphics.Color.argb(0xE6, 0x00, 0x00, 0x00));   // v4.72：启用＝黑色底纹
        d.setStroke(2, android.graphics.Color.parseColor("#FF00E5FF"));   // 同时变色：亮青圈
    } else {
        d.setStroke(2, android.graphics.Color.WHITE);                     // v4.72：未启用＝纯镂空，不带任何底纹
    }
    return d;
}
function 取或建起徽(圈) {
    try {
        var box = 圈.getParent();
        if (!box) return null;
        for (var i = 0; i < box.getChildCount(); i++) {
            var v = box.getChildAt(i);
            try { if (v && v.getContentDescription && String(v.getContentDescription()) === "起徽") return v; } catch (e0) {}
        }
        var 密 = context.getResources().getDisplayMetrics().density || 1;
        var bad = new android.widget.TextView(context);
        var 边 = Math.round(21 * 密);   // 比主圈小一半
        var lp = new android.widget.FrameLayout.LayoutParams(边, 边);
        lp.gravity = android.view.Gravity.TOP | android.view.Gravity.RIGHT;
        lp.rightMargin = Math.round(5 * 密); lp.topMargin = Math.round(5 * 密);
        bad.setLayoutParams(lp);
        bad.setTextSize(10);
        bad.setText("起");
        bad.setTextColor(android.graphics.Color.WHITE);
        bad.setGravity(android.view.Gravity.CENTER);
        bad.setBackground(起徽背景(false));
        bad.setContentDescription("起徽");
        bad.setClickable(true);
        bad.setVisibility(8);
        box.addView(bad);
        return bad;
    } catch (e) { return null; }
}
function 刷起徽(圈, 路径) {
    try {
        var 徽 = 取或建起徽(圈);
        if (!徽) return;
        var 是起 = !!(相册区间起 && 相册区间起 === 路径);
        var 该显 = (!相册排序模式 && 相册选择模式 && 路径 && 相册选中[路径]
            && (是起 || 相册选中数() === 1));
        if (!该显) { 徽.setVisibility(8); return; }
        徽.setVisibility(0);
        try {   // v4.73：起徽视觉仍小，但点击热区向外扩 8dp，避免点不中
            if (String(徽.getTag() || "") !== "td") {
                徽.setTag("td");
                var 父 = 徽.getParent();
                if (父) 父.post(function () {
                    try {
                        var rc = new android.graphics.Rect();
                        徽.getHitRect(rc);
                        var 扩 = Math.round(8 * (context.getResources().getDisplayMetrics().density || 1));
                        rc.inset(-扩, -扩);
                        父.setTouchDelegate(new android.view.TouchDelegate(rc, 徽));
                    } catch (e0) {}
                });
            }
        } catch (eTD) {}
        徽.setBackground(起徽背景(是起));   // 未点＝半透黑底白圈；已点＝实黑底亮青边
        try { 徽.setTextColor(是起 ? android.graphics.Color.parseColor("#FF00E5FF") : android.graphics.Color.WHITE); } catch (eC) {}
        (function (p) {
            徽.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
                onClick: function (v) {
                    try {
                        if (相册区间起 === p) {
                            相册区间起 = null;   // 再点一次＝取消起点，回到逐张选
                        } else {
                            相册区间起 = p;
                        }
                        刷新相册圈外观(); 刷新相册选择条();
                        toast(相册区间起 ? "起点已定：再点任意一张＝连同中间全部选中（再点「起」取消）" : "已取消起点：回到逐张选");
                    } catch (e) {}
                }
            }));
        })(路径);
    } catch (e) {}
}
function 设格徽(tv, 选, 排序, 前路径, 号) {
    if (!tv) return;
    try {
        var 密 = context.getResources().getDisplayMetrics().density || 1;
        var 边 = Math.round(41 * 密);          // v3.93：33→41（再 +25%）
        var 此后边 = Math.round(22 * 密);       // 「此后」徽保持原样
        var lp = tv.getLayoutParams();
        if (!lp) return;
        var 号文 = 号 ? String(号) : "";
        var 态 = 排序 ? "S" : (选 ? ("1#" + 号文) : "0");   // v3.74：把勾选序号也编进状态，变了才重画
        var 旧态 = null;
        try { 旧态 = tv.getTag(); } catch (e0) {}
        if (旧态 === null || String(旧态) !== 态) {
            try { tv.setTag(态); } catch (e1) {}
            if (排序) {
                lp.width = -2; lp.height = 此后边;
                tv.setPadding(Math.round(7 * 密), 0, Math.round(7 * 密), 0);
                tv.setTextSize(12);
                tv.setText("此后");
                tv.setBackground(此后背景());
            } else {
                lp.width = 边; lp.height = 边;
                tv.setPadding(0, 0, 0, 0);
                tv.setTextSize(24);
                tv.setText(选 ? 镂空文(号文 ? 号文 : "✓") : "");
                tv.setBackground(圈背景(选));
            }
            tv.setTextColor(android.graphics.Color.WHITE);
            tv.setLayoutParams(lp);
        }
        tv.setVisibility(排序 ? 0 : (相册选择模式 ? 0 : 8));
        // 第一张：排序模式下再给一个「此前」，能插到最前面
        try {
            var 前 = 取或建此前徽(tv);
            if (前) {
                if (排序 && 前路径) {
                    前.setVisibility(0);
                    (function (目标p) {
                        前.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
                            onClick: function (v) { try { 相册执行插入(目标p, true); } catch (eI) { } }
                        }));
                    })(前路径);
                } else {
                    前.setVisibility(8);
                }
            }
        } catch (eP) {}
    } catch (e2) {}
}
function 相册建圈(g) {
    try {
        var 密 = context.getResources().getDisplayMetrics().density || 1;
        var 圈 = new android.widget.TextView(context);
        var 圈边 = Math.round(41 * 密);         // v3.93：33→41（再 +25%）
        var clp = new android.widget.FrameLayout.LayoutParams(圈边, 圈边);
        clp.gravity = android.view.Gravity.BOTTOM | android.view.Gravity.LEFT;
        clp.leftMargin = Math.round(5 * 密); clp.bottomMargin = Math.round(5 * 密);
        圈.setLayoutParams(clp);
        圈.setTextSize(24); 圈.setTextColor(android.graphics.Color.WHITE);
        圈.setGravity(android.view.Gravity.CENTER);
        圈.setVisibility(8);
        // v3.76：只有精确点这个圆圈才切换勾选（点图片本体＝看大图，不会误勾）
        圈.setClickable(true);
        (function (路径) {
            圈.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
                onClick: function (v) { try { if (相册排序模式) { 相册执行插入(路径); return; } 相册切换选中(路径); } catch (eC) { } }
            }));
        })(g.path);
        g.框.addView(圈);
        g.圈 = 圈;
    } catch (e) {}
}
function 刷新相册圈外观() {
    if (虚板表.length) {
        for (var bi = 0; bi < 虚板表.length; bi++) {
            var Bc = 虚板表[bi];
            for (var r in Bc.挂) {
                var cells = Bc.挂[r].cells;
                for (var c = 0; c < cells.length; c++) {
                    var cc = cells[c];
                    try {
                        var 选2 = cc.p ? !!相册选中[cc.p] : false;
                        var 合规2 = cc.p ? 是合规名(末段名(cc.p)) : false;
                        var 可前2 = (cc.p && 相册排序模式 && 相册当前图组 && 相册当前图组.length && 相册当前图组[0] === cc.p) ? cc.p : null;
                        设格徽(cc.圈, 选2, 相册排序模式 && 合规2 && !选2, 可前2, 选2 ? (相册选序.indexOf(cc.p) + 1) : 0);
                        if (选2) { try { cc.圈.bringToFront(); } catch (e0) {} }
                        刷起徽(cc.圈, cc.p);   // v4.66
                    } catch (e) {}
                }
            }
        }
        return;
    }
    for (var i = 0; i < 相册格.length; i++) {
        var g = 相册格[i];
        if (!g.圈) {
            if (!相册选择模式 && !相册排序模式) continue;
            相册建圈(g);
            if (!g.圈) continue;
        }
        try {
            var 选 = !!相册选中[g.path];
            var 合规3 = 是合规名(末段名(g.path));
            var 可前3 = (g.path && 相册排序模式 && 相册当前图组 && 相册当前图组.length && 相册当前图组[0] === g.path) ? g.path : null;
            设格徽(g.圈, 选, 相册排序模式 && 合规3 && !选, 可前3, 选 ? (相册选序.indexOf(g.path) + 1) : 0);
            if (选) { try { g.圈.bringToFront(); } catch (e0) {} }
            刷起徽(g.圈, g.path);   // v4.66
        } catch (e) {}
    }
}
function 可撤回上次删除() { return !!(上次删除 && (Date.now() - 上次删除.时) < 60000); }
function 刷新相册选择条() {
    try {
        ui.alSelBar.setVisibility(相册选择模式 ? 0 : 8);
        var 回收 = 相册回收视图;
        try { ui.asUndo.setVisibility(回收 ? 0 : 8); } catch (e) {}
        try { ui.asMk.setVisibility(回收 ? 8 : 0); } catch (e) {}
        try { ui.asSort.setVisibility(回收 ? 8 : 0); } catch (e) {}
        try { ui.asDel.setVisibility(回收 ? 8 : 0); } catch (e) {}
        var 可撤 = !回收 && 可撤回上次删除();
        try { ui.asUndoDel.setVisibility(可撤 ? 0 : 8); } catch (e) {}
        if (相册排序模式) ui.asInfo.setText("");   // v4.79：删掉长提示，避免被压成竖排撑高
        else if (相册选择模式 && 相册选中数() === 0 && 可撤) ui.asInfo.setText("已移入回收站 " + 上次删除.数 + " 张 · 60 秒内可撤回");
        else ui.asInfo.setText(相册选择模式 ? ("已选 " + 相册选中数() + " / " + 相册当前图组.length) : "");
    } catch (e) {}
}
function 刷新相册选择显示() { 刷新相册圈外观(); 刷新相册选择条(); }
function 相册选中路径们() {
    var out = [];
    for (var k in 相册选中) if (相册选中[k]) out.push(k);
    return out;
}
function 相册全选() {
    for (var i = 0; i < 相册当前图组.length; i++) 相册选中[相册当前图组[i]] = true;
    刷新相册选择显示();
}
function 夹进入选择(p) {
    if (剪贴板) {   // v4.77：剪贴板待命——长按夹＝把它选作粘贴目标，不做其他动作
        剪贴目标 = p;
        刷新剪贴板条();
        toast("目标＝「" + (夹显名(末段名(p)) || "根目录") + "」：点「粘贴」或「放弃」");
        return;
    }
    if (相册选择模式 || 相册排序模式) 相册退出选择();   // 与图片多选互斥
    夹选择模式 = true;
    夹选中 = {}; 夹选序 = [];
    if (p) { 夹选中[p] = true; 夹选序.push(p); }
    刷新夹卡外观(); 刷新夹选择条();
    记日志("相册：进入文件夹多选");
}
function 夹退出选择() {
    夹选择模式 = false;
    夹排序模式 = false;
    夹选中 = {}; 夹选序 = [];
    刷新夹卡外观(); 刷新夹选择条();   // v4.83：取消夹排序只撤徽，不重铺、不跳屏
}
function 夹切换选中(p) {
    if (夹选中[p]) { delete 夹选中[p]; var k = 夹选序.indexOf(p); if (k >= 0) 夹选序.splice(k, 1); }
    else { 夹选中[p] = true; 夹选序.push(p); }   // v4.68：先勾的排前面
    刷新夹卡外观(); 刷新夹选择条();
}
function 夹选中数() { var n = 0; for (var k in 夹选中) if (夹选中[k]) n++; return n; }
function 夹选中路径们() { var out = []; for (var k in 夹选中) if (夹选中[k]) out.push(k); return out; }
function 夹选中按序() {   // v4.68：按勾选先后，没记到的补在后面
    var 出 = [];
    for (var i = 0; i < 夹选序.length; i++) { var p = 夹选序[i]; if (夹选中[p] && 出.indexOf(p) < 0) 出.push(p); }
    var 余 = 夹选中路径们();
    for (var j = 0; j < 余.length; j++) if (出.indexOf(余[j]) < 0) 出.push(余[j]);
    return 出;
}
function 夹全选() {
    var 根 = String(设置.目录 || "").replace(/\/+$/, "");
    if (相册回收视图) { try { 根 = 回收站根(); } catch (e) {} }
    var 名 = []; try { 名 = files.listDir(根) || []; } catch (e) {}
    夹选中 = {}; 夹选序 = [];
    for (var i = 0; i < 名.length; i++) {
        var p = 拼路径(根, 名[i]);
        try {
            if (!files.isDir(p)) continue;
            var n0 = 末段名(p);
            if (n0 === 回收站名 || n0 === 缩略图夹名) continue;
            if (夹图计数(p).总 <= 0) continue;
        } catch (e2) { continue; }
        夹选中[p] = true; 夹选序.push(p);
    }
    刷新夹卡外观(); 刷新夹选择条();
}
// v4.68：文件夹排序位的「此后/此前」徽——外观复用图片那套矩形徽，挂在封面上
function 设夹徽(tv, 选, 排序, 路径) {
    if (!tv) return;
    try {
        var 密 = context.getResources().getDisplayMetrics().density || 1;
        var 圆 = Math.round(22 * 密);
        var lp = tv.getLayoutParams();
        if (!lp) return;
        var 态 = 排序 ? "S" : (选 ? "1" : "0");
        var 旧态 = null; try { 旧态 = tv.getTag(); } catch (e0) {}
        if (旧态 === null || String(旧态) !== 态) {
            try { tv.setTag(态); } catch (e1) {}
            if (排序) {
                lp.width = -2; lp.height = Math.round(22 * 密);
                tv.setPadding(Math.round(7 * 密), 0, Math.round(7 * 密), 0);
                tv.setTextSize(12);
                tv.setText("此后");
                tv.setBackground(此后背景());
            } else {
                lp.width = 圆; lp.height = 圆;
                tv.setPadding(0, 0, 0, 0);
                tv.setTextSize(13);
                tv.setText(选 ? "✓" : "");
                tv.setBackground(圈背景(选));
            }
            tv.setTextColor(android.graphics.Color.WHITE);
            tv.setGravity(android.view.Gravity.CENTER);
            tv.setLayoutParams(lp);
        }
        tv.setVisibility(夹选择模式 || 夹排序模式 ? 0 : 8);
        try { if (夹选择模式 || 夹排序模式) tv.bringToFront(); } catch (eBf) {}   // v4.88：勾选圈永远浮在封面之上
        if (排序) {
            (function (p) {
                tv.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
                    onClick: function (v) { try { 夹执行插入(p); } catch (eI) {} }
                }));
            })(路径);
        }
    } catch (e2) {}
}
function 取或建夹此前徽(封) {
    try {
        for (var i = 0; i < 封.getChildCount(); i++) {
            var v = 封.getChildAt(i);
            try { if (v && v.getContentDescription && String(v.getContentDescription()) === "夹此前徽") return v; } catch (e0) {}
        }
        var 密 = context.getResources().getDisplayMetrics().density || 1;
        var b = new android.widget.TextView(context);
        var lp = new android.widget.FrameLayout.LayoutParams(-2, Math.round(22 * 密));
        lp.gravity = android.view.Gravity.BOTTOM | android.view.Gravity.LEFT;
        lp.leftMargin = Math.round(5 * 密); lp.bottomMargin = Math.round(5 * 密);
        b.setLayoutParams(lp);
        b.setPadding(Math.round(7 * 密), 0, Math.round(7 * 密), 0);
        b.setTextSize(12);
        b.setText("此前");
        b.setTextColor(android.graphics.Color.WHITE);
        b.setGravity(android.view.Gravity.CENTER);
        b.setBackground(此前背景());
        b.setContentDescription("夹此前徽");
        b.setVisibility(8);
        封.addView(b);
        return b;
    } catch (e) { return null; }
}
function 刷夹此前徽(g, 该显) {
    try {
        if (!g.封) return;
        var b = 取或建夹此前徽(g.封);
        if (!b) return;
        b.setVisibility(该显 ? 0 : 8);
        if (!该显) return;
        (function (路径) {
            b.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
                onClick: function (v) { try { 夹执行插入(路径, true); } catch (e) {} }
            }));
        })(g.p);
        try { b.bringToFront(); } catch (e2) {}
    } catch (e) {}
}
function 刷新夹卡外观() {
    for (var i = 0; i < 夹格表.length; i++) {
        var g = 夹格表[i];
        try {
            if (!g.徽) continue;
            var 选 = !!夹选中[g.p];
            if (夹排序模式) {
                设夹徽(g.徽, false, true, g.p);
                刷夹此前徽(g, g.p === 夹当前组[0]);
                if (g.名) { try { g.名.setVisibility(8); } catch (eN0) {} }
                continue;
            }
            设夹徽(g.徽, 选, false, g.p);
            刷夹此前徽(g, false);
            // v3.66：底部名字条——展开的那张、或多选勾中的那张才显示
            if (g.名) {
                var 露 = 选 || 夹是否展开(g.p);
                try { g.名.setVisibility(露 ? 0 : 8); if (露) g.名.bringToFront(); } catch (eN) {}
            }
        } catch (e) {}
    }
}
function 刷新夹选择条() {
    try {
        ui.fdSelBar.setVisibility(夹选择模式 ? 0 : 8);
        ui.fsInfo.setText(夹选择模式 ? ("已选 " + 夹选中数() + " 个文件夹") : "");
    } catch (e) {}
}
function 夹批量移动() {
    var 表 = 夹选中路径们();
    if (!表.length) { toast("先长按选中要移动的文件夹"); return; }
    进剪贴板("移动", 表, true);
}
function 夹批量删除() {
    var 表 = 夹选中路径们();
    if (!表.length) { toast("先长按选中要删除的文件夹"); return; }
    dialogs.confirm("删除文件夹", "把选中的 " + 表.length + " 个文件夹整个移进回收站？\n（可在相册的回收站里随时撤回）", function (ok) {
        if (!ok) return;
        threads.start(function () {
            var 成 = 0, 败 = 0;
            var 批 = 新建回收批();
            for (var i = 0; i < 表.length; i++) {
                var p = 表[i];
                if (!files.exists(p)) continue;
                if (是回收路径(p)) {
                    var 彻 = false; try { 彻 = !!files.remove(p); } catch (eR) {}
                    if (彻) { 成++; try { 收起枝(p); } catch (eC0) {} }
                    else 败++;
                    continue;
                }
                var dst = 防覆盖(批, 末段名(p));
                if (夹移动(p, dst)) { 成++; try { 收起枝(p); } catch (eC1) {} }
                else 败++;
            }
            夹计数清账();
            记日志("夹批量删除：成 " + 成 + " / 败 " + 败);
            if (成) 触发同步("夹批量删除");
            ui.run(function () {
                try { 夹退出选择(); } catch (e) {}
                刷新相册();
                toast("已移入回收站 " + 成 + " 个" + (败 ? "（失败 " + 败 + "）" : ""));
            });
        });
    });
}
function 夹批量复制() {
    var 表 = 夹选中路径们();
    if (!表.length) { toast("先长按选中要复制的文件夹"); return; }
    进剪贴板("复制", 表, true);
}
function 夹复制整树(src, dst) {
    try {
        try { files.ensureDir(dst + "/"); } catch (e0) { return -1; }
        var n = 0;
        var 名 = []; try { 名 = files.listDir(src) || []; } catch (e1) {}
        for (var i = 0; i < 名.length; i++) {
            var p = src + "/" + 名[i], dp = dst + "/" + 名[i];
            var isD = false; try { isD = files.isDir(p); } catch (e2) {}
            if (isD) {
                var k = 夹复制整树(p, dp);
                if (k < 0) return -1;
                n += k;
            } else {
                var ok = false;
                try {
                    var fin = new java.io.FileInputStream(p), fout = new java.io.FileOutputStream(dp);
                    var buf = java.lang.reflect.Array.newInstance(java.lang.Byte.TYPE, 65536), m;
                    while ((m = fin.read(buf)) > 0) fout.write(buf, 0, m);
                    fin.close(); fout.close();
                    ok = true;
                } catch (e3) {}
                if (ok) n++; else return -1;
            }
        }
        return n;
    } catch (e) { return -1; }
}
function 夹批量合并() {
    var 表0 = 夹选中路径们();
    if (!表0.length) { toast("先长按选中文件夹再合并"); return; }
    if (表0.length === 1) {   // v4.63：只选了一个——弹现有路径选择器，选另一个和它合并
        var 已 = 表0[0];
        弹夹选择器("选另一个文件夹，与「" + (夹显名(末段名(已)) || 末段名(已) || "这个夹") + "」合并", function (对) {
            try {
                if (!对 || 对 === 已) { toast("不能和自己合并"); return; }
                var sY = String(已).replace(/\/+$/, ""), dD = String(对 || "").replace(/\/+$/, "");
                if (dD === sY || dD.indexOf(sY + "/") === 0 || sY === dD || sY.indexOf(dD + "/") === 0) { toast("两个文件夹是嵌套关系，合并没有意义"); return; }   // v4.96：内联判断
                夹合并执行([已, 对]);
            } catch (eM1) { toast("合并失败：" + eM1); }
        });
        return;
    }
    夹合并执行(表0);
}
function 夹合并执行(表0) {
    var 表 = [];
    for (var i = 0; i < 表0.length; i++) {
        var 是孙 = false;
        for (var j = 0; j < 表0.length; j++) {
            if (i === j) continue;
            var sJ = String(表0[j]).replace(/\/+$/, ""), dI = String(表0[i]).replace(/\/+$/, "");
            if ((dI === sJ || dI.indexOf(sJ + "/") === 0) && 表0[j].length < 表0[i].length) { 是孙 = true; break; }   // v4.96
        }
        if (!是孙) 表.push(表0[i]);
    }
    if (表.length < 2) { toast("选中的文件夹是嵌套关系，合并没有意义"); return; }
    var 默认名 = 夹显名(末段名(表0[0])) || "合并夹";
    多行输入("合并 " + 表.length + " 个文件夹", 默认名, function (新名) {
        新名 = 标题安全(新名);
        if (!新名) { toast("名字不能为空"); return; }
        threads.start(function () {
            var 顶 = 表[0];   // 新夹的家＝最顶层选中夹的父目录
            for (var i = 1; i < 表.length; i++) {
                if (表[i].split("/").length < 顶.split("/").length) 顶 = 表[i];
            }
            var 父 = 顶.substring(0, 顶.lastIndexOf("/"));
            var 目标 = 防覆盖(父, 夹新前缀() + "_" + 新名);   // v4.68：合并出来的新夹也带 12位-000000 前缀
            for (var k = 0; k < 表.length; k++) {   // 防呆：新夹不能落进任何一个选中夹里面
                var sK = String(表[k]).replace(/\/+$/, ""), dT = String(目标 || "").replace(/\/+$/, "");
                if (dT === sK || dT.indexOf(sK + "/") === 0) {   // v4.96：内联判断
                    ui.run(function () { try { toast("这个名字会落到选中文件夹的里面，换个名字"); } catch (e) {} });
                    return;
                }
            }
            var 撞员 = "";
            for (var k2 = 0; k2 < 表.length; k2++) if (表[k2] === 目标) 撞员 = 表[k2];
            try { if (!files.exists(目标)) files.ensureDir(目标 + "/"); } catch (e0) {}
            var 移 = 0, 壳 = 0;
            // v4.24：合并时给「来自不同文件夹」的图分配互不交叉的时间块。
            //   同一夹内的图按原顺序、每张间隔 1 秒（留出插排空位），夹与夹之间再留 3 秒空档；
            //   这样合并后按时间排序绝不会交错混排，也永远有位置可插。
            var 游ms = null;   // 全局时间游标（毫秒）
            try {
                var 最小 = null;
                for (var mi = 0; mi < 表.length; mi++) {
                    if (表[mi] === 目标) continue;
                    var 列m = []; try { 列m = files.listDir(表[mi]) || []; } catch (e) {}
                    for (var xi = 0; xi < 列m.length; xi++) {
                        var km = 取排序键(列m[xi]);
                        if (km && (最小 === null || km < 最小)) 最小 = km.substring(0, 12);
                    }
                }
                if (最小) {
                    var f12 = new java.text.SimpleDateFormat("yyMMddHHmmss");
                    try { f12.setLenient(false); } catch (eLF) {}
                    游ms = f12.parse(最小).getTime();
                }
            } catch (eMS) {}
            var 步ms = 1000;   // 夹内：每张隔 1 秒
            var 缝ms = 3000;   // 夹间：再隔 3 秒
            for (var m = 0; m < 表.length; m++) {
                var p = 表[m];
                if (p === 目标) continue;   // 容器自己不动
                if (!files.exists(p)) continue;
                var 名单 = []; try { 名单 = files.listDir(p) || []; } catch (e1) {}
                // 合规命名的图：按原时间键升序，逐张发新键（同夹连续、绝不跨夹交叉）
                var 图名 = [], 图键 = {};
                for (var x0 = 0; x0 < 名单.length; x0++) {
                    var kx = 取排序键(名单[x0]);
                    if (kx) { 图名.push(名单[x0]); 图键[名单[x0]] = kx; }
                }
                图名.sort(function (a, b) { return 图键[a] < 图键[b] ? -1 : (图键[a] > 图键[b] ? 1 : 0); });
                var 已做 = {};
                for (var x1 = 0; x1 < 图名.length; x1++) {
                    var 旧名 = 图名[x1]; 已做[旧名] = true;
                    var src = p + "/" + 旧名;
                    var dst;
                    if (游ms !== null) {
                        var k12 = 时间戳12(new java.util.Date(游ms));
                        dst = 防覆盖(目标, k12 + "-000000_" + 去前缀(旧名));
                        游ms += 步ms;
                    } else {
                        dst = (p === 撞员) ? src : 防覆盖(目标, 旧名);
                    }
                    if (dst === src) continue;
                    try {
                        if (搬一项图(src, dst)) {   // v4.79：改名失败走复制+校验+删源
                            移++;
                            try { 收藏改名(src, dst); } catch (eF) {}
                            try { 同_意图记(相对路径(src), 相对路径(dst), false); } catch (eI8) {}
                        }
                    } catch (e2) {}
                }
                // 其余（子文件夹 / 不合规老图）照旧直接搬
                for (var x = 0; x < 名单.length; x++) {
                    if (已做[名单[x]]) continue;
                    var src2 = p + "/" + 名单[x];
                    var dst2 = (p === 撞员) ? src2 : 防覆盖(目标, 名单[x]);
                    if (dst2 === src2) continue;
                    try {
                        var 可搬 = false;
                        try { 可搬 = files.isDir(src2) ? 夹移动(src2, dst2) : 搬一项图(src2, dst2); } catch (eMv) { 可搬 = false; }
                        if (可搬) {   // v4.79：改名失败走复制+校验+删源
                            移++;
                            try { 收藏改名(src2, dst2); } catch (eF2) {}
                            try {
                                if (files.isDir(dst2)) 同_意图记夹(相对路径(src2), 相对路径(dst2), false);
                                else 同_意图记(相对路径(src2), 相对路径(dst2), false);
                            } catch (eI9) {}
                        }
                    } catch (e2b) {}
                }
                if (游ms !== null) 游ms += 缝ms;
                try { if (new java.io.File(p).delete()) 壳++; } catch (e3) {}   // 内容搬空 → 删掉空壳
                try { 收起枝(p); } catch (e4) {}
            }
            夹计数清账();
            记日志("夹批量合并：" + 表.length + " 个 → " + 目标 + "（搬入 " + 移 + " 项，删空壳 " + 壳 + " 个）");
            if (移) { 同_意图落盘(); 触发同步("夹批量合并"); }
            ui.run(function () {
                try { 夹退出选择(); } catch (e) {}
                刷新相册();
                toast("已合并进【" + 新名 + "】（搬入 " + 移 + " 项）");
            });
        });
    });
}
// v4.24：把某个夹里所有合规图按「每张隔 1 秒」重排时间前缀（原地改名）。
//   用于修补此前合并出来"密排"的夹，让排序位有空洞可插。
function 重排夹秒距(p) {
    var 名单 = []; try { 名单 = files.listDir(p) || []; } catch (eR0) { return 0; }
    var 图名 = [], 图键 = {};
    for (var i = 0; i < 名单.length; i++) {
        var k = 取排序键(名单[i]);
        if (k) { 图名.push(名单[i]); 图键[名单[i]] = k; }
    }
    图名.sort(function (a, b) { return 图键[a] < 图键[b] ? -1 : (图键[a] > 图键[b] ? 1 : 0); });
    if (!图名.length) return 0;
    var 起ms = 0;
    try {
        var f12 = new java.text.SimpleDateFormat("yyMMddHHmmss");
        try { f12.setLenient(false); } catch (eL) {}
        起ms = f12.parse(String(图键[图名[0]]).substring(0, 12)).getTime();
    } catch (eP) { return 0; }
    var 成 = 0;
    for (var j = 0; j < 图名.length; j++) {
        var k12 = 时间戳12(new java.util.Date(起ms + j * 1000));
        if (!k12) continue;
        var cand = k12 + "-000000_" + 去前缀(图名[j]);
        if (cand === 图名[j]) continue;             // 已经在这个位置 → 不动
        var 旧 = p + "/" + 图名[j];
        var 新 = 防覆盖(p, cand);
        try {
            if (new java.io.File(旧).renameTo(new java.io.File(新))) {
                成++;
                try { 收藏改名(旧, 新); } catch (eF) {}
                try { 同_意图记(相对路径(旧), 相对路径(新), false); } catch (eI) {}
            }
        } catch (e2) {}
    }
    return 成;
}
function 相册批量删除(跳过确认) {
    var 表 = 相册选中路径们();
    if (!表.length) { toast("还没选图片"); return; }
    var 回收 = 相册回收视图;
    threads.start(function () {
        var ok = (跳过确认 === true);
        if (!ok) {
            try {
                ok = dialogs.confirm(回收 ? ("从回收站彻底删除选中的 " + 表.length + " 张？") : ("删除选中的 " + 表.length + " 张图片？"),
                    回收 ? "彻底删除，不可恢复。" : "会移入回收站（剪切，保留原文件夹结构），之后可在回收站选中撤回；同时移出收藏。");
            } catch (e) {}
        }
        if (!ok) return;
        var 批 = 回收 ? "" : 新建回收批();
        var 成 = 0, 败 = 0;
        for (var i = 0; i < 表.length; i++) { if (删本地图文件(表[i], 批)) 成++; else 败++; }
        if (批) { try { if (files.listDir(批).length === 0) new java.io.File(批).delete(); } catch (e) {} }
        记日志((回收 ? "回收站彻底删除：" : "相册删除→回收站：") + "成功 " + 成 + " 张，失败 " + 败 + (回收 ? "" : "（批=" + 末段名(批) + "）"));
        ui.run(function () {
            if (回收 || 成 <= 0) { 相册退出选择(); 刷新相册(); return; }   // 彻底删 / 一张没删成 → 不留条
            上次删除 = { 批: 批, 时: Date.now(), 数: 成 };
            相册选中 = {}; 相册选序 = [];
            刷新相册();
            刷新相册选择条();
        });
        toast((回收 ? "已彻底删除 " : "已移入回收站 ") + 成 + " 张" + (败 ? "（失败 " + 败 + "）" : "") + (回收 ? "" : "（60 秒内可撤回）"));
        try { 触发同步(回收 ? "彻底删除" : "删除进回收站"); } catch (e) {}
    });
}
function 键两段(k) { return [parseInt(String(k).substring(0, 12), 10), parseInt(String(k).substring(12), 10)]; }
function 两段键(a) {
    var h = String(Math.floor(a[0])); while (h.length < 12) h = "0" + h;
    var l = String(Math.floor(a[1])); while (l.length < 6) l = "0" + l;
    return h + l;
}
function 键到前缀名(a) { var k = 两段键(a); return k.substring(0, 12) + "-" + k.substring(12); }
function 键加(a, b) { var l = a[1] + b[1], c = Math.floor(l / 1000000); return [a[0] + b[0] + c, l % 1000000]; }
function 键减(a, b) { var l = a[1] - b[1], c = 0; if (l < 0) { l += 1000000; c = -1; } return [a[0] - b[0] + c, l]; }
function 键乘小(a, m) { var l = a[1] * m, c = Math.floor(l / 1000000); return [a[0] * m + c, l % 1000000]; }
function 键除小(a, d) { var q0 = Math.floor(a[0] / d), r0 = a[0] % d; var lt = r0 * 1000000 + a[1]; return [q0, Math.floor(lt / d)]; }
// 进入"选目标"态（从多选条点「排序位」）
function 相册开始排序() {
    var 表 = 相册选中路径们();
    if (!表.length) { toast("先长按选中要移动的图"); return; }
    var 坏 = 0;
    for (var i = 0; i < 表.length; i++) if (!是合规名(末段名(表[i]))) 坏++;
    if (坏 > 0) { toast("选中的有 " + 坏 + " 张没有时间前缀（老图），不能排序"); 记日志("排序：选中含 " + 坏 + " 张不合规，中止"); return; }
    相册排序模式 = true;
    刷新相册选择显示();   // v4.61：进排序位不再整树重绘——只在现有缩略图上浮出「此前/此后」徽，不闪、不动排版
    toast("点一张图，把选中的 " + 表.length + " 张按勾选顺序插到它后面（第一张点「此前」＝插到最前）");
    记日志("排序：进入选目标态，待移 " + 表.length + " 张");
}
function 相册执行插入(目标, 前插) {
    if (!相册排序模式) return;
    if (相册选中[目标]) { toast("这是要移动的图，请点别的图当目标"); return; }
    var 目标键 = 取排序键(末段名(目标));
    if (!目标键) { toast("这张没有时间前缀，不能当插入点"); return; }
    var 组 = 相册当前图组, ti = -1, i;
    for (i = 0; i < 组.length; i++) if (组[i] === 目标) { ti = i; break; }
    if (ti < 0) { toast("目标不在当前列表里"); return; }
    var A, B;
    if (前插) {
        // v3.52：插到目标「前面」——上界取目标前一张，目标本身是第一张就往前借一整秒
        var 上键 = null;
        for (i = ti - 1; i >= 0; i--) { var kp = 取排序键(末段名(组[i])); if (kp) { 上键 = kp; break; } }
        B = 键两段(目标键);
        A = 上键 ? 键两段(上键) : [B[0] - 1, 0];
        if (A[0] < 0) { toast("不能再往前了"); return; }
    } else {
    var 下键 = null;
    for (i = ti + 1; i < 组.length; i++) { var kk = 取排序键(末段名(组[i])); if (kk) { 下键 = kk; break; } }
    A = 键两段(目标键);
    B = 下键 ? 键两段(下键) : [A[0] + 1, 0];   // 目标是最后一张 → 给它一整秒的空间
    }
    // v3.74：按「勾选的先后顺序」排——先勾的紧跟目标，之后依次排；没记到次序的（老状态）按时间键补在后面
    var 源 = [];
    for (i = 0; i < 相册选序.length; i++) { var qp = 相册选序[i]; if (相册选中[qp] && 源.indexOf(qp) < 0) 源.push(qp); }
    var 余源 = 相册选中路径们().slice();
    余源.sort(function (x, y) { var a = 取排序键(末段名(x)) || "", b = 取排序键(末段名(y)) || ""; return a < b ? -1 : (a > b ? 1 : 0); });
    for (i = 0; i < 余源.length; i++) if (源.indexOf(余源[i]) < 0) 源.push(余源[i]);
    var N = 源.length;
    if (N < 1) { toast("没有要移动的图"); return; }
    var 差 = 键减(B, A);
    if (差[0] === 0 && 差[1] < N + 1) { toast("这两张之间只剩 " + 差[1] + " 个位，放不下 " + N + " 张"); 记日志("排序：位不够 差=" + 差[1] + " N=" + N); return; }
    var 新键 = [], s;
    for (s = 0; s < N; s++) 新键.push(键加(A, 键除小(键乘小(差, s + 1), N + 1)));
    var 锚 = null;
    try { 锚 = 相册取锚(); } catch (eA) {}
    var 成 = 0, 败 = 0, 首新 = "";
    for (s = 0; s < N; s++) {
        var 旧 = 源[s];
        var 目录 = 旧.replace(/\/[^\/]*$/, "");
        var 新 = 目录 + "/" + 键到前缀名(新键[s]) + "_" + 去前缀(末段名(旧));
        try {
            if (new java.io.File(旧).renameTo(new java.io.File(新))) {
                成++;
                if (!首新) 首新 = 新;
                try {
                    收藏改名(旧, 新);
                } catch (e) {}
                try { 同_意图记(相对路径(旧), 相对路径(新), false); } catch (eI5) {}
            } else 败++;
        } catch (e) { 败++; }
    }
    try { if (成) { 同_意图落盘(); threads.start(function () { try { 触发同步("排序位"); } catch (eT6) {} }); } } catch (eI6) {}
    try { if (成) 账本脏补(); } catch (eLB) {}   // v4.41：改名换了前缀 → 封面/键都可能变，立即补账
    try { 存设置(); } catch (e) {}
    记日志("排序插入：目标=" + 末段名(目标) + " 移动=" + 成 + " 失败=" + 败 + " 新键=" + 两段键(新键[0]) + "~" + 两段键(新键[N - 1]));
    ui.run(function () {
        toast("已插到目标后面：" + 成 + " 张" + (败 ? "（失败 " + 败 + "）" : ""));
        相册锚 = null;   // v4.87：不再追旧位置，只滚到刚插的那批（两套滚动会打架）
        // v4.86：点一次「此前/此后」就算排完——退出排序位、徽章全撤，不再挂着等第二次
        try {
            相册选中 = {}; 相册选序 = []; 相册区间起 = null;
            相册选择模式 = false;
            相册排序模式 = false;
            刷新相册();
            try { 滚动到图(首新, 0); } catch (eSc) {}   // v4.87：等目标出现再一次跳到位
            try { 刷新相册圈外观(); } catch (eQ1) {}
            try { 刷新相册选择条(); } catch (eQ2) {}
        } catch (eQ0) { 相册退出选择(); }
    });
}
// v4.68：文件夹排序位——完全继承图片那套「此前/此后」与时间键逻辑，只是作用对象换成文件夹
function 夹排序重铺() {
    try { 刷新相册(); } catch (e0) {}
    try {
        ui.run(function () {
            try { 刷新夹卡外观(); } catch (e1) {}
            try { 刷新夹选择条(); } catch (e2) {}
        });
    } catch (e3) {}
}
function 夹层组(父) {
    var 出 = [], 名 = [];
    try { 名 = files.listDir(父) || []; } catch (e) { return 出; }
    for (var i = 0; i < 名.length; i++) {
        var q = 拼路径(父, 名[i]), isD = false;
        try { isD = files.isDir(q); } catch (e2) {}
        if (!isD) continue;
        var nm = 末段名(q);
        if (nm === 回收站名 || nm === 缩略图夹名) continue;
        出.push(q);
    }
    var 根 = String(设置.目录 || "").replace(/\/+$/, "");
    if (String(父).replace(/\/+$/, "") === 根) 排夹路根(出);
    else 排夹路(出);
    return 出;
}
function 夹开始排序() {
    var 表 = 夹选中按序();
    if (!表.length) { toast("先长按选中要移动的文件夹"); return; }
    var 无键 = 0;
    for (var i = 0; i < 表.length; i++) if (!夹取键(表[i])) 无键++;
    if (无键 > 0) { toast("选中的有 " + 无键 + " 个没有时间前缀（老文件夹），不能排序"); 记日志("夹排序：含 " + 无键 + " 个无前缀，中止"); return; }
    try { 清展开(); 相册当前图组 = []; } catch (eC) {}
    夹排序模式 = true;
    夹排序重铺();
    toast("点一个文件夹，把选中的 " + 表.length + " 个按勾选顺序插到它后面（第一张点「此前」＝插到最前）");
    记日志("夹排序：进入选目标态，待移 " + 表.length + " 个");
}
function 夹执行插入(目标, 前插) {
    if (!夹排序模式) return;
    if (夹选中[目标]) { toast("这是要移动的文件夹，请点别的当目标"); return; }
    var 父 = 目标.substring(0, 目标.lastIndexOf("/"));
    var 组 = 夹层组(父), ti = -1, i;
    for (i = 0; i < 组.length; i++) if (组[i] === 目标) { ti = i; break; }
    if (ti < 0) { toast("目标不在当前列表里"); return; }
    var 目标键 = 夹取键(目标);
    if (!目标键) { toast("这个文件夹没有时间前缀，不能当插入点"); return; }
    var 同组 = (夹图计数(目标).自子 || 0) > 0 ? 1 : 0;
    var 源 = 夹选中按序();
    if (!源.length) { toast("先长按累加要移动的文件夹"); return; }
    for (i = 0; i < 源.length; i++) {
        if (((夹图计数(源[i]).自子 || 0) > 0 ? 1 : 0) !== 同组) {
            toast("有子夹的夹和没子夹的夹分两块排，不能跨块插——请选和它同块的文件夹");
            记日志("夹排序：跨块插入被拒（目标" + 末段名(目标) + "）");
            return;
        }
    }
    var A, B;
    if (前插) {
        var 上键 = null;
        for (i = ti - 1; i >= 0; i--) { var kp = 夹取键(组[i]); if (kp) { 上键 = kp; break; } }
        B = 键两段(目标键);
        A = 上键 ? 键两段(上键) : [B[0] - 1, 0];
        if (A[0] < 0) { toast("不能再往前了"); return; }
    } else {
        var 下键 = null;
        for (i = ti + 1; i < 组.length; i++) { var kk = 夹取键(组[i]); if (kk) { 下键 = kk; break; } }
        A = 键两段(目标键);
        B = 下键 ? 键两段(下键) : [A[0] + 1, 0];
    }
    var N = 源.length;
    var 差 = 键减(B, A);
    if (差[0] === 0 && 差[1] < N + 1) { toast("这两个夹之间只剩 " + 差[1] + " 个位，放不下 " + N + " 个"); 记日志("夹排序：位不够 差=" + 差[1] + " N=" + N); return; }
    var 新键 = [], s;
    for (s = 0; s < N; s++) 新键.push(键加(A, 键除小(键乘小(差, s + 1), N + 1)));
    var 锚 = null;
    try { 锚 = 相册取锚(); } catch (eA) {}
    var 成 = 0, 败 = 0, 首新夹 = "";
    for (s = 0; s < N; s++) {
        var 旧 = 源[s];
        try { if (!files.exists(旧)) { 败++; continue; } } catch (eX) { 败++; continue; }
        var 目录 = 旧.replace(/\/[^\/]*$/, "");
        var 显 = 夹显名(末段名(旧)) || 末段名(旧);
        var 新 = 目录 + "/" + 键到前缀名(新键[s]) + "_" + 显;
        try { if (files.exists(新)) { 败++; continue; } } catch (eY) {}
        if (!夹改名(旧, 末段名(新))) { 败++; continue; }
        成++;
        if (!首新夹) 首新夹 = 新;
        try {
            var 旧相 = 相对路径(旧).replace(/\/+$/, ""), 新相 = 相对路径(新).replace(/\/+$/, "");
            if (旧相 && 旧相.charAt(0) !== "/") { 同_意图记夹(旧相, 新相, false); }
        } catch (eI5) {}
        try {
            var 新集 = {};
            for (var k in 相册展开集) {
                if (k === 旧) 新集[新] = true;
                else if (k.indexOf(旧 + "/") === 0) 新集[新 + k.substring(旧.length)] = true;
                else 新集[k] = true;
            }
            相册展开集 = 新集;
            if (相册展开夹 === 旧) 相册展开夹 = 新;
            else if (相册展开夹 && 相册展开夹.indexOf(旧 + "/") === 0) 相册展开夹 = 新 + 相册展开夹.substring(旧.length);
        } catch (eR) {}
        try {
            var 表F = 设置.本地收藏 || [];
            var 旧r = 相对路径(旧).replace(/\/+$/, ""), 新r = 相对路径(新).replace(/\/+$/, "");
            for (var fi = 0; fi < 表F.length; fi++) {
                var s2 = String(表F[fi] || "").replace(/\/+$/, "");
                if (s2.indexOf("/") < 0) continue;
                if (s2 === 旧r) 表F[fi] = 新r;
                else if (s2.indexOf(旧r + "/") === 0) 表F[fi] = 新r + s2.substring(旧r.length);
            }
            清收藏索引();
        } catch (eF) {}
    }
    try { if (成) { 同_意图落盘(); 存设置(); threads.start(function () { try { 触发同步("夹排序位"); } catch (eT6) {} }); } } catch (eI6) {}
    try { if (成) 夹计数清账(); } catch (eLB) {}
    记日志("夹排序插入：目标=" + 末段名(目标) + " 移动=" + 成 + " 失败=" + 败 + (N ? (" 新键=" + 两段键(新键[0])) : ""));
    ui.run(function () {
        toast("已插到目标后面：" + 成 + " 个" + (败 ? "（失败 " + 败 + "）" : ""));
        相册锚 = null;   // v4.87：不再追旧位置
        try {
            夹选中 = {}; 夹选序 = [];
            夹选择模式 = false;
            夹排序模式 = false;   // v4.86：点一次此前/此后就算排完，退出排序位、徽章全撤
            夹排序重铺();
            try { 刷新夹选择条(); } catch (eQ2) {}
            try { 滚动到夹卡(首新夹, 0); } catch (eSc) {}   // v4.87：停在刚插的夹上
        } catch (eQ0) { 夹退出选择(); }
    });
}
function 打开相册设置() {
    刷新相册设置显示();
    try { ui.alVerText.setText("版本 " + APP_VERSION); } catch (eV0) {}   // v3.18：打开时现拉主界面同款版本号（单一来源）
    try { ui.soRow.setVisibility(相册收藏视图 ? 8 : 0); } catch (e0) {}
    try { ui.alSetPanel.setVisibility(0); } catch (e) {}
}
function 关闭相册设置() { try { ui.alSetPanel.setVisibility(8); } catch (e) {} }
function 刷新相册设置显示() {
    var 高 = android.graphics.Color.parseColor("#7CFC00"), 常 = android.graphics.Color.parseColor("#FFFFFF");
    try { ui.soSlot.setTextColor(设置.相册排序 === "排序位" ? 高 : 常); } catch (e) {}
    try { ui.soName.setTextColor(设置.相册排序 === "名称" ? 高 : 常); } catch (e) {}
    try { ui.soSize.setTextColor(设置.相册排序 === "大小" ? 高 : 常); } catch (e) {}
    try { ui.sbModeBottom.setTextColor(设置.单图按钮 === "底部" ? 高 : 常); } catch (e) {}
    try { ui.sbModeV.setTextColor(设置.单图按钮 === "竖版" ? 高 : 常); } catch (e) {}
    (function () {
        var 用 = 生效单图按钮边();
        try { ui.sbSizeV.setText(String(用)); } catch (e) {}
    })();
    try {
        ui.encAuto.setText(设置.下载后加密 ? "下载后自动加密 ✓" : "下载后自动加密 ✗");
        ui.encAuto.setTextColor(android.graphics.Color.parseColor(设置.下载后加密 ? "#7CFC00" : "#9E9E9E"));
    } catch (e) {}
    // v3.71：缩略显示策略的两颗钮（截取/全比例）
    try {
        var 全比 = (设置.缩略显示 === "全比例");
        ui.tmCrop.setText(全比 ? "截取" : "截取 ✓");
        ui.tmCrop.setTextColor(android.graphics.Color.parseColor(全比 ? "#FFFFFF" : "#7CFC00"));
        ui.tmFull.setText(全比 ? "全比例 ✓" : "全比例");
        ui.tmFull.setTextColor(android.graphics.Color.parseColor(全比 ? "#7CFC00" : "#FFFFFF"));
    } catch (eTM) {}
    try {
        var _单展 = (设置.并列只展 !== false);
        ui.parTog.setText(_单展 ? "并列只展开一个 ✓" : "并列同展（不自动收）");
        ui.parTog.setTextColor(android.graphics.Color.parseColor(_单展 ? "#7CFC00" : "#FFFFFF"));
    } catch (ePT) {}
    try { ui.thumbInfo.setText("正在统计…"); } catch (e) {}
    threads.start(function () {
        var s = 缩略图统计();
        ui.run(function () { try { ui.thumbInfo.setText("共 " + s.n + " 个 / " + s.mb + "MB"); } catch (e) {} });
    });
}
function 设缩略显示(模式) {   // v3.71：截取（默认）/ 全比例
    设置.缩略显示 = (模式 === "全比例") ? "全比例" : "截取";
    存设置(); 刷新相册设置显示();
    try { if (相册可见) 刷新相册(); } catch (e) {}   // 整树重铺，所有格子按新策略显示
    toast("缩略显示：" + (设置.缩略显示 === "全比例" ? "全比例（空处填咖啡底）" : "截取（铺满方格）"));
}
function 设相册排序(k) {
    if (k === "时间↓" || k === "时间↑") k = "排序位";
    if (k !== "排序位" && k !== "名称" && k !== "大小") return;
    设置.相册排序 = k; 存设置(); 刷新相册设置显示();
    if (相册可见) 刷新相册();
    toast("相册排序：" + k);
}
function 设单图按钮模式(m) {
    if (m !== "底部" && m !== "竖版") return;
    设置.单图按钮 = m; 存设置(); 刷新相册设置显示();
    if (单图模式) 应用单图按钮布局();
    toast(m === "竖版" ? "单图按钮：竖版自由（长按可拖动）" : "单图按钮：底部横向固定");
}
function 改单图按钮边(步) {
    var 现 = parseInt(设置.单图按钮边, 10); if (!(现 > 0)) 现 = 54;
    设置.单图按钮边 = Math.max(38, Math.min(90, 现 + 步));
    存设置();
    刷新相册设置显示();
    if (单图模式) 应用单图按钮布局();
    var 用 = 生效单图按钮边();
    if (用 < 设置.单图按钮边) toast("屏幕放不下，实际按 " + 用 + " 显示");
    else toast("按钮边长：" + 用);
    记日志("单图按钮边长 → 设定 " + 设置.单图按钮边 + " / 实际 " + 用);
}
// ---- 相册按钮绑定 ----
try { ui.btnAlbum.on("click", function () { 打开相册(); }); } catch (e) {}
try { ui.alClose.on("click", function () { 关闭相册(); }); } catch (e) {}
try { ui.alMode.on("click", function () { 切相册模式(); }); } catch (e) {}
try { ui.alFold.on("click", function () { 切夹样式(); }); } catch (e) {}
try { ui.alUp.on("click", function () { 相册上级(); }); } catch (e) {}
try {
    ui.alNewDir.on("click", function () {
        新建空夹框(设置.目录);   // v4.94：顶部＋夹固定建在图库根（夹内新建请用该夹的 ⋮ → 新建子文件夹）
    });
} catch (e) {}
try { ui.alSet.on("click", function () { 打开相册设置(); }); } catch (e) {}
try { ui.alFav.on("click", function () { 相册看收藏(); }); } catch (e) {}
try { ui.alBin.on("click", function () { 相册看回收站(); }); } catch (e) {}
try { ui.alSetClose.on("click", function () { 关闭相册设置(); }); } catch (e) {}
function 设问号弹(标题, 内容) { try { dialogs.alert(标题, 内容); } catch (e0) { toast(内容); } }
try { ui.qSort.on("click", function () { 设问号弹("排序方式", "排序位＝按文件名的时间前缀排（新下载的图），没有前缀的老图按它自己的修改时间掺进来；名称＝按文件名排；大小＝按文件大小排。"); }); } catch (e0) {}
try { ui.qMode.on("click", function () { 设问号弹("单图按钮", "底部横向＝固定在底部一排；竖版＝按钮竖着排、长按可拖到顺手处并记住位置。"); }); } catch (e0) {}
try { ui.qSize.on("click", function () { 设问号弹("按钮边长", "38~90、5 一档；排不下时自动按屏幕收窄，不会撑到屏外。"); }); } catch (e0) {}
try { ui.qThumb.on("click", function () { 设问号弹("缩略缓存与自动清理", "看图先用缩略图；原图改过（修改时间或大小变了）会自动重生成。\n\n自动清理策略：每小时最多跑一次，而且只在程序闲置时执行——以「当前所有原图的精确缓存路径」为白名单，把镜像目录里不在名单上的（原图已删、或改名/搬走后留下的旧版本）全部删掉；有效缓存一张不动。\n\n「清无用」＝立刻按同一规则清一次；「清空」＝删掉全部缩略图（之后首次看每张会重新解码，原图不受影响）。"); }); } catch (e0) {}
try { ui.thumbClean.on("click", function () {
    toast("正在清理多余缩略图…");
    threads.start(function () {
        var n = 0;
        try { n = 清理缩略图(); } catch (eC1) {}
        ui.run(function () {
            toast(n > 0 ? ("已清掉 " + n + " 个无用缩略图") : "没有多余缩略图");
            try { 刷新相册设置显示(); } catch (eC2) {}
        });
    });
}); } catch (e0) {}
try { ui.qThumbMode.on("click", function () { 设问号弹("缩略显示", "截取＝铺满正方格，超出的边裁掉（原来的样子）；全比例＝整张缩进格子里，空白处填暗咖啡底，能看到全图。格子大小与排版都不变。"); }); } catch (e0) {}
try { ui.tmCrop.on("click", function () { 设缩略显示("截取"); }); } catch (e0) {}
try { ui.tmFull.on("click", function () { 设缩略显示("全比例"); }); } catch (e0) {}
try { ui.qEnc.on("click", function () { 设问号弹("下载后自动加密", "点一下切换；关掉后新下载的图按原图格式明文保存。"); }); } catch (e0) {}
try { ui.qEncAll.on("click", function () { 设问号弹("全局加密 / 全局解密", "对整个下载目录生效：加密＝把还未加密的都补上；解密＝把全部 .fox 还原成普通图片。不含回收站。"); }); } catch (e0) {}
try { ui.qSyn.on("click", function () { 设问号弹("上传权", "只有默认上传机能写云端；切换上传机＝先云端覆盖本地，一致后上传权才正式到手；灰色按钮＝需要上传权。"); }); } catch (e0) {}
try { ui.thumbClear.on("click", function () { 清空缩略图缓存(); }); } catch (e) {}
try {
    ui.encAuto.on("click", function () {
        设置.下载后加密 = !设置.下载后加密;
        存设置(); 刷新相册设置显示();
        toast(设置.下载后加密 ? "下载后自动加密：开" : "下载后自动加密：关（新图明文保存）");
        记日志("下载后自动加密 → " + (设置.下载后加密 ? "开" : "关"));
    });
} catch (e) {}
try { ui.encAll.on("click", function () { 关闭相册设置(); 批量加密(); }); } catch (e) {}
try { ui.decAll.on("click", function () { 关闭相册设置(); 全局解密(); }); } catch (e) {}
function 新建根文件夹() {
    try {
        dialogs.rawInput("新建文件夹（在下载根目录）", "", function (名) {
            try {
                名 = String(名 || "").trim();
                if (!名) return;
                if (/[\\\/:*?"<>|]/.test(名)) { toast("名字里有非法字符"); return; }
                var 根 = String(设置.目录 || "").replace(/\/+$/, "");
                var p = 根 + "/" + 名;
                if (files.exists(p)) { toast("已经有同名的了"); return; }
                try { files.createWithDirs(p + "/"); } catch (e0) { toast("建不出来：" + e0); return; }
                夹计数清账();
                ui.run(function () { try { if (相册可见) 刷新相册(); } catch (e1) {} });
                toast("已新建空文件夹：" + 名);
                记日志("新建空文件夹：" + 相对路径(p));
            } catch (e2) { toast("新建失败：" + e2); }
        });
    } catch (e) { toast("新建入口异常：" + e); }
}
try { ui.newDir.on("click", function () { 新建根文件夹(); }); } catch (e) {}
try { ui.dupTog.on("click", function () { 查重切换(); }); } catch (e) {}
try { ui.qNewDir.on("click", function () { 设问号弹("新建文件夹", "在下载根目录建一个空文件夹，相册立刻能看到（封面带「空」字）。往里收图：长按图片进多选 → 移动；或夹子 ⋮ → 移动到…；移动/复制选目标时也能现建。"); }); } catch (e0) {}
try { ui.soSlot.on("click", function () { 设相册排序("排序位"); }); } catch (e) {}
try { ui.soName.on("click", function () { 设相册排序("名称"); }); } catch (e) {}
try { ui.soSize.on("click", function () { 设相册排序("大小"); }); } catch (e) {}
try { ui.sbModeBottom.on("click", function () { 设单图按钮模式("底部"); }); } catch (e) {}
try { ui.sbModeV.on("click", function () { 设单图按钮模式("竖版"); }); } catch (e) {}
try { ui.sbSizeM.on("click", function () { 改单图按钮边(-5); }); } catch (e) {}
try { ui.sbSizeP.on("click", function () { 改单图按钮边(+5); }); } catch (e) {}
try { ui.asAll.on("click", function () { 相册全选(); }); } catch (e) {}
try { ui.asUndo.on("click", function () { 相册撤回(); }); } catch (e) {}
try { ui.asMove.on("click", function () { 相册批量移动(); }); } catch (e) {}
try { ui.asCopy.on("click", function () { 相册批量复制(); }); } catch (e) {}
try { ui.asMk.on("click", function () { try { 相册建夹(); } catch (eMk) { try { 记日志("建夹异常：" + eMk); } catch (e2) {} toast("建夹异常：" + eMk); } }); } catch (e) {}
try { ui.asSort.on("click", function () { 相册开始排序(); }); } catch (e) {}
try { ui.asDel.on("click", function () { 相册批量删除(); }); } catch (e) {}
try { ui.asUndoDel.on("click", function () { 撤回上次删除(); }); } catch (e) {}
try { ui.asCancel.on("click", function () { 相册退出选择(); }); } catch (e) {}
try { ui.fsAll.on("click", function () { 夹全选(); }); } catch (e) {}
try { ui.fsMove.on("click", function () { 夹批量移动(); }); } catch (e) {}
try { ui.fsCopy.on("click", function () { 夹批量复制(); }); } catch (e) {}
try { ui.fsDel.on("click", function () { 夹批量删除(); }); } catch (e) {}
try { ui.fsMerge.on("click", function () { 夹批量合并(); }); } catch (e) {}
try { ui.fsSort.on("click", function () { try { 夹开始排序(); } catch (eFs) { try { 记日志("夹排序异常：" + eFs); } catch (e2) {} toast("夹排序异常：" + eFs); } }); } catch (e) {}
try { ui.fsCancel.on("click", function () { 夹退出选择(); }); } catch (e) {}
try { ui.clipPaste.on("click", function () { 粘贴剪贴板(); }); } catch (e) {}
try { ui.clipDrop.on("click", function () { 放弃剪贴板(); }); } catch (e) {}
try {   // v4.91：点「根」按钮＝把目标切到图库根（文字只是状态，不再可点，免得误当粘贴）
    ui.clipRoot.on("click", function () {
        if (!剪贴板) return;
        剪贴目标 = 设置.目录;
        刷新剪贴板条();
        toast("目标＝根目录（图库根）");
    });
} catch (e) {}
try {
    ui.alScroll.setOnScrollChangeListener(new JavaAdapter(android.view.View.OnScrollChangeListener, {
        onScrollChange: function (v, x, y, ox, oy) { 相册滚动触发(); }
    }));
} catch (e) { 记日志("相册滚动监听挂载失败：" + e); }

function 相册滑块高(视口, 内容) {
    var 密 = 1; try { 密 = context.getResources().getDisplayMetrics().density || 1; } catch (e) {}
    // v4.16：固定高度，不再随图片数量智能伸缩。56dp 正是之前 7500 多张时自动落到的最小值，手感正合适。
    var h = Math.round(56 * 密);
    if (h > 视口) h = 视口;
    return h;
}
var _滑块看守起 = false;
var _滑块隐计时 = null;
function 起滑块看守() {
    if (_滑块看守起) return;
    _滑块看守起 = true;
    threads.start(function () {
        while (true) {
            try { sleep(600); } catch (eS) { _滑块看守起 = false; return; }
            if (线程该死()) { _滑块看守起 = false; return; }
            if (!相册可见) continue;
            ui.run(function () { try { 相册滑块刷(); } catch (e) {} });
        }
    });
}
function 相册滑块刷() {
    try {
        if (!相册可见) { try { ui.alThumb.setVisibility(8); } catch (e) {} return; }
        var 视口 = 0, 内容 = 0;
        try { 视口 = ui.alScroll.getHeight(); } catch (e) {}
        try { 内容 = ui.alList.getHeight(); } catch (e) {}
        if (!视口 || !内容 || 内容 <= 视口) { try { ui.alThumb.setVisibility(8); } catch (e) {} return; }
        var sy = 0; try { sy = ui.alScroll.getScrollY(); } catch (e) {}
        if (sy <= 0) { try { ui.alThumb.setVisibility(8); } catch (eT) {} return; }   // v5.07：第一页不显示滑块
        var 滑块高 = 相册滑块高(视口, 内容);
        var t = sy / (内容 - 视口);
        var top = Math.round((视口 - 滑块高) * t);
        var 密 = 1; try { 密 = context.getResources().getDisplayMetrics().density || 1; } catch (e) {}
        var lp = ui.alThumb.getLayoutParams();
        lp.width = Math.round(22 * 密);                    // v4.15：9dp 太细（≈1毫米）根本点不中，加宽到 22dp 才抓得住
        lp.height = 滑块高;
        lp.topMargin = top;
        try { lp.gravity = android.view.Gravity.RIGHT | android.view.Gravity.TOP; } catch (eGr) {}
        try { lp.rightMargin = Math.round(14 * 密); } catch (eRM) {}   // 往里收 14dp，避开屏幕边缘的返回手势把触摸抢走
        ui.alThumb.setLayoutParams(lp);
        ui.alThumb.setVisibility(0);
        try { if (_滑块隐计时) clearTimeout(_滑块隐计时); } catch (eC1) {}
        _滑块隐计时 = setTimeout(function () {
            _滑块隐计时 = null;
            try { ui.alThumb.setVisibility(8); } catch (eH3) {}   // v5.06：停手 1.2 秒自动隐藏
        }, 1200);
    } catch (e) {}
}
(function 相册滑块样式() {
    // v4.22：把右侧默认滚动条（主题色偏黄、太扎眼）彻底关掉；只留我们自绘的滑块，并把它调到"若有若无"。
    try {
        ui.alScroll.setVerticalScrollBarEnabled(false);
        ui.alScroll.setHorizontalScrollBarEnabled(false);
        ui.alScroll.setScrollBarFadeDuration(0);
        ui.alScroll.setScrollBarDefaultDelayBeforeFade(0);
    } catch (e) {}
    var 密 = 1; try { 密 = context.getResources().getDisplayMetrics().density || 1; } catch (e) {}
    try {
        var d = new android.graphics.drawable.GradientDrawable();
        d.setShape(android.graphics.drawable.GradientDrawable.RECTANGLE);
        d.setCornerRadius(Math.round(11 * 密));                           // 宽 22dp 的一半＝胶囊
        d.setColor(android.graphics.Color.argb(0x14, 0xFF, 0xFF, 0xFF));  // v4.22：≈8%，若有若无（仍白色）
        ui.alThumb.setBackground(d);
    } catch (e) {
        try { ui.alThumb.setBackgroundColor(android.graphics.Color.argb(0x14, 0xFF, 0xFF, 0xFF)); } catch (e2) {}
    }
    var _tbY = 0, _tbSY = 0, _tb拖 = false;
    try {
        ui.alThumb.setOnTouchListener(new JavaAdapter(android.view.View.OnTouchListener, {
            onTouch: function (v, ev) {
                var a = ev.getAction() & 255;
                if (a === 0) {   // 抓住：记起点
                    _tb拖 = true;
                    _tbY = ev.getRawY();
                    try { _tbSY = ui.alScroll.getScrollY(); } catch (e) { _tbSY = 0; }
                    try { v.setAlpha(1.0); } catch (e) {}
                    return true;
                }
                if (a === 2 && _tb拖) {   // 拖动：滑块走多少 → 页面等比走多少
                    var dy = ev.getRawY() - _tbY;
                    var 视口 = 0, 内容 = 0;
                    try { 视口 = ui.alScroll.getHeight(); } catch (e) {}
                    try { 内容 = ui.alList.getHeight(); } catch (e) {}
                    if (视口 > 0 && 内容 > 视口) {
                        var 可走滑 = 视口 - ui.alThumb.getHeight();
                        if (可走滑 > 0) {
                            var 目标 = _tbSY + Math.round(dy * (内容 - 视口) / 可走滑);
                            try { ui.alScroll.scrollTo(0, 目标); } catch (e) {}
                        }
                    }
                    return true;
                }
                if (a === 1 || a === 3) { _tb拖 = false; try { v.setAlpha(0.85); } catch (e) {} return true; }
                return true;
            }
        }));
    } catch (e) { try { 记日志("滑块拖动监听挂载失败：" + e); } catch (e2) {} }
})();

var 上次返回 = 0, 上次提示 = 0;
function onBackKey(e) {
    try { e.consumed = true; } catch (err) {}
    var now = Date.now();
    if (now - 上次返回 < 300) return;
    上次返回 = now;
    if (本地看图) { 退出单图(); return; }
    if (相册可见) { 关闭相册(); return; }
    if (单图模式) { 退出单图(); return; }
    if (ui.gridPanel.getVisibility() === 0) { 切换主视图(); return; }
    if (ui.pvPanel.getVisibility() === 0) { ui.pvPanel.setVisibility(8); return; }
    if (ui.synPanel.getVisibility() === 0) { ui.synPanel.setVisibility(8); return; }
    if (ui.setPanel.getVisibility() === 0) { ui.setPanel.setVisibility(8); return; }
    if (池后退()) { }
    else if (wv.canGoBack()) { 刚点了后退 = true; wv.goBack(); }
    else if (now - 上次提示 < 2000) { 结束(); }
    else { 上次提示 = now; toast("再按一次退出"); }
}
try { ui.emitter.on("back_pressed", onBackKey); } catch (e) {}
try { events.on("back_pressed", onBackKey); } catch (e) {}
// v3.95：切后台主动释放——相册缩略图/网页缩略图这些"闲着也是闲着"的缓存全部退掉并回收、GC 一次；
//   回前台如果相册/单图还在，就按需重建。这样"切走再回来"不再只涨不降。
function 释放后台内存() {
    try { 相册代++; } catch (e0) {}      // 作废在途载图，别把图又贴回已经丢弃的格子上
    try { 虚拟清理(); } catch (e1) {}
    try { for (var i = 0; i < 相册格.length; i++) 设图(相册格[i].img, null); } catch (e2) {}
    try { 相册格 = []; 相册队清(); 相册当前图组 = []; } catch (e3) {}
    try {
        池锁.lock();
        try {
            for (var q in 相册位图) { try { 回收位图(相册位图[q]); } catch (eB) {} }
            for (var u in 缩图缓存) { try { 回收位图(缩图缓存[u]); } catch (eC) {} }
        } catch (e4) {} finally { 相册位图 = {}; 相册位图序 = []; 缩图缓存 = {}; 缩图顺序 = []; }
    } catch (e5) {} finally { try { 池锁.unlock(); } catch (e6) {} }
    try { if (!单图模式) { 图缓存 = {}; 缓存顺序 = []; } } catch (e7) {}
    try { java.lang.System.gc(); } catch (e8) {}
    try { 记日志("切后台：已释放相册/缩略图缓存并 GC"); } catch (e9) {}
}
try {
    ui.emitter.on("pause", function () {
        try {
            var 亮 = true;
            try { 亮 = context.getSystemService(android.content.Context.POWER_SERVICE).isInteractive(); } catch (eQ) {}
            var 关 = false;
            try { 关 = activity.isFinishing(); } catch (eR2) {}
            记日志("切后台：息屏=" + (!亮) + " 正在关闭=" + 关 + " 单图=" + 单图模式 + " 相册=" + 相册可见);
        } catch (eL) {}
        try { 释放后台内存(); } catch (eP) {}
    });
    ui.emitter.on("resume", function () {
        try {
            if (相册可见) 刷新相册();
            else if (单图模式 && !本地看图) 单图显示(单图索引);
        } catch (eR) {}
    });
} catch (eH) {}
function 结束() { try { 锁释放(); } catch (e0) {} try { 退出收尾(); } catch (eY) {} try { activity.finish(); } catch (e) {} try { exit(); } catch (e) {} }
// v3.90：真退出——脚本自己的清理只能放掉"本份"，进程里旧的引擎/AutoX 自身占用清不掉；
//   唯一能保证"退出后堆全部释放"的办法就是把整个 AutoX 进程结束（狐狸助手会一起关，需重开）。
function 真退出() {
    try { 锁释放(); } catch (e0) {}
    try { 退出收尾(); } catch (e1) {}
    try { activity.finish(); } catch (e2) {}
    try { sleep(300); } catch (e3) {}
    try { 记日志("真退出：结束整个 AutoX 进程释放全部内存"); } catch (e5) {}
    try { android.os.Process.killProcess(android.os.Process.myPid()); } catch (e4) {}
}
try { events.on("exit", function () {}); } catch (e) {}

// 九、远程命令（轮询 命令文件）
function 诊断图(u) {
    threads.start(function () {
        function 指纹(b) {
            var s = "";
            try { for (var i = 0; i < Math.min(12, b.length); i++) s += ("0" + (b[i] & 0xff).toString(16)).slice(-2); } catch (e) {}
            return s;
        }
        function 试(名, 头) {
            try {
                var r = http.get(u, { headers: 头 });
                var b = r.body.bytes();
                记日志("[诊断] " + 名 + " → " + r.statusCode + " " + b.length + "B [" + 指纹(b) + "]");
            } catch (e) { 记日志("[诊断] " + 名 + " → 异常 " + e); }
        }
        var 全头 = 选头(u);
        var 概 = "";
        try {
            概 = "Referer=" + (全头["Referer"] || "(无)") + " | Cookie=" + String(全头["Cookie"] || "").length + "字符";
        } catch (e) {}
        记日志("[诊断] 现用头：" + 概);

        试("A 现用头", 全头);

        var 无R = {}; for (var k1 in 全头) 无R[k1] = 全头[k1]; delete 无R["Referer"];
        试("B 去掉Referer", 无R);

        var 同站 = {}; for (var k2 in 全头) 同站[k2] = 全头[k2];
        同站["Referer"] = "https://img3.960173.xyz/";
        试("C Referer=图站", 同站);

        var 无C = {}; for (var k3 in 全头) 无C[k3] = 全头[k3]; delete 无C["Cookie"];
        试("D 去掉Cookie", 无C);

        ui.run(function () {
            var 脚本 =
                "(function(){try{var x=new XMLHttpRequest();x.open('GET'," + JSON.stringify(u) + ",false);" +
                "x.overrideMimeType('text/plain; charset=x-user-defined');x.send();" +
                "var t=x.responseText||'';var h='';for(var i=0;i<12&&i<t.length;i++){h+=('0'+(t.charCodeAt(i)&0xff).toString(16)).slice(-2);}" +
                "return JSON.stringify({s:x.status,len:t.length,fp:h});}catch(e){return JSON.stringify({err:String(e)});}})()";
            wv.evaluateJavascript(脚本, new JavaAdapter(ValueCallback, {
                onReceiveValue: function (v) { 记日志("[诊断] E WebView内取图 → " + v); }
            }));
        });

        // F：系统下载器（手机上"浏览器下载"走的正门）
        try {
            var 名 = "诊断_" + 时间戳() + "_" + 取文件名({ u: u });
            var req = new android.app.DownloadManager.Request(android.net.Uri.parse(u));
            var hh = 选头(u);
            for (var kk in hh) { try { req.addRequestHeader(kk, hh[kk]); } catch (e) {} }
            req.setNotificationVisibility(android.app.DownloadManager.Request.VISIBILITY_VISIBLE);
            req.setDestinationInExternalPublicDir(android.os.Environment.DIRECTORY_DOWNLOADS, "批量下载/" + 名);
            var dm = context.getSystemService(android.content.Context.DOWNLOAD_SERVICE);
            var id = dm.enqueue(req);
            记日志("[诊断] F 系统下载器已入队 id=" + id);
            sleep(9000);
            var p = "/storage/emulated/0/Download/批量下载/" + 名;
            var f = new java.io.File(p);
            if (f.exists()) {
                var b2 = files.readBytes(p);
                记日志("[诊断] F 结果 → " + b2.length + "B [" + 指纹(b2) + "]");
            } else 记日志("[诊断] F 结果 → 文件还没出现");
        } catch (e) { 记日志("[诊断] F 异常 " + e); }

        记日志("[诊断] 全部完成");
    });
}

function 取证存图(bmp, 名) {
    try {
        var baos = new java.io.ByteArrayOutputStream();
        bmp.compress(android.graphics.Bitmap.CompressFormat.JPEG, 85, baos);
        var b64 = android.util.Base64.encodeToString(baos.toByteArray(), android.util.Base64.NO_WRAP);
        files.write(痕迹目录 + "/取证_" + 名 + ".b64.txt", b64);
        记日志("取证：已存 " + 名 + " jpeg字节=" + baos.size() + " b64长=" + b64.length);
        return true;
    } catch (e) { 记日志("取证存图失败 " + 名 + "：" + e); return false; }
}
function 取证像素抽检(显示bmp, p) {
    try {
        var b2 = 读图字节(p); if (!b2) return "重读字节失败";
        var opt = new android.graphics.BitmapFactory.Options();
        try { opt.inPreferredConfig = android.graphics.Bitmap.Config.ARGB_8888; } catch (e0) {}
        var ref = android.graphics.BitmapFactory.decodeByteArray(b2, 0, b2.length, opt);
        if (!ref) return "重解码失败";
        var w = 显示bmp.getWidth(), h = 显示bmp.getHeight();
        if (w !== ref.getWidth() || h !== ref.getHeight()) return "尺寸不同 显示" + w + "x" + h + " 重解" + ref.getWidth() + "x" + ref.getHeight();
        var rnd = new java.util.Random(42), 坏 = 0, N = 300;
        for (var i = 0; i < N; i++) {
            var x = rnd.nextInt(w), y = rnd.nextInt(h);
            if (显示bmp.getPixel(x, y) !== ref.getPixel(x, y)) 坏++;
        }
        return "像素抽检300点 差异" + 坏 + (坏 === 0 ? "（位图本身干净）" : "（位图被污染！）");
    } catch (e) { return "抽检异常 " + e; }
}
function 取证抓屏(名) {
    try {
        var dv = activity.getWindow().getDecorView();
        var w = 0, h = 0;
        ui.run(function () { try { w = dv.getWidth(); h = dv.getHeight(); } catch (e0) {} });
        if (w <= 0 || h <= 0) { 记日志("取证抓屏：窗口尺寸0"); return null; }
        var out = android.graphics.Bitmap.createBitmap(w, h, android.graphics.Bitmap.Config.ARGB_8888);
        var latch = new java.util.concurrent.CountDownLatch(1);
        var 码 = [-99];
        var lis = new JavaAdapter(android.view.PixelCopy.OnPixelCopyFinishedListener, {
            onPixelCopyFinished: function (r) { 码[0] = r; latch.countDown(); }
        });
        var hd = new android.os.Handler(android.os.Looper.getMainLooper());
        android.view.PixelCopy.request(activity.getWindow(), out, lis, hd);
        try { latch.await(3, java.util.concurrent.TimeUnit.SECONDS); } catch (e1) {}
        if (码[0] !== 0) { 记日志("取证抓屏：" + 名 + " PixelCopy失败 码=" + 码[0]); return null; }
        return out;
    } catch (e) { 记日志("取证抓屏异常 " + 名 + "：" + e); return null; }
}
function 取证找横图() {
    try {
        var 根 = 设置.目录;
        var 夹s = files.listDir(根);
        for (var i = 0; i < 夹s.length; i++) {
            var dp = 拼路径(根, 夹s[i]);
            var isD = false; try { isD = files.isDir(dp); } catch (e2) {}
            if (!isD) continue;
            if (末段名(dp) === 回收站名) continue;
            var fs = [];
            try { fs = files.listDir(dp, function (n) { return /\.(fox|jpe?g|png)$/i.test(n); }); } catch (e3) {}
            for (var j = 0; j < fs.length; j++) {
                var p = 拼路径(dp, fs[j]);
                try {
                    var b = 读图字节(p); if (!b) continue;
                    var opt = new android.graphics.BitmapFactory.Options(); opt.inJustDecodeBounds = true;
                    android.graphics.BitmapFactory.decodeByteArray(b, 0, b.length, opt);
                    if (opt.outWidth > opt.outHeight && opt.outWidth >= 800) return p;
                } catch (e4) {}
            }
        }
    } catch (e) { 记日志("取证找横图异常：" + e); }
    return null;
}
function 取证造图() {
    try {
        var W = 1200, H = 800, 黑 = -16777216, 白 = -1, 红 = -65536;
        var arr = java.lang.reflect.Array.newInstance(java.lang.Integer.TYPE, W * H);
        for (var y = 0; y < H; y++) {
            var 行首 = y * W;
            if (y % 32 < 4) {
                java.util.Arrays.fill(arr, 行首, 行首 + W, 黑);   // 横线行整行黑
            } else {
                java.util.Arrays.fill(arr, 行首, 行首 + W, 白);
                for (var x0 = 0; x0 < W; x0 += 32) {              // 竖线段
                    var a = 行首 + x0, b = 行首 + Math.min(x0 + 4, W);
                    java.util.Arrays.fill(arr, a, b, 黑);
                }
            }
            if (y >= H - 200) java.util.Arrays.fill(arr, 行首 + W - 200, 行首 + W, 红);   // 右下红块（后画覆盖网格）
        }
        var bm = android.graphics.Bitmap.createBitmap(W, H, android.graphics.Bitmap.Config.ARGB_8888);
        bm.setPixels(arr, 0, W, 0, 0, W, H);
        var f = new java.io.File(痕迹目录 + "/_取证测试图.jpg");
        var fos = new java.io.FileOutputStream(f);
        bm.compress(android.graphics.Bitmap.CompressFormat.JPEG, 95, fos);
        fos.close();
        bm.recycle();
        return 痕迹目录 + "/_取证测试图.jpg";
    } catch (e) { 记日志("取证造图失败：" + e); return null; }
}
function 取证行样(bm, xs, 标签) {   // 对位图按指定列采样多行，返回紧凑样本串
    try {
        var w = bm.getWidth(), h = bm.getHeight();
        var ys = [0, Math.floor(h * 0.2), Math.floor(h * 0.45), Math.floor(h * 0.55), Math.floor(h * 0.7), Math.floor(h * 0.9), h - 1];
        var s = "";
        for (var k = 0; k < ys.length; k++) {
            var y = ys[k];
            s += y + ":[";
            for (var j = 0; j < xs.length; j++) {
                var c = bm.getPixel(Math.min(xs[j], w - 1), y);
                s += (j === 0 ? "" : "/") + (c === -1 ? "白" : (c === -16777216 ? "黑" : (c === -65536 ? "红" : String(c & 0xFFFFFF))));
            }
            s += "] ";
        }
        return 标签 + "{" + s + "}";
    } catch (e) { return 标签 + "采样异常 " + e; }
}
function 取证软画(名) {
    ui.run(function () {
        try {
            var v0 = 单图活动图(); if (!v0) { 记日志("软画" + 名 + "：无活动图"); return; }
            var d0 = v0.getDrawable(); if (!d0) { 记日志("软画" + 名 + "：无drawable"); return; }
            var st = "软画" + 名 + "：视=" + v0.getWidth() + "x" + v0.getHeight() + " 类型=" + v0.getScaleType() + " alpha=" + v0.getAlpha().toFixed(2);
            try {
                var f9 = java.lang.reflect.Array.newInstance(java.lang.Float.TYPE, 9);
                v0.getImageMatrix().getValues(f9);
                st += " 矩阵=[" + f9[0] + "," + f9[1] + "," + f9[2] + ";" + f9[3] + "," + f9[4] + "," + f9[5] + "]";
            } catch (eM) {}
            // ① 视图软画（当前状态下的软件渲染全图）
            try {
                var bm1 = android.graphics.Bitmap.createBitmap(v0.getWidth(), v0.getHeight(), android.graphics.Bitmap.Config.ARGB_8888);
                var c1 = new android.graphics.Canvas(bm1);
                v0.draw(c1);
                取证存图(bm1, 名 + "_软画视图");
                st += " " + 取证行样(bm1, [540, 900], "视图软画");
                bm1.recycle();
            } catch (e1) { st += " 视图软画异常:" + e1; }
            try {
                var dw2 = d0.getIntrinsicWidth(), dh2 = d0.getIntrinsicHeight();
                var bm2 = android.graphics.Bitmap.createBitmap(dw2, dh2, android.graphics.Bitmap.Config.ARGB_8888);
                var c2 = new android.graphics.Canvas(bm2);
                d0.setBounds(0, 0, dw2, dh2);
                d0.draw(c2);
                取证存图(bm2, 名 + "_位图真容");
                st += " " + 取证行样(bm2, [616, 1100], "位图真容");
                st += " " + 位图白率(bm2, "drawable真容");
                bm2.recycle();
            } catch (e2) { st += " 位图真容异常:" + e2; }
            记日志(st);
        } catch (e) { 记日志("软画" + 名 + "异常：" + e); }
    });
}
function 取证双层状态(名) {
    ui.run(function () {
        try {
            var 层s = [["A", ui.imgA], ["B", ui.imgB]];
            for (var i = 0; i < 层s.length; i++) {
                (function (标签, v) {
                    try {
                        if (!v) { 记日志("层况" + 名 + "[" + 标签 + "]：无控件"); return; }
                        var d0 = null; try { d0 = v.getDrawable(); } catch (eD) {}
                        if (!d0) { 记日志("层况" + 名 + "[" + 标签 + "]：无图 视=" + v.getWidth() + "x" + v.getHeight() + " 类型=" + v.getScaleType() + " alpha=" + v.getAlpha().toFixed(2)); return; }
                        var f9 = java.lang.reflect.Array.newInstance(java.lang.Float.TYPE, 9);
                        try { v.getImageMatrix().getValues(f9); } catch (eM) {}
                        var s = "";
                        for (var k = 0; k < 9; k++) s += (k === 0 ? "" : ",") + f9[k];
                        var bmp = null; try { bmp = d0.getBitmap(); } catch (eB) {}
                        if (bmp) {
                            var bw = bmp.getWidth(), bh = bmp.getHeight();
                            var ys = [0, Math.floor(bh * 0.2), Math.floor(bh * 0.45), Math.floor(bh * 0.55), Math.floor(bh * 0.7), Math.floor(bh * 0.9), bh - 1];
                            var 行样 = "";
                            for (var k2 = 0; k2 < ys.length; k2++) {
                                var y = ys[k2];
                                var c1 = bmp.getPixel(616, y);
                                var c2 = bmp.getPixel(1100, y);
                                行样 += y + ":[中" + (c1 === -1 ? "白" : (c1 === -16777216 ? "黑" : String(c1))) + ",块" + (c2 === -1 ? "白" : (c2 === -65536 ? "红" : (c2 === -16777216 ? "黑" : String(c2)))) + "] ";
                            }
                            记日志("层况" + 名 + "[" + 标签 + "]：视=" + v.getWidth() + "x" + v.getHeight() + " 顶=" + v.getTop() + " 左=" + v.getLeft()
                                + " 类型=" + v.getScaleType() + " alpha=" + v.getAlpha().toFixed(2)
                                + " 矩阵=[" + s + "] drawable=" + d0.getIntrinsicWidth() + "x" + d0.getIntrinsicHeight()
                                + " 位图=" + bw + "x" + bh + " " + bmp.getConfig() + " 行样{" + 行样 + "}");
                        } else {
                            记日志("层况" + 名 + "[" + 标签 + "]：视=" + v.getWidth() + "x" + v.getHeight() + " 类型=" + v.getScaleType()
                                + " 矩阵=[" + s + "] drawable=" + d0.getIntrinsicWidth() + "x" + d0.getIntrinsicHeight() + "（取不到位图）");
                        }
                    } catch (e1) { 记日志("层况" + 名 + "[" + 标签 + "]异常：" + e1); }
                })(层s[i][0], 层s[i][1]);
            }
        } catch (e) { 记日志("层况" + 名 + "异常：" + e); }
    });
}
function 取证突发(目标倍) {
    try {
        var v0 = null, vw = 0, vh = 0;
        ui.run(function () { try { v0 = 单图活动图(); if (v0) { vw = v0.getWidth(); vh = v0.getHeight(); } } catch (e0) {} });
        if (!v0 || vw <= 0) { 记日志("取证突发：无活动图"); return; }
        for (var i = 1; i <= 30; i++) {
            (function (新倍) {
                ui.run(function () {
                    try {
                        var vv = 单图活动图(); if (!vv) return;
                        var 实k = 新倍 / 单图缩倍;
                        var fx = vw * 0.6, fy = vh * 0.55;
                        单图移X = (fx - vw / 2) * (1 - 实k) + 单图移X * 实k;
                        单图移Y = (fy - vh / 2) * (1 - 实k) + 单图移Y * 实k;
                        单图缩倍 = 新倍;
                        单图应用缩放(vv);
                    } catch (e1) {}
                });
            })(1 + (目标倍 - 1) * i / 30);
            sleep(16);
        }
    } catch (e) { 记日志("取证突发异常：" + e); }
}
function 位图白率(bmp, 名) {
    try {
        if (!bmp) return 名 + "=空";
        var w = bmp.getWidth(), h = bmp.getHeight();
        var ys = [24, 72, 136, 200, 488, 744, 160];
        var 期 = ["85", "85", "85", "85", "85", "85", "0(线)"];
        var s = 名 + "(" + w + "x" + h + "){";
        for (var i = 0; i < ys.length; i++) {
            var y = ys[i] < h ? ys[i] : h - 8, 白 = 0, N = 40;
            for (var k = 0; k < N; k++) {
                var x = Math.floor((k + 0.5) * w / N);
                var c = bmp.getPixel(x, y);
                var r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255;
                if (r > 200 && g > 200 && b > 200) 白++;
            }
            s += y + "=" + Math.round(白 / N * 100) + "%(期" + 期[i] + ") ";
        }
        return s + "}";
    } catch (e) { return 名 + "抽检异常:" + e; }
}
function 取证三刻(名) {
    threads.start(function () {
        var 序 = [0, 300, 1000];
        for (var i = 0; i < 序.length; i++) {
            if (i > 0) sleep(序[i] - 序[i - 1]);
            (function (ms) {
                ui.run(function () {
                    try {
                        var v0 = 单图活动图();
                        if (!v0) { 记日志("三刻@" + ms + "ms：无活动图"); return; }
                        var d0 = v0.getDrawable();
                        if (!d0) { 记日志("三刻@" + ms + "ms：无drawable"); return; }
                        var dw = d0.getIntrinsicWidth(), dh = d0.getIntrinsicHeight();
                        if (dw <= 0 || dh <= 0) { 记日志("三刻@" + ms + "ms：drawable尺寸0"); return; }
                        var bm = android.graphics.Bitmap.createBitmap(dw, dh, android.graphics.Bitmap.Config.ARGB_8888);
                        var c = new android.graphics.Canvas(bm);
                        d0.setBounds(0, 0, dw, dh);
                        d0.draw(c);
                        var 附加 = "";
                        try {
                            var 内 = null, 类 = d0.getClass(), 字段 = null;
                            while (类 && !字段) { try { 字段 = 类.getDeclaredField("mBitmap"); } catch (eX) { 类 = 类.getSuperclass(); } }
                            if (字段) { 字段.setAccessible(true); 内 = 字段.get(d0); }
                            if (内) {
                                附加 = " | 内位图=" + 内.getWidth() + "x" + 内.getHeight()
                                     + " 密度=" + 内.getDensity()
                                     + " 哈希=" + java.lang.System.identityHashCode(内)
                                     + " 白率[" + 位图白率(内, "内位图") + "]";
                            } else 附加 = " | 反射取不到位图";
                        } catch (eR) { 附加 = " | 反射异常:" + eR; }
                        记日志("白率 " + 位图白率(bm, 名 + "@" + ms + "ms") + 附加);
                        bm.recycle();
                        try {
                            if (内) {
                                var bmA = android.graphics.Bitmap.createBitmap(内.getWidth(), 内.getHeight(), android.graphics.Bitmap.Config.ARGB_8888);
                                var cA = new android.graphics.Canvas(bmA);
                                cA.drawBitmap(内, 0, 0, null);
                                记日志("对照甲·直画 " + 位图白率(bmA, "直画"));
                                bmA.recycle();
                                var 原密 = 内.getDensity();
                                内.setDensity(0);
                                var bmB = android.graphics.Bitmap.createBitmap(dw, dh, android.graphics.Bitmap.Config.ARGB_8888);
                                var cB = new android.graphics.Canvas(bmB);
                                d0.setBounds(0, 0, dw, dh);
                                d0.draw(cB);
                                记日志("对照乙·密度归零(原" + 原密 + ") " + 位图白率(bmB, "密零"));
                                bmB.recycle();
                                内.setDensity(原密);
                            }
                        } catch (eC) { 记日志("对照异常:" + eC); }
                    } catch (e) { 记日志("三刻@" + ms + "ms 异常:" + e); }
                });
            })(序[i]);
        }
    });
}
function 字节指纹(b) {
    try {
        if (!b) return "空";
        var sum = 0;
        for (var i = 0; i < b.length; i += 997) sum += (b[i] & 255);
        return "len=" + b.length + " 首=" + (b[0] & 255) + "/" + (b[1] & 255) + " 尾=" + (b[b.length - 2] & 255) + "/" + (b[b.length - 1] & 255) + " 隔和=" + sum;
    } catch (e) { return "指纹异常:" + e; }
}
function 捏合取证() {
    threads.start(function () {
        try {
            try { device.wakeUp(); } catch (eW) {}
            var p = 取证造图();
            if (p) 记日志("取证：用自造网格测试图");
            else { 记日志("取证：造图失败，结束"); return; }
            var bA = 读图字节(p);
            var 指A = 字节指纹(bA);
            var bB = 读图字节(p);
            记日志("字节指纹①两次读：" + 指A + (指A === 字节指纹(bB) ? "（一致）" : "【两次读不一致！！】"));
            var bmp1 = 解码看图(p);
            if (!bmp1) { 记日志("取证：解码失败 " + p); return; }
            记日志("白率 " + 位图白率(bmp1, "解1_刚解出"));
            ui.run(function () { 进入看图([p], 0); });
            sleep(1500);
            记日志("白率 " + 位图白率(bmp1, "解1_进图1.5s后"));
            var bmp2 = 解码看图(p);
            记日志("白率 " + 位图白率(bmp2, "解2_刚解出"));
            if (bmp2) { ui.run(function () { 显示位图(bmp2); }); sleep(600); 记日志("白率 " + 位图白率(bmp2, "解2_显示0.6s后")); }
            var bmp3 = 解码看图(p);
            记日志("白率 " + 位图白率(bmp3, "解3_刚解出")
                + (bmp3 ? " | 解3对象 哈希=" + java.lang.System.identityHashCode(bmp3)
                    + " 密度=" + bmp3.getDensity() + " 宽高=" + bmp3.getWidth() + "x" + bmp3.getHeight() : ""));
            if (bmp3) {
                ui.run(function () { 显示位图(bmp3); });
                取证三刻("解3");
                sleep(600);
                记日志("白率 " + 位图白率(bmp3, "解3_显示0.6s后"));
            }
            取证双层状态("进图后");
            取证突发(2.5);
            取证双层状态("突发后");
            取证软画("突发后");
            var c1 = 取证抓屏("burst_now"); if (c1) 取证存图(c1, "突发_立即");
            sleep(800);
            var c2 = 取证抓屏("burst_settled"); if (c2) 取证存图(c2, "突发_稳");
            记日志("白率 " + 位图白率(bmp3, "解3_突发后回抽"));
            var bmp4 = 解码看图(p);
            记日志("白率 " + 位图白率(bmp4, "解4_刚解出"));
            if (bmp4) { ui.run(function () { 显示位图(bmp4); }); }
            sleep(100);
            取证双层状态("叠化中");
            ui.run(function () { 单图缩倍 = 2.5; 单图移X = 0; 单图移Y = 0; 单图应用缩放(单图活动图()); });
            var c3 = 取证抓屏("fade_now"); if (c3) 取证存图(c3, "叠化中_立即");
            sleep(800);
            var c4 = 取证抓屏("fade_settled"); if (c4) 取证存图(c4, "叠化中_稳");
            记日志("白率 " + 位图白率(bmp4, "解4_叠化稳后回抽"));
            // C. 软件渲染层同样跑一轮突发
            ui.run(function () {
                try { ui.imgA.setLayerType(android.view.View.LAYER_TYPE_SOFTWARE, null); } catch (e5) {}
                try { ui.imgB.setLayerType(android.view.View.LAYER_TYPE_SOFTWARE, null); } catch (e6) {}
            });
            ui.run(function () { 单图缩倍 = 1; 单图移X = 0; 单图移Y = 0; 单图缩放复位(单图活动图()); });
            sleep(300);
            取证突发(2.5);
            var c5 = 取证抓屏("sw_burst"); if (c5) 取证存图(c5, "sw_突发");
            ui.run(function () {
                try { ui.imgA.setLayerType(android.view.View.LAYER_TYPE_NONE, null); } catch (e7) {}
                try { ui.imgB.setLayerType(android.view.View.LAYER_TYPE_NONE, null); } catch (e8) {}
            });
            ui.run(function () { try { 退出单图(); } catch (e9) {} });   // 还原现场
            记日志("取证完成（六时刻白率已记＋五张抓图已落 b64）");
        } catch (e) { 记日志("取证异常：" + e); }
    });
}

function 执行命令(行) {
    行 = String(行 || "").replace(/^\s+|\s+$/g, "");
    if (!行) return;
    记日志("收到命令：" + 行);
    var sp = 行.indexOf(" ");
    var 头 = sp < 0 ? 行 : 行.substring(0, sp);
    var 参 = sp < 0 ? "" : 行.substring(sp + 1).replace(/^\s+|\s+$/g, "");
    switch (头) {
        case "诊断图": 诊断图(参); break;
        // v3.55 自检：拿一个绝不存在的假 key 走一遍 DeleteObjects，验证签名/Content-MD5 通路（不删任何真数据）
        case "测批量删": {
            threads.start(function () {
                try {
                    var 假 = [同_镜像前缀 + "__批量删自检_" + Date.now() + ".tmp"];
                    var 结 = 同_批量删(假);
                    记日志("批量删自检：发出 " + 假.length + " 个 → 好 " + 结.好.length + " 坏 " + 结.坏.length +
                        (结.好.length === 1 ? "（通路正常）" : "（异常，看上面错误）"));
                } catch (eQ) { 记日志("批量删自检失败：" + eQ); }
            });
            break;
        }
        // v3.55 自检：拿一个真实存在的 key 试服务端复制，把码和报错原文记下来（副本用完即删）
        case "测复制": {
            threads.start(function () {
                try {
                    var 凭据 = 同_取凭据();
                    if (!凭据) { 记日志("复制自检：没凭据"); return; }
                    var 旧键 = 同_镜像前缀 + 参;
                    var 新键 = 同_镜像前缀 + "__复制自检_" + Date.now() + ".tmp";
                    var 源 = "/" + 凭据.桶 + "/" + 同_严格(旧键, true);
                    var r = 同_请求("PUT", 新键, null, null, { "x-amz-copy-source": 源 });
                    记日志("复制自检：码=" + r.码 + " 源=" + 源 + " 文=" + String(r.文 || "").substring(0, 400));
                    try { 同_请求("DELETE", 新键, null, null); } catch (eD) { }
                } catch (eR) { 记日志("复制自检失败：" + eR); }
            });
            break;
        }
        case "捏合取证": 捏合取证(); break;
        case "试抓":
            try {
                var nS = parseFloat(参); if (!(nS >= 1 && nS <= 6)) nS = 1;
                var vS = 单图活动图();
                if (!vS) { 记日志("试抓：无活动图（先发 看图 N 进一张）"); break; }
                var 命S = nS;
                threads.start(function () {
                    try {
                        ui.run(function () {
                            try {
                                单图缩视图 = vS; 单图移X = 0; 单图移Y = 0;
                                if (命S <= 1.02) { 单图缩倍 = 1; 单图缩放复位(vS); }
                                else { 单图缩倍 = 命S; 单图应用缩放(vS); }
                            } catch (eA) { 记日志("试抓设倍异常：" + eA); }
                        });
                        sleep(900);
                        var 名S = "试抓_倍" + String(命S).replace(".", "_");
                        缩放体检();
                        try {
                            var b2 = android.graphics.Bitmap.createBitmap(vS.getWidth(), vS.getHeight(), android.graphics.Bitmap.Config.ARGB_8888);
                            vS.draw(new android.graphics.Canvas(b2));
                            记日志("试抓 " + 名S + " " + 位图白率(b2, "软画"));
                            取证存图(b2, 名S + "_软画");
                        } catch (eB) { 记日志("试抓软画失败：" + eB); }
                        try {
                            var p2 = 取证抓屏(名S);
                            if (p2) 取证存图(p2, 名S + "_真合成");
                        } catch (eC) { 记日志("试抓抓屏失败：" + eC); }
                    } catch (eD) { 记日志("试抓异常：" + eD); }
                });
            } catch (eE) { 记日志("试抓启动异常：" + eE); }
            break;
        case "动画": 淡入动画开 = (参 === "开" || 参 === "1" || 参 === "true"); 记日志("淡入动画＝" + (淡入动画开 ? "开" : "关")); break;
        case "打开": case "open": 打开(参); break;
        case "抓图": case "grab": 抓图(); break;
        case "下载": case "dl": 开始下载(); break;
        case "单图": 进入单图(参 ? (parseInt(参, 10) - 1) : 0); break;   // 省略＝第 1 张
        case "上一张": 单图上一张(); break;
        case "下一张": 单图下一张(); break;
        case "单下": 单图下载下一张(); break;
        case "退单图": 退出单图(); break;
        case "前置": case "唤醒":
            try {
                var _act = (typeof activity !== "undefined" && activity) ? activity : context;
                var _i = new android.content.Intent(_act, _act.getClass());
                _i.addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK | android.content.Intent.FLAG_ACTIVITY_REORDER_TO_FRONT);
                _act.startActivity(_i);
                记日志("已把窗口提请到前台");
            } catch (e) { 记日志("前置失败：" + e); }
            break;
        case "清池": case "清空池":
            全部图 = []; 列表 = []; 选中 = []; 抓图页 = ""; 重开池 = true;
            try { 重刷视图(); 刷新信息(); } catch (e) {}
            记日志("图片池已清空（下次抓图从零起）");
            落状态("已清池");
            break;
        case "全选": for (var i = 0; i < 选中.length; i++) 选中[i] = true; 刷新全部边框(); 刷新信息(); break;
        case "全不": for (var j = 0; j < 选中.length; j++) 选中[j] = false; 刷新全部边框(); 刷新信息(); break;
        case "反选": for (var q = 0; q < 选中.length; q++) 选中[q] = !选中[q]; 刷新全部边框(); 刷新信息(); break;
        case "顺序": 设顺序(参); break;
        case "倒序": 设置.倒序 = (参 === "开" || 参 === "1" || 参 === "true"); 存设置(); 刷新设置显示(); if (全部图.length) { 重新计算列表(); 重刷视图(); } break;
        case "最小宽": 设置.最小宽 = parseInt(参, 10) || 0; 存设置(); 刷新设置显示(); if (全部图.length) { 重新计算列表(); 重刷视图(); } break;
        case "最小高": 设置.最小高 = parseInt(参, 10) || 0; 存设置(); 刷新设置显示(); if (全部图.length) { 重新计算列表(); 重刷视图(); } break;
        case "最大宽": 设置.最大宽 = parseInt(参, 10) || 0; 存设置(); 刷新设置显示(); if (全部图.length) { 重新计算列表(); 重刷视图(); } break;
        case "最大高": 设置.最大高 = parseInt(参, 10) || 0; 存设置(); 刷新设置显示(); if (全部图.length) { 重新计算列表(); 重刷视图(); } break;
        case "目录": 设置.目录 = 参; 存设置(); 刷新设置显示(); break;
        case "referer": case "带Referer":
            设置.带Referer = (参 === "开" || 参 === "1" || 参 === "true");
            存设置(); 刷新设置显示();
            记日志("Referer 开关 → " + (设置.带Referer ? "带" : "不带"));
            break;
        case "状态": 落状态("手动查询"); break;
        case "预存": case "预存全页":
            设置.预存全页 = (参 === "开" || 参 === "1" || 参 === "true");
            存设置(); 刷新设置显示();
            记日志("预存全页 开关 → " + (设置.预存全页 ? "开" : "关"));
            if (设置.预存全页) 启动预热();
            break;
        case "启动页": case "启动打开":
            设启动页(参 || "");
            记日志("启动页 → " + 设置.启动页);
            break;
        case "实时搬图":
            设置.实时搬图 = (参 === "开" || 参 === "1" || 参 === "true");
            存设置(); 刷新设置显示();
            记日志("实时搬图 开关 → " + (设置.实时搬图 ? "开" : "关"));
            break;
        case "缓存上限":
            设缓存上限(参);
            记日志("缓存上限 → " + ((parseInt(参, 10) || 0) <= 0 ? "不限制" : (参 + "MB")));
            break;
        case "缓存整理": {
            缓存上次整理 = 0;
            var 前 = 本地缓存MB();
            整理缓存();
            记日志("手动缓存整理：" + 前 + "MB → " + 本地缓存MB() + "MB");
            落状态("已整理缓存");
            break;
        }
        case "清本地缓存":
            记日志("清本地缓存：删了 " + 清本地缓存() + " 个文件");
            落状态("已清本地缓存");
            break;
        case "虚拟化": {
            if (参 === "开" || 参 === "关" || 参 === "1" || 参 === "0" || 参 === "on" || 参 === "off") {
                var 新 = (参 === "开" || 参 === "1" || 参 === "on");
                if (新 !== 虚拟开) {
                    虚拟开 = 新;
                    记日志("虚拟网格开关（本次运行）＝" + (虚拟开 ? "开" : "关"));
                    if (相册可见) ui.run(function () { try { 刷新相册(); } catch (e) {} });
                }
            } else 记日志("虚拟网格当前＝" + (虚拟开 ? "开" : "关"));
            break;
        }
        case "缩略图": {
            if (参 === "开" || 参 === "关" || 参 === "1" || 参 === "0" || 参 === "on" || 参 === "off") {
                缩略图缓存开 = (参 === "开" || 参 === "1" || 参 === "on");
                if (缩略图缓存开) { 缩图工已起 = false; 缩图巡线已起 = false; }
                记日志("缩略图缓存开关（本次运行）＝" + (缩略图缓存开 ? "开" : "关"));
            }
            var 统 = 缩略图统计(), 样 = [];
            (function 采(d) {
                var 列 = []; try { 列 = files.listDir(d); } catch (e) { return; }
                for (var i = 0; i < 列.length && 样.length < 3; i++) {
                    var p = 拼路径(d, 列[i]), isD = false;
                    try { isD = files.isDir(p); } catch (e) {}
                    if (isD) 采(p); else 样.push(String(p).replace(缩略图根() + "/", ""));
                }
            })(缩略图根());
            记日志("缩略图缓存：共 " + 统.n + " 个 / " + 统.mb + "MB" + (样.length ? "  样例=" + 样.join(" | ") : "  (空)"));
            break;
        }
        case "缩略图清理":
            记日志("缩略图清理（强制）：删了 " + 清理缩略图() + " 个");
            break;
        case "清空缩略图":
            删目录内容(缩略图根()); 相册位图 = {}; 相册位图序 = [];
            缩图索引 = {}; 缩图索引夹文件 = {};
            记日志("缩略图缓存：已清空（远程）");
            break;
        case "排布": case "全图排布":
            设全图排布(参);
            记日志("全图排布 → " + 设置.全图排布);
            break;
        case "凑竖版": case "智能凑竖版":
            设智能凑竖版(参 === "开" || 参 === "1" || 参 === "true");
            记日志("智能凑竖版 开关 → " + (设置.智能凑竖版 ? "开" : "关"));
            break;
        case "凑竖版N":
            设置.凑竖版N = Math.max(1, Math.min(50, parseInt(参, 10) || 7));
            存设置(); 刷新设置显示();
            记日志("智能凑竖版 N → " + 设置.凑竖版N);
            if (全部图.length) 重刷视图();
            break;
        case "视图": case "模式": case "主视图": case "结果视图":
            if (参 === "原" || 参 === "原版") 设主视图("原");
            else if (参 === "缩" || 参 === "缩略") 设主视图("缩");
            else 设主视图(设置.主视图 === "缩" ? "原" : "缩");
            break;
        case "智能":
            智能按钮();
            落状态("已触发智能按钮");
            break;
        case "历史":
            if (设置.历史URL && 设置.历史URL.length) { 记日志("历史 " + 设置.历史URL.length + " 条"); 选历史(); }
            else { 记日志("历史为空"); toast("还没有打开记录"); }
            break;
        case "收藏":
            if (设置.收藏 && 设置.收藏.length) { 记日志("收藏 " + 设置.收藏.length + " 条"); 弹收藏列表(); }
            else { 记日志("收藏为空"); toast("还没有收藏"); }
            break;
        case "加收藏": case "切换收藏":
            切换收藏();
            落状态("已切换收藏");
            break;
        case "刷新": case "reload": case "刷新页面":
            刷新页();
            落状态("已刷新页面");
            break;
        case "相册": case "album": if (相册可见) 关闭相册(); else 打开相册(); break;
        case "打勾测": case "多选测":
            (function () {
                if (!相册可见) 打开相册();
                var 表 = 相册当前图组 || [];
                if (!表.length) { 记日志("打勾测：相册当前没有图（先展开一个夹）"); return; }
                var p = 表[0];
                相册进入选择(p);
                var 报 = "没找到格子";
                for (var bi = 0; bi < 虚板表.length; bi++) {
                    var B = 虚板表[bi];
                    for (var r in B.挂) {
                        var cs = B.挂[r].cells;
                        for (var c = 0; c < cs.length; c++) {
                            if (cs[c].p === p) {
                                var q = cs[c].圈;
                                报 = "圈=" + (!!q) + " vis=" + (q ? q.getVisibility() : "-") + " txt=" + (q ? String(q.getText()) : "-");
                            }
                        }
                    }
                }
                if (报 === "没找到格子") {
                    for (var gi = 0; gi < 相册格.length; gi++) {
                        if (相册格[gi].path === p) {
                            var q2 = 相册格[gi].圈;
                            报 = "格圈=" + (!!q2) + " vis=" + (q2 ? q2.getVisibility() : "-") + " txt=" + (q2 ? String(q2.getText()) : "-");
                        }
                    }
                }
                var 条报 = "";
                try { 条报 = " 条vis=" + ui.alSelBar.getVisibility() + " 条文=" + String(ui.asInfo.getText()); } catch (eT) { 条报 = " 条E:" + eT; }
                var 像素报 = "";
                try {
                    var dv = activity.getWindow().getDecorView();
                    dv.setDrawingCacheEnabled(true);
                    var bmp = dv.getDrawingCache();
                    if (bmp) {
                        var 白 = 0, 总 = 0;
                        for (var yy = 745; yy < 850; yy += 3) {
                            for (var xx = 26; xx < 105; xx += 3) {
                                总++;
                                var c = bmp.getPixel(xx, yy);
                                if (android.graphics.Color.red(c) > 205 && android.graphics.Color.green(c) > 205 && android.graphics.Color.blue(c) > 205) 白++;
                            }
                        }
                        try { dv.setDrawingCacheEnabled(false); } catch (eD) {}
                        像素报 = " 勾区白像素=" + 白 + "/" + 总;
                    } else 像素报 = " 无drawingCache";
                } catch (eP) { 像素报 = " 像素E:" + eP; }
                记日志("打勾测：" + 末段名(p) + " 选择模式=" + 相册选择模式 + " 选中=" + 相册选中数() + " " + 报 + 条报 + 像素报);
            })();
            break;
        case "播完测": case "跳夹测":
            (function () {
                if (!相册可见) 打开相册();
                var 表 = 相册当前图组 || [];
                if (!表.length) { 记日志("播完测：相册当前没有图（先展开一个夹）"); return; }
                进入看图(表, 表.length - 1);
                var 前夹 = 末段名(文件父夹(表[表.length - 1]));
                看图下一张();
                var 后夹 = (看图列表.length && 看图索引 >= 0) ? 末段名(文件父夹(看图列表[看图索引])) : "?";
                记日志("播完测：" + 前夹 + "（" + 表.length + " 张末张）→ " + 后夹 + "（新夹 " + 看图列表.length + " 张，位置 " + (看图索引 + 1) + "）");
            })();
            break;
        case "格坐标": case "相册格坐标":
            (function () {
                var o = [], n = 0;
                for (var bi = 0; bi < 虚板表.length && n < 4; bi++) {
                    var B = 虚板表[bi];
                    for (var r in B.挂) {
                        var cs = B.挂[r].cells;
                        for (var c = 0; c < cs.length && n < 4; c++) {
                            if (!cs[c].p) continue;
                            var xy = java.lang.reflect.Array.newInstance(java.lang.Integer.TYPE, 2);
                            try { cs[c].框.getLocationOnScreen(xy); } catch (e) {}
                            var 宽 = 0, 高 = 0;
                            try { 宽 = cs[c].框.getWidth(); 高 = cs[c].框.getHeight(); } catch (e2) {}
                            o.push(末段名(cs[c].p).substring(0, 20) + "@" + (xy[0] + Math.round(宽 / 2)) + "," + (xy[1] + Math.round(高 / 2)) + "[w" + 宽 + "h" + 高 + "]");
                            n++;
                        }
                    }
                }
                记日志("格坐标(" + n + ")：" + (o.join(" ; ") || "虚板无格"));
            })();
            break;
        case "看图": case "相册看图":
            if (!相册可见) 打开相册();
            var _看表 = 相册当前图组 || [];
            if (!_看表.length) { toast("相册里还没有可看的图"); 记日志("看图命令：相册空"); }
            else 进入看图(_看表, 参 ? (parseInt(参, 10) || 0) : 0);
            break;
        case "加密": case "批量加密": 批量加密(); break;
        case "排序": case "相册排序": 设相册排序(参); break;
        case "进入排序": 相册开始排序(); break;
        case "选第": case "勾第":
            (function () {
                if (!相册可见) 打开相册();
                var 表 = 相册当前图组 || [];
                if (!表.length) { 记日志("选第：相册当前没有图（先展开夹）"); return; }
                var ts = String(参 || "1").split(",");
                相册进入选择(表[(parseInt(ts[0], 10) || 1) - 1]);
                for (var i = 1; i < ts.length; i++) {
                    var idx = (parseInt(ts[i], 10) || 1) - 1;
                    if (idx >= 0 && idx < 表.length && !相册选中[表[idx]]) 相册切换选中(表[idx]);
                }
                记日志("选第：已选 " + 相册选中数() + " 张（请求 " + ts.join("/") + "）");
            })();
            break;
        case "插第": 相册执行插入((相册当前图组 || [])[(parseInt(参, 10) || 1) - 1]); break;
        case "滚位": case "滚动位":
            (function () {
                var y = 0; try { y = ui.alScroll.getScrollY(); } catch (e) {}
                if (参 !== "" && 参 != null && !isNaN(parseInt(参, 10))) {
                    var ty = parseInt(参, 10);
                    try { ui.alScroll.scrollTo(0, ty); } catch (e2) {}
                    try { 虚拟刷(); } catch (e3) {}
                    try { y = ui.alScroll.getScrollY(); } catch (e4) {}
                    记日志("滚位：滚到 " + ty + "，实际 y=" + y);
                } else 记日志("滚位：当前 y=" + y + "·排序模式=" + 相册排序模式);
            })();
            break;
        case "排序键表": case "前缀核验":
            (function () {
                var 表 = 相册当前图组 || [], s = [];
                for (var i = 0; i < 表.length && i < 12; i++) s.push(末段名(表[i]));
                记日志("排序键表(" + 表.length + " 张)：" + s.join("  |  "));
            })();
            break;
        case "加密状态":
            (function () {
                var s = [], list = [];
                try { list = files.listDir(设置.目录); } catch (e) {}
                for (var i = 0; i < list.length; i++) {
                    var p = 拼路径(设置.目录, list[i]), isD = false;
                    try { isD = files.isDir(p); } catch (e) {}
                    if (!isD) continue;
                    if (末段名(p) === 回收站名) continue;
                    var c = 夹图计数(p);
                    if (c.总 > 0) s.push(去前缀(末段名(p)) + "=" + (c.未 > 0 ? "未加密" : "已加密") + "(" + c.总 + ")");
                }
                if (!s.length) s.push("(没有含图夹子)");
                记日志("加密状态：" + s.slice(0, 10).join("  "));
            })();
            break;
        case "封面表": case "宫格表":
            (function () {
                var s = [], list = [];
                try { list = files.listDir(设置.目录); } catch (e) {}
                for (var i = 0; i < list.length; i++) {
                    var p = 拼路径(设置.目录, list[i]), isD = false;
                    try { isD = files.isDir(p); } catch (e) {}
                    if (!isD) continue;
                    var 名0 = 末段名(p);
                    if (名0 === 回收站名 || 名0 === 缩略图夹名) continue;
                    if (夹图计数(p).总 <= 0) continue;
                    var 自身 = 夹首图(p) ? "有" : "无";
                    var 宫 = 夹封面格(p, 4);
                    s.push(夹显名(名0) + "〔自己" + 自身 + "图·封面" + 宫.length + "格"
                        + (宫.length ? "·空" + (function () { var z = 0; for (var q = 0; q < 宫.length; q++) if (!宫[q]) z++; return z; })() : "")
                        + "〕");
                }
                if (!s.length) s.push("(没有含图夹子)");
                记日志("封面表：" + s.slice(0, 10).join("  "));
                落状态("已查封面表");
            })();
            break;
        case "展夹": case "展开最新夹":
            (function () {
                var L = [], list = [], 最新 = "";
                try { list = files.listDir(设置.目录); } catch (e) {}
                for (var i = 0; i < list.length; i++) {
                    var p = 拼路径(设置.目录, list[i]), isD = false;
                    try { isD = files.isDir(p); } catch (e) {}
                    if (!isD) continue;
                    var 名0 = 末段名(p);
                    if (名0 === 回收站名 || 名0 === 缩略图夹名) continue;
                    var k = 夹前缀键(p);
                    if (k > 最新) { 最新 = k; L = [p]; } else if (k === 最新) L.push(p);
                }
                if (!L.length) { toast("没有可展开的夹"); return; }
                清展开();
                展开加枝(L[0]);
                相册展开夹 = L[0];
                刷新相册();
                记日志("展夹：" + 末段名(相册展开夹));
            })();
            break;
        case "相册选":
            (function () {
                var n = parseInt(参, 10) || 1;
                var p = (相册当前图组 || [])[n - 1];
                if (!p) { toast("没有第 " + n + " 张"); return; }
                相册进入选择(p);
                记日志("相册选：第 " + n + " 张 " + 末段名(p));
            })();
            break;
        case "单图按钮": 设单图按钮模式(参 === "竖版" ? "竖版" : "底部"); break;
        case "按钮边":
            (function () {
                var v = parseInt(参, 10);
                if (v > 0) { 设置.单图按钮边 = Math.max(38, Math.min(90, v)); 存设置(); }
                刷新相册设置显示();
                if (单图模式) 应用单图按钮布局();
                记日志("按钮边：设 " + 设置.单图按钮边 + " / 实际 " + 生效单图按钮边()
                    + " / 上限 " + 单图按钮上限dp() + " / 可见 " + 单图按钮可见数() + " 个");
            })();
            break;
        case "本地收藏":
            (function () {
                var 收 = 设置.本地收藏 || [], 名N = 0;
                for (var i = 0; i < 收.length; i++) if (收藏项是名(收[i])) 名N++;
                记日志("本地收藏：共 " + 收.length + " 条（按文件名 " + 名N + " / 按路径 " + (收.length - 名N) + "）· 当前能显示 " + 有效收藏数() + " 张");
            })();
            落状态("已查本地收藏");
            break;
        case "相册平铺": case "相册文件夹":
            相册模式 = (头 === "相册平铺") ? "平铺" : "文件夹";
            设置.相册模式 = 相册模式; 存设置();
            相册收藏视图 = false; 清展开();
            if (!相册可见) 打开相册(); else 刷新相册();
            break;
        case "收藏视图": case "相册收藏": 相册看收藏(); break;
        case "回收站": case "看回收站": 相册看回收站(true); break;
        case "撤回": case "回收撤回":
            if (!相册回收视图) 相册看回收站(true);
            相册撤回();
            break;
        case "删除选中": 相册批量删除(true); break;
        case "删除快照":
            记日志("删除快照：" + (上次删除 ? (上次删除.数 + " 张 / 剩 " + Math.max(0, Math.round((60000 - (Date.now() - 上次删除.时)) / 1000)) + " 秒") : "无"));
            break;
        case "撤回删除": ui.run(function () { 撤回上次删除(); }); break;
        case "回收展开": case "回收展夹":
            ui.run(function () {
                if (!相册回收视图) { 相册回收视图 = true; 相册收藏视图 = false; 清展开(); 相册退出选择(); }
                相册模式 = "文件夹";
                var 根 = 回收站根(), best = "", bk = "", L = [];
                try { L = files.listDir(根); } catch (e) {}
                for (var i = 0; i < L.length; i++) {
                    var p = 拼路径(根, L[i]), isD = false;
                    try { isD = files.isDir(p); } catch (e) {}
                    if (!isD) continue;
                    var k = 夹前缀键(p);
                    if (k > bk) { bk = k; best = p; }
                }
                if (!best) { toast("回收站里没有批次"); 记日志("回收展开：空"); return; }
                清展开();
                展开加枝(best);
                相册展开夹 = best;
                真刷新相册();
                记日志("回收展开：" + 末段名(best) + " 张数=" + (相册当前图组 || []).length);
            });
            break;
        case "回收站表":
            (function () {
                var 根 = 回收站根(), s = [], 批 = [];
                try { 批 = files.listDir(根); } catch (e) {}
                for (var i = 0; i < 批.length; i++) {
                    var bp = 拼路径(根, 批[i]), isD = false;
                    try { isD = files.isDir(bp); } catch (e) {}
                    if (!isD) continue;
                    var t = 收集相册图(bp, true);
                    s.push(末段名(bp) + "=" + t.length + (t.length ? ("[" + 去前缀(末段名(t[0])) + "]") : ""));
                }
                if (!s.length) s.push("(回收站为空)");
                记日志("回收站：" + s.slice(0, 10).join("  "));
            })();
            break;
        case "回收选":
            ui.run(function () {
                if (!相册回收视图) {   // 必须当场铺完再选，不能等异步刷新
                    相册回收视图 = true; 相册收藏视图 = false; 清展开();
                    相册退出选择(); 真刷新相册();
                }
                var n = parseInt(参, 10) || 1;
                var p = (相册当前图组 || [])[n - 1];
                if (!p) { toast("回收站没有第 " + n + " 张"); return; }
                相册进入选择(p);
                记日志("回收选：第 " + n + " 张 " + 末段名(p));
            });
            break;
        case "夹子时间": case "夹子时间表":
            (function () {
                var s = [], list = [];
                try { list = files.listDir(设置.目录); } catch (e) {}
                for (var i = 0; i < list.length; i++) {
                    var p = 拼路径(设置.目录, list[i]), isD = false;
                    try { isD = files.isDir(p); } catch (e) {}
                    if (isD && 数图(p, true) > 0 && 末段名(p) !== 回收站名) s.push(末段名(p) + "=[" + 夹子时间短(p) + "]");
                }
                if (!s.length) s.push("(没有含图夹子)");
                记日志("夹子时间：" + s.slice(0, 8).join("  "));
            })();
            break;
        case "布局诊断": case "宽度诊断":
            (function () {
                var dm = context.getResources().getDisplayMetrics();
                var lw = -1, sw = -1, 行宽 = -1;
                try { lw = ui.alList.getWidth(); } catch (e) {}
                try { sw = ui.alScroll.getWidth(); } catch (e) {}
                try { if (相册格.length && 相册格[0].框) 行宽 = 相册格[0].框.getParent().getWidth(); } catch (e) {}
                记日志("布局诊断：屏宽=" + dm.widthPixels + " 密度=" + dm.density + " 列表宽=" + lw + " 滚动宽=" + sw + " 行宽=" + 行宽 + " 格宽=" + 相册格宽px);
            })();
            break;
        case "相册体检": case "体检":
            ui.run(function () {
                try {
                    var n = 相册格.length;
                    var 行 = 0; try { 行 = ui.alList.getChildCount(); } catch (e) {}
                    if (!n) { 记日志("相册体检：相册没开或没有格子（先打开相册，最好平铺）"); return; }
                    var R = 30;
                    var t0 = java.lang.System.currentTimeMillis();
                    for (var r = 0; r < R; r++) for (var k = 0; k < n; k++) { var g = 相册格[k]; if (g.框) { var _y1 = 相册格的顶(g.框); } }
                    var t1 = java.lang.System.currentTimeMillis();
                    for (var r2 = 0; r2 < R; r2++) for (var k2 = 0; k2 < n; k2++) { var g2 = 相册格[k2]; var _y2 = g2.顶; }
                    var t2 = java.lang.System.currentTimeMillis();
                    var t3 = java.lang.System.currentTimeMillis(); 相册刷新可见(); var t4 = java.lang.System.currentTimeMillis();
                    var 冷 = -1;
                    try {
                        var p0 = 相册格[0].path;
                        释放相册位图(p0);
                        var t5 = java.lang.System.currentTimeMillis();
                        相册取图(p0);
                        var t6 = java.lang.System.currentTimeMillis();
                        冷 = t6 - t5;
                    } catch (e) {}
                    var 顶0 = -1; try { 顶0 = 相册格[0].顶; } catch (e) {}
                    记日志("相册体检：格数=" + n + " 行数=" + 行 + " 顶0=" + 顶0 +
                        " | 旧父链×" + (R * n) + "=" + (t1 - t0) + "ms" +
                        " | 新缓存×" + (R * n) + "=" + (t2 - t1) + "ms" +
                        " | 单次刷新=" + (t4 - t3) + "ms | 冷取图=" + 冷 + "ms");
                } catch (e) { 记日志("相册体检异常：" + e); }
            });
            break;
        case "虚板": case "看板":
            (function () {
                try {
                    var s = 虚板快照();
                    var 描 = [];
                    for (var i = 0; i < 虚板表.length; i++) {
                        var B = 虚板表[i];
                        描.push("板" + i + "(激" + (B.激活 ? 1 : 0) + " 行" + B.行数 + " 挂" + 挂行数(B) +
                            " 池" + B.行池.length + " 账" + Object.keys(B.待).length + ")");
                    }
                    记日志("虚板：y=" + s.y + " 挂" + s.挂 + " 行[" + s.首行 + "~" + s.末行 + "] " + 描.join(" ") +
                        " | 队列=" + s.队 + " 集合=" + s.集 + " 完成=" + s.完成 +
                        " 心跳停=" + s.心跳 + "ms 重启=" + 载图重启数 +
                        " 滚牌=" + 相册滚待办 + " 占位队=" + 占位队列.length + " 占位忙=" + 占位工忙 +
                        " | 板高=" + (function () { try { return 虚板表[0].板.getHeight() + "/" + 虚板表[0].板.getLayoutParams().height; } catch (e) { return "?"; } })() +
                        " 列表高=" + (function () { try { return ui.alList.getHeight(); } catch (e) { return "?"; } })() +
                        " 滚区高=" + (function () { try { return ui.alScroll.getHeight(); } catch (e) { return "?"; } })() +
                        " 图数=" + (function () { try { return 虚板表[0].图.length; } catch (e) { return "?"; } })());
                } catch (e) { 记日志("虚板异常：" + e); }
            })();
            break;
        case "滚压测":
            threads.start(function () {
                try {
                    if (!相册可见) { ui.run(function () { try { 打开相册(); } catch (e0) {} }); sleep(1500); }
                    if (相册模式 !== "平铺") { ui.run(function () { try { 切相册模式(); } catch (e0b) {} }); sleep(1200); }
                    var 视口 = 0; try { 视口 = ui.alScroll.getHeight(); } catch (e) { 视口 = 2000; }
                    if (视口 < 100) 视口 = 2000;
                    var 步 = Math.max(200, Math.round(视口 * 0.7));
                    ui.run(function () { try { ui.alScroll.scrollTo(0, 0); } catch (e1) {} });
                    sleep(900);
                    var 上末 = -1, 卡住计 = 0;
                    for (var s = 1; s <= 90; s++) {
                        (function (yy) { ui.run(function () { try { ui.alScroll.scrollTo(0, yy); } catch (e2) {} }); })(s * 步);
                        sleep(350);
                        var st = 虚板快照();
                        记日志("滚压测 s" + s + ": y=" + st.y + " 挂" + st.挂 + " 行[" + st.首行 + "~" + st.末行 +
                            "] 池" + st.池 + " 队" + st.队 + " 集" + st.集 + " 完成" + st.完成 + " 心跳停" + st.心跳);
                        if (st.末行 <= 上末 && st.y >= (s - 1) * 步 + 步 * 0.5) 卡住计++; else 卡住计 = 0;
                        上末 = st.末行;
                        if (卡住计 >= 6) {
                            记日志("滚压测：★复现卡住！s" + s + " y=" + st.y + " 挂载窗口 " + 卡住计 +
                                " 步不推进 | 队列=" + st.队 + " 集合=" + st.集 + " 心跳停=" + st.心跳 + "ms 完成=" + st.完成);
                            break;
                        }
                    }
                    记日志("滚压测：完毕（" + (卡住计 >= 6 ? "★复现卡住" : "未复现卡住") + "，重启计数=" + 载图重启数 + "）");
                } catch (e) { 记日志("滚压测异常：" + e); }
            });
            break;
        case "本地加收藏": case "加本地收藏":
            (function () {
                if (!参) { 记日志("本地加收藏：缺路径"); return; }
                var p = (参.charAt(0) === "/") ? 参 : 绝对路径(参);
                if (!是本地收藏(p)) 切换本地收藏(p);
                记日志("本地加收藏：" + 相对路径(p) + "（有效 " + 有效收藏数() + " 张）");
                if (相册可见) 刷新相册();
            })();
            落状态("已加本地收藏");
            break;
        case "本地清收藏": case "清本地收藏":
            设置.本地收藏 = []; 存设置(); 清收藏索引();
            记日志("本地收藏已清空");
            if (相册可见) 刷新相册();
            落状态("已清本地收藏");
            break;
        case "展开": case "展开夹": case "相册展开":
            if (!相册可见) 打开相册();
            相册模式 = "文件夹"; 设置.相册模式 = 相册模式; 存设置();
            相册收藏视图 = false;
            (function () {
                var 根 = 设置.目录, 找 = "";
                try {
                    var ds = files.listDir(根);
                    for (var i = 0; i < ds.length; i++) {
                        var p = 拼路径(根, ds[i]), isD = false;
                        try { isD = files.isDir(p); } catch (e) {}
                        if (末段名(p) === 回收站名 || 末段名(p) === 缩略图夹名) continue;
                        if (isD && 数图(p, true) > 0 && (!参 || 末段名(p) === 参)) { 找 = p; break; }
                    }
                } catch (e) {}
                清展开();
                if (找) 展开加枝(找);
                相册展开夹 = 找;
                刷新相册();
                记日志("命令展开：" + (找 ? 末段名(找) : "（没找到 " + 参 + "）"));
            })();
            break;
        case "全展开": case "全部展开":
            if (!相册可见) 打开相册();
            相册模式 = "文件夹"; 设置.相册模式 = 相册模式; 存设置();
            相册收藏视图 = false; 相册回收视图 = false;
            (function () {
                var 根 = 设置.目录, 找 = "";
                try {
                    var ds = files.listDir(根);
                    for (var i = 0; i < ds.length; i++) {
                        var p = 拼路径(根, ds[i]), isD = false;
                        try { isD = files.isDir(p); } catch (e) {}
                        if (末段名(p) === 回收站名 || 末段名(p) === 缩略图夹名) continue;
                        if (isD && 数图(p, true) > 0 && (!参 || 末段名(p) === 参)) { 找 = p; break; }
                    }
                } catch (e) {}
                if (!找) { 记日志("全展开：没找到 " + 参); return; }
                清展开();
                全展开枝(找);
                var n = 0; for (var k in 相册展开集) n++;
                刷新相册();
                记日志("全展开：" + 末段名(找) + " → " + n + " 个夹同时展开");
            })();
            break;
        case "模拟": case "模拟批量下载":
            (function () {
                var 根 = String(设置.目录 || "").replace(/\/+$/, ""), 找 = "";
                if (参 && 参.charAt(0) === "/") 找 = 参;
                else if (!参) 找 = 根;
                else {
                    try {
                        var ds = files.listDir(根);
                        for (var i = 0; i < ds.length; i++) {
                            var q = 拼路径(根, ds[i]), isD = false;
                            try { isD = files.isDir(q); } catch (e) {}
                            if (isD && (末段名(q) === 参 || 夹显名(末段名(q)) === 参)) { 找 = q; break; }
                        }
                    } catch (e) {}
                }
                if (!找) { 记日志("模拟批量下载：没找到 " + 参); return; }
                记日志("模拟批量下载 开始：" + 找);
                模拟批量下载(找);
            })();
            break;
        case "模拟图": case "图时间":
            (function () {
                var 根 = String(设置.目录 || "").replace(/\/+$/, ""), 找 = "";
                if (参 && 参.charAt(0) === "/") 找 = 参;
                else if (!参) 找 = 根;
                else {
                    try {
                        var ds = files.listDir(根);
                        for (var i = 0; i < ds.length; i++) {
                            var q = 拼路径(根, ds[i]), isD = false;
                            try { isD = files.isDir(q); } catch (e) {}
                            if (isD && (末段名(q) === 参 || 夹显名(末段名(q)) === 参)) { 找 = q; break; }
                        }
                    } catch (e) {}
                }
                if (!找) { 记日志("模拟图：没找到 " + 参); return; }
                threads.start(function () {
                    var 映 = {}, 数 = 0, 组表 = [];
                    收集夹组(找, 组表, 0);
                    var 夹们 = [找];
                    for (var i = 0; i < 组表.length; i++) for (var j = 0; j < 组表[i].子.length; j++) 夹们.push(组表[i].子[j]);
                    for (var k = 0; k < 夹们.length; k++) { try { 数 += 重排图片(夹们[k], 映); } catch (e) {} }
                    存重排台账(null, 映);
                    迁移收藏前缀(映);
                    记日志("模拟图：" + 夹显名(末段名(找)) + " → 重排 " + 数 + " 张图");
                });
            })();
            break;
        case "时间表": case "夹时间表":
            (function () {
                var 根 = String(设置.目录 || "").replace(/\/+$/, ""), 找 = "";
                if (参 && 参.charAt(0) === "/") 找 = 参;
                else if (!参) 找 = 根;
                else {
                    try {
                        var ds = files.listDir(根);
                        for (var i = 0; i < ds.length; i++) {
                            var q = 拼路径(根, ds[i]), isD = false;
                            try { isD = files.isDir(q); } catch (e) {}
                            if (isD && (末段名(q) === 参 || 夹显名(末段名(q)) === 参)) { 找 = q; break; }
                        }
                    } catch (e) {}
                }
                if (!找) { 记日志("时间表：没找到 " + 参); return; }
                var 行 = [];
                try {
                    var l = files.listDir(找);
                    for (var j = 0; j < l.length; j++) {
                        var q2 = 拼路径(找, l[j]), isD2 = false;
                        try { isD2 = files.isDir(q2); } catch (e) {}
                        if (!isD2) continue;
                        var nm = 末段名(q2);
                        if (nm === 回收站名 || nm === 缩略图夹名) continue;
                        行.push(夹子时间短(q2) + "|" + nm);
                    }
                } catch (e) {}
                行.sort();
                记日志("时间表：" + 末段名(找) + " 共 " + 行.length + " 个 → " + 行.slice(0, 8).join("  ;  "));
            })();
            break;
        case "播完":
            设置.看图播完 = (参 === "循环") ? "循环" : "下一个"; 存设置();
            if (单图模式) 刷新看图循环钮();
            记日志("播完去向 → " + 设置.看图播完 + "（已记住）");
            break;
        case "展开表":
            (function () {
                var s = []; for (var k in 相册展开集) s.push(末段名(k));
                记日志("展开表：" + s.length + " 个" + (s.length ? "  " + s.slice(0, 12).join(" / ") : "（全收起）"));
            })();
            break;
        case "平铺表": case "串行表":
            (function () {
                var 表 = 平铺夹序列(), a = [];
                for (var i = 0; i < 表.length && i < 30; i++) a.push((i + 1) + "." + 末段名(表[i].夹) + "(" + 表[i].图.length + ")");
                记日志("平铺表：" + 表.length + " 个有图夹 → " + a.join("  "));
            })();
            break;
        case "缩放体检": 缩放体检(); break;
        case "解码上限":
            (function () {
                var v = parseInt(参, 10);
                if (v === 0) { 设置.看图解码上限 = 0; 存设置(); 记日志("解码上限 → 0（回到 屏×2）"); return; }
                if (!(v >= 512 && v <= 8192)) { 记日志("解码上限：参数要 0 或 512~8192，收到 " + 参); return; }
                设置.看图解码上限 = v; 存设置();
                记日志("解码上限 → " + v + "（下次解码生效；当前这张要重开才换）");
            })();
            break;
        case "层型":
            (function () {
                设置.单图层型 = (参 === "软" || 参 === "software") ? "软" : "硬"; 存设置();
                应用图层型();
                if (单图模式) 缩放体检();   // 顺手把当前状态记一笔
                记日志("层型 → " + 设置.单图层型 + "（当前画面应立即变化：软层不会有纹理拉丝）");
            })();
            break;
        case "退出": case "exit": 落状态("收到退出命令"); 结束(); break;
        case "移夹": case "夹移动": case "移图": case "图移动": {
            (function () {
                var 找夹 = function (根, 名) {
                    var 列 = [];
                    try { 列 = files.listDir(根) || []; } catch (e) {}
                    列.sort();
                    for (var i = 0; i < 列.length; i++) {
                        var 全 = 根 + "/" + 列[i];
                        try {
                            if (!files.isDir(全)) continue;
                            if (列[i] === 名) return 全;
                            var 深 = 找夹(全, 名);
                            if (深) return 深;
                        } catch (e2) {}
                    }
                    return "";
                };
                var 找图 = function (根, 名) {
                    var 列 = [];
                    try { 列 = files.listDir(根) || []; } catch (e) {}
                    列.sort();
                    for (var i = 0; i < 列.length; i++) {
                        var 全 = 根 + "/" + 列[i];
                        try {
                            if (files.isDir(全)) { var 深 = 找图(全, 名); if (深) return 深; }
                            else if (列[i] === 名) return 全;
                        } catch (e2) {}
                    }
                    return "";
                };
                var sp = 参.indexOf(" ");
                var 名 = sp > 0 ? 参.substring(0, sp).trim() : "";
                var 目 = sp > 0 ? 参.substring(sp + 1).trim() : "";
                var 根 = String(设置.目录 || "").replace(/\/+$/, "");
                if (!名 || !目) { 记日志("移动命令：格式＝移夹/移图 名称 目标目录（收到：" + 参 + "）"); return; }
                if (目.charAt(0) !== "/") 目 = 根 + "/" + 目;
                try { files.ensureDir(目 + "/"); } catch (e3) {}
                var 是夹 = (行.indexOf("移夹") === 0 || 行.indexOf("夹移动") === 0);
                if (是夹) {
                    var 源 = 找夹(根, 名);
                    if (!源) { 记日志("移夹：找不到夹「" + 名 + "」"); return; }
                    var dst = 执行夹移动(源, 目);
                    if (dst) { 刷新相册(); 记日志("移夹成功：" + 名 + " → " + dst); }
                    else 记日志("移夹失败：" + 名 + " → " + 目 + "（搬不动或在移进自己）");
                } else {
                    var 源2 = 找图(根, 名);
                    if (!源2) { 记日志("移图：找不到文件「" + 名 + "」"); return; }
                    var dst2 = 移一张图(源2, 目);
                    if (dst2) { try { 存设置(); } catch (e4) {} 刷新相册(); 记日志("移图成功：" + 名 + " → " + dst2); }
                    else 记日志("移图失败：" + 名 + " → " + 目);
                }
                落状态(是夹 ? "已试移夹" : "已试移图");
            })();
            break;
        }
        case "退位": case "让位":
            (function () {
                if (参 && 参 !== 我的引擎号) { 记日志("退位令指定 " + 参 + "，不是我的，忽略"); return; }
                记日志("收到退位令：新实例要接管，本实例退出");
                落状态("已退位");
                threads.start(function () { 让位退出(); });
            })();
            break;
        case "唤前": case "到前台":
            (function () {
                if (参 && 参 !== 我的引擎号) { 记日志("唤前令指定 " + 参 + "，不是我的，忽略"); return; }
                threads.start(function () {
                    var ok = false, 怎 = "";
                    var 可越权 = false;
                    try { 可越权 = !!android.provider.Settings.canDrawOverlays(context); } catch (e0) {}
                    if (!可越权) {
                        怎 = "无悬浮窗权限，安卓10+后台提窗必被拦，不试";
                    } else {
                        try {
                            var am = context.getSystemService(context.ACTIVITY_SERVICE);
                            am.moveTaskToFront(activity.getTaskId(), 0);
                            ok = true; 怎 = "moveTaskToFront";
                        } catch (e1) {
                            try {
                                var it = new android.content.Intent();
                                it.setClassName(context.getPackageName(), activity.getClass().getName());
                                it.addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK);
                                it.addFlags(android.content.Intent.FLAG_ACTIVITY_REORDER_TO_FRONT);
                                context.startActivity(it);
                                ok = true; 怎 = "startActivity兜底";
                            } catch (e2) { 怎 = e1 + " / " + e2; }
                        }
                        if (ok) {
                            sleep(700);
                            try { ok = 我在前台(); } catch (e3) {}
                            if (!ok) 怎 += "（命令没报错，但窗没真起来＝被系统拦）";
                        }
                    }
                    记日志("唤前：" + (ok ? "已提窗（" + 怎 + "）" : "失败：" + 怎));
                    落状态(ok ? "唤前已提窗" : "唤前失败");
                    try { files.write(唤前回执文件, ok ? "成" : "败：" + 怎); } catch (e4) {}
                });
            })();
            break;
        case "同步": case "同步状态":
            落状态("云同步状态查询");
            break;
        case "同步算差异":
            同步态.说明 = "远程触发对账"; 核_跑对账();
            break;
        case "同步上传": case "同步立即":
            同步态.说明 = "远程触发同步"; 核_跑同步("手动");
            break;
        case "同步开":
            同步设置.自动开 = true; 存同步设置(); 同_重挂定时(); 刷同步面板(); 落状态("云同步自动已开");
            break;
        case "同步关":
            同步设置.自动开 = false; 存同步设置(); 同_重挂定时(); 刷同步面板(); 落状态("云同步自动已关");
            break;
        case "同步登记":
            落状态("远程触发申请上传权（零差异核验）"); 核_跑申权();
            break;
        case "同步面板":
            ui.run(function () { 开同步面板(); });
            break;
        case "同步关面板":
            ui.run(function () { 关同步面板(); });
            break;
        default: 记日志("未知命令：" + 行);
    }
}
function 查命令() {
    if (已让位) return;
    _主线程回声 = Date.now();
    try {
        if (!files.exists(命令文件)) return;
        var 内容 = "";
        try { 内容 = String(files.read(命令文件) || ""); } catch (e) { return; }
        内容 = 内容.replace(/^\uFEFF/, "");
        if (!内容.replace(/\s+/g, "")) return;                  // 读到空 → 保留文件，下一轮再说
        try { files.remove(命令文件); } catch (e) {}
        var 行们 = 内容.split("\n");
        for (var i = 0; i < 行们.length; i++) 执行命令(行们[i]);
    } catch (e) {}
}

// 十、启动
读设置();
// v4.24：一次性修补——把旧"合并"夹里密排的图重排成每张隔 1 秒（只跑一次，标记文件防重复）。
try {
    (function () {
        var 标记 = 痕迹目录 + "/_合并重排_完成.txt";
        if (files.exists(标记)) return;
        threads.start(function () {
            try { sleep(4000); } catch (eS0) { return; }
            try {
                var 根 = String(设置.目录 || "").replace(/\/+$/, "");
                if (!根) return;
                var 列 = []; try { 列 = files.listDir(根) || []; } catch (eL) {}
                var 目标夹 = "";
                for (var i = 0; i < 列.length; i++) {
                    if (末段名(列[i]) !== "合并") continue;
                    var 全 = 根 + "/" + 列[i];
                    try { if (files.isDir(全)) { 目标夹 = 全; break; } } catch (eD) {}
                }
                if (目标夹) {
                    var n = 重排夹秒距(目标夹);
                    记日志("一次性重排：合并夹补 1 秒间隔 " + n + " 张（" + 目标夹 + "）");
                    try { 同_意图落盘(); } catch (eS1) {}
                    try { 触发同步("合并重排"); } catch (eS2) {}
                    try { ui.run(function () { try { if (相册可见) 刷新相册(); } catch (eR) {} }); } catch (eS3) {}
                } else {
                    记日志("一次性重排：没找到名为「合并」的文件夹，跳过");
                }
                try { files.write(标记, String(Date.now())); } catch (eW) {}
            } catch (e) { try { 记日志("一次性重排异常：" + e); } catch (x) {} }
        });
    })();
} catch (eMR) {}
try { if (设置.伪装UA) { for (var _iUA = 0; _iUA < (网页槽 || []).length; _iUA++) { if (!网页槽[_iUA].w) continue;
        应用UA(网页槽[_iUA].w); try { CookieManager.getInstance().setAcceptThirdPartyCookies(网页槽[_iUA].w, true); } catch (eCk1) {} } 应用UA(wv); try { CookieManager.getInstance().setAcceptThirdPartyCookies(wv, true); } catch (eCk2) {} } } catch (eUA0) {}
滚动位置读盘();
设置.主视图 = "原"; 存设置();
美化按钮();
刷新设置显示();
应用主视图();
(function () {
    var 启 = (设置.启动页 === "网页" || 设置.启动页 === "相册") ? 设置.启动页
           : (设置.上次页面 === "相册" ? "相册" : "网页");
    if (启 === "相册") { try { 打开相册(); } catch (e) {} }
})();
落状态("已启动");
记日志(APP_NAME + " " + APP_VERSION + " 启动（提示：命令文件 " + 命令文件 + "）");
try { threads.start(function () { try { 核_现行账路径(); 核_近同账读(); 记日志("[云相册] 启动预热：流水账/近同账已进内存快缓存"); } catch (eYr) { } }); } catch (eYr0) { }   // v5.34：后台预热，第一次操作零读盘
// v3.96 启动诊断：记下本次启动的堆与"同脚本引擎数"，用来抓快捷方式重进越堆越高
try {
    var _rt0 = java.lang.Runtime.getRuntime();
    var _同们 = 0, _全 = [];
    var _all0 = engines.all();
    for (var _i0 = 0; _i0 < _all0.length; _i0++) {
        var _s0 = ""; try { _s0 = String(_all0[_i0].getSource()); } catch (eS0) {}
        _全.push(_s0.split("/").slice(-1)[0]);
        if (_s0.indexOf("网页图片批量下载器") >= 0) _同们++;
    }
    记日志("启动诊断：堆=" + Math.round((_rt0.totalMemory() - _rt0.freeMemory()) / 1048576) + "M 同脚本引擎=" + _同们 + " 引擎=" + _全.join("+"));
} catch (eD0) {}

threads.start(function () {
    var h = null;
    try {
        sleep(3000);
        h = 同_读心跳();
        if (!h || !h.总) return;
        if (h.阶段 === "结束" || h.阶段 === "空闲") return;
        if (Date.now() - (h.时间 || 0) > 300000) return;
        同步态.总 = h.总; 同步态.已传 = h.成 || 0; 同步态.当前 = h.当前 || "";
        同步态.外部 = true; 同步态.心跳时 = h.时间;
        同步态.阶段 = "续传待命 " + (h.序 || 0) + "/" + h.总;
        同步态.说明 = "上次停在 " + (h.序 || 0) + "/" + h.总 + "，正在接着传";
        ui.run(function () { try { 打开相册(); 开同步面板(); } catch (e) {} });
        try { toast("上次没传完（" + (h.序 || 0) + "/" + h.总 + "），已自动续传"); } catch (e) {}
        记日志("云同步：开机发现未完成的上传 " + (h.序 || 0) + "/" + h.总 + " → 自动续传");
        sleep(1200);
        同步态.外部 = false;
        核_跑同步("续传");
    } catch (e) { 记日志("续传失败：" + e); }
});
setInterval(查命令, 1000);
setInterval(function () {
    try {
        if (同步态.忙 || 已让位) return;
        var h = 同_读心跳();
        var 鲜 = h && (Date.now() - (h.时间 || 0) < 6000) && h.阶段 !== "结束" && h.阶段 !== "空闲" && h.总 > 0;
        if (鲜) {
            var 变 = (!同步态.外部) || 同步态.已传 !== (h.成 || 0) || 同步态.总 !== h.总;
            同步态.外部 = true; 同步态.心跳时 = h.时间;
            同步态.已传 = h.成 || 0; 同步态.总 = h.总; 同步态.当前 = h.当前 || "";
            同步态.阶段 = "上传 " + (h.序 || 0) + "/" + h.总 + "（成" + (h.成 || 0) + " 败" + (h.败 || 0) + "）";
            同步态.说明 = String(h.当前 || "").split("/").pop();
            if (变) 刷同步面板();
        } else if (同步态.外部) {
            同步态.外部 = false;
            同步态.阶段 = "上一轮停在 " + (h ? (h.序 || 0) + "/" + (h.总 || 0) : "?");
            同步态.说明 = "要接着传就点「立即同步上传」（不会重传已成功的）";
            刷同步面板();
        }
    } catch (e) {}
}, 1000);
setInterval(function () { if (!已让位) 落状态("心跳"); }, 5000);
function 虚板快照() {
    var y = 0; try { y = ui.alScroll.getScrollY(); } catch (e) {}
    var st = { y: y, 挂: 0, 首行: -1, 末行: -1, 池: 0, 队: 相册待载.length, 集: 0,
        心跳: (Date.now() - 载图心跳刻), 完成: 载图完成数 };
    try { st.集 = 相册队列集.size(); } catch (e) {}
    for (var i = 0; i < 虚板表.length; i++) {
        var B = 虚板表[i];
        st.池 += B.行池.length;
        var n = 0, 首 = -1, 末 = -1;
        for (var k in B.挂) {
            var ri = parseInt(k, 10); n++;
            if (首 < 0 || ri < 首) 首 = ri;
            if (ri > 末) 末 = ri;
        }
        st.挂 += n;
        if (首 >= 0 && (st.首行 < 0 || 首 < st.首行)) st.首行 = 首;
        if (末 > st.末行) st.末行 = 末;
    }
    return st;
}
setInterval(function () {
    try {
        if (已让位) return;
        if (相册滚待办 && Date.now() - 相册滚武装刻 > 4000) {
            记日志("看门狗：滚待办卡死 >4s（武装于 " + (Date.now() - 相册滚武装刻) + "ms 前）→ 强制复位补刷");
            相册滚待办 = false;
            try { 相册刷新可见(); } catch (e1) {}
        }
        if (相册待载.length > 0) {
            if (Date.now() - 载图心跳刻 > 9000) {
                载图看门狗漏++;
                if (载图看门狗漏 >= 2 && 载图重启数 < 5) {
                    载图看门狗漏 = 0; 载图重启数++;
                    var s0 = 虚板快照();
                    记日志("看门狗：解码工无心跳 " + (Date.now() - 载图心跳刻) + "ms 但队列 " + 相册待载.length +
                        " 单 → 补起工（第" + 载图重启数 + " 次）| 挂" + s0.挂 + " 行[" + s0.首行 + "~" + s0.末行 +
                        "] 池" + s0.池 + " 集" + s0.集 + " 完成" + s0.完成);
                    try { 起动相册载图工(); } catch (e2) { 记日志("看门狗：补起工失败 " + e2); }
                }
            } else 载图看门狗漏 = 0;
        } else { 载图看门狗漏 = 0; 载图心跳刻 = Date.now(); }
    } catch (e) {}
}, 3000);
try { 同_重挂定时(); } catch (e) { 记日志("云同步定时挂载失败：" + e); }
setInterval(function () {
    try {
        if (已让位) return;
        if (锁心跳()) return;
        if (我在前台()) {
            锁我时 = Date.now();
            try { files.write(运行锁文件, 我的引擎号 + "|" + 锁我时 + "|1|1"); } catch (e) {}
            记日志("锁被别人写了，但我在前台 → 抢回锁继续用");
            return;
        }
        记日志("运行锁已被别的实例接管 → 本实例退出");
        threads.start(function () { 让位退出(); });
    } catch (e锁) { try { 记日志("锁定时回调异常(已拦)：" + e锁); } catch (x) {} }
}, 5000);
function 收摊(原因) {
    if (已让位) return;
    已让位 = true;
    记日志("后台哨兵：收摊退出（" + 原因 + "）");
    锁释放();
    try { 退出收尾(); } catch (eY) {}      // v3.88：退出前先销毁网页内核、清大缓存
    try { activity.finish(); } catch (e) {}
    try { sleep(300); } catch (e) {}
    try { exit(); } catch (e) {}
}
threads.start(function () {
    while (true) {
        try {
            if (已让位 || 线程该死()) return;   // v3.44：补线程该死（此循环原先只查已让位）
            var 死 = false;
            try { 死 = !!activity.isFinishing(); } catch (e1) { 死 = false; }
            if (!死) { try { if (activity.isDestroyed()) 死 = true; } catch (e2) {} }
            if (死) { 收摊("窗口已销毁"); return; }
            // v3.46：后台闲置自杀——退到后台且连续 5 分钟没有任何日志活动（下载/翻图都会频繁记日志），整引擎退场。
            //   以前关窗/退后台后引擎带工人常驻空转，CPU 白烧；现在退出软件＝工人一起死。
            if (我在前台()) { 后台闲置刻 = 0; }
            else {
                if (!后台闲置刻) 后台闲置刻 = Date.now();
                else if ((Date.now() - 后台闲置刻) > 300000 && (Date.now() - 最后日志刻) > 300000) { 收摊("后台闲置5分钟"); return; }
            }
        } catch (e) {}
        sleep(1000);
    }
});
setInterval(function () {
    if (!上次删除) return;
    if (Date.now() - 上次删除.时 < 60000) return;
    上次删除 = null;
    ui.run(function () {
        if (!相册选择模式) return;
        if (相册选中数() === 0) 相册退出选择(); else 刷新相册选择条();
    });
}, 1000);
起动缩图巡线();
threads.start(function () { try { sleep(20 * 1000); 预热缩略图(); } catch (e) {} });
threads.start(function () {
    while (true) {
        try {
            sleep(2000);
            if (已让位 || 线程该死()) return;   // v3.44：补线程该死（引擎不在册即退）
            if (_主线程回声 <= 0) continue;
            var 滞 = Date.now() - _主线程回声;
            if (滞 > 5000 && !_主线程卡已记) {
                _主线程卡已记 = true;
                var 停刻 = new Date(_主线程回声);
                记日志("【主线程卡顿】" + (滞 / 1000).toFixed(1) + " 秒没喘气（最后回声 " + (停刻.getHours() < 10 ? "0" : "") + 停刻.getHours() + ":" + (停刻.getMinutes() < 10 ? "0" : "") + 停刻.getMinutes() + ":" + (停刻.getSeconds() < 10 ? "0" : "") + 停刻.getSeconds() + "）——若随后引擎退出，这就是死因");
            } else if (滞 <= 5000 && _主线程卡已记) {
                _主线程卡已记 = false;
                记日志("主线程已恢复喘气");
            }
        } catch (e) { break; }
    }
});

wv.loadUrl("about:blank");
记健康(true, "界面已建");      // 加壳：向底座报"这一版跑起来了"；eval 中途崩的版本到不了这行，下轮自动弃用
检查更新();                    // 加壳：后台看 Pages 有没有新版（下载存私有目录，下次打开生效）
toast(APP_NAME + " " + APP_VERSION + " 已启动");

}   // ===== 本体() 结束 =====

// 加壳入口：热更副本（被底座 eval 代跑）→ 直接跑本体；自带版 → 先试热更，不行跑本体
if (typeof 热更副本 !== "undefined" && 热更副本) {
    记("热更副本：直接跑本体");
    本体();
} else if (!跑热更()) 本体();
else 记("底座收手（热更版已在运行）");
