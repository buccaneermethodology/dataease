# S049 第一轮独立全基线预审

## 裁决与被审身份

**Design Freeze Validity 为 NEEDS_REPAIR，当前设计尚不能作为完整冻结合同。Implementation Entry Readiness 为 NOT_READY，当前完整生产实现包尚未具备准入条件。**

审查来源为 `/root/s049_pre_review`，角色为独立 semantic reviewer。本轮为同一 S049 设计工件身份的第 1/3 轮。中断后继续原轮次，未重置预算。卡片 `SP007-S049-PRE-REVIEW-r001` 的 SHA-256 为 `cf011ce90aa3e2f915913529f64d430140b1644e412de04f3e418b0e670723b8`，接收和恢复时均验证通过。

| 被审对象 | SHA-256 |
|---|---|
| design-r001.md | c5b09e2c47b8a8a7c7b224df9da1285c222e6bac90b9b6ee29d95c1cb7ce8715 |
| cases-r001.json | 36d21a81af34c527ae8ed670d0dba81ea2564909a7036da881db1348a2774f6f |
| source-trace-r001.json | 5c0f4de2c32b9003e1e47bb188a43030a0b46813a9f19e05f57d11e25c64a3df |

本轮有四项阻断发现和两项非阻断整理建议，全文给出完整集合。阻断集中在恢复 oracle、实际资源完成判定、重试生命周期和声明 family 的遗漏。修复可以在当前 Goal 授权内完成。未发现必须先由用户决定的新产品语义。审查未签发 execution admission，未关闭 CR 或 QAC。

## 原始目标与审查边界

当前授权为用户“请执行这个Goal”，其完整含义由 `execution/authority.md`、`execution/goal-r001.md` 与原 `source-request.md`、`goal.md`、更正记录共同决定。S049 处理 CR-05/07/11/13，交付 QAC-04 并贡献 QAC-06/08。完整分母仍为24 CR、11 QAC与S047–S053七个Session。S048 的有界最终绑定为10/24已处置、仅QAC-02关闭，S049设计不会改变该集合。

原操作者希望把“城市=北京”粘贴到当前图表。准备失败时保留原图，采用途中失败时恢复本次修改，采用后的旧资源清理错误单独反馈。坏订阅者不得中断登出清理，坏资源清理不得跳过其他资源。结构调整须减少相同规则的维护点并保留原支持差异。原AC要求安全重复清理和失败后重试，未要求任意第三方内部异常都能最终释放，也未指定新重载页面、人工恢复入口或通用资源治理平台。

本轮只写本报告、findings及 `pre-review-output/`。未修生产、原测试、冻结cases或Dashboard台账，未安装、启动服务、连接业务库或执行Git写操作。实际浏览器、真实权限、数据库、保存离开重开与DEV49仍由原后续责任承担。

## 预检与探针结果

确定性预检核对了全部57条source reference的实际SHA，全部匹配。89个case ID唯一，全部已有authority pointer均解析到其声明CR，variants求和为282。33个候选写域的现有摘要或不存在状态全部匹配。九类资源与四类订阅的声明计数成立。逐case审查矩阵、摘要读回与写域核对位于 `pre-review-output/structural-audit-r001.json`。这些计数说明已登记的项目数量。

原五条探针复制到独立输出目录重跑，执行退出码0，五条业务指纹均复现。原探针字节未改。

| 探针 | 实际结果与证据层 |
|---|---|
| 发布后snapshot异常 | `FAILED_RESULT_WITH_PUBLISHED_ROOT_AND_EDIT_GENERATION`。真实Pinia、dvMain、snapshot与原wrapper函数，API/renderer为显式seam |
| S2 dispose | `DEAD_FLAG_SKIPS_RETRY_AND_LATER_RESOURCES`。原SFC prepare/dispose函数与受控资源 |
| 富文本cleanupEditor | `FIRST_CLEANUP_SKIPS_REST_AND_DROPS_RETRY_REFERENCE`。原函数与受控编辑器 |
| clipboard通知 | `LISTENER_ABORTS_NOTIFICATION_AFTER_IDENTITY_INVALIDATED`。真实模块，未运行真实登出 |
| receiver通知 | `RECEIVER_REGISTERED_WITHOUT_RETURNED_UNREGISTER`。真实模块与具名最小bus边界 |

重跑报告的global描述符恢复为true、临时目录删除为true、cleanup_errors为空、已取消timer为1。registered与unmount_attempts均为0，符合函数级探针实际未挂载完整wrapper的边界。正式harness仍须观察真实mount/unmount。

另做三条隔离探针，均正常执行。

| 探针 | 实际结果与限制 |
|---|---|
| 已安装S2 2.7.2的原destroy方法 | 第一次在 `restoreOverscrollBehavior` 注入内部异常后，`destroyed=true`，第二次正常返回，但facet/container清理次数仍为0。指纹为 `RETRY_RETURNS_WITHOUT_RELEASING_REMAINING_S2_RESOURCES` |
| 已安装TinyMCE的原remove函数 | 第一次在 `unbindAllNativeEvents` 抛错后，`removed=true`、`destroyed=false`，第二次remove直接返回。指纹为 `REMOVED_FLAG_PREVENTS_RETRY_AFTER_PARTIAL_REMOVE` |
| 原attachMapLabels函数 | `scene.off('destroy', cleanup)`首项抛错后，observer.disconnect、map两项off、SVG移除均未执行，第二次cleanup直接返回。指纹为 `MAP_LABEL_DESTROYED_GATE_SKIPS_OBSERVER_LISTENERS_SVG_AND_RETRY` |

前两条按AST提取已安装库的实际方法，最后一条编译原生产函数。内部资源、DOM和scene为明确seam，无SDK实例、原生observer或真实浏览器。这些探针证明特定受控异常下的控制流，真实库的异常发生频度未测。探针通过参数传递边界对象，没有修改global或创建真实timer。输出为 `adapter-result-r001.json` 与 `map-label-result-r001.json`。

## 阻断发现

### S049-PR1-F01 恢复异常和外部状态变化仍缺可执行的有界oracle

设计第69–85行描述了逆序恢复、私有checkpoint和外部状态保护，但 `S049-U01` 的expected/fingerprint仍为null。`S049-OWNER-FOREIGN-EDIT`把style edit、session ABA、pending settle、scope change四种事件统一写成dirty=true、restore_claim=false，未定义各事件发生在哪个真实写点、哪些本次写入继续补偿、哪些外部写入必须保留。普通W01–W22案例则统一要求全部owner状态equal_before。两组要求之间缺少适用条件。

checkpoint目前列出的身份、epoch、phase、editGeneration与dirty无法单独证明save sent/settle或scope从未改变。真实owner的 `markSaveSent`、`captureSaveIntent`、`settleSave`可更改sent、pending、unknown、scope或ACK，并非每种变化都会增加editGeneration。设计已写“不倒回这些状态”，但需要冻结可检验的guard与恢复结果，才能防止实现仅比较editGeneration后恢复旧dirty。恢复journal同样需要明确本次补偿和同步外部编辑的所有权条件，单个publishingOperationId不足以区分两者。现有wrapper两个同步watcher只按整operation豁免，设计尚未给出变化后的判定方法。

这属于当前授权内的内部失败处理与兼容设计。可冻结为有界恢复尝试，继续其余补偿，保留主错误和恢复错误，保留外部状态，禁止虚报restored，使用既有失败结果与脱敏反馈。是否新增重载按钮、持久错误面板或人工恢复产品流程可作为后续建议，不能成为本轮实现前置。

最小修复为拆开正常一次性故障恢复、恢复步骤自身失败、外部编辑/身份变化、save事实变化四种条件。明确checkpoint验证的私有状态变化标记或等价可核验guard，并给出实际写点上的最小轨迹。pending/unknown/saveSeq/ACK保持独立，dirty按仍有效的当前owner事实判定。填上U01有界expected与fingerprint，无需承诺任意代理setter无限失败时恢复成功。

同类检查范围为全部22写点、两个wrapper同步watcher、UI hook的同步targetGeneration、snapshot与真实owner save各入口。现有设计正确识别了私有代次风险，尚缺上述冻结细节。该问题阻断完整Design Freeze与完整生产Builder准入。

### S049-PR1-F02 清理完成状态需要按实际adapter语义判定

设计第89、106行先给出“release返回则released并释放引用”，再把after-effect异常统一放入U02待决。正式resource案例只要求before-effect故障后重新调用该slot一次且释放引用，U02的expected仍为null。

真实S2与TinyMCE都有先置终态标志、随后执行多项清理的控制流。独立探针已证明内部中断后第二次顶层调用可正常返回，同时后续资源仍未清理。因此不能将顶层重试正常返回直接作为释放完成oracle，也不能将 `destroyed` 或 `removed` 单字段当完整成功证据。L7Plot的destroy内部包含多项remove/control/tooltip/scene操作，L7 SceneService还包含延迟renderer销毁，同样需要区分调用、已知完成与未知完成的证据层。后两类本轮只读源码，未执行真实库。

最小修复为列有限adapter表，覆盖S2、TinyMCE、G2 handle/scope、L7/L7Plot与first-party cleanup。每项明确哪些可安全重试、完成观察是什么、部分完成或未知时保持什么状态与报告。无足够依据时保持failed/未确认完成并继续其余资源，不自动将引用和错误清掉。真实库内部任意故障最终恢复不作为新增验收要求，也不要求修改vendor源码。U02可按这些现有API事实冻结为工程策略，无需用户授权。

同类残余范围含scene/plot/dotLayer destroy、editor.remove、复合adapter cleanup。before-effect与partial/after-effect不得共用“retry无异常即released”的单一oracle。该问题阻断资源合同冻结与完整生产Builder准入。

### S049-PR1-F03 历史c2的no-retry期望被升格为现行硬约束，显式retry生命周期尚未闭合

设计第19、91–93、149行要求原c2全部expected保持，同时引入可选 `retryDispose` 与独立failed列表。旧c2的50案确有冻结SHA，但其README和设计r003明说原整包终轮BLOCKED，throw seam只计入口后抛错、不会进入SDK body。其“第二入口和重复不重试”是该窄历史修复的具体观察合同，不能据此永久冻结当前Goal的失败重试方式。

当前原AC CR-07明确要求失败重试与重复清理安全。保留成功资源不重复释放、失活先于清理、旧代不能清掉新代、错误可定位，符合该目标。为保留初次失败后也绝不再次进入destroy的旧数值而额外增加专门API，需要实际维护收益与真实调用者依据。当前设计第93行仅说卸载后由“已有持有者”继续显式重试，没有说明持有者是谁、如何到达、何时释放failed列表。失败两轮后组件卸载，原handle与coordinator可能一并不可达。内部helper能重试不证明生产路径可重试。

最小修复为明确dispose/失活/失败重试的有限生产生命周期。可以让后续真实清理入口安全重试已失败项，成功项保持恰一次，也可以保留显式接口但给出真实owner、实际调用点和卸载后有界终结策略。无需增加全局永久资源注册表或人工清理页面。对旧c2保留历史原件，建立现行回归的逐case演进映射，保留仍有效的正常释放、引用先清空、代次隔离与错误身份保护，清楚解释发生变化的失败场景与新oracle。此类内部兼容修正有当前Goal依据，不自动产生新审批条件。

同类检查范围为采用后旧node、准备失败、取消、超时、目标/类型切换、父卸载、child先卸载、late-ready及G2 scope remove/replace失败。该问题阻断当前资源设计的实现准入。单纯新增可选retry方法不足以修复。

### S049-PR1-F04 声明map/G2资源全集存在遗漏，33写域和282轨迹未覆盖真实内部清理项

设计声明map的label监听纳入穷举，但实际 `map/label-layout.ts` 未进入57refs、33候选写域或调用方矩阵。其 `attachMapLabels.cleanup` 第273–282行具有与原S2/richtext同型的缺陷。先置destroyed，然后连续off/cancel/disconnect/off/off/remove。第一个scene.off异常使后续observer、两项map监听、SVG与再次cleanup全部跳过。独立原函数探针已复现。仅让FilterPasteMapReady保留该外层cleanup并重试，仍会命中内部destroyed直接返回。

另核到G2 owned scope在ChartComponentG2Plot第888–894行实际登记了 `resize` cleanup，但cases的g2-owned六slot没有resize。legacy的 `legend-pagination`一个slot覆盖不了clearG2LegendPaginationAdapter内部assist/tiled/pagination三项的中间故障。mapTimer是prepare启动的500ms调度，与ready桥30s超时属于不同资源，当前slot没有明确映射。S2卸载的resolveRenderChart与strict reject也需要明确是否同一结算项，避免名义计数替代调用观察。

最小修复为补齐实际first-party清理链与必要的窄写域，至少涵盖label cleanup的内部按项释放、G2 owned resize和legacy三项adapter。对九family逐slot记录source path/function、创建和退役owner、fixture/入口、故障位置、对应case/variant及真实观察，嵌套复合cleanup继续展开到本次声明的独立资源。补充缺失variants并重算数量，已有case ID与历史有效失败保留。不能只改计数。

同类检查范围已沿map/bubble-map/point-fallback对attachMapLabels的连接、flow/heat/symbolic的scene注册、G2 owned和legacy两路、S2、richtext、picture、wrapper及FilterPasteRenderer核对。该发现来自原已声明family，属于修完整原范围。该问题阻断全量资源合同冻结和当前候选写域的生产准入。

## 非阻断整理建议

### S049-PR1-N01 为journal/checkpoint与拆分规模保留最小实现依据

W01–W22与当前wrapper写链相符。W05/W06是实际两个内部写点，W14确实写canonical.pageInfo，W18确实影响私有editGeneration，因此恢复只改customFilter或snapshot数组不能满足原AC。局部journal、prepared package、能力纯函数有明确收益。没有发现新增持久化DSL、跨业务调度器或必需全局registry。

同时，四个owner checkpoint API与三个snapshot专用API是候选设计选择。可先评估预分配、缩短可抛发布段、将私有编辑标记放到安全提交尾部等较小方式。若可消除回退需求，应记录适用范围和失败注入依据。若保留checkpoint，则保持实例私有、窄消费、现有无参mark兼容。33文件是上界候选，UI hook/user/三语言仍按实际需要使用，不应为耗尽清单修改它们。本建议不要求重新做架构选型，也不单独阻断准入。

### S049-PR1-N02 将282声明轨迹与实际执行分母对应清楚

282为89case的variants求和，含两个null-oracle案例。部分when仍描述复数路径，例如response id/type/render、通知报告四入口、pending save的clean/dirty起点，当前variant没有逐一展开。正式registry应给每条实际轨迹唯一身份并与fixture、argv和观察点绑定，避免一个variant执行数个不同轨迹后仍把282说成完整枚举。正式harness未落地本身符合本轮设计时序。Builder先实现测试harness、同身份跑未修源码RED是允许的预期步骤，不能为了预审要求先完成生产修复或全量GREEN。

## 全量基线审查结果

| 基线面 | 已检查结果及发现归属 |
|---|---|
| 原CR05/07/11/13与QAC04/06/08 | 原意与对应真实入口一致，设计撤回“cleanup必反转成功”和“第三份相同数组”的旧推断正确。F01–F04需修 |
| 12个PREP案例 | clone/filter/session读取应进入最外层结算保护，query失败/response身份/DTO/mount/prepare/metadata失败均纳入。未发现需新增产品支持的要求 |
| 22个ADOPT案例、44 variants | 写链真实，before/after注入与真实Pinia必要。F01约束恢复guard与外部变化，N01约束复杂度 |
| 6个OWNER案例 | 已覆盖clean/dirty/unmanaged/dataPrepareState与create/update pending意图，F01涉及pending-settle oracle与guard。已有unknown状态的具体S049轨迹尚须在正式映射中落实 |
| 8个POSITIVE案例 | 七library与picture queried/static细分正确，发布/metadata/旧node退役的预期可保留 |
| POST-ADOPT及8个LIFECYCLE案例 | adopted成功和cleanup反馈分轴正确。F03要求真实退役/重试owner。TYPE-SWITCH的old_current_ownership应明确指“归属安全”，切不支持类型时原paste renderer本就需要退役 |
| 9个RESOURCE与reentrancy/picture finish | 已审每个slot与两种卸载顺序，F02–F04为具体缺口。indicator无虚构destroy项正确，picture finish先settled再解绑的悬挂风险判断成立 |
| 4类NOTIFY及snapshot/reporter | 裸forEach与已有observation隔离区分正确。通知快照是可逆内部实现选择，四类通知需统一适用，新增下一轮/移除当轮执行政策有明确case，无需用户批准 |
| user.clear/identity/receiver handle | 真实user.clear需要观察save activation、clip/observation、binding/image和八cache key。register先on后通知导致无返回句柄的基线成立。DEV身份参数保留且错误脱敏要求适当 |
| 能力连接/timeout/query adapter/DEV | wrapper两处相同列表可收敛，FilterPasteRenderer保留组件映射。UI五具体map type的35s与library不是相同规则。s2 20分页、静态picture零query、threshold变换、rich compare差异、metadata拒绝优先级均识别正确 |
| S048与历史资源回归 | 39/184、40owner/7shape/9演进均列为保护。修改owner后必须复跑，旧证据不能替代。旧c2的历史冻结强度按F03校正 |
| runner/negative/type/harness | 当前53由原50+maintenance2+S048扩展1组成，52前缀保留。extensions_r002增量和53后追加方向正确，原hash与4负控保留。新schema/重复path/遗漏负控及阶段正反例合理 |
| replay/ignored可得性 | create-replay原输入保留、增量补新输入的方向正确。source/cases/harness可得性需由正式包重放证明，本轮未把存在文件等同干净检出可得 |
| U01/U02 | 工程边界可以按F01/F02冻结，无新增必须人类决定事项，无权据null删除原义务 |
| 33候选写域 | 现有/不存在状态匹配，F04要求补真实label清理根因；其余条件写域保持条件性。没有后端、XPack或公共API新增需求 |
| 声明误读测试 | “设计/探针/待验证连接”未被表述为修复完成，10/24与QAC02边界保留。source-trace中的“静态连接”不能升级为实际mount/清理/持久化完成 |

逐case的完整机器矩阵在structural audit中，列明89条、每条variant数、CR/QAC归属和受影响finding。89个正式case目前全部not_run，未给其中任何一条写GREEN或独立修复通过。

## 必要修复顺序与准入预测

先在当前设计中冻结F01的有界恢复oracle与状态guard，再结合真实adapter证据修F02。依据当前CR-07处理F03的历史合同演进和真实退役生命周期，随后补齐F04的清理链、写域与source/case映射。相同设计身份进入第2轮集中Delta Review，新增读取集中于这些变更及其受影响调用方，剩余预算为两轮。

预计上述四项消除后，设计可进入有界实现准入评估。正式RED harness应作为明确测试阶段实现产物，固定全部case/fixture/argv，排除冻结oracle写域，先在未修生产基线取得execution正常和业务指纹，再进入生产修复。同一场景的oracle如因当前AC而演进，保留原件与明确映射，由独立审查核对依据，不能为求绿改期望。

本预测不预授准入，不要求新增人类审批，也不要求更强的无限故障恢复。正式harness、完整生产修复、独立Validation、S049收尾与原后续Sessions仍未完成。

## 未检查项和原因

未构建、未安装依赖、未启动前后端、未连接业务数据库。未执行正式89case，因为入口尚不存在。未在本轮重跑全部53入口、S048184轨迹、40owner/7shape/9演进和c2 50案，当前工作为设计预审，生产/原测试未变化，设计正确将这些列为准入后回归。未运行真实S2/TinyMCE/L7/G2构造与GPU释放，新增方法级探针明确只测原方法和受控资源边界。未验证全部第三方API的完整幂等语义，相关未知按F02要求有限adapter事实表处理，未扩张为全库审计。

本轮源码与报告层结论不证明实际浏览器可用、持久化保存重开、真实权限、DEV49、全部延期义务或Goal终态。全部原义务与后续owner保持可追溯。
