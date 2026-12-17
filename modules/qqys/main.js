var BASE = "https://www.qqys01.com";
var MAX_LINE = 8;

var CATEGORIES = [
  { id: "1", name: "电影" },
  { id: "2", name: "连续剧" },
  { id: "3", name: "综艺" },
  { id: "4", name: "动漫" },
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

function absolute(url) {
  var value = String(url || "");
  if (value.indexOf("//") === 0) return "https:" + value;
  if (value.charAt(0) === "/") return BASE + value;
  return value;
}

function cards(html) {
  var start = html.indexOf("module-card-items");
  if (start < 0) start = html.indexOf("module-poster-items");
  if (start > 0) html = html.slice(start);
  var pattern = /\/voddetail(\d+)\.html/g;
  var items = [];
  var seen = {};
  var match;
  while ((match = pattern.exec(html)) !== null) {
    var sourceId = match[1];
    if (seen[sourceId]) continue;
    seen[sourceId] = true;
    var anchorStart = html.lastIndexOf("<a ", match.index);
    if (anchorStart < 0 || match.index - anchorStart > 400) anchorStart = match.index;
    var chunk = html.slice(anchorStart, match.index + 900);
    var title = "";
    var titleMatch = chunk.match(/title="([^"]{1,80})"/);
    if (titleMatch) title = titleMatch[1];
    if (title === "") {
      var altMatch = chunk.match(/alt="([^"]{1,80})"/);
      if (altMatch) title = altMatch[1];
    }
    if (title === "") {
      var strongMatch = chunk.match(/<strong>([^<]{1,80})<\/strong>/);
      if (strongMatch) title = strongMatch[1];
    }
    var cover = "";
    var coverMatch = chunk.match(/data-original="([^"]{3,140})"/);
    if (coverMatch) cover = absolute(coverMatch[1]);
    var note = "";
    var noteMatch = chunk.match(/module-item-note">([^<]{0,24})</);
    if (noteMatch) note = clean(noteMatch[1]);
    var info = "";
    var infoMatch = chunk.match(/module-info-item-content">([^<]{0,60})</);
    if (infoMatch) info = clean(infoMatch[1]).replace(/\s*\/\s*/g, " · ");
    var item = {
      id: host.dramaId(sourceId),
      source: host.source,
      sourceId: sourceId,
      title: clean(title),
      name: clean(title),
      cover: cover,
    };
    if (note) item.badge = note;
    if (info) item.categoryName = info;
    items.push(item);
  }
  return items.slice(0, 60);
}

function maxPage(html, type) {
  var pattern = new RegExp("/vodshow/" + type + "-{2,}(\\d+)-{2,}\\.html", "g");
  var max = 0;
  var match;
  while ((match = pattern.exec(html)) !== null) {
    var n = parseInt(match[1], 10);
    if (n > max) max = n;
  }
  return max;
}

function decodeAddress(raw) {
  var value = String(raw || "");
  if (value === "") return "";
  if (/^https?:\/\//.test(value)) return value;
  var text = "";
  try {
    text = host.utf8Decode(host.base64Decode(value));
  } catch (e) {
    text = "";
  }
  if (text === "" || !/%[0-9A-Fa-f]{2}/.test(text)) return "";
  try {
    return decodeURIComponent(text);
  } catch (e) {
    return "";
  }
}

function playerData(html) {
  var match = html.match(/player_data\s*=\s*(\{[\s\S]*?\})\s*;?\s*</);
  if (!match) return null;
  try {
    return JSON.parse(match[1]);
  } catch (e) {
    return null;
  }
}

module.exports = {
  validCategory: validCategory,

  categories: function () {
    return CATEGORIES;
  },

  catalogPage: function (page, category) {
    if (!validCategory(category)) {
      throw new Error("千千影视 没有分类 " + category);
    }
    var type = category || "1";
    var url = BASE + "/vodshow/" + type + "--------" + page + "---.html";
    var html = get(url);
    var items = cards(html);
    var last = maxPage(html, type);
    return { items: items, hasMore: last === 0 ? false : page < last };
  },

  search: function (page, query) {
    var word = clean(query);
    if (word === "") return { items: [], hasMore: false };
    var html = get(BASE + "/vodsearch.html?wd=" + encodeURIComponent(word));
    var items = cards(html);
    return { items: items, hasMore: false };
  },

  detail: function (sourceId) {
    var html = get(BASE + "/voddetail" + sourceId + ".html");
    var titleMatch = html.match(/<h1[^>]*>([\s\S]{0,80}?)<\/h1>/);
    var title = titleMatch ? clean(titleMatch[1]) : "剧集 " + sourceId;
    var coverMatch = html.match(/data-original="([^"]{3,140})"/);
    var cover = coverMatch ? absolute(coverMatch[1]) : "";
    var introMatch = html.match(/<meta\s+name="description"\s+content="([^"]{0,400})"/i);
    var intro = introMatch ? clean(introMatch[1]) : "";

    var pattern = new RegExp(
      'href="(/vodplay/' + sourceId + '-(\\d+)-(\\d+)\\.html)"[^>]*>\\s*<span>([^<]{0,24})</span>',
      "g"
    );
    var bySid = {};
    var bestSid = 0;
    var bestCount = 0;
    var match;
    while ((match = pattern.exec(html)) !== null) {
      var sid = parseInt(match[2], 10);
      var nid = parseInt(match[3], 10);
      if (!bySid[sid]) bySid[sid] = [];
      bySid[sid].push({ nid: nid, title: clean(match[4]) });
    }
    for (var key in bySid) {
      if (!Object.prototype.hasOwnProperty.call(bySid, key)) continue;
      if (bySid[key].length > bestCount) {
        bestCount = bySid[key].length;
        bestSid = parseInt(key, 10);
      }
    }
    if (bestCount === 0) throw new Error("千千影视 剧集 " + sourceId + " 没有分集");
    var list = bySid[bestSid];
    var chapters = [];
    for (var i = 0; i < list.length; i++) {
      chapters.push({
        id: host.chapterId(sourceId, String(list[i].nid)),
        source: host.source,
        title: list[i].title || "第 " + list[i].nid + " 集",
        currentEpisode: list[i].nid,
        pageUrl: BASE + "/vodplay/" + sourceId + "-" + bestSid + "-" + list[i].nid + ".html",
        referer: BASE + "/",
      });
    }
    chapters.sort(function (a, b) {
      return a.currentEpisode - b.currentEpisode;
    });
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
    var match = pageUrl.match(/\/vodplay\/(\d+)-(\d+)-(\d+)\.html/);
    if (!match) throw new Error("千千影视 分集地址无效");
    var id = match[1];
    var nid = match[3];
    var variants = [];
    var primary = null;
    for (var sid = 1; sid <= MAX_LINE; sid++) {
      var url = BASE + "/vodplay/" + id + "-" + sid + "-" + nid + ".html";
      var html;
      try {
        html = get(url);
      } catch (e) {
        continue;
      }
      var data = playerData(html);
      if (!data) continue;
      var target = decodeAddress(data.url);
      if (!target) continue;
      if (!/\.(m3u8|mp4)(\?|$)/i.test(target)) continue;
      var entry = { url: target, quality: 0, referer: BASE + "/" };
      if (/\.m3u8(\?|$)/i.test(target)) {
        // 校验线路是否仍可用，失效的直接跳过
        try {
          var pl = host.fetchPlaylist({ url: target, referer: BASE + "/" });
          entry.url = pl.url || target;
          entry.playlist = pl.playlist;
        } catch (e) {
          continue;
        }
      }
      variants.push(entry);
      if (!primary) primary = entry;
    }
    if (variants.length === 0) throw new Error("千千影视 这一集没有可用地址");
    var result = {
      url: primary.url,
      referer: BASE + "/",
      quality: 0,
      variants: variants,
    };
    if (primary.playlist) result.playlist = primary.playlist;
    return result;
  },
};
