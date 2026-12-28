/*
 * QuantumultX geo_location_checker
 * 配置:
 *   中文: geo_location_checker=http://ip-api.com/json/?lang=zh-CN, <本脚本地址>
 *   英文: geo_location_checker=http://ip-api.com/json/, <本脚本地址>
 */

const SEP = "-----------------------------------";
const CN_COUNTRY = { 中华民国: "台湾", 中華民國: "台湾", 中国: "" };

const hasCJK = s => /[\u4E00-\u9FA5]/.test(s || "");

// 国家码 → 国旗（Regional Indicator 偏移 0x1F1A5），台湾旗显示为中国旗
function flagOf(cc) {
  if (!cc) return "";
  const flag = String.fromCodePoint(...[...cc.toUpperCase()].map(c => 0x1f1a5 + c.charCodeAt(0)));
  return flag === "🇹🇼" ? "🇨🇳" : flag;
}

// 仅保留含中文且不含 " or " 的地名
function cnPart(s) {
  return s && hasCJK(s) && !/ or /.test(s) ? s : "";
}

// 中文地名：国家 + 地区 + 城市，地区与城市相同时只保留一个
function cnPlace(d) {
  const country = d.country in CN_COUNTRY ? CN_COUNTRY[d.country] : d.country;
  const region = cnPart(d.regionName);
  const city = cnPart(d.city);
  const sub = region === city ? region : [region, city].filter(Boolean).join(" ");
  return [country, sub].filter(Boolean).join(" ");
}

// 英文地名：依次尝试完整、去城市、去地区、仅国家，取第一个不超过 20 字符的结果
function enPlace(d) {
  const c = d.country || "", r = d.regionName || "", ci = d.city || "";
  const options = [[c, r, ci], [c, r], [c, ci], [c]];
  for (const parts of options) {
    const uniq = [...new Set(parts.filter(Boolean))];
    if (uniq.join("").length <= 20) return uniq.join(" ");
  }
  return c;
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
  const tail = [asn, ip].filter(Boolean).join(" · ");
  const full = [tz, tail].filter(Boolean).join(" · ");
  if (full.length <= 36) return full;
  const i = tz.lastIndexOf("/");
  if (i < 0) return tail;
  const name = `${tz.slice(i + 1)} · ${tail}`;
  if (name.length <= 36) return name;
  const prefix = `${tz.slice(0, i)} · ${tail}`;
  return prefix.length <= 36 ? prefix : tail;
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

  const zh = hasCJK(d.country);
  const flag = flagOf(d.countryCode);
  const tz = (d.timezone || "").replace(/[_-]/g, " ");
  const asn = (d.as || "").split(" ")[0];
  const isp = [...new Set([d.isp, d.org].filter(Boolean))].join("\n\n");

  if (zh) {
    const place = cnPlace(d);
    return $done({
      title: `${flag} ${clipTitle(place)}`.trim(),
      subtitle: subtitleOf(tz, asn, d.query),
      ip: d.query,
      description: [
        SEP, place, d.timezone, d.query,
        `经度:${d.lon}  纬度:${d.lat}`,
        isp,
      ].filter(Boolean).join("\n\n"),
    });
  }

  const place = enPlace(d);
  $done({
    title: `${flag} ${place}`.trim(),
    subtitle: subtitleOf(tz, asn, d.query),
    ip: d.query,
    description: [
      SEP, place, d.timezone, d.query,
      `Longitude:${d.lon}  Latitude:${d.lat}`,
      isp,
    ].filter(Boolean).join("\n\n"),
  });
}

main();