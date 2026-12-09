# S051：诊断计算成本的独立设计 r001

本设计只处理 CR-15 / QAC-07。原 24 项发现、11 项 QAC、7 个 Sessions 和进入本轮前的 19/24 保持。设计、最小 RED 和来源追踪供独立预审；生产修复、完整案例执行、独立 Validation 与 Session 收尾尚未进行。

## 事实结论与来源上限

验证人员复制“城市=北京”并粘贴后，即使把诊断详情收起，只要继续停留在编辑页，当前 hook 的 250ms 时钟仍会让 Vue 重新读取完整查询观测并生成诊断字符串。这个 DEV/validation 路径成立；没有证据证明生产卡顿，也不预设优化比例。

接收端固定卡 SHA `a681589d46a660a7c44ec985a4fe6b6088ada78f403d035025cdf105cbc91591` 的 validator 与 workflow check 均通过。authority 是用户已启动的 DE-QUALITY-001，而不是 root 的实现猜测。三件交付仅在本卡写域内，现有源码、测试和历史冻结输入没有修改。

| 事实 | 当前证据 | 结论及限制 |
| --- | --- | --- |
| 定时器承担两个职责 | useChartFilterCopyMvp.ts 162–174：clock 更新后 sync() | TTL 刷新和身份同步必须分开；不能直接删除 250ms 回调的全部职责 |
| 身份一致性包括缓存单侧变化 | hook 84–116 的 readIdentity；118–155 的 session observer | Store/route 变化由 watch 同步观察，wsCache 单侧变化靠轮询和 copy/paste/isCurrent 主动同步；缓存不是可假定响应式的 Store |
| 折叠没有阻断求值 | editor/index.vue 3502–3510：details 下 pre 无条件插值 | 原模板编译后的真实 Vue 路径会读取 diagnostic；不是只在测试中循环 getter |
| 诊断重型路径 | hook 311–338；copy 模块 204–211、410–423 | diagnostic 克隆 clipboard、克隆含 responseData 的 observation，再 JSON.stringify；pasteReason 也经 checkTarget 克隆 clipboard |
| 业务观测写入本就需要隔离 | copy 模块 168–191；views/index.vue 732–749 | response 发布的 clone 与诊断重复读取的 clone 分开计量；不能删写入拷贝换取计数降低 |
| TTL 是单调时钟截止 | copy 模块 TTL=1800000、copy(createdAt)、getter 在差值 >= TTL 时拒绝 | read/paste 不延长 createdAt；deadline 通知是让按钮及时重算，最终 guard 仍在动作处用当前时间 |
| 字段树确有重复遍历代码 | copy 模块 checkMvpFilterTree/checkMvpFilterTarget | 本探针没有该热点的测量证据；本轮不顺带预索引，不改变重复 ID/类型匹配及拒绝顺序 |

原发现中的“折叠仍可能计算”现在获得隔离 Vue 执行支持，具体只对本绑定源码和合成平台端口成立。首次探索 probe-r001 出现 compiler with-scope 警告；该结果保留，不作正式 RED。probe-r002 使用 prefixIdentifiers 编译同一原模板，消除该警告后，按已冻结 C01 复跑形成正式 RED。

## 原合同与对象连接

原义务来源：goal.md 的 QAC-07；completion-contract.json `/findings/14` 的 CR-15。四对象及多对多映射存于 cases-r001.json：每个 case 连接原义务、用户情境 SC-S051-Cxx、系统行为 BH-S051-Cxx 和任务 DE-EXEC-S051。CN-S051-Cxx 记录具体连接，不把任务交付升级为用户场景通过。Progress.md 仍是唯一执行进展源，本设计不另建状态台账。

| 连接 | 当前能力来源 | 拟改职责 | 验证边界 |
| --- | --- | --- | --- |
| cache / user / dv / route → syncMvpFilterSession | 复用真实 hook 和 Pinia；平台 cache / route seam | 保留资源会话隔离；将身份轮询与 TTL 通知解耦 | C04、C09；旧 token 不能继续采用 |
| clipboard / observation producer → metadata → hook | producer 已存在，轻量 metadata 拟新增 | 标量 revision/deadline/当前 target；不公开内部 payload 引用 | C03、C05、C07；目前新增连接未实施 |
| hook → editor details → diagnostic | 真实 hook 和原 details 模板已接入并重现成本 | toggle/open 状态决定重型生成；缓存只归本 hook 实例 | C01、C02、C06；custom renderer 不是浏览器 |
| hook paste → request → views wrapper → observation | S049 已有真实 wrapper 链路 | 默认不改分派/业务查询/发布/事件；新增 metadata 必须兼容该链 | C11；需要定向 S049 回归，不以本成本探针替代 |
| maintained entry → inventory/runner → replay | S047–S050 已有版本化维护入口 | 独立新增 s051 扩展，旧选择/证据保持 | C12；设计阶段未跑全部 733 |

## 最小实现方案

第一片：copy 模块提供内部前端轻量 metadata 读取方法，例如 `getMvpFilterDiagnosticMeta(now = performance.now())`，只返回标量/小对象：session identityEpoch/editSessionId/revision、clipboard 是否存在/是否有效/createdAt/expiresAt/clipRevision，以及 observationRevision/observationTargetId。字段含义以实现时明确定义的 TypeScript 类型为准；不含 uid/token/time/proxySecret 或 tree/responseData 等引用。模块读取 metadata 不 clone 大对象、不序列化、不通知、不延寿。

clipboard 的现有 revision 仅成功 copy 增加，保持原语义；不把 TTL、普通 read 或 paste 改成 copy revision。observation 必须有独立内部单调 version：begin 新观测、接纳 query/response、settle、会话 invalidate 均使可见版本变化。`reusePending=true` 且真正复用、旧 token/已结算更新拒绝和无写读操作不产生版本。不能只用 targetId/operationId/clipRevision 缓存，因为同一 operation 会先 query、再 response，最后 settle。若接纳更新在异常前发生了部分内存变更，也必须使旧缓存失效；可以在接纳分支以 try/finally 推进一次 version，保留原业务错误隔离，不为版本计算再克隆响应。

现有 `getMvpFilterClipboard` 和 `getMvpPasteObservation` 保持返回形状和防御副本。公共 getter 继续供业务 paste、wrapper 的 freshness guards 和既有测试使用。metadata 是新增内部前端 API，默认仅 hook 导入；本职责相关的现有外部生产调用方包括 hook、views/index.vue、user.ts 与 cacheUtil.ts（后两者主动 invalidation），详见 source-trace 的全导入/调用清单。清缓存路径会先 invalidate 再删除缓存，不能绕过。不要把 wrapper guard 改成未经独立验证的共享可变引用。

第二片：hook 持有一个 clipboard TTL timeout。成功复制/clipboard 通知或会话变化时读取轻量 metadata，撤销旧 timeout，再按 `expiresAt - performance.now()` 安排。回调重新读取当前 metadata，并确认安排时的 session/clipRevision/deadline 仍匹配；仅刷新轻量有效性 epoch，不反向修改 createdAt，也不把旧 copy 的到期作用到新 copy。精确到点是在事件循环允许执行的下一任务中通知；后台限流不能承诺墙钟绝对准时，动作 guard 始终实时拒绝过期、负差值和非法时间。

身份同步单独保留原 250ms 轮询，DEV visible 条件保持，回调只执行 sync，正常不改变任何诊断依赖。Store/资源/路由的同步 watch、copy/paste/isCurrent 的主动 sync 保留。理由是 cache 单侧凭据/代理变更没有现成响应式订阅；不能把 TTL timeout 误当身份 watcher。若后续改为事件订阅，应先证明缓存所有实际写入方覆盖，属于另一次显式设计修订。

第三片：editor 的 details 通过本地 toggle/open 状态接入 hook（名称可为 `diagnosticOpen` 和 `setDiagnosticOpen`）。模板只在 enabled 且 open 时读取重型 diagnostic，用 v-if/等价实际求值条件包住 pre。toggle 应读取 currentTarget.open；卸载不遗留回调。默认关闭，展开显示当前投影，关闭不继续生成重型内容。hook 的 diagnostic computed 保留显式读取时返回新鲜 JSON 的既有契约：paste/check.mjs 1058–1060、guard-witness/check.mjs 211 会直接读取它，不能把这些 expected 改成空串来配合优化；折叠零成本由模板的真实求值条件和 computed 的惰性保障。

缓存所有者是每个 hook 实例，不是跨用户/跨资源全局 Map。采用两层缓存：大 observation 的防御快照/序列化片段绑定 observationVersion + observationTargetId + sessionIdentity；source/clipboard 描述和完整输出绑定小状态 key。source key 必须跟踪 view.customFilter 的真实深层变化，不能仅使用 view.id 或对象引用；fields/permission/receiver/busy 等真实依赖保持 Vue 响应性，不用巨大 JSON.stringify 充当 cache key。

小状态 key 至少包括 session identityEpoch/editSessionId、clipboard revision/validity、当前 target id/tableId/type/render、source 深层修订、fieldsReady/字段目录修订、三项权限、busy、copyReason/pasteReason，以及 observationVersion。receiver 的全局通知可以触发轻量重新求值，但没有相关状态变化时仍命中重型缓存。不要把全局 changed 计数直接当重型 cache key。

cache hit 不读公共 payload getter，不重复 describe 大树或 stringify 大 response。无变化的关闭→重开可以复用；关闭期间真正版本变更只标失效，重开一次生成最新版本。target/session 变化必须清空缓存，防止旧目标响应滞留；hook 卸载释放所有缓存、timeout、interval 和本实例订阅。资源级 sessionScope 保持其独立生命周期：属性面板卸载不使有效 clipboard 过早消失，离开资源编辑会话仍立即失效。

第四片：落一个新的 component 维护入口 `tests/quality/s051-diagnostic-cost/check.mjs`（暂定路径，预审若变更要记录新版本）。维护测试真实编译本版本 details 模板或完整 SFC，执行实际 hook 与观测模块，计数 instrumentation 必须精确锚定、失败即 execution_failure。使用现有 Vue/Pinia/loader 与平台 seam，保留 unknown import fail-fast 和 finally 清理。若复用 S049 harness，新增诊断 metadata/API 和 hook 返回字段须在 loader 中从真实源码解析，不能用 mock 替代新增行为。

## 验收、反例及可信 RED

cases-r001.json 冻结 12 个 case 族。C01/02 成本和展开生命周期，C03 TTL，C04 身份，C05 观测修订，C06 上下文，C07 隔离，C08 DEV/故障，C09 卸载，C10 测试控制，C11 业务兼容，C12 入口/重放。它们是完整设计覆盖，不是 12 个已执行用例。每案保留原 AC、具体输入、oracle、关键反例、观察层和非承诺。

冻结合成大响应为 4096 行 × 8 列，值为 `s051-${row}-${column}`，另有 `[0,null,false]`。其 SHA、模板片段 SHA、Node 版本和所有实际 source refs 在 probe-result-r002-red.json。窗口仅 fake monotonic timer，使用真实 Vue computed/watch、真实生产 hook/copy 模块、S049 的真实 Pinia Store；DOM 使用 custom renderer，cache/route/query 仍是已声明平台端口。没有启动服务、浏览器或数据库。

正式命令：`node Dashboard/Artifacts/Stage-Plan-SP-007/execution/s051/design-output-r001/probe-r002.mjs --mode=red`。exit=1 是目标合同反例，不是执行失败：execution_ok=true，固定指纹 `FOLDED_DIAGNOSTIC_RECLONED_AND_SERIALIZED_WITHOUT_REVISION`。在折叠且无修订的 1000ms，observation_read_clone=4，diagnostic_serialize=4，clipboard_read_clone=8，response_capture_clone=0。目标 C01 oracle 是前两项均为 0；clipboard 的 8 次另揭示 pasteReason/checkTarget 与 diagnostic 两路读取，不把它算成 response 写入成本。

正控：接纳一次 response 的必要 capture clone=1；两次公开 observation getter 对应两次计数，且输入/输出嵌套修改不污染内部状态。边界子情境：getter TTL deadline−1 有效、deadline 拒绝；cache token 单侧漂移后下一 250ms 任务清空 clipboard；hook 卸载后 timer Map 为空。C03 这里只直接跳 monotonic now 验 getter，**没有**证明 deadline 通知或按钮刷新。

`controls-r001.mjs` exit=0：未知 import 被 `UNKNOWN_IMPORT:test:s051_unknown` 拒绝，受控载入失败为 `CONTROLLED_LOAD_FAILURE`；二者均归 execution_failure_not_business_red，受控全局 descriptor 恢复，随后正常 load/cleanup 恢复通过。完整清理证据在对应报告；不拿 loader 故障冒充 CR-15 RED。

后续 same-identity GREEN 必须继续沿 C01 的真实模板/hook观察，保持相同 fixture、时间窗口与计数分类；实现改变计数注入位置时可新增 instrumentation adapter，但必须证明仅观测且重新绑定 actual source，不能改 C01 预期、减小 fixture 或绕过模板。当前 probe-r002 是基线最小反例，不声称已具备所有 C02–C12 自动化，也不能在新源码锚点消失时假装 GREEN。

## 维护回归与依赖保全

当前 `s050-v1` 选择 57 个入口。source-trace 的 runner_baseline 冻结其路径、argv、顺序、limits 和摘要；原 733/290、S048 的 39/184/九拒绝、S049 的 23 源绑定/10 重放控制分别保持。不存在“12个设计case代替原57/733”的分母替换。

新维护入口设计为追加 `extensions_r004`，新增 runner version `s051-v1`，在旧 57 后追加一个 component 入口，当前新版本共 58。`s048-v1/s049-v1/s050-v1` 的选择及已有 fingerprint 保持；不重写旧数、旧expected或旧报告。新增 fingerprint 只能绑定新扩展，禁止更新旧 fingerprint 掩盖漂移。每个子入口非零继续向上传播，未知版本拒绝。

实际影响链必须定向复验：现有 paste/check.mjs 的 getter 隔离、observation token/reuse/disabled/throwing subscriber；guard-witness 的 clipboard 防御/无关字段；S049 notification-traces 的重入和 listener 错误；wrapper-traces 的 receiveFilterPasteAttempt/query/settle。S049 harness 自身实际导入 S048 harness 的 mock 表、harness-scope、registry，不能只复制 s049/harness.mjs。真实回归与 replay 继续区分原历史包。

新增 timeout 的测试平台兼容：当前 paste/check.mjs 的 window 只提供 setInterval/clearInterval，guard-witness 的 fake timer 也只实现 interval；若 hook 使用 window.setTimeout/clearTimeout，需要在这些当前维护测试的隔离平台中补齐 timeout 调度和 finally 清理，而非修改业务 expected。旧冻结版本保持原字节，当前测试的演进差异、实际源绑定及 replay 依赖单独记录。S049 harness 当前 window 已有四项 timer API，可复用；不声称所有旧测试无需适配即可直接通过。

复制/重放须追加新案例、设计、source-trace、维护 fixture/registry、模板源、hook和copy模块，及其真实静态依赖闭包；若复用 S049，连同 S048 表、options、utils、Pinia/store/snapshot、wrapper/children 编译边界、harness-scope等实际 loader inputs 全部绑定。create-replay.py 现已复制 frontend src/tests，仍须检查 Dashboard-bound输入的新条目与摘要，运行干净副本缺依赖/故障控制，不能把本地可见当成已交付。

设计阶段不运行无差异长 733。实现后先定向 C01–C12 和受影响 S049 行为，通过后按独立预审确定必要 runner/干净重放覆盖；S053 的完整包、DEV49、保存重开、具体数据库/Provider/真实权限责任不在本设计中提前完成或删除。

## 风险、Scope Delta 与交接

主要回归风险是：删掉身份同步；用 operationId 缓存造成响应/结算过时；全局缓存泄露旧目标；缓存只看浅引用漏 source 深变；到期旧回调误伤新复制；折叠只是视觉隐藏；元数据返回内部响应可变引用；loader mock 新能力使测试自证。对应反例均已进入案例。

字段预索引是 SD-S051-01 候选：代码有遍历，但当前无热点实测，推荐先不实施；若后续确有热点，root 与独立预审明确冻结重复字段/顺序/目录变化语义后再准入，不从原 CR-15 删除该评估义务。没有新增生产性能指标、浏览器兼容承诺或真实权限范围。

能力来源与连接分别报告：现有 hook/模块/Vue/Pinia 是复用，metadata/version/cache/deadline/toggle 是待实现，最小 RED 是已观测连接证据；它们不代表修复已落地。下一步由独立预审核对本三件、RED 指纹和原意，再形成匹配 Builder admission；Builder 不得改这组冻结设计/cases/source-trace。设计预审总预算最多 3 轮，保留原失败，不换名重置。三件交齐后 Design 停写，等待 root 派发。
