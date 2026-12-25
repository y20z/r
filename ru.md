**2026-12-26 06:11 · ru**

| 文件名 | 状态 | 差异 |
| --- | --- | --- |
| config/bilibili.lpx | 修改 | +2 / -2 |
| config/myblockads.lpx | 修改 | +2 / -2 |
| js/bilibili.json.js | 修改 | +38 / -5 |

<details>
<summary>config/bilibili.lpx · 展开差异（+2 / -2）</summary>

~~~diff
@@ -2,7 +2,7 @@
 #!desc=没有广告的哔哩哔哩更值得干杯。
 #!author=RuCu6[https://github.com/RuCu6], kokoryh[https://github.com/kokoryh], 可莉🅥[https://gitlab.com/lodepuly/vpn_tool]
 #!icon=https://rucu6.pages.dev/Icons/app/bilibili.png
-#!date=2026-12-23 03:24
+#!date=2026-12-26 02:20
 #!loon_version=3.5.1(978)
 
 [Argument]
@@ -12,7 +12,7 @@
 purifyComment=switch, true, false, tag=过滤「评论区」置顶广告, desc=true:开启 false:关闭
 bsbHost=input, "bsb.prts.cc", tag=配置「空降助手」域名, desc=脚本拉取空降片段的域名
 bsbPolicy=input, "Bypass", tag=配置「空降助手」策略, desc=拉取空降片段走的策略组，DIRECT 为直连
-cdnHost=select, "upos-sz-mirrorcos.bilivideo.com", "upos-sz-mirrorali.bilivideo.com", "upos-sz-mirrorcosov.bilivideo.com", "upos-sz-mirroraliov.bilivideo.com", tag=配置「自定义CDN」, desc=cos:腾讯云 ali:阿里云 cosov:腾讯云海外 aliov:阿里云海外
+cdnHost=select, "upos-sz-mirrorcos.bilivideo.com", "upos-sz-mirrorcosb.bilivideo.com", "upos-sz-mirrorcoso1.bilivideo.com", "upos-sz-mirrorali.bilivideo.com", "upos-sz-mirroralib.bilivideo.com", "upos-sz-mirroralio1.bilivideo.com", "upos-sz-mirrorcosov.bilivideo.com", "upos-sz-mirroraliov.bilivideo.com", tag=配置「自定义CDN」, desc=cos:腾讯云；ali:阿里云；cosov:腾讯云海外；aliov:阿里云海外
 displayUpList=select, "show", "hide", "auto", tag=配置「最常访问」, desc=show:始终显示 hide:始终隐藏 auto:仅当列表中存在直播状态时显示
 logLevel=select, "error", "warn", "info", "debug", "off", tag=配置「日志等级」, desc=日志等级
 
~~~
</details>

<details>
<summary>config/myblockads.lpx · 展开差异（+2 / -2）</summary>

~~~diff
@@ -2,7 +2,7 @@
 #!desc=Walalala 自用去广告大合集。
 #!author=RuCu6[https://github.com/RuCu6]
 #!icon=https://rucu6.pages.dev/Icons/app/walalala.png
-#!date=2026-12-23 03:29
+#!date=2026-12-25 10:41
 #!loon_version=3.5.1(978)
 
 [Rule]
@@ -67,7 +67,7 @@
 DOMAIN, a.bolinkpay.com, REJECT
 DOMAIN, tsad.bolink.club, REJECT
 DOMAIN-SUFFIX, zzspider.com, REJECT
-URL-REGEX, "^https:\/\/[^\/]+\.bolinkpay\.com\/(unionapi\/ad\/(getadcommon|getZfdNewAd|pushZfbNewResult)|capp\/api\/information\/(getAnXinAd|clickad)|capp\/coupon\/getPasswd3)(\?|$)", REJECT
+URL-REGEX, "^https:\/\/[^\/]+\.bolinkpay\.com\/(unionapi\/ad\/(getadcommon|getPagePassWord|getZfdNewAd|pushZfbNewResult)|capp\/api\/information\/(getAnXinAd|clickad)|capp\/coupon\/getPasswd3)(\?|$)", REJECT
 
 # ======= C ======= #
 # 昌原云充
~~~
</details>

<details>
<summary>js/bilibili.json.js · 展开差异（+38 / -5）</summary>

~~~diff
@@ -1,4 +1,4 @@
-// 2026-12-03 20:41
+// 2026-12-26 02:09
 
 const url = $request.url;
 let optimizeCdn = false;
@@ -279,12 +279,21 @@
   const MCDN_REGEX =
     /^https?:\/\/(?:(?:\d{1,3}\.){3}\d{1,3}|[^/]+\.mcdn\.bilivideo\.(?:cn|com|net))(?::\d{1,5})?\/v\d\/resource/;
   const MIRROR_HOST_TO_REWRITE_REGEX = /^upos-\w+-mirror(?!cos|ali)/;
+  const KNOWN_MIRROR_HOSTS = [
+    "upos-sz-mirrorcos.bilivideo.com",
+    "upos-sz-mirrorcosb.bilivideo.com",
+    "upos-sz-mirrorcoso1.bilivideo.com",
+    "upos-sz-mirrorali.bilivideo.com",
+    "upos-sz-mirroralib.bilivideo.com",
+    "upos-sz-mirroralio1.bilivideo.com"
+  ];
   const PRIORITY = {
     MIRROR: 1,
     PCDN: 2,
     OS: 3,
     MCDN: 4,
-    UNKNOWN: 5
+    MCDN_IMMUTABLE: 5,
+    UNKNOWN: 6
   };
 
   function classify(u) {
@@ -297,7 +306,7 @@
     }
     if (MCDN_REGEX.test(u.href)) return "MCDN";
     if (P2P_HOST_SUFFIXES.some((suffix) => u.hostname.endsWith(suffix)) && u
-      .pathname.startsWith("/v1/resource/")) return "MCDN";
+      .pathname.startsWith("/v1/resource/")) return "MCDN_IMMUTABLE";
     return "UNKNOWN";
   }
 
@@ -321,19 +330,43 @@
     const isSnake = "base_url" in resource;
     const urls = isSnake ? [resource.base_url, ...(resource.backup_url || [])] :
       [resource.baseUrl, ...(resource.backupUrl || [])];
+    const presentHosts = [target];
+    let reference = null;
+    let spareMirrorHosts = null;
     const sorted = urls
       .map((original) => {
         const u = new URL(original);
         const type = classify(u);
+        if (type === "MIRROR" || type === "PCDN") {
+          presentHosts.push(u.hostname);
+          reference = u;
+        }
         return {
           url: rewrite(u, type),
+          type,
           priority: PRIORITY[type]
         };
       })
       .sort((a, b) => a.priority - b.priority)
       .map(({
-        url
-      }) => url);
+        url,
+        type
+      }) => {
+        // mcdn 链接不可直接改 host, 用已知 mirror 域名套在参考链接上替换 (上游 357f381)
+        if (type === "MCDN_IMMUTABLE" && reference) {
+          spareMirrorHosts ??= KNOWN_MIRROR_HOSTS.filter((host) => !
+            presentHosts.includes(host));
+          const host = spareMirrorHosts.pop();
+          if (host) {
+            const next = new URL(reference.href);
+            next.protocol = "http:";
+            next.port = "";
+            next.host = host;
+            return next.href;
+          }
+        }
+        return url;
+      });
     if (isSnake) {
       resource.base_url = sorted[0];
       resource.backup_url = sorted.slice(1);
~~~
</details>

更新数量：3
