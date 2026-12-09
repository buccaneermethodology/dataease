# 执行前指令核查与更正（当前第三版登记基线）

## 核查目的与结论

用户在登记过程中补充两条指令，原文如下：

> 一个需要修正的判断：仓库已经有 `SymbolicMapFilterRegression`，它用合成 H2 数据执行真实 Handler，检查聚合结果、明细过滤和方言信息继承。因此，上一轮泛泛建议“补一个 SymbolicMap 回归”不够准确；后续应评估现有回归还缺哪些生产数据库和真实权限场景。

> 我给你的原始指令可能还存在其他错误的地方，请你先仔细检查评估后，再执行，不要完全盲目相信

收到后暂停登记收尾，先复读24项相关源码、测试入口/断言、辅助脚本和必要历史契约，再修正规划。此前仅有规划文件写入，没有代码修复。本文件是原方案的显式更正记录；[source-request.md](source-request.md)保留原文。分母仍24项，未关闭、删减或延期任一发现；更正事实与修复执行分开。

本次核查是**针对24项主张的静态复核**，不是重做原65+56文件的全量审查，更不是运行复现。保留有代码依据的风险；不把风险、结构建议和工具契约差异一律认定为已证实缺陷。未来启动仍须重新核实。

## 必须更正的事实和实现预设

1. **已有真实Handler的H2回归。** 已完整读取[SymbolicMapFilterRegression.java](/Users/xiaomei/Documents/projects/dataease/core/core-backend/src/test/java/io/dataease/chart/charts/impl/map/SymbolicMapFilterRegression.java:24)及[局部runner](/Users/xiaomei/Documents/projects/dataease/core/core-backend/src/test/scripts/run-symbolic-map-filter-regression.py:30)。Java代码创建真实SymbolicMapHandler，将生成SQL交给合成H2执行，检查aggregate_oracle、detail_ids_oracle、代表行、detail_filters_and_dialect_inherited、输入不变和两次查询。冻结cases含11例。外部连接、Provider rebuild及权限来源仍有seam，不能提升为全部生产数据库或真实权限验收。本轮未运行。S053改为评估已有回归与历史真实库证据，复用可用保护，仅补具体缺口；不重复造同一H2测试。
2. **不能反向断言“没有任何真实数据库证据”。** 已读历史SymbolicFreshRuntimeValidation-r002，其中存在隔离clone/真实HTTP/正常退出重开的有界记录，引用更早保存及运行证据。当前未逐摘要重验整包、不连库，不能据报告重宣称通过，也不能据H2边界把旧真实库材料抹成不存在。后续须按数据库种类/版本/Provider、访问身份与场景逐列核对，缺口未知保留unknown；真实权限仍属原延期边界。
3. **相似度并非三组都96.5%。** 本轮用difflib.SequenceMatcher按当前逐行文本重算：ordinary↔single为96.47%，ordinary↔default为94.76%，single↔default为96.46%。只能说约94.8%–96.5%；重复本身仍不是必须重构的充分理由，需结合已分化规则与维护成本。
4. **提交后清理失败不等于会反转成功。** views/index先resolve成功再清理旧节点；mvp-chart-filter-paste的finish有settled保护，observation更新也只接纳pending。因此撤回“清理异常一定把成功改报失败”的推断。CR-05保留提交中途无回滚路径；提交后清理需独立观察与可靠收尾，不能为了这一条强制整段回滚已采用状态。
5. **watchdog返回0的含义要按用途判断。** 它管理自建进程组并记录reason、returncode、child_reaped；历史审查已明确识别自然退出returncode=1为应用失败。源码确实未将自然非零退出传播为外层非零，但这首先是cleanup成功与应用成功的接口契约/误用风险，不能称现有验收已误报成功。未来维护入口须显式区分自然非零、预期stop/TERM/租约结束、管理器异常，不把预期停止一概当应用失败，也不改写历史脚本。
6. **空引用处理不能先于原合同。** 三个rebuild对空checkedFields/map/targetRefs存在未初始化Map后keys调用路径；相邻carrier却明确要求非空。原方案直接规定三模块“返回不支持”可能静默收窄既有输入合同。更正为先查各模块原合同：承诺接受空映射则安全返回空结果；规定非空则结构化拒绝。若原合同未定义，S047/后续设计检查点冻结该政策后才能准入，不以实现方便擅自裁定。
7. **结构重构方向须与真实职责匹配。** mvp-chart-filter-paste主要定义准备metadata和接收协议，并非第三份相同library数组；跨文件类型定义不必全部挪进一个注册表。纯异步模型和Select也有身份/请求上下文差异。更正为集中确属同一规则的能力来源，优先共享最小状态转移；若模型是独立oracle或域不同，以同事件轨迹的生产组件差异测试约束漂移，不能为“减少重复”强行耦合。相应处置仍需独立复核理由。

8. **本地存在不等于已提交可检出。** 随后用git ls-files、git check-ignore -v、git diff-tree核对：SymbolicMapFilterRegression.java及其runner当前均不在Git跟踪清单，被.gitignore第43行/core/core-backend/忽略，来源提交的src/test差异亦不含它们。因此本地已有回归属实，但不能称干净检出已有可运行入口。S047/CR-19补查这两个既有文件、冻结cases、依赖jar/classes的来源、版本和交付/重建方式；不因此增加CR-25，不自动修改忽略规则、强制跟踪或运行构建。对全部ignored文件不作穷尽声明。本轮源文件与cases的摘要会绑定到当前registration-check-r003.json，事实只对该版本成立。

## 24项逐项复核记录

下表“保留”只表示静态主张有依据，不表示复现或修复完成。准确源码位置和未来验证仍见[台账](findings-ledger.json)。

| 发现 | 本轮读取与判断 | 规划处置 |
|---|---|---|
| CR-01 | snapshot.recordSnapshot登记普通对象；Pinia历史从snapshotData读取；dvMain两接口未toRaw，WeakMap按身份查 | 保留代理身份风险；真实Pinia反例优先 |
| CR-02 | prepareHistory分别clone发布根和capsule根，commitHistory绑定后者，allowsQuery比较引用 | 保留；与CR-01联合验证，不称所有undo必失败 |
| CR-03 | 新建dashboard启生命周期，confirm只按open接管；失败invalidate后return，无提示 | 保留；先保护普通配置一次确认，不以受管失败直接legacy掩盖 |
| CR-04 | confirmation/history增加tokenGeneration；settle先stale检查后pending.delete | 保留请求退役风险；不能只用dirty清零掩盖远端结果未知 |
| CR-05 | 多setter同步提交无恢复；提交成功后的finish和observation均有一次保护 | 保留中途回滚风险；更正提交后错误反馈推断 |
| CR-06 | create缺ID返回ok+unknown；canvasUtils只看ok继续updateDvInfo/callback | 保留；按outcome判断真实保存成功 |
| CR-07 | S2 alive先false且逐项无隔离；unmount同一try；富文本cleanup forEach | 保留条件性资源遗漏风险；未证明第三方销毁实际会抛 |
| CR-08 | 三rebuild的Map仅在ref循环内建条目，输出直接keys；carrier有非空约束 | 保留边界异常；撤回先验的统一拒绝政策 |
| CR-09 | sameJson以stringify比较FIXED_CONDITION_FIELDS中的timeRange，形态校验本身不约束键顺序 | 保留；对象键无序、数组顺序有意义 |
| CR-10 | 两clone向{}赋键；checkedFieldsMap允许动态组件ID，合法自有特殊键可进入 | 保留克隆正确性问题；不认定安全漏洞 |
| CR-11 | notify逐listener无隔离，user.clear在后续cache清理前调用invalidate | 保留条件性清理中断风险；不称已复现登出失败 |
| CR-12 | 当前三模块约532–540行且校验/重建大量重复；原相似度数值不精确 | 更正比例；只抽确实共用的规则，保留合同差异 |
| CR-13 | wrapper混合发布/请求/快照；renderer分派和metadata协议各有职责 | 保留职责与漂移审查，撤回“第三份相同数组”的暗示及强制全并表 |
| CR-14 | managed/legacy两支保存编排，网络及本地回调同try；返回语义不同 | 保留维护/异常边界问题；先修行为再评估共享最小流程 |
| CR-15 | clock每250ms；diagnostic依赖clock并克隆observation；details关闭仍插值 | 保留DEV诊断成本问题；明确DEV/validation边界，无生产卡顿或提速结论 |
| CR-16 | 纯模型和Select有重复转换，也有不同身份/请求上下文；Select未消费纯模型 | 保留漂移风险；共享或独立oracle差异测试按真实职责选择并证明 |
| CR-17 | failure-has-no-side-effect-surfaces只assert fixture.expected；其他用例确有调用prepare | 保留这组断言证据不足，不否定整个测试；不为纯函数虚造副作用端口 |
| CR-18 | tsconfig不含tests，runtime跳compile-time；plainJson字面量会widen，与opaque品牌同时出错 | 保留类型入口/反例隔离缺口；未执行类型检查，不宣称实际编译结果 |
| CR-19 | package无test脚本；各目录已有check.mjs与README、历史版本runner | 保留可发现性改进；追加核对地图本地ignored源码/runner和依赖的干净检出可复现性，不称没有测试、不新增框架前置 |
| CR-20 | observation固定bundle并宽容未知import；paste改window/performance且非统一finally | 保留并发/失败污染风险；区分各harness实际改写的全局项 |
| CR-21 | 代表脚本使用冻结axis/IDs和global上下文；固定槽位及摘要亦有证据保全用途 | 保留维护driver建议；不把历史取证设计一概判错，不要求重写所有108份 |
| CR-22 | cleanup管理器记录child returncode；自然非零仍外层0；历史review识别过失败 | 改为接口契约与误用风险，先查调用方；不预认“应用误报成功” |
| CR-23 | 尺寸不等跳过像素循环，different_pixels=0，同时已输出sizes | 保留易误读输出，未证明现有消费者已误判；新入口明确尺寸不等即不等 |
| CR-24 | CSV/map检查用assert且后写成功字段；优化模式会剔除assert | 保留复用时的可靠性改进，不认定历史正常Python运行已无效 |

## 本轮后续动作与限制

以上更正只改变任务依据、实现预设和证据强度，不启动修复、不扩大真实权限/数据库操作授权。S053登记“已有回归/历史证据/未覆盖场景矩阵”；需要新的生产数据库种类、版本或真实权限环境的执行，按现有范围与S041等原责任移交，不能为完成质量Goal擅自连库、授权或重开延期验收。

所有成立性结论、复现结果与最终处置仍待未来独立验证。当前只可完成修正版规划登记；旧r001/r002均保留；冻结当前r003 snapshot并独立复核后才能说明登记结果。不得继续使用旧r001自检/卡的摘要作为修正版已通过的证据。
