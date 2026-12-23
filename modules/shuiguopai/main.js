/* ================= 接口信封：RSA-2048(PKCS#1 v1.5) + AES-128-CBC =================
 * 1.0.0 原版用纯 JS 16 位大数逐位实现 RSA/AES，逻辑正确但在 Goja 里单次调用要十几秒，
 * 首页探测会直接超过 60 秒超时。这里等价重写：
 *   - RSA 用宿主已支持的 BigInt 做模幂（私钥走 CRT），填充规则不变；
 *   - AES-CBC / Base64 / UTF-8 / 随机数用宿主原生的 host.aesCbc*、host.base64*、
 *     host.utf8*、host.randomBytes（AES 为无填充，PKCS#7 在这里手动补/去）。
 * 公钥/私钥参数与原版完全一致，接口密文格式不变。
 */
var KEYS={"cn": "d8f1676f2c6e0e6c9caadc699ef470fdb954868d6b5fe5ceba0bf7a2c0d25ed8ed26adab60d2dd81b86cc8ea1218ac731efc1f1f7db9181fa279f11bbc22a21aaf97954524e1e40d2b34ecd27ff4b43ef3a58263d569cf2f2628e6a5305ed547499bdc112dfa27519a868c55dc44d85416bf85736bd9d7fc238c5cf63f888f7b6c229b583989335d7c9a146c12e0e50005df92471aaf68dc714aa4d93ff6778e2a8ed15c44c8da79257eb3f2fc4384514f0b0f4772b5afe2741673e505e2b29b5098d654035976556cadfd0ef6cdd53e294ff243662f0233664789dde8d7573e1b0a0e7ea7f89680cd39566de61f13425687625c24cf067c3d9d6741dd657683", "cd": "7f3222fc1ae7b84b541c15b953ba6c5947055912a7a7055d8cd5a16eea712dad3076a212be6543fc5fbe609a64dbd49876cd4a0e33af87865cc3f46ad786d2d6a4a7529cc4c030eecbab6f430844d83da4ab20e519e6bcd41f229200be788bc20d5575d518c8f7aeafd43d89c5e9139151f91eec8a8aa249322a8502d8436023dfe570bb79a01fe9da56f6c0d38acadbe30a1a37ee2703e341830c3bb052ecd3fd0e3387d2ac92b939bc54912c5cf9f8fdc566c779a54c8b2a91fce98e325dee21fe5f7cb583762a98971907d7c5850ebaabd9d90a4318c5bc9d32e247137fc3fc2b4c5f497b7949d0e2447a5011ede17e9d37cdfc6846c44dcd121adc89f2b9", "cp": "ef16fd303e8071914ba967c3e21d780f362a8fcb9886efb77e267f7fc49fe0bf5bdf4285b42744d85182fc9f59ba73d2b0ce952b949850b805fe01df5efd72ed8261b421c010eeb2c0457b116523064513d81d7f57fafb8e7e828b80fff66488f4075aeb6d91fcd36ae392a516f31f244fbd525ff390b816ce71362ced500635", "cq": "e8496b879a45f0b50d1c815a6eb6568b4733e2a802a438140658bf26b2a35d610f417c57e63f033eb05b289c0e0d1384fee4047fe49cac9cba6cbd9a42d90ae220142580142df4b7a5ea1cd2cc555190f933df34d915647002b2f64741e38f8e3cf7bb4e616e282b53e090ba244ed83305dbc65854b9a6c4a603b12a5f7740d7", "cdp": "51229c09232cb35d7b2fa1e6f774c8a960d850b3e6aee3ea8104cf7fac5a150adb42887097123c6aac3ea73bec5739b6e60934d5f5373b2d37db5b075254f00b69937e6d75a049609f9ef48492adb0130108f5f9a101ab1c50123d0529d79386664998b10c1dde8e60579a0c2c1d9513dd7b81d8cdeeee89cec4dc7da28ae59", "cdq": "ab31511a834c80762ecf8f55c2ba8755e6880ac7a00abf79a2a3cd5d0bd2f28311e74568d2bc25fc11a55d6c85be8560432a7156807a278ceaa831a47b17d2b98cc2cc50748eda086f32f743346cbccc879cff27c7c5c85bf4e14838840ade460a10d9ee8e47cd3b017a43afac0a9fb41ae13a70e7205c1419f6269ffff3b7c9", "cqinv": "e8744b3ae5c6fceb65abb0563a9dbde4da8f03c64259988cd3d6f5720315c3b56214771c29e9978ed162b5d3d25beecf453e39c81e584a035bea24c357f6b97db149dc2188d8a2385b4e4221a6ac4ba61f6c201e0dab03cbb7c4ecdaf8ec4fa41edb0d215ee03b2a9674555f30e6dc3b43d25c332557b9dbef95e4d844fbf13c", "sn": "d96c67a9d7da9713f8e64bc093ea7391a6f0e13f739393af6c280f0696f6284a8c577645f71c8f78c6b13d99d45f389c6a2d63ff5237beb8924827ef67da4dc6b021fcfe8ddcd89dce5bd66e6be32f7801cc87905de59b04cc6053355818013abf1a9ec2665ab71505d157a787793cf618dd53fa4fd15b2ac69de65ce2a94794fd52b3906fd78586774e278995631b0740c100b3e1fc9a7dc803dc3ef87744feb6510dd546b02bd466c81e708d2d578aaeb7595aea83edeaaff6ede5d4a95fc805d4ce6a8c2f534e58b45211a5bebad3bf071a4926b7fa892cd9af7881f9bc7469784a80dedc04f4bece808649306daeaeea31a6b1f6cac33962c6486240ab5b", "se": 65537};

var CL=(function(){
var K=KEYS;
var ZERO=BigInt(0),ONE=BigInt(1);
var N_PUB=BigInt('0x'+K.sn),E_PUB=BigInt(K.se);
var N_PRV=BigInt('0x'+K.cn),P=BigInt('0x'+K.cp),Q=BigInt('0x'+K.cq);
var DP=BigInt('0x'+K.cdp),DQ=BigInt('0x'+K.cdq),QINV=BigInt('0x'+K.cqinv);

function modPow(base,exp,mod){
  var r=ONE,b=base%mod,e=exp;
  while(e>ZERO){
    if((e&ONE)===ONE)r=(r*b)%mod;
    e=e>>ONE;
    if(e>ZERO)b=(b*b)%mod;
  }
  return r;
}
function bytesToBig(bytes){
  var hex='',i,h;
  for(i=0;i<bytes.length;i++){
    h=bytes[i].toString(16);
    hex+=h.length<2?'0'+h:h;
  }
  return BigInt('0x'+(hex||'0'));
}
function bigToBytes(num,len){
  var hex=num.toString(16),out=new Uint8Array(len),i;
  if(hex.length<len*2)while(hex.length<len*2)hex='0'+hex;
  if(hex.length>len*2)hex=hex.slice(hex.length-len*2);
  for(i=0;i<len;i++)out[i]=parseInt(hex.substr(i*2,2),16);
  return out;
}
function sliceBytes(data,from,to){
  var end=to===undefined?data.length:to,out=new Uint8Array(end-from),i;
  for(i=from;i<end;i++)out[i-from]=data[i];
  return out;
}
// 私钥解密（CRT），输出 256 字节的 EMSA-PKCS1-v1_5 编码
function rsaDecryptRaw(cipher){
  var c=bytesToBig(cipher);
  var m1=modPow(c%P,DP,P);
  var m2=modPow(c%Q,DQ,Q);
  var diff=(m1-m2)%P;
  if(diff<ZERO)diff=diff+P;
  var h=(diff*QINV)%P;
  return bigToBytes(m2+h*Q,256);
}
// 公钥加密（PKCS#1 v1.5 随机填充）
function rsaEncrypt(msg){
  var padLen=256-3-msg.length;
  if(padLen<8)throw new Error('接口数据加密失败');
  var em=new Uint8Array(256);
  em[0]=0;em[1]=2;
  var seed=host.randomBytes(padLen),i;
  for(i=0;i<padLen;i++)em[2+i]=seed[i]||1;
  em[2+padLen]=0;
  for(i=0;i<msg.length;i++)em[3+padLen+i]=msg[i];
  var c=modPow(bytesToBig(em),E_PUB,N_PUB);
  return bigToBytes(c,256);
}
function pkcs7Pad(data){
  var n=16-(data.length%16),out=new Uint8Array(data.length+n),i;
  for(i=0;i<data.length;i++)out[i]=data[i];
  for(i=0;i<n;i++)out[data.length+i]=n;
  return out;
}
function pkcs7Unpad(data){
  if(!data.length)throw new Error('接口数据解密失败');
  var n=data[data.length-1],i;
  if(n<1||n>16||n>data.length)throw new Error('接口数据解密失败');
  for(i=data.length-n;i<data.length;i++)if(data[i]!==n)throw new Error('接口数据解密失败');
  return sliceBytes(data,0,data.length-n);
}
function packRequest(payload){
  var key=host.randomBytes(16),iv=host.randomBytes(16);
  var plain=host.utf8Encode(JSON.stringify(payload||{}));
  var ct=host.aesCbcEncrypt(key,iv,pkcs7Pad(plain));
  var inner=host.utf8Encode(JSON.stringify({key:host.base64Encode(key),iv:host.base64Encode(iv)}));
  return {
    encrypt_key:host.base64Encode(rsaEncrypt(inner)),
    encrypt_data:host.base64Encode(ct)
  };
}
function unpackResponse(raw){
  if(!raw||typeof raw!=='object')throw new Error('接口返回异常');
  if(!raw.encrypt_key||!raw.encrypt_data)return raw;
  var em=rsaDecryptRaw(host.base64Decode(raw.encrypt_key));
  if(em[0]!==0||em[1]!==2)throw new Error('接口数据解密失败');
  var zeroAt=-1,i;
  for(i=2;i<em.length;i++){if(em[i]===0){zeroAt=i;break;}}
  if(zeroAt<10)throw new Error('接口数据解密失败');
  var meta=JSON.parse(host.utf8Decode(sliceBytes(em,zeroAt+1)));
  var key=host.base64Decode(meta.key),iv=host.base64Decode(meta.iv);
  var body=pkcs7Unpad(host.aesCbcDecrypt(key,iv,host.base64Decode(raw.encrypt_data)));
  return JSON.parse(host.utf8Decode(body));
}

return {packRequest:packRequest,unpackResponse:unpackResponse};
})();


/* ================= 水果派.sjj 模块主体（1.0.2 解说视频版） =================
 * 水果派的核心内容是「国语 AV 解说视频」（library，ltype=1），不是正片。
 * 1.0.0 依赖的 dailyList 等影片接口只剩测试数据，1.0.1 抓的免费源站是正片；
 * 本版改回水果派自己的解说接口（api1.f510b.info / api.f510b.info）：
 *   /v2_0/homePage      解说列表（按时间倒序分页）
 *   /v2_0/searchList    按中文标题 / 女优名搜索解说
 *   /v2_0/libraryDetail 解说详情与视频地址（download_url 为 mp4 直链）
 * 列表前几页夹有少量测试数据，自动跳过整页训练/测试条目。
 */
var API_HOSTS = [
  "https://api1.f510b.info",
  "https://api.f510b.info"
];
var COMMON = {
  deviceId: "6f1c9a2b4d8e4f70",
  channelCode: "ldy",
  packageName: "com.fruit.goodgood",
  platform: "android",
  version: "2.5.4",
  versionCode: 17,
  brand: "samsung",
  model: "SM-G9550",
  lang: "zh"
};
var UA_APP = "okhttp/4.9.0";
var CHANNEL = "水果派";
var PLAY_SCHEME = "fruitpie-play://";
var META_KEY = "fruitpie-meta:v3";
var META_MAX = 400;
var OFFSET_KEY = "fruitpie-offset:v3";
var VIDEO_KEY = "fruitpie-videos:v3:";
var VIDEO_CACHE_MS = 20 * 60 * 1000;
var OFFSET_CACHE_MS = 12 * 60 * 60 * 1000;
var SKIP_SCAN_PAGES = 6;
var SCAN_PAGES = [1, 5, 10, 15, 20, 25, 30, 35, 40, 50, 60, 80, 100, 130, 160, 200, 250];

/* ---------------- 接口调用（RSA + AES 信封） ---------------- */
function mergeCommon(extra) {
  var out = {}, k;
  for (k in COMMON) if (COMMON.hasOwnProperty(k)) out[k] = COMMON[k];
  if (extra) for (k in extra) if (extra.hasOwnProperty(k)) out[k] = extra[k];
  return out;
}
function apiCall(path, payload) {
  var body = JSON.stringify(CL.packRequest(mergeCommon(payload)));
  var lastError = "";
  for (var i = 0; i < API_HOSTS.length; i++) {
    try {
      var res = host.fetch({
        method: "POST",
        url: API_HOSTS[i] + path,
        headers: { "Content-Type": "application/json", "User-Agent": UA_APP, "Accept": "application/json" },
        body: body,
        limit: 1 << 20,
        timeoutMs: 15000,
        direct: true
      });
      if (res && res.blocked) { lastError = "接口被拦截"; continue; }
      if (res && res.status && (res.status < 200 || res.status >= 300)) { lastError = "HTTP " + res.status; continue; }
      var text = res && typeof res.body === "string" ? res.body : "";
      if (text === "") { lastError = "接口无响应"; continue; }
      var obj = CL.unpackResponse(JSON.parse(text));
      if (obj && (obj.code === 1 || obj.code === 0)) return obj.data || {};
      var biz = new Error("水果派接口：" + ((obj && obj.msg) ? obj.msg : "接口返回异常"));
      biz.biz = true;
      throw biz;
    } catch (e) {
      if (e && e.biz) throw e;
      lastError = (e && e.message) ? e.message : "请求失败";
    }
  }
  throw new Error("水果派接口：" + (lastError || "暂时取不到数据"));
}

/* ---------------- 文本工具 ---------------- */
function clip(text, max) {
  var s = String(text == null ? "" : text).replace(/\s+/g, " ").trim();
  if (s.length > max) s = s.slice(0, max - 1) + "…";
  return s;
}
function decodeHtml(s) {
  return String(s == null ? "" : s)
    .replace(/&#x([0-9a-f]+);/gi, function (_, h) { return String.fromCharCode(parseInt(h, 16)); })
    .replace(/&#(\d+);/g, function (_, d) { return String.fromCharCode(parseInt(d, 10)); })
    .replace(/&nbsp;/gi, " ")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&amp;/gi, "&");
}
function stripHtml(html) {
  return decodeHtml(String(html == null ? "" : html)
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]*>/g, " "))
    .replace(/\s+/g, " ").trim();
}

/* ---------------- 元数据缓存（列表 -> 详情兜底） ---------------- */
function readMetaMap() {
  try {
    var raw = host.cacheGet(META_KEY);
    if (typeof raw === "string" && raw !== "") {
      var obj = JSON.parse(raw);
      if (obj && typeof obj === "object") return obj;
    }
  } catch (e) { /* 缓存不可用就当空 */ }
  return {};
}
function writeMetaMap(map) {
  try {
    var keys = Object.keys(map);
    if (keys.length > META_MAX) {
      var drop = keys.length - META_MAX;
      for (var i = 0; i < drop; i++) delete map[keys[i]];
    }
    host.cacheSet(META_KEY, JSON.stringify(map), 7 * 24 * 3600 * 1000);
  } catch (e) { /* ignore */ }
}
function saveMeta(id, meta) {
  if (!id) return;
  try {
    var map = readMetaMap();
    var old = map[id] || {};
    for (var k in meta) if (meta.hasOwnProperty(k) && meta[k] !== "" && meta[k] != null) old[k] = meta[k];
    map[id] = old;
    writeMetaMap(map);
  } catch (e) { /* ignore */ }
}
function readMeta(id) {
  try {
    var map = readMetaMap();
    return map[id] || null;
  } catch (e) { return null; }
}

/* ---------------- 列表项过滤与转换 ---------------- */
function isNoiseTitle(title) {
  var t = String(title == null ? "" : title).replace(/\s+/g, "");
  if (t.length < 3) return true;
  // 解说标题都是中文（含日文汉字）；纯英文 / 数字 / 日期标题基本都是测试数据
  if (!/[\u4e00-\u9fff]/.test(t)) return true;
  if (/验证|测试|送送送|清晰视频|IMG_|^share_|Dome|^下载|^\d+$/i.test(t)) return true;
  if (/^[0-9a-f]{8,}$/i.test(t)) return true;
  if (t.indexOf("【1080P】") === 0) return true;
  return false;
}
function isNoiseItem(item) {
  if (!item) return true;
  if (isNoiseTitle(item.title)) return true;
  if (item.ltype != null && Number(item.ltype) !== 1) return true;
  var tags = item.tags || [];
  for (var i = 0; i < tags.length; i++) {
    var tt = tags[i] && tags[i].tag_title;
    if (tt && /测试|验证|抽奖/.test(String(tt))) return true;
  }
  return false;
}
// 判断一条列表项像不像真正的解说（用于跳过首页里成片的测试数据）
function isGoodItem(item) {
  if (isNoiseItem(item)) return false;
  var title = String(item.title || "");
  var sub = String(item.subtitle || "").replace(/\s+/g, "");
  if (title.length < 4 || sub.length < 6) return false;
  if (title.indexOf("#") >= 0) return false;
  var cjk = (title.match(/[\u4e00-\u9fff]/g) || []).length;
  if (cjk < 3 || cjk * 3 < title.length) return false;
  if (/测试|验证|抽奖|预约外显/i.test(title) || /测试|验证|抽奖/i.test(sub)) return false;
  var tags = item.tags || [];
  if (!tags.length) return false;
  return true;
}
function pageGoodCount(items) {
  var n = 0;
  for (var i = 0; i < items.length; i++) if (isGoodItem(items[i])) n++;
  return n;
}
function toDrama(item) {
  var id = String(item && item.library_id != null ? item.library_id : "").trim();
  if (!/^\d+$/.test(id)) return null;
  var title = clip(item.title || ("解说 " + id), 512);
  var cover = item.img_url || "";
  var sub = clip(item.subtitle || "", 1000);
  var love = String(item.love_number || "").trim();
  saveMeta(id, { t: title, c: cover, s: sub, l: love });
  var drama = {
    id: host.dramaId(id),
    source: host.source,
    sourceId: id,
    title: title,
    name: title,
    desc: sub,
    intro: sub,
    cover: cover,
    coverUrl: cover,
    episodeCount: 1,
    totalEpisode: 1,
    categoryName: "解说",
    channelName: CHANNEL
  };
  if (love) {
    drama.tags = [love];
    drama.remark = love;
  }
  return drama;
}

/* ---------------- 分类 ---------------- */
/* 旧版（1.0.0 / 1.0.1）的分类 id 也一并接受，并都归到「最新解说」时间流：
 * 升级后 App 若还留着旧分类标签（最近更新/新作上市/今日热门/本周热门…），
 * 点进去不会再报「内容分类无效」。 */
var CATEGORY_IDS = {
  "latest": 1,
  "new": 1,
  "release": 1,
  "today-hot": 1,
  "weekly-hot": 1,
  "monthly-hot": 1,
  "chinese-subtitle": 1,
  "uncensored-leak": 1
};
function validCategory(category) {
  if (category == null || category === "") return true;
  if (typeof category !== "string") return false;
  if (CATEGORY_IDS[category] === 1) return true;
  return /^day:\d{4}-\d{2}-\d{2}$/.test(category);
}
function categories() {
  return [{ id: "latest", name: "最新解说" }];
}

/* ---------------- 解说列表 ---------------- */
function homePage(srcPage) {
  return apiCall("/v2_0/homePage", { page: srcPage });
}
function filterItems(list) {
  var out = [], seen = {};
  for (var i = 0; i < list.length; i++) {
    var it = list[i];
    if (isNoiseItem(it)) continue;
    var id = String(it.library_id != null ? it.library_id : "");
    if (!/^\d+$/.test(id) || seen[id]) continue;
    seen[id] = true;
    out.push(it);
  }
  return out;
}
function readOffset() {
  try {
    var raw = host.cacheGet(OFFSET_KEY);
    if (typeof raw === "string" && raw !== "") {
      var v = parseInt(raw, 10);
      if (!isNaN(v) && v >= 0 && v < 60) return v;
    }
  } catch (e) { /* ignore */ }
  return null;
}
function writeOffset(value) {
  try { host.cacheSet(OFFSET_KEY, String(value), OFFSET_CACHE_MS); } catch (e) { /* ignore */ }
}
function catalogPage(page, category) {
  if (!Number.isInteger(page) || page < 1 || page > 600) throw new Error("水果派 目录页码无效");
  if (category && !validCategory(category)) throw new Error("水果派 分类无效");
  var offset = readOffset();
  var src = page, data = null, items = [];
  if (page === 1 && offset === null) {
    // 首页开头常常成片是测试数据：按探测点找第一页「至少有 4 条像真解说」的，
    // 记住偏移量，之后按页取；正常数据（第一页就合格）偏移为 0。
    var found = 0;
    var scanned = [];
    for (var si = 0; si < SCAN_PAGES.length; si++) {
      var probe = SCAN_PAGES[si];
      var pd = homePage(probe);
      var pitems = filterItems((pd && pd.list) || []);
      var total = (pd && pd.totalPage) || 0;
      scanned.push({ page: probe, data: pd, items: pitems });
      if (pageGoodCount(pitems) >= 4) { found = probe; break; }
      if (!pd || probe >= total) break;
    }
    if (found > 0) {
      for (var sj = 0; sj < scanned.length; sj++) {
        if (scanned[sj].page === found) { data = scanned[sj].data; items = scanned[sj].items; break; }
      }
      src = found;
      writeOffset(found - 1);
    } else {
      // 没有明显合格的页：取第一个有非测试内容的页，否则回退第 1 页
      src = 1;
      for (var sk = 0; sk < scanned.length; sk++) {
        if (scanned[sk].items.length > 0) {
          src = scanned[sk].page;
          data = scanned[sk].data;
          items = scanned[sk].items;
          break;
        }
      }
      if (!data) {
        data = homePage(1);
        items = filterItems((data && data.list) || []);
      }
      writeOffset(src - 1);
    }
  } else {
    src = page + (offset || 0);
    data = homePage(src);
    items = filterItems((data && data.list) || []);
    var tries = 0;
    while (items.length === 0 && tries < 2 && data && data.totalPage > src) {
      src++; tries++;
      data = homePage(src);
      items = filterItems((data && data.list) || []);
    }
  }
  if (page === 1) {
    var good = [];
    for (var g = 0; g < items.length; g++) if (isGoodItem(items[g])) good.push(items[g]);
    if (good.length > 0) items = good;
  }
  var totalPage = (data && data.totalPage) || 0;
  var out = [];
  for (var i = 0; i < items.length; i++) {
    var drama = toDrama(items[i]);
    if (drama) out.push(drama);
  }
  return { items: out, hasMore: out.length > 0 && src < totalPage };
}

/* ---------------- 搜索解说 ---------------- */
function search(page, query) {
  var word = String(query == null ? "" : query).replace(/\s+/g, " ").trim();
  if (word.length < 1) throw new Error("水果派 请输入搜索词（中文标题 / 女优名 / 关键词）");
  if (!Number.isInteger(page) || page < 1) page = 1;
  var data = apiCall("/v2_0/searchList", { word: word, page: page });
  var list = (data && data.list) || [];
  var items = [], seen = {};
  for (var i = 0; i < list.length; i++) {
    var it = list[i];
    if (!it || !it.library_id) continue;
    if (it.ltype != null && Number(it.ltype) !== 1) continue;
    var id = String(it.library_id);
    if (seen[id]) continue;
    seen[id] = true;
    var drama = toDrama(it);
    if (drama) items.push(drama);
  }
  var totalPage = (data && data.totalPage) || 0;
  var result = { items: items, hasMore: items.length > 0 && totalPage > page };
  if (items.length === 0 && page === 1) {
    if (/^[a-z0-9]+[-_][a-z0-9]+$/i.test(word)) {
      result.warning = "水果派解说按中文标题 / 女优名搜索，番号搜不到；换个中文名或关键词试试";
    } else {
      result.warning = "没有找到与「" + word + "」相关的解说";
    }
  }
  return result;
}

/* ---------------- 详情 ---------------- */
function parseDuration(text) {
  var parts = String(text || "").split(":");
  var sec = 0, got = false;
  for (var i = 0; i < parts.length; i++) {
    var n = parseInt(parts[i], 10);
    if (!isNaN(n)) { sec = sec * 60 + n; got = true; }
  }
  return got ? sec : 0;
}
function libraryData(id) {
  return apiCall("/v2_0/libraryDetail", { library_id: Number(id), ltype: 1 });
}
function videoKeyOf(video, index) {
  if (video && video.video_id != null && String(video.video_id) !== "") return String(video.video_id);
  if (video && video.id != null && String(video.id) !== "") return String(video.id);
  return String(index + 1);
}
function storeVideos(id, detail) {
  try {
    var list = [];
    for (var i = 0; i < detail.length; i++) {
      var v = detail[i] || {};
      list.push({
        key: videoKeyOf(v, i),
        title: v.title || "",
        url: v.url || "",
        download: v.download_url || "",
        enc: v.encryption_url || ""
      });
    }
    host.cacheSet(VIDEO_KEY + id, JSON.stringify(list), VIDEO_CACHE_MS);
    return list;
  } catch (e) { return []; }
}
function readVideos(id) {
  try {
    var raw = host.cacheGet(VIDEO_KEY + id);
    if (typeof raw === "string" && raw !== "") {
      var list = JSON.parse(raw);
      if (Array.isArray(list) && list.length > 0) return list;
    }
  } catch (e) { /* ignore */ }
  return null;
}
function detail(sourceId) {
  var id = String(sourceId == null ? "" : sourceId).trim();
  if (!/^\d+$/.test(id)) throw new Error("水果派 解说编号无效");
  var data = libraryData(id);
  var meta = readMeta(id) || {};
  var title = clip(data.title || meta.t || ("解说 " + id), 512);
  var cover = data.img_url || meta.c || "";
  var subtitle = clip(data.subtitle || meta.s || "", 1000);
  var content = stripHtml(data.content || "");
  var desc = clip(subtitle || content, 4000);
  var durationSec = parseInt(data.watch_duration || 0, 10);
  if (!(durationSec > 0)) durationSec = parseDuration(data.movie_time);
  var actors = [];
  if (Array.isArray(data.anchors)) {
    for (var a = 0; a < data.anchors.length; a++) {
      var an = data.anchors[a] && data.anchors[a].anchors_name;
      if (an && actors.indexOf(an) < 0) actors.push(String(an));
    }
  }
  var tags = [];
  if (meta.l) tags.push(meta.l);
  if (Array.isArray(data.tags)) {
    for (var t = 0; t < data.tags.length; t++) {
      var tg = data.tags[t] && data.tags[t].tag_title;
      if (tg && tags.indexOf(String(tg)) < 0) tags.push(String(tg));
    }
  }
  var videos = Array.isArray(data.detail) ? data.detail : [];
  if (videos.length === 0) throw new Error("水果派 这条解说没有视频源");
  storeVideos(id, videos);
  var chapters = [];
  var pageUrl = "https://h513.f510b.info/play-details/1/" + id;
  for (var i = 0; i < videos.length; i++) {
    var v = videos[i] || {};
    var key = videoKeyOf(v, i);
    chapters.push({
      id: host.chapterId(id, key),
      source: host.source,
      title: v.title ? clip(v.title, 128) : ("第 " + (i + 1) + " 集"),
      currentEpisode: i + 1,
      videoUrl: PLAY_SCHEME + id + ":" + key,
      pageUrl: pageUrl,
      referer: pageUrl
    });
  }
  var drama = {
    id: host.dramaId(id),
    source: host.source,
    sourceId: id,
    title: title,
    name: title,
    desc: desc,
    intro: desc,
    cover: cover,
    coverUrl: cover,
    episodeCount: chapters.length,
    totalEpisode: chapters.length,
    categoryName: "解说",
    channelName: CHANNEL
  };
  if (tags.length) drama.tags = tags;
  if (actors.length) drama.actors = actors.slice(0, 16);
  if (data.show_time) drama.onlineDate = String(data.show_time).slice(0, 10);
  if (durationSec > 0) drama.durationMs = durationSec * 1000;
  if (meta.l) drama.remark = meta.l;
  return { drama: drama, chapters: chapters };
}

/* ---------------- 播放解析 ---------------- */
function resolveMedia(task) {
  var dramaId = String((task && task.dramaId) || "").trim();
  var sep = dramaId.indexOf(":");
  var sourceId = sep < 0 ? "" : dramaId.slice(sep + 1).trim();
  var chapterId = String((task && task.chapter && task.chapter.id) || "");
  var prefix = host.chapterId(sourceId, "");
  if (sep < 0 || !/^\d+$/.test(sourceId) || chapterId.indexOf(prefix) !== 0) {
    throw new Error("水果派 播放信息无效，请重新进入详情");
  }
  var key = chapterId.slice(prefix.length);
  var videos = readVideos(sourceId);
  if (!videos) {
    var data = libraryData(sourceId);
    var list = (data && data.detail) || [];
    videos = storeVideos(sourceId, list);
  }
  if (!videos || videos.length === 0) throw new Error("水果派 这条解说没有视频源");
  var video = null;
  for (var i = 0; i < videos.length; i++) {
    if (String(videos[i].key) === key) { video = videos[i]; break; }
  }
  if (!video) video = videos[0];
  var url = String(video.download || video.url || video.enc || "").trim();
  if (!url || !/^https?:\/\//i.test(url)) throw new Error("水果派 这条解说暂时没有可播放的地址");
  return host.prepareWebMedia({
    url: url,
    referer: "https://www.f510b.info/",
    headers: { "User-Agent": UA_APP }
  }, CHANNEL);
}

module.exports = {
  validCategory: validCategory,
  categories: categories,
  catalogPage: catalogPage,
  search: search,
  detail: detail,
  resolveMedia: resolveMedia
};
