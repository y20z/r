**2026-12-31 08:34 · ru**

| 文件名 | 状态 | 差异 |
| --- | --- | --- |
| config/myblockads.lpx | 修改 | +1 / -2 |

<details>
<summary>config/myblockads.lpx · 展开差异（+1 / -2）</summary>

~~~diff
@@ -2,7 +2,7 @@
 #!desc=Walalala 自用去广告大合集。
 #!author=RuCu6[https://github.com/RuCu6]
 #!icon=https://rucu6.pages.dev/Icons/app/walalala.png
-#!date=2026-12-28 09:24
+#!date=2026-12-30 01:44
 #!loon_version=3.5.1(978)
 
 [Rule]
@@ -363,7 +363,6 @@
 request if ${url} ~= /^https:\/\/acs\.m\.taobao\.com\/gw\/mtop\.o2o\.ad\.gateway\.get/i then reject_dict(200)
 request if ${url} ~= /^https:\/\/acs\.m\.taobao\.com\/gw\/mtop\.trip\.activity\.querytmsresources/i then reject_dict(200)
 request if ${url} ~= /^https:\/\/guide-acs\.m\.taobao\.com\/gw\/mtop\.cainiao\.adx\.flyad\.getad/i then reject_dict(200)
-request if ${url} ~= /^https:\/\/guide-acs\.m\.taobao\.com\/gw\/mtop\.relationrecommend\.pailitaorecommend\.recommend/i then reject_dict(200)
 request if ${url} ~= /^https:\/\/guide-acs\.m\.taobao\.com\/gw\/mtop\.taobao\.(?:volvo\.secondfloor\.getconfig|wireless\.home\.splash\.awesome\.get)/i then reject_dict(200)
 
 # 阿里云盘 //*api.alipan.com, member.alipan.com
~~~
</details>

更新数量：1
