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
 * 界面：分页「遥控」「选图」「素材库」+设置弹层；竖屏暗色；全程静默（无声音无震动），
 *       有回执才动 UI。
 * ═══════ 两部分切割说明（老板 2026-12-17 令）═══════
 * 老板原话：软件分两个部分，一个是 FaceFusion 这边的部分，还有一个是文件浏览器这个部分……我是想做成两个文件的，做成一个也可以，但一定要在上面写好备注。浏览器部分和 FaceFusion 部分切割，未来直接做成两个各自独立的软件，直接连续剪切就行。
 * 【现状】单文件 v1.80（约 4041 行），逻辑零切割，只做标注。未来拆成「FF文件浏览器」与「FaceFusion遥控」两个独立 App。
 * 【三区行号表】（当前版本实测，拆分时按行号区间整块剪切）
 *   A 文件浏览器部分：
 *     :2410-2843 手机本地上传（扫素材/R2直传）+添加页手机/电脑浏览 toggle
 *     :2888-3222 电脑目录浏览（要目录/画目录/建目录页）+看图器（要原图/手势缩放）
 *     另指令构造区内：造dir:295 / 造thb:296 / 造orig:297 / 造pull:426
 *   B FaceFusion部分：
 *     :1037-1477 电脑配置cfg+进度prog+参数params+发起/停止run/stop
 *     :1478-1959 两池镜像+sync选区+pick/check+小眼睛外渲染
 *     :1960-2409 成品tasks/get/del+缩略对账+批量取回
 *     :2844-2887 素材库账本（库ref/存库/在库）
 *     :3223-3278 素材库页+小眼睛
 *     :3678-3771 页签导航切页+设置+参数弹层
 *     另指令构造区内：造pick/lib/stat/cfgGet/cfgSet/paramsGet/run/stop/mirror/check/checkAll/syncSel/tasks/get/del/mirrorSlim/thbNeed :298-435
 *   C 公共底座（拆分时两边各带一份）：
 *     :40-293 配置（频道/WS_URLS/FOX常量/storages/设备ID/日志）+FOX帧组包解析分段+路径/md5工具
 *     :437-756 缩略缓存编号对账（编号md5/缺号分批/缓存条目）+R2 SigV4 全套基础件
 *     :757-1036 WS4/WS5 双线连接+处理原文/处理消息总调度
 *     :3279-3677 界面布局XML（A/B界面混排，拆分各自裁剪）+圆角/画tab/顶条/等待反馈
 *     :3772-4041 控件绑定（A/B混排）+单实例守卫+回前台自愈+启动入口
 * 【共用函数清单】C区被 A、B 两边调用的高频件（拆分时两边都要复制或共享）：
 *   存:68(storages) 记日志:119 dp:128 屏宽:129 joinPath:244 fullPath:245 路名:246 父目录:247
 *   md5hex:250 缩略缓存路径:439 编号分批:455 缓存条目:462 取R2凭据:499 R2整文件PUT:659 R2直传重试:728
 *   R2对象GET:738 R2对象DEL:747 线表:757 握手完成:763 界面跑:767 发指令:790 连线:861 断开全部:913
 *   处理消息:955 布局:3279 圆角:3511 画tab:3523 顶条闪:3566 顶条长闪:3574 带反馈发送:3637
 *   更新状态栏:3655 更新计数:3670 绑定:3772 启动:3998
 * 【交叉引用要点】（完整清单：临时文件\_调研_v181_跨区引用结果.txt）
 *   A被B调12处（切勾选:3054/刷徽:3044/弹窗行:2907/收手机添加区:2742/收电脑添加区:2759←切页:3679收起…）
 *   B被A调12处（造pick:298 入库/库ref:2844/在库:2879/切页:3679 跳页…）
 *   A调C 37处、B调C 74处（C区两边各带一份的依据）
 * 【拆分姿势】按上面行号区间「直接连续剪切」：A区整体+其调用的C区函数 → FF文件浏览器；B区整体+其调用的C区函数 → FaceFusion遥控；布局XML与绑定按各软件界面裁剪；处理消息里对方区的帧处理分支删除。
 * ═══════ 两部分切割说明结束 ═══════
 * 版本：1.82（2026-12-17 ⑩文件浏览器照抄重做（老板原话：手机版文件浏览器，请你照抄网页图片批量下载器的相册管理…几乎照抄，代码连改都别改，完整集成以后做减法。分成两个功能，一个是浏览本地文件，一个是浏览云端电脑文件，共同部分共同，不用各自造轮子）——①文件管理器大页内部整体按下载器相册方案重做：树形夹列表+可展开夹卡（四宫格封面+勾圈+⋮）+4列网格+长按进多选+底部两条（图片条alSelBar/夹条fdSelBar，常驻View visibility切换非弹层）+剪贴板（移动/复制→点目标夹→粘贴）+建夹（所在夹内/夹外/自定位置）+夹改名/夹删除/批量删除；②双岔路共用一套界面：本地岔路=files.listDir 直读手机文件系统（全功能管理）；云端岔路=服务端 dir/thumb/thb_need 指令喂数（只读浏览+勾选取回手机=走现有 get/R2 链路+参/目入库=pick）；岔路开关钮切模式，共同件（多选/徽圈/底部条/剪贴板/建夹/夹卡渲染）只写一份；③剥离：.fox加密态文案/云同步钩子/排序位机制/回收站60秒撤回（删除=files.remove 直接删）；④多选核心（相册选中{}字典+选序[]保序+连选起徽）与 徽圈（圈背景/设格徽/起徽）照抄下载器 15120-15514；⑤APP_VERSION 1.81→1.82；⑧切割标注注释与分区行号表同步更新）
 *       1.81（2026-12-17 ⑨顶部分页拆分（老板原话：这款叫 FaceFusion 的顶部分页要拆成两大部分，一部分是 FaceFusion 分页，还有部分是文件管理器服务器这部分）——①顶栏三大页签→两大页签「FaceFusion / 文件管理器」（tabFF 新增 / tabAdd 沿用id改「文件管理器」语义，历史绑定零改）；②FaceFusion 大页=B区界面组：子页签「输入/成果」（tabSubRow 仅 FF 大页显示，tabIn/tabOut 降为子页签）；文件管理器大页=A区界面组（addPage：手机本地上传/电脑目录浏览，原添加页整组，给⑩重做浏览器留干净接口，内部零打磨）；③纯函数 大页算() node 可断言，画tab 凭它刷大页高亮+子页签显隐；④切页=大页分发唯一入口，注释写明分发语义，各页专属收尾（离add收A浏览区/离out退成果多选）集中不变；⑤⑧切割标注注释全保留；逻辑零改动仅分页骨架重排；XML text 属性值无半角<；storages 键不动）
 *       1.80（2026-12-17 成果批量取回（老板原话：成果可视化，也就是这里可展开查看各个成果，我可以单个拿，也可以批量拿货）——①成果网格多选：长按任意成品格进多选（该格先勾上），多选态点格=勾/取消（✔角标），再长按或「取消」退出；底条「已选 N 项」+「⬇ 批量取回」+「取消」（沿用手机添加区底条样式）；②批量取回=逐个走现有 get 链路（落地 Download/FF成品 不变）：逐项进度（x/N+文件名）+完成汇总+单项失败标红不拦整体、失败项勾保留可重试；进行中防重入（长按/点格/再点批量全拦）；③单个拿=点格即取（v1.78 行为）不变，del/编号对账/缩略缓存全不动；④切离成果页自动退出多选并取消批量；⑤新增纯函数 多选底条文本/批量进度文本 node 可断言；v1.75~1.79 行为零回退；XML text 属性值无半角<；storages 键不动）
 *       1.79（2026-12-17 输入页=任务台（老板两条：①主界面有一个行写着上级还写着刷新，主界面又不需要浏览，有添加按钮就行了，这一行没有意义②主界面最重要的按钮我没看到，就是创建任务啊，我勾选完这些图片就是为了形成任务）——①输入页两池上方加「▶ 创建任务」大钮＝打开参数弹层 rcParamMask（参数确认+发起，run 链路零改动；弹参数层() 抽函数与「参数」小钮共用）；②输入页移除常驻浏览工具行（pathRow：↑上级/路径/刷新），返回键在输入页不再触发隐形目录加载；③电脑目录浏览整体迁入添加页 pcAddArea（pathRow+btnUp+btnRf+dirScroll/gridList 代码平移 id 不变零重写）：「从电脑添加」改 toggle 展开+当场要目录，钮文 电脑添加钮文本(展开) 纯函数可断言，与手机浏览区互斥（开一个收另一个），切离添加页自动收起；rcMirrorHint 提示语改「点＋添加从电脑目录勾参目」；④其余刷新钮/素材库/两池/镜像/进度全保留；v1.75~1.78 行为零回退；XML text 属性值无半角<；storages 键不动）
 *       1.78（2026-12-17 成果页缩略图+编号缓存对账（老板令：成果这边也一样用缩略图展示。缩略图也一样，只需要传输一次，以后靠代码核对，没有变化不用反复传缩略图。所有涉及缩略图的都是凭缩略图号进行核对的，进行增删补改）——①服务端 tasks 回包每条成品带「编号」＝md5(路径|mtime|size)[:16] 与素材池口径逐字同源（旧字段全保留兼容旧手机端）；②手机端成果页文字列表→缩略图网格（沿用两池网格做法：6列、视频▶角标、无缩略先占位后补、点格=取回手机，get/del 行为不变）；③收 tasks 先与本地 成品缓存.json 对账（纯函数 成品对账）：命中编号直接用 缩略缓存/<编号>.png 渲染（与素材共用缓存夹，同号=同一文件天然复用）、缺号收拢发 thb_need{kind:'out'} 批量≤30拉取、号消失=删格+清缓存文件、号不变=零传输零重拉；④收到 thb{kind:'out'} 落盘缓存再渲染；缩略拉取失败重试一次不拦整体；⑤服务端 thb_need 扩 kind:'out'（编号→路径映射 tasks 时顺带建）+兼容 ids/需要 字段名；⑥v1.75/1.76/1.77 行为零回退；XML text 属性值无半角<； storages 键不动）
 *       1.77（2026-12-17 添加页两级收敛（老板两条：①主界面怎么那么多个刷新②主界面那边还有个选择上级按钮，那个是干什么用的；定调：那个在主界面不用出现，等我在主界面点击添加以后，看看我是想发送手机文件，还是想待选电脑文件，那个时候再来体验这些文件浏览器的功能）——①添加页入口层只留「从电脑添加」「从手机添加」两大钮，phoneAddArea 整块（工具行+进度行+列表+底条）默认 gone 不摆出来；②「从手机添加」改 toggle：点一次展开+立即扫媒体库，再点收起，钮文随态变（展开「收起手机浏览」/收起「从手机添加」，模板 手机添加钮文本() 纯函数可断言）；③切离添加页（去输入/成果页签）自动收起 phoneAddArea 并复位钮文，下次进添加页重新从入口层开始；④「从电脑添加」行为不变；⑤其余四个刷新钮各司其职不动；v1.75 本地优先选区与 v1.76 添加逻辑零回退）
 *       1.76（2026-12-17 添加页（老板令：全选这边新增一个「添加」按钮，跳转专门的添加页面，两种方式添加——一个从电脑上添加，一个从手机上添加）——①页签 2→3：「输入in/成果out」＋新「添加add」，遥控页两池按钮行（全选/全撤处）各加「＋添加」小钮同跳添加页；②添加页顶部两大入口：「从电脑添加」＝跳输入页（dir/thumb/参目入库那套现成能力，不重复造）+顶条提示；「从手机添加」＝新做手机本地添加子区：MediaStore 查询图片+视频（media_type IN(1,3)，近500条按日期倒序，带 大小/日期/时长/路径），files.listDir 目录浏览兜底（DCIM/Pictures/Download 起步，不碰 Android/data）；③多选：点行选/取消（选中绿底），底条「已选 N 项」+「添加到：参考图池/目标池」两钮；④确认后逐个 R2 SigV4 直传（复用 R2整文件PUT 同款签名/流式 1MB 分片写，新增进度回调出 单文件百分比；pull 端 boto3 整件下载决定只能单对象，失败自动重试一次，单文件失败标红不拦整体）→ 传完一个立即发 造pull(键,类) 让电脑拉取入池 → 全传完顶条汇总+清空已选；⑤新增纯函数 格式字节/格式时长/手机条目文本/添加底条文本/添加对象键 node 可断言；⑥v1.75 本地优先选区逻辑零回退：添加页产生的池变化走 pull/lib 广播，不动 sync 口径；XML text 属性值无半角<；storages 键不动）
 *       1.75（2026-12-17 选区本地优先+一口气同步（老板令：操作有点卡顿，比如选中或全选——不该跟服务器一来一回，手机上操作完，一口气发任务过去才确认）——①池内选区操作全本地化：镜像项单勾/取消、全选/全撤、长按移出，一律只改本地镜像勾选字段+一次性重渲染，操作瞬间零联网；全选本地循环置位后渲染一次，不再发 checkall 帧（造checkAll 保留不再调用）；②新指令 sync：造syncSel()={t:"sync",sel:{ref:[勾选全量路径],tgt:[...]}}，防抖1.5秒静默后一口气发（期间新操作重置计时）；③强指令前置：run/stop 发出前若 sync 挂着，先冲发 sync 再发原指令（保顺序）；④st{sync:1} 回执只记日志+顶条轻提示「已同步电脑」，绝不触发重渲染；⑤mirror/lib 广播合并规则：有未落地的本地选区操作时勾选字段以本地为准（叠本地勾选），其余字段照广播，防旧广播冲掉刚点的勾；⑥失败：sync err/20秒超时→顶条「同步电脑失败，稍后重试」+重排一次；v1.73 单笔回滚保留适配；⑦选图页「参/目」入库（切勾选→pick）保留联网：sync 协议按规格只改勾选布尔、找不到的路径忽略，无法新增池成员，入库必须走 pick（详见回报）；⑧新增纯函数 造syncSel/勾选路径s node 可断言）
 *       1.73（2026-12-17 老板真机四条整改——①勾选即时反馈：点镜像项本地立即翻转勾选态并重画（勾选=粗亮绿边+左上角✓徽标+全不透明，未勾=降透明度0.45+细灰边，三管齐下一眼可见）+顶条闪「已勾选/已取消勾选：文件名」，不再干等服务器；电脑端报错15秒窗口内自动回滚显示；②发布任务确认弹窗：对齐电脑端 主界面.pyw _task_summary 口径（一条任务=一张参考脸×一个目标，K=M×N），点发起先弹 rcGoMask 确认卡=计划摘要行（参考图M×目标N=K个任务，视频x/图片y）+参考图/目标勾选明细列表+参数改动行+「开始执行/取消」两钮，确认才发 run；③滚动模块重做（老板最不满）：页面本身不滚——根布局非ScrollView，输入页/成果页各=固定竖排框：两池维持固定高3行池内ScrollView、电脑目录区/素材库区=固定框(权重分配)框内滚、成果清单/最近产出=固定框框内滚，「框本身不动、内容在框里滚」；任务区两钮并排省高；④新增纯函数 任务计划算 node 可断言；⑤单实例守卫/小眼睛/三段式反馈/FOX协议/镜像对账/storages键/v1.72两页签与取回手机全保留）
 *       1.72（2026-12-17 分页精简重构（老板令：分页适当减少一些，重点做输入页/成果页·取回手机两大重点）——①页签 4→2：遥控rc/选图sel/素材库lib/设置set → 「输入in」+「成果out」，设置从页签降级为弹层（顶栏⚙按钮弹出 setMask，内容原样）；②输入页＝选图+素材库+电脑任务卡镜像（小眼睛/全选全撤/参数弹层照常）+发起/停止+进度栏+目录导航，一页贯通素材输入全流程；③成果页＝成品展示（类型徽标 🖼图/🎬视频/📄其他+名字+大小+「取回手机」按钮）+拉成品清单+最近产出区（prog帧产出文件独立容器 rcProdList，不再与成品清单抢 rcOutList）；④取回链路沿用 get→电脑传R2→手机 R2 SigV4 GET 下载→del 清理（成品目录仍 Download/FF成品/）；⑤新增纯函数 成品类型徽标 node 可断言；⑥顺手修 v1.71 遗留：遮挡占位 setBackgroundColor 三元表达式缺 |0（真机抓包打回项），并全文件自查一遍 8 位色值；⑦单实例守卫/回前台自愈/FOX帧协议/镜像对账/thb_need/按钮三段式反馈/小眼睛全保留，storages 键原样不动）
 *       1.71（2026-12-17 手机版小眼睛（老板令：手机版也需要小眼睛功能，参考电脑做法）——①遥控页素材区标题行加「👁遮挡/👁明图」开关按钮；②开=遮挡态：两池所有缩略图渲染层换成眼睛占位（👁文本占位，本地内置不联网），原图缩略不显示；关=明图态恢复原图缩略；只换显示不动数据：镜像状态/缩略缓存拉取照常跑；③启动默认=遮挡态（对齐电脑主界面.pyw :1056「进来一律把素材藏进小眼睛，下次重启再藏回来」→ 不持久化，每次启动一律遮挡）；④切眼睛即时本地反馈（顶条闪+按钮换色换字，纯渲染不联网不走等待表）；⑤新增纯函数 眼睛占位文本/眼睛按钮文本/眼睛按钮色 node 可断言）
 *       1.62（2026-12-17 新增「遥控」页并设为默认首页：tab改遥控/选图/素材库/设置；v1.61进度栏挪遥控页顶部；素材区两栏计数+去选图；参数区进页自动发params把10项渲染成列表（有选择弹窗选、数字/文本/逗号分隔list输入），改动暂存storages键"遥控参数"；操作区发起/停止互斥置灰+run前置校验两栏非零；产出区列最近任务产出文件；st回执新增判别：参数数组→渲染参数区/批次→run回执/文本+20秒内发过stop→stop回执）
 *       1.61（2026-12-17 进度接收+主动刷新：收prog帧选图页顶部进度栏，收帧只更新UI绝不回帧；「刷新进度」按钮发 stat，60秒节流；收st含"状态"字段同UI更新）
 *       1.60（2026-12-17 设置页扩四区：线路可调/电脑端配置cfg/R2快传只读/关于）
 *       1.59（2026-12-16 首版，自底子 1.58 复制改造）
 * ============================================================
 */

var APP_VERSION = "1.82";   // v1.82⑩：文件浏览器照抄下载器相册重做——树形夹卡+网格+长按多选+底部两条+剪贴板+建夹；双岔路（本地listDir直读/云端dir指令喂数）共用一套界面
// v1.74：底部整体抬高 paddingBottom=30dp——老板报「底部按钮被系统导航栏遮住」；根容器mainCol+全屏遮罩层(viewer/param/rcGo)同步加底部留白
// v1.72：分页精简重构（老板两大重点：输入页/成果页·取回手机）——页签 4→2（输入in/成果out），设置降级顶栏⚙弹层；素材库并进输入页；成品页升级类型徽标+「取回手机」按钮+最近产出独立容器；修 v1.71 遮挡占位缺 |0；纯函数 成品类型徽标 node 可断言
// v1.71：手机版小眼睛（参考电脑端 eye_on）——遥控页「👁遮挡/👁明图」开关；遮挡态两池缩略图渲染层换眼睛占位（不动镜像数据不动缩略缓存）；启动一律遮挡（电脑 :1056 语义，不持久化）；纯函数 眼睛占位文本/眼睛按钮文本/眼睛按钮色 node 可断言
// v1.70：修「转后台回来不可见」+功能对齐补缺（老板报病+对齐令）——①单实例守卫：启动先 engines.all() 扫同源（getSource含FF选图助手）旧引擎逐个 forceStop（跳过自己），根治部署 execScriptFile 旧引擎不死=双实例同频道抢帧、旧UI盖新UI的病；②回前台自愈：ui.emitter.on("resume") 回前台时 画镜像区()重渲染两池+更新电脑指示+更新计数+更新进度栏+顶条闪「已回到面板」，弹层状态不动；③params 全量：服务端 回参数清单 支持 全量:1 回全量参数（按参数清单.json 分组，白名单10项照旧作默认），手机参数弹层加「全量参数」开关分组渲染；④输出目录展示：cfg 回包带 输出目录，手机设置页电脑端配置区只读显示
// v1.69：双向在线显示（老板令：手机要看见电脑在不在线，电脑也要看见手机在不在线）——①顶栏加常驻「电脑：●在线/○离线/○离线·连接中」指示，判定复用现有握手状态零新增帧：任一线握手成功=在线、两线全断=离线、有连接未握手=离线·连接中；②纯函数 电脑在线态(四参) node 可断言；③握手/断线/重连三态切换全走 更新电脑指示()（挂 更新点 里，所有线路状态变化处自动刷新）；④追加：池网格4列改6列（一行6个最多显3行=18个，其余池内滚动），池格宽 6列纯等分不设40px下限保证正好一行6个，名字标签降一号+≤7字截断防撑高3行；在线指示是本地显示不加任何心跳帧
// v1.68：按钮即时反馈（老板令：点按钮必须有反应，要联网的必须说清"正在跟电脑通信"）——①统一封装 带反馈发送(指令,钮,等待话术,完成话术,超时秒)：点下200ms内顶条长显等待话术+按钮置灰防重复，回执一到即恢复+成功提示，15秒无回执自动恢复+「电脑没回应（可能不在线），稍后重试」15秒长提示；②等待状态机 等待表/回执算t/回执清等待 挂在 处理消息 开头（对应指令的回执自动清等待，ok0/err 也算有回应）；③断线 onClosed/onFailure 即清全部等待+「线路断开」长提示；④接入统一封装的按钮：刷新进度/刷新镜像/参数弹层拉取/参数重拉/拉成品清单/素材库刷新/cfg读写/目录导航(要目录)/原图查看/镜像项点选check/长按移出pick/选图页参目勾选pick/成品取回get/上传登记pull；⑤追加7：两池网格改4列×可视高固定3行（池内ScrollView上下滑动看余量），图块等分屏宽自适应，滚动中长按不触发移出（OnScrollChange记时刻）；⑥顺手修掉 v1.67 进遥控页双发 slim 的重复帧；⑦发起/停止已有互斥置灰+即时话术保持原机制不重复造；纯本地动作（切页tab高亮/弹层遮罩/参数弹窗）视觉反馈已有。服务端零改动
// v1.67：缩略图编号缓存（老板设计三条规矩：编号没变=内容没变/缺哪张传哪张/先对证后补内容）——①镜像项加「编号」（电脑端与缩略缓存键同源），收镜像先按编号对账：命中的直接复用本地缩略、缺的记缺号表；②两步拉法：握手/进页先发 mirror{slim:1} 省流对证（只回编号+路径+勾选无缩略b64），缺号分批 thb_need{kind,ids≤30} 补图（回 thb{kind,items:[{编号,图}]}，补到一批渲染一批）；③缩略落盘缓存 /storage/emulated/0/脚本/痕迹/软件痕迹/FF选图助手/缩略缓存/<编号>.png（收thb写盘、对账命中读盘）；④新增持久化：每次收镜像后原子写 镜像缓存.json（.tmp+rename，每池[{编号,路径,名,视频,勾选}]），启动/进遥控页先读缓存+缩略缓存立刻渲染上次的池子（不等服务器，没图的格子灰底占位），再 slim 对账：服务器为准增删、勾选以服务器为准、对账期间不锁交互（点图勾选照发）；⑤对账后用服务器真值覆盖镜像缓存.json
// v1.66：遥控页大改（老板令：主界面腾给图）——①镜像区删「前8+余数」横向缩略条，改两池纵向网格全量展示（参考图池≤72张/目标池≤8个，每项=缩略图+名字+勾选态亮边框）；②交互语义改：点一下=切勾选（发check→电脑建卡/撤卡）、长按=确认后移出池子（发pick on:false）；③参数区整体收进弹层（rcParamMask，遥控页只留「参数」小按钮）；④产出区改任务完成区：拉成品清单发tasks、点文件发get→收{键,大小}→R2 SigV4 GET下载到 Download/FF成品/→发del清理；⑤选图页/素材库页加「上传本地素材到电脑」：扫DCIM/Pictures/Download→SigV4 PUT到 FaceFusion中转/手机上传/<时刻戳>_<名>→发pull{键,类}；⑥新增 R2 直传节（SigV4 自 看图器上传助手.js:381-426 移植，流式SHA256/流式上传下载不整读内存）+新指令构造 造check/造tasks/造get/造del/造pull
// v1.65：镜像大帧送达修复——①FOX_IDLE_MS 60→300秒（PieSocket free 档节流实测 8 段 500KB 滴 28 秒，60 秒超时把段缓存清掉＝老板看到的「镜像全空」真凶之一）；②多段重组超时丢弃/JSON解析失败/消息处理异常 三处补记日志（原先全静默吞，排障两眼一抹黑）
// v1.64：遥控页素材区改「电脑端任务卡镜像」——①新协议 mirror：发{t:"mirror"}→st{ok,镜像:{更新时间,参考图/目标:[{名,路径,视频,勾选,缩略}]}}、电脑GUI一变就推广播{t:"mirror",镜像}；收镜像只更新UI绝不回帧、内容md5没变不重画；②素材区两行文本→两条横向缩略条（64dp缩略块BitmapFactory解码/null与视频无图占位底色+首字/视频▶角标/名字≤8字省略/未勾半透明/前8+…等N个/点项确认后发pick on:false从电脑移除）+标题「—— 电脑任务卡（实时镜像）——」+刷新钮；③库ref/库tgt在库判断改由镜像勾选项同步生成（lib回包兼容照旧）；④run只发{t:"run",参数}不再传参考图/目标（电脑用当前勾选），确认框改「按电脑当前勾选发起」
// v1.63：致命修复——WS回包处理整体搬回UI线程（此前在OkHttp线程直接摸UI，被安卓 CalledFromWrongThreadException 全部拒绝且静默吞掉：目录/素材库/参数/进度全画不出来=老板看到的「啥都没有」）；设置弹层插桩 弹设置开/弹设置关（每步记日志，可远程读日志诊断）
// v1.61：进度接收+主动刷新——①收prog帧：选图页顶部进度栏（横条=阶段+进度%+步·目标，文本行=文本字段；任务=idle/error 分别显示"电脑空闲"/"电脑端出错：文本"），只存内存+更新UI、绝不回帧（省流铁律防自乒乓）；②「刷新进度」按钮发 {t:"stat"}，60秒节流（重复点toast"刚刷过"）；③收st回执含"状态"字段→同prog的UI更新；新增 造stat/进度摘要/收进度/更新进度栏/刷新进度
// v1.60：设置页扩成四区——①线路区（频道/WS4/WS5地址可编辑+保存并重连，原WS4/WS5优先切换并入）②电脑端配置区（cfg get/set，收st回执展示）③R2·快传区（只读灰显，P2开通后启用）④关于区（软件号只读）；新增 造cfgGet/造cfgSet；st回执兼容 t/cmd 两种字段；线路参数存 storages("ff_sel_helper") 键 频道/WS4地址/WS5地址
// v1.59：自《看图器上传助手》v1.58 复制改造为 FF选图助手——①通道改 FaceFusion 双线（WS4主/WS5备，频道 ffpanel2026），FOX 帧同构、新增多段组帧/重组/去重；②指令集改 hello/dir/thb/th/orig/pick/lib；③分页改「选图」「素材库」两个，原图片/文件/答题三页与本地相册/快传/拍照整块移除；④设备身份独立 storages("ff_sel_helper")；⑤电脑目录浏览+缩略图墙+原图预览+素材库勾选（参/目两类）

// ===== 通道常量（与电脑端 手机服务.pyw 逐字钉死，一字不能差）=====
var FF频道 = "ffpanel2026";
var WS_URLS = {
    ws4: "wss://s21218.nyc1.piesocket.com/v3/ffpanel2026?api_key=YzvWDXBuBLpgMN8TUueq3iMBJQLTTeRs6KPjzoOW",
    ws5: "wss://free.blr2.piesocket.com/v3/ffpanel2026?api_key=D7DVUlYxjSQNoaMkJO8kpseedx1suI76E6vzHBDe"
};
var FOX_MAX = 65479;          // 单段正文上限（字节）
var FOX_MAX_SEG = 999;        // 分段上限
var FOX_SEG_MS = 200;         // 段间隔
var FOX_IDLE_MS = 300000;     // 多段重组空闲硬超时（v1.65：60→300秒。PieSocket free 档对多帧有节流，实测 8 段 500KB 滴了 28 秒，60 秒会把段缓存清掉＝镜像永远收不到）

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
// 线路参数可被设置页修改：从 storages 读回（没存过就用上面钉死的默认值）
(function () {
    try {
        var _ch = 存.get("频道", "");
        if (_ch) FF频道 = String(_ch);
        var _w4 = 存.get("WS4地址", "");
        if (_w4) WS_URLS.ws4 = String(_w4);
        var _w5 = 存.get("WS5地址", "");
        if (_w5) WS_URLS.ws5 = String(_w5);
    } catch (e) {}
})();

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
    for (k in 段缓存) if (now - 段缓存[k].ts > FOX_IDLE_MS) {
        var 已 = 0, j;
        for (j in 段缓存[k].件) 已++;
        记日志("多段重组超时丢弃：mid=" + k + " 已收 " + 已 + "/" + 段缓存[k].n + " 段");
        delete 段缓存[k];
    }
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

// ---- 内容指纹 md5（纯 JS，Rhino/Node 同构；v1.64 镜像内容去重用）----
function md5hex(s) {
    function au(x, y) { var l = (x & 0xFFFF) + (y & 0xFFFF), m = (x >> 16) + (y >> 16) + (l >> 16); return (m << 16) | (l & 0xFFFF); }
    function rl(n, c) { return (n << c) | (n >>> (32 - c)); }
    function cmn(q, a, b, x, s, t) { return au(rl(au(au(a, q), au(x, t)), s), b); }
    function ff(a, b, c, d, x, s, t) { return cmn((b & c) | (~b & d), a, b, x, s, t); }
    function gg(a, b, c, d, x, s, t) { return cmn((b & d) | (c & ~d), a, b, x, s, t); }
    function hh(a, b, c, d, x, s, t) { return cmn(b ^ c ^ d, a, b, x, s, t); }
    function ii(a, b, c, d, x, s, t) { return cmn(c ^ (b | ~d), a, b, x, s, t); }
    function hexh(n2) {
        var hx = "0123456789abcdef", s2 = "";
        for (var j = 0; j < 4; j++) s2 += hx.charAt((n2 >> (j * 8 + 4)) & 0x0F) + hx.charAt((n2 >> (j * 8)) & 0x0F);
        return s2;
    }
    var b = utf8字节(String(s)), n = ((b.length + 8) >> 6) + 1, 全长 = n * 16, x = [];
    for (var w = 0; w < 全长; w++) x[w] = 0;
    for (var i = 0; i < b.length; i++) x[i >> 2] |= (b[i] & 0xFF) << ((i % 4) * 8);
    x[b.length >> 2] |= 0x80 << ((b.length % 4) * 8);
    x[全长 - 2] = b.length * 8;
    x[全长 - 1] = 0;
    var a = 1732584193, bb = -271733879, c = -1732584194, d = 271733878;
    for (var k = 0; k < 全长; k += 16) {
        var oa = a, ob = bb, oc = c, od = d;
        a = ff(a, bb, c, d, x[k], 7, -680876936); d = ff(d, a, bb, c, x[k + 1], 12, -389564586); c = ff(c, d, a, bb, x[k + 2], 17, 606105819); bb = ff(bb, c, d, a, x[k + 3], 22, -1044525330);
        a = ff(a, bb, c, d, x[k + 4], 7, -176418897); d = ff(d, a, bb, c, x[k + 5], 12, 1200080426); c = ff(c, d, a, bb, x[k + 6], 17, -1473231341); bb = ff(bb, c, d, a, x[k + 7], 22, -45705983);
        a = ff(a, bb, c, d, x[k + 8], 7, 1770035416); d = ff(d, a, bb, c, x[k + 9], 12, -1958414417); c = ff(c, d, a, bb, x[k + 10], 17, -42063); bb = ff(bb, c, d, a, x[k + 11], 22, -1990404162);
        a = ff(a, bb, c, d, x[k + 12], 7, 1804603682); d = ff(d, a, bb, c, x[k + 13], 12, -40341101); c = ff(c, d, a, bb, x[k + 14], 17, -1502002290); bb = ff(bb, c, d, a, x[k + 15], 22, 1236535329);
        a = gg(a, bb, c, d, x[k + 1], 5, -165796510); d = gg(d, a, bb, c, x[k + 6], 9, -1069501632); c = gg(c, d, a, bb, x[k + 11], 14, 643717713); bb = gg(bb, c, d, a, x[k], 20, -373897302);
        a = gg(a, bb, c, d, x[k + 5], 5, -701558691); d = gg(d, a, bb, c, x[k + 10], 9, 38016083); c = gg(c, d, a, bb, x[k + 15], 14, -660478335); bb = gg(bb, c, d, a, x[k + 4], 20, -405537848);
        a = gg(a, bb, c, d, x[k + 9], 5, 568446438); d = gg(d, a, bb, c, x[k + 14], 9, -1019803690); c = gg(c, d, a, bb, x[k + 3], 14, -187363961); bb = gg(bb, c, d, a, x[k + 8], 20, 1163531501);
        a = gg(a, bb, c, d, x[k + 13], 5, -1444681467); d = gg(d, a, bb, c, x[k + 2], 9, -51403784); c = gg(c, d, a, bb, x[k + 7], 14, 1735328473); bb = gg(bb, c, d, a, x[k + 12], 20, -1926607734);
        a = hh(a, bb, c, d, x[k + 5], 4, -378558); d = hh(d, a, bb, c, x[k + 8], 11, -2022574463); c = hh(c, d, a, bb, x[k + 11], 16, 1839030562); bb = hh(bb, c, d, a, x[k + 14], 23, -35309556);
        a = hh(a, bb, c, d, x[k + 1], 4, -1530992060); d = hh(d, a, bb, c, x[k + 4], 11, 1272893353); c = hh(c, d, a, bb, x[k + 7], 16, -155497632); bb = hh(bb, c, d, a, x[k + 10], 23, -1094730640);
        a = hh(a, bb, c, d, x[k + 13], 4, 681279174); d = hh(d, a, bb, c, x[k], 11, -358537222); c = hh(c, d, a, bb, x[k + 3], 16, -722521979); bb = hh(bb, c, d, a, x[k + 6], 23, 76029189);
        a = hh(a, bb, c, d, x[k + 9], 4, -640364487); d = hh(d, a, bb, c, x[k + 12], 11, -421815835); c = hh(c, d, a, bb, x[k + 15], 16, 530742520); bb = hh(bb, c, d, a, x[k + 2], 23, -995338651);
        a = ii(a, bb, c, d, x[k], 6, -198630844); d = ii(d, a, bb, c, x[k + 7], 10, 1126891415); c = ii(c, d, a, bb, x[k + 14], 15, -1416354905); bb = ii(bb, c, d, a, x[k + 5], 21, -57434055);
        a = ii(a, bb, c, d, x[k + 12], 6, 1700485571); d = ii(d, a, bb, c, x[k + 3], 10, -1894986606); c = ii(c, d, a, bb, x[k + 10], 15, -1051523); bb = ii(bb, c, d, a, x[k + 1], 21, -2054922799);
        a = ii(a, bb, c, d, x[k + 8], 6, 1873313359); d = ii(d, a, bb, c, x[k + 15], 10, -30611744); c = ii(c, d, a, bb, x[k + 6], 15, -1560198380); bb = ii(bb, c, d, a, x[k + 13], 21, 1309151649);
        a = ii(a, bb, c, d, x[k + 4], 6, -145523070); d = ii(d, a, bb, c, x[k + 11], 10, -1120210379); c = ii(c, d, a, bb, x[k + 2], 15, 718787259); bb = ii(bb, c, d, a, x[k + 9], 21, -343485551);
        a = au(a, oa); bb = au(bb, ob); c = au(c, oc); d = au(d, od);
    }
    return hexh(a) + hexh(bb) + hexh(c) + hexh(d);
}

// ---- 指令构造（node 可断言字段）----
// ═══════ 【公共底座·指令构造区】开始 ═══════（A/B 指令混排：造dir/thb/orig/造pull=浏览器A；造pick/lib/mirror/check/sync/params/run/stop/tasks/get/del/thbNeed=FaceFusion B；拆分时各取各的）
function 造hello(n) { return { t: "hello", n: n }; }
function 造dir(p) { return { t: "dir", p: String(p || "") }; }
function 造thb(p) { return { t: "thb", p: String(p || "") }; }
function 造orig(p, f) { return { t: "orig", p: String(p || ""), f: String(f || "") }; }
function 造pick(kind, p, f, on) { return { t: "pick", kind: kind, p: String(p || ""), f: String(f || ""), on: !!on }; }
function 造lib() { return { t: "lib" }; }
// ---- 进度刷新指令（v1.61：手机主动问电脑端当前任务进展）----
function 造stat() { return { t: "stat" }; }
// ---- cfg 指令（电脑端配置；服务端分发只认 t 字段，op=get/set）----
function 造cfgGet() { return { t: "cfg", op: "get" }; }
function 造cfgSet(频道, ws4, ws5) {
    var o = { t: "cfg", op: "set" };
    if (频道) o["频道"] = String(频道);
    if (ws4) o.ws4 = String(ws4);
    if (ws5) o.ws5 = String(ws5);
    return o;
}
// ---- 遥控指令（v1.62：拉参数/发起任务/停止；服务端只认 t 字段）----
// v1.70：带 全量:1 → 服务端回全量参数（含组名）；默认回核心白名单
function 造paramsGet(全量) {
    return 全量 ? { t: "params", op: "get", 全量: 1 } : { t: "params", op: "get" };
}
// v1.64：run 只发参数——两栏不传（电脑端用自己当前勾选）
function 造run(参数) {
    return { t: "run", "参数": (参数 || {}) };
}
function 造stop() { return { t: "stop" }; }
// v1.64：拉电脑端任务卡镜像（回执 st{ok,镜像} / 广播 {t:"mirror",镜像}）
function 造mirror() { return { t: "mirror" }; }
// ---- v1.66 R2 中转指令（与电脑端 手机服务.pyw v1.5+ 协议钉死）----
var R2总前缀 = "FaceFusion中转";
var 手机上传前缀 = "手机上传";        // 手机传素材的对象键前缀（R2总前缀下）
var 成品前缀 = "成品";                // get 取回成品的对象键前缀（R2总前缀下）
// 切勾选（≠pick！pick是进出池子，check只动勾选=建卡/撤卡；勾选态随镜像自动回）
function 造check(kind, p, f, on) { return { t: "check", kind: kind, p: String(p || ""), f: String(f || ""), on: !!on }; }
// v1.70：整池全选/全撤（服务端写 check_all 指令，主界面逐项建/撤任务卡）
// v1.70 造checkAll：v1.75 起手机端不再调用（全选改本地置位+sync 全量同步，checkall 帧退役）；
// 函数保留只为协议文档对齐与旧版兼容存档，勿在选区路径上恢复调用。
function 造checkAll(kind, on) { return { t: "checkall", kind: String(kind || ""), on: !!on }; }
// ---- v1.75 选区本地优先+一口气同步 ----
// 纯函数：sync 指令（node 可断言）——全量口径（当前勾选全集，不是 diff）：
//   {t:"sync", sel:{ref:[勾选全量路径...], tgt:[...]}}；路径沿用 pick 的 p|f 拼法（正斜杠 join，电脑端 normpath 还原）
function 造syncSel(sel) {
    return { t: "sync", sel: { ref: (sel && sel.ref) || [], tgt: (sel && sel.tgt) || [] } };
}
// 纯函数：镜像列 → 勾选项全量路径（node 可断言）——电脑端原路径优先，缺了 joinPath(p,f) 兜底
function 勾选路径s(列) {
    var 出 = [];
    for (var i = 0; i < (列 || []).length; i++) {
        var it = 列[i];
        if (!it || !it.勾选) continue;
        出.push(it.路径 || joinPath(it.p, it.f));
    }
    return 出;
}
// 防抖调度：任何选区操作后启动/重置 1.5 秒定时器，静默到期一口气发 syncSel；期间新操作重置计时
var 同步定时 = null;
var 同步排队 = false;         // 有未发出的本地选区变更（防抖窗口内）
var 同步在途刻 = 0;           // 已发出 sync 的时刻（0=无在途）；回执/err/20秒超时三处清算
var 同步已重试 = false;       // 本次在途失败后是否已重排过一次（按令只重排一次）
var 同步超时定时 = null;
function 排同步() {
    同步排队 = true;
    if (同步定时) clearTimeout(同步定时);
    同步定时 = setTimeout(发同步, 1500);
}
function 勾选快照() {
    return { ref: 勾选路径s(镜像.参考图), tgt: 勾选路径s(镜像.目标) };
}
// 静默到期：一口气把当前勾选全集发电脑（顺序保证：run/stop 前走 强发前冲同步 先冲这帧）
function 发同步() {
    同步定时 = null;
    if (!同步排队) return;
    同步排队 = false;
    if (!握手完成) { 同步排队 = true; return; }   // 没握手先挂着，标记握手/重排时机补发
    if (!发指令(造syncSel(勾选快照()))) {
        同步排队 = true;                          // 没发出去（WS 未连）→ 留队等下次时机
        return;
    }
    同步在途刻 = Date.now();
    同步已重试 = false;
    if (同步超时定时) clearTimeout(同步超时定时);
    同步超时定时 = setTimeout(function () {
        同步超时定时 = null;
        if (同步在途刻 && Date.now() - 同步在途刻 >= 20000) {
            同步在途刻 = 0;
            顶条长闪("同步电脑失败，稍后重试", 6000);
            记日志("sync 超时（20秒无回执）");
            if (!同步已重试) { 同步已重试 = true; 排同步(); }   // 按令重排一次
        }
    }, 20500);
}
// 强指令（run/stop）发出前：定时器挂着就 clearTimeout 并立即补发 sync 再发原指令（保证顺序）
function 强发前冲同步() {
    if (同步定时) { clearTimeout(同步定时); 同步定时 = null; }
    if (同步排队) {
        同步排队 = false;
        if (!发指令(造syncSel(勾选快照()))) return false;   // 冲失败=电脑拿到的是旧勾选，不许发强指令
        同步在途刻 = Date.now();
        同步已重试 = false;
        记日志("强指令前冲同步（保顺序）");
    }
    return true;
}
// v1.70：全选池动作（v1.75 重做：本地循环置位+渲染一次，零联网零 checkall 帧；
// 勾选全集由 防抖 sync 一口气同步电脑）
function 全选池(kind, on) {
    var 名 = kind === "ref" ? "参考图" : "目标";
    var 列 = (kind === "ref") ? 镜像.参考图 : 镜像.目标;
    var 新值 = on ? 1 : 0, 变 = 0;
    for (var i = 0; i < 列.length; i++) {
        var it = 列[i];
        if (!it) continue;
        if ((it.勾选 ? 1 : 0) !== 新值) { it.勾选 = 新值; 变++; }
    }
    if (!变) { 顶条闪(名 + (on ? "本来就是全选" : "本来就没有勾选")); return; }
    最近勾翻 = null;                              // 批量操作不走 v1.73 单笔回滚
    同步库自镜像();
    画镜像区();
    更新计数();
    顶条闪(名 + (on ? "已全选（" : "已全撤（") + 变 + " 项），稍后自动同步电脑");
    记日志("全选池(本地) " + kind + " " + (on ? "全选" : "全撤") + " " + 变 + " 项");
    排同步();
}
// 成品清单（回 st{ok,任务s:[{批次,时间,文件:[{名,路径,大小,时间}]}],截断}）
function 造tasks() { return { t: "tasks" }; }
// 取回成品（回 受理 st{ok,阶段:'受理'} + 完成 st{ok,阶段:'完成',键:'FaceFusion中转/成品/<时刻>_<名>',大小}）
function 造get(路径) { return { t: "get", 路径: String(路径 || "") }; }
// 删云端中转件（成品下载完必发；只许 成品/ 与 手机上传/ 前缀）
function 造del(键) { return { t: "del", 键: String(键 || "") }; }
// 手机素材上传登记（PUT R2 成功后发；回 受理 + 完成 st{ok,阶段:'完成',路径,名,大小,键}）
// v1.76：第三参 名 可选——批量上传时对象键带序号防重名，池内登记名用干净原名（电脑端 pull 本就收 名 字段）
function 造pull(键, 类, 名) {
    var o = { t: "pull", 键: String(键 || ""), 类: String(类 || "") };
    if (名) o["名"] = String(名);
    return o;
}
// ---- v1.67 编号对账缩略 ----
// slim 对证：只回 编号+路径+mtime+名+视频+勾选，不带缩略b64（省流两步走第一步）
function 造mirrorSlim() { return { t: "mirror", slim: 1 }; }
// 缺号拉取：单批≤30个编号；回 thb{kind,items:[{编号,图}]}（复用 thb 通道分段发送）
function 造thbNeed(kind, ids) { return { t: "thb_need", kind: String(kind || ""), ids: (ids || []).slice(0, 30) }; }
// 纯函数：缩略落盘缓存路径（node 可断言）——痕迹目录下 缩略缓存/<编号>.png
// ═══════ 【公共底座·缩略缓存编号对账】开始 ═══════（编号=md5(路径|mtime|size)[:16]；素材池与成品格共用，拆分时两边各带）
var 缩略缓存目录 = "/storage/emulated/0/脚本/痕迹/软件痕迹/FF选图助手/缩略缓存";
var 镜像缓存文件 = "/storage/emulated/0/脚本/痕迹/软件痕迹/FF选图助手/镜像缓存.json";
function 缩略缓存路径(编号) { return 缩略缓存目录 + "/" + String(编号 || "") + ".png"; }
// 纯函数：对账缺号（node 可断言）——列=[{编号,...}]，有图集=Set/对象（编号→有图）
//   返回 {缺号:[编号...]（≤上限）, 命中:n, 总数:n}；没有编号的项按路径兜底
function 对账缺号(列, 有图集, 上限) {
    上限 = 上限 || 90;                     // 72+8 全量兜顶
    var 缺号 = [], 命中 = 0;
    for (var i = 0; i < 列.length; i++) {
        var it = 列[i];
        var id = String(it && it.编号 || "");
        if (!id) { continue; }
        if (有图集 && 有图集[id]) { 命中++; continue; }
        if (缺号.length < 上限) 缺号.push(id);
    }
    return { 缺号: 缺号, 命中: 命中, 总数: 列.length };
}
// 纯函数：编号分批（node 可断言）——每批≤每批个（协议30）
function 编号分批(ids, 每批) {
    每批 = 每批 || 30;
    var 出 = [];
    for (var i = 0; i < ids.length; i += 每批) 出.push(ids.slice(i, i + 每批));
    return 出;
}
// 纯函数：持久化镜像缓存条目瘦身（node 可断言）——只留 编号/路径/名/视频/勾选
function 缓存条目(项) {
    return { 编号: String((项 && 项.编号) || ""), 路径: String((项 && 项.路径) || ""),
             名: String((项 && 项.名) || ""), 视频: (项 && 项.视频) ? 1 : 0,
             勾选: (项 && 项.勾选) ? 1 : 0 };
}

// ============================================================
// 二·B、R2 直传线路（v1.66；SigV4/S3 自 看图器上传助手.js:381-426 移植）
//   · 只读手机 r2_config.ini 的 [R2] 段，绝不写回；
//   · 上传=单对象整 PUT（对象键 FaceFusion中转/手机上传/<时刻戳>_<名>），
//     流式 SHA256 + 流式写体，不整读进内存；下载同口径流式落盘；
//   · 电脑端 pull/tasks/get/del 四指令管登记/取回/清理，手机只管传与下。
// ============================================================
// ═══════ 【公共底座·R2 SigV4 基础件】开始 ═══════（签名/流式上传下载删除；浏览器A直传+FaceFusion B成品取回共用，两边各带）
var S3用户代理 = "rclone/v1.74.0";       // R2 网关强制校验 UA
var R2配置路径 = ["/storage/emulated/0/脚本/r2_config.ini",
                  "/storage/emulated/0/r2_config.ini"];
var R2凭据缓存 = null;

function 读INI(路径) {
    var 文本 = "";
    try { if (files.exists(路径)) 文本 = String(files.read(路径)); } catch (e) { return null; }
    文本 = 文本.replace(/^\uFEFF/, "");
    if (!文本) return null;
    var 段表 = {}, 当前 = "", 行们 = 文本.split(/\r?\n/);
    for (var i = 0; i < 行们.length; i++) {
        var s = String(行们[i]).replace(/^\s+|\s+$/g, "");
        if (!s || s.charAt(0) === "#" || s.charAt(0) === ";") continue;
        var m = s.match(/^\[(.+?)\]$/);
        if (m) { 当前 = m[1].replace(/^\s+|\s+$/g, ""); if (!段表[当前]) 段表[当前] = {}; continue; }
        var k = s.indexOf("=");
        if (k <= 0 || !当前) continue;
        段表[当前][s.substring(0, k).replace(/^\s+|\s+$/g, "")] =
            s.substring(k + 1).replace(/^\s+|\s+$/g, "");
    }
    return 段表;
}
// R2 凭据：缺关键项返回 null（调用方据此提示不可用）
function 取R2凭据() {
    if (R2凭据缓存) return R2凭据缓存;
    var ini = null;
    for (var i = 0; i < R2配置路径.length; i++) { ini = 读INI(R2配置路径[i]); if (ini) break; }
    var s = (ini && ini["R2"]) ? ini["R2"] : {};
    var 取 = function (名们) {
        for (var j = 0; j < 名们.length; j++) if (s[名们[j]]) return String(s[名们[j]]);
        return "";
    };
    var 桶 = 取(["bucket_name", "bucket"]) || "fox";
    var ak = 取(["access_key", "access_key_id"]);
    var sk = 取(["secret_key", "secret_access_key"]);
    var 端点 = (取(["endpoint_url", "endpoint"]) || "").replace(/\/+$/, "");
    var 区域 = 取(["region"]) || "us-east-1";
    if (!(ak && sk && 端点 && 桶)) return null;
    R2凭据缓存 = { 桶: 桶, ak: ak, sk: sk, 基址: 端点,
                   主机: 端点.replace(/^https?:\/\//i, ""), 区域: 区域 };
    return R2凭据缓存;
}
function 十六(字节) {
    var sb = "";
    for (var i = 0; i < 字节.length; i++) {
        var v = (字节[i] & 0xff).toString(16);
        if (v.length < 2) v = "0" + v;
        sb += v;
    }
    return sb;
}
function HMAC字节(密钥, 数据) {
    var mac = javax.crypto.Mac.getInstance("HmacSHA256");
    mac.init(new javax.crypto.spec.SecretKeySpec(密钥, "HmacSHA256"));
    return mac.doFinal(数据);
}
// RFC3986 严格编码（除 A-Za-z0-9-_.~ 全转义；路径保留 /）
function 严格编码(s, 保斜杠) {
    var b = utf8字节(String(s)), 出 = "";
    for (var i = 0; i < b.length; i++) {
        var c = b[i] & 0xff, ch = String.fromCharCode(c);
        if ((c >= 48 && c <= 57) || (c >= 65 && c <= 90) || (c >= 97 && c <= 122) ||
            ch === "-" || ch === "_" || ch === "." || ch === "~" || (保斜杠 && ch === "/")) 出 += ch;
        else { var h = c.toString(16).toUpperCase(); 出 += "%" + (h.length < 2 ? "0" + h : h); }
    }
    return 出;
}
function 字节数组SHA256(字节) {
    var md = java.security.MessageDigest.getInstance("SHA-256");
    md.update(字节);
    return md.digest();
}
// 文件 SHA256（流式，8MB 缓冲，不整读内存）
function 文件SHA256(本地) {
    var md = java.security.MessageDigest.getInstance("SHA-256");
    var fis = new java.io.FileInputStream(本地);
    try {
        var buf = java.lang.reflect.Array.newInstance(java.lang.Byte.TYPE, 8 * 1024 * 1024);
        for (;;) {
            var n = fis.read(buf);
            if (n < 0) break;
            if (n > 0) md.update(buf, 0, n);
        }
    } finally { try { fis.close(); } catch (e) {} }
    return 十六(md.digest());
}
function 裸HTTP(方法, url, 头, 体字节) {
    var 连 = null;
    try {
        连 = new java.net.URL(url).openConnection();
        连.setRequestMethod(方法);
        连.setConnectTimeout(20000);
        连.setReadTimeout(300000);
        连.setDoInput(true);
        if (体字节) 连.setDoOutput(true);
        try { 连.setRequestProperty("User-Agent", S3用户代理); } catch (e) {}
        for (var k in 头) {
            if (String(k).toLowerCase() === "host") continue;
            连.setRequestProperty(k, String(头[k]));
        }
        if (体字节) {
            连.setFixedLengthStreamingMode(体字节.length);
            var os = 连.getOutputStream();
            try { os.write(体字节); os.flush(); } finally { try { os.close(); } catch (e) {} }
        }
        var 码 = 连.getResponseCode();
        var 流 = (码 >= 200 && 码 < 300) ? 连.getInputStream() : 连.getErrorStream();
        var 包 = new java.io.ByteArrayOutputStream();
        var buf = java.lang.reflect.Array.newInstance(java.lang.Byte.TYPE, 64 * 1024);
        if (流) { try { var n; while ((n = 流.read(buf)) > 0) 包.write(buf, 0, n); } finally { try { 流.close(); } catch (e2) {} } }
        var 体 = 包.toByteArray();
        return { 码: 码, 体: 体, 文: String(new java.lang.String(体, "UTF-8")) };
    } finally { try { if (连) 连.disconnect(); } catch (e) {} }
}
// 一次带 SigV4 签名的 S3 请求（载荷SHA 由调用方给好：小体算字节、文件流式算）
function S3签名请求(凭据, 方法, 对象键, 体字节, 载荷SHA, 响应落盘) {
    var 载荷SHA实 = 载荷SHA || (体字节 ? 十六(字节数组SHA256(体字节))
                                    : "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
    var 格式 = new java.text.SimpleDateFormat("yyyyMMdd'T'HHmmss'Z'");
    格式.setTimeZone(java.util.TimeZone.getTimeZone("UTC"));
    var 时刻 = 格式.format(new java.util.Date());
    var 日 = 时刻.substring(0, 8);
    var 键 = String(对象键 || "").replace(/\\/g, "/").replace(/^\/+/, "");
    var 路径 = "/" + 严格编码(键, true);          // R2 虚拟主机式：host=桶.主机
    var 主机 = 凭据.桶 + "." + 凭据.主机;
    var 请求基址 = 凭据.基址.replace(/^(https?):\/\//i, "$1://" + 凭据.桶 + ".");
    var 头表 = { "host": 主机, "x-amz-content-sha256": 载荷SHA实, "x-amz-date": 时刻 };
    var 名表 = [];
    for (var n in 头表) 名表.push(n);
    名表.sort();
    var 规范头 = "";
    for (var j = 0; j < 名表.length; j++)
        规范头 += 名表[j] + ":" + String(头表[名表[j]]).replace(/^\s+|\s+$/g, "") + "\n";
    var 签名头 = 名表.join(";");
    var 待签 = "AWS4-HMAC-SHA256\n" + 时刻 + "\n" + 日 + "/" + 凭据.区域 + "/s3/aws4_request\n" +
               十六(字节数组SHA256(utf8字节(方法 + "\n" + 路径 + "\n" + "\n" + 规范头 + "\n" +
                                签名头 + "\n" + 载荷SHA实)));
    var k = HMAC字节(utf8字节("AWS4" + 凭据.sk), utf8字节(日));
    k = HMAC字节(k, utf8字节(凭据.区域));
    k = HMAC字节(k, utf8字节("s3"));
    k = HMAC字节(k, utf8字节("aws4_request"));
    头表["Authorization"] = "AWS4-HMAC-SHA256 Credential=" + 凭据.ak + "/" + 日 + "/" +
        凭据.区域 + "/s3/aws4_request, SignedHeaders=" + 签名头 + ", Signature=" +
        十六(HMAC字节(k, utf8字节(待签)));
    // 响应落盘模式（GET 成品）：流式写文件，返回 {码,落盘}
    if (响应落盘) {
        var 连 = null;
        try {
            连 = new java.net.URL(请求基址 + 路径).openConnection();
            连.setRequestMethod(方法);
            连.setConnectTimeout(20000);
            连.setReadTimeout(600000);
            try { 连.setRequestProperty("User-Agent", S3用户代理); } catch (e0) {}
            for (var h in 头表) {
                if (String(h).toLowerCase() === "host") continue;
                连.setRequestProperty(h, String(头表[h]));
            }
            var 码 = 连.getResponseCode();
            if (码 < 200 || 码 >= 300) {
                var 错流 = 连.getErrorStream();
                var 错文 = "";
                if (错流) { try { 错文 = String(new java.lang.String(裸读尽(错流), "UTF-8")); } catch (e1) {} }
                return { 码: 码, 错: 错文.substring(0, 400) };
            }
            var ins = 连.getInputStream();
            var fos = new java.io.FileOutputStream(响应落盘);
            var b2 = java.lang.reflect.Array.newInstance(java.lang.Byte.TYPE, 64 * 1024);
            var 总 = 0;
            try { var n2; while ((n2 = ins.read(b2)) > 0) { fos.write(b2, 0, n2); 总 += n2; } }
            finally { try { fos.close(); } catch (e2) {} try { ins.close(); } catch (e3) {} }
            return { 码: 码, 落盘: 响应落盘, 大小: 总 };
        } finally { try { if (连) 连.disconnect(); } catch (e4) {} }
    }
    return 裸HTTP(方法, 请求基址 + 路径, 头表, 体字节 || null);
}
function 裸读尽(流) {
    var 包 = new java.io.ByteArrayOutputStream();
    var buf = java.lang.reflect.Array.newInstance(java.lang.Byte.TYPE, 64 * 1024);
    try { var n; while ((n = 流.read(buf)) > 0) 包.write(buf, 0, n); } finally { try { 流.close(); } catch (e) {} }
    return 包.toByteArray();
}
// 整文件流式 PUT 到 R2（对象键任意前缀下）；成功 return {ok:1,大小}，失败 {ok:0,err}
// v1.76：第三参 进度回调(已传字节,总字节) 可选——1MB 分片流式写，每写一片报一次进度（线上协议不变）
function R2整文件PUT(本地, 对象键, 进度回调) {
    var 凭据 = 取R2凭据();
    if (!凭据) return { ok: 0, err: "手机未找到 R2 凭据（r2_config.ini [R2]）" };
    if (!files.exists(本地)) return { ok: 0, err: "本地文件不存在：" + 本地 };
    var 大小 = new java.io.File(本地).length();
    var sha = 文件SHA256(本地);
    var fis = new java.io.FileInputStream(本地);
    try {
        var 格式 = new java.text.SimpleDateFormat("yyyyMMdd'T'HHmmss'Z'");
        格式.setTimeZone(java.util.TimeZone.getTimeZone("UTC"));
        var 时刻 = 格式.format(new java.util.Date());
        var 日 = 时刻.substring(0, 8);
        var 键 = String(对象键 || "").replace(/\\/g, "/").replace(/^\/+/, "");
        var 路径 = "/" + 严格编码(键, true);
        var 主机 = 凭据.桶 + "." + 凭据.主机;
        var 头表 = { "host": 主机, "x-amz-content-sha256": sha, "x-amz-date": 时刻 };
        var 名表 = [];
        for (var n in 头表) 名表.push(n);
        名表.sort();
        var 规范头 = "";
        for (var j = 0; j < 名表.length; j++)
            规范头 += 名表[j] + ":" + String(头表[名表[j]]).replace(/^\s+|\s+$/g, "") + "\n";
        var 签名头 = 名表.join(";");
        var 待签 = "AWS4-HMAC-SHA256\n" + 时刻 + "\n" + 日 + "/" + 凭据.区域 + "/s3/aws4_request\n" +
                   十六(字节数组SHA256(utf8字节("PUT\n" + 路径 + "\n" + "\n" + 规范头 + "\n" +
                                    签名头 + "\n" + sha)));
        var k = HMAC字节(utf8字节("AWS4" + 凭据.sk), utf8字节(日));
        k = HMAC字节(k, utf8字节(凭据.区域));
        k = HMAC字节(k, utf8字节("s3"));
        k = HMAC字节(k, utf8字节("aws4_request"));
        头表["Authorization"] = "AWS4-HMAC-SHA256 Credential=" + 凭据.ak + "/" + 日 + "/" +
            凭据.区域 + "/s3/aws4_request, SignedHeaders=" + 签名头 + ", Signature=" +
            十六(HMAC字节(k, utf8字节(待签)));
        var url = 凭据.基址.replace(/^(https?):\/\//i, "$1://" + 凭据.桶 + ".") + 路径;
        var 连 = new java.net.URL(url).openConnection();
        try {
            连.setRequestMethod("PUT");
            连.setConnectTimeout(20000);
            连.setReadTimeout(600000);
            连.setDoOutput(true);
            连.setFixedLengthStreamingMode(大小);
            try { 连.setRequestProperty("User-Agent", S3用户代理); } catch (e0) {}
            for (var h in 头表) {
                if (String(h).toLowerCase() === "host") continue;
                连.setRequestProperty(h, String(头表[h]));
            }
            var os = 连.getOutputStream();
            var buf = java.lang.reflect.Array.newInstance(java.lang.Byte.TYPE, 1024 * 1024);
            var 已传 = 0;
            try {
                var n2;
                while ((n2 = fis.read(buf)) > 0) {
                    os.write(buf, 0, n2);
                    已传 += n2;                                 // v1.76：1MB 分片写，每片报进度
                    if (进度回调) { try { 进度回调(已传, 大小); } catch (e6) {} }
                }
                os.flush();
            }
            finally { try { os.close(); } catch (e2) {} }
            var 码 = 连.getResponseCode();
            if (码 >= 200 && 码 < 300) return { ok: 1, 大小: 大小 };
            var 错 = "";
            try { 错 = String(new java.lang.String(裸读尽(连.getErrorStream()), "UTF-8")); } catch (e3) {}
            return { ok: 0, err: "HTTP " + 码 + " " + 错.substring(0, 300) };
        } finally { try { 连.disconnect(); } catch (e4) {} }
    } finally { try { fis.close(); } catch (e5) {} }
}
// v1.76：直传+失败自动重试一次（间隔1.2s；重试从头重传本件——pull 端 boto3 整件下载，
// 单对象形态不变，做不到真·断点续传；首传带进度回调，重试不带防顶条乱跳）
function R2直传重试(本地, 对象键, 进度回调) {
    var r = null;
    for (var 次 = 0; 次 < 2; 次++) {
        r = R2整文件PUT(本地, 对象键, 次 === 0 ? 进度回调 : null);
        if (r.ok) return r;
        if (次 === 0) { try { java.lang.Thread.sleep(1200); } catch (e0) {} }
    }
    return r;
}
// R2 GET 对象流式落盘；成功 {ok:1,大小}，失败 {ok:0,err}
function R2对象GET(对象键, 落盘路径) {
    var 凭据 = 取R2凭据();
    if (!凭据) return { ok: 0, err: "手机未找到 R2 凭据（r2_config.ini [R2]）" };
    var r = S3签名请求(凭据, "GET", 对象键, null, null, 落盘路径);
    if (r.码 >= 200 && r.码 < 300) return { ok: 1, 大小: r.大小, 落盘: r.落盘 };
    try { if (files.exists(落盘路径)) files.remove(落盘路径); } catch (e) {}
    return { ok: 0, err: "HTTP " + r.码 + " " + (r.错 || "") };
}
// R2 DELETE 对象
function R2对象DEL(对象键) {
    var 凭据 = 取R2凭据();
    if (!凭据) return { ok: 0, err: "手机未找到 R2 凭据" };
    var r = S3签名请求(凭据, "DELETE", 对象键, null, null, null);
    return (r.码 >= 200 && r.码 < 300) ? { ok: 1 } : { ok: 0, err: "HTTP " + r.码 };
}

// ============================================================
// 二、WS 双线（WS4主 / WS5备，各一条 OkHttp 连接，断线各自退避重连）
// ============================================================
// ═══════ 【公共底座·WS双线+FOX收发+总调度】开始 ═══════（WS4/WS5 连接、处理消息总调度；拆分时两边各带，帧分支按区裁剪）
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
        发指令(造mirrorSlim());       // v1.67：握手成功先发 slim 对证（省流两步走），缺号由收镜像自动补拉
        if (当前页 === "in") 发指令(造paramsGet());   // 启动时就在输入页：握手一成补拉参数（进页那次发早了还没连上）
        要目录(当前目录);
        if (同步排队) {               // v1.75：握手前积压的本地选区操作，握手一成尽快冲出去
            if (同步定时) clearTimeout(同步定时);
            同步定时 = setTimeout(发同步, 300);
        }
    }
    更新点();
}
// 纯函数：电脑在线三态（node 可断言）——任一线握手成功=在线；两线全断=离线；有连接未握手=连接中
function 电脑在线态(w4握手, w4连着, w5握手, w5连着) {
    if (w4握手 || w5握手) return "在线";
    return (w4连着 || w5连着) ? "连接中" : "离线";
}
function 更新电脑指示() {
    var 态 = 电脑在线态(线表.ws4.acked, (线表.ws4.就绪 || 线表.ws4.正在连),
                       线表.ws5.acked, (线表.ws5.就绪 || 线表.ws5.正在连));
    界面跑(function () {
        try {
            if (态 === "在线") {
                ui.pcStat.setText("电脑：●在线");
                ui.pcStat.setTextColor(android.graphics.Color.parseColor("#FF4CAF50"));
            } else if (态 === "连接中") {
                ui.pcStat.setText("电脑：○离线·连接中");
                ui.pcStat.setTextColor(android.graphics.Color.parseColor("#FFFFB300"));
            } else {
                ui.pcStat.setText("电脑：○离线");
                ui.pcStat.setTextColor(android.graphics.Color.parseColor("#FF8A8F98"));
            }
        } catch (e) {}
    });
}
function 更新点() {
    更新电脑指示();   // v1.69：电脑在线指示随线路状态一起刷（握手/断线/重连三处都过这里）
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
                清全部等待("电脑线路断开，正在重连…");   // v1.68：等回执的按钮立刻恢复，别让用户干等
                更新点();
                排重连(名);
            },
            onFailure: function (ws, t, resp) {
                if (代 !== 线.代) return;
                线.就绪 = false; 线.正在连 = false; 线.连 = null; 线.acked = false; 线.nonce = null;
                记日志("WS" + (名 === "ws4" ? "4" : "5") + " 失败：" + t);
                清全部等待("电脑线路断开，正在重连…");   // v1.68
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
    try { o = JSON.parse(正文); } catch (e) { 记日志("JSON解析失败 len=" + 正文.length + "：" + e); return; }
    if (!o || typeof o !== "object") return;
    // v1.63 致命修复：回包处理全在 OkHttp WS 线程，直接摸 UI 会被安卓
    // CalledFromWrongThreadException 拒掉（日志「弹窗行构建异常」实锤），
    // 目录/素材库/参数/进度从此全都画不出来。统一经 界面跑 搬回 UI 线程。
    界面跑(function () {
        try { 处理消息(o, 线名); }
        catch (e) { 记日志("消息处理异常 t=" + (o && o.t) + "：" + e); }
    });
}
function 处理消息(m, 线名) {
    回执清等待(m);      // v1.68：任何电脑帧先过等待状态机（对应指令的按钮即恢复）
    if (m && (m.ok === 0 || m.v === "err")) 清全部等待();   // 电脑明确报错=有回应：全部恢复按钮，错误话术由下方分支长显
    var t = String(m.t || m.cmd || "");          // cfg 协议走 cmd:"st"，握手等走 t:"st"，两者都认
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
        if (m.cfg != null && typeof m.cfg === "object") { 展示电脑配置(m.cfg); return; }   // cfg get 回执
        if (m["状态"] != null && typeof m["状态"] === "object") {                         // stat 主动刷新回执：回包带"状态"字段→同 prog 的UI更新（v1.61）
            收进度(m["状态"]);
            顶条闪("进度已刷新");
            return;
        }
        if (m["镜像"] != null && typeof m["镜像"] === "object") { 收镜像(m); return; }   // v1.64 mirror 请求回执 st{ok,镜像}：只更新UI，绝不回帧（省流）
        if (m.sync != null && m.ok === 1) {   // v1.75 sync 回执：只记日志+顶条轻提示，禁止触发重渲染
            同步在途刻 = 0;
            同步已重试 = false;
            if (同步超时定时) { clearTimeout(同步超时定时); 同步超时定时 = null; }
            顶条闪("已同步电脑");
            记日志("sync 回执：电脑已落盘（改 " + (m.改 != null ? m.改 : "?") + " 项）");
            return;
        }
        if (m["任务s"] != null && typeof m["任务s"] === "object") { 收成品清单(m); return; }   // v1.66 tasks 回执
        if (m["阶段"] === "受理") { 顶条闪("电脑已受理，处理中…"); return; }                   // v1.66 pull/get 受理帧
        if (m["阶段"] === "完成" && m["键"]) { 收成品键(m); return; }                           // v1.66 get 终帧（云端键就绪）
        if (m["阶段"] === "完成" && (m.kind === "ref" || m.kind === "tgt")) { 顶条闪("素材已入电脑池子：" + 路名(String(m["路径"] || ""))); return; }   // v1.66 pull 终帧
        if (m.ok === 1 && m.on != null && (m.kind === "ref" || m.kind === "tgt")) { /* v1.73：check 成功回执静默（本地即时反馈已给足，镜像广播随后覆盖真值） */ return; }
        var 回类 = st回执判别(m, Date.now() - 停止等刻);   // v1.62：参数数组/批次/stop文本 三类新回执判别
        if (回类 === "参数") { 收参数(m); return; }
        if (回类 === "run") { 顶条闪("任务已发起 批次 " + String(m["批次"])); return; }
        if (回类 === "stop") { 停止等刻 = 0; 顶条闪(String(m["文本"] || "已停止")); return; }
        if (m.ok === 1) {
            if (typeof m.ref === "number" || typeof m.tgt === "number") {  // pick 回执：更新计数
                if (typeof m.ref === "number") 计数参 = m.ref;
                if (typeof m.tgt === "number") 计数目 = m.tgt;
                更新计数();
                return;
            }
            if (cfg等 === "set" && Date.now() - cfg等刻 < 20000) {          // cfg set 回执
                cfg等 = null;
                顶条闪("电脑端配置已保存（改完线路后两端须一致）");
                return;
            }
            return;
        }
        if (m.ok === 0 || m.v === "err") {
            勾选失败回滚();   // v1.73/v1.75：本地即时勾选若被电脑端拒绝，15秒窗口内回滚显示
            if (同步在途刻) {   // v1.75：sync 失败 → 顶条提示+按令重排一次
                同步在途刻 = 0;
                if (同步超时定时) { clearTimeout(同步超时定时); 同步超时定时 = null; }
                顶条长闪("同步电脑失败，稍后重试", 6000);
                记日志("sync err 回执：" + String(m.err || m.msg || "") + "，重排");
                if (!同步已重试) { 同步已重试 = true; 排同步(); }
            } else {
                顶条闪("电脑：" + String(m.err || m.msg || "操作失败"));
            }
            return;
        }
        return;
    }
    if (t === "lib") { 存库(m); return; }
    if (t === "mirror") { 收镜像(m); return; }   // v1.64：电脑GUI任务卡一变就推的广播——只更新UI，绝不回帧（省流铁律防自乒乓）
    if (t === "prog") { 收进度(m); return; }   // v1.61：电脑端任务进度广播——只更新UI，绝不回帧（省流铁律防自乒乓）
    if (t === "dir") { 画目录(m); return; }
    if (t === "thb") {
        if (m.kind && Array.isArray(m.items) && m.items.length && m.items[0] && m.items[0]["编号"] != null) {
            收缺号缩略(m); return;   // v1.67 编号补图帧
        }
        应用批量缩略(m); return;     // 老目录批量缩略帧
    }
    if (t === "th") { 应用单缩略(m); return; }
    if (t === "og") { 看远端图(m); return; }
}

// ---- cfg 电脑端配置（设置页第二区）----
// ═══════ 【FaceFusion部分】开始 ═══════（cfg/进度/参数/遥控run+stop/镜像选区sync+pick/成品取回批量/素材库/小眼睛；拆分=独立「FaceFusion遥控」App）
var cfg等 = null, cfg等刻 = 0;         // "get"/"set" = 已发 cfg 指令等回执
function cfg发(o, kind) {
    if (!带反馈发送(o, null, "正在跟电脑读写配置…")) return false;   // v1.68 统一反馈（cfg等窗口照旧）
    cfg等 = kind; cfg等刻 = Date.now();
    return true;
}
function 首个非空() {
    for (var i = 0; i < arguments.length; i++) {
        var v = arguments[i];
        if (v != null && v !== "") return String(v);
    }
    return "（空）";
}
function 展示电脑配置(c) {
    cfg等 = null;
    var r2 = (c && typeof c.r2 === "object" && c.r2 != null) ? c.r2 : {};
    var 文 = [
        "—— 电脑端配置（" + 现在() + " 取回）——",
        "频道：" + 首个非空(c["频道"], c.chan),
        "WS4：" + 首个非空(c.ws4),
        "WS5：" + 首个非空(c.ws5),
        "数据根：" + 首个非空(c["数据根"], c.root),
        "输出目录：" + 首个非空(c["输出目录"], c.out),   // v1.70：只读展示，电脑GUI才能改
        "版本：" + 首个非空(c["版本"], c.ver),
        "R2桶：" + 首个非空(r2["桶"], r2.bucket),
        "R2前缀：" + 首个非空(r2["前缀"], r2.prefix),
        "R2凭据：" + 首个非空(r2["凭据"], r2.cred)
    ].join("\n");
    界面跑(function () {
        try { ui.cfgText.setText(文); } catch (e) {}
    });
    顶条闪("已取到电脑端配置");
}
function 看电脑配置() {
    if (!握手完成) { 顶条闪("还没跟电脑端握手，稍候再点"); return; }
    cfg发(造cfgGet(), "get");
}
function 发电脑配置修改() {
    var ch = "", w4 = "", w5 = "";
    try {
        ch = String(ui.cfgCh.getText() || "").trim();
        w4 = String(ui.cfgWs4.getText() || "").trim();
        w5 = String(ui.cfgWs5.getText() || "").trim();
    } catch (e) { 顶条闪("读取输入框失败：" + e); return; }
    if (!ch && !w4 && !w5) { 顶条闪("三项都留空＝没有要改的"); return; }
    if (w4 && !/^wss:\/\//.test(w4)) { 顶条闪("WS4地址须以 wss:// 开头，未发送"); return; }
    if (w5 && !/^wss:\/\//.test(w5)) { 顶条闪("WS5地址须以 wss:// 开头，未发送"); return; }
    if (!握手完成) { 顶条闪("还没跟电脑端握手，稍候再点"); return; }
    if (cfg发(造cfgSet(ch, w4, w5), "set")) 顶条闪("已发电脑端配置修改，等回执…");
}

// ============================================================
// 三B、电脑端任务进度（prog 广播 / stat 主动刷新，v1.61）
// ============================================================
var 进度态 = null;               // 最近一次 prog/st{状态} 的状态对象（选图页不可见时也只存内存）
var 进度发刻 = 0;                // 上次成功发出 stat 的时刻（60秒节流）
// 纯函数：由状态对象生成进度栏两行文本（node 可断言）
function 进度摘要(s) {
    s = (s && typeof s === "object") ? s : {};
    var 任务 = String(s["任务"] || "run");
    if (任务 === "idle") return { 横: "电脑空闲", 文: String(s["文本"] || "") };
    if (任务 === "error") return { 横: "电脑端出错：" + String(s["文本"] || "未知错误"), 文: "" };
    var 横 = String(s["阶段"] || "正在处理");
    if (s["进度"] != null) 横 += " " + Math.round(Number(s["进度"]) || 0) + "%";
    if (s["步"]) 横 += " · " + String(s["步"]);
    if (s["目标"]) 横 += " · " + String(s["目标"]);
    return { 横: 横, 文: String(s["文本"] || "") };
}
// 收 prog 帧 / st{状态} 回执统一入口：只存内存+更新UI，绝不回帧（省流铁律防自乒乓）
function 收进度(m) {
    if (!m || typeof m !== "object") return;
    进度态 = {
        任务: String(m["任务"] || ""),
        阶段: String(m["阶段"] || ""),
        进度: (m["进度"] != null && !isNaN(Number(m["进度"]))) ? Number(m["进度"]) : null,
        步: String(m["步"] || ""),
        目标: String(m["目标"] || ""),
        文本: String(m["文本"] || ""),
        时间戳: String(m["时间戳"] || ""),
        产出: Array.isArray(m["产出"]) ? m["产出"] : []    // v1.62：产出文件数组（遥控页产出区用）
    };
    更新进度栏();
}
// 渲染进度栏：v1.62 起进度栏挪到遥控页顶部（仅遥控页显示）；没拿到过进度时给引导文案
function 更新进度栏() {
    界面跑(function () {
        try {
            var 显 = (当前页 === "in");   // v1.72：进度栏归输入页
            ui.progRow.setVisibility(显 ? 0 : 8);
            if (!显) return;
            if (!进度态) {
                ui.progMain.setText("电脑任务：未获取（点「刷新进度」拉取）");
                ui.progSub.setVisibility(8);
            } else {
                var s = 进度摘要(进度态);
                ui.progMain.setText(s.横);
                ui.progSub.setText(s.文);
                ui.progSub.setVisibility(s.文 ? 0 : 8);
            }
        } catch (e) {}
        try { 画产出(); } catch (e2) {}
        try { 更新遥控钮(); } catch (e3) {}
    });
}
// 「刷新进度」按钮：发 {t:"stat"}，60秒内只发一次（now 参数留给单测 mock 时间）
function 刷新进度(now) {
    now = (now == null ? Date.now() : Number(now));
    if (now - 进度发刻 < 60000) { 顶条闪("刚刷过（60秒内只刷一次）"); return false; }
    if (!带反馈发送(造stat(), (typeof ui !== "undefined" && ui.btnProgRf) || null,
            "正在跟电脑要进度…", "进度已刷新")) return false;   // v1.68 统一反馈
    进度发刻 = now;
    return true;
}

// ============================================================
// 三C、遥控页：参数拉取渲染 + 发起/停止任务（v1.62）
// ============================================================
var 参数表 = [];                  // [{键,中文名,类型,选择,默认}]（电脑端 params 回执）
var 参数全量 = false;             // v1.70：false=核心白名单（发起用）；true=全量参数（弹层分组浏览）
var param控件表 = {};             // 键 -> {类型:"sel"/"input", 控件, 项}
var 停止等刻 = 0;                 // 最近成功发出 stop 的时刻（stop 回执按 20 秒窗口判别）
var 遥控参数 = (function () {     // 改动暂存：键=参数键，值=用户改的值；storages 持久化
    try {
        var s = String(存.get("遥控参数", "") || "");
        var o = JSON.parse(s);
        if (o && typeof o === "object") return o;
    } catch (e) {}
    return {};
})();

// 纯函数：st 回执判别（node 可断言）——参数数组/批次/stop文本 三类；都带则按此优先级；返回 null 走老分支
function st回执判别(m, 停止距今) {
    if (Array.isArray(m["参数"])) return "参数";
    if (m["批次"] != null) return "run";
    if (m["文本"] != null && 停止距今 < 20000) return "stop";
    return null;
}
// 纯函数：互斥置灰逻辑（node 可断言）——进度态.任务==="run" 时禁发起、开停止
function 遥控钮态(s) {
    var 任务 = "";
    if (s && typeof s === "object") 任务 = String(s["任务"] || s.任务 || "");
    var run = (任务 === "run");
    return { 可发起: !run, 可停止: run };
}
// 纯函数：按类型把输入文本转成协议值（node 可断言）——int/float 转 Number，list 逗号分隔成数组，str 原样
function 参数转换(类型, v) {
    类型 = String(类型 || "str");
    if (类型 === "int") { var n = parseInt(v, 10); return isNaN(n) ? String(v) : n; }
    if (类型 === "float") { var f = parseFloat(v); return isNaN(f) ? String(v) : f; }
    if (类型 === "list") {
        var parts = String(v == null ? "" : v).split(",");
        var 出 = [];
        for (var i = 0; i < parts.length; i++) { var s2 = parts[i].replace(/^\s+|\s+$/g, ""); if (s2) 出.push(s2); }
        return 出;
    }
    return String(v == null ? "" : v);
}
// 纯函数：汇总改动参数（node 可断言）——与默认相同或空串的不传，只传改过的
function 参数改动汇总(表, 取值) {
    var 出 = {};
    for (var i = 0; i < 表.length; i++) {
        var 项 = 表[i];
        var v = 取值(项);
        if (v == null || String(v).replace(/^\s+|\s+$/g, "") === "") continue;
        var 转 = 参数转换(项.类型, v);
        var 默 = 参数转换(项.类型, 项.默认);
        if (JSON.stringify(转) === JSON.stringify(默)) continue;
        出[项.键] = 转;
    }
    return 出;
}
// 纯函数：素材库一栏 → 全量路径数组（run 帧用）
function 库路径s(列) {
    var 出 = [];
    for (var i = 0; i < 列.length; i++) 出.push(String(列[i].path));
    return 出;
}
// 当前该显示的参数值：暂存优先，否则默认；list 数组转逗号串
function 参数显示值(项) {
    var v = (遥控参数[项.键] != null) ? 遥控参数[项.键] : 项.默认;
    if (Array.isArray(v)) return v.join(", ");
    return String(v == null ? "" : v);
}
// 读某项当前值：输入框读控件，选择项读暂存/默认
function 参数当前值(项) {
    var c = param控件表[项.键];
    if (c && c.类型 === "input") {
        try { return String(c.控件.getText()); } catch (e) { return 参数显示值(项); }
    }
    return 参数显示值(项);
}
// 把输入框当前值收进暂存并持久化（切页重画/收新参数/发起任务前调用，防丢输入）
function 存参数输入() {
    for (var k in param控件表) {
        var c = param控件表[k];
        if (c.类型 !== "input") continue;
        try { 遥控参数[k] = String(c.控件.getText()); } catch (e) {}
    }
    try { 存.put("遥控参数", JSON.stringify(遥控参数)); } catch (e2) {}
}
function 参数改动汇总UI() {
    存参数输入();
    return 参数改动汇总(参数表, 参数当前值);
}
// 收 params 回执：先收输入防丢 → 重建参数表 → 重画（v1.70：全量回包带 组，记 参数全量 态）
function 收参数(m) {
    var arr = Array.isArray(m["参数"]) ? m["参数"] : [];
    存参数输入();
    var 出 = [];
    for (var i = 0; i < arr.length; i++) {
        var it = arr[i];
        if (!it || typeof it !== "object" || it["键"] == null) continue;
        出.push({
            键: String(it["键"]),
            中文名: String(it["中文名"] || it["键"]),
            类型: String(it["类型"] || "str"),
            选择: Array.isArray(it["选择"]) ? it["选择"] : null,
            默认: it["默认"],
            组: String(it["组"] || "")   // v1.70：全量回包才有，核心回包为空串
        });
    }
    参数表 = 出;
    参数全量 = (m["全量"] === 1);
    画参数区();
    顶条闪("已取到电脑端参数 " + 参数表.length + " 项" + (参数全量 ? "（全量）" : ""));
}
// 纯函数：全量参数表 → 组顺序去重名单（node 可断言，v1.70 弹层分组渲染用同款口径）
function 参数组名单(表) {
    var 出 = [];
    for (var i = 0; i < 表.length; i++) {
        var g = String((表[i] && 表[i].组) || "其他");
        if (出.indexOf(g) < 0) 出.push(g);
    }
    return 出;
}
// 画参数区：紧凑列表（中文名 + 控件）；v1.70 全量态按 组 分节渲染
function 画参数区() {
    界面跑(function () {
        try { ui.rcParamList.removeAllViews(); } catch (e) {}
        param控件表 = {};
        if (!参数表.length) {
            弹窗行(ui.rcParamList, "（还没拿到电脑端参数，进页自动拉或点「重拉」）", function () {}, "#FF8A8F98");
            return;
        }
        if (参数全量) {
            var 上组 = "\u0000";   // 不存在的哨兵组名，保证第一节前必插头
            for (var i = 0; i < 参数表.length; i++) {
                try {
                    var g = String(参数表[i].组 || "其他");
                    if (g !== 上组) {
                        上组 = g;
                        参数组头(g);
                    }
                    参数行(参数表[i]);
                } catch (e) { 记日志("参数行异常：" + e); }
            }
            return;
        }
        for (var i2 = 0; i2 < 参数表.length; i2++) {
            try { 参数行(参数表[i2]); } catch (e2) { 记日志("参数行异常：" + e2); }
        }
    });
}
// v1.70：全量参数的组头行（绿字小标题，如 face detector）
function 参数组头(组名) {
    var 头 = new android.widget.TextView(context);
    头.setText("—— " + 组名 + " ——");
    头.setTextSize(11);
    头.setTextColor(0xFF9CDC9C | 0);
    头.setPadding(0, dp(6), 0, dp(2));
    ui.rcParamList.addView(头);
}
// 一条参数行：中文名(左，占满) + 控件(右)——有"选择"数组做弹选，否则输入框（list 逗号分隔）
function 参数行(项) {
    var 行 = new android.widget.LinearLayout(context);
    行.setOrientation(0);
    行.setGravity(android.view.Gravity.CENTER_VERTICAL);
    行.setLayoutParams(new android.widget.LinearLayout.LayoutParams(-1, -2));
    行.setPadding(0, dp(2), 0, dp(2));
    var 名 = new android.widget.TextView(context);
    名.setText(String(项.中文名 || 项.键));
    名.setTextSize(12);
    名.setTextColor(0xFFDDDDDD | 0);
    var lp名 = new android.widget.LinearLayout.LayoutParams(0, -2, 1);
    名.setLayoutParams(lp名);
    行.addView(名);
    if (Array.isArray(项.选择) && 项.选择.length) {
        var 值v = new android.widget.TextView(context);
        值v.setText(参数显示值(项));
        值v.setTextSize(12);
        值v.setTextColor(0xFFFFB300 | 0);
        值v.setGravity(android.view.Gravity.CENTER);
        值v.setPadding(dp(10), dp(5), dp(10), dp(5));
        值v.setSingleLine(true);
        var lp值 = new android.widget.LinearLayout.LayoutParams(-2, -2);
        值v.setLayoutParams(lp值);
        值v.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
            onClick: function (v) { 弹参数选择(项, 值v); }
        }));
        行.addView(值v);
        圆角(值v, 0xFF2A2D33, 6);
        param控件表[项.键] = { 类型: "sel", 控件: 值v, 项: 项 };
    } else {
        var 输 = new android.widget.EditText(context);
        输.setText(参数显示值(项));
        输.setTextSize(12);
        输.setTextColor(0xFFFFFFFF | 0);
        输.setSingleLine(true);
        输.setPadding(dp(6), dp(2), dp(6), dp(2));
        if (项.类型 === "list") 输.setHint("逗号分隔");
        输.setLayoutParams(new android.widget.LinearLayout.LayoutParams(dp(170), -2));
        行.addView(输);
        圆角(输, 0xFF22262C, 6);
        param控件表[项.键] = { 类型: "input", 控件: 输, 项: 项 };
    }
    ui.rcParamList.addView(行);
}
// 选择项点击：AlertDialog 弹"选择"数组
function 弹参数选择(项, 值v) {
    try {
        var 项s = [];
        for (var i = 0; i < 项.选择.length; i++) 项s.push(String(项.选择[i]));
        var jarr = java.lang.reflect.Array.newInstance(java.lang.String, 项s.length);
        for (var j = 0; j < 项s.length; j++) jarr[j] = 项s[j];
        new android.app.AlertDialog.Builder(activity)
            .setTitle(String(项.中文名 || 项.键))
            .setItems(jarr, new JavaAdapter(android.content.DialogInterface.OnClickListener, {
                onClick: function (d, w) { 参数选中(项, 项s[w], 值v); }
            }))
            .setNegativeButton("取消", null)
            .show();
    } catch (e) { 记日志("参数选择弹窗异常：" + e); 顶条闪("弹窗失败，可选：" + 项.选择.join("/")); }
}
// 选中某项：按类型转值 → 暂存+持久化 → 刷新行显示
function 参数选中(项, 值, 值v) {
    遥控参数[项.键] = 参数转换(项.类型, 值);
    try { 值v.setText(参数显示值(项)); } catch (e) {}
    try { 存.put("遥控参数", JSON.stringify(遥控参数)); } catch (e2) {}
}
// 产出区：进度态.产出 非空列文件名（点击显示完整路径）——v1.72 起归成果页「最近产出」容器 rcProdList
// （原先与成品清单抢写 rcOutList 互相冲掉，v1.72 拆开）
function 画产出() {
    界面跑(function () {
        try { ui.rcProdList.removeAllViews(); } catch (e) {}
        var 产 = (进度态 && Array.isArray(进度态.产出)) ? 进度态.产出 : [];
        if (!产.length) {
            弹窗行(ui.rcProdList, "（暂无产出——发起任务后电脑端产出的文件会列在这里）", function () {}, "#FF8A8F98");
            return;
        }
        for (var i = 0; i < 产.length; i++) {
            (function (p) {
                弹窗行(ui.rcProdList, 成品类型徽标(路名(p)) + " " + 路名(p), function () { 顶条闪(String(p)); }, "#FF9CDC9C");
            })(String(产[i]));
        }
    });
}
// 发起/停止互斥置灰（进度态.任务==="run"：发起灰、停止单亮）
function 更新遥控钮() {
    var 态 = 遥控钮态(进度态);
    界面跑(function () {
        try {
            ui.btnRcRun.setEnabled(态.可发起);
            ui.btnRcRun.setText(态.可发起 ? "发起任务" : "任务进行中…");
            圆角(ui.btnRcRun, 态.可发起 ? 0xFF2E7D32 : 0xFF3A3D43, 10);
            ui.btnRcStop.setEnabled(态.可停止);
            ui.btnRcStop.setText(态.可停止 ? "停止任务" : "无任务在跑");
            圆角(ui.btnRcStop, 态.可停止 ? 0xFF8B2E2E : 0xFF3A3D43, 10);
        } catch (e) {}
    });
}
function 弹确认(标题, 文本, 确认, 确认字) {
    try {
        new android.app.AlertDialog.Builder(activity)
            .setTitle(String(标题))
            .setMessage(String(文本))
            .setPositiveButton(String(确认字 || "发起"), new JavaAdapter(android.content.DialogInterface.OnClickListener, {
                onClick: function (d, w) { try { 确认(); } catch (e) { 记日志("确认执行异常：" + e); } }
            }))
            .setNegativeButton("取消", null)
            .show();
        return true;
    } catch (e) { 记日志("弹确认异常：" + e); return false; }
}
// 「发起任务」（v1.73 老板令对齐电脑）：校验 → 弹确认卡（计划摘要+勾选明细+参数改动）→ 点「开始执行」才发 run
// 电脑口径：一条任务 = 一张参考脸 × 一个目标（主界面.pyw _task_summary），K = M×N
function 发起遥控任务() {
    if (!遥控钮态(进度态).可发起) { 顶条闪("任务正在跑，先「停止任务」再发起"); return; }
    if (!握手完成) { 顶条闪("还没跟电脑端握手，稍候再点"); return; }
    if (!计数参 || !计数目) { 顶条闪("电脑任务卡还有空栏（参" + 计数参 + " 目" + 计数目 + "），去电脑GUI勾或下方电脑目录里入库"); return; }
    if (!画发起确认()) { 顶条闪("弹确认卡失败，请重试"); return; }
}
// 画发起确认卡（rcGoMask 弹层，setMask 同款 mask 风格）：填摘要+明细+参数改动，显示等老板拍板
function 画发起确认() {
    try {
        var 勾目 = 库tgt, 勾参 = 库ref;
        var 目视频 = 0;
        for (var i = 0; i < 镜像.目标.length; i++) {
            var it = 镜像.目标[i];
            if (it.勾选 && it.视频) 目视频++;
        }
        var 计 = 任务计划算(勾参.length, 勾目.length, 目视频);
        ui.rcGoSummary.setText("按电脑当前勾选：" + 计.摘要);
        ui.rcGoRefList.removeAllViews();
        if (!勾参.length) 弹窗行(ui.rcGoRefList, "（无勾选参考图）", function () {}, "#FF8A8F98");
        for (var a = 0; a < 勾参.length; a++)
            弹窗行(ui.rcGoRefList, "🖼 " + 勾参[a].f + "（" + 路名(勾参[a].p) + "）", function () {}, "#FFDDDDDD");
        ui.rcGoTgtList.removeAllViews();
        if (!勾目.length) 弹窗行(ui.rcGoTgtList, "（无勾选目标）", function () {}, "#FF8A8F98");
        for (var b = 0; b < 勾目.length; b++)
            弹窗行(ui.rcGoTgtList, 成品类型徽标(勾目[b].f) + " " + 勾目[b].f + "（" + 路名(勾目[b].p) + "）", function () {}, "#FFDDDDDD");
        var 改 = 参数改动汇总UI();
        var ks = [];
        for (var k in 改) ks.push(k);
        ui.rcGoParams.setText("参数改动：" + (ks.length ? ks.join("、") : "无（全部用电脑端默认）"));
        ui.rcGoMask.setVisibility(0);
        记日志("发起确认卡已弹：" + 计.摘要);
        return true;
    } catch (e) { 记日志("画发起确认异常：" + e); return false; }
}
// 确认卡「开始执行」：先冲挂着的 sync（电脑拿到最新勾选再收 run，顺序保证），再发 run
function 发起任务执行() {
    try { ui.rcGoMask.setVisibility(8); } catch (e0) {}
    if (同步排队 && !强发前冲同步()) { 顶条闪("同步电脑失败，稍后再发起"); return; }   // v1.75
    var 改 = 参数改动汇总UI();
    if (!发指令(造run(改))) { 顶条闪("没发出去（WS 未连），稍后再试"); return; }
    顶条闪("已发任务，等电脑端回执…");
    记日志("发起任务：老板已确认开始执行");
}
// 「停止任务」：先冲挂着的 sync（保顺序），发 stop，记时刻供回执判别（20 秒窗口）
function 停止遥控任务() {
    if (!遥控钮态(进度态).可停止) { 顶条闪("当前没有任务在跑"); return; }
    if (!握手完成) { 顶条闪("还没跟电脑端握手，稍候再点"); return; }
    if (同步排队) 强发前冲同步();   // v1.75：强指令前冲同步（冲失败不拦停止——停比同步急）
    if (!发指令(造stop())) { 顶条闪("没发出去（WS 未连），稍后再试"); return; }
    停止等刻 = Date.now();
    顶条闪("已发停止，等电脑端回执…");
}

// ============================================================
// 三D、电脑任务卡镜像（v1.64：mirror 回执/广播 → 素材区缩略条）
// ============================================================
var 镜像 = { 参考图: [], 目标: [], 更新时间: "" };   // 电脑GUI任务卡的实时镜像
var 镜像指纹 = "";                                  // 上次已画内容的 md5（没变不重画）
var 缩略内存 = {};                                  // v1.67 编号→b64（进程内缓存，与落盘缓存二级）
// 纯函数：镜像项 {名,路径,视频,勾选,缩略,编号} → 统一结构（拆父目录+名，键=fullPath 口径与老lib一致；node 可断言）
//   v1.67：透传「编号」；缩略字段保留（slim 对证帧没有缩略→null，由对账补）
function 镜像项规整(arr) {
    var 出 = [];
    if (!Array.isArray(arr)) return 出;
    for (var i = 0; i < arr.length; i++) {
        var it = arr[i];
        if (!it || typeof it !== "object" || it["路径"] == null || it["路径"] === "") continue;
        var 路径 = String(it["路径"]);
        var sp = split路径(路径);
        var 名 = String(it["名"] || "") || sp.f;
        出.push({
            名: 名,
            路径: 路径,
            p: sp.p,
            f: sp.f,
            视频: it["视频"] ? 1 : 0,
            勾选: it["勾选"] ? 1 : 0,
            编号: String(it["编号"] || ""),
            缩略: (typeof it["缩略"] === "string" && it["缩略"]) ? it["缩略"] : null,   // null/空串/缺失→null（画层占位）
            键: fullPath(sp.p, sp.f)
        });
    }
    return 出;
}
// 纯函数：镜像列表 → 勾选=1 的项转库条目 [{p,f,path,键}]（在库判断数据源；node 可断言）
function 镜像勾选库(列) {
    var 出 = [];
    for (var i = 0; i < 列.length; i++) {
        var it = 列[i];
        if (!it || !it.勾选) continue;
        出.push({ p: it.p, f: it.f, path: it.路径, 键: it.键 });
    }
    return 出;
}
// 纯函数：发起任务计划（node 可断言）——v1.73 对齐电脑端 主界面.pyw _task_summary 口径：
//   「一条任务 = 一张参考脸 × 一个目标」，K = M×N；摘要格式照抄电脑：
//   「参考图 M × 目标 N（视频 x / 图片 y）＝ K 个任务」
function 任务计划算(勾选参考数, 勾选目标数, 目标视频数) {
    var M = Math.max(0, Number(勾选参考数) || 0), N = Math.max(0, Number(勾选目标数) || 0);
    var 视 = Math.min(Math.max(0, Number(目标视频数) || 0), N);
    return { M: M, N: N, K: M * N, 视频: 视, 图片: N - 视,
             摘要: "参考图 " + M + " × 目标 " + N + "（视频 " + 视 + " / 图片 " + (N - 视) + "）＝ " + (M * N) + " 个任务" };
}
// 纯函数：内容指纹（node 可断言）——v1.67 只按 编号+勾选 算，与缩略有无无关：
//   slim 对证帧和全量广播帧指到同一个指纹，内容没变就不重画不重拉（省流）
function 镜像指纹算(参考, 目标) {
    var 提 = function (列) {
        var 出 = [];
        for (var i = 0; i < (列 || []).length; i++) {
            var it = 列[i];
            if (!it) continue;
            出.push([String(it.编号 || it.路径 || ""), it.勾选 ? 1 : 0]);
        }
        return 出;
    };
    return md5hex(JSON.stringify([提(参考), 提(目标)]));
}
// v1.67：缩略二级缓存——内存命中→落盘命中→无（等 thb_need 补）
function 缩略取自缓存(编号) {
    var id = String(编号 || "");
    if (!id) return null;
    if (缩略内存[id]) return 缩略内存[id];
    try {
        var 文件 = 缩略缓存路径(id);
        if (typeof files !== "undefined" && files.exists(文件)) {
            var b64 = android.util.Base64.encodeToString(
                files.readBytes(文件), android.util.Base64.NO_WRAP);
            if (b64) { 缩略内存[id] = b64; return b64; }
        }
    } catch (e) {}
    return null;
}
function 缩略存缓存(编号, b64) {
    var id = String(编号 || "");
    if (!id || !b64) return;
    缩略内存[id] = b64;
    while (Object.keys(缩略内存).length > 400) delete 缩略内存[Object.keys(缩略内存)[0]];
    try {
        if (typeof files !== "undefined") {
            files.ensureDir(缩略缓存目录 + "/");
            files.writeBytes(缩略缓存路径(id),
                android.util.Base64.decode(b64, android.util.Base64.DEFAULT));
        }
    } catch (e) { 记日志("缩略写盘失败 " + id + "：" + e); }
}
// v1.67：镜像状态持久化（原子写：先 .tmp 再 rename，防写一半）
function 存镜像缓存() {
    try {
        if (typeof files === "undefined") return;
        var 数据 = {
            版本: APP_VERSION, 更新时间: 镜像.更新时间,
            参考图: 镜像.参考图.map(缓存条目),
            目标: 镜像.目标.map(缓存条目)
        };
        files.ensureDir(痕迹目录 + "/");
        var 临时 = 镜像缓存文件 + ".tmp";
        files.write(临时, JSON.stringify(数据));
        try { files.remove(镜像缓存文件); } catch (e0) {}
        files.move(临时, 镜像缓存文件);
    } catch (e) { 记日志("镜像缓存落盘失败：" + e); }
}
// v1.67：启动/进遥控页——读镜像缓存.json + 缩略缓存，立刻渲染上次的池子（不等服务器）
function 读镜像缓存渲染() {
    try {
        if (typeof files === "undefined" || !files.exists(镜像缓存文件)) return false;
        var 数据 = JSON.parse(files.read(镜像缓存文件));
        if (!数据 || typeof 数据 !== "object") return false;
        var 新参 = [], 新目 = [];
        var 挂缩略 = function (列) {
            var 出 = [];
            for (var i = 0; i < (列 || []).length; i++) {
                var it = 列[i];
                if (!it || !it.路径) continue;
                var sp = split路径(it.路径);
                出.push({
                    名: String(it.名 || "") || sp.f, 路径: String(it.路径),
                    p: sp.p, f: sp.f, 视频: it.视频 ? 1 : 0, 勾选: it.勾选 ? 1 : 0,
                    编号: String(it.编号 || ""),
                    缩略: 缩略取自缓存(it.编号), 键: fullPath(sp.p, sp.f)
                });
            }
            return 出;
        };
        新参 = 挂缩略(数据["参考图"]);
        新目 = 挂缩略(数据["目标"]);
        if (!新参.length && !新目.length) return false;
        镜像 = { 参考图: 新参, 目标: 新目, 更新时间: String(数据["更新时间"] || "（本地缓存）") };
        镜像指纹 = 镜像指纹算(新参, 新目);
        同步库自镜像();
        画镜像区();
        更新计数();
        记日志("镜像缓存重现：参 " + 新参.length + " / 目 " + 新目.length + "（未对账）");
        return true;
    } catch (e) { 记日志("读镜像缓存失败：" + e); return false; }
}
// 纯函数：v1.75 广播合并——有待落地的本地选区操作（防抖窗口内/同步在途）时，
// 用本地镜像列的勾选覆盖新列勾选（按 键 对上才叠，新条目照广播）；其余字段一律照广播
function 叠本地勾选(新列, 旧列) {
    if (!同步排队 && !同步在途刻) return 新列;   // 本地没有待同步操作 → 服务器勾选为准
    var 旧键 = {};
    for (var i = 0; i < (旧列 || []).length; i++) 旧键[旧列[i].键] = 旧列[i];
    for (var j = 0; j < 新列.length; j++) {
        var o = 旧键[新列[j].键];
        if (o) 新列[j].勾选 = o.勾选 ? 1 : 0;
    }
    return 新列;
}
// 镜像统一入口：st{镜像} 回执 与 {t:"mirror"} 广播 都进这里——只更新UI，绝不回帧
// v1.67：先按编号对账（命中的复用本地缩略缓存，缺的记缺号表分批 thb_need 补），
//        对账完用服务器真值覆盖镜像缓存.json；对账期间不锁交互（点图勾选照发）
function 收镜像(m) {
    var 镜 = (m && typeof m === "object") ? m["镜像"] : null;
    if (!镜 || typeof 镜 !== "object") return;
    var 新参 = 镜像项规整(镜["参考图"]);
    var 新目 = 镜像项规整(镜["目标"]);
    // v1.75 合并规则：有未落地的本地选区操作（防抖窗口内/同步在途）时，
    // 勾选字段以本地最近操作为准（防旧广播冲掉刚点的勾），其余字段照广播
    新参 = 叠本地勾选(新参, 镜像.参考图);
    新目 = 叠本地勾选(新目, 镜像.目标);
    var 指纹 = 镜像指纹算(新参, 新目);
    if (指纹 === 镜像指纹) {   // 编号+勾选没变：只更新时间戳，不重画不刷徽（省流）
        镜像.更新时间 = String(镜["更新时间"] || 镜像.更新时间);
        // 但 slim 对证帧也可能带新缩略场景：编号没变就不用动，直接覆盖缓存收尾
        存镜像缓存();
        return;
    }
    // 全量帧（广播）里带缩略的项先入缓存（编号→b64），slim 帧则逐项对账
    var 缺号 = [];
    var 挂缓存 = function (列) {
        for (var i = 0; i < 列.length; i++) {
            var it = 列[i];
            if (!it.编号) continue;
            if (it.缩略) { 缩略存缓存(it.编号, it.缩略); continue; }
            var b64 = 缩略取自缓存(it.编号);
            if (b64) { it.缩略 = b64; }
            else 缺号.push({ kind: null, id: it.编号 });   // kind 后面按池归属补
        }
    };
    挂缓存(新参);
    挂缓存(新目);
    镜像指纹 = 指纹;
    镜像 = { 参考图: 新参, 目标: 新目, 更新时间: String(镜["更新时间"] || "") };
    同步库自镜像();
    画镜像区();
    更新计数();
    刷新所有徽();
    if (当前页 === "in") 画素材库页();
    存镜像缓存();
    // 缺号分批补拉：ref/tgt 各自归池（编号在哪个池就算哪池），每批≤30，后台线程带间隔发
    var 需ref = [], 需tgt = [];
    var 池归 = function (列, kind, 收) {
        for (var i = 0; i < 列.length; i++) {
            var it = 列[i];
            if (it.编号 && !it.缩略) 收.push(it.编号);
        }
    };
    池归(镜像.参考图, "ref", 需ref);
    池归(镜像.目标, "tgt", 需tgt);
    if (需ref.length || 需tgt.length) {
        new java.lang.Thread(new JavaAdapter(java.lang.Runnable, {
            run: function () {
                try {
                    var 批s = 编号分批(需ref, 30).map(function (b) { return ["ref", b]; })
                        .concat(编号分批(需tgt, 30).map(function (b) { return ["tgt", b]; }));
                    for (var i = 0; i < 批s.length; i++) {
                        if (!发指令(造thbNeed(批s[i][0], 批s[i][1]))) {
                            记日志("thb_need 发送失败（" + 批s[i][0] + " " + 批s[i][1].length + "个）");
                        }
                        if (i < 批s.length - 1) 歇(400);   // 批间隔，防大帧挤兑
                    }
                } catch (e) { 记日志("缺号补拉线程异常：" + e); }
            }
        })).start();
        记日志("镜像对账：缺号 ref " + 需ref.length + " / tgt " + 需tgt.length + "，分批补拉中");
    }
    记日志("镜像已更新：参 " + 新参.length + " / 目 " + 新目.length + "（" + 镜像.更新时间 + "）");
}
// 纯函数：两池展示上限（v1.66 老板令：全量展示，参考图池≤72/目标池≤8；node 可断言）
function 镜像池上限(kind) { return kind === "ref" ? 72 : 8; }
function 镜像截取(列, kind) {
    var 上限 = 镜像池上限(kind);
    var 显 = [];
    for (var i = 0; i < 列.length && i < 上限; i++) 显.push(列[i]);
    return { 显: 显, 余数: Math.max(0, 列.length - 显.length) };
}
// 纯函数：名字 ≤7 字省略（v1.69 追加：6列小格防名字撑高，node 可断言）
function 镜像项名(f) {
    var s = String(f || "");
    return s.length > 7 ? s.substring(0, 7) + "…" : s;
}
// 在库判断数据源切换：镜像勾选项 → 库ref/库tgt（选图页徽标/计数跟着镜像走）
function 同步库自镜像() {
    库ref = 镜像勾选库(镜像.参考图);
    库tgt = 镜像勾选库(镜像.目标);
    计数参 = 库ref.length;
    计数目 = 库tgt.length;
}
// （v1.67：旧版收镜像已并入上方带编号对账的版本，勿在此重复定义）
// v1.67：收 thb{kind,items:[{编号,图}]}（缺号补图帧）——写盘缓存→内存→挂回镜像项→重画。
//   对账期间用户照常可点（勾选语义不锁），补到一批渲染一批。
function 收缺号缩略(m) {
    var items = Array.isArray(m.items) ? m.items : [];
    var 收 = 0;
    for (var i = 0; i < items.length; i++) {
        var it = items[i];
        var id = String(it["编号"] || ""), 图 = it["图"];
        if (!id || typeof 图 !== "string" || !图) continue;
        缩略存缓存(id, 图);
        收++;
    }
    if (!收) return;
    if (m.kind === "out") {   // v1.78：成品缩略到货——落盘缓存后直接重画成果网格
        画成品清单();
        记日志("成品缩略补到 " + 收 + " 张（kind=out）");
        return;
    }
    var 挂 = function (列) {
        for (var j = 0; j < 列.length; j++) {
            var it = 列[j];
            if (it.编号 && !it.缩略 && 缩略内存[it.编号]) it.缩略 = 缩略内存[it.编号];
        }
    };
    挂(镜像.参考图);
    挂(镜像.目标);
    画镜像区();
    记日志("缺号缩略补到 " + 收 + " 张（kind=" + String(m.kind) + "）");
}
// 画镜像区：两池纵向网格全量展示 + 空镜像引导文案（v1.66）
function 画镜像区() {
    界面跑(function () {
        try {
            var 空 = (!镜像.参考图.length && !镜像.目标.length);
            ui.rcMirrorHint.setVisibility(空 ? 0 : 8);
            画镜像池(ui.rcRefRow, "ref", 镜像.参考图);
            画镜像池(ui.rcTgtRow, "tgt", 镜像.目标);
            ui.rcRefText.setText("参考图 " + 镜像.参考图.length + " 张");
            ui.rcTgtText.setText("目标 " + 镜像.目标.length + " 个");
        } catch (e) { 记日志("画镜像区异常：" + e); }
    });
}
// 纯函数：池子格子尺寸（node 可断言）——v1.69 追加：6列纯等分屏宽（扣除左右 12dp 内边距），不设下限保证正好一行6个
function 池格宽(屏宽px) { return Math.floor(((屏宽px || 1080) - dp(24)) / 6); }
// 纯函数：池子可视高（node 可断言）＝3 行图块（老板令：一行6个、最多显3行，其余池内滚动）
function 池可视高(格宽, 名高) { return (格宽 + (名高 || dp(14)) + dp(4)) * 3 + dp(2); }
var 池滚动刻 = {};            // v1.68：各池最近滚动时刻（防滚动中误触发长按移出）
// 一池：6列网格，可视高固定3行，超过18个池内上下滑动（ScrollView 限定池子区域）
function 画镜像池(容器, kind, 列) {
    try { 容器.removeAllViews(); } catch (e) {}
    if (!列.length) return;
    var 前 = 镜像截取(列, kind);
    var 格宽 = 池格宽(屏宽());
    var 名高 = dp(14);
    var 卷 = new android.widget.ScrollView(context);
    卷.setLayoutParams(new android.widget.LinearLayout.LayoutParams(-1, 池可视高(格宽, 名高)));
    卷.setVerticalScrollBarEnabled(false);
    try {   // v1.68 追加7：滚动中不触发长按移出（记最近滚动时刻）
        卷.setOnScrollChangeListener(new JavaAdapter(android.view.View.OnScrollChangeListener, {
            onScrollChange: function (v, x, y, ox, oy) {
                if (y !== oy) 池滚动刻[kind] = Date.now();
            }
        }));
    } catch (e0) { 记日志("池滚动监听不可用（旧系统）：kind=" + kind); }
    var 内 = new android.widget.LinearLayout(context);
    内.setOrientation(1);
    内.setLayoutParams(new android.widget.LinearLayout.LayoutParams(-1, -2));
    var 行 = null;
    for (var i = 0; i < 前.显.length; i++) {
        if (i % 6 === 0) {
            行 = new android.widget.LinearLayout(context);
            行.setOrientation(0);
            行.setLayoutParams(new android.widget.LinearLayout.LayoutParams(-1, -2));
            行.setPadding(dp(1), dp(1), dp(1), dp(1));
            内.addView(行);
        }
        try {
            var v = 镜像项视图(前.显[i], kind, 格宽);
            行.addView(v);
        } catch (e2) { 记日志("镜像项视图异常：" + e2); }
    }
    if (前.余数 > 0) {
        var 多 = new android.widget.TextView(context);
        多.setText("（还有" + 前.余数 + "个没显示，去电脑GUI看全量）");
        多.setTextSize(10);
        多.setTextColor(0xFF8A8F98 | 0);
        多.setPadding(dp(4), dp(2), dp(4), dp(2));
        内.addView(多);
    }
    卷.addView(内);
    容器.addView(卷);
}
// 一个镜像项：缩略图（b64解码/占位首字/▶角标）+ 名字 + 勾选态亮边框；
// v1.66 语义：点一下=切勾选（check 建卡/撤卡）、长按=确认后移出池子（pick）
function 镜像项视图(项, kind, 项宽) {
    var 宽 = 项宽 || dp(64);
    var 格 = new android.widget.LinearLayout(context);
    格.setOrientation(1);
    var lp格 = new android.widget.LinearLayout.LayoutParams(宽, -2);
    lp格.setMargins(dp(2), dp(1), dp(2), dp(1));
    格.setLayoutParams(lp格);
    var 面 = new android.widget.FrameLayout(context);
    面.setLayoutParams(new android.widget.LinearLayout.LayoutParams(宽, 宽));
    格.addView(面);
    var 已图 = false;
    // v1.71 小眼睛：遮挡态一律不渲染原图缩略（渲染层切换；项.缩略数据原样保留，
    // 明图态切回即恢复显示；镜像对账/thb补拉逻辑照常运行不受影响）
    if (项.缩略 && !眼睛遮挡) {
        try {
            var 字节 = android.util.Base64.decode(项.缩略, android.util.Base64.DEFAULT);
            var bmp = android.graphics.BitmapFactory.decodeByteArray(字节, 0, 字节.length);
            if (bmp) {
                var iv = new android.widget.ImageView(context);
                iv.setLayoutParams(new android.widget.FrameLayout.LayoutParams(-1, -1));
                iv.setScaleType(android.widget.ImageView.ScaleType.CENTER_CROP);
                iv.setImageBitmap(bmp);
                面.addView(iv);
                已图 = true;
            }
        } catch (e) {}
    }
    if (!已图) {   // 缩略 null（含瘦身帧/视频无图）或小眼睛遮挡态：占位底色 + 眼睛图/名字首字（v1.71）
        var 占 = new android.widget.TextView(context);
        占.setLayoutParams(new android.widget.FrameLayout.LayoutParams(-1, -1));
        占.setGravity(android.view.Gravity.CENTER);
        占.setText(眼睛占位文本(眼睛遮挡, 项.名));
        占.setTextSize(眼睛遮挡 ? 24 : 20);
        占.setTextColor(0xFFEEEEEE | 0);
        占.setBackgroundColor((眼睛遮挡 ? 0xFF1A1C20 : 0xFF22262C) | 0);   // ★ 8位色值必须 |0（Rhino 转 Java 整型，v1.71血泪）
        面.addView(占);
    }
    if (项.视频) {   // 视频项 ▶ 角标
        var 角 = new android.widget.TextView(context);
        var lp角 = new android.widget.FrameLayout.LayoutParams(-2, -2);
        lp角.gravity = android.view.Gravity.TOP | android.view.Gravity.RIGHT;
        角.setLayoutParams(lp角);
        角.setText("▶");
        角.setTextSize(11);
        角.setTextColor(0xFFFFB300 | 0);
        角.setBackgroundColor(0x99000000 | 0);
        角.setPadding(dp(2), 0, dp(2), 0);
        面.addView(角);
    }
    var 名 = new android.widget.TextView(context);
    名.setText(镜像项名(项.名));
    名.setTextSize(8);
    名.setTextColor(0xFFCCCCCC | 0);
    名.setSingleLine(true);
    名.setGravity(android.view.Gravity.CENTER);
    名.setLayoutParams(new android.widget.LinearLayout.LayoutParams(宽, -2));
    格.addView(名);
    // 勾选态三管齐下（v1.73 老板令：一眼能看见）——勾选=粗亮绿边+左上角✓徽标+全不透明；
    // 未勾=细灰边+整格降透明度 0.45，勾与不勾对比强烈
    if (项.勾选) {
        圆角(格, 0xFF1E3A26, 8, 0xFF4CAF50, 3);
        格.setAlpha(1);
        var 勾徽 = new android.widget.TextView(context);
        var lp徽 = new android.widget.FrameLayout.LayoutParams(-2, -2);
        lp徽.gravity = android.view.Gravity.TOP | android.view.Gravity.LEFT;
        勾徽.setLayoutParams(lp徽);
        勾徽.setText("✓");
        勾徽.setTextSize(10);
        勾徽.setTypeface(null, android.graphics.Typeface.BOLD);
        勾徽.setTextColor(0xFFFFFFFF | 0);
        勾徽.setBackgroundColor(0xFF4CAF50 | 0);
        勾徽.setPadding(dp(3), 0, dp(3), 0);
        面.addView(勾徽);
    } else {
        圆角(格, 0x00000000, 8, 0x66444A52, 1);
        格.setAlpha(0.45);
    }
    格.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function (v) { 镜像项点击(kind, 项); }
    }));
    格.setOnLongClickListener(new JavaAdapter(android.view.View.OnLongClickListener, {
        onLongClick: function (v) { 镜像项长按(kind, 项); return true; }
    }));
    return 格;
}
// v1.73：本地即时勾选翻转的回滚依据（电脑端 err 回执时按 15 秒窗口回滚显示）
var 最近勾翻 = null;   // {kind, 键, 上次, 刻} | null
// 点镜像项（v1.75 老板令：操作零联网）：本地立即翻转勾选态+重画（✓徽标/透明度一眼可见）
// +顶条闪文件名；不再发 check 帧——勾选全集由防抖 1.5 秒 sync 一口气同步电脑；
// sync 失败走 勾选失败回滚（15秒窗口回滚本笔）
function 镜像项点击(kind, 项) {
    var on = !项.勾选;
    var 上次 = 项.勾选 ? 1 : 0;
    项.勾选 = on ? 1 : 0;                      // 本地先动（只动显示态，不动缩略/编号）
    最近勾翻 = { kind: kind, 键: 项.键, 上次: 上次, 刻: Date.now() };
    同步库自镜像();                             // 计数/在库判断跟着本地态走
    画镜像区();
    更新计数();
    顶条闪((on ? "已勾选：" : "已取消勾选：") + 项.名);
    记日志("勾选(本地即时) " + kind + " " + (on ? "加入" : "移除") + " " + 项.名);
    排同步();                                   // 一口气同步，不发 check 帧
}
// 电脑端报错时回滚本地即时勾选（15 秒窗口内且键对得上才滚）
function 勾选失败回滚() {
    if (!最近勾翻 || Date.now() - 最近勾翻.刻 > 15000) { 最近勾翻 = null; return; }
    var 列 = (最近勾翻.kind === "ref") ? 镜像.参考图 : 镜像.目标;
    for (var i = 0; i < 列.length; i++) {
        var it = 列[i];
        if (it.键 !== 最近勾翻.键) continue;
        it.勾选 = 最近勾翻.上次;
        最近勾翻 = null;
        同步库自镜像();
        画镜像区();
        更新计数();
        顶条闪("电脑端没改成（已回滚显示）：" + it.名);
        记日志("勾选回滚：" + it.名);
        return;
    }
    最近勾翻 = null;
}
// 长按镜像项：确认后移出池子——pick{kind,p,f,on:false}（v1.66 降为次交互）
// 长按镜像项（v1.75 老板令：操作零联网）：确认后本地移出池子+一次性重渲染，
// 不再发 pick 帧；勾选全集（该项已不在内）由防抖 sync 同步电脑（电脑端对应项落为未勾选）
function 镜像项长按(kind, 项) {
    if (Date.now() - (池滚动刻[kind] || 0) < 400) {   // v1.68 追加7：池子滚动中不触发移出
        顶条闪("滑动中不触发移出，松手后再长按"); return;
    }
    var ok = 弹确认("从池子移出？", joinPath(项.p, 项.f) + "\n（本机即时移出；勾选全集稍后一口气同步电脑）", function () {
        var 列 = (kind === "ref") ? 镜像.参考图 : 镜像.目标, 留 = [];
        for (var i = 0; i < 列.length; i++) if (列[i] && 列[i].键 !== 项.键) 留.push(列[i]);
        if (kind === "ref") 镜像.参考图 = 留; else 镜像.目标 = 留;
        最近勾翻 = null;
        同步库自镜像();
        画镜像区();
        更新计数();
        存镜像缓存();
        顶条闪("已移出：" + 项.名);
        记日志("移出(本地即时) " + kind + " " + 项.名);
        排同步();
    }, "移除");
    if (!ok) 顶条闪("弹窗失败，请重试");
}

// ============================================================
// 三E、任务完成区（成品）与本地素材上传（v1.66 R2 中转）
// ============================================================
var 成品 = { 任务s: [], 拉刻: 0 };
var 成品等键 = null;            // 发过 get 后等终帧（同一时刻只允许一个取回）
var 成品目录 = "/storage/emulated/0/Download/FF成品/";
// v1.80 成果多选+批量取回状态
var 成品多选 = false;           // 多选态（长按进/再长按出）
var 成品勾 = {};                // 勾选集：路径 → 1（失败项留勾可重试）
var 成品批中 = false;           // 批量取回进行中（防重入）
var 成品批队列 = [];            // 剩余待取项
var 成品批总 = 0;               // 本轮总数
var 成品批序 = 0;               // 当前第几项（1基）
var 成品批完 = 0;               // 已成功项数
var 成品批败 = {};              // 路径 → 错误（红名标示，可重试）
var 成品批定时 = null;          // 单项看门狗（get 发出 20 秒没等到键判失败）
var 成品批在途 = null;          // 已发 get 等键的当前项
var 上传登记 = [];              // 本机可上传素材缓存
function 拉成品清单(静默) {
    if (!握手完成) { if (!静默) 顶条闪("还没跟电脑端握手，稍候再点"); return; }
    var now = Date.now();
    if (!静默 && now - 成品.拉刻 < 60000) { 顶条闪("刚拉过清单，稍候再点"); return; }
    // v1.68：手点=统一反馈（置灰+等待话术）；进页静默拉=不发话术不置灰
    if (!静默) {
        if (!带反馈发送(造tasks(), (typeof ui !== "undefined" && ui.btnRcTasks) || null,
                "正在跟电脑扫成品…", "成品清单已到")) return;
    } else {
        if (!发指令(造tasks())) return;
    }
    成品.拉刻 = now;
}
// 纯函数：tasks 回包 → 扁平列表 [{批次,时间,名,路径,大小,编号}]（node 可断言）
// v1.78：带 编号（服务端 md5(路径|mtime|size)[:16]，素材同口径）；无编号（旧服务端）兼容照收
function 成品展平(任务s) {
    var 出 = [];
    if (!Array.isArray(任务s)) return 出;
    for (var i = 0; i < 任务s.length; i++) {
        var t = 任务s[i];
        if (!t || typeof t !== "object") continue;
        var fs = Array.isArray(t["文件"]) ? t["文件"] : [];
        for (var j = 0; j < fs.length; j++) {
            var it = fs[j];
            if (!it || !it["路径"]) continue;
            出.push({ 批次: String(t["批次"] || ""), 时间: String(t["时间"] || ""),
                      名: String(it["名"] || ""), 路径: String(it["路径"]),
                      大小: Number(it["大小"]) || 0, 编号: String(it["编号"] || "") });
        }
    }
    return 出;
}
// 纯函数：成品编号对账（node 可断言，v1.78 老板令「凭缩略图号增删补改」）——
//   新清单 vs 旧表{编号:条目}：新增=旧表没有的（拉缩略）；消失=旧表有新清单没有的（删格+清缓存文件）；
//   号不变=零传输零重拉。新清单里没编号的条目（旧服务端）按路径归进 新表 但不进新增（没号拉不了缩略，照旧渲染）
function 成品对账(新清单, 旧表) {
    旧表 = 旧表 || {};
    var 新表 = {}, 新增 = [];
    for (var i = 0; i < (新清单 || []).length; i++) {
        var it = 新清单[i];
        if (!it || !it.路径) continue;
        var k = it.编号 || ("路:" + it.路径);
        if (!新表[k]) {
            新表[k] = it;
            if (!旧表[k]) 新增.push(it);
        }
    }
    var 消失 = [];
    for (var kk in 旧表) if (!新表[kk]) 消失.push(kk);
    return { 新增: 新增, 消失: 消失, 不变数: (新清单 || []).length - 新增.length, 新表: 新表 };
}
// v1.78 成果缓存持久化（原子写：.tmp + move，与 镜像缓存.json 同款）——{编号: {名,路径,编号,批次,时间,大小,视频}}
var 成品缓存文件 = 痕迹目录 + "/成品缓存.json";
var 成品缓存表 = {};          // 编号 → 条目（内存真值；读盘只在启动/对账兜底）
function 读成品缓存() {
    if (Object.keys(成品缓存表).length) return 成品缓存表;
    try {
        if (typeof files === "undefined" || !files.exists(成品缓存文件)) return 成品缓存表;
        var d = JSON.parse(files.read(成品缓存文件));
        if (d && typeof d === "object") 成品缓存表 = d;
    } catch (e) { 记日志("读成品缓存失败：" + e); }
    return 成品缓存表;
}
function 存成品缓存() {
    try {
        if (typeof files === "undefined") return;
        files.ensureDir(痕迹目录 + "/");
        var 临时 = 成品缓存文件 + ".tmp";
        files.write(临时, JSON.stringify(成品缓存表));
        try { files.remove(成品缓存文件); } catch (e0) {}
        files.move(临时, 成品缓存文件);
    } catch (e) { 记日志("成品缓存落盘失败：" + e); }
}
function 成品类型布尔(名) { return 成品类型徽标(名) === "🎬" ? 1 : 0; }
// v1.80 纯函数：多选底条文本（node 可断言）——「已选 N 项」
function 多选底条文本(勾数) { return "已选 " + (parseInt(勾数, 10) || 0) + " 项"; }
// v1.80 纯函数：批量进度文本（node 可断言）——「取回 x/N 名」；序钳到 1..N，总数非法=就绪提示
function 批量进度文本(序, 总, 名) {
    总 = parseInt(总, 10) || 0;
    if (总 <= 0) return "批量取回就绪";
    序 = parseInt(序, 10) || 0;
    if (序 < 1) 序 = 1;
    if (序 > 总) 序 = 总;
    return "取回 " + 序 + "/" + 总 + " " + String(名 || "");
}
// 纯函数：成品文件类型徽标（node 可断言）——按扩展名分 🖼图 / 🎬视频 / 📄其他（v1.72 成果页）
function 成品类型徽标(名) {
    var 低 = String(名 || "").toLowerCase();
    var 图s = [".jpg", ".jpeg", ".png", ".webp", ".bmp", ".gif"];
    var 视s = [".mp4", ".avi", ".mov", ".mkv", ".flv", ".webm", ".wmv"];
    for (var i = 0; i < 图s.length; i++)
        if (低.length >= 图s[i].length && 低.substring(低.length - 图s[i].length) === 图s[i]) return "🖼";
    for (var j = 0; j < 视s.length; j++)
        if (低.length >= 视s[j].length && 低.substring(低.length - 视s[j].length) === 视s[j]) return "🎬";
    return "📄";
}
var 成品缩略已重试 = {};      // 编号 -> 1（v1.78：缺号补拉失败只重试一次，防死循环）
function 收成品清单(m) {
    成品.任务s = 成品展平(m["任务s"]);
    if (m["截断"] === 1) 顶条闪("批次较多，只显示了最新一部分");
    // v1.78 编号对账：新增=拉缩略；消失=删格+清缓存文件；号不变=零传输零重拉（老板令）
    var 旧表 = 读成品缓存();
    var 差 = 成品对账(成品.任务s, 旧表);
    成品缓存表 = 差.新表;
    var 清掉 = 0;
    for (var i = 0; i < 差.消失.length; i++) {
        var id = 差.消失[i];
        if (id.indexOf("路:") === 0) continue;      // 无编号旧条目没有缩略缓存可清
        try { if (typeof files !== "undefined" && files.exists(缩略缓存路径(id))) files.remove(缩略缓存路径(id)); } catch (e0) {}
        delete 缩略内存[id];
        delete 成品缩略已重试[id];
        清掉++;
    }
    var 缺 = 成品缺号收拢(成品.任务s);
    存成品缓存();
    画成品清单();
    if (清掉) 记日志("成品对账：消失 " + 清掉 + " 个（已删格+清缩略缓存文件）");
    if (缺.length) 成品缺号补拉(缺);
    记日志("成品清单已收：" + 成品.任务s.length + " 个文件（新增 " + 差.新增.length +
           " / 不变 " + 差.不变数 + "，缺缩略 " + 缺.length + "）");
}
// 收拢缺缩略的成品编号（依赖 缩略取自缓存，非纯；对账纯函数是 成品对账）
function 成品缺号收拢(清单) {
    var 出 = [];
    for (var i = 0; i < (清单 || []).length; i++) {
        var it = 清单[i];
        if (it && it.编号 && !缩略取自缓存(it.编号)) 出.push(it.编号);
    }
    return 出;
}
// 缺号分批补拉（≤30/批+400ms 间隔，照 收镜像 同款）；失败重试一次（8秒后仍缺且未重试过的再补，不拦整体）
function 成品缺号补拉(缺号) {
    var 首轮 = [];
    for (var i = 0; i < 缺号.length; i++) if (!成品缩略已重试[缺号[i]]) 首轮.push(缺号[i]);
    if (首轮.length) {
        new java.lang.Thread(new JavaAdapter(java.lang.Runnable, {
            run: function () {
                try {
                    var 批s = 编号分批(首轮, 30);
                    for (var i = 0; i < 批s.length; i++) {
                        if (!发指令(造thbNeed("out", 批s[i]))) 记日志("thb_need out 发送失败（" + 批s[i].length + "个）");
                        if (i < 批s.length - 1) 歇(400);   // 批间隔，防大帧挤兑
                    }
                } catch (e) { 记日志("成品缺号补拉线程异常：" + e); }
            }
        })).start();
        setTimeout(function () {   // v1.78：8 秒后复查，仍缺且未重试过的补一次
            try {
                var 仍缺 = 成品缺号收拢(成品.任务s), 再补 = [];
                for (var j = 0; j < 仍缺.length; j++) {
                    if (!成品缩略已重试[仍缺[j]]) { 成品缩略已重试[仍缺[j]] = 1; 再补.push(仍缺[j]); }
                }
                if (再补.length) {
                    记日志("成品缩略 8 秒仍缺 " + 再补.length + " 个，重试一次");
                    成品缺号补拉(再补);
                }
            } catch (e2) {}
        }, 8000);
    }
}
function 画成品清单() {
    界面跑(function () {
        try {
            ui.rcOutList.removeAllViews();
            if (!成品.任务s.length) {
                var 空 = new android.widget.TextView(context);
                空.setText("还没有成品。先在输入页发起任务，完成后点「拉成品清单」。");
                空.setTextSize(11); 空.setTextColor(0xFF8A8F98 | 0);
                ui.rcOutList.addView(空);
                return;
            }
            // v1.78：缩略图网格（沿用两池 6 列做法）——批次标题行保留，文件行改格
            var 格宽 = 池格宽(屏宽());
            var 当前批 = "", 行 = null, 行内 = 0;
            for (var i = 0; i < 成品.任务s.length; i++) {
                var it = 成品.任务s[i];
                if (it.批次 !== 当前批) {
                    当前批 = it.批次;
                    var 批行 = new android.widget.TextView(context);
                    批行.setText("▸ 批次 " + it.批次 + "（" + it.时间 + "）");
                    批行.setTextSize(11); 批行.setTextColor(0xFF9CDC9C | 0);
                    批行.setPadding(dp(2), dp(4), dp(2), dp(2));
                    ui.rcOutList.addView(批行);
                    行 = null; 行内 = 0;
                }
                if (!行 || 行内 % 6 === 0) {
                    行 = new android.widget.LinearLayout(context);
                    行.setOrientation(0);
                    行.setLayoutParams(new android.widget.LinearLayout.LayoutParams(-1, -2));
                    行.setPadding(dp(1), dp(1), dp(1), dp(1));
                    ui.rcOutList.addView(行);
                    行内 = 0;
                }
                try { 行.addView(成品格视图(it, 格宽)); } catch (e2) { 记日志("成品格异常：" + e2); }
                行内++;
            }
        } catch (e) { 记日志("画成品清单异常：" + e); }
    });
}
// 成品格（v1.78 缩略图展示）：凭 编号 读 缩略缓存（与素材共用缓存夹，同号=同一文件）；
// 无缩略先占位后补；视频▶角标；点格=取回手机（get 行为不变）
function 成品格视图(项, 项宽) {
    var 宽 = 项宽 || dp(64);
    var 格 = new android.widget.LinearLayout(context);
    格.setOrientation(1);
    var lp格 = new android.widget.LinearLayout.LayoutParams(宽, -2);
    lp格.setMargins(dp(2), dp(1), dp(2), dp(1));
    格.setLayoutParams(lp格);
    var 面 = new android.widget.FrameLayout(context);
    面.setLayoutParams(new android.widget.LinearLayout.LayoutParams(宽, 宽));
    格.addView(面);
    var b64 = 项.编号 ? 缩略取自缓存(项.编号) : null;
    var 已图 = false;
    if (b64) {
        try {
            var 字节 = android.util.Base64.decode(b64, android.util.Base64.DEFAULT);
            var bmp = android.graphics.BitmapFactory.decodeByteArray(字节, 0, 字节.length);
            if (bmp) {
                var iv = new android.widget.ImageView(context);
                iv.setLayoutParams(new android.widget.FrameLayout.LayoutParams(-1, -1));
                iv.setScaleType(android.widget.ImageView.ScaleType.CENTER_CROP);
                iv.setImageBitmap(bmp);
                面.addView(iv);
                已图 = true;
            }
        } catch (e) {}
    }
    if (!已图) {   // 无缩略先占位后补（占位=类型徽标/名字首字）
        var 占 = new android.widget.TextView(context);
        占.setLayoutParams(new android.widget.FrameLayout.LayoutParams(-1, -1));
        占.setGravity(android.view.Gravity.CENTER);
        var 徽 = 成品类型徽标(项.名);
        占.setText(徽 === "🖼" ? (项.名 || "？").charAt(0) : 徽);
        占.setTextSize(18);
        占.setTextColor(0xFFEEEEEE | 0);
        占.setBackgroundColor(0xFF22262C | 0);
        面.addView(占);
    }
    if (成品类型布尔(项.名)) {   // 视频▶角标
        var 角 = new android.widget.TextView(context);
        var lp角 = new android.widget.FrameLayout.LayoutParams(-2, -2);
        lp角.gravity = android.view.Gravity.TOP | android.view.Gravity.RIGHT;
        角.setLayoutParams(lp角);
        角.setText("▶");
        角.setTextSize(11);
        角.setTextColor(0xFFFFB300 | 0);
        角.setBackgroundColor(0x99000000 | 0);
        角.setPadding(dp(2), 0, dp(2), 0);
        面.addView(角);
    }
    var 名 = new android.widget.TextView(context);
    名.setText(镜像项名(项.名));
    名.setTextSize(8);
    名.setTextColor(成品批败[项.路径] ? (0xFFFF5252 | 0) : (0xFFCCCCCC | 0));   // v1.80 批量失败标红可重试
    名.setSingleLine(true);
    名.setGravity(android.view.Gravity.CENTER);
    名.setLayoutParams(new android.widget.LinearLayout.LayoutParams(宽, -2));
    格.addView(名);
    // v1.80 多选勾角标（左下 ✔，多选态才显）
    var 勾标 = new android.widget.TextView(context);
    var lp勾 = new android.widget.FrameLayout.LayoutParams(-2, -2);
    lp勾.gravity = android.view.Gravity.BOTTOM | android.view.Gravity.LEFT;
    勾标.setLayoutParams(lp勾);
    勾标.setText("✔");
    勾标.setTextSize(11);
    勾标.setTextColor(0xFFFFFFFF | 0);
    勾标.setBackgroundColor(0xFF2E7D32 | 0);
    勾标.setPadding(dp(2), 0, dp(2), 0);
    勾标.setVisibility(成品勾[项.路径] ? 0 : 8);
    面.addView(勾标);
    // v1.80 多选态点格=勾/取消；非多选点格=取回（v1.78 行为不变）；长按=进/出多选
    格.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function (v) {
            if (成品批中) { 顶条闪("批量取回进行中，稍等"); return; }
            if (!成品多选) { 取回成品(项); return; }
            if (成品勾[项.路径]) { delete 成品勾[项.路径]; 勾标.setVisibility(8); }
            else { 成品勾[项.路径] = 1; 勾标.setVisibility(0); }
            更新多选底条();
        }
    }));
    格.setOnLongClickListener(new JavaAdapter(android.view.View.OnLongClickListener, {
        onLongClick: function (v) {
            if (成品批中) { 顶条闪("批量取回进行中，稍等"); return true; }
            if (!成品多选) { 成品多选 = true; 成品勾 = {}; 成品勾[项.路径] = 1; 显批量底条(); }
            else { 收成品多选(); }        // 再长按退出多选（清勾）
            画成品清单();
            return true;
        }
    }));
    return 格;
}
function 取回成品(it) {
    if (成品等键) { 顶条闪("上一个还在取回，稍等"); return; }
    // v1.68：统一反馈（get 受理帧即算电脑回应，等待即刻解除）
    if (!带反馈发送(造get(it.路径), null, "正在跟电脑传成品上R2…")) return;
    成品等键 = { 名: it.名, 大小: it.大小 };
}
function 收成品键(m) {
    var 键 = String(m["键"] || "");
    if (成品批中) { 批量收键(键); return; }   // v1.80 批量链路接管（逐个走 get）
    var 等 = 成品等键; 成品等键 = null;
    var 名 = (等 && 等.名) || 路名(键);
    顶条闪("云端就绪，开始下载 " + 名 + " …");
    var 落盘 = 成品目录 + 名;
    new java.lang.Thread(new JavaAdapter(java.lang.Runnable, {
        run: function () {
            try {
                files.ensureDir(成品目录);
                var r = R2对象GET(键, 落盘);
                if (!r.ok) { 顶条闪("下载失败：" + r.err); 记日志("成品下载失败 " + 键 + "：" + r.err); return; }
                记日志("成品已下载：" + 落盘 + "（" + r.大小 + "B）");
                var d = R2对象DEL(键);   // 清理约定：下载完即删云端中转件
                记日志("del " + 键 + "：" + (d.ok ? "已清" : ("失败 " + d.err)));
                顶条闪("已下载到 Download/FF成品/" + 名);
            } catch (e) { 记日志("成品下载线程异常：" + e); 顶条闪("下载线程异常：" + e); }
        }
    })).start();
}
// —— v1.80 成果多选底条 + 批量取回（老板令「可以单个拿，也可以批量拿货」）——
// 逐个走现有 get 链路：批量取回开始→步（发get+20秒看门狗）→收成品键 批量分支→R2下载线程→完成/失败→下一项；
// 失败标红不拦整体、失败项勾保留可重试；进行中防重入（长按/点格/再点批量全拦）
function 成品勾数() { var n = 0; for (var k in 成品勾) n++; return n; }
function 显批量底条() {
    界面跑(function () {
        try { ui.selBar.setVisibility(0); } catch (e) {}
        try { ui.selProg.setText(""); } catch (e2) {}
        try { ui.selCount.setText(多选底条文本(成品勾数())); } catch (e3) {}
    });
}
function 收成品多选() {
    成品多选 = false; 成品勾 = {};
    界面跑(function () { try { ui.selBar.setVisibility(8); } catch (e) {} });
}
function 更新多选底条() {
    界面跑(function () { try { ui.selCount.setText(多选底条文本(成品勾数())); } catch (e) {} });
}
function 批量取回开始() {
    if (成品批中) { 顶条闪("批量取回进行中，别急"); return; }
    if (!成品多选) { 顶条闪("先长按成品格进多选"); return; }
    var 单s = [];
    for (var i = 0; i < 成品.任务s.length; i++) { if (成品勾[成品.任务s[i].路径]) 单s.push(成品.任务s[i]); }
    if (!单s.length) { 顶条闪("先勾上要取回的成品格"); return; }
    成品批中 = true; 成品批队列 = 单s; 成品批总 = 单s.length;
    成品批序 = 0; 成品批完 = 0; 成品批败 = {}; 成品批在途 = null;
    顶条闪("批量取回开始，共 " + 成品批总 + " 项");
    批量取回步();
}
function 批量取回步() {
    if (!成品批中) return;
    if (!成品批队列.length) { 批量收尾(); return; }
    成品批序++;
    var it = 成品批队列[0];
    界面跑(function () { try { ui.selProg.setText(批量进度文本(成品批序, 成品批总, it.名)); } catch (e) {} });
    成品批定时 = setTimeout(function () {     // 看门狗：get 发出 20 秒没等到键判失败进下一项
        if (!成品批中) return;
        成品批定时 = null;
        批量标败(it, "电脑没回应（20秒）");
        批量下一项();
    }, 20000);
    if (!带反馈发送(造get(it.路径), null, "批量取回(" + 成品批序 + "/" + 成品批总 + ") " + it.名 + "…")) {
        if (成品批定时) { clearTimeout(成品批定时); 成品批定时 = null; }
        批量标败(it, "发送失败");
        setTimeout(function () { 批量下一项(); }, 300);
    } else {
        成品批在途 = it;
    }
}
function 批量收键(键) {                     // 收成品键 批量分支：云端键就绪→下载线程→完成/失败→下一项
    if (成品批定时) { clearTimeout(成品批定时); 成品批定时 = null; }
    var it = 成品批在途 || { 名: 路名(键), 路径: "" };
    成品批在途 = null;
    var 名 = it.名 || 路名(键);
    顶条闪("云端就绪，开始下载 " + 名 + " …");
    new java.lang.Thread(new JavaAdapter(java.lang.Runnable, {
        run: function () {
            var 败 = "";
            try {
                var 落盘 = 成品目录 + 名;
                files.ensureDir(成品目录);
                var r = R2对象GET(键, 落盘);
                if (!r.ok) { 败 = r.err; 记日志("批量下载失败 " + 键 + "：" + 败); }
                else {
                    记日志("成品已下载：" + 落盘 + "（" + r.大小 + "B）");
                    var d = R2对象DEL(键);   // 清理约定同单个：下载完即删云端中转件
                    记日志("del " + 键 + "：" + (d.ok ? "已清" : ("失败 " + d.err)));
                }
            } catch (e) { 败 = String(e); }
            界面跑(function () {
                if (!成品批中) return;                 // 批量被取消：本件照常落盘不再打扰
                if (败) 批量标败(it, 败); else 成品批完++;
                setTimeout(function () { 批量下一项(); }, 200);
            });
        }
    })).start();
}
function 批量下一项() {
    if (!成品批中) return;
    if (成品批队列.length) 成品批队列.shift();
    批量取回步();
}
function 批量标败(it, err) {
    成品批败[it.路径 || it.名] = String(err || "失败");
    记日志("批量取回失败 " + (it.名 || "") + "：" + err);
}
function 批量收尾() {
    成品批中 = false; 成品批在途 = null;
    var 败N = 0; for (var k in 成品批败) 败N++;
    // 成功项移出勾选（失败项留着可重试）
    for (var i = 0; i < 成品.任务s.length; i++) {
        var p = 成品.任务s[i].路径;
        if (!成品批败[p] && 成品勾[p]) delete 成品勾[p];
    }
    界面跑(function () {
        try { ui.selProg.setText(""); } catch (e0) {}
        if (败N) {
            顶条长闪("已取回 " + 成品批完 + "/" + 成品批总 + " 项到 Download/FF成品/，" + 败N + " 项失败已标红（勾着可再点批量取回重试）", 9000);
            if (!成品勾数()) 收成品多选();
            else { try { ui.selCount.setText(多选底条文本(成品勾数())); } catch (e1) {} }
        } else {
            顶条长闪("已取回 " + 成品批完 + " 项到 Download/FF成品/", 6000);
            收成品多选();
        }
        画成品清单();     // 重画：失败红名/勾角标状态刷新
    });
}
function 批量取消(静默) {
    var 进行中 = 成品批中;
    成品批中 = false;
    if (成品批定时) { clearTimeout(成品批定时); 成品批定时 = null; }
    成品批队列 = []; 成品批在途 = null;
    收成品多选();
    画成品清单();
    if (!静默 && 进行中) 顶条闪("批量取回已取消");
}
// ============================================================
// v1.82⑩ 文件管理器浏览器（照抄 网页图片批量下载器 相册模块，拆解报告 _相册模块拆解报告_261217.md）
//   双岔路共用一套界面：fm岔路="local"(files.listDir 直读手机文件系统，全功能管理) | "cloud"(服务端 dir/thumb 指令喂数，只读+取回+参/目入库)
//   照抄清单：多选核心/徽圈/底部两条XML/剪贴板/建夹/夹卡渲染/文件原语；剥离：.fox加密/云同步钩子/排序位/回收站60秒撤回
// ============================================================
// ═══════ 【文件浏览器部分·⑩新浏览器】开始 ═══════
var fm岔路 = "local";                 // "local"=手机本地文件系统直读 | "cloud"=云端电脑（dir 指令）
var fm本地根 = "/storage/emulated/0"; // 本地岔路起点
var fm本地目录 = fm本地根;            // 本地岔路当前目录
var fm云端目录 = "";                  // 云端岔路当前目录（""=根=盘符列表）
var fm展开集 = {};                    // 本地岔路已展开夹 {路径:true}
var fm选择模式 = false;               // 文件多选态
var fm选中 = {};                      // 路径 → true（照抄 相册选中{}）
var fm选序 = [];                      // 勾选先后保序（照抄 相册选序[]）
var fm区间起 = null;                  // 连选起点（照抄 相册区间起）
var fm夹选模式 = false;               // 文件夹多选态（本地岔路）
var fm夹选中 = {}; var fm夹选序 = [];
var fm当前图组 = [];                  // 当前层文件序（网格+全选范围，照抄 相册当前图组）
var fm夹当前组 = [];                  // 当前层夹序（夹全选范围）
var fm剪贴板 = null;                  // { 动作:"移动"|"复制", 表:[路径], 夹:bool }（照抄）
var fm粘贴中 = false;
var fm剪贴目标 = "";
var fm载图队 = [];                    // 缩略图载入队列 {img,path}
var fm载图工在跑 = false;
var fm格宽px = 320;
var fm图扩展 = /\.(jpe?g|png|webp|gif|bmp)$/i;
var fm视扩展 = /\.(mp4|avi|mov|mkv|flv|webm|wmv|3gp)$/i;
// 纯函数：多选底条计数文本（node 可断言，照抄 已选 x / y 口径）
function fm底条文本(勾数, 总数) {
    勾数 = parseInt(勾数, 10) || 0; 总数 = parseInt(总数, 10) || 0;
    if (总数 <= 0) return "已选 " + 勾数 + " 项";
    return "已选 " + 勾数 + " / " + 总数;
}
// 纯函数：岔路钮显示名（node 可断言；非本岔路值钳回 local）
function fm岔路钮文本(岔路) { return 岔路 === "cloud" ? "云端电脑" : "本地文件"; }
function fm拼路径(根, 项) {   // 照抄 拼路径
    var s = String(项);
    if (s.indexOf("/") >= 0) return s;
    return String(根).replace(/\/+$/, "") + "/" + s;
}
function fm是图(p) { return fm图扩展.test(String(p)); }
function fm是视(p) { return fm视扩展.test(String(p)); }
function fm防覆盖(目标, 名) {   // 照抄 防覆盖 口径：同名加 (1)(2)…
    var dst = String(目标).replace(/\/+$/, "") + "/" + 名;
    if (!files.exists(dst)) return dst;
    var 点 = 名.lastIndexOf("."), 基 = 点 > 0 ? 名.substring(0, 点) : 名, 缀 = 点 > 0 ? 名.substring(点) : "";
    for (var i = 1; i < 999; i++) { var 试 = String(目标).replace(/\/+$/, "") + "/" + 基 + " (" + i + ")" + 缀; if (!files.exists(试)) return 试; }
    return dst;
}
function fm数媒体(夹, 递归) {   // 照抄 数图 口径：图+视频都算
    var n = 0, list = [];
    try { list = files.listDir(夹); } catch (e) { return 0; }
    for (var i = 0; i < list.length; i++) {
        var p = fm拼路径(夹, list[i]), isD = false;
        try { isD = files.isDir(p); } catch (e) {}
        if (isD) { if (递归) n += fm数媒体(p, true); }
        else if (fm是图(p) || fm是视(p)) n++;
    }
    return n;
}
function fm夹首图(夹) {   // 夹封面用：第一个媒体文件
    var list = [];
    try { list = files.listDir(夹); } catch (e) { return ""; }
    for (var i = 0; i < list.length; i++) {
        var p = fm拼路径(夹, list[i]);
        try { if (!files.isDir(p) && (fm是图(p) || fm是视(p))) return p; } catch (e2) {}
    }
    return "";
}
function fm夹封面格(夹, n) {   // 照抄 夹封面格 口径：前 n 个媒体路径
    var 出 = [], list = [];
    try { list = files.listDir(夹); } catch (e) { return 出; }
    for (var i = 0; i < list.length && 出.length < n; i++) {
        var p = fm拼路径(夹, list[i]);
        try { if (!files.isDir(p) && (fm是图(p) || fm是视(p))) 出.push(p); } catch (e2) {}
    }
    return 出;
}
// —— 缩略图载入工（照抄 队列模式，去内存哨兵/虚拟化；BitmapFactory 降采样防 OOM）——
function fm入载图队(g) { fm载图队.push(g); fm起载图工(); }
function fm起载图工() {
    if (fm载图工在跑) return;
    fm载图工在跑 = true;
    new java.lang.Thread(new JavaAdapter(java.lang.Runnable, {
        run: function () {
            while (true) {
                var g = fm载图队.shift();
                if (!g) { fm载图工在跑 = false; return; }
                try {
                    var 边 = fm格宽px > 0 ? fm格宽px : 320;
                    var 尺寸 = new android.graphics.BitmapFactory.Options();
                    尺寸.inJustDecodeBounds = true;
                    android.graphics.BitmapFactory.decodeFile(g.path, 尺寸);
                    if (尺寸.outWidth <= 0) { continue; }
                    var 采 = 1;
                    while (尺寸.outWidth / (采 * 2) >= 边) 采 *= 2;
                    var op = new android.graphics.BitmapFactory.Options();
                    op.inSampleSize = 采;
                    var bmp = android.graphics.BitmapFactory.decodeFile(g.path, op);
                    if (bmp) 界面跑(function () { try { g.img.setImageBitmap(bmp); } catch (e) {} });
                } catch (e) {}
            }
        }
    })).start();
}
// —— 多选核心（照抄 相册进入选择/退出/切换/区间/全选 15120-15514，剥排序位）——
function fm进入选择(p) {
    if (fm剪贴板) { fm刷剪贴板条(); 顶条闪("先点「粘贴」或「放弃」，再做别的"); return; }
    if (fm夹选模式) fm夹退出选择();
    fm选择模式 = true; fm选中 = {}; fm选序 = []; fm区间起 = null;
    if (p) { fm选中[p] = true; fm选序.push(p); }
    fm刷新选择显示();
    记日志("文件管理器：进入多选");
}
function fm退出选择() {
    fm选择模式 = false; fm选中 = {}; fm选序 = []; fm区间起 = null;
    fm夹选模式 = false; fm夹选中 = {}; fm夹选序 = [];
    try { ui.fmSelBar.setVisibility(8); } catch (e) {}
    try { ui.fmFdBar.setVisibility(8); } catch (e2) {}
    fm刷新圈外观(); fm刷夹卡外观();
}
function fm选区间(a, b) {   // 照抄 相册选区间：a..b 全勾（含两端）
    var 组 = fm当前图组 || [], ia = -1, ib = -1;
    for (var i = 0; i < 组.length; i++) { if (组[i] === a) ia = i; if (组[i] === b) ib = i; }
    if (ia < 0 || ib < 0) { fm区间起 = null; 顶条闪("连选没成：起点或终点不在当前列表"); fm刷新选择显示(); return false; }
    var 低 = Math.min(ia, ib), 高 = Math.max(ia, ib);
    for (var j = 低; j <= 高; j++) { var pp = 组[j]; if (!fm选中[pp]) { fm选中[pp] = true; fm选序.push(pp); } }
    fm区间起 = null;
    顶条闪("已连选 " + (高 - 低 + 1) + " 项");
    fm刷新选择显示();
    return true;
}
function fm切换选中(p) {   // 照抄 相册切换选中（连选起点逻辑保留）
    if (fm区间起 && p && p !== fm区间起 && fm选中[fm区间起]) { fm选区间(fm区间起, p); return; }
    if (fm选中[p]) { delete fm选中[p]; var k = fm选序.indexOf(p); if (k >= 0) fm选序.splice(k, 1); if (fm区间起 === p) fm区间起 = null; }
    else { fm选中[p] = true; fm选序.push(p); }
    fm刷新选择显示();
}
function fm选中数() { var n = 0; for (var k in fm选中) if (fm选中[k]) n++; return n; }
function fm选中路径们() { var out = []; for (var k in fm选中) if (fm选中[k]) out.push(k); return out; }
function fm全选() { for (var i = 0; i < fm当前图组.length; i++) fm选中[fm当前图组[i]] = true; fm刷新选择显示(); }
function fm夹进入选择(p) {
    if (fm剪贴板) {   // 照抄：剪贴板待命——长按夹=选作粘贴目标
        fm剪贴目标 = p;
        fm刷剪贴板条();
        顶条闪("目标＝「" + 路名(p) + "」：点「粘贴」或「放弃」");
        return;
    }
    if (fm选择模式) fm退出选择();
    fm夹选模式 = true; fm夹选中 = {}; fm夹选序 = [];
    if (p) { fm夹选中[p] = true; fm夹选序.push(p); }
    fm刷夹卡外观(); fm刷选择条();
    记日志("文件管理器：进入文件夹多选");
}
function fm夹退出选择() {
    fm夹选模式 = false; fm夹选中 = {}; fm夹选序 = [];
    fm刷夹卡外观(); fm刷选择条();
}
function fm夹切换选中(p) {
    if (fm夹选中[p]) { delete fm夹选中[p]; var k = fm夹选序.indexOf(p); if (k >= 0) fm夹选序.splice(k, 1); }
    else { fm夹选中[p] = true; fm夹选序.push(p); }
    fm刷夹卡外观(); fm刷选择条();
}
function fm夹选中数() { var n = 0; for (var k in fm夹选中) if (fm夹选中[k]) n++; return n; }
function fm夹选中路径们() { var out = []; for (var k in fm夹选中) if (fm夹选中[k]) out.push(k); return out; }
function fm夹全选() {
    fm夹选中 = {}; fm夹选序 = [];
    for (var i = 0; i < fm夹当前组.length; i++) { fm夹选中[fm夹当前组[i]] = true; fm夹选序.push(fm夹当前组[i]); }
    fm刷夹卡外观(); fm刷选择条();
}
// —— 徽圈（照抄 圈背景/设格徽/相册建圈/刷新相册圈外观，剥排序位「此后/此前」）——
function fm圈背景(选) {
    var d = new android.graphics.drawable.GradientDrawable();
    d.setShape(android.graphics.drawable.GradientDrawable.OVAL);
    if (选) { d.setColor(android.graphics.Color.argb(0xAA, 0x1F, 0xA5, 0x3C)); d.setStroke(2, android.graphics.Color.WHITE); }
    else { d.setStroke(3, android.graphics.Color.WHITE); }
    return d;
}
function fm起徽背景(启) {
    var d = new android.graphics.drawable.GradientDrawable();
    d.setShape(android.graphics.drawable.GradientDrawable.OVAL);
    if (启) { d.setColor(android.graphics.Color.argb(0xE6, 0x00, 0x00, 0x00)); d.setStroke(2, android.graphics.Color.parseColor("#FF00E5FF")); }
    else { d.setStroke(2, android.graphics.Color.WHITE); }
    return d;
}
function fm设格徽(tv, 选, 号) {   // 照抄 设格徽（态缓存进 tag，变了才重画）
    if (!tv) return;
    try {
        var 密 = context.getResources().getDisplayMetrics().density || 1;
        var 边 = Math.round(41 * 密);
        var lp = tv.getLayoutParams();
        if (!lp) return;
        var 号文 = 号 ? String(号) : "";
        var 态 = 选 ? ("1#" + 号文) : "0";
        var 旧态 = null;
        try { 旧态 = tv.getTag(); } catch (e0) {}
        if (旧态 === null || String(旧态) !== 态) {
            try { tv.setTag(态); } catch (e1) {}
            lp.width = 边; lp.height = 边;
            tv.setPadding(0, 0, 0, 0);
            tv.setTextSize(24);
            tv.setText(选 ? (号文 || "✓") : "");
            tv.setBackground(fm圈背景(选));
            tv.setTextColor(android.graphics.Color.WHITE);
            tv.setLayoutParams(lp);
        }
        tv.setVisibility(fm选择模式 ? 0 : 8);
        try { if (选) tv.bringToFront(); } catch (e2) {}
    } catch (e3) {}
}
function fm建圈(g) {   // 照抄 相册建圈：左下 41dp 圆圈，点圈=勾/取消（点图本体=看图）；长按圈=设连选起点
    try {
        var 密 = context.getResources().getDisplayMetrics().density || 1;
        var 圈 = new android.widget.TextView(context);
        var 圈边 = Math.round(41 * 密);
        var clp = new android.widget.FrameLayout.LayoutParams(圈边, 圈边);
        clp.gravity = android.view.Gravity.BOTTOM | android.view.Gravity.LEFT;
        clp.leftMargin = Math.round(5 * 密); clp.bottomMargin = Math.round(5 * 密);
        圈.setLayoutParams(clp);
        圈.setTextSize(24); 圈.setTextColor(android.graphics.Color.WHITE);
        圈.setGravity(android.view.Gravity.CENTER);
        圈.setVisibility(8);
        圈.setClickable(true);
        (function (路径) {
            圈.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
                onClick: function (v) { try { fm切换选中(路径); } catch (eC) {} }
            }));
            圈.setOnLongClickListener(new JavaAdapter(android.view.View.OnLongClickListener, {
                onLongClick: function (v) { try { if (fm选择模式) { fm区间起 = 路径; 顶条闪("连选起点已设，再点另一项圈=区间全选"); fm刷新圈外观(); } } catch (eL) {} return true; }
            }));
        })(g.path);
        g.框.addView(圈);
        g.圈 = 圈;
    } catch (e) {}
}
function fm刷起徽(圈, 路径) {   // 照抄 刷起徽 简版：右上角「起」小徽，只有一张被选中时出现
    try {
        var box = 圈.getParent();
        if (!box) return;
        var 徽 = null;
        for (var i = 0; i < box.getChildCount(); i++) {
            var v = box.getChildAt(i);
            try { if (v && v.getContentDescription && String(v.getContentDescription()) === "fm起徽") { 徽 = v; break; } } catch (e0) {}
        }
        if (!徽) {
            var 密 = context.getResources().getDisplayMetrics().density || 1;
            var 边 = Math.round(21 * 密);
            徽 = new android.widget.TextView(context);
            var lp = new android.widget.FrameLayout.LayoutParams(边, 边);
            lp.gravity = android.view.Gravity.TOP | android.view.Gravity.RIGHT;
            lp.rightMargin = Math.round(5 * 密); lp.topMargin = Math.round(5 * 密);
            徽.setLayoutParams(lp);
            徽.setTextSize(10);
            徽.setText("起");
            徽.setTextColor(android.graphics.Color.WHITE);
            徽.setGravity(android.view.Gravity.CENTER);
            徽.setContentDescription("fm起徽");
            徽.setVisibility(8);
            box.addView(徽);
        }
        var 是起 = !!(fm区间起 && fm区间起 === 路径);
        var 该显 = (fm选择模式 && 路径 && fm选中[路径] && (是起 || fm选中数() === 1));
        if (!该显) { 徽.setVisibility(8); return; }
        徽.setVisibility(0);
        徽.setBackground(fm起徽背景(是起));
        try { 徽.setTextColor(是起 ? android.graphics.Color.parseColor("#FF00E5FF") : android.graphics.Color.WHITE); } catch (eC) {}
    } catch (e) {}
}
function fm刷新圈外观() {
    for (var i = 0; i < fm相册格.length; i++) {
        var g = fm相册格[i];
        if (!g.圈) { if (!fm选择模式) continue; fm建圈(g); if (!g.圈) continue; }
        try {
            var 选 = !!fm选中[g.path];
            fm设格徽(g.圈, 选, 选 ? (fm选序.indexOf(g.path) + 1) : 0);
            if (选) { try { g.圈.bringToFront(); } catch (e0) {} }
            fm刷起徽(g.圈, g.path);
        } catch (e) {}
    }
}
function fm刷新选择显示() { fm刷新圈外观(); fm刷选择条(); fm刷夹卡外观(); }
// —— 底部两条 + 剪贴板条 刷新（照抄 刷新相册选择条/刷新剪贴板条）——
function fm刷选择条() {
    try {
        ui.fmSelBar.setVisibility(fm选择模式 ? 0 : 8);
        if (fm选择模式) {
            ui.fmAsInfo.setText(fm底条文本(fm选中数(), fm当前图组.length));
            var 云 = fm岔路 === "cloud";
            ui.fmAsSend.setText(云 ? "取回" : "传电脑");
            ui.fmAsRef.setVisibility(云 ? 0 : 8);
            ui.fmAsTgt.setVisibility(云 ? 0 : 8);
            ui.fmAsMk.setVisibility(云 ? 8 : 0);
            ui.fmAsMove.setVisibility(云 ? 8 : 0);
            ui.fmAsCopy.setVisibility(云 ? 8 : 0);
            ui.fmAsDel.setVisibility(云 ? 8 : 0);
        }
    } catch (e) {}
    try {
        ui.fmFdBar.setVisibility(fm夹选模式 ? 0 : 8);
        if (fm夹选模式) ui.fmFsInfo.setText(fm底条文本(fm夹选中数(), fm夹当前组.length));
    } catch (e2) {}
}
function fm刷岔路钮() {
    try {
        圆角(ui.fmModeLocal, fm岔路 === "local" ? 0xFF24516B : 0xFF2A2D33, 8);
        圆角(ui.fmModeCloud, fm岔路 === "cloud" ? 0xFF24516B : 0xFF2A2D33, 8);
        ui.fmNewDir.setVisibility(fm岔路 === "local" ? 0 : 8);
    } catch (e) {}
}
function fm刷剪贴板条() {   // 绑定统一在绑定区（fmClipPaste/fmClipDrop），这里只管显隐+文本
    try {
        if (!fm剪贴板) { ui.fmClipBar.setVisibility(8); return; }
        var 目标 = String(fm剪贴目标 || fm本地根).replace(/\/+$/, "");
        var 名 = (目标 === fm本地根) ? "根目录" : 路名(目标);
        var 量 = fm剪贴板.表.length + (fm剪贴板.夹 ? " 个夹" : " 张图");
        ui.fmClipText.setText(量 + " → 「" + 名 + "」");
        ui.fmClipBar.setVisibility(0);
    } catch (eB) {}
}
// —— 剪贴板（照抄 10219-10357，剥 同_意图*/触发同步/搬入防交叉/收藏）——
function fm复制一张图(src, 目标) {   // 照抄 复制一张图：流式 64K
    try {
        var dst = fm防覆盖(目标, 路名(src));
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
function fm搬一项图(src, dst) {   // 照抄 搬一项图：同卷改名；跨卷复制校验大小一致才删原件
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
        try { files.remove(dst); } catch (eRd) {}
        return false;
    } catch (e) { try { files.remove(dst); } catch (eRd2) {} return false; }
}
function fm移一张图(src, 目标) {   // 照抄 移一张图（剥缩略跟搬/收藏/云同步）
    try {
        var 源目录 = String(src).replace(/\/[^\/]*$/, "");
        if (源目录 === String(目标).replace(/\/+$/, "")) return src;
        var dst = fm防覆盖(目标, 路名(src));
        var ok = false;
        try { ok = new java.io.File(src).renameTo(new java.io.File(dst)); } catch (e1) {}
        if (!ok) ok = fm搬一项图(src, dst);
        return ok ? dst : "";
    } catch (e) { return ""; }
}
function fm树统计(p) {   // 照抄 树统计：跨卷搬运校验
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
function fm夹复制整树(src, dst) {   // 照抄 夹复制整树：递归复制，返回件数（-1=失败）
    var n = 0;
    try {
        files.ensureDir(dst + "/");
        var 名 = files.listDir(src) || [];
        for (var i = 0; i < 名.length; i++) {
            var q = src + "/" + 名[i], isD = false;
            try { isD = files.isDir(q); } catch (e) {}
            if (isD) { var r = fm夹复制整树(q, dst + "/" + 名[i]); if (r < 0) return -1; n += r; }
            else { if (!fm复制一张图(q, dst)) return -1; n++; }
        }
        return n;
    } catch (e) { return -1; }
}
function fm夹移动(p, dst) {   // 照抄 夹移动：同卷改名；跨卷整树复制校验后删原件
    var s = String(p).replace(/\/+$/, "");
    var ok = false;
    try { if (new java.io.File(s).renameTo(new java.io.File(dst))) ok = true; } catch (e) {}
    if (!ok) {
        var 件 = fm夹复制整树(s, dst);
        if (件 >= 0) {
            try {
                var a = fm树统计(s), b = fm树统计(dst);
                if (a.件 === b.件 && a.字节 === b.字节) ok = files.remove(s);
                else { try { files.remove(dst); } catch (eRB) {} }
            } catch (eT) {}
        }
    }
    return ok;
}
function fm执行夹移动(p, 目标) {   // 照抄 执行夹移动（剥收藏/云同步；展开集搬移保留）
    try {
        var sP = String(p).replace(/\/+$/, ""), dP = String(目标 || "").replace(/\/+$/, "");
        if (!dP || dP === sP || dP.indexOf(sP + "/") === 0) return "";
        var dst = fm防覆盖(目标, 路名(p));
        if (!fm夹移动(p, dst)) return "";
        try {
            var 新集 = {};
            for (var k in fm展开集) {
                if (k === p) 新集[dst] = true;
                else if (k.indexOf(p + "/") === 0) 新集[dst + k.substring(p.length)] = true;
                else 新集[k] = true;
            }
            fm展开集 = 新集;
        } catch (eR) {}
        return dst;
    } catch (e) { return ""; }
}
function fm进剪贴板(动作, 表, 是夹) {   // 照抄 进剪贴板
    if (fm粘贴中) { 顶条闪("上一次粘贴还没完成，请等结果出来再操作"); return; }
    if (!表 || !表.length) { 顶条闪("先选中要" + 动作 + "的" + (是夹 ? "文件夹" : "文件")); return; }
    fm剪贴板 = { 动作: 动作, 表: 表.slice(), 夹: !!是夹 };
    var 量0 = 表.length + (是夹 ? " 个夹" : " 张图");
    var 首 = String(表[0] || "").replace(/\/+$/, "");
    fm剪贴目标 = 首.replace(/\/[^\/]*$/, "") || fm本地根;
    try { fm退出选择(); } catch (e1) {}
    fm刷剪贴板条();
    顶条闪("已" + 动作 + " " + 量0 + "：点开目标夹后点「粘贴」，「放弃」取消");
    记日志("fm剪贴板：" + 动作 + " " + 表.length + (是夹 ? " 个夹" : " 张图") + "，目标=" + fm剪贴目标);
}
function fm放弃剪贴板() {
    if (!fm剪贴板) return;
    fm剪贴板 = null; fm剪贴目标 = "";
    fm刷剪贴板条();
    顶条闪("已放弃");
}
function fm粘贴剪贴板() {   // 照抄 粘贴剪贴板（线程；夹防套娃；剥云同步/防交叉）
    var C = fm剪贴板;
    if (fm粘贴中) { 顶条闪("正在粘贴，请稍等…"); return; }
    if (!C) { 顶条闪("剪贴板是空的，请重新点「移动/复制」"); return; }
    var 目标 = String(fm剪贴目标 || fm本地根).replace(/\/+$/, "");
    try {
        if (!目标 || !files.exists(目标) || !files.isDir(目标)) { 顶条闪("目标文件夹不在了"); return; }
    } catch (eX) { 顶条闪("目标文件夹不在了"); return; }
    var 表 = C.表.slice(), 动作 = C.动作, 是夹 = C.夹;
    fm剪贴板 = null;
    fm粘贴中 = true;
    try { ui.fmClipText.setText("粘贴中…"); ui.fmClipBar.setVisibility(0); } catch (eW) {}
    顶条闪("正在粘贴 " + 表.length + (是夹 ? " 个夹" : " 张图") + "…");
    new java.lang.Thread(new JavaAdapter(java.lang.Runnable, {
        run: function () {
            var 成 = 0, 败 = 0, 跳 = 0, 套娃 = 0;
            for (var i = 0; i < 表.length; i++) {
                var p = 表[i];
                try { if (!files.exists(p)) { 败++; continue; } } catch (e0) { 败++; continue; }
                if (是夹) {
                    var sPz = String(p).replace(/\/+$/, ""), dPz = String(目标 || "").replace(/\/+$/, "");
                    if (!dPz || dPz === sPz || dPz.indexOf(sPz + "/") === 0) { 跳++; if (p !== 目标) 套娃++; continue; }
                    if (动作 === "移动") { var d = fm执行夹移动(p, 目标); if (d) 成++; else 败++; }
                    else { var d2 = fm防覆盖(目标, 路名(p)); if (fm夹复制整树(p, d2) >= 0) 成++; else 败++; }
                } else {
                    if (动作 === "移动") { var d3 = fm移一张图(p, 目标); if (d3 && d3 !== p) 成++; else if (!d3) 败++; else 跳++; }
                    else { var d4 = fm复制一张图(p, 目标); if (d4) 成++; else 败++; }
                }
            }
            记日志("fm剪贴粘贴：" + 动作 + " 成 " + 成 + " / 败 " + 败 + " / 跳 " + 跳 + " → " + 目标);
            界面跑(function () {
                try { fm退出选择(); } catch (e5) {}
                try { 夹收起(); } catch (e5b) {}
                fm刷当前();
                fm粘贴中 = false;
                fm刷剪贴板条();
                var 名2 = (目标 === fm本地根) ? "根目录" : 路名(目标);
                顶条长闪(动作 + "完成：成功 " + 成 + (是夹 ? " 个夹" : " 张") + (跳 ? ("，跳过 " + 跳 + (套娃 ? ("（其中 " + 套娃 + " 个目标在它自己内部）") : "")) : "") + (败 ? ("，失败 " + 败 + "（原件没删）") : "") + " → 「" + 名2 + "」", 9000);
            });
        }
    })).start();
}
// —— 文件操作：删除（剥回收站/撤回体系）+ 改名 ——
function fm删一批(表, 是夹) {
    if (!表 || !表.length) { 顶条闪("先选中要删除的" + (是夹 ? "文件夹" : "文件")); return; }
    var act = (typeof activity !== "undefined" && activity) ? activity : context;
    try {
        new android.app.AlertDialog.Builder(act)
            .setTitle("删除")
            .setMessage("确定删除选中的 " + 表.length + (是夹 ? " 个文件夹（含全部内容）" : " 个文件") + "？此操作不可撤回。")
            .setPositiveButton("删除", new JavaAdapter(android.content.DialogInterface.OnClickListener, {
                onClick: function (d, w) {
                    new java.lang.Thread(new JavaAdapter(java.lang.Runnable, {
                        run: function () {
                            var 成 = 0, 败 = 0;
                            for (var i = 0; i < 表.length; i++) {
                                try { if (files.remove(表[i])) 成++; else 败++; } catch (e) { 败++; }
                            }
                            记日志("fm删除：" + 成 + " 成 / " + 败 + " 败");
                            界面跑(function () {
                                try { fm退出选择(); } catch (e2) {}
                                try { 夹收起(); } catch (e3) {}
                                fm刷当前();
                                顶条闪("已删除 " + 成 + " 项" + (败 ? ("（失败 " + 败 + "）") : ""));
                            });
                        }
                    })).start();
                }
            }))
            .setNegativeButton("取消", null)
            .show();
    } catch (e) { 顶条闪("删除框异常：" + e); }
}
function fm夹改名(p, 新名) {   // 照抄 夹改名（剥缩略跟搬）
    var s = String(p).replace(/\/+$/, "");
    var k = s.lastIndexOf("/");
    var dst = (k > 0 ? s.substring(0, k) : "") + "/" + 新名;
    var ok = false;
    try { if (new java.io.File(s).renameTo(new java.io.File(dst))) ok = true; } catch (e) {}
    if (!ok) { try { ok = !!files.rename(s, 新名); } catch (e2) { ok = false; } }
    return ok ? dst : "";
}
function fm改名弹框(p) {
    var act = (typeof activity !== "undefined" && activity) ? activity : context;
    try {
        android.widget.EditText;   // 引用防剥离
        var 框 = new android.widget.EditText(act);
        框.setText(路名(p));
        框.setTextSize(15);
        框.setSingleLine(true);
        new android.app.AlertDialog.Builder(act)
            .setTitle("重命名")
            .setView(框)
            .setPositiveButton("确定", new JavaAdapter(android.content.DialogInterface.OnClickListener, {
                onClick: function (d, w) {
                    var 新名 = String(框.getText().toString() || "").trim();
                    if (!新名 || /[\\\/:*?"<>|]/.test(新名)) { 顶条闪("名字为空或含非法字符"); return; }
                    var dst = fm夹改名(p, 新名);
                    if (dst) { try { delete fm展开集[p]; if (fm展开集[p]) {} } catch (e1) {} try { delete fm展开集[dst]; } catch (e2) {} fm刷当前(); 顶条闪("已重命名"); }
                    else 顶条闪("重命名失败");
                }
            }))
            .setNegativeButton("取消", null)
            .show();
    } catch (e) { 顶条闪("改名框异常：" + e); }
}
// —— 建夹（照抄 建夹框 简版：所在夹内/夹外/自定位置；新建空夹）——
function fm建夹落位(目, 名, 表) {
    var 新夹 = String(目).replace(/\/+$/, "") + "/" + 名;
    try { files.ensureDir(新夹 + "/"); } catch (e) {}
    if (!表 || !表.length) { fm展开集[新夹] = true; fm刷当前(); 顶条闪("已建 " + 名); return; }
    new java.lang.Thread(new JavaAdapter(java.lang.Runnable, {
        run: function () {
            var 成 = 0, 败 = 0;
            for (var i = 0; i < 表.length; i++) {
                var d = fm移一张图(表[i], 新夹);
                if (d) 成++; else 败++;
            }
            界面跑(function () {
                try { fm退出选择(); } catch (e2) {}
                fm展开集[新夹] = true;
                fm刷当前();
                顶条闪("已建夹并归入 " + 成 + " 项" + (败 ? ("（失败 " + 败 + "）") : ""));
            });
        }
    })).start();
}
function fm建夹框(基, 首父, 表) {   // 照抄 建夹框（三选一位置）
    var act = (typeof activity !== "undefined" && activity) ? activity : context;
    try {
        var 盒 = new android.widget.LinearLayout(act);
        盒.setOrientation(android.widget.LinearLayout.VERTICAL);
        var 边 = Math.round(14 * dp(1));
        盒.setPadding(边, 边, 边, 0);
        var 说 = new android.widget.TextView(act);
        说.setText("把选中的 " + 表.length + " 项移进新文件夹");
        说.setTextSize(13); 说.setTextColor(android.graphics.Color.parseColor("#9E9E9E"));
        盒.addView(说);
        var 号 = 1, 试名 = 基 + 号;
        try { while (files.exists(首父 + "/" + 试名) && 号 < 999) { 号++; 试名 = 基 + 号; } } catch (e0) {}
        var 名框 = new android.widget.EditText(act);
        名框.setText(试名); 名框.setTextSize(15); 名框.setSingleLine(true);
        盒.addView(名框);
        var 组 = new android.widget.RadioGroup(act);
        组.setOrientation(android.widget.RadioGroup.VERTICAL);
        function 单选(t, id, 选中) { var r = new android.widget.RadioButton(act); r.setId(id); r.setText(t); r.setTextSize(14); r.setChecked(!!选中); 组.addView(r); }
        单选("所在夹内（" + 路名(首父) + " 里）", 1, true);
        单选("所在夹外（与母文件夹并列）", 2, false);
        盒.addView(组);
        new android.app.AlertDialog.Builder(act)
            .setTitle("建夹").setView(盒)
            .setPositiveButton("确定", new JavaAdapter(android.content.DialogInterface.OnClickListener, {
                onClick: function (d, w) {
                    var 名 = String(名框.getText().toString() || "").trim();
                    if (!名 || /[\\\/:*?"<>|]/.test(名)) { 顶条闪("名字为空或含非法字符"); return; }
                    var 选 = 组.getCheckedRadioButtonId();
                    if (选 === 2) {
                        var 上 = 首父.substring(0, 首父.lastIndexOf("/"));
                        if (!上 || 上.indexOf(fm本地根) !== 0) 上 = fm本地根;
                        fm建夹落位(上, 名, 表); return;
                    }
                    fm建夹落位(首父, 名, 表);
                }
            }))
            .setNegativeButton("取消", null)
            .show();
    } catch (e) { 顶条闪("建夹框异常：" + e); }
}
function fm多选建夹() {   // 照抄 相册建夹：选中项移进新建文件夹
    var 表 = fm选中路径们();
    if (!表.length) { 顶条闪("先长按选中要归入新夹的文件"); return; }
    var 首 = 表[0], 斜 = 首.lastIndexOf("/");
    var 首父 = 斜 > 0 ? 首.substring(0, 斜) : fm本地根;
    if (首父 !== fm本地根 && 首父.indexOf(fm本地根 + "/") !== 0) { 顶条闪("只能整理本地目录内的文件"); return; }
    fm建夹框(路名(首父) || "新文件夹", 首父, 表);
}
function fm新建空夹() {   // 照抄 新建空夹框（＋夹按钮：当前层建空夹）
    var 目 = fm岔路 === "local" ? fm本地目录 : "";
    if (fm岔路 !== "local") { 顶条闪("云端岔路不支持手机端建夹"); return; }
    try {
        dialogs.rawInput("在【" + (目 === fm本地根 ? "根目录" : 路名(目)) + "】里新建文件夹", "", function (名) {
            名 = String(名 || "").trim();
            if (!名) return;
            if (/[\\\/:*?"<>|]/.test(名)) { 顶条闪("名字里有非法字符"); return; }
            var 全 = 目.replace(/\/+$/, "") + "/" + 名;
            try { files.ensureDir(全 + "/"); fm展开集[全] = true; fm刷当前(); 顶条闪("已建 " + 名); } catch (e) { 顶条闪("建夹失败：" + e); }
        });
    } catch (e) { 顶条闪("建夹框异常：" + e); }
}
// —— 夹卡（照抄 造夹卡 11005-11175，剥加密态/排序位；封面四宫格+勾圈+⋮）——
function fm夹是否展开(p) { return !!fm展开集[p]; }
function fm收起枝(p) {   // 收起 p 及其所有后代枝
    var 新集 = {};
    for (var k in fm展开集) { if (k === p || k.indexOf(p + "/") === 0) continue; 新集[k] = true; }
    fm展开集 = 新集;
}
function 夹收起() { fm展开集 = {}; }
function fm造夹卡(p, 总数, 容器, 缩进dp) {   // 照抄 造夹卡
    var 密 = 1; try { 密 = context.getResources().getDisplayMetrics().density || 1; } catch (eM) {}
    var 展开 = fm夹是否展开(p);
    var wrap = new android.widget.LinearLayout(context);
    wrap.setOrientation(android.widget.LinearLayout.VERTICAL);
    var wlp = new android.widget.LinearLayout.LayoutParams(-1, -2);
    wlp.bottomMargin = Math.round(2 * 密);
    wrap.setLayoutParams(wlp);
    var 头 = new android.widget.LinearLayout(context);
    头.setOrientation(android.widget.LinearLayout.HORIZONTAL);
    头.setGravity(android.view.Gravity.CENTER_VERTICAL);
    var 头高px = Math.round(58 * 密);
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
    var 边 = Math.round(56 * 密);
    var 封 = new android.widget.FrameLayout(context);
    var flp = new android.widget.LinearLayout.LayoutParams(边, 边);
    flp.leftMargin = Math.round(6 * 密);
    封.setLayoutParams(flp);
    try { 封.setBackgroundColor(android.graphics.Color.parseColor("#FF37474F")); } catch (e) {}
    try {
        封.setOutlineProvider(new JavaAdapter(android.view.ViewOutlineProvider, {
            getOutline: function (v, o) { try { o.setRoundRect(0, 0, v.getWidth(), v.getHeight(), Math.round(8 * 密)); } catch (e) {} }
        }));
        封.setClipToOutline(true);
    } catch (e) {}
    头.addView(封);
    var 徽 = new android.widget.TextView(context);
    徽.setTextSize(13); 徽.setTextColor(android.graphics.Color.WHITE);
    徽.setGravity(android.view.Gravity.CENTER);
    徽.setVisibility(fm夹选模式 ? 0 : 8);
    徽.setBackground(fm圈背景(false));
    try { 徽.setLayoutParams(new android.widget.FrameLayout.LayoutParams(Math.round(22 * 密), Math.round(22 * 密), android.view.Gravity.TOP | android.view.Gravity.LEFT)); } catch (eB0) {}
    try { 封.addView(徽); } catch (eB1) {}
    try { 徽.bringToFront(); } catch (eB2) {}
    fm夹格表.push({ 徽: 徽, p: p, 封: 封 });
    (function (盒, 路径, 边长) {
        var 子 = [];
        try { 子 = fm夹封面格(路径, 4); } catch (e) {}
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
            iv.setScaleType(android.widget.ImageView.ScaleType.CENTER_CROP);
            iv.setBackgroundColor(0xFF22262C | 0);
            try { iv.setLayoutParams(子.length ? new android.widget.FrameLayout.LayoutParams(半, 半, 位[k]) : new android.widget.FrameLayout.LayoutParams(边长, 边长, 位[0])); } catch (eL) {}
            try { 盒.addView(iv, 0); } catch (eA) {}
            var 图路 = 子.length ? 子[k] : fm夹首图(路径);
            if (图路 && fm是图(图路)) fm入载图队({ img: iv, path: 图路 });
        }
    })(封, p, 边);
    if (总数 <= 0) {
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
    tv.setText(路名(p));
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
    tv2.setText(总数 > 0 ? (总数 + " 项") : "空");
    tv2.setTextSize(10);
    tv2.setTextColor(android.graphics.Color.parseColor(总数 > 0 ? "#FFA5D6A7" : "#FF90A4AE"));
    行1.addView(tv2);
    var 更多 = new android.widget.TextView(context);
    更多.setText("⋮");
    更多.setTextSize(18);
    更多.setTextColor(android.graphics.Color.parseColor("#FFB0BEC5"));
    更多.setPadding(Math.round(6 * 密), 0, Math.round(2 * 密), 0);
    更多.setClickable(true);
    行1.addView(更多);
    面.addView(行1);
    头.addView(面);
    wrap.addView(头);
    (function (路径, 锚) {
        锚.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
            onClick: function (v) { try { fm夹菜单(路径); } catch (e) { 顶条闪("菜单异常：" + e); } }
        }));
    })(p, 更多);
    var 体 = new android.widget.LinearLayout(context);
    体.setOrientation(android.widget.LinearLayout.VERTICAL);
    体.setLayoutParams(new android.widget.LinearLayout.LayoutParams(-1, -2));
    体.setVisibility(展开 ? 0 : 8);
    try { 体.setBackgroundColor(android.graphics.Color.BLACK); } catch (e) {}
    wrap.addView(体);
    fm夹卡表.push({ p: p, ar: ar, 头: 头, 体: 体, 缩进: 缩进dp || 0 });
    (function (路径) {
        头.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
            onClick: function (v) {
                if (fm夹选模式) { fm夹切换选中(路径); return; }
                fm展开夹(路径);
            }
        }));
        头.setOnLongClickListener(new JavaAdapter(android.view.View.OnLongClickListener, {
            onLongClick: function (v) {
                if (!fm夹选模式) fm夹进入选择(路径); else fm夹切换选中(路径);
                return true;
            }
        }));
    })(p);
    try { 容器.addView(wrap); } catch (e) {}
    if (展开) fm铺展开体(体, p, (缩进dp || 0) + 10);
}
function fm夹菜单(p) {   // 照抄 夹更多菜单 简版：重命名/删除/新建子夹
    var act = (typeof activity !== "undefined" && activity) ? activity : context;
    try {
        var 项名 = ["重命名", "删除此夹（含内容）", "在此新建子夹"];
        new android.app.AlertDialog.Builder(act)
            .setTitle(路名(p))
            .setItems(项名, new JavaAdapter(android.content.DialogInterface.OnClickListener, {
                onClick: function (d, w) {
                    if (w === 0) fm改名弹框(p);
                    else if (w === 1) fm删一批([p], true);
                    else if (w === 2) {
                        try {
                            dialogs.rawInput("在【" + 路名(p) + "】里新建子夹", "", function (名) {
                                名 = String(名 || "").trim();
                                if (!名) return;
                                if (/[\\\/:*?"<>|]/.test(名)) { 顶条闪("名字里有非法字符"); return; }
                                try { files.ensureDir(p.replace(/\/+$/, "") + "/" + 名 + "/"); fm展开集[p.replace(/\/+$/, "")] = true; fm刷当前(); 顶条闪("已建 " + 名); } catch (e) { 顶条闪("建夹失败：" + e); }
                            });
                        } catch (e2) { 顶条闪("输入框异常：" + e2); }
                    }
                }
            }))
            .show();
    } catch (e) { 顶条闪("菜单异常：" + e); }
}
function fm刷夹卡外观() {   // 照抄 刷新夹卡外观：夹勾选徽随态刷
    for (var i = 0; i < fm夹格表.length; i++) {
        var c = fm夹格表[i];
        try {
            var 选 = !!fm夹选中[c.p];
            var 密 = 1; try { 密 = context.getResources().getDisplayMetrics().density || 1; } catch (e0) {}
            if (选) { c.徽.setBackground(fm圈背景(true)); c.徽.setText("✓"); }
            else { c.徽.setBackground(fm圈背景(false)); c.徽.setText(""); }
            c.徽.setVisibility(fm夹选模式 ? 0 : 8);
            try { c.徽.bringToFront(); } catch (e1) {}
        } catch (e) {}
    }
}
// —— 树展开（照抄 展开相册夹 简版：就地展开/收起，剪贴板待命时点夹=换目标）——
function fm展开夹(p) {
    if (fm剪贴板) {
        fm剪贴目标 = p;
        fm刷剪贴板条();
        顶条闪("粘贴目标＝「" + 路名(p) + "」");
        return;
    }
    if (fm夹选模式) { fm夹切换选中(p); return; }
    if (fm展开集[p]) delete fm展开集[p];
    else fm展开集[p] = true;
    fm刷当前();
    fm刷夹卡外观();
}
function fm铺展开体(体, 夹路, 缩进dp) {   // 照抄 铺展开体内容：本夹子夹卡 + 本夹文件网格
    try {
        var 子夹 = [];
        var 媒 = [];
        var 其他 = [];
        var 名 = files.listDir(夹路) || [];
        for (var i = 0; i < 名.length; i++) {
            var p = fm拼路径(夹路, 名[i]);
            var isD = false;
            try { isD = files.isDir(p); } catch (e) {}
            if (isD) 子夹.push(p);
            else if (fm是图(p) || fm是视(p)) 媒.push(p);
            else 其他.push(p);
        }
        fm夹当前组 = [];
        for (var a = 0; a < 子夹.length; a++) {
            fm夹当前组.push(子夹[a]);
            fm造夹卡(子夹[a], fm数媒体(子夹[a], false), 体, 缩进dp);
        }
        if (媒.length || 其他.length) {
            var 网容器 = new android.widget.LinearLayout(context);
            网容器.setOrientation(android.widget.LinearLayout.VERTICAL);
            网容器.setLayoutParams(new android.widget.LinearLayout.LayoutParams(-1, -2));
            体.addView(网容器);
            var 本组 = [];
            for (var b = 0; b < 媒.length; b++) { 本组.push(媒[b]); fm当前图组.push(媒[b]); }
            for (var c = 0; c < 其他.length; c++) { 本组.push(其他[c]); fm当前图组.push(其他[c]); }
            fm铺网格(网容器, 本组);
        }
        if (!子夹.length && !媒.length && !其他.length) {
            var tv = new android.widget.TextView(context);
            tv.setText("（空夹）");
            tv.setTextSize(12);
            tv.setTextColor(android.graphics.Color.parseColor("#FF90A4AE"));
            tv.setPadding(dp(20), dp(6), dp(20), dp(6));
            体.addView(tv);
        }
    } catch (e) { 记日志("fm铺展开体异常：" + e); }
}
// —— 4列网格（照抄 铺相册网格 12087-12163 分批版；cell=FrameLayout+图+▶徽+勾圈；长按进多选）——
function fm铺网格(容器, 图) {
    var dm = context.getResources().getDisplayMetrics();
    var 密 = dm.density || 1;
    var 边 = Math.max(1, Math.round(密));
    var 列 = 4;
    var 左pad = Math.round(8 * 密);
    var W = 0;
    try { W = 容器.getWidth(); } catch (e) {}
    if (W <= 0) { try { W = dm.widthPixels; } catch (e) {} }
    var 格 = Math.floor((W - 2 * 左pad - (列 + 1) * 边) / 列);
    if (格 < 1) 格 = 1;
    fm格宽px = 格;
    var i = 0, cur = null;
    var 每批 = 列 * 10;
    function 铺一批() {
        try {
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
                var lp2 = new android.widget.LinearLayout.LayoutParams(格, 格);
                lp2.setMargins(边, 0, 0, 边);
                框.setLayoutParams(lp2);
                var img = new android.widget.ImageView(context);
                img.setLayoutParams(new android.widget.FrameLayout.LayoutParams(-1, -1));
                img.setScaleType(android.widget.ImageView.ScaleType.CENTER_CROP);
                img.setBackgroundColor(0xFF22262C | 0);
                try { 框.addView(img); } catch (e) {}
                var 路径 = 图[i];
                var 是视 = fm是视(路径);
                var 占 = new android.widget.TextView(context);
                占.setLayoutParams(new android.widget.FrameLayout.LayoutParams(-1, -1));
                占.setGravity(android.view.Gravity.CENTER);
                占.setText(是视 ? "▶" : (fm是图(路径) ? "" : "📄"));
                占.setTextSize(20);
                占.setTextColor(0xFFEEEEEE | 0);
                try { 框.addView(占); } catch (eV) {}
                框.setClickable(true);
                (function (格框, pth, 视) {
                    格框.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
                        onClick: function (v) {
                            if (fm选择模式) return;   // 多选态点本体不动（勾选只认圈，照抄下载器约定）
                            if (fm岔路 === "cloud") { try { 看远端图(pth, 路名(pth)); } catch (eO) { 顶条闪("打不开：" + eO); } return; }
                            try { app.viewFile(pth); } catch (eV2) { 顶条闪("打不开：" + eV2); }
                        }
                    }));
                    格框.setOnLongClickListener(new JavaAdapter(android.view.View.OnLongClickListener, {
                        onLongClick: function (v) {
                            if (!fm选择模式) fm进入选择(pth); else fm切换选中(pth);
                            return true;
                        }
                    }));
                })(框, 路径, 是视);
                try { cur.addView(框); } catch (e) {}
                var g = { img: img, path: 路径, 框: 框, 圈: null, 视: 是视 };
                fm相册格.push(g);
                if (!是视 && fm岔路 === "local" && fm是图(路径)) fm入载图队({ img: img, path: 路径 });
            }
            if (i < 图.length) {
                try { 容器.postDelayed(铺一批, 16); } catch (e) { 铺一批(); }
            } else {
                fm刷新圈外观();
            }
        } catch (e) { 记日志("fm铺网格异常：" + e); }
    }
    铺一批();
}
// —— 渲染（本地树式照抄 渲染相册文件夹；云端单层钻取）——
function fm清列表() {
    try { ui.fmList.removeAllViews(); } catch (e) {}
    fm相册格 = []; fm夹卡表 = []; fm夹格表 = [];
    fm当前图组 = []; fm夹当前组 = [];
    try { ui.fmScroll.scrollTo(0, 0); } catch (e2) {}
}
function fm刷当前() {   // 总入口（照抄 刷新相册 8990）
    if (fm岔路 === "local") fm刷本地();
    else fm刷云端数据();
}
function fm刷本地() {   // 照抄 渲染相册文件夹：根层夹卡树 + 根层散文件网格
    fm清列表();
    try {
        var 根 = fm本地目录;
        ui.fmPath.setText("本地：" + 根);
        var 名 = files.listDir(根) || [];
        var 夹表 = [], 媒 = [], 其他 = [];
        for (var i = 0; i < 名.length; i++) {
            var p = fm拼路径(根, 名[i]);
            var isD = false;
            try { isD = files.isDir(p); } catch (e) {}
            if (isD) 夹表.push(p);
            else if (fm是图(p) || fm是视(p)) 媒.push(p);
            else 其他.push(p);
        }
        夹表.sort(); 媒.sort(); 其他.sort();
        fm夹当前组 = [];
        var 缓冲 = new android.widget.LinearLayout(context);
        缓冲.setOrientation(android.widget.LinearLayout.VERTICAL);
        缓冲.setLayoutParams(new android.widget.LinearLayout.LayoutParams(-1, -2));
        for (var a = 0; a < 夹表.length; a++) {
            fm夹当前组.push(夹表[a]);
            fm造夹卡(夹表[a], fm数媒体(夹表[a], false), 缓冲, 0);
        }
        if (媒.length || 其他.length) {
            var 网容器 = new android.widget.LinearLayout(context);
            网容器.setOrientation(android.widget.LinearLayout.VERTICAL);
            网容器.setLayoutParams(new android.widget.LinearLayout.LayoutParams(-1, -2));
            缓冲.addView(网容器);
            var 本组 = [];
            for (var b = 0; b < 媒.length; b++) { 本组.push(媒[b]); fm当前图组.push(媒[b]); }
            for (var c = 0; c < 其他.length; c++) { 本组.push(其他[c]); fm当前图组.push(其他[c]); }
            fm铺网格(网容器, 本组);
        }
        if (!夹表.length && !媒.length && !其他.length) {
            var tv = new android.widget.TextView(context);
            tv.setText("这里没有文件");
            tv.setTextSize(14);
            tv.setTextColor(android.graphics.Color.parseColor("#FF9E9E9E"));
            tv.setPadding(30, 60, 30, 30);
            缓冲.addView(tv);
        }
        ui.fmList.addView(缓冲);
        fm刷夹卡外观();
    } catch (e) { 记日志("fm刷本地异常：" + e); 顶条闪("浏览本地异常：" + e); }
}
function fm刷云端() {   // 云端岔路：向电脑要目录（dir 指令），回包走 画目录→fm渲染云端
    if (!握手完成) { 顶条闪("还没跟电脑端握手，稍后再看云端"); return; }
    if (!要目录(fm云端目录)) return;
    顶条闪("正在读电脑目录…");
}
function fm刷云端数据() {   // 用已收到的 目录数据 画云端视图（dir 回包到 → 画目录 会调这里）
    fm清列表();
    try {
        ui.fmPath.setText("云端：" + (fm云端目录 || "/（根目录：盘符列表）"));
        var folders = (目录数据 && Array.isArray(目录数据.folders)) ? 目录数据.folders : [];
        var 图 = [];
        if (目录数据 && Array.isArray(目录数据.imgs)) for (var i = 0; i < 目录数据.imgs.length; i++) 图.push(fm拼路径(当前目录, 目录数据.imgs[i]));
        if (目录数据 && Array.isArray(目录数据.vids)) for (var j = 0; j < 目录数据.vids.length; j++) 图.push(fm拼路径(当前目录, 目录数据.vids[j]));
        var 缓冲 = new android.widget.LinearLayout(context);
        缓冲.setOrientation(android.widget.LinearLayout.VERTICAL);
        缓冲.setLayoutParams(new android.widget.LinearLayout.LayoutParams(-1, -2));
        for (var a = 0; a < folders.length; a++) {
            var fp = joinPath(fm云端目录, String(folders[a]));
            fm夹当前组.push(fp);
            var 卡 = new android.widget.LinearLayout(context);
            卡.setOrientation(android.widget.LinearLayout.HORIZONTAL);
            卡.setGravity(android.view.Gravity.CENTER_VERTICAL);
            卡.setClickable(true);
            卡.setLayoutParams(new android.widget.LinearLayout.LayoutParams(-1, -2));
            卡.setPadding(dp(14), dp(8), dp(14), dp(8));
            卡.setBackgroundColor(0xFF1C1C1C | 0);
            var ar = new android.widget.TextView(context);
            ar.setText("▶"); ar.setTextSize(11); ar.setTextColor(0xFFFFD54F | 0);
            ar.setPadding(dp(6), 0, dp(6), 0);
            卡.addView(ar);
            var tv = new android.widget.TextView(context);
            tv.setText("📁 " + String(folders[a]));
            tv.setTextSize(13); tv.setTextColor(0xFFFFFFFF | 0);
            var tlp = new android.widget.LinearLayout.LayoutParams(0, -2, 1);
            tlp.leftMargin = dp(6);
            tv.setLayoutParams(tlp);
            卡.addView(tv);
            (function (路径, 头, 箭) {
                头.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
                    onClick: function (v) {
                        if (fm夹选模式) { fm夹切换选中(路径); return; }
                        if (fm剪贴板) { 顶条闪("云端岔路不用剪贴板，点「放弃」先"); return; }
                        fm云端目录 = 路径;
                        要目录(fm云端目录);
                    }
                }));
                头.setOnLongClickListener(new JavaAdapter(android.view.View.OnLongClickListener, {
                    onLongClick: function (v) { if (!fm夹选模式) fm夹进入选择(路径); else fm夹切换选中(路径); return true; }
                }));
            })(fp, 卡, ar);
            缓冲.addView(卡);
        }
        if (图.length) {
            var 网容器 = new android.widget.LinearLayout(context);
            网容器.setOrientation(android.widget.LinearLayout.VERTICAL);
            网容器.setLayoutParams(new android.widget.LinearLayout.LayoutParams(-1, -2));
            缓冲.addView(网容器);
            for (var b = 0; b < 图.length; b++) fm当前图组.push(图[b]);
            fm铺云端网格(网容器, 图);
        }
        if (目录数据 && 目录数据.trunc) {
            var tvT = new android.widget.TextView(context);
            tvT.setText("（目录已截断，内容不全）");
            tvT.setTextSize(11); tvT.setTextColor(0xFFFFB300 | 0);
            tvT.setPadding(dp(14), dp(4), dp(14), dp(4));
            缓冲.addView(tvT);
        }
        if (!folders.length && !图.length) {
            var tv = new android.widget.TextView(context);
            tv.setText("（这个文件夹里没有子文件夹、图片或视频）");
            tv.setTextSize(13);
            tv.setTextColor(android.graphics.Color.parseColor("#FF8A8F98"));
            tv.setPadding(30, 60, 30, 30);
            缓冲.addView(tv);
        }
        ui.fmList.addView(缓冲);
    } catch (e) { 记日志("fm刷云端数据异常：" + e); }
}
function fm铺云端网格(容器, 图) {   // 云端格：占位徽+▶；缩略经 thb 回包按 格表[f] 回填（应用缩略项 同键口径）
    var dm = context.getResources().getDisplayMetrics();
    var 密 = dm.density || 1;
    var 边 = Math.max(1, Math.round(密));
    var 列 = 4;
    var 左pad = Math.round(8 * 密);
    var W = 0;
    try { W = 容器.getWidth(); } catch (e) {}
    if (W <= 0) { try { W = dm.widthPixels; } catch (e) {} }
    var 格 = Math.floor((W - 2 * 左pad - (列 + 1) * 边) / 列);
    if (格 < 1) 格 = 1;
    var i = 0, cur = null;
    var 每批 = 列 * 10;
    function 铺一批() {
        try {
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
                var lp2 = new android.widget.LinearLayout.LayoutParams(格, 格);
                lp2.setMargins(边, 0, 0, 边);
                框.setLayoutParams(lp2);
                var img = new android.widget.ImageView(context);
                img.setLayoutParams(new android.widget.FrameLayout.LayoutParams(-1, -1));
                img.setScaleType(android.widget.ImageView.ScaleType.CENTER_CROP);
                img.setBackgroundColor(0xFF22262C | 0);
                try { 框.addView(img); } catch (e) {}
                var 路径 = 图[i];
                var f名 = 路名(路径);
                var 是视 = fm是视(f名);
                var 占 = new android.widget.TextView(context);
                占.setLayoutParams(new android.widget.FrameLayout.LayoutParams(-1, -1));
                占.setGravity(android.view.Gravity.CENTER);
                占.setText(是视 ? "▶" : f名.charAt(0));
                占.setTextSize(18);
                占.setTextColor(0xFFEEEEEE | 0);
                占.setBackgroundColor(0xFF22262C | 0);
                try { 框.addView(占); } catch (eV) {}
                框.setClickable(true);
                try { 格表[fullPath(当前目录, f名)] = { iv: img, f: f名, vid: 是视 ? 1 : 0 }; } catch (eG) {}
                (function (格框, pth) {
                    格框.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
                        onClick: function (v) {
                            if (fm选择模式) return;
                            try { 看远端图(pth, 路名(pth)); } catch (eO) { 顶条闪("打不开：" + eO); }
                        }
                    }));
                    格框.setOnLongClickListener(new JavaAdapter(android.view.View.OnLongClickListener, {
                        onLongClick: function (v) {
                            if (!fm选择模式) fm进入选择(pth); else fm切换选中(pth);
                            return true;
                        }
                    }));
                })(框, 路径);
                try { cur.addView(框); } catch (e) {}
                fm相册格.push({ img: img, path: 路径, 框: 框, 圈: null, 视: 是视 });
            }
            if (i < 图.length) { try { 容器.postDelayed(铺一批, 16); } catch (e) { 铺一批(); } }
            else fm刷新圈外观();
        } catch (e) { 记日志("fm铺云端网格异常：" + e); }
    }
    铺一批();
}
function fm上级() {   // ↑上级：本地=pop 目录（到根为止）；云端=pop 云端目录（""=盘符列表）
    if (fm选择模式 || fm夹选模式) { fm退出选择(); return; }
    if (fm岔路 === "local") {
        if (fm本地目录.replace(/\/+$/, "") === fm本地根) { 顶条闪("已经在本地根目录"); return; }
        fm本地目录 = fm本地目录.replace(/\/+$/, "").replace(/\/[^\/]*$/, "") || fm本地根;
        fm刷本地();
    } else {
        if (!fm云端目录) { 顶条闪("已经在云端根目录"); return; }
        fm云端目录 = fm云端目录.replace(/\/+$/, "").replace(/\/[^\/]*$/, "");
        要目录(fm云端目录);
    }
}
function fm进页() {   // 切页 add 分支入口：按岔路刷
    fm刷岔路钮();
    fm刷剪贴板条();
    if (fm岔路 === "local") fm刷本地();
    else { if (握手完成) 要目录(fm云端目录); else fm刷云端数据(); }
}
function fm切岔路(m) {
    var 新 = (m === "cloud") ? "cloud" : "local";
    if (新 === fm岔路) return;
    fm退出选择();
    fm剪贴板 = null; fm剪贴目标 = "";
    fm岔路 = 新;
    fm进页();
}
// —— FF 动作：本地[传电脑入池]（复用 R2直传重试+造pull，照 添加页确认上传 批量口径）/云端[取回+参/目] ——
function fm传电脑(类) {
    if (fm粘贴中 || (typeof 手机上传在跑 !== "undefined" && 手机上传在跑)) { 顶条闪("上一批还在传，稍候"); return; }
    if (!握手完成) { 顶条闪("还没跟电脑端握手，稍后再传"); return; }
    if (!取R2凭据()) { 顶条闪("手机没有 r2_config.ini [R2] 凭据，传不了"); return; }
    var 全部 = [];
    for (var i = 0; i < fm选序.length; i++) { var p = fm选序[i]; if (fm选中[p]) 全部.push({ 名: 路名(p), 路径: p }); }
    if (!全部.length) { 顶条闪("先长按选中要传的文件"); return; }
    var 名单 = [], 跳视频 = 0;
    for (var j = 0; j < 全部.length; j++) {
        if (类 === "ref" && fm是视(全部[j].路径)) { 跳视频++; continue; }   // 参考图池只收图片（电脑端同规矩）
        名单.push(全部[j]);
    }
    if (!名单.length) { 顶条闪("参考图池只收图片，选中的全是视频"); return; }
    var ts = 时间戳十四位();
    var 总数 = 名单.length, 成 = 0, 败N = 0;
    fm刷选择条();
    new java.lang.Thread(new JavaAdapter(java.lang.Runnable, {
        run: function () {
            for (var k = 0; k < 名单.length; k++) {
                var 项 = 名单[k];
                try {
                    var 键 = 上传对象键(ts + "_" + k, 项.名);   // 批内序号防同秒重名覆盖
                    (function (k2, 总2, 名2) {
                        界面跑(function () { try { ui.fmAsInfo.setText("上传 " + (k2 + 1) + "/" + 总2 + " " + 名2); } catch (e0) {} });
                    })(k, 名单.length, 项.名);
                    var r = R2直传重试(项.路径, 键);
                    if (!r || !r.ok) { 败N++; 记日志("fm传电脑失败 " + 键 + "：" + (r ? r.err : "?")); continue; }
                    记日志("fm传电脑已传 R2：" + 键 + "，发 pull 类=" + 类);
                    if (!带反馈发送(造pull(键, 类), null, "已传 " + (k + 1) + "/" + 总数 + "，等电脑拉取入库…")) { 败N++; continue; }
                    成++;
                } catch (e) { 败N++; 记日志("fm传电脑异常：" + e); }
            }
            界面跑(function () {
                try { fm退出选择(); } catch (e1) {}
                fm刷当前();
                顶条长闪("传电脑完成：成功 " + 成 + "/" + 总数 + " 入" + (类 === "ref" ? "参考图池" : "目标池") + (跳视频 ? ("（跳过视频 " + 跳视频 + "）") : "") + (败N ? ("（失败 " + 败N + "）") : ""), 9000);
            });
        }
    })).start();
}
function fm取回选中() {   // 云端多选→复用 v1.80 成品批量取回链路（逐个 get→R2→下载 Download/FF成品）
    if (成品批中) { 顶条闪("批量取回进行中，别急"); return; }
    if (!握手完成) { 顶条闪("还没跟电脑端握手，稍后再取"); return; }
    var 单s = [];
    for (var i = 0; i < fm选序.length; i++) { var p = fm选序[i]; if (fm选中[p]) 单s.push({ 名: 路名(p), 路径: p }); }
    if (!单s.length) { 顶条闪("先长按选中要取回的文件"); return; }
    fm退出选择();
    成品批中 = true; 成品批队列 = 单s; 成品批总 = 单s.length;
    成品批序 = 0; 成品批完 = 0; 成品批败 = {}; 成品批在途 = null;
    顶条闪("批量取回开始，共 " + 成品批总 + " 项");
    批量取回步();
}
function fm入池(类) {   // 云端多选→pick 入池（切勾选=入库，服务端把电脑文件登记进池子）
    if (!握手完成) { 顶条闪("还没跟电脑端握手，稍后再入库"); return; }
    var 表 = [];
    for (var i = 0; i < fm选序.length; i++) { var p = fm选序[i]; if (fm选中[p]) 表.push(p); }
    if (!表.length) { 顶条闪("先长按选中要入库的文件"); return; }
    var 跳 = 0;
    for (var j = 0; j < 表.length; j++) {
        if (类 === "ref" && fm是视(表[j])) { 跳++; continue; }   // 参考图池只收图片
        发指令(造pick(类, 表[j], 路名(表[j]), true));
    }
    var 项数 = 表.length - 跳;
    fm退出选择();
    顶条长闪("已发入库 " + 项数 + " 项到" + (类 === "ref" ? "参考图池" : "目标池") + (跳 ? ("（跳过视频 " + 跳 + "）") : "") + "，以电脑回执计数为准", 8000);
}
// —— 云端格缩略：thb 回包经 应用缩略项 按 格表[fullPath(p, f)] 回填（fm铺云端网格 已注册），零新协议 ——
// —— 岔路口径纯函数自检（node 断言用）——

// ═══════ 【文件浏览器部分】开始 ═══════（手机本地上传扫素材+MediaStore扫描+添加页手机浏览 toggle；拆分=独立「FF文件浏览器」App）
var 上传扫描目录 = ["/storage/emulated/0/DCIM", "/storage/emulated/0/Pictures", "/storage/emulated/0/Download"];
var 上传图片扩展 = [".jpg", ".jpeg", ".png", ".webp", ".bmp", ".gif"];
var 上传视频扩展 = [".mp4", ".avi", ".mov", ".mkv", ".flv", ".webm", ".wmv"];
// 纯函数：上传对象键拼法（node 可断言）——手机上传/<时刻戳>_<名>（电脑端自动归到 FaceFusion中转/ 下）
function 上传对象键(时刻戳, 名) { return 手机上传前缀 + "/" + String(时刻戳) + "_" + String(名); }
function 扫本地素材() {
    var 出 = [];
    var 是媒体 = function (低) {
        for (var e = 0; e < 上传图片扩展.length; e++) if (低.indexOf(上传图片扩展[e]) === 低.length - 上传图片扩展[e].length && 低.length >= 上传图片扩展[e].length) return true;
        for (var e2 = 0; e2 < 上传视频扩展.length; e2++) if (低2(低, 上传视频扩展[e2])) return true;
        return false;
    };
    var 低2 = function (低, 后缀) {
        if (低.length < 后缀.length) return false;
        return 低.substring(低.length - 后缀.length) === 后缀;
    };
    var 收夹 = function (夹) {
        try {
            if (!files.exists(夹) || 出.length >= 300) return;
            var 列表 = files.listDir(夹) || [];
            for (var j = 0; j < 列表.length && 出.length < 300; j++) {
                var 名 = String(列表[j]);
                var 全路 = 夹 + "/" + 名;
                if (!files.isFile(全路)) continue;
                var 低 = 名.toLowerCase();
                if (!是媒体(低)) continue;
                var 视 = false;
                for (var e3 = 0; e3 < 上传视频扩展.length; e3++) if (低2(低, 上传视频扩展[e3])) 视 = true;
                出.push({ 名: 名, 路径: 全路, 视频: 视 ? 1 : 0 });
            }
        } catch (e4) {}
    };
    for (var i = 0; i < 上传扫描目录.length; i++) {
        var 根 = 上传扫描目录[i];
        收夹(根);
        try {
            if (!files.exists(根)) continue;
            var 子夹 = files.listDir(根) || [];
            for (var s = 0; s < 子夹.length && 出.length < 300; s++) {
                var 子 = String(子夹[s]);
                if (!files.isDir(根 + "/" + 子)) continue;
                收夹(根 + "/" + 子);   // 子夹一层（DCIM/Camera 等）
            }
        } catch (e5) {}
        if (出.length >= 300) break;
    }
    return 出;
}
function 上传入口() {
    if (!握手完成) { 顶条闪("还没跟电脑端握手，稍后再传"); return; }
    if (!取R2凭据()) { 顶条闪("手机没有 r2_config.ini [R2] 凭据，传不了"); return; }
    顶条闪("正在扫本机素材…");
    new java.lang.Thread(new JavaAdapter(java.lang.Runnable, {
        run: function () {
            try {
                上传登记 = 扫本地素材();
                if (!上传登记.length) { 顶条闪("DCIM/Pictures/Download 没扫到图片或视频"); return; }
                界面跑(function () { 弹上传选择(); });
            } catch (e) { 记日志("扫素材异常：" + e); 顶条闪("扫素材异常：" + e); }
        }
    })).start();
}
function 弹上传选择() {
    try {
        var 名单 = [];
        for (var i = 0; i < 上传登记.length && i < 60; i++) {
            var it = 上传登记[i];
            名单.push((it.视频 ? "▶ " : "") + it.名 + "  (" + 路名(it.路径) + ")");
        }
        new android.app.AlertDialog.Builder(activity)
            .setTitle("选要上传的素材（前" + 名单.length + "个）")
            .setItems(名单, new JavaAdapter(android.content.DialogInterface.OnClickListener, {
                onClick: function (d, w) { 弹上传类(上传登记[w]); }
            }))
            .setNegativeButton("取消", null)
            .show();
    } catch (e) { 记日志("弹上传选择异常：" + e); 顶条闪("弹窗失败：" + e); }
}
function 弹上传类(项) {
    try {
        new android.app.AlertDialog.Builder(activity)
            .setTitle("上传到哪个池子？\n" + 项.名)
            .setItems(["参考图（只收图片）", "目标（图片/视频）"], new JavaAdapter(android.content.DialogInterface.OnClickListener, {
                onClick: function (d, w) { 执行上传(项, w === 0 ? "ref" : "tgt"); }
            }))
            .setNegativeButton("取消", null)
            .show();
    } catch (e) { 记日志("弹上传类异常：" + e); }
}
function 执行上传(项, 类) {
    var ts = 时间戳十四位();
    var 键 = 上传对象键(ts, 项.名);
    顶条闪("上传中：" + 项.名 + " …");
    new java.lang.Thread(new JavaAdapter(java.lang.Runnable, {
        run: function () {
            try {
                var r = R2整文件PUT(项.路径, 键);
                if (!r.ok) { 顶条长闪("上传失败：" + r.err, 10000); 记日志("上传失败 " + 键 + "：" + r.err); return; }
                记日志("已传 R2：" + R2总前缀 + "/" + 键 + "（" + r.大小 + "B），发 pull 类=" + 类);
                // v1.68：统一反馈（pull 受理帧即清；R2 上传本身耗时，先给足等待话术）
                if (!带反馈发送(造pull(键, 类), null, "云端已传好，正在等电脑拉取入库…")) {
                    顶条长闪("R2已传好但登记没发出去（WS未连），电脑端收不到", 15000);
                }
            } catch (e) { 记日志("上传线程异常：" + e); 顶条闪("上传线程异常：" + e); }
        }
    })).start();
}

// ============================================================
// 三F、添加页（v1.76 老板令：全选这边新增「添加」按钮→专门添加页；从电脑添加 / 从手机添加）
// ============================================================
// ---- 纯函数（node 可断言）----
function 格式字节(n) {
    n = Number(n) || 0;
    if (n < 1024) return n + "B";
    if (n < 1024 * 1024) return (n / 1024).toFixed(1) + "KB";
    if (n < 1024 * 1024 * 1024) return (n / (1024 * 1024)).toFixed(1) + "MB";
    return (n / (1024 * 1024 * 1024)).toFixed(2) + "GB";
}
function 格式时长(ms) {
    var s = Math.round((Number(ms) || 0) / 1000);
    if (s < 60) return s + "秒";
    return Math.floor(s / 60) + "分" + (s % 60) + "秒";
}
function 格式日期(秒) {
    var t = (Number(秒) || 0) * 1000;
    if (!t) return "";
    var d = new Date(t);
    var 两 = function (x) { return (x < 10 ? "0" : "") + x; };
    return d.getFullYear() + "-" + 两(d.getMonth() + 1) + "-" + 两(d.getDate()) +
           " " + 两(d.getHours()) + ":" + 两(d.getMinutes());
}
// 手机媒体行文本（node 可断言）：▶/🖼 + 名 + 大小 + 时长(仅视频) + 日期
function 手机条目文本(项) {
    if (!项) return "？";
    var 段 = [项.视频 ? "▶" : "🖼", 项.名, 格式字节(项.大小)];
    if (项.视频) 段.push(格式时长(项.时长));
    if (项.日期) 段.push(格式日期(项.日期));
    return 段.join(" · ");
}
// 底条文本（node 可断言）
function 添加底条文本(已选n) { return "已选 " + (Number(已选n) || 0) + " 项"; }
// 添加对象键（node 可断言）：复用 v1.66 上传键 手机上传/<时刻戳>_<名>，加序号防重名覆盖
function 添加对象键(时刻戳, 序号, 名) { return 上传对象键(时刻戳, 序号 + "_" + 名); }
// 模式按钮文本（node 可断言）：按目录↔按媒体库 两态互指
function 模式按钮文本(模式) { return 模式 === "dir" ? "按媒体库" : "按目录"; }
// 上传进度行（node 可断言）：x/N + 名 + 单文件百分比（钳 0-100）
function 添加进度行(序, 总数, 名, 百分比) {
    var p = Math.max(0, Math.min(100, Number(百分比) || 0));
    return "上传 " + (Number(序) || 0) + "/" + (Number(总数) || 0) + "：" + (名 || "") + " " + Math.round(p) + "%";
}
// ---- 状态（内存态，不进 storages——storages 键不动是硬规矩）----
var 手机媒体 = [];                // media 模式列表 [{名,路径,视频,大小,日期,时长}]
var 手机当前目录 = "";            // dir 模式当前目录
var 手机当前目录列表 = [];        // dir 模式当前目录内容 [{夹,名,路径,视频,大小}]
var 手机已选表 = {};              // 路径 -> 1
var 手机失败表 = {};              // 路径 -> err（标红可重试）
var 手机模式 = "media";           // "media"=MediaStore / "dir"=files.listDir 兜底
var 手机上传在跑 = false;         // 上传中防重入
var 手机目录根 = "/storage/emulated/0/DCIM";   // 目录浏览起步（Pictures/Download 沿上级钮走到）
// ---- MediaStore 查询：图片(1)+视频(3) 近500条按日期倒序；异常返回 null（调用方回落目录扫描）----
// 不扫 Android/data|obb（Android 11 沙箱挡，白耗）；只读不写
function 查手机媒体(上限) {
    var 出 = [];
    try {
        var cr = context.getContentResolver();
        var uri = android.provider.MediaStore.Files.getContentUri("external");
        var proj = ["_display_name", "_data", "media_type", "_size", "date_modified", "duration"];
        var c = cr.query(uri, proj, "media_type IN (1,3)", null, "date_modified DESC");
        if (!c) return null;
        try {
            while (c.moveToNext() && 出.length < (上限 || 500)) {
                try {
                    var 全路 = String(c.getString(1) || "");
                    if (!全路 || 全路.indexOf("/Android/data/") >= 0 || 全路.indexOf("/Android/obb/") >= 0) continue;
                    var 类型 = c.getInt(2);
                    出.push({
                        名: String(c.getString(0) || 路名(全路)),
                        路径: 全路,
                        视频: (类型 === 3) ? 1 : 0,
                        大小: Number(c.getLong(3)) || 0,
                        日期: Number(c.getLong(4)) || 0,
                        时长: (类型 === 3) ? (Number(c.getLong(5)) || 0) : 0
                    });
                } catch (er) {}
            }
        } finally { try { c.close(); } catch (e2) {} }
        return 出;
    } catch (e) { 记日志("MediaStore 查询失败（回落目录扫描）：" + e); return null; }
}
// ---- 目录浏览兜底（files.listDir；DCIM 起步，↑上级可走到 Pictures/Download）----
function 手机目录项(目录) {
    var 出 = [];
    try {
        var 列表 = files.listDir(目录) || [];
        for (var i = 0; i < 列表.length; i++) {
            var 名 = String(列表[i]);
            var 全路 = 目录 + "/" + 名;
            if (files.isDir(全路)) { 出.push({ 夹: 1, 名: 名, 路径: 全路, 视频: 0, 大小: 0 }); continue; }
            var 低 = 名.toLowerCase(), 视 = 0, 图 = 0;
            for (var e2 = 0; e2 < 上传视频扩展.length; e2++)
                if (低.indexOf(上传视频扩展[e2]) === 低.length - 上传视频扩展[e2].length && 低.length >= 上传视频扩展[e2].length) { 视 = 1; break; }
            for (var e3 = 0; e3 < 上传图片扩展.length; e3++)
                if (低.indexOf(上传图片扩展[e3]) === 低.length - 上传图片扩展[e3].length && 低.length >= 上传图片扩展[e3].length) { 图 = 1; break; }
            if (!视 && !图) continue;
            var 大小 = 0;
            try { 大小 = new java.io.File(全路).length(); } catch (e4) {}
            出.push({ 夹: 0, 名: 名, 路径: 全路, 视频: 视, 大小: 大小, 日期: 0, 时长: 0 });
        }
    } catch (e) { 记日志("目录浏览失败：" + 目录 + " " + e); }
    return 出;
}
function 手机按路径(路) {
    for (var i = 0; i < 手机媒体.length; i++) if (手机媒体[i].路径 === 路) return 手机媒体[i];
    for (var j = 0; j < 手机当前目录列表.length; j++) if (手机当前目录列表[j].路径 === 路) return 手机当前目录列表[j];
    return null;
}
// 行文本（含选中/失败态；纯部分已拆 手机条目文本 供 node 断言）
function 手机行文本(项) {
    var 已选 = !!手机已选表[项.路径];
    var 失败 = 手机失败表[项.路径];
    return (已选 ? "✓ " : "") + (项.夹 ? "📁 " : "") + (项.夹 ? 项.名 : 手机条目文本(项)) +
           (失败 ? "（失败，再点重试）" : "");
}
function 建手机空行(文本) {
    var t = new android.widget.TextView(activity);
    t.setText(文本); t.setTextSize(11); t.setTextColor(0xFF8A8F98);
    t.setPadding(dp(8), dp(6), dp(8), dp(6));
    return t;
}
function 建手机行(项) {
    var 行 = new android.widget.LinearLayout(activity);
    行.setOrientation(0);
    行.setPadding(dp(6), dp(4), dp(6), dp(4));
    行.setBackgroundColor(手机已选表[项.路径] ? 0xFF1E3A1E : 0xFF141518);
    var t = new android.widget.TextView(activity);
    t.setTextSize(12);
    t.setTextColor(手机失败表[项.路径] ? 0xFFEF5350 : 0xFFF2F2F2);
    t.setText(手机行文本(项));
    行.addView(t, new android.widget.LinearLayout.LayoutParams(0, -2, 1));
    项._行 = 行; 项._文 = t;
    行.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () {
            if (项.夹) { 手机当前目录 = 项.路径; 手机当前目录列表 = 手机目录项(项.路径); 画手机列表(); return; }
            手机项点击(项);
        }
    }));
    return 行;
}
function 画手机列表() {
    界面跑(function () {
        try {
            var 容 = ui.phoneList;
            容.removeAllViews();
            var 列 = (手机模式 === "media") ? 手机媒体 : 手机当前目录列表;
            if (!列 || !列.length) {
                容.addView(建手机空行(手机模式 === "media" ?
                    "媒体库没扫到图片/视频，可点「按目录」浏览" :
                    "这个目录没有图片/视频/子文件夹"));
            } else {
                for (var i = 0; i < 列.length; i++) 容.addView(建手机行(列[i]));
            }
            更新底条();
        } catch (e) { 记日志("画手机列表异常：" + e); }
    });
}
function 更新底条() {
    var n = 0;
    for (var p in 手机已选表) n++;
    try { ui.phoneSelText.setText(添加底条文本(n)); } catch (e0) {}
}
function 手机项点击(项) {
    var 已选;
    if (手机已选表[项.路径]) { delete 手机已选表[项.路径]; 已选 = false; }
    else { 手机已选表[项.路径] = 1; delete 手机失败表[项.路径]; 已选 = true; }
    try {                                    // 就地刷行底色/文本，不整列重画（防500行全刷卡顿）
        if (项._行) 项._行.setBackgroundColor(已选 ? 0xFF1E3A1E : 0xFF141518);
        if (项._文) 项._文.setText(手机行文本(项));
    } catch (e0) {}
    更新底条();
}
function 手机模式切换() {
    手机模式 = (手机模式 === "media") ? "dir" : "media";
    if (手机模式 === "dir" && !手机当前目录) 手机当前目录 = 手机目录根;
    if (手机模式 === "dir") 手机当前目录列表 = 手机目录项(手机当前目录);
    try { ui.btnPhoneMode.setText(模式按钮文本(手机模式)); } catch (e0) {}
    顶条闪(手机模式 === "media" ? "按媒体库：全机图片/视频近500条（按日期倒序）" : "按目录：DCIM 起步，↑上级可走到 Pictures/Download");
    刷手机列表();
}
function 手机目录上级() {
    if (手机模式 !== "dir") { 顶条闪("目录浏览才用得上↑上级"); return; }
    var 父 = 父目录(手机当前目录);
    if (!父 || 父 === 手机当前目录 || 父.length < "/storage/emulated/0".length) { 顶条闪("已经在顶了"); return; }
    手机当前目录 = 父;
    手机当前目录列表 = 手机目录项(手机当前目录);
    try { ui.phonePathText.setText(手机当前目录); } catch (e0) {}
    画手机列表();
}
function 刷手机列表() {
    if (手机模式 !== "media") {
        try { ui.phonePathText.setText(手机当前目录 || 手机目录根); } catch (e0) {}
        画手机列表();
        return;
    }
    顶条闪("正在扫本机媒体库…");
    new java.lang.Thread(new JavaAdapter(java.lang.Runnable, {
        run: function () {
            try {
                var 列 = 查手机媒体(500);
                if (列 === null) {                 // MediaStore 不可用 → 目录扫描兜底
                    手机模式 = "dir";
                    手机当前目录 = 手机目录根;
                    手机当前目录列表 = 手机目录项(手机当前目录);
                    界面跑(function () {
                        try { ui.btnPhoneMode.setText(模式按钮文本(手机模式)); } catch (e0) {}
                        try { ui.phonePathText.setText(手机当前目录); } catch (e1) {}
                        画手机列表();
                    });
                    return;
                }
                手机媒体 = 列;
                界面跑(function () {
                    try { ui.phonePathText.setText("—— 手机媒体库 ——（近" + 手机媒体.length + "条，按日期倒序；点行选/取消）"); } catch (e1) {}
                    画手机列表();
                });
            } catch (e2) { 记日志("刷手机列表异常：" + e2); }
        }
    })).start();
}
// v1.77 纯函数：手机添加钮文本（node 可断言）——收起态=入口层「从手机添加」，展开态=「收起手机浏览」
function 手机添加钮文本(展开) { return 展开 ? "收起手机浏览" : "从手机添加"; }
var 手机添加区展开 = false;    // phoneAddArea 当前是否展开（v1.77 两级收敛：入口层不摆浏览工具）
function 收手机添加区(静默) {
    手机添加区展开 = false;
    try { ui.phoneAddArea.setVisibility(8); } catch (e0) {}
    try { ui.btnAddPhone.setText(手机添加钮文本(false)); } catch (e1) {}
    if (!静默) 顶条闪("已收起手机浏览");
}
function 开手机添加区() {      // v1.77：toggle——点一次展开+立即扫媒体库，再点收起
    if (手机添加区展开) { 收手机添加区(); return; }
    手机添加区展开 = true;
    try { ui.phoneAddArea.setVisibility(0); } catch (e0) {}
    try { ui.btnAddPhone.setText(手机添加钮文本(true)); } catch (e1) {}
    if (电脑添加区展开) 收电脑添加区(true);   // v1.79：两个浏览区互斥，开一个收另一个
    刷手机列表();
}
// v1.79 纯函数：电脑添加钮文本（node 可断言）——收起态=入口层「从电脑添加」，展开态=「收起电脑浏览」
function 电脑添加钮文本(展开) { return 展开 ? "收起电脑浏览" : "从电脑添加"; }
var 电脑添加区展开 = false;    // pcAddArea 当前是否展开（v1.79 电脑目录浏览整体迁入添加页）
function 收电脑添加区(静默) {
    电脑添加区展开 = false;
    try { ui.pcAddArea.setVisibility(8); } catch (e0) {}
    try { ui.btnAddPc.setText(电脑添加钮文本(false)); } catch (e1) {}
    if (!静默) 顶条闪("已收起电脑浏览");
}
// 从电脑添加（v1.79 改 toggle）：展开 pcAddArea（路径行+上级+刷新+目录缩略墙+参目入库，
// 代码平移自输入页零重写）+当场要一次目录；再点收起。原「跳输入页」行为废止（老板令）
function 从电脑添加() {
    if (电脑添加区展开) { 收电脑添加区(); return; }
    电脑添加区展开 = true;
    try { ui.pcAddArea.setVisibility(0); } catch (e0) {}
    try { ui.pathRow.setVisibility(0); } catch (e3) {}   // 看远端图曾把 pathRow 藏掉，展开时强制恢复
    try { ui.btnAddPc.setText(电脑添加钮文本(true)); } catch (e1) {}
    if (手机添加区展开) 收手机添加区(true);   // v1.79：两个浏览区互斥
    要目录(当前目录);                         // 展开即扫（有缓存目录接着看，没有从根开始；等待话术由 v1.68 统一反馈给）
    顶条闪("请浏览电脑目录，点参/目入库");     // 提示放要目录之后（盖掉等待话术，指路比进度重要）
    记日志("添加页：从电脑添加→展开电脑浏览区");
}
// 确认上传：多选逐个 R2 直传（1MB 流式分片+单文件百分比；失败标红不拦整体），传完一个立即 pull 入池
function 添加页确认上传(类) {
    if (手机上传在跑) { 顶条闪("上一批还在传，稍候"); return; }
    if (!握手完成) { 顶条闪("还没跟电脑端握手，稍后再添加"); return; }
    if (!取R2凭据()) { 顶条闪("手机没有 r2_config.ini [R2] 凭据，传不了"); return; }
    var 全部 = [];
    for (var p in 手机已选表) { var 项 = 手机按路径(p); if (项) 全部.push(项); }
    if (!全部.length) { 顶条闪("先点行选中要添加的文件"); return; }
    var 名单 = [], 跳视频 = 0;
    for (var i = 0; i < 全部.length; i++) {
        if (类 === "ref" && 全部[i].视频) { 跳视频++; continue; }   // 参考图池只收图片（电脑端同规矩）
        名单.push(全部[i]);
    }
    if (!名单.length) { 顶条闪("参考图池只收图片，选中的全是视频"); return; }
    手机上传在跑 = true;
    var ts = 时间戳十四位();
    var 总数 = 名单.length;
    记日志("添加页开传：" + 总数 + " 项 → " + (类 === "ref" ? "参考图池" : "目标池") + (跳视频 ? "（跳过" + 跳视频 + "个视频）" : ""));
    new java.lang.Thread(new JavaAdapter(java.lang.Runnable, {
        run: function () {
            var 成 = 0, 败 = 0;
            try {
                for (var i = 0; i < 名单.length; i++) {
                    var 项 = 名单[i];
                    var 键 = 添加对象键(ts, i + 1, 项.名);
                    var r = R2直传重试(项.路径, 键, function (已, 总) {
                        var p = 总 ? (已 / 总 * 100) : 0;
                        界面跑(function () {
                            try { ui.phoneProg.setText(添加进度行(i + 1, 总数, 项.名, p)); } catch (e1) {}
                        });
                    });
                    if (r.ok) {
                        if (!发指令(造pull(键, 类, 项.名))) {   // 传完一个立即让电脑拉取入池
                            败++; 手机失败表[项.路径] = "已传R2但登记没发出去（WS未连）";
                            记日志("已传 R2 但 pull 没发出：" + 键);
                            continue;
                        }
                        成++;
                        delete 手机已选表[项.路径];
                        记日志("已传 R2 并发 pull：" + R2总前缀 + "/" + 键 + " 类=" + 类 + " 名=" + 项.名);
                    } else {
                        败++;
                        手机失败表[项.路径] = r.err || "上传失败";
                        界面跑(function () {
                            try { ui.phoneProg.setText("上传失败：" + 项.名 + "（已标红，点它重试）"); } catch (e2) {}
                        });
                        记日志("上传失败 " + 键 + "：" + (r.err || "?"));
                    }
                }
            } catch (e) { 败++; 记日志("添加页上传线程异常：" + e); }
            var 汇总 = "已上传 " + 成 + " 项，电脑已入池" + (败 ? "（失败 " + 败 + " 项标红，可重试）" : "");
            界面跑(function () {
                try { ui.phoneProg.setText(汇总); } catch (e3) {}
                顶条闪(汇总);
                画手机列表();
                更新底条();
            });
            记日志("添加页传完：" + 汇总);
            手机上传在跑 = false;
        }
    })).start();
}

// ============================================================
// 四、素材库状态（lib 对账）
// ============================================================
// ═══════ 【FaceFusion部分·续】素材库账本 ═══════（库ref/存库/在库，池子持久化）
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
    if (m["镜像"] != null && typeof m["镜像"] === "object") 收镜像(m);   // v1.64：lib 回包带镜像→镜像口径为准（覆盖上面老结构计数）
}
function 在库(kind, p, f) {
    var 键 = fullPath(p, f), 列 = (kind === "ref") ? 库ref : 库tgt;
    for (var i = 0; i < 列.length; i++) if (列[i].键 === 键) return true;
    return false;
}

// ============================================================
// 五、目录浏览（选图页）
// ============================================================
// ═══════ 【文件浏览器部分·续】电脑目录浏览+看图器 ═══════（要目录/画目录/建目录页/造格/看原图手势缩放；调B区切勾选入库）
var 当前目录 = "";               // "" = 根 = 盘符列表
var 目录数据 = { folders: [], imgs: [], vids: [], trunc: 0 };
var 格表 = {};                  // 键(p|f) -> {框, iv, 参, 目, p, f, vid}
function 要目录(p) {
    // v1.68：目录读取走统一反馈（dir 回包清等待）；不传钮（导航钮多且瞬态）
    return 带反馈发送(造dir(p), null, "正在读电脑目录…", "", 15);
}
function 画目录(m) {
    if (!Array.isArray(m.folders)) return;
    当前目录 = String(m.p || "");
    目录数据 = { folders: m.folders, imgs: m.imgs || [], vids: m.vids || [], trunc: m.trunc ? 1 : 0 };
    // v1.82⑩：文件管理器大页云端岔路=新浏览器渲染（旧 建目录页/造格 已随 pcAddArea 退役，dir 回包统一走 fm 云端视图）
    fm刷云端数据();
    if (当前目录 && 目录数据.imgs.length) 发指令(造thb(当前目录));   // 进目录后批量要缩略图（thb 回包按 格表[f] 回填 fm 云端格）
}
function 清空网格() {
    try { ui.gridList.removeAllViews(); } catch (e) {}
    格表 = {};
    try { ui.dirScroll.scrollTo(0, 0); } catch (e2) {}   // v1.73：目录区固定框内滚，回到框顶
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
    // v1.75 注：此路径保留 pick 联网——「参/目」入库是往池子里加新成员，sync 协议按规格
    // 只改已有条目的勾选布尔（找不到的路径忽略），表达不了新增池成员；入池必须走 pick。
    // 池内选区类操作（单勾/全选全撤/长按移出）已全部本地化走 sync（见 全选池/镜像项点击/镜像项长按）。
    // 本地乐观先亮保留——回执/镜像广播随后对账纠正，不因等待锁交互。
    if (!带反馈发送(造pick(kind, p, f, on), null,
            on ? "正在跟电脑加入" + (kind === "ref" ? "参考图" : "目标") + "…"
               : "正在跟电脑移除…")) return;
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
    if (当前页 === "in") 画素材库页();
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
    顶条闪("正在跟电脑取原图：" + f);   // v1.68：点下立有反馈
    带反馈发送(造orig(p, f), null, "正在跟电脑取原图…", "", 20);   // 原图大帧慢，超时放宽20秒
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
        ui.inPage.setVisibility(8);
        ui.outPage.setVisibility(8);
        ui.addPage.setVisibility(8);   // v1.82⑩：pathRow 已随旧浏览器退役，遮罩改藏文件管理器大页
        ui.progRow.setVisibility(8);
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
// ═══════ 【FaceFusion部分·续】素材库页+小眼睛 ═══════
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
// ---- v1.71 小眼睛（对齐电脑端 eye_on/_on_eye）----
// 电脑语义（主界面.pyw :1056）：「进来一律把素材藏进小眼睛，要看得手动点掉；
// 下次重启再藏回来」→ 手机对齐：启动一律遮挡，本次会话内用户可切，
// 不持久化「明图」状态（storages 不存这个键，重启自然回到遮挡）。
var 眼睛遮挡 = true;          // true=遮挡态（缩略图渲染层换眼睛占位）；只影响渲染，不动镜像数据/缩略缓存
// 纯函数：遮挡态缩略格占位文本（node 可断言）——遮挡一律眼睛图；明图态无缩略才首字占位
function 眼睛占位文本(遮挡, 名) {
    return 遮挡 ? "👁" : (名 ? String(名).charAt(0) : "？");
}
// 纯函数：眼睛按钮文案（node 可断言）
function 眼睛按钮文本(遮挡) { return 遮挡 ? "👁遮挡" : "👁明图"; }
// 纯函数：眼睛按钮底色（node 可断言）——遮挡=亮绿提醒当前处于遮挡，明图=常规深灰
function 眼睛按钮色(遮挡) { return 遮挡 ? 0xFF2E7D32 : 0xFF2A2D33; }
// ═══════ 【公共底座·界面布局XML】开始 ═══════（A/B 两区界面混排：addPage/pcAddArea/phoneAddArea=浏览器A；inPage/outPage/参数弹层/设置=FaceFusion B；拆分时各自裁剪）
var 布局 =
    '<frame>' +
    ' <vertical id="mainCol" layout_width="match_parent" layout_height="match_parent" bg="#FF0F1012" paddingBottom="30">' +
    '  <horizontal id="topBar" layout_width="match_parent" layout_height="wrap_content" bg="#FF141518" gravity="center_vertical" paddingLeft="12" paddingRight="8" paddingTop="8" paddingBottom="6">' +
    '   <TextView text="FF选图助手" textSize="16" textColor="#FFFFFFFF" layout_weight="1" singleLine="true"/>' +
    '   <TextView id="verText" text="v' + APP_VERSION + '" textSize="10" textColor="#FF8A8F98" paddingRight="6"/>' +
    '   <TextView id="cntText" text="参0/目0" textSize="11" textColor="#FF9CDC9C" paddingRight="6"/>' +
    '   <TextView id="pcStat" text="电脑：○离线" textSize="10" textColor="#FF8A8F98" paddingRight="6"/>' +
    '   <TextView id="dot4" text="●4" textSize="10" textColor="#FFEF5350" paddingRight="3"/>' +
    '   <TextView id="dot5" text="●5" textSize="10" textColor="#FFEF5350" paddingRight="6"/>' +
    '   <TextView id="btnSet" text="⚙" textSize="18" textColor="#FFFFFFFF" layout_width="38" layout_height="38" gravity="center" bg="#FF2A2D33"/>' +
    '  </horizontal>' +
    '  <horizontal id="tabRow" layout_width="match_parent" layout_height="36" bg="#FF141518" gravity="center_vertical" padding="4">' +
    // —— v1.81⑨ 两大页签（老板令：顶部分页拆成 FaceFusion / 文件管理器 两大部分）——
    '   <TextView id="tabFF" text="FaceFusion" textSize="13" textColor="#FFFFFFFF" layout_width="0" layout_weight="1" layout_height="30" gravity="center" bg="#FF24516B" margin="2"/>' +
    '   <TextView id="tabAdd" text="文件管理器" textSize="13" textColor="#FFFFFFFF" layout_width="0" layout_weight="1" layout_height="30" gravity="center" bg="#FF2A2D33" margin="2"/>' +
    '  </horizontal>' +
    // —— v1.81⑨ FF 页子页签（只在 FaceFusion 大页显示：输入/成果；文件管理器页整页=A区界面组）——
    '  <horizontal id="tabSubRow" layout_width="match_parent" layout_height="32" bg="#FF141518" gravity="center_vertical" padding="3">' +
    '   <TextView id="tabIn" text="输入" textSize="12" textColor="#FFFFFFFF" layout_width="0" layout_weight="1" layout_height="28" gravity="center" bg="#FF2E7D32" margin="2"/>' +
    '   <TextView id="tabOut" text="成果" textSize="12" textColor="#FFFFFFFF" layout_width="0" layout_weight="1" layout_height="28" gravity="center" bg="#FF2A2D33" margin="2"/>' +
    '  </horizontal>' +
    '  <TextView id="statusText" text="正在准备…" textSize="11" textColor="#FF8A8F98" bg="#FF0F1012" paddingLeft="12" paddingRight="12" paddingTop="2" paddingBottom="4" maxLines="2"/>' +
    // —— v1.73 输入页（inPage）：页面本身不滚，各区块=固定高框，内容在框里滚（老板令「框本身是不动的」）——
    '  <vertical id="inPage" layout_width="match_parent" layout_height="0" layout_weight="1">' +
    // —— 进度栏（固定不滚）——
    '   <horizontal id="progRow" layout_width="match_parent" layout_height="wrap_content" bg="#FF141518" gravity="center_vertical" paddingLeft="12" paddingRight="6" paddingTop="3" paddingBottom="3">' +
    '    <vertical layout_width="0" layout_weight="1" layout_height="wrap_content">' +
    '     <TextView id="progMain" text="" textSize="12" textColor="#FFFFB300" singleLine="true"/>' +
    '     <TextView id="progSub" text="" textSize="10" textColor="#FF8A8F98" singleLine="true"/>' +
    '    </vertical>' +
    '    <TextView id="btnProgRf" text="刷新进度" textSize="12" textColor="#FFFFFFFF" layout_height="34" gravity="center" bg="#FF2A2D33" paddingLeft="10" paddingRight="10"/>' +
    '   </horizontal>' +
    // —— v1.79 创建任务大钮（老板令：主界面最重要的按钮；勾选完一眼看到点它）——
    '   <TextView id="btnCreateTask" text="▶ 创建任务" textSize="16" textColor="#FFFFFFFF" layout_width="match_parent" layout_height="48" gravity="center" bg="#FF2E7D32" marginTop="4"/>' +
    // —— 素材区：两池各=固定高3行框，池内 ScrollView 上下滚（框不动，内容滚）——
    '   <vertical layout_width="match_parent" layout_height="wrap_content" bg="#FF141518" marginTop="4" paddingLeft="12" paddingRight="12" paddingTop="6" paddingBottom="6">' +
    '    <horizontal layout_width="match_parent" gravity="center_vertical">' +
    '     <TextView text="—— 电脑任务卡（实时镜像）——" textSize="11" textColor="#FF9CDC9C" layout_width="0" layout_weight="1"/>' +
    '     <TextView id="btnRcEye" text="👁遮挡" textSize="12" textColor="#FFFFFFFF" layout_width="wrap_content" layout_height="34" gravity="center" bg="#FF2E7D32" paddingLeft="10" paddingRight="10" marginLeft="6"/>' +
    '     <TextView id="btnRcParam" text="参数" textSize="12" textColor="#FFFFFFFF" layout_width="wrap_content" layout_height="34" gravity="center" bg="#FF2A2D33" paddingLeft="10" paddingRight="10" marginLeft="6"/>' +
    '     <TextView id="btnRcMirrorRf" text="刷新" textSize="12" textColor="#FFFFFFFF" layout_width="wrap_content" layout_height="34" gravity="center" bg="#FF2A2D33" paddingLeft="10" paddingRight="10" marginLeft="6"/>' +
    '    </horizontal>' +
    '    <TextView id="rcMirrorHint" text="电脑端还没选素材——去电脑GUI选，或点「＋添加」从电脑目录里勾「参」「目」" textSize="11" textColor="#FF8A8F98" marginTop="3"/>' +
    '    <horizontal layout_width="match_parent" gravity="center_vertical" marginTop="3">' +
    '     <TextView id="rcRefText" text="参考图 0 张" textSize="12" textColor="#FFFFFFFF" layout_width="0" layout_weight="1"/>' +
    '     <TextView id="btnRefAll" text="全选" textSize="11" textColor="#FFFFFFFF" layout_width="wrap_content" layout_height="30" gravity="center" bg="#FF2A2D33" paddingLeft="8" paddingRight="8" marginLeft="6"/>' +
    '     <TextView id="btnRefNone" text="全撤" textSize="11" textColor="#FFFFFFFF" layout_width="wrap_content" layout_height="30" gravity="center" bg="#FF2A2D33" paddingLeft="8" paddingRight="8" marginLeft="6"/>' +
    '     <TextView id="btnRefAdd" text="＋添加" textSize="11" textColor="#FFFFFFFF" layout_width="wrap_content" layout_height="30" gravity="center" bg="#FF24516B" paddingLeft="8" paddingRight="8" marginLeft="6"/>' +
    '    </horizontal>' +
    '    <vertical id="rcRefRow" layout_width="match_parent" layout_height="wrap_content" marginTop="1"/>' +
    '    <horizontal layout_width="match_parent" gravity="center_vertical" marginTop="3">' +
    '     <TextView id="rcTgtText" text="目标 0 个" textSize="12" textColor="#FFFFFFFF" layout_width="0" layout_weight="1"/>' +
    '     <TextView id="btnTgtAll" text="全选" textSize="11" textColor="#FFFFFFFF" layout_width="wrap_content" layout_height="30" gravity="center" bg="#FF2A2D33" paddingLeft="8" paddingRight="8" marginLeft="6"/>' +
    '     <TextView id="btnTgtNone" text="全撤" textSize="11" textColor="#FFFFFFFF" layout_width="wrap_content" layout_height="30" gravity="center" bg="#FF2A2D33" paddingLeft="8" paddingRight="8" marginLeft="6"/>' +
    '     <TextView id="btnTgtAdd" text="＋添加" textSize="11" textColor="#FFFFFFFF" layout_width="wrap_content" layout_height="30" gravity="center" bg="#FF24516B" paddingLeft="8" paddingRight="8" marginLeft="6"/>' +
    '    </horizontal>' +
    '    <vertical id="rcTgtRow" layout_width="match_parent" layout_height="wrap_content" marginTop="1"/>' +
    '   </vertical>' +
    // —— 任务区：发起/停止并排一行（省竖向空间给固定框）——
    '   <horizontal layout_width="match_parent" layout_height="wrap_content" marginTop="4" paddingLeft="12" paddingRight="12">' +
    '    <TextView id="btnRcRun" text="发起任务" textSize="15" textColor="#FFFFFFFF" layout_width="0" layout_weight="1" layout_height="44" gravity="center" bg="#FF2E7D32"/>' +
    '    <TextView id="btnRcStop" text="停止任务" textSize="15" textColor="#FFFFFFFF" layout_width="0" layout_weight="1" layout_height="44" gravity="center" bg="#FF3A3D43" marginLeft="6"/>' +
    '   </horizontal>' +
    // —— 电脑目录区：v1.79 整体迁入添加页（pcAddArea），输入页不再常驻浏览（老板令）——
    // —— 素材库区：固定框（权重分配高度），框内滚 ——
    '   <vertical layout_width="match_parent" layout_height="0" layout_weight="1" bg="#FF141518" marginTop="4" marginBottom="4" paddingTop="4" paddingLeft="12" paddingRight="12">' +
    '    <horizontal layout_width="match_parent" gravity="center_vertical">' +
    '     <TextView text="—— 素材库 ——（点「移除」可撤）" textSize="11" textColor="#FF9CDC9C" layout_width="0" layout_weight="1"/>' +
    '     <TextView id="btnLibRf" text="刷新素材库" textSize="11" textColor="#FFFFFFFF" layout_width="wrap_content" layout_height="30" gravity="center" bg="#FF2A2D33" paddingLeft="8" paddingRight="8" marginLeft="6"/>' +
    '     <TextView id="btnLibUp" text="上传本机素材" textSize="11" textColor="#FFFFFFFF" layout_width="wrap_content" layout_height="30" gravity="center" bg="#FF24516B" paddingLeft="8" paddingRight="8" marginLeft="6"/>' +
    '    </horizontal>' +
    '    <scroll id="libScr" layout_width="match_parent" layout_height="0" layout_weight="1">' +
    '     <vertical id="libList" layout_width="match_parent" layout_height="wrap_content" paddingLeft="4" paddingRight="4" paddingTop="2"/>' +
    '    </scroll>' +
    '   </vertical>' +
    '  </vertical>' +
    // —— v1.73 成果页（outPage）：页面不滚，成品框/最近产出框各固定高框内滚 ——
    '  <vertical id="outPage" layout_width="match_parent" layout_height="0" layout_weight="1" visibility="gone">' +
    '   <vertical layout_width="match_parent" layout_height="0" layout_weight="3" bg="#FF141518" marginTop="4" paddingTop="6" paddingLeft="12" paddingRight="12">' +
    '    <horizontal layout_width="match_parent" gravity="center_vertical">' +
    '     <TextView text="—— 成品 ——（点文件或「取回手机」＝拉回本机 Download/FF成品）" textSize="11" textColor="#FF9CDC9C" layout_width="0" layout_weight="1"/>' +
    '     <TextView id="btnRcTasks" text="拉成品清单" textSize="12" textColor="#FFFFFFFF" layout_width="wrap_content" layout_height="34" gravity="center" bg="#FF2A2D33" paddingLeft="10" paddingRight="10" marginLeft="6"/>' +
    '    </horizontal>' +
    '    <scroll id="outScr" layout_width="match_parent" layout_height="0" layout_weight="1" marginTop="2">' +
    '     <vertical id="rcOutList" layout_width="match_parent" layout_height="wrap_content"/>' +
    '    </scroll>' +
    '   </vertical>' +
    '   <vertical layout_width="match_parent" layout_height="0" layout_weight="2" bg="#FF141518" marginTop="4" marginBottom="4" paddingTop="6" paddingLeft="12" paddingRight="12">' +
    '    <TextView text="—— 最近产出 ——（电脑端任务产出文件，点看路径）" textSize="11" textColor="#FF9CDC9C"/>' +
    '    <scroll id="prodScr" layout_width="match_parent" layout_height="0" layout_weight="1" marginTop="2">' +
    '     <vertical id="rcProdList" layout_width="match_parent" layout_height="wrap_content"/>' +
    '    </scroll>' +
    '   </vertical>' +
    // —— v1.80 成果多选底条（默认 gone）：长按成品格进多选才显；「已选 N 项」+⬇批量取回+取消 ——
    '   <vertical id="selBar" layout_width="match_parent" layout_height="wrap_content" visibility="gone" bg="#FF141518" marginTop="2" marginBottom="2" paddingTop="6" paddingLeft="12" paddingRight="12">' +
    '    <TextView id="selProg" text="" textSize="11" textColor="#FFFFB300" maxLines="2"/>' +
    '    <horizontal layout_width="match_parent" gravity="center_vertical" paddingTop="4">' +
    '     <TextView id="selCount" text="已选 0 项" textSize="12" textColor="#FFFFFFFF" layout_weight="1"/>' +
    '     <TextView id="btnSelCancel" text="取消" textSize="12" textColor="#FFFFFFFF" layout_width="wrap_content" layout_height="38" gravity="center" bg="#FF3A3D43" paddingLeft="12" paddingRight="12" marginLeft="6"/>' +
    '     <TextView id="btnSelGo" text="⬇ 批量取回" textSize="12" textColor="#FFFFFFFF" layout_width="wrap_content" layout_height="38" gravity="center" bg="#FF2E7D32" paddingLeft="12" paddingRight="12" marginLeft="6"/>' +
    '    </horizontal>' +
    '   </vertical>' +
    '  </vertical>' +
    // —— v1.82⑩ 文件管理器大页（addPage）：照抄下载器相册方案重做——岔路行（本地/云端）+路径行+树形夹卡/网格+底部两条+剪贴板条 ——
    '  <vertical id="addPage" layout_width="match_parent" layout_height="0" layout_weight="1" visibility="gone">' +
    '   <horizontal layout_width="match_parent" layout_height="wrap_content" marginTop="4" paddingLeft="12" paddingRight="12">' +
    '    <TextView id="fmModeLocal" text="本地文件" textSize="14" textColor="#FFFFFFFF" layout_width="0" layout_weight="1" layout_height="40" gravity="center" bg="#FF24516B"/>' +
    '    <TextView id="fmModeCloud" text="云端电脑" textSize="14" textColor="#FFFFFFFF" layout_width="0" layout_weight="1" layout_height="40" gravity="center" bg="#FF2A2D33" marginLeft="6"/>' +
    '   </horizontal>' +
    '   <horizontal layout_width="match_parent" layout_height="wrap_content" gravity="center_vertical" paddingTop="4" paddingBottom="2" paddingLeft="10" paddingRight="6">' +
    '    <TextView id="fmUp" text="↑上级" textSize="12" textColor="#FFFFFFFF" layout_height="34" gravity="center" bg="#FF2A2D33" paddingLeft="10" paddingRight="10"/>' +
    '    <TextView id="fmPath" text="本地根目录" textSize="11" textColor="#FF8A8F98" layout_weight="1" singleLine="true" paddingLeft="8"/>' +
    '    <TextView id="fmNewDir" text="＋夹" textSize="12" textColor="#FF7CFC00" layout_height="34" gravity="center" paddingLeft="8" paddingRight="8"/>' +
    '    <TextView id="fmRf" text="刷新" textSize="12" textColor="#FFFFFFFF" layout_height="34" gravity="center" bg="#FF2A2D33" paddingLeft="10" paddingRight="10"/>' +
    '   </horizontal>' +
    '   <frame layout_width="match_parent" layout_height="0" layout_weight="1" bg="#FF0C0D10" marginTop="2" marginBottom="2">' +
    '    <scroll id="fmScroll" layout_width="match_parent" layout_height="match_parent">' +
    '     <vertical id="fmList" layout_width="match_parent" layout_height="wrap_content"/>' +
    '    </scroll>' +
    '    <horizontal id="fmSelBar" layout_width="match_parent" layout_height="wrap_content" layout_gravity="bottom" bg="#A0000000" gravity="center_vertical" padding="4" visibility="gone">' +
    '     <TextView id="fmAsAll" text="全选" textSize="13" textColor="#FFFFFFFF" padding="8"/>' +
    '     <TextView id="fmAsSend" text="传电脑" textSize="13" textColor="#FF7CFC00" padding="8"/>' +
    '     <TextView id="fmAsRef" text="参" textSize="13" textColor="#FF9CDC9C" padding="8" visibility="gone"/>' +
    '     <TextView id="fmAsTgt" text="目" textSize="13" textColor="#FFFFB300" padding="8" visibility="gone"/>' +
    '     <TextView id="fmAsMk" text="建夹" textSize="13" textColor="#FF00E5FF" padding="8"/>' +
    '     <TextView id="fmAsMove" text="移动" textSize="13" textColor="#FFFFFFFF" padding="8"/>' +
    '     <TextView id="fmAsCopy" text="复制" textSize="13" textColor="#FFFFFFFF" padding="8"/>' +
    '     <TextView id="fmAsDel" text="删除" textSize="13" textColor="#FFFF8A80" padding="8"/>' +
    '     <TextView id="fmAsInfo" layout_width="0" layout_weight="1" text="" textSize="11" textColor="#FFBDBDBD" gravity="right" paddingRight="6"/>' +
    '     <TextView id="fmAsCancel" text="取消" textSize="13" textColor="#FFFFD54F" padding="8"/>' +
    '    </horizontal>' +
    '    <horizontal id="fmFdBar" layout_width="match_parent" layout_height="wrap_content" layout_gravity="bottom" bg="#A0152A44" gravity="center_vertical" padding="4" visibility="gone">' +
    '     <TextView id="fmFsAll" text="全选" textSize="13" textColor="#FFFFFFFF" padding="8"/>' +
    '     <TextView id="fmFsMove" text="移动" textSize="13" textColor="#FFFFFFFF" padding="8"/>' +
    '     <TextView id="fmFsCopy" text="复制" textSize="13" textColor="#FFFFFFFF" padding="8"/>' +
    '     <TextView id="fmFsDel" text="删除" textSize="13" textColor="#FFFF8A80" padding="8"/>' +
    '     <TextView id="fmFsInfo" layout_width="0" layout_weight="1" text="" textSize="11" textColor="#FFBDBDBD" gravity="right" paddingRight="6"/>' +
    '     <TextView id="fmFsCancel" text="取消" textSize="13" textColor="#FFFFD54F" padding="8"/>' +
    '    </horizontal>' +
    '    <horizontal id="fmClipBar" layout_width="match_parent" layout_height="wrap_content" layout_gravity="bottom" bg="#A0332A10" gravity="center_vertical" padding="2" visibility="gone">' +
    '     <TextView id="fmClipPaste" text="粘贴 " textSize="11" textColor="#FF7CFC00" padding="4"/>' +
    '     <TextView id="fmClipText" layout_width="0" layout_weight="1" text="" textSize="10" textColor="#FFFFFFFF" singleLine="true" maxLines="1" paddingLeft="6" paddingRight="6" gravity="center"/>' +
    '     <TextView id="fmClipDrop" text=" 放弃 " textSize="11" textColor="#FFFF8A65" padding="8"/>' +
    '    </horizontal>' +
    '   </frame>' +
    '  </vertical>' +
    ' </vertical>' +

    ' <frame id="viewerPanel" layout_width="match_parent" layout_height="match_parent" bg="#FF000000" visibility="gone" paddingBottom="30">' +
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

    ' <frame id="paramMask" layout_width="match_parent" layout_height="match_parent" bg="#CC000000" visibility="gone" paddingBottom="30">' +
 '  <scroll layout_width="match_parent" layout_height="match_parent">' +
 '   <vertical layout_width="match_parent" layout_height="wrap_content" bg="#FF1A1C20" padding="14" margin="14">' +
 '    <horizontal layout_width="match_parent" gravity="center_vertical" paddingBottom="8">' +
 '     <TextView text="—— 电脑端参数 ——（发起只传改过的）" textSize="14" textColor="#FFFFFFFF" layout_width="0" layout_weight="1"/>' +
 '     <TextView id="btnParamAll" text="全量" textSize="12" textColor="#FFFFFFFF" layout_width="wrap_content" layout_height="36" gravity="center" bg="#FF2A2D33" paddingLeft="10" paddingRight="10" marginRight="6"/>' +
 '     <TextView id="btnParamRf" text="重拉" textSize="12" textColor="#FFFFFFFF" layout_width="wrap_content" layout_height="36" gravity="center" bg="#FF2A2D33" paddingLeft="10" paddingRight="10"/>' +
 '    </horizontal>' +
 '    <vertical id="rcParamList" layout_width="match_parent" layout_height="wrap_content"/>' +
 '    <TextView id="btnParamClose" text="关闭" textSize="13" textColor="#FFFFFFFF" layout_height="42" gravity="center" bg="#FF2A2D33" marginTop="10"/>' +
 '   </vertical>' +
 '  </scroll>' +
 ' </frame>' +

 // —— v1.73 发起任务确认卡（对齐电脑端：先给任务清单，老板拍板才开始）——
 ' <frame id="rcGoMask" layout_width="match_parent" layout_height="match_parent" bg="#CC000000" visibility="gone" paddingBottom="30">' +
 '  <scroll layout_width="match_parent" layout_height="match_parent">' +
 '   <vertical layout_width="match_parent" layout_height="wrap_content" bg="#FF1A1C20" padding="14" margin="14">' +
 '    <TextView text="—— 发起任务确认 ——（一条任务＝一张参考脸×一个目标）" textSize="14" textColor="#FFFFFFFF"/>' +
 '    <TextView id="rcGoSummary" text="" textSize="13" textColor="#FFFFB300" marginTop="6"/>' +
 '    <TextView text="—— 参考图明细 ——（已勾选）" textSize="11" textColor="#FF9CDC9C" marginTop="8"/>' +
 '    <vertical id="rcGoRefList" layout_width="match_parent" layout_height="wrap_content"/>' +
 '    <TextView text="—— 目标明细 ——（已勾选）" textSize="11" textColor="#FF9CDC9C" marginTop="8"/>' +
 '    <vertical id="rcGoTgtList" layout_width="match_parent" layout_height="wrap_content"/>' +
 '    <TextView id="rcGoParams" text="" textSize="10" textColor="#FF8A8F98" marginTop="8"/>' +
 '    <horizontal layout_width="match_parent" marginTop="10">' +
 '     <TextView id="btnRcGoYes" text="开始执行" textSize="14" textColor="#FFFFFFFF" layout_width="0" layout_weight="1" layout_height="44" gravity="center" bg="#FF2E7D32"/>' +
 '     <TextView id="btnRcGoNo" text="取消" textSize="14" textColor="#FFFFFFFF" layout_width="0" layout_weight="1" layout_height="44" gravity="center" bg="#FF2A2D33" marginLeft="6"/>' +
 '    </horizontal>' +
 '   </vertical>' +
 '  </scroll>' +
 ' </frame>' +

 ' <frame id="setMask" layout_width="match_parent" layout_height="match_parent" bg="#CC000000" visibility="gone">' +
    '  <scroll layout_width="match_parent" layout_height="match_parent">' +
    '   <vertical layout_width="match_parent" layout_height="wrap_content" bg="#FF1A1C20" padding="14" margin="14">' +
    '    <TextView text="设置" textSize="16" textColor="#FFFFFFFF" gravity="center" paddingBottom="8"/>' +
    // —— 一、线路区（可调）——
    '    <TextView text="—— 一、线路 ——（改完点「保存并重连」才生效）" textSize="11" textColor="#FF9CDC9C"/>' +
    '    <TextView text="发送优先线（两条都常连；优先线没就绪自动落另一条）" textSize="11" textColor="#FF8A8F98" marginTop="4"/>' +
    '    <horizontal layout_width="match_parent" marginTop="4">' +
    '     <TextView id="setWs4" text="WS4 主线优先" textSize="13" textColor="#FFFFFFFF" layout_width="0" layout_weight="1" layout_height="42" gravity="center" bg="#FF2A2D33" margin="2"/>' +
    '     <TextView id="setWs5" text="WS5 备线优先" textSize="13" textColor="#FFFFFFFF" layout_width="0" layout_weight="1" layout_height="42" gravity="center" bg="#FF2A2D33" margin="2"/>' +
    '    </horizontal>' +
    '    <TextView text="频道" textSize="11" textColor="#FF8A8F98" marginTop="6"/>' +
    '    <input id="inputCh" text="" hint="频道名" textSize="12" textColor="#FFFFFFFF" layout_width="match_parent" layout_height="wrap_content" bg="#FF22262C" padding="8" singleLine="true"/>' +
    '    <TextView text="WS4 主线地址（须 wss:// 开头）" textSize="11" textColor="#FF8A8F98" marginTop="6"/>' +
    '    <input id="inputWs4" text="" hint="wss://…piesocket.com/v3/频道?api_key=…" textSize="12" textColor="#FFFFFFFF" layout_width="match_parent" layout_height="wrap_content" bg="#FF22262C" padding="8" singleLine="true"/>' +
    '    <TextView text="WS5 备线地址（须 wss:// 开头）" textSize="11" textColor="#FF8A8F98" marginTop="6"/>' +
    '    <input id="inputWs5" text="" hint="wss://…piesocket.com/v3/频道?api_key=…" textSize="12" textColor="#FFFFFFFF" layout_width="match_parent" layout_height="wrap_content" bg="#FF22262C" padding="8" singleLine="true"/>' +
    '    <TextView id="btnSaveLine" text="保存并重连" textSize="13" textColor="#FFFFFFFF" layout_width="match_parent" layout_height="42" gravity="center" bg="#FF2E7D32" marginTop="8"/>' +
    // —— 二、电脑端配置区（远端真实参数）——
    '    <TextView text="—— 二、电脑端配置 ——（远端真实参数）" textSize="11" textColor="#FF9CDC9C" marginTop="12"/>' +
    '    <horizontal layout_width="match_parent" marginTop="4">' +
    '     <TextView id="btnCfgGet" text="查看电脑端配置" textSize="12" textColor="#FFFFFFFF" layout_width="0" layout_weight="1" layout_height="40" gravity="center" bg="#FF2A2D33" margin="2"/>' +
    '     <TextView id="btnCfgSet" text="修改电脑端配置" textSize="12" textColor="#FFFFFFFF" layout_width="0" layout_weight="1" layout_height="40" gravity="center" bg="#FF2A2D33" margin="2"/>' +
    '    </horizontal>' +
    '    <vertical id="cfgEditArea" visibility="gone" layout_width="match_parent" marginTop="6">' +
    '     <TextView text="三项留空＝不改；注意：电脑端改完线路后，手机这边也要改成一致" textSize="10" textColor="#FFFFB300" paddingBottom="4"/>' +
    '     <input id="cfgCh" text="" hint="频道（留空=不改）" textSize="12" textColor="#FFFFFFFF" layout_width="match_parent" layout_height="wrap_content" bg="#FF22262C" padding="8" singleLine="true"/>' +
    '     <input id="cfgWs4" text="" hint="WS4地址（留空=不改，wss://开头）" textSize="12" textColor="#FFFFFFFF" layout_width="match_parent" layout_height="wrap_content" bg="#FF22262C" padding="8" marginTop="4" singleLine="true"/>' +
    '     <input id="cfgWs5" text="" hint="WS5地址（留空=不改，wss://开头）" textSize="12" textColor="#FFFFFFFF" layout_width="match_parent" layout_height="wrap_content" bg="#FF22262C" padding="8" marginTop="4" singleLine="true"/>' +
    '     <TextView id="btnCfgSend" text="发送修改" textSize="13" textColor="#FFFFFFFF" layout_width="match_parent" layout_height="40" gravity="center" bg="#FF2E7D32" marginTop="6"/>' +
    '    </vertical>' +
    '    <TextView id="cfgText" text="" textSize="10" textColor="#FFDDDDDD" marginTop="6"/>' +
    // —— 三、R2·中转区（v1.66 已启用：上传素材/取回成品都走这里）——
    '    <TextView text="—— 三、R2 · 中转 ——（已启用）" textSize="11" textColor="#FF9CDC9C" marginTop="12"/>' +
    '    <TextView text="R2桶：fox&#10;上传素材键：FaceFusion中转/手机上传/＜时刻戳＞_＜名＞&#10;取回成品键：FaceFusion中转/成品/＜时刻戳＞_＜名＞&#10;凭据位置：手机 /storage/emulated/0/脚本/r2_config.ini [R2]" textSize="10" textColor="#FF8A8F98" marginTop="4"/>' +
    // —— 四、关于区 ——
    '    <TextView text="—— 四、关于 —— " textSize="11" textColor="#FF9CDC9C" marginTop="12"/>' +
    '    <TextView text="FF选图助手 v' + APP_VERSION + '（安卓 / AutoX.js）" textSize="11" textColor="#FF8A8F98" marginTop="2"/>' +
    '    <TextView id="setIdText" text="" textSize="10" textColor="#FF8A8F98" marginTop="6" maxLines="3"/>' +
    '    <TextView id="btnSetClose" text="关闭" textSize="13" textColor="#FFFFFFFF" layout_height="42" gravity="center" bg="#FF2A2D33" marginTop="10"/>' +
    '    <TextView text="说明：浏览的是【电脑】的文件夹；「参」=加入参考图，「目」=加入目标；已入库的按钮亮绿，再点即移除。全程静默，有回执才动界面。" textSize="10" textColor="#FF8A8F98" marginTop="8"/>' +
    '   </vertical>' +
    '  </scroll>' +
    ' </frame>' +
    '</frame>';
if (typeof ui !== "undefined" && ui && typeof ui.layout === "function") ui.layout(布局);

// ===== 样式 =====
// ═══════ 【公共底座·界面小件】开始 ═══════（圆角/画tab/顶条提示/等待反馈状态机/状态栏；两边各带）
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
// v1.81⑨ 纯函数：大页归属（node 可断言）——"ff"=FaceFusion界面组(inPage+outPage) / "fm"=文件管理器界面组(addPage)
function 大页算() { return 当前页 === "add" ? "fm" : "ff"; }
function 画tab() {
    try {
        var 大 = 大页算();   // v1.81⑨ 两大页签：FaceFusion / 文件管理器
        圆角(ui.tabFF, (大 === "ff" ? 0xFF24516B : 0xFF2A2D33), 9);
        圆角(ui.tabAdd, (大 === "fm" ? 0xFF24516B : 0xFF2A2D33), 9);   // id 沿用 tabAdd（历史绑定/断言兼容），语义=文件管理器大页签
        ui.tabSubRow.setVisibility(大 === "ff" ? 0 : 8);               // 子页签（输入/成果）只在 FaceFusion 大页显示
        圆角(ui.tabIn, (大 === "ff" && 当前页 === "in" ? 0xFF2E7D32 : 0xFF2A2D33), 9);
        圆角(ui.tabOut, (大 === "ff" && 当前页 === "out" ? 0xFF2E7D32 : 0xFF2A2D33), 9);
        圆角(ui.setWs4, (优先线 === "ws4" ? 0xFF2E7D32 : 0xFF2A2D33), 9);
        圆角(ui.setWs5, (优先线 === "ws5" ? 0xFF2E7D32 : 0xFF2A2D33), 9);
        圆角(ui.btnProgRf, 0xFF2A2D33, 8);
        圆角(ui.btnLibRf, 0xFF2A2D33, 8);
        圆角(ui.btnRcMirrorRf, 0xFF2A2D33, 8);
        圆角(ui.btnRcEye, 眼睛按钮色(眼睛遮挡), 8);   // v1.71：小眼睛按钮底色随遮挡态走
        圆角(ui.btnRcParam, 0xFF24516B, 8);
        圆角(ui.btnRcTasks, 0xFF24516B, 8);
        圆角(ui.btnLibUp, 0xFF24516B, 8);
        圆角(ui.btnParamClose, 0xFF2A2D33, 8);
        圆角(ui.btnParamRf, 0xFF2A2D33, 8);
        圆角(ui.btnRcRun, 0xFF2E7D32, 10);
        圆角(ui.btnRcStop, 0xFF3A3D43, 10);
        圆角(ui.btnCreateTask, 0xFF2E7D32, 10);   // v1.79 输入页创建任务大钮
        圆角(ui.btnRefAdd, 0xFF24516B, 8);    // v1.76 两池「＋添加」
        圆角(ui.btnTgtAdd, 0xFF24516B, 8);
        // v1.82⑩ 文件浏览器（旧 btnUp/btnRf/btnAddPc 等控件随 XML 退役）
        圆角(ui.fmModeLocal, 0xFF24516B, 8);
        圆角(ui.fmModeCloud, 0xFF2A2D33, 8);
        圆角(ui.fmUp, 0xFF2A2D33, 8);
        圆角(ui.fmNewDir, 0xFF2A2D33, 8);
        圆角(ui.fmRf, 0xFF2A2D33, 8);
        圆角(ui.btnSelGo, 0xFF2E7D32, 8);     // v1.80 成果多选底条
        圆角(ui.btnSelCancel, 0xFF3A3D43, 8);
        圆角(ui.btnRcGoYes, 0xFF2E7D32, 8);   // v1.73 发起确认卡
        圆角(ui.btnRcGoNo, 0xFF2A2D33, 8);
        圆角(ui.btnSet, 0xFF2A2D33, 9);
        圆角(ui.btnSetClose, 0xFF2A2D33, 8);
        圆角(ui.btnSaveLine, 0xFF2E7D32, 8);
        圆角(ui.btnCfgGet, 0xFF2A2D33, 8);
        圆角(ui.btnCfgSet, 0xFF2A2D33, 8);
        圆角(ui.btnCfgSend, 0xFF2E7D32, 8);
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
// v1.68：顶条长显（默认 6 秒，超时提示用 15 秒——老板：别1秒就消失）
function 顶条长闪(s, 毫秒) {
    try {
        ui.statusText.setText(String(s));
        if (顶条定时) clearTimeout(顶条定时);
        顶条定时 = setTimeout(function () { 更新状态栏(); }, 毫秒 || 6000);
    } catch (e) {}
}
// ============================================================
// v1.68 按钮即时反馈状态机：
//   任何联网按钮 200ms 内必有反馈；等待期间按钮置灰防重复点；
//   回执一到即恢复+成功提示；15秒无回执自动恢复+「电脑没回应」长提示。
//   所有联网按钮统一走 带反馈发送()，不许散写各造一套。
// ============================================================
var 等待表 = {};              // 指令t -> {钮, 刻, 定时}
// 纯函数：等待是否超时（node 可断言）
function 等待超时(刻, now, 超时秒) { return (now - 刻) >= (超时秒 || 15) * 1000; }
// 纯函数：由回执帧判别它回应哪条指令（node 可断言）——返回值与 发出的 指令.t 对齐；
//   对不上的回执返回 ""（不误清别的等待）
function 回执算t(m) {
    if (!m || typeof m !== "object") return "";
    var t = String(m.t || m.cmd || "");
    if (t !== "st") return t;                      // dir/thb/th/og/lib/mirror广播/prog 原样对应
    if (m.n != null) return "hello";
    if (m["镜像"] != null) return "mirror";
    if (m["任务s"] != null) return "tasks";
    if (m.cfg != null) return "cfg";
    if (m["阶段"] === "受理") return m["键"] ? "pull" : "get";
    if (m["阶段"] === "完成" && m["键"]) return "get";
    if (m["阶段"] === "完成" && (m.kind === "ref" || m.kind === "tgt")) return "pull";
    if (m["全选"] != null) return "checkall";   // v1.70：整池全选/全撤回执（须在 check 映射之前判）
    if (m.ok === 1 && m.on != null && (m.kind === "ref" || m.kind === "tgt") && !m["阶段"]) return "check";
    if (Array.isArray(m["参数"])) return "params";
    if (m["状态"] != null) return "stat";
    if (m["批次"] != null) return "run";
    if (m.ok === 1 && (m.ref != null || m.tgt != null)) return "pick";
    if (m.ok === 1 && m.kind != null && m.on != null) return "check";   // 兜底
    return "";                                     // ok0/err 等：由超时兜底恢复
}
// 收到电脑帧统一入口（处理消息开头调）：对应等待即清；
//   ok0/err 显式报错由 处理消息 里 清全部等待() 兜底恢复（算「电脑有回应」）
function 回执清等待(m) {
    var t = 回执算t(m);
    if (!t || !等待表[t]) return;
    var 等 = 等待表[t];
    delete 等待表[t];
    if (等.定时) { try { clearTimeout(等.定时); } catch (e) {} }
    界面跑(function () {
        恢复钮(等.钮);
        if (等.完成话术) 顶条闪(等.完成话术);
    });
}
// 发送失败/超时的统一恢复（处理消息外层也调）
function 清全部等待(提示) {
    for (var k in 等待表) {
        var 等 = 等待表[k];
        if (等.定时) { try { clearTimeout(等.定时); } catch (e) {} }
        界面跑(function () { 恢复钮(等.钮); });
    }
    等待表 = {};
    if (提示) 顶条长闪(提示, 15000);
}
// 联网按钮统一封装：点下立刻长闪等待话术+按钮置灰；回执自动恢复+完成话术；
//   15秒没回执自动恢复+「电脑没回应」15秒长提示。返回 true=已发出。
function 带反馈发送(指令, 钮, 等待话术, 完成话术, 超时秒) {
    超时秒 = 超时秒 || 15;
    if (!握手完成) { 顶条长闪("还没跟电脑端握手（线路未通），稍候再试", 6000); return false; }
    if (等待表[指令.t]) { 顶条长闪("上一条「" + 指令.t + "」还没回应，稍等…", 4000); return false; }
    if (!发指令(指令)) { 顶条长闪("没发出去（WS 未连），稍后再试", 6000); return false; }
    等 = { 钮: 钮 || null, 刻: Date.now(), 定时: null, 完成话术: 完成话术 || "" };
    等待表[指令.t] = 等;
    界面跑(function () { 置钮灰(等.钮); 顶条长闪(等待话术 || "已发出，等电脑回应…", 超时秒 * 1000); });
    等.定时 = setTimeout(function () {
        if (!等待表[指令.t]) return;
        delete 等待表[指令.t];
        界面跑(function () {
            恢复钮(等.钮);
            顶条长闪("电脑没回应（可能不在线），稍后重试", 15000);
        });
    }, 超时秒 * 1000);
    return true;
}
function 更新状态栏() {
    var ws = 握手完成 ? "在线" : (线表.ws4.就绪 || 线表.ws5.就绪 ? "连接中" : "未连");
    if (当前页 === "in") {
        设置状态("输入 · 参 " + 计数参 + " · 目 " + 计数目 + " · " + ws);
        return;
    }
    if (当前页 === "out") {
        设置状态("成果 " + 成品.任务s.length + " 个 · " + ws);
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
        try { ui.rcRefText.setText("参考图 " + 计数参 + " 张"); } catch (e2) {}     // v1.62 遥控页素材区
        try { ui.rcTgtText.setText("目标 " + 计数目 + " 个"); } catch (e3) {}
        更新状态栏();
    });
}
// ═══════ 【FaceFusion部分·续】页签导航+设置+参数弹层 ═══════（切页兼管A区两浏览区收起；拆分时A软件自写导航）
var 当前页 = "in";              // "in"=输入（v1.72 默认首页）/ "out"=成果 / "add"=添加（v1.76 三页签）
// v1.81⑨ 切页=大页分发唯一入口：m="in"/"out"→FaceFusion界面组（inPage/outPage，B区）；m="add"→文件管理器界面组（addPage，A区）。
//       大页高亮/子页签显隐由 画tab() 凭 大页算() 刷；各页专属收尾动作（离add收A浏览区、离out退成果多选）也集中在这，拆两软件时按大页一分为二
function 切页(m, 保目录) {
    当前页 = (m === "out" || m === "add") ? m : "in";
    // v1.77/v1.79：切离添加页自动收起两个浏览区（手机媒体/电脑目录），下次进页重新从入口层开始
    if (当前页 !== "add") {
        if (手机添加区展开) 收手机添加区(true);
        if (电脑添加区展开) 收电脑添加区(true);
    }
    // v1.80：切离成果页自动退出多选；批量进行中则停止后续项（在途一件照常收尾）
    if (当前页 !== "out") {
        if (成品多选) 收成品多选();
        if (成品批中) 批量取消(true);
    }
    画tab();
    var 看图占 = 看图开;
    try {
        ui.inPage.setVisibility(!看图占 && 当前页 === "in" ? 0 : 8);
        ui.outPage.setVisibility(!看图占 && 当前页 === "out" ? 0 : 8);
        ui.addPage.setVisibility(!看图占 && 当前页 === "add" ? 0 : 8);   // v1.76
    } catch (e) {}
    if (当前页 === "in") {
        存参数输入();                 // 先收正在编辑的参数值，防重画丢输入
        发指令(造paramsGet());        // 每次进页拉一次电脑端参数（不轮询）
        画参数区();
        读镜像缓存渲染();             // v1.67：先用本地缓存重现上次的池子（不等服务器）
        画镜像区();                   // 再用已收到的内存镜像画一版（回执/广播到了会再刷）
        带反馈发送(造mirrorSlim(), null, "正在跟电脑对证任务卡…");   // v1.67 slim 对证（v1.68 统一反馈；去掉了此前进页双发的重复帧）
        画素材库页();                 // v1.72：素材库并入输入页，进页照常画
    }
    else if (当前页 === "add") {
        fm进页();                     // v1.82⑩：文件管理器大页=新浏览器（照抄下载器相册），进页按岔路刷
    }
    else {
        画成品清单();
        拉成品清单(true);             // v1.66：进成果页静默拉一次成品清单（进区即拉，无 toast）
    }
    更新进度栏();
    更新状态栏();
}

// ===== 设置页 =====
function 画设置() {
    try { ui.setIdText.setText("本机软件号：" + 设备ID + "（只读）\n设备名：" + 设备名 +
        "\n频道：" + FF频道 + "（WS4主 / WS5备，当前发送优先 " + 优先线.toUpperCase() + "）"); } catch (e) {}
    try {
        ui.inputCh.setText(FF频道);
        ui.inputWs4.setText(WS_URLS.ws4);
        ui.inputWs5.setText(WS_URLS.ws5);
        ui.cfgEditArea.setVisibility(8);
    } catch (e) {}
    画tab();
}
// 线路区：保存三项并按新值重连双线
function 保存线路并重连() {
    var ch = "", w4 = "", w5 = "";
    try {
        ch = String(ui.inputCh.getText() || "").trim();
        w4 = String(ui.inputWs4.getText() || "").trim();
        w5 = String(ui.inputWs5.getText() || "").trim();
    } catch (e) { 顶条闪("读取输入框失败：" + e); return; }
    if (!ch) { 顶条闪("频道不能为空，未保存"); return; }
    if (!/^wss:\/\//.test(w4)) { 顶条闪("WS4地址必须以 wss:// 开头，未保存"); return; }
    if (!/^wss:\/\//.test(w5)) { 顶条闪("WS5地址必须以 wss:// 开头，未保存"); return; }
    存.put("频道", ch); 存.put("WS4地址", w4); 存.put("WS5地址", w5);
    FF频道 = ch; WS_URLS.ws4 = w4; WS_URLS.ws5 = w5;
    线表.ws4.地址 = w4; 线表.ws5.地址 = w5;
    断开全部();
    线表.ws4.退避 = 5000; 线表.ws5.退避 = 5000;
    连线("ws4"); 连线("ws5");
    画设置();
    记日志("线路已改并重连：频道=" + ch + " WS4=" + w4 + " WS5=" + w5);
    顶条闪("线路已保存，正在按新地址重连…");
}
// v1.79：参数弹层开（创建任务大钮与「参数」小钮共用）——参数确认+发起，run 链路零改动
function 弹参数层() {
    try {
        ui.paramMask.setVisibility(0);
        if (!握手完成) { 顶条闪("还没跟电脑端握手，稍候再点"); return; }
        带反馈发送(造paramsGet(参数全量), ui.btnRcParam, "正在跟电脑拉参数…", "参数已取回");   // v1.70：按当前全量态拉
    } catch (e) { 记日志("弹参数层异常：" + e); }
}
// v1.63 设置弹层开关（插桩：每步记日志，老板点了没反应时可远程读日志定位）
function 弹设置开() {
    记日志("弹设置：点击进入");
    画设置();
    try {
        if (!ui.setMask) { 记日志("弹设置异常：ui.setMask 不存在"); 顶条闪("设置层未找到，已记日志"); return; }
        ui.setMask.setVisibility(0);
        记日志("弹设置：已显示");
    } catch (e) { 记日志("弹设置异常：" + e); 顶条闪("设置弹层异常：" + e); }
}
function 弹设置关() {
    try { ui.setMask.setVisibility(8); 记日志("弹设置：已关闭"); } catch (e) { 记日志("弹设置关异常：" + e); }
}
// ═══════ 【公共底座·控件绑定+守卫+启动】开始 ═══════（绑定 A/B 控件接线混排；清旧实例/回前台自愈/启动=两软件各自入口照抄）
function 绑定() {
    ui.tabIn.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () { 切页("in"); }
    }));
    ui.tabOut.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () { 切页("out"); }
    }));
    // v1.76：第三页签「添加」＋两池「＋添加」小钮（都跳添加页）
    ui.tabAdd.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () { 切页("add"); }
    }));
    // v1.81⑨ FaceFusion 大页签：回 FF 界面组默认进输入子页（已在本大页则不动，子页由 tabIn/tabOut 自己切）
    ui.tabFF.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () { if (大页算() !== "ff") 切页("in"); }
    }));
    ui.btnRefAdd.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () { 切页("add"); }
    }));
    ui.btnTgtAdd.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () { 切页("add"); }
    }));
    // v1.82⑩：文件浏览器（照抄下载器相册管理）——双岔路钮+路径行+底部三条+夹条+剪贴板条全套绑定
    ui.fmModeLocal.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () { fm切岔路("local"); }
    }));
    ui.fmModeCloud.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () { fm切岔路("cloud"); }
    }));
    ui.fmUp.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () { fm上级(); }
    }));
    ui.fmNewDir.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () { fm新建空夹(); }
    }));
    ui.fmRf.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () { fm刷当前(); }
    }));
    // 图片条（长按多选后的底部动作条）
    ui.fmAsAll.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () { fm全选(); }
    }));
    ui.fmAsSend.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () {
            if (fm岔路 === "cloud") { fm取回选中(); return; }   // 云端：取回手机（复用 v1.80 成品批量链路）
            dialogs.select("传电脑：入哪个池子？", ["参考图池（ref）", "目标池（tgt）"], function (i) {
                fm传电脑(i === 0 ? "ref" : "tgt");
            });   // 本地：选池后照 添加页确认上传 批量口径直传
        }
    }));
    ui.fmAsRef.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () { fm入池("ref"); }
    }));
    ui.fmAsTgt.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () { fm入池("tgt"); }
    }));
    ui.fmAsMk.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () { fm多选建夹(); }
    }));
    ui.fmAsMove.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () { fm进剪贴板("移动", fm选中路径们(), false); }
    }));
    ui.fmAsCopy.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () { fm进剪贴板("复制", fm选中路径们(), false); }
    }));
    ui.fmAsDel.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () { fm删一批(fm选中路径们(), false); }
    }));
    ui.fmAsInfo.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () { try { ui.fmAsInfo.setText(""); } catch (e0) {} }
    }));
    ui.fmAsCancel.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () { fm退出选择(); }
    }));
    // 夹条（长按夹卡后的底部动作条）
    ui.fmFsAll.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () { fm夹全选(); }
    }));
    ui.fmFsMove.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () { fm进剪贴板("移动", fm夹选中路径们(), true); }
    }));
    ui.fmFsCopy.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () { fm进剪贴板("复制", fm夹选中路径们(), true); }
    }));
    ui.fmFsDel.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () { fm删一批(fm夹选中路径们(), true); }
    }));
    ui.fmFsInfo.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () { try { ui.fmFsInfo.setText(""); } catch (e0) {} }
    }));
    ui.fmFsCancel.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () { fm夹退出选择(); }
    }));
    // 剪贴板条
    ui.fmClipPaste.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () { fm粘贴剪贴板(); }
    }));
    ui.fmClipDrop.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () { fm放弃剪贴板(); }
    }));
    ui.btnLibRf.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () {
            带反馈发送(造lib(), ui.btnLibRf, "正在跟电脑拉素材库…", "素材库已同步");   // v1.68
        }
    }));
    // v1.72：设置不再占页签——顶栏 ⚙（btnSet）弹出 setMask 弹层，内容原样
    ui.btnSet.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () { 弹设置开(); }
    }));
    ui.btnSetClose.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () { 弹设置关(); }
    }));
    ui.setWs4.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () { 优先线 = "ws4"; 存.put("优先线", 优先线); 画设置(); 顶条闪("发送优先 WS4 主线"); }
    }));
    ui.setWs5.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () { 优先线 = "ws5"; 存.put("优先线", 优先线); 画设置(); 顶条闪("发送优先 WS5 备线"); }
    }));
    ui.btnSaveLine.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () { 保存线路并重连(); }
    }));
    ui.btnCfgGet.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () { 看电脑配置(); }
    }));
    ui.btnCfgSet.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () {
            try { ui.cfgEditArea.setVisibility(ui.cfgEditArea.getVisibility() === 0 ? 8 : 0); } catch (e) {}
        }
    }));
    ui.btnCfgSend.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () { 发电脑配置修改(); }
    }));
    ui.btnProgRf.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () { 刷新进度(); }
    }));
    ui.btnRcMirrorRf.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () {
            带反馈发送(造mirrorSlim(), ui.btnRcMirrorRf, "正在跟电脑对证任务卡…", "对证完成，池子已同步");   // v1.68
        }
    }));
    // v1.71 小眼睛开关：纯本地渲染层切换（不动镜像数据/缩略缓存，不走等待表），
    // 点下立刻按钮换字换色+顶条闪+两池重画，对齐电脑 _on_eye 的即时反馈
    ui.btnRcEye.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () {
            眼睛遮挡 = !眼睛遮挡;
            try { ui.btnRcEye.setText(眼睛按钮文本(眼睛遮挡)); } catch (e0) {}
            try { 圆角(ui.btnRcEye, 眼睛按钮色(眼睛遮挡), 8); } catch (e1) {}
            画镜像区();
            顶条闪(眼睛遮挡 ? "遮挡已打开：缩略图藏进小眼睛" : "遮挡已关闭：恢复原图缩略");
            记日志("小眼睛切换：" + (眼睛遮挡 ? "遮挡" : "明图") + "（仅渲染层，镜像数据不动）");
        }
    }));
    // v1.70：两池各自「全选/全撤」（服务端写 check_all，主界面逐项建/撤卡，勾选态随镜像自动回）
    ui.btnRefAll.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () { 全选池("ref", true); }
    }));
    ui.btnRefNone.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () { 全选池("ref", false); }
    }));
    ui.btnTgtAll.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () { 全选池("tgt", true); }
    }));
    ui.btnTgtNone.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () { 全选池("tgt", false); }
    }));
    // v1.79：创建任务大钮（输入页最显眼处）＝打开参数弹层（参数确认+发起，run 链路零改动）
    ui.btnCreateTask.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () { 弹参数层(); }
    }));
    // v1.66：参数弹层开/关、拉成品清单、上传本地素材
    ui.btnRcParam.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () { 弹参数层(); }
    }));
    ui.btnParamClose.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () { try { ui.paramMask.setVisibility(8); } catch (e) {} }
    }));
    ui.btnRcTasks.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () { 拉成品清单(false); }
    }));
    // v1.80 成果多选底条两钮：⬇批量取回=逐个走 get 链路；取消=清勾退出多选（批量进行中=停止后续项）
    ui.btnSelGo.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () { 批量取回开始(); }
    }));
    ui.btnSelCancel.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () { 批量取消(false); }
    }));
    ui.btnLibUp.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () { 上传入口(); }
    }));
    ui.btnParamRf.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () {
            带反馈发送(造paramsGet(参数全量), ui.btnParamRf, "正在跟电脑拉参数…", "参数已取回");   // v1.70：按当前全量态拉
        }
    }));
    // v1.70：全量/核心切换——切态重拉，回包自动分组/平铺重画
    ui.btnParamAll.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () {
            var 目标态 = !参数全量;
            带反馈发送(造paramsGet(目标态), ui.btnParamAll,
                "正在跟电脑拉" + (目标态 ? "全量" : "核心") + "参数…",
                (目标态 ? "全量" : "核心") + "参数已取回");
        }
    }));
    ui.btnRcRun.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () { 发起遥控任务(); }
    }));
    ui.btnRcStop.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () { 停止遥控任务(); }
    }));
    // v1.73：发起确认卡两钮——开始执行/取消
    ui.btnRcGoYes.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () { 发起任务执行(); }
    }));
    ui.btnRcGoNo.setOnClickListener(new JavaAdapter(android.view.View.OnClickListener, {
        onClick: function () { try { ui.rcGoMask.setVisibility(8); 顶条闪("已取消发起"); } catch (eG) {} }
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
        try { if (ui.setMask.getVisibility() === 0) { 弹设置关(); return; } } catch (eS) {}
        try { if (ui.paramMask.getVisibility() === 0) { ui.paramMask.setVisibility(8); return; } } catch (eP) {}
        try { if (ui.rcGoMask.getVisibility() === 0) { ui.rcGoMask.setVisibility(8); 顶条闪("已取消发起"); return; } } catch (eG) {}
        // v1.82⑩：文件管理器大页返回键——多选态先退多选，再逐级上级，最后退回 FaceFusion 大页（不直接退应用）
        if (当前页 === "add") {
            if (fm选择模式 || fm夹选模式) { fm退出选择(); return; }
            if (fm岔路 === "local") {
                if (fm本地目录.replace(/\/+$/, "") !== fm本地根) { fm上级(); return; }
            } else {
                if (fm云端目录) { fm上级(); return; }
            }
            切页("in"); return;
        }
        // v1.79：输入页不再常驻电脑目录浏览（迁添加页），返回键在输入页不再触发隐形目录加载
        try { activity.finish(); } catch (er2) {}
        try { exit(); } catch (er3) {}
    }
    try { ui.emitter.on("back_pressed", 返回键); } catch (e) {}
    try { events.on("back_pressed", 返回键); } catch (e) {}
}

// ============================================================
// 九、启动
// ============================================================
// v1.70 单实例守卫：启动先清同源旧引擎（部署 execScriptFile 新起引擎、旧的不死＝双实例同频道抢帧、旧UI盖新UI）
function 清旧实例() {
    if (typeof engines === "undefined") return;   // node 单测/无引擎环境跳过
    try {
        var 我 = engines.myEngine();
        var 我id = 我.id;
        var 旧s = engines.all();
        for (var i = 0; i < 旧s.length; i++) {
            var e = 旧s[i];
            try {
                if (e.id === 我id) continue;
                var src = String(e.getSource() || "");
                if (src.indexOf("FF选图助手") >= 0) {
                    e.forceStop();
                    记日志("清掉旧实例 id=" + e.id + " src=" + src);
                }
            } catch (e2) {}
        }
    } catch (e3) {}
}
// v1.70 回前台自愈：转后台再回来各种不可见 → 重渲染两池+刷新指示/计数/进度，弹层状态不动
function 回前台自愈() {
    try { 画镜像区(); } catch (e) {}          // 缓存+当前镜像数据重画两池
    try { 更新电脑指示(); } catch (e1) {}     // 电脑在线指示
    try { 更新计数(); } catch (e2) {}         // 参0/目0 计数
    try { 更新进度栏(); } catch (e3) {}       // 进度栏三态摘要
    try { 顶条闪("已回到面板"); } catch (e4) {}
    try { 记日志("回前台自愈：两池重渲染+指示/计数/进度刷新"); } catch (e5) {}
}
function 启动() {
    清旧实例();   // v1.70：先杀同源旧引擎，永不双开
    try { ui.statusText.setText("FF选图助手 v" + APP_VERSION + " 启动…"); } catch (e) {}
    读镜像缓存渲染();   // v1.67：启动即重现上次池子（本地缓存+缩略缓存，不等服务器）
    切页("in");   // v1.72：默认首页＝输入页（发 lib/params 此刻还没连上，静默失败；握手完成后补拉）
    绑定();
    挂看手势();
    更新点();
    更新计数();
    更新进度栏();
    记日志("启动 v" + APP_VERSION + "，软件号=" + 设备ID + "，设备名=" + 设备名 +
        "，频道=" + FF频道 + "，发送优先=" + 优先线);
    try { events.on("exit", function () { try { 断开全部(); } catch (e) {} }); } catch (e2) {}
    try { ui.emitter.on("resume", 回前台自愈); } catch (e3) {}   // v1.70：回前台自愈（AutoX ui 事件）
    try { events.on("resume", 回前台自愈); } catch (e4) {}       // v1.70：老版本运行时兜底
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
        造cfgGet: 造cfgGet, 造cfgSet: 造cfgSet, 造stat: 造stat, 进度摘要: 进度摘要,
        造paramsGet: 造paramsGet, 造run: 造run, 造stop: 造stop, 造mirror: 造mirror,
        造check: 造check, 造checkAll: 造checkAll, 造tasks: 造tasks, 造get: 造get, 造del: 造del, 造pull: 造pull,
        造syncSel: 造syncSel, 勾选路径s: 勾选路径s,
        格式字节: 格式字节, 格式时长: 格式时长, 格式日期: 格式日期,
        手机条目文本: 手机条目文本, 添加底条文本: 添加底条文本, 添加对象键: 添加对象键,
        模式按钮文本: 模式按钮文本, 添加进度行: 添加进度行, 手机添加钮文本: 手机添加钮文本, 电脑添加钮文本: 电脑添加钮文本, 多选底条文本: 多选底条文本, 批量进度文本: 批量进度文本,
        成品展平: 成品展平, 成品对账: 成品对账,
        造mirrorSlim: 造mirrorSlim, 造thbNeed: 造thbNeed,
        缩略缓存路径: 缩略缓存路径, 对账缺号: 对账缺号, 编号分批: 编号分批,
        缓存条目: 缓存条目, 镜像指纹算: 镜像指纹算,
        带反馈发送依赖: { 等待超时: 等待超时, 回执算t: 回执算t },
        池格宽: 池格宽, 池可视高: 池可视高, 电脑在线态: 电脑在线态,
        R2总前缀: R2总前缀, 手机上传前缀: 手机上传前缀, 成品前缀: 成品前缀,
        上传对象键: 上传对象键, 成品展平: 成品展平, 镜像池上限: 镜像池上限, 镜像截取: 镜像截取,
        md5hex: md5hex, 镜像指纹算: 镜像指纹算, 镜像项规整: 镜像项规整, 镜像勾选库: 镜像勾选库,
        镜像项名: 镜像项名,
        眼睛占位文本: 眼睛占位文本, 眼睛按钮文本: 眼睛按钮文本, 眼睛按钮色: 眼睛按钮色,
        成品类型徽标: 成品类型徽标,
        任务计划算: 任务计划算,
        st回执判别: st回执判别, 遥控钮态: 遥控钮态, 参数转换: 参数转换,
        参数改动汇总: 参数改动汇总, 库路径s: 库路径s,
        参数组名单: 参数组名单,
        split路径: split路径, 规整库: 规整库,
        fm底条文本: fm底条文本, fm岔路钮文本: fm岔路钮文本
    };
}
