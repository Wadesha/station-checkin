/**
 * 腾讯位置服务接入层（浏览器端，无构建步骤）
 *
 * 能力：
 *   - reverseGeocode(lat, lng)  逆地址解析（WebService）
 *   - ipLocate()                IP 定位（WebService）
 *   - suggest(keyword, region)  地点搜索/关键词提示（WebService）
 *   - createPicker(el, opts)    地图 JS API GL 选点器
 *
 * 所有 Key 都从 config.js 的 window.STATION_CONFIG 读取；未配置或接口失败时返回 rejected Promise，
 * 由页面回退到原有的简化逻辑，不影响内测功能可用性。
 */
(function (global) {
  'use strict';

  var CFG = global.STATION_CONFIG || {};
  var MAP_KEY = String(CFG.TENCENT_MAP_KEY || '').trim();
  var SERVICE_KEY = String(CFG.TENCENT_MAP_SERVICE_KEY || '').trim() || MAP_KEY;
  var GL_URL = 'https://map.qq.com/api/gljs?v=1.exp';
  var WS_ORIGIN = 'https://apis.map.qq.com';

  var jsonpSeq = 0;
  var glPromise = null;

  // 选点图钉：内联 SVG，避免额外图片请求
  var PIN_SRC = 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="26" height="34" viewBox="0 0 26 34">' +
    '<path d="M13 0C5.8 0 0 5.8 0 13c0 9.7 13 21 13 21s13-11.3 13-21C26 5.8 20.2 0 13 0z" fill="#c8372d"/>' +
    '<circle cx="13" cy="13" r="5" fill="#ffffff"/></svg>'
  );

  function isEnabled() { return !!SERVICE_KEY; }
  function hasMap() { return !!MAP_KEY; }

  function num(v) {
    var n = Number(v);
    return isFinite(n) ? n : null;
  }

  // 腾讯 WebService 支持 JSONP；静态站点没有后端代理，用 JSONP 规避跨域限制
  function jsonp(path, params, timeoutMs) {
    return new Promise(function (resolve, reject) {
      if (!SERVICE_KEY) { reject(new Error('tencent-key-missing')); return; }
      var cb = '__tx_cb_' + Date.now().toString(36) + '_' + (++jsonpSeq);
      var script = document.createElement('script');
      var timer = null;
      var finished = false;

      function cleanup() {
        if (timer) { clearTimeout(timer); timer = null; }
        try { delete global[cb]; } catch (e) { global[cb] = undefined; }
        if (script.parentNode) script.parentNode.removeChild(script);
      }

      function finish(err, data) {
        if (finished) return;
        finished = true;
        cleanup();
        if (err) reject(err); else resolve(data);
      }

      global[cb] = function (res) {
        if (res && res.status === 0) finish(null, res);
        else finish(new Error((res && res.message) || 'tencent-api-error'));
      };

      var qs = [];
      var payload = Object.assign({}, params || {}, {
        key: SERVICE_KEY,
        output: 'jsonp',
        callback: cb
      });
      Object.keys(payload).forEach(function (k) {
        var v = payload[k];
        if (v !== undefined && v !== null && v !== '') qs.push(encodeURIComponent(k) + '=' + encodeURIComponent(v));
      });

      timer = setTimeout(function () { finish(new Error('tencent-api-timeout')); }, timeoutMs || 6000);
      script.onerror = function () { finish(new Error('tencent-api-network')); };
      script.src = WS_ORIGIN + path + '?' + qs.join('&');
      document.head.appendChild(script);
    });
  }

  // 逆地址解析：坐标 → 详细地址 / 省市区
  function reverseGeocode(lat, lng) {
    var la = num(lat), ln = num(lng);
    if (la === null || ln === null) return Promise.reject(new Error('bad-coordinate'));
    return jsonp('/ws/geocoder/v1/', {
      location: la + ',' + ln,
      get_poi: 0
    }).then(function (res) {
      var r = res.result || {};
      var ad = r.ad_info || {};
      return {
        address: r.address || '',
        province: ad.province || '',
        city: ad.city || '',
        district: ad.district || '',
        adcode: ad.adcode || ''
      };
    });
  }

  // IP 定位：未授权 GPS 时的兜底，精度到城市
  function ipLocate() {
    return jsonp('/ws/location/v1/ip', {}, 5000).then(function (res) {
      var r = res.result || {};
      var loc = r.location || {};
      var ad = r.ad_info || {};
      var la = num(loc.lat), ln = num(loc.lng);
      if (la === null || ln === null) throw new Error('tencent-ip-empty');
      return {
        lat: la,
        lng: ln,
        province: ad.province || '',
        city: ad.city || '',
        district: ad.district || ''
      };
    });
  }

  // 地点搜索/关键词提示：站名 → 候选 POI（含坐标与行政区）
  function suggest(keyword, region) {
    var kw = String(keyword || '').trim();
    if (!kw) return Promise.resolve([]);
    var params = { keyword: kw, page_size: 10 };
    var rg = String(region || '').trim();
    if (rg) { params.region = rg; params.region_fix = 1; }
    return jsonp('/ws/place/v1/suggestion/', params).then(function (res) {
      return (res.data || []).map(function (it) {
        var ad = it.ad_info || {};
        var loc = it.location || {};
        return {
          id: it.id || '',
          title: it.title || '',
          address: it.address || '',
          category: it.category || '',
          province: ad.province || '',
          city: ad.city || '',
          district: ad.district || '',
          lat: num(loc.lat),
          lng: num(loc.lng)
        };
      }).filter(function (it) { return it.title && it.lat !== null && it.lng !== null; });
    });
  }

  function loadGL() {
    if (!MAP_KEY) return Promise.reject(new Error('tencent-map-key-missing'));
    if (global.TMap) return Promise.resolve(global.TMap);
    if (glPromise) return glPromise;
    glPromise = new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = GL_URL + '&key=' + encodeURIComponent(MAP_KEY);
      s.onload = function () {
        if (global.TMap) resolve(global.TMap);
        else reject(new Error('tencent-map-unavailable'));
      };
      s.onerror = function () { reject(new Error('tencent-map-network')); };
      document.head.appendChild(s);
    });
    return glPromise;
  }

  /**
   * 创建地图选点器
   * @param {HTMLElement} el 容器（需已可见且有宽高）
   * @param {{center:{lat:number,lng:number}, zoom?:number, onPick?:Function}} opts
   * @returns {Promise<{map:Object,setMarker:Function,moveCenter:Function,resize:Function}>}
   */
  function createPicker(el, opts) {
    opts = opts || {};
    var center = opts.center || { lat: 39.9042, lng: 116.4074 };
    return loadGL().then(function (TMap) {
      var map = new TMap.Map(el, {
        center: new TMap.LatLng(center.lat, center.lng),
        zoom: opts.zoom || 15,
        pitch: 0,
        rotation: 0,
        viewMode: '2D'
      });

      var marker = new TMap.MultiMarker({
        map: map,
        styles: {
          pick: new TMap.MarkerStyle({ width: 26, height: 34, anchor: { x: 13, y: 34 }, src: PIN_SRC })
        },
        geometries: [{ id: 'pick', styleId: 'pick', position: new TMap.LatLng(center.lat, center.lng) }]
      });

      map.on('click', function (evt) {
        var ll = evt && evt.latLng;
        if (!ll) return;
        if (typeof opts.onPick === 'function') opts.onPick({ lat: Number(ll.lat), lng: Number(ll.lng) });
      });

      function setMarker(pos, moveCenter) {
        var la = num(pos && pos.lat), ln = num(pos && pos.lng);
        if (la === null || ln === null) return;
        if (marker.setGeometries) {
          marker.setGeometries([{ id: 'pick', styleId: 'pick', position: new TMap.LatLng(la, ln) }]);
        }
        if (moveCenter) map.setCenter(new TMap.LatLng(la, ln));
      }

      function moveCenter(pos) {
        var la = num(pos && pos.lat), ln = num(pos && pos.lng);
        if (la === null || ln === null) return;
        map.setCenter(new TMap.LatLng(la, ln));
      }

      function resize() {
        try { if (map.resize) map.resize(); } catch (e) {}
      }

      return { map: map, setMarker: setMarker, moveCenter: moveCenter, resize: resize };
    });
  }

  global.TencentMapService = {
    isEnabled: isEnabled,
    hasMap: hasMap,
    reverseGeocode: reverseGeocode,
    ipLocate: ipLocate,
    suggest: suggest,
    createPicker: createPicker
  };
})(window);
