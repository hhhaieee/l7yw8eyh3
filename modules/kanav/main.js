// KanAV (kanav.ad) 站源模块（成人内容）
// 苹果 CMS 结构：
//   分类 /index.php/vod/type/id/<id>.html，分页 /page/<n>.html
//   搜索 /index.php/vod/search/wd/<词>.html，分页 /search/page/<n>/wd/<词>.html
//   详情页为空，列表直达播放页 /index.php/vod/play/id/<id>/sid/1/nid/1.html
//   播放页 player_aaaa JSON：encrypt=2 时 url 为 base64(urlencode(m3u8直链))
// 注意：播放 CDN (*.11yun.space) 对机房 IP 返回 403，用户设备直连效果待反馈；
//       被拦时请换节点重试。
const siteBaseUrl = "https://kanav.ad";
const userAgent =
  "Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36";
const sourceName = "KanAV";

const categories = [
  { id: "1", name: "中文字幕" },
  { id: "2", name: "日韩有码" },
  { id: "3", name: "日韩无码" },
  { id: "4", name: "国产AV" },
  { id: "22", name: "流出自拍" },
  { id: "30", name: "自拍泄密" },
  { id: "31", name: "探花约炮" },
  { id: "32", name: "主播录制" },
  { id: "20", name: "动漫番剧" },
  { id: "25", name: "里番" },
  { id: "26", name: "泡面番" },
  { id: "27", name: "Motion Anime" },
  { id: "28", name: "3D动画" },
  { id: "29", name: "同人作品" },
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
};

function truncate(text, limit) {
  const trimmed = String(text || "").trim();
  const characters = Array.from(trimmed);
  return characters.length <= limit ? trimmed : characters.slice(0, limit).join("") + "...";
}

function unescapeHtml(text) {
  for (let round = 0; round < 3; round++) {
    const next = text
      .replace(/&(?:amp|lt|gt|quot|apos|#39|nbsp);/g, (entity) => namedEntities[entity])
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
  return unescapeHtml(String(text).replace(tagPattern, ""))
    .split(/\s+/)
    .filter(Boolean)
    .join(" ");
}

function validCategory(category) {
  if (category === "") {
    return true;
  }
  return categories.some((entry) => entry.id === category);
}

function categoryName(category) {
  const entry = categories.find((item) => item.id === category);
  return entry ? entry.name : "成人";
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
      categoryName: "成人",
    },
    extra
  );
}

// 列表/搜索条目：<a href="/index.php/vod/play/id/<id>/sid/1/nid/1.html">
//   <img data-original="<封面>" alt="<标题>">...</a>
//   <span class="model-view-left">583 Views</span><span class="model-view">1小时 55分钟</span>
function parseListItems(body, category) {
  const items = [];
  const seen = new Set();
  const itemPattern =
    /<a href="\/index\.php\/vod\/play\/id\/(\d+)\/sid\/\d+\/nid\/\d+\.html"[^>]*>\s*<img[^>]*?(?:data-original|src)="([^"]+)"[^>]*?alt="([^"]*)"[^>]*>[\s\S]*?<\/a>([\s\S]*?)(?=<a href="\/index\.php\/vod\/play\/id\/|$)/g;
  for (const match of body.matchAll(itemPattern)) {
    const id = match[1];
    const title = clean(match[3]);
    if (!numericId(id) || seen.has(id) || title === "") {
      continue;
    }
    seen.add(id);
    const cover = fixUrl(clean(match[2]));
    const segment = match[4].slice(0, 600);
    const durationMatch = segment.match(/<span class="model-view">([^<]+)<\/span>/);
    const viewsMatch = segment.match(/<span class="model-view-left">([^<]+)<\/span>/);
    const remarkParts = [];
    if (durationMatch) {
      // 站点时长把秒截成一位数字（如「1小时 55分钟 4」），去掉尾巴
      remarkParts.push(clean(durationMatch[1]).replace(/(分钟)\s*\d$/, "$1"));
    }
    if (viewsMatch && /Views/i.test(viewsMatch[1])) {
      remarkParts.push(clean(viewsMatch[1]));
    }
    items.push(
      listedDrama(id, title, {
        categoryName: category ? categoryName(category) : "成人",
        cover,
        coverUrl: cover,
        remark: truncate(remarkParts.join(" · "), 64),
      })
    );
    if (items.length > 500) {
      break;
    }
  }
  return items;
}

function playPageUrl(sourceId) {
  return siteBaseUrl + "/index.php/vod/play/id/" + sourceId + "/sid/1/nid/1.html";
}

function fetchPlayer(sourceId) {
  const body = get(playPageUrl(sourceId));
  const match = body.match(/player_aaaa=(\{[\s\S]*?\})<\/script>/);
  if (!match) {
    throw new Error("KanAV 播放页缺少播放信息，可能已下架或被拦截");
  }
  let data;
  try {
    data = JSON.parse(match[1]);
  } catch (failure) {
    throw new Error("KanAV 播放信息解析失败");
  }
  return { body, data };
}

// 纯 JS base64 解码（宿主不保证提供 atob），结果为 ASCII 字符串
function base64Decode(text) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  const lookup = {};
  for (let i = 0; i < alphabet.length; i++) {
    lookup[alphabet[i]] = i;
  }
  let output = "";
  let buffer = 0;
  let bits = 0;
  for (const character of String(text).replace(/=+$/, "")) {
    if (!(character in lookup)) {
      continue;
    }
    buffer = (buffer << 6) | lookup[character];
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      output += String.fromCharCode((buffer >> bits) & 0xff);
    }
  }
  return output;
}

function decodePlayUrl(data) {
  let url = String((data && data.url) || "").trim();
  if (url === "") {
    return "";
  }
  const encrypt = parseInt(data.encrypt, 10);
  try {
    if (encrypt === 2) {
      url = decodeURIComponent(base64Decode(url));
    } else if (encrypt === 1) {
      url = decodeURIComponent(url);
    }
  } catch (failure) {
    return "";
  }
  if (url.startsWith("//")) {
    url = "https:" + url;
  }
  return parseHttpUrl(url) ? url : "";
}

module.exports = {
  validCategory,

  categories() {
    return categories;
  },

  catalogPage(page, category) {
    if (page < 1 || page > 100000) {
      throw new Error("KanAV 目录页码无效");
    }
    if (!validCategory(category)) {
      throw new Error("KanAV 内容分类无效");
    }
    category = category || categories[0].id;
    const path =
      page > 1
        ? "/index.php/vod/type/id/" + category + "/page/" + page + ".html"
        : "/index.php/vod/type/id/" + category + ".html";
    const body = get(path);
    const items = parseListItems(body, category);
    if (items.length === 0) {
      return { items: [], hasMore: false };
    }
    const hasMore = body.includes(
      "/index.php/vod/type/id/" + category + "/page/" + (page + 1) + ".html"
    );
    return { items, hasMore };
  },

  search(page, query) {
    query = String(query || "").trim();
    if (query === "" || query.length > 256) {
      throw new Error("KanAV 搜索关键词无效");
    }
    if (page < 1 || page > 100000) {
      throw new Error("KanAV 目录页码无效");
    }
    const encoded = encodeURIComponent(query);
    const path =
      page > 1
        ? "/index.php/vod/search/page/" + page + "/wd/" + encoded + ".html"
        : "/index.php/vod/search/wd/" + encoded + ".html";
    const body = get(path);
    const items = parseListItems(body, "");
    if (items.length === 0) {
      return { items: [], hasMore: false };
    }
    const hasMore = body.includes("/index.php/vod/search/page/" + (page + 1) + "/wd/");
    return { items, hasMore };
  },

  detail(sourceId) {
    sourceId = String(sourceId || "").trim();
    if (!numericId(sourceId)) {
      throw new Error("KanAV 视频 ID 无效");
    }
    const { body, data } = fetchPlayer(sourceId);
    const vodData = data.vod_data || {};
    let name = clean(vodData.vod_name);
    if (name === "") {
      const titleMatch = body.match(/<title>\s*在线播放\s*-\s*([\s\S]*?)\s*-\s*KanAV/);
      name = titleMatch ? clean(titleMatch[1]) : "";
    }
    if (name === "") {
      throw new Error("KanAV 详情缺少视频名称，可能已下架");
    }
    if (decodePlayUrl(data) === "") {
      throw new Error("KanAV 该视频暂无可用播放地址");
    }
    const tags = [];
    const addTag = (value) => {
      value = clean(value);
      if (value !== "" && !tags.includes(value) && Array.from(value).length <= 48 && tags.length < 16) {
        tags.push(value);
      }
    };
    String(vodData.vod_class || "")
      .split(/[,，、\s]+/)
      .forEach(addTag);
    addTag(vodData.vod_actor);
    const description = truncate(name, 12000);
    const drama = listedDrama(sourceId, name, {
      desc: description,
      intro: description,
      cover: "",
      coverUrl: "",
      remark: "",
      tags,
      totalEpisode: 1,
      episodeCount: 1,
    });
    const chapters = [
      {
        id: host.chapterId(sourceId, "play"),
        source: host.source,
        title: "播放",
        currentEpisode: 1,
        videoUrl: "kanav-play://" + sourceId,
        pageUrl: playPageUrl(sourceId),
        referer: siteBaseUrl + "/",
      },
    ];
    return { drama, chapters };
  },

  resolveMedia(task) {
    const dramaPrefix = host.source + ":";
    const sourceId = task.dramaId.startsWith(dramaPrefix)
      ? task.dramaId.slice(dramaPrefix.length).trim()
      : "";
    if (!numericId(sourceId)) {
      throw new Error("KanAV 播放信息无效，请刷新详情");
    }
    const { data } = fetchPlayer(sourceId);
    const url = decodePlayUrl(data);
    if (url === "") {
      throw new Error("KanAV 该视频暂无可用播放地址");
    }
    const media = { url, referer: playPageUrl(sourceId) };
    const parsed = parseHttpUrl(url);
    return parsed && parsed.path.toLowerCase().endsWith(".m3u8")
      ? host.prepareWebMedia(media, sourceName)
      : media;
  },
};
