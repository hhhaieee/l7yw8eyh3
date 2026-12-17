var BASE = "https://vipmov.cc";

var CATEGORIES = [
  { id: "movie", name: "电影" },
  { id: "tv", name: "电视剧" },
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
    .replace(/&amp;/g, "&")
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
  var chunks = html.split('data-vid="');
  var items = [];
  var seen = {};
  for (var i = 1; i < chunks.length; i++) {
    var chunk = chunks[i];
    var idMatch = chunk.match(/^([^"]{4,24})"/);
    if (!idMatch) continue;
    var sourceId = idMatch[1];
    if (seen[sourceId]) continue;
    seen[sourceId] = true;
    var titleMatch = chunk.match(/title="([^"]{1,80})"/);
    var coverMatch = chunk.match(/data-src="([^"]{4,140})"/);
    if (!coverMatch) coverMatch = chunk.match(/src="(\/img\/[^"]{4,140})"/);
    items.push({
      id: host.dramaId(sourceId),
      source: host.source,
      sourceId: sourceId,
      title: clean(titleMatch ? titleMatch[1] : ""),
      name: clean(titleMatch ? titleMatch[1] : ""),
      cover: coverMatch ? absolute(coverMatch[1]) : "",
    });
  }
  return items;
}

function episodes(html, sourceId) {
  var pattern = new RegExp(
    'href="(/' + "[a-z]+/" + sourceId + '/play[^"]*)"[\\s\\S]{0,700}?alt="([^"]{0,40})"',
    "g"
  );
  var chapters = [];
  var seen = {};
  var match;
  var index = 0;
  while ((match = pattern.exec(html)) !== null) {
    var path = match[1];
    if (seen[path]) continue;
    seen[path] = true;
    index += 1;
    var title = clean(match[2]) || "第 " + index + " 集";
    chapters.push({
      id: host.chapterId(sourceId, String(index)),
      source: host.source,
      title: title,
      currentEpisode: index,
      pageUrl: BASE + path,
      referer: BASE + "/",
    });
  }
  return chapters;
}

module.exports = {
  validCategory: validCategory,

  categories: function () {
    return CATEGORIES;
  },

  catalogPage: function (page, category) {
    if (!validCategory(category)) {
      throw new Error("movtor 没有分类 " + category);
    }
    var type = category || "movie";
    var html = get(BASE + "/" + type + "?page=" + (page - 1));
    var items = cards(html);
    var lastPage = 0;
    var pattern = new RegExp("/" + type + "\\?page=(\\d+)", "g");
    var match;
    while ((match = pattern.exec(html)) !== null) {
      var n = parseInt(match[1], 10);
      if (n > lastPage) lastPage = n;
    }
    return { items: items, hasMore: lastPage === 0 ? items.length > 0 : page - 1 < lastPage };
  },

  detail: function (sourceId) {
    var type = "movie";
    var html = "";
    try {
      html = get(BASE + "/movie/" + sourceId + "/");
    } catch (e) {
      type = "tv";
      html = get(BASE + "/tv/" + sourceId + "/");
    }
    var titleMatch = html.match(/<h1[^>]*>([\s\S]{0,80}?)<\/h1>/);
    var title = titleMatch ? clean(titleMatch[1]) : "剧集 " + sourceId;
    var introMatch = html.match(/<meta\s+name="description"\s+content="([^"]{0,400})"/i);
    var intro = introMatch ? clean(introMatch[1]) : "";
    var playHtml = get(BASE + "/" + type + "/" + sourceId + "/play");
    var chapters = episodes(playHtml, sourceId);
    if (chapters.length === 0) {
      chapters.push({
        id: host.chapterId(sourceId, "1"),
        source: host.source,
        title: "正片",
        currentEpisode: 1,
        pageUrl: BASE + "/" + type + "/" + sourceId + "/play",
        referer: BASE + "/",
      });
    }
    var item = {
      id: host.dramaId(sourceId),
      source: host.source,
      sourceId: sourceId,
      title: title,
      name: title,
      cover: BASE + "/img/id/" + sourceId + ".jpg",
      intro: intro,
      totalEpisode: chapters.length,
    };
    return { drama: item, chapters: chapters };
  },

  resolveMedia: function (task) {
    var chapter = task.chapter || {};
    var pageUrl = chapter.pageUrl || "";
    if (pageUrl === "") throw new Error("movtor 分集缺少播放页地址");
    var html = get(pageUrl);
    var match = html.match(/playUrl\s*=\s*"([^"]+)"/);
    if (!match) throw new Error("movtor 播放页没有地址配置");
    var path = match[1].replace(/\\u0026/g, "&").replace(/\\\//g, "/");
    var apiUrl = absolute(path);
    // 该接口返回 master m3u8，但 URL 不以 .m3u8 结尾，会误判成 mp4；
    // 拉取后以 playlist 字段返回，交给本机流代理按 HLS 播放。
    var pl = host.fetchPlaylist({ url: apiUrl, referer: BASE + "/" });
    return {
      url: pl.url || apiUrl,
      playlist: pl.playlist,
      referer: BASE + "/",
      quality: 0,
    };
  },
};
