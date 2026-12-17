"use strict";

// 戲說台灣 · B站搬运源专用刷剧模块
// 内容源：B站 UP主空间视频列表（戏说台剧 / 戏说台湾兔子），均为三立《戲說台灣》搬运。
// 索引：B站 space/wbi/arc/search（WBI 签名）。
// 播放：B站 player/wbi/playurl 取 progressive durl（带声音、可直接播）。
// 为什么不用 YouTube：2026 强制 PO Token（SABR），goja 沙箱无浏览器环境生成不了。
// B站 WBI 签名是纯算法（md5 + 固定混排），沙箱可算，这是本模块能成立的关键。
// Cookie 可选：粘贴 B站 Cookie 提升画质、降低风控概率，存本机不写死。

const siteBaseUrl = "https://www.bilibili.com";
const apiBase = "https://api.bilibili.com";
const playScheme = "blplay:";
const requestTimeoutMs = 20 * 1000;
const jsonLimit = 8 * 1024 * 1024;
const pageLimit = 30;
const stateKey = "bili_xishuo_cookie";
const wbiTtlMs = 30 * 60 * 1000;
const biliMaxRetry = 4; // 412 风控多为概率性，裸连重试可显著提高命中率

// 内容源：专注《戲說台灣》搬运的 UP主。
// 470721774「戏说台剧」：单元剧按集连载，标题多为单元名，全收。
// 30315546「戏说台湾兔子」：合集多但混杂其他剧，按关键词过滤。
const sources = [
  { mid: "470721774", name: "戲說台灣·连载", keyword: "" },
  // 该 UP 主实际发的是「百味人生/豆腐妈妈/好运来/鸟来伯与十三姨」等台剧，
  // 标题里没有「戏说台湾」字样，关键词过滤会把整个源清空，故不再按关键词过滤。
  { mid: "30315546", name: "台剧·合集", keyword: "" },
];

// WBI mixin key 固定混排表（来自 B站 官方 JS / yt-dlp）。
const mixinTable = [
  46, 47, 18, 2, 53, 8, 23, 32, 15, 50, 10, 31, 58, 3, 45, 35, 27, 43, 5, 49,
  33, 9, 42, 19, 29, 28, 14, 39, 12, 38, 41, 13, 37, 48, 7, 16, 24, 55, 40,
  61, 26, 17, 0, 1, 60, 51, 30, 4, 22, 25, 54, 21, 56, 59, 6, 63, 57, 62, 11,
  36, 20, 34, 44, 52,
];

let sessionCookie = "";
let cookieLoaded = false;
let wbiKey = "";
let wbiKeyAt = 0;

// ============================================================
//  工具
// ============================================================

function message(error) {
  if (error === null || error === undefined) return "";
  if (typeof error === "string") return error;
  return error.message ? String(error.message) : String(error);
}

function collapse(text) {
  return String(text === null || text === undefined ? "" : text)
    .replace(/\s+/g, " ")
    .trim();
}

function loadSessionCookie() {
  if (cookieLoaded) return sessionCookie;
  cookieLoaded = true;
  try {
    if (host && typeof host.loadState === "function") {
      const saved = host.loadState(stateKey);
      sessionCookie = typeof saved === "string" ? saved : "";
    }
  } catch (error) {
    sessionCookie = "";
  }
  return sessionCookie;
}

// UTF-8 字节（md5 用）。
function utf8Of(text) {
  const out = [];
  const s = String(text);
  for (let i = 0; i < s.length; i++) {
    let c = s.charCodeAt(i);
    if (c < 0x80) {
      out.push(c);
    } else if (c < 0x800) {
      out.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
    } else if (c >= 0xd800 && c <= 0xdbff && i + 1 < s.length) {
      const n = s.charCodeAt(i + 1);
      if (n >= 0xdc00 && n <= 0xdfff) {
        c = 0x10000 + ((c - 0xd800) << 10) + (n - 0xdc00);
        i++;
        out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 0x3f), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
      } else {
        out.push(0xef, 0xbf, 0xbd);
      }
    } else if (c >= 0xd800 && c <= 0xdfff) {
      out.push(0xef, 0xbf, 0xbd);
    } else {
      out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
    }
  }
  return out;
}

// 纯 JS md5（沙箱无 crypto，WBI 签名必需）。已用 RFC 测试向量 + 中文交叉验证。
function md5Hex(input) {
  const bytes = utf8Of(input);
  const len = bytes.length;
  const withOne = len + 1;
  const zeroPad = withOne % 64 <= 56 ? 56 - (withOne % 64) : 56 + 64 - (withOne % 64);
  const total = withOne + zeroPad + 8;
  const data = new Array(total).fill(0);
  for (let i = 0; i < len; i++) data[i] = bytes[i] & 0xff;
  data[len] = 0x80;
  const bitLen = len * 8;
  data[total - 8] = bitLen & 0xff;
  data[total - 7] = (bitLen >>> 8) & 0xff;
  data[total - 6] = (bitLen >>> 16) & 0xff;
  data[total - 5] = (bitLen >>> 24) & 0xff;

  const S = [7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
    5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
    4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
    6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21];
  const K = [];
  for (let i = 0; i < 64; i++) K.push(Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) >>> 0);
  const rot = (v, c) => ((v << c) | (v >>> (32 - c))) >>> 0;

  let a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;
  const M = new Array(16);
  for (let off = 0; off < total; off += 64) {
    for (let j = 0; j < 16; j++) {
      M[j] = (data[off + j * 4] | (data[off + j * 4 + 1] << 8) |
        (data[off + j * 4 + 2] << 16) | (data[off + j * 4 + 3] << 24)) >>> 0;
    }
    let A = a0, B = b0, C = c0, D = d0;
    for (let i = 0; i < 64; i++) {
      let F, g;
      if (i < 16) { F = (B & C) | (~B & D); g = i; }
      else if (i < 32) { F = (D & B) | (~D & C); g = (5 * i + 1) % 16; }
      else if (i < 48) { F = B ^ C ^ D; g = (3 * i + 5) % 16; }
      else { F = C ^ (B | ~D); g = (7 * i) % 16; }
      F = (F + A + K[i] + M[g]) >>> 0;
      A = D; D = C; C = B;
      B = (B + rot(F, S[i])) >>> 0;
    }
    a0 = (a0 + A) >>> 0; b0 = (b0 + B) >>> 0; c0 = (c0 + C) >>> 0; d0 = (d0 + D) >>> 0;
  }
  const hex32 = (v) => {
    let s = "";
    for (let i = 0; i < 4; i++) s += ((v >>> (i * 8)) & 0xff).toString(16).padStart(2, "0");
    return s;
  };
  return hex32(a0) + hex32(b0) + hex32(c0) + hex32(d0);
}

function secondsText(seconds) {
  const total = parseInt(seconds, 10) || 0;
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (v) => String(v).padStart(2, "0");
  return h > 0 ? h + ":" + pad(m) + ":" + pad(s) : pad(m) + ":" + pad(s);
}

function countText(value) {
  const n = parseInt(value, 10) || 0;
  if (n >= 100000000) return (n / 100000000).toFixed(1) + "亿";
  if (n >= 10000) return (n / 10000).toFixed(1) + "万";
  return String(n);
}

// ============================================================
//  请求 + WBI 签名
// ============================================================

function biliHeaders() {
  const headers = {
    "User-Agent":
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    Referer: siteBaseUrl + "/",
    Accept: "application/json, text/plain, */*",
    "Accept-Language": "zh-CN,zh;q=0.9",
  };
  loadSessionCookie();
  if (sessionCookie !== "") headers.Cookie = sessionCookie;
  return headers;
}

// 命中 412 时清掉本机 Cookie：实测带 buvid/Cookie 反而更容易被拒，裸连命中率更高。
function clearSessionCookie() {
  sessionCookie = "";
  cookieLoaded = true;
  try {
    if (host && typeof host.saveState === "function") host.saveState(stateKey, "");
  } catch (error) {}
}

// 单次请求，返回结构化结果，由 biliGet 决定是否重试。
function biliRequestOnce(path, query, withCookie) {
  const url = apiBase + path + (query ? "?" + query : "");
  const headers = biliHeaders();
  if (!withCookie) delete headers.Cookie;
  let response;
  try {
    response = host.fetch({
      method: "GET",
      url: url,
      headers: headers,
      limit: jsonLimit,
      timeoutMs: requestTimeoutMs,
      followRedirects: true,
      anyStatus: true,
    });
  } catch (error) {
    return { ok: false, risk412: false, error: "B站接口请求失败：" + message(error) };
  }
  const status = response && typeof response.status === "number" ? response.status : 0;
  const text = response && typeof response.body === "string" ? response.body : "";
  if (status === 412) return { ok: false, risk412: true, error: "" };
  if (status !== 200) return { ok: false, risk412: false, error: "B站接口返回 HTTP " + status };
  if (text === "") return { ok: false, risk412: false, error: "B站接口返回空内容" };
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch (error) {
    return { ok: false, risk412: false, error: "B站接口内容解析失败" };
  }
  const code = parsed && typeof parsed.code === "number" ? parsed.code : 0;
  if (code === -412 || code === 412) return { ok: false, risk412: true, error: "" };
  if (code === -403 || code === 403) {
    return { ok: false, risk412: false, error: "B站拒绝访问（403），可在模块账号页粘贴登录 Cookie 再试" };
  }
  if (code !== 0 && parsed.data === null) {
    return { ok: false, risk412: false, error: "B站接口错误 " + code + "：" + collapse(parsed.message) };
  }
  return { ok: true, risk412: false, parsed: parsed, error: "" };
}

function biliGet(path, query) {
  for (let attempt = 0; attempt <= biliMaxRetry; attempt++) {
    const withCookie = attempt === 0; // 第一次沿用已存 Cookie，之后一律裸连重试
    const result = biliRequestOnce(path, query, withCookie);
    if (result.ok) return result.parsed;
    if (result.risk412) {
      clearSessionCookie(); // 自动清 Cookie，避免继续带着它触发风控
      continue;
    }
    throw new Error(result.error);
  }
  throw new Error("B站连续触发风控（412）。模块已自动清除 Cookie，请把 App 代理切到「直连」后重试");
}

function getWbiKey() {
  const now = typeof Date.now === "function" ? Date.now() : 0;
  if (wbiKey !== "" && now - wbiKeyAt < wbiTtlMs) return wbiKey;
  const nav = biliGet("/x/web-interface/nav");
  const wbi = nav && nav.data && nav.data.wbi_img ? nav.data.wbi_img : null;
  if (!wbi || !wbi.img_url || !wbi.sub_url) {
    throw new Error("拿不到 B站签名参数，稍后重试");
  }
  const img = String(wbi.img_url).split("/").pop().split(".")[0];
  const sub = String(wbi.sub_url).split("/").pop().split(".")[0];
  const lookup = img + sub;
  let key = "";
  for (let i = 0; i < mixinTable.length; i++) key += lookup.charAt(mixinTable[i]);
  wbiKey = key.slice(0, 32);
  wbiKeyAt = now;
  return wbiKey;
}

// 生成带 WBI 签名的 query（计算 md5 与最终请求用同一套编码）。
function signedQuery(params) {
  const key = getWbiKey();
  const base = {};
  for (const k of Object.keys(params)) base[k] = params[k];
  base.wts = Math.floor((typeof Date.now === "function" ? Date.now() : 0) / 1000);
  const keys = Object.keys(base).sort();
  const parts = [];
  for (const k of keys) {
    const v = String(base[k]).replace(/[!'()*]/g, "");
    parts.push(encodeURIComponent(k) + "=" + encodeURIComponent(v));
  }
  const query = parts.join("&");
  const rid = md5Hex(query + key);
  return query + "&w_rid=" + rid;
}

// ============================================================
//  列表 / item
// ============================================================

function bvidOf(raw) {
  return collapse(raw || "").replace(playScheme, "").split(":")[0];
}

function itemOfVideo(video, categoryName, sourceName) {
  const bvid = collapse(video.bvid || "");
  if (bvid === "") return null;
  const title = collapse(video.title || "");
  if (title === "") return null;
  const cover = collapse(video.pic || "");
  const created = parseInt(video.created, 10) || 0;
  let date = "";
  if (created > 0) {
    const d = new Date(created * 1000);
    if (!isNaN(d.getTime())) {
      const pad = (v) => String(v).padStart(2, "0");
      date = d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
    }
  }
  const lines = [];
  lines.push("来源：B站·" + sourceName);
  if (video.length) lines.push("时长：" + collapse(video.length));
  if (video.play) lines.push("播放：" + countText(video.play));
  if (date !== "") lines.push("发布：" + date);
  return {
    id: host.dramaId(bvid),
    source: host.source,
    sourceId: bvid,
    webUrl: siteBaseUrl + "/video/" + bvid,
    title: title,
    name: title,
    cover: cover,
    coverUrl: cover,
    desc: lines.join(" · "),
    intro: lines.join(" · "),
    categoryName: categoryName,
    channelName: sourceName,
    remark: collapse(video.length),
    onlineDate: date,
    score: "",
    tags: [],
  };
}

// 抓某个 UP主的一页。
function spacePage(source, page) {
  const params = {
    mid: source.mid,
    ps: pageLimit,
    pn: page,
    order: "pubdate",
  };
  const payload = biliGet("/x/space/wbi/arc/search", signedQuery(params));
  const data = payload && payload.data ? payload.data : {};
  const list = data.list && data.list.vlist && data.list.vlist.length ? data.list.vlist : [];
  const items = [];
  for (const video of list) {
    const title = collapse(video.title || "");
    if (source.keyword && title.toLowerCase().indexOf(source.keyword.toLowerCase()) < 0) {
      continue;
    }
    const item = itemOfVideo(video, source.name, source.name);
    if (item !== null) items.push(item);
  }
  const count = parseInt(data.page && data.page.count, 10) || 0;
  const pageCount = Math.max(1, Math.ceil(count / pageLimit));
  const hasMore = items.length >= pageLimit || page * pageLimit < count;
  return { items: items, hasMore: hasMore, count: count, pageCount: pageCount };
}

// 分类页与刷剧各自独立的翻页状态，互不串页。
function newFeed() {
  return { pages: {}, done: false };
}
const catalogFeed = newFeed();
const recommendFeed = newFeed();

function feedPage(feed, sourceIndex, page) {
  const key = sourceIndex + ":" + page;
  if (feed.pages[key]) return feed.pages[key];
  let result;
  try {
    result = spacePage(sources[sourceIndex], page);
  } catch (error) {
    if (Object.keys(feed.pages).length === 0) throw error;
    result = { items: [], hasMore: false, count: 0, pageCount: page };
  }
  feed.pages[key] = result;
  return result;
}

function categories() {
  return sources.map(function (s) {
    return { id: s.mid, name: s.name };
  });
}

function categoryOf(category) {
  const raw = collapse(category);
  for (let i = 0; i < sources.length; i++) {
    if (sources[i].mid === raw) return i;
  }
  return 0;
}

function validCategory(category) {
  return collapse(category) === "" || categoryOf(category) >= 0;
}

function catalogPage(page, category) {
  const number = Math.max(1, parseInt(page, 10) || 1);
  const index = categoryOf(category);
  const result = feedPage(catalogFeed, index, number);
  if (result.items.length === 0 && number === 1) {
    throw new Error("没取到视频，请把 App 代理切到「直连」后重试（Cookie 留空即可）");
  }
  return { items: result.items, hasMore: result.hasMore };
}

function search(page, query) {
  const keyword = collapse(query).toLowerCase();
  if (keyword === "") return { items: [], hasMore: false, warning: "" };
  const number = Math.max(1, parseInt(page, 10) || 1);
  // 频道内搜索：抓两个源的前若干页，按标题本地过滤。
  const matched = [];
  for (let s = 0; s < sources.length; s++) {
    for (let p = 1; p <= Math.min(number * 3, 15); p++) {
      const part = feedPage(catalogFeed, s, p);
      for (const item of part.items) {
        if (item.title.toLowerCase().indexOf(keyword) >= 0 || item.desc.toLowerCase().indexOf(keyword) >= 0) {
          if (!matched.some((m) => m.sourceId === item.sourceId)) matched.push(item);
        }
      }
      if (!part.hasMore) break;
    }
  }
  const from = (number - 1) * pageLimit;
  return {
    items: matched.slice(from, from + pageLimit),
    hasMore: matched.length > from + pageLimit,
    warning: "",
  };
}

function suggestions(query) {
  return [];
}

// ============================================================
//  详情 + 取流
// ============================================================

function viewOf(bvid) {
  const payload = biliGet("/x/web-interface/view", "bvid=" + encodeURIComponent(bvid));
  if (!payload || !payload.data) throw new Error("没找到这个视频");
  return payload.data;
}

function detail(sourceId) {
  const bvid = bvidOf(sourceId);
  if (bvid === "") throw new Error("视频 ID 为空");
  const data = viewOf(bvid);
  const title = collapse(data.title || "") || "B站视频 " + bvid;
  const owner = data.owner && data.owner.name ? collapse(data.owner.name) : "B站";
  const cover = collapse(data.pic || "");
  const duration = parseInt(data.duration, 10) || 0;
  const stat = data.stat || {};
  const views = parseInt(stat.view, 10) || 0;
  const desc = collapse(data.desc || "").slice(0, 1200);
  const pubdate = parseInt(data.pubdate, 10) || 0;
  let date = "";
  if (pubdate > 0) {
    const d = new Date(pubdate * 1000);
    if (!isNaN(d.getTime())) {
      const pad = (v) => String(v).padStart(2, "0");
      date = d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
    }
  }
  const pages = data.pages && data.pages.length ? data.pages : [{ cid: data.cid, page: 1, part: title, duration: duration }];
  const lines = [];
  lines.push("来源：B站·" + owner);
  if (duration > 0) lines.push("时长：" + secondsText(duration));
  if (views > 0) lines.push("播放：" + countText(views));
  if (date !== "") lines.push("发布：" + date);
  if (pages.length > 1) lines.push("分集：" + pages.length + " 集");
  if (desc !== "") {
    lines.push("");
    lines.push("简介：" + desc);
  }
  lines.push("");
  lines.push("点播放按钮直接看。若提示风控，请把 App 代理切到「直连」后重试。");
  const text = lines.join("\n");
  const drama = {
    id: host.dramaId(bvid),
    source: host.source,
    sourceId: bvid,
    webUrl: siteBaseUrl + "/video/" + bvid,
    title: title,
    name: title,
    cover: cover,
    coverUrl: cover,
    desc: text,
    intro: text,
    categoryName: "戲說台灣",
    channelName: owner,
    remark: pages.length > 1 ? pages.length + "集" : secondsText(duration),
    onlineDate: date,
    score: "",
    tags: [],
    releaseStatus: "finished",
    totalEpisode: String(pages.length),
    episodeCount: String(pages.length),
  };
  const chapters = [];
  for (const pg of pages) {
    chapters.push({
      id: host.chapterId(bvid, String(pg.cid)),
      source: host.source,
      title: pages.length > 1 ? "第" + pg.page + "集 · " + collapse(pg.part || "") : "正片",
      videoUrl: playScheme + bvid + ":" + pg.cid,
      currentEpisode: parseInt(pg.page, 10) || 1,
      referer: siteBaseUrl + "/",
    });
  }
  return { drama: drama, chapters: chapters };
}

function resolveMedia(task) {
  const chapter = task && task.chapter ? task.chapter : null;
  const address = chapter && typeof chapter.videoUrl === "string" ? chapter.videoUrl : "";
  if (address === "") throw new Error("没有可播放的片源");
  if (address.indexOf(playScheme) !== 0) {
    return host.finishMedia({ url: address, referer: siteBaseUrl + "/" });
  }
  const withoutScheme = address.slice(playScheme.length);
  const parts = withoutScheme.split(":");
  const bvid = collapse(parts[0] || "");
  let cid = collapse(parts[1] || "");
  if (bvid === "") throw new Error("视频 ID 为空");
  if (cid === "") {
    const data = viewOf(bvid);
    cid = String(data.cid || "");
  }
  if (cid === "") throw new Error("拿不到播放编号，重试一次");

  const params = {
    bvid: bvid,
    cid: cid,
    qn: 74, // 1080P（需 B站登录 Cookie；片源本身没高清则 B站自动回落到可用档）
    fnval: 0,
    fnver: 0,
    fourk: 0,
  };
  const payload = biliGet("/x/player/wbi/playurl", signedQuery(params));
  const data = payload && payload.data ? payload.data : {};
  const durl = data.durl && data.durl.length ? data.durl : [];
  if (durl.length === 0) {
    loadSessionCookie();
    if (sessionCookie === "") {
      throw new Error("B站没返回可播放的直连流。请把 App 代理切到「直连」后重试");
    }
    throw new Error("这部片 B站取不到直连流，可能限制播放，换一部试试");
  }
  const chosen = durl[0];
  const url = collapse(chosen.url || "");
  if (url === "") throw new Error("B站播放地址为空");
  return host.finishMedia({ url: url, referer: siteBaseUrl + "/" });
}

function coverAddress(drama, id) {
  const bvid = bvidOf(id || (drama && drama.sourceId));
  if (bvid === "") throw new Error("视频 ID 为空");
  if (drama && drama.coverUrl) return drama.coverUrl;
  const data = viewOf(bvid);
  const cover = collapse(data.pic || "");
  if (cover === "") throw new Error("没找到封面");
  return cover;
}

function needsExtraMetadata() {
  return false;
}

function extraMetadata() {
  return null;
}

// ============================================================
//  推荐刷剧
// ============================================================

function validRecommendation(genre, cursor) {
  const g = genre || "home_feed";
  return g === "home_feed" || g === "xishuo";
}

function recommendations(genre, cursor, seen) {
  const g = genre || "home_feed";
  if (!validRecommendation(g, cursor)) return { items: [], cursor: null, hasMore: false };

  // 循环复用：每个源各自记「页 + 页内位置」，逐条轮询；走到头就回绕到页1，
  // cycle 递增。hasMore 恒为 true，刷剧流永不停止。
  // App 会按 drama.id 累计去重，所以回绕后的每轮用带轮次后缀的 id（sourceId 仍是真实 bvid，
  // detail/resolve 照常用真实 bvid），让同一批视频在下一轮能作为「新剧」再出现。
  let pos = [[1, 0], [1, 0]];
  let cycle = 0;
  if (cursor && typeof cursor === "object") {
    if (Array.isArray(cursor.pos) && cursor.pos.length === sources.length) {
      pos = cursor.pos.map(function (p) {
        return [parseInt(p[0], 10) || 1, parseInt(p[1], 10) || 0];
      });
    }
    cycle = parseInt(cursor.cycle, 10) || 0;
  }
  for (let i = 0; i < pos.length; i++) {
    if (!(parseInt(pos[i][0], 10) > 0)) pos[i][0] = 1;
    if (!(parseInt(pos[i][1], 10) >= 0)) pos[i][1] = 0;
  }
  if (cycle < 0) cycle = 0;

  // 本批内去重用（同一批不重复推同一条）；不吞 App 的 seen —— 循环复用就是要让它能重现。
  const localSeen = {};
  const items = [];
  const cycleAtBatchStart = cycle; // 整批统一用批开始时的轮次，避免批中途回绕导致后缀不一致
  let guard = 0;
  let turn = 0;
  while (items.length < 16 && guard < 400) {
    guard++;
    const si = turn % sources.length;
    turn++;
    let hops = 0;
    let got = false;
    while (!got && hops < 60) {
      hops++;
      const part = feedPage(recommendFeed, si, pos[si][0]);
      // 一个源走到头（本轮该源已遍历完）→ 回绕到页1，cycle+1。
      if (pos[si][0] > part.pageCount) {
        pos[si][0] = 1;
        pos[si][1] = 0;
        cycle++;
        continue;
      }
      while (pos[si][1] < part.items.length) {
        const raw = part.items[pos[si][1]];
        pos[si][1]++;
        if (localSeen[raw.sourceId]) continue;
        const item = {};
        for (const k of Object.keys(raw)) item[k] = raw[k];
        // 轮次后缀让 App 的累计去重认作新剧；源 id 保持真实 bvid。
        // 全批统一用 cycleAtBatchStart，保证同批 id 格式一致。
        if (cycleAtBatchStart > 0) item.id = host.dramaId(raw.sourceId + "_c" + cycleAtBatchStart);
        localSeen[raw.sourceId] = true;
        items.push(item);
        got = true;
        break;
      }
      if (!got && pos[si][1] >= part.items.length) {
        if (part.hasMore) {
          pos[si][0]++;
          pos[si][1] = 0;
        } else {
          // 该源最后一页取完 → 回绕到页1，cycle+1。
          pos[si][0] = 1;
          pos[si][1] = 0;
          cycle++;
        }
      }
    }
  }
  if (items.length === 0) {
    throw new Error("暂时没刷出视频，请把 App 代理切到「直连」后重试（Cookie 留空即可）");
  }
  return {
    items: items,
    dramas: items,
    list: items,
    cursor: { pos: pos, cycle: cycle, si: 0, page: pos[0][0] },
    hasMore: true,
    page: pos[0][0],
    degraded: false,
    warning: "",
  };
}

function catalogState() {
  return null;
}

function restoreCatalogState() {
  catalogFeed.pages = {};
  catalogFeed.done = false;
  recommendFeed.pages = {};
  recommendFeed.done = false;
  return null;
}

// ============================================================
//  模块账号页：粘贴 B站 Cookie（可选）
// ============================================================

function accountConfig() {
  loadSessionCookie();
  const active = sessionCookie !== "";
  const hint =
    "刷《戲說台灣》搬运视频不用登录，Cookie 留空即可。" +
    "若出现「风控 412」：模块已自动清除 Cookie 并重试；请把 App 的「我的→代理→连接方式」切到「直连」" +
    "（代理/机房 IP 极易被 B站拦截），然后重试即可。" +
    "实测带 Cookie 反而更容易触发 412，所以正常不要在这里粘贴 Cookie。" +
    "仅当你需要更高画质且直连仍受限时，才考虑粘贴 B站登录 Cookie（关键项 SESSDATA）：" +
    "电脑浏览器登录 bilibili.com → F12 → Application → Cookies → 复制整条 Cookie 串。Cookie 存本机，不写死在模块里。";
  return {
    loggedIn: active,
    name: active ? "B站" : "",
    captcha: "",
    guest: true,
    hint: hint,
    fields: [
      {
        key: "cookie",
        label: "B站 Cookie",
        type: "multiline",
        hint: "SESSDATA=xxx; bili_jct=xxx; ...",
        required: false,
        maxLength: 8192,
      },
    ],
  };
}

function account(command, input) {
  const cmd = String(command || "").trim().toLowerCase();
  const data = input && typeof input === "object" ? input : {};
  if (cmd === "" || cmd === "status") return accountConfig();
  if (cmd === "login") {
    const cookie = String(data.cookie || data.token || "").trim();
    if (cookie === "") {
      try {
        if (host && typeof host.saveState === "function") host.saveState(stateKey, "");
      } catch (error) {}
      sessionCookie = "";
      cookieLoaded = true;
      return { loggedIn: false, name: "" };
    }
    if (cookie.length > 8192) throw new Error("Cookie 过长");
    const clean = cookie.replace(/\s+/g, "").replace(/^["';\s]+|["';\s]+$/g, "");
    try {
      if (host && typeof host.saveState === "function") host.saveState(stateKey, clean);
      else throw new Error("当前环境不支持保存登录态");
    } catch (error) {
      throw new Error("保存 Cookie 失败：" + message(error));
    }
    sessionCookie = clean;
    cookieLoaded = true;
    wbiKey = "";
    return { loggedIn: true, name: "B站" };
  }
  if (cmd === "logout") {
    try {
      if (host && typeof host.saveState === "function") host.saveState(stateKey, "");
    } catch (error) {}
    sessionCookie = "";
    cookieLoaded = true;
    wbiKey = "";
    return { loggedIn: false, name: "" };
  }
  throw new Error("不支持的账号操作");
}

module.exports = {
  categories,
  validCategory,
  catalogPage,
  search,
  detail,
  resolveMedia,
  suggestions,
  validRecommendation,
  recommendations,
  coverAddress,
  needsExtraMetadata,
  extraMetadata,
  catalogState,
  restoreCatalogState,
  account,
};
