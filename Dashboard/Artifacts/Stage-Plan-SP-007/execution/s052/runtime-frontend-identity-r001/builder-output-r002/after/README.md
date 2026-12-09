# 当前源码私有前端与真实身份 setup

本目录是 S052 当前 R2 的四源码候选。R2 当前只完成 source-only 修改和静态自核；新 run-r002 私有树准备、链接、Java/Vite/Chrome、FI01/FI02、storageState 消费与实际清理均 **not_run**。原 24CR/11QAC/7Sessions、20/24、三个业务 oracle 和所有延期保持；本片不创建 CSV、数据集、图表或画布，不关闭 CR22/S052/Goal。

固定输入是 `runtime-frontend-recovery-plan-r002/resolved-r002` 的当前已审 contract/manifest（SHA 分别以 b3d689、853873 开头）及其独立第2轮预审。所有活动 dependency/cache/envDir 路径均指新 R2；旧 R1 metadata 只作冻结候选输入。代码中的路径/SHA 是已审输入绑定，不是任意命令、来源或用户配置接口。实际执行前由 root 冻结当前四源、每一步输入/输出、端口与对应 execution request/admission。本轮 source-only 准入不允许以下准备或运行。

R1 已真实执行并获独立 partial 证据验收：后端三 API 与 Vite 公开生命周期前置成立，FI01 在 real_module_login 失败（登录 POST0），FI02 skipped。esbuild optional extensions glob 扫描错误及四次 reload 已观察；原浏览器异常已丢失，不能断言它的具体类别或直接因果。旧 run-r001、源码快照、raw、DB 和 cache 全保留，详见[原独立实际报告](../../../../../../Dashboard/Artifacts/Stage-Plan-SP-007/execution/s052/runtime-frontend-identity-r001/runtime-validation-r001/review.md)。本轮不改写 R1 原因或将其升级为身份通过。

## 显式入口与未来顺序

`prepare-owned-frontend.mjs` 普通 import 无动作；`--check-inputs` 只读核2411源、137直接metadata、1127包入口/46scope、关键工具与已审来源，以及 optimizer139 与冻结 R1 metadata、manifest、typed overlay 的精确关系，不创建 phase。`--prepare` 是有副作用的独立入口，未来必须先验相应准入；它拒绝已有 phase，不自动重试或清旧目录。

未来一次准备只会：

1. 按冻结普通文件白名单复制当前前端到任务 frontend，保留 dev 原件和精确2target＋1port差异/派生摘要；不复制真实env、用户rc、旧日志或根generated d.ts。
2. 创建真实私有 node_modules/scope 目录，逐1127包链接既有依赖；不链接整个根/scope或共享隐藏cache/.bin，不复制全依赖、不安装。私有 .vite-temp/.cache 为真实目录。
3. 生成 `.mts` 薄 wrapper，复用 common/dev/pages、默认bundle及成熟插件；精确替换唯一 stylelint 的 cacheLocation/fix:false，保留 AutoImport 默认cache=false。私有 typed overlay 加 `optimizeDeps.noDiscovery=true` 和139个已观察候选ID，Vite 原生 mergeConfig 保留 common8 并追加，实际 resolved config 必须精确147项/140个不同字面项。原 G2 optimizer 插件保留，不新建 resolver、loader 或空 extensions。d.ts、optimizer/lint缓存定向私有。
4. 生成非秘密 backend policy/binding 和 frontend binding；仅 reroot 当前路径字段，不改历史证据引用。**不创建 backend 根、配置、数据库或凭据**。输出仅这些非秘密 binding 的路径/SHA。

随后 root 应另行按 backend binding 的实际路径/SHA 调用现有 `private-runtime/prepare-owned-config.mjs`，仍须匹配准入。该维护模块负责新空 backend 的随机凭据与双配置，不能复制旧 cold run 或重启旧实例。

前端 binding 路径固定为新 phase/control/frontend-identity-binding.json；运行必须显式提供 `S052_FRONTEND_IDENTITY_BINDING_PATH` 和实际 SHA。缺失、路径错、摘要/源/派生/依赖拓扑漂移都拒绝，无旧合同 fallback。准备产生的 binding 没有自身摘要，实际 SHA 由后续 execution request 绑定。

标准 Playwright CLI 必须从私有 frontend cwd 运行，使用合同的固定 Node/CLI、精确非继承公开环境和私有 HOME/TMPDIR；禁止全局 chdir、reporter/UI/watch/remote覆盖。配置只保留一个 Java 标准 webServer。两案通过同一个标准 worker fixture 动态 import 公开 Vite `createServer/listen/close`，不另造loader/manager/信号转发。

## 实际观察与秘密边界

fixture 先重新观察新后端 model/userinfo/engine，并扫描当前完整启动日志窗口，再起 Vite。listen 只是TCP就绪，还需真实模块/bootstrap/auth断言。resolved config 仅记录必要root/cache/envDir/fs/ports布尔及 noDiscovery/include 数量与一致性，不转储环境、完整配置或请求。139只是失败 R1 观察到的候选，不能证明覆盖两条身份路径全部 CJS/懒加载闭包；R2 仍可能 not_ready。

FI01 在正常 `/#/401` 技术页面执行真实bootstrap；通过实际 encryption/login/useCache 模块做 API setup，使用新任务凭据在浏览器内存中加密/登录，仅写正常 token/exp/time cache。标准 storageState 存任务0600私有文件，关闭首context；新context正常bootstrap后只读核真实uid/oid和cache/Store token/time/exp一致，exp=0合法。不写Pinia伪身份、不手造JWT/AES/RSA/cache格式。

FI02 用独立fresh context和一次与当前任务pwd不同的随机错误口令。既要观察一次真实localLogin POST/HTTP响应，也要匹配当前community后端错误口令分支的公开译文；模块缺失、解密、网络、timeout或其它服务错误均not_ready，不能靠无token或catch直接过关。正常desktop无token也可能取得uid1，不能把可达性当认证。

浏览器route只允许两个自有origin；业务saveCanvas/updateCanvas、datasource save/upload、dataset create及engine save/validate等意外请求abort并失败，普通POST读查询不一律视为业务写。WebSocket使用标准routeWebSocket，对自有连接connectToServer，外部连接关闭/失败；没有mock成功响应。报告只记去query的method/path和实际计数/布尔，绝不记auth body/header/query、密码/token/dekey/state或其派生摘要。trace/HAR/截图/视频关闭；所有原错误在边界转换为固定fingerprint，不输出raw Axios对象。

源码范围声明与实际计数字段分开。启动日志ERROR Gate是在任何auth负例前的完整当前窗口；真实错误口令的DEException本来会记ERROR，不能用“全程ERROR0”否定合法负例。最终完整stdout/log EOF和所有初始化指纹仍须由运行collector/独立Validation核，当前fixture不冒充最终EOF验收。

主错误和cleanup错误分别保留，双错使用AggregateError固定fingerprint。case 的新增 `primaryFailureKind` 仅取 `execution_context_replaced`、`page_or_context_closed`、`playwright_timeout`、`unclassified` 或无主错误时的 null；分类只用固定公开 Playwright 前缀或已知 TimeoutError name，不保存原异常文本、动态name或秘密。分类不改原catch失败和所有auth/cache/HTTP/零网络失败判据，也不能补写 R1 未记录的异常。

Vite.close内部allSettled可能吸收子关闭错误；close返回和公开自有httpServer.listening=false只支持有限观察，不证明全部资源/子孙/进程组/全IO。createServer未返回handle就失败时无handle可close；标准worker终止仅是有限保底，Unknown保留。1 worker、0 retry、repeat1、maxFailures1，不在失败后用另一个worker复用同一根续跑。

## Java 薄见证的最小接线点

当前源码直接使用已审的单Java `webServer.command`，**本FI caller的Java raw exit/code/signal仍为Unknown**。没有占位import、mock reporter或假Gate通过。另一lane已完成独立单Java caller四条真实轨迹的有界验证；它不自动证明本FI接线兼容或替代本运行的raw证据。

后续若接线，root应绑定那份实际接口/源SHA、同run collector与每case合同/准入，仅在本配置的唯一 `webServer.command` 和 reporter顺序处接入已审Java observer/Gate；保持API/环境Gate、Vite worker、FI01/FI02和秘密边界。不能按未来文件名猜import或把single owner当终态已验，不能开放任意helper/argv来绕开固定输入。该集成必须另有实际完整diff和独立验证，本source候选不代签。

所有失败、新旧raw/DB/log保留；不删除auth state或原cold证据来美化输出。新任务state/配置/DB保持私有并排除源码包/公开报告。当前不证明真实权限、每请求JWT验签、DEV图表会话、OS/Chrome全部网络/IO或产品完成。
