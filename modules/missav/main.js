const baseUrl = "https://www.njavtv01.com";

// 同族镜像：12 个域实测同一部片详情页解出的清单 UUID 完全一致（0d4da63f-…），
// 且 /jmpres/ 反代都能返回真清单（#EXTM3U 406 字节），内容库与播放链路同一套。
// 顺序按 /cn/new 实测响应时间排，快的在前。
const originSeeds = [
  "https://www.njavtv01.com",
  "https://missav.art",
  "https://www.missav01.net",
  "https://www.thisav66.com",
  "https://www.thisav33.com",
  "https://thisav66.com",
  "https://thisav33.com",
  "https://www.thisav.pw",
  "https://thisav.pw",
  "https://missav01.net",
  "https://missav.watch",
  "https://njavtv01.com",
];
let originMemo = "";

function currentOrigin() {
  if (originMemo !== "") {
    return originMemo;
  }
  let saved = "";
  try {
    saved = host.cacheGet("origin:v2") || "";
  } catch (error) {
    saved = "";
  }
  originMemo = originSeeds.indexOf(saved) >= 0 ? saved : originSeeds[0];
  return originMemo;
}

function setOrigin(value) {
  originMemo = originSeeds.indexOf(value) >= 0 ? value : originSeeds[0];
  try {
    host.cacheSet("origin:v2", originMemo, 6 * 60 * 60 * 1000);
  } catch (error) {
    /* 缓存写不进去也不影响本次请求 */
  }
}

function nextOrigin(failed) {
  const index = originSeeds.indexOf(failed);
  return originSeeds[(index + 1) % originSeeds.length];
}

// 地址一律先按 baseUrl 拼好，取页时换成当前可用镜像。
function swapOrigin(address, to) {
  if (typeof address !== "string" || address.indexOf(baseUrl) !== 0) {
    return address;
  }
  return to + address.slice(baseUrl.length);
}
const languagePath = "/cn";
const userAgent = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.6 Mobile/15E148 Safari/604.1";
const channel = "MissAV";
const playScheme = "missav-play://";
const maxPage = 1000000;
const maxQueryBytes = 512;
const maxBodyBytes = 8 << 20;
const maxCards = 500;
const playCacheMs = 15 * 60 * 1000;
const peopleCacheKey = "missav-people";
const peopleCacheMs = 12 * 60 * 60 * 1000;
const pageTimeoutMs = 20000;

// 影片详情页的路径只有一段 slug，/cn/<slug> 会 301 到 /dm<编号>/cn/<slug>，取内容靠跟随重定向。
const slugPattern = /^[a-z0-9][a-z0-9_-]{0,79}$/;
const categoryKinds = ["list", "genre", "maker", "actress"];
const reservedSlugs = [
  "new", "release", "uncensored-leak", "chinese-subtitle", "english-subtitle",
  "today-hot", "weekly-hot", "monthly-hot", "vip", "klive", "clive",
  "saved", "playlists", "history", "actresses", "genres", "makers", "search",
  "ranking", "random", "genre", "maker", "actress", "playlist", "login",
  "register", "forget", "password", "api", "en", "ja", "ko", "ms", "th",
  "de", "fr", "vi", "id", "fil", "pt",
];

const listCategories = [
  { id: "list:release", name: "有码", path: "/release" },
  { id: "list:uncensored-leak", name: "无码", path: "/uncensored-leak" },
  { id: "list:chinese-subtitle", name: "中文字幕", path: "/chinese-subtitle" },
  // 排序榜：和站点「排序」下拉完全同一套参数，走 /new 全站列表 + sort。
  { id: "list:saved", name: "收藏榜", path: "/new", sort: "saved" },
  { id: "list:views", name: "总浏览榜", path: "/new", sort: "views" },
  { id: "list:views-today", name: "今日浏览", path: "/new", sort: "today_views" },
  { id: "list:views-week", name: "本周浏览", path: "/new", sort: "weekly_views" },
  { id: "list:views-month", name: "本月浏览", path: "/new", sort: "monthly_views" },
  { id: "list:new", name: "最近更新", path: "/new" },
  { id: "list:today-hot", name: "今日热门", path: "/today-hot" },
  { id: "list:weekly-hot", name: "本周热门", path: "/weekly-hot" },
  { id: "list:monthly-hot", name: "本月热门", path: "/monthly-hot" },
  { id: "list:fc2", name: "FC2", path: "/fc2" },
  { id: "list:siro", name: "SIRO", path: "/siro" },
  { id: "list:luxu", name: "LUXU", path: "/luxu" },
  { id: "list:gana", name: "GANA", path: "/gana" },
  { id: "list:scute", name: "S-CUTE", path: "/scute" },
  { id: "list:maan", name: "PRESTIGE PREMIUM", path: "/maan" },
  { id: "list:heyzo", name: "HEYZO", path: "/heyzo" },
  { id: "list:tokyohot", name: "东京热", path: "/tokyohot" },
  { id: "list:1pondo", name: "一本道", path: "/1pondo" },
  { id: "list:caribbeancom", name: "Caribbeancom", path: "/caribbeancom" },
  { id: "list:caribbeancompr", name: "Caribbeancompr", path: "/caribbeancompr" },
  { id: "list:10musume", name: "10musume", path: "/10musume" },
  { id: "list:madou", name: "麻豆传媒", path: "/madou" },
  { id: "list:twav", name: "TWAV", path: "/twav" },
  { id: "list:furuke", name: "Furuke", path: "/furuke" },
  { id: "genre:VR", name: "VR", path: "/genres/VR" },
];

// 全站类型标签（1359 个），取自 missav 全量 genre 表；njavtv01 同一内容库，实测可直接访问。
const tagCategories = [
  { id: "genre:%E9%AB%98%E6%B8%85", name: "高清" },
  { id: "genre:%E7%8B%AC%E5%AE%B6", name: "独家" },
  { id: "genre:%E4%B8%AD%E5%87%BA", name: "中出" },
  { id: "genre:%E5%8D%95%E4%BD%93%E4%BD%9C%E5%93%81", name: "单体作品" },
  { id: "genre:%E5%B7%A8%E4%B9%B3", name: "巨乳" },
  { id: "genre:%E4%BA%BA%E5%A6%BB", name: "人妻" },
  { id: "genre:%E7%86%9F%E5%A5%B3", name: "熟女" },
  { id: "genre:%E7%B4%A0%E4%BA%BA", name: "素人" },
  { id: "genre:%E7%BE%8E%E5%B0%91%E5%A5%B3", name: "美少女" },
  { id: "genre:%E5%8F%A3%E4%BA%A4", name: "口交" },
  { id: "genre:%E5%A4%9A%E4%BA%BA%E8%BF%90%E5%8A%A8", name: "多人运动" },
  { id: "genre:%E9%AA%91%E4%B9%98", name: "骑乘" },
  { id: "genre:%E8%96%84%E6%A0%BC", name: "薄格" },
  { id: "genre:%E7%97%B4%E5%A5%B3", name: "痴女" },
  { id: "genre:4%E5%B0%8F%E6%97%B6%E4%BB%A5%E4%B8%8A", name: "4小时以上" },
  { id: "genre:%E5%A5%B3%E9%AB%98%E4%B8%AD%E7%94%9F", name: "女高中生" },
  { id: "genre:%E6%BD%AE%E5%90%B9", name: "潮吹" },
  { id: "genre:%E8%8B%97%E6%9D%A1", name: "苗条" },
  { id: "genre:%E8%87%AA%E6%8B%8D", name: "自拍" },
  { id: "genre:%E4%B9%B3%E4%BA%A4", name: "乳交" },
  { id: "genre:%E5%90%88%E9%9B%86", name: "合集" },
  { id: "genre:%E7%BE%8E%E4%B9%B3", name: "美乳" },
  { id: "genre:NTR", name: "NTR" },
  { id: "genre:%E6%81%8B%E7%89%A9%E7%99%96", name: "恋物癖" },
  { id: "genre:%E4%BC%81%E5%88%92", name: "企划" },
  { id: "genre:4K", name: "4K" },
  { id: "genre:%E6%B7%AB%E4%B9%B1", name: "淫乱" },
  { id: "genre:%E9%A2%9C%E5%B0%84", name: "颜射" },
  { id: "genre:%E6%90%AD%E8%AE%AA", name: "搭讪" },
  { id: "genre:%E5%81%B7%E6%8B%8D", name: "偷拍" },
  { id: "genre:%E5%89%A7%E6%83%85", name: "剧情" },
  { id: "genre:%E8%87%AA%E6%85%B0", name: "自慰" },
  { id: "genre:%E6%89%8B%E6%B7%AB", name: "手淫" },
  { id: "genre:%E5%A7%90%E5%A7%90", name: "姐姐" },
  { id: "genre:%E7%BA%AA%E5%BD%95%E7%89%87", name: "纪录片" },
  { id: "genre:%E7%BE%9E%E8%BE%B1", name: "羞辱" },
  { id: "genre:%E6%8B%98%E6%9D%9F", name: "拘束" },
  { id: "genre:%E4%B8%8D%E4%BC%A6", name: "不伦" },
  { id: "genre:%E8%A7%92%E8%89%B2%E6%89%AE%E6%BC%94", name: "角色扮演" },
  { id: "genre:%E5%A6%84%E6%83%B3", name: "妄想" },
  { id: "genre:OL", name: "OL" },
  { id: "genre:%E5%88%B6%E6%9C%8D", name: "制服" },
  { id: "genre:%E8%BE%A3%E5%A6%B9", name: "辣妹" },
  { id: "genre:%E5%A5%B3%E5%90%8C%E6%80%A7%E6%81%8B", name: "女同性恋" },
  { id: "genre:%E7%BE%9E%E8%80%BB", name: "羞耻" },
  { id: "genre:%E5%89%83%E6%AF%9B", name: "剃毛" },
  { id: "genre:%E5%A5%B3%E5%A4%A7%E5%AD%A6%E7%94%9F", name: "女大学生" },
  { id: "genre:%E8%88%94%E9%98%B4", name: "舔阴" },
  { id: "genre:%E6%8C%89%E6%91%A9%E6%A3%92", name: "按摩棒" },
  { id: "genre:%E6%8C%87%E6%8F%92", name: "指插" },
  { id: "genre:%E5%A4%A7%E5%B1%81%E8%82%A1", name: "大屁股" },
  { id: "genre:%E8%82%9B%E9%97%A8", name: "肛门" },
  { id: "genre:%E4%B8%BB%E8%A7%82%E8%A7%86%E8%A7%92", name: "主观视角" },
  { id: "genre:SM", name: "SM" },
  { id: "genre:%E4%B9%B1%E4%BA%A4", name: "乱交" },
  { id: "genre:%E5%87%BA%E9%81%93%E4%BD%9C", name: "出道作" },
  { id: "genre:%E4%BB%85%E9%80%81%E8%B4%A7", name: "仅送货" },
  { id: "genre:%E5%B1%81%E8%82%A1%E5%81%8F%E5%A5%BD", name: "屁股偏好" },
  { id: "genre:%E9%A3%8E%E4%BF%97%E5%A8%98", name: "风俗娘" },
  { id: "genre:%E6%A0%A1%E6%9C%8D", name: "校服" },
  { id: "genre:%E7%8E%A9%E5%85%B7", name: "玩具" },
  { id: "genre:%E5%B0%8F%E5%8F%AA%E9%A9%AC", name: "小只马" },
  { id: "genre:%E5%BC%BA%E5%88%B6%E5%8F%A3%E4%BA%A4", name: "强制口交" },
  { id: "genre:%E5%90%84%E7%A7%8D%E8%81%8C%E4%B8%9A", name: "各种职业" },
  { id: "genre:%E4%B8%9D%E8%A2%9C", name: "丝袜" },
  { id: "genre:%E6%B7%AB%E8%AF%AD", name: "淫语" },
  { id: "genre:%E6%AF%8D%E4%BA%B2", name: "母亲" },
  { id: "genre:%E9%87%8E%E5%A4%96%E9%9C%B2%E5%87%BA", name: "野外露出" },
  { id: "genre:%E6%94%BE%E5%B0%BF", name: "放尿" },
  { id: "genre:%E6%8C%89%E6%91%A9", name: "按摩" },
  { id: "genre:%E5%85%A8%E9%AB%98%E6%B8%85%20%28FHD%29", name: "全高清 (FHD)" },
  { id: "genre:%E6%8E%A5%E5%90%BB", name: "接吻" },
  { id: "genre:%E6%8C%89%E6%91%A9%E6%B2%B9", name: "按摩油" },
  { id: "genre:%E5%A5%B3%E6%95%99%E5%B8%88", name: "女教师" },
  { id: "genre:%E5%90%9E%E7%B2%BE", name: "吞精" },
  { id: "genre:%E5%86%85%E8%A1%A3", name: "内衣" },
  { id: "genre:%E5%A7%90%E5%A6%B9", name: "姐妹" },
  { id: "genre:%E8%B4%AB%E4%B9%B3", name: "贫乳" },
  { id: "genre:%E6%B3%B3%E8%A3%85", name: "泳装" },
  { id: "genre:%E5%A4%9A%E4%BA%BA%E9%A2%9C%E5%B0%84", name: "多人颜射" },
  { id: "genre:%E6%B0%B4%E6%89%8B%E6%9C%8D", name: "水手服" },
  { id: "genre:%E5%B9%B4%E8%BD%BB%E5%A6%BB%E5%AD%90", name: "年轻妻子" },
  { id: "genre:%E6%8A%A4%E5%A3%AB", name: "护士" },
  { id: "genre:%E5%9B%9E%E6%98%A5%E6%8C%89%E6%91%A9", name: "回春按摩" },
  { id: "genre:%E5%92%8C%E6%9C%8D", name: "和服" },
  { id: "genre:%E8%B6%85%E8%96%84%E6%A0%BC", name: "超薄格" },
  { id: "genre:69", name: "69" },
  { id: "genre:%E8%83%96%E5%A6%B9", name: "胖妹" },
  { id: "genre:%E6%9E%81%E9%99%90%E9%AB%98%E6%BD%AE", name: "极限高潮" },
  { id: "genre:%E5%A5%BD%E5%B1%81%E8%82%A1", name: "好屁股" },
  { id: "genre:%E7%9F%AD%E8%A3%99", name: "短裙" },
  { id: "genre:%E6%81%8B%E8%B6%B3", name: "恋足" },
  { id: "genre:%E5%B7%A8%E4%B9%B3%E5%81%8F%E5%A5%BD", name: "巨乳偏好" },
  { id: "genre:%E6%8D%86%E7%BB%91", name: "捆绑" },
  { id: "genre:%E5%A4%84%E5%A5%B3", name: "处女" },
  { id: "genre:%E6%8A%95%E7%A8%BF", name: "投稿" },
  { id: "genre:%E5%A4%A7%E7%89%B9%E5%86%99", name: "大特写" },
  { id: "genre:M%E7%94%B7", name: "M男" },
  { id: "genre:%E6%B8%A9%E6%B3%89", name: "温泉" },
  { id: "genre:%E7%9C%BC%E9%95%9C%E5%A8%98", name: "眼镜娘" },
  { id: "genre:%E7%88%86%E6%B1%97", name: "爆汗" },
  { id: "genre:%E5%B7%A8%E6%A0%B9", name: "巨根" },
  { id: "genre:%E5%81%B6%E5%83%8F%E8%89%BA%E4%BA%BA", name: "偶像艺人" },
  { id: "genre:%E9%AB%98%E5%A6%B9", name: "高妹" },
  { id: "genre:%E5%AA%9A%E8%8D%AF", name: "媚药" },
  { id: "genre:%E5%B7%B2%E5%A9%9A%E5%A5%B3%E4%BA%BA", name: "已婚女人" },
  { id: "genre:%E9%A2%9C%E9%9D%A2%E9%AA%91%E4%B9%98", name: "颜面骑乘" },
  { id: "genre:%E5%A5%B3%E4%BB%86", name: "女仆" },
  { id: "genre:%E8%BF%90%E5%8A%A8%E6%9C%8D", name: "运动服" },
  { id: "genre:%E5%A5%B3%E5%90%8C%E6%80%A7%E6%81%8B%E6%8E%A5%E5%90%BB", name: "女同性恋接吻" },
  { id: "genre:%E5%A4%AB%E5%A6%BB", name: "夫妻" },
  { id: "genre:%E8%84%9A%E4%BA%A4", name: "脚交" },
  { id: "genre:%E7%9B%91%E7%A6%81", name: "监禁" },
  { id: "genre:%E7%9A%AE%E8%82%A4%E7%99%BD", name: "皮肤白" },
  { id: "genre:%E4%B9%89%E6%AF%8D", name: "义母" },
  { id: "genre:%E8%BF%B7%E4%BD%A0%E8%A3%99", name: "迷你裙" },
  { id: "genre:%E9%9C%87%E8%9B%8B", name: "震蛋" },
  { id: "genre:%E8%82%9B%E4%BA%A4", name: "肛交" },
  { id: "genre:%E8%89%BE%E6%9B%BC%E7%BA%BD", name: "艾曼纽" },
  { id: "genre:%E7%BE%8E%E8%85%BF", name: "美腿" },
  { id: "genre:%E6%81%B6%E4%BD%9C%E5%89%A7", name: "恶作剧" },
  { id: "genre:%E8%B6%85%E4%B9%B3", name: "超乳" },
  { id: "genre:%E5%B9%BF%E5%91%8A%E5%81%B6%E5%83%8F", name: "广告偶像" },
  { id: "genre:%E9%AC%BC%E7%95%9C", name: "鬼畜" },
  { id: "genre:%E5%A5%B3%E4%BC%98%E5%90%88%E9%9B%86", name: "女优合集" },
  { id: "genre:%E6%A0%BC%E6%96%97", name: "格斗" },
  { id: "genre:%E5%90%8E%E5%85%A5", name: "后入" },
  { id: "genre:%E7%89%B9%E6%91%84", name: "特摄" },
  { id: "genre:%E9%BB%91%E4%BA%BA%E7%94%B7%E4%BC%98", name: "黑人男优" },
  { id: "genre:%E5%A5%B3%E6%88%98%E5%A3%AB", name: "女战士" },
  { id: "genre:%E5%8F%98%E6%80%A7%E8%80%85", name: "变性者" },
  { id: "genre:M%E5%A5%B3", name: "M女" },
  { id: "genre:%E5%AE%B6%E5%BA%AD%E6%95%99%E5%B8%88", name: "家庭教师" },
  { id: "genre:%E5%90%8E%E5%AE%AB", name: "后宫" },
  { id: "genre:%E6%83%85%E8%89%B2%E5%86%99%E7%9C%9F", name: "情色写真" },
  { id: "genre:%E6%8B%B7%E9%97%AE", name: "拷问" },
  { id: "genre:%E5%A4%9A%E4%B8%AA%E6%95%85%E4%BA%8B", name: "多个故事" },
  { id: "genre:%E6%80%A7%E6%84%9F", name: "性感" },
  { id: "genre:%E6%B8%85%E7%BA%AF", name: "清纯" },
  { id: "genre:%E9%BB%91%E5%8F%91", name: "黑发" },
  { id: "genre:%E5%8D%B3%E6%97%B6%E6%8F%92%E5%85%A5", name: "即时插入" },
  { id: "genre:%E6%9C%AA%E4%BA%A1%E4%BA%BA", name: "未亡人" },
  { id: "genre:%E6%A0%A1%E5%9B%AD%E6%95%85%E4%BA%8B", name: "校园故事" },
  { id: "genre:%E6%81%8B%E7%88%B1", name: "恋爱" },
  { id: "genre:%E4%BD%93%E6%93%8D%E6%9C%8D", name: "体操服" },
  { id: "genre:%E4%BC%AA%E5%A8%98", name: "伪娘" },
  { id: "genre:%E5%A9%8A%E5%AD%90", name: "婊子" },
  { id: "genre:3P%E3%80%814P", name: "3P、4P" },
  { id: "genre:%E7%81%8C%E8%82%A0", name: "灌肠" },
  { id: "genre:%E8%BD%A6%E9%9C%87", name: "车震" },
  { id: "genre:%E5%A5%B3%E5%8C%BB%E7%94%9F", name: "女医生" },
  { id: "genre:%E6%B3%A1%E6%B3%A1%E6%B5%B4", name: "泡泡浴" },
  { id: "genre:%E7%A9%BA%E5%A7%90", name: "空姐" },
  { id: "genre:%E5%B9%BB%E6%83%B3", name: "幻想" },
  { id: "genre:%E5%A5%B3%E4%B8%8A%E5%8F%B8", name: "女上司" },
  { id: "genre:%E5%A5%B3%E6%80%A7%E5%90%91", name: "女性向" },
  { id: "genre:%E7%99%BD%E4%BA%BA", name: "白人" },
  { id: "genre:%E5%A4%A7%E5%B0%8F%E5%A7%90", name: "大小姐" },
  { id: "genre:%E5%A5%B3%E6%90%9C%E6%9F%A5%E5%AE%98", name: "女搜查官" },
  { id: "genre:%E4%BD%93%E8%82%B2", name: "体育" },
  { id: "genre:%E8%88%9E%E8%B9%88", name: "舞蹈" },
  { id: "genre:%E6%A0%BC%E6%96%97%E5%AE%B6", name: "格斗家" },
  { id: "genre:%E6%84%9F%E8%B0%A2%E7%A5%AD", name: "感谢祭" },
  { id: "genre:%E5%8F%A4%E9%93%9C%E8%89%B2", name: "古铜色" },
  { id: "genre:%E5%A4%96%E5%9B%BD%E5%A5%B3%E4%BC%98", name: "外国女优" },
  { id: "genre:%E5%8E%9F%E5%88%9B", name: "原创" },
  { id: "genre:%E6%9C%80%E4%BD%B3%EF%BC%8C%E7%BB%BC%E5%90%88", name: "最佳，综合" },
  { id: "genre:VR", name: "VR" },
  { id: "genre:%E5%8F%AA%E9%80%81%E8%B4%A7%E7%9A%84%E4%B8%9A%E9%A6%80%E7%88%B1%E5%A5%BD%E8%80%85", name: "只送货的业馀爱好者" },
  { id: "genre:%E6%A8%A1%E7%89%B9%E5%84%BF", name: "模特儿" },
  { id: "genre:%E6%AD%A3%E5%A4%AA", name: "正太" },
  { id: "genre:%E5%A8%83%E5%A8%83%E8%84%B8", name: "娃娃脸" },
  { id: "genre:%E7%A7%98%E4%B9%A6", name: "秘书" },
  { id: "genre:%E4%B8%89%E5%8D%81", name: "三十" },
  { id: "genre:%E6%80%80%E5%AD%95", name: "怀孕" },
  { id: "genre:%E5%A7%8A%E5%A7%8A", name: "姊姊" },
  { id: "genre:%E8%BF%87%E8%86%9D%E8%A2%9C", name: "过膝袜" },
  { id: "genre:%E7%BA%A6%E4%BC%9A", name: "约会" },
  { id: "genre:%E9%AB%98%E5%93%81%E8%B4%A8%20VR", name: "高品质 VR" },
  { id: "genre:%E9%A3%8E%E5%90%95", name: "风吕" },
  { id: "genre:%E6%AF%8D%E4%B9%B3", name: "母乳" },
  { id: "genre:%E8%BF%9E%E8%BA%AB%E8%A3%99", name: "连身裙" },
  { id: "genre:%E6%8A%93%E7%97%92", name: "抓痒" },
  { id: "genre:%E9%80%86%E6%90%AD%E8%AE%AA", name: "逆搭讪" },
  { id: "genre:%E9%A5%AE%E5%B0%BF", name: "饮尿" },
  { id: "genre:%E5%A5%B3%E4%B8%BB%E6%92%AD", name: "女主播" },
  { id: "genre:%E9%9D%92%E6%A2%85%E7%AB%B9%E9%A9%AC", name: "青梅竹马" },
  { id: "genre:%E5%A4%A9%E5%A0%82%E7%94%B5%E8%A7%86", name: "天堂电视" },
  { id: "genre:%E7%81%AF%E7%AC%BC%E8%A3%A4", name: "灯笼裤" },
  { id: "genre:%E9%AB%98%E4%B8%AD%E5%A5%B3%E7%94%9F", name: "高中女生" },
  { id: "genre:%E6%88%B4%E7%BB%BF%E5%B8%BD%E5%AD%90", name: "戴绿帽子" },
  { id: "genre:%E5%85%B6%E4%BB%96", name: "其他" },
  { id: "genre:%E5%81%87%E9%98%B3%E5%85%B7", name: "假阳具" },
  { id: "genre:%E6%BC%82%E4%BA%AE%E7%9A%84%E8%83%B8%E9%83%A8", name: "漂亮的胸部" },
  { id: "genre:%E5%BC%82%E7%89%A9%E6%8F%92%E5%85%A5", name: "异物插入" },
  { id: "genre:%E7%BE%8E%E5%AE%B9%E6%8C%89%E6%91%A9", name: "美容按摩" },
  { id: "genre:%E4%B8%8B%E5%B1%9E%E6%88%96%E5%90%8C%E4%BA%8B", name: "下属或同事" },
  { id: "genre:%E5%AD%95%E5%A6%87", name: "孕妇" },
  { id: "genre:%E5%85%94%E5%A5%B3%E9%83%8E", name: "兔女郎" },
  { id: "genre:%E5%B9%B4%E8%BD%BB%E7%9A%84%E5%A6%BB%E5%AD%90", name: "年轻的妻子" },
  { id: "genre:%E7%8B%AC%E7%AB%8B%E5%88%B6%E7%89%87", name: "独立制片" },
  { id: "genre:%E8%B5%9B%E8%BD%A6%E5%A5%B3%E9%83%8E", name: "赛车女郎" },
  { id: "genre:%E7%94%B7%E6%BD%AE%E5%90%B9", name: "男潮吹" },
  { id: "genre:%E8%AE%B2%E5%B8%88", name: "讲师" },
  { id: "genre:%E4%BE%AE%E8%BE%B1", name: "侮辱" },
  { id: "genre:%E8%B0%83%E6%95%99%E5%A5%B4%E9%9A%B6", name: "调教奴隶" },
  { id: "genre:%E9%99%84%E8%B5%A0%E8%A7%86%E9%A2%91%E4%BB%85%E9%80%82%E7%94%A8%E4%BA%8E%20MGS", name: "附赠视频仅适用于 MGS" },
  { id: "genre:%E5%95%86%E5%8A%A1%E6%9C%8D%E8%A3%85", name: "商务服装" },
  { id: "genre:%E5%90%8C%E6%80%A7%E6%81%8B", name: "同性恋" },
  { id: "genre:%E4%BB%85%E9%99%90%E9%80%81%E8%B4%A7", name: "仅限送货" },
  { id: "genre:%E5%BC%BA%E5%A5%B8", name: "强奸" },
  { id: "genre:%E5%AD%90%E5%AE%AB", name: "子宫" },
  { id: "genre:%E4%BB%85%E9%99%90%E5%88%86%E5%8F%91", name: "仅限分发" },
  { id: "genre:%E7%AC%AC%E4%B8%80%E6%9E%AA", name: "第一枪" },
  { id: "genre:%E9%85%92%E5%BA%97", name: "酒店" },
  { id: "genre:%E8%82%8C%E8%82%89", name: "肌肉" },
  { id: "genre:%E5%AD%90%E5%AE%AB%E9%95%9C", name: "子宫镜" },
  { id: "genre:%E5%8F%A3%E5%A4%B4%E5%B0%84%E5%87%BB", name: "口头射击" },
  { id: "genre:%E4%B8%8D%E6%88%B4%E8%83%B8%E5%9B%B4", name: "不戴胸围" },
  { id: "genre:%E7%8C%AB%E5%A5%B3", name: "猫女" },
  { id: "genre:Lolita", name: "Lolita" },
  { id: "genre:%E6%97%85%E8%A1%8C", name: "旅行" },
  { id: "genre:%E6%97%85%E9%A6%86%E4%B8%BB%E4%BA%BA", name: "旅馆主人" },
  { id: "genre:%E7%B2%AA%E4%BE%BF", name: "粪便" },
  { id: "genre:%E6%8E%92%E4%BE%BF", name: "排便" },
  { id: "genre:%E6%8B%B3%E5%A4%B4", name: "拳头" },
  { id: "genre:%E8%81%94%E8%B0%8A%E4%BC%9A", name: "联谊会" },
  { id: "genre:%20%E5%B7%B2%E5%A9%9A%E5%A5%B3%E4%BA%BA", name: "成熟女人 / 已婚女人" },
  { id: "genre:%E8%BD%AE%E5%A5%B8", name: "轮奸" },
  { id: "genre:%E6%9C%9F%E9%97%B4%E9%99%90%E5%AE%9A", name: "期间限定" },
  { id: "genre:%E6%BF%80%E4%BC%BC", name: "激似" },
  { id: "genre:%E5%82%B2%E5%A8%87", name: "傲娇" },
  { id: "genre:%E8%BF%90%E5%8A%A8%E5%91%98", name: "运动员" },
  { id: "genre:%E8%87%AA%E6%85%B0%E8%BE%85%E5%8A%A9", name: "自慰辅助" },
  { id: "genre:%E5%85%BB%E5%A5%B3", name: "养女" },
  { id: "genre:%E9%95%BF%E5%8F%91", name: "长发" },
  { id: "genre:%E7%BA%A4%E8%85%B0", name: "纤腰" },
  { id: "genre:%E4%B8%8D%E8%A6%81%E6%88%B4%E4%BF%9D%E9%99%A9%E5%A5%97", name: "不要戴保险套" },
  { id: "genre:8KVR", name: "8KVR" },
  { id: "genre:%E6%98%8F%E8%BF%B7", name: "昏迷" },
  { id: "genre:%E8%89%BA%E4%BA%BA", name: "艺人" },
  { id: "genre:%E4%BC%AF%E6%AF%8D", name: "伯母" },
  { id: "genre:%E6%97%A9%E6%B3%84", name: "早泄" },
  { id: "genre:%E8%AF%8A%E6%89%80", name: "诊所" },
  { id: "genre:%E6%BC%94%E6%8A%80", name: "演技" },
  { id: "genre:%E6%89%93%E5%B1%81%E8%82%A1", name: "打屁股" },
  { id: "genre:%E6%96%B0%E5%A8%98", name: "新娘" },
  { id: "genre:%E4%BA%9A%E6%B4%B2%E5%A5%B3%E4%BC%98", name: "亚洲女优" },
  { id: "genre:%E5%8E%9F%E5%A7%8B%E6%80%A7%E7%88%B1", name: "原始性爱" },
  { id: "genre:%E7%9F%AD%E5%8F%91", name: "短发" },
  { id: "genre:%E7%A4%BE%E5%9B%A2%E6%B4%BB%E5%8A%A8%E7%BB%8F%E7%90%86", name: "社团活动经理" },
  { id: "genre:FANZA%E9%85%8D%E4%BF%A1%E9%99%90%E5%AE%9A", name: "FANZA配信限定" },
  { id: "genre:%E6%8C%87%E6%B3%95", name: "指法" },
  { id: "genre:%E6%88%B7%E5%A4%96", name: "户外" },
  { id: "genre:How%20To", name: "How To" },
  { id: "genre:%E5%A4%A7%E4%B9%B3%E6%88%BF", name: "大乳房" },
  { id: "genre:%E5%81%B6%E5%83%8F", name: "偶像" },
  { id: "genre:%E7%94%9C%E5%B1%81%E8%82%A1", name: "甜屁股" },
  { id: "genre:%E6%AE%8B%E8%99%90", name: "残虐" },
  { id: "genre:%E8%A7%A6%E6%89%8B", name: "触手" },
  { id: "genre:%E6%80%A7%E9%AA%9A%E6%89%B0%E8%80%85", name: "性骚扰者" },
  { id: "genre:%E5%8F%98%E8%BA%AB%E5%A5%B3%E8%8B%B1%E9%9B%84", name: "变身女英雄" },
  { id: "genre:%E7%BE%8E%E4%B8%BD%E7%9A%84%E5%A5%B3%E4%BA%BA", name: "美丽的女人" },
  { id: "genre:%E6%97%B6%E9%97%B4%E5%81%9C%E6%AD%A2", name: "时间停止" },
  { id: "genre:%E7%BE%9E%E8%80%BB%E5%92%8C%E5%B1%88%E8%BE%B1", name: "羞耻和屈辱" },
  { id: "genre:%E9%9D%A2%E8%AF%95", name: "面试" },
  { id: "genre:%E5%9B%9B%E5%8D%81%E5%B2%81", name: "四十岁" },
  { id: "genre:%E7%BE%8E%E4%B8%BD%E7%9A%84%E5%B1%81%E8%82%A1", name: "美丽的屁股" },
  { id: "genre:G%E7%BD%A9%E6%9D%AF", name: "G罩杯" },
  { id: "genre:%E7%88%B7%E7%88%B7", name: "爷爷" },
  { id: "genre:%E6%9C%8B%E5%8F%8B", name: "朋友" },
  { id: "genre:%E5%A4%A7%E8%83%B8", name: "大胸" },
  { id: "genre:AV%E5%A5%B3%E6%BC%94%E5%91%98", name: "AV女演员" },
  { id: "genre:%E6%80%A7%E6%84%9F%E7%9A%84%E8%85%BF", name: "性感的腿" },
  { id: "genre:%E5%91%95%E5%90%90", name: "呕吐" },
  { id: "genre:%E8%B5%B0%E5%85%89", name: "走光" },
  { id: "genre:%E5%A5%B3%E5%BF%8D%E8%80%85", name: "女忍者" },
  { id: "genre:%E5%A4%8D%E5%88%BB", name: "复刻" },
  { id: "genre:%20%E5%A4%B1%E7%A6%81", name: "小便 / 失禁" },
  { id: "genre:%E5%A9%86%E5%A9%86", name: "婆婆" },
  { id: "genre:%E5%81%B7%E7%AA%A5", name: "偷窥" },
  { id: "genre:%E9%80%8F%E8%BF%87%E5%81%B6%E5%83%8F", name: "透过偶像" },
  { id: "genre:%E5%A5%B3%E6%9C%8D%E5%8A%A1%E7%94%9F", name: "女服务生" },
  { id: "genre:%E6%B5%B7%E5%85%B3", name: "海关" },
  { id: "genre:%E5%8F%98%E6%80%A7", name: "变性" },
  { id: "genre:%E4%BC%B4%E4%BE%A3%E4%BA%A4%E6%8D%A2", name: "伴侣交换" },
  { id: "genre:%E5%8E%9F%E6%9D%A5%E7%9A%84", name: "原来的" },
  { id: "genre:%E5%90%B9%E5%8D%95%E5%A3%B0%E9%81%93", name: "吹单声道" },
  { id: "genre:%E8%83%8C%E9%83%A8", name: "背部" },
  { id: "genre:16%E5%B0%8F%E6%97%B6%E4%BB%A5%E4%B8%8A", name: "16小时以上" },
  { id: "genre:%E5%93%88%E6%A2%85%E5%93%88", name: "哈梅哈" },
  { id: "genre:%E6%9F%94%E8%BD%AF%E8%BA%AB%E4%BD%93", name: "柔软身体" },
  { id: "genre:%E4%B8%8D%E7%A9%BF%E5%86%85%E8%A3%A4", name: "不穿内裤" },
  { id: "genre:%E6%8E%92%E7%9B%98", name: "排盘" },
  { id: "genre:%E6%B7%AB%E8%8D%A1%E7%9A%84%E5%9D%8F%E5%A5%B3%E4%BA%BA", name: "淫荡的坏女人" },
  { id: "genre:%E6%97%97%E8%A2%8D", name: "旗袍" },
  { id: "genre:%E6%B3%A1%E6%B3%A1%E8%A2%9C", name: "泡泡袜" },
  { id: "genre:%E6%9E%81%E8%87%B4%E9%AB%98%E6%BD%AE", name: "极致高潮" },
  { id: "genre:F%E7%BD%A9%E6%9D%AF", name: "F罩杯" },
  { id: "genre:%E8%9C%A1%E7%83%9B", name: "蜡烛" },
  { id: "genre:E%E6%9D%AF", name: "E杯" },
  { id: "genre:%20%E6%B5%B4%E8%A1%A3", name: "和服 / 浴衣" },
  { id: "genre:%E5%90%83%E7%8C%AB", name: "吃猫" },
  { id: "genre:%E9%86%89", name: "醉" },
  { id: "genre:%E8%82%9B%E4%BA%A4%EF%BC%88%E5%BC%82%E8%A3%85%E7%94%B7%EF%BC%89", name: "肛交（异装男）" },
  { id: "genre:%E5%B7%AB%E5%A5%B3", name: "巫女" },
  { id: "genre:%E9%BC%BB%E9%92%A9", name: "鼻钩" },
  { id: "genre:%E6%9A%A8%E5%9C%A8%E5%98%B4%E9%87%8C", name: "暨在嘴里" },
  { id: "genre:%E5%A5%B3%E7%8E%8B", name: "女王" },
  { id: "genre:%E7%AC%AC%E4%B8%80%E6%AC%A1%E6%8B%8D%E6%91%84", name: "第一次拍摄" },
  { id: "genre:%E8%8D%AF%E7%89%A9%E5%92%8C%E5%A3%AE%E9%98%B3%E8%8D%AF", name: "药物和壮阳药" },
  { id: "genre:%E9%9D%A2%E5%85%B7", name: "面具" },
  { id: "genre:%E5%A6%88%E5%A6%88%E6%9C%8B%E5%8F%8B", name: "妈妈朋友" },
  { id: "genre:%E7%97%9B%E9%AA%82", name: "痛骂" },
  { id: "genre:%E5%90%8D%E4%BA%BA", name: "名人" },
  { id: "genre:%E4%BA%94%E5%8D%81", name: "五十" },
  { id: "genre:%E7%BE%8E%E4%B8%BD%E7%9A%84%E6%88%90%E7%86%9F%E5%A5%B3%E4%BA%BA", name: "美丽的成熟女人" },
  { id: "genre:%E6%9A%97%E9%BB%91%E7%B3%BB", name: "暗黑系" },
  { id: "genre:%E5%AD%A6%E6%A0%A1%E6%B3%B3%E8%A3%85", name: "学校泳装" },
  { id: "genre:%E6%8E%A5%E5%BE%85%E5%91%98", name: "接待员" },
  { id: "genre:%E5%BE%A1%E5%AE%85", name: "御宅" },
  { id: "genre:%E5%A4%96%E5%9B%BD%E4%BA%BA", name: "外国人" },
  { id: "genre:%E9%AB%98%E6%8C%91%E7%BE%8E%E8%89%B3", name: "高挑美艳" },
  { id: "genre:AI%E7%94%9F%E6%88%90%E7%9A%84%E4%BD%9C%E5%93%81", name: "AI生成的作品" },
  { id: "genre:SF", name: "SF" },
  { id: "genre:%E9%9C%B2%E5%87%BA", name: "露出" },
  { id: "genre:%E7%91%9C%E4%BC%BD", name: "瑜伽" },
  { id: "genre:%E6%81%AD%E4%BD%91", name: "恭佑" },
  { id: "genre:%E4%BA%BA%E5%81%B6", name: "人偶" },
  { id: "genre:%E9%AA%91%E9%A9%AC", name: "骑马" },
  { id: "genre:%E6%B4%9B%E4%B8%BD%E5%A1%94", name: "洛丽塔" },
  { id: "genre:%E7%8B%97%E7%8B%97%E5%BC%8F", name: "狗狗式" },
  { id: "genre:%E5%A5%B3%E5%AF%BC%E6%B8%B8", name: "女导游" },
  { id: "genre:%20%E6%88%B4%E7%BB%BF%E5%B8%BD%E5%AD%90", name: "妻子的出轨 / NTR / 戴绿帽子" },
  { id: "genre:D%E7%BD%A9%E6%9D%AF", name: "D罩杯" },
  { id: "genre:%E5%8F%A3%E7%90%83", name: "口球" },
  { id: "genre:%E8%A5%BF%E6%96%AF%E5%BB%B7", name: "西斯廷" },
  { id: "genre:%E5%95%A6%E5%95%A6%E9%98%9F", name: "啦啦队" },
  { id: "genre:%E7%9A%AE%E8%82%A4%E9%BB%91", name: "皮肤黑" },
  { id: "genre:H%E7%BD%A9%E6%9D%AF", name: "H罩杯" },
  { id: "genre:%E5%8F%AF%E7%88%B1%E7%9A%84", name: "可爱的" },
  { id: "genre:%E9%A3%9F%E5%B1%8E", name: "食屎" },
  { id: "genre:%E5%85%AD%E4%B9%9D", name: "六九" },
  { id: "genre:%20%E5%B9%B4%E8%BD%BB%E7%9A%84%E5%A6%BB%E5%AD%90", name: "新娘 / 年轻的妻子" },
  { id: "genre:M%E5%A5%B3%E4%BA%BA", name: "M女人" },
  { id: "genre:%E6%80%A7%E7%88%B1%E4%B9%8B%E7%A5%9E", name: "性爱之神" },
  { id: "genre:%E5%BA%93%E5%86%85%E5%93%88%E8%8E%8E", name: "库内哈莎" },
  { id: "genre:%E5%95%A1%E5%8F%91", name: "啡发" },
  { id: "genre:%E4%BD%8E%E6%88%90%E6%9C%AC%E5%BD%B1%E7%89%87", name: "低成本影片" },
  { id: "genre:%E8%89%B2%E6%83%85%E6%98%8E%E6%98%9F", name: "色情明星" },
  { id: "genre:%E9%AD%94%E6%B3%95%E5%B0%91%E5%A5%B3", name: "魔法少女" },
  { id: "genre:%E5%A5%97%E8%A3%85%E5%95%86%E5%93%81", name: "套装商品" },
  { id: "genre:%E5%B1%B1%E9%9B%80", name: "山雀" },
  { id: "genre:%E8%A3%99%E5%AD%90%E5%8D%95%E5%A3%B0%E9%81%93", name: "裙子单声道" },
  { id: "genre:%E6%B5%B4%E8%A1%A3", name: "浴衣" },
  { id: "genre:%E8%BF%9E%E8%A3%A4%E8%A2%9C%E7%9A%84%E4%BA%8B", name: "连裤袜的事" },
  { id: "genre:%E6%97%A0%E6%AF%9B%E7%9A%84", name: "无毛的" },
  { id: "genre:%E9%87%91%E5%8F%91", name: "金发" },
  { id: "genre:%E4%B8%AD%E9%95%BF%E5%8F%91", name: "中长发" },
  { id: "genre:%E8%84%8F%E8%AF%9D", name: "脏话" },
  { id: "genre:%E5%82%AC%E7%9C%A0%E6%B4%97%E8%84%91", name: "催眠洗脑" },
  { id: "genre:%E7%B2%BE%E6%B6%B2", name: "精液" },
  { id: "genre:%E5%86%85%E5%B0%84%E7%B2%BE", name: "内射精" },
  { id: "genre:%E6%B0%9B%E5%9B%B4", name: "氛围" },
  { id: "genre:%E5%91%98%E5%B7%A5%E6%8E%A8%EF%BC%81%E6%80%A7%E4%BA%A4%E6%97%B6%E7%9A%84%E5%8F%8D%E5%BA%94%E5%A4%AA%E8%89%B2%E6%83%85%E7%9A%84%E7%B4%A0%E4%BA%BA", name: "员工推！性交时的反应太色情的素人" },
  { id: "genre:%E6%81%B6%E5%BF%83", name: "恶心" },
  { id: "genre:30%E5%B9%B4%E4%BB%A3", name: "30年代" },
  { id: "genre:%E5%8D%95%E4%B8%80%E4%BD%9C%E5%93%81", name: "单一作品" },
  { id: "genre:%E9%A2%9D%E5%A4%96%E8%B5%A0%E9%80%81", name: "额外赠送" },
  { id: "genre:%E9%AB%98%E6%B8%85%E6%99%B0%E5%BA%A6", name: "高清晰度" },
  { id: "genre:%E5%91%8A%E7%99%BD%E4%BD%93%E9%AA%8C", name: "告白体验" },
  { id: "genre:%204P", name: "3P / 4P" },
  { id: "genre:%E7%A9%BA%E4%B8%AD%E5%B0%8F%E5%A7%90%20CA", name: "空中小姐 CA" },
  { id: "genre:%E7%99%BD%E7%9A%99%E7%9A%84%E7%9A%AE%E8%82%A4", name: "白皙的皮肤" },
  { id: "genre:%E6%89%93%E6%A1%A9%E6%9C%BA", name: "打桩机" },
  { id: "genre:3D", name: "3D" },
  { id: "genre:%E6%8D%B7%E5%BE%84%E5%B0%91%E5%A5%B3%EF%BC%81%E7%94%B7%E5%AD%A9%E5%AD%90%E6%B0%94%EF%BC%8C%E4%BD%86%E6%83%8A%E4%BA%BA%E7%9A%84%E6%80%A7%E7%88%B1%EF%BC%81", name: "捷径少女！男孩子气，但惊人的性爱！" },
  { id: "genre:%E7%B2%97%E7%A1%AC%E7%9A%84%E5%A4%B4%E5%8F%91", name: "粗硬的头发" },
  { id: "genre:%E7%A7%8D%E5%AD%90K", name: "种子K" },
  { id: "genre:%E6%B2%A1%E6%9C%89%E4%BB%80%E4%B9%88", name: "没有什么" },
  { id: "genre:%E5%B0%8F%E4%B9%B3%E6%88%BF", name: "小乳房" },
  { id: "genre:%E5%B0%8F%E8%83%B8", name: "小胸" },
  { id: "genre:%E7%BE%8E%E4%B8%BD%E7%9A%84%E8%87%80%E9%83%A8", name: "美丽的臀部" },
  { id: "genre:%E6%96%B0%E4%BA%BA%E7%99%BB%E5%9C%BA", name: "新人登场" },
  { id: "genre:%E7%BB%8F%E5%85%B8%E4%BD%9C%E5%93%81", name: "经典作品" },
  { id: "genre:AV%20OPEN%202014%20%E4%B8%AD%E9%87%8F%E7%BA%A7", name: "AV OPEN 2014 中量级" },
  { id: "genre:%E5%8D%83%E6%9D%A1", name: "千条" },
  { id: "genre:%E9%9D%B4%E5%AD%90", name: "靴子" },
  { id: "genre:%E8%99%9A%E6%8B%9F%E7%8E%B0%E5%AE%9E", name: "虚拟现实" },
  { id: "genre:%E4%BC%A0%E9%81%93%E8%81%8C%E4%BD%8D", name: "传道职位" },
  { id: "genre:%E7%BE%8E%E4%B8%BD%E7%9A%84%E8%82%8C%E8%82%A4", name: "美丽的肌肤" },
  { id: "genre:30%E5%B2%81", name: "30岁" },
  { id: "genre:%E6%B8%B8%E6%88%8F%E7%8E%B0%E5%AE%9E%E7%89%88", name: "游戏现实版" },
  { id: "genre:2%E6%AC%A1%E5%B0%84%E7%B2%BE", name: "2次射精" },
  { id: "genre:%E6%81%90%E6%83%A7", name: "恐惧" },
  { id: "genre:%E5%9B%B4%E8%A3%99", name: "围裙" },
  { id: "genre:%E6%94%BE%E7%BD%AEPlay", name: "放置Play" },
  { id: "genre:%E6%95%B4%E6%B4%81%E5%B9%B2%E5%87%80", name: "整洁干净" },
  { id: "genre:%E9%99%90%E6%97%B6%E7%89%B9%E5%8D%96", name: "限时特卖" },
  { id: "genre:%E5%8D%B7%E5%8F%91", name: "卷发" },
  { id: "genre:%E4%BC%8A%E6%8B%89%E9%A9%AC%E5%9F%BA%E5%A5%A5", name: "伊拉马基奥" },
  { id: "genre:%E9%AB%98%E8%B7%9F%E9%9E%8B", name: "高跟鞋" },
  { id: "genre:%E9%AB%98%E6%B8%85%20%28HD%29", name: "高清 (HD)" },
  { id: "genre:%E5%89%A9%E9%A6%80%E5%B7%A5%E4%BD%9C", name: "剩馀工作" },
  { id: "genre:%E5%8D%8F%E5%8A%9B%E4%BD%9C%E5%93%81", name: "协力作品" },
  { id: "genre:%E7%94%9F%E7%9A%84", name: "生的" },
  { id: "genre:%E4%BA%8B%E5%8A%A1", name: "事务" },
  { id: "genre:AV%20OPEN%202014%20%E9%87%8D%E9%87%8F%E7%BA%A7", name: "AV OPEN 2014 重量级" },
  { id: "genre:%E9%B1%BF%E9%B1%BC%E6%B8%B8%E6%88%8F", name: "鱿鱼游戏" },
  { id: "genre:Prestige%2040%25%20%E6%8A%98%E6%89%A3%E4%BF%83%E9%94%80", name: "Prestige 40% 折扣促销" },
  { id: "genre:19%E5%B2%81", name: "19岁" },
  { id: "genre:%E6%B4%97%E6%BE%A1", name: "洗澡" },
  { id: "genre:%E6%88%90%E7%86%9F%E7%9A%84%E5%A5%B3%E4%BA%BA", name: "成熟的女人" },
  { id: "genre:%E5%AE%B6%E5%BA%AD%E4%B8%BB%E5%A6%87", name: "家庭主妇" },
  { id: "genre:%E5%90%9E", name: "吞" },
  { id: "genre:%E5%A4%9A%E4%BA%BA", name: "多人" },
  { id: "genre:%E5%A4%A9%E7%9C%9F%EF%BC%88%E5%88%9D%E5%AD%A6%E8%80%85%EF%BC%89%E7%B1%BB%E5%9E%8B", name: "天真（初学者）类型" },
  { id: "genre:%E6%97%A0%E5%A5%97", name: "无套" },
  { id: "genre:%E9%AB%98%E7%9A%84", name: "高的" },
  { id: "genre:PICKUP%20%E4%B8%9A%E9%A6%80%E7%88%B1%E5%A5%BD%E8%80%85", name: "PICKUP 业馀爱好者" },
  { id: "genre:%E5%B0%8F%E5%9E%8B%E7%9A%84", name: "小型的" },
  { id: "genre:%E6%95%8F%E6%84%9F%E7%9A%84", name: "敏感的" },
  { id: "genre:%E5%90%BB", name: "吻" },
  { id: "genre:%20%E6%88%B4%E7%BB%BF%E5%B8%BD", name: "出轨 / 戴绿帽" },
  { id: "genre:%E5%A5%B4%E9%9A%B6", name: "奴隶" },
  { id: "genre:3P", name: "3P" },
  { id: "genre:%20%E7%A1%AC%E6%A0%B8", name: "淫秽 / 硬核" },
  { id: "genre:AV%20OPEN%202015%20%E4%BC%81%E5%88%92%E9%83%A8%E9%97%A8", name: "AV OPEN 2015 企划部门" },
  { id: "genre:%E8%BF%B7%E4%BD%A0%E8%A3%99%E5%A5%B3%E8%AD%A6", name: "迷你裙女警" },
  { id: "genre:%E6%B3%A2%E6%9F%A5%E9%87%8C", name: "波查里" },
  { id: "genre:%E5%B0%A4%E5%A5%8E", name: "尤奎" },
  { id: "genre:%E8%BD%AC%E5%9E%8B", name: "转型" },
  { id: "genre:%E7%9B%90%E5%90%B9", name: "盐吹" },
  { id: "genre:%E9%99%84%E8%B5%A0%E5%9B%BE%E7%89%87", name: "附赠图片" },
  { id: "genre:%E4%BA%8B%E4%BB%B6", name: "事件" },
  { id: "genre:%E6%8D%A1%E8%B5%B7", name: "捡起" },
  { id: "genre:%E5%85%AC%E4%B8%BB", name: "公主" },
  { id: "genre:%E9%93%81%E6%9D%86", name: "铁杆" },
  { id: "genre:%20%E6%BC%82%E4%BA%AE%E5%A5%B3%E4%BA%BA", name: "美女 / 漂亮女人" },
  { id: "genre:%E5%85%B0%E7%A7%91", name: "兰科" },
  { id: "genre:%E7%BA%B3%E7%8E%9B%E5%93%88%E6%A2%85", name: "纳玛哈梅" },
  { id: "genre:%E5%85%B6%E4%BB%96%E5%AD%A6%E7%94%9F", name: "其他学生" },
  { id: "genre:%E7%BE%8E%E5%8F%91%E6%B2%99%E9%BE%99%E5%92%8C%E6%8C%89%E6%91%A9%E9%99%A2", name: "美发沙龙和按摩院" },
  { id: "genre:%E5%8F%B0%E6%B9%BE%E6%A8%A1%E7%89%B9%E5%84%BF", name: "台湾模特儿" },
  { id: "genre:%E5%8F%A3%E4%BA%A4%E5%B0%84%E7%B2%BE", name: "口交射精" },
  { id: "genre:%E7%BB%9D%E4%BD%B3%E9%A3%8E%E6%A0%BC", name: "绝佳风格" },
  { id: "genre:20%E5%B2%81", name: "20岁" },
  { id: "genre:%E6%92%92%E5%B0%BF", name: "撒尿" },
  { id: "genre:%E5%AD%A4", name: "孤" },
  { id: "genre:18%E5%B2%81", name: "18岁" },
  { id: "genre:%E5%9F%BA%E9%9B%B7%E7%BA%B3_%E6%B8%A9%E6%A1%91", name: "基雷纳_温桑" },
  { id: "genre:40%E5%B2%81", name: "40岁" },
  { id: "genre:%E8%88%B9%E8%BF%90", name: "船运" },
  { id: "genre:%E7%94%B5%E5%8A%A8%E6%8C%89%E6%91%A9%E5%99%A8", name: "电动按摩器" },
  { id: "genre:%20%E6%9A%B4%E9%9C%B2", name: "户外 / 暴露" },
  { id: "genre:%E6%8C%89%E6%91%A9%E5%92%8C%E8%8C%B6%E7%82%B9", name: "按摩和茶点" },
  { id: "genre:%E6%AD%A3%E5%AE%97%E5%A5%B6%E6%B2%B9%E6%B4%BE", name: "正宗奶油派" },
  { id: "genre:%E7%BB%B4%E6%B6%85", name: "维涅" },
  { id: "genre:%20%E7%B2%BE%E6%B2%B9", name: "乳液 / 精油" },
  { id: "genre:%E6%88%90%E4%BA%BA%E7%94%B5%E5%BD%B1", name: "成人电影" },
  { id: "genre:%E5%BE%88%E5%B9%B2%E5%87%80", name: "很干净" },
  { id: "genre:AV%20OPEN%202015%20%E6%81%8B%E7%89%A9%E9%83%A8%E9%97%A8", name: "AV OPEN 2015 恋物部门" },
  { id: "genre:%E4%B8%80%E5%8D%8A%E5%9C%A8%E5%A4%96%E9%9D%A2%EF%BC%8C%E4%B8%80%E5%8D%8A%E5%9C%A8%E9%87%8C%E9%9D%A2", name: "一半在外面，一半在里面" },
  { id: "genre:%E8%87%80%E9%83%A8%E6%81%8B%E7%89%A9%E7%99%96", name: "臀部恋物癖" },
  { id: "genre:%E5%8A%A8%E7%94%BB", name: "动画" },
  { id: "genre:%E4%B8%BB%E8%A7%82%E6%80%A7", name: "主观性" },
  { id: "genre:AV%20OPEN%202015%20%E7%86%9F%E5%A5%B3%E9%83%A8%E9%97%A8", name: "AV OPEN 2015 熟女部门" },
  { id: "genre:AV%20OPEN%202015%20SM%20%E9%83%A8%E9%97%A8", name: "AV OPEN 2015 SM 部门" },
  { id: "genre:AV%20OPEN%202016%20%E6%81%8B%E7%89%A9%E9%83%A8%E9%97%A8", name: "AV OPEN 2016 恋物部门" },
  { id: "genre:%E5%A4%A9%E5%A0%82%E7%94%B5%E8%A7%86%E5%8F%B0", name: "天堂电视台" },
  { id: "genre:%E8%BF%AA%E5%8D%A1%E6%B1%80", name: "迪卡汀" },
  { id: "genre:%E6%95%B4%E6%B4%81%E7%9A%84", name: "整洁的" },
  { id: "genre:%E5%8D%97%E6%B8%8A", name: "南渊" },
  { id: "genre:%E5%98%B4%E9%87%8C%E5%B0%84%E7%B2%BE", name: "嘴里射精" },
  { id: "genre:%E8%AE%B0%E5%BD%95", name: "记录" },
  { id: "genre:AV%20OPEN%202015%20%E5%B0%91%E5%A5%B3%E9%83%A8%E9%97%A8", name: "AV OPEN 2015 少女部门" },
  { id: "genre:AV%20OPEN%202017%20%E5%B0%91%E5%A5%B3%E9%83%A8%E9%97%A8", name: "AV OPEN 2017 少女部门" },
  { id: "genre:%E8%88%94%E4%B9%B3%E5%A4%B4", name: "舔乳头" },
  { id: "genre:%E6%BC%94%E5%91%98", name: "演员" },
  { id: "genre:%E6%80%A7%E6%95%99%E8%82%B2", name: "性教育" },
  { id: "genre:%E5%8D%95%E7%8B%AC%E5%B7%A5%E4%BD%9C", name: "单独工作" },
  { id: "genre:%E8%90%9D%E8%8E%89", name: "萝莉" },
  { id: "genre:AV%20OPEN%202017%20%E4%BC%81%E5%88%92%E9%83%A8%E9%97%A8", name: "AV OPEN 2017 企划部门" },
  { id: "genre:AV%20OPEN%202017%20%E7%B4%A0%E4%BA%BA%E9%83%A8%E9%97%A8", name: "AV OPEN 2017 素人部门" },
  { id: "genre:%E4%B9%8C%E8%B4%BC", name: "乌贼" },
  { id: "genre:%E5%88%9D%E6%B5%A6", name: "初浦" },
  { id: "genre:%E4%B8%89%E5%8D%81%E5%B2%81", name: "三十岁" },
  { id: "genre:%E9%98%B4%E6%AF%9B", name: "阴毛" },
  { id: "genre:AV%20OPEN%202016%20%E4%BC%81%E5%88%92%E9%83%A8%E9%97%A8", name: "AV OPEN 2016 企划部门" },
  { id: "genre:AV%20OPEN%202016%20%E7%B4%A0%E4%BA%BA%E9%83%A8%E9%97%A8", name: "AV OPEN 2016 素人部门" },
  { id: "genre:AV%20OPEN%202017%20%E7%8B%82%E7%83%AD%E9%83%A8%E9%97%A8", name: "AV OPEN 2017 狂热部门" },
  { id: "genre:AV%20OPEN%202017%20%E7%86%9F%E5%A5%B3%E9%83%A8%E9%97%A8", name: "AV OPEN 2017 熟女部门" },
  { id: "genre:%E6%88%91%E6%9D%AF", name: "我杯" },
  { id: "genre:%E4%BA%A4%E5%BE%80", name: "交往" },
  { id: "genre:%E5%A6%BB%E5%AD%90", name: "妻子" },
  { id: "genre:%E9%95%BF%E7%94%B3", name: "长申" },
  { id: "genre:%E7%BE%8E%E4%B8%BD%E7%9A%84%E8%BA%AB%E4%BD%93", name: "美丽的身体" },
  { id: "genre:AV%20OPEN%202014%20%E8%B6%85%E9%87%8D%E9%87%8F%E7%BA%A7", name: "AV OPEN 2014 超重量级" },
  { id: "genre:AV%20OPEN%202016%20%E5%A5%B3%E4%BC%98%E9%83%A8%E9%97%A8", name: "AV OPEN 2016 女优部门" },
  { id: "genre:%E8%BD%A6%E7%AB%99%E4%BE%BF%E5%BD%93%EF%BC%88%E7%81%AB%E8%BD%A6%E7%AB%99%E4%BE%BF%E5%BD%93%E7%9B%92%EF%BC%89", name: "车站便当（火车站便当盒）" },
  { id: "genre:%E4%B8%80%E5%A4%A9%E7%9A%84%E6%8B%8D%E6%91%84", name: "一天的拍摄" },
  { id: "genre:%E5%A4%A7%E6%98%8E%E7%BB%8F%E9%94%80%E6%9C%89%E9%99%90%E5%85%AC%E5%8F%B8", name: "大明经销有限公司" },
  { id: "genre:%E8%B6%85%E8%BF%87%E5%B7%A5%E4%BD%9C%E6%97%B6%E9%97%B4%204%20%E5%B0%8F%E6%97%B6", name: "超过工作时间 4 小时" },
  { id: "genre:%E4%B8%8D%E6%B4%81", name: "不洁" },
  { id: "genre:%E5%8F%A3%E5%B0%84", name: "口射" },
  { id: "genre:%E5%B9%B4%E8%BD%BB%E7%9A%84", name: "年轻的" },
  { id: "genre:%E7%BE%8E%E4%B8%BD%E7%9A%84%E5%A5%B3%E5%AD%A9", name: "美丽的女孩" },
  { id: "genre:%E7%BB%91%E8%B5%B7%E6%9D%A5", name: "绑起来" },
  { id: "genre:%20%E5%AE%8C%E6%95%B4", name: "最佳 / 完整" },
  { id: "genre:%E5%85%AD%E5%8D%81", name: "六十" },
  { id: "genre:%E5%8E%9F%E5%A7%8B%E5%B0%84%E7%B2%BE", name: "原始射精" },
  { id: "genre:AV%20OPEN%202016%20%E9%87%8D%E5%8F%A3%E5%91%B3%E9%83%A8%E9%97%A8", name: "AV OPEN 2016 重口味部门" },
  { id: "genre:AV%20OPEN%202016%20%E7%86%9F%E5%A5%B3%E9%83%A8%E9%97%A8", name: "AV OPEN 2016 熟女部门" },
  { id: "genre:AV%20OPEN%202017%20%E6%81%8B%E7%89%A9%E9%83%A8%E9%97%A8", name: "AV OPEN 2017 恋物部门" },
  { id: "genre:AV%20OPEN%202017%20%E7%BA%AA%E5%BD%95%E7%89%87%E9%83%A8%E9%97%A8", name: "AV OPEN 2017 纪录片部门" },
  { id: "genre:4%20%E5%B0%8F%E6%97%B6%E6%88%96%E4%BB%A5%E4%B8%8A", name: "4 小时或以上" },
  { id: "genre:%E5%8F%97%E8%99%90%E7%8B%82", name: "受虐狂" },
  { id: "genre:%E9%87%91%E5%8F%91%E5%A5%B3%E9%83%8E", name: "金发女郎" },
  { id: "genre:%E4%B9%8C%E9%BE%9F", name: "乌龟" },
  { id: "genre:%E6%9C%80%E5%A5%BD%E7%9A%84", name: "最好的" },
  { id: "genre:%E7%8E%A9", name: "玩" },
  { id: "genre:%E4%B8%BB%E9%A2%98", name: "主题" },
  { id: "genre:AV%20OPEN%202015%20%E7%B4%A0%E4%BA%BA%E9%83%A8%E9%97%A8", name: "AV OPEN 2015 素人部门" },
  { id: "genre:AV%20OPEN%202016%20%E5%B0%91%E5%A5%B3%E9%83%A8%E9%97%A8", name: "AV OPEN 2016 少女部门" },
  { id: "genre:AV%20OPEN%202017%20%E6%88%8F%E5%89%A7%E9%83%A8%E9%97%A8", name: "AV OPEN 2017 戏剧部门" },
  { id: "genre:%E7%BE%8E%E4%B8%BD%E7%9A%84%E9%98%B4%E9%81%93", name: "美丽的阴道" },
  { id: "genre:%E6%83%85%E8%B6%A3%E6%9C%8D%E8%A3%85", name: "情趣服装" },
  { id: "genre:%E7%A7%91%E5%8A%A0%E5%B0%94", name: "科加尔" },
  { id: "genre:%E4%B8%B2%E7%83%A7", name: "串烧" },
  { id: "genre:%E7%BE%8E%E5%AE%B9%E5%92%8C%E6%8C%89%E6%91%A9", name: "美容和按摩" },
  { id: "genre:20%E5%A4%9A%E5%B2%81", name: "20多岁" },
  { id: "genre:%E5%86%9C%E6%9D%91", name: "农村" },
  { id: "genre:%E5%BC%B9%E5%B0%84", name: "弹射" },
  { id: "genre:%E7%88%B1%E6%83%85%E5%96%9C%E5%89%A7", name: "爱情喜剧" },
  { id: "genre:%E7%BA%B9%E8%BA%AB", name: "纹身" },
  { id: "genre:%E5%81%B7%E7%AA%A5%E7%99%96", name: "偷窥癖" },
  { id: "genre:%E5%B9%B2%E5%95%A5", name: "干啥" },
  { id: "genre:%E5%8F%98%E6%80%81", name: "变态" },
  { id: "genre:%E4%B8%80%E5%8D%8A", name: "一半" },
  { id: "genre:%E6%B7%B7%E4%B9%B1", name: "混乱" },
  { id: "genre:%E5%A4%A7%E9%B8%A1%E5%B7%B4", name: "大鸡巴" },
  { id: "genre:%20%E5%B0%8F%E5%9E%8B", name: "迷你 / 小型" },
  { id: "genre:%20%E7%AD%89%E7%AD%89%EF%BC%89", name: "年龄层（30岁 / 40岁 / 等等）" },
  { id: "genre:%E5%B9%BC%E7%A8%9A%E7%9A%84%E8%84%B8", name: "幼稚的脸" },
  { id: "genre:AV%20OPEN%202016%20%E7%BB%BC%E8%89%BA%E9%83%A8%E9%97%A8", name: "AV OPEN 2016 综艺部门" },
  { id: "genre:AV%20OPEN%202018%20%E6%81%8B%E7%89%A9%E9%83%A8%E9%97%A8", name: "AV OPEN 2018 恋物部门" },
  { id: "genre:AV%20OPEN%202018%20%E7%86%9F%E5%A5%B3%E9%83%A8%E9%97%A8", name: "AV OPEN 2018 熟女部门" },
  { id: "genre:%E9%A9%AC%E9%93%83%E8%96%AF", name: "马铃薯" },
  { id: "genre:%E8%80%81%E5%B8%88", name: "老师" },
  { id: "genre:Prestige%2020%20%E5%91%A8%E5%B9%B4%E7%89%B9%E5%88%AB%E9%A1%B9%E7%9B%AE", name: "Prestige 20 周年特别项目" },
  { id: "genre:%E5%81%B6%E5%83%8F%E5%92%8C%E5%90%8D%E4%BA%BA", name: "偶像和名人" },
  { id: "genre:%E5%B1%81%E8%82%A1", name: "屁股" },
  { id: "genre:%E6%B4%BE", name: "派" },
  { id: "genre:%E8%A1%A8%E9%9D%A2%E7%A7%AF", name: "表面积" },
  { id: "genre:%E6%AF%9B%E8%9A%81", name: "毛蚁" },
  { id: "genre:%20%E8%A2%AB%E6%AC%BA%E9%AA%97%E7%9A%84%E8%A1%8C%E4%B8%BA", name: "被欺骗 / 被欺骗的行为" },
  { id: "genre:%E8%80%BB%E8%BE%B1", name: "耻辱" },
  { id: "genre:%E7%BE%8E%E5%AE%B9%E9%99%A2%E5%8F%8A%E6%8C%89%E6%91%A9", name: "美容院及按摩" },
  { id: "genre:%E6%83%8A%E6%82%9A", name: "惊悚" },
  { id: "genre:%E7%A6%8F%E8%A2%8B", name: "福袋" },
  { id: "genre:%E5%8D%A1%E6%8B%89%E7%B1%B3%E7%94%B7%E6%80%A7%E5%92%8C%E5%A5%B3%E6%80%A7", name: "卡拉米男性和女性" },
  { id: "genre:%E5%A5%B3%E5%A3%AB", name: "女士" },
  { id: "genre:%E9%9E%8D", name: "鞍" },
  { id: "genre:%E6%97%A0%E9%99%90%E7%8E%B0%E5%AE%9E", name: "无限现实" },
  { id: "genre:%E5%85%B6%E4%BB%96%E6%81%8B%E6%83%85", name: "其他恋情" },
  { id: "genre:%E6%9E%AA%E8%A3%85", name: "枪装" },
  { id: "genre:%E9%95%BF%E7%9A%84", name: "长的" },
  { id: "genre:%E7%B2%BE%E5%BD%A9%E7%9A%84%E4%B8%80%E9%9B%86", name: "精彩的一集" },
  { id: "genre:%E7%8B%AC%E5%AE%B6%E7%9A%84", name: "独家的" },
  { id: "genre:%E5%B9%BC%E7%A8%9A%E7%9A%84", name: "幼稚的" },
  { id: "genre:%E8%82%A5%E7%9A%82%E5%9C%B0", name: "肥皂地" },
  { id: "genre:AV%20OPEN%202018%20%E4%BC%81%E5%88%92%E9%83%A8%E9%97%A8", name: "AV OPEN 2018 企划部门" },
  { id: "genre:AV%20OPEN%202018%20%E7%B4%A0%E4%BA%BA%E9%83%A8%E9%97%A8", name: "AV OPEN 2018 素人部门" },
  { id: "genre:%E4%B9%B3%E5%A4%B4", name: "乳头" },
  { id: "genre:50%E5%B9%B4%E4%BB%A3", name: "50年代" },
  { id: "genre:%E4%B8%80%E4%B8%AA%E7%BA%AF%E7%B2%B9%E7%9A%84%E5%8F%98%E6%80%81", name: "一个纯粹的变态" },
  { id: "genre:%E9%99%84%E8%B5%A0%20Mgs%20%E7%8B%AC%E6%9C%89%E7%9A%84%E9%A2%9D%E5%A4%96%E9%95%9C%E5%A4%B4", name: "附赠 Mgs 独有的额外镜头" },
  { id: "genre:%E4%BB%85%E9%99%90%E4%BA%8E%20DMM%20%E5%88%86%E5%8F%91", name: "仅限于 DMM 分发" },
  { id: "genre:%E7%9C%BC%E9%95%9C", name: "眼镜" },
  { id: "genre:%E5%8A%9E%E5%85%AC%E5%AE%A4", name: "办公室" },
  { id: "genre:%E4%B8%8D%E6%83%85%E6%84%BF", name: "不情愿" },
  { id: "genre:%E7%89%9B%E7%8A%8A", name: "牛犊" },
  { id: "genre:%E5%B8%B8%E8%AF%86", name: "常识" },
  { id: "genre:%E6%89%93%E6%89%8B%E6%9E%AA", name: "打手枪" },
  { id: "genre:%E5%8F%A6%E4%B8%80%E4%B8%AA%E6%89%8B%E6%8C%87", name: "另一个手指" },
  { id: "genre:%E6%9C%AA%E5%8F%91%E5%B8%83", name: "未发布" },
  { id: "genre:%E8%82%B2%E5%84%BF%E5%B7%A5%E4%BD%9C%E8%80%85", name: "育儿工作者" },
  { id: "genre:%E5%8F%97%E7%B2%BE", name: "受精" },
  { id: "genre:%E5%8E%86%E5%8F%B2%E5%89%A7", name: "历史剧" },
  { id: "genre:%E5%AE%B3%E7%BE%9E", name: "害羞" },
  { id: "genre:AV%20OPEN%202017%20%E9%87%8D%E5%8F%A3%E5%91%B3%E9%83%A8%E9%97%A8", name: "AV OPEN 2017 重口味部门" },
  { id: "genre:%E8%AE%A1%E5%88%92", name: "计划" },
  { id: "genre:%E5%A6%84%E6%83%B3%E9%9B%86%E5%9B%A2", name: "妄想集团" },
  { id: "genre:Yariman%20Gal%20%E5%A9%8A%E5%AD%90%EF%BC%81", name: "Yariman Gal 婊子！" },
  { id: "genre:%E7%94%A8%E8%83%B6%E6%B0%B4%E7%8B%82%E6%AC%A2%EF%BC%81%E6%88%91%E4%B8%BA%E5%A4%9A%E5%9C%BA%E6%AF%94%E8%B5%9B%E8%80%8C%E7%96%AF%E7%8B%82%EF%BC%81", name: "用胶水狂欢！我为多场比赛而疯狂！" },
  { id: "genre:%E6%80%A7%E6%84%9F%E7%9A%84%E5%B1%81%E8%82%A1", name: "性感的屁股" },
  { id: "genre:J%E6%9D%AF", name: "J杯" },
  { id: "genre:%E6%80%A7%E6%9C%8B%E5%8F%8B", name: "性朋友" },
  { id: "genre:%E5%BA%94%E5%8F%AC%E5%A5%B3%E9%83%8E", name: "应召女郎" },
  { id: "genre:%E4%B8%A4%E6%AC%A1%E8%BF%9E%E7%BB%AD%E5%B0%84%E7%B2%BE", name: "两次连续射精" },
  { id: "genre:%E7%AC%AC%E4%B8%80%E4%BA%BA%E7%A7%B0%E8%A7%86%E8%A7%92", name: "第一人称视角" },
  { id: "genre:%E4%B8%AA%E4%BA%BA%E5%B7%A5%E4%BD%9C", name: "个人工作" },
  { id: "genre:%E9%95%BF%E9%BC%BB", name: "长鼻" },
  { id: "genre:%E5%A4%A7%E4%B9%85%E4%BF%9D%E5%85%AC%E5%9B%AD", name: "大久保公园" },
  { id: "genre:%E7%9C%BC%E7%BD%A9", name: "眼罩" },
  { id: "genre:%E8%BF%87%E4%BA%8E%E6%95%8F%E6%84%9F", name: "过于敏感" },
  { id: "genre:%E7%BE%8E%E4%B8%BD%E7%9A%84%E8%83%B8%E9%83%A8", name: "美丽的胸部" },
  { id: "genre:%E7%89%B9%E4%BB%B7%E4%BC%98%E6%83%A0", name: "特价优惠" },
  { id: "genre:%E7%A5%9E%E5%9C%A3%E7%9A%84%E8%BA%AB%E4%BD%93", name: "神圣的身体" },
  { id: "genre:%E4%B8%87%E6%A0%BC%E9%87%8C%E5%8A%A0%E5%B8%8C", name: "万格里加希" },
  { id: "genre:%E8%89%B2%E6%83%85%E7%9A%84", name: "色情的" },
  { id: "genre:50%E5%B2%81", name: "50岁" },
  { id: "genre:%E4%BD%9C%E5%BC%8A", name: "作弊" },
  { id: "genre:%E6%AF%94%E5%9F%BA%E5%B0%BC", name: "比基尼" },
  { id: "genre:%E5%8F%91%E5%B1%95", name: "发展" },
  { id: "genre:%E6%99%BA%E8%83%BD%E6%89%8B%E6%9C%BA%E6%8E%A8%E8%8D%90%E5%8A%A8%E7%94%BB", name: "智能手机推荐动画" },
  { id: "genre:%E5%BE%B7%E9%87%8C%E8%B5%AB%E9%B2%81", name: "德里赫鲁" },
  { id: "genre:%E5%A4%A7%E7%BA%A640", name: "大约40" },
  { id: "genre:%E5%B9%B4%E8%BD%BB%E7%94%B7%E5%AD%90", name: "年轻男子" },
  { id: "genre:%E4%BB%85%E9%99%90%E8%BF%90%E9%80%81", name: "仅限运送" },
  { id: "genre:%E6%94%B6%E7%B4%A7", name: "收紧" },
  { id: "genre:%20%E7%BE%8E%E7%99%BD", name: "美丽肌肤 / 美白" },
  { id: "genre:%E8%A1%8C%E6%94%BF", name: "行政" },
  { id: "genre:%E7%A7%81%E4%BA%BA%E4%BF%A1%E4%BB%B6", name: "私人信件" },
  { id: "genre:%E6%8C%89%E6%91%A9%E5%99%A8", name: "按摩器" },
  { id: "genre:%E6%B7%B1%E5%96%89%E5%92%99", name: "深喉咙" },
  { id: "genre:%E5%9C%B0%E7%8B%B1%E4%B9%8B%E8%B7%AF", name: "地狱之路" },
  { id: "genre:%E5%90%8C%E6%80%A7%E4%B9%8B%E7%88%B1", name: "同性之爱" },
  { id: "genre:%E6%AD%8C%E8%88%9E%E4%BC%8E%E7%94%BA", name: "歌舞伎町" },
  { id: "genre:%E6%9E%81%E4%BD%B3%E7%9A%84%E7%81%B5%E6%95%8F%E5%BA%A6", name: "极佳的灵敏度" },
  { id: "genre:%E5%A5%B3%E4%BB%86%E8%A3%85", name: "女仆装" },
  { id: "genre:%E8%A7%92%E8%89%B2%E8%A7%92%E8%89%B2", name: "角色角色" },
  { id: "genre:%E5%8F%8C%E9%A9%AC%E5%B0%BE", name: "双马尾" },
  { id: "genre:%E6%B7%BB%E5%8A%A0", name: "添加" },
  { id: "genre:%E6%9E%81%E7%AB%AF%E9%A3%8E%E6%9A%B4%E6%BD%AE", name: "极端风暴潮" },
  { id: "genre:%E6%9E%81%E7%AB%AF", name: "极端" },
  { id: "genre:%E6%BC%82%E4%BA%AE%E7%9A%84%E7%8C%AB", name: "漂亮的猫" },
  { id: "genre:%E5%A5%B3%E7%89%9B%E4%BB%94", name: "女牛仔" },
  { id: "genre:%E6%89%93%E6%A1%A9%E4%BD%9C%E4%B8%9A%E9%AA%91%E4%B9%98%E5%A7%BF%E5%8A%BF", name: "打桩作业骑乘姿势" },
  { id: "genre:%E8%90%9D%E8%8E%89%E5%9E%8B", name: "萝莉型" },
  { id: "genre:%20%E5%8F%A3%E4%BA%A4", name: "打手枪 / 口交" },
  { id: "genre:%E5%A4%9A%E7%A7%8D%E7%9A%84", name: "多种的" },
  { id: "genre:%E4%BE%B5%E8%9A%80%E5%B8%A6", name: "侵蚀带" },
  { id: "genre:%E6%81%AD%E5%BF%97", name: "恭志" },
  { id: "genre:%E7%BE%8E%E7%99%BD%E8%82%8C%E8%82%A4", name: "美白肌肤" },
  { id: "genre:%E8%84%B8%E5%9D%90", name: "脸坐" },
  { id: "genre:%E9%82%BB%E5%B1%85", name: "邻居" },
  { id: "genre:%E8%BA%AB%E4%BD%93%E7%A9%BF%E7%8E%AF", name: "身体穿环" },
  { id: "genre:%E6%97%85%E9%A6%86", name: "旅馆" },
  { id: "genre:%E6%A3%92%E7%90%83%E6%8B%B3%E5%A4%B4", name: "棒球拳头" },
  { id: "genre:%E5%89%8D%E5%81%B6%E5%83%8F", name: "前偶像" },
  { id: "genre:M", name: "M" },
  { id: "genre:%E9%80%8F%E6%98%8E%E5%BA%A6", name: "透明度" },
  { id: "genre:%E6%8E%92%E5%B0%BF", name: "排尿" },
  { id: "genre:%E6%80%A7%E7%88%B1%E5%A7%BF%E5%8A%BF%EF%BC%88%E5%85%B6%E4%BB%96%EF%BC%89", name: "性爱姿势（其他）" },
  { id: "genre:%E5%B7%AE%E8%B7%9D", name: "差距" },
  { id: "genre:%E6%8F%92%E7%A7%91%E6%89%93%E8%AF%A8", name: "插科打诨" },
  { id: "genre:%E5%9C%B0%E9%9B%B7", name: "地雷" },
  { id: "genre:%E9%A5%AE%E9%85%92%E7%B4%AF%E7%A7%AF", name: "饮酒累积" },
  { id: "genre:%E6%8A%96%E9%9F%B3", name: "抖音" },
  { id: "genre:%E6%9C%AC%E5%A6%82", name: "本如" },
  { id: "genre:%E5%AE%8C%E5%85%A8%E5%83%8F", name: "完全像" },
  { id: "genre:M_%E6%98%AF", name: "M_是" },
  { id: "genre:%E6%BA%85", name: "溅" },
  { id: "genre:%20%E5%A6%BB%E5%AD%90%E5%92%8C%E5%AD%A9%E5%AD%90", name: "新女儿 / 妻子和孩子" },
  { id: "genre:%20NTR", name: "大发帽子 / NTR" },
  { id: "genre:%E5%A5%B3%E5%AD%A6%E7%94%9F", name: "女学生" },
  { id: "genre:%E5%90%8C%E6%80%A7%E4%B9%8B%E5%90%BB", name: "同性之吻" },
  { id: "genre:%E7%94%B5%E6%9C%BA", name: "电机" },
  { id: "genre:%E6%B2%A1%E6%9C%89%E8%8E%AB", name: "没有莫" },
  { id: "genre:%E9%85%B7%E5%88%91", name: "酷刑" },
  { id: "genre:%E8%82%89%E4%BD%93%E6%84%9F%E8%A7%89", name: "肉体感觉" },
  { id: "genre:%E4%B9%B3%E6%88%BF%E6%8C%89%E6%91%A9", name: "乳房按摩" },
  { id: "genre:%E9%99%84%E8%B5%A0%20Mgs%20%E4%B8%93%E7%94%A8%E7%9A%84%E9%A2%9D%E5%A4%96%E9%95%9C%E5%A4%B4", name: "附赠 Mgs 专用的额外镜头" },
  { id: "genre:%E6%A3%89%E8%8A%B1%E7%B3%96%E8%BA%AB%E4%BD%93", name: "棉花糖身体" },
  { id: "genre:%E5%8F%8D%E5%90%91%E9%AA%91%E4%B9%98%E5%BC%8F", name: "反向骑乘式" },
  { id: "genre:21%E5%B2%81", name: "21岁" },
  { id: "genre:%E5%AE%B3%E7%BE%9E%E7%9A%84%E4%BA%BA", name: "害羞的人" },
  { id: "genre:%E6%81%8B%E8%B6%B3%E7%99%96", name: "恋足癖" },
  { id: "genre:%E7%A6%81%E5%BF%8C", name: "禁忌" },
  { id: "genre:%E8%99%90%E5%BE%85%E7%8B%82", name: "虐待狂" },
  { id: "genre:%E6%B1%87%E7%BC%96", name: "汇编" },
  { id: "genre:%E6%B0%B8%E8%BF%9C%E4%BF%9D%E5%AD%98", name: "永远保存" },
  { id: "genre:%E6%88%8F%E6%9C%8D", name: "戏服" },
  { id: "genre:%E8%B5%B7%E6%BA%90", name: "起源" },
  { id: "genre:2%E6%AC%A1%E5%8F%91%E5%B0%84", name: "2次发射" },
  { id: "genre:%E7%94%9F%E9%A9%AC%E5%BA%93%E9%B2%81", name: "生马库鲁" },
  { id: "genre:%E4%B8%A5%E8%82%83%E7%9A%84", name: "严肃的" },
  { id: "genre:%E5%85%B3%E8%A5%BF%E6%96%B9%E8%A8%80", name: "关西方言" },
  { id: "genre:%E5%94%BE%E6%B6%B2", name: "唾液" },
  { id: "genre:%E8%A1%A5%E4%B9%A0%E7%8F%AD%E8%80%81%E5%B8%88", name: "补习班老师" },
  { id: "genre:%E5%B0%8F%E5%B0%8F%E5%85%B5", name: "小小兵" },
  { id: "genre:%E5%A4%84%E5%A5%B3%E7%9A%84%E4%B8%9C%E8%A5%BF", name: "处女的东西" },
  { id: "genre:%E5%8F%8CV%E5%AD%97%E6%A0%87%E5%BF%97", name: "双V字标志" },
  { id: "genre:%E8%B4%B4%E6%96%87", name: "贴文" },
  { id: "genre:%E6%8D%B7%E5%BE%84", name: "捷径" },
  { id: "genre:%E6%B4%97%E5%89%82", name: "洗剂" },
  { id: "genre:%E6%B7%B7%E8%9B%8B", name: "混蛋" },
  { id: "genre:%E5%96%98%E6%81%AF%E4%B8%8E%E5%9B%9B%E6%95%A3%E5%A5%94%E9%80%83", name: "喘息与四散奔逃" },
  { id: "genre:%E8%88%94%E7%9D%BE%E4%B8%B8", name: "舔睾丸" },
  { id: "genre:%E5%A4%9A%E4%BA%A7%E5%A6%87", name: "多产妇" },
  { id: "genre:%E5%8D%96%E6%B7%AB", name: "卖淫" },
  { id: "genre:%E6%88%90%E7%86%9F%E7%9A%84%E7%BE%8E", name: "成熟的美" },
  { id: "genre:%E5%85%A8%E8%BA%AB%E6%B8%94%E7%BD%91%E8%A2%9C", name: "全身渔网袜" },
  { id: "genre:%E7%BB%BC%E5%90%88", name: "综合" },
  { id: "genre:%E5%8F%8C%E9%87%8D%E5%8F%A3%E4%BA%A4", name: "双重口交" },
  { id: "genre:%E9%92%99", name: "钙" },
  { id: "genre:%E4%B8%9A%E9%A6%80", name: "业馀" },
  { id: "genre:%E6%91%87%E6%99%83", name: "摇晃" },
  { id: "genre:%E6%8E%92%E5%B0%BF%E5%92%8C%E5%A4%B1%E7%A6%81", name: "排尿和失禁" },
  { id: "genre:%E8%82%8C%E8%82%89%E4%BA%A7%E4%B8%9A", name: "肌肉产业" },
  { id: "genre:%E5%92%8C%E6%9C%8D%E5%92%8C%E6%B5%B4%E8%A1%A3", name: "和服和浴衣" },
  { id: "genre:%E7%A9%BA%E5%A7%90%E5%92%8C%E7%A9%BA%E6%9C%8D%E5%91%98", name: "空姐和空服员" },
  { id: "genre:%E5%B1%95%E8%A7%88", name: "展览" },
  { id: "genre:%E5%8F%8C%E9%87%8D%E7%A9%BF%E9%80%8F", name: "双重穿透" },
  { id: "genre:%E9%9D%9E%E8%A3%B8%E9%9C%B2", name: "非裸露" },
  { id: "genre:%E6%88%91%E4%BB%AC%E8%B5%B0%E5%90%A7", name: "我们走吧" },
  { id: "genre:%E9%87%8D%E5%A4%8D", name: "重复" },
  { id: "genre:%E5%81%B6%E5%83%8F%E7%AE%A1%E7%90%86%E8%80%85", name: "偶像管理者" },
  { id: "genre:C%E7%BD%A9%E6%9D%AF", name: "C罩杯" },
  { id: "genre:%E6%96%B0%E5%8D%8A", name: "新半" },
  { id: "genre:%E9%98%B4%E8%92%82%E5%90%B8%E5%90%AE", name: "阴蒂吸吮" },
  { id: "genre:%E8%8A%BD%E5%BA%84", name: "芽庄" },
  { id: "genre:%E9%AB%98%E7%81%B5%E6%95%8F%E5%BA%A6", name: "高灵敏度" },
  { id: "genre:%E6%B1%97", name: "汗" },
  { id: "genre:%E6%B5%81%E4%BA%A7", name: "流产" },
  { id: "genre:%E8%B6%85%E7%BA%A7%E6%9D%B0%E4%BD%9C", name: "超级杰作" },
  { id: "genre:%E6%8D%B7%E5%85%8B%E5%85%B1%E5%92%8C%E5%9B%BD", name: "捷克共和国" },
  { id: "genre:%20%E9%A3%8E%E6%A0%BC%E5%BE%88%E6%A3%92", name: "驾驶体验 / 风格很棒" },
  { id: "genre:%E9%80%89%E7%BE%8E%E6%AF%94%E8%B5%9B", name: "选美比赛" },
  { id: "genre:%E8%88%8C%E5%A4%B4", name: "舌头" },
  { id: "genre:%E8%A5%BF%E9%83%A8%E7%8E%89%E7%B1%B3%E5%8F%8A%E8%BF%9B%E5%8F%A3", name: "西部玉米及进口" },
  { id: "genre:%E5%8F%B0%E6%B9%BE", name: "台湾" },
  { id: "genre:%E8%BF%87%E5%8E%BB%201", name: "过去 1" },
  { id: "genre:%E4%B9%90%E5%9B%A2", name: "乐团" },
  { id: "genre:%E5%AE%9D%E8%97%8F", name: "宝藏" },
  { id: "genre:%E6%A8%A1%E5%9E%8B%E4%BA%BA%E7%89%A9", name: "模型人物" },
  { id: "genre:%E5%A4%A7%E9%87%8F%E5%96%B7%E5%B0%84", name: "大量喷射" },
  { id: "genre:%E6%99%92%E4%BC%A4%E7%97%95%E8%BF%B9", name: "晒伤痕迹" },
  { id: "genre:22%E5%B2%81", name: "22岁" },
  { id: "genre:%E5%90%8C%E4%BA%BA%E5%BF%97", name: "同人志" },
  { id: "genre:%E4%B9%B3%E5%A4%B4%E9%85%B7%E5%88%91", name: "乳头酷刑" },
  { id: "genre:%20%E5%AD%A9%E5%AD%90%E6%B0%94%E7%9A%84%E5%A4%96%E8%A1%A8", name: "L** / 孩子气的外表" },
  { id: "genre:%20%E6%89%93%E6%A1%A9%E6%9C%BA%E4%BD%8D%E7%BD%AE", name: "芒古里 / 打桩机位置" },
  { id: "genre:%20%E5%B0%8F%E4%BE%BF", name: "尿尿 / 小便" },
  { id: "genre:%E8%A3%B8%E4%BD%93%E5%9B%B4%E8%A3%99", name: "裸体围裙" },
  { id: "genre:%20%E5%85%BB%E5%A5%B3", name: "女儿 / 养女" },
  { id: "genre:%E6%89%80%E6%9C%89%E5%A5%B3%E6%80%A7%E8%A1%A8%E6%BC%94%E8%80%85%E5%9D%87%E5%B9%B4%E6%BB%A118%E5%B2%81%E3%80%82", name: "所有女性表演者均年满18岁。" },
  { id: "genre:%E4%B8%8D%E9%81%93%E5%BE%B7", name: "不道德" },
  { id: "genre:%E5%B0%8F%E5%A7%90", name: "小姐" },
  { id: "genre:%E5%85%89%E5%A4%A9%E5%8C%96%E6%97%A5%E4%B9%8B%E4%B8%8B", name: "光天化日之下" },
  { id: "genre:%E7%A6%8F%E4%BB%93", name: "福仓" },
  { id: "genre:%E6%B4%97%E6%89%8B%E9%97%B4", name: "洗手间" },
  { id: "genre:%E9%BA%BB%E5%B0%86", name: "麻将" },
  { id: "genre:%E6%B5%B8%E9%80%8F", name: "浸透" },
  { id: "genre:%E6%83%B3%E6%89%BE%E4%B8%AA%E7%94%B7%E6%9C%8B%E5%8F%8B", name: "想找个男朋友" },
  { id: "genre:%E8%8A%B1%E5%9B%AD", name: "花园" },
  { id: "genre:%E5%85%A8%E8%BA%AB%E6%95%8F%E6%84%9F", name: "全身敏感" },
  { id: "genre:%E6%8B%89%E7%BB%B3", name: "拉绳" },
  { id: "genre:%E7%BE%8E%E4%B8%BD%E7%9A%84", name: "美丽的" },
  { id: "genre:%E7%94%B7%E5%AD%A9%E6%B0%94", name: "男孩气" },
  { id: "genre:%E6%9E%81%E7%AA%84%E7%9A%84%E9%98%B4%E9%81%93", name: "极窄的阴道" },
  { id: "genre:%E9%98%B4%E5%94%87", name: "阴唇" },
  { id: "genre:%E8%BF%91%E8%B7%9D%E7%A6%BB", name: "近距离" },
  { id: "genre:%E6%80%A7%E6%AC%B2%E6%97%BA%E7%9B%9B", name: "性欲旺盛" },
  { id: "genre:149%E5%8E%98%E7%B1%B3", name: "149厘米" },
  { id: "genre:%E6%B8%85%E6%B4%81", name: "清洁" },
  { id: "genre:%E5%A4%A7%E9%98%B4%E8%8C%8E", name: "大阴茎" },
  { id: "genre:%E8%87%AA%E7%84%B6%E5%8F%91%E5%9E%8B", name: "自然发型" },
  { id: "genre:%E6%A0%BC%E7%BD%97%E6%9B%BC", name: "格罗曼" },
  { id: "genre:%E4%B8%80%E8%A1%8C", name: "一行" },
  { id: "genre:%E6%B5%B4%E5%AE%A4", name: "浴室" },
  { id: "genre:%E5%A4%96%E5%87%BA", name: "外出" },
  { id: "genre:%E5%90%8C%E4%BA%BAAV", name: "同人AV" },
  { id: "genre:%E9%A5%AE%E9%85%92%E8%81%9A%E4%BC%9A", name: "饮酒聚会" },
  { id: "genre:%E7%89%B9%E5%86%99", name: "特写" },
  { id: "genre:%E7%AC%AC%E4%BA%8C%E8%BD%AE", name: "第二轮" },
  { id: "genre:%E7%88%B1", name: "爱" },
  { id: "genre:%E6%88%90%E4%BA%BA", name: "成人" },
  { id: "genre:%E6%95%B4%E6%B4%81", name: "整洁" },
  { id: "genre:%E5%B9%BF%E5%91%8A%E9%94%80%E5%94%AE", name: "广告销售" },
  { id: "genre:%E8%A7%92%E8%89%B2%E6%89%AE%E6%BC%94%E8%80%85", name: "角色扮演者" },
  { id: "genre:%E5%A4%96%E5%9B%BD", name: "外国" },
  { id: "genre:%E7%AC%AC%E4%B8%80%E4%B8%AA%E6%B5%81%E6%98%9F", name: "第一个流星" },
  { id: "genre:%E5%96%B7%E6%B3%89", name: "喷泉" },
  { id: "genre:%E5%90%AC%E8%AF%9D", name: "听话" },
  { id: "genre:%E6%94%B6%E9%9B%86", name: "收集" },
  { id: "genre:%E6%80%A7%E5%90%B8%E5%BC%95%E5%8A%9B", name: "性吸引力" },
  { id: "genre:%E6%8A%A4%E7%90%86", name: "护理" },
  { id: "genre:%E9%B2%8D%E4%BC%AF", name: "鲍伯" },
  { id: "genre:%E9%82%A3%E5%BE%88%E7%B3%9F%E7%B3%95%E3%80%82", name: "那很糟糕。" },
  { id: "genre:%E5%A4%A9%E7%84%B6J%E6%9D%AF", name: "天然J杯" },
  { id: "genre:%E6%9E%81%E5%85%B7%E9%AD%85%E5%8A%9B", name: "极具魅力" },
  { id: "genre:%E5%BA%B8%E4%BF%97", name: "庸俗" },
  { id: "genre:M%E5%9E%8B%E8%85%BF%E9%83%A8%E4%BC%B8%E5%B1%95", name: "M型腿部伸展" },
  { id: "genre:%E7%BE%9E%E8%BE%B1%E6%80%A7%E7%9A%84%E8%89%B2%E6%83%85", name: "羞辱性的色情" },
  { id: "genre:%E5%8E%9A%E7%9A%84", name: "厚的" },
  { id: "genre:%E7%9C%9F%E6%AD%A3%E7%9A%84%E5%81%B6%E5%83%8F", name: "真正的偶像" },
  { id: "genre:%E5%BA%9F%E5%A2%9F", name: "废墟" },
  { id: "genre:%E9%99%88%E9%87%91%E5%88%9A", name: "陈金刚" },
  { id: "genre:%E8%91%97%E5%90%8D%E5%A5%B3%E6%BC%94%E5%91%98", name: "著名女演员" },
  { id: "genre:%E5%8F%8D%E5%90%91%E6%80%A7%E9%AA%9A%E6%89%B0", name: "反向性骚扰" },
  { id: "genre:%E4%B8%AA%E4%BA%BA%E7%94%B5%E8%84%91", name: "个人电脑" },
  { id: "genre:%E8%92%B2%E5%9B%A2", name: "蒲团" },
  { id: "genre:%E7%BE%8E%E7%94%B2%E5%B8%88", name: "美甲师" },
  { id: "genre:%20%E7%A8%9A%E5%AB%A9%E8%84%B8", name: "婴儿脸 / 稚嫩脸" },
  { id: "genre:SOD%2030%E5%91%A8%E5%B9%B4%E5%BA%86%E5%85%B8%EF%BC%8C%E5%85%A8%E5%9C%BA4%E6%8A%98%EF%BC%81", name: "SOD 30周年庆典，全场4折！" },
  { id: "genre:%E7%84%B0%E7%81%AB", name: "焰火" },
  { id: "genre:%E8%8A%82%E5%BA%86", name: "节庆" },
  { id: "genre:%E9%AB%98%E9%80%9F%E5%A5%B3%E7%89%9B%E4%BB%94%E5%BC%8F", name: "高速女牛仔式" },
  { id: "genre:%E9%80%8F%E8%A7%86%E8%A3%85", name: "透视装" },
  { id: "genre:%E9%87%8D%E5%88%B6%E7%89%88", name: "重制版" },
  { id: "genre:%E4%B8%BB%E8%A7%82%E8%A7%86%E8%A7%92%E7%9B%B8%E6%9C%BA", name: "主观视角相机" },
  { id: "genre:%E7%A8%80%E6%9C%89%E5%BA%A6", name: "稀有度" },
  { id: "genre:%E5%A4%B4%E5%8F%91", name: "头发" },
  { id: "genre:%E5%8F%B6%E6%9C%88%E7%BE%8E%E9%9F%B3", name: "叶月美音" },
  { id: "genre:%E9%98%85%E8%AF%BB%E5%99%A8%E6%A8%A1%E5%9E%8B", name: "阅读器模型" },
  { id: "genre:%E7%BD%97%E5%9C%88%E8%85%BF", name: "罗圈腿" },
  { id: "genre:%E5%B0%84%E7%B2%BE", name: "射精" },
  { id: "genre:%E6%B8%85%E6%B4%81%E9%98%B4%E9%83%A8", name: "清洁阴部" },
  { id: "genre:%E6%AF%9B%E8%8C%B8%E8%8C%B8", name: "毛茸茸" },
  { id: "genre:%E5%96%9D%E5%8F%A3%E6%B0%B4", name: "喝口水" },
  { id: "genre:%E8%A8%80%E8%AF%AD%E6%8C%87%E8%B4%A3", name: "言语指责" },
  { id: "genre:%E5%A5%B3%E4%B8%BB%E4%BA%BA", name: "女主人" },
  { id: "genre:%E8%83%B8%E9%83%A8", name: "胸部" },
  { id: "genre:%E9%BB%91%E6%9A%97%E7%B3%BB%E7%BB%9F", name: "黑暗系统" },
  { id: "genre:%E6%81%8B%E7%88%B1%E5%85%B3%E7%B3%BB", name: "恋爱关系" },
  { id: "genre:%E7%A6%81%E9%97%AD", name: "禁闭" },
  { id: "genre:%E6%8B%96%E6%9D%BF", name: "拖板" },
  { id: "genre:50%E5%88%86%E9%92%9F", name: "50分钟" },
  { id: "genre:%E7%96%AF%E7%8B%82", name: "疯狂" },
  { id: "genre:%E5%A5%B3%E6%80%A7%E4%B8%BB%E8%A7%92", name: "女性主角" },
  { id: "genre:%E7%8B%97%E5%A6%88%E5%A6%88", name: "狗妈妈" },
  { id: "genre:%E8%80%81%E5%A6%BB%E5%92%8C%E5%84%BF%E5%AD%90", name: "老妻和儿子" },
  { id: "genre:%20%E5%AE%9E%E9%AA%8C%E5%AE%A4", name: "诊所 / 实验室" },
  { id: "genre:%E4%B9%B3%E5%8C%96%E6%B2%B9", name: "乳化油" },
  { id: "genre:%E4%BA%BA%E7%B1%BB%E6%80%AA%E7%89%A9", name: "人类怪物" },
  { id: "genre:%E5%87%BA%E6%B1%97%E7%9A%84", name: "出汗的" },
  { id: "genre:%E4%BC%9A%E8%AE%AE", name: "会议" },
  { id: "genre:%E6%B0%B4%E6%89%8B%E8%A1%A3%E6%9C%8D", name: "水手衣服" },
  { id: "genre:%E5%8D%AB%E7%94%9F%E4%BF%9D%E5%81%A5", name: "卫生保健" },
  { id: "genre:%20%E5%B0%8F", name: "迷宫 / 小" },
  { id: "genre:%E7%B1%B3%E4%BA%BA", name: "米人" },
  { id: "genre:%E8%BF%B7%E5%BD%A9%EF%BC%8C%E9%98%B3%E5%88%9A%E7%9A%84%E5%A5%B3%E4%BA%BA", name: "迷彩，阳刚的女人" },
  { id: "genre:%E6%BC%82%E7%99%BD%E6%96%91%E7%82%B9", name: "漂白斑点" },
  { id: "genre:%E8%A3%B8%E4%BD%93%E8%A1%A3%E6%9C%8D", name: "裸体衣服" },
  { id: "genre:%E8%BF%9E%E7%BB%AD%E5%A4%96%E5%A5%97", name: "连续外套" },
  { id: "genre:%E5%B0%8F%E7%9A%84", name: "小的" },
  { id: "genre:%E9%AD%94%E9%AC%BC", name: "魔鬼" },
  { id: "genre:%E5%BE%88%E5%A4%9A%E6%95%85%E4%BA%8B", name: "很多故事" },
  { id: "genre:%E8%AF%B7%E8%AE%B2", name: "请讲" },
  { id: "genre:%E5%BA%A6%E5%81%87%E6%9D%91%E8%AE%BE%E5%A4%87", name: "度假村设备" },
  { id: "genre:%E5%BE%B7%E6%91%84", name: "德摄" },
  { id: "genre:%E6%94%BE%E5%B1%81%E7%9A%84%E7%88%B1", name: "放屁的爱" },
  { id: "genre:%E5%AE%9E%E9%AA%8C%E7%BA%AF%E7%99%BD", name: "实验纯白" },
  { id: "genre:%E8%BD%AC%E6%95%B0", name: "转数" },
  { id: "genre:%E7%88%B1%E8%BD%A6", name: "爱车" },
  { id: "genre:%E7%AE%A1%E7%90%86%E5%91%98%E6%8E%A8%E8%8D%90%E4%BD%9C%E5%93%81", name: "管理员推荐作品" },
  { id: "genre:%20%E5%92%8C%E6%9C%8D", name: "浴衣 / 和服" },
  { id: "genre:%E6%A8%A1%E5%9E%8B%E7%B3%BB%E7%BB%9F", name: "模型系统" },
  { id: "genre:%E5%8C%85%E6%8B%AC%E4%BB%85%E5%9C%A8%20MGS%20%E6%8F%90%E4%BE%9B%E7%9A%84%E5%A5%96%E5%8A%B1%E7%89%87%E6%AE%B5", name: "包括仅在 MGS 提供的奖励片段" },
  { id: "genre:%E5%8E%9F%E5%A7%8B%E6%8C%96%E6%8E%98", name: "原始挖掘" },
  { id: "genre:%E5%8D%A1%E6%8B%89%E7%B1%B3", name: "卡拉米" },
  { id: "genre:%E5%AD%A6%E6%A0%A1%E8%80%81%E5%B8%88", name: "学校老师" },
  { id: "genre:%E9%9D%92%E5%B0%91%E5%B9%B4%EF%BC%8818%20%E5%B2%81%E4%BB%A5%E4%B8%8A%EF%BC%89", name: "青少年（18 岁以上）" },
  { id: "genre:%E7%BE%8E%E4%B8%BD%E8%82%8C%E8%82%A4%E5%92%8C%E7%BE%8E%E7%99%BD", name: "美丽肌肤和美白" },
  { id: "genre:%E5%BE%AE", name: "微" },
  { id: "genre:%E5%AD%A6%E6%A0%A1%E6%88%8F%E5%89%A7", name: "学校戏剧" },
  { id: "genre:%E6%80%A7%E4%BA%A4%E6%98%93", name: "性交易" },
  { id: "genre:%E4%B8%BA%E4%BA%86%E4%BA%8B%E4%B8%9A%E8%80%8C%E7%BB%93%E5%A9%9A", name: "为了事业而结婚" },
  { id: "genre:%E8%AE%AD%E7%BB%83", name: "训练" },
  { id: "genre:%20%E8%A2%AB%E6%88%B4%E7%BB%BF%E5%B8%BD", name: "戴绿帽 / 被戴绿帽" },
  { id: "genre:%E4%B8%80%E5%A5%9710%E4%B8%AA", name: "一套10个" },
  { id: "genre:%E5%86%85%E9%83%A8", name: "内部" },
  { id: "genre:%E4%BD%93%E6%A3%80", name: "体检" },
  { id: "genre:%E5%89%8D%E8%BF%90%E5%8A%A8%E5%91%98%E5%B8%8C%E6%9C%9B", name: "前运动员希望" },
  { id: "genre:%E8%87%B3%E5%B0%8A%E9%A3%8E%E6%A0%BC", name: "至尊风格" },
  { id: "genre:%E6%9C%80%E4%BD%B3%E4%BC%98%E6%83%A0", name: "最佳优惠" },
  { id: "genre:%E5%88%B6%E4%BD%9C", name: "制作" },
  { id: "genre:%E5%B0%BB%E8%B0%91", name: "尻谑" },
  { id: "genre:%E5%90%8D%E4%BA%BA%E5%A0%82%E6%88%90%E5%91%98", name: "名人堂成员" },
  { id: "genre:%E6%88%91%E4%B8%8D%E7%A9%BF%E8%A3%A4%E5%AD%90%E3%80%82", name: "我不穿裤子。" },
  { id: "genre:%E7%A9%BF%E8%91%97%E8%A1%A3%E6%9C%8D%E5%81%9A%E7%88%B1", name: "穿著衣服做爱" },
  { id: "genre:%E4%B8%9A%E9%A6%80%E6%90%AD%E8%AE%AA", name: "业馀搭讪" },
  { id: "genre:%E8%99%BE%E6%8B%B1", name: "虾拱" },
  { id: "genre:%E5%BE%81%E6%9C%8D%E4%B9%8B%E7%8E%8B", name: "征服之王" },
  { id: "genre:%E5%8D%97%E6%B3%A2%E5%A4%A7%E5%B8%88", name: "南波大师" },
  { id: "genre:%E5%8F%97%E6%AC%A2%E8%BF%8E%E7%9A%84%E4%BA%BA", name: "受欢迎的人" },
  { id: "genre:%E9%A1%B6%E7%BA%A7%E8%A7%84%E6%A0%BC", name: "顶级规格" },
  { id: "genre:%E7%8B%90%E8%88%9E", name: "狐舞" },
  { id: "genre:%E8%80%81%E5%B9%B4", name: "老年" },
  { id: "genre:%E5%B7%B4", name: "巴" },
  { id: "genre:%E5%B9%B4%E9%BE%84%E5%B7%AE%E5%BC%82", name: "年龄差异" },
  { id: "genre:%E6%B6%88%E5%8C%96", name: "消化" },
  { id: "genre:%E4%B8%8D%E5%8A%A8%E7%82%B9", name: "不动点" },
  { id: "genre:%E6%BD%98%E5%A5%87%E6%8B%89", name: "潘奇拉" },
  { id: "genre:29%E5%B2%81", name: "29岁" },
  { id: "genre:%E4%BC%98%E7%A7%80%E5%AD%A6%E7%94%9F", name: "优秀学生" },
  { id: "genre:%E8%8B%8F%E7%8E%9B%E5%A1%94%EF%BC%88%E9%9D%9E%E7%A9%BF%E9%80%8F%E6%80%A7%EF%BC%89", name: "苏玛塔（非穿透性）" },
  { id: "genre:%E5%8F%97%E5%88%B0%E6%8E%A8%E5%B4%87%E7%9A%84", name: "受到推崇的" },
  { id: "genre:%E9%9D%9E%E5%8D%96%E5%93%81", name: "非卖品" },
  { id: "genre:%E4%BB%85%E9%99%90%E4%BB%8A%E5%A4%A9", name: "仅限今天" },
  { id: "genre:%E5%B7%B2%E5%88%A0%E9%99%A4", name: "已删除" },
  { id: "genre:%E7%94%B7%E4%BA%BA%E6%94%BE%E5%B1%81", name: "男人放屁" },
  { id: "genre:%20%E9%98%B4%E6%AF%9B", name: "头发 / 阴毛" },
  { id: "genre:%E5%A4%96%E5%8D%96", name: "外卖" },
  { id: "genre:%E7%94%B7%E7%94%9F", name: "男生" },
  { id: "genre:%E5%9C%A3%E8%AF%9E%E8%80%81%E5%85%AC%E5%85%AC", name: "圣诞老公公" },
  { id: "genre:%E6%95%B0%E9%87%8F%E6%9C%89%E9%99%90", name: "数量有限" },
  { id: "genre:%E6%80%BB%E5%85%B1%E5%B0%84%E7%B2%BE3%E6%AC%A1", name: "总共射精3次" },
  { id: "genre:%E6%9C%AA%E5%8F%91%E5%B8%83%EF%BC%8C%E5%A5%B3%E7%89%9B%E4%BB%94%E5%BC%8F%EF%BC%8C%E4%BD%93%E5%86%85%E5%B0%84%E7%B2%BE", name: "未发布，女牛仔式，体内射精" },
  { id: "genre:%E6%9C%8D%E5%8A%A1", name: "服务" },
  { id: "genre:%E6%88%91%E5%96%9C%E6%AC%A2%E5%8F%A3%E4%BA%A4", name: "我喜欢口交" },
  { id: "genre:%E7%B4%8A%E4%B9%B1", name: "紊乱" },
  { id: "genre:%E5%8F%AF%E7%88%B1%E7%9A%84%E8%84%B8", name: "可爱的脸" },
  { id: "genre:%E8%A2%AB%E5%AE%A0%E5%9D%8F%E4%BA%86", name: "被宠坏了" },
  { id: "genre:%E8%87%AA%E7%A7%81%E8%87%AA%E5%88%A9", name: "自私自利" },
  { id: "genre:%E6%8E%A5%E5%8F%97", name: "接受" },
  { id: "genre:4%E6%AC%A1%E5%B0%84%E7%B2%BE", name: "4次射精" },
  { id: "genre:%E6%BD%9C%E6%B0%B4", name: "潜水" },
  { id: "genre:%E6%99%92%E6%88%90%E5%8F%A4%E9%93%9C%E8%89%B2%E7%9A%84%E7%BE%8E%E4%B8%BD%E8%BA%AB%E8%BA%AF", name: "晒成古铜色的美丽身躯" },
  { id: "genre:%E5%BF%83%E6%83%85%E4%B8%8D%E9%94%99", name: "心情不错" },
  { id: "genre:%E6%89%98%E6%AF%94%E7%A7%91", name: "托比科" },
  { id: "genre:%E7%BE%9E%E8%BE%B1%E6%B8%B8%E6%88%8F", name: "羞辱游戏" },
  { id: "genre:%E5%A4%A7%E4%B9%B3", name: "大乳" },
  { id: "genre:%E5%8F%AF%E7%88%B1%E7%9A%84%E5%A3%B0%E9%9F%B3", name: "可爱的声音" },
  { id: "genre:%E5%A4%A7%E4%B9%B3%E6%99%95", name: "大乳晕" },
  { id: "genre:%E6%92%A4%E9%94%80", name: "撤销" },
  { id: "genre:%E5%BE%AE%E7%AC%91", name: "微笑" },
  { id: "genre:%E9%95%BF%E8%85%BF", name: "长腿" },
  { id: "genre:%E5%A3%B0%E4%B9%90", name: "声乐" },
  { id: "genre:%E6%BD%9C%E6%9C%9B%E9%95%9C", name: "潜望镜" },
  { id: "genre:%E5%AD%A6%E5%91%98", name: "学员" },
  { id: "genre:%E6%8C%96%E6%8E%98", name: "挖掘" },
  { id: "genre:%E9%92%A2%E7%90%B4%E8%80%81%E5%B8%88", name: "钢琴老师" },
  { id: "genre:%E9%97%AA%E4%BA%AE%E7%9A%84", name: "闪亮的" },
  { id: "genre:4K60P", name: "4K60P" },
  { id: "genre:%E4%B8%93%E4%B8%9A%E5%93%81%E8%B4%A8", name: "专业品质" },
  { id: "genre:%E6%88%B7%E5%A4%96%E6%B8%B8%E6%88%8F", name: "户外游戏" },
  { id: "genre:%E9%80%9F%E7%A9%BF%E8%A3%A4", name: "速穿裤" },
  { id: "genre:%E7%9C%9F%E6%98%AF%E4%B8%AA%E4%B8%9A%E9%A6%80%E7%88%B1%E5%A5%BD%E8%80%85", name: "真是个业馀爱好者" },
  { id: "genre:%E4%BA%92%E7%9B%B8%E6%89%8B%E6%B7%AB", name: "互相手淫" },
  { id: "genre:%E6%B7%AB%E7%A7%BD", name: "淫秽" },
  { id: "genre:%E6%88%BF%E5%AD%90", name: "房子" },
  { id: "genre:%E8%93%9D%E5%A4%A9", name: "蓝天" },
  { id: "genre:%E6%B3%84%E6%BC%8F", name: "泄漏" },
  { id: "genre:%E7%B2%BE%E6%B6%B2%E7%8B%82%E7%83%AD", name: "精液狂热" },
  { id: "genre:%E6%80%A7%E6%A0%BC%E5%A5%BD", name: "性格好" },
  { id: "genre:%E5%92%8C%E5%B9%B3%E9%94%A1%E7%BA%B3%E5%8A%A0%E6%8B%89%E8%B4%B9%E6%8B%89", name: "和平锡纳加拉费拉" },
  { id: "genre:%E7%8C%AB%E7%9C%BC", name: "猫眼" },
  { id: "genre:%E7%B2%BE%E6%B6%B2%E5%8E%95%E6%89%80", name: "精液厕所" },
  { id: "genre:%E7%83%A6%E6%81%BC", name: "烦恼" },
  { id: "genre:%E6%96%B0%E9%B2%9C%E9%87%87%E6%91%98", name: "新鲜采摘" },
  { id: "genre:%E5%8D%95%E7%9C%BC", name: "单眼" },
  { id: "genre:%E8%80%81%E5%A4%B4", name: "老头" },
  { id: "genre:%E4%BE%A7%E4%BD%8D", name: "侧位" },
  { id: "genre:%E5%B1%B1", name: "山" },
  { id: "genre:%E8%A4%B6%E8%BE%B9", name: "褶边" },
  { id: "genre:%E7%A9%BF%E8%91%97%E8%A1%A3%E6%9C%8D%E5%B0%84%E5%9C%A8%E9%87%8C%E9%9D%A2", name: "穿著衣服射在里面" },
  { id: "genre:%E6%88%B7%E5%A4%96%E6%80%A7%E7%88%B1", name: "户外性爱" },
  { id: "genre:%E7%B4%A7%E8%BF%AB", name: "紧迫" },
  { id: "genre:K%E6%9D%AF", name: "K杯" },
  { id: "genre:%E8%89%BE%E8%8E%89%E5%8D%A1%E9%85%B1", name: "艾莉卡酱" },
  { id: "genre:%E4%B8%8E%E7%88%B6%E6%AF%8D%E5%90%8C%E4%BD%8F", name: "与父母同住" },
  { id: "genre:%E6%B5%B7", name: "海" },
  { id: "genre:%E5%AF%8C%E6%9C%89%E7%9A%84", name: "富有的" },
  { id: "genre:%E7%8E%B0%E5%9C%BA%E6%8B%8D%E6%91%84", name: "现场拍摄" },
  { id: "genre:%E4%B8%A4%E6%AC%A1%E5%B0%84%E7%B2%BE", name: "两次射精" },
  { id: "genre:%E9%AB%98%E7%94%BB%E8%B4%A8%E8%8A%B1%E7%B5%AE", name: "高画质花絮" },
  { id: "genre:%E9%BB%91%E8%89%B2%E4%B8%9D%E8%A2%9C", name: "黑色丝袜" },
  { id: "genre:%E5%85%A5%E5%8F%A3", name: "入口" },
  { id: "genre:%E7%A0%94%E7%A3%A8", name: "研磨" },
  { id: "genre:%E8%AF%B1%E4%BA%BA%E7%9A%84", name: "诱人的" },
  { id: "genre:%E6%84%9F%E6%80%A7%E7%9A%84", name: "感性的" },
  { id: "genre:%E6%AF%8F%E4%BD%8D%E9%A1%BE%E5%AE%A2%E9%99%90%E8%B4%AD%E4%B8%80%E4%BB%B6%E3%80%82", name: "每位顾客限购一件。" },
  { id: "genre:%E4%BC%91%E6%81%AF%E5%AE%A4%E5%A5%B3%E9%83%8E", name: "休息室女郎" },
  { id: "genre:%E8%82%A5%E5%A4%A7", name: "肥大" },
  { id: "genre:%E5%90%B8", name: "吸" },
  { id: "genre:%E5%A5%B3%E6%8B%9B%E5%BE%85%EF%BC%8C%E5%A6%93%E5%A5%B3", name: "女招待，妓女" },
  { id: "genre:%E8%99%9A%E6%8B%9F%E7%9A%84", name: "虚拟的" },
  { id: "genre:FC2%E4%BB%98%E8%B4%B9%E8%A7%86%E9%A2%91", name: "FC2付费视频" },
  { id: "genre:140%E5%85%AC%E5%88%86%E6%B0%B4%E5%B9%B3", name: "140公分水平" },
  { id: "genre:%E7%BA%A6%E5%B0%94", name: "约尔" },
  { id: "genre:%E6%A0%BC%E6%98%86", name: "格昆" },
  { id: "genre:%E5%A9%9A%E5%A7%BB", name: "婚姻" },
  { id: "genre:%E5%A9%9A%E7%A4%BC", name: "婚礼" },
  { id: "genre:%E6%8E%A5%E5%BE%85", name: "接待" },
  { id: "genre:%E5%8D%95%E8%BA%AB%E7%9A%84", name: "单身的" },
  { id: "genre:%E4%B8%80%E4%BB%B6", name: "一件" },
  { id: "genre:%E7%A8%A0%E5%AF%86", name: "稠密" },
  { id: "genre:%E4%B8%B0%E6%BB%A1%E7%9A%84%E8%BA%AB%E4%BD%93", name: "丰满的身体" },
  { id: "genre:%E9%94%80%E5%94%AE%E5%91%98", name: "销售员" },
  { id: "genre:27%E5%B2%81", name: "27岁" },
  { id: "genre:%E9%A5%AD%E5%BA%97%E4%B8%9A", name: "饭店业" },
  { id: "genre:%E8%BF%87%E5%A4%9C", name: "过夜" },
  { id: "genre:%E4%B8%89%E6%B8%A9%E6%9A%96", name: "三温暖" },
  { id: "genre:%E8%A8%80%E8%AF%AD%E8%BE%B1%E9%AA%82", name: "言语辱骂" },
  { id: "genre:%E8%BD%AFSM", name: "软SM" },
  { id: "genre:%E7%94%B7%E6%80%A7%E5%B0%84%E7%B2%BE", name: "男性射精" },
  { id: "genre:%E6%95%99%E8%82%B2", name: "教育" },
  { id: "genre:%E5%B0%8F%E5%B1%81%E8%82%A1", name: "小屁股" },
  { id: "genre:%E5%A4%A7%E5%AD%A6%E9%A6%96%E7%A7%80", name: "大学首秀" },
  { id: "genre:Mousefuck", name: "Mousefuck" },
  { id: "genre:%E6%B8%85%E5%87%89%E4%B9%8B%E7%BE%8E", name: "清凉之美" },
  { id: "genre:%E7%98%A6%E9%AA%A8%E5%B6%99%E5%B3%8B%E7%9A%84", name: "瘦骨嶙峋的" },
  { id: "genre:%E8%8B%97%E6%9D%A1%E7%9A%84", name: "苗条的" },
  { id: "genre:%E8%82%8B%E9%AA%A8", name: "肋骨" },
  { id: "genre:%E7%94%B7%E4%BA%BA%E9%87%8D%E5%A4%8D", name: "男人重复" },
  { id: "genre:%E7%A7%8B%E5%8F%B6%E5%8E%9F", name: "秋叶原" },
  { id: "genre:%E4%B8%8A%E6%B5%81%E7%A4%BE%E4%BC%9A%E7%9A%84%E7%BE%8E%E5%A5%B3", name: "上流社会的美女" },
  { id: "genre:%E9%98%BF%E6%9B%BC%E5%8D%9A", name: "阿曼博" },
  { id: "genre:%E5%A4%A7%E5%AD%A6%E7%94%9F", name: "大学生" },
  { id: "genre:%E8%8A%AD%E8%95%BE%E8%88%9E", name: "芭蕾舞" },
  { id: "genre:%E5%89%8D%E5%9C%B0%E4%B8%8B%E5%81%B6%E5%83%8F", name: "前地下偶像" },
  { id: "genre:%E5%9C%B0%E7%BD%97", name: "地罗" },
  { id: "genre:%E8%87%AA%E6%85%B0%E5%B0%84%E7%B2%BE", name: "自慰射精" },
  { id: "genre:%E4%B9%B3%E5%A4%B4%E6%B8%B8%E6%88%8F", name: "乳头游戏" },
  { id: "genre:%E8%A3%B8%E9%9C%B2%E7%9A%84%E9%98%B4%E9%81%93", name: "裸露的阴道" },
  { id: "genre:%E8%80%90%E4%B9%85%E6%80%A7", name: "耐久性" },
  { id: "genre:%E5%8F%8C", name: "双" },
  { id: "genre:%E6%B6%A6%E8%82%A4%E9%9C%B2%E6%B8%B8%E6%88%8F", name: "润肤露游戏" },
  { id: "genre:%E7%99%BE%E8%B4%A7%E5%85%AC%E5%8F%B8", name: "百货公司" },
  { id: "genre:%E8%BF%90%E5%8A%A8%E5%9E%8B", name: "运动型" },
  { id: "genre:%E8%92%8B%E6%B0%8F", name: "蒋氏" },
  { id: "genre:%E5%A8%87%E5%B0%8F%E8%BA%AB%E6%9D%90", name: "娇小身材" },
  { id: "genre:%E6%98%93%E4%BA%8E%E6%8E%8C%E6%8F%A1", name: "易于掌握" },
  { id: "genre:%E5%AD%A6%E8%B4%B9", name: "学费" },
  { id: "genre:%E6%80%A7%E4%BC%B4%E4%BE%A3%E6%95%B0%E9%87%8F%EF%BC%9A%E4%B8%80", name: "性伴侣数量：一" },
  { id: "genre:%E5%88%9D%E5%AD%A6%E8%80%85", name: "初学者" },
  { id: "genre:SS%E7%BA%A7", name: "SS级" },
  { id: "genre:%E4%B9%B3%E6%88%BF%E4%B8%8B%E5%9E%82", name: "乳房下垂" },
  { id: "genre:%E6%89%93%E7%94%B5%E8%AF%9D%E7%BB%99%E4%BD%A0%E7%9A%84%E9%95%BF%E8%BE%88%E6%89%93%E7%94%B5%E8%AF%9D", name: "打电话给你的长辈打电话" },
  { id: "genre:%E5%B7%B2%E7%BB%9D%E7%89%88", name: "已绝版" },
  { id: "genre:%E5%85%B3%E8%8A%82%E9%83%A8%E5%88%86", name: "关节部分" },
  { id: "genre:%E6%88%91%E6%9C%80%E5%96%9C%E6%AC%A2%E7%9A%84%E4%B8%9A%E9%A6%80%E5%96%B7%E6%B0%B4%E5%A5%B3%E5%AD%A9", name: "我最喜欢的业馀喷水女孩" },
  { id: "genre:%E8%88%8C%E5%B0%84", name: "舌射" },
  { id: "genre:%E7%B2%BE%E6%B6%B2%E6%92%B7%E5%8F%96", name: "精液撷取" },
  { id: "genre:%E5%B7%B2%E5%A9%9A", name: "已婚" },
  { id: "genre:2%20%E5%8F%91", name: "2 发" },
  { id: "genre:%E9%93%B6%E8%A1%8C%E8%81%8C%E5%91%98", name: "银行职员" },
  { id: "genre:%E9%85%B7%E5%9E%8B", name: "酷型" },
  { id: "genre:35%E5%B2%81", name: "35岁" },
  { id: "genre:%E7%AC%AC%E4%B8%80%E4%BB%BD%E5%B7%A5%E4%BD%9C", name: "第一份工作" },
  { id: "genre:%E5%B9%B4%E9%95%BF%E7%9A%84%E5%A5%B3%E6%80%A7", name: "年长的女性" },
  { id: "genre:%E7%82%B8%E9%A5%BC", name: "炸饼" },
  { id: "genre:%E7%A6%8F%E5%86%88", name: "福冈" },
  { id: "genre:%E6%96%87%E5%AD%A6%E9%99%A2", name: "文学院" },
  { id: "genre:%E6%89%8D%E5%8D%8E%E6%B4%8B%E6%BA%A2%E7%9A%84%E5%A5%B3%E6%80%A7", name: "才华洋溢的女性" },
  { id: "genre:%E5%AE%9E%E4%B9%A0%E6%95%99%E5%B8%88", name: "实习教师" },
  { id: "genre:%E9%A1%B6%E9%83%A8", name: "顶部" },
  { id: "genre:%E4%B8%80%E4%BD%8D%E5%A6%BB%E5%AD%90", name: "一位妻子" },
  { id: "genre:%E6%B4%BB%E5%8A%A8%E5%A4%A7%E4%BC%9A", name: "活动大会" },
  { id: "genre:%E6%9C%8D%E9%A5%B0%E5%BA%97%E5%BA%97%E5%91%98", name: "服饰店店员" },
  { id: "genre:%E7%BA%AF%E7%B3%BB%E7%BB%9F", name: "纯系统" },
  { id: "genre:%E6%80%A7%E5%88%AB", name: "性别" },
  { id: "genre:%E7%BE%8E%E5%AE%B9%E5%B8%88", name: "美容师" },
  { id: "genre:%E5%B0%84%E5%87%BB", name: "射击" },
  { id: "genre:%E7%BE%8E%E4%B8%BD%E7%9A%84%E9%A3%8E%E6%A0%BC", name: "美丽的风格" },
  { id: "genre:%E5%A4%A9%E6%89%8D", name: "天才" },
  { id: "genre:%E4%B8%8B%E4%B8%80%E9%98%B6%E6%AE%B5", name: "下一阶段" },
  { id: "genre:%E6%84%8F%E5%A4%96%E6%94%BE%E7%94%B5", name: "意外放电" },
  { id: "genre:48Ne", name: "48Ne" },
  { id: "genre:%E6%8E%8C%E5%BF%83%E5%A4%A7%E5%B0%8F", name: "掌心大小" },
  { id: "genre:%E7%A5%9E%E5%9C%A3%E7%9A%84%E9%A3%8E%E6%A0%BC", name: "神圣的风格" },
  { id: "genre:%E4%BC%98%E8%B4%A8%E7%9A%84", name: "优质的" },
  { id: "genre:%E5%8F%98%E6%9A%97", name: "变暗" },
  { id: "genre:%E9%A6%96%E9%A1%B5%E8%A7%92%E8%89%B2%E6%89%AE%E6%BC%94", name: "首页角色扮演" },
  { id: "genre:%E9%BB%84%E9%87%91%E6%AF%94%E4%BE%8B", name: "黄金比例" },
  { id: "genre:%E7%90%86%E8%AE%BA%E5%80%BC", name: "理论值" },
  { id: "genre:%E7%94%B5%E5%8A%A8%E6%8C%89%E6%91%A9%E5%99%A8%E8%87%AA%E6%85%B0", name: "电动按摩器自慰" },
  { id: "genre:%E9%98%B3%E5%8F%B0", name: "阳台" },
  { id: "genre:%E5%85%A8%E8%BA%AB%E6%B2%BE%E6%BB%A1%E7%B2%BE%E6%B6%B2", name: "全身沾满精液" },
  { id: "genre:%E8%89%AF%E5%A5%BD%E7%9A%84%E7%A4%BC%E4%BB%AA", name: "良好的礼仪" },
  { id: "genre:%E6%B7%B1%E5%96%89%E5%8F%A3%E4%BA%A4", name: "深喉口交" },
  { id: "genre:%E5%B0%84%E7%B2%BE%E5%88%B0%E5%96%89%E5%92%99%E6%B7%B1%E5%A4%84", name: "射精到喉咙深处" },
  { id: "genre:%E9%9A%90%E8%97%8F%E9%9D%A2", name: "隐藏面" },
  { id: "genre:%E5%AE%B6%E8%AE%BF", name: "家访" },
  { id: "genre:%E7%BA%A2%E8%90%9D%E5%8D%9C", name: "红萝卜" },
  { id: "genre:%E8%94%AC%E8%8F%9C", name: "蔬菜" },
  { id: "genre:%E9%95%BF%E8%8A%8B%EF%BC%88%E6%97%A5%E6%9C%AC%E5%B1%B1%E8%8D%AF%EF%BC%89", name: "长芋（日本山药）" },
  { id: "genre:%E9%BB%84%E7%93%9C", name: "黄瓜" },
  { id: "genre:%E5%8D%83%E9%B9%A4%E9%85%B1", name: "千鹤酱" },
  { id: "genre:%E5%A5%B3%E6%80%A7%E4%B8%BB%E5%AF%BC%E5%9C%B0%E4%BD%8D%E6%98%AF%E5%8F%AF%E4%BB%A5%E9%80%86%E8%BD%AC%E7%9A%84%E3%80%82", name: "女性主导地位是可以逆转的。" },
  { id: "genre:%E4%B8%93%E4%B8%9A%E5%AD%A6%E7%94%9F", name: "专业学生" },
  { id: "genre:%E6%B5%91%E6%B5%8A%E7%9A%84%E6%9E%9C%E6%B1%81", name: "浑浊的果汁" },
  { id: "genre:%E5%BC%BA%E8%A1%8C%E6%8F%92%E5%85%A5", name: "强行插入" },
  { id: "genre:%E5%A4%8D%E5%8E%9F", name: "复原" },
  { id: "genre:%E6%AC%A7%E6%B4%B2%E4%BA%BA", name: "欧洲人" },
  { id: "genre:%E8%A5%BF%E6%96%B9%E4%BA%BA", name: "西方人" },
  { id: "genre:%E5%8F%8C%E5%AD%94%E6%8F%92%E5%85%A5", name: "双孔插入" },
  { id: "genre:%E9%BB%91%E8%89%B2%E6%B3%A2%E6%B3%A2%E5%A4%B4", name: "黑色波波头" },
  { id: "genre:%E7%A7%91%E5%AD%A6%E4%B8%8E%E5%B7%A5%E7%A8%8B", name: "科学与工程" },
  { id: "genre:%E5%B0%8F%E9%BA%A6%E8%89%B2", name: "小麦色" },
  { id: "genre:%E6%96%B0%E5%9E%A3%E7%BB%93%E8%A1%A3", name: "新垣结衣" },
  { id: "genre:%E8%82%9A%E8%84%90%E7%A9%BF%E5%AD%94", name: "肚脐穿孔" },
  { id: "genre:%E6%95%8F%E6%84%9F%E5%BA%A6", name: "敏感度" },
  { id: "genre:%E5%AE%A1%E6%A0%B8%E5%A5%96%E9%87%91%E8%A6%81%E6%B1%82", name: "审核奖金要求" },
  { id: "genre:%E8%83%8C%E9%9D%A2", name: "背面" },
  { id: "genre:%23%E4%B8%AA%E4%BA%BA%E6%91%84%E5%BD%B1", name: "#个人摄影" },
  { id: "genre:%23%E6%9C%AA%E5%88%A0%E5%87%8F%E7%89%88", name: "#未删减版" },
  { id: "genre:%E9%BB%91%E8%89%B2%E5%8F%8C%E9%A9%AC%E5%B0%BE%E8%BE%AB", name: "黑色双马尾辫" },
  { id: "genre:%E9%98%BF%E5%BE%B7%E5%85%8B%E5%A5%88", name: "阿德克奈" },
  { id: "genre:%E5%8D%87%E5%A4%A9", name: "升天" },
  { id: "genre:%E5%A4%AA%E8%80%80%E7%9C%BC%E4%BA%86", name: "太耀眼了" },
  { id: "genre:%E6%B4%AA%E6%B0%B4%E7%AD%89%E7%BA%A7", name: "洪水等级" },
  { id: "genre:%E5%BC%A0%E5%8F%A3%E5%B0%84%E7%B2%BE", name: "张口射精" },
  { id: "genre:%E5%81%B6%E5%83%8F%E7%BB%83%E4%B9%A0%E7%94%9F", name: "偶像练习生" },
  { id: "genre:%E6%B6%82%E9%B8%A6", name: "涂鸦" },
  { id: "genre:%E4%B8%A4%E6%9E%AA", name: "两枪" },
  { id: "genre:%E5%BE%A1%E5%AE%85%E6%97%8F", name: "御宅族" },
  { id: "genre:%E8%A3%A4%E5%AD%90%E9%9D%A2%E7%BD%A9", name: "裤子面罩" },
  { id: "genre:%E8%A3%82%E7%BC%9D", name: "裂缝" },
  { id: "genre:%E6%9D%B0%E4%BD%9C", name: "杰作" },
  { id: "genre:%E4%BF%A1%E6%81%AF%E7%B4%A0", name: "信息素" },
  { id: "genre:%E5%A2%A8%E6%B0%B4", name: "墨水" },
  { id: "genre:%E6%97%A0%E5%88%A0%E9%99%A4%E8%A7%92%E8%89%B2%E6%89%AE%E6%BC%94", name: "无删除角色扮演" },
  { id: "genre:%E8%82%9A%E7%9A%AE%E8%88%9E", name: "肚皮舞" },
  { id: "genre:%E5%8D%83%E9%87%8C%E4%BC%9A", name: "千里会" },
  { id: "genre:%E5%88%86%E5%8F%89%E8%88%8C", name: "分叉舌" },
  { id: "genre:%E8%88%8C%E5%A4%B4%E9%92%89", name: "舌头钉" },
  { id: "genre:6%E6%AC%A1%E5%B0%84%E7%B2%BE", name: "6次射精" },
  { id: "genre:7P", name: "7P" },
  { id: "genre:%E8%83%8C%E9%83%A8%E6%8B%B1%E5%BD%A2", name: "背部拱形" },
  { id: "genre:%E8%81%8C%E5%91%98", name: "职员" },
  { id: "genre:%E6%AF%94%E4%BE%8B", name: "比例" },
  { id: "genre:%E7%B2%BE%E5%88%B6", name: "精制" },
  { id: "genre:%E5%8B%83%E8%B5%B7", name: "勃起" },
  { id: "genre:%E9%9D%92%E5%B0%91%E5%B9%B4", name: "青少年" },
  { id: "genre:%E8%B6%85%E7%BB%86", name: "超细" },
  { id: "genre:%E8%92%9C", name: "蒜" },
  { id: "genre:%E8%90%A8%E6%BD%98%E9%87%91", name: "萨潘金" },
  { id: "genre:%E6%9C%80%E5%90%8E%E6%9C%BA%E4%BC%9A", name: "最后机会" },
  { id: "genre:%E6%BD%AE", name: "潮" },
  { id: "genre:%E6%8F%92%E7%94%BB%E5%AE%B6", name: "插画家" },
  { id: "genre:%E5%A4%A9%E7%9C%9F%E6%97%A0%E9%82%AA%EF%BC%8C%E6%97%A0%E5%BF%A7%E6%97%A0%E8%99%91", name: "天真无邪，无忧无虑" },
  { id: "genre:%E5%B7%B2%E6%8A%98%E5%8F%A0", name: "已折叠" },
  { id: "genre:%E6%A8%A1%E5%9E%8B%E7%BA%A7%E8%BA%AB%E4%BD%93", name: "模型级身体" },
  { id: "genre:%E8%84%8A%E6%A4%8E%E6%8C%89%E6%91%A9%E5%B8%88", name: "脊椎按摩师" },
  { id: "genre:2%E6%AC%A1", name: "2次" },
  { id: "genre:%E6%96%B9%E8%A8%80", name: "方言" },
  { id: "genre:%E6%83%A9%E7%BD%9A", name: "惩罚" },
  { id: "genre:%E7%93%A6%E5%8D%A1%E6%8B%89%E6%96%AF", name: "瓦卡拉斯" },
  { id: "genre:%E7%BE%8E%E4%B8%BD%E7%9A%84%E7%8C%AB%E5%92%AA", name: "美丽的猫咪" },
  { id: "genre:4K%E9%AB%98%E6%B8%85", name: "4K高清" },
  { id: "genre:3%E6%AC%A1%E5%B0%84%E7%B2%BE", name: "3次射精" },
  { id: "genre:%E6%A4%8D%E5%85%A5", name: "植入" },
  { id: "genre:%E5%A5%B6%E6%B2%B9%E6%B4%BE", name: "奶油派" },
  { id: "genre:%E5%AE%B3%E7%BE%9E%E7%9A%84", name: "害羞的" },
  { id: "genre:%E4%B8%80%E4%B8%AA%E5%8F%AF%E4%BB%A5%E5%AE%B9%E7%BA%B3Migokkun%E7%9A%84%E6%88%BF%E9%97%B4", name: "一个可以容纳Migokkun的房间" },
  { id: "genre:%E5%A5%B3%E5%90%8C%E6%80%A7%E6%81%8B%E6%B8%B8%E6%88%8F", name: "女同性恋游戏" },
  { id: "genre:%E8%82%89%E9%A3%9F%E7%9B%9B%E5%AE%B4", name: "肉食盛宴" },
  { id: "genre:%E6%97%A0%E4%BF%9D%E6%8A%A4%E6%80%A7%E8%A1%8C%E4%B8%BA", name: "无保护性行为" },
  { id: "genre:%E9%87%8C%E5%A5%A5%C2%B7%E9%99%88", name: "里奥·陈" },
  { id: "genre:%E6%82%B2%E4%BC%A4", name: "悲伤" },
  { id: "genre:%E9%80%89%E8%82%B2", name: "选育" },
  { id: "genre:%E9%BB%91%E9%A9%AC%E6%8B%89%E6%9D%BE", name: "黑马拉松" },
  { id: "genre:%E7%94%9F%E3%81%8D", name: "生き" },
  { id: "genre:%E6%88%B7%E5%A4%96%E7%9A%84", name: "户外的" },
  { id: "genre:%E6%8C%A4%E4%B9%B3", name: "挤乳" },
  { id: "genre:%E6%B3%A2%E7%89%B9%E6%B4%BE", name: "波特派" },
  { id: "genre:%E7%A9%BF%E8%A1%A3%E6%B8%B8%E6%88%8F", name: "穿衣游戏" },
  { id: "genre:%E4%BF%84%E7%BD%97%E6%96%AF%E4%BA%BA", name: "俄罗斯人" },
  { id: "genre:%E8%A5%BF%E6%96%B9%E5%95%86%E5%93%81", name: "西方商品" },
  { id: "genre:%E7%A7%81%E5%A4%84%E8%A1%A3%E7%89%A9", name: "私处衣物" },
  { id: "genre:%E4%B8%AD%E7%94%B0%E5%8F%B2", name: "中田史" },
  { id: "genre:%E5%B9%BC%E6%95%99%E5%AE%9E%E4%B9%A0%E7%94%9F", name: "幼教实习生" },
  { id: "genre:%E4%B8%8A%E5%8D%87%E6%9B%B2%E7%BA%BF", name: "上升曲线" },
  { id: "genre:%E5%A4%A7%E5%BE%B7%E8%B4%BA", name: "大德贺" },
  { id: "genre:%E8%90%8C%E7%B3%BB", name: "萌系" },
  { id: "genre:%E6%A2%A8", name: "梨" },
  { id: "genre:%E7%9C%9F%E5%AE%9E%E6%95%85%E4%BA%8B", name: "真实故事" },
  { id: "genre:153%E5%8E%98%E7%B1%B3", name: "153厘米" },
  { id: "genre:%E4%BA%9A%E9%A9%AC%E9%80%8A", name: "亚马逊" },
  { id: "genre:%E7%AF%AE%E7%90%83", name: "篮球" },
  { id: "genre:%E4%BC%98%E9%9B%85%E7%9A%84", name: "优雅的" },
  { id: "genre:%E7%94%B5%E6%A2%AF", name: "电梯" },
  { id: "genre:%E9%87%8D%E5%8F%A0%E7%9A%84%E7%89%99%E9%BD%BF", name: "重叠的牙齿" },
  { id: "genre:%E6%83%85%E8%89%B2%E7%9A%84%E5%A3%B0%E9%9F%B3", name: "情色的声音" },
  { id: "genre:%E7%BB%88%E6%9E%81%E7%89%88", name: "终极版" },
  { id: "genre:%E6%AC%A7%E6%B4%B2", name: "欧洲" },
  { id: "genre:%E6%AC%A7%E6%B4%B2%E5%92%8C%E7%BE%8E%E6%B4%B2", name: "欧洲和美洲" },
  { id: "genre:%E4%BF%84%E7%BD%97%E6%96%AF", name: "俄罗斯" },
  { id: "genre:%E4%B9%B3%E5%A4%B4%E5%A4%A7%E4%BA%BA", name: "乳头大人" },
  { id: "genre:%E4%BC%91%E6%81%AF%E5%AE%A4", name: "休息室" },
  { id: "genre:%E7%BE%8E%E4%B8%BD%E7%9A%84%E5%A5%B3%E4%BA%BA%E8%87%AA%E6%85%B0", name: "美丽的女人自慰" },
  { id: "genre:7%E6%AC%A1%E5%B0%84%E7%B2%BE", name: "7次射精" },
  { id: "genre:%E7%82%B8%E8%8D%AF%E8%BA%AB%E4%BD%93", name: "炸药身体" },
  { id: "genre:%E7%AE%80%E7%9B%B4%E9%9A%BE%E4%BB%A5%E7%BD%AE%E4%BF%A1", name: "简直难以置信" },
  { id: "genre:%E9%9D%9E%E6%A0%87%E5%87%86", name: "非标准" },
  { id: "genre:%E6%BB%A8%E9%A9%AC%E5%BA%93%E9%B2%81", name: "滨马库鲁" },
  { id: "genre:%E5%86%85%E6%89%98%E9%9B%B7", name: "内托雷" },
  { id: "genre:%E4%B9%B3%E6%88%BF%E6%81%8B%E7%89%A9%E7%99%96", name: "乳房恋物癖" },
  { id: "genre:Pj", name: "Pj" },
  { id: "genre:%E6%BC%82%E4%BA%AE%E7%9A%84", name: "漂亮的" },
  { id: "genre:2%E5%B0%8F%E6%97%B6", name: "2小时" },
  { id: "genre:%E5%9D%82%E9%81%93%E7%B3%BB%E5%88%97", name: "坂道系列" },
  { id: "genre:%E8%85%B9%E9%83%A8%E7%89%B9%E5%86%99", name: "腹部特写" },
  { id: "genre:167%E5%8E%98%E7%B1%B3", name: "167厘米" },
  { id: "genre:%E8%83%83%E9%83%A8%E6%8A%98%E7%A3%A8", name: "胃部折磨" },
  { id: "genre:%E6%8C%AF%E5%8A%A8%E5%99%A8%E9%85%B7%E5%88%91", name: "振动器酷刑" },
  { id: "genre:%E8%A1%A3%E9%A2%86", name: "衣领" },
  { id: "genre:300%E4%B8%87", name: "300万" },
  { id: "genre:%E4%B8%87%E5%9C%A3%E8%8A%82", name: "万圣节" },
  { id: "genre:%E9%AD%85%E9%AD%94", name: "魅魔" },
  { id: "genre:%E6%81%AD%E5%96%9C%EF%BC%81", name: "恭喜！" },
  { id: "genre:%E5%87%B9%E7%89%88%E5%8D%B0%E5%88%B7%E6%A8%A1%E5%9E%8B", name: "凹版印刷模型" },
  { id: "genre:%E7%BB%8F%E9%AA%8C", name: "经验" },
  { id: "genre:%E4%B8%8D%E5%A4%9F", name: "不够" },
  { id: "genre:%E5%90%8C%E6%97%B6%E4%B8%A4%E4%B8%AA%E5%AD%94", name: "同时两个孔" },
  { id: "genre:%E4%BA%BA%E5%AF%BF%E4%BF%9D%E9%99%A9", name: "人寿保险" },
  { id: "genre:%E4%BA%BA%E5%AF%BF%E4%BF%9D%E9%99%A9%E5%A5%B3%E5%A3%AB", name: "人寿保险女士" },
  { id: "genre:%E5%88%86%E6%9E%90%E5%B8%88", name: "分析师" },
  { id: "genre:%E8%A5%BF%E8%A3%85%E5%A4%96%E5%A5%97", name: "西装外套" },
  { id: "genre:%E5%B0%8F%E5%90%83", name: "小吃" },
  { id: "genre:%E6%B7%AB%E7%A7%BD%E6%8C%89%E6%91%A9", name: "淫秽按摩" },
  { id: "genre:%E9%A2%86%E5%AF%BC%E8%80%85", name: "领导者" },
  { id: "genre:%E4%B8%8A%E6%B5%81%E7%A4%BE%E4%BC%9A", name: "上流社会" },
  { id: "genre:%E4%B9%B3%E5%A4%B4%E8%82%BF%E8%83%80", name: "乳头肿胀" },
  { id: "genre:%E5%8B%83%E8%B5%B7%E7%9A%84%E4%B9%B3%E5%A4%B4", name: "勃起的乳头" },
  { id: "genre:%E8%89%BA%E6%9C%AF%E4%BD%93%E6%93%8D", name: "艺术体操" },
  { id: "genre:%E5%90%8C%E6%97%B6%E6%8F%92%E5%85%A5%E4%B8%A4%E4%B8%AA", name: "同时插入两个" },
  { id: "genre:%E5%8F%B2%E4%B8%8A%E6%9C%80%E4%BD%B3", name: "史上最佳" },
  { id: "genre:2026", name: "2026" },
  { id: "genre:%E5%B1%85%E4%BD%8F", name: "居住" },
  { id: "genre:%E7%9B%B4%E6%92%AD", name: "直播" },
  { id: "genre:%E5%89%8D%E6%BC%94%E5%91%98", name: "前演员" },
  { id: "genre:143%E5%8E%98%E7%B1%B3", name: "143厘米" },
  { id: "genre:%E8%A3%A4%E5%AD%90", name: "裤子" },
  { id: "genre:%E5%89%8D%E8%BF%90%E5%8A%A8%E5%91%98", name: "前运动员" },
  { id: "genre:%E5%A4%9A%E5%A7%86", name: "多姆" },
  { id: "genre:%E9%B9%BF%E5%84%BF%E5%B2%9B", name: "鹿儿岛" },
  { id: "genre:%E8%87%80%E7%BA%BF", name: "臀线" },
  { id: "genre:%E6%B8%A9%E5%92%8C%E7%9A%84%E4%B8%BE%E6%AD%A2", name: "温和的举止" },
  { id: "genre:%E5%AE%8C%E5%85%A8%E5%8F%AF%E8%A7%81", name: "完全可见" },
  { id: "genre:%E6%8F%92%E5%85%A5", name: "插入" },
  { id: "genre:%E5%B9%B3%E6%88%90", name: "平成" },
  { id: "genre:%E5%9B%A2%E4%BD%93", name: "团体" },
  { id: "genre:%E7%94%B7%E4%BA%BA%E6%B1%81%E6%B6%B2", name: "男人汁液" },
  { id: "genre:%E5%A4%9C%E9%80%83", name: "夜逃" },
  { id: "genre:%E5%85%B0%E8%BF%AA%C2%B7%E8%90%A8%E7%B4%A2%E6%9B%BC", name: "兰迪·萨索曼" },
  { id: "genre:%E5%A5%87%E8%BF%B9", name: "奇迹" },
  { id: "genre:%E5%A8%83%E5%A8%83%E8%AF%BE", name: "娃娃课" },
  { id: "genre:%E8%99%9A%E5%B9%BB", name: "虚幻" },
  { id: "genre:%E9%AD%85%E5%8A%9B", name: "魅力" },
  { id: "genre:%E7%99%BD%E9%85%92", name: "白酒" },
  { id: "genre:%E6%9C%80%E4%BD%8E%E9%99%90%E5%BA%A6", name: "最低限度" },
  { id: "genre:%E9%BA%A6%E5%BD%93%E5%A8%9C", name: "麦当娜" },
  { id: "genre:%E5%81%B6%E5%83%8F%E8%84%B8", name: "偶像脸" },
  { id: "genre:%E7%BE%8E%E5%A5%B3%E6%97%A0%E7%A0%81", name: "美女无码" },
  { id: "genre:18", name: "18" },
  { id: "genre:%E5%BE%B7%E5%B0%94%E5%BE%B7%E5%B0%94", name: "德尔德尔" },
  { id: "genre:%E4%BD%8E%E5%93%81%E8%B4%A8", name: "低品质" },
  { id: "genre:%E9%AA%97%E5%AD%90", name: "骗子" },
  { id: "genre:%E9%A9%AC%E8%B5%9B%E5%85%8B", name: "马赛克" },
  { id: "genre:%E9%80%80%E6%AC%BE", name: "退款" },
  { id: "genre:1%E5%88%86%E9%92%9F%E5%8F%A3%E4%BA%A4", name: "1分钟口交" },
  { id: "genre:%E8%AF%B4%E8%B0%8E%E7%9A%84%E5%8D%96%E5%AE%B6", name: "说谎的卖家" },
  { id: "genre:%E5%8F%AA%E6%9C%89%E8%BF%99%E6%A0%B7%E7%9A%84%E8%A7%92%E5%BA%A6", name: "只有这样的角度" },
  { id: "genre:%E8%87%AA%E6%9D%80", name: "自杀" },
  { id: "genre:%E8%BF%99%E6%98%AF%E4%BB%80%E4%B9%88%E7%B1%BB%E5%9E%8B%E7%9A%84%E5%8F%A3%E4%BA%A4%E9%AA%97%E5%B1%80%EF%BC%9F", name: "这是什么类型的口交骗局？" },
  { id: "genre:FC2%E6%98%AF%E4%B8%AA%E9%AA%97%E5%AD%90%E3%80%82", name: "FC2是个骗子。" },
  { id: "genre:%E5%85%B3%E8%8A%82%E7%89%B9%E5%86%99", name: "关节特写" },
  { id: "genre:%E4%BA%A7%E5%90%8E", name: "产后" },
  { id: "genre:%E7%89%9B%E5%A5%B6", name: "牛奶" },
  { id: "genre:%E7%BB%AD%E9%9B%86", name: "续集" },
  { id: "genre:%E5%90%91%E5%90%8E%E5%80%BE%E6%96%9C", name: "向后倾斜" },
  { id: "genre:%E5%A4%A7%E6%B4%AA%E6%B0%B4", name: "大洪水" },
  { id: "genre:%E5%A4%96%E8%B2%8C%E5%87%BA%E4%BC%97", name: "外貌出众" },
  { id: "genre:%E4%BF%9D%E6%8C%81%E7%83%AD%E6%83%85%E6%98%AF%E5%A5%BD%E4%BA%8B%E3%80%82", name: "保持热情是好事。" },
  { id: "genre:%E8%8B%97%E6%9D%A1%E8%BA%AB%E6%9D%90", name: "苗条身材" },
  { id: "genre:%E7%AB%99%E5%A7%BF%E4%B8%8E%E5%9D%90%E5%A7%BF", name: "站姿与坐姿" },
  { id: "genre:%E7%89%99%E6%AF%9B", name: "牙毛" },
  { id: "genre:%E5%A5%B3%E7%90%86%E7%A7%91%E5%AD%A6%E7%94%9F", name: "女理科学生" },
  { id: "genre:%E5%8F%A3%E9%83%A8", name: "口部" },
  { id: "genre:%E8%85%B9%E9%83%A8%E9%85%B7%E5%88%91", name: "腹部酷刑" },
  { id: "genre:%E6%AC%A7%E5%B7%B4", name: "欧巴" },
  { id: "genre:%E6%81%B3%E6%B1%82", name: "恳求" },
  { id: "genre:%E8%BF%B7%E4%BA%BA%E7%9A%84", name: "迷人的" },
  { id: "genre:%E5%B9%BF%E5%91%8A", name: "广告" },
  { id: "genre:%E5%90%91%E4%B8%8A%E5%BC%AF%E6%9B%B2%E7%9A%84%E7%9F%B3%E8%B4%A8", name: "向上弯曲的石质" },
  { id: "genre:%E5%9C%86%E8%84%B8", name: "圆脸" },
  { id: "genre:%E5%85%A8%E8%BA%AB%E9%83%BD%E6%98%AF%E6%80%A7%E6%84%9F%E5%B8%A6%E3%80%82", name: "全身都是性感带。" },
  { id: "genre:%E6%AC%A3%E5%96%9C%E8%8B%A5%E7%8B%82", name: "欣喜若狂" },
  { id: "genre:173%E5%8E%98%E7%B1%B3", name: "173厘米" },
  { id: "genre:%E5%A5%B3%E8%A3%85", name: "女装" },
  { id: "genre:%E7%94%A8%E4%B8%80%E6%A0%B9%E6%9D%86", name: "用一根杆" },
  { id: "genre:%E5%A5%B3%E6%80%A7%20%E7%94%B7%E6%80%A7", name: "女性 男性" },
  { id: "genre:%E5%A1%94%E7%8E%9B%E9%98%BF%E9%87%8C", name: "塔玛阿里" },
  { id: "genre:%E7%94%9C%E8%9C%9C%E7%9A%84", name: "甜蜜的" },
  { id: "genre:%E7%94%B7%E5%8F%8B", name: "男友" },
  { id: "genre:%E5%8A%A0%E9%92%A6%E7%A7%91", name: "加钦科" },
  { id: "genre:%E7%97%85%E5%A8%87", name: "病娇" },
  { id: "genre:%E7%9A%AE%E6%81%A9", name: "皮恩" },
  { id: "genre:%E9%9D%A2%E5%AF%B9%E9%81%93%E6%AD%89", name: "面对道歉" },
  { id: "genre:%E8%85%B9%E9%83%A8%E9%87%8D%E5%87%BB", name: "腹部重击" },
  { id: "genre:%E5%B0%8F%E9%98%B4%E8%8C%8E", name: "小阴茎" },
  { id: "genre:%E5%B0%84%E7%B2%BE%E5%9C%A8%E8%83%83%E9%83%A8", name: "射精在胃部" },
  { id: "genre:%E7%BE%8E%E6%B5%93%E9%80%80%E4%BC%91%E6%B4%BB%E5%8A%A8", name: "美浓退休活动" },
  { id: "genre:%E6%9C%AC%E5%9C%B0%E5%81%B6%E5%83%8F", name: "本地偶像" },
  { id: "genre:%E8%88%B9%E5%B0%BE", name: "船尾" },
  { id: "genre:%E4%BA%91%E8%A1%A8", name: "云表" },
  { id: "genre:%E5%B0%8F%E9%BA%A6%E7%9A%AE", name: "小麦皮" },
  { id: "genre:%E8%82%A4%E8%89%B2%E7%99%BD%E7%9A%99%E7%9A%84%E7%BE%8E%E5%A5%B3", name: "肤色白皙的美女" },
  { id: "genre:%E8%81%8C%E4%B8%9A%E5%AD%A6%E6%A0%A1%E5%AD%A6%E7%94%9F", name: "职业学校学生" },
  { id: "genre:%E7%BB%8F%E9%AA%8C%E4%B8%8D%E5%A4%9A", name: "经验不多" },
  { id: "genre:%E4%B9%8C%E5%85%8B%E5%85%B0", name: "乌克兰" },
  { id: "genre:%E5%9F%83%E7%BD%97%E6%9D%89", name: "埃罗杉" },
  { id: "genre:%E7%B2%89%E7%BA%A2%E8%89%B2%E5%A4%B4%E5%8F%91", name: "粉红色头发" },
  { id: "genre:%E5%81%A5%E5%BA%B7", name: "健康" },
  { id: "genre:%E8%BF%90%E5%8A%A8%E7%9A%84", name: "运动的" },
  { id: "genre:%E6%BB%91%E9%9B%AA", name: "滑雪" },
  { id: "genre:%E4%BC%A0%E5%A5%87", name: "传奇" },
  { id: "genre:%E5%85%8B%E5%A1%94%E7%BD%97", name: "克塔罗" },
  { id: "genre:%E4%B9%B3%E5%A4%B4%E5%86%85%E9%99%B7", name: "乳头内陷" },
  { id: "genre:%E9%BB%91%E9%98%B4%E8%8C%8E", name: "黑阴茎" },
  { id: "genre:%E6%9E%81%E4%B8%BA%E7%BD%95%E8%A7%81", name: "极为罕见" },
  { id: "genre:%E6%88%91%E5%B7%B2%E5%81%9A%E5%A5%BD%E8%BA%AB%E4%BB%BD%E6%9B%9D%E5%85%89%E7%9A%84%E5%87%86%E5%A4%87%E3%80%82", name: "我已做好身份曝光的准备。" },
  { id: "genre:%E7%9C%8B%E8%B5%B7%E6%9D%A5%E5%83%8F%E4%B8%AA%E5%90%8D%E4%BA%BA", name: "看起来像个名人" },
  { id: "genre:%E7%BE%8E%E4%B8%BD", name: "美丽" },
  { id: "genre:%E7%B4%A7%E7%9A%84", name: "紧的" },
  { id: "genre:%E4%BC%98%E9%9B%85", name: "优雅" },
  { id: "genre:%E9%85%8D%E5%A4%87%E4%B8%A4%E8%80%85", name: "配备两者" },
  { id: "genre:%E7%A9%86%E5%88%A9%E5%A5%87", name: "穆利奇" },
  { id: "genre:%E7%BA%A4%E7%BB%86%E8%85%B0%E8%BA%AB", name: "纤细腰身" },
  { id: "genre:151%E5%8E%98%E7%B1%B3", name: "151厘米" },
  { id: "genre:%E7%AC%AC%E4%B8%80%E4%B8%89", name: "第一三" },
  { id: "genre:37%E5%85%AC%E6%96%A4", name: "37公斤" },
  { id: "genre:%E5%A4%A7%E9%87%8F%E7%B2%BE%E6%B6%B2", name: "大量精液" },
  { id: "genre:%E5%BD%A2%E8%B1%A1%E7%9A%84", name: "形象的" },
  { id: "genre:%E9%98%B4%E9%81%93", name: "阴道" },
  { id: "genre:%E5%B0%8F%E9%98%B4%E5%94%87", name: "小阴唇" },
  { id: "genre:%E5%85%8B%E5%88%A9%E7%BB%B4%E5%B8%83", name: "克利维布" },
  { id: "genre:%E6%9C%AA%E7%BB%8F%E6%8E%88%E6%9D%83", name: "未经授权" },
  { id: "genre:%E6%9C%AA%E7%BB%8F%E6%8E%88%E6%9D%83%E7%9A%84%E5%B0%84%E7%B2%BE", name: "未经授权的射精" },
  { id: "genre:%E6%88%91%E7%9A%84%E8%83%B8%E9%83%A8%E8%A2%AB%E6%8C%89%E6%91%A9%E4%BA%86%E3%80%82", name: "我的胸部被按摩了。" },
  { id: "genre:%E8%AE%AD%E7%BB%83%E6%9C%89%E7%B4%A0%E7%9A%84%E7%B1%B3", name: "训练有素的米" },
  { id: "genre:%E8%A1%A3%E8%91%97%E5%AE%8C%E6%95%B4", name: "衣著完整" },
  { id: "genre:%E7%BE%8E%E5%AE%B9%E7%B3%BB%E7%BB%9F", name: "美容系统" },
  { id: "genre:145%E5%8E%98%E7%B1%B3", name: "145厘米" },
  { id: "genre:%E5%A4%AA%E5%8F%AF%E7%88%B1%E4%BA%86", name: "太可爱了" },
  { id: "genre:%E4%BB%8E%E5%8F%A3%E4%BA%A4%E7%9A%84%E8%A7%92%E5%BA%A6%E6%9D%A5%E7%9C%8B", name: "从口交的角度来看" },
  { id: "genre:%E7%A4%BE%E4%BC%9A%E6%96%B0%E6%88%90%E5%91%98", name: "社会新成员" },
  { id: "genre:25%E5%B2%81", name: "25岁" },
  { id: "genre:%E6%80%80%E5%AD%95%E7%A1%AE%E8%AE%A4", name: "怀孕确认" },
  { id: "genre:%E7%A7%81%E4%BA%BA%E5%AE%A0%E7%89%A9", name: "私人宠物" },
  { id: "genre:%E8%BD%AF%E7%BB%B5%E7%BB%B5%E7%9A%84%E8%BA%AB%E4%BD%93", name: "软绵绵的身体" },
  { id: "genre:%E7%94%9F%E7%8C%9B%E7%9A%84%E9%98%B4%E8%8C%8E", name: "生猛的阴茎" },
  { id: "genre:%E6%88%91%E6%80%80%E5%AD%95%E4%BA%86", name: "我怀孕了" },
  { id: "genre:%E5%A9%B4%E5%84%BF%E6%B8%B8%E6%88%8F", name: "婴儿游戏" },
  { id: "genre:%E4%B8%80%E5%BC%A0%E5%A0%AA%E7%A7%B0%E5%9B%BD%E5%AE%9D%E7%BA%A7%E7%9A%84%E8%84%B8%E5%BA%9E%E3%80%82", name: "一张堪称国宝级的脸庞。" },
  { id: "genre:%E9%AB%98%E7%AD%92%E8%A2%9C", name: "高筒袜" },
  { id: "genre:%E7%89%99%E7%A7%91%E5%8A%A9%E7%90%86", name: "牙科助理" },
  { id: "genre:%E4%BC%8A%E6%8B%89%E5%85%8B", name: "伊拉克" },
  { id: "genre:%E9%A6%96%E6%AC%A1%E4%BA%AE%E7%9B%B8", name: "首次亮相" },
  { id: "genre:%E8%84%B8%E9%83%A8%E9%AA%91%E4%B9%98", name: "脸部骑乘" },
  { id: "genre:%E7%A4%BE%E4%BA%A4%E6%B8%B8%E6%88%8F", name: "社交游戏" },
];

const packedPattern = /eval\(function\(p,a,c,k,e,d\)\{[\s\S]{0,6000}?\}\(\s*'((?:[^'\\]|\\[\s\S])*)'\s*,\s*(\d+)\s*,\s*(\d+)\s*,\s*'((?:[^'\\]|\\[\s\S])*)'\.split\('\|'\)/g;
// 站点把码率目录从 1280x720 换成了 720p，并新增 playlist.m3u8 主清单，三种都要认。
const playlistPattern = /(?:https?:)?\/\/[a-z0-9.-]+\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/(?:playlist\.m3u8|\d{2,4}x\d{2,4}\/video\.m3u8|\d{3,4}p\/video\.m3u8)/gi;
const jmpresPattern = /^\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/(playlist\.m3u8|\d{2,4}x\d{2,4}\/video\.m3u8|\d{3,4}p\/video\.m3u8)$/i;
// 部分线路的跳转是服务端返回的 meta refresh 短页（约 440 字节），跟随重定向拿不到正文，需要再抓一次目标地址。
const refreshPattern = /<meta[^>]+http-equiv=["']?refresh["']?[^>]*content=["'][^"']*?url=["']?([^\s"';]+)/i;

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function byteLength(text) {
  return host.utf8Encode(text).length;
}

function firstNonEmpty(...values) {
  for (const value of values) {
    if (typeof value === "string" && value.trim() !== "") {
      return value.trim();
    }
  }
  return "";
}

function truncate(text, limit) {
  const characters = Array.from(String(text || "").trim());
  return characters.length <= limit ? characters.join("") : characters.slice(0, limit).join("") + "...";
}

function pad2(value) {
  return value < 10 ? "0" + value : String(value);
}

function releaseDate(value) {
  const text = String(value || "").trim();
  const match = text.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (!match) {
    return "";
  }
  const year = parseInt(match[1], 10);
  const month = parseInt(match[2], 10);
  const day = parseInt(match[3], 10);
  if (year < 2000 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return "";
  }
  return year + "-" + pad2(month) + "-" + pad2(day);
}

function webInteger(value, upper) {
  const text = String(value === undefined || value === null ? "" : value).trim();
  if (!/^\d{1,10}$/.test(text)) {
    return { valid: false, value: 0 };
  }
  const number = parseInt(text, 10);
  if (!Number.isSafeInteger(number) || number < 0 || number > upper) {
    return { valid: false, value: 0 };
  }
  return { valid: true, value: number };
}

function parseAddress(raw) {
  try {
    return host.parseUrl(raw);
  } catch (error) {
    return null;
  }
}

function httpAddress(raw) {
  const parsed = parseAddress(String(raw || "").trim());
  return parsed !== null && (parsed.scheme === "http" || parsed.scheme === "https") && parsed.hostname !== "" && !parsed.userInfo;
}

function resolveUrl(base, ref) {
  ref = String(ref || "").trim();
  if (ref === "") {
    return "";
  }
  ref = ref.replace(/\\\//g, "/").replace(/&amp;/g, "&");
  if (ref.startsWith("//")) {
    return "https:" + ref;
  }
  const parsed = parseAddress(ref);
  if (!parsed) {
    return "";
  }
  if (parsed.scheme !== "") {
    return parsed.href;
  }
  try {
    return host.resolveUrl(base, ref);
  } catch (error) {
    return "";
  }
}

function coverAddress(raw, pageUrl) {
  const resolved = resolveUrl(pageUrl, raw);
  if (!httpAddress(resolved) || resolved.startsWith("data:")) {
    return "";
  }
  return resolved.replace(/^http:/, "https:");
}

function htmlNodes(root, match) {
  const found = [];
  const pending = [root];
  while (pending.length > 0) {
    const node = pending.pop();
    if (node && match(node)) {
      found.push(node);
    }
    const children = (node && node.children) || [];
    for (let index = children.length - 1; index >= 0; index--) {
      pending.push(children[index]);
    }
  }
  return found;
}

function htmlAttr(node, name) {
  return node && node.attrs && typeof node.attrs[name] === "string" ? node.attrs[name] : "";
}

function hasClass(node, name) {
  return htmlAttr(node, "class").split(/\s+/).includes(name);
}

function textOf(node) {
  if (!node) {
    return "";
  }
  if (typeof node.text === "string") {
    return node.text;
  }
  let output = "";
  for (const child of node.children || []) {
    output += textOf(child);
  }
  return output;
}

function validPersonSlug(slug) {
  if (!/^(?:[A-Za-z0-9._~-]|%[0-9A-Fa-f]{2}){1,120}$/.test(slug)) {
    return false;
  }
  let decoded;
  try {
    decoded = decodeURIComponent(slug);
  } catch (error) {
    return false;
  }
  return decoded !== "" && !/[\s/?#&=]/.test(decoded);
}

function validCategory(category) {
  if (typeof category !== "string") {
    return false;
  }
  const separator = category.indexOf(":");
  if (separator < 1 || separator !== category.lastIndexOf(":")) {
    return false;
  }
  const kind = category.slice(0, separator);
  const slug = category.slice(separator + 1);
  if (!categoryKinds.includes(kind)) {
    return false;
  }
  if (kind === "actress" || kind === "maker") {
    return validPersonSlug(slug);
  }
  // 类型标签是站点中文名做 URL 编码，含 %XX，不能按纯字母数字校验。
  if (kind === "genre") {
    return validGenreSlug(slug);
  }
  return /^[A-Za-z0-9][A-Za-z0-9-]{0,63}$/.test(slug);
}

function validGenreSlug(slug) {
  if (!/^[A-Za-z0-9%][A-Za-z0-9%._~-]{0,220}$/.test(slug)) {
    return false;
  }
  let decoded = "";
  try {
    decoded = decodeURIComponent(slug);
  } catch (error) {
    return false;
  }
  // 站点有些类型名自带空格和括号（如「全高清 (FHD)」），编码后是 %20/%28，允许通过。
  // %23 在路径里就是字面 #，站点确实有「#个人摄影」这类类型，这里放行。
  return decoded !== "" && !/[\/?&=]/.test(decoded);
}

function categoryPath(category) {
  if (category === "") {
    return "/new";
  }
  const separator = category.indexOf(":");
  const kind = category.slice(0, separator);
  const slug = category.slice(separator + 1);
  if (kind === "list") {
    // 排序榜这类分类的 path 可能不是 /slug（例如 /new），以表里配置为准。
    for (const entry of listCategories) {
      if (entry.id === category && typeof entry.path === "string" && entry.path !== "") {
        return entry.path;
      }
    }
    return "/" + slug;
  }
  if (kind === "genre") {
    return "/genres/" + slug;
  }
  if (kind === "maker") {
    return "/makers/" + slug;
  }
  if (kind === "actress") {
    return "/actresses/" + slug;
  }
  return "/" + slug;
}

function normalizeSlug(value) {
  const slug = String(value || "").trim().toLowerCase();
  if (!slugPattern.test(slug) || reservedSlugs.includes(slug)) {
    return "";
  }
  return slug;
}

// ===== 番号互通（跨源换源）=====
// App 换源页从标题开头提取番号去其他源严格匹配。统一契约：
//   title = 纯番号（如 SSIS-959），name = 原始中文片名，number = 番号。
// 与 XP天堂小果 / 帝果 的改造保持一致，保证跨源按番号互通。
function validNumber(s) {
  if (!s) return "";
  const v = String(s).trim().toUpperCase();
  if (/[\u4E00-\u9FFF]/.test(v)) return "";
  if (!/[A-Z]/.test(v)) return "";
  if (/^[A-Z]{1,12}-\d{2,6}[A-Z]{0,3}$/.test(v)) return v;      // ABP-123 / MDSR-892A
  if (/^\d{2,6}[A-Z]{1,4}-?\d{2,6}$/.test(v)) return v;          // 259LUXU-123
  if (/^[A-Z]{2,8}\d{2,6}$/.test(v)) return v;                    // ABC123
  if (/^\d{1,4}[A-Z]{1,12}-\d{2,8}$/.test(v)) return v;          // 10MUSUME-123
  if (/^[A-Z0-9]{1,12}(?:-[A-Z0-9]{1,12}){1,3}$/.test(v) && /\d/.test(v)) return v; // FC2-PPV-1234567 / 多段番号
  return "";
}

// 番号本体：只保留字母、数字、连字符，去掉站点附加的 any 文字/空白/括号等。
// MissAV 的 slug 本身就是番号（可能带 -uncensored-leak 等后缀），规整后即为纯番号标题。
function plainCode(value) {
  let v = String(value || "").trim().toUpperCase();
  v = v.replace(/[^A-Z0-9-]/g, "");
  v = v.replace(/^-+|-+$/g, "");
  if (!/[A-Z]/.test(v) || !/\d/.test(v)) return "";
  return v;
}

// MissAV 的 slug 本身就是番号（如 ssis-959 / nhdtc-302 / fns-281），
// 但会被站点编进后缀（-uncensored-leak / -chinese-subtitle / -english-subtitle），
// 先剥离这些后缀再校验；slug 取不到时再退回标题正则提取。
function extractNumber(slug, title) {
  let base = String(slug || "").trim().toLowerCase();
  for (const rule of kindRules) {
    if (base.endsWith(rule.suffix)) {
      base = base.slice(0, -rule.suffix.length);
      break;
    }
  }
  // slug 本身就是番号：严格校验优先，失败时按「只留字母数字连字符」规整兜底，
  // 避免 fc2-ppv-1234567 / 10musume-123 等非常规番号落到中文片名上。
  const fromSlug = validNumber(base) || plainCode(base);
  if (fromSlug) return fromSlug;

  const t = String(title || "").trim();
  const head = /^([A-Za-z0-9][\w.\-]{1,40})\s+/.exec(t);
  if (head) {
    const n = validNumber(head[1]) || plainCode(head[1]);
    if (n) return n;
  }
  const any = /(?:^|[\s>\-])([A-Z]{1,12}-\d{2,6}[A-Z]{0,3}|[A-Z]{2,8}\d{2,6})(?=$|[\s<\-])/i.exec(t);
  return any ? (validNumber(any[1]) || plainCode(any[1])) : "";
}

// 按契约构造 drama 的标题三件套：
//   title  = 纯番号（字母+数字+连字符），绝不带「无码/中文字幕」等任何描述文字；
//   name   = 原始片名（详情/检索用，不影响列表标题）；
//   number = 番号（跨源互通）。
// top250 等榜单里有的番号会被站点塞进中文/描述文字，旧逻辑取不到番号就把整个中文
// 片名当标题显示，于是标题里出现「无码」。现在标题一律取番号本体，取不到就用规整
// 后的 slug，保证标题只显示番号（字母+数字）。
function applyNumberContract(drama, slug, rawTitle) {
  const original = String(rawTitle || "") !== "" ? String(rawTitle) : String(slug || "").toUpperCase();
  let num = extractNumber(slug, original);
  if (!num) num = plainCode(slug) || plainCode(original);
  const codeTitle = num || plainCode(slug) || String(slug || "").toUpperCase();
  drama.title = truncate(codeTitle, 512);
  drama.name = truncate(original, 512);
  drama.number = num;
  return num;
}

// 站点把"无码流出""中文字幕"直接编进 slug 后缀里，普通有码片没有后缀。
// 实测：/cn/uncensored-leak 下是 fns-281-uncensored-leak，/cn/chinese-subtitle 下是 idpc-028-chinese-subtitle。
const kindRules = [
  { suffix: "-uncensored-leak", label: "无码" },
  { suffix: "-english-subtitle", label: "英文字幕" },
  { suffix: "-chinese-subtitle", label: "中文字幕" },
];

function kindLabel(slug) {
  const value = String(slug || "").toLowerCase();
  for (const rule of kindRules) {
    if (value.length > rule.suffix.length && value.endsWith(rule.suffix)) {
      return rule.label;
    }
  }
  return "有码";
}

// 封面角标。播放器里封面左下角那块只有一个字段能塞，所以压成一串短的：
// 有码 / 无码 / 中文字幕，无码又带中字时给「无码·中字」。
// 后缀是站点自己标的，优先信后缀；标题里另写了「中文字幕」「無修正」的再补一次判断，
// 免得漏掉后缀没标、标题里却写了的片。
const chineseSubtitlePattern = /中文字幕|中字|簡体中文|简体中文|chinese\s*(?:sub|subtitle)/i;
const uncensoredPattern = /无码|無碼|無修正|uncensored/i;
const censoredPattern = /有码|有碼|\bcensored\b/i;

function kindFlags(slug, title) {
  const value = String(slug || "").toLowerCase();
  const text = String(title || "");
  const uncensored = value.endsWith("-uncensored-leak") ||
    (!censoredPattern.test(text) && uncensoredPattern.test(text));
  const chinese = value.endsWith("-chinese-subtitle") || chineseSubtitlePattern.test(text);
  const english = value.endsWith("-english-subtitle");
  return { uncensored, chinese, english };
}

function coverLabel(slug, title) {
  const flags = kindFlags(slug, title);
  if (flags.uncensored && flags.chinese) {
    return "无码·中字";
  }
  if (flags.uncensored) {
    return "无码";
  }
  if (flags.chinese) {
    return "中文字幕";
  }
  if (flags.english) {
    return "英文字幕";
  }
  return "有码";
}

function detailAddress(slug) {
  return baseUrl + languagePath + "/" + slug;
}

// 站点搜索支持的排序（页面「排序」下拉里的原始值）：
//   released_at 发行日期 / published_at 最近更新 / saved 收藏数 /
//   today_views 今日浏览数 / weekly_views 本週浏览数 / monthly_views 本月浏览数 / views 总浏览数
// 搜索默认走收藏数：?sort=saved，翻页接 &page=N（实测第 2 页内容正常递进）。
const searchSort = "saved";

// 搜索框里用「关键词 @别名」临时换排序，别名大小写、中英文都认。
// @默认 / @相关 表示回到站点自己的相关度排序（不带 sort 参数）。
const sortAliases = {
  saved: "saved",
  bookmark: "saved",
  bookmarks: "saved",
  favorite: "saved",
  favorites: "saved",
  "收藏": "saved",
  "收藏数": "saved",
  views: "views",
  view: "views",
  "浏览": "views",
  "总浏览": "views",
  "播放": "views",
  today: "today_views",
  "今日": "today_views",
  "今天": "today_views",
  week: "weekly_views",
  weekly: "weekly_views",
  "本周": "weekly_views",
  "本週": "weekly_views",
  month: "monthly_views",
  monthly: "monthly_views",
  "本月": "monthly_views",
  release: "released_at",
  released: "released_at",
  "最新": "released_at",
  "最热": "views",
  "发行": "released_at",
  "發行": "released_at",
  update: "published_at",
  updated: "published_at",
  "更新": "published_at",
  "最近更新": "published_at",
  default: "",
  related: "",
  "默认": "",
  "默認": "",
  "相关": "",
};

// 只在「末尾」出现的 @别名 才当排序开关，中间带 @ 的词（如 a@b.com）原样搜索。
const sortSuffixPattern = /^(.*\S)\s*(?:@|＠|#sort:)\s*([A-Za-z_]{1,20}|[\u4e00-\u9fa5]{1,6})$/;

function parseSearchQuery(raw) {
  const text = String(raw || "").trim();
  const match = text.match(sortSuffixPattern);
  if (!match) {
    return { query: text, sort: searchSort };
  }
  const keyword = match[1].trim();
  const alias = match[2].toLowerCase();
  if (keyword === "" || !Object.prototype.hasOwnProperty.call(sortAliases, alias)) {
    return { query: text, sort: searchSort };
  }
  return { query: keyword, sort: sortAliases[alias] };
}

function categorySort(category) {
  for (const entry of listCategories) {
    if (entry.id === category && typeof entry.sort === "string") {
      return entry.sort;
    }
  }
  return "";
}

function catalogAddress(path, page, query, sort) {
  const order = typeof sort === "string" ? sort : "";
  const params = [];
  if (order !== "") {
    params.push("sort=" + order);
  }
  if (page > 1) {
    params.push("page=" + page);
  }
  const suffix = params.length > 0 ? "?" + params.join("&") : "";
  if (query !== "") {
    return baseUrl + languagePath + "/search/" + encodeURIComponent(query) + suffix;
  }
  return baseUrl + languagePath + path + suffix;
}

function requestPage(address) {
  let response = null;
  try {
    response = host.fetch({
      method: "GET",
      url: address,
      headers: { "User-Agent": userAgent, Accept: "text/html,application/xhtml+xml", Referer: currentOrigin() + "/" },
      limit: maxBodyBytes,
      timeoutMs: pageTimeoutMs,
      direct: true,
      followRedirects: true,
    });
  } catch (error) {
    response = host.fetchText({ url: address, referer: currentOrigin() + "/" });
  }
  const body = response && typeof response.body === "string" ? response.body : "";
  if (body === "") {
    throw new Error("MissAV 页面响应为空，请稍后重试");
  }
  if (body.length > maxBodyBytes) {
    throw new Error("MissAV 页面响应过大");
  }
  return { html: body, pageUrl: (response && response.url) || address };
}

function fetchPage(address) {
  const tried = [];
  let lastError = null;
  // 最多换两个域：首选挂了换下一个，两个都挂才把错误抛出去。
  for (let attempt = 0; attempt < 2; attempt++) {
    const origin = currentOrigin();
    if (tried.indexOf(origin) >= 0) {
      break;
    }
    tried.push(origin);
    try {
      return readPageOnce(swapOrigin(address, origin));
    } catch (error) {
      lastError = error;
      setOrigin(nextOrigin(origin));
    }
  }
  throw lastError || new Error("MissAV 所有镜像都取不到页面，请稍后重试");
}

function readPageOnce(address) {
  const first = requestPage(address);
  const refresh = first.html.match(refreshPattern);
  if (!refresh) {
    return first;
  }
  const target = refresh[1].trim().replace(/^['"]+|['"]+$/g, "");
  if (target === "" || target === address || target === first.pageUrl || !httpAddress(target)) {
    return first;
  }
  const second = requestPage(target);
  return second.html.length >= first.html.length ? second : first;
}

function slugOfLink(raw, pageUrl) {
  const address = resolveUrl(pageUrl, raw);
  if (!httpAddress(address)) {
    return "";
  }
  const parsed = parseAddress(address);
  const path = String(parsed.path || "").replace(/\/+$/, "");
  const match = path.match(/\/cn\/([A-Za-z0-9][A-Za-z0-9_-]{0,79})$/);
  if (!match) {
    return "";
  }
  return normalizeSlug(match[1]);
}

function durationSeconds(text) {
  const parts = String(text).trim().split(":").map((part) => parseInt(part, 10));
  if (parts.some((part) => !Number.isSafeInteger(part) || part < 0)) {
    return 0;
  }
  if (parts.length === 3) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  if (parts.length === 2) {
    return parts[0] * 60 + parts[1];
  }
  return 0;
}

function cardOf(node, pageUrl) {
  let slug = "";
  let cover = "";
  let title = "";
  let duration = 0;
  for (const child of htmlNodes(node, () => true)) {
    if (slug === "" && child.tag === "a") {
      slug = slugOfLink(htmlAttr(child, "href"), pageUrl);
    }
    if (cover === "" && child.tag === "img") {
      cover = coverAddress(firstNonEmpty(htmlAttr(child, "data-src"), htmlAttr(child, "src")), pageUrl);
    }
    if (duration === 0 && child.tag === "span") {
      const text = textOf(child).trim();
      if (/^\d{1,2}:\d{2}(?::\d{2})?$/.test(text)) {
        duration = durationSeconds(text);
      }
    }
    if (title === "" && hasClass(child, "my-2")) {
      const link = htmlNodes(child, (entry) => entry.tag === "a")[0];
      if (link) {
        title = textOf(link).replace(/\s+/g, " ").trim();
      }
    }
  }
  return { slug, cover, title, duration };
}

function dramaOf(card) {
  const title = card.title !== "" ? card.title : card.slug.toUpperCase();
  const drama = {
    id: host.dramaId(card.slug),
    source: host.source,
    sourceId: card.slug,
    title: truncate(title, 512),
    name: truncate(title, 512),
    number: "",
    desc: "",
    intro: "",
    cover: card.cover,
    coverUrl: card.cover,
    episodeCount: 1,
    totalEpisode: 1,
    categoryName: "影片",
    channelName: channel,
  };
  if (card.duration > 0 && card.duration <= 7200) {
    drama.durationMs = card.duration * 1000;
  }
  // 列表卡片上直接挂"有码/无码/中文字幕"，跟详情页保持一致。
  const kind = kindLabel(card.slug);
  drama.tags = [kind];
  // 封面角标：badge 是播放器认的字段（Detail 封面左下角），remark 是旧版/分支版本读的那一个，
  // 两个写成同一个标签不冲突，哪一版装上都能看见。
  const label = coverLabel(card.slug, card.title);
  drama.badge = label;
  drama.remark = label;
  // 番号互通：title=纯番号，name=原中文片名，number=番号。
  applyNumberContract(drama, card.slug, title);
  return drama;
}

function parseCatalog(html, pageUrl) {
  const document = host.parseHtml(html);
  const items = [];
  const seen = new Set();
  for (const node of htmlNodes(document, (entry) => entry.tag === "div" && hasClass(entry, "thumbnail") && hasClass(entry, "group"))) {
    const card = cardOf(node, pageUrl);
    if (card.slug === "" || seen.has(card.slug)) {
      continue;
    }
    seen.add(card.slug);
    items.push(dramaOf(card));
    if (items.length >= maxCards) {
      break;
    }
  }
  return { document, items };
}

function hasNextPage(document, page) {
  const nextPage = new RegExp("[?&]page=" + (page + 1) + "(?:&|$)");
  for (const node of htmlNodes(document, (entry) => entry.tag === "a")) {
    if (htmlAttr(node, "rel").split(/\s+/).includes("next")) {
      return true;
    }
    if (nextPage.test(htmlAttr(node, "href"))) {
      return true;
    }
  }
  return false;
}

function totalOf(document) {
  for (const node of htmlNodes(document, (entry) => entry.tag === "p")) {
    const match = textOf(node).trim().match(/^([0-9]{1,9})\s*条/);
    if (match) {
      return parseInt(match[1], 10);
    }
  }
  return null;
}

function fetchCatalog(page, category, query, sort) {
  if (!Number.isInteger(page) || page < 1 || page > maxPage) {
    throw new Error("MissAV 目录页码无效");
  }
  if (byteLength(query) > maxQueryBytes) {
    throw new Error("MissAV 搜索词过长");
  }
  if (category !== "" && !validCategory(category)) {
    throw new Error("MissAV 目录分类无效");
  }
  // sort 显式传空串＝按站点相关度排序；传 undefined 才用默认值，两者不能混。
  const order = typeof sort === "string" ? sort : (query !== "" ? searchSort : categorySort(category));
  const address = catalogAddress(categoryPath(category), page, query, order);
  const { html, pageUrl } = fetchPage(address);
  const { document, items } = parseCatalog(html, pageUrl);
  const personCategory = category.startsWith("actress:") || category.startsWith("maker:");
  if (items.length === 0 && query === "" && !personCategory) {
    throw new Error("MissAV 未返回影片列表，请稍后重试");
  }
  const result = { items, hasMore: hasNextPage(document, page) };
  if (query !== "") {
    const total = totalOf(document);
    if (total !== null && total >= items.length) {
      result.total = total;
    }
  }
  return result;
}

function metaValues(document, key) {
  const values = [];
  const wanted = key.toLowerCase();
  for (const node of htmlNodes(document, (entry) => entry.tag === "meta")) {
    const name = firstNonEmpty(htmlAttr(node, "property"), htmlAttr(node, "name")).toLowerCase();
    if (name !== wanted) {
      continue;
    }
    const content = htmlAttr(node, "content").trim();
    if (content !== "" && !values.includes(content)) {
      values.push(content);
    }
  }
  return values;
}

function unpackPacked(text, count, words) {
  let output = text;
  for (let index = count - 1; index >= 0; index--) {
    const token = index.toString(36);
    const word = words[index] === undefined ? token : words[index];
    output = output.replace(new RegExp("\\b" + token + "\\b", "g"), word);
  }
  return output;
}

// 详情页把播放清单包在 eval(function(p,a,c,k,e,d){...}) 里，k 是单词表，
// p 中的数字是单词表下标。解包后拿到 surrit 的 UUID 与分辨率目录。
function packedPlaylists(html) {
  const found = [];
  packedPattern.lastIndex = 0;
  let match;
  while ((match = packedPattern.exec(html)) !== null && found.length < 4) {
    const count = parseInt(match[3], 10);
    const words = match[4].split("|");
    if (!Number.isSafeInteger(count) || count < 1 || count > 4096 || words.length !== count) {
      continue;
    }
    found.push(unpackPacked(match[1], count, words));
  }
  return found;
}

function playlistOf(raw) {
  const address = resolveUrl(currentOrigin() + "/", raw);
  if (!httpAddress(address)) {
    return "";
  }
  const parsed = parseAddress(address);
  const match = String(parsed.path || "").match(jmpresPattern);
  if (!match) {
    return "";
  }
  const file = match[2];
  if (file !== "playlist.m3u8" && !validVariantOf(file)) {
    return "";
  }
  return currentOrigin() + "/jmpres/" + parsed.hostname.toLowerCase() + "/" + match[1] + "/" + file;
}

// 720p/video.m3u8 与 1280x720/video.m3u8 两种变体目录都要校验数值范围。
function validVariantOf(file) {
  const packed = file.match(/^(\d{2,4})x(\d{2,4})\/video\.m3u8$/);
  if (packed) {
    const width = parseInt(packed[1], 10);
    const height = parseInt(packed[2], 10);
    return width >= 256 && width <= 7680 && height >= 144 && height <= 4320;
  }
  const shortP = file.match(/^(\d{3,4})p\/video\.m3u8$/);
  if (shortP) {
    const height = parseInt(shortP[1], 10);
    return height >= 144 && height <= 4320;
  }
  return false;
}

function playUrlsOf(html) {
  const urls = [];
  const add = (raw) => {
    const address = playlistOf(raw);
    if (address !== "" && !urls.includes(address)) {
      urls.push(address);
    }
  };
  for (const text of packedPlaylists(html)) {
    playlistPattern.lastIndex = 0;
    let match;
    while ((match = playlistPattern.exec(text)) !== null && urls.length < 8) {
      add(match[0]);
    }
  }
  if (urls.length === 0) {
    playlistPattern.lastIndex = 0;
    let match;
    while ((match = playlistPattern.exec(html)) !== null && urls.length < 8) {
      add(match[0]);
    }
  }
  return urls;
}

function headerValue(headers, name) {
  if (!headers || typeof headers !== "object") {
    return "";
  }
  const wanted = String(name).toLowerCase();
  for (const key of Object.keys(headers)) {
    if (String(key).toLowerCase() === wanted) {
      const value = headers[key];
      if (typeof value === "string") {
        return value;
      }
      if (Array.isArray(value) && typeof value[0] === "string") {
        return value[0];
      }
    }
  }
  return "";
}

// jmpres 只是跳板：清单 302 到一台动态分配的主机（vsdNNN.vcjuligi.com 之类），
// 那台主机的清单不需要 Referer，分片才需要，所以先把最终清单地址取出来给播放器。
// 302 落到的清单地址少了 CDN 的 /c 段，按它拼分片只会拿到占位图，这里补回去。
function withCdnPrefix(address) {
  const parsed = parseAddress(address);
  const path = String(parsed.path || "");
  if (path.startsWith("/c/")) {
    return address;
  }
  const match = path.match(/^\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/(?:playlist\.m3u8|\d{2,4}x\d{2,4}\/video\.m3u8|\d{3,4}p\/video\.m3u8)$/i);
  if (!match) {
    return address;
  }
  const authority = parsed.host !== "" ? parsed.host : parsed.hostname;
  return parsed.scheme + "://" + authority + "/c" + path;
}

// —— CDN 直连镜像 ——
// 实测这批 CDN 不校验 Referer：清单和分片带不带都回 200。
// 所以只要拿到 uuid 与码率目录，就能直接构造地址，完全绕开站点 /jmpres/ 那一跳。
// 其余域名（vsd990–995、vcjuligi 全系）会 302 到 r2.lirober.com/tip9527.jpg（23111 字节占位图）。
// 排序按「清单拉取快」优先，因为那才是点开就播的那一下：
//   vcmathe 清单 0.11–0.17s，vcsheaye 0.20–0.40s。
// 分片吞吐五域差不到 12%（2.27–2.94 MB/s），所以吞吐不做首要依据。
const cdnSeedHosts = [
  "vsd998.vcmathe.com",
  "vsd999.vcmathe.com",
  "vsd998.vcsheaye.cc",
  "vsd998.vckeepw.top",
  "vsd999.vckeepw.top",
];

// 同一 uuid 在多个域上内容一致，全部给出让播放器自己挑，哪台卡就换哪台。
function mirrorVariantsOf(address, referer) {
  const parts = variantPartsOf(address);
  if (!parts) {
    return [];
  }
  const parsed = parseAddress(address);
  const current = String(parsed.hostname || parsed.host || "").toLowerCase();
  const scheme = parsed.scheme || "https";
  const out = [];
  for (const seed of cdnSeedHosts) {
    if (seed === current) {
      continue;
    }
    const url = scheme + "://" + seed + "/c/" + parts.uuid + "/" + parts.file;
    out.push({ url: url, referer: referer, quality: qualityOf(url) });
  }
  return out;
}

// —— CDN 域缓存 ——
// 实测：详情页给的清单要过站内 /jmpres/ 一次 302，落地约 740ms；
// 而认得的 CDN 域直连只要 130ms。所以把验证过的域记下来，下一部片直接拼 /c/<uuid>/... 过去。
const cdnHostKey = "missav-cdnhost:v1";
const cdnRankKey = "missav-cdnrank:v1";
const cdnHostMs = 6 * 60 * 60 * 1000;

// 每个域拉清单的耗时做指数平滑，下次按快的先试。
function cdnRanks() {
  try {
    const raw = host.cacheGet(cdnRankKey);
    const list = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (!Array.isArray(list)) {
      return [];
    }
    return list
      .filter((item) => item && typeof item.host === "string" && Number.isFinite(item.ms))
      .slice(0, 8);
  } catch (error) {
    return [];
  }
}

function noteCdnSpeed(hostname, ms) {
  const host = String(hostname || "").toLowerCase();
  if (host === "" || !Number.isFinite(ms) || ms <= 0 || ms > 20000) {
    return;
  }
  const list = cdnRanks();
  const found = list.find((item) => item.host === host);
  if (found) {
    found.ms = Math.round(found.ms * 0.6 + ms * 0.4);
  } else {
    list.push({ host: host, ms: Math.round(ms) });
  }
  list.sort((left, right) => left.ms - right.ms);
  try {
    host.cacheSet(cdnRankKey, JSON.stringify(list.slice(0, 6)), cdnHostMs);
  } catch (error) {
    /* 记不住不影响本次 */
  }
}

function cachedCdnHost() {
  try {
    const value = host.cacheGet(cdnHostKey);
    return typeof value === "string" ? value.toLowerCase() : "";
  } catch (error) {
    return "";
  }
}

// 候选域顺序：先按学到的速度排，再把上次成功但没有排名的域补在最后。
function orderedCdnHosts() {
  const ranked = cdnRanks().map((item) => item.host);
  const known = cachedCdnHost();
  if (known !== "" && ranked.indexOf(known) < 0) {
    ranked.push(known);
  }
  // 一条记录都没有（首次装、清过缓存）就直接上种子域，别先去站点那一跳浪费 1.5 秒。
  if (ranked.length === 0) {
    return cdnSeedHosts.slice(0, 2);
  }
  return ranked.slice(0, 2);
}

function setCachedCdnHost(hostname) {
  const value = String(hostname || "").toLowerCase();
  if (value === "") {
    return;
  }
  try {
    host.cacheSet(cdnHostKey, value, cdnHostMs);
  } catch (error) {
    /* 缓存写不进去就继续走 302 */
  }
}

function variantPartsOf(address) {
  const parsed = parseAddress(address);
  const path = String(parsed.path || "");
  const match = path.match(/\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/(playlist\.m3u8|\d{2,4}x\d{2,4}\/video\.m3u8|\d{3,4}p\/video\.m3u8)$/i);
  return match ? { uuid: match[1], file: match[2] } : null;
}

// 主清单没有码率目录，按实测可用的两种目录名补一个。
function guessedVariantOf(file) {
  if (file !== "playlist.m3u8") {
    return [file];
  }
  // 有的片只有 720p 目录，有的只有 1280x720；上次哪种能过就先试哪种。
  let known = "";
  try {
    known = host.cacheGet("missav-cdnvariant:v1") || "";
  } catch (error) {
    known = "";
  }
  const all = ["1280x720/video.m3u8", "720p/video.m3u8"];
  if (typeof known !== "string" || known === "") {
    return all;
  }
  return [known].concat(all.filter((item) => item !== known));
}

function setCachedVariant(file) {
  const match = String(file || "").match(/^(\d{2,4}x\d{2,4}|\d{3,4}p)\/video\.m3u8$/);
  if (!match) {
    return;
  }
  try {
    host.cacheSet("missav-cdnvariant:v1", match[0], cdnHostMs);
  } catch (error) {
    /* 记不住也不影响 */
  }
}

function playlistLooksReal(response) {
  if (!response) {
    return false;
  }
  const body = typeof response.body === "string" ? response.body : "";
  const finalUrl = String(response.url || "");
  return body.indexOf("#EXTM3U") === 0 && body.indexOf("#EXTINF") > 0 && !/tip9527|shimg\.piccdn/i.test(finalUrl);
}

function finalMediaAddress(address, referer) {
  const parts = variantPartsOf(address);
  if (parts) {
    // 探测用短超时：慢域由后面的站点反代兜底，不在这里干等。
    const probeTimeoutMs = 6000;
    const files = guessedVariantOf(parts.file).slice(0, 2);
    for (const hostName of orderedCdnHosts()) {
      const file = files[0];
      const guess = "https://" + hostName + "/c/" + parts.uuid + "/" + file;
      const started = Date.now();
      const quick = readMediaOnce(guess, referer, probeTimeoutMs);
      const costMs = Date.now() - started;
      if (playlistLooksReal(quick)) {
        noteCdnSpeed(hostName, costMs);
        setCachedCdnHost(hostName);
        setCachedVariant(file);
        return { address: guess, playlist: String(quick.body || "") };
      }
    }
  }
  // 直连没成才走站点反代兜底，最多两轮，避免慢站把整次调用拖到十几秒。
  for (let attempt = 0; attempt < 2; attempt++) {
    const first = readMediaOnce(address, referer);
    if (!first) {
      continue;
    }
    const body = typeof first.body === "string" ? first.body : "";
    const finalUrl = typeof first.url === "string" ? first.url.trim() : "";
    if (!body.startsWith("#EXTM3U")) {
      continue;
    }
    const candidate = withCdnPrefix(httpAddress(finalUrl) ? finalUrl : address);
    if (!httpAddress(candidate)) {
      continue;
    }
    const again = readMediaOnce(candidate, referer);
    if (again && typeof again.body === "string" && again.body.startsWith("#EXTM3U")) {
      setCachedCdnHost(parseAddress(candidate).hostname || parseAddress(candidate).host || "");
      setCachedVariant(parts ? parts.file : "");
      return { address: candidate, playlist: again.body };
    }
  }
  return { address: "", playlist: "" };
}

// 有的 CDN 域会回一张 23KB 的占位图，只有真给 #EXTM3U 的才算可用，所以每次都要看内容再定。
function readMediaOnce(address, referer, timeoutMs) {
  try {
    return host.fetch({
      method: "GET",
      url: address,
      headers: { "User-Agent": userAgent, Accept: "*/*", Referer: referer },
      limit: 200000,
      timeoutMs: Number.isFinite(timeoutMs) && timeoutMs > 0 ? timeoutMs : pageTimeoutMs,
      direct: true,
      followRedirects: true,
    });
  } catch (error) {
    return null;
  }
}

function qualityOf(address) {
  const text = String(address);
  const shortP = text.match(/\/(\d{3,4})p\/video\.m3u8$/);
  if (shortP) {
    const height = parseInt(shortP[1], 10);
    return Number.isSafeInteger(height) && height >= 144 && height <= 4320 ? height : 0;
  }
  const match = text.match(/\/(\d{2,4})x(\d{2,4})\/video\.m3u8$/);
  if (!match) {
    return 0;
  }
  const width = parseInt(match[1], 10);
  const height = parseInt(match[2], 10);
  return Number.isSafeInteger(width) && Number.isSafeInteger(height) ? Math.min(width, height) : 0;
}

function cacheKey(slug) {
  return "missav-play-" + slug;
}

function readPlayCache(slug) {
  const raw = host.cacheGet(cacheKey(slug));
  if (typeof raw !== "string" || raw === "") {
    return null;
  }
  let value;
  try {
    value = JSON.parse(raw);
  } catch (error) {
    return null;
  }
  if (!isRecord(value) || typeof value.url !== "string" || !Array.isArray(value.urls) || value.urls.length === 0) {
    return null;
  }
  const urls = value.urls.filter((entry) => typeof entry === "string" && httpAddress(entry)).slice(0, 8);
  if (urls.length === 0) {
    return null;
  }
  return { at: Number(value.at) || 0, url: value.url, urls, finalTried: value.finalTried === true };
}

function writePlayCache(slug, pageUrl, urls, finalTried) {
  host.cacheSet(cacheKey(slug), JSON.stringify({ at: Date.now(), url: pageUrl, urls: urls.slice(0, 8), finalTried: finalTried === true }), playCacheMs);
}

// 女优与发行商页面的卡片链接形如 /cn/actresses/<百分号编码的名字>，
// 名字里可能出现空格、撇号、日文，所以分类 id 里保留编码原样，拼接路径时直接用。
function peopleFromPage(html, pageUrl, kind, limit) {
  const document = host.parseHtml(html);
  const list = [];
  const seen = new Set();
  const pathPattern = kind === "actress" ? /\/cn\/actresses\/([^/]+)$/ : /\/cn\/makers\/([^/]+)$/;
  for (const node of htmlNodes(document, (entry) => entry.tag === "a")) {
    if (list.length >= limit) {
      break;
    }
    const address = resolveUrl(pageUrl, htmlAttr(node, "href"));
    if (!httpAddress(address)) {
      continue;
    }
    const parsed = parseAddress(address);
    const match = String(parsed.path || "").replace(/\/+$/, "").match(pathPattern);
    if (!match) {
      continue;
    }
    const slug = match[1];
    if (seen.has(slug) || !validPersonSlug(slug)) {
      continue;
    }
    let decodedSlug = slug;
    try {
      decodedSlug = decodeURIComponent(slug).toLowerCase();
    } catch (error) {
      decodedSlug = slug.toLowerCase();
    }
    // /cn/actresses/ranking 是排行榜入口，不是具体女优，要排除。
    if (reservedSlugs.includes(decodedSlug)) {
      continue;
    }
    let name = textOf(node).replace(/\s+/g, " ").trim();
    if (name === "") {
      const image = htmlNodes(node, (entry) => entry.tag === "img")[0];
      name = image ? htmlAttr(image, "alt").replace(/\s+/g, " ").trim() : "";
    }
    if (name === "") {
      try {
        name = decodeURIComponent(slug);
      } catch (error) {
        name = slug;
      }
    }
    if (name === "" || Array.from(name).length > 48) {
      continue;
    }
    seen.add(slug);
    list.push({ id: kind + ":" + slug, name: (kind === "actress" ? "女优 · " : "发行商 · ") + name });
  }
  return list;
}

function peopleCategories() {
  const raw = host.cacheGet(peopleCacheKey);
  if (typeof raw === "string" && raw !== "") {
    try {
      const cached = JSON.parse(raw);
      if (Array.isArray(cached) && cached.length > 0) {
        return cached.filter((entry) => isRecord(entry) && typeof entry.id === "string" && typeof entry.name === "string" && validCategory(entry.id));
      }
    } catch (error) {
      // 缓存损坏就重新抓页
    }
  }
  const list = [];
  const jobs = [
    { address: baseUrl + languagePath + "/actresses", kind: "actress", limit: 36 },
    { address: baseUrl + languagePath + "/makers", kind: "maker", limit: 24 },
  ];
  for (const job of jobs) {
    try {
      const { html, pageUrl } = fetchPage(job.address);
      for (const entry of peopleFromPage(html, pageUrl, job.kind, job.limit)) {
        list.push(entry);
      }
    } catch (error) {
      continue;
    }
  }
  if (list.length > 0) {
    host.cacheSet(peopleCacheKey, JSON.stringify(list), peopleCacheMs);
  }
  return list;
}

// ===== 演员接口（供 App 外部头像库按名字+别名匹配）=====
// App 的演员头像回退用演员 name / aliases 去 gfriends·Wikipedia 等库匹配，
// 模块不导出 actresses 时只能走文本兜底（扫不到 drama.actors），演员和头像都出不来。
// 这里从详情页解析主演：og:video:actor 给名字，/cn/actresses/<slug> 链接给头像与规范名。
function actressEntry(name, avatarUrl, sourceId) {
  const clean = String(name || "").replace(/\s+/g, " ").trim();
  if (clean === "" || Array.from(clean).length > 48) return null;
  let slug = "";
  try {
    slug = encodeURIComponent(clean).toLowerCase();
  } catch (error) {
    slug = String(clean).toLowerCase();
  }
  // aliases 放去括号后的主干与括号内片段，扩大 App 头像库命中面
  // （如「枫可怜 (田中柠檬)」→ 枫可怜 + 田中柠檬）。
  const aliases = [];
  const pushAlias = (v) => {
    const t = String(v || "").replace(/\s+/g, " ").trim();
    if (t !== "" && t !== clean && aliases.indexOf(t) < 0 && Array.from(t).length <= 48) aliases.push(t);
  };
  const stripped = clean.replace(/[（(][^）)]*[）)]/g, "").replace(/\s+/g, " ").trim();
  pushAlias(stripped);
  for (const pattern of [/[（(]([^）)]+)[）)]/g, /[\[【]([^\[\]】]+)[\]】]/g]) {
    let m;
    while ((m = pattern.exec(clean)) !== null) pushAlias(m[1]);
  }
  const id = "actress:" + slug;
  return {
    id: id,
    sourceId: sourceId && sourceId !== "" ? sourceId : slug,
    name: clean,
    title: clean,
    aliases: aliases,
    role: "actress",
    gender: "female",
    avatarUrl: httpAddress(avatarUrl) ? String(avatarUrl).replace(/^http:/, "https:") : "",
    url: baseUrl + languagePath + "/actresses/" + slug,
    source: host.source
  };
}

function actresses(sourceId) {
  const slug = normalizeSlug(sourceId);
  if (slug === "") {
    return { items: [] };
  }
  let html = "";
  let pageUrl = detailAddress(slug);
  try {
    const page = fetchPage(pageUrl);
    html = page.html;
    pageUrl = page.pageUrl;
  } catch (error) {
    return { items: [] };
  }
  const document = host.parseHtml(html);

  // 名字：og:video:actor（可能多个）
  const names = metaValues(document, "og:video:actor");

  // 头像 + 规范名：详情页里的 /cn/actresses/<slug> 链接，img 作为头像
  const avatarByName = {};
  const nameBySlug = {};
  for (const node of htmlNodes(document, (entry) => entry.tag === "a")) {
    const href = htmlAttr(node, "href");
    const matched = String(href || "").match(/\/actresses\/([^/?#]+)/i);
    if (!matched) continue;
    let slugName = matched[1];
    try { slugName = decodeURIComponent(slugName); } catch (error) { /* 保留原值 */ }
    const img = htmlNodes(node, (entry) => entry.tag === "img")[0];
    const avatar = img ? coverAddress(firstNonEmpty(htmlAttr(img, "data-src"), htmlAttr(img, "src")), pageUrl) : "";
    let label = textOf(node).replace(/\s+/g, " ").trim();
    if (label === "" && img) label = String(htmlAttr(img, "alt") || "").trim();
    if (slugName && !nameBySlug[slugName.toLowerCase()]) {
      nameBySlug[slugName.toLowerCase()] = label || slugName;
    }
    if (avatar && slugName) {
      const key = (label || slugName).toLowerCase();
      if (!avatarByName[key]) avatarByName[key] = avatar;
    }
  }

  const out = [];
  const seen = {};
  for (const raw of names) {
    const name = String(raw || "").replace(/\s+/g, " ").trim();
    if (name === "") continue;
    const avatar = avatarByName[name.toLowerCase()] || "";
    const entry = actressEntry(name, avatar, "");
    if (!entry || seen[entry.id]) continue;
    seen[entry.id] = true;
    out.push(entry);
  }
  // og:video:actor 缺失时，退回 /actresses/ 链接里的名字
  if (out.length === 0) {
    for (const key of Object.keys(nameBySlug)) {
      const entry = actressEntry(nameBySlug[key], avatarByName[key] || "", "");
      if (!entry || seen[entry.id]) continue;
      seen[entry.id] = true;
      out.push(entry);
    }
  }
  return { items: out.slice(0, 32) };
}

function actressSlugOf(actress) {
  const raw = actress && (actress.sourceId || actress.id || actress.name);
  let value = String(raw || "").trim();
  if (value.indexOf(":") >= 0) value = value.slice(value.lastIndexOf(":") + 1);
  try { value = decodeURIComponent(value); } catch (error) { /* 保留原值 */ }
  return value.trim().toLowerCase();
}

function actressWorks(actress, page, filter) {
  const slug = actressSlugOf(actress);
  if (slug === "") {
    return { items: [], hasMore: false, degraded: true, warning: "缺少演员 ID" };
  }
  const p = Number.isInteger(page) && page >= 1 ? page : 1;
  const category = "actress:" + encodeURIComponent(slug);
  // App 演员作品页传通用排序键：全部=''、最新='release'、最热='views'。
  // 必须映射成站点原生 sort 值再传给 fetchCatalog，否则三个 tab 都用默认排序、结果一样。
  const alias = String(filter || "").trim().toLowerCase();
  const sort = alias === "" ? "" : (Object.prototype.hasOwnProperty.call(sortAliases, alias) ? sortAliases[alias] : "");
  try {
    const result = fetchCatalog(p, category, "", sort);
    return {
      items: result.items,
      dramas: result.items,
      list: result.items,
      hasMore: result.hasMore === true,
      page: p,
      degraded: false,
      warning: ""
    };
  } catch (error) {
    return { items: [], hasMore: false, degraded: true, warning: "暂时无法获取该演员作品" };
  }
}

module.exports = {
  validCategory,

  actresses: actresses,
  actressWorks: actressWorks,

  categories() {
    const categories = listCategories.map((entry) => ({ id: entry.id, name: entry.name }));
    const seen = {};
    for (const entry of categories) {
      seen[entry.id] = true;
    }
    for (const entry of tagCategories) {
      if (seen[entry.id]) {
        continue;
      }
      seen[entry.id] = true;
      categories.push({ id: entry.id, name: entry.name });
    }
    for (const entry of peopleCategories()) {
      categories.push({ id: entry.id, name: entry.name });
    }
    return categories;
  },

  catalogPage(page, category) {
    return fetchCatalog(page, category, "");
  },

  search(page, query) {
    if (typeof query !== "string") {
      throw new Error("MissAV 搜索词无效");
    }
    // 支持「关键词 @排序」，例如：三上 @views / 巨乳 @今日 / ssis @默认
    const parsed = parseSearchQuery(query);
    if (parsed.query === "") {
      throw new Error("MissAV 搜索词无效");
    }
    return fetchCatalog(page, "", parsed.query, parsed.sort);
  },

  detail(sourceId) {
    const slug = normalizeSlug(sourceId);
    if (slug === "") {
      throw new Error("MissAV 影片 ID 无效");
    }
    const { html, pageUrl } = fetchPage(detailAddress(slug));
    const document = host.parseHtml(html);
    const heading = htmlNodes(document, (entry) => entry.tag === "h1")[0];
    const title = firstNonEmpty(
      metaValues(document, "og:title")[0],
      heading ? textOf(heading) : "",
      slug.toUpperCase()
    );
    if (title === "") {
      throw new Error("MissAV 详情页标题缺失，请刷新详情");
    }
    const cover = coverAddress(firstNonEmpty(metaValues(document, "og:image")[0], metaValues(document, "twitter:image")[0]), pageUrl);
    const desc = truncate(firstNonEmpty(metaValues(document, "og:description")[0], metaValues(document, "description")[0]), 12000);
    const keywords = firstNonEmpty(metaValues(document, "keywords")[0], "");
    const tags = [];
    for (const value of keywords.split(",")) {
      const tag = value.trim();
      if (tag !== "" && tag.length <= 48 && !tags.includes(tag) && tags.length < 32) {
        tags.push(tag);
      }
    }
    const release = releaseDate(firstNonEmpty(metaValues(document, "og:video:release_date")[0]));
    const duration = webInteger(firstNonEmpty(metaValues(document, "og:video:duration")[0]), 604800);
    const actors = metaValues(document, "og:video:actor").slice(0, 32);
    const drama = {
      id: host.dramaId(slug),
      source: host.source,
      sourceId: slug,
      title: truncate(title, 512),
      name: truncate(title, 512),
      number: "",
      desc,
      intro: desc,
      cover,
      coverUrl: cover,
      episodeCount: 1,
      totalEpisode: 1,
      categoryName: "影片",
      channelName: channel,
    };
    // 番号互通：title=纯番号，name=原中文片名，number=番号。
    applyNumberContract(drama, slug, title);
    const kind = kindLabel(slug);
    if (tags.length > 0) {
      drama.tags = tags.indexOf(kind) >= 0 ? tags : [kind].concat(tags);
    } else {
      drama.tags = [kind];
    }
    const label = coverLabel(slug, title);
    drama.badge = label;
    drama.remark = label;
    if (actors.length > 0) {
      drama.actors = actors;
    }
    if (release !== "") {
      drama.onlineDate = release;
    }
    if (duration.valid && duration.value > 0) {
      drama.durationMs = duration.value * 1000;
    }
    const urls = playUrlsOf(html);
    if (urls.length > 0) {
      writePlayCache(slug, pageUrl, urls);
    }
    const chapters = [{
      id: host.chapterId(slug, "1"),
      source: host.source,
      title: "正片",
      currentEpisode: 1,
      videoUrl: playScheme + slug,
      pageUrl,
      referer: pageUrl,
    }];
    return { drama, chapters };
  },

  resolveMedia(task) {
    const failure = "MissAV 播放分集信息无效，请刷新详情";
    const dramaId = String((task && task.dramaId) || "").trim();
    const separator = dramaId.indexOf(":");
    const sourceId = separator < 0 ? "" : dramaId.slice(separator + 1).trim();
    const chapterId = String((task && task.chapter && task.chapter.id) || "");
    const prefix = host.chapterId(sourceId, "");
    if (separator < 0 || normalizeSlug(sourceId) !== sourceId || !chapterId.startsWith(prefix)) {
      throw new Error(failure);
    }
    if (chapterId.slice(prefix.length) !== "1") {
      throw new Error("MissAV 播放分集编号无效");
    }
    let cached = readPlayCache(sourceId);
    let urls = cached ? cached.urls : [];
    let referer = cached ? cached.url : "";
    let finalTried = cached ? cached.finalTried === true : false;
    if (!cached || Date.now() - cached.at > playCacheMs) {
      const { html, pageUrl } = fetchPage(detailAddress(sourceId));
      urls = playUrlsOf(html);
      referer = pageUrl;
      if (urls.length === 0) {
        throw new Error("MissAV 未能解析该片播放清单，请稍后重试");
      }
      finalTried = false;
      writePlayCache(sourceId, pageUrl, urls, false);
    }
    const options = [];
    for (const address of urls) {
      if (!httpAddress(address) || options.some((option) => option.url === address)) {
        continue;
      }
      options.push({ url: address, referer, quality: qualityOf(address) });
    }
    if (options.length === 0) {
      throw new Error("MissAV 未能解析该片播放清单，请稍后重试");
    }
    options.sort((left, right) => right.quality - left.quality);
    const best = options[0];
    let playlistText = "";
    if (!finalTried) {
      const finalResult = finalMediaAddress(best.url, referer);
      if (finalResult.address !== "" && finalResult.address !== best.url) {
        options.unshift({ url: finalResult.address, referer, quality: best.quality });
      }
      playlistText = finalResult.playlist;
      writePlayCache(sourceId, referer, options.map((option) => option.url), true);
    }
    {
      for (const mirror of mirrorVariantsOf(options[0].url, referer)) {
        if (options.some((option) => option.url === mirror.url)) {
          continue;
        }
        options.push(mirror);
      }
    }
    const media = Object.assign({}, options[0], {
      variants: options,
      headers: { Referer: referer, "User-Agent": userAgent },
    });
    // 清单正文已经在我们手里，交出去播放器就少拉一次 70KB。
    if (typeof playlistText === "string" && playlistText.indexOf("#EXTM3U") === 0) {
      media.playlist = playlistText;
    }
    return host.prepareWebMedia(media, channel);
  },
};