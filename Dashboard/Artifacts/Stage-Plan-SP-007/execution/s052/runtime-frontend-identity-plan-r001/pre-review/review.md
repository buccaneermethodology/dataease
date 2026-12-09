# 最小私有前端与真实社区身份设计：首轮独立静态预审

**Design Freeze Validity = FAIL（当前 loader 与保留源码不兼容，设计尚不能冻结为可实施入口）；Implementation Entry Readiness = FAIL（须由作者修复设计并复核后，才可形成匹配准入）。Overall Verdict = BLOCKED_CURRENT_DESIGN。** 本轮共 1 项阻断、1 项非阻断配置表达整理。范围和声明边界本身有界：没有把先前 r002 的后端环境通过提升成新运行、前端、认证或产品通过；但这不消除当前可定位的 loader 入口缺陷。

本片拟让执行者在另一新空后端根和当前源码的私有前端副本上，调用真实前端 dekey/RSA/login/cache 模块得到当前任务 token，再由标准 storageState 和另一个新 context 的正常 bootstrap 消费同一状态。这里的使用者是测试执行者；不是新增产品登录页面或用户权限功能。即使未来 FI01/FI02 通过，也只支持本片 API setup 与状态消费，不替代登录界面、真实权限、DEV 编辑器会话、CSV、图表、copy/paste/save 或完整 Goal。

接收端已重新 validate/render 卡 `S052-FRONTEND-IDENTITY-DESIGN-PRE-r001`，canonical SHA `cddfbd4a846ca93d5cb192787c2d0d306a0a8378a3fd77a7d0d76199e6317e78`，context validate exit0。只审该卡绑定的 r001 四件；没有读取、采纳或预签其它修复设想。审查者不是四件作者，也未替作者修改。

## 阻断 B01：runner 没有提供当前两个配置模块需要的 __dirname

`S052-FI-PRE1-B01` 是当前设计的静态兼容性阻断，不是已运行失败、行为 RED 或新产品 CR。

合同的 Vite argv 固定 `--configLoader runner`（completion-contract.json:104–105），wrapper 明确静态导入 `./common`、`./dev`、`./pages`（131），源码策略又仅允许对私有 dev.ts 作 2 target＋1 port 的精确派生。当前 `config/common.ts:54` 在模块求值时调用 `resolve(__dirname, 'src/locales/**')`；`config/pages.ts` 导入的 `config/pagesConfig.ts:26` 在模块求值时调用 `path.resolve(__dirname, '../')`。这两个源不在当前已冻结私有 delta 内，复制后仍保留裸 `__dirname`。

已装 Vite6.4.3 的实际调用链为 loadConfigFromFile → runnerImportConfigFile → runnerImport → ModuleRunner/ESModulesEvaluator。其 evaluator（dist/node/module-runner.js:1059–1077）以 AsyncFunction 注入 exports、import-meta、import、dynamic-import、export-all 五项；context（1243–1284）提供的目录是 **import.meta.dirname**，没有注入裸 `__dirname`。相同 Vite chunk 的 bundleConfigFile 才在 49444–49467 显式 define/inject `__dirname`。当前固定 ESM Vite CLI 也没有为这些导入模块设置该全局值。

因此，“runner 标准实验模式、实际兼容 Unknown”没有覆盖这个已经能从源码定位的前置不兼容。按当前复制/导入策略，配置模块求值就缺少其所需标识符，尚不能安全进入 Vite 启动/认证观察。这里没有执行 Vite，故不写成已经观察到 ReferenceError；缺陷是**入口设计已经与保留源码冲突**，不能降格成普通 not_run。

作者需在修订 Design 中选择可审的最小成熟加载方案，并冻结其实际写域与必要私有派生：若继续 runner，必须显式处理这两个配置消费者的目录语义，并保留原源/私有差异/派生摘要；若改用其它标准加载路径，必须证明其配置临时输出与 cache 落任务写域、不会借共享 node_modules 写回。不要通过放宽生产源码、安全规则、复制真实 env、默认退回未隔离 bundle 或新建通用 loader/manager 来“修好”。本 Reviewer 不替作者选择或实现方案，也没有把其它候选想法当作本轮 B01 已解决。

同类检查覆盖 config 下全部 8 个文件、Vite 原入口和已安装 loader/evaluator 路径；当前裸 `__dirname` 命中就是 common.ts 与 pagesConfig.ts 两处，不能只修第一个报错模块。

## 非阻断 N01：明确 fs_allow 到 Vite server.fs.allow 的生成约定

`S052-FI-PRE1-N01`：completion-contract.json:136–145 的描述性 generated_wrapper.config.server 使用 `fs_allow`，Vite6.4.3 实际识别的是 `server.fs.allow`。实际 resolveServerOptions（dep-Dm0c1Wj2.js:38986–38990）只读取 raw.fs.allow，否则使用默认 workspace-root 逻辑；类型定义同样只有 fs/allow，没有 fs_allow。

该对象的 proxy/build 也含文字占位，当前并非已生成、可直接交给 Vite 的配置，所以不把这个字段写成已经发生的越界，也不因尚不存在的 wrapper 推断运行缺陷。它仍是明确的生成表达问题：作者应写清生成 `server: { fs: { allow: [私有前端根, 复用依赖根] } }`，保留原 strict/deny 行为，并由后续实际 resolved config 核允许列表。若直接把 fs_allow 传给 Vite，该列表不会生效。此项不改变设计已声明的允许集合或原验收，归为非阻断整理，不借此要求新沙箱/文件防火墙平台。

## 已完成的全维度核对

| 维度 | 静态结果与证据边界 |
| --- | --- |
| 原意、范围、authority | 原 Goal/卡/scope/四件绑定字节一致，当前局部任务关联 S052、QAC08/09 和 FI01/FI02，没有以身份准备代替原 24CR/11QAC/7Sessions、20/24、56映射或三个业务 oracle。Dashboard 是执行记忆，不作产品或权限真源。本报告只对当前 Design 给裁定。 |
| 2411 源白名单 | 全部 2411 项逐件 SHA/bytes/普通文件校验通过；src2336、public48、config8、types5，加14个根入口/配置文件，集合与当前这四目录全部普通文件及明确根文件精确一致，无源 symlink。它包含当前 ignored/untracked 现状，不是干净 Git 检出。没有读取/复制/摘要实际 .env、用户 rc 或秘密配置。根 auto-imports.d.ts/components.d.ts/.stylelintcache 当前存在，已明确要求未来 before/after 保全，未当作输入复制。 |
| dev 派生与两个消费者 | 按原字节独立重算：恰好2处 localhost:8100→127.0.0.1:18347、1处 port7070→18348，before/after SHA 均匹配。Vite dev proxy 与浏览器 src/websocket/index.ts 的 MODE=dev 直读 target 是两个真实消费者；只改 wrapper proxy 会遗漏 SockJS。这里 private dev 的设计正确，不因 B01 否定该事实，也不声称私有派生与原件全字节相同。 |
| 137 依赖 metadata | 137 个名称精确等于 package.json dependencies/devDependencies 并集；每个当前已装 package.json SHA 和 installed version 已核。11个关键工具引用（10个唯一文件）及34个语义源引用、2个 cold prepare 引用均重算保持。metadata 与入口摘要只证明当前可定位，不证明全部传递闭包、插件执行兼容或依赖全目录不可写。没有安装/升级。 |
| 私有树/依赖链接 | 设计以私有 frontend 为 cwd，符合 common.ts 的 cwd alias、LESS路径与G2 adapter读取方式；只许一个明确 node_modules 链接，源码普通文件逐件复制/复验，其余源 symlink拒绝。该链接是操作边界，不是只读挂载，不能升级成 OS 写隔离证明；未来实际 before/after 与路径观察仍须保留。当前新 phase 根不存在，仅是当前静态观察，执行前须再核。 |
| 插件写域 | 已实读 AutoImport/Components 实现：默认 d.ts 以 cwd/配置 root 定位，落私有树；AutoImport 的额外 node_modules/.cache 默认在当前 common 选项下关闭，不能擅自打开共享缓存。ESLint 当前插件默认 cacheLocation 基于最终 config.cacheDir；Stylelint 把 cacheLocation/fix 等传给成熟 linter，替换唯一 vite:stylelint 的计划有实现来源。Vite cache/private envDir 的计划合理，但受 B01 影响未接通；默认 bundle 的 .vite-temp 写入必须在修订方案重新核，不能沿用 runner 的结论。Node Vite bin 还会调用标准 compile-cache API，未来观察须覆盖已指定的私有 TMPDIR。未运行插件，不证明实际只写这些路径。 |
| 公开 env | 仅三项公开 VITE 键、NODE_ENV=development，Vite envDir 指新空目录，不复制真实 env/profile/rc。PATH/LANG/TZ/HOME/TMPDIR 为任务进程的明确环境，不继承父凭据。无原 npm dev/build:flush/install/build 路径，不接现有7070/8100/8110服务。最终精确 env/argv/runner 方案仍须由修订合同和 execution-request 绑定。 |
| 新后端与旧证据 | 另建 P/backend 新空根，复用现有显式 binding path/SHA 的 prepare；新 controls 须正确设置自有 binding_input_policy.path、base_contract_ref/path/hash 和全部运行路径，历史证据 refs 不误 reroot。旧 r001/r002 的 DB/log/配置/密码不复制或重启。新后端必须重新观察 model/userinfo/engine 与完整初始化日志 Gate；当前 r002 独立有界 PASS 已被本卡实际 report/bindings 绑定，只是先验，不是新实例或 auth 通过。 |
| 成熟 runner/生命周期 | 当前双 webServer 数组由标准 Playwright 管理，reuseExistingServer=false/TERM10秒，无新进程 manager，worker1/retry0，标准 browser/context/page，Chrome channel、无 persistent profile/CDP。系统 Chrome 可执行文件当前存在，仅 stat，不代表已能启动。双服务先后准备和 readiness 不能代替 engine/应用 Gate，真实 Java raw code/signal 未可见仍 Unknown。B01 修复若改变生命周期 topology，下一轮需按实际 delta 核，不把本次标准数组审查转移到未审方案。 |
| /#/401 真实 bootstrap | router 为 hash 模式并有 /401；permission guard 仍执行 model、appearance/font、xpack、默认设置、userinfo、动态菜单及 interactive init。pathValid 的静态路由集合包含 /401，当前技术载体成立于源码层；它不是 HTTP401 拒绝测试。workbranch 模块初始化会调用 templateMarket/searchRecommend，避开该页可避免为身份 setup 主动进入市场路径。interactive bootstrap 本身会读私有业务树，外部资源/WS/CORS/完整请求清单仍待实际观察，不宣称页面启动零副作用。 |
| 真实 auth 来源 | 实读 ensureDekey/rsaEncryp、loginApi、真实 Axios/HMAC/refresh、useCache、正常 login 与 userStore.setUser。后端 dekey、社区 localLogin、SubstituleLoginConfig、RsaUtils、异常处理源码与 bound Jar 的 source snapshot 对应文件逐字一致。pwd 在新私有 substitule 文件由现有初始化生成；客户端复用真实加密与 API，服务器验证 admin/pwd后生成 token、exp=0，未见需要自造 JWT/AES/RSA/cache格式的缺口。没有读取实际 pwd/token/dekey。源码一致不等于实际认证运行通过。 |
| cache/state/Store 链 | useCache 默认 localStorage，并按 pathname 为 user.* 加前缀；由成熟库序列化。正常 login 源码写 token/exp/time，设计用实际 wsCache 写这三项，再由标准 storageState 和新 context 的正常 setUser 把真实 userinfo 与缓存 token/exp/time放入 Store，因果链可行。读 Store/cache 仅返回比较布尔；不写 Pinia uid/oid/model。不把两个对象一致误作 token已由每次请求验签：desktop configHandler 在加 X-DE-TOKEN 前返回，且无token也可取得社区uid1。 |
| FI01/FI02 与秘密 | FI01要求真实token产出、fresh-context消费及uid/oid/token/time一致，FI02要求一次错误口令已达应用拒绝且无token，不能把模块缺失、断连、timeout或任意catch算通过。执行时需把“应用拒绝”绑定当前 localLogin 错口令分支可识别的非秘密状态/匹配布尔；其它服务错误继续not_ready，不能只凭 POST已发出或无token判负例绿。密码/token/state/dekey只在新任务内存/0600文件，不入 manifest、摘要、query、body/header、trace/HAR、截图、视频或原始 Axios 错误。正反例源码/路径规则还未实现，本轮不声称已实际防泄漏。 |
| 网络/业务调用边界 | own-origin 限制、去 query 的 method/path清单、意外业务写API abort+fail、不mock成功，均与最小片一致；正常本地POST读查询不能机械当写。WS/HMR需按自有origin及实际标准机制处理；浏览器路由观察不证明OS/Chrome全网络/IO封闭。任何“没有主动CSV/save代码”或声明常量，都不能升级为CR17产品无副作用实测。 |

## 最小修复、后续阶梯与准入

当前无需扩大为通用浏览器/依赖/进程平台。最小下一动作是由 Design 作者修订加载方案与受影响私有派生/写域、明确 N01 的实际配置生成规则；保留当前四件和本次 findings，由后续精确 delta 卡核实，不能由 Reviewer 实施或覆盖 r001。

修复后的实施阶梯仍应是：先冻结可行的源/工具/派生/controls/写域及实际 topology → 匹配 Builder/执行准入 → 新根一次准备与标准服务启动 → 新后端 Gate与真实前端加载 → FI01/FI02实际观察 → 独立 Validation。每层失败保留当前证据，禁止自动安装、重试、mock或改生产源吞错。

下一 Builder 准入至少需：B01 的具体解决方案及其静态证据；N01 的 nested fs.allow 和实际输出核验规则；r002 实际独立报告/Jar/模块引用保持；精确当前 source/metadata/关键工具、私有派生和完整差异绑定；新 controls含正确self path、环境/命令和实际topology/card/admission的action/target/write-scope匹配；新根/两端口执行前复核；秘密不入错误/报告及FI02真实拒绝判据。依赖或标准能力不可用时记录Unknown/环境失败并交回，不临时自建替代品。

后续 Session 地图：本片只准备正常身份状态来源 → 原 gauge 场景才观察实际编辑route/resource/chart下的DEV复制session及原业务oracle → 按原S052/S053继续独立验证与完整Goal收尾。本报告不要求为身份层提前创建CSV/图表或保存业务，也不删除这些原义务。

## 误读测试、未知与结论边界

三类后续误用必须防止：

1. 把“137 metadata和2411文件可定位”压成“前端已ready”：只允许称输入可得/摘要匹配，实际loader/plugin/browser连接必须另验；B01当前仍阻断。
2. 把“正常token+cache/Store一致”压成“真实权限/JWT或DEV会话通过”：保持desktop提前返回、社区userinfo桩及编辑器资源缺口，不从身份层提升产品结论。
3. 把“r002有界环境PASS”转移到新后端或把setup异常当FI02拒绝绿：新实例重做既有Gate，错误口令必须真实应用拒绝，环境/传输/解密/其它服务失败不能合并为负例成功。
4. 把“标准loader/fixture存在”压成“共享依赖或全部IO永不写”：写域与成熟API仍需实际观察和前后保全；没有只读挂载/OS证明，不作此声明。

尚未运行：prepare、Vite loader/plugin、双服务、Chrome、bootstrap请求/WS/CORS、真实auth正反例、storageState新context消费、文件写域和终态。其未知不被静态源SHA或本预审填成通过。B01是已定位静态缺陷，不与这些正常not_run项混为一谈。

本轮只写pre-review三件，未读取实际密码/Token/DB/完整秘密配置，未运行、修作者、安装或创建新Goal/线程。原24CR／11QAC／7Sessions、20/24、CR21–24、S052、S053、原延期与三个业务oracle均未关闭或替换。本报告不能关闭当前Design Freeze，也不能准许当前r001直接进入Builder；修复后预期可进入精确delta复核与匹配准入，实际前端/auth结果仍须未来独立观察。
