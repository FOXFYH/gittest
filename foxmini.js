var VERSION="z1.00";
var WS_HOST="wss://free.blr2.piesocket.com/v3/";
var CHANNEL="fox-touch-f1q0yzmeeisi";
var API_KEY="D7DVUlYxjSQNoaMkJO8kpseedx1suI76E6vzHBDe";
var TOKEN="1gvcl43p282fx6jd13uw4ah9";
var 角色="main";
var 老标记="ph";
var 我的ID="";
var 昵称="";
var 连接=null;
var 就绪=false;
var 原始队列=[];
var 已执行ID={};
var 分片池={};
var FOX正则=/^【FOXID:(\d{14})([a-z]{8})(\d{10})=cut\((\d{3})\/(\d{3})\)】/;
function 现在(){var d=new Date();function p(n){return (n<10?"0":"")+n;}return d.getFullYear()+"-"+p(d.getMonth()+1)+"-"+p(d.getDate())+" "+p(d.getHours())+":"+p(d.getMinutes())+":"+p(d.getSeconds());}
function 补三位(n){return (n<10?"00":(n<100?"0":""))+n;}
function 随机八位(){var c="abcdefghijklmnopqrstuvwxyz",s="";for(var i=0;i<8;i++)s+=c.charAt(Math.floor(Math.random()*c.length));return s;}
function 时间戳十四位(){var d=new Date();function p(n){return (n<10?"0":"")+n;}return ""+d.getFullYear()+p(d.getMonth()+1)+p(d.getDate())+p(d.getHours())+p(d.getMinutes())+p(d.getSeconds());}
function 机型短名(){try{return String(device.brand)+" "+String(device.model);}catch(e){return "未知机";}}
function 设备信息(){var o={};try{o.brand=String(device.brand);}catch(e){}try{o.model=String(device.model);}catch(e2){}try{o.sdk=device.sdkInt;}catch(e3){}try{o.android=String(device.release);}catch(e4){}try{o.battery=device.getBattery();}catch(e5){}try{o.screen=device.width+"x"+device.height;}catch(e6){}o.联络版本=VERSION;try{o.悬浮窗=!!floaty.checkPermission();}catch(e7){}try{o.无障碍=!!auto.service;}catch(e8){}return JSON.stringify(o);}
function 发送原文(t){if(!就绪||!连接)return false;try{连接.send(String(t));return true;}catch(e){return false;}}
function 切分(文){var 段=[],每=10000;if(!文)return [""];for(var i=0;i<文.length;i+=每)段.push(文.substring(i,i+每));if(!段.length)段.push("");return 段;}
function 发送对象(o){var s;try{s=JSON.stringify(o);}catch(e){return false;}var 段=切分(s);var mid=时间戳十四位()+随机八位();for(var i=0;i<段.length;i++){发送原文("【FOXID:"+mid+我的ID+"=cut("+补三位(i+1)+"/"+补三位(段.length)+")】"+段[i]);if(i<段.length-1){try{sleep(220);}catch(e2){}}}return true;}
function 回结果(id,ok,ms,value,err){var o={t:"result",id:id,ok:ok,ms:ms,logs:[],value:value,err:err||"",role:角色,昵称:昵称,dev:机型短名(),ver:VERSION,ts:现在()};已执行ID[id]=o;发送对象(o);}
function 执行(o){var act=o.action||"eval";if(act==="ping"){回结果(o.id,true,0,"pong","");return;}if(act==="getinfo"){回结果(o.id,true,0,设备信息(),"");return;}var t0=Date.now();try{var v=eval(String(o.code||""));回结果(o.id,true,Date.now()-t0,String(v),"");}catch(e){回结果(o.id,false,Date.now()-t0,"",""+e);}}
function 处理(o){if(!o||o.t!=="cmd")return;if(o.token!==TOKEN)return;if(o.设备&&o.设备!=="*"&&o.设备!==昵称&&o.设备!==我的ID)return;if(o.目标&&o.目标!=="*"&&o.目标!==角色)return;if(已执行ID[o.id]){发送对象(已执行ID[o.id]);return;}执行(o);}
function 处理原文(t){var m=FOX正则.exec(t);var 文=t;if(m){if(m[3]===我的ID)return;var mid=m[1]+m[2];var 段号=parseInt(m[4],10);var 总段=parseInt(m[5],10);文=t.substring(t.indexOf("】")+1);if(总段>1){var 池=分片池[mid]||(分片池[mid]={n:总段,got:{},at:Date.now()});池.got[段号]=文;var c=0;for(var k in 池.got)c++;if(c<总段)return;var s2="";for(var i=1;i<=总段;i++)s2+=(池.got[i]||"");delete 分片池[mid];文=s2;}}else{var o0=null;try{o0=JSON.parse(文);}catch(e0){return;}if(!o0)return;if(o0.from===老标记)return;处理(o0);return;}var o=null;try{o=JSON.parse(文);}catch(e){return;}处理(o);}
function 连(){if(就绪&&连接)return;try{var 客=new Packages.okhttp3.OkHttpClient.Builder().retryOnConnectionFailure(true).readTimeout(0,java.util.concurrent.TimeUnit.MILLISECONDS).pingInterval(25,java.util.concurrent.TimeUnit.SECONDS).build();var 请=new Packages.okhttp3.Request.Builder().url(WS_HOST+CHANNEL+"?api_key="+API_KEY).build();var 听=new Packages.okhttp3.WebSocketListener({onOpen:function(ws,r){连接=ws;就绪=true;发送对象({t:"hello",role:角色,昵称:昵称,dev:机型短名(),info:设备信息(),ver:VERSION,ts:现在()});try{toast("狐狸极简版已连上通道");}catch(e9){}},onMessage:function(ws,t){原始队列.push(String(t));},onClosed:function(ws,c,r){就绪=false;连接=null;},onFailure:function(ws,t,r){就绪=false;连接=null;}});连接=客.newWebSocket(请,听);}catch(e){就绪=false;连接=null;}}
function 主(){for(var i=0;i<10;i++)我的ID+=Math.floor(Math.random()*10);try{昵称=String(device.model)+"极简";}catch(e){昵称="极简";}try{toast("狐狸极简版启动：不需要任何权限");}catch(e2){}连();var 秒=0;while(true){try{if(!就绪)连();var n=0;while(原始队列.length>0&&n++<20){处理原文(原始队列.shift());}秒++;if(秒%30===0&&!就绪)连();}catch(e3){}try{sleep(1000);}catch(e4){try{java.lang.Thread.sleep(1000);}catch(e5){}}}}
主();
