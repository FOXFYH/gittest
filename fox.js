// 无 ui 模式：纯后台脚本，不占用 AutoX 主界面（v2.52 起主界面＝全屏悬浮窗，懒加载；启动即悬浮球）
// 注意：这里故意不加 'use strict'，好让 eval 里粘贴进来的老脚本（可能用隐式全局变量）能照常跑。
// ================================================================
// 狐狸助手 v2.21   （手机端 / AutoX.js v7.2.3）
// 干什么：常驻挂在手机上，等电脑把代码发过来 → 在本机跑 → 把日志、报错、返回值原样回传。
//           电脑端《狐狸AUTOX助手CLI.py》负责下发与回收，形成"改代码→跑→读报错→再改"的闭环。
// 怎么用：这份脚本只需粘贴到手机跑一次，之后不用再碰手机。
// 2.18 新增：防息屏同时进驻 ⚙ 折叠设置面板 —— 多一行「防息屏 已开/已关」，点它即开/关
//      （用户和电脑都能从设置里开）；独立小窗上的 ✕ 仍负责关；两处状态实时同步。
// 2.19 修复：★ 防息屏为什么"看着有、其实不顶用"——device.keepScreenOn() 不带时长时，
//      只能在 AutoX 自己的界面保持常亮，一切到别的界面（助手永远在后台）就被省电策略掐掉。
//      改为 device.keepScreenOn(常亮时长)（1 小时、每分钟续期），并加"熄屏自动唤醒"兜底。
// 2.17 新增：★ 防息屏 —— 独立小悬浮窗显示「● 防息屏中 ✕」，点 ✕ 即关（用户手动用）；
//      状态存设置、重启自动恢复；电脑端可远程下发 设防息屏(true) / 设防息屏(false)。
// 2.16 调整：看守WS 判死阈值 35 → 90 分钟（依《WebSocket必读》"判活阈值＝心跳周期 2~3 倍"，
//      30 分钟心跳配 90 分钟正好 3 倍；原 35 分钟余量太薄，长指令拖后心跳就会误判）。
// 2.15 调整：WS 免心跳 —— 心跳从 30 秒放宽到 30 分钟（只报个到、不靠它保活）；
//      看守WS 的判死阈值随之 90 秒 → 35 分钟（否则心跳一慢就会被误判"连接已死"、自己拆自己）。
// 2.14 新增：★ 设备身份与点名 —— 本机ID 改为首次运行"随机生成 + 按设备持久化"（不再写死 4000000001），
//      首次运行弹框强制填昵称；hello/心跳/结果都带上昵称。电脑端可用 --设备 <昵称或ID> 只喊一台，
//      两台同型号手机再也不会一起响应；昵称万一撞车，还有本机ID 兜底。悬浮窗标题改显昵称。
// 2.23 新增：按钮行之下加一行「资源行」——CPU / 温度 / 内存（都只能看本进程的，安卓不让读别的进程）；
//      字号跟底下日志区一样（9），颜色各异；点任意一个 → 没跑就懒加载拉起资源监视器、再写指令.txt「开」打开完整页；
//      数据读监视器每 5 秒落的 状态.txt（3 秒读一次，监视器没跑显示 --）。
// 2.13 回退：大窗【不限制活动范围】（用户要求"小界面才有限制，大界面不要限制"）——
//      撤掉 2.11/2.12 给大窗加的顶边夹取，12px 顶边下限只留在缩字小球上。
// 2.12 调整：缩字小球顶边下限再减半 25px→12px（用户要求"再减少一半，12"）。
// 2.10 调整：缩字小球顶边下限再减半，50px→25px（用户要求"顶部保护再减少 50%"）。
// 2.8 修复：单实例锁改正 —— 2.7 那版是所有实例抢同一个锁文件，自己写完立刻读回自己，
//      等于谁也发现不了谁，副本照样一堆；改成"一人一个心跳锁文件、每秒扫目录比令牌大小"，
//      令牌小的存活、大的自动退位（过期锁顺手清掉）。
// 2.7 新增：按钮行高 29→33px（用户嫌矮）；★ 单实例看护 —— 同角色（main/急救）同时只留一个实例，
//      靠脚本目录里的运行锁（每秒跳时间戳）判定，连按「急」或重复拉起都不会再开出一堆。
// 2.6 调整：按钮行字号 11→10（再小一号），行高 29px 保持不变；小球顶边限高 100px 维持（主动夹取，防再推入下拉感应区）。
// 2.5 调整：小球边长 48→55px（+15%）；主界面那颗按钮改叫「缩」（球上仍写「助」），按钮字号 12→11、行高 24→29px（+20%）；
//      小球拖动加了顶边下限 100px，免得再被拖进下拉菜单感应区卡住点不着。
// 2.4 新增：缩字小球照《常用语快贴》的「贴」球重做 —— 直径 30→48px，代码画圆角（半径＝直径×0.25）+ 细描边。
// 2.3 新增：按钮行四等分（⚙设置 / 助缩字 / 急唤醒急救版 / ✕关闭），等宽居中、配色沿用深色主题；
//      「助」把悬浮窗缩成只一个「助」字的小球（点球还原），「急」就地拉起同目录的急救版脚本。
// 2.2 修复：重连自拆自建的"假断线"死循环 —— 建WS 加"已连着就别动"的闸门、延后重连去重、
//      旧 socket 的迟到 onFailure/onClosed 一律不认（以前每 5 秒拆一次自己的连接，
//      日志里狂刷"WS 失败 Socket closed / WS 已连接"，看着像 piesocket 不稳）。
// 2.1 新增：两行紧凑布局（名称居中 / 按钮各占一边）、连接圆点、日志条数可调（默认 2 条）、换网看门狗。
// 2.0 新增：悬浮小窗右上角 ⚙ 打开折叠设置面板，可调「透明度」「字号」「日志条数」，设置存本机 JSON。
// 通道：WebSocket（piesocket）+ FOX 分段协议 v1（标准范本：开发资源包\WebSocket测试器）。
//       帧格式：【FOXID:14位时间戳+8位随机小写字母+10位发送者ID=cut(NNN/MMM)】正文
//         · 协议头固定 57 字节；每段总大小 ≤10KB（正文 10183 字节）
//         · ★ 段间隔 ≥0.2s —— 以前零间隔连发，中继随机丢段，取个小文件都时好时坏
//         · ★ 切分必须按"码点"（代理对不拆）——以前用 encodeURIComponent(charAt(i))，
//           回包里一有 emoji 就抛 URIError，整条回包静默发不出去（"取文件石沉大海"的真凶）
//         · 多段到齐才拼装；超时向对方要缺失段补发（FOX 的兜底）
//       注意：piesocket 会把消息回显给发件人，所以按协议头里的发送者 ID 过滤自己的回显。
// ================================================================

// ===== 通道常量（由电脑端 CLI 的「配置」命令自动改写，不要手改）=====
var WS_HOST = "wss://free.blr2.piesocket.com/v3/";
var CHANNEL = "fox-touch-f1q0yzmeeisi";
var API_KEY = "D7DVUlYxjSQNoaMkJO8kpseedx1suI76E6vzHBDe";
var TOKEN   = "1gvcl43p282fx6jd13uw4ah9";
var VERSION = "2.66";   // 2.66：零权限模式（老板令 12-24 22:08）——不再弹权限引导页、不拉系统设置页，缺权限只 toast+记日志，直接上线干活；2.65：修复引导页 execScriptFile 阻塞主线程导致永不上线（丢子线程起）；2.64：去掉首启等权限阻塞；2.63：自制权限引导页目录；2.60：小窗套倒角背景（照抄小球画法：圆角矩形+细描边）；2.59：标题行高 17→19px（+10%），字脚不再被切；2.58：顶部留白压到 1 像素（小窗 6→1、主界面顶边 14→1）；2.57：修整窗拖不动（空白处按下即拖，可点控件长按拖）；2.56：标题行高 13→17px（+25%），6sp 字不再被切；2.55：小窗所有位置支持长按拖动（400ms），短按仍是点击；2.54：小窗标题行高度砍半、标题字缩到最小（6sp）；2.53：开大窗先收小球（球与大窗不再同时存在）；2.52：★主界面从 "ui"; Activity 改回全屏悬浮窗（floaty）——脚本回归纯后台，清最近任务不死、可与常用语等 "ui"; 脚本同开；启动即悬浮球，主界面懒加载（点悬浮窗「主」才建）；2.51：主界面「重连全部线路」下加「⬇ 拉取线路池（云端）」；2.47：按钮统一风格——普通钮照红色退出钮的路子（深灰底 #2E2E2E + 浅白字），危险钮保持红底；2.46：网络信息展示加强——每线标出机房、显性显示房间名、显示最近指令来自哪条线 + 本端发送走的哪条；2.45：主界面加「身份」组——昵称自由可改（输入框+保存，改完自动存盘并重报 hello）、实例号显性展示（10位一机一号，电脑端可用它精确点名）；2.44：悬浮球直径可调（主界面「悬浮球直径 －/＋」，28~160px、步进 8，改完即时重建球并落盘）；2.43：★主界面改成真软件界面（Activity 模式，照剪贴板项目）——脚本首行 "ui";、主界面 ui.layout 把悬浮窗+设置面板全部功能搬进去（网络四线/透明度/字号/日志条数/网速窗/防息屏/资源监控/下载器堆/快传/收起/缩球/彻底退出/最近日志）；主循环搬后台线程不卡界面；悬浮窗「主」键=把主界面拉回前台；2.42：主界面避开状态栏与导航栏（老板：别跑到下巴、不追求全面屏）；2.41：修主界面打不开——控件 id 不能用中文（AutoX 只认英文 R.id），全部改英文 hpXxx；2.40：★三段式（老板 12-23 令）——「急」按钮改一个字「主」，点开主界面（状态+四线网络+全家桶功能入口）；急救版概念取消；悬浮球沿用「缩」字球；2.39：仅版本号+1（覆盖老板手动升的 2.38，四线池内容不变）；2.38：★四线池（老板 12-23 令）——WS2~WS5 四条同时在线、任一条收到的指令都处理；发送只优选一条（WS5→WS4→WS3→WS2，前条不通才换），绝不群发不重复；WS1 已坏不列；2.37：★⚙设置面板最底下新增「彻底退出」——点一次就走 真退出()：关悬浮窗/还锁/断连，然后结束整个 AutoX 进程（同进程的监视器等一起走，下次需重新打开；这是唯一能退干净的方式，仿下载器同款）；2.36：★网速窗懒加载（老板 12-17 令：不常用的功能看的时候才工作）——启动不再按上次状态自动补开网速悬浮窗，要用时点设置面板开关那一刻才建窗起采样；2.35：日志区改成「按实际行数收高度」（有几行留几行，长日志最多按 条数×2 行封顶）——不空行也不切字；2.34：修 floaty 上 setHeight 无效，改 LayoutParams.height；2.30：防僵尸根治——主循环每拍查「退出指令文件」（/sdcard/脚本/退出狐狸助手.txt），查到就删文件并走 结束() 自己干净退出（正常退出引擎完整回收线程，不留死转孤儿）；换版改为「写退出指令→等引擎自退→拉新版」，forceStop 只留超时兜底；2.29：日志区钉成固定高度（按日志条数×每条两行预算，应用设置时动态算）——窗体高度不再随日志换行呼吸，四按钮恒定不伸缩（老板要求）；2.28：①助手启动按「资源监控」开关自动恢复监视器；②状态文件 15 秒不更新显示「--」；③拉监视器前清残留指令；2.26：①资源行挪到日志区最底下（老板：跟四按钮太近易误触）；②点资源行拉起监视器时写「免卡标志」，监视器不再弹自己的悬浮小卡（助手自己就是悬浮窗）；2.25：资源行显示不全——字号 9→8、行高 18px→26px（老板实测三个数显示不完整）；2.24：资源行按老板口径只留「数值+单位」——0.5% / 45.7℃ / 249M，去掉 CPU/温/内存 前缀（看单位即知含义，一行才放得下）；2.23：★按钮行下新增「资源行」；2.22：★主干自带快传（R2 中转）；2.21：痕迹落点改 脚本/痕迹/软件痕迹/；2.20：悬浮窗挂 FLAG_KEEP_SCREEN_ON；2.19：keepScreenOn 补长时长＋熄屏唤醒；2.18：防息屏进驻设置面板
var 角色    = "main";         // ★ 点名用：主版=main，急救版=急救。两版同一条通道共存，只应声叫自己的
var 名号    = "狐狸助手";      // 悬浮窗上显示的名字（2.0 起去掉 AutoX 字样，清爽些）
var 图标    = "🦊";           // 悬浮窗标题前的小图标（急救版用 🩺）
var 昵称    = "";             // ★ 设备点名：首次运行强制填写，存本机设置，电脑端按它喊话（见 初始化身份）
var 我的ID  = "";             // FOX 发送者 ID：★ 首次运行随机生成并按设备持久化（不再写死），见 初始化身份()
var 老标记  = "ph";           // 旧格式的 from 标记（过渡期兜底用）
var 脚本文件名 = "狐狸AUTOX助手.js";   // 自更新/被装代码时写到这个文件名（与当前脚本同目录，原文件留着当退路）
var 急救脚本文件名 = "狐狸AUTOX助手_急救版.js";   // 「急」按钮就地拉起的急救版（与当前脚本同目录）
var 缩字 = "助";                     // 缩成小球时球上显示的那一个字
// ★ 内置附件自愈（v2.61）：独立 APK 首装时把 快传插件/网速插件/R2凭据 从 assets 释放到公共 脚本 目录。
//    普通 AutoX 运行（非打包壳）assets 里没有这三样，读不到就跳过，不影响原有逻辑。
function 补全内置附件() {
    var 目标目录 = "/storage/emulated/0/脚本";
    var 清单 = [["foxplug/kuaichuan.js", "插件_快传.js"],
                ["foxplug/netwin.js", "插件_网速悬浮窗.js"],
                ["foxplug/r2.ini", "cstcloud_config.ini"]];
    try { files.ensureDir(目标目录); } catch (e) {}
    for (var i = 0; i < 清单.length; i++) {
        var 源 = 清单[i][0], 名 = 清单[i][1], 目标 = 目标目录 + "/" + 名;
        try {
            if (files.exists(目标) && files.isFile(目标) && new java.io.File(目标).length() > 0) continue;
            var is = context.getAssets().open(源);
            var bos = new java.io.ByteArrayOutputStream();
            var buf = java.lang.reflect.Array.newInstance(java.lang.Byte.TYPE, 8192);
            var n;
            while ((n = is.read(buf)) > 0) bos.write(buf, 0, n);
            is.close();
            files.writeBytes(目标, bos.toByteArray());
            try { 记日志("SYS", ["内置附件已释放：" + 名]); } catch (e3) {}
        } catch (e2) {
            try { 记日志("SYS", ["内置附件未释放 " + 名 + "（非打包壳运行属正常）"]); } catch (e4) {}
        }
    }
}
try { 补全内置附件(); } catch (e0) {}

// ★ 首次启动权限自检 + 自制引导页（v2.63）：独立 APK 是裸壳，又是全悬浮窗设计，
//   没权限时连球都出不来，安装的人也不知道该开什么。所以缺权限时先弹一个普通
//   Activity 引导页（ui 脚本，不需要悬浮窗权限），列 4 项权限、逐项带去开，
//   全开齐引导页自动关，主脚本再建悬浮球（全悬浮窗常驻设计不变）。
//   引导页源码打包进 assets/foxplug/permpage.js，运行时释放到私有目录再启动引擎。
function 权限清单() {
    var 包名 = "";
    try { 包名 = context.getPackageName(); } catch (e) {}
    var 列 = [];
    var a = false; try { a = !!floaty.checkPermission(); } catch (e1) {}
    列.push(["悬浮窗权限", a]);
    var b = false; try { b = android.os.Environment.isExternalStorageManager(); } catch (e2) {}
    列.push(["所有文件访问", b]);
    var c = false; try { c = !!auto.service; } catch (e3) {}
    列.push(["无障碍服务", c]);
    var d = true;
    try {
        var 电管 = context.getSystemService(context.POWER_SERVICE);
        d = 电管 ? 电管.isIgnoringBatteryOptimizations(包名) : true;
    } catch (e4) {}
    列.push(["电池无限制", d]);
    return 列;
}
function 权限齐全() {
    var 列 = 权限清单();
    for (var i = 0; i < 列.length; i++) if (!列[i][1]) return false;
    return true;
}
function 释放引导页() {
    var 目录 = "";
    try { 目录 = context.getFilesDir().getAbsolutePath(); } catch (e) { 目录 = 痕迹目录(); }
    var 目标 = 目录 + "/权限引导页.js";
    try {
        var is = context.getAssets().open("foxplug/permpage.js");
        var bos = new java.io.ByteArrayOutputStream();
        var buf = java.lang.reflect.Array.newInstance(java.lang.Byte.TYPE, 8192);
        var n;
        while ((n = is.read(buf)) > 0) bos.write(buf, 0, n);
        is.close();
        files.writeBytes(目标, bos.toByteArray());
        return 目标;
    } catch (e2) { return ""; }
}
function 权限自检引导() {
    var 包名 = "";
    try { 包名 = context.getPackageName(); } catch (e) {}
    if (!包名 || 包名.indexOf("fox") < 0) return;      // 普通 AutoX 运行不打扰
    if (权限齐全()) return;
    var 列 = 权限清单(), 缺 = [];
    for (var i = 0; i < 列.length; i++) if (!列[i][1]) 缺.push(列[i][0]);
    try { 记日志("SYS", ["首次启动缺权限：" + 缺.join("、")]); } catch (e5) {}
    // ★ 2.66（老板令 2026-12-24 22:08）：不弹任何引导页，直接跑起来。
    //   管控平板四项权限全不给，之前 2.63 阻塞、2.64/2.65 弹页盖屏，都让人看不清它到底还能干多少活。
    //   这一版：缺什么只记日志 + 一句 toast，不拉系统设置页、不起 ui 脚本，绝不挡住连通道。
    try { 记日志("SYS", ["缺权限：" + 缺.join("、") + "（2.66 零权限模式，照常运行）"]); } catch (e5b) {}
    try { toast("狐狸助手启动中（缺" + 缺.length + " 项权限，仍可远程连接）"); } catch (e9) {}
}
try { 权限自检引导(); } catch (eP) {}

// ★ 插件：网速悬浮窗（独立 JS 文件，require 引入，设置菜单可开/关/重置）
var 网速插件 = null;
try { 网速插件 = require(取自身目录() + "/插件_网速悬浮窗.js"); } catch (e) {}
try { 网速插件 = require("/storage/emulated/0/脚本/插件_网速悬浮窗.js"); } catch (e) {}
try { if (网速插件 && 网速插件.设角色) 网速插件.设角色(角色); } catch (e) {}   // ★ 告知角色，供网速窗单实例锁判定

// ===== 可调参数 =====
var LOG_MAX        = 300;    // 内存里最多留多少行日志
var LOG_SEND_MAX   = 80;     // 每次回传最多带多少行日志
var 心跳间隔       = 1800000; // 心跳间隔：WS 免心跳，每 30 分钟报个到就行（2026-10-01 由 30 秒放宽）
var 悬浮窗开关     = true;   // 悬浮小窗显示状态（不可用会自动忽略）

// ===== FOX 分段协议 v1 常量（改这些要同步改电脑端）=====
var FOX头字节     = 57;
var FOX段正文上限 = 10240 - 57;   // 10183 字节
var FOX段间隔     = 220;          // 毫秒（规范 ≥0.2s）
var FOX拼装超时   = 25000;        // 多段多久没收齐就请对方补发
var FOX最大补发轮 = 3;

// ================================================================
// 一、日志拦截：把 console / print 的输出收进环形缓冲，随结果一起回传
// ================================================================
var LOGS = [];
var 窗日志 = [];      // 悬浮窗专用副本：不随指令执行被清空（最多留"窗日志缓冲"条，显示几条由设置决定）
var _原始log   = console.log;
var _原始warn  = console.warn;
var _原始error = console.error;
var _原始info  = console.info;
var _原始print = (typeof print === "function") ? print : null;

function 补零(n) { return (n < 10 ? "0" : "") + n; }
function 现在() {
    var d = new Date();
    return d.getFullYear() + "-" + 补零(d.getMonth() + 1) + "-" + 补零(d.getDate()) + " " +
           补零(d.getHours()) + ":" + 补零(d.getMinutes()) + ":" + 补零(d.getSeconds());
}
function 毫秒戳() { return Date.now(); }

function 记日志(级别, 参数) {
    var s = "";
    try {
        for (var i = 0; i < 参数.length; i++) {
            if (i > 0) s += " ";
            var v = 参数[i];
            s += (v !== null && typeof v === "object") ? JSON.stringify(v) : String(v);
        }
    } catch (e) { s = "[日志序列化失败]"; }
    LOGS.push("[" + 现在() + "] " + 级别 + " " + s);
    if (LOGS.length > LOG_MAX) LOGS.splice(0, LOGS.length - LOG_MAX);
    try {                       // 悬浮窗专用副本：不随指令执行被清空；声明行万一被吃掉，这里自建兜底
        if (typeof 窗日志 === "undefined" || !窗日志) 窗日志 = [];
        窗日志.push("[" + 现在().substring(11) + "] " + 级别 + " " + s);
        var 上限 = (typeof 窗日志缓冲 === "number" && 窗日志缓冲 > 0) ? 窗日志缓冲 : 20;
        if (窗日志.length > 上限) 窗日志.splice(0, 窗日志.length - 上限);
    } catch (e) {}
}

function 包装(级别, 原函数) {
    return function () {
        try { 记日志(级别, arguments); } catch (e) {}
        try { 原函数.apply(console, Array.prototype.slice.call(arguments)); } catch (e) {}
    };
}
try { console.log   = 包装("LOG", _原始log);   } catch (e) {}
try { console.warn  = 包装("WRN", _原始warn);  } catch (e) {}
try { console.error = 包装("ERR", _原始error); } catch (e) {}
try { console.info  = 包装("INF", _原始info);  } catch (e) {}
try { if (_原始print) print = 包装("PRT", _原始print); } catch (e) {}

// ================================================================
// 二、通道：WebSocket（piesocket）——收发同一条连接
// ================================================================
var 原始队列   = [];      // onMessage 只往这里塞，主循环来消费
var 通道就绪   = false;   // 任一条在线即为 true（指示灯 / 状态读取都看它）
var 最后收到   = 0;
var 发送成功数 = 0;
var 发送失败数 = 0;
var 发送最后错 = "";
var 线路们     = [];      // 四线池运行时状态
var 已握手     = false;   // 四线只报一次 hello
var 控制者线   = "";      // 最近一条指令是从哪条线收到的（WS2~WS5）
var 控制者时刻 = "";      // 收到时刻
var 发送走线   = "";      // 本端最近一次发送实际走的线

importPackage(Packages["okhttp3"]);

// ★ 2.38（2026-12-23 老板令）：WS2~WS5 四条同时在线；WS1 已坏不列。
//   收：哪条来都收（同一个队列）；发：只优选一条（按池子顺序，前一条不通才换下一条），
//   绝不四线群发、绝不重复发。电脑端从哪条来都行，手机四条都听得见。
var 线路池 = [
    { 名: "WS5", host: "wss://free.blr2.piesocket.com/v3/",    key: "D7DVUlYxjSQNoaMkJO8kpseedx1suI76E6vzHBDe" },
    { 名: "WS4", host: "wss://s21218.nyc1.piesocket.com/v3/",  key: "YzvWDXBuBLpgMN8TUueq3iMBJQLTTeRs6KPjzoOW" },
    { 名: "WS3", host: "wss://free.blr2.piesocket.com/v3/",    key: "8WWnDHepnu6DPns1VajZeNSsiG3gbEc26HzqsDKI" },
    { 名: "WS2", host: "wss://s20307.nyc1.piesocket.com/v3/",  key: "IWkfk43ha3yilmYGRGLDeAoVW9tu6QqiSviJmudL" }
];

// ===== 2.48 一键拉池子（纯手动；点一次向云端要一次，绝不定时轮询）=====
function 池子缓存文件() {
    // 固定落脚本目录：不依赖 engines.myEngine()，避免取不到源码路径导致存不下去
    return "/sdcard/脚本/_狐狸线路池.json";
}
function 尝试读池子缓存() {
    try {
        var p = 池子缓存文件();
        if (!p || !files.exists(p)) return;
        var 行 = JSON.parse(files.read(p));
        if (!行 || !行.length) return;
        线路池.length = 0;
        for (var i = 0; i < 行.length; i++) {
            if (行[i] && 行[i].名 && 行[i].host && 行[i].key) 线路池.push(行[i]);
        }
        记日志("SYS", ["已载入上次拉取的线路池（" + 线路池.length + " 条）"]);
    } catch (e) { 记日志("SYS", ["读池子缓存失败：" + e]); }
}
function 拉池子() {
    记日志("SYS", ["向云端拉取线路池…"]);
    发送对象({ t: "拉池子", 昵称: 昵称, dev: 机型短名(), ts: 现在() });
}
function 应用新池子(o) {
    try {
        if (!o || !o.ok || !o.列表 || !o.列表.length) {
            记日志("SYS", ["拉池子失败：" + ((o && o.原因) || "云端没给数据")]);
            return;
        }
        var 新 = [];
        for (var i = 0; i < o.列表.length; i++) {
            var x = o.列表[i];
            if (!x || !x.cluster || !x.key) continue;
            新.push({ 名: x.名, host: "wss://" + x.cluster + ".piesocket.com/v3/", key: x.key });
        }
        if (!新.length) { 记日志("SYS", ["云端池子为空，保持原样"]); return; }
        线路池.length = 0;
        for (var k = 0; k < 新.length; k++) 线路池.push(新[k]);
        var 存了 = "";
        try {
            var p = 池子缓存文件();
            if (p) { files.write(p, JSON.stringify(新)); 存了 = "（已存本机）"; }
        } catch (e4) {}
        var 名们 = [];
        for (var n = 0; n < 新.length; n++) 名们.push(新[n].名);
        // 安全版：只落盘不现场拆线，重启脚本时自然按新池子连，绝不会把线路搞断
        记日志("SYS", ["线路池已更新" + 存了 + "：" + 名们.join("/") + "；重启脚本后按新池子连接"]);
    } catch (e) { 记日志("SYS", ["应用新池子失败：" + e]); }
}
function 初始化线路() {
    if (线路们.length) return;
    for (var i = 0; i < 线路池.length; i++) {
        线路们.push({ 池: 线路池[i], 客: null, 连接: null, 就绪: false,
                      最后收: 0, 忙: false, 上次: 0, 定时: null });
    }
}
function 刷新就绪() {
    var 有 = false, 最晚 = 0;
    for (var i = 0; i < 线路们.length; i++) {
        var 线 = 线路们[i];
        if (线.就绪 && 线.连接) 有 = true;
        if (线.最后收 > 最晚) 最晚 = 线.最后收;
    }
    通道就绪 = 有;
    if (最晚) 最后收到 = 最晚;
}
function 线路地址(线) {
    return 线.池.host + CHANNEL + "?api_key=" + 线.池.key;
}
function 延后重连线(线) {
    if (线.定时) return;
    线.定时 = setTimeout(function () { 线.定时 = null; 建一条(线); }, 5000);
}
// ★ 每条线独立建连：已连着就什么都不做（老教训：迟到的重连定时器会把活的连接拆掉）
function 建一条(线) {
    if (线.就绪 && 线.连接) return;
    if (线.忙) return;
    线.忙 = true; 线.上次 = 毫秒戳();
    try {
        if (线.客) { try { 线.客.dispatcher().cancelAll(); } catch (e) {} }
        线.客 = new OkHttpClient.Builder()
            .retryOnConnectionFailure(true)
            .readTimeout(0, java.util.concurrent.TimeUnit.MILLISECONDS)
            .pingInterval(25, java.util.concurrent.TimeUnit.SECONDS)
            .build();
        var 请求 = new Request.Builder().url(线路地址(线)).build();
        var 监听 = new Packages.okhttp3.WebSocketListener({
            onOpen: function (ws, resp) {
                线.连接 = ws; 线.就绪 = true; 线.忙 = false; 线.最后收 = 毫秒戳();
                刷新就绪();
                记日志("SYS", ["WS 已连接 " + 线.池.名]);
                if (!已握手) {              // 握手只发一次：四线陆续连上不重复报 hello
                    已握手 = true;
                    发送对象({ t: "hello", role: 角色, 昵称: 昵称, dev: 机型短名(), info: 设备信息(), ver: VERSION, ts: 现在() });
                }
            },
            onMessage: function (ws, text) {
                线.就绪 = true; 线.最后收 = 毫秒戳();
                控制者线 = 线.池.名; 控制者时刻 = 现在().substring(11);
                原始队列.push(String(text));
                刷新就绪();
            },
            onClosed: function (ws, code, reason) {
                if (线.连接 && ws !== 线.连接) return;
                线.就绪 = false; 线.忙 = false; 线.连接 = null;
                记日志("SYS", ["WS 断开 " + 线.池.名 + " " + code]);
                刷新就绪(); 延后重连线(线);
            },
            onFailure: function (ws, t, resp) {
                if (线.连接 && ws !== 线.连接) return;
                线.就绪 = false; 线.忙 = false; 线.连接 = null;
                记日志("SYS", ["WS 失败 " + 线.池.名 + " " + t]);
                刷新就绪(); 延后重连线(线);
            }
        });
        线.连接 = 线.客.newWebSocket(请求, 监听);
    } catch (e) {
        线.就绪 = false; 线.忙 = false; 线.连接 = null;
        记日志("SYS", ["WS 异常 " + 线.池.名 + " " + e]);
        刷新就绪(); 延后重连线(线);
    }
}
// 启动入口（老名字不换）：把四线全拉起来
function 建WS() {
    尝试读池子缓存();
    初始化线路();
    for (var i = 0; i < 线路们.length; i++) 建一条(线路们[i]);
}
// ★ 每条线独立看守：假在线（换网后 socket 半死）按 90 分钟判死；断了的 30 秒后重连
function 看守WS() {
    初始化线路();
    for (var i = 0; i < 线路们.length; i++) {
        var 线 = 线路们[i];
        if (线.就绪 && 线.连接) {
            if (线.最后收 && 毫秒戳() - 线.最后收 > 5400000) {
                记日志("SYS", [线.池.名 + " 90 分钟没消息，判定已死，重连"]);
                线.就绪 = false;
                try { if (线.连接) 线.连接.cancel(); } catch (e) {}
                线.忙 = false;
                刷新就绪();
            }
            continue;
        }
        if (毫秒戳() - 线.上次 < 30000) continue;
        线.忙 = false;
        建一条(线);
    }
}
// ★ 优选发送：按池子顺序找第一条在线的发出去就收手（不群发、不重复）
function 发送原文(文本) {
    var s = String(文本);
    for (var i = 0; i < 线路们.length; i++) {
        var 线 = 线路们[i];
        if (!线.连接 || !线.就绪) continue;
        try {
            if (线.连接.send(s)) { 发送成功数++; 发送最后错 = ""; 发送走线 = 线.池.名; return true; }
        } catch (e) { 发送最后错 = String(e); }
    }
    发送失败数++; if (!发送最后错) 发送最后错 = "没有在线线路";
    return false;
}

function 切分(文本) {
    // ★ 必须按"码点"切，不能按 charAt 切：
    //   emoji 等非 BMP 字符在 JS 里是两个代理项，单独拿一半去 encodeURIComponent 会抛
    //   URIError（malformed URI sequence），整条回包就再也发不出去——以前"取个文件就石沉大海"的根因。
    var 段 = [], 当前 = "", 长 = 0;
    var i = 0, n = 文本.length;
    while (i < n) {
        var c = 文本.charCodeAt(i);
        var 单元, b;
        if (c >= 0xD800 && c <= 0xDBFF && i + 1 < n && 文本.charCodeAt(i + 1) >= 0xDC00 && 文本.charCodeAt(i + 1) <= 0xDFFF) {
            单元 = 文本.charAt(i) + 文本.charAt(i + 1);   // 一对代理项=一个码点，一起算 4 字节
            b = 4; i += 2;
        } else {
            单元 = 文本.charAt(i);
            b = (c < 0x80) ? 1 : ((c < 0x800) ? 2 : 3);
            i += 1;
        }
        if (长 + b > FOX段正文上限 && 当前) { 段.push(当前); 当前 = ""; 长 = 0; }
        当前 += 单元; 长 += b;
    }
    if (当前 || !段.length) 段.push(当前);                 // 空串也算一段
    return 段;
}

// —— FOX v1 打包/补发（规范见开发资源包\WebSocket测试器）——
function 补三位(n) { return (n < 10 ? "00" : (n < 100 ? "0" : "")) + n; }
function 随机八位() {
    var c = "abcdefghijklmnopqrstuvwxyz", s = "";
    for (var i = 0; i < 8; i++) s += c.charAt(Math.floor(Math.random() * c.length));
    return s;
}
function 时间戳十四位() {
    var d = new Date();
    return "" + d.getFullYear() + 补零(d.getMonth() + 1) + 补零(d.getDate()) +
           补零(d.getHours()) + 补零(d.getMinutes()) + 补零(d.getSeconds());
}
function 歇(ms) { try { sleep(ms); } catch (e) { try { java.lang.Thread.sleep(ms); } catch (e2) {} } }

var 已发缓存 = {};    // 多段消息的帧缓存：消息ID -> { 帧:[], at:毫秒 }（对方要补发时用）

function FOX打包(正文) {
    var 段 = 切分(正文);
    var 消息ID = 时间戳十四位() + 随机八位();
    var 帧 = [];
    for (var i = 0; i < 段.length; i++) {
        帧.push("【FOXID:" + 消息ID + 我的ID + "=cut(" + 补三位(i + 1) + "/" + 补三位(段.length) + ")】" + 段[i]);
    }
    return { id: 消息ID, 帧: 帧 };
}

function 清已发() {
    for (var k in 已发缓存) { if (毫秒戳() - 已发缓存[k].at > 300000) delete 已发缓存[k]; }
}

// 对方说哪几段没收到，就把缓存里那几段重发一遍
function 处理补发(o) {
    var 缓存 = 已发缓存[String(o.id || "")];
    if (!缓存) return;
    var 要 = (o.miss && o.miss.length) ? o.miss : null;
    for (var i = 0; i < 缓存.帧.length; i++) {
        if (要 && 要.indexOf(i + 1) < 0) continue;
        发送原文(缓存.帧[i]);
        if (i < 缓存.帧.length - 1) 歇(FOX段间隔);
    }
}

// 统一出口：按 FOX v1 打包发出；多段之间留足间隔（规范 ≥0.2s，防中继丢段）
// 返回 true=整条都送出去了；false=没送全（电脑端按同一个 id 重问即可补回，手机端幂等）
function 发送对象(对象) {
    var s;
    try { s = JSON.stringify(对象); } catch (e) { s = JSON.stringify({ t: "error", msg: "序列化失败" }); }
    var 包;
    try { 包 = FOX打包(s); } catch (e) {
        记日志("SYS", ["打包失败（这条回包没发出去）：" + e]);
        return false;               // 绝不让打包异常把整轮主循环带崩
    }
    if (包.帧.length > 1) 已发缓存[包.id] = { 帧: 包.帧, at: 毫秒戳() };
    var 全成 = true;
    for (var i = 0; i < 包.帧.length; i++) {
        if (!发送原文(包.帧[i])) 全成 = false;
        if (i < 包.帧.length - 1) 歇(FOX段间隔);
    }
    清已发();
    return 全成;
}

// ================================================================
// 三、拆包 / 去重 / 执行
// ================================================================
var 分片池   = {};    // 多段拼装池：消息ID -> { n: 总片数, got: {序号:片段}, at: 时间, 轮: 已补发轮数 }
var 已执行ID = {};    // 指令 id -> 结果对象（电脑超时重发时直接补发，幂等）
var FOX正则  = /^【FOXID:(\d{14})([a-z]{8})(\d{10})=cut\((\d{3})\/(\d{3})\)】/;

// 返回拆好的逻辑消息对象；分片没收齐返回 null
function 解析一条(原文) {
    var m = FOX正则.exec(原文);
    if (m) {
        if (m[3] === 我的ID) return null;              // 自己的回显（piesocket 会回显），丢掉
        var 消息ID = m[1] + m[2];
        var 段号 = parseInt(m[4], 10), 总段 = parseInt(m[5], 10);
        var 正文 = 原文.substring(原文.indexOf("】") + 1);   // 协议头之后的都是正文
        if (总段 > 1) {
            var 池 = 分片池[消息ID] || (分片池[消息ID] = { n: 总段, got: {}, at: 毫秒戳(), 轮: 0 });
            池.got[段号] = 正文;
            var 已有 = 0;
            for (var k in 池.got) 已有++;
            if (已有 < 总段) return null;              // 还没收齐，等
            var 全文 = "";
            for (var j = 1; j <= 总段; j++) 全文 += (池.got[j] || "");
            delete 分片池[消息ID];
            正文 = 全文;
        }
        var o2;
        try { o2 = JSON.parse(正文); } catch (e) { return null; }
        if (o2 && o2.t === "fox_retry") { 处理补发(o2); return null; }
        return o2;
    }
    // ---- 老格式兜底：电脑端还没升级（不带 FOX 头）时才走这里 ----
    var o;
    try { o = JSON.parse(原文); } catch (e) { return null; }
    if (!o) return null;
    if (o.from === 老标记) return null;                // piesocket 会把消息回显给自己，丢掉
    if (o.t === "part") {
        var 池2 = 分片池[o.id] || (分片池[o.id] = { n: o.n, got: {}, at: 毫秒戳(), 轮: 0 });
        池2.got[o.i] = o.d;
        var 已有2 = 0;
        for (var k2 in 池2.got) 已有2++;
        if (已有2 >= 池2.n) {
            var 全文2 = "";
            for (var j2 = 1; j2 <= 池2.n; j2++) 全文2 += (池2.got[j2] || "");
            delete 分片池[o.id];
            try { return JSON.parse(全文2); } catch (e) { return null; }
        }
        return null;
    }
    return o;
}

function 排水() {
    var 轮数 = 0;
    while (原始队列.length > 0 && 轮数++ < 20) {
        var o = 解析一条(原始队列.shift());
        if (!o) continue;
        if (o.t === "池子") { 应用新池子(o); continue; }
        if (o.t !== "cmd") continue;
        if (o.token !== TOKEN) { 记日志("SYS", ["令牌不符，已忽略一条指令"]); continue; }
        // ★ 设备点名：只应声喊"我这台"的（设备＝昵称 或 本机ID；"*" 或留空＝不过滤）
        if (o.设备 && o.设备 !== "*" && o.设备 !== 昵称 && o.设备 !== 我的ID) continue;
        // ★ 点名：主版与急救版共用一条通道，只应声叫自己的（目标="*" 表示两版都该干）
        if (o.目标 && o.目标 !== 角色 && o.目标 !== "*") continue;
        if (已执行ID[o.id]) { 发送对象(已执行ID[o.id]); continue; }   // 电脑超时重发：把上次结果再发一遍
        执行指令(o);
    }
    // 多段久收不齐 → 请电脑补发缺失段（FOX 的兜底）
    for (var k in 分片池) {
        var 池 = 分片池[k], 龄 = 毫秒戳() - 池.at;
        if (池.n > 1 && 龄 > FOX拼装超时 && 池.轮 < FOX最大补发轮) {
            var 缺 = [];
            for (var i2 = 1; i2 <= 池.n; i2++) if (!池.got[i2]) 缺.push(i2);
            if (缺.length) {
                发送对象({ t: "fox_retry", id: k, miss: 缺 });
                池.轮++; 池.at = 毫秒戳();
                continue;
            }
        }
        if (龄 > 60000) delete 分片池[k];
    }
}

function 转文本(v) {
    if (v === undefined) return "";
    if (v === null) return "null";
    if (typeof v === "string") return v;
    try { return JSON.stringify(v); } catch (e) { return String(v); }
}

function 机型短名() {
    try { return String(device.brand) + " " + String(device.model); } catch (e) { return "手机"; }
}

// ---- v2.22 大文件传输（自带快传内核）用的小工具 ----
function 载快传插件() {
    if (typeof 快传插件全 !== "undefined" && 快传插件全) return 快传插件全;
    var 候选 = [取自身目录() + "/插件_快传.js", "/storage/emulated/0/脚本/插件_快传.js", "插件_快传.js"];
    for (var i = 0; i < 候选.length; i++) {
        try { 快传插件全 = require(候选[i]); 记日志("SYS", ["快传插件已加载 " + 候选[i]]); return 快传插件全; }
        catch (e) {}
    }
    记日志("SYS", ["快传插件加载失败（试过 " + 候选.join(" / ") + "）"]);
    return null;
}

// 路径参数规整：数组 / JSON 数组 / 竖线分隔 / 单个路径，一律变数组
function 规整路径(v) {
    var 出 = [];
    if (!v) return 出;
    if (Object.prototype.toString.call(v) === "[object Array]") {
        for (var i = 0; i < v.length; i++) { var s = String(v[i]).trim(); if (s) 出.push(s); }
        return 出;
    }
    var t = String(v).trim();
    if (t.charAt(0) === "[") { try { return 规整路径(JSON.parse(t)); } catch (e) {} }
    var 块 = t.split(/[|;；\n]/);
    for (var j = 0; j < 块.length; j++) { var u = 块[j].trim(); if (u) 出.push(u); }
    return 出;
}

function 快传人读(n) {
    n = Number(n) || 0;
    if (n >= 1024 * 1024 * 1024) return (n / 1024 / 1024 / 1024).toFixed(2) + "G";
    if (n >= 1024 * 1024) return (n / 1024 / 1024).toFixed(1) + "M";
    if (n >= 1024) return (n / 1024).toFixed(0) + "K";
    return n + "B";
}

// 传/取结果落一份到痕迹（电脑端「看」没接住时也能取证）
function 快传落账(标签, 内容) {
    try {
        var d = "/storage/emulated/0/脚本/痕迹/临时测试";
        if (!files.isDir(d)) files.ensureDir(d + "/x");
        var p = d + "/_快传动作结果.txt";
        var 旧 = files.exists(p) ? String(files.read(p)) : "";
        var 段 = 旧.split("\n---\n");
        if (段.length > 20) 段 = 段.slice(段.length - 20);
        段.push("[" + 现在() + "] " + 标签 + "\n" + 内容 + "\n-- 插件日志 --\n" +
                ((typeof 快传日志环 !== "undefined" && 快传日志环) ? 快传日志环.slice(-25).join("\n") : "(无)"));
        files.write(p, 段.join("\n---\n"));
    } catch (e) {}
}

function 设备信息() {
    var o = {};
    try { o.brand = String(device.brand); } catch (e) {}
    try { o.model = String(device.model); } catch (e) {}
    try { o.sdk = device.sdkInt; } catch (e) {}
    try { o.android = String(device.release); } catch (e) {}
    try { o.battery = device.getBattery(); } catch (e) {}
    try { o.screen = device.width + "x" + device.height; } catch (e) {}
    o.联络版本 = VERSION;
    return JSON.stringify(o);
}

var 最后结果文本 = "等待电脑指令…";

function 回结果(id, ok, ms, logs, value, err) {
    var o = {
        t: "result", id: id, ok: ok, ms: ms,
        logs: logs, value: value, err: err,
        role: 角色, 昵称: 昵称, dev: 机型短名(), ver: VERSION, ts: 现在()
    };
    已执行ID[id] = o;
    var 键 = [];
    for (var k in 已执行ID) 键.push(k);
    if (键.length > 60) delete 已执行ID[键[0]];
    if (!发送对象(o)) 记日志("SYS", ["回包没发出去（WS 断着或打包失败），等电脑按 id=" + id + " 重问"]);
    最后结果文本 = (ok ? "✅ " : "❌ ") + id + "  " + ms + "ms";
}

function 执行指令(o) {
    var act = o.action || "eval";

    if (act === "ping") { 回结果(o.id, true, 0, [], "pong", ""); return; }
    if (act === "getinfo") { 回结果(o.id, true, 0, [], 设备信息(), ""); return; }
    if (act === "exit") {
        回结果(o.id, true, 0, [], "bye", "");
        setTimeout(function () { 结束(); }, 1000);
        return;
    }

    // update：自更新。把电脑发来的新代码写成同目录下的《狐狸AUTOX助手.js》，然后重启成新版。
    // 原来的脚本文件不动，万一新版起不来，把原来那个重跑一遍就回到旧版。
    if (act === "update") {
        var 目标 = "";
        try {
            var 源路径 = String(engines.myEngine().source);
            var 目录 = 源路径.substring(0, 源路径.lastIndexOf("/"));
            目标 = 目录 + "/" + 脚本文件名;
        } catch (e) {
            回结果(o.id, false, 0, [], "", "取不到自身路径：" + e);
            return;
        }
        var 新正文 = String(o.code || "");
        if (新正文.length < 500) {
            回结果(o.id, false, 0, [], "", "新代码太短（" + 新正文.length + " 字符），拒绝写入以免把脚本写坏");
            return;
        }
        // ★ 自更新＝把自己换成新版：先把运行锁让出去并停止跳锁，
        //   否则新版一起来就看见"锁还新鲜"，会误判成已有实例而自杀。
        停机中 = true;
        释放锁();
        try {
            files.write(目标, 新正文);
        } catch (e) {
            回结果(o.id, false, 0, [], "", "写入失败：" + e);
            return;
        }
        var 落盘长 = 0;
        try { 落盘长 = files.read(目标).length; } catch (e) {}
        回结果(o.id, true, 0,
               ["已写入 " + 目标, "落盘 " + 落盘长 + " 字符（发出 " + 新正文.length + "），1.5 秒后重启为新版"],
               目标 + "  " + 落盘长 + "字符", "");
        setTimeout(function () {
            try { engines.execScriptFile(目标); }
            catch (e) { 记日志("SYS", ["重启失败 " + e]); }
            setTimeout(function () { 结束(); }, 1000);
        }, 1500);
        return;
    }

    // install：把电脑发来的代码写进"指定文件"（默认本脚本），可选把它拉起。
    // 这是"抢救"能力：急救版靠它改写并拉起主版脚本；主版也能反过来装急救版。
    if (act === "install") {
        var 目录 = "";
        try {
            var 源路径 = String(engines.myEngine().source);
            目录 = 源路径.substring(0, 源路径.lastIndexOf("/"));
        } catch (e) {
            回结果(o.id, false, 0, [], "", "取不到自身路径：" + e);
            return;
        }
        var 名字 = String(o.文件 || 脚本文件名);
        var 全路径 = (名字.charAt(0) === "/") ? 名字 : (目录 + "/" + 名字);
        var 要写 = String(o.code || "");
        if (要写.length < 500) {
            回结果(o.id, false, 0, [], "", "新代码太短（" + 要写.length + " 字符），拒绝写入以免把脚本写坏");
            return;
        }
        try {
            files.write(全路径, 要写);
        } catch (e) {
            回结果(o.id, false, 0, [], "", "写入失败：" + e);
            return;
        }
        var 落盘长 = 0;
        try { 落盘长 = files.read(全路径).length; } catch (e) {}
        var 说明 = ["已写入 " + 全路径, "落盘 " + 落盘长 + " 字符（发出 " + 要写.length + "）"];
        if (o.拉起) {
            if (名字 === 脚本文件名) { 停机中 = true; 释放锁(); }   // 拉起的正是自己 → 让锁，别把新版挡死
            setTimeout(function () {
                try { engines.execScriptFile(全路径); 记日志("SYS", ["已拉起 " + 全路径]); }
                catch (e) { 记日志("SYS", ["拉起失败 " + e]); }
            }, 800);
            说明.push("0.8 秒后把它拉起来");
        }
        回结果(o.id, true, 0, 说明, 全路径 + "  " + 落盘长 + "字符", "");
        return;
    }

    // ★ v2.22：自带快传（R2 中转）——大文件一律走这里，绝不许走 WS
    //   规矩（用户 2026-11-14 令）：>500KB 必须走大文件；取走即删云片；挂单 1 小时超期自动下架。
    if (act === "传文件" || act === "取文件" || act === "快传状态") {
        var 快传 = 载快传插件();
        if (!快传) { 回结果(o.id, false, 0, [], "", "快传插件没加载：《插件_快传.js》要和本脚本放同一目录"); return; }
        var 快传参数 = {
            日志回调: function (s) {
                记日志("快传", [s]);
                try {
                    if (typeof 快传日志环 === "undefined" || !快传日志环) 快传日志环 = [];
                    快传日志环.push("[" + 现在().substring(11) + "] " + s);
                    if (快传日志环.length > 60) 快传日志环.splice(0, 快传日志环.length - 60);
                } catch (e) {}
            },
            设备名: (昵称 || 机型短名()),
            发送者ID: 我的ID
        };
        var 起3 = 毫秒戳();

        if (act === "快传状态") {
            var 起了0 = 快传.启动(快传参数);
            var 行S = ["启动=" + 起了0, "就绪=" + 快传.就绪(), 快传.状态()];
            回结果(o.id, !!起了0, 毫秒戳() - 起3, 行S, 行S.join("｜"), "");
            return;
        }

        if (act === "传文件") {
            var 路径们 = 规整路径(o.路径 || o.文件 || o.参数 || o.text);
            if (!路径们.length) { 回结果(o.id, false, 0, [], "", "没给路径：动作 传文件 -f <手机上的文件或目录>"); return; }
            var 行T = [], 可传 = [], 总字节 = 0;
            for (var q = 0; q < 路径们.length; q++) {
                var pp = 路径们[q];
                var f = new java.io.File(pp);
                if (!f.exists()) { 行T.push("✗ 不存在 " + pp); continue; }
                if (f.isDirectory()) { 行T.push("目录 " + pp + "（连子目录整包挂）"); 可传.push(pp); }
                else { 总字节 += f.length(); 行T.push(快传人读(f.length()) + "  " + pp); 可传.push(pp); }
            }
            if (!可传.length) { 回结果(o.id, false, 毫秒戳() - 起3, 行T, "", "没有一个能传的路径"); return; }
            if (快传.该走快传(总字节)) 行T.push("★ 大文件：" + 快传.防呆提示(总字节) + "（本条已按规矩走 R2 挂单）");
            if (!快传.启动(快传参数)) {
                回结果(o.id, false, 毫秒戳() - 起3, 行T, "", "快传起不来：检查 /storage/emulated/0/脚本/cstcloud_config.ini 有没有 [R2] 段");
                return;
            }
            var 原id = o.id, 待传 = 可传.slice(0);
            行T.push("已交给后台挂单，传完会再发一条结果；中途可发「快传状态」看进度");
            回结果(o.id, true, 毫秒戳() - 起3, 行T, "挂单中：" + 待传.length + " 项 / " + 快传人读(总字节), "");
            threads.start(function () {
                var r2;
                try { r2 = 快传.挂单(待传); } catch (e) { r2 = { ok: false, 错误: String(e) }; }
                try {
                    发送对象({
                        t: "note", 标题: "传文件完成", 编号: 原id, ok: !!(r2 && r2.ok),
                        内容: (r2 && r2.ok)
                            ? ("已挂上 " + r2.件.length + " 件（对方 1 小时内可取）：" + JSON.stringify(r2.件))
                            : ("挂单失败：" + ((r2 && r2.错误) || "未知")),
                        dev: 机型短名(), ver: VERSION, ts: 现在()
                    });
                } catch (e2) {}
                记日志("快传", ["挂单收工 " + JSON.stringify(r2)]);
                快传落账("挂单 " + 待传.join(" , "), JSON.stringify(r2));
            });
            return;
        }

        // 取文件：从云端挂单取回落点（取走即删云片，插件内核负责）
        //   点名写法：-f "文件名关键字|落点目录"，只给一段就当作落点目录
        var 取参 = String(o.落点 || o.目录 || o.文件 || "").trim();
        var 落点 = "/storage/emulated/0/脚本/下载/快传";
        var 要名 = String(o.名称 || o.名字 || o.参数 || "").trim();
        if (取参) {
            var 两段 = 取参.split("|");
            if (两段.length > 1) {
                if (!要名) 要名 = 两段[0].trim();
                if (两段[1].trim()) 落点 = 两段[1].trim();
            } else {
                落点 = 取参;
            }
        }
        if (!快传.启动(快传参数)) {
            回结果(o.id, false, 毫秒戳() - 起3, [], "", "快传起不来：检查 cstcloud_config.ini 的 [R2] 段");
            return;
        }
        var 只要 = null;
        if (要名) {
            只要 = [];
            var 单 = 快传.清单();
            for (var w = 0; w < 单.length; w++) {
                var it2 = 单[w];
                if (it2 && it2.kind === "file" && String(it2.name || "").indexOf(要名) >= 0) 只要.push(it2.id);
            }
            if (!只要.length) {
                回结果(o.id, false, 毫秒戳() - 起3, [], "", "清单里没找到「" + 要名 + "」（发「快传状态」看当前挂单）");
                return;
            }
        }
        var 原id2 = o.id;
        回结果(o.id, true, 毫秒戳() - 起3, ["落点 " + 落点, 只要 ? ("只取：" + 要名) : "取当前全部挂单"], "取件中", "");
        threads.start(function () {
            var rr;
            try { rr = 快传.取件(落点, { 只取这些id: 只要 }); } catch (e) { rr = { ok: false, 错误: String(e) }; }
            try {
                发送对象({
                    t: "note", 标题: "取文件完成", 编号: 原id2, ok: !!(rr && rr.ok),
                    内容: (rr && rr.ok) ? ("已取到 " + rr.件.length + " 件，落在 " + 落点 + "：" + JSON.stringify(rr.件))
                                        : ("取件失败：" + ((rr && rr.错误) || "未知")),
                    dev: 机型短名(), ver: VERSION, ts: 现在()
                });
            } catch (e2) {}
            记日志("快传", ["取件收工 " + JSON.stringify(rr)]);
            快传落账("取件 → " + 落点, JSON.stringify(rr));
        });
        return;
    }

    // eval：跑代码，收日志，抓报错
    var 起 = 毫秒戳();
    LOGS.length = 0;
    var ok = true, 值 = "", 错 = "";
    try {
        var 结果 = eval(String(o.code || ""));
        值 = 转文本(结果);
    } catch (e) {
        ok = false;
        // 注意：AutoX 里 e.stack 只有调用栈、不含错误正文，正文得从 String(e) 取，两截都要
        错 = String(e);
        try { if (e && e.stack) 错 += "\n" + String(e.stack); } catch (e2) {}
    }
    回结果(o.id, ok, 毫秒戳() - 起, LOGS.slice(-LOG_SEND_MAX), 值, 错);
}

// ================================================================
// 四、心跳
// ================================================================
var 上次心跳 = 0;

function 心跳() {
    if (毫秒戳() - 上次心跳 < 心跳间隔) return;
    上次心跳 = 毫秒戳();
    var 电 = 0;
    try { 电 = device.getBattery(); } catch (e) {}
    发送对象({
        t: "hb", role: 角色, 昵称: 昵称, bat: 电, dev: 机型短名(), ver: VERSION,
        ts: 现在(), ws: 通道就绪 ? 1 : 0, 待处理: 原始队列.length
    });
}

// ================================================================
// 五、悬浮小窗（无 ui，不占 AutoX 主界面；管理入口＝AutoX「运行中」列表）
// ================================================================
var 悬浮 = null, 悬浮文本 = null, 悬浮日志框 = null, 悬浮宿主 = null;
// ★ 2.52：主界面＝全屏悬浮窗（floaty.rawWindow），不再用 "ui"; Activity——
//   后台脚本清最近任务不死，也不跟常用语等 "ui"; 脚本抢 UI 模式。懒加载：用到才建，收起即关。
var 主窗 = null, 主宿主 = null;
var 主线程 = null;
try { 主线程 = new android.os.Handler(android.os.Looper.getMainLooper()); } catch (e) {}
var 悬浮报错过 = false;      // 悬浮窗写内容失败只报一次，免得每秒刷屏
var 窗X = 24, 窗Y = 320, 指X = 0, 指Y = 0;
var 上次刷新 = 0;
var 面板开 = false;          // ⚙ 折叠设置面板是否展开

// ★ 悬浮窗控件的"原线程"是 main（UI 线程），脚本线程直接摸会抛
//   CalledFromWrongThreadException: Only the original thread that created a view hierarchy can touch its views
//   ——以前小窗一直显示"无链接、无日志"就是这个原因。所有摸控件的动作都送回 UI 线程执行。
function 在UI线程(动作) {
    try { if (typeof ui !== "undefined" && ui && ui.run) { ui.run(动作); return; } } catch (e) {}
    var 宿主 = 悬浮宿主 || 主宿主;
    if (宿主) {
        try { 宿主.post(new java.lang.Runnable({ run: 动作 })); return; } catch (e) {}
    }
    try { if (主线程) { 主线程.post(new java.lang.Runnable({ run: 动作 })); return; } } catch (e) {}
    try { 动作(); } catch (e) {}      // 三条路都不通就直着来（至少还有机会）
}

function 开悬浮() {
    if (!悬浮窗开关) return;
    // ★ 2.53：开大窗先把小球收掉——球与大窗绝不同时挂在屏幕上
    try { if (迷你窗) { 迷你窗.close(); 迷你窗 = null; } } catch (e球) {}
    try {
        if (!floaty.checkPermission()) { 记日志("SYS", ["无悬浮窗权限，跳过小窗"]); return; }
        悬浮 = floaty.rawWindow(
            // 两行设计：第一行＝图标+名字+连接标志（居中），第二行＝按钮（⚙ 最左、✕ 最右）
            // 注意：AutoX 的 wrap 宽度只量一次就锁死，指望它随内容自动变宽靠不住，
            //       所以这里所有行都按 300px 固定宽度排（并排的按钮才不会被挤出窗口外）。
            '<frame id="root" w="auto" bg="#E6101010">' +
            '<vertical padding="1px">' +
            '<horizontal w="300px" gravity="center" h="19px">' +
            '<text id="t" textSize="6" textColor="#FFFFFF"/>' +
            '<text id="dot" text="○" textSize="6" textColor="#888888" padding="1px"/>' +
            '</horizontal>' +
            // 按钮行：四等分（⚙设置 / 缩变小球 / 急唤醒急救版 / ✕关闭），每格等宽、内容居中，配色沿用深色主题
            // 行高 29→33px（2.7 再加高一档，用户嫌 29 不够）；字号仍 10
            '<horizontal w="300px">' +
            '<text id="btnSet" text="⚙" layout_weight="1" h="33px" bg="#33FFFFFF" textColor="#CCCCCC" textSize="10" gravity="center" marginRight="2px"/>' +
            '<text id="btnZhu" text="缩" layout_weight="1" h="33px" bg="#33FFFFFF" textColor="#CCCCCC" textSize="10" gravity="center" marginRight="2px"/>' +
            '<text id="btnJi"  text="主" layout_weight="1" h="33px" bg="#33FFFFFF" textColor="#CCCCCC" textSize="10" gravity="center" marginRight="2px"/>' +
            '<text id="btnGuan" text="✕" layout_weight="1" h="33px" bg="#33FFFFFF" textColor="#CCCCCC" textSize="10" gravity="center"/>' +
            '</horizontal>' +
            // 日志框定死 300px＋固定高度（2.29 高度在 应用设置() 里按条数动态钉死）：
            // 不钉高度的话，日志换行一变窗体就跟着呼吸，四按钮跟着伸缩——老板要求按钮恒定
            '<text id="g" w="300px" h="62px" textSize="9" textColor="#BDBDBD" marginTop="2px"/>' +
            // 资源行（2.23 新增；2.26 按老板要求挪到日志区最底下，离四按钮远一点防误触）
            // 显示 CPU / 温度 / 内存（都只能看本进程的，安卓不让看别人）；颜色各不同；
            // 点任意一个 → 拉起监视器并打开完整页面（懒加载：没跑才拉起；拉起时带「免悬浮卡」标志，监视器不再弹自己的小卡）
            '<horizontal id="resRow" w="300px" gravity="center_vertical" marginTop="2px">' +
            '<text id="resCpu" text="--" layout_weight="1" h="26px" textColor="#7ED957" textSize="8" gravity="center"/>' +
            '<text id="resTmp" text="--" layout_weight="1" h="26px" textColor="#FFB86B" textSize="8" gravity="center"/>' +
            '<text id="resMem" text="--" layout_weight="1" h="26px" textColor="#64C7FF" textSize="8" gravity="center"/>' +
            // 2.31：最右侧加一格「Java 堆已用」，单位 M（老板要求；和内存 RSS 区分开，前缀带个「堆」）
            '<text id="resJvm" text="--" layout_weight="1" h="26px" textColor="#FFD54F" textSize="8" gravity="center"/>' +
            '</horizontal>' +
            '<vertical id="pan" visibility="gone" marginTop="4px">' +
            '<horizontal gravity="center_vertical">' +
            '<text text="透明度" w="130px" textSize="11" textColor="#FFFFFF"/>' +
            '<text id="opM" text="－" textSize="13" textColor="#FFFFFF" padding="6px"/>' +
            '<text id="opV" text="100%" textSize="11" textColor="#BDBDBD" padding="3px"/>' +
            '<text id="opP" text="＋" textSize="13" textColor="#FFFFFF" padding="6px"/>' +
            '</horizontal>' +
            '<horizontal gravity="center_vertical">' +
            '<text text="字号" w="130px" textSize="11" textColor="#FFFFFF"/>' +
            '<text id="fsM" text="－" textSize="13" textColor="#FFFFFF" padding="6px"/>' +
            '<text id="fsV" text="12" textSize="11" textColor="#BDBDBD" padding="3px"/>' +
            '<text id="fsP" text="＋" textSize="13" textColor="#FFFFFF" padding="6px"/>' +
            '</horizontal>' +
            '<horizontal gravity="center_vertical">' +
            '<text text="日志条数" w="130px" textSize="11" textColor="#FFFFFF"/>' +
            '<text id="lgM" text="－" textSize="13" textColor="#FFFFFF" padding="6px"/>' +
            '<text id="lgV" text="2" textSize="11" textColor="#BDBDBD" padding="3px"/>' +
            '<text id="lgP" text="＋" textSize="13" textColor="#FFFFFF" padding="6px"/>' +
            '</horizontal>' +
            '<horizontal gravity="center_vertical">' +
            '<text text="网速悬浮窗" w="130px" textSize="11" textColor="#FFFFFF"/>' +
            '<text id="netV" text="已开" textSize="11" textColor="#7ED957" padding="6px"/>' +
            '<text id="netRst" text="重置" textSize="11" textColor="#FFFFFF" padding="6px"/>' +
            '</horizontal>' +
            '<horizontal gravity="center_vertical">' +
            '<text text="防息屏" w="130px" textSize="11" textColor="#FFFFFF"/>' +
            '<text id="fpV" text="已关" textSize="11" textColor="#888888" padding="6px"/>' +
            '</horizontal>' +
            '<horizontal gravity="center_vertical">' +
            '<text text="资源监控" w="130px" textSize="11" textColor="#FFFFFF"/>' +
            '<text id="resV" text="已开" textSize="11" textColor="#7ED957" padding="6px"/>' +
            '</horizontal>' +
            // 2.32：下载器独立堆监控（下载器每30秒自报心跳到公共痕迹目录，65秒没跳=没在跑，显示--）
            '<horizontal gravity="center_vertical">' +
            '<text text="下载器堆" w="130px" textSize="11" textColor="#FFFFFF"/>' +
            '<text id="dlV" text="--" textSize="9" textColor="#FFD54F" padding="6px"/>' +
            '</horizontal>' +
            '<text text="改动即时生效并自动保存" textSize="9" textColor="#888888" marginTop="2px"/>' +
            // 2.37：彻底退出（仿下载器同款，唯一能退干净的方式；点了会结束整个 AutoX 进程）
            '<text id="btnQuit" text="彻底退出" h="30px" bg="#33FF5555" textColor="#FFFFFF" textSize="11" gravity="center" marginTop="6px"/>' +
            '</vertical>' +
            '</vertical>' +
            '</frame>');
        if (!悬浮) return;
        悬浮文本 = 悬浮.t;
        悬浮日志框 = 悬浮.g;
        try { 悬浮宿主 = 悬浮.root; } catch (e) {}
        // ★ ⚙ 展开/收起设置面板：面板不在本窗口里再开一个窗，而是原地把隐藏的 vertical 显出来
        try {
            悬浮.btnSet.setOnClickListener(function () {
                try { threads.start(function () { 切换设置(); }); } catch (e) { 切换设置(); }
            });
        } catch (e) { 记日志("SYS", ["设置按钮绑不上：" + e]); }
        // 助：把大窗收成一个只写「助」的小球，点一下小球再还原
        try {
            悬浮.btnZhu.setOnClickListener(function () {
                try { threads.start(function () { 缩成小球(); }); } catch (e) { 缩成小球(); }
            });
        } catch (e) { 记日志("SYS", ["缩字按钮绑不上：" + e]); }
        // 主（v2.52）：把主界面（全屏悬浮窗）调出来
        try {
            悬浮.btnJi.setOnClickListener(function () {
                try { 拉回主界面(); } catch (e) { 记日志("SYS", ["主界面拉不起来：" + e]); }
            });
        } catch (e) { 记日志("SYS", ["主界面按钮绑不上：" + e]); }
        try { 悬浮.opM.setOnClickListener(function () { threads.start(function () { 改透明度(-1); }); }); } catch (e) {}
        try { 悬浮.opP.setOnClickListener(function () { threads.start(function () { 改透明度(1); }); }); } catch (e) {}
        try { 悬浮.fsM.setOnClickListener(function () { threads.start(function () { 改字号(-1); }); }); } catch (e) {}
        try { 悬浮.fsP.setOnClickListener(function () { threads.start(function () { 改字号(1); }); }); } catch (e) {}
        try { 悬浮.lgM.setOnClickListener(function () { threads.start(function () { 改日志条数(-1); }); }); } catch (e) {}
        try { 悬浮.lgP.setOnClickListener(function () { threads.start(function () { 改日志条数(1); }); }); } catch (e) {}
        // 网速悬浮窗：「已开/已关」本身就是开关，点它切换；「重置」把拖丢的窗口拉回初始位
        try { 悬浮.netV.setOnClickListener(function () { threads.start(function () { 切换网速窗(); }); }); } catch (e) {}
        try { 悬浮.netRst.setOnClickListener(function () { threads.start(function () { 重置网速窗(); }); }); } catch (e) {}
        // 防息屏：「已开/已关」本身就是开关，点它切换（和网速那行一个交互）
        try { 悬浮.fpV.setOnClickListener(function () { threads.start(function () { 切换防息屏(); }); }); } catch (e) {}
        // 资源监控：「已开/已关」本身就是开关，点它切换（2.27）
        try { 悬浮.resV.setOnClickListener(function () { threads.start(function () { 切换资源监控(); }); }); } catch (e) {}
        // 2.37：彻底退出（dialogs 阻塞，必须放子线程）
        try { 悬浮.btnQuit.setOnClickListener(function () { threads.start(function () { 问彻底退出(); }); }); } catch (e) { 记日志("SYS", ["彻底退出按钮绑不上：" + e]); }
        // 资源行：点 CPU/温度/内存 任意一个 → （没跑就先拉起）监视器并打开它的完整页面
        try { 悬浮.resCpu.setOnClickListener(function () { threads.start(function () { 开监视器页(); }); }); } catch (e) {}
        try { 悬浮.resTmp.setOnClickListener(function () { threads.start(function () { 开监视器页(); }); }); } catch (e) {}
        try { 悬浮.resMem.setOnClickListener(function () { threads.start(function () { 开监视器页(); }); }); } catch (e) {}
        try { 悬浮.resJvm.setOnClickListener(function () { threads.start(function () { 开监视器页(); }); }); } catch (e) {}
        // ★ 按钮 id 不能叫 "x"：窗口自身就有 x 这个属性（窗口横坐标），会把同名的子控件"顶掉"，
        //   于是监听绑到了窗口属性上，看着有按钮其实点不动。改叫 btnGuan 就避开了。
        try {
            悬浮.btnGuan.setOnClickListener(function () {
                记日志("SYS", ["点了关闭按钮，正在退出"]);
                try { threads.start(function () { 结束(); }); } catch (e) { 结束(); }
            });
        } catch (e) { 记日志("SYS", ["关闭按钮绑不上：" + e]); }
        try { 悬浮.setTouchable(true); } catch (e) {}
        // ★ 2.60：整窗倒角——照抄「助」字小球的画法（GradientDrawable 画圆角矩形 + 细描边）
        try {
            var 窗底 = new android.graphics.drawable.GradientDrawable();
            窗底.setShape(android.graphics.drawable.GradientDrawable.RECTANGLE);
            窗底.setCornerRadius(14);
            窗底.setColor(android.graphics.Color.parseColor("#E6101010"));
            窗底.setStroke(2, android.graphics.Color.parseColor("#4DFFFFFF"));
            悬浮.root.setBackground(窗底);
        } catch (e圆) { 记日志("SYS", ["小窗倒角失败：" + e圆]); }
        悬浮.setPosition(窗X, 窗Y);
        绑拖动();
        读设置();
        刷新悬浮();
        应用设置();
    } catch (e) { 悬浮 = null; 悬浮文本 = null; 悬浮日志框 = null; 记日志("SYS", ["悬浮窗不可用：" + e]); }
}

// —— 设置（⚙ 折叠面板里的东西都存这儿）——
// 落在"脚本自己所在目录 / 狐狸助手设置.json"：整个脚本挪到哪，设置就跟到哪，不写死盘符。
var 设置 = { 透明度: 1.0, 字号: 12, 日志条数: 2, 昵称: "", 本机ID: "", 防息屏: false, 资源监控: true, 球直径: 55 };
var 透明度最小 = 0.3, 透明度最大 = 1.0, 透明度步进 = 0.1;
var 字号最小 = 9, 字号最大 = 22, 字号步进 = 2;
var 日志条数最小 = 0, 日志条数最大 = 10;   // 小窗显示几行日志（0＝不显示，最省地方）
        var 球直径最小 = 28, 球直径最大 = 160, 球直径步进 = 8;   // 悬浮球直径（px），老板 12-23 要求可调
var 窗日志缓冲 = 20;                        // 内存里给小窗留多少条日志；显示条数改小后再改大，还能翻回来

function 取自身目录() {
    try {
        var s = String(engines.myEngine().source || "");
        var i = Math.max(s.lastIndexOf("/"), s.lastIndexOf("\\"));
        if (i > 0) return s.substring(0, i);
    } catch (e) {}
    return "/storage/emulated/0/脚本";     // 兜底：AutoX 默认脚本目录
}

// ================================================================
// 单实例看护：同一个角色（main / 急救）同时只准一个实例活着
// 为什么：多实例会各占一个小窗、各回一份结果，用户按多几下就开出一堆，难收拾。
// 做法：每个实例在脚本目录里写自己的一份"心跳锁文件"（文件名带角色+令牌），
//   每秒刷新一次时间戳；判断时扫目录，只要看见同角色的别的锁还新鲜，
//   就比令牌字符串大小 —— 令牌小的那个说了算，令牌大的让位退出。
//   ★ 必须"一人一个文件、扫目录比大小"，不能大家挤同一个文件：
//     挤一个文件时自己刚写完就读，读回来的永远是自己，根本发现不了兄弟（2026-09-27 踩到）。
//   · 过期锁（3 秒没跳）＝上次没善终，扫到时顺手清掉；
//   · 升级/重启自己之前先撤掉自己的锁并停止跳锁，免得新版被自己的旧身挡在门外。
// ================================================================
var 本实例令牌 = 随机八位() + 随机八位();
var 停机中 = false;                       // 正在让位/退出时不再刷锁
function 锁前缀(谁) { return "狐狸助手运行锁_" + 谁 + "_"; }
function 痕迹目录() {
    // ★ 2026-10-15 痕迹落点：设置/锁统一落 脚本/痕迹/软件痕迹/狐狸AUTOX助手/（脚本目录根只留脚本本体）
    var d = 取自身目录() + "/痕迹/软件痕迹/狐狸AUTOX助手";
    try { files.ensureDir(d + "/"); } catch (e) {}
    return d;
}
function 我的锁文件() { return 痕迹目录() + "/" + 锁前缀(角色) + 本实例令牌 + ".json"; }
function 锁新鲜(o) { return !!o && (Date.now() - o.ts) < 3000; }
function 写锁() {
    try { files.write(我的锁文件(), JSON.stringify({ ts: Date.now() })); } catch (e) {}
}
function 释放锁() {
    try { if (files.exists(我的锁文件())) files.remove(我的锁文件()); } catch (e) {}
}
// 扫一遍同角色的锁：返回还活着的令牌（顺手清掉过期的）
function 活锁令牌(谁) {
    var 活 = [];
    try {
        var 目录 = 痕迹目录(), 前缀 = 锁前缀(谁);
        var 列 = files.listDir(目录);
        for (var i = 0; i < 列.length; i++) {
            var 名 = String(列[i]);
            if (名.indexOf(前缀) !== 0) continue;
            var 令牌 = 名.substring(前缀.length).replace(/\.json$/, "");
            var o = null;
            try { o = JSON.parse(files.read(目录 + "/" + 名)); } catch (e) {}
            if (锁新鲜(o)) 活.push(令牌);
            else { try { files.remove(目录 + "/" + 名); } catch (e) {} }
        }
    } catch (e) {}
    return 活;
}
// 有令牌比我小的活锁 → 我让位
function 有人挡路(谁) {
    var 活 = 活锁令牌(谁);
    for (var i = 0; i < 活.length; i++) {
        if (活[i] === 本实例令牌) continue;
        if (活[i] < 本实例令牌) return true;
    }
    return false;
}
function 抢锁() {
    写锁();
    歇(200);                        // 给同瞬间起来的兄弟留点落盘时间，再定谁走谁留
    return !有人挡路(角色);
}
function 复查锁() { return !有人挡路(角色); }
function 急救在跑() {
    var 活 = 活锁令牌("急救");
    for (var i = 0; i < 活.length; i++) if (活[i] !== 本实例令牌) return true;
    return false;
}

function 设置文件() { return 痕迹目录() + "/狐狸助手设置.json"; }

function 读设置() {
    try {
        var p = 设置文件();
        // ★ 2026-10-15 迁移：旧版设置落在脚本目录根，首次读取时搬到痕迹目录（保住本机ID/昵称/防息屏）
        if (!files.exists(p)) {
            var 旧设置 = 取自身目录() + "/狐狸助手设置.json";
            if (files.exists(旧设置)) { try { files.write(p, files.read(旧设置)); files.remove(旧设置); } catch (e) {} }
        }
        if (!files.exists(p)) return;
        var o = JSON.parse(files.read(p));
        if (o && typeof o.透明度 === "number") 设置.透明度 = Math.min(透明度最大, Math.max(透明度最小, o.透明度));
        if (o && typeof o.字号 === "number") 设置.字号 = Math.min(字号最大, Math.max(字号最小, o.字号));
        if (o && typeof o.日志条数 === "number") 设置.日志条数 = Math.min(日志条数最大, Math.max(日志条数最小, o.日志条数));
        if (o && typeof o.球直径 === "number") 设置.球直径 = Math.min(球直径最大, Math.max(球直径最小, o.球直径));
        if (o && typeof o.昵称 === "string") 设置.昵称 = o.昵称;
        if (o && typeof o.本机ID === "string") 设置.本机ID = o.本机ID;
        if (o && typeof o.防息屏 === "boolean") 设置.防息屏 = o.防息屏;
        if (o && typeof o.资源监控 === "boolean") 设置.资源监控 = o.资源监控;
    } catch (e) { 记日志("SYS", ["读设置失败：" + e]); }
}

function 存设置() {
    try { files.write(设置文件(), JSON.stringify(设置)); } catch (e) { 记日志("SYS", ["存设置失败：" + e]); }
}

// ================================================================
// 设备身份：本机ID + 昵称（★ 多台手机各自独立）
// 为什么：两台同型号手机若都用写死的 4000000001，会互相把对方的消息当"自己的回显"丢掉，
//   电脑端也分不清在跟哪台说话。所以——
//   · 本机ID：首次运行随机生成（10 位纯数字、4 开头＝手机端号段），存本机设置，重连/自更新都不变；
//   · 昵称  ：首次运行强制填写，电脑端按它点名；万一两台昵称撞了，还能拿本机ID 兜底点名。
// ================================================================
function 生成随机ID() {
    var s = "4";                                   // 手机端号段，天然不和电脑端 2xxxxxxxxx 相撞
    for (var i = 0; i < 9; i++) s += Math.floor(Math.random() * 10);
    return s;                                      // 10 位纯数字（FOX 头要求 \d{10}）
}

function 初始化身份() {
    // ① 本机ID：没有合法值就随机生成并落盘（之后就一机一号、不再变）
    if (!/^\d{10}$/.test(String(设置.本机ID || ""))) {
        设置.本机ID = 生成随机ID();
        存设置();
    }
    我的ID = 设置.本机ID;

    // ② 昵称：首次运行强制填写；填不了就退一个能区分的默认名，绝不让启动卡死
    if (!设置.昵称) {
        var 填 = "";
        for (var 试 = 0; 试 < 3 && !填; 试++) {
            try {
                填 = String(dialogs.rawInput(
                    "给这台手机起个昵称（电脑端靠它点名，可随便起）",
                    "手机-" + 我的ID.substring(6)) || "").trim();
            } catch (e) { 记日志("SYS", ["昵称输入框打不开：" + e]); break; }
        }
        if (!填) { 填 = "手机-" + 我的ID.substring(6); 记日志("SYS", ["没填昵称，先叫 " + 填]); }
        设置.昵称 = 填;
        存设置();
    }
    昵称 = 设置.昵称;
    记日志("SYS", ["设备身份：昵称=" + 昵称 + "  本机ID=" + 我的ID]);
}

// 把设置真正作用到小窗上（只动小窗本体，不碰通道等功能）
function 应用设置() {
    在UI线程(function () {
        try { if (悬浮宿主) 悬浮宿主.setAlpha(设置.透明度); } catch (e) {}
        try { if (悬浮文本) 悬浮文本.setTextSize(6); } catch (e) {}   // 2.54：标题字钉死最小，不随字号设置变大
        try { if (悬浮日志框) 悬浮日志框.setTextSize(Math.max(8, 设置.字号 - 3)); } catch (e) {}
        try { if (悬浮 && 悬浮.opV) 悬浮.opV.setText(Math.round(设置.透明度 * 100) + "%"); } catch (e) {}
        try { if (悬浮 && 悬浮.fsV) 悬浮.fsV.setText("" + 设置.字号); } catch (e) {}
        try { if (悬浮 && 悬浮.lgV) 悬浮.lgV.setText("" + 设置.日志条数); } catch (e) {}
    });
    刷新悬浮();        // 日志条数一改，小窗日志区立刻按新条数重画
    // ★ 再量一次高：刷新悬浮是"排队"去改文字的，改完窗口不会自己按新行数重算高度，
    //   多出来的日志行就会被窗口裁掉，一直要等拖动/开面板才恢复（2026-09-27 实测踩到）。
    在UI线程(function () {
        try { if (悬浮) 悬浮.setSize(-2, -2); } catch (e) {}
        // 2.29：日志区高度钉死（窗体高度恒定，四按钮不随日志伸缩）；
        // 2.33：预算从「每条两行」改成「每条一行」——老板反馈只显示两行日志、底下却空着两行（白占高度）
        // 2.34：★ 关键是 setHeight 在 floaty 悬浮窗上根本不生效（实测 lp 仍是 XML 的 124px）——
        //       改成直接改 LayoutParams.height 再 setLayoutParams，实测 124→30 立竿见影
        try {
            if (悬浮 && 悬浮.g) {
                var d = 悬浮.g.getResources().getDisplayMetrics().density;
                var lh = Math.ceil(Math.max(8, 设置.字号 - 3) * 1.3 * d) + 2;   // 单行像素高（含行距余量）
                var tiao = (typeof 设置.日志条数 === "number") ? 设置.日志条数 : 2;
                var 定高 = function (h) {
                    var lp = 悬浮.g.getLayoutParams();
                    lp.height = h;
                    悬浮.g.setLayoutParams(lp);
                };
                if (tiao > 0) { 定高(tiao * lh); 悬浮.g.setVisibility(0); }
                else { 定高(lh); 悬浮.g.setVisibility(8); }
                try { 悬浮.setSize(-2, -2); } catch (eSz) {}
            }
        } catch (e) {}
    });
    更新网速UI();         // 网速窗开关状态显示与设置一起刷新
    更新防屏UI();         // 防息屏那行同理（开面板/改设置时立刻显示真实状态）
    更新资源监控UI();     // 2.27：资源监控行 + 资源行本体按开关显隐
}

function 改透明度(方向) {
    设置.透明度 = Math.round((设置.透明度 + 方向 * 透明度步进) * 10) / 10;
    设置.透明度 = Math.min(透明度最大, Math.max(透明度最小, 设置.透明度));
    存设置(); 应用设置();
}

function 改字号(方向) {
    设置.字号 = Math.min(字号最大, Math.max(字号最小, 设置.字号 + 方向 * 字号步进));
    存设置(); 应用设置();
}

function 改球直径(方向) {
    设置.球直径 = Math.min(球直径最大, Math.max(球直径最小, (设置.球直径 || 55) + 方向 * 球直径步进));
    存设置();
    if (迷你窗) {
        try { 迷你窗.close(); } catch (e) {}
        迷你窗 = null;
        try { 缩成小球(); } catch (e) {}
    }
    记日志("SYS", ["悬浮球直径 → " + 设置.球直径 + "px"]);
}

function 改日志条数(方向) {
    设置.日志条数 = Math.min(日志条数最大, Math.max(日志条数最小, 设置.日志条数 + 方向));
    存设置(); 应用设置();
}

// ================================================================
// 防息屏（2.17 新增）：一个小悬浮窗，给用户手动关的
// 为什么：脚本要常驻，但屏幕一熄，系统会把无障碍/悬浮窗一起挂起，远程就指挥不动了。
//   开＝三道一起上：①悬浮窗挂 FLAG_KEEP_SCREEN_ON（窗口级常亮，最可靠）＋②device.keepScreenOn(常亮时长) 唤醒锁，
//        ③每分钟检查一次，真被熄了就 device.wakeUp() 唤醒（不按超时熄，也不怕被省电策略掐）；
//   关＝device.cancelKeepingAwake() 交还给系统。小窗上的 ✕ 就是"关"（用户手动用）。
//   状态存设置（防息屏），重启自动恢复；电脑端可远程下发 设防息屏(true) / 设防息屏(false)。
// ================================================================
var 防屏窗 = null;
var 防屏位置 = null;                       // {x,y}：记住拖到哪，重开还原
var 上次常亮 = 0;
// ★ 常亮时长：必须带时长！不带参数的 device.keepScreenOn() 只能在 AutoX 自己的界面保持常亮，
//   一切到别的界面（本助手永远在后台）就被系统省电策略掐掉 → 屏幕照常熄灭。
//   带一个长时长（1 小时）才真的全系统生效；主循环每分钟重拉一次＝续期，实际永不失效。
var 常亮时长 = 3600 * 1000;
function 更新防屏UI() {
    在UI线程(function () {
        try {
            if (防屏窗 && 防屏窗.fst) {
                防屏窗.fst.setText(设置.防息屏 ? "● 防息屏中" : "○ 防息屏已关");
                防屏窗.fst.setTextColor(设置.防息屏 ? 0xFF7ED957 : 0xFF888888);
            }
        } catch (e) {}
        try {   // ⚙ 设置面板里那行也要跟着亮/灭（用户和电脑都能从这里开）
            if (悬浮 && 悬浮.fpV) {
                悬浮.fpV.setText(设置.防息屏 ? "已开" : "已关");
                悬浮.fpV.setTextColor(设置.防息屏 ? 0xFF7ED957 : 0xFF888888);
            }
        } catch (e) {}
    });
}
function 关防屏窗() {
    在UI线程(function () { try { if (防屏窗) 防屏窗.close(); } catch (e) {} 防屏窗 = null; });
}
// ★ 窗口级常亮：给悬浮窗挂 FLAG_KEEP_SCREEN_ON —— 安卓官方推荐的"屏幕常亮"正道。
//   为什么不用 device.keepScreenOn() 就够了：那是个唤醒锁，在小米/安卓14 上常被省电策略掐掉；
//   而"窗口常亮"是挂在一个真实可见的窗口上，只要小窗在，系统就不让这块屏按超时熄灭。
//   拿不到底层窗口（机型差异）就静默跳过——还有唤醒锁 + 熄屏唤醒两道兜底，不会因此崩。
function 给窗常亮(win) {
    try {
        if (!win) return;
        var LP = android.view.WindowManager.LayoutParams;
        var c = win.getClass(), f = null;
        while (c && !f) { try { f = c.getDeclaredField("mWindow"); } catch (e) { c = c.getSuperclass(); } }
        if (!f) return;
        f.setAccessible(true);
        var mw = f.get(win);
        if (!mw || typeof mw.getWindowLayoutParams !== "function" || typeof mw.updateWindowLayoutParams !== "function") return;
        var p = mw.getWindowLayoutParams();
        p.flags |= LP.FLAG_KEEP_SCREEN_ON;
        mw.updateWindowLayoutParams(p);
    } catch (e) { 记日志("SYS", ["窗口常亮没挂上（继续用唤醒锁兜底）：" + e]); }
}
function 开防屏窗() {
    在UI线程(function () {
        if (!悬浮窗开关) return;
        if (防屏窗) { 更新防屏UI(); 给窗常亮(防屏窗); return; }
        try {
            if (!floaty.checkPermission()) { 记日志("SYS", ["无悬浮窗权限，防息屏小窗跳过"]); return; }
            防屏窗 = floaty.rawWindow(
                '<frame id="froot" w="auto" bg="#E6101010">' +
                '<horizontal padding="4px" gravity="center_vertical">' +
                '<text id="fst" text="● 防息屏中" textSize="11" textColor="#7ED957" padding="4px"/>' +
                '<text id="fx" text="✕" h="26px" w="34px" bg="#33FFFFFF" textColor="#FFFFFF" textSize="12" gravity="center"/>' +
                '</horizontal>' +
                '</frame>');
            if (!防屏窗) return;
            防屏窗.setTouchable(true);
            防屏窗.setPosition(防屏位置 ? 防屏位置.x : (device.width - 230), 防屏位置 ? 防屏位置.y : 170);
            try {
                防屏窗.fx.setOnClickListener(function () {
                    threads.start(function () { 设防息屏(false, "点了小窗的 ✕"); });
                });
            } catch (e) {}
            // 可拖动（用户偏好：小窗能自由拖走；这里用增量记账，不依赖窗口 getX/getY）
            try {
                var 上X = 0, 上Y = 0;
                防屏窗.froot.setOnTouchListener(function (v, event) {
                    switch (event.getAction()) {
                        case event.ACTION_DOWN:
                            上X = event.getRawX(); 上Y = event.getRawY();
                            if (!防屏位置) 防屏位置 = { x: 防屏窗.getX(), y: 防屏窗.getY() };
                            return true;
                        case event.ACTION_MOVE:
                            防屏位置.x += (event.getRawX() - 上X); 防屏位置.y += (event.getRawY() - 上Y);
                            上X = event.getRawX(); 上Y = event.getRawY();
                            防屏窗.setPosition(Math.round(防屏位置.x), Math.round(防屏位置.y));
                            return true;
                    }
                    return true;
                });
            } catch (e) {}
            更新防屏UI();
            给窗常亮(防屏窗);          // ★ 给悬浮窗挂 FLAG_KEEP_SCREEN_ON（安卓官方正道，最可靠的一道）
        } catch (e) { 防屏窗 = null; 记日志("SYS", ["防息屏小窗开不了：" + e]); }
    });
}
// 真正的开关：开/关常亮锁 + 小窗，并落盘
function 设防息屏(开, 缘由) {
    设置.防息屏 = !!开;
    存设置();
    try {
        if (设置.防息屏) { device.keepScreenOn(常亮时长); 上次常亮 = 毫秒戳(); 开防屏窗(); }
        else { try { device.cancelKeepingAwake(); } catch (e) {} 关防屏窗(); }
    } catch (e) { 记日志("SYS", ["防息屏切换失败：" + e]); }
    更新防屏UI();
    记日志("SYS", ["防息屏＝" + (设置.防息屏 ? "开" : "关") + (缘由 ? "（" + 缘由 + "）" : "")]);
}
function 切换防息屏() { 设防息屏(!设置.防息屏, "手动切换"); }
function 按设置启防息屏() { if (设置.防息屏) 设防息屏(true, "启动恢复"); }
function 重拉常亮() {          // 主循环里每分钟敲一次：防常亮锁被系统收走、小窗被清掉
    if (!设置.防息屏) return;
    if (毫秒戳() - 上次常亮 < 60000) return;
    上次常亮 = 毫秒戳();
    try { device.keepScreenOn(常亮时长); } catch (e) {}
    // 兜底：万一屏幕还是被系统熄了，立刻唤醒回来（只在本功能开着时才做；要停就点小窗的 ✕）
    try { if (typeof device.isScreenOn === "function" && !device.isScreenOn()) device.wakeUp(); } catch (e) {}
    if (!防屏窗) 开防屏窗();
    else 在UI线程(function () { 给窗常亮(防屏窗); });   // 小窗还在就顺手把"窗口常亮"再挂一次（防被系统清掉）
}

function 切换设置() {
    面板开 = !面板开;
    在UI线程(function () {
        try { 悬浮.pan.setVisibility(面板开 ? 0 : 8); } catch (e) {}   // 0=显示 8=隐藏
        try { 悬浮.setSize(-2, -2); } catch (e) {}                     // -2=WRAP_CONTENT，让它按新内容重新量高
    });
    if (面板开) 应用设置();
}

// —— 网速悬浮窗插件：开关 / 重置 / 同步面板显示（开关状态以插件共享状态为准）——
function 更新网速UI() {
    在UI线程(function () {
        if (!悬浮) return;
        var 开 = 网速插件 ? (typeof 网速插件.期望开 === "function" && 网速插件.期望开()) : false;
        try { 悬浮.netV.setText(开 ? "已开" : "已关"); } catch (e) {}
        try { 悬浮.netV.setTextColor(开 ? 0xFF7ED957 : 0xFF888888); } catch (e) {}
    });
}
function 切换网速窗() {
    if (网速插件) {
        if (网速插件.在跑()) { try { 网速插件.关(); } catch (e) {} }
        else                 { try { 网速插件.开(); } catch (e) { 记日志("SYS", ["网速窗开启失败：" + e]); } }
    }
    更新网速UI();
}
function 重置网速窗() {
    if (网速插件) { try { 网速插件.重置位置(); } catch (e) { 记日志("SYS", ["网速窗重置失败：" + e]); } }
    try { toast("网速窗已复位"); } catch (e) {}
}
function 按设置启网速() {
    // v2.36 网速窗懒加载（老板 12-17 令：不常用的功能看的时候才工作）：启动一律不再自动补开，
    //   就算上次是"开"的；要用时在设置面板点「网速悬浮窗」开关那一刻才真正建窗起采样。
    // 插件无法 require 时静默跳过，界面显示"已关"
    if (!网速插件) return;
}

// 拖动：按住悬浮窗任意处拖走（增量式记账，不依赖窗口 getX/getY）
// 注意：大窗【故意不做】任何夹取（用户明确要求"大窗不要限制活动范围"），只有缩字小球才限 12px。
// ★ 2.57：修「整窗拖不动」——上一版 2.55 一律在 DOWN 返回 false，
//   不占触摸的控件（底板/标题/日志）根本收不到 MOVE，长按永远等不到拖动，整窗就废了。
//   现在分两种：空白类控件（底板/标题/圆点/日志）按下即拖；可点控件（按钮/开关/加减）
//   仍走长按 400ms 再拖，短按照旧是点击。
function 装拖动(视图, 立拖) {
    if (!视图) return;
    var 起X = 0, 起Y = 0, 上X = 0, 上Y = 0, 可拖 = !!立拖, 定时 = null;
    function 停表() { try { if (定时) clearTimeout(定时); } catch (e) {} 定时 = null; }
    try {
        视图.setOnTouchListener(function (v, event) {
            switch (event.getAction()) {
                case event.ACTION_DOWN:
                    起X = event.getRawX(); 起Y = event.getRawY();
                    上X = 起X; 上Y = 起Y;
                    可拖 = !!立拖;
                    if (!可拖) {
                        停表();
                        定时 = setTimeout(function () { 可拖 = true; }, 400);
                    }
                    return !!立拖;              // 空白类必须吃掉 DOWN，否则收不到 MOVE
                case event.ACTION_MOVE:
                    if (可拖) {
                        窗X = 窗X + (event.getRawX() - 上X);
                        窗Y = 窗Y + (event.getRawY() - 上Y);
                        上X = event.getRawX(); 上Y = event.getRawY();
                        try { 悬浮.setPosition(Math.round(窗X), Math.round(窗Y)); } catch (e2) {}
                        return true;
                    }
                    if (Math.abs(event.getRawX() - 起X) > 12 || Math.abs(event.getRawY() - 起Y) > 12) 停表();
                    return false;
                case event.ACTION_UP:
                case event.ACTION_CANCEL:
                    停表();
                    if (!立拖 && 可拖) { 可拖 = false; return true; }   // 长按拖过就不当点击
                    可拖 = !!立拖;
                    return !!立拖;
            }
            return !!立拖;
        });
    } catch (e) { 记日志("SYS", ["拖动绑定失败：" + e]); }
}

function 绑拖动() {
    try {
        装拖动(悬浮.root, true);
        var 空白们 = ["t", "dot", "g"];
        for (var i = 0; i < 空白们.length; i++) {
            try { 装拖动(悬浮[空白们[i]], true); } catch (e0) {}
        }
        var 可点们 = ["resCpu", "resTmp", "resMem", "resJvm",
                      "btnSet", "btnZhu", "btnJi", "btnGuan",
                      "opM", "opP", "fsM", "fsP", "lgM", "lgP",
                      "netV", "netRst", "fpV", "resV", "btnQuit"];
        for (var k = 0; k < 可点们.length; k++) {
            try { 装拖动(悬浮[可点们[k]], false); } catch (e1) {}
        }
    } catch (e) { 记日志("SYS", ["悬浮窗拖动不可用：" + e]); }
}

// —— 资源行（2.23 新增）——
// 数据源：监视器的 状态.txt（每 5 秒落一份，读它比自己采样省得多）；文件不新鲜就显示 --，不瞎猜。
// 内存口径：安卓不让读别的进程的 /proc，只能看到 AutoX 自己的内存（RSS/堆），所以这一行就是"本软件"的内存。
var 资源缓存 = { 读时: 0, cpu: "--", tmp: "--", mem: "--", dl: "--" };
var 监视器脚本路径 = "/sdcard/脚本/资源监视器/手机资源监视器.js";
var 监视器状态路径 = "/storage/emulated/0/脚本/资源监视器/状态.txt";
var 监视器指令路径 = "/storage/emulated/0/脚本/资源监视器/指令.txt";

function 更新资源行() {
    if (!设置.资源监控) return;               // 2.27：开关关着就不刷（省 IO，行本体也藏着）
    var t = 毫秒戳();
    if (t - 资源缓存.读时 >= 3000) {          // 3 秒读一次文件，别每秒都跑 IO
        资源缓存.读时 = t;
        var 新鲜 = true;
        try {                                   // 2.28：状态文件 15 秒没更新＝监视器死了，显示 --，不再端着最后一口数据
            var f = new java.io.File(监视器状态路径);
            新鲜 = f.exists() && (毫秒戳() - f.lastModified() < 15000);
        } catch (e0) {}
        try {
            var s = 新鲜 ? (files.exists(监视器状态路径) ? String(files.read(监视器状态路径)) : "") : "";
            var m1 = s.match(/整机=([\d.]+)%/), m2 = s.match(/热点=([\d.]+)℃/), m3 = s.match(/内存=([\d]+)M/);
            资源缓存.cpu = m1 ? m1[1] + "%" : "--";
            资源缓存.tmp = m2 ? m2[1] + "℃" : "--";
            资源缓存.mem = m3 ? m3[1] + "M" : "--";
        } catch (e) { 资源缓存.cpu = "--"; 资源缓存.tmp = "--"; 资源缓存.mem = "--"; }
        // 2.32：下载器堆心跳（30秒一跳，65秒没跳＝没在跑，显示 --）
        try {
            var 心跳路径 = "/storage/emulated/0/脚本/痕迹/软件痕迹/网页图片批量下载器/堆内存心跳.txt";
            var df = new java.io.File(心跳路径);
            if (df.exists() && (毫秒戳() - df.lastModified() < 65000)) {
                var ds = String(files.read(心跳路径));
                var d1 = ds.match(/上限=(\d+)M/), d2 = ds.match(/已分=(\d+)M/), d3 = ds.match(/已用=(\d+)M/), d4 = ds.match(/空闲=(\d+)M/), d5 = ds.match(/运行=(\S+)/);
                资源缓存.dl = (d1 && d2 && d3 && d4) ? ("限" + d1[1] + "M 分" + d2[1] + "M 用" + d3[1] + "M 空" + d4[1] + "M" + (d5 ? "·" + d5[1] : "")) : "--";
            } else 资源缓存.dl = "--";
        } catch (eD) { 资源缓存.dl = "--"; }
    }
    在UI线程(function () {
        try { 悬浮.resCpu.setText(资源缓存.cpu); } catch (e) {}
        try { 悬浮.resTmp.setText(资源缓存.tmp); } catch (e) {}
        try { 悬浮.resMem.setText(资源缓存.mem); } catch (e) {}
        // 2.31：Java 堆已用（本进程＝整个 AutoX，所有引擎共用这一个 512M 堆），单位 M
        try {
            var rtJ = java.lang.Runtime.getRuntime();
            悬浮.resJvm.setText(Math.round((rtJ.totalMemory() - rtJ.freeMemory()) / 1048576) + "M");
        } catch (eJ) {}
        // 2.32：下载器堆四项（数据来自下载器 30 秒心跳文件）
        try { 悬浮.dlV.setText(资源缓存.dl); } catch (eDl) {}
    });
}

// —— 资源监控开关（2.27）：关＝藏资源行＋停掉监视器；开＝显资源行，监视器等点资源行时再懒加载 ——
function 停监视器() {
    try {
        engines.all().forEach(function (e) {
            if (String(e.getSource()).indexOf("/资源监视器/手机资源监视器.js") >= 0) {
                try { files.write(监视器指令路径, "退出"); } catch (e2) {}   // 先给个体面退出的机会
                try { sleep(1200); } catch (e3) {}
                try { e.forceStop(); } catch (e2) {}                        // 再兜底强停
                记日志("SYS", ["已停掉资源监视器"]);
            }
        });
    } catch (e) { 记日志("SYS", ["停监视器失败：" + e]); }
}

function 切换资源监控() {
    设置.资源监控 = !设置.资源监控;
    存设置();
    更新资源监控UI();
    记日志("SYS", ["资源监控已" + (设置.资源监控 ? "开启" : "关闭")]);
    if (!设置.资源监控) {
        try { files.remove("/sdcard/脚本/资源监视器/免卡标志.txt"); } catch (e) {}
        停监视器();                            // 关＝监视器一起停，别留它在后台白烧电
        资源缓存.cpu = "--"; 资源缓存.tmp = "--"; 资源缓存.mem = "--";
    }
}

function 更新资源监控UI() {
    在UI线程(function () {
        try {
            if (悬浮 && 悬浮.resV) {
                悬浮.resV.setText(设置.资源监控 ? "已开" : "已关");
                悬浮.resV.setTextColor(设置.资源监控 ? 0xFF7ED957 : 0xFF888888);
            }
            if (悬浮 && 悬浮.resRow) 悬浮.resRow.setVisibility(设置.资源监控 ? 0 : 8);  // 0=VISIBLE 8=GONE
        } catch (e) {}
    });
}

function 开监视器页() {
    if (!设置.资源监控) { 记日志("SYS", ["资源监控已关，不拉起监视器"]); return; }   // 2.27
    var 在跑 = false;
    try { engines.all().forEach(function (e) { if (String(e.getSource()).indexOf("/资源监视器/手机资源监视器.js") >= 0) 在跑 = true; }); } catch (e) {}
    if (!在跑) {
        记日志("SYS", ["监视器没在跑，先拉起再开页"]);
        // 2.26：拉起前写「免卡标志」——助手自己就是悬浮窗了，监视器这次启动别再弹自己的小卡（监视器读完会自删）
        try { files.write("/sdcard/脚本/资源监视器/免卡标志.txt", "助手代拉 " + 现在()); } catch (e9) {}
        try { files.remove(监视器指令路径); } catch (e6) {}      // 2.28：清残留指令，别让新实例一出生就吃到旧「退出」
        try { engines.execScriptFile(监视器脚本路径); } catch (e) { 记日志("SYS", ["拉起监视器失败：" + e]); return; }
        try { sleep(2500); } catch (e0) {}      // 等它把指令读取线程转起来，别把「开」写早了白写
    }
    try { files.write(监视器指令路径, "开"); } catch (e) { 记日志("SYS", ["写监视器指令失败：" + e]); }
}

// 2.28：助手启动时按「资源监控」开关自动恢复监视器——关过助手再打开，监视器跟着回来（和「助手走它也走」对称）
function 按设置启监视器() {
    if (!设置.资源监控) return;
    var 在跑 = false;
    try { engines.all().forEach(function (e) { if (String(e.getSource()).indexOf("/资源监视器/手机资源监视器.js") >= 0) 在跑 = true; }); } catch (e) {}
    if (在跑) return;
    记日志("SYS", ["按设置自动恢复资源监视器"]);
    try { files.write("/sdcard/脚本/资源监视器/免卡标志.txt", "助手代拉 " + 现在()); } catch (e9) {}
    try { files.remove(监视器指令路径); } catch (e6) {}
    try { engines.execScriptFile(监视器脚本路径); } catch (e) { 记日志("SYS", ["自动恢复监视器失败：" + e]); }
}

// 2.35：日志区高度「按实际行数收」——有几行文字就留几行高（长日志最多按 条数×2 行封顶），
//   既不空着两行，也不把第二行切掉。floaty 上 setHeight 无效，统一改 LayoutParams.height。
function 自适应日志高() {
    try {
        if (!悬浮 || !悬浮.g) return;
        var g = 悬浮.g;
        var d = g.getResources().getDisplayMetrics().density;
        var lh = Math.ceil(Math.max(8, 设置.字号 - 3) * 1.3 * d) + 2;
        var 条 = (typeof 设置.日志条数 === "number") ? 设置.日志条数 : 2;
        if (条 <= 0) return;
        var 行 = g.getLineCount();
        if (!(行 > 0)) 行 = 1;
        var h = Math.min(条 * 2, 行) * lh;
        var lp = g.getLayoutParams();
        if (lp.height !== h) { lp.height = h; g.setLayoutParams(lp); 悬浮.setSize(-2, -2); }
    } catch (e) {}
}

function 刷新悬浮() {
    if (!悬浮文本) return;        // 注意：这里绝不把句柄置空——一次写失败不该让整个小窗永久哑掉
    try { 更新资源行(); } catch (e) {}
    var 标题 = 图标 + " " + (昵称 || 名号) + " v" + VERSION;   // 有昵称就显示昵称，一眼分清是哪台
    var 条 = 2;
    try { if (typeof 设置 !== "undefined" && 设置 && typeof 设置.日志条数 === "number") 条 = 设置.日志条数; } catch (e) {}
    var 尾 = [];
    // slice(-0) 会返回整个数组，所以条数为 0 时必须走"不显示"分支，不能拿 -0 去切
    try { if (条 > 0 && typeof 窗日志 !== "undefined" && 窗日志 && 窗日志.length) 尾 = 窗日志.slice(窗日志.length - 条); } catch (e) {}
    var 内容 = (条 > 0) ? (尾.length ? 尾.join("\n") : "（暂无日志）") : "";
    在UI线程(function () {          // 控件归 UI 线程管，必须回主线程写
        try {
            悬浮文本.setText(标题);
        } catch (e) {
            if (!悬浮报错过) { 悬浮报错过 = true; 记日志("SYS", ["悬浮窗标题写不进去：" + e]); }
        }
        try {                        // 连接标志：●实心=已连，○空心=未连（只靠形状分辨，不吃颜色）
            if (悬浮 && 悬浮.dot) {
                悬浮.dot.setText(通道就绪 ? "●" : "○");
                悬浮.dot.setTextColor(通道就绪 ? 0xFF7ED957 : 0xFF888888);
            }
        } catch (e) {}
        try {
            if (悬浮日志框) 悬浮日志框.setText(内容);
        } catch (e) {
            if (!悬浮报错过) { 悬浮报错过 = true; 记日志("SYS", ["悬浮窗日志写不进去：" + e]); }
        }
        try { 悬浮日志框.post(new java.lang.Runnable({ run: function () { 自适应日志高(); } })); } catch (eH1) {}
    });
}

// —— 缩字：把大窗收成一个只写着「助」的小球，点一下小球还原 ——
// 做法照搬《常用语快贴》项目（那个能缩成一个「贴」字）：另开一个小窗放着，点它再把大窗开回来。
var 迷你窗 = null;

function 缩成小球() {
    在UI线程(function () {
        try {
            if (迷你窗) return;
            if (悬浮) { try { 悬浮.close(); } catch (e) {} }
            // ★ 2.52：主界面也一起关——球是唯一优先形态，不留后台大窗
            if (主窗) { try { 主窗.close(); } catch (e主) {} }
            主窗 = null; 主宿主 = null;
            悬浮 = null; 悬浮文本 = null; 悬浮日志框 = null; 悬浮宿主 = null; 面板开 = false;
            // 尺寸/倒角照《常用语快贴》那个「贴」球：55px 圆角方块（半径＝直径×0.25）
var 球径 = (typeof 设置.球直径 === "number" && 设置.球直径 > 0) ? 设置.球直径 : 55;
            迷你窗 = floaty.rawWindow(
                '<frame w="auto">' +
                '<text id="m" text="' + 缩字 + '" w="' + 球径 + 'px" h="' + 球径 + 'px" ' +
                'textSize="' + Math.max(10, Math.floor(球径 * 0.3)) + '" textColor="#FFFFFF" gravity="center"/>' +
                '</frame>');
            if (!迷你窗) return;
            try { 迷你窗.setTouchable(true); } catch (e) {}
            // 倒角：XML 里没这属性，只能代码画圆角矩形再 setBackground（照抄《常用语快贴》的做法）
            try {
                var 球底 = new android.graphics.drawable.GradientDrawable();
                球底.setShape(android.graphics.drawable.GradientDrawable.RECTANGLE);
                球底.setCornerRadius(Math.floor(球径 * 0.25));
                球底.setColor(android.graphics.Color.parseColor("#FF1A1A1A"));
                球底.setStroke(2, android.graphics.Color.parseColor("#4DFFFFFF"));
                迷你窗.m.setBackground(球底);
            } catch (e) { 记日志("SYS", ["小球倒角失败：" + e]); }
            // 把球夹回可用区：顶边下限 0（用户要求全屏自由，可拖到最顶）
            function 球夹回() {
                try {
                    窗X = Math.max(0, Math.min(Math.round(device.width) - 球径, 窗X));
                    窗Y = Math.max(0, Math.min(Math.round(device.height) - 球径, 窗Y));
                } catch (e) {}
            }
            球夹回();
            迷你窗.setPosition(Math.round(窗X), Math.round(窗Y));
            var 起X = 0, 起Y = 0, 上X = 0, 上Y = 0, 移动过 = false;
            迷你窗.m.setOnTouchListener(function (v, event) {
                switch (event.getAction()) {
                    case event.ACTION_DOWN:
                        起X = event.getRawX(); 起Y = event.getRawY();
                        上X = 起X; 上Y = 起Y; 移动过 = false;
                        return true;
                    case event.ACTION_MOVE:
                        窗X = 窗X + (event.getRawX() - 上X);
                        窗Y = 窗Y + (event.getRawY() - 上Y);
                        上X = event.getRawX(); 上Y = event.getRawY();
                        if (Math.abs(event.getRawX() - 起X) > 6 || Math.abs(event.getRawY() - 起Y) > 6) 移动过 = true;
                        球夹回();
                        迷你窗.setPosition(Math.round(窗X), Math.round(窗Y));
                        return true;
                    case event.ACTION_UP:
                        if (!移动过) 还原大窗();       // 短按（没拖）＝还原
                        return true;
                }
                return true;
            });
        } catch (e) { 迷你窗 = null; 记日志("SYS", ["缩字失败：" + e]); }
    });
}

function 还原大窗() {
    在UI线程(function () {
        try { if (迷你窗) 迷你窗.close(); } catch (e) {}
        迷你窗 = null;
        开悬浮();
    });
}

// —— 急：就地拉起同目录的急救版脚本（主版自己也能按需唤醒，不依赖电脑端）——
function 唤醒急救版() {
    var 路径 = 取自身目录() + "/" + 急救脚本文件名;
    try {
        if (!files.exists(路径)) {
            记日志("SYS", ["急救版不在本机：" + 路径 + "（需先用电脑端 install 装上）"]);
            try { toast("本机没有急救版脚本"); } catch (e) {}
            return;
        }
        if (急救在跑()) {          // 单实例：已经在跑就不再开一个（连按多下也就一个）
            记日志("SYS", ["急救版已在运行，这次不重复拉起"]);
            try { toast("急救版已经在跑了"); } catch (e) {}
            return;
        }
        engines.execScriptFile(路径);
        记日志("SYS", ["已唤醒急救版 " + 路径]);
        try { toast("已唤醒急救版"); } catch (e) {}
    } catch (e) { 记日志("SYS", ["唤醒急救版失败：" + e]); }
}

// ================================================================
// 2.37 彻底退出（仿下载器同款，唯一能退干净的出口）
//   顺序：还运行锁 → 断 WS → 关所有悬浮窗 → 停监视器 → 写日志 → 结束整个 AutoX 进程
//   ★ 会连带结束同一进程里的其它脚本（资源监视器等），下次需重新打开；确认框里已写明
// ================================================================
function 问彻底退出() {
    try {
        dialogs.confirm("彻底退出",
            "会关闭悬浮窗、断开连接，并结束整个 AutoX 进程（资源监视器等同一进程的脚本也会一起退出，下次需重新打开）。确定要彻底退出吗？",
            function (ok) { if (ok) { try { 真退出(); } catch (e0) {} } });
    } catch (e1) { try { 真退出(); } catch (e2) {} }
}
function 真退出() {
    停机中 = true;
    try { 释放锁(); } catch (e0) {}
    try { if (连接) 连接.close(1000, "bye"); } catch (e1) {}
    try { if (悬浮) 悬浮.close(); } catch (e2) {}
    try { if (主窗) 主窗.close(); } catch (eK) {}
    try { if (迷你窗) 迷你窗.close(); } catch (e3) {}
    try { if (防屏窗) 防屏窗.close(); } catch (e4) {}
    try { 停监视器(); } catch (e5) {}
    try { 记日志("SYS", ["彻底退出：结束整个 AutoX 进程"]); } catch (e6) {}
    try { sleep(300); } catch (e7) {}
    try { android.os.Process.killProcess(android.os.Process.myPid()); } catch (e8) {}
}

// ================================================================
// 主界面（v2.52 · 2026-12-23 老板令）——全屏悬浮窗（floaty.rawWindow）
//   ★ 不再用 "ui"; Activity：脚本回归纯后台——清最近任务不死，
//     也不跟常用语等 "ui"; 脚本抢 AutoX 的 UI 模式（两个 "ui"; 脚本会互相踢）。
//   ★ 懒加载：点悬浮窗「主」才建，收起/缩球即关；控件与功能照 v2.43 一个不少。
//   ★ 控件一律用 text 画按钮（floaty 上按钮/输入框兼容性差）；改昵称走对话框。
// ================================================================
function 建设主界面() {
    if (主窗) return;
    在UI线程(function () {
        try {
            if (主窗) return;
            if (!floaty.checkPermission()) { 记日志("SYS", ["无悬浮窗权限，主界面打不开"]); return; }
            主窗 = floaty.rawWindow(
                '<frame w="auto" bg="#FF1B1B1B">' +
                '<scroll w="auto" h="auto" bg="#FF1B1B1B">' +
                '<vertical padding="14px" paddingTop="1px">' +

                '<horizontal gravity="center_vertical">' +
                '<text text="🦊 狐狸助手" textSize="19" textColor="#FFFFFF" layout_weight="1"/>' +
                '<text id="hpDot" text="●" textSize="15" textColor="#7ED957"/>' +
                '</horizontal>' +
                '<text id="hpStat" text="…" textSize="12" textColor="#BBBBBB" marginTop="2px"/>' +

                '<text text="━━━ 网络（四线） ━━━" textSize="12" textColor="#7A7A7A" marginTop="12px"/>' +
                '<text id="hpLine" text="…" textSize="13" textColor="#DDDDDD" marginTop="4px"/>' +
                '<text id="hpRoom" text="房间：--" textSize="12" textColor="#9E9E9E" marginTop="6px"/>' +
                '<text id="hpCtl" text="最近指令来自：--" textSize="12" textColor="#9E9E9E" marginTop="2px"/>' +
                '<text id="hpRe" text="🔄 重连全部线路" textSize="13" textColor="#F0F0F0" bg="#2E2E2E" gravity="center" h="46px" marginTop="6px"/>' +
                '<text id="hpPool" text="⬇ 拉取线路池（云端）" textSize="13" textColor="#F0F0F0" bg="#2E2E2E" gravity="center" h="46px" marginTop="6px"/>' +

                '<text text="━━━ 身份 ━━━" textSize="12" textColor="#7A7A7A" marginTop="12px"/>' +
                '<horizontal gravity="center_vertical" marginTop="4px">' +
                '<text text="昵称" textSize="13" textColor="#DDDDDD" marginRight="8px"/>' +
                '<text id="nkVal" text="--" textSize="13" textColor="#7ED957" layout_weight="1"/>' +
                '<text id="nkSave" text="改昵称" textSize="12" textColor="#F0F0F0" bg="#2E2E2E" gravity="center" w="96px" h="44px"/>' +
                '</horizontal>' +
                '<text id="idV" text="实例号：--" textSize="12" textColor="#8A8A8A" marginTop="4px"/>' +
                '<text text="（电脑端点名：填昵称＝粗定位；填实例号＝精确到这一台，昵称撞了也不串）" textSize="10" textColor="#6E6E6E" marginTop="2px"/>' +

                '<text text="━━━ 显示 ━━━" textSize="12" textColor="#7A7A7A" marginTop="12px"/>' +
                '<horizontal gravity="center_vertical">' +
                '<text text="透明度" textSize="13" textColor="#DDDDDD" layout_weight="1"/>' +
                '<text id="opM" text="－" textSize="15" textColor="#F0F0F0" bg="#2E2E2E" gravity="center" w="60px" h="44px"/>' +
                '<text id="opV" text="100%" textSize="13" textColor="#7ED957" w="80px" gravity="center"/>' +
                '<text id="opP" text="＋" textSize="15" textColor="#F0F0F0" bg="#2E2E2E" gravity="center" w="60px" h="44px"/>' +
                '</horizontal>' +
                '<horizontal gravity="center_vertical">' +
                '<text text="字号" textSize="13" textColor="#DDDDDD" layout_weight="1"/>' +
                '<text id="fsM" text="－" textSize="15" textColor="#F0F0F0" bg="#2E2E2E" gravity="center" w="60px" h="44px"/>' +
                '<text id="fsV" text="12" textSize="13" textColor="#7ED957" w="80px" gravity="center"/>' +
                '<text id="fsP" text="＋" textSize="15" textColor="#F0F0F0" bg="#2E2E2E" gravity="center" w="60px" h="44px"/>' +
                '</horizontal>' +
                '<horizontal gravity="center_vertical">' +
                '<text text="日志条数" textSize="13" textColor="#DDDDDD" layout_weight="1"/>' +
                '<text id="lgM" text="－" textSize="15" textColor="#F0F0F0" bg="#2E2E2E" gravity="center" w="60px" h="44px"/>' +
                '<text id="lgV" text="2" textSize="13" textColor="#7ED957" w="80px" gravity="center"/>' +
                '<text id="lgP" text="＋" textSize="15" textColor="#F0F0F0" bg="#2E2E2E" gravity="center" w="60px" h="44px"/>' +
                '</horizontal>' +
                '<horizontal gravity="center_vertical">' +
                '<text text="悬浮球直径" textSize="13" textColor="#DDDDDD" layout_weight="1"/>' +
                '<text id="bdM" text="－" textSize="15" textColor="#F0F0F0" bg="#2E2E2E" gravity="center" w="60px" h="44px"/>' +
                '<text id="bdV" text="55px" textSize="13" textColor="#7ED957" w="80px" gravity="center"/>' +
                '<text id="bdP" text="＋" textSize="15" textColor="#F0F0F0" bg="#2E2E2E" gravity="center" w="60px" h="44px"/>' +
                '</horizontal>' +

                '<text text="━━━ 开关 ━━━" textSize="12" textColor="#7A7A7A" marginTop="12px"/>' +
                '<horizontal gravity="center_vertical">' +
                '<text text="网速悬浮窗" textSize="13" textColor="#DDDDDD" layout_weight="1"/>' +
                '<text id="netV" text="已开" textSize="13" textColor="#7ED957" marginRight="8px"/>' +
                '<text id="netRst" text="重置" textSize="12" textColor="#F0F0F0" bg="#2E2E2E" gravity="center" w="80px" h="44px"/>' +
                '</horizontal>' +
                '<horizontal gravity="center_vertical">' +
                '<text text="防息屏" textSize="13" textColor="#DDDDDD" layout_weight="1"/>' +
                '<text id="fpV" text="已关" textSize="13" textColor="#888888"/>' +
                '</horizontal>' +
                '<horizontal gravity="center_vertical">' +
                '<text text="资源监控" textSize="13" textColor="#DDDDDD" layout_weight="1"/>' +
                '<text id="resV" text="已开" textSize="13" textColor="#7ED957"/>' +
                '</horizontal>' +

                '<text text="━━━ 工具 ━━━" textSize="12" textColor="#7A7A7A" marginTop="12px"/>' +
                '<text id="dlV" text="下载器堆：--" textSize="12" textColor="#FFD54F" marginTop="2px"/>' +
                '<text text="快传：电脑端发「传文件」指令即可，手机侧快传内核已内置（大文件走 R2 中转，不走 WS）" textSize="11" textColor="#9E9E9E" marginTop="4px"/>' +

                '<text text="━━━ 其他 ━━━" textSize="12" textColor="#7A7A7A" marginTop="12px"/>' +
                '<horizontal marginTop="4px">' +
                '<text id="hpMin" text="收起" textSize="12" textColor="#F0F0F0" bg="#2E2E2E" gravity="center" h="48px" layout_weight="1"/>' +
                '<text id="hpBall" text="缩成球" textSize="12" textColor="#F0F0F0" bg="#2E2E2E" gravity="center" h="48px" layout_weight="1" marginLeft="6px"/>' +
                '<text id="hpQuit" text="彻底退出" textSize="12" textColor="#FFFFFF" bg="#8B2E2E" gravity="center" h="48px" layout_weight="1" marginLeft="6px"/>' +
                '</horizontal>' +
                '<text text="━━━ 最近日志 ━━━" textSize="12" textColor="#7A7A7A" marginTop="10px"/>' +
                '<text id="hpLog" text="" textSize="10" textColor="#BDBDBD" marginTop="4px"/>' +

                '</vertical>' +
                '</scroll>' +
                '</frame>');
            if (!主窗) return;
            // 铺满全屏（-1＝MATCH_PARENT；不行就按屏幕像素），内容区也跟着铺满
            try { 主窗.setSize(-1, -1); } catch (eS) {
                try { 主窗.setSize(device.width, device.height); } catch (eS2) {}
            }
            try { 主窗.setPosition(0, 0); } catch (eP) {}
            try { 主窗.setTouchable(true); } catch (eT) {}
            主宿主 = 主窗.hpStat;
            // —— 事件绑定 ——
            try {
                主窗.hpPool.setOnClickListener(function () {
                    threads.start(function () { 拉池子(); });
                });
            } catch (eB1) { 记日志("SYS", ["拉池子按钮绑不上：" + eB1]); }
            try {
                主窗.hpRe.setOnClickListener(function () {
                    threads.start(function () {
                        初始化线路();
                        for (var i = 0; i < 线路们.length; i++) {
                            var x = 线路们[i];
                            x.就绪 = false; x.忙 = false;
                            try { if (x.连接) x.连接.cancel(); } catch (e) {}
                            建一条(x);
                        }
                        toast("已请求重连四条线");
                    });
                });
            } catch (eB2) { 记日志("SYS", ["重连按钮绑不上：" + eB2]); }
            try {
                主窗.nkSave.setOnClickListener(function () {
                    threads.start(function () {
                        try {
                            var v = String(dialogs.rawInput("改昵称（电脑端靠它点名，可随便起）", 昵称 || "") || "").trim();
                            if (!v) { toast("昵称不能为空"); return; }
                            设置.昵称 = v; 昵称 = v; 存设置();
                            记日志("SYS", ["昵称已改为 " + v]);
                            try { 发送对象({ t: "hello", role: 角色, 昵称: v, dev: 机型短名(), info: 设备信息(), ver: VERSION, ts: 现在() }); } catch (e) {}
                            刷新主页();
                            toast("昵称已保存：" + v);
                        } catch (e) { toast("改昵称失败：" + e); }
                    });
                });
            } catch (eB3) { 记日志("SYS", ["改昵称按钮绑不上：" + eB3]); }
            try { 主窗.opM.setOnClickListener(function () { threads.start(function () { 改透明度(-1); }); }); } catch (e) {}
            try { 主窗.opP.setOnClickListener(function () { threads.start(function () { 改透明度(1); }); }); } catch (e) {}
            try { 主窗.fsM.setOnClickListener(function () { threads.start(function () { 改字号(-1); }); }); } catch (e) {}
            try { 主窗.fsP.setOnClickListener(function () { threads.start(function () { 改字号(1); }); }); } catch (e) {}
            try { 主窗.lgM.setOnClickListener(function () { threads.start(function () { 改日志条数(-1); }); }); } catch (e) {}
            try { 主窗.lgP.setOnClickListener(function () { threads.start(function () { 改日志条数(1); }); }); } catch (e) {}
            try { 主窗.bdM.setOnClickListener(function () { threads.start(function () { 改球直径(-1); }); }); } catch (e) {}
            try { 主窗.bdP.setOnClickListener(function () { threads.start(function () { 改球直径(1); }); }); } catch (e) {}
            try { 主窗.netV.setOnClickListener(function () { threads.start(function () { 切换网速窗(); }); }); } catch (e) {}
            try { 主窗.netRst.setOnClickListener(function () { threads.start(function () { try { 切换网速窗(); 切换网速窗(); } catch (e0) {} toast("网速窗已重置回原位"); }); }); } catch (e) {}
            try { 主窗.fpV.setOnClickListener(function () { threads.start(function () { 切换防息屏(); }); }); } catch (e) {}
            try { 主窗.resV.setOnClickListener(function () { threads.start(function () { 切换资源监控(); }); }); } catch (e) {}
            // 收起：关主界面 → 回到悬浮小窗（球与连接照常）
            try { 主窗.hpMin.setOnClickListener(function () { threads.start(function () { 收进悬浮(); }); }); } catch (e) {}
            // 缩球：关主界面 → 缩成「助」字小球
            try { 主窗.hpBall.setOnClickListener(function () { threads.start(function () { 缩成小球(); }); }); } catch (e) {}
            try { 主窗.hpQuit.setOnClickListener(function () { threads.start(function () { try { 真退出(); } catch (e0) {} }); }); } catch (e) {}
            记日志("SYS", ["主界面已建（全屏悬浮窗）"]);
            刷新主页();
        } catch (e) {
            主窗 = null; 主宿主 = null;
            记日志("SYS", ["主界面建设失败：" + e]);
        }
    });
}

// 收起：关主界面，回到悬浮小窗
function 收进悬浮() {
    在UI线程(function () {
        try { if (主窗) 主窗.close(); } catch (e0) {}
        主窗 = null; 主宿主 = null;
        开悬浮();
    });
}

// 把主界面调出来（悬浮小窗「主」键调用）：关小窗与球，建/显主窗
function 拉回主界面() {
    在UI线程(function () {
        try { if (迷你窗) 迷你窗.close(); } catch (e0) {}
        迷你窗 = null;
        try { if (悬浮) 悬浮.close(); } catch (e1) {}
        悬浮 = null; 悬浮文本 = null; 悬浮日志框 = null; 悬浮宿主 = null; 面板开 = false;
    });
    建设主界面();
}

// 主界面状态刷新（由后台主循环每拍调，回主线程更新控件）
function 刷新主页() {
    if (!主窗) return;
    var 动 = function () {
        try {
            if (!主窗) return;
            主窗.hpStat.setText((通道就绪 ? "● 已连接" : "○ 未连接") + "    " + (昵称 || "未命名") + "    v" + VERSION);
            var s = "";
            for (var i = 0; i < 线路们.length; i++) {
                var x = 线路们[i];
                var 机房 = String(x.池.host || "").replace("wss://", "").replace(".piesocket.com/v3/", "");
                s += (x.就绪 && x.连接 ? "● " : "○ ") + x.池.名 + "(" + 机房 + ")   ";
                if (i % 2 === 1) s += "\n";
            }
            主窗.hpLine.setText(s || "（线路未初始化）");
            主窗.hpRoom.setText("房间：" + CHANNEL);
            主窗.hpCtl.setText("最近指令来自：" + (控制者线 || "—") + (控制者时刻 ? "  " + 控制者时刻 : "") + "　｜　本端发送走：" + (发送走线 || "—"));
            try { 主窗.hpDot.setText(通道就绪 ? "●" : "○"); } catch (e0) {}
            try { 主窗.nkVal.setText(昵称 || "--"); } catch (e9) {}
            try { 主窗.opV.setText(Math.round(设置.透明度 * 100) + "%"); } catch (e1) {}
            try { 主窗.fsV.setText(String(设置.字号)); } catch (e2) {}
            try { 主窗.lgV.setText(String(设置.日志条数)); } catch (e3) {}
            try { 主窗.bdV.setText(String(设置.球直径 || 55) + "px"); } catch (e8) {}
            try { 主窗.idV.setText("实例号：" + (我的ID || "--") + "　（点名可用它精确指定这一台）"); } catch (e10) {}
            try { 主窗.netV.setText(设置.网速窗 ? "已开" : "已关"); } catch (e4) {}
            try { 主窗.fpV.setText(设置.防息屏 ? "已开" : "已关"); } catch (e5) {}
            try { 主窗.resV.setText(设置.资源监控 ? "已开" : "已关"); } catch (e6) {}
            try { 主窗.hpLog.setText(LOGS.slice(-12).join("\n")); } catch (e7) {}
        } catch (e) {}
    };
    try { if (主宿主) { 主宿主.post(new java.lang.Runnable({ run: 动 })); return; } } catch (e11) {}
    try { if (主线程) { 主线程.post(new java.lang.Runnable({ run: 动 })); return; } } catch (e12) {}
    try { 动(); } catch (e13) {}
}

function 结束() {
    停机中 = true;              // 停止刷锁
    释放锁();               // 把自己的运行锁还回去，别挡住下一个实例
    悬浮窗开关 = false;
    try { 发送对象({ t: "bye", ver: VERSION, ts: 现在() }); } catch (e) {}
    try { if (连接) 连接.close(1000, "bye"); } catch (e) {}
    try { if (悬浮) 悬浮.close(); } catch (e) {}
    try { if (主窗) 主窗.close(); } catch (e) {}
    try { if (迷你窗) 迷你窗.close(); } catch (e) {}
    try { if (防屏窗) 防屏窗.close(); } catch (e) {}
    try { 停监视器(); } catch (e) {}          // 2.27：监视器真正退出随助手——助手走，它也走
    try { exit(); } catch (e) {}
}

// ================================================================
// 六、启动
// ================================================================
// 单实例看护：同角色已经有活的就别再起一个（用户连按多下、脚本被重复拉起，都只留一个）
if (!抢锁()) {
    记日志("SYS", ["已有同角色实例（" + 角色 + "）在跑，本实例退位"]);
    try { exit(); } catch (e) {}
} else {
    读设置();            // 先读设置（含网速窗开关），决定启动形态
    初始化身份();        // ★ 设备身份：随机本机ID（一机一号）＋ 首启强制填昵称，再往下走
    按设置启网速();      // 网速悬浮窗按设置自动开/关
    按设置启防息屏();    // 防息屏：按上次状态自动恢复（开着就补个小窗 + 常亮锁）
    按设置启监视器();    // 2.28：资源监控开着就自动恢复监视器（关过助手再开不再端遗照）
    // ★ 2.52：启动即悬浮球（优先形态）；主界面懒加载，点悬浮窗「主」才建
    缩成小球();          // ★ 默认微缩：开着一个「助」字小球，点一下还原大窗
    建WS();

    // v2.43：主循环搬到后台线程（Activity 模式下 UI 线程只留给界面）
    threads.start(function () {
        while (!停机中) {
            try {
        // 2.30 防僵尸：外部（电脑端换版脚本）写「退出狐狸助手.txt」→ 本脚本自己走 结束() 干净退出。
        //   脚本自退 = 引擎正常回收线程；forceStop 强杀才会留 EmbeddedSlotMap 死转孤儿烧核。
        if (files.exists("/sdcard/脚本/退出狐狸助手.txt")) {
            try { files.remove("/sdcard/脚本/退出狐狸助手.txt"); } catch (e0) {}
            记日志("SYS", ["收到退出指令文件，本实例自行干净退出（防僵尸换版流程）"]);
            结束();
            return;
        }
        // 2.30 监视器烧核告警接力：监视器体检发现单线程烧核会写「烧核告警.txt」，查到就转进日志区让老板看见
        try {
            if (files.exists("/sdcard/脚本/资源监视器/烧核告警.txt")) {
                var 告文 = String(files.read("/sdcard/脚本/资源监视器/烧核告警.txt")).split("\n")[0];
                files.remove("/sdcard/脚本/资源监视器/烧核告警.txt");
                if (告文) 记日志("SYS", ["⚠ " + 告文]);
            }
        } catch (eA) {}
        try { 排水(); } catch (e) {}
        try { 看守WS(); } catch (e) {}
        try { 心跳(); } catch (e) {}
        try { 重拉常亮(); } catch (e) {}
        if (毫秒戳() - 上次刷新 > 1000) {
            上次刷新 = 毫秒戳();
            try { 刷新悬浮(); } catch (e) {}
            if (!停机中) {
                try { 写锁(); } catch (e) {}                            // 每秒跳一下锁＝"我还活着"
                try { if (!复查锁()) {                                  // 撞见并发的同角色实例，令牌小的让位
                    记日志("SYS", ["检测到并发的同角色实例，本实例让位"]);
                    结束();
                } } catch (e) {}
            }
        }
            } catch (e循环) {}
            try { 刷新主页(); } catch (e刷) {}
            sleep(400);
        }
    });
}

setInterval(function () {}, 1000);