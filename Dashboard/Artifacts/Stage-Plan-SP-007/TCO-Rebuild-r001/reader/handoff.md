# TCO阅读器最终候选交接（待独立审核，未浏览器验收）

本lane仅写`Dashboard/Artifacts/Stage-Plan-SP-007/TCO-Rebuild-r001/reader/`。原Goal、产品、生产测试、模型与Coverage均未由本lane改写。接收端实际运行card validate/render，canonical SHA为`47914722c82ba3a3f425b95f180025f6663f5034f4a5c75d9b014ea3ca165e78`；实际消费admission，绑定独立pre-review、builder action与本轮canonical target。

收到root冻结通知及最后的文字投影修订后，已按当前实际reader-data、model、Coverage、KYM及source catalog重新生成成品，并通过下述308项实际文件检查与11类模板函数检查；没有沿用中间态SHA。本次恢复收尾仅复验报告中五项输入、三份成品和检查器绑定并更新本交接，没有重复读取不变的98份来源或179个步骤。此处“最终候选”只表示供独立审查的作者交付版本，不表示独立审查通过、真实浏览器通过、产品验收或原Goal恢复执行。

## 阅读与离线分享

打开[tco.html](tco.html)阅读TP→M树；来源跳转均进入同目录[sources.html](sources.html)中的KYM陈述或source_id原文行，不把MD/JSON/TXT裸文作为主要点击目标。分享时保留这两个文件在同一目录即可离线查看，页面不依赖生成脚本、其他本地源文件、fetch、CDN或跨文件读取权限。

[tco.md](tco.md)的精确依据主链接同样指向`sources.html#statement-…`。JSON、Markdown和原文均通过来源页明确的UTF-8下载按钮提供。两份HTML均有UTF-8 BOM和meta charset；下载Blob实际带BOM与charset=utf-8。目录有中文或空格时链接使用相对URL；需要构造文件/片段URL时按URI编码，作者侧中文空格函数检查通过，实际外部浏览器观察仍未完成。

每处M都有唯一TP前缀placement，SVG另有`<placement>-svg`深链ID；例如`tco.html#profile-quality_slice_02-m1-svg`。hash入口会揭开祖先；若当前筛选遮挡目标，会先清除遮挡筛选。来源行深链也会揭开原文所在details。SVG箭头的marker片段均存在且ID唯一。

## 实际输入字节绑定

| 实际输入 | SHA-256 |
| --- | --- |
| `Dashboard/Artifacts/Stage-Plan-SP-007/TCO-Rebuild-r001/reader-data.json` | `613af826f7f92bfdc4743126495ec286cce0902e1cff023c107ee3d1a4359aa3` |
| `.kym-tco/dataease-quality-remediation/kym/drafts/goal-rebuild-r001.json` | `15b8dda3d1e20c39e809f2c973d6a836bba59bd8cab2b953fd7494a0c187d648` |
| `Dashboard/Artifacts/Stage-Plan-SP-007/KYM-Rebuild-r001/source-catalog.json` | `dfb96d5ce60b72407a0a53a137acf081085630a3fedb5f3d37133f6b4335932f` |
| `.kym-tco/dataease-quality-remediation/tco/models/quality-rebuild-r001.json` | `6eb7ffc2d34d02f127d93d15a7fe6a85293fc697d4cd1d2d7bd35f0bd1747171` |
| `.kym-tco/dataease-quality-remediation/tco/proposals/quality-rebuild-r001.json` | `5a5a8580d07d92d152acb74ebf8c4913f5c744cfe1fca525fb7c9a8076d4ddf6` |

98份冻结来源的逐份SHA在[render-report.json](render-report.json)的`source_sha256_by_id`中，不按文件名合并身份。KYM为r007草稿；完整CLI包阻断不因本阅读器生成而解除。

## 实际成品及检查器字节绑定

| 文件 | SHA-256 |
| --- | --- |
| `tco.md` | `7f2287395c4b922f21d40bf576569d6aef310b4fc92ca08b213d6c8cff97974a` |
| `tco.html` | `3011023f43bb837ab277ba6b7d3c98fd1b2e727414234bb4992a116a249febef` |
| `sources.html` | `3e6092e935c399d4ac7b0c082132e5668df4ef4607f5161881f2b6090a58e7a9` |
| `render.py` | `4c0b3ca58333c5b378a08e97b4be1b2cf785cdf486bd5d18be99e6dea67f3ed3` |
| `check-template.js` | `937faecf4e8afcf6a2f6e8341141b6b324468d3088154fad1208ef87e265b9c0` |
| `check-rendered.py` | `a6973e38a7f4d9f2459b60163d1b33fd1a1f50cb7578182213cf9e1467eb8b68` |
| `render-report.json` | `c8da2884f2febe30b384061f3053adf0a2f8822d17f9ce87c33565fac2ec6c4b` |
| `template-check.json` | `f27a601d9b1dff035fb0efa1bb7ab05e9b37ab21cbca5d748a4985ce596df76d` |
| `actual-check.json` | `6a9c1e4db38dd772bef6f6f4505a84b25e5bf7524e280dff824d6a6b875452af` |

## 作者侧验证与证据上限

实际结构为26个M单例、7个TP、25条原要求；26M共179个步骤/224条转移边。共享M投影为56处placement，页面共387个步骤展示/484条转移边展示；长期总览明确不进入六切片达成分母。

[actual-check.json](actual-check.json)记录308项作者侧实际文件静态检查通过：

- 实际输入和成品摘要回读、HTML ID唯一、1214个HTML href/fragment目标存在、SVG marker片段存在。
- 全局“证据与限制”改为26M中文三列表：M、已有证据能说明什么、还需补什么。覆盖状态、实现状态与审查姿态均按原值翻译，逐项完整保留remaining_work。每处M的Purpose之后另有独立“当前证据与剩余工作”折叠支；状态不混入Topic/Scope/Purpose。实际检查确认26行和56个折叠支的本M剩余说明完整，页面不再把整份状态JSON贴给用户；模型/JSON下载仍保留。
- 7TP各自M集合与实际底表完全一致，不假设每M仅属于一切片。
- 56幅SVG的全部步骤编号、标题、每条边与条件均逐项对照实际底表；IPO正文与每一步去向也逐项对照。Markdown的56幅Mermaid图节点、边与条件同样对照。
- 354条可见KYM陈述与实际KYM一致；98份可见原文逐行及内嵌下载原文与冻结来源一致，446处引用行范围有效。
- HTML BOM/meta回读、MD下载与实际MD一致；两份实际HTML中的脚本与已检模板脚本一致。

[template-check.json](template-check.json)记录11类实际模板脚本函数检查通过：M/TP精确选择、M1关键词不误中M10（包括M10正文提及M1）、M自有文本关键词、无结果、hash清除遮挡筛选并揭祖先、逐层展开、展开当前与收起、来源行揭祖先，以及实际Blob的UTF-8 BOM/charset/中文文件名与原文一致。

执行命令：

```sh
python3 Dashboard/Artifacts/Stage-Plan-SP-007/TCO-Rebuild-r001/reader/render.py --data Dashboard/Artifacts/Stage-Plan-SP-007/TCO-Rebuild-r001/reader-data.json --workspace . --output-dir Dashboard/Artifacts/Stage-Plan-SP-007/TCO-Rebuild-r001/reader
node Dashboard/Artifacts/Stage-Plan-SP-007/TCO-Rebuild-r001/reader/check-template.js
python3 Dashboard/Artifacts/Stage-Plan-SP-007/TCO-Rebuild-r001/reader/check-rendered.py
```

这些是作者侧静态与最小DOM替身上的模板函数检查，不是独立审查，不是实际浏览器签收。真实浏览器打开、中文显示、筛选/展开、来源点击及下载仍为`not_observed`（未观察）；历史file策略拒绝未通过换浏览器、启动服务、CDP或安装包绕过。用户的实际浏览器义务仍保留。

所有流程展开保持“推断”；问题保持“待确认”，全局问题不自动归给各TP。独立审查者应继续核本轮语义、原始用户目标与实际最终字节。原Goal继续暂停，原分母与历史证据边界不因本lane交付升级。
