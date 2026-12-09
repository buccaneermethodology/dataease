# S047独立验证报告

## 结论与审阅时点

**PASS（有界通过）：S047实现候选的21个冻结案例及CR-17～CR-20满足当前合同。阻断0项。** 独立Validator为`/root/s047_validator`，与Builder `/root/s047_builder`、root设计/Closure分离。本报告可以作为S047的独立验收输入；没有关闭完整DE-QUALITY-001，也不预判后续Stop Gate。

- reviewed_at：2026-11-12T01:24:41.894900+00:00，取本轮实际UTC时钟，不从mtime估计。
- snapshot_id：`SP007-S047-VALIDATION-CANDIDATE-r002`；实现仍为`SP007-S047-BUILDER-CANDIDATE-r003`。
- as_of_state：S047进行中/独立Validation，关闭0/24，S048尚未启动，Goal仍进行中。后续合法槽位更新不回写本报告时点。
- [逐案例及四项裁决](case-decisions-r001.json)、[完整阅读与摘要清单](read-manifest-r001.json)。Read Manifest明确区分语义审阅与仅字节完整性，没有把2,497份摘要检查冒称全量语义审计。

## 原目标、范围及授权核对

已读原始[source-request](../../../source-request.md)、[原Goal](../../../goal.md)、[Stage Plan](../../../stage-plan.md)、[事实更正](../../../instruction-assessment-r002.md)，以及当前[执行Goal](../../goal-r001.md)、启动授权、完整合同、上下文、r003设计/案例/65+56清单及独立预审。启动投影明确覆盖历史“暂不执行”时点，未扩大Git发布或业务库权限。Builder admission独立复验匹配action/target；验证卡r001与语言delta卡r002均在接收端validate/render通过。

原24项均恰有一个owner：S047为4项，S048为6项，S049为4项，S050为5项，S051为1项，S052为4项；S053仍负责全量集成审查。11QAC、七Session顺序、原DEV49对账及S041～S046延期责任未删。QAC-01仅验本Session基线与唯一归属；QAC-08仅验本次基础设施。其余20发现的行为、后续产品回归及最终QAC仍未独立裁决。**Scope Delta为空，没有自行缩分母、将未验项改成不适用或把候选提升为产品验收。**

## 交付完整性与独立重放

独立复算原卡17个引用、10份handoff绑定、19份交付以及归档与2,497份源码/fixture，每份摘要一致；65份生产源保持冻结摘要。7个tracked实际diff与提交给Validator的patch逐字节一致，12份新增quality文件逐份审阅。`git diff --check`零退出。详见[完整性](independent-integrity-r001.json)和[边界/依赖核对](independent-boundary-r001.json)。

从候选tar归档解包到`/private/tmp/dataease-s047-independent-validator-r001`，仅显式链接已安装`node_modules`。Node为24.21.0，TypeScript为4.9.5，其余包版本与manifest相同；没有原工作区fixture后备。实际执行`node tests/quality/run.mjs --output <validation/independent-replay-r001>`，[52/52入口零退出](independent-replay-r001/results.json)。原49 Node与1 types按冻结顺序恰到达一次，再执行新增2个合同检查；保留4 browser、1 support、1 S044 deferred归属，三picture revision均纳入当前，三个owner实际使用`--mode green`。

另从同归档建立独立负控目录，移除该helper实际读取的QueryTextSingleSelectExtractionFixtures-r007即ENOENT/exit1。向真实unit入口完成原断言后追加exit7，总入口exit1，28项仍全部到达，另外27项零退出；随后恢复并复算2,497份字节零漂移。见[真实负控](independent-negative-results-r001.json)。Validator首次误移除同目录另一fixture，因该helper不读取它而零退出；纠正路径后才形成有效负控，初次错误未计产品RED。

后端候选保留7生产Java源、实际ignored/untracked的Java回归与Python runner、11-case JSON，共10份输入的实际字节。当前jar及598个support classes逐份哈希与显式依赖manifest一致，README说明构建/参数/classpath来源。它们是预备产物，不在归档，也不宣称干净checkout自带；本Validator没有执行后端测试，更没有把根已有H2 11/11升级为供应商数据库或真实权限验收。

## 实现语义与反例

纯helper从CJS构建后的真实导出执行，13个失败输入观察status、空carrier/runtime、输入不变及三个有限端口计数0。请求、Store、snapshot分别在内存源入口污染，同一检查分别以禁止副作用错误拒绝。fixture.expected只保留schema见证。VM提供的fetch/XMLHttpRequest/require是明确有限端口，结论不延伸为任意JS副作用或真实Pinia验收。

类型正例使用声明的Verified接口；两个负例分别只有一个品牌缺失，valueState明确满足合法类型；另留无关形态反例。真实TS编译器确实编译指定文件，内存每次只移除一个品牌属性，恰一条TS2578命中对应标记；没有无关类型错遮蔽。

两harness的真实SFC和原断言保留，app在mount前登记，finally逐项卸载、取消本轮timer、恢复完整descriptor/删除原不存在属性、删除唯一目录，主错误与cleanup错误分开保存。独立完整入口复跑了import/load/mount/cleanup失败、未知mock拒绝、同进程读回与各两进程并发；observation各8实例、paste各66实例。额外[Validator清理反例](independent-cleanup-probe-r001.stdout)在第3次mount失败时观察全部3实例卸载，外层独立timer计数0；原始第1个unmount真实抛错时仍调用后两资源并清除timeout/interval。此处不以进程退出代替恢复证明。

独立从HEAD与当前候选提取assert.* AST多重集：maps 51→51、paste 163→163、observation 63→63、helper测试18→18，全部旧断言保留；G2自定义检查按实际diff人工核对。见[断言保全](independent-assertions-r001.json)。AST是辅助证据，不替代以下语义判断。

地图旧`addHadListeners`要求synthetic add+loaded；当前bubble-map与point-fallback在addToScene之前实际订阅error+loaded。已安装L7Plot 0.5.11的`dist/esm/core/plot/index.js`中onLayersLoaded设置loaded并emit loaded，addToScene调用attachToScene而无该synthetic add。测量改为调用addToScene前error/loaded均已登记，原true断言不变，与当前生产ready桥一致；独立maps实际317通过/0语义失败/0执行错误。原事件模拟仍有历史add，但生产粘贴ready路径不再依赖它；不能据此称真实SDK图形已验收。

G2新增的是读取/编译真实filter-paste-ready模块，其唯一显式外部端口为map Store，未复制ready控制流或使用空模块，未知其它require明确拒绝；原组件检查保持。此最小适配只消除当前SFC真实导入与旧harness的契约陈旧。

## 逐案例裁决

| 冻结案例 | 裁决 | 独立理由 | 主证据 |
|---|---|---|---|
| S047-PURE-FAILURE-OBSERVED | 通过 | 调用真实生产prepare导出，13失败输入的status/carrier/runtime符合fixture，输入不变；有限端口的实际请求/Store/snapshot计数均0 | [证据](independent-replay-r001/36-tests_filter-copy-query-reference_query-text-single-select-value-state.test.ts.stdout) |
| S047-TYPE-VALID-POSITIVE | 通过 | 独立tsconfig只含该类型见证，TS4.9.5实际编译Verified接口合法正例，无诊断 | [证据](independent-replay-r001/37-tests_filter-copy-query-reference_query-text-single-select-value-state.typecheck.ts.stdout) |
| S047-TYPE-OPAQUE-NEGATIVE | 通过 | snapshot与binding两个负例分别只有对应品牌缺失；valueState已类型化，另有独立multiple形态负例 | [证据](independent-replay-r001/37-tests_filter-copy-query-reference_query-text-single-select-value-state.typecheck.ts.stdout) |
| S047-TYPE-BRAND-MUTATION | 通过 | compiler host分别去除一个readonly品牌属性，每次仅1条TS2578且行标记只命中对应品牌 | [证据](independent-replay-r001/37-tests_filter-copy-query-reference_query-text-single-select-value-state.typecheck.ts.stdout) |
| S047-OBS-CONCURRENT-TEMP | 通过 | observation两个进程同时成功，目录不同，8个实例各卸载8次且两目录均删除 | [证据](independent-replay-r001/51-tests_quality_check-harness.mjs.stdout) |
| S047-OBS-ERROR-CLEANUP | 通过 | import/load/mount及cleanup故障保留原失败并finally清理；额外第3次mount失败与外部timer观察通过 | [证据](independent-replay-r001/51-tests_quality_check-harness.mjs.stdout) |
| S047-PASTE-ERROR-CLEANUP | 通过 | paste同类故障仍全局恢复、实例逐项卸载、目录删除；额外第3次mount反例通过 | [证据](independent-replay-r001/51-tests_quality_check-harness.mjs.stdout) |
| S047-UNKNOWN-MOCK-FAILS | 通过 | 两真实SFC追加未声明test:undeclared.vue均UNKNOWN_MOCK_IMPORT拒绝；白名单不含vue/svg通配空后备 | [证据](independent-replay-r001/51-tests_quality_check-harness.mjs.stdout) |
| S047-SUITE-CHILD-FAILURE | 通过 | 独立真实unit入口末尾置exit7，总入口exit1、28项全部到达、其余27零退出；真实fixture缺失ENOENT；未知参数/依赖非零 | [证据](independent-negative-results-r001.json) |
| S047-SUITE-CURRENT-REGRESSION | 通过 | 独立解包后执行52入口零退出，原49Node+types及新2恰一次、冻结顺序一致 | [证据](independent-replay-r001/results.json) |
| S047-FIXTURE-REPRODUCIBILITY | 通过 | 归档2497源/fixture字节逐份与manifest及原候选一致，10后端源/cases可得，预备jar与598classes哈希可验证 | [证据](independent-integrity-r001.json) |
| S047-PURE-REQUEST-POLLUTION | 通过 | 真实helper源码内存变体增加fetch调用，同一检查检出FORBIDDEN_REQUEST_SIDE_EFFECT | [证据](independent-replay-r001/36-tests_filter-copy-query-reference_query-text-single-select-value-state.test.ts.stdout) |
| S047-PURE-STORE-POLLUTION | 通过 | 独立内存源变体增加Store写调用，同一检查检出FORBIDDEN_STORE_SIDE_EFFECT | [证据](independent-replay-r001/36-tests_filter-copy-query-reference_query-text-single-select-value-state.test.ts.stdout) |
| S047-PURE-SNAPSHOT-POLLUTION | 通过 | 独立内存源变体增加snapshot记录调用，同一检查检出FORBIDDEN_SNAPSHOT_SIDE_EFFECT | [证据](independent-replay-r001/36-tests_filter-copy-query-reference_query-text-single-select-value-state.test.ts.stdout) |
| S047-PASTE-CONCURRENT-TEMP | 通过 | paste两进程并发均成功，各66实例卸载66次，各唯一目录清除 | [证据](independent-replay-r001/51-tests_quality_check-harness.mjs.stdout) |
| S047-OBS-IMPORT-FAILURE | 通过 | observation bundle写后导入缺失或加载执行错误，保留原错误，同进程descriptor读回及目录删除 | [证据](independent-replay-r001/51-tests_quality_check-harness.mjs.stdout) |
| S047-PASTE-IMPORT-FAILURE | 通过 | paste import/load失败仍恢复同进程descriptor且零残留；编译未知import同样finally清理 | [证据](independent-replay-r001/51-tests_quality_check-harness.mjs.stdout) |
| S047-OBS-SAME-PROCESS-RESTORE | 通过 | observation同进程读取真实descriptor；首个实际原始unmount抛错仍继续后两资源并取消timeout/interval | [证据](independent-replay-r001/51-tests_quality_check-harness.mjs.stdout) |
| S047-PASTE-SAME-PROCESS-RESTORE | 通过 | paste mount/cleanup故障同进程真实descriptor恢复，所有登记实例均尝试卸载，外部live timer为0 | [证据](independent-replay-r001/51-tests_quality_check-harness.mjs.stdout) |
| S047-SUITE-OMISSION-ORDER | 通过 | 56源分组/顺序/命令与冻结清单一致；真实CLI清单遗漏/调序均非零，未漏三个picture或owner参数 | [证据](independent-replay-r001/52-tests_quality_check-runner.mjs.stdout) |
| S047-CLEAN-CANDIDATE-REPLAY | 通过 | 独立目录仅从归档解包并显式链接node_modules；52入口实际通过；另一负控目录移除真实fixture即失败且恢复2497源哈希 | [证据](independent-integrity-r001.json) |

## 四项发现裁决

| 发现 | 裁决 | 证据上限 |
|---|---|---|
| CR-17 | 通过 | 纯helper有限端口的真实副作用观察及三类污染检出通过 |
| CR-18 | 通过 | 合法正例、两个单品牌负例及定点mutation类型检查通过 |
| CR-19 | 通过 | 原56源码分组、49Node+types+2入口、可靠非零及完整候选重放通过；后端限源码与依赖可得性 |
| CR-20 | 通过 | 两harness故障/同进程恢复/进程并发隔离/未知mock拒绝通过 |

## 阻断、非阻断与修复记录

当前阻断为0。审阅确实发现收尾语言Gate缺项：原closeout-candidate-r001缺精确`Closeout language verdict`字段，独立命令真实非零，[原失败日志](closeout-language-r001.log)保留。Closure未修改已冻结r001，而新增r002仅追加带中文解释的语言字段；delta卡已复验，Validator实际重跑[语言Gate零退出](closeout-language-validator-r002.log)。21案例与实现字节没有因这处元数据修正重跑或改写。

Closeout language verdict: PASS（修正版语言检查通过，仅限语言格式）。

非阻断状态投影问题已在本次审阅内修正并读回：活动BI/SP、Session标题/导语、Artifacts索引及批次README指向已授权、S047候选独立Validation；后续Session仍todo且保持顺序。历史goal/stage-plan/ledger的“未启动”保留在明确历史base之下，不能单独抽取冒充当前授权。最终Closure依据本报告改变状态时，应保持该活动/历史区分。

新机器需要预备兼容依赖和后端构建产物是已明示的环境边界，不是当前合同缺陷；没有假称已提交检出、零准备或可在任意新环境运行。完整Goal剩余20项与浏览器/Provider/真实权限的未验是原后续责任，不作为无限扩张本Session的阻断。

## 收尾、BDD与当前状态读回

已读BDD适用性记录与阅读卡：新增维护suite/shared harness属于应同步的维护检查，阅读投影覆盖21案例主题、固定清单和有限证据边界；不改原冻结case catalog，不冒充项目不存在的BDD runner或Session registry程序化校验。无产品canonical规则改变，KB不适用成立。

本报告的post-closeout核对覆盖当前r002候选、活动Dashboard、完整实现diff、原目标/Scope Delta与新旧失败材料：范围和声明未越界，候选字节未漂移，收尾语言明确通过。review wrapper/final state/新Stop Gate是Closure后续已声明槽位，**当前未观察，不预填通过**。Closure应将本报告摘要绑定到实际状态，运行新的Gate并只读核对；原receipt-r001是历史进度回执且final_allowed=false，不能作为本轮完成证明。若只有按已审规则更新槽位，无须为时间推进重写旧报告；实质交付、claim或AC变更则按delta规则复验。

未安装、启动服务、连接业务库或执行Git写。Validator只新增validation报告/日志和独立临时候选反例，未修Builder代码或冻结资料，未吸收并发build-kym/build-tco、TEST系列修改。下一步由root完成有界S047状态绑定、Stop Gate/读回并按原顺序进入S048；完整Goal与S053最终独立审查责任保持。
