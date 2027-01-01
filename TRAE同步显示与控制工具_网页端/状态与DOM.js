'use strict';
const S = {
  ws: null, onLine: false, wsOpenAt: 0, lastSrv: 0,
  dropByHide: false,
  failStreak: 0,
  box: '(未连接)', port: 0, boxes: [], alive: new Set(),
  points: '—', snap: {},
  model_map: {}, model_busy: false,
  favs: [], models_full: [], fav_invalid: [], fav_warned: [],
  model_names: new Set(),
  convs_key: null, msgs_key: null,
  busy: false, gen: false, ready: false,
  task_open: false, task_mem: '', task_cur: '', task_lock: null,
  pending: [], pend_seq: 0,
  qopen: {},                         /* 排队条每条的「展开全文」标记
                                        {文字: true}——文字默认只显示两行，
                                        点文字即展开；快照重绘后靠它保持，
                                        文字离开队列即清（见 qopenPrune） */
  ask_lock: null,                    /* 提问卡单选锁 {fp, idx} */
  qedit: null,                       /* 正在取出编辑的排队条下标
                                        （快照回来后回填输入框） */
  acct: '',                          /* TRAE 登录账号名 */
  login_lost_since: 0,               /* 连续未登录起点（满60s才亮红条） */
  switch_pend: null,
  pinBottom: false,
  /* 1.xx：最大化/全屏预警——fulls_snooze=静默截止时刻（毫秒时间戳，
     稍后提醒15分钟 / 近期不再提醒6小时）；falls_fail=切换连续失败计数
     （兜底触发预警用，成功到达归零） */
  fulls_snooze: 0, falls_fail: 0,
  servers: {},
  cur: null,
  /* ===== 2.20 新架构：请求-响应 + 本地缓存 ===== */
  srvVer: '0',          /* 服务端版本号（hello 的 d.ver），拼缓存键用 */
  histConv: '',         /* 当前已拉取历史的会话标题（防重复发 req） */
  histRaw: [],          /* 账本原始记录 [{seq,role,text,tm,can_rev,can_del}] */
  histVer: 0, histHave: 0,   /* 游标：会话版本号 + 已存到的 seq */
  histLoadingPrev: false,    /* 向上补拉老历史防重入 */
  histPrevRaw: [],
  histEnd: false, histPullFrom: 0, histEndFlashT: 0,
  /* ===== 2.18 锚定：网页版不再无条件跟随 TRAE 当前选中会话 =====
     用户口径：「网页版是锚定的，它锚定哪个对话，不切换就一直显示这个
     对话」——别人在电脑版操作别的会话，网页版不跟着跳。anchorSid 为
     『空』表示尚未锚定（首拍或锚定会话已被删），此时自动吸附到当前
     选中会话；一旦锚定，除非用户自己切会话/锚定会话消失，否则不换。 */
  anchorSid: '', anchorTitle: '', anchorFull: '',
  /* 本专项 A4：锚定会话「已消失」提醒去重标记（=已提醒过的那把锚定 sid） */
  anchor_gone: '',
  anchor_stale_since: 0, anchor_stale_n: 0, anchor_led_at: 0,
  anchor_need_refresh: 0,
  msgs_guard_since: 0, msgs_act_at: 0,
  /* 本专项 B3：直播帧等待态——livePend=正在等直播帧的锚定 sid；
     liveGot=本次切换是否已拿到直播帧（拿到后本地旧帧不再回铺） */
  livePend: '', liveGot: false,
  /* 切换在途上屏的「目标会话落地快照」（2.106 起为单份、切换专用）；
     不属于目标为 null——此时正文诚实留白，绝不回落到仍是旧会话 A 的服务器快照。 */
  liveFrame: null,
  swHold: false,
  msgs_last: null,      /* 最近一次 renderMsgs 实参——仅在「目标快照已上屏之后」原样重放（防闪回） */
  swPPainted: false,    /* 本次切换是否已把「目标落地快照」上过屏——只有它置真后 msgs_last 才允许重放 */
  swFrameReady: true,   /* 目标落地快照（IDB 单份）是否已读回：false＝读取在途，此间清屏留白 */
  notReadySince: 0,
  livePrefetch: false,
  inputBusy: '', inputBusyT: 0,
  /* T63：加急插入勾选（输入框放大态顶行「急」）——true=本次发送/插话
     走「加急」通道（route_send 的 interject_now，进排队条即点「立即发送」
     插队）。**只活在本会话内存里、不落任何持久配置**：每次打开/刷新页面
     都回到 false（未选中）。 */
  urgent: false,
  /* 2.357：钉——本次发送在正文末尾补一句「这条对话要到钉钉上回复」。
     纯内存、不落持久配置；发出后立即回 false、按钮熄灯（一次性）。 */
  ding: false,
};

function hostIsFirst(){
  return true;
}


const $ = id => document.getElementById(id);
const el = {
  lbl_title: $('lbl_title'), lbl_ver: $('lbl_ver'),
  menu: $('btn_menu'), rlink: $('lbl_rlink'), box: $('cmb_box'),
  srv: $('lbl_srv'), srvlist: $('srvlist'),
  srvrefresh: $('btn_srvrefresh'),
  points: $('lbl_points'), model: $('cmb_model'),
  state: $('statebar'), loginbar: $('loginbar'),
  reconn: $('btn_reconn'), reconnbar: $('reconnbar'),
  msgs: $('msgs'),
  input_row: $('input_row'),
  ent: $('ent'), take: $('btn_take'),
  copy: $('btn_copy'),
  clr: $('btn_clear'),             /* 一键清空输入框（2026-12-19 老板令） */
  urgent: $('btn_urgent'),        /* T63：加急插入勾选（放大态顶行「急」） */
  ding: $('btn_ding'),            /* 2.357：钉——一次性尾巴开关（放大态顶行最右） */
  send: $('btn_send'),
  drawer: $('drawer'), mask: $('mask'),
  dclose: $('btn_dclose'), view: $('btn_view'), fold: $('btn_fold'),
  foldrank: $('btn_foldrank'),       /* 2.500：文件夹置顶开关（抽屉菜单行） */
  convs: $('convs'), new: $('btn_new'),
  launch: $('btn_launch'), refresh_pts: $('btn_refresh_pts'),
  net: $('btn_net'), netpage: $('page_net'),
  netback: $('btn_netback'), today: $('lbl_today'), tnet: $('tv_net'),
  wsurl: $('in_wsurl'), keep: $('in_keep'), nsave: $('btn_netsave'),
  nflash: $('lbl_netflash'),
  sel_tts_voice: $('sel_tts_voice'), sel_tts_rate: $('sel_tts_rate'),
  btn_tts_preview: $('btn_tts_preview'), lbl_tts_flash: $('lbl_tts_flash'),
  lbl_chan_q: $('lbl_chan_q'), btn_chan_main: $('btn_chan_main'),
  btn_chan_back: $('btn_chan_back'), lbl_ws1: $('lbl_ws1'), lbl_ws2: $('lbl_ws2'),
  diag_chan: $('diag_chan'), diag_ws: $('diag_ws'), diag_srv: $('diag_srv'),
  diag_last: $('diag_last'), diag_cnt: $('diag_cnt'), diag_log: $('diag_log'),
  netreconn: $('btn_netreconn'), nettest: $('btn_nettest'),
  netclear: $('btn_netclear'), diagcopy: $('btn_diagcopy'),
  bench: $('btn_bench'), bfoot: $('bfoot'),
  taskpage: $('page_taskdlg'), td_none: $('td_none'),
  td_lock: $('td_lock'),
  td_sel: $('td_sel'), td_name: $('td_name'), td_full: $('td_full'),
  td_re: $('btn_tdre'), td_ok: $('btn_tdok'), td_cancel: $('btn_tdcancel'),
  td_stat: $('td_stat'),
  fexit: $('fexit'),
  fsw: $('fullswarn'), fsw_txt: $('fsw_txt'),
  acct: $('lbl_acct'),
  fav: $('btn_fav'), favpage: $('page_fav'), favback: $('btn_favback'),
  favrefresh: $('btn_favrefresh'),
  favhelp: $('btn_favhelp'), favhelpbox: $('fav_help'),   /* 2.471：说明折叠钮/说明面板 */
  favlist: $('fav_list'),
  prof: $('btn_prof'),                  /* 分身页拆除后仅剩「读取小账本」按钮 */
};

