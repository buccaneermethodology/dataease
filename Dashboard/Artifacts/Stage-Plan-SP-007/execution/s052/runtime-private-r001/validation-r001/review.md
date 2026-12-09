# 首轮私有冷启动完整partial候选：独立Validation

**证据包一致性：PASS_BOUNDED_PARTIAL_OBSERVATIONS。运行验收：PARTIAL_REQUEST_PASS_ENGINE_INIT_ERROR_JAVA_EXIT_UNKNOWN。** request案例1/1确实通过；当前不能声明完整私有环境ready、引擎初始化成功或真实Java预期退出已验证。当前有1项任务配置运行兼容性阻断，另有真实Java终态和运行中监听归属两项未观察缺口；没有把它们计为新CR25或生产代码缺陷。

本lane重新validate/render唯一卡，canonical SHA `90beb3736e425a3f48a0b4c7d5d03667978a0ff711cebc2a4fd484155bd627a0`，context通过；Builder卡与实际action/target admission复验通过。读取原Goal边界、完整四源/可复原diff、标准raw/report、宿主执行与采样记录、私有结构/非秘密固定配置布尔和保护摘要。没有执行准备、测试、服务、DB或网络；没有修改配置/源码/安全policy，没有读取credential JSON或数据库内容，也未解析随机账号/口令值、收集其摘要或输出完整配置。只写本validation三件。

## 完整维度核对

| 面 | 独立核实结果与边界 |
| --- | --- |
| 四源与完整diff | prepare-owned-config.mjs、playwright.config.mjs、private-startup.spec.mjs、README四源摘要均匹配，before均不存在。以当前四文件从/dev/null逐个重建unified diff，精确等于冻结complete-diff.patch；不是只核路径存在。没有改核心/SDK/POM/旧证据。 |
| 作者/执行者 | 实现作者为独立Builder；真正宿主Playwright→Java执行者为root。execution-request的argv/cwd匹配合同，env完整替换仅PATH与pw:webserver，host receipt绑定request SHA与一次CLI时间/exit0。root没有冒充四源作者。 |
| 真实工具/Jar | 绑定Java/Node/CLI/实际boot Jar及前置backend独立报告摘要保持；标准webServer是唯一启动/停止owner，reuseExistingServer=false。Java命令env-i、私有user.home/cwd/work/null和固定desktop/config入口与合同一致；CoreApplication本就将java.io.tmpdir设为相对null，私有cwd使其落入work/null。 |
| 配置28策略 | 两份配置各26键集合正确，两个默认秘密键按合同省略；其中24个非随机固定键均与冻结策略匹配，port18347覆盖placeholder。4个ConfigUtils固定home读取键在两份配置内均正确。随机账号/口令值不解析；完整双配置字节相等及生成秘密内容布尔采用同buffer写入的实现、准备记录及作者观察关联，未通过读取秘密重复验证。 |
| 私有文件与权限 | 实际29目录均0700、31文件均0600，无symlink，路径集合等于无内容库存。metadata/meta.mv.db存在；JCache7文件、11个正常初始化资源图片、私有日志存在；engine目录0文件。credential文件仅独立核存在/0600，生成非空键值仅保留作者布尔，不读取内容/摘要。没有trace/HAR/视频/截图记录；资源图片不是测试截图。 |
| API/标准report | 标准JSON report expected1、unexpected0、skipped0、flaky0、global errors0，单个结果passed/retry0。白名单实际/model 200且desktop=true，/user/info 200且社区桩id/oid布尔匹配，无body/token/header记录。spec只有两次GET；webServer另有model readiness轮询，不声称总HTTP数仅2。没有browser/CSV或spec业务save。 |
| 应用/迁移 | stdout绑定本次PID36691、desktop、Tomcat18347和Spring Started；组2的2.40/2.41/2.42成功日志逐行吻合。组1/3明确No SqlBlock，不能写成三组迁移全执行成功。新元库文件与日志支持关联，未查询DB行，不把元库版本行记作直接读回。 |
| 引擎失败 | stdout430真实JsonUtil拒绝file: through H2[jdbc]，482真实toJSONString返回null后的NPE，调用栈与EngineManage165及Listener42吻合。Listener捕获异常后HTTP仍可成功。engine目录空仅是观察，本方法先序列化并保存引擎记录，不必然立刻生成物理引擎文件；未ready依据ERROR，不是目录空。 |
| 标准停止与Unknown | stderr39/40为10:44:25.214Z Terminating和.480Z Terminated；应用graceful shutdown/JPA/Hikari关闭5行匹配。真实Java code/signal未暴露，均null/Unknown；没有将CLI0、Node toy或143惯例倒填。未观察强杀不等于证明无强杀，也未签expected-stop policy。 |
| PID/监听 | root旧during-run命名文件的实际采样为10:45:20，晚于CLI结束，纠正记录准确；Builder后采lsof也仅停止后单时点无监听。子lane ps被沙箱拒绝不能证明PID消失；root宿主ps对36691的exit1/空输出只支持该有限PID当时未见，不证明完整进程组。运行中OS监听归属仍not observed。 |
| 沙箱与保护 | 初始Python bind EPERM属于能力限制，不是端口忙或业务RED。受保护原源1169、Design72源、Jar/工具、SDK/旧五轮/旧root及冻结候选当前摘要均保持；before/after路径绝对/相对形式经规范化后集合/摘要一致，未误报为漂移。 |

## 已核原因与最小后续方向

`S052-PRIVATE-COLD-START-VAL1-B01` 是本任务配置兼容性失败：EngineManage将dataease.path.engine赋给H2，Jackson序列化会调用getJdbc，后者进入既有JdbcUrlSecurityPolicy。该policy的COMMON_DANGEROUS_FRAGMENTS包含file:，因此当前jdbc:h2:file:/...在此处拒绝；JsonUtil捕获序列化异常返回null，EngineManage再toString触发NPE，Listener记录后继续。启动和API可见不覆盖这条失败。

**仅config适配为jdbc:h2:/绝对私有路径是静态合理的下一方向。** EngineManage当前默认值本来就是这种形式；现有H2 settings校验允许该首段及已冻结MODE/大小写等参数。最小改变针对dataease.path.engine；Spring元库直连当前已成功，不必为本错误顺带改其URL。路径仍须是新任务独占目录，与元库分开，不启用外部服务或新增危险参数。不修改、放宽或绕写安全policy，不动生产源码，不把此首片失败扩为CR25。

当前仅给静态方向，未执行新配置、未保证能修复后续所有初始化问题。root应在新revision保留本轮失败根和raw，冻结config-only差异、新私有根、原API及初始化观测判据和匹配准入后再做一次受控观察；不能只重复原1/1统计就说引擎已修复，也不能只凭engine目录是否有文件作成功判据。真实Java终态仍按标准能力能见多少记多少，不为此扩成新进程平台。

## 未核与原Goal边界

真实Java完整终态、运行中OS监听归属、全组清理、OS全网络/IO封闭、引擎记录持久化直接读回、身份fixture/真实权限、CSV/当前前端/业务save与保存重开均未由本轮证明。request-only不等于无写入：启动已对新私有库执行迁移与资源初始化；spec的业务save计数0不抹去这些正常启动写入。

本次接受的是证据充分且边界正确的partial观察包，不给完整环境PASS，不关闭QAC08/09、CR21–24、S052或Goal。原24CR/11QAC/7Sessions、20/24、S041–S046延期、56家族/DEV49/S053及所有原义务保持。后续可以继续config-only治理入口，无须修改此失败证据。
