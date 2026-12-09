# 前端身份四源码：独立源码与静态核验

**源码/静态验收：PASS_BOUNDED_SOURCE_AND_STATIC_CHECKS_NOT_RUNTIME（当前四源码及非运行检查有界通过）。新增阻断0、非阻断0，无当前合同内Builder修复项。** 可据本报告形成下一步准备的精确卡/匹配准入；本报告本身不授权准备或运行，更不是前端、身份、Java终态或业务通过。

已完整读取四个新维护文件（prepare288行、config27行、spec341行、README44行）、完整新增diff与六件交接，按已审resolved-r003及source-only合同核对。接收端validate/render卡canonical SHA `5e0abecb6cfcb43582343c65beb566bf61b04c897df4a5b8d106cc347c8c81ee`，context validate exit0；Builder卡canonical SHA `9256842c45d7e77eba439aa300ef447b9bf391557bf735cf008ac04cbf5c0385`及实际builder action/绝对target admission复验通过。作者为 `/root/s052_smoke_independent_validation`，Reviewer为 `/root/s052_webserver_api_pre_review`，不以作者自检代替本报告。

本lane仅执行卡允许的Node语法、只读输入、无动作import和输入拒绝检查；没有调用--prepare、创建phase/链接/后端配置，未启动Playwright测试、Java、Vite或浏览器，未安装/构建/网络/信号操作，未读实际密码、Token、dekey、state、DB或秘密配置。实际phase在检查前后均不存在；本lane只写当前三件。

## 完整源码与证据核对

| 维度 | 独立结果与当前上限 |
| --- | --- |
| 四源/完整diff | 四源SHA/bytes与result/manifest/bindings一致。以当前四源从/dev/null独立重建包含diff --git/new-file headers的完整git式patch，与冻结complete-diff.patch逐字精确一致；不是只核文件名。before不存在属于作者记录的历史，当前能独立验证的是新文件内容、完整patch及绑定一致，未倒填历史stat。 |
| 六件及保护 | 六件均有字节绑定；source-bindings的9输入、4源、5其它输出及本卡Goal/12上下文引用均重算保持。source-manifest的2619保护refs逐项SHA/bytes保持，没有将当前其他工作区修改纳入本任务。原private-runtime/已审Design/旧独立报告/工具和原源码保护沿实际ref核，不读取旧敏感运行文件内容或单项摘要。新Java薄源由另一lane维护，本source卡不声称保护或验收其尚未绑定的最终版本。 |
| 独立静态检查 | 固定Node下3个--check均exit0；--check-inputs实际只读核2411源码、137直接metadata、1127包入口/46scope，exit0。普通prepare-module import无动作；缺binding、config缺binding、错binding path、摘要格式非法均按约定fingerprint拒绝；裸CLI无action exit1。共10项全部符合预期，stderr无敏感数据。格式合法但内容错误的真实runtime binding摘要分支没有动态执行，因为固定phase尚不存在且本卡禁止创建；其hashedJson比对已源码核实，不冒充该运行反例已跑。 |
| 常量/计数分开 | --check-inputs输出phaseCreated:false是源码声明，不能单独证明没有副作用；本lane另以实际phase stat及无动作入口代码核未创建。sourceScope、JavaRawExit Unknown、权限非证明、expZeroAllowed等是范围/政策或上限声明；网络request/login/response/deny/failure/pageerror/WS字段由实际事件增量，不能把任一声明常量当产品无副作用探针。尚无真实运行计数可接受。 |
| prepare输入与权限 | 普通import只定义函数/固定输入，无prepare副作用；直接CLI必须显式action。Design/manifest/recovery固定path/SHA，源码白名单普通文件与真实路径核、集合核、工具核、1127拓扑canonical核均有实现。新P存在即拒绝；祖先symlink拒绝；自有目录0700、wx新文件0600、umask0077。只生成F及非秘密controls，代码不创建B根/DB/凭据。实际准备、复制、mode和失败中断残留未观察。 |
| 源复制/dev派生 | 逐2411白名单复制；dev先核before、记录before/精确delta，按2 target＋1 port计数替换，再核after SHA。私有copy及wrapper摘要进入新binding；不复制真实env、用户rc、根generated d.ts/旧日志，未扩大生产修改。wrapper是.mts，common/dev/pages完整复用，只精确替换唯一stylelint插件，typed fs/root/cache/env/port overlay；默认bundle路径保持两处dirname语义。此处是生成源码审查，未实际求值wrapper/插件。 |
| 真实私有依赖入口 | 创建真实F/node_modules、46scope及.vite-temp/.cache，逐1127 package realpath链接；不链接整个根/scope/隐藏缓存/.bin，不安装。loadRuntime核新binding身份、四维护源集合、2411 copy逐项path/hash/原hash、wrapper来源、backend binding path/hash及拓扑身份，verifyPrepared再核copy模式和链接目标。它是已识别路径/字节保护，不是只读挂载或完整传递依赖IO证明。 |
| 后端controls | 只从已绑定恢复合同派生planned_private_paths和28键的当前planned值，历史refs不误reroot；engine短URL/metadata file URL保持，Jar/Java/Node/CLI复用。新policy摘要、controls selfpath、B root/cwd/启动命令/webServer明确；backend凭据仍由现有prepare模块另卡产生。实际controls字节、旧新路径和无B创建还需下一准备阶段读回，不能从源码模板预签。 |
| runtime环境/config | 运行必须显式固定binding路径和SHA，无旧fallback；config先loadRuntime/verify环境与prepared树，process.umask0077。CLI cwd需私有F，列明公开env匹配、禁NODE_OPTIONS/NODE_PATH/remote/watch/reporter覆盖，实际宿主还必须按合同env-i不继承，不能仅靠这些字段比较声称完整环境隔离。config仅一个Java标准webServer；1worker/0retry/repeat1/非fullyParallel/maxFailures1、Chrome和trace/screenshot/video off匹配设计。 |
| Vite worker/错误 | ownedVite是标准worker fixture，两案显式依赖；先核runtime/inputs/prepared及新backendGate，再动态import真实Vite公开API、createServer、resolved config核、listen、use、finally close，无chdir/新manager。setup与cleanup各转固定fingerprint，双错用AggregateError；case错误由Playwright保留，context cleanup也逐项保全，未catch后返回成功。Vite内部allSettled、无handle半初始化、超时/崩溃及完整资源清理仍Unknown；close返回后仅观察自有httpServer.listening=false。源码真实处理不等于错误注入或实际清理已运行。 |
| 有效config核 | 源码要求root/cacheDir/envDir/mode、strict/deny、规范化当前allow精确集合、host/port/strictPort及/api与/api/f两个target正确。原依赖根已含Vite client，因此当前正常集合无需额外client条目；若实际解析不同会明确失败，不能用workspace默认根放行。其实际resolved config、bundle临时文件和插件缓存/d.ts写入尚未观察。 |

## 真实身份判据与秘密边界

FI01/FI02均由标准browser创建fresh context，先进入真实/#/401，bootstrap轮询实际served userStore/useCache模块，只读核真实uid/oid与cache/Store；初始token/time为空，与desktop本来无token可达事实分开。随后只在未来运行中读取当前新B/credentials/substitule.json的pwd，先核普通文件、真实路径和0600；本次Reviewer没有读它，当前文件也不存在。

realLogin在浏览器回调内动态import真实encryption/login/useCache，await ensureDekey、用实际rsaEncryp加密admin与任务口令，再经既有Axios/HMAC调用loginApi。成功必须code0、实际非空token、合法数值exp（允许0），由真实wsCache写token/exp/time；不写Pinia uid/oid/model，不造JWT/RSA/AES或缓存序列化。FI01使用标准storageState写新0600私有文件、关闭首context，再用该路径新context正常bootstrap，只读验证cache与Store。实际token/state同源消费仍not_run，不从源码接线推真实权限或每请求验签；desktop configHandler提前返回的原边界保持。

**错误口令不靠catch或无token过关。** FI02生成与当前pwd不同的新随机口令，只做一次实际localLogin；要求事件计数观察到1个POST、1个响应且HTTP200、至少1个dekey成功响应，并要求真实模块/dekey/加密ready，以及当前community后端错误分支三语公开译文之一精确匹配。已独立读取公开i18n目标键并与bound source snapshot对齐：`用户名或密码错误`、`用戶名或密碼錯誤`、`Username or password is incorrect`均吻合。其它模块、解密、传输、timeout或服务错误返回固定not_ready fingerprint，不能作为FI02成功。

负例中的tokenReturned=false是“真实login未得到成功TokenVO”的回调状态，结合已审后端精确错误分支支持当前无token拒绝契约，不是独立扫描任意HTTP字段或证明所有认证策略。context内cacheTokenAbsent是真实wsCache读取布尔。源码没有mock/route.fulfill，不能把待运行的这些组合判据说成已经观察到应用拒绝。

route与routeWebSocket仅对两个自有origin真实放行/连接，外部或已列业务写路径abort/关闭并失败；记录method/path去query及实际事件计数，不保存body/header/query值。业务拒绝计数只覆盖源码列明的路径族，且只覆盖这些浏览器contexts，不覆盖Node backend readiness请求、OS全部流量或所有产品副作用。正常POST读查询不机械当写；sourceScope不是CR17无副作用实测。

所有浏览器回调原异常在内部转固定布尔/fingerprint，Node侧case/fixture/context cleanup也使用固定Error/AggregateError，不把密码/token/dekey/state或raw Axios对象送入expect、附件、console或六件包。state/凭据仅运行时内存或任务0600私有文件；源码binding只含非秘密SHA，未收集秘密派生摘要。实际错误报告、网络/WS与trace/HAR关闭效果仍须运行后核；静态代码审查不预签防泄漏实测。

## 初始化ERROR窗口与最终EOF

backendReadiness通过新18347实际model/userinfo/engine请求及engine有界poll，要求desktop、社区字符串id/oid、非空engine id/type h2和HTTP/业务响应正常。随后startupLogGate读取当前info.log/error.log的完整现有内容，核ERROR0与已知初始化fingerprint0；发生在两个auth case前，仅是**当前启动窗口**，不是最终EOF。源码观察对象明确写not final EOF，README/handoff也保留该界限。

当前真实错误口令分支的DEException按已审GlobalExceptionHandler本来会写ERROR，不能在FI02后用“全程ERROR0”否定合法负例，也不能反过来把任意后续ERROR免检。实际runtime入口须明确冻结最终完整stdout、info/error EOF引用与初始化错误指纹检查，区分预期错口令错误及其它错误；由运行collector/独立Validation补核。四源当前没有最终EOF collector，不能将startupLogs字段或CLI0冒充完整最终环境Gate。

## Java接线、下一步准入与未核

当前config直接使用单Java标准webServer，没有假helper import、mock reporter或伪Gate通过；所有JavaRawExit字段仍Unknown。README/source-handoff明确唯一command与reporter顺序是未来接线点，但没有猜另一lane接口或文件名。若后续接入真实Java薄见证，必须绑定其实际独立源码/3+1结果/运行接口、完整集成diff、合同、execution-request与匹配准入，并另作实际Validation；本报告不接受该未集成成果，不因single owner关闭CR22。

准备准入可在当前源不漂移、输入/拓扑/根与端口前置核完成后另发：冻结四源、六件、本报告及当前Design refs，按准确action/target/write-scope授权一次frontend准备；实际复制/链接/control字节与权限须读回，并核B未创建。随后另给现有backend prepare准确binding path/hash与准入。runtime前再冻结真实frontend binding SHA、实际四源/copies/wrapper/backend controls/配置、非继承env/cwd/两端口、最终日志采集规则及所选Java接线状态，不能把本次source-only admission复用为--prepare或运行许可。

未核项包括：真实准备/链接/controls、合法runtime binding的内容摘要拒绝反例、Vite配置/插件/依赖解析、Chrome/WS/CORS、FI01/FI02、storageState新context、实际网络计数/秘密安全、主/cleanup错误注入、全部资源/进程组清理、完整最终日志EOF、真实Java raw code/signal与产品业务。原因是本卡严格源码/静态范围；不把not_run写成失败，也不把未来判据填成observed_pass。

当前合同内无新增阻断、非阻断或同类残余，源候选可有界接受；实际准备和运行仍须独立授权/证据。原24CR／11QAC／7Sessions、20/24、56映射、三个业务oracle及全部延期保持；没有关闭任何CR、QAC、Session或Goal。
