// 4K影视 — guoapp JS 模块
// 由 WeBox 模块 user.4kvm（源站 https://www.4kvm.net）移植而来，显示名保持“4K影视”不变。
//
// 播放签名（原 WeBox 用 wasm-bindgen 模块 build_play_url 计算，goja 不能跑 WASM）
// 已用纯 JS 重写并经真机服务端验证：
//   t = serverTime + (Date.now() - loadedAt)          // serverTime 取自 meta#nb-st，loadedAt 为 /play/ 页取回时刻
//   s = hex(HMAC-SHA256(key=episodeId, msg="dataid:t:episodeId") 的前 16 字节)
//   k = base64(playKey 按字节异或循环密钥 "nbmovie2024secretkey")
//   GET /video/play?p=dataid&v=episodeId&q=quality&s=s&t=t&k=k（带 Referer）
// HMAC-SHA256 优先用 host.sha256，host 不可用时回退到内嵌的纯 JS SHA-256。

const ORIGIN = "https://www.4kvm.net";
const UA = "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36";
const KEYSTREAM = "nbmovie2024secretkey";
const QUALITY = "1080"; // guoapp 模块没有按模块设置清晰度的入口，固定请求 1080P
const FALLBACK_CATEGORIES = [
  { id: "1", name: "电影" },
  { id: "2", name: "电视剧" },
  { id: "3", name: "动漫" },
  { id: "4", name: "综艺" },
];
const CLASSIFY_NAMES = { "1": "电影", "2": "电视剧", "3": "动漫", "4": "综艺" };

let cachedCategories = null;

// ---------- 通用工具 ----------

function kvmText(value, max) {
  return String(value || "").replace(/\s+/g, " ").trim().slice(0, max);
}

function kvmId(value) {
  let v = String(value || "");
  if (v.indexOf("4kvm:") === 0) v = v.slice(5);
  if (!/^[a-zA-Z0-9_-]{3,80}$/.test(v)) throw new Error("内容标识无效");
  return v;
}

function kvmPlayKey(value) {
  const m = /^\/play\/([a-zA-Z0-9_-]{3,80})\/?(?:[?#].*)?$/.exec(String(value || ""));
  return m ? m[1] : null;
}

function kvmQuery(href) {
  const result = {};
  const qs = String(href || "").replace(/^[^?]*\?/, "");
  for (const pair of qs.split("&")) {
    const i = pair.indexOf("=");
    if (i > 0) {
      try { result[decodeURIComponent(pair.slice(0, i))] = decodeURIComponent(pair.slice(i + 1)); } catch (e) {}
    }
  }
  return result;
}

function hasClass(node, cls) {
  const c = node && node.attrs && typeof node.attrs["class"] === "string" ? node.attrs["class"] : "";
  return c.split(/\s+/).indexOf(cls) !== -1;
}

// ---------- HTML 树遍历（host.parseHtml 返回 {tag, attrs, children, text}） ----------

function htmlTree(body) {
  const root = host.parseHtml(body);
  const pending = [root];
  while (pending.length > 0) {
    const node = pending.pop();
    for (const child of node.children || []) {
      child.parent = node;
      pending.push(child);
    }
  }
  return root;
}

function htmlNodes(root, match) {
  const found = [];
  const pending = [root];
  while (pending.length > 0) {
    const node = pending.pop();
    if (match(node)) found.push(node);
    const children = node.children || [];
    for (let i = children.length - 1; i >= 0; i--) pending.push(children[i]);
  }
  return found;
}

function firstDesc(root, match) {
  const list = htmlNodes(root, match);
  return list.length ? list[0] : null;
}

function isTextNode(node) {
  return node.tag === undefined && typeof node.text === "string";
}

function htmlAttr(node, name) {
  return node && node.attrs && typeof node.attrs[name] === "string" ? node.attrs[name] : "";
}

function htmlText(root) {
  const parts = [];
  for (const node of htmlNodes(root, isTextNode)) {
    if (node.parent && (node.parent.tag === "script" || node.parent.tag === "style")) continue;
    parts.push(node.text);
  }
  return parts.join(" ").split(/\s+/).filter((p) => p !== "").join(" ");
}

function closest(node, match) {
  let cur = node ? node.parent : null;
  while (cur) {
    if (match(cur)) return cur;
    cur = cur.parent;
  }
  return null;
}

// ---------- 请求 ----------

function fetchText(url, headers, timeoutMs) {
  const resp = host.fetch({
    method: "GET",
    url: url,
    headers: headers || { "User-Agent": UA },
    timeoutMs: timeoutMs || 15000,
  });
  if (resp.status === 429) throw new Error("源站请求过于频繁，请稍后重试");
  if (resp.status === 401 || resp.status === 403) throw new Error("源站拒绝访问，可能需要登录或网页验证");
  if (resp.status === 404) throw new Error("页面不存在：" + url);
  if (resp.status < 200 || resp.status >= 300) throw new Error("请求失败（HTTP " + resp.status + "）：" + url);
  return { body: String(resp.body || ""), url: resp.url || url };
}

function resolveMediaUrl(raw, base) {
  if (!raw || /[\r\n]/.test(raw)) return null;
  try {
    const url = host.resolveUrl(base, raw);
    const authority = /^https?:\/\/([^/?#]+)/i.exec(url);
    return authority && !/[@\s]/.test(authority[1]) ? url : null;
  } catch (e) {
    return null;
  }
}

function kvmPage(path, query) {
  let url = ORIGIN + path;
  if (query) {
    const qs = Object.keys(query).map((k) => encodeURIComponent(k) + "=" + encodeURIComponent(query[k])).join("&");
    if (qs) url += (url.indexOf("?") === -1 ? "?" : "&") + qs;
  }
  const res = fetchText(url);
  const loadedAt = Date.now();
  const root = htmlTree(res.body);
  const main = firstDesc(root, (n) => n.tag === "main");
  if (!main) throw new Error("源站返回验证页或页面结构已变化");
  return { root: root, main: main, url: res.url, loadedAt: loadedAt };
}

// ---------- 纯 JS SHA-256 / hex / base64（host 不可用时的回退） ----------

const SHA256_K = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
];

function rotr32(x, n) { return (x >>> n) | (x << (32 - n)); }

function sha256js(data) {
  const bytes = data instanceof Uint8Array ? data : host.utf8Encode(String(data));
  const bitLen = bytes.length * 8;
  const paddedLen = (((bytes.length + 9 + 63) >> 6) << 6);
  const buf = new Uint8Array(paddedLen);
  buf.set(bytes, 0);
  buf[bytes.length] = 0x80;
  const dv = new DataView(buf.buffer);
  dv.setUint32(paddedLen - 4, bitLen >>> 0, false);
  dv.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
  let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
  const w = new Array(64);
  for (let off = 0; off < paddedLen; off += 64) {
    for (let i = 0; i < 16; i++) w[i] = dv.getUint32(off + i * 4, false);
    for (let i = 16; i < 64; i++) {
      const s0 = rotr32(w[i - 15], 7) ^ rotr32(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr32(w[i - 2], 17) ^ rotr32(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
    }
    let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr32(e, 6) ^ rotr32(e, 11) ^ rotr32(e, 25);
      const ch = (e & f) ^ (~e & g);
      const t1 = (h + S1 + ch + SHA256_K[i] + w[i]) | 0;
      const S0 = rotr32(a, 2) ^ rotr32(a, 13) ^ rotr32(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) | 0;
      h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    h0 = (h0 + a) | 0; h1 = (h1 + b) | 0; h2 = (h2 + c) | 0; h3 = (h3 + d) | 0;
    h4 = (h4 + e) | 0; h5 = (h5 + f) | 0; h6 = (h6 + g) | 0; h7 = (h7 + h) | 0;
  }
  const out = new Uint8Array(32);
  const od = new DataView(out.buffer);
  od.setUint32(0, h0, false); od.setUint32(4, h1, false);
  od.setUint32(8, h2, false); od.setUint32(12, h3, false);
  od.setUint32(16, h4, false); od.setUint32(20, h5, false);
  od.setUint32(24, h6, false); od.setUint32(28, h7, false);
  return out;
}

function hexEncodeJs(data) {
  const hex = "0123456789abcdef";
  let s = "";
  for (let i = 0; i < data.length; i++) s += hex[data[i] >>> 4] + hex[data[i] & 15];
  return s;
}

function base64EncodeJs(data) {
  const abc = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  let s = "";
  for (let i = 0; i < data.length; i += 3) {
    const b0 = data[i], b1 = i + 1 < data.length ? data[i + 1] : 0, b2 = i + 2 < data.length ? data[i + 2] : 0;
    s += abc[b0 >>> 2] + abc[((b0 & 3) << 4) | (b1 >>> 4)] + (i + 1 < data.length ? abc[((b1 & 15) << 2) | (b2 >>> 6)] : "=") + (i + 2 < data.length ? abc[b2 & 63] : "=");
  }
  return s;
}

function sha256Bytes(data) {
  if (host && typeof host.sha256 === "function") {
    try { return host.sha256(data); } catch (e) { /* 回退到纯 JS */ }
  }
  return sha256js(data);
}

function hexEncodeBytes(data) {
  if (host && typeof host.hexEncode === "function") {
    try { return host.hexEncode(data); } catch (e) { /* 回退 */ }
  }
  return hexEncodeJs(data);
}

function base64EncodeBytes(data) {
  if (host && typeof host.base64Encode === "function") {
    try { return host.base64Encode(data); } catch (e) { /* 回退 */ }
  }
  return base64EncodeJs(data);
}

// ---------- 播放签名（WASM build_play_url 的纯 JS 重写） ----------

function hmacSha256Hex16(keyStr, msgStr) {
  const key = host.utf8Encode(keyStr);
  const msg = host.utf8Encode(msgStr);
  let k = key;
  if (k.length > 64) k = sha256Bytes(k);
  const block = new Uint8Array(64);
  block.set(k, 0);
  const ipad = new Uint8Array(64);
  const opad = new Uint8Array(64);
  for (let i = 0; i < 64; i++) { ipad[i] = block[i] ^ 0x36; opad[i] = block[i] ^ 0x5c; }
  const inner = new Uint8Array(64 + msg.length);
  inner.set(ipad, 0);
  inner.set(msg, 64);
  const innerHash = sha256Bytes(inner);
  const outer = new Uint8Array(64 + 32);
  outer.set(opad, 0);
  outer.set(innerHash, 64);
  const out = sha256Bytes(outer);
  return hexEncodeBytes(out.subarray(0, 16));
}

function kvmK(playKey) {
  const kb = host.utf8Encode(playKey);
  const ks = host.utf8Encode(KEYSTREAM);
  const out = new Uint8Array(kb.length);
  for (let i = 0; i < kb.length; i++) out[i] = kb[i] ^ ks[i % ks.length];
  return base64EncodeBytes(out);
}

function kvmSign(dataid, episodeId, quality, playKey, serverTime, loadedAt) {
  const t = Number(serverTime) + (Date.now() - loadedAt);
  const s = hmacSha256Hex16(episodeId, dataid + ":" + t + ":" + episodeId);
  const k = kvmK(playKey);
  return "/video/play?p=" + encodeURIComponent(dataid) +
    "&v=" + encodeURIComponent(episodeId) +
    "&q=" + encodeURIComponent(quality) +
    "&s=" + s + "&t=" + t + "&k=" + encodeURIComponent(k);
}

// ---------- 目录解析 ----------

function kvmCatalog(page, pageNumber, classify) {
  const items = [];
  const seen = {};
  const links = htmlNodes(page.main, (n) => n.tag === "a" && htmlAttr(n, "data-vod") !== "" && htmlAttr(n, "href") !== "");
  for (const a of links) {
    const id = kvmPlayKey(htmlAttr(a, "href"));
    if (!id || seen[id]) continue;
    const card = closest(a, (n) => n.tag === "div" && hasClass(n, "movie-card"));
    let img = firstDesc(a, (n) => n.tag === "img");
    if (!img && card) img = firstDesc(card, (n) => n.tag === "img");
    let title = "";
    if (img) title = kvmText(htmlAttr(img, "alt"), 240);
    if (!title) {
      const h = firstDesc(a, (n) => n.tag === "h3");
      if (h) title = kvmText(htmlText(h), 240);
    }
    if (!title && card) {
      const h = firstDesc(card, (n) => n.tag === "h3");
      if (h) title = kvmText(htmlText(h), 240);
    }
    if (!title) continue;
    seen[id] = true;
    const item = { id: host.dramaId(id), source: host.source, sourceId: id, title: title, name: title };
    if (CLASSIFY_NAMES[classify]) item.typeName = CLASSIFY_NAMES[classify];
    if (img) {
      const poster = resolveMediaUrl(htmlAttr(img, "data-src") || htmlAttr(img, "src"), page.url);
      if (poster && !/placeholder/i.test(poster)) item.cover = poster;
      const parent = img.parent;
      if (parent) {
        const spans = htmlNodes(parent, (n) => n.tag === "span");
        const subtitle = kvmText(spans.map((s) => htmlText(s)).join(" · "), 1024);
        if (subtitle) { item.desc = subtitle; item.intro = subtitle; item.remark = subtitle; }
      }
    }
    if (card) {
      const rs = firstDesc(card, (n) => n.tag === "span" && hasClass(n, "text-green-500"));
      if (rs) {
        const rating = kvmText(htmlText(rs), 16);
        if (/^\d(?:\.\d)?$|^10(?:\.0)?$/.test(rating)) item.score = rating;
      }
    }
    items.push(item);
  }
  let hasMore = false;
  const navLinks = htmlNodes(page.main, (n) => n.tag === "a" && htmlAttr(n, "href") !== "");
  for (const a of navLinks) {
    if (kvmText(htmlText(a), 80) !== "下一页") continue;
    if (Number(kvmQuery(htmlAttr(a, "href")).page) === pageNumber + 1) { hasMore = true; break; }
  }
  if (!items.length) {
    const mainText = kvmText(htmlText(page.main), 65536);
    if (!/没有|暂无|未找到|找到\s*0\s*个|共\s*0\s*个/.test(mainText)) {
      throw new Error("目录结构已变化，未找到影片卡片");
    }
  }
  return { items: items, hasMore: hasMore };
}

// ---------- 详情解析 ----------

function kvmLineNames(page) {
  if (page.lineNames) return page.lineNames;
  const names = [];
  const els = htmlNodes(page.root, (n) => (htmlAttr(n, "x-data") || "").indexOf("episodeManager(") === 0);
  const value = els.length ? htmlAttr(els[0], "x-data") : "";
  const re = /lineName\s*:\s*'([^'\\]*(?:\\.[^'\\]*)*)'/g;
  let m;
  while ((m = re.exec(value)) !== null) names.push(m[1].replace(/\\(['\\])/g, "$1"));
  page.lineNames = names;
  return names;
}

function kvmGroupId(page, line) {
  const names = kvmLineNames(page);
  return "line:" + String(line) + ":" + (names[Number(line) - 1] || "default");
}

function kvmDetail(page, id) {
  const groups = [];
  const seen = {};
  const links = htmlNodes(page.main, (n) => n.tag === "a" && hasClass(n, "episode-link") && htmlAttr(n, "href") !== "" && htmlAttr(n, "data-line") !== "");
  for (const a of links) {
    const episodeId = kvmPlayKey(htmlAttr(a, "href"));
    const line = htmlAttr(a, "data-line");
    if (!episodeId || !/^\d{1,4}$/.test(line)) continue;
    const groupId = kvmGroupId(page, line);
    const unique = groupId + "/" + episodeId;
    if (seen[unique]) continue;
    seen[unique] = true;
    let group = null;
    for (const g of groups) { if (g.id === groupId) { group = g; break; } }
    if (!group) {
      group = { id: groupId, name: kvmText(kvmLineNames(page)[Number(line) - 1] || "线路 " + line, 240), episodes: [] };
      groups.push(group);
    }
    let name = "";
    const spans = htmlNodes(a, (n) => n.tag === "span");
    if (spans.length) name = kvmText(htmlText(spans[spans.length - 1]), 240);
    if (!name) name = kvmText(htmlText(a), 240);
    if (/^\d+$/.test(name)) name = "第" + name + "集";
    if (!name) name = "第" + (htmlAttr(a, "data-episode") || "?") + "集";
    group.episodes.push({ id: episodeId, name: name });
  }
  const classifyEl = firstDesc(page.root, (n) => htmlAttr(n, "data-classify-id") !== "");
  const classify = classifyEl ? htmlAttr(classifyEl, "data-classify-id") : "";
  const many = groups.some((g) => g.episodes.length > 1);
  const kind = many ? "series" : classify === "1" ? "movie" : ["2", "3", "4"].indexOf(classify) !== -1 ? "series" : "unknown";
  if (kind === "movie") {
    for (const g of groups) { if (g.episodes[0]) g.episodes[0].name = "正片"; }
  }
  const result = { id: id, kind: kind, groups: groups, classify: classify };
  const h1 = firstDesc(page.root, (n) => n.tag === "h1");
  let title = h1 ? kvmText(htmlText(h1), 240) : "";
  if (!title) {
    const label = firstDesc(page.root, (n) => htmlAttr(n, "id") === "player-episode-label");
    if (label && label.parent) {
      const sibs = label.parent.children || [];
      const idx = sibs.indexOf(label);
      for (let i = idx - 1; i >= 0; i--) {
        if (sibs[i].tag === "h2") { title = kvmText(htmlText(sibs[i]), 240); break; }
      }
    }
  }
  if (title) result.title = title;
  const og = firstDesc(page.root, (n) => n.tag === "meta" && htmlAttr(n, "property") === "og:image");
  if (og) {
    const poster = resolveMediaUrl(htmlAttr(og, "content"), page.url);
    if (poster) result.poster = poster;
  }
  const desc = firstDesc(page.root, (n) => n.tag === "meta" && htmlAttr(n, "name") === "description");
  if (desc) {
    const s = kvmText(htmlAttr(desc, "content"), 65536);
    if (s) result.summary = s;
  }
  if (!title && !groups.length) throw new Error("详情结构已变化");
  return result;
}

// ---------- 模块导出 ----------

function fetchClassifyOptions() {
  if (cachedCategories) return cachedCategories;
  try {
    const page = kvmPage("/filter", null);
    const options = [];
    const seen = {};
    const links = htmlNodes(page.main, (n) => n.tag === "a" && htmlAttr(n, "href").charAt(0) === "?");
    for (const a of links) {
      const q = kvmQuery(htmlAttr(a, "href"));
      const value = q.classify;
      const text = kvmText(htmlText(a), 80);
      if (value && text && !seen[value]) { seen[value] = true; options.push({ id: value, name: text }); }
    }
    if (options.length >= 2) { cachedCategories = options; return options; }
  } catch (e) { /* 掉到硬编码兜底 */ }
  cachedCategories = FALLBACK_CATEGORIES.slice();
  return cachedCategories;
}

function categories() {
  return fetchClassifyOptions();
}

function validCategory(category) {
  if (category === "" || category === null || category === undefined) return true;
  try {
    const list = fetchClassifyOptions();
    for (let i = 0; i < list.length; i++) {
      if (list[i].id === String(category)) return true;
    }
    return false;
  } catch (e) {
    return true;
  }
}

function catalogPage(page, category) {
  const query = { page: String(page) };
  if (category) {
    if (!/^\d{1,6}$/.test(String(category))) throw new Error("分类无效");
    query.classify = String(category);
  }
  const pg = kvmPage("/filter", query);
  return kvmCatalog(pg, page, category ? String(category) : "");
}

function search(page, query) {
  const q = String(query || "").trim();
  if (!q) return { items: [], hasMore: false };
  if (q.length > 200) throw new Error("搜索词过长");
  const pg = kvmPage("/search", { q: q, page: String(page) });
  return kvmCatalog(pg, page, "");
}

function detail(sourceId) {
  const id = kvmId(sourceId);
  const pg = kvmPage("/play/" + id, null);
  const d = kvmDetail(pg, id);
  const drama = {
    id: host.dramaId(id),
    source: host.source,
    sourceId: id,
    title: d.title || "",
    name: d.title || "",
    desc: d.summary || "",
    intro: d.summary || "",
    cover: d.poster || "",
  };
  if (CLASSIFY_NAMES[d.classify]) drama.typeName = CLASSIFY_NAMES[d.classify];
  const chapters = [];
  let ep = 0;
  for (const g of d.groups) {
    for (const e of g.episodes) {
      ep += 1;
      chapters.push({
        id: host.chapterId(id, g.id + "/" + e.id),
        source: host.source,
        title: (d.groups.length > 1 ? g.name + " " : "") + e.name,
        videoUrl: ORIGIN + "/play/" + e.id,
        currentEpisode: ep,
        pageUrl: ORIGIN + "/play/" + e.id,
        referer: ORIGIN + "/",
      });
    }
  }
  return { drama: drama, chapters: chapters };
}

function resolveMedia(task) {
  const chapter = (task && task.chapter) || {};
  let contentId = "";
  let groupId = "";
  let episodeId = "";
  const cid = String(chapter.id || "");
  if (cid.indexOf("4kvm:") === 0) {
    const rest = cid.slice(5);
    const c = rest.indexOf(":");
    if (c > 0) {
      contentId = rest.slice(0, c);
      const tail = rest.slice(c + 1);
      const s = tail.lastIndexOf("/");
      if (s > 0) { groupId = tail.slice(0, s); episodeId = tail.slice(s + 1); }
    }
  }
  if (!contentId || !episodeId) {
    const m = /\/play\/([A-Za-z0-9_-]{3,80})/.exec(String(chapter.videoUrl || ""));
    if (m) { contentId = m[1]; episodeId = m[1]; groupId = ""; }
  }
  if (!contentId || !episodeId) throw new Error("选集信息缺失，请重新打开详情");
  // 每次播放都刷新源站页面和地址；不依赖上次签名。
  const page = kvmPage("/play/" + contentId, null);
  const d = kvmDetail(page, contentId);
  let group = null;
  if (groupId) {
    for (const g of d.groups) { if (g.id === groupId) { group = g; break; } }
  }
  if (!group) {
    for (const g of d.groups) {
      if (g.episodes.some((e) => e.id === episodeId)) { group = g; groupId = g.id; break; }
    }
  }
  if (!group || !group.episodes.some((e) => e.id === episodeId)) {
    throw new Error("线路或选集已变化，请重新打开详情");
  }
  const links = htmlNodes(page.main, (n) => n.tag === "a" && hasClass(n, "episode-link") && htmlAttr(n, "href") !== "" && htmlAttr(n, "data-line") !== "");
  let dataid = "";
  for (const a of links) {
    if (kvmPlayKey(htmlAttr(a, "href")) !== episodeId) continue;
    if (kvmGroupId(page, htmlAttr(a, "data-line")) !== groupId) continue;
    dataid = htmlAttr(a, "dataid");
    break;
  }
  if (!/^\d{1,12}$/.test(dataid)) throw new Error("选集缺少播放标识");
  const stEl = firstDesc(page.root, (n) => n.tag === "meta" && htmlAttr(n, "id") === "nb-st");
  const serverTime = stEl ? htmlAttr(stEl, "content") : "";
  const navEl = firstDesc(page.root, (n) => htmlAttr(n, "id") === "navbar");
  const navbar = navEl ? htmlAttr(navEl, "x-data") : "";
  const userlink = /\buserlink\s*:\s*'([^']*)'/.exec(navbar);
  const cfgEl = firstDesc(page.root, (n) => htmlAttr(n, "id") === "wasm-cfg");
  if (!/^\d{10,16}$/.test(serverTime) || !userlink || !cfgEl) {
    throw new Error("网站播放协议已变化，缺少请求参数");
  }
  const playPath = kvmSign(dataid, episodeId, QUALITY, userlink[1], serverTime, page.loadedAt);
  const apiUrl = ORIGIN + playPath;
  const resp = fetchText(apiUrl, { "User-Agent": UA, "Referer": page.url });
  let data;
  try { data = JSON.parse(resp.body); } catch (e) { throw new Error("网站播放接口未返回 JSON"); }
  if (Number(data.code) !== 200 || !data.data) {
    const message = kvmText(data.message || data.msg || "获取播放地址失败", 300);
    if ([401, 403].indexOf(Number(data.code)) !== -1 || /登录|登入|会员|VIP|权限|付费|login/i.test(message)) {
      throw new Error("需要登录或会员：" + message);
    }
    throw new Error(message);
  }
  const rows = data.data.quality_urls;
  if (!Array.isArray(rows)) throw new Error("播放接口缺少清晰度列表");
  const current = Number(data.data.current_quality);
  const order = Number.isInteger(current) && current >= 0 && current < rows.length ?
    [rows[current]].concat(rows.filter((row, i) => i !== current)) : rows;
  const sources = [];
  const seen = {};
  for (const row of order) {
    if (!row || typeof row.url !== "string" || !/^https?:\/\//i.test(row.url) || seen[row.url]) continue;
    const url = resolveMediaUrl(row.url, page.url);
    if (!url || seen[url]) continue;
    seen[url] = true;
    const name = kvmText(row.title || row.quality || "默认清晰度", 80);
    const id = "quality:" + String(row.quality || row.title || "default");
    if (sources.some((s) => s.id === id)) continue;
    sources.push({
      id: id,
      name: name,
      url: url,
      bitrate: Number(row.bitrate) || 0,
      mime: /\.mp4(?:[?#]|$)/i.test(url) ? "video/mp4" : "application/vnd.apple.mpegurl",
    });
  }
  if (!sources.length) throw new Error("此清晰度暂无可用地址；登录/会员资源请在源站访问");
  const first = sources[0];
  const variants = sources.slice(1).map((s) => ({ url: s.url, quality: s.bitrate || 0 }));
  return host.finishMedia({
    url: first.url,
    credentials: { userAgent: UA },
    referer: page.url,
    variants: variants,
  });
}

function recommendations(genre, cursor, seen) {
  const pg = kvmPage("/filter", { page: "1" });
  const cat = kvmCatalog(pg, 1, "");
  return { items: cat.items, cursor: null, hasMore: false };
}

function validRecommendation(genre, cursor) {
  // 本模块的推荐不区分 genre，任何 genre 都有效
  return null;
}

module.exports = {
  categories,
  validCategory,
  catalogPage,
  search,
  detail,
  resolveMedia,
  validRecommendation,
  recommendations,
};
