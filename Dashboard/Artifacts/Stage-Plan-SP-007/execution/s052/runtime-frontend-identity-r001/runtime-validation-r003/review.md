# 第三轮真实身份运行的独立核查

**证据核有界通过，实际身份测试仍未通过。** 本轮新增证据质量阻断0、非阻断0；FI01在原网络检查处失败，FI02未运行。准确结果为 `PASS_BOUNDED_DIRECT_R3_RUNTIME_EVIDENCE_REVIEW` / `NOT_READY_FI01_NETWORK_BOUNDARY_FAILED_FI02_NOT_RUN`。两项判断分开，局部登录成功不能替代原两案验收。

## 核查对象和依据

当前独立Reviewer为 `/root/s052_r3_actual_reviewer`，与fixture/collector作者及root操作者分离，按本次新卡受派。原runtime合同的Reviewer姓名是历史计划，本报告记录实际来源，不冒充原Agent。卡canonical SHA `8260c4bbff471530326e8fdbfcd1ed238ee2404ac1df149ef4b1e0a38952668a` 与context实际验证通过；runtime admission action=builder、精确run-r003 target及来源复验通过。卡、runtime合同、operator、admission的33个去重安全引用逐摘要核合，连同实际四源、有效B01修后来源和本次补读共43个持久安全引用在bindings中。

固定request `df4af59458cac2866156ef2ca0ccec0a287a0e98375148c846f316398ebacc35`、collector `176356fdeec68cefbb55040b3fa2e0a35c8bcc6dd5588b40602529a3016675db` 和唯一argv一致。root回执记录历史工具session38586、collector1；安全host记录另核collector1/CLI1。Reviewer未重取历史工具handle或重跑，唯一运行次数依root持久操作回执，不推断不存在其它OS进程。CLI窗口为2026-11-28 01:27:55.553976–01:28:15.260960 UTC。

运行前01:26:59.453323的有限lsof快照无18347/18348 listener，metadata/engine/cache/logs初始为空；它不能倒推运行时OS owner。原5994准备核、完整源码diff及B01修后独立基线复用，当前四源SHA与固定request逐一相等，没有再扫5994或重跑控制矩阵。全局renderer的仓外路径异常及仅显示路径适配已记录，官方card/context实际校验没有跳过；未改Skill或合同。

## 实际已走通与仍失败的部分

| 层次 | 直接核得结果及含义 |
| --- | --- |
| 服务前置 | model/userinfo/engine均true，启动ERROR与初始化指纹0；实际noDiscovery=true、147 include/140唯一/139 overlay与已审合并一致。 |
| 空身份初始化 | 原必要UID/OID/cache条件及空auth槽达到ready=true，5次poll；最后快照完整，evaluate没有拒绝。 |
| 正常真实登录 | 模块、dekey、加密及真实login/cache写入成立；POST1、响应1、HTTP200=1、dekey200=1。未读token值。 |
| 标准state和新context | 标准storageState后writer核0600，Reviewer只stat再次核普通文件/非链接/0600；新context恢复实际UID/OID、token/time/exp与cache/Store一致，2次poll、ready=true。未读/hash state内容。 |
| 首context网络 | 请求426、WS3；8个active requestfailed-event全部net_aborted，route/WS handler失败0、teardown失败0、pageError/moduleHttp/denyBusiness/denyExternal均0。 |
| 新context网络 | 请求209、WS2；全部失败及拒绝计数0。 |
| 原总检查 | 首context8次失败违反原零失败条件，FI01 not_ready/network_boundary/unclassified；cleanupFailureCount1来自再次执行最终网络断言，固定report没有context-close-failed指纹。 |
| 标准结果和Vite退出 | expected0/unexpected1/skipped1/flaky0；FI01 failed且retry0，FI02 results空且观察文件不存在。Vite created/listened/closeReturned/ownedHttpServerNotListening=true，fixture cleanupFailed=false。 |

两个bootstrap快照的原必要条件已满足，当前卡点较R2明确推进到了网络检查。但没有将“这轮身份中间链成功”写成FI01/FI02通过，亦未将社区身份写成真实权限。

## 四份日志和就绪探测

四raw独立读取有限窗口，lstat/open/end/after的dev/ino/size/mtime一致，读到EOF，权限0600；字节依序168352、6339、150290、0，与collector一致。严格UTF-8解码，无内容摘要或日志转储。初始化指纹、generic ERROR和已知Vite scanner/reload错误关键词均0；有限窗口不能证明未来不写或Java/全组退出。

stderr的10次ECONNREFUSED全部逐行确认是pw:webserver检查 `/de2api/model`，时间01:27:55.921–01:28:01.786；HTTP200/available为01:28:02.883/02.884，FI01于01:28:03.441才开始，按标准duration结束于01:28:08.778。它们是启动探测，不是browser内8次取消，也不是已证明的cleanup连接失败。标准Terminating/Terminated为01:28:11.105/15.248，不提升Java raw。

重算原collector纯qualification得到FI01/FI02/stats/report_errors四段拒绝，与持久EOF相等；且直接从失败计数、缺失FI02和标准结果可独立判定原条件未满足。collector正确保留not_ready，未因新增诊断类别漏绿。

## 语言刷新假设：源码有依据，实际因果未证实

`user.ts:91` 在用户语言与locale不同且非DataEaseBi时调用window.location.reload；locale初值来自cache或浏览器语言，utils.ts:305将en*归为en；社区user/info源码默认zh-CN，也允许cache覆盖。锁版Playwright 1.65.1的Test locale默认en-US，因此这是具体可检验线索。

同时纠正一个选型细节：本锁版Test在 `playwright/lib/index.js:122` 的context创建hook中填入 `_combinedContextOptions` 尚未指定的键，`coreBundle.js:64799` 的手动browser.newContext也调用该hook。因此本runner的 `config.use.locale` **可以传播到手动context**；不能泛称手动newContext不继承。直接在guardedContext使用标准 `locale` 参数仍更容易显式阅读，两个办法均无需自制浏览器能力。

首context记录GET /两次，新context一次，支持“前者多一次导航”的线索；但现有安全JSON没有实际navigator.language/user.language、失败请求对应路径、导航事件和相互时点。不能把8次ERR_ABORTED确定为语言reload，更不能统一豁免。锁版storageState实现先从现有page的utility world采storage；仅剩余origin才另建forStorageState page，不能凭storageState调用就认定它重导航原页。

最薄后续候选是先按任务用户语言明确标准Playwright locale，必要时仅补允许的语言比较布尔和导航/取消阶段计数，再独立核新源码和新冷root后运行原两FI。保持原零失败及auth/HTTP/cleanup条件，不改生产reload，不盲扩139列表，不在R3根重试；该建议不是实现或runtime准入。

## 未完成责任

原24CR/11QAC/7Sessions与20/24、CR21–24 open、S052 doing、S053 todo及延期不变。FI02真实应用拒绝、CSV/三个业务链、生产数据库/Provider和真实权限评估仍未验；Java raw、OS owner/全组/未来写入继续Unknown。R1/R2/R3失败和旧B01 FAIL均保留。

本轮未修改源/既有证据，未prepare/启动服务/浏览器/网络/信号/安装或构建；仅产本三件报告，context校验器曾另写一份不含秘密的临时机器输出 `/private/tmp/s052-r3-reviewer-context.json`，不作为交付或应用证据。证据核没有新增阻断，当前场景未通过也没有获准放宽。父root负责后续实际拓扑记录、状态投影与Stop Gate，本报告不关闭CR、Session或Goal。
