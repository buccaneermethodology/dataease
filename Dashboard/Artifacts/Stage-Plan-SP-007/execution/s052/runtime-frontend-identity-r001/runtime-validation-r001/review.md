# 首次真实 FI partial 证据的独立审查

## 结论及证据层次

**PASS_BOUNDED_PARTIAL_EVIDENCE_PACKAGE**：本次真实失败、有限前置能力及保全证据包，在声明的边界内可接受，新增组包阻断0、非阻断0。实际运行结论仍为 **NOT_READY_FI01_FAILED_FI02_NOT_RUN**，整体为 **PARTIAL_REAL_RUNTIME_FAILED_BEFORE_IDENTITY**。这个pass只确认partial证据包，不表示身份功能或原Goal完成。

FI01失败在 `real_module_login`，没有获得正常登录结果、token/cache、state或新context消费成功证据；FI02因标准maxFailures=1被跳过，真实错误口令拒绝负控未执行。两项原义务都保持未完成。本轮没有修源码、重跑、重prepare、联网、发信号或扩大Java验证范围。

## 执行者、实际入口与准入身份

实现作者记录为fixture `/root/s052_smoke_independent_validation`、collector `/root/s052_independent_builder`；宿主操作者为root；本审查者为 `/root/s052_webserver_api_pre_review`。root的durable host receipt记录工具session47511、工具collector返回1；实际host结果另记collector_exit_code=1、标准CLI returncode=1，三层分列。Reviewer本轮没有亲自操作或重新取得47511原工具会话，工具层来源明确为root receipt；实际输出、安全JSON、绑定源及独立raw读回用于交叉核实。

本卡canonical SHA `6478499244c5052633e5a3be437e4e81248f8b70afc2ff31fe339e0e4d5c7695`，validate/render/context通过，22个来源引用精确通过。operator卡18个来源和package卡17个来源精确通过；实际run与组包两份admission的action=builder、精确target及引用复验通过。

实际选择的是新collector `0d669b9211095301814d7afbb2b30e78637d53cf9473d540c688ece5ac6f0d91`，原固定request为 `d84477eacbad6d2308b47049b8747cf37f01b2ca7e38bd6bf2d0e5aa2ffb21a6`。runtime-entry合同的effective_implementation_override明确覆盖reader/caller选择：旧request.collector及旧script inputref继续是历史描述/保全守卫，并非冒充新实现。报告CLI argv及标准Java webServer配置与request逐结构一致；1worker、0retry、globalTimeout480000、maxFailures1与当前源吻合。固定12键非继承env由已绑定collector调用源码约束，没有扩大为OS级进程环境独立抓取证明。

host记录的CLI调用窗口为2026-11-27T07:31:01.981845Z至07:31:24.113990Z，collector窗口为07:31:00.927315Z至07:31:24.132422Z；这些不是内核spawn时刻。标准report的startTime=07:31:02.376Z、duration=21723.14ms位于相应范围。单次运行/不重试由operator记录、配置和retry0交叉支持，不声称OS全进程普查。

## 实际前置能力、失败与计数

| 层次 | 核得结果 | 声明上限 |
| --- | --- | --- |
| 后端三API与启动窗口 | fixture记录modelDesktop、communityUserInfo、engineH2Record均true；实际源码分别检查当前API状态/业务数据；启动ERROR0和初始化指纹0 | 有限技术就绪；community id/oid bootstrap不等真实权限或正常登录 |
| Vite公开API | created/listened/resolvedConfig均成立，私有root/cache/envDir、18348、严格fs.allow/default deny及代理目标与绑定源码一致 | 公开server/listener行为，非全部插件/资源/OS清理 |
| Vite收尾 | closeReturned=true、ownedHttpServerNotListening=true，setupOrUseFailed=false、cleanupFailed=false | 不等Java退出、Chrome/子孙全部销毁 |
| FI01 | not_ready，real_module_login，emptyTokenBootstrapObserved=true，无login对象/成功state标志；标准unexpected/failed/retry0 | 真实身份尚未达成；不能还原未记录的浏览器异常 |
| FI02 | 标准skipped、results空、观察文件缺 | 未执行应用拒绝负控；spec.ok=true不能覆盖status/results |
| 标准总计 | expected0 / unexpected1 / skipped1 / flaky0；全局错误为Testing stopped early after 1 maximum allowed failures | 0项通过，不能把准入或前置能力当用例通过 |

FI01只有1个guarded context，requestCount638、requestFailureCount73、teardownRequestFailureCount1、websocketCount6；211条method/path汇总与组包投影和选定路径吻合。login POST/response/HTTP200均0；`GET /api/dekey`捕获1次，但dekey HTTP200为0。遵循clarification-dekey-r001纠正原合同简写：不能说完全没发dekey，也不能由200计数0指定其具体失败类型。

requestFailureCount73由requestfailed和route/WS异常回调聚合，不是73个去重URL；teardown另计。deniedBusinessMutation、deniedExternal、moduleHttpFailure、pageError的0只代表已配置hook和捕获context，不能覆盖全应用/全部OS网络。listFont、interactiveTree等允许读路径使用POST，不把所有POST当业务写。CSV/chart/save未实现是slice范围说明，不能转成全产品实测0。

标准错误保留 `S052_FI_FI01_FAILED_AT_REAL_MODULE_LOGIN`、`S052_FI_FI01_FINAL_NETWORK_BOUNDARY_FAILED` 与外层 `S052_FI_FI01_PRIMARY_AND_CLEANUP_FAILURES`。源码finally先close context再assertNetwork；cleanupFailureCount1包括最终网络断言，其固定错误已明确，不能由此改写为Vite.close失败。源码在外层catch中仅保留阶段，原page.evaluate异常未保存；无login对象支持未获得回调完成结果，不支持具体realm异常归因。

## raw读窗、直接错误与因果限制

Reviewer独立逐行读取四raw，只计算固定ERROR/初始化计数及已知公开fingerprint，不输出其它内容，也不计算任何raw内容摘要。每次核lstat/open fstat/read-end fstat/after lstat的dev/ino/size/mtime_ns一致，读满文件，并核原collector EOF的dev/ino/bytes；四文件均普通0600，当前读窗稳定。

| raw | bytes | 初始化指纹 | generic ERROR |
| --- | ---: | ---: | ---: |
| playwright.stdout.txt | 168884 | 0 | 0 |
| playwright.stderr.txt | 14191 | 0 | 2 |
| info.log | 150290 | 0 | 0 |
| error.log | 0 | 0 | 0 |

stderr第37行公开fingerprint为 `Failed to scan for dependencies from entries:`，第42行为 `Could not resolve import("../../../../../../../extensions/**/*/**/*/**/*/**/*/**/*.vue")`。原/私有PluginComponent.vue的SHA及字节一致；独立解析相同七级相对base得到原树 `/Users/xiaomei/Documents/projects/extensions`、私有树 `.../execution/s052/extensions`，当前两处均不存在。真实依赖扫描/glob解析错误成立，未复制XPack或外部extensions实现。

stdout独立读到4条 `optimized dependencies changed. reloading`；reload活动是实际公开日志事实。它与重复模块请求、6次WS不能证明扫描错误导致本次page.evaluate realm丢失，更不能恢复原始异常。因果仅可保留为待查推断。dekey结局、正常token/cache/state、FI02真实应用拒绝均未观察。

collector最终qualification对FI01/FI02/stats/report_errors均拒绝，candidate_gate=not_ready；缺FI02仍保存四EOF，没有把缺文件变成通过。后端ERROR0不能写成全程无ERROR。两次读窗稳定不证明中间绝无重写、未来不再写或全组已退出，未对raw做内容身份证明。

## 来源、保全与基线复用

当前显式安全来源36个精确SHA/bytes通过，包括六件partial、实际四维护源、所选collector、旧request、controls、原完整implementation diff/source manifest及collector repair diff、公开wrapper与生成物引用。安全JSON和这些非秘密引用可哈希；它们不含本轮新读取秘密值。完整原source diff继续继承已独立审过的冻结身份，没有本轮实现差异。

5996固定输入的组包before/after台账逐条与request核对，一致；来源包报告2411副本/1127链接0漂移，与旧基线及实际绑定preflight一致。本轮按卡不再次全域读5996文件/2411副本或全扫链接，也不重跑754/1007；不能将作者当前全量读回报告变成Reviewer本轮重新扫描。当前实际四维护源及关键控制单独读回精确，保留这种证据层次。

原generated、私有generated d.ts、358项私有cache stat库存分别记录；原stylelintcache历史漂移因果Unknown。它们不能混同冻结源码或扩称全部依赖字节/IO只读。

包装窗口58项R1配置/凭据/DB/auth/raw前后stat一致，本轮当前stat也一致；旧cold108项与冻结stat源及当前一致。只核元数据，未读配置/凭据/state/DB内容及派生摘要；`auth-state/positive.storage-state.json`与FI02观察文件缺失已stat确认（auth-state目录本身存在）。R1已合法运行、迁移、初始化，包装只读不能倒推出R1运行前后DB未变，也不能以stat相同声称全部内容身份。

## 当前残余与后续入口

本partial包未发现未解决组包问题；实际FI01成功链与FI02负控缺口仍阻止身份验收。确切浏览器异常、dekey结局、本caller的Java raw code/signal、运行中OS owner、全组/子孙及未来写入保持Unknown/not observed。本轮不借另一Java lane的4轨迹补签本caller。

后续由父lane在新root形成恢复Design、成熟能力复用/选型评估与安全诊断分类，冻结预期行为和新输入后精确准入；保持原R1失败、DB、日志不动，不在已迁移R1偷偷重跑，不直接复制外部extensions/XPack实现。当前审查没有批准恢复实施或给出未经验证的HMR修复。

原24CR/11QAC/7Sessions、20/24分母保持，CR21–24 open，S052 doing，S053 todo，S041/S046 deferred；不新增CR25，不关闭CR/Session/Goal。本轮只交三件，父lane继续原Goal并负责Stop Gate及最终收口。
