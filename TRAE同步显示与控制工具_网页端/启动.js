'use strict';
{
  /* v2.474（老板令·绝不显示别的服务器内容）：先恢复名册并选定当前服务器，
     再只按该服务器自己的 FOX 号还原固态包与「该服最后访问/第一个」会话；
     不再用全局 LS_SKEL / LS_SOLID / 无归属 LS_ANCHOR 把上一台服务器的列表与正文铺上屏。 */
  loadSrvs();
  pickCur();
  renderSrvList(); renderTop();
  try { if (typeof srvVerRestore === 'function') srvVerRestore(); } catch(e){}
  if (S.cur){
    try { if (typeof srvPackRestore === 'function') srvPackRestore(S.box, S.port); } catch(e){}
    S._srvAutoConvTgt = {name: S.cur};
    try { srvAutoPickConvIfPending(); } catch(e){}
  } else {
    try { renderConvs([]); } catch(e){}
    try { if (el && el.msgs) el.msgs.innerHTML = '<div class="empty">（正在连接服务器…）</div>'; } catch(e){}
  }
  Promise.resolve()
    .then(function(){ try { if (typeof lbHaveLoad === 'function') return lbHaveLoad(); } catch(e){} })
    .then(function(){ return snapIdbPrewarm(); })
    .then(function(){ return (typeof snapIdbDedupUid === 'function') ? snapIdbDedupUid() : 0; })
    .catch(function(){})
    .then(function(){
      try { if (S._srvAutoConvTgt && typeof srvAutoPickConvIfPending === 'function') srvAutoPickConvIfPending(); } catch(e){}
      try { if (typeof renderAll === 'function') renderAll(); } catch(e){}
    });
}
renderAcct();                            /* 1.27：账号行先显 — */
renderSrvList(); renderTop();
/* 2.216（0047 第1件）：首帧未到、又没有本地存帧时，先把三步引导铺上（不白屏、不挡输入框）。 */
try { if (typeof guideBoot === 'function') guideBoot(); } catch(e){}
connect();
/* 2.184（老板 2026-11-19 令：一次只在一个频道在线）：原「副集群每 15 分钟探测
   主集群、恢复即自动切回」的启动调用已删——切哪个频道就只连哪个，
   想回主集群手动点「主集群」按钮。 */
