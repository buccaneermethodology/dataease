# S052 同工件第2/3轮：成熟工具新路线独立预审

你是首轮同一独立reviewer。首轮五阻断/N01与两次传输恢复均保留，第1轮已用；当前第2/3轮，用户最新明确改为成熟工具优先，r002未做预审且被新路线重基线，不能按旧自研实现准入。原20/24、24/11/7、56家族与延期边界保持。先读tooling-steering-source原文、tooling-change-disposition、tool-selection/design/cases/source-trace/risk六件，再原基线与本轮补充；root的结构/元数据预检不代你的独立语义判断。

## 本轮范围和结论

对新路线影响面完整审查，未变原180/41方向/旧反例按有效摘要复用，不重跑无差异长733。给Design Freeze Validity与Implementation Entry Readiness两个独立verdict，明确允许下一安全slice和前置条件，不能把规划pass扩成安装/全量Builder准入。未来必须验证的GREEN不是现在预审应已存在的前提；但Builder不能自定义未知业务oracle或绕过所需环境。若仅安全开展依赖布置/标准capability spike，写清可准入切片、其冻结输入/结果判定和余下门槛，不能用模糊conditional-pass放行整个Session。

首个FAIL后继续穷尽全部面，列全已关/未关/新finding、无问题面、未查原因/影响、同类残余与修后预测。第2轮新finding须解释首轮为何无法合理发现（r002在首轮后新生成、用户换工具路线、r003新逻辑或当前新证据）；不得靠换revision重置3轮。当前合同外更严格hardening不作无限阻断。

## 成熟能力与最小项目职责

确认真正选Playwright Test及标准Page/Context、Locator/auto-wait、fixture setup/teardown、route/events、timeout/parallel/report/trace，而非把自研observer/adapter/等待/clock/scheduler/结果schema换名。标准参数化spec+少量DataEase POM/业务fixture/expect应足够。三层证据（真实DataEase E2E、真实浏览器合成页面POM合同、offline）不可折叠；合成页面不实现DataEase业务再自证。56产品链的后端数据/资源归属不能以Context隔离或storageState替代。缺环境必须未运行或setup失败，不能skip/fake Page算通过。

核独立private package+标准shrinkwrap必要性、现ignore/tracking、mjs选择、依赖闭包/标准命令、不升级生产依赖和不直接重复装pixelmatch。用户优先成熟方案，标准锁/fixture/POM合理；不要因仍可更严就要求再造平台。

## 最新元数据/源码补充（保持旧设计快照）

root-dependency-addendum-r001与两份registry结果已给出候选@playwright/test1.65.1、pngjs7.0.0（以及playwright/core1.65.1）的精确版本、license元数据、engines、dist.integrity和声明unpackedSize，总19714218 bytes不含Chromium。当前没有安装/归档下载/浏览器，本地运行和NOTICE完整性仍未证明。v1.65.1官方webServerPlugin源码明确env合并父进程，白名单对象不删除父变量；onExit/启动race代码不等于ready后失败已验证。root先取processLauncher旧路径404、目录请求传输失败已保留，不从缺文件推断能力不存在。

独立核只读证据类型和候选选择。r003写Unknown是产出时事实，当前补充以旁置ref覆盖“尚未知元数据”的现态，不回写冻结历史；若仅版本文本/文档更新且不改oracle，可标非阻断吸收，不人为消耗新完整轮次。若发现实际API/语义约束必须改，则准确列阻断。允许按需用已可用只读GitHub/官方文档扩读并写你的自有输出，不安装或执行外部包代码。

## 原业务与案例迁移

逐299映射完整、不重复不消失，13自研派生退役和25进程待框架覆盖须合理且不减原24或56。新259只是规划数量，PNG普通/-O映射为一个JS执行有理由，不凑原计数；原CR24 Python两模式仍保留。核心23旧行为反例保全。对41方向20更正、region可达probe-only、stock日期/指标顺序与最多两批、field九案含abort、numeric6761/5093、S2/picture/history/date/DEV角色3×2等实际原源与r003相对观察核唯一oracle。

重点检查剥离r002 createdAt100/epoch1/revision1/operation1-2/假canvas常量、强迫两批stock后是否恢复原JS真实条件，而非削弱身份/token/同轮descriptor/operation递增/画面观察。所有技术ID可由真实fixture绑定替换，业务200/500/字段/树语义不可变。原wire/getData/save/load真实字段与新offline/schema/normalizer是否对得上，不能用r002新造的字段把真实好证据拒绝；如需显式标准化边界要能独立重放和溯源，不给Builder设计答案。

## PNG、进程、CSV和风险

PNG成熟解码+Buffer strict、byte Buffer、视觉截图三分；不把threshold0/default容差当RGBA等同。尺寸不同false、代表损坏可靠错误、alpha0隐藏RGB/alpha128129/RGB与RGBA/单级变化/字节异像素同的具体反控应到实际库/比较小函数。用户允许第三方完整PNG语法边界记录为残余，不要求自研CRC/chunk/filter/parser，不扩大原必需格式/语义。

webServer先锁版源码/真实有限toy进程spike，对before/after-ready自然7、正常关闭/租约、TERM→KILL、同组子孙与sentinel/env/403假ready/reuse/不可观察覆盖给明确预期或观察分层；不能把能力发现报告当CR22已修。tiny preflight只补JAR SHA/0700/0600/loopback/fixture/env/直接应用结果等确有证据的缺口，不暗建完整manager。R_APPLICATION_EXIT/R_GROUP_CLEANUP/R_ENV_MERGE原must-have不因“风险已记”转非阻断；父SIGKILL/逃逸组/OS崩溃等原非目标不反向强加实现。

CSV小函数复用stdlib csv/Decimal/unittest，不造解析/调度/报告平台，不为语言统一而移植。核原HTTP/code/聚合/代表行/字段/tree/同resource配对/marks/wireEnd、合法零行vs零观察、normal/-O及2/1/0和固定PID/JAR/视觉true禁用边界。其最终验收在真实UUT，不把构造器自检作GREEN。

12风险逐项核证据/Unknown、触发影响/owner/动作、2依赖/5原must-have/5非阻断分类是否准确，按当前新信息更新建议；用户允许先记录知会，不是自动延期审批。无须重做所有风险，避免冗余checklist或无证据的灾难推演。原S050范围外产品N01仍保留，不混为本轮N01材料措辞。

## 写域与交付

只写pre-review-r002.md、pre-review-findings-r002.json、pre-review-output-r002/（index.json及自有读/最小隔离检查）。所有设计/源码/旧测试/证据/台账/Progress/Skill只读；不安装、启动服务/业务库、Git写，不签准入、不代修、不绕过旧Progress展示拒绝。三件齐备停写，最后仅简报双verdict/发现数/路径。分别标canonical card digest与raw字节摘要，保留输入/失败/恢复，不把工具层成功当产品验收。
