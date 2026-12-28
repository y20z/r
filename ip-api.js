/*
 * 配置:
 *   中文: geo_location_checker=http://ip-api.com/json/?lang=zh-CN, <本脚本地址>
 *   英文: geo_location_checker=http://ip-api.com/json/, <本脚本地址>
 */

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

  const zh = /[\u4E00-\u9FA5]/.test(d.country || "");

  // 国旗：Regional Indicator 偏移 0x1F1A5，台湾旗显示为中国旗
  const cc = (d.countryCode || "").toUpperCase();
  let flag = cc ? String.fromCodePoint(...[...cc].map(c => 0x1f1a5 + c.charCodeAt(0))) : "";
  if (flag === "🇹🇼") flag = "🇨🇳";

  // 地名
  let place;
  if (zh) {
    const country = d.country === "中华民国" || d.country === "中華民國" ? "台湾"
      : d.country === "中国" ? "" : d.country;
    const cn = s => (s && /[\u4E00-\u9FA5]/.test(s) && !/ or /.test(s) ? s : "");
    const region = cn(d.regionName);
    const city = cn(d.city);
    const sub = region === city ? region : [region, city].filter(Boolean).join(" ");
    place = [country, sub].filter(Boolean).join(" ");
  } else {
    const c = d.country || "", r = d.regionName || "", ci = d.city || "";
    place = c;
    for (const parts of [[c, r, ci], [c, r], [c, ci], [c]]) {
      const uniq = [...new Set(parts.filter(Boolean))];
      if (uniq.join("").length <= 20) {
        place = uniq.join(" ");
        break;
      }
    }
  }

  // 中文标题截断：超过 10 字符时，在前 9 字符内取最后一个空格处断开，否则硬截断
  let title = place;
  if (zh && place.length > 10) {
    const head = place.slice(0, 9);
    const i = head.lastIndexOf(" ");
    title = i > 0 ? head.slice(0, i) : head;
  }

  // 副标题：时区 · AS号 · IP，超过 36 字符时依次省略时区的名称或前缀
  const tz = (d.timezone || "").replace(/[_-]/g, " ");
  const asn = (d.as || "").split(" ")[0];
  const tail = [asn, d.query].filter(Boolean).join(" · ");
  const full = [tz, tail].filter(Boolean).join(" · ");
  const slash = tz.lastIndexOf("/");
  let subtitle = tail;
  if (full.length <= 36) {
    subtitle = full;
  } else if (slash >= 0) {
    const name = [tz.slice(slash + 1), tail].filter(Boolean).join(" · ");
    const prefix = [tz.slice(0, slash), tail].filter(Boolean).join(" · ");
    subtitle = name.length <= 36 ? name : prefix.length <= 36 ? prefix : tail;
  }

  const coords = zh
    ? `经度:${d.lon}  纬度:${d.lat}`
    : `Longitude:${d.lon}  Latitude:${d.lat}`;
  const isp = [...new Set([d.isp, d.org].filter(Boolean))].join("\n\n");

  $done({
    title: `${flag} ${title}`.trim(),
    subtitle,
    ip: d.query,
    description: [
      "-----------------------------------",
      place,
      d.timezone,
      d.query,
      coords,
      isp,
    ].filter(Boolean).join("\n\n"),
  });
}

main();
