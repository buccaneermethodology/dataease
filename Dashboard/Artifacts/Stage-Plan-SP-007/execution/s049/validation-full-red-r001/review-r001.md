# S049 完整未修基线独立验证

## 裁决与生产入口

本轮裁决为 **partial，部分有效且存在测试阻断**。当前冻结完整包尚不具备按原 S049 全范围进入生产修复的充分条件。已确认的原行为反例继续成立，原 89 case、733 trace、147 slot、51 fixture、24 CR、11 QAC、七 Session 与 10/24 关闭集合全部保留。

本轮采用项目 `sge-governed-checkpoints` 独立 Validation 路由。卡片 `SP007-S049-VALIDATE-FULL-RED-r001` 的 canonical SHA 为 `7cf0a593a919f51b95cd850227dd45c0995f081e33e195020126f3ecdeff11ce`，接收复验通过。原架构审查累计三轮及原 Runner 两轮、r005 输入独立记录均继承，没有启动第四轮架构审查。

本轮支持处理现行采用恢复、通知容错与资源失效的真实缺陷。进入原全范围生产前，测试 Owner 需要完成下文五项中的观测器与入口修正，并以保留全部身份的明确 Delta 重新绑定。四条匿名 timer 和六条阶段类型所对应的计划 API 缺席本身无需在生产实现前变为成功调用。它们应保持结构缺口与逐谓词待验，生产实现后沿相同身份检验。

## 实际冻结包与完整运行

独立解包 `candidate-source-r002.tar.gz`，SHA 为 `1ed903d5f86ff5558ea3b93c6d40c0f159e00f134f7f60bed485f75ef10b6a23`。2543 个归档文件逐 SHA 匹配 manifest，无缺失、多件或错误字节。23 个主、资源、Runner 候选路径接收时均与归档和候选表逐字节一致。初始整合归档至本包只变 8 个测试/说明路径，首 bd83 实测包至本包变 7 个路径，其余 2535 或 2536 个文件一致。差异范围详见 `source-comparison-r001.json`。

真实默认 54 的 source_before 和 source_after 各含 2543 唯一文件，均匹配本包。整套实际耗时 940.617726583 秒，exit 1。实际 52 个入口 exit 0。旧第 1 个 C2 桥出现 ENOBUFS 和 SIGTERM，第 54 个新入口正常跑完 733 后 exit 2。此前“旧 53 全零”的进度推断已由实际结果纠正。

最新完整 run 为 `1486bd22-758f-49c9-91d6-d60a26ca1e54`，测试源指纹为 `75e7a5ef7da7c557762f6ba4c6430eee9e371223fe86fc4afe2061de5dcc36e5`。逐 ID、case、fixture、SHA、argv、顺序、run 与 source 身份均独立匹配，733 唯一身份完整。实际分类为 135 pass、588 business_red 标签、6 type_structure_gap、4 execution_error，source_drift 为空。

588 是驱动的分类数。它含下文固定值和弱代理产生的失败，不能整体作为 588 条可信业务 RED。源指纹独立重算匹配，21706 条 source_refs 的 68 唯一路径全部与独立冻结树或显式复用的既有依赖匹配。完整报告的 SHA 为 `22a8f856d070fff62509dbfa8ef07fb0b2d5f7d1bd455e0056eef3dc83052fa7`，字节数为 138565021。

首 bd83 run `a3bcbace-fd3b-408a-9fa6-341a19039e1a` 保留其 733、135/588/6/4 和旧 picture 弱比较来源。当前结论采用上述新 run 的实际行及新 picture 九项观察。

## 已实际独立运行的控制

在自有 tmp 解包后，仅显式链接已有 node_modules，未挂载 mutable Builder fixture。独立执行 W01、W06、W10、W18、W22 的 before-write，UNMANAGED、PREPARE-OFF、真实 user.clear、receiver handle、G2 正向、harness 并发与未知 import、阶段类型和版本，共 14 个控制。主写入故障和身份中断具有真实违例，两个 no-op、既有 receiver handle、正向及维护控制按其实际层级通过。每个对应 cleanup 的挂载卸载、描述符、Vue setters、tmp 删除和错误数组均已读回。

独立执行冻结包的 Runner 维护入口，实际 exit 0，完整 stdout/stderr 和 argv/cwd/耗时保存在本目录。原限额控制、旧版本兼容、未知 schema、遗漏与重复、stdin/eval/file 导入和显式限额传播由该真实入口执行。原 Runner 第一轮问题及集中修复的证据保持，不以本轮取代其历史归档。

又执行 10 条只增加观测字段的资源身份控制，以及一条真实 richtext 后继代处置负控。仅改写自有 tmp 下的验证副本，保留原 fixture、oracle 和正式资源分派。负控实际使后继代 richAlive 从 true 变为 false，而原 `no_new_generation_mutation` 仍为 true，未产生对应违例。全部控制已结束，无运行 handle。

## 五项集中发现

### F01 资源完成与重试的固定 actual

336 条轨迹、141 个 slot 的四类驱动把 `vendor_internal_failure_completion` 固定为 null、`terminal_report_preserves_unconfirmed` 固定为 false、`retry_policy` 固定为 null，再与冻结 expected 比较。wrapper 与 thin 还固定写入 null 的新代保护值。这些字段没有读取真实生产报告，生产实现变化也不能使其成为有效完成观测。

逐轨迹保守剔除固定字段及未能代表完整义务的弱代理后，139 条没有其余可信失败见证。该分区的含义是当前证据不足，其生产行为仍待验证。其他行具有的实际计数、失活或同资源调用违例仍按对应层级保留。

最小修正应消费真实报告、资源身份及实际重试结果。计划模块和报告 API 还不存在时，显式记录结构缺席及 not_observed，并单列当前真实行为违例。不得通过填入 expected、删原谓词或移动原分母求绿。完整 ID 清单在 `findings-r001.json` 与 `resource-predicate-audit-r001.json`。

### F02 后继代保护的实际漏检

独立负控已经复现 richtext 后继代真实处置被原比较接受。当前 seam 的 editor.remove 不增加 destroyCount，实例字段与计数保持不能证明编辑器活性和交互保持。直接影响 20 条 execution ok 的 richtext 资源轨迹的新代保护谓词。

同类通用 G2、S2、map 比较只支持 SDK seam 实例身份与 destroyCount 的局部保持。`all_other_slots_attempted` 仅由 observer 断开与 timer 集合推导，无法代表全部监听、编辑器、结算和引用清理。`failed_reference_until_final_pass` 的主实例 OR 也没有逐项证明目标引用。facet 两样本出现目标直接检查 false、主实例保持 true，但主实例仍可能真实持有嵌套 facet，本轮据此保留证据不足，没有宣称已复现目标引用误判。

picture 两条已读取真实后继代 alive、timer 身份、运行与间隔、query/API/effects 及旧代清理调用九项状态，完整新 run 的原行均通过这九项。原四个真实处置/重建 timer 负控也保持对应来源。picture 的这一补强可独立保留。

### F03 before-effect 的入口层级需要按真实调用标记

8 条 wrapper candidate/old-handle 轨迹在被替换的 handle.dispose 包装函数内部抛错。old-handle 由 onOldDispose 抛出，candidate 由 retire 抛出。此时原 dispose body 尚未运行，调用者已经进入该 handle 包装函数。这个事实不能证明冻结本地 item 尚未委派的 callEntered=false。

renderer 通用 320 条的 `__resourceInvoke` 则位于原 API 调用表达式外，先记录并 throw，只有后续 run 才执行原表达式，因此证明该原 API 未进入。包围它的 cleanup callback 可能已经进入。此层级也不能被提升为未来生产 owner 的 callEntered 标记。

最小修正应在原义务规定的本地 item 委派前建立匹配 seam，并同时观察 item、delegate 与 body 入口。历史 opaque destroy 方法入口故障保持已进入但 body 未执行的 partial_unknown 语义。未来 item/报告 API 缺席时保留结构缺席，不在生产实现前要求该 API 成功执行。

### F04 冻结步骤与部分谓词覆盖不足

8 条 lifecycle 原 expected 要求清理出错后其余项继续。驱动实际执行取消、切换、卸载等事件，但没有在这些序列注入清理异常，也未断言该字段。22 条 timeout 均观察原 timer 配置、倍率等待后结果和晚到发布，冻结的 deadline 前一刻尚未结算、到 deadline 才结算没有执行。22 条当前 pass 只能支持实际观察的配置与结果。

U01 的 22 条 compensation-fails 均实际前向失败，补偿命中为 0。驱动把没有 compensation 标记的 forward writes 的 every 结果记为补偿预算 true，且主错与恢复错分别保留等字段没有实际断言。其真实前向状态残留证明当前恢复缺口。尚不存在的恢复 API、二次故障和预算继续待验，这 52 条 U01 的后续义务不因结构缺席而删除，也不单凭该缺席阻断已证实缺陷的修复。

该 finding 的现行测试补强阻断涉及 8 加 22 条共 30 条原序列。U01 的 52 条另外记录后续结构/恢复行为待验，两类合计 82 条影响索引。需要给已有生命周期序列增加真实异常与继续清理观测，按原冻结步骤实现可控时钟检查，并在实际恢复出现后接入补偿身份、次数、二次故障及错误通道。

### F05 旧默认桥的完整输出超限

冻结包旧 C2 默认入口 pretty JSON 为 17600525 字节，超过原 16777216 字节限额。完整桥直接执行的业务 exit 为 1，50 映射、86 执行正常、32 pass、54 fail。默认 runner 的 ENOBUFS 是真实入口失败，不能写成旧回归全部通过。

root 后来提供 c1 紧凑序列化、8.8MB 真实默认捕获及 AST/同对象 JSON 等价作为明确后续候选。本轮冻结仍为 1ed903，保留其失败。后续 Delta 应绑定桥真实字节、字段值顺序、业务非零传播及旧 timeout/buffer 原值。

## 各 CR 与谓词的可信反例

| 原义务 | 当前可以确认的证据 | 仍待完成的义务 |
| --- | --- | --- |
| CR05 采用中断恢复 | 22 个 W 写点的 44 条 before/after 轨迹均执行正常且出现真实状态、身份、renderer、snapshot 或 owner 残留。独立五个写点控制再次复现 | U01 补偿自身异常、guard 政策完整恢复及修后 GREEN。提交后 6 条有实际继续清理/报告或结算差异，但报告固定字段不能补成完整证明 |
| CR07 资源清理 | 原实例 destroy、scope remove/replace、S2/richtext 等真实释放表达式计数及后续跳项可证。例如 legacy instance-destroy 两顺序均只有一次尝试、成功体为零。原同资源身份记录有效 | 336 行固定完成/策略值、139 行不足见证、新代活性与逐项完整清理、有限重试与 vendor partial/unknown 正确报告 |
| CR11 订阅和身份 | 25 条通知为 24 fail/1 pass，9 条身份均实际失败，真实 user.clear 中绑定/图片/缓存清理被订阅异常中断。独立 user.clear 重放复现 | 修后所有通知/身份路径及诊断脱敏、reporter 异常的完整回归。既有 receiver handle 正向当前通过，保持反证 |
| CR13 协调及能力收敛 | 当前真实 wrapper 和 renderer 接线、支持范围、metadata 分支及原行为可观察。缺拟定 coordinator/capability 模块属于明确结构缺席 | 共同能力来源与局部协调真正实现、调用方行为保持、同身份类型和行为验证 |
| QAC04/06/08 | 上述受控 Node/Vue/Pinia/Store/SFC/API seam 提供有界贡献 | 全部冻结谓词、生产实现、最终独立验收、浏览器/保存重开/DEV49及原延期责任 |

四条 slider 真实同 target/event/callback/capture 登记后，在完整 dispose/unmount 两顺序仍有原 callback，匹配 remove 为零。该证据支持限定的 required_release_not_attempted，hit_count 为 0、exception_injected 为 false，不能写成故障注入和两轮重试已通过。

四条 richtext 匿名 timer 均真实注册，在处置后仍 pending，匹配 clear 为 0，晚到 callback 实际进入一次，既有 editorInteractive guard 阻断副作用。活动阳性控制可产生编辑/caret 行为。原源码没有持有两个 timer 的句柄或计划释放入口。当前可证本代归属/取消结构缺席以及已有晚到保护，用户可见失败未观察。其正式 execution_error 保留，不能普遍改成业务 RED，不能恢复 paragraphTimer 错误 alias。

六条阶段类型因拟定模块缺席产生 TS2307，behavior 为 not_observed。它们支持阶段类型契约尚未实现的结构事实，无法证明类型已通过或业务失败。

## 回归、来源和版本

147 slot 各有完整轨迹映射，共 348 条 slot 轨迹。336 条固定观测、4 条 slider 缺解绑、4 条条件缺席和4 条匿名 timer gap 分轴保存。资源分区 377 条为 373 execution ok、4 mapping gap，报告行为 368 fail、5 pass、4 not_observed。`slot-audit-r001.json` 保存每个 slot 的真实轨迹、hit、记录与谓词。

C2 50 映射的 86 条当前轨迹，与独立 CLI run `5c1484a4-1c5e-42f1-bd2f-62e278dfe4bc` 逐身份、执行/行为及 violations 一致。full 的 summary 从同 run/source/registry/fixture 的 86 原行聚合，32 pass、54 fail 及其当前策略失败传播成立。历史原 50 case、40/7/9 和 S048 旧归档按既有版本绑定保持，当前回归没有叠加多版本计数。

S048 在真实默认第 53 项及嵌套回归均为 39 case、184 个原标签，exit 0，case SHA `930e7362dfd5c56378a5dc27102baabec37d964dc402ff658b4435337ed3341d`。52 个原前缀、53 项历史语义和54项新默认顺序保持。新增 S049 的20分钟/256MiB限额实际生效，旧入口仍120秒/16MiB。

## 验证限制与收束

本轮没有重复完整长跑，使用已冻结树的实际完整 54/733、独立重算身份与原始数据，加风险定向独立控制。实际 SDK、DOM、图像解码、网络与身份缓存按已声明 seam，未执行浏览器、GPU、真实服务、业务数据库、真实权限或实际保存离开重开。完整 renderer vendor 内部释放不由 API 正常返回、removed/destroyed 单字段或固定字符串证明。

`actual_fingerprint` 当前直接复制冻结 expected 标签，其相等不提供额外证据。本轮依据实际 violations、代码入口和独立反例给出判断。各 case 的执行/行为/影响谓词和决定在 `case-decisions-r001.json`，保留全部 89/733 身份。所有问题按共享根因集中交付，原件与失败保留，生产和测试源码、冻结输入、Builder输出及台账保持本 lane 只读。

当前没有修改或关闭 CR、QAC、S049 或 Goal。完整生产准入需要先修正观测器和回归入口的真实缺口，并按本报告所述结构缺席、当前行为反例和修后待验三轴提交明确 Delta。最终 closeout、BDD、Dashboard 与 Stop Gate 由原主流程继续。

Closeout language verdict: passed（本报告使用中文标题及有界裁决，英文状态已给出中文解释。）
