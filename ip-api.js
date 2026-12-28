/*
 * 配置:
 *   中文: geo_location_checker=http://ip-api.com/json/?lang=zh-CN, <本脚本地址>
 *   英文: geo_location_checker=http://ip-api.com/json/, <本脚本地址>
 */

const CONFIG = {
  taiwanFlagAsCN: true, // 台湾旗显示为中国旗
  showCoords: true,     // 显示经纬度
  titleMax: 10,         // 中文标题地名最大字符数
  subtitleMax: 36,      // 副标题最大字符数
  enPlaceMax: 20,       // 英文地名最大字符数
};

const SEP = "-----------------------------------";
const CN_COUNTRY = { 中华民国: "台湾", 中國: "", 中国: "" };
const hasCJK = s => /[\u4E00-\u9FA5]/.test(s || "");

// 国家码 → 国旗（Regional Indicator Symbol 偏移 0x1F1A5）
function flagOf(cc) {
  if (!cc) return "";
  if (cc === "TW" && CONFIG.taiwanFlagAsCN) return "🇨🇳";
  return String.fromCodePoint(...[...cc.toUpperCase()].map(c => 0x1f1a5 + c.charCodeAt(0)));
}

// 截断：超长时优先在空格处断开，否则硬截断
function clip(s, n) {
  if (s.length <= n) return s;
  const head = s.slice(0, n);
  const i = head.lastIndexOf(" ");
  return i > 0 ? head.slice(0, i) : head;
}

// 中文地名：国家 + 地区 + 城市，过滤非中文和脏数据，去重
function cnPlace(d) {
  const country = d.country in CN_COUNTRY ? CN_COUNTRY[d.country] : d.country;
  const clean = s => (s && !/ or /.test(s) && hasCJK(s) ? s : "");
  const region = clean(d.regionName);
  const city = clean(d.city);
  const sub = region === city ? region : [region, city].filter(Boolean).join(" ");
  return [country, sub].filter(Boolean).join(" ");
}

// 英文地名：依次尝试完整、去城市、去地区、仅国家，取第一个不超限的结果
function enPlace(d) {
  const c = d.country || "", r = d.regionName || "", ci = d.city || "";
  const candidates = [[c, r, ci], [c, r], [c, ci], [c]];
  for (const parts of candidates) {
    const s = [...new Set(parts.filter(Boolean))].join(" ");
    if (s.length <= CONFIG.enPlaceMax) return s;
  }
  return c;
}

// 副标题：时区 · AS号 · IP，超长时依次省略时区的前缀/后缀
function subtitleOf(tz, asn, ip) {
  const tail = [asn, ip].filter(Boolean).join(" · ");
  const i = tz.lastIndexOf("/");
  const options = [tz, i >= 0 ? tz.slice(i + 1) : "", i >= 0 ? tz.slice(0, i) : ""];
  for (const t of options) {
    const s = [t, tail].filter(Boolean).join(" · ");
    if (s.length <= CONFIG.subtitleMax) return s;
  }
  return tail;
}

function main() {
  if ($response.statusCode !== 200) return $done(null);

  let d;
  try {
    d = JSON.parse($response.body);
  } catch (e) {
    return $done({ title: "🔎 IP 查询失败", subtitle: "", ip: "", description: "响应解析失败" });
  }
  if (d.status !== "success") {
    return $done({ title: "🔎 IP 查询失败", subtitle: "", ip: d.query || "", description: d.message || "未知错误" });
  }

  const zh = hasCJK(d.country);
  const flag = flagOf(d.countryCode);
  const place = zh ? cnPlace(d) : enPlace(d);
  const tz = (d.timezone || "").replace(/[_-]/g, " ");
  const asn = (d.as || "").split(" ")[0];

  const coords = CONFIG.showCoords
    ? (zh ? `经度:${d.lon}  纬度:${d.lat}` : `Longitude:${d.lon}  Latitude:${d.lat}`)
    : "";
  const isp = [...new Set([d.isp, d.org].filter(Boolean))].join("\n\n");

  const description = [SEP, place, d.timezone, d.query, coords, isp]
    .filter(Boolean)
    .join("\n\n");

  const title = `${flag} ${zh ? clip(place, CONFIG.titleMax) : place}`.trim();

  $done({
    title,
    subtitle: subtitleOf(tz, asn, d.query),
    ip: d.query,
    description,
  });
}

main();
