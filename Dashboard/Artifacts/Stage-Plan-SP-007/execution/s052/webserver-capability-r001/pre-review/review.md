# S052 API-only webServer 固定能力阶段：独立静态预审

**设计预审通过，可进入严格匹配的最小实施与 toy 执行准入；当前设计阻断 0、待修复的非阻断设计缺陷 0。** 判定为 `READY_FOR_MATCHING_MINIMAL_EXECUTION_ADMISSION`，中文含义仅为“该阶段设计已具备申请对应准入的条件”。本报告不是 execution admission，不是 10 案运行通过，也不是完整 safe-slice、CR22、S052 或 Goal 验收。

独立来源：`/root/s052_webserver_api_pre_review`，新的静态预审 lane；没有沿用或冒充 `/root/s052_pre_review` 或图片 reviewer 的身份。卡 canonical SHA：`2b140a3a3e8bcee9793f70437e48c178f3d0d4dca01385457e84f3c7272a5c69`。接收端重新 validate、render；context bootstrap validate 通过；卡及 context 中的全部必读摘要独立重算一致。绑定详情见 `bindings.json`。

对维护者而言，这一步回答的是：本地锁定的标准框架能否管理十种小型自有服务情境，以及它留下哪些退出和清理缺口。例如小服务准备完成后自然退出 7，框架测试即使返回 0，也必须明确记录“应用失败、框架未捕获的缺口”。不能因为完成了一次观察就声称原维护结果已可信。

## 原范围与阶段关系

读取原 Goal、QAC09、CR22、成熟工具指令和原 safe-next-slice，核对当前 10 个 case 的完整对象与 safe-next-slice 的 `spike_inputs_and_criteria`、cases-r003 的对应 `planned_tests` **逐对象相等**，包括 ID、输入、期望和原 status；分母 10、唯一 ID 10。没有替换 before/after-ready7、500ms globalTimeout、150ms grace、自然 leader0/7 同组子孙或 Unknown 语义。

API-only 是执行安排的细化：标准 request fixture 做服务观察，不需要 page/browser。因此当前阶段可以不下载浏览器。父 safe-slice 的 Chromium 准备、完整浏览器 helper、56 产品链和产品环境义务继续未完成；原 24CR/11QAC/7Sessions、CR21–24、S053、DEV49 与真实权限边界均不关闭、不退役。父 safe-slice 的完整完成条件不能由这一子阶段替代。卡的 W01–W04 按当前合同四条 criteria 顺序核对；这是本报告显式映射，未改合同。

当前没有 webserver 实现目录；本预审审的是设计和实际框架静态能力。未来 GREEN 尚不存在与未启动服务符合本轮边界，不构成设计失败。之后的实现包、实测和独立实现验证仍必须完成。

## 实际锁版能力及局限

重新读取实际安装的四包 package.json、标准 shrinkwrap、许可证/NOTICE 字节，并与绑定依赖证据核对：`@playwright/test`、`playwright`、`playwright-core` 均为 1.65.1，pngjs 为 7.0.0；锁闭包只有这四包，锁摘要与绑定记录相等。许可证/NOTICE 全部摘要相等。既有独立图片预审已记录四份缓存归档 SRI、归档与安装全文件字节、14 保护文件核验；本 lane 读取并绑定该**已完成历史报告**，未重跑其归档探针，也没有读取另一个正在进行的图片 lane 输出。依赖/SRI/许可事实不等于 webServer 行为通过。

| 检查项 | 当前静态证据 | 对最小执行的意义 |
| --- | --- | --- |
| request 无需浏览器 | `playwright/lib/index.js:169–182` 的 request fixture 仅依赖 playwright，调用 `playwright.request.newContext()`，随后 dispose | spec 只请求 request/testInfo，不引入 page/browser/context 或截图依赖；不下载浏览器可推进 |
| stdout 等待及动态端口 | `playwright/types/test.d.ts:11484–11500`；runner `index.js:973–1003` | 明确自有 toy 在 127.0.0.1:0 监听后输出准备行，用固定命名捕获取得端口，避免自研等待器；捕获名只用任务前缀，测试时再读取 env |
| URL/stdout 是竞速 | runner `index.js:1007–1026` 用 `Promise.race`，不是两个条件都满足 | 一般动态端口案用 stdout 准备行再 request 断言；403 案必须让 URL 分支本身成为 ready 依据，不能让先到 stdout 掩盖 URL 行为；若同时配置，报告只能证明先满足的一支 |
| 403 被当 ready | `playwright-core/lib/coreBundle.js:9868–9875` 接受 200≤status<404；公开类型 `test.d.ts:11509` 同义 | 框架 ready 不证明 fixture nonce/JAR 身份；403 案用固定 toy 身份断言明确拒绝错误身份即可，不建立 nonce 平台 |
| 已有服务拒用 | runner `index.js:930–937`：可用且 reuse=false 在 spawn 之前抛错 | existing_port 只用本任务明确新建的自有 sentinel 和临时端口，拒用后读回它仍存活；不可认领 7070/8100/8110 |
| env 合并继承 | runner `index.js:943–947` 为 default、process.env、options.env 依次展开 | 仅设置 webServer.env 不能清除父环境；标准 CLI 外层须最小 env，env 案仅增加自造 S052_ENV_SENTINEL，记录布尔存在性而非打印真实值 |
| ready 前/后退出 | runner `index.js:927–929,968,1007–1026` 只在等待 ready 阶段将 exit promise 加入竞速；就绪后没有持续与 test-run 绑定的应用退出门 | before-ready7 应标准非零；after-ready7 须由固定 barrier 确保发生在 ready 之后，采到应用失败事实；run0 不可被写为应用成功。静态缺口先记录，实际退出/归因以实测为准 |
| TERM→KILL | runner `index.js:951–964`；coreBundle `10393–10423` | 必须显式 `gracefulShutdown:{signal:'SIGTERM',timeout:150}`；默认无 gracefulShutdown 会直接 KILL，不能用来证明 TERM 链 |
| 进程组与自然 leader | coreBundle `10327–10338` 非 Windows detached 启新组；`10374–10380` close 后移除清理集合；`10411–10422` processClosed 后跳过 force kill | leader/close 不证明同组子孙清空。明确记录 webServer shell leader、toy、descendant 的关系；固定命令可用 exec 消除 shell 歧义，但不推导成员全集。仅观察自己明确 spawn 的有限 PID/PGID/心跳，不能扫描外部进程 |
| 全局超时 | runner `index.js:6418–6469,6575–6582` 从整体 task deadline 计时并尝试 teardown | 500ms 包括 setup，并不保证测试已经 ready/进入 blocked body。必须留下 ready/barrier 是否到达；若 timeout 提前发生，记该场景未完整观察，不把任意 timedout 冒充 lease 语义已测 |

以上已知局限与当前设计的 Unknown/缺口政策一致，没有发现设计将其当通过。它们是实施与解读约束；不需要在本阶段先解决所有原 must-have 才能做测量，更不要求补通用 watchdog/manager。

## 十案逐项预审

全部行目前均未运行；下表“可执行”指设计准入条件成立，不是行为通过。

| 固定 case 后缀 | 原观察与实现时必须保留的区分 | 静态判定 |
| --- | --- | --- |
| ready_and_expected_shutdown | 正常 HTTP200、标准退出0、预期 TERM 停止、自有独立 session sentinel 在有效观察点仍活；最后等自限结束并读回 | 可执行，实际停止与 sentinel 不受影响仍待测 |
| natural_seven_before_ready | 监听/准备标记前 exit7；标准 CLI 非零，不改成捕获异常后总成功 | 可执行，原失败期望保持 |
| natural_seven_after_ready | HTTP200/明确 barrier 后自然7，应用 outcome=failure；标准报告不能归因则写 gap | 可执行，不要求此阶段提前修框架缺口 |
| lease_global_timeout | globalTimeout=500ms、ready后阻塞；区分到达何阶段、标准非零和应用/lease归因 | 可执行，提前setup超时不能算完整情境覆盖 |
| TERM_then_KILL | 忽略TERM、150ms后框架KILL；有限信号观察，自身最长4s，独立sentinel不被杀 | 可执行，TERM记录不能单独证明收到KILL；没有证据则Unknown |
| natural_leader_descendant | 同一case内保留leader0和7两分支及同组4s子孙，观察leader/子孙/读回时点 | 可执行，不把leader_reaped或最终4s自退当成框架即时清组证明 |
| env_inheritance | 父额外key只用S052_ENV_SENTINEL，检查child存在性；原最小env保障不从webServer.env推出 | 可执行，合并行为不伪写为replacement |
| ready403_wrong_identity | 框架URL可ready；固定fixture身份错误必须不被业务检查接受 | 可执行，只证明toy身份反控，不证明真实JAR/产品健康 |
| existing_port | 本任务新建的owned sentinel在临时端口可用，reuse=false拒绝；仍存活 | 可执行，若临时端口遭外部竞争则fail closed，不向占用者发信号 |
| parent_error_and_group_unknown | 标准test error非零、有限自有子进程；没有可信成员观察时cleanup proof=Unknown | 可执行，采不到组空不补扫外部进程、不伪造pass |

同类扩散检查覆盖了全部十案；与退出、组清理、身份、环境有关的局限分别回查对应案。未发现其它当前 blocker、non-blocking repair 或待定 oracle。尚未有运行证据的观察统一 not_run/Unknown，不预填成功。

## 匹配最小准入必须固定的边界

1. 准入须单独绑定当前 scope/contract/context、本报告、actual topology 和明确 action/target；仅允许 `s052-tooling/webserver/` 的一个独立 config、一个固定 spec、有界 toy fixture及 README，和新证据域、自有 `/private/tmp/de-quality-s052-webserver-*`。工作根新建0700，不碰生产、business、图片、包/锁、历史证据、台账或默认58入口。角色/写域由实际有效卡和 admission 决定，本报告不授权 root 取代独立 Builder。
2. 固定10枚举，未知case立即拒绝；每case直接使用本包本地标准Playwright CLI；workers=1、retries=0、forbidOnly，标准测试/启动/整体有限timeout。测试只需 request/expect 和标准fixture，禁止任意命令入口、第二runner、normalizer、manager或自造总成功协议。
3. 标准 CLI 最外层使用清洁最小env（PATH/LANG/TZ/TMPDIR及明确任务变量），不打印秘密；固定toy只监听loopback。所有toy、同组descendant和新sentinel自身最长4s；TERM grace固定150ms，lease固定500ms，不因失败静默延长。
4. 由 operator 工具保存每个实际标准命令、cwd、原始退出、完整stdout/stderr和标准JSON报告。webServer stdout须显式pipe（默认ignore），才能保存准备标记/必要观察。启动失败可能没有执行spec/附件，仍保留标准报告与原始错误；不能造补绿报告。
5. toy可以写有限自有PID/PGID、固定barrier、退出意图和TERM事实，作为情境证据；这些不是泛化结果协议，也不能独自证明OS实际exit7、KILL或组空。标准报告、应用事实、清理事实、能力满足与否逐层列出。缺raw应用码、成员证明或信号事实时保留Unknown/gap；观察采集完成可以单独成功，但不得吞原始子非零或声称原能力通过。
6. 只观察本次明确spawn的对象。sentinel新建独立session，既要在其≤4s生命周期内证明未受误杀，也要最终读回自限退出；如标准run耗尽窗口，保留未观察/失败。等待所有自限对象结束，完成自有临时目录清理与读回；不能因framework run退出就假定全部清理成功，不能向无法证明归属的PID发信号。
7. 第一次实际运行前另验匹配execution admission；本轮不运行。后续逐10案实测、源码+报告缺口归因及独立实现验证后，才可决定必要的极小preflight/结果补充；该决定不自动授权manager或产品测试。

**W01：10个原对象保持，观察与错误政策明确；W02：已装公开API支持不依赖browser的标准执行；W03：最小env/4s/自有进程及端口边界可执行；W04：后续仅按缺口补充且原义务不关闭。四项均为设计层通过，运行层全部未运行。**

## 非阻断记录、未验域与返回边界

当前没有必须返修的设计缺陷。两项非阻断记录：原case status仍为 `not_run_release_not_selected`，这是原对象冻结继承值；实际release已选且当前行为未运行，应在新运行报告明确真实状态，不改历史对象。上表退出/组清理/env/ready竞速/全局超时是当前源码能力限制和实施注意事项，已被本设计的缺口政策吸收，不新增平台承诺。

未运行server、Playwright测试、浏览器、产品、JAR、DB、PNG、网络安装或任何toy；未探测既有监听服务、未读取真实env/连接信息、未发停止信号。未验证最终config/spec/toy源码、运行性能/时序、raw退出归因、清组、真实JAR身份、跨平台或完整产品链。当前静态证据只适用于绑定安装字节；运行后必须再绑定实际实现与报告。未来新失败或输入漂移按实际补审，不预批未知结果。

本lane仅返回指定三个预审产物，既不触发Session/Goal closeout，也不签终态Stop Gate。Orchestrator继续核本报告和actual topology，生成匹配准入并推进最小实施/十案执行；CR/Session/Goal保持原状态和原分母。
