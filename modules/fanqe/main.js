var BASE = "https://fanqe.cc";
var DETAIL_RE = /\/index\.php\/vod\/detail\/id\/(\d+)\.html/;
var PLAY_RE = /\/index\.php\/vod\/play\/id\/(\d+)\/sid\/(\d+)\/nid\/(\d+)\.html/;

var CATEGORIES = [
  { id: "1", name: "电影" },
  { id: "2", name: "电视剧" },
  { id: "3", name: "综艺" },
  { id: "4", name: "动漫" },
  { id: "46", name: "体育" },
];

function validCategory(category) {
  if (category === "") return true;
  for (var i = 0; i < CATEGORIES.length; i++) {
    if (CATEGORIES[i].id === category) return true;
  }
  return false;
}

function get(url, referer) {
  return host.fetchText({ url: url, referer: referer || BASE + "/" }).body;
}

function clean(value) {
  return String(value === null || value === undefined ? "" : value)
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function decodeAttr(value) {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function cardItems(html) {
  var chunks = html.split("public-list-box");
  var items = [];
  var seen = {};
  for (var i = 1; i < chunks.length; i++) {
    var chunk = chunks[i] || "";
    var link = DETAIL_RE.exec(chunk);
    if (!link) continue;
    var sourceId = link[1];
    if (seen[sourceId]) continue;
    seen[sourceId] = true;
    var titleMatch = chunk.match(/title="([^"]{1,80})"/);
    var title = titleMatch ? decodeAttr(clean(titleMatch[1])) : "";
    if (title === "") {
      var altMatch = chunk.match(/alt="([^"]{1,80}?)封面图"/);
      if (altMatch) title = decodeAttr(clean(altMatch[1]));
    }
    if (title === "") {
      var textMatch = chunk.match(/class="time-title[^"]*"[^>]*>([^<]{1,80})</);
      if (textMatch) title = clean(textMatch[1]);
    }
    var cover = "";
    var coverMatch = chunk.match(/data-src="(https?:\/\/[^"]+\.(?:jpg|jpeg|png|webp)[^"]*)"/i);
    if (coverMatch) cover = decodeAttr(coverMatch[1]);
    var score = "";
    var scoreMatch = chunk.match(/class="public-prt[^"]*">([\d.]+)</);
    if (scoreMatch) score = scoreMatch[1];
    var subtitle = "";
    var subMatch = chunk.match(/class="public-list-subtitle[^"]*"[^>]*>([^<]{0,40})</);
    if (subMatch) subtitle = clean(subMatch[1]);
    var remarks = "";
    var remarkMatch =
      chunk.match(/class="public-list-prb[^"]*"[^>]*>([^<]{0,24})</) ||
      chunk.match(/class="public-list-remarks[^"]*"[^>]*>([^<]{0,24})</);
    if (remarkMatch) remarks = clean(remarkMatch[1]);
    var item = {
      id: host.dramaId(sourceId),
      source: host.source,
      sourceId: sourceId,
      title: title,
      name: title,
      cover: cover,
    };
    if (score !== "") item.score = score;
    if (remarks !== "") item.badge = remarks;
    else if (subtitle !== "") item.badge = subtitle;
    if (subtitle !== "") item.categoryName = subtitle;
    items.push(item);
  }
  return items;
}

function pageInfo(html) {
  var pages = [];
  var pattern = /\/index\.php\/vod\/show\/id\/\d+\/page\/(\d+)\.html/g;
  var match;
  while ((match = pattern.exec(html)) !== null) {
    var n = parseInt(match[1], 10);
    if (pages.indexOf(n) < 0) pages.push(n);
  }
  var max = 0;
  for (var i = 0; i < pages.length; i++) if (pages[i] > max) max = pages[i];
  return max;
}

function chaptersFrom(html, sourceId) {
  var pattern = new RegExp(
    'href="(/index\\.php/vod/play/id/' + sourceId + '/sid/(\\d+)/nid/(\\d+)\\.html)"[^>]*>([^<]{0,30})',
    "g"
  );
  var bySid = {};
  var order = [];
  var match;
  while ((match = pattern.exec(html)) !== null) {
    var sid = parseInt(match[2], 10);
    var nid = parseInt(match[3], 10);
    if (!bySid[sid]) {
      bySid[sid] = [];
      order.push(sid);
    }
    bySid[sid].push({ nid: nid, path: match[1], title: clean(match[4]) });
  }
  var best = [];
  for (var i = 0; i < order.length; i++) {
    if (bySid[order[i]].length > best.length) best = bySid[order[i]];
  }
  var chapters = [];
  for (var j = 0; j < best.length; j++) {
    var entry = best[j];
    chapters.push({
      id: host.chapterId(sourceId, String(entry.nid)),
      source: host.source,
      title: entry.title || "第 " + entry.nid + " 集",
      currentEpisode: entry.nid,
      pageUrl: BASE + entry.path,
      referer: BASE + "/",
    });
  }
  chapters.sort(function (a, b) {
    return a.currentEpisode - b.currentEpisode;
  });
  return chapters;
}

function playerConfig(html) {
  var match = html.match(/player_aaaa\s*=\s*(\{[\s\S]*?\})\s*;?\s*</);
  if (!match) return null;
  try {
    return JSON.parse(match[1]);
  } catch (e) {
    return null;
  }
}

function exchange(vid, token) {
  var resp = host.fetch({
    url: BASE + "/noad/kky_play.php?vid=" + encodeURIComponent(vid),
    headers: {
      Referer: BASE + "/static/player/kkytest.html?v=8",
      "X-Kky-Token": token || "",
    },
    timeoutMs: 20000,
  });
  try {
    return JSON.parse(resp.body);
  } catch (e) {
    return null;
  }
}

function parseToken(raw) {
  var text = host.fetchText({
    url: BASE + "/noad/parse.php?t=" + encodeURIComponent(raw),
    referer: BASE + "/",
  }).body;
  try {
    return JSON.parse(text);
  } catch (e) {
    return null;
  }
}

function directUrl(value) {
  var url = String(value || "");
  if (url.indexOf("//") === 0) url = "https:" + url;
  return /^https?:\/\//.test(url) ? url : "";
}

module.exports = {
  validCategory: validCategory,

  categories: function () {
    return CATEGORIES;
  },

  catalogPage: function (page, category) {
    if (!validCategory(category)) {
      throw new Error("番茄影视 没有分类 " + category);
    }
    var type = category || "1";
    var url = BASE + "/index.php/vod/show/id/" + type + (page > 1 ? "/page/" + page + ".html" : ".html");
    var html = get(url);
    var items = cardItems(html);
    var maxPage = pageInfo(html);
    return { items: items, hasMore: page < maxPage };
  },

  search: function (page, query) {
    var word = clean(query);
    if (word === "") return { items: [], hasMore: false };
    var url =
      BASE +
      "/index.php/vod/search/wd/" +
      encodeURIComponent(word) +
      (page > 1 ? "/page/" + page + ".html" : ".html");
    var html = get(url);
    var items = cardItems(html);
    return { items: items, hasMore: items.length > 0 && page < pageInfo(html) };
  },

  detail: function (sourceId) {
    var html = get(BASE + "/index.php/vod/detail/id/" + sourceId + ".html");
    var titleMatch = html.match(/<h1[^>]*>([\s\S]{0,80}?)<\/h1>/);
    var title = titleMatch ? clean(titleMatch[1]) : "剧集 " + sourceId;
    var coverMatch = html.match(/data-src="(https?:\/\/[^"]+\.(?:jpg|jpeg|png|webp)[^"]*)"/i);
    var cover = coverMatch ? decodeAttr(coverMatch[1]) : "";
    var introMatch = html.match(/<meta\s+name="description"\s+content="([^"]{0,400})"/i);
    var intro = introMatch ? decodeAttr(clean(introMatch[1])) : "";
    var chapters = chaptersFrom(html, sourceId);
    if (chapters.length === 0) throw new Error("番茄影视 剧集 " + sourceId + " 没有分集");
    var item = {
      id: host.dramaId(sourceId),
      source: host.source,
      sourceId: sourceId,
      title: title,
      name: title,
      cover: cover,
      intro: intro,
      totalEpisode: chapters.length,
    };
    return { drama: item, chapters: chapters };
  },

  resolveMedia: function (task) {
    var chapter = task.chapter || {};
    var pageUrl = chapter.pageUrl || "";
    if (pageUrl === "") throw new Error("番茄影视 分集缺少播放页地址");
    var html = get(pageUrl);
    var config = playerConfig(html);
    if (!config) throw new Error("番茄影视 播放页没有播放配置");
    var raw = directUrl(config.url);
    var variants = [];
    var result = null;
    if (/^na:/.test(String(config.url || ""))) {
      result = parseToken(config.url);
    } else if (/\.(m3u8|mp4)(\?|$)/i.test(raw)) {
      variants.push({ url: raw, quality: 0, referer: BASE + "/" });
    } else {
      result = exchange(config.url, config.kky);
      if (!result || result.code !== 200) {
        var meta = get(pageUrl + (pageUrl.indexOf("?") >= 0 ? "&" : "?") + "meta=1");
        var fresh = null;
        try {
          fresh = JSON.parse(meta);
        } catch (e) {
          fresh = null;
        }
        if (fresh && (fresh.kky || fresh.url)) result = exchange(fresh.url, fresh.kky);
      }
    }
    if (variants.length === 0) {
      if (!result || result.code !== 200 || !result.url) {
        throw new Error("番茄影视 线路暂时不可用：" + ((result && result.msg) || "无响应"));
      }
      variants.push({ url: result.url, quality: 0, referer: BASE + "/" });
    }
    return {
      url: variants[0].url,
      referer: variants[0].referer,
      quality: 0,
      variants: variants,
    };
  },
};
