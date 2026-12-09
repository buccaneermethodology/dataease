# 最小私有前端与真实身份设计：第2轮独立预审

**Design Freeze Validity = PASS（当前 resolved-r003 设计冻结有界通过）；Implementation Entry Readiness = PASS（可据此形成精确 Builder/执行卡与匹配准入）；Overall Verdict = PASS_BOUNDED_DESIGN_ONLY。** 新增阻断 0、非阻断 0。首轮 `S052-FI-PRE1-B01` 与 `S052-FI-PRE1-N01` 均在当前修订 **设计层** 已解决；原 r001 四件、首轮 FAIL、原 findings 及证据保持，不能改写为首轮曾通过。

这不是运行验收或实际 execution admission。prepare、包链接、bundle配置求值、插件、Vite API/fixture、Chrome、FI01/FI02、新 context 状态消费及新后端 Gate 全部仍为 not_run；真实 Java raw 终态薄补充另有独立入口，当前未实施/集成。单 Java webServer 只消除多 owner 的适用冲突，不能签 CR22 或 Java 退出已验证。

当前是原同一 Reviewer `/root/s052_webserver_api_pre_review` 的**第2轮**。loader、依赖入口及 Vite lifecycle 改变，按卡 full_baseline 扩读受影响域，不重置 review 轮次。接收端 validate/render 卡 canonical SHA `aee94fb7f2faecb864d3bd2efa5900283297fde9caf09e88cd1ee2397e4910d2`，context validate exit0。成熟选型由另一 Design lane 提供，root 据其 delta 合成/冻结 resolved-r003，Reviewer 未修作者或替编排者实施；manifest 继承的原作者卡字段只作为来源历史，当前入口身份由本轮卡/引用实际绑定。

## 原发现逐项处置

| 原发现 | 本轮处置及独立依据 |
| --- | --- |
| B01：runner 无裸 __dirname | `resolved_in_current_design_not_runtime_verified`。固定路线已改为默认 bundle，生成 wrapper 后缀明确 .mts，保留 common.ts/pagesConfig.ts 原字节。已安装 Vite 的 isFilePathESM 对 .mts 返回 true；默认 loader 选择 bundle；bundleConfigFile 把每个配置文件的 dirname/filename/import.meta.url 注入该文件作用域。两处原 consumer 因而有成熟加载路径提供所需值，不需要改生产 common/pages 或自研 loader。实际配置/插件求值仍未运行。 |
| N01：fs_allow 生成表达 | `resolved_in_current_design_not_runtime_verified`。当前可执行 config data 使用真实 server.fs.strict/allow；原 fs_allow 不存在，文字 proxy/build 占位已移出该 data。proxy 明确继承精确派生的 dev.ts，build“不调用”留在 merge_policy。未来必须读公开 server.config 核严格、deny默认保持、规范化后允许根；不是只看合同字段正确就认定运行有效。 |

同类残余检查覆盖两个裸 dirname consumer、.ts/.mts/CJS/ESM 选择、最近 node_modules 与配置临时文件、有效 fs 读取与 client 追加路径、worker cwd/fixture setup/teardown 及失败路径。当前修订中没有旧 runner 的执行入口，也没有第二个标准 Vite webServer 或可执行 data 中的 fs_allow/proxy/build 文本残余。文档中的历史比较和未知说明保留是正确的，不当作仍在执行的路线。

## 受影响域完整复核

| 维度 | 本轮独立结果与声明上限 |
| --- | --- |
| 默认 bundle + .mts | 实读当前 Vite6.4.3：isFilePathESM 在 .mts 分支直接判 ESM；loadConfigFromFile 默认 bundle；bundle 的 file-scope 插件对各 .ts/.mts 模块注入原文件目录，而非临时 .mjs 的目录。这样保持 common.ts:54、pagesConfig.ts:26 原语义和私有源扫描，不引入 common/pages 私有补丁，更未改生产源码。原 package.json 没有 type:module，明确 .mts 避免把 .ts 的 CJS 分支与 ESM插件加载混称。 |
| 配置临时文件写域 | Vite 从 wrapper 文件所在目录向上找最近 node_modules；新 F/node_modules 是真实任务目录，故已识别 ESM 临时文件写入 F/node_modules/.vite-temp。该目录与 .cache 均真实私有，不链接旧隐藏缓存。源实现写临时 .mjs 并在 finally 异步 unlink；不能据此预签所有临时文件一定消失。若实际无法用该目录，失败/回退事实必须按实际保留，不允许写回旧共享隐藏目录。 |
| 1127 包/46 scope | 已独立重枚举当前 node_modules 的非隐藏包入口，scope目录真实，所有包入口均普通目录、无现成包 symlink、realpath 均在原依赖根内。按冻结算法重算 topology＋package.json 摘要 canonical SHA为 `4823ee59930b3489dda0196e162dc368e83abb788a4cdd177c48a666e9614c5a`，1127行/46scope与manifest精确相同。未来只逐包链接，不链接整个node_modules/scope，不链接.bin/.cache/.vite/.vite-temp/.package-lock.json等隐藏项。没有实际建立链接或准备树。 |
| 依赖范围上限 | 1127拓扑与包metadata没有替代原137直接依赖，也不是所有传递文件字节不可变或全IO保证。链接包最终位于原依赖根，包内部读写/嵌套依赖仍有限制；设计明确不声称只读挂载、OS隔离、全依赖不写或完整资源释放，接受该界限，不追加通用IO平台。 |
| cwd与模块来源 | 标准CLI cwd改为私有F，精确非继承env保留公开VITE/NODE_ENV/私有HOME/TMPDIR与显式binding。Playwright实际worker fork未设cwd，继承CLI cwd；相关runner/worker代码没有额外process.chdir。fixture在导入Vite/配置前再断言cwd===F。不通过全局chdir改变已有并行上下文。identity.spec位于原维护目录，dynamic import('vite')按正常Node包规则取已安装Vite；私有配置中的依赖经包链接可定位，实际解析/插件加载待运行。 |
| 单Java owner + worker fixture | 标准webServer只保留Java，端口/cwd/命令/TERM10秒与原边界一致。Vite用公开createServer/listen/close，由两案显式请求同一worker fixture；workers1/retries0/repeatEach1/fullyParallel=false/maxFailures1，使前案失败后不为后案自动另启worker/Vite续跑同一根。fixture180秒独立超时，case120秒/global480秒，不把旧Vite子进程10秒TERM套到进程内fixture。没有新manager/信号平台。Vite成熟API内部有SIGTERM监听；不把它称额外pw:webserver owner，也不声称worker信号/退出已实测。 |
| setup/test/teardown错误 | create/listen的可见reject在use前构成setup失败，不能catch后继续。Playwright源码的use握手、setup拒绝、await fixture teardown与teardownErrors报告可承载错误。当前合同/绑定selection要求主错误与cleanup错误双保全；其中try/finally是示意，不能原样复制成“cleanup覆盖primary”实现，更不构成已实现异常处理。未来源码/标准报告须核两类错误都保留，不能只因CLI0或case统计绿接受。 |
| Vite.close与半初始化 | 实读close内部Promise.allSettled：其返回可能吸收watcher/ws/environment/http-close拒绝。只在有handle、close正常返回后观察自有public httpServer.listening===false；这不证明所有清理子任务成功。createServer返回handle前可能已创建watcher/ws/environment后失败，外层无handle可close；worker失败/终止仅为有限保底。崩溃/timeout/未观察close保持Unknown，不填true，不为此扩新manager。该限制在当前合同和selection中已明确。 |
| HTTP/模块失败 | listen只说明TCP就绪。Vite可能将transform错误转成HTTP500/overlay/logger，而不让create/listen拒绝，因此必须保留真实模块加载、页面/请求失败、bootstrap、auth及状态断言；setup/传输/解密/其它服务错误不能算FI02错误口令拒绝成功。两端服务端口可见不等于FI通过。 |
| 有效fs/proxy/plugin配置 | config data仅typed root/cacheDir/envDir/server数据；严格allow根为F与原依赖根。Vite读取raw.fs.allow并规范化，必要时仅源码规定追加其标准client目录；原依赖根已包含该client，正常不需扩大。未来核有效集合/strict/deny，不凭原数组字节相等或workspace默认根放行。dev原两target＋一port派生同时服务Vite与浏览器SockJS；代理仍由dev继承。插件栈保留，唯一stylelint定向私有cache、fix:false；AutoImport cache=false不擅自启用，d.ts/ESLint/stylelint/optimizer写域维持私有计划。实际写入和插件结果未运行。 |
| 环境/工具兼容 | 原Node/Java/CLI/关键插件引用保持；10项关键包版本/engines与已装metadata逐项读回一致，固定Node24.21.0落相应声明范围内；无engine的包不虚构兼容证明。没有运行--version、Vite、浏览器或安装。这只是静态选型可用性，不证明全部传递依赖行为。 |

## 未变范围、身份链与旧证据

五个子树 private_dev_delta、frozen_cases、normal_identity_setup、network_and_secret_evidence、preserved 均逐对象与 r001 相等，canonical SHA与selection冻结值一致。2411源码清单、137直接metadata、34语义源、2个cold prepare、11工具引用（10个唯一文件）及source_counts/exclusions均保持原集合，并再次逐件重算当前引用；新增24个成熟源引用也逐件重算。没有利用新1127拓扑缩小原源/依赖分母。

原第1轮对真实/#/401技术载体、permission/pathValid/bootstrap、避开workbranch模板市场、ensureDekey/rsaEncryp/loginApi、成熟useCache/localStorage、storageState新context及正常userStore.setUser的源码判断继续适用；本轮只核变化与其交互。cwd仍要求私有F，浏览器origin仍18348，backend仍18347，因此user.*路径前缀、同源storageState、dev websocket两个消费者和真实请求来源未被换掉。desktop可无token取得社区uid1，configHandler会在附加X-DE-TOKEN前返回；token/cache/Store一致仍不证明JWT/真实权限或DEV编辑会话。错误口令要到真实localLogin应用拒绝；仅POST发出、无token或catch异常不足，必须按已审错口令分支的非秘密匹配布尔判定。

新后端仍是P/backend另一个空根，复用显式path/hash的prepare与短engineURL28策略；不重启或复制旧r001/r002 DB、日志、配置、凭据。旧r002独立有界PASS已实际绑定为本轮先验，新的model/userinfo/engine与完整日志Gate必须重新观察；它不变成新运行或auth通过。当前整个新phase仍不存在，执行前必须重核新根/18347/18348及输入漂移。

所有真实密码、token、dekey、state仅新任务内存/0600私有文件，不读旧秘密，不把值、派生摘要、body/header/query、完整Axios错误、trace/HAR/截图/视频装入报告。实际FI和标准报告还没生成，不能预签防泄漏实现。没有主动CSV/图表/save代码的设计边界不能升级为CR17全副作用实测；正常bootstrap/迁移/加密/缓存的私有写入不抹去。

## 准入、最小阶梯与最终限制

当前两项原发现不再要求设计返修；可形成下一张精确Builder/执行卡与admission。本报告不代替它们。实际入口仍须绑定resolved-r003四件、本报告、旧r002独立report/Jar/工具、2411/137/1127拓扑、私有dev派生、准确controls selfpath/base policy/hash、完整新源差异、实际cwd/env/命令/两个端口和写域；binding SHA占位必须在运行前由独立execution-request落实，缺失/不符立即失败，不能把占位符当可执行值。

最小实施阶梯保持：按冻结输入准备任务树/真实私有依赖根及controls → 同一标准CLI、Java单webServer、Vite worker fixture → 新后端Gate与真实前端bootstrap → FI01/FI02 → 独立Validation。每层失败保留证据，不安装、自动重试、mock、改生产源或补种CSV/图表来制造绿测。主/cleanup错误、有效resolved config、包链接/私有缓存、所有实际Unknown应进入交接包。

真实Java终态薄补充若集成，需另lane当前独立设计/源码/执行请求与实际结果绑定；本报告只审此处单owner适用前提，未审其当前输出、不授权集成未审候选，也不以单owner推Java exit正常。原CR22及完整S052要求保持。后续真实编辑route/resource/chart与原gauge等业务oracle继续在原场景验证；身份片不提前签DEV session或原56家族。

误读防线仍有效：输入可得不等于运行ready；bundle/API存在不等于插件/浏览器通过；close返回/public listening=false不等于全部资源清理；token/社区userinfo一致不等于真实权限；r002先验不转移到新进程；设计层修复不改写首轮FAIL。没有新的术语或治理对象把此小片扩成通用平台。

本轮没有新增阻断、非阻断或当前同类残余。全部实际运行/prepare/链接/插件/Chrome/auth/state/清理结果保留not_run；真实Java raw code/signal保持Unknown。本lane只写pre-review-r002三件，未改作者、旧证据或实现，未读实际秘密/DB，未运行服务/测试/构建/安装。原24CR／11QAC／7Sessions、20/24、全部原义务、延期与三个业务oracle不变，不关闭任何CR、Session或Goal。
