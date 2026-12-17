// 91短剧 1.0.2（2026-12-13 按官网结构新建，与野果同后端协议）
// 接口：POST {site}/api.php/api/... 表单参数，响应 AES-CBC 加密 + 签名校验，
// 密钥从站点公开 JS 发现（失败才用内置兜底），轮换不用等新版。
// 全自动找线：永久域 + /home-road/ 同族收割 + 学到的域名，候选一律过
// exploreList 接口验签解密，持久缓存，失败换线；分类动态来自接口 filters
// 与列表标签；播放走 /api/playlet/play 并探清单重试；manifest 宽后缀通配。
"use strict";

var siteName = "91短剧";
var hlsScheme = "dj91-hls://";
var userAgent = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.6 Mobile/15E148 Safari/604.1";

// 永久域（2026-12-13 实查：91dj1.com 官网、91dj20.com 永久入口，接口均活）
var permanentHosts = ["https://91dj1.com", "https://www.91dj1.com", "https://91dj20.com"];
// 跳转页种子（只收割不直接用，接口 404 已实查）
var jumpHosts = ["https://www.swljyfnh.cc", "https://qhcywnvu.cc", "https://www.gliqgvog.cc"];

var baseCacheKey = "dj91:base";
var poolCacheKey = "dj91:pool";
var learnedCacheKey = "dj91:learned";
var configCacheKey = "dj91:config";
var catsCacheKey = "dj91:cats";
var tagsCacheKey = "dj91:tags";
var listCachePrefix = "dj91:list:";
var detailCachePrefix = "dj91:detail:";
var suggestCacheKey = "dj91:suggest";
var baseTtlMs = 6 * 60 * 60 * 1000;
var poolTtlMs = 12 * 60 * 60 * 1000;
var learnedTtlMs = 30 * 24 * 60 * 60 * 1000;
var configTtlMs = 7 * 24 * 60 * 60 * 1000;
var catsTtlMs = 12 * 60 * 60 * 1000;
var listTtlMs = 5 * 60 * 1000;
var detailTtlMs = 6 * 60 * 60 * 1000;
var probeBudget = 8;

var filterFields = ["theme", "setting", "background", "time", "recommend"];
var filterTitles = { theme: "主题", setting: "设定", background: "背景", time: "时间", recommend: "推荐" };

// 站点公开 JS 里的默认密钥（hex 编码的 ASCII），发现失败时兜底
var fallbackConfig = {
  key: "32616366376539316539383634363733",
  iv: "31633239383832643364646663666436",
  signKey: "3535383964343166393261353937643031366230333761633337646232343364"
};

function isRecord(v) { return v !== null && typeof v === "object" && !Array.isArray(v); }
function truncate(text, limit) {
  var t = String(text || "").trim();
  var chars = Array.from(t);
  return chars.length <= limit ? t : chars.slice(0, limit).join("") + "...";
}
function mapString(row) {
  if (!isRecord(row)) return "";
  for (var i = 1; i < arguments.length; i++) {
    var v = row[arguments[i]];
    if (typeof v === "string" && v.trim() !== "") return v.trim();
    if (typeof v === "number" || typeof v === "boolean") return String(v);
  }
  return "";
}
function cacheRead(key) {
  try {
    var raw = host.cacheGet(key);
    if (raw === null || raw === undefined) return null;
    var v = JSON.parse(raw);
    if (isRecord(v) && typeof v.exp === "number" && v.exp < Date.now()) return null;
    return v;
  } catch (e) { return null; }
}
function cacheWrite(key, value, ttlMs) {
  try {
    var v = isRecord(value) ? value : { value: value };
    v.exp = Date.now() + ttlMs;
    host.cacheSet(key, JSON.stringify(v), ttlMs);
  } catch (e) {}
}
function queryEscape(text) {
  return encodeURIComponent(text)
    .replace(/[!'()*]/g, function (c) { return "%" + c.charCodeAt(0).toString(16).toUpperCase(); })
    .replace(/%20/g, "+");
}
function encodeQuery(params) {
  return Object.keys(params).sort().map(function (k) {
    return queryEscape(k) + "=" + queryEscape(String(params[k]));
  }).join("&");
}
function originOf(url) {
  var m = /^(https?:\/\/[a-z0-9.\-]+(?::\d+)?)/i.exec(String(url || ""));
  return m ? m[1].toLowerCase() : "";
}
function hostOf(url) {
  var m = /^https?:\/\/([a-z0-9.\-]+)/i.exec(String(url || ""));
  return m ? m[1].toLowerCase() : "";
}

// ---------- 密钥配置 ----------
function bytesToHex(bytes) { return host.hexEncode(bytes); }
function configFromText(text) {
  // 站点 JS 里形如 key:t(`2acf...`),iv:t(`1c29...`),sign_key:t(`5589...`)
  // 值可能是下划线十进制字节串，也可能是明文 ASCII
  var found = {};
  var re = /\b(key|iv|sign_key)\s*:\s*(?:[a-zA-Z_$][a-zA-Z0-9_$]*\(\s*)?["'`]([^"'`\\]{4,512})["'`]/g;
  var m;
  while ((m = re.exec(text)) !== null) {
    if (!found[m[1]]) found[m[1]] = m[2];
  }
  if (!found.key || !found.iv || !found.sign_key) return null;
  function toHex(v) {
    if (/^\d+(?:_\d+)+$/.test(v)) {
      var bytes = v.split("_").map(function (n) { return parseInt(n, 10) & 255; });
      return bytesToHex(new Uint8Array(bytes));
    }
    return bytesToHex(host.utf8Encode(v));
  }
  return { key: toHex(found.key), iv: toHex(found.iv), signKey: toHex(found.sign_key) };
}
function discoverConfig(site) {
  try {
    var home = host.fetch({ method: "GET", url: site + "/", headers: { "User-Agent": userAgent }, timeoutMs: 15000, followRedirects: true });
    var html = home && home.body ? home.body : "";
    var scripts = [];
    var re = /\/_nuxt\/[A-Za-z0-9_\-]+\.js/g;
    var m;
    while ((m = re.exec(html)) !== null && scripts.length < 24) {
      if (scripts.indexOf(m[0]) < 0) scripts.push(m[0]);
    }
    // 先扫入口脚本的 import 列表，再逐个抓 chunk 找 sign_key
    var queue = scripts.slice();
    var seen = {};
    var fetched = 0;
    while (queue.length > 0 && fetched < 16) {
      var path = queue.shift();
      if (seen[path]) continue;
      seen[path] = true;
      var res = host.fetch({ method: "GET", url: site + path, headers: { "User-Agent": userAgent }, timeoutMs: 15000, followRedirects: true });
      fetched++;
      var text = res && res.body ? res.body : "";
      if (text.indexOf("sign_key") >= 0) {
        var cfg = configFromText(text);
        if (cfg) return cfg;
      }
      var im = /["']\.\/([A-Za-z0-9_\-]+\.js)["']/g;
      var mm;
      while ((mm = im.exec(text)) !== null && queue.length < 40) {
        var p = "/_nuxt/" + mm[1];
        if (!seen[p] && queue.indexOf(p) < 0) queue.push(p);
      }
    }
  } catch (e) {}
  return null;
}
function currentConfig(site) {
  var cached = cacheRead(configCacheKey);
  if (cached && cached.key && cached.iv && cached.signKey) return cached;
  return fallbackConfig;
}
function refreshConfig(site) {
  var cfg = discoverConfig(site);
  if (cfg) {
    cacheWrite(configCacheKey, cfg, configTtlMs);
    return cfg;
  }
  return currentConfig(site);
}

// ---------- 接口调用 ----------
function decodeEnvelope(body, cfg) {
  var envelope;
  try { envelope = JSON.parse(host.preserveIntegers(body)); } catch (e) { return null; }
  if (!isRecord(envelope)) return null;
  if (typeof envelope.data !== "string") return envelope;
  // 签名校验（有 sign 才验）
  var signature = mapString(envelope, "sign");
  if (signature !== "") {
    var pieces = [];
    var keys = Object.keys(envelope).sort();
    for (var i = 0; i < keys.length; i++) {
      var name = keys[i];
      var value = envelope[name];
      if (name === "sign" || name === "_ver" || value === null || value === undefined) continue;
      if (typeof value !== "string" && typeof value !== "number" && typeof value !== "boolean") return null;
      var field = String(value);
      if (name === "data") field = field.replace(/ /g, "+");
      pieces.push(name + "=" + field);
    }
    var text = host.utf8Encode(pieces.join("&"));
    var signKey = host.hexDecode(cfg.signKey);
    var salted = new Uint8Array(text.length + signKey.length);
    salted.set(text, 0);
    salted.set(signKey, text.length);
    var expect = host.hexEncode(host.md5(host.hexEncode(host.sha256(salted))));
    if (expect !== signature.toLowerCase()) return null;
  }
  var sealed;
  try { sealed = host.base64Decode(envelope.data.trim().replace(/ /g, "+")); } catch (e) { return null; }
  if (!sealed || sealed.length === 0 || sealed.length % 16 !== 0) return null;
  var raw;
  try { raw = host.aesCbcDecrypt(host.hexDecode(cfg.key), host.hexDecode(cfg.iv), sealed); } catch (e) { return null; }
  var decoded = null;
  try { decoded = JSON.parse(host.preserveIntegers(host.utf8Decode(raw))); } catch (e) {}
  if (decoded === null) {
    // 去 PKCS7 填充再试
    var pad = raw.length > 0 ? raw[raw.length - 1] : 0;
    if (pad > 0 && pad <= 16 && raw.length % 16 === 0) {
      try { decoded = JSON.parse(host.preserveIntegers(host.utf8Decode(raw.subarray(0, raw.length - pad)))); } catch (e) {}
    }
  }
  return isRecord(decoded) ? decoded : null;
}
function identifier() {
  var cached = cacheRead("dj91:ident");
  if (cached && cached.value) return cached.value;
  var hex = "";
  try { hex = host.hexEncode(host.randomBytes(16)); } catch (e) {}
  if (!hex) {
    hex = "";
    for (var i = 0; i < 32; i++) hex += "0123456789abcdef"[Math.floor(Math.random() * 16)];
  }
  cacheWrite("dj91:ident", { value: hex }, learnedTtlMs);
  return hex;
}
function apiCall(site, route, params, cfg, timeoutMs) {
  var values = {
    bundleId: "com.pwa.mater", version: "1.3.2", oauth_type: "web",
    language: "zh", via: "pwa", oauth_id: identifier(), trace_id: identifier(), token: ""
  };
  Object.keys(params || {}).forEach(function (k) { values[k] = params[k]; });
  var res = host.fetch({
    method: "POST",
    url: site + "/api.php" + route,
    headers: {
      "User-Agent": userAgent,
      "Content-Type": "application/x-www-form-urlencoded",
      "Accept": "application/json, text/plain, */*",
      "Origin": site,
      "Referer": site + "/"
    },
    body: encodeQuery(values),
    timeoutMs: timeoutMs || 30000,
    followRedirects: true
  });
  if (!res || res.status < 200 || res.status >= 400 || !res.body) {
    throw new Error(siteName + " 接口请求失败");
  }
  var payload = decodeEnvelope(res.body, cfg);
  if (payload === null) {
    var err = new Error(siteName + " 接口响应校验或解码失败");
    err.decode = true;
    throw err;
  }
  if (mapString(payload, "status") !== "1") {
    var biz = new Error(siteName + " 请求未完成：" + (truncate(mapString(payload, "msg"), 120) || "请稍后重试"));
    biz.business = true;
    throw biz;
  }
  if (!isRecord(payload.data) && !Array.isArray(payload.data)) {
    var fmt = new Error(siteName + " 返回的数据格式无效");
    fmt.business = true;
    throw fmt;
  }
  return payload.data;
}

// ---------- 找线 ----------
function learnedHosts() {
  var cached = cacheRead(learnedCacheKey);
  return cached && Array.isArray(cached.hosts) ? cached.hosts : [];
}
function learnHosts(hosts) {
  var merged = learnedHosts();
  var changed = false;
  hosts.forEach(function (h) {
    var origin = originOf(h);
    if (origin && merged.indexOf(origin) < 0) { merged.push(origin); changed = true; }
  });
  if (merged.length > 24) merged = merged.slice(merged.length - 24);
  if (changed) cacheWrite(learnedCacheKey, { hosts: merged }, learnedTtlMs);
}
function harvestFamily(html) {
  var found = [];
  var re = /href=["'](https?:\/\/[a-z0-9.\-]+)/gi;
  var m;
  while ((m = re.exec(html)) !== null) {
    var origin = originOf(m[1]);
    var hostName = hostOf(m[1]);
    if (!origin) continue;
    if (/github|t\.me|x\.com|twitter|googletagmanager|google\.com/.test(hostName)) continue;
    origin = origin.replace(/^http:/, "https:");
    if (/91dj/.test(hostName)) { found.push(origin); continue; }
    // 跳转页同族随机根域也收（验签会淘汰）
    if (/^[a-z0-9]{6,}\.(cc|com|net|top|vip|xyz|icu|online|site|club)$/.test(hostName.replace(/^www\./, ""))) {
      found.push(origin);
    }
  }
  return found;
}
function candidateSites() {
  var pool = cacheRead(poolCacheKey);
  if (pool && Array.isArray(pool.sites) && pool.sites.length > 0) return pool.sites;
  var sites = [];
  function add(s) { if (s && sites.indexOf(s) < 0) sites.push(s); }
  permanentHosts.forEach(add);
  learnedHosts().forEach(add);
  // 从永久域 /home-road/ 收割
  for (var i = 0; i < permanentHosts.length; i++) {
    try {
      var res = host.fetch({ method: "GET", url: permanentHosts[i] + "/home-road/", headers: { "User-Agent": userAgent }, timeoutMs: 12000, followRedirects: true });
      if (res && res.status >= 200 && res.status < 400 && res.body) {
        harvestFamily(res.body).forEach(add);
        if (res.url) learnHosts([res.url]);
        break;
      }
    } catch (e) {}
  }
  jumpHosts.forEach(add);
  cacheWrite(poolCacheKey, { sites: sites }, poolTtlMs);
  return sites;
}
function probeSite(site, cfg) {
  var started = Date.now();
  try {
    var data = apiCall(site, "/api/theater/exploreList", { page: "1", limit: "1" }, cfg, 20000);
    if (isRecord(data) && Array.isArray(data.list)) {
      return { site: site, ms: Date.now() - started };
    }
  } catch (e) {
    if (e && e.decode) throw e;
  }
  return null;
}
function resolveBase(force) {
  if (!force) {
    var cached = cacheRead(baseCacheKey);
    if (cached && cached.site) return cached.site;
  }
  var cfg = currentConfig(permanentHosts[0]);
  var sites = candidateSites();
  var tried = 0;
  var decodeFailed = false;
  for (var i = 0; i < sites.length && tried < probeBudget; i++) {
    tried++;
    try {
      var hit = probeSite(sites[i], cfg);
      if (hit) {
        cacheWrite(baseCacheKey, { site: hit.site, ms: hit.ms }, baseTtlMs);
        learnHosts([hit.site]);
        return hit.site;
      }
    } catch (e) {
      if (e && e.decode) { decodeFailed = true; break; }
    }
  }
  if (decodeFailed) {
    // 密钥可能轮换：从站点 JS 重新发现后重试一轮
    var fresh = refreshConfig(permanentHosts[0]);
    if (fresh.key !== cfg.key || fresh.signKey !== cfg.signKey) {
      for (var j = 0; j < sites.length && j < probeBudget; j++) {
        var hit2 = null;
        try { hit2 = probeSite(sites[j], fresh); } catch (e) {}
        if (hit2) {
          cacheWrite(baseCacheKey, { site: hit2.site, ms: hit2.ms }, baseTtlMs);
          learnHosts([hit2.site]);
          return hit2.site;
        }
      }
    }
  }
  throw new Error(siteName + " 所有线路暂时不可用，请稍后重试");
}
function call(route, params) {
  var site = resolveBase(false);
  var cfg = currentConfig(site);
  try {
    return apiCall(site, route, params, cfg);
  } catch (e) {
    if (e && e.business) throw e;
    if (e && e.decode) {
      var fresh = refreshConfig(site);
      if (fresh.key !== cfg.key || fresh.signKey !== cfg.signKey) {
        return apiCall(site, route, params, fresh);
      }
      throw e;
    }
    // 线路失效：清缓存重新找线再试一次
    try { host.cacheSet(baseCacheKey, null, 0); } catch (err) {}
    try { host.cacheSet(poolCacheKey, null, 0); } catch (err) {}
    var next = resolveBase(true);
    return apiCall(next, route, params, currentConfig(next));
  }
}
function siteNow() {
  var cached = cacheRead(baseCacheKey);
  return cached && cached.site ? cached.site : permanentHosts[0];
}

// ---------- 数据映射 ----------
function dramaFromRow(row) {
  var id = mapString(row, "video_id", "id");
  var title = mapString(row, "title");
  if (!/^[1-9][0-9]{0,17}$/.test(id) || title === "") return null;
  var episodes = 0;
  var status = isRecord(row.episode_status) ? row.episode_status : {};
  ["episode_count", "episodes", "total_serial"].forEach(function (k) {
    var n = parseInt(mapString(row, k) || mapString(status, k), 10);
    if (isFinite(n) && n > episodes) episodes = n;
  });
  var tags = [];
  if (Array.isArray(row.tags)) {
    row.tags.forEach(function (t) {
      if (typeof t === "string" && t.trim() !== "" && tags.indexOf(t.trim()) < 0 && tags.length < 16) tags.push(t.trim());
    });
  }
  var cover = mapString(row, "cover", "cover_img");
  var desc = truncate(mapString(row, "description", "subtitle"), 4000);
  var drama = {
    id: host.dramaId(id),
    source: host.source,
    sourceId: id,
    title: truncate(title, 200),
    name: truncate(title, 200),
    desc: desc,
    intro: desc,
    cover: cover,
    coverUrl: cover,
    episodeCount: episodes,
    totalEpisode: episodes,
    categoryName: tags.length > 0 ? tags[0] : "短剧",
    channelName: siteName,
    badge: episodes > 0 ? "共" + episodes + "集" : "",
    remark: mapString(row, "serialize_status_text")
  };
  if (tags.length > 0) drama.tags = tags;
  var serialize = mapString(row, "serialize_status");
  if (serialize === "1") drama.releaseStatus = "ongoing";
  else if (serialize === "2") drama.releaseStatus = "finished";
  return drama;
}
function listFromData(data) {
  var rows = isRecord(data) && Array.isArray(data.list) ? data.list : [];
  var items = [];
  var seen = {};
  rows.forEach(function (row) {
    var drama = dramaFromRow(row);
    if (drama && !seen[drama.sourceId]) { seen[drama.sourceId] = true; items.push(drama); }
  });
  return items;
}
function learnTags(items) {
  var cached = cacheRead(tagsCacheKey);
  var tags = cached && Array.isArray(cached.tags) ? cached.tags : [];
  var changed = false;
  items.forEach(function (d) {
    (d.tags || []).forEach(function (t) {
      if (tags.indexOf(t) < 0 && tags.length < 120) { tags.push(t); changed = true; }
    });
  });
  if (changed) cacheWrite(tagsCacheKey, { tags: tags }, catsTtlMs);
}

// ---------- 分类 ----------
function fixedCategories() {
  return [
    { id: "home", name: "最新" },
    { id: "hot", name: "热播榜" }
  ];
}
function categories() {
  var cached = cacheRead(catsCacheKey);
  if (cached && Array.isArray(cached.cats) && cached.cats.length > 2) return cached.cats;
  var cats = fixedCategories();
  try {
    var data = call("/api/theater/exploreList", { page: "1", limit: "20" });
    var filters = isRecord(data) && Array.isArray(data.filters) ? data.filters : [];
    filters.forEach(function (f) {
      if (!isRecord(f) || filterFields.indexOf(f.key) < 0 || !Array.isArray(f.options)) return;
      f.options.forEach(function (opt) {
        if (!isRecord(opt)) return;
        var value = mapString(opt, "value");
        var name = mapString(opt, "name");
        if (!/^[0-9]+$/.test(value) || name === "") return;
        cats.push({ id: f.key + ":" + value, name: name });
      });
    });
    learnTags(listFromData(data));
  } catch (e) {
    if (cats.length <= 2) throw e;
  }
  var tags = cacheRead(tagsCacheKey);
  if (tags && Array.isArray(tags.tags)) {
    tags.tags.forEach(function (t) {
      cats.push({ id: "tag-" + encodeURIComponent(t), name: t });
    });
  }
  cacheWrite(catsCacheKey, { cats: cats }, catsTtlMs);
  return cats;
}
function validCategory(id) {
  if (id === "home" || id === "hot") return true;
  if (id.indexOf("tag-") === 0) return id.length > 4 && id.length < 120;
  var sep = id.indexOf(":");
  return sep > 0 && filterFields.indexOf(id.slice(0, sep)) >= 0 && /^[0-9]+$/.test(id.slice(sep + 1));
}

// ---------- 列表 / 搜索 ----------
function catalogPage(page, categoryId) {
  page = Math.max(1, parseInt(page, 10) || 1);
  var category = String(categoryId || "home");
  if (!validCategory(category)) throw new Error(siteName + " 分类不存在");
  var cacheKey = listCachePrefix + category + ":" + page;
  var cached = cacheRead(cacheKey);
  if (cached && Array.isArray(cached.items)) {
    return { items: cached.items, page: page, hasMore: !!cached.hasMore, total: cached.total || 0 };
  }
  var route, params;
  if (category === "hot") {
    route = "/api/theater/videoRank";
    params = { page: String(page), limit: "20" };
  } else if (category.indexOf("tag-") === 0) {
    route = "/api/theater/tagList";
    params = { tag: decodeURIComponent(category.slice(4)), page: String(page), limit: "20" };
  } else if (category === "home") {
    route = "/api/theater/exploreList";
    params = { page: String(page), limit: "20" };
  } else {
    var sep = category.indexOf(":");
    route = "/api/theater/exploreList";
    params = { page: String(page), limit: "20" };
    params[category.slice(0, sep)] = category.slice(sep + 1);
  }
  var data = call(route, params);
  var items = listFromData(data);
  learnTags(items);
  var total = parseInt(mapString(data, "total"), 10) || 0;
  var hasMore = isRecord(data) && (data.has_more === true || (total > 0 && page * 20 < total) || items.length >= 20);
  cacheWrite(cacheKey, { items: items, hasMore: hasMore, total: total }, listTtlMs);
  rememberSuggest(items);
  return { items: items, page: page, hasMore: hasMore, total: total };
}
function search(page, keyword) {
  page = Math.max(1, parseInt(page, 10) || 1);
  var kw = String(keyword || "").trim();
  if (kw === "") return { items: [], page: page, hasMore: false, total: 0 };
  var data = call("/api/search/result", { keyword: kw, tab: "video", page: String(page), limit: "20" });
  var items = listFromData(data);
  var total = parseInt(mapString(data, "total"), 10) || items.length;
  var hasMore = isRecord(data) && (data.has_more === true || page * 20 < total);
  rememberSuggest(items);
  return { items: items, page: page, hasMore: hasMore, total: total };
}
function rememberSuggest(items) {
  var cached = cacheRead(suggestCacheKey);
  var titles = cached && Array.isArray(cached.titles) ? cached.titles : [];
  items.forEach(function (d) {
    if (titles.indexOf(d.title) < 0) titles.unshift(d.title);
  });
  cacheWrite(suggestCacheKey, { titles: titles.slice(0, 60), items: items.slice(0, 20) }, catsTtlMs);
}
function suggestions(keyword) {
  var kw = String(keyword || "").trim();
  var cached = cacheRead(suggestCacheKey);
  var titles = cached && Array.isArray(cached.titles) ? cached.titles : [];
  if (kw === "") return titles.slice(0, 10);
  return titles.filter(function (t) { return t.indexOf(kw) >= 0; }).slice(0, 10);
}
function validRecommendation(genre, cursor) {
  return true;
}
function recommendations(genre, cursor, seen) {
  var exclude = {};
  if (seen !== null && typeof seen === "object") {
    for (var key in seen) {
      if (Object.prototype.hasOwnProperty.call(seen, key)) exclude[key] = true;
    }
  }
  var page = catalogPage(1, "hot");
  var items = [];
  for (var i = 0; i < page.items.length; i++) {
    var drama = page.items[i];
    if (exclude[drama.id] === true || exclude[drama.sourceId] === true) continue;
    items.push(drama);
  }
  return { items: items, hasMore: false };
}
function coverAddress(drama, id) {
  if (drama !== null && typeof drama === "object" && typeof drama.cover === "string" && drama.cover !== "") return drama.cover;
  var idNumber = String(id || (drama && drama.sourceId) || "").replace(/^dj91:/, "").trim();
  if (!/^[1-9][0-9]{0,17}$/.test(idNumber)) throw new Error(siteName + " 片源标识无效");
  return detail(idNumber).drama.cover;
}
function needsExtraMetadata(drama) {
  if (drama === null || typeof drama !== "object") return false;
  return !drama.intro;
}
function extraMetadata(drama, id) {
  var idNumber = String(id || (drama && drama.sourceId) || "").replace(/^dj91:/, "").trim();
  if (!/^[1-9][0-9]{0,17}$/.test(idNumber)) return null;
  try {
    var d = detail(idNumber).drama;
    var patch = { id: d.id, sourceId: d.sourceId, source: host.source };
    if (d.intro) { patch.desc = d.intro; patch.intro = d.intro; }
    if (d.cover) { patch.cover = d.cover; patch.coverUrl = d.cover; }
    if (d.tags && d.tags.length > 0) patch.tags = d.tags.slice(0);
    if (d.episodeCount > 0) {
      patch.totalEpisode = d.episodeCount;
      patch.episodeCount = d.episodeCount;
      patch.remark = "共" + d.episodeCount + "集";
    }
    return patch;
  } catch (e) {
    return null;
  }
}
function catalogState() { return {}; }
function restoreCatalogState(raw) { return; }

// ---------- 详情 / 播放 ----------
function detail(sourceId) {
  var id = String(sourceId || "").replace(/^dj91:/, "");
  if (!/^[1-9][0-9]{0,17}$/.test(id)) throw new Error(siteName + " 剧集不存在");
  var cacheKey = detailCachePrefix + id;
  var cached = cacheRead(cacheKey);
  if (cached && cached.drama && Array.isArray(cached.chapters)) {
    return { drama: cached.drama, chapters: cached.chapters };
  }
  var data = call("/api/playlet/detail", { video_id: id });
  if (!isRecord(data)) throw new Error(siteName + " 详情数据无效");
  var drama = dramaFromRow(data);
  if (!drama) throw new Error(siteName + " 详情数据无效");
  var episodes = Array.isArray(data.episodes) ? data.episodes.slice() : [];
  episodes.sort(function (a, b) {
    return (parseInt(mapString(a, "sort"), 10) || 0) - (parseInt(mapString(b, "sort"), 10) || 0);
  });
  var chapters = [];
  episodes.forEach(function (ep, idx) {
    if (!isRecord(ep)) return;
    var epId = mapString(ep, "id");
    var sort = parseInt(mapString(ep, "sort"), 10) || (idx + 1);
    if (!/^[0-9]+$/.test(epId)) return;
    // VIP/金币剧集接口同样直给 CDN 播放链接（2026-12-13 实查整集可播），不做锁定标注
    var title = "第" + sort + "集";
    chapters.push({
      id: host.chapterId(drama.id, String(sort)),
      title: title,
      name: title,
      sort: sort,
      videoUrl: hlsScheme + id + "/" + epId + "/" + sort,
      url: hlsScheme + id + "/" + epId + "/" + sort
    });
  });
  if (chapters.length === 0) throw new Error(siteName + " 暂无可播放剧集");
  drama.episodeCount = chapters.length;
  drama.totalEpisode = chapters.length;
  drama.badge = "共" + chapters.length + "集";
  cacheWrite(cacheKey, { drama: drama, chapters: chapters }, detailTtlMs);
  return { drama: drama, chapters: chapters };
}
function probeManifest(url, site) {
  try {
    var res = host.fetch({
      method: "GET", url: url,
      headers: { "User-Agent": userAgent, "Referer": site + "/" },
      timeoutMs: 10000, followRedirects: true
    });
    return !!(res && res.status >= 200 && res.status < 400 && res.body && res.body.indexOf("#EXTM3U") >= 0);
  } catch (e) { return false; }
}
function ssrPlayUrl(site, videoId, sort) {
  try {
    var path = "/drama/video/" + videoId + "/" + (sort && sort !== "1" ? "ep-" + sort + "/" : "");
    var res = host.fetch({ method: "GET", url: site + path, headers: { "User-Agent": userAgent }, timeoutMs: 20000, followRedirects: true });
    var html = res && res.body ? res.body : "";
    var m = /contentUrl"?:\s*"(https?:[^"]+\.m3u8[^"]*)"/.exec(html) || /(https?:\/\/[a-z0-9.\-]+\/videos5\/[a-f0-9]+\/[a-f0-9]+\.m3u8[^"'\\\s]*)/.exec(html);
    if (m) return m[1].replace(/\\u002F/g, "/").replace(/&amp;/g, "&");
  } catch (e) {}
  return "";
}
function resolveMedia(request) {
  var chapter = isRecord(request) && isRecord(request.chapter) ? request.chapter : {};
  var raw = mapString(chapter, "videoUrl", "url") || mapString(request, "videoUrl", "url");
  var m = new RegExp("^" + hlsScheme.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "([0-9]+)/([0-9]+)(?:/([0-9]+))?$").exec(raw);
  if (!m) throw new Error(siteName + " 播放地址无效");
  var videoId = m[1];
  var episodeId = m[2];
  var sort = m[3] || "";
  var site = siteNow();
  var lastError = null;
  for (var attempt = 0; attempt < 2; attempt++) {
    try {
      var data = call("/api/playlet/play", { video_id: videoId, episode_id: episodeId });
      var url = mapString(data, "video_url", "video_url_h265");
      if (!/^https?:\/\//.test(url)) {
        // 接口没给直链时，退到播放页 SSR 里内嵌的 CDN 地址再抓一次
        url = ssrPlayUrl(site, videoId, sort);
      }
      if (!/^https?:\/\//.test(url)) {
        var access = isRecord(data.access) ? data.access : {};
        var state = mapString(access, "state");
        throw new Error(siteName + " 该集需要" + (state === "coin" ? "金币解锁" : state === "vip" ? "VIP" : "授权") + "，原站未开放播放");
      }
      if (attempt === 0 && !probeManifest(url, site)) {
        lastError = new Error(siteName + " 播放清单暂时不可用，正在重试");
        continue;
      }
      var media = {
        kind: "hls",
        url: url,
        referer: site + "/",
        headers: { "User-Agent": userAgent, "Referer": site + "/" }
      };
      if (typeof host.prepareWebMedia === "function") {
        try { media = host.prepareWebMedia(media) || media; } catch (e) {}
      }
      return media;
    } catch (e) {
      lastError = e;
      if (e && e.business) throw e;
    }
  }
  throw lastError || new Error(siteName + " 取流失败");
}
function lines() {
  var cached = cacheRead(baseCacheKey);
  return {
    current: cached && cached.site ? cached.site : "",
    all: candidateSites(),
    fastest: cached && cached.site ? [{ url: cached.site, ms: cached.ms || 0 }] : []
  };
}

module.exports = {
  categories: categories,
  validCategory: validCategory,
  catalogPage: catalogPage,
  search: search,
  detail: detail,
  resolveMedia: resolveMedia,
  suggestions: suggestions,
  validRecommendation: validRecommendation,
  recommendations: recommendations,
  coverAddress: coverAddress,
  needsExtraMetadata: needsExtraMetadata,
  extraMetadata: extraMetadata,
  catalogState: catalogState,
  restoreCatalogState: restoreCatalogState,
  lines: lines
};
