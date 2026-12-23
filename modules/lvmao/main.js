// 站源模块：小果影视（guoapp）· Lvmao影院（原生手写，由阅读 RSS 订阅源转换）
// 入口 https://www.z5jxmb.vip 会 301 到当前线路域名，host.fetch 跟随重定向即可。
// 列表卡片 a.card（/vd/{id}/ + img data-src + .card-title），分类/标签翻页 /page/{n}/，
// 搜索走站点 API /api/search/video，播放取详情页 #player-wrap 的 data-m3u8 / data-mp4。
'use strict';

var BASE_URL = 'https://www.scojtb.vip';
var FALLBACK_BASE = 'https://www.z5jxmb.vip';
var UA = 'Mozilla/5.0 (Linux; Android 13; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36';
var CATEGORIES = [{"id": "list:latest", "name": "最新", "path": "/"}, {"id": "cat:1", "name": "大陆", "path": "/category/1/"}, {"id": "cat:2", "name": "日韩", "path": "/category/2/"}, {"id": "cat:3", "name": "欧美", "path": "/category/3/"}, {"id": "cat:4", "name": "动画", "path": "/category/4/"}, {"id": "cat:5", "name": "三级", "path": "/category/5/"}, {"id": "tag:绿帽怪癖", "name": "绿帽怪癖", "path": "/tags/%e7%bb%bf%e5%b8%bd%e6%80%aa%e7%99%96/"}, {"id": "tag:高清无码", "name": "高清无码", "path": "/tags/%e9%ab%98%e6%b8%85%e6%97%a0%e7%a0%81/"}, {"id": "tag:校园吃瓜", "name": "校园吃瓜", "path": "/tags/%e6%a0%a1%e5%9b%ad%e5%90%83%e7%93%9c/"}, {"id": "tag:偷窥偷拍", "name": "偷窥偷拍", "path": "/tags/%e5%81%b7%e7%aa%a5%e5%81%b7%e6%8b%8d/"}, {"id": "tag:国产AV", "name": "国产AV", "path": "/tags/%e5%9b%bd%e4%ba%a7AV/"}, {"id": "tag:男同女同", "name": "男同女同", "path": "/tags/%e7%94%b7%e5%90%8c%e5%a5%b3%e5%90%8c/"}, {"id": "tag:猎奇重口", "name": "猎奇重口", "path": "/tags/%e7%8c%8e%e5%a5%87%e9%87%8d%e5%8f%a3/"}, {"id": "tag:人妻偷情", "name": "人妻偷情", "path": "/tags/%e4%ba%ba%e5%a6%bb%e5%81%b7%e6%83%85/"}, {"id": "tag:老头老妇", "name": "老头老妇", "path": "/tags/%e8%80%81%e5%a4%b4%e8%80%81%e5%a6%87/"}, {"id": "tag:御姐萝莉", "name": "御姐萝莉", "path": "/tags/%e5%be%a1%e5%a7%90%e8%90%9d%e8%8e%89/"}, {"id": "tag:处男处女", "name": "处男处女", "path": "/tags/%e5%a4%84%e7%94%b7%e5%a4%84%e5%a5%b3/"}, {"id": "tag:热门黑料", "name": "热门黑料", "path": "/tags/%e7%83%ad%e9%97%a8%e9%bb%91%e6%96%99/"}, {"id": "tag:黑人巨鸟", "name": "黑人巨鸟", "path": "/tags/%e9%bb%91%e4%ba%ba%e5%b7%a8%e9%b8%9f/"}, {"id": "tag:户外车震", "name": "户外车震", "path": "/tags/%e6%88%b7%e5%a4%96%e8%bd%a6%e9%9c%87/"}, {"id": "tag:中文字幕", "name": "中文字幕", "path": "/tags/%e4%b8%ad%e6%96%87%e5%ad%97%e5%b9%95/"}, {"id": "tag:网红主播", "name": "网红主播", "path": "/tags/%e7%bd%91%e7%ba%a2%e4%b8%bb%e6%92%ad/"}, {"id": "tag:AI换脸", "name": "AI换脸", "path": "/tags/AI%e6%8d%a2%e8%84%b8/"}, {"id": "tag:性爱课堂", "name": "性爱课堂", "path": "/tags/%e6%80%a7%e7%88%b1%e8%af%be%e5%a0%82/"}, {"id": "tag:医生护士", "name": "医生护士", "path": "/tags/%e5%8c%bb%e7%94%9f%e6%8a%a4%e5%a3%ab/"}, {"id": "tag:教师学生", "name": "教师学生", "path": "/tags/%e6%95%99%e5%b8%88%e5%ad%a6%e7%94%9f/"}, {"id": "tag:家庭乱伦", "name": "家庭乱伦", "path": "/tags/%e5%ae%b6%e5%ba%ad%e4%b9%b1%e4%bc%a6/"}, {"id": "tag:名模空姐", "name": "名模空姐", "path": "/tags/%e5%90%8d%e6%a8%a1%e7%a9%ba%e5%a7%90/"}, {"id": "tag:自慰喷水", "name": "自慰喷水", "path": "/tags/%e8%87%aa%e6%85%b0%e5%96%b7%e6%b0%b4/"}, {"id": "tag:多人群P", "name": "多人群P", "path": "/tags/%e5%a4%9a%e4%ba%ba%e7%be%a4P/"}, {"id": "tag:催情调情", "name": "催情调情", "path": "/tags/%e5%82%ac%e6%83%85%e8%b0%83%e6%83%85/"}, {"id": "tag:情趣内衣", "name": "情趣内衣", "path": "/tags/%e6%83%85%e8%b6%a3%e5%86%85%e8%a1%a3/"}, {"id": "tag:肛交足交", "name": "肛交足交", "path": "/tags/%e8%82%9b%e4%ba%a4%e8%b6%b3%e4%ba%a4/"}, {"id": "tag:二次元", "name": "二次元", "path": "/tags/%e4%ba%8c%e6%ac%a1%e5%85%83/"}, {"id": "tag:母狗公狗", "name": "母狗公狗", "path": "/tags/%e6%af%8d%e7%8b%97%e5%85%ac%e7%8b%97/"}, {"id": "tag:强奸迷奸", "name": "强奸迷奸", "path": "/tags/%e5%bc%ba%e5%a5%b8%e8%bf%b7%e5%a5%b8/"}, {"id": "tag:领导下属", "name": "领导下属", "path": "/tags/%e9%a2%86%e5%af%bc%e4%b8%8b%e5%b1%9e/"}, {"id": "tag:口爆舔逼", "name": "口爆舔逼", "path": "/tags/%e5%8f%a3%e7%88%86%e8%88%94%e9%80%bc/"}, {"id": "tag:巨乳肥臀", "name": "巨乳肥臀", "path": "/tags/%e5%b7%a8%e4%b9%b3%e8%82%a5%e8%87%80/"}, {"id": "tag:嫖娼约炮", "name": "嫖娼约炮", "path": "/tags/%e5%ab%96%e5%a8%bc%e7%ba%a6%e7%82%ae/"}, {"id": "tag:素人下海", "name": "素人下海", "path": "/tags/%e7%b4%a0%e4%ba%ba%e4%b8%8b%e6%b5%b7/"}, {"id": "tag:白浆爆射", "name": "白浆爆射", "path": "/tags/%e7%99%bd%e6%b5%86%e7%88%86%e5%b0%84/"}, {"id": "tag:按摩技师", "name": "按摩技师", "path": "/tags/%e6%8c%89%e6%91%a9%e6%8a%80%e5%b8%88/"}, {"id": "tag:丝袜美腿", "name": "丝袜美腿", "path": "/tags/%e4%b8%9d%e8%a2%9c%e7%be%8e%e8%85%bf/"}, {"id": "tag:知名女优", "name": "知名女优", "path": "/tags/%e7%9f%a5%e5%90%8d%e5%a5%b3%e4%bc%98/"}, {"id": "tag:白领制服", "name": "白领制服", "path": "/tags/%e7%99%bd%e9%a2%86%e5%88%b6%e6%9c%8d/"}, {"id": "tag:电话做爱", "name": "电话做爱", "path": "/tags/%e7%94%b5%e8%af%9d%e5%81%9a%e7%88%b1/"}, {"id": "tag:电动玩具", "name": "电动玩具", "path": "/tags/%e7%94%b5%e5%8a%a8%e7%8e%a9%e5%85%b7/"}, {"id": "tag:勾引诱惑", "name": "勾引诱惑", "path": "/tags/%e5%8b%be%e5%bc%95%e8%af%b1%e6%83%91/"}];

function fetchOnce(url, referer) {
  var resp = host.fetch({
    method: 'GET',
    url: url,
    headers: { 'User-Agent': UA, Referer: referer || BASE_URL + '/' },
    timeoutMs: 15000,
    limit: 2 * 1024 * 1024,
    followRedirects: true,
  });
  var body = resp && (resp.body != null ? resp.body : resp.text);
  if (!body) throw new Error('站点没有返回内容: ' + url);
  return String(body);
}

function fetchText(url, referer) {
  try {
    return fetchOnce(url, referer);
  } catch (e) {
    // 当前线路失效时退回入口域名，跟随它重定向到新线路
    if (url.indexOf(BASE_URL) === 0) {
      return fetchOnce(FALLBACK_BASE + url.slice(BASE_URL.length), referer);
    }
    throw e;
  }
}

function decodeEntities(s) {
  return String(s || '')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&nbsp;/g, ' ')
    .trim();
}

function toDrama(item) {
  return {
    id: host.dramaId(item.sourceId),
    source: host.source,
    sourceId: item.sourceId,
    title: item.title,
    name: item.title,
    desc: item.desc || '',
    intro: item.desc || '',
    cover: item.cover || '',
    coverUrl: item.cover || '',
    badge: item.badge || '',
    remark: item.badge || '',
    episodeCount: 1,
    totalEpisode: 1,
    categoryName: item.categoryName || '',
    channelName: 'Lvmao影院',
    tags: item.tags || [],
    actors: [],
  };
}

function parseCards(html, categoryName) {
  var items = [];
  var seen = {};
  var re = /<a[^>]+href="?\/vd\/(\d+)\/"?[^>]*>([\s\S]*?)<\/a>/g;
  var m;
  while ((m = re.exec(html)) !== null && items.length < 60) {
    var sid = m[1];
    if (seen[sid]) continue;
    var inner = m[2];
    var coverM = inner.match(/data-src="?([^"\s>]+)/) || inner.match(/<img[^>]+src="?([^"\s>]+)/);
    var titleM = inner.match(/card-title[^>]*>([^<]+)</) || inner.match(/alt="?([^">]+)/);
    var title = decodeEntities(titleM ? titleM[1] : '');
    if (!title) continue;
    seen[sid] = true;
    items.push(toDrama({ sourceId: sid, title: title, cover: coverM ? coverM[1] : '', categoryName: categoryName || '', badge: categoryName || '' }));
  }
  return items;
}

function findCategory(category) {
  for (var i = 0; i < CATEGORIES.length; i++) {
    if (CATEGORIES[i].id === category) return CATEGORIES[i];
  }
  return null;
}

function assertSourceId(sourceId) {
  if (!/^\d+$/.test(String(sourceId || ''))) {
    throw new Error('无效的 sourceId: ' + sourceId);
  }
  return String(sourceId);
}

function attr(html, name) {
  var m = html.match(new RegExp(name + '="?([^"\\s>]+)'));
  return m ? decodeEntities(m[1]) : '';
}

function parseDetail(html, sid) {
  var titleM = html.match(/text-lg font-bold[^>]*>([^<]+)</) || html.match(/<title>([^<]+)</);
  var title = decodeEntities(titleM ? titleM[1] : '');
  title = title.replace(/\s*-\s*Lvmao影院.*$/, '');
  var badges = [];
  var re = /class=tag-badge>([^<]+)</g;
  var m;
  while ((m = re.exec(html)) !== null) badges.push(decodeEntities(m[1]));
  var drama = toDrama({
    sourceId: sid,
    title: title,
    cover: attr(html, 'data-poster'),
    categoryName: badges.length ? badges[0] : '',
    tags: badges.slice(1),
    badge: badges.length ? badges[0] : '',
  });
  var pageUrl = BASE_URL + '/vd/' + sid + '/';
  var mp4File = attr(html, 'data-mp4');
  var dlBase = attr(html, 'data-dl-base');
  var mediaInfo = {
    m3u8: attr(html, 'data-m3u8'),
    mp4: (mp4File && dlBase) ? dlBase + mp4File : '',
  };
  var chapters = [{
    id: host.chapterId(sid, '1'),
    source: host.source,
    title: '正片',
    currentEpisode: 1,
    videoUrl: JSON.stringify(mediaInfo),
    pageUrl: pageUrl,
    referer: BASE_URL + '/',
  }];
  return { drama: drama, chapters: chapters };
}

module.exports = {
  validCategory: function (category) {
    if (!category) return true;
    return !!findCategory(category);
  },

  categories: function (force) {
    return CATEGORIES.map(function (c) { return { id: c.id, name: c.name }; });
  },

  catalogPage: function (page, category) {
    var p = Math.max(1, parseInt(page, 10) || 1);
    var cat = findCategory(category) || CATEGORIES[0];
    if (cat.id === 'list:latest' && p > 1) return { items: [], hasMore: false };
    var url = BASE_URL + cat.path + (p > 1 ? 'page/' + p + '/' : '');
    var html = fetchText(url);
    return { items: parseCards(html, cat.name), hasMore: html.indexOf('下一页') >= 0 };
  },

  search: function (page, query) {
    var q = String(query || '').trim();
    if (!q) return { items: [], hasMore: false };
    var p = Math.max(1, parseInt(page, 10) || 1);
    var url = BASE_URL + '/api/search/video?keyword=' + encodeURIComponent(q) + '&page=' + p;
    var data = JSON.parse(fetchText(url, BASE_URL + '/search/'));
    var d = (data && data.data) || {};
    var list = d.list || [];
    var items = list.filter(function (it) { return it && /^\d+$/.test(String(it.id)); })
      .map(function (it) {
        return toDrama({
          sourceId: String(it.id),
          title: decodeEntities(it.title || ''),
          cover: it.litpic || '',
          categoryName: it.typename || '',
          badge: it.typename || '',
          tags: it.tags || [],
        });
      });
    return { items: items, hasMore: p < (parseInt(d.total_pages, 10) || 1) };
  },

  detail: function (sourceId) {
    var sid = assertSourceId(sourceId);
    var html = fetchText(BASE_URL + '/vd/' + sid + '/');
    return parseDetail(html, sid);
  },

  resolveMedia: function (task) {
    var chapter = (task && task.chapter) || {};
    var pageUrl = String(chapter.pageUrl || chapter.videoUrl || '');
    var sidM = pageUrl.match(/\/vd\/(\d+)\//);
    if (!sidM) throw new Error('无法识别播放页: ' + pageUrl);
    var sid = sidM[1];
    var cacheKey = 'lvmao:media:' + sid;
    try {
      var cached = host.cacheGet && host.cacheGet(cacheKey);
      if (cached && cached.url) return host.prepareWebMedia(cached, 'Lvmao影院');
    } catch (e) {}
    var m3u8 = '';
    var mp4 = '';
    try {
      var info = JSON.parse(String(chapter.videoUrl || ''));
      m3u8 = info.m3u8 || '';
      mp4 = info.mp4 || '';
    } catch (e) {}
    if (!m3u8 && !mp4) {
      var html = fetchText(BASE_URL + '/vd/' + sid + '/');
      m3u8 = attr(html, 'data-m3u8');
      var mp4File = attr(html, 'data-mp4');
      var dlBase = attr(html, 'data-dl-base');
      mp4 = (mp4File && dlBase) ? dlBase + mp4File : '';
    }
    if (!m3u8 && !mp4) throw new Error('详情页没有播放地址');
    var referer = BASE_URL + '/vd/' + sid + '/';
    var variants = [];
    if (m3u8) variants.push({ url: m3u8, referer: referer, quality: 720, headers: { Referer: referer, 'User-Agent': UA } });
    if (mp4) variants.push({ url: mp4, referer: referer, quality: 480, headers: { Referer: referer, 'User-Agent': UA } });
    var media = {
      url: variants[0].url,
      referer: referer,
      quality: variants[0].quality,
      headers: { Referer: referer, 'User-Agent': UA },
      variants: variants,
    };
    try { if (host.cacheSet) host.cacheSet(cacheKey, media); } catch (e) {}
    return host.prepareWebMedia(media, 'Lvmao影院');
  },
};
