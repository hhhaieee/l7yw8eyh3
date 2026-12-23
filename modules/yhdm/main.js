// 樱花动漫 (yhdm.one) 站源模块
// 页面结构参考 Imomoe (github.com/SkyD666/Imomoe) 的数据源思路，
// 原站 yinghuacd.com 已停放，现站为 yhdm.one：
//   分类 /list/?country=jp|cn|us、/list/?genre=<拼音>，分页 &page=N
//   搜索 /search?q=<关键词>（无分页）
//   详情 /vod/<id>.html，选集 /vod-play/<id>/<ep>.html
//   播放 GET /_get_plays/<id>/<ep> 返回 JSON，video_plays[].play_data 为 m3u8 直链
const siteBaseUrl = "https://yhdm.one";
const userAgent =
  "Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36";
const sourceName = "樱花动漫";

const categories = [
  { id: "latest", name: "最近更新" },
  { id: "country-jp", name: "日本动漫" },
  { id: "country-cn", name: "国产动漫" },
  { id: "country-us", name: "欧美动漫" },
  { id: "genre-re-xue", name: "热血" },
  { id: "genre-mao-xian", name: "冒险" },
  { id: "genre-qi-huan", name: "奇幻" },
  { id: "genre-ke-huan", name: "科幻" },
  { id: "genre-dong-zuo", name: "动作" },
  { id: "genre-xi-ju", name: "喜剧" },
  { id: "genre-gao-xiao", name: "搞笑" },
  { id: "genre-ai-qing", name: "爱情" },
  { id: "genre-ju-qing", name: "剧情" },
  { id: "genre-xuan-yi", name: "悬疑" },
  { id: "genre-qing-chun", name: "青春" },
  { id: "genre-jia-ting", name: "家庭" },
  { id: "genre-er-tong", name: "儿童" },
  { id: "genre-wen-qing", name: "温情" },
  { id: "genre-duan-pian", name: "短片" },
];

const tagPattern = /<[^>]+>/g;
const namedEntities = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&apos;": "'",
  "&#39;": "'",
  "&nbsp;": " ",
  "&laquo;": "«",
  "&raquo;": "»",
};

function truncate(text, limit) {
  const trimmed = text.trim();
  const characters = Array.from(trimmed);
  return characters.length <= limit ? trimmed : characters.slice(0, limit).join("") + "...";
}

function unescapeHtml(text) {
  for (let round = 0; round < 3; round++) {
    const next = text
      .replace(/&(?:amp|lt|gt|quot|apos|#39|nbsp|laquo|raquo);/g, (entity) => namedEntities[entity])
      .replace(/&#x([0-9a-fA-F]+);/g, (entity, hex) => String.fromCodePoint(parseInt(hex, 16)))
      .replace(/&#(\d+);/g, (entity, decimal) => String.fromCodePoint(parseInt(decimal, 10)));
    if (next === text) {
      break;
    }
    text = next;
  }
  return text;
}

function clean(text) {
  if (!text) {
    return "";
  }
  return unescapeHtml(text.replace(tagPattern, ""))
    .replace(/　/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .join(" ");
}

function field(body, pattern) {
  const match = body.match(pattern);
  return match ? clean(match[1]) : "";
}

function validCategory(category) {
  if (category === "") {
    return true;
  }
  return categories.some((entry) => entry.id === category);
}

function numericId(value) {
  const trimmed = String(value).trim();
  return /^\d{1,12}$/.test(trimmed) && parseInt(trimmed, 10) > 0;
}

function parseHttpUrl(raw) {
  let parsed;
  try {
    parsed = host.parseUrl(raw);
  } catch (failure) {
    return null;
  }
  const http = parsed.scheme === "https" || parsed.scheme === "http";
  return http && parsed.hostname !== "" && !parsed.userInfo ? parsed : null;
}

function fixUrl(raw) {
  raw = String(raw || "").trim();
  if (raw === "") {
    return "";
  }
  if (raw.startsWith("//")) {
    raw = "https:" + raw;
  } else if (raw.startsWith("/")) {
    raw = siteBaseUrl + raw;
  }
  const parsed = parseHttpUrl(raw);
  return parsed ? parsed.href : "";
}

function get(path, referer) {
  const url = path.startsWith("http") ? path : siteBaseUrl + path;
  return host.fetchText({ url, referer: referer || siteBaseUrl + "/", userAgent }).body;
}

function listedDrama(id, title, extra) {
  return Object.assign(
    {
      id: host.dramaId(id),
      source: host.source,
      sourceId: id,
      title: truncate(title, 512),
      name: truncate(title, 512),
      channelName: sourceName,
      categoryName: "动漫",
    },
    extra
  );
}

// 分类 / 搜索页的条目：<li> 里有 /vod/<id>.html 链接、/cover2/<id>.jpg 封面、
// title 属性标题，后跟类型、简介等 small 块。
function parseListItems(body) {
  const items = [];
  const seen = new Set();
  const itemPattern =
    /<a href="\/vod\/(\d+)\.html"[^>]*title="([^"]*)"[^>]*>[\s\S]*?<\/a>([\s\S]*?)(?=<li[\s>]|<div class="pages"|<\/ul>)/g;
  for (const match of body.matchAll(itemPattern)) {
    const id = match[1];
    const title = clean(match[2]);
    if (!numericId(id) || seen.has(id) || title === "") {
      continue;
    }
    seen.add(id);
    const cover = fixUrl("/cover2/" + id + ".jpg");
    const segment = match[3];
    const desc = truncate(field(segment, /<p class="small[^"]*">([\s\S]*?)<\/p>/), 512);
    const remark = truncate(field(segment, /更新至\s*([^<]+)/), 64);
    items.push(
      listedDrama(id, title, {
        cover,
        coverUrl: cover,
        desc,
        intro: desc,
        remark,
      })
    );
    if (items.length > 500) {
      break;
    }
  }
  return items;
}

// 最近更新页：<a class="names" href="/vod-play/<id>/<ep>.html">
//   <span class="name">标题</span><span class="ep_name">第N集</span></a>
function parseLatestItems(body) {
  const items = [];
  const seen = new Set();
  const itemPattern =
    /<a class="names" href="\/vod-play\/(\d+)\/[^"]+\.html">\s*<span class="name">([^<]*)<\/span>\s*<span class="ep_name">([^<]*)<\/span>/g;
  for (const match of body.matchAll(itemPattern)) {
    const id = match[1];
    const title = clean(match[2]);
    if (!numericId(id) || seen.has(id) || title === "") {
      continue;
    }
    seen.add(id);
    const cover = fixUrl("/cover2/" + id + ".jpg");
    items.push(
      listedDrama(id, title, {
        cover,
        coverUrl: cover,
        remark: truncate(clean(match[3]), 64),
      })
    );
    if (items.length > 500) {
      break;
    }
  }
  return items;
}

function totalPages(body, page) {
  const match = body.match(/页次：\s*\d+\s*\/\s*(\d+)\s*页/);
  if (match) {
    const total = parseInt(match[1], 10);
    if (total > 0 && total < 100000) {
      return total;
    }
  }
  return page;
}

function categoryPath(category, page) {
  if (category === "latest") {
    return "/latest/";
  }
  const dash = category.indexOf("-");
  const key = category.slice(0, dash);
  const value = category.slice(dash + 1);
  let path = "/list/?" + key + "=" + value;
  if (page > 1) {
    path += "&page=" + page;
  }
  return path;
}

function episodeOrder(title, fallback) {
  const match = title.match(/第\s*(\d+)\s*[集话]/) || title.match(/^(\d+)$/);
  if (match) {
    const parsed = parseInt(match[1], 10);
    if (parsed > 0 && parsed <= 100000) {
      return parsed;
    }
  }
  return fallback;
}

module.exports = {
  validCategory,

  categories() {
    return categories;
  },

  catalogPage(page, category) {
    if (page < 1 || page > 100000) {
      throw new Error("樱花动漫目录页码无效");
    }
    if (!validCategory(category)) {
      throw new Error("樱花动漫内容分类无效");
    }
    category = category || categories[0].id;
    if (category === "latest" && page > 1) {
      return { items: [], hasMore: false };
    }
    const body = get(categoryPath(category, page));
    const items = category === "latest" ? parseLatestItems(body) : parseListItems(body);
    if (items.length === 0) {
      return { items: [], hasMore: false };
    }
    return { items, hasMore: category !== "latest" && page < totalPages(body, page) };
  },

  search(page, query) {
    query = query.trim();
    if (query === "" || query.length > 256) {
      throw new Error("樱花动漫搜索关键词无效");
    }
    if (page < 1 || page > 100000) {
      throw new Error("樱花动漫目录页码无效");
    }
    if (page > 1) {
      return { items: [], hasMore: false };
    }
    const body = get("/search?q=" + encodeURIComponent(query));
    return { items: parseListItems(body), hasMore: false };
  },

  detail(sourceId) {
    if (!numericId(sourceId)) {
      throw new Error("樱花动漫视频 ID 无效");
    }
    const detailUrl = siteBaseUrl + "/vod/" + sourceId + ".html";
    const body = get(detailUrl);
    let name = field(body, /<h1 class="names"[^>]*>([^<]*)<\/h1>/);
    if (name === "") {
      name = field(body, /<title>\s*([^<]*?)\s*-\s*樱花动漫\s*<\/title>/);
    }
    if (name === "") {
      throw new Error("樱花动漫详情缺少视频名称，可能已下架");
    }
    let cover = fixUrl(field(body, /<div class="detail-poster[^"]*">\s*<img[^>]+src="([^"]+)"/));
    if (cover === "") {
      cover = fixUrl("/cover/" + sourceId + ".jpg");
    }
    const description = truncate(
      field(body, /动漫介绍<\/li>\s*<\/ul>\s*<\/div>\s*<div class="small"[^>]*>([\s\S]*?)<\/div>/),
      12000
    );
    const remark = truncate(field(body, /更新至\s*([^<]+)/), 64);
    const tags = [];
    const addTag = (value) => {
      value = clean(value);
      if (value !== "" && !tags.includes(value) && Array.from(value).length <= 48 && tags.length < 16) {
        tags.push(value);
      }
    };
    addTag(field(body, /地区：\s*([^<\s]+)/));
    const year = field(body, /年代：\s*(\d{4})/);
    if (year !== "") {
      addTag(year + "年");
    }
    const genreSegment = body.match(/类型：([\s\S]*?)<\/span>/);
    if (genreSegment) {
      for (const anchor of genreSegment[1].matchAll(/<a[^>]*>([^<]+)<\/a>/g)) {
        addTag(anchor[1]);
      }
    }

    const chapters = [];
    const seenEps = new Set();
    const episodePattern =
      /<a[^>]*title='([^']*)' href='\/vod-play\/(\d+)\/([^']+)\.html'/g;
    let index = 0;
    for (const match of body.matchAll(episodePattern)) {
      if (match[2] !== String(sourceId).trim()) {
        continue;
      }
      const ep = match[3];
      if (seenEps.has(ep)) {
        continue;
      }
      seenEps.add(ep);
      index++;
      let title = clean(match[1]);
      const order = episodeOrder(title, index);
      if (title === "") {
        title = "第 " + order + " 集";
      }
      chapters.push({
        id: host.chapterId(sourceId, ep),
        source: host.source,
        title: truncate(title, 128),
        currentEpisode: order,
        videoUrl: "yhdm-play://" + sourceId + "/" + ep,
        pageUrl: siteBaseUrl + "/vod-play/" + sourceId + "/" + ep + ".html",
        referer: detailUrl,
      });
    }
    if (chapters.length === 0) {
      throw new Error("樱花动漫该番剧暂无可播放分集");
    }
    chapters.sort((left, right) => left.currentEpisode - right.currentEpisode);

    const drama = listedDrama(sourceId, name, {
      desc: description,
      intro: description,
      cover,
      coverUrl: cover,
      remark,
      tags,
      totalEpisode: chapters.length,
      episodeCount: chapters.length,
    });
    return { drama, chapters };
  },

  resolveMedia(task) {
    const dramaPrefix = host.source + ":";
    const sourceId = task.dramaId.startsWith(dramaPrefix)
      ? task.dramaId.slice(dramaPrefix.length).trim()
      : "";
    const chapterPrefix = host.chapterId(sourceId, "");
    if (!numericId(sourceId) || !task.chapter.id.startsWith(chapterPrefix)) {
      throw new Error("樱花动漫播放分集信息无效，请刷新详情");
    }
    const ep = task.chapter.id.slice(chapterPrefix.length).trim();
    if (!/^[A-Za-z0-9_-]{1,64}$/.test(ep)) {
      throw new Error("樱花动漫播放分集信息无效，请刷新详情");
    }
    const playPageUrl = siteBaseUrl + "/vod-play/" + sourceId + "/" + ep + ".html";
    const body = get("/_get_plays/" + sourceId + "/" + ep, playPageUrl);
    let data;
    try {
      data = JSON.parse(body);
    } catch (failure) {
      throw new Error("樱花动漫播放接口返回异常");
    }
    const plays = Array.isArray(data.video_plays) ? data.video_plays : [];
    const variants = [];
    const seen = new Set();
    for (const play of plays) {
      let address = String((play && play.play_data) || "").trim();
      if (address.startsWith("//")) {
        address = "https:" + address;
      }
      const parsed = parseHttpUrl(address);
      if (!parsed || seen.has(address)) {
        continue;
      }
      seen.add(address);
      variants.push({ url: address, referer: playPageUrl });
    }
    if (variants.length === 0) {
      throw new Error("樱花动漫该集暂无可用播放地址");
    }
    const media = variants[0];
    if (variants.length > 1) {
      media.variants = variants.slice(1);
    }
    const parsed = parseHttpUrl(media.url);
    return parsed && parsed.path.toLowerCase().endsWith(".m3u8")
      ? host.prepareWebMedia(media, sourceName)
      : media;
  },
};
