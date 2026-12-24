/* 网页版静态资源复用缓存（2.442 起）
   首次访问下载并缓存 JS/CSS；以后刷新直接读本地。
   版本升级时只改 CACHE 版本号，新 SW 激活会删掉所有旧 trae-web-* 缓存。
   注册位置：TRAE同步显示与控制工具_网页客户端_手机版.html 末尾
   `navigator.serviceWorker.register('sw.js?v=<页面版本>')`。
   本文件与手机版 HTML 同级（部署时放仓库根）。 */
'use strict';
var CACHE = 'trae-web-2442';
var PREFIX = 'trae-web-';

self.addEventListener('install', function (e) {
  self.skipWaiting();
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) {
      return k.indexOf(PREFIX) === 0 && k !== CACHE;
    }).map(function (k) { return caches.delete(k); }));
  }).then(function () {
    return caches.open(CACHE).then(function (c) {
      return c.keys().then(function (reqs) {
        return Promise.all(reqs.filter(function (r) {
          return r.url.indexOf('版本.txt') >= 0;
        }).map(function (r) { return c.delete(r); }));
      });
    });
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var u = new URL(req.url);
  if (u.origin !== self.location.origin) return;
  /* 版本探测请求每次带时间戳，不能进缓存，否则会无限增长。 */
  if (u.pathname.indexOf('版本.txt') >= 0) return;

  /* HTML 走网络优先，保证版本升级能拿到新页面；断网时回退缓存。 */
  if (req.mode === 'navigate' || /\.html($|\?)/.test(u.pathname)) {
    e.respondWith(fetch(req).then(function (r) {
      if (r && r.ok) caches.open(CACHE).then(function (c) { c.put(req, r.clone()); });
      return r;
    }).catch(function () {
      return caches.open(CACHE).then(function (c) { return c.match(req); });
    }));
    return;
  }

  /* JS/CSS 等静态资源走缓存优先，命中立即返回；后台顺带更新。 */
  e.respondWith(caches.open(CACHE).then(function (c) {
    return c.match(req).then(function (hit) {
      var net = fetch(req).then(function (r) {
        if (r && r.ok) c.put(req, r.clone());
        return r;
      }).catch(function () { return hit; });
      return hit || net;
    });
  }));
});
