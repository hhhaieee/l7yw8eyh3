
const BASES = ['https://nuviaqelromtazik.cc', 'https://xmbqjtwfze.cc'];
const UA = 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36';
const CATS = [["最新", "/new/"], ["今日热门", "/popular/today/"], ["周热门", "/popular/week/"], ["月热门", "/popular/month/"], ["全部热门", "/popular/all/"], ["网黄收藏", "/theme/64/favorite/"], ["网黄近佳", "/theme/64"], ["网黄最新", "/theme/64/update/"], ["女性向", "/theme/68/update/"], ["女性向网黄", "/tags/5645"], ["黄果短剧", "/theme/80"], ["自拍投稿", "/theme/70"], ["国产探花", "/theme/65"], ["国产乱伦", "/theme/66"], ["91原创", "/theme/73"], ["国产原创", "/theme/58"], ["角色剧情", "/theme/2"], ["中文字幕", "/theme/3"], ["高清无码", "/theme/11"], ["动漫里番", "/theme/63"], ["人妻诱惑", "/theme/61"], ["女同性爱", "/theme/13"], ["乱伦伦理", "/theme/57"], ["萝莉少女", "/theme/59"], ["制服诱惑", "/theme/4"], ["SM调教", "/theme/7"], ["FC2", "/theme/76"], ["盗摄偷拍", "/theme/12"], ["强暴强奸", "/theme/10"], ["男友视角", "/theme/9"], ["多P群交", "/theme/8"], ["丝袜美腿", "/theme/6"], ["直接开啪", "/theme/5"], ["欧美激情", "/theme/60"], ["AV解说", "/theme/56"], ["猎奇重口", "/theme/74"], ["性爱课堂", "/theme/77"], ["短剧", "/theme/71"], ["电影", "/theme/72"]];

function clean(s) {
  return String(s || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ').trim();
}
// 番号校验：严格匹配才认，避免把中文标题里的零碎字母数字当番号。
// 与换源页 _isCodeTitle 的判定对齐（不含中文、字母+数字、只含字母数字点横杠）。
function validNumber(s) {
  if (!s) return '';
  var v = String(s).trim().toUpperCase();
  if (/[\u4E00-\u9FFF]/.test(v)) return '';
  if (!/[A-Z]/.test(v)) return '';
  if (/^[A-Z]{1,12}-\d{2,6}[A-Z]{0,3}$/.test(v)) return v;      // ABP-123 / MDSR-892A
  if (/^\d{2,6}[A-Z]{1,4}-?\d{2,6}$/.test(v)) return v;          // 259LUXU-123
  if (/^[A-Z]{2,8}\d{2,6}$/.test(v)) return v;                    // ABC123
  return '';
}
// 从标题里拆出番号：优先取开头独立的番号 token，其次取任意位置的番号。
function extractNumber(title) {
  var t = String(title || '').trim();
  var head = /^([A-Za-z0-9][\w.\-]{1,40})\s+/.exec(t);
  if (head) {
    var n = validNumber(head[1]);
    if (n) return n;
  }
  var any = /(?:^|[\s>\-])([A-Z]{1,12}-\d{2,6}[A-Z]{0,3}|[A-Z]{2,8}\d{2,6})(?=$|[\s<\-])/i.exec(t);
  return any ? validNumber(any[1]) : '';
}
function abs(base, u) {
  u = String(u || '').trim();
  if (!u) return '';
  if (u.startsWith('//')) return 'https:' + u;
  if (u.startsWith('/')) return base + u;
  return u;
}
function pagePath(path, page) {
  if (page <= 1) return path;
  if (path === '/new/') return '/new/' + page;
  return path.replace(/\/?$/, '/') + page + '/';
}
function parseCards(html, base) {
  const items = [], seen = {};
  const chunks = String(html).split(/video-img-box/);
  for (let i = 1; i < chunks.length; i++) {
    const c = chunks[i].slice(0, 3000);
    const m = c.match(/href="\/videos\/([A-Za-z0-9_-]+)\/"/);
    if (!m || seen[m[1]]) continue;
    const img = c.match(/<img[^>]+(?:src|z-image-loader-url|data-src)="([^"]+)"/);
    const alt = c.match(/<img[^>]+alt="([^"]*)"/);
    const titleM = c.match(/<span class="title">\s*<a[^>]*>([\s\S]*?)<\/a>/);
    const label = c.match(/absolute-bottom-right">\s*<span class="label">([^<]*)<\/span>/);
    const rawTitle = clean((titleM && titleM[1]) || (alt && alt[1]) || '');
    if (!rawTitle) continue;
    const num = extractNumber(rawTitle);
    // 番号主题：title 用纯番号，供换源页与其它番号站精确匹配；
    // name 保留原始中文片名供展示；number 单独存番号。
    const title = num || rawTitle;
    seen[m[1]] = 1;
    items.push({
      id: m[1],
      title: title,
      name: rawTitle,
      number: num,
      cover: img ? abs(base, img[1]) : '',
      remarks: label ? clean(label[1]) : '',
    });
  }
  return items;
}
function hasNext(html) {
  return /rel="next"/.test(html);
}
function detailInfo(html, base, slug) {
  const tm = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  let title = tm ? clean(tm[1]) : '';
  if (!title) {
    const t = html.match(/<title>([^<]*)<\/title>/i);
    title = t ? clean(t[1]).replace(/\s*-\s*XP天堂\s*$/, '') : slug;
  }
  const og = html.match(/<meta\s+property=["']og:image["']\s+content=["']([^"']+)["']/i);
  const dm = html.match(/<meta\s+name=["']description["']\s+content=["']([^"']*)["']/i);
  const tags = [];
  const tagRe = /href="\/tags\/\d+\/?"[^>]*>([\s\S]*?)<\/a>/gi;
  let g;
  while ((g = tagRe.exec(html)) && tags.length < 12) {
    const tn = clean(g[1]);
    if (tn && tags.indexOf(tn) < 0) tags.push(tn);
  }
  return {
    title: title,
    cover: og ? abs(base, og[1]) : '',
    desc: dm ? clean(dm[1]) : '',
    tags: tags,
  };
}
function hlsFrom(html, base) {
  const m = String(html).match(/var\s+hlsUrl\s*=\s*["']([^"']+)["']/);
  if (!m || !m[1]) return '';
  const u = m[1].replace(/\\u0026/g, '&').replace(/\\\//g, '/');
  return abs(base, u);
}

function fetchPage(path) {
  let lastErr = null;
  for (let i = 0; i < BASES.length; i++) {
    const base = BASES[i];
    try {
      const r = host.fetchText({ url: base + path, referer: base + '/', userAgent: UA });
      const body = typeof r === 'string' ? r : (r && r.body) || '';
      if (body && String(body).length > 1000) return { html: String(body), base: base };
      lastErr = new Error('站点返回异常');
    } catch (e) { lastErr = e; }
  }
  throw lastErr || new Error('站点无响应');
}
function dramaOf(item) {
  return {
    id: host.dramaId(item.id),
    source: host.source,
    sourceId: item.id,
    title: item.title,
    name: item.name || item.title,
    number: item.number || '',
    desc: '',
    intro: '',
    cover: item.cover,
    coverUrl: item.cover,
    remark: item.remarks || '',
    totalEpisode: 1,
  };
}
function listAt(path, page) {
  const r = fetchPage(pagePath(path, page));
  const items = parseCards(r.html, r.base).map(dramaOf);
  if (!items.length && page === 1) throw new Error('列表解析失败，站点可能已改版');
  return { items: items, hasMore: hasNext(r.html) };
}
function catId(path) {
  return path.replace(/^\/+|\/+$/g, '').replace(/[^A-Za-z0-9]+/g, '_');
}
function catPath(id) {
  for (let i = 0; i < CATS.length; i++) {
    if (catId(CATS[i][1]) === id) return CATS[i][1];
  }
  return '';
}
function validCategory(category) {
  return category === '' || !!catPath(category);
}

module.exports = {
  validCategory: validCategory,

  categories: function () {
    return CATS.map(function (c) { return { id: catId(c[1]), name: c[0] }; });
  },

  catalogPage: function (page, category) {
    const path = (category && catPath(category)) || CATS[0][1];
    return listAt(path, page || 1);
  },

  search: function (page, query) {
    if (!String(query || '').trim()) return { items: [], hasMore: false };
    return listAt('/search/' + encodeURIComponent(String(query).trim()) + '/', page || 1);
  },

  detail: function (sourceId) {
    const slug = String(sourceId);
    const r = fetchPage('/videos/' + slug + '/');
    const info = detailInfo(r.html, r.base, slug);
    const num = extractNumber(info.title);
    const drama = dramaOf({
      id: slug,
      title: num || info.title,
      name: info.title,
      number: num,
      cover: info.cover,
      remarks: '',
    });
    drama.desc = info.desc;
    drama.intro = info.desc;
    return {
      drama: drama,
      chapters: [{
        id: host.chapterId(slug, '1'),
        source: host.source,
        title: '播放',
        currentEpisode: 1,
        pageUrl: r.base + '/videos/' + slug + '/',
      }],
    };
  },

  resolveMedia: function (task) {
    const pageUrl = task && task.chapter && task.chapter.pageUrl;
    let slug = '';
    if (pageUrl) {
      const m = String(pageUrl).match(/\/videos\/([A-Za-z0-9_-]+)\//);
      if (m) slug = m[1];
    }
    if (!slug && task && task.dramaId) {
      slug = String(task.dramaId).split(':').pop();
    }
    if (!slug) throw new Error('缺少视频标识');
    const r = fetchPage('/videos/' + slug + '/');
    const url = hlsFrom(r.html, r.base);
    if (!url) throw new Error('未找到播放地址');
    return {
      url: url,
      referer: r.base + '/videos/' + slug + '/',
      credentials: { referer: r.base + '/videos/' + slug + '/', userAgent: UA },
    };
  },
};
