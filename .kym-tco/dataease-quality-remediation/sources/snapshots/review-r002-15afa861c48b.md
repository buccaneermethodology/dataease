# S049 r008 完整实现审查序列 r002 Delta

## 当前裁决

**本轮为 requires_repair。确认一项 P2 测试观察阻断 S049-IMPL-r002-F01。** C2 动态地图 SDK 的观察链在缺失 component 祖先报告时，回退使用更低层 map reader，仍把 timer 加 SDK 的两项报告判成完整父报告。独立真实源码坏变异已经复现该漏检。

生产 r008 对上一轮 S049-IMPL-r001-F01 的修复获得本轮有界支持。两个地图 timer、普通刷新代次、await 晚到实例、共享 Scene、跨 library 及旧 callback/resetLoading 已核。正式 G2 oracle final-r002 的八条演进接线也获得当前源码和 Node 层支持。当前 C2 final-r001 的负控质量使整个 S049 测试组合仍需修复。

正常默认54终态已收到并独立重算。54入口全部实际退出0，原733条均 contract valid、execution ok、behavior pass，原89 case、51 fixture、147 slot身份及连接完整。44 runtime政策通过，437条带条件未触发的观察缺口保留，适用缺口为0。五条source约束由本轮当前源码接线复核支持。绿测事实与本轮发现分别记录。

本轮沿同一实现审查序列执行 blocker-fix Delta，未重置原设计和oracle预算。旧生产F01、当前测试F01分别编号，原24CR、11QAC、七Session以及10/24和QAC-02关闭集合继续沿原authority。最终Dashboard/BDD收尾、语言门及实际最终状态绑定由后续完成。

## 固定输入与读取

| 对象 | 本轮身份 |
| --- | --- |
| 当前卡 SHA-256 | af90705a696593dcc14c928d81e89b5d9b829b5ac740994a46ced30aed8fa8f3 |
| production r008 | cf676ed5363748065f03e2acd051c90e28bf63349b9718b038d4cfa0d0482133 |
| r008 manifest | 6dccf5c620abed07cce31c6ca5645bb4caa16f1e13d2b255171f930b19601527 |
| r007→r008最小diff | a038c5e9a87a13fe41b721f7af2bc03afb1677b8a4387bd5e3b45689b52741d6 |
| map测试 r003 | d790b62e12a90eb56d10ec4379b0485b70111dea2ba16e0e6288943c9eceee5a |
| 正式oracle final-r002 | a71137ee4fa67f3a735b3659b0e9ad6bcb7c85ff9428ef6c0a48fd198055f416 |
| C2 final-r001完整14测试 | 95d00136bb7c2b9cd20ace2328a7a89bef857d2c9cc502ca1a1cc5f949955178 |
| supplement-r001 | 99871eae70a5f36b5e41a2e1aa61213356b22642bb3b5dba0072a76a1cb6637c |
| supplement-r002 | 0c8d1161cd0c30d5dc8e8d6d4d1df64c33ea88f504864cf8e46c76c801075324 |
| 当前完整运行 run_id | b538b378-9728-4493-954a-02200cff57e2 |
| test source fingerprint | b079b636dc15d9eef41c431d9e4180d130e5a07e0bd198c9652c5289270b3a52 |
| 当前733 stdout | db0225a2d2c9b9a1c12e406d0c0a43e159fb93fd7e54f5a8114783842fa7a705 |

当前卡接收时和终态补证后均validate pass，原38输入和两份补证的20/11引用摘要逐项匹配。补证沿原卡预声明输入追加，没有替换正在审查的C2 final-r001对象。本轮未等待未来窄repair的产出才下结论。

r007首轮完整22路径审查作为基线复用。逐2334源manifest比对确认r008只有ChartComponentG2Plot.vue一个生产文件变化，其余2333源摘要相同。本轮逐行读完319行生产增量、483行地图测试差异、两个正式runner共337行差异、714行observer、305行controls和C2三路径完整差异，并沿真实分派、scope、reader、组件合并及SDK接收者核影响链。

## 新阻断 F01

### 定位与原合同关系

- `core/core-frontend/tests/quality/s049-paste-reliability/resource-harness.mjs` 2850–2886行在componentHistory为空时，使用mapReaders直接回读作为owner_reports。
- `core/core-frontend/tests/quality/s049-paste-reliability/observation-evidence.mjs` 859–895行仅对component_parent_scope_identities执行some检查，空集合不触发拒绝。单个较低层报告只要含相同SDK item，也会进入父报告选择。

本卡已明确要求实际WeakMap scope、原reader、component merge父子链、非空其它职责及负控拒绝坏实现。该发现属于原CR-07与QAC-08的测试证据质量，ScopeDelta为空。

### 独立最小反例

在Validation自有固定隔离树内，仅把生产ChartComponentG2Plot的 `reports.push(...mapRefreshReports)` 一处替换为注释。该坏变异故意让component cleanup遗漏普通map报告的吸收，未修改实际SDK cleanup和其它生产控制流。

实际执行原入口下列trace。

`node tests/quality/s049-paste-reliability/check.mjs --trace S049-REGRESSION-RESOURCE-HISTORY/C2-RD-THROW-01-unmount_then_handle_dispose/persistent-local-before-invoke`

| 观察 | 实际值 |
| --- | --- |
| 子进程退出 | 0 |
| contract / execution / behavior | valid / ok / pass |
| violations | 空数组 |
| 当前SDK item | chart:map-refresh:1:sdk，scope 6 |
| 实际refresh父scope | 5 |
| component祖先scope集合 | 空数组 |
| 被选择报告 | map reader的timer加SDK，共2项 |
| other_items_attempted | true |
| report_entry | 真实父scope及实际子scope对象关系的复合report |

因此，实际component已丢失SDK首错/终态吸收的坏实现仍可获该观察序列通过。该单trace还有6项family政策未贡献，原not_observed保持。漏检结论依据上表组件祖先链与报告选择，未从单trace退出0推断全family通过。

生产坏变异只在自有tmp中存在，finally已恢复原r008字节，恢复SHA为 `a46fb97553373040382521f8d41a1101a946a4e7e598f7a5dbc9876b9899163f`。live生产、tests和旧证据均保持只读。

最小输入、单处替换、argv、输出、stdout/stderr摘要、恢复证明、定位与修复建议已冻结为 `blocker-F01-r001.json`，SHA为 `42f4d2fbfbb1e8617757523a3e97ec31dd6e183cac2ffef075304e6a71dc2e08`。root已据此独立派发窄repair。该finding保持原字节，最终四件引用它。

### 最小修复与复验

修复仅针对实际动态 `chart:map-refresh:<seq>:sdk` 职责，要求非空且唯一的component祖先链和原reader的真实合并来源。缺component来源时应失败或明确observation gap，mapReader直读保留其较低证据层。原G2及strict map bridge等非map合法scope路径继续按原合同处理。

复验应包含健康r008的component父1→refresh父5→SDK child6正例、本次删除component吸收的真实源码坏变异、空component父集合及缺原reader吸收的观察字段负控。原3组真实callback、12项负控、C2 family90、原86映射、U0224、harness8、SDK职责24以及完整正常54/733/147继续绑定修后精确测试组合。

本轮未确认第二个独立根因阻断或非阻断维护项。首阻断后，其余预声明维度已审完。

## 上轮生产 F01 的处置

r008从真实renderChart分派入口推进map刷新代次，两个timer进入现有scope。普通L7/L7Plot返回先按本刷新资格和实际底层Scene或Plot身份接管，过期对象不覆盖当前引用，旧通知受当前代门控制。late-return未结束时报告保持未终结，返回后新资源进入有限cleanup。相同Scene不同wrapper沿同一实际owner去重，空Scene wrapper不伪造SDK完成证据。SDK已进入后的throw保留partial_unknown，明确调用前失败沿原两轮预算。

同一map r003测试快照的RED/GREEN已核输入、stdout摘要和全部317/35/14 ID顺序。

| 集合 | 固定r007 RED | 固定r008 GREEN | 独立r008抽跑 |
| --- | --- | --- | --- |
| 原317条 | 317通过 | 317通过 | 复用同源完整正常入口及原断言保全 |
| 35条冻结补充 | 8通过、27语义失败、0执行错误 | 35通过、0失败 | 35通过 |
| 14条额外控制 | 6通过、8失败、0执行错误 | 14通过、0失败 | 14通过 |
| 实际退出 | 1 | 0 | 0 |

旧317 main去除显式开发路由外壳后完整13193字节摘要一致，默认argv继续执行。35条覆盖原F01三个窗口、七fixture及handle/unmount顺序，14控制覆盖正常resize、共享当前Scene、退役Scene、空输入、cross-library、迟到geo错误/诊断和真实cleanup故障。跨G2控制使用显式空返回端口，真实G2仍由原component/renderer入口贡献。

上轮生产F01在当前source与Node层可记resolved。当前测试F01说明对组件报告质量的负控还需补齐，没有推翻健康r008实际存在的component报告链。

## 正式 G2 oracle final-r002

五源码精确快照、冻结policy r003的SHA及完整投影、原observer合同和required controls逐字段一致。两runner的完整差异已核，原case/fixture与操作顺序保留，八条演进只涉及G2OWN020–023和HV002/003/008/010。

观察器label返回原callback本身，实际scope.add仍持原引用，item.release按原成员调用保持接收者和invocation参数。嵌套registration按实际scope/item与父attempt登记。首轮投影之外另核完整callback序列、aggregate counts、每次throw、Error[]各返回通道、raw通知批次、phase及private终态。原final和repeat dispose仍连续同步执行，其后才有界drain。

独立在r008组合跑helper、reentrant、component、原oracle self-test和新增controls五入口，均实际退出0。

- helper原23条通过，4演进加其余19。
- reentrant原10条通过，4演进加其余6。HV003的8个first-party registration、逐父attempt、7个nested completion返回和5批raw通知保留。
- component为6主case、8supplement，并保留原嵌套子情境。旧mode标签仍为red，实际green_rule_satisfied=true。
- 原17个diagnostic witness通过，production_module_imported=false的证据层保留。
- 接受8条实际观察记录并拒绝138项有效变异，同callback两登记、this、参数、返回token与同Error对象均有实际控制。变异区分transcript/比较器字段、实际Error引用和loader输入，未把字段变异声明为全部真实生产变异。

机械保全的72/73与16/20原断言token、14个未变helper函数及reentrant fixture身份与完整diff交叉核对。原guard演进有明确来源，不以token相等替代语义Review。component18和其它helper15的无源计数，分别更正为具名6主8supplement加子情境、其余19，原义务没有减少。

## C2 final-r001 的已核事实

最终14快照逐SHA匹配，三文件变化，另外11文件逐字节相同。生产r008、地图r003、formal五源码及原cases/fixtures/registry/clock/runner按独立组合核验。

before-marker计划精确定位动态role前缀加sdk后缀及唯一 `destroy.call(instance)`。实际resource取call的第一个接收者参数，注入包装原callback体，原const destroy词法作用域、vendor标记与原调用仍按原体执行。独立persistent样本实际两次before-marker、SDK0、raw exhausted，scope6/item与实际target匹配，健康输入的component父1、refresh父5及原reader历史可读，非空其它职责均已尝试。

独立对本次persistent实际输出再执行adapter-controls，3组真实callback和12项既有负控通过。persistent、transient、SDK进入后throw分别保留2/2/1尝试和0/1/1 SDK进入，首Error对象身份、this和空参数均核到。当前负控集合遗漏本轮F01的component祖先缺失情形，故这些通过记录只支持各自已声明控制。

Builder最终六入口实际exit0，90/86/24/8/24映射及0执行错误、0适用gap、0policy未知/失败已核固定报告。资源28→24更正由原733中精确职责谓词独立重算，24个ID与顺序相同，分类为G2四条、Scene六条、Map View八条、Dot Layer六条。其它slot继续由原147覆盖。

## 正常54与完整733终态重算

本轮只读root已经完成的终态，没有重跑长733或轮询已结束handle。

| 检查 | 独立结果 |
| --- | --- |
| 父进程 | actual_exit=0，reason和outer_error为空 |
| 正常入口 | 原54个path及顺序等于固定input，54个exit0且无error/signal |
| 原case/trace/fixture | 89/733/51，733条ID、顺序与fixture摘要等于cases-r005 |
| 原slot | 147个slot的全部原trace_id均存在且valid/ok/pass |
| 运行状态 | 733 valid、733 execution ok、733 behavior pass |
| runtime政策 | 44条status=pass，policy_unknown=0，policy_failures=0 |
| 条件观察缺口 | 437条有condition_not_triggered记录，0适用缺口 |
| 组合来源 | 七归档按顺序叠加及额外只读policy输入，共2555文件 |
| 实际读集 | 25583条source refs全部匹配组合文件或8个明确既有node_modules依赖摘要 |
| 源漂移与清理 | source_drift为空，root临时树已删除 |

上述终态属于C2 final-r001旧观察组合。独立坏实现仍被其通过的事实保留，不能用54绿测替代负控修复。

## 五条source约束

五条原 `deferred_modules_wired=false` expected、case和追溯继续保留。复用r007完整22路径的source接线审查，并核r008唯一319行地图增量没有导入真实权限服务或候选通用query/跨context管线。其余2333源逐SHA相同，三测试增量不承担产品接线。

| 原trace后缀 | 当前正常run贡献 | 当前独立source结论 |
| --- | --- | --- |
| production | dispatch0、permission service calls0、disabled | expected=false获固定r008接线支持 |
| dev-flag-false | dispatch0、permission service calls0、disabled | expected=false获固定r008接线支持 |
| unknown | dispatch0、permission service calls0、permission_unknown | expected=false获固定r008接线支持 |
| deny | dispatch0、permission service calls0、permission_denied | expected=false获固定r008接线支持 |
| all-allow | dispatch1、permission service calls0、pasted | expected=false获固定r008接线支持 |

原runtime报告仍把五项列pending_independent_source_review，本审查在自身四件记录独立source结论，没有修改原运行材料。每条JSON含owner、检查时点、r008/run/fingerprint绑定、检查范围和未覆盖入口。真实权限后端、实际授权配置、跨context完整协议、浏览器动态插件内部及S041–S046延期能力仍沿原边界。

## 范围、快照和收尾输入

Implementation Delta为适用，粘贴采用/补偿、资源退役及测试观察均改变了原实现行为和证据。scope-audit原89 case的CR/QAC、行为、情境及trace映射逐项等于cases-r005，ScopeDelta为空，35地图补充及14控制另列。

累计源码快照在自有tmp中实际重建。只读取得固定HEAD b7edf94903f4b26d5124294ee51febb5ca1135a5 的45个tracked前像，应用冻结patch，再安全解包45个untracked原文，共90文件逐SHA相同，三个content refs摘要匹配。重建操作仅作用于自有tmp，Git状态没有写入。该对象包含S047/S048/S049累计源码及BDD，S049专属范围按各lane基线diff识别。

收尾候选及当前语言门未完成情况已读。候选反映其冻结时在途状态，终态由supplement-r002追加绑定。它没有实际关闭S049。本轮不签发最终状态核验，已知语言门失败属于后续收尾义务。

## 候选处置与后续

| 对象 | 本轮处置 |
| --- | --- |
| CR-05 | 当前生产准备/采用/补偿及r008资源修复有界支持，整体关闭待测试F01修复与最终状态绑定 |
| CR-07 | 上轮生产F01已在r008有界解决，当前C2组件报告负控仍需修复 |
| CR-11 | 未变source及当前完整run支持通知/身份失效的原有界结论，最终状态绑定待后续 |
| CR-13 | 当前局部协调职责、能力集中与实际分派有界支持，最终状态绑定待后续 |
| QAC-04 | 当前生产/Node贡献支持，实际收尾待后续 |
| QAC-06 | S049贡献支持，跨Session完整结论按S050/S053继续 |
| QAC-08 | 当前C2观察漏检需要修复 |

root另派Builder只处理动态map SDK必需component祖先链及对应负控，保留非map合法scope。下一窄Delta应核修后原反例拒绝、正例/原控制和正常完整组合，并按同一序列预算执行。当前完整r002结论仅绑定本轮已冻结对象。

本轮没有执行安装、服务或数据库操作，live生产/tests/原oracle/旧证据/状态保持只读。自有tmp已在交付前清理，运行handle为空。真实浏览器、SDK内部完整释放与堆内存、服务器持久化、真实权限、产品就绪及Goal最终验收均未在本轮形成结论。
