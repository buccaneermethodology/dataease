# S049 第三轮集中核验

## 双裁决与适用范围

**Design Freeze Validity 为 PASS_WITH_MINOR_FIX。Implementation Entry Readiness 为 READY_FOR_TEST_HARNESS_ONLY_WITH_MINOR_FIX。**

第二轮两项阻断已在设计层消除。本轮没有阻断发现，保留一项非阻断机械修正。修正仅涉及两个no-op trace的命令参数残留，不改变oracle、状态码、支持集合、拒绝顺序或生产写入规则。root可由原Designer完成窄修订，保存本次被审原字节并进行确定性全包读回，无需第4轮语义审查或新增用户审批。

本裁决支持准备测试harness-only阶段的匹配准入。实际准入必须绑定两处机械修正后的真实摘要、物化registry/fixture摘要和733条轨迹argv读回。**生产修改仍未ready**，须先由测试阶段在未修生产基线取得contract valid、execution ok且业务fingerprint匹配的正式RED，经独立核对后再给生产修改匹配准入。

本轮为 `/root/s049_pre_review` 对同一 `DE-EXEC-S049/design-r001`身份累计第3/3轮，预算未重置。卡片 `SP007-S049-PRE-REVIEW-r003` SHA为 `77089a3127824a43ce52e9e3cf707f5ee3f5ad26b32d5152a55b73d9ffc6095f`，接收时校验PASS。已接受的adapter、147slot、50c2演进与退役架构只核摘要和本次影响，没有重开全量架构审查。

| 本次被审工件 | SHA-256 |
|---|---|
| design-r003.md | 251f9f583a85b4e5d58b8561da8bb4a5c1af83ff4143ec3819544b109fd6604c |
| cases-r003.json | cdbca41f97cd345f628f5958d46e4dae7ee6daca10c0f16c4eef7ad546c9e60c |
| source-trace-r003.json | 2483c36a66816ceac408a4a0e59908ba14cab46d1238b2267c190a219893b02b |

上表绑定当前被审原字节。后续机械修订须另有可追溯的新摘要，不能将该表视为已绑定未来版本。

## R2-F01的全部48条冲突

独立运行设计端纯物化检查，得到89个case、733条trace、50个物化fixture、语义冲突0、正式执行0。随后独立重建全部fixture的递归merge与canonical SHA，并按第二轮报告保存的48条实际冲突逐ID重新检查，全部消除。

| 原冲突组 | 本轮实际核验 |
|---|---|
| 32条ADOPT library/selector | 当前物化selector与case明确声明一致。W08–W10为rich-text，W11为queried picture，W12为g2且publishOrigin=true、drill=false、linkage为空。其他g2/s2写点有相应真实分支前提 |
| 3条DIRTY起点 | initial_owner.dirty均为true |
| 3条UNMANAGED起点 | 根saveActive与initial_owner.saveActive均为false，原W18 after-write转为mark-noop，真实owner字段写计数要求0 |
| 3条PREPARE-OFF起点 | dataPrepareState=false，三条旧轨迹显式映射到一条snapshot-noop，W18/W19/W20写计数均0且不注入不存在的写点 |
| 7条非S2正例 | 各自采用声明的library/renderer与metadata，静态picture为零query，queried picture单独配置 |

检查同时遍历当前全部case/trace/fixture的selector、library、dirty、saveActive、dataPrepareState及其参数约束。对象合并规则明确，数组/标量/null整体替换，没有运行时harness覆盖初态的授权。50个实际初态fixture复用共享模板，事件、故障与观察参数归trace，解决了原637份重复输入缺乏一致物化规则的问题。

89个case ID及顺序保持。733条trace ID唯一、case归属完整，727条旧trace都有演进映射，新增8条，PREPARE-OFF三对一减少2条，故当前净增6条。每条fixture引用和SHA可解析，物化registry与fixture总摘要分别为 `55807e3fdf2e37f71856761077a286698105fb539c2285d604bc30409517669a` 与 `4f4e6fec08bc84ef2b8801f203c89d9a68ca9533c74ff7524f148ad0f2b95def`。

为确认检查不只是摘要自洽，独立在物化副本上施加7类语义变异，直接运行语义规则而绕过hash失败的捷径。rich转S2、dirty改false、unmanaged改active、prepare-off改true、补偿后保留false-clean、旧补偿向新owner登记mark、恢复旧event_after dirty oracle，全部被语义规则拒绝。原合同及source文件没有被变异。

本轮发现两处argv尾参数尚未跟随no-op ID更新，详见唯一机械项N01。它不翻转上述输入和oracle修复判断，必须在准入摘要固定前修正。

## R2-F02的补偿文档变化规则

r003撤回“保存事实变化后无条件保持event_after dirty”的规则。同一owner且G-SAVE变化后，补偿实际改变当前持久文档时，在补偿同步尾部调用现有无参mark恰一次，记录compensationEdit并增加editGeneration、置dirty。它不属于可以回退的旧ownEditDelta。没有实际文档差异时不mark，owner或根替换时不向新owner登记旧补偿。

持久字段范围被限定为customFilter、calParams、curFields、element持久属性与pageInfo。data/origin/pure缓存、renderer指针、busy、operation、快照队列计数不因自身变化单独制造新的文档编辑。pending、unknown、sent、saveSeq、ACK、scope与overlap继续独立，不进入补偿写域。这个修法复用现有mark，不增加全量ACK历史或持久化结构。

独立复制原政策探针到审查输出目录重跑，7条均execution ok。

| 轨迹 | 观察结果 |
|---|---|
| async-ack-before | 临时北京已ACK为clean，补偿上海后compensationEdit=1，generation增1，dirty由false变true |
| async-ack-after | 补偿标记增1，真实保存API在ACK前重算currentIntentDigest，application=none，dirty=true |
| sync-ack-before | 声明的同步owner事件中，先clean再补偿后同样mark一次、generation增1、dirty=true |
| replacement-owner | 新owner的compensationEdit=0、generation和dirty不变，深圳新文档保持 |
| pending-preserved | 补偿mark一次，pending ID等可观察保存事实保持，dirty=true |
| unknown-preserved | 补偿mark一次，unknown ID与ACK等可观察事实保持，dirty=true |
| no-document-change | compensationEdit=0，owner状态保持，未制造额外dirty |

全部轨迹的finally报告均为描述符已恢复、临时目录已删除、cleanup_errors为空。实际mark的生产源码只修改editGeneration与dirty，可观察pending/unknown/ACK等前后匹配，私有sent/seq的未来guard实施仍需正式harness验证。

这些结果是原政策探针的独立执行，使用真实Pinia/dvMain/snapshot/owner和保存API seam，直接恢复字段后调用现有mark。**候选guard/coordinator尚未实现，未执行候选实现，也未证明自然HTTP响应同步插入无await采用栈。** 第二轮确认的“补偿后ACK有实时digest保护”反证继续成立，本轮没有把它改述为生产缺陷。

新733条正式轨迹包含修订后的补偿规则和对应oracle，旧 `equals_event_after_owner_dirty`预期已从物化registry中消除。原正常失败、G-SAVE未变且全量恢复时仍精确撤销ownEditDelta，未因新政策普遍制造dirty。

## S049-PR3-N01 两个no-op trace的argv仍指向旧ID

这是非阻断机械字段整理，位置与替换值固定。

| cases-r003.json中的JSON Pointer | 当前值 | 应替换为 |
|---|---|---|
| /traces/66/argv/5 | S049-OWNER-UNMANAGED/after-W18 | S049-OWNER-UNMANAGED/mark-noop |
| /traces/69/argv/5 | S049-OWNER-PREPARE-OFF/after-W18 | S049-OWNER-PREPARE-OFF/snapshot-noop |

两条trace自身的id、case、fixture、no-op初态、steps与expected已正确更新。对应单条CLI命令仍带旧ID，后续按当前ID严格分派时会得到未知trace或进入历史别名。当前argv问题尚未被正式harness执行触发，不能记业务RED。

由原Designer修正这两个字符串后，应保留本次被审原字节，重算物化registry、cases和相关source/card/admission摘要。oracle、fixture取值及其SHA不因这两处命令参数修正而变化。

确定性全包验法如下。

1. 用冻结纯物化规则重建733条trace和50个fixture，复验全部摘要、case归属、旧trace演进及48条处置。
2. 对argv入口为 `tests/quality/s049-paste-reliability/check.mjs` 的每条trace，逐项要求argv精确等于 `['node', entry, '--case', trace.case_id, '--trace', trace.id]`。
3. 对c2-current、S048及原owner/shape/evolution等代理入口，按其已冻结argv合同分别验证case/scenario与来源，不能套用S049通用入口格式。
4. 所有733条argv及入口来源均保存读回，唯一新增差异应是上述两处尾参数及其派生摘要。把未知/重复/遗漏负控保持为非零退出。
5. 本轮独立审计器已逐条检查通用入口，并在 `independent-audit-result-r003.json#/argv_mismatches` 精确列出两处差异。修正后重新运行相同审计并要求该数组为空，不能仅看进程退出码。

该项不要求新增产品政策、不发起第4轮语义审查。它是PASS_WITH_MINOR_FIX的明确条件，实际执行准入须消费修正后读回及真实摘要。

## 来源保持与实现边界

r002的49条delta来源与r003的19条当前来源全部现场复算匹配，41个候选路径的现有/不存在状态匹配。继承的resource_slots、adapter_evidence、c2_case_evolution、cleanup_policy、runner_compatibility、regression_required逐结构保持相同。因此147slot、50c2、有限退役与adapter完成架构没有在本次修复中静默漂移。

原24CR、11QAC、七Session、10/24关闭集合、唯一QAC02保持。S04839/184、53入口和52前缀、40owner/7shape/9演进、4负控、DEV49与原延期责任继续有效。两处argv修正不授权修改S048冻结断言、旧c2原件或既有失败。

测试harness-only阶段的允许写域需在card/admission中具体列出测试入口、fixture、runner与现行c2版本路由，生产源码全部只读。当前cases-r003、design-r003、source-trace-r003、materialize-r003及其继承的cases-r002/原冻结oracle、审查报告和历史证据均不得由Builder修改。机械修订由Design/control先完成并固定新摘要，不把修oracle的权限混入Builder。

测试实现阶段需实际创建资源、命中真实入口、观察Store/快照/请求/资源副作用、维护finally隔离和负控，再在未修生产基线上运行正式RED。新API不存在、缺mock/fixture或loader错误均属execution_error。正式RED的执行正常性和业务指纹要经过独立核对，然后才能评估生产修改匹配准入。

## 最终范围声明

本轮支持设计有界冻结及测试阶段准备，附唯一机械修正条件。正式733条轨迹执行数仍为0。7条政策回放不能代替733条正式测试、实际生产修复或独立Validation。未运行全部原回归、真实浏览器/SDK/GPU、持久化保存重开、真实权限或数据库，本轮没有这些层的完成声明。

本lane只写本轮报告、findings及pre-review-output-r003。未修改合同、生产、原测试或台账，未安装、启动服务、连接业务库或执行Git写操作。没有未解决的本轮语义阻断，也没有当前运行中的工具handle。本报告不关闭CR/QAC或S049，不签发生产准入或Goal终态。
