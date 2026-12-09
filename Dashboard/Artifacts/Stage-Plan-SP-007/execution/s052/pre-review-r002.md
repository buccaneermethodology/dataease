# S052 第2轮独立预审：路线成立，完整业务冻结仍未通过

**Design Freeze Validity=FAIL（完整设计冻结未通过）；Implementation Entry Readiness=WEAK（仅明确小切片可推进，完整业务入口未就绪）。** 本轮有2项阻断、1项非阻断现态说明。成熟工具优先路线符合用户指令；当前不能准入全量S052业务实现。唯一可安全先行的范围是独立依赖布置与标准webServer有限capability spike，须root另行验证匹配准入，不由本报告授权安装。

## 身份、证据和审查轮次

本reviewer仍为`/root/s052_pre_review`，未设计/实现被审包。原首轮与传输恢复保留，本轮是同一工件第2/3轮，新工具路线完整影响面重基线并复用未变原业务证据，不重置预算。card canonical digest为`a9f32f6b39478f60ae9b25cc00de3e73d4ee3656553c201efb52334ebc7e6539`；raw文件SHA另见[输入清单](pre-review-output-r002/input-manifest-r002.json)，二者不混称。交付前card/workflow/绑定原件再次通过，结构通过不代语义判断。

已读用户路线原文、技术处置、tool-selection/design/cases/source-trace/12风险及生成器、原业务Delta、当前registry与选版webServer源码补充。旧180原件SHA仍吻合，23旧观察、PNG/子孙反例按已落盘结果复用，没有重跑733。新增只读环境记录表明7070/8100/8110有监听，8110 CWD在另一任务目录；这不证明S052独占、版本、数据、账号、恢复或写入授权。未认领或停止服务，未读命令参数/配置/Token。

## 全量发现及影响

| 发现 | 证据与影响 | 当前处理边界 |
| --- | --- | --- |
| PR2-B01，P1阻断 | 新离线事件要求resource_id/save_load_pairs/schema_version、wire.request_id、query.resourceId；历史实际DataEase wire没有这些字段。r003保留新构造但未冻结原shape到标准输入的来源/配对/错误合同 | 阻断checker与业务接线；由Design冻结最小标准化边界或直接支持真实shape，不能让Builder补造身份/预期 |
| PR2-B02，P1阻断 | DEV controls六案要求clipboard_tree500，但原入口reload/unknown后直接切角色，没有copy/paste；另5个非保存场景顶层reopened500与expected恢复200冲突 | 阻断相关业务oracle；明确原前置、唯一恢复状态与哪些字段仅provenance，不借inflight预复制替换controls |
| PR2-N01，P2非阻断 | 旧规划产出时release/env Unknown合理，当前旁置registry已给精确候选且选版源码明确env合并 | 后续现态吸收addendum；不回写旧快照，不把元数据/源码提升为安装、NOTICE、浏览器或运行验证 |

两项新阻断的输入都在首轮后r002/r003生成：首轮没有这批标准化fixture与“pure business/runtime”表，因此不是换revision挪动旧finding或首轮可合理发现却拖到本轮的问题。具体pointer、影响、修复要求和原理见[全量发现](pre-review-findings-r002.json)。

[wire形态核查](pre-review-output-r002/wire-shape-delta-r002.json)只保留字段/布尔和来源摘要，没有复制凭据。真实wire有HTTP/code/request/body、chart id/tableId/type及save/load请求中的resource id；新增request_id/resource_id可以是本次采集的业务附件，但必须写清来源、关联顺序与标准化结果，不能伪装成HTTP原字段或从合成fixture自证。当前没有新checker可运行，本条是合同缺口，不是新工具运行后的行为失败。

[299/56独立核查](pre-review-output-r002/replan-audit-r002.json)定位5个恢复歧义家族：EMPTY-TARGET-NETWORK、FIELD-COMPATIBILITY、PASTE-HISTORY、REPEATED-PASTE、ROLE-INFLIGHT-PERMISSION。它们的通用reopened_threshold与各自实际restore含义没有分层。该问题不推翻已修正的41个missing-columns方向，也不要求改业务200/500预期。

## 首轮发现的处置

| 首轮项 | 本轮独立结论 |
| --- | --- |
| B01方向 | 41原源/业务表逐项吻合，20个200→500、21个500→200；设计层纠正成立，未来GREEN未运行不是再否定本纠正的理由 |
| B02 region | 可达probe-only、copy/paste/save/candidate均0，实际采样不固定合成三标签；设计层成立 |
| B03错误退出 | 小Python函数/CLI明确缺文件/坏JSON/schema2，证据拒绝1，成功0；39对normal/-O输入bytes完全相同 |
| B04输入/oracle | 成熟框架替换自研基础设施合理，101份复用纯PNG/CSV/wire可定位；当前业务边界剩余为本轮B01/B02，不能仅凭构造器自检关闭 |
| B05子孙/组 | 原must-have仍open，明确交锁版源码与有界spike；不把“风险已记”转为延期接受，也不要求预审前先有未来spike GREEN |
| N01快照接续 | 49有当前counterpart、9历史/未知明示，设计层说明已解决 |

## 成熟工具路线与299迁移

用户明确要求优先Playwright Test，只写DataEase特有操作、数据与业务判断。当前标准Page/Context、Locator/auto-wait、fixtures setup/teardown、route/events、timeout/workers/retries/report/trace职责确实留给框架；少量EditorPage/POM与业务fixture合理，不是将旧observer/adapter/clock/scheduler/结果schema换名。project专属pageerror断言、候选request关联、gate finally释放、恢复和业务完成屏障仍由项目承担，不能把可点击等同paste成功。

299条迁移顺序与旧299一致、不重复不漏，所有target_case_ids存在、原义务均未关闭。13条退役包括3个动态adapter/dispatcher专属case与10个原未通过自研PNG parser派生：palette/16bit/interlaced强制拒绝、duplicate IHDR/missing IDAT完整语法执法的normal/-O；这符合新用户路线，不应为凑旧数量重建parser。25条进程case全部保留pending_framework_gap指向spike，没有从CR22分母删除。

259个新计划恰为56真实DataEase产品正链、86真实Chromium合成页面helper合同、78离线CSV、29离线PNG和10框架服务spike。该259是合并/退役/新增后的规划数，绝非原259验收分母。PNG改JS后普通/-O映射为一个库case合理，原CR24 Python双模式继续保留。8条旧delivery转标准package/CLI/manifest/replay，取消从58硬增自研59入口的派生要求合理；旧58、argv/顺序/指纹和733/290等原分母未动。

## 原业务Delta与三层证据

56源引用SHA有效，每家族都有一个产品计划与一个合成页面helper反控。41方向已核；stock open/close/low/high、date deType1/groupType d/y_M_d/date_sub/desc、首次正确一批/合法置换最多两批保留；field九案逐reason、loading与abort、numeric原wire6761→5093、S2 page/simple/10/goPage2/300/不保存恢复bubble200、picture120×80、history undo200/redo500、静态日期从旧target复制给旧source/两次保存/仅语义恢复有具体数据。region不再把死代码当完整保存。

对business表递归核查未残留createdAt/revision/epoch/operationId固定键或canvas占位字节，改用同轮descriptor、实际baseline session、递增新operation和实际截图；stock helper校准排列与产品一/二批规则分离，region三标签仅helper fixture。它们回归原相对观察，而非要求固定clock100/epoch1。B02是剩余不准确的业务前置/状态元数据，仍需修正。

真实浏览器合成页面只能证明POM/断言对DOM或route输入敏感，不能在合成页重造DataEase业务再自证。真实产品56链另需owned非生产fixture instance、账号/数据源/资源和恢复授权。BrowserContext或storageState不提供后端数据隔离；缺环境必须setup失败/未运行，不能skip或换fake Page算产品通过。原6归档家族的私有owner/登录现场/恢复义务未升为已通过，S049有界保护、S053评估与S041–S046延期继续保持。

## PNG、CSV、webServer与依赖事实

PNG采用pngjs解码+Buffer strict而非感知容差；字节、严格RGBA和视觉截图三分正确。尺寸不同false、alpha0隐藏RGB、alpha128/129、RGB补255、单级AA、字节异像素同有具体反控，库错误须抛错而非equal=true。原8bit RGB/RGBA/filters0–4仍需锁版实际验证。用户允许完整PNG语法宽容性作第三方残余，故不要求自研CRC/chunk/filter/parser或保留一律拒绝更多合法格式。pixelmatch不直接重复引入合理；toHaveScreenshot即使threshold0也不能代严格RGBA。

CSV保留csv/Decimal/unittest小业务函数和thin CLI，无须为语言统一移植。HTTP/code/聚合/代表行/重复坐标/字段/完整tree/同resource save-load/marks/wireEnd、合法查询空结果vs零观察及固定PID/JAR/视觉true禁用方向合理，39对normal/-O同bytes已核；B01仍阻断它与真实wire的完整输入合同。未来必须在实际新UUT验证，不将构造器自检称GREEN。

当前精确候选@playwright/test1.65.1→playwright/core1.65.1与pngjs7.0.0元数据存在，license声明Apache-2.0/MIT、Node engines>=20/>=14.19，Node24满足声明；声明unpacked总19714218字节不含Chromium。没有包归档下载/完整性实校、完整NOTICE、安装、Chromium或平台运行证明。private独立包+标准shrinkwrap适配现ignore，mjs避免额外TS/类型依赖，两个直接devDependencies、不改生产依赖/全锁/全局ignore合理。标准lock生成与实际交付读回留给获准Builder，不要求在只读预审完成安装。

固定v1.65.1 webServerPlugin源码明确DEFAULT_ENV、process.env、options.env合并；白名单对象不删除父变量。onExit拒绝promise与启动race仅支持静态启动路径判断，不等于ready后失败已实证。进程launcher旧路径404/目录传输错误保留，不据缺文件推断功能不存在。采用标准webServer再实测before/after-ready7、预期stop/lease、TERM→KILL、同组子孙/sentinel/env/403/reuse/Unknown合理。只在证据表明必要时另设计最小固定preflight/直接结果补充，不能暗建完整manager。

## 12风险逐项判断

[风险复核表](pre-review-output-r002/risk-review-r002.json)保持2执行依赖、5原must-have未闭合、5非阻断残余。R-DEPENDENCIES当前已部分补元数据，R-E2E-FIXTURE仍缺独占与恢复；R-APPLICATION-EXIT、R-GROUP-CLEANUP、R-ENV-MERGE、R-STRICT-RGBA、R-CSV-EVIDENCE不能因登记或框架复用而关闭。父SIGKILL/逃逸组/OS崩溃、非典型PNG完整语法、视觉环境、helper→产品误用、report数据外带是原边界内残余，不据此无限加阻断或再造平台。用户允许知会风险不等于接受延期。原S050范围外产品N01与本轮N01元数据说明分别保留。

## 唯一安全下一切片

具体可供root另行匹配准入的唯一范围见[safe-next-slice](pre-review-output-r002/safe-next-slice-r002.json)：独立private包package/shrinkwrap、标准playwright.config、webserver-capability spec与一个有限toy HTTP fixture。固定候选1.65.1/7.0.0；不改生产依赖/旧58，不含POM/56产品spec、PNG小函数、CSV/normalizer、真实JAR/业务库或manager。包下载、browser与cache写域必须由匹配准入明确，不由本报告签准入。

输入直接绑定原10个S052-WEBSERVER-SPIKE稳定ID，使用新自有根与toy端口、workers1/retries0、标准报告，toy及descendant自身最长4秒、globalTimeout500ms/grace150ms按原输入保留，无关sentinel独立session。正常ready/预期关闭、before-ready7、reuse拒绝和403身份不符有明确判定；env合并现在有锁版静态预期。after-ready应用退出/lease归因/组清空的未知允许先测量，但必须分开“观察收齐”与“原must-have满足”，standard run0也不得抹去exit7未被捕获的缺口。不可观察/身份漂移保留Unknown，不扫描或终止外部PID。

该slice结束必须读回实际依赖/许可/browser、10案标准运行/有限进程清理与覆盖/缺口事实，并接受独立Validation。它不以B01/B02的业务输入为依赖，可以与作者修业务合同并行。若许可/安装/平台或有限进程安全前置不满足，应明确停在相应前置，不能偷偷转其它安装/服务路线。

## 未检查与后续预算

本轮没有安装、执行外部包代码、下载浏览器、启动toy/实际服务、数据库或真实E2E；没有声称本地capability/GREEN已存在。没有重新逐行人工复验180份未变历史或长733，按有效摘要复用首轮证据；未证明所有不可定位外部消费者不存在。新路线全部主要职责和迁移/风险面已检查，缺未来实测本身不作为当前新无限阻断。

作者修PR2-B01/B02后，在同工件第3/3轮集中核这两项及必要影响；revision/card/rebaseline不重置预算。safe slice另有匹配准入和独立Validation，不能以其标准报告绕过剩余业务冻结、PNG/CSV实际UUT、真实fixture/56产品链和最终原24/11/7/DEV49对账。三件交齐后本lane停写，不代修、不安装、不签准入、不更改Session/Goal状态。
