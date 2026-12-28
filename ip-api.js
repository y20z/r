/*
 * 配置:
 *   中文: geo_location_checker=http://ip-api.com/json/?lang=zh-CN, <本脚本地址>
 *   英文: geo_location_checker=http://ip-api.com/json/, <本脚本地址>
 */

const SEP = "-----------------------------------";
const CN_COUNTRY = { 中华民国: "台湾", 中華民國: "台湾", 中国: "" };
const isZh = s => /[\u4E00-\u9FA5]/.test(s || "");

// 国家码 → 国旗（Regional Indicator 偏移 0x1F1A5），台湾旗显示为中国旗
function flagOf(cc) {
  if (!cc) return "";
  const f = String.fromCodePoint(...[...cc.toUpperCase()].map(c => 0x1f1a5 + c.charCodeAt(0)));
  return f === "🇹🇼" ? "🇨🇳" : f;
}

// 过滤空值并去重后拼接
const uniqJoin = (parts, sep = " ") => [...new Set(parts.filter(Boolean))].join(sep);

// 地名：中文为 国家 + 地区 + 城市（去掉非中文和含 " or " 的脏数据）；英文按 20 字符上限逐级降级
function place(d, zh) {
  if (zh) {
    const country = d.country in CN_COUNTRY ? CN_COUNTRY[d.country] : d.country;
    const pick = s => (isZh(s) && !/ or /.test(s) ? s : "");
    return uniqJoin([country, uniqJoin([pick(d.regionName), pick(d.city)])]);
  }
  const options = [
    [d.country, d.regionName, d.city],
    [d.country, d.regionName],
    [d.country, d.city],
    [d.country],
  ];
  for (const parts of options) {
    const s = uniqJoin(parts);
    if (s.length <= 20) return s;
  }
  return d.country || "";
}

// 中文标题截断：超过 10 字符时，在前 9 字符内取最后一个空格处断开，否则硬截断
function clipTitle(s) {
  if (s.length <= 10) return s;
  const head = s.slice(0, 9);
  const i = head.lastIndexOf(" ");
  return i > 0 ? head.slice(0, i) : head;
}

// 副标题：时区 · AS号 · IP，超过 36 字符时依次省略时区的名称或前缀
function subtitleOf(tz, asn, ip) {
  const tail = uniqJoin([asn, ip], " · ");
  const i = tz.lastIndexOf("/");
  const candidates = i < 0 ? [tz] : [tz, tz.slice(i + 1), tz.slice(0, i)];
  for (const t of candidates) {
    const s = uniqJoin([t, tail], " · ");
    if (s.length <= 36) return s;
  }
  return tail;
}

function main() {
  if ($response.statusCode !== 200) return $done(null);

  let d;
  try {
    d = JSON.parse($response.body);
  } catch (e) {
    return $done(null);
  }
  if (d.status !== "success") {
    return $done({
      title: "🔎 IP 查询失败",
      subtitle: "",
      ip: d.query || "",
      description: d.message || "未知错误",
    });
  }

  const zh = isZh(d.country);
  const p = place(d, zh);
  const tz = (d.timezone || "").replace(/[_-]/g, " ");
  const asn = (d.as || "").split(" ")[0];
  const coords = zh
    ? `经度:${d.lon}  纬度:${d.lat}`
    : `Longitude:${d.lon}  Latitude:${d.lat}`;

  $done({
    title: `${flagOf(d.countryCode)} ${zh ? clipTitle(p) : p}`.trim(),
    subtitle: subtitleOf(tz, asn, d.query),
    ip: d.query,
    description: [SEP, p, d.timezone, d.query, coords, uniqJoin([d.isp, d.org], "\n\n")]
      .filter(Boolean)
      .join("\n\n"),
  });
}

main();