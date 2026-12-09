# 首次真实FI运行：失败与已观察前置能力的partial交接

当前结果是 **PARTIAL_REAL_RUNTIME_FAILED_BEFORE_IDENTITY**，不是FI01/FI02通过。root宿主唯一session47511按已审准入运行新collector0d669配原request d844，无重试；工具返回collector1，host结果collector1，真正标准CLI1。记录的CLI调用窗口为2026-11-27T07:31:01.981845Z至07:31:24.113990Z，标准报告stats为0 expected／1 unexpected／1 skipped／0 flaky。本lane只读现有结果组包，没有启动、prepare、重跑、修改源/run/DB/raw或设计实施恢复。

## 已观察到的前置能力

同一真实run的fixture先检查三API，modelDesktop、communityUserInfo、engineH2Record均true；登录前完整启动日志窗口generic ERROR0、初始化指纹0。这支持本次新私有backend的有限就绪，不借旧cold结果替代；community stub uid/oid和desktop bootstrap不等于真实权限或正常登录。

Vite实际created/listened均true，resolvedConfig指向私有F、cache/envDir、18348和18347代理、严格fs.allow/default deny。finally中closeReturned=true、ownedHttpServerNotListening=true，setupOrUseFailed=false、cleanupFailed=false。这里仅是公开API/自有listener事实，fullResourceCleanup与preHandleFailureCleanup仍Unknown，不签全部插件/Chrome/子孙/OS资源销毁。

## 真实失败与未运行

FI01实际not_ready，primaryFailureStage=real_module_login；emptyTokenBootstrapObserved=true，但没有login观察对象，也没有state写出或新context消费的成功标志，当前auth-state文件不存在。标准结果unexpected/failed/retry0，固定错误是S052_FI_FI01_FAILED_AT_REAL_MODULE_LOGIN与S052_FI_FI01_FINAL_NETWORK_BOUNDARY_FAILED，外层AggregateError为PRIMARY_AND_CLEANUP_FAILURES。

唯一捕获的FI01 guarded context中requestCount=638、requestFailureCount=73、teardownRequestFailureCount=1、websocketCount=6；loginPost/response/HTTP200计数均0，dekey HTTP200响应计数0。需要保留一个区别：method/path记录包含GET /api/dekey一次，不能写“完全没发dekey”。没有观察到真实登录POST或应用登录/拒绝结果；73是源码聚合的requestfailed/route异常计数，不是已去重的73个URL，也无法据此指定dekey是哪一种失败。

同一context的deniedBusinessMutationCount=0、deniedExternalCount=0、moduleHttpFailureCount=0、pageErrorCount=0只是各已配置hook中的实际计数，不能覆盖没有捕获的路径/所有OS网络或业务写。所捕获bootstrap包含POST listFont和interactiveTree等正常读路径，不能将全部POST当业务写。CSV/chart/save未在本身份slice实现是范围声明，不是本轮测得的全产品0。

FI02被maxFailures=1跳过，标准结果skipped且results空，自己的观察文件不存在。全局错误明确为“Testing stopped early after 1 maximum allowed failures.”。没有形成真实错误口令应用拒绝负控，不把缺文件视为通过或把skipped说成已执行失败。

cleanupFailureCount=1包含finally里的最终网络边界断言；现有固定fingerprint对应FINAL_NETWORK_BOUNDARY_FAILED，不是已经观察Vite.close失败。Vite公开close/不再listening已记录为true，两个层次必须分列。

## 直接诊断事实、推断和Unknown

原0600私有stderr第37行是实际esbuild依赖扫描失败，第42行是Could not resolve import(../../../../../../../extensions/**/*/**/*/**/*/**/*/**/*.vue)。只在runtime-observations里摘录这两个公开fingerprint，不转储raw、环境或秘密，也不对raw计算SHA。

PluginComponent.vue的冻结原源与私有副本相同，表达式的七级相对base实际解析为：原树/Users/xiaomei/Documents/projects/extensions；私有树/Users/xiaomei/Documents/projects/dataease/Dashboard/Artifacts/Stage-Plan-SP-007/execution/s052/extensions。本次只读检查两base均不存在。真实scan/glob解析错误成立；没有复制XPack或外部extensions实现。

依赖重优化/HMR/页面重载可能导致page.evaluate realm失效只是一条推断。重复模块请求/6次WS观察和真实扫描错误不能确定被safe catch抹去的原始异常，也不能证明两者因果。确切浏览器异常、dekey结局、正常token/cache/state及新context消费均Unknown/not observed；不把原始异常还原成某一个未记录的固定错误。

四个raw的collector有限完整读窗均稳定：stdout168884、stderr14191、info.log150290、error.log0 bytes。初始化指纹四处0；stdout/info/error未分类ERROR0，stderr未分类ERROR2，不能把后端ERROR0写成全程无错误。candidate_gate=not_ready；资格失败包括FI01、FI02、stats、report_errors。原raw仍私有保留，只stat并引用EOF元数据，不计算内容摘要。读窗不证明未来不写、Java/完整组已退出或OS owner。

Java raw code/signal、运行中OS listener owner与全组/子孙仍Unknown/not_observed。此caller没有接入Java薄helper，不拿其它lane或CLI1/停止诊断填补Java终态。

## 来源与保全

source-manifest.json继承原四维护源完整diff和源码manifest、collector修复完整diff，核实际四源/新script/两个binding/policy/wrapper。5996固定非秘密ref当前逐SHA/bytes0漂移，2411副本0漂移，1127链接目标0漂移；包装前后这些源也无变化。原request的collector历史字段仍描述旧2419 script，actual reader/caller的0d669选择由runtime-entry明确override绑定，不能把旧描述当本次执行者。

原generated与私有generated分列：原auto-imports/components/stylelintcache只作当前非秘密观察，历史stylelintcache漂移因果Unknown；私有d.ts是本次运行生成物，private cache只stat库存，不混入冻结源码或扩称所有依赖字节/IO只读。原失败、三个collector版本和实际CLI输出都不覆盖。

preservation.json对当前R1配置/凭据/DB/auth/raw只列stat，未读值或算内容摘要；包装窗口前后stat一致，不能据此称真实运行前后R1库未变——R1已被合法启动、迁移和初始化。旧cold108项stat与既有来源相符，也不是全内容证明。完整来源和安全JSON只在既有允许边界核SHA，实际秘密/配置/state/DB/raw未入哈希或交付包。

下一步先由第三Reviewer核这份实际partial与原始来源；本lane不做恢复设计。后续恢复需要另有新root、Design/reuse assessment与独立准入，不能重用已迁移R1来偷偷重跑或抹去失败。原24CR/11QAC/7Sessions、20/24、CR21–24 open、S052 doing、S053 todo、S041/S046延期与全部业务义务保持，不关闭Session/Goal。交接后停写。
