# S049 实现变更与验收对象

## 适用性与当前证据

Implementation Delta 为 applicable，表示适用。本 Session 改变粘贴发布失败恢复、身份失效通知和资源退役的行为，并调整真实组件测试的注入与观察接线。

当前生产固定为 r008，地图测试为 r003，正式 G2 oracle 为 final-r002，C2 适配为 final-r001。全部为未提交工作区内容。完整 Goal 的原24项、11 QAC、七 Sessions 和 DEV49 对账范围继续保留。S047/S048 的10项及 QAC02 沿原独立结果关闭，S049 的四项处置等待本轮独立结论及实际收尾绑定。

[r007 完整实现独立审查](validation-implementation-r001/review-r001.md)已经覆盖原22路径实现，确认一个普通地图刷新阻断 F01。r008 对该阻断给出修复候选，独立 r002 正在核生产增量、最终测试组合及完整正常入口。当前正常54第二轮仍在执行。[本轮输入](normal-default54-r008-r002/input.json)

## 粘贴提交与恢复

| 字段 | 本项内容 |
| --- | --- |
| 模块与前后行为 | 原画布接收逻辑用多个 setter 发布，发布中途异常可能留下部分状态。现由局部协调器准备提交包，跟踪采用、补偿与外部后继所有权，区分未采用、已采用及采用后的清理。调用方仍由原画布组件接收粘贴请求。[画布入口](/Users/xiaomei/Documents/projects/dataease/core/core-frontend/src/views/chart/components/views/index.vue)、[协调器](/Users/xiaomei/Documents/projects/dataease/core/core-frontend/src/custom-component/filter-copy/mvp-filter-paste-coordinator.ts) |
| 仓库与变更定位 | DataEase 当前 HEAD 为 b7edf94903f4b26d5124294ee51febb5ca1135a5，改动未提交。S049 原基线到当前生产的22路径完整差异为3688行，当前全部2334生产源有固定归档。[完整差异](production-map-refresh-repair-output-r001/candidate-full-r008.diff)、[生产清单](production-map-refresh-repair-output-r001/production-source-manifest-r008.json) |
| 验证证据 | r007 原733轨迹完整运行及独立重算属于该版本证据。r008 只改一个地图组件，其余2333源由 r002 比对后复用原结论。第二轮正常54的最终结果及本轮独立结论待绑定。[r007 运行读回](production-full-r007-r001/root-readback-r001.json)、[独立 r002 任务](implementation-delta-review-package-r002/prompt.md) |
| 原始目标影响 | 对应 CR-05 的发布事务和 CR-13 的局部协调职责，承接 QAC04/06/08 在本 Session 的责任。保存请求结算沿 S048 的接口，原延期模块保持既有接线边界。[完成合同](../completion-contract.json) |
| 未覆盖边界 | 当前观察涉及真实 Vue/Pinia 和显式请求、SDK、DOM seam，完整浏览器交互、服务端保存重开及真实权限仍须按 S053 和原延期职责对账。 |
| 独立性与验收 | r007 完整审查对 CR-13 有有界支持，CR-05 当时受 F01 阻断。本轮 r002 四件与最终状态绑定未齐，当前保留候选处置。 |

## 资源逐项清理与普通地图刷新

| 字段 | 本项内容 |
| --- | --- |
| 模块与前后行为 | 原逐项清理遇异常可能中断后续职责，晚到地图 draw 与两个 timer 未统一退役。现用清理 scope 逐登记尝试，保留首错与 vendor 进入标记，明确 API 已返回、SDK 内部未知和有限重试。地图入口推进刷新代次，取消两个 timer，晚到结果按实际 Scene/Plot 身份处理，旧 callback 与 loading 通知受资格检查。[清理实现](/Users/xiaomei/Documents/projects/dataease/core/core-frontend/src/custom-component/filter-copy/mvp-filter-paste-cleanup.ts)、[地图组件](/Users/xiaomei/Documents/projects/dataease/core/core-frontend/src/views/chart/components/views/components/ChartComponentG2Plot.vue) |
| 仓库与变更定位 | r007 到 r008 仅一个生产路径变化，最小差异319行。S2、图片、富文本、G2 adapter 等同 family 在完整 S049 差异中保留。[r008 最小差异](production-map-refresh-repair-output-r001/map-refresh-repair-r001.diff)、[完整候选](production-map-refresh-repair-output-r001/candidate-files.json) |
| 验证证据 | 同一地图 r003 测试对 r007 的原317条通过，补充35中27条行为失败，另14控制中8条失败，执行错误0。r008 原317、补充35、14控制全通过。独立 r002 已另跑35和14控制，终态报告待本轮完整输入齐备。[地图运行](production-map-refresh-repair-output-r001/results.json)、[F01 原独立反例](validation-implementation-r001/findings-r001.json) |
| 原始目标影响 | 对应 CR-07 与 CR-05、QAC04/08。F01 属已有地图刷新链路的原合同问题，修复和补充反例沿原义务承担，原733/147分母保持。 |
| 未覆盖边界 | SDK 调用正常返回只支持该 API 证据层，SDK 内部完整释放尚无证明。跨 G2 补充控制使用显式空返回端口，真实 G2 由原 renderer/component 回归提供。 |
| 独立性与验收 | r007 F01 已独立复现。r008 的最终独立处置与 Session 收尾绑定待 r002 及最终状态核验，Builder 绿测单独保留。 |

## 身份通知与能力声明

| 字段 | 本项内容 |
| --- | --- |
| 模块与前后行为 | 原订阅通知逐 listener 调用，单个异常可能影响后续失效与清理。现隔离每个订阅者异常，并集中相同 MVP 能力规则，保留 renderer 分派和 metadata 的各自职责。[复制状态](/Users/xiaomei/Documents/projects/dataease/core/core-frontend/src/custom-component/filter-copy/mvp-chart-filter-copy.ts)、[能力规则](/Users/xiaomei/Documents/projects/dataease/core/core-frontend/src/custom-component/filter-copy/mvp-filter-paste-capability.ts) |
| 仓库与变更定位 | 位于 r008 完整22路径差异内，当前普通地图单路径增量以外的代码沿固定 r007 基线。完整内容按生产归档和累计工作区 patch 重建。 |
| 验证证据 | 原通知异常、identity clear/switch、DEV 五分支及 source 接线约束已有 r007 独立有界支持。本轮正常完整回归和 r002 继续核当前版本的有效性。[r007 独立报告](validation-implementation-r001/review-r001.md)、[source 约束职责](source-constraint-role-clarification-r001.md) |
| 原始目标影响 | 对应 CR-11、CR-13，保持 DEV 权限桩 MVP 和 S041–S046 的原职责。 |
| 未覆盖边界 | 五条延期模块未接线的结论由当前 source/diff 独立核查支持，Node 退出0自身无法证明该约束。真实权限允许/拒绝和身份后端传播沿原延期及 S053 对账。 |
| 独立性与验收 | CR-11、CR-13 在 r007 已有有界支持，当前最终状态仍待 r002 重新绑定。 |

## 测试接线与原断言演进

| 字段 | 本项内容 |
| --- | --- |
| 模块与前后行为 | 原 G2 oracle 的八条既有断言需要按已批准 F03 政策演进，C2 旧测试仍寻找 chart.destroy 和旧 role。现保留真实 callback、接收者、参数、返回和错误对象，用真实 owner/scope 及报告读取观察当前实现，注入位于实际 vendor 进入之前。[正式 oracle 交接](legacy-oracle-adapter-output-r001/handoff.md)、[C2 交接](test-c2-r008-adapter-output-r001/handoff.md) |
| 仓库与变更定位 | 正式包固定五源码，C2 固定完整14测试且仅三文件变化，地图测试只改当前维护入口。所有原 cases/fixtures/registry/clock 和历史结果保留。 |
| 验证证据 | 正式五入口有界通过，138项实际有效变异被拒绝。C2 family90、原入口86映射、U0224、harness8及 SDK 职责24通过，3组真实 callback 和12负控通过。正常54首轮52通过、两入口失败的原件保留，第二轮完整运行待终态。[正式结果](legacy-oracle-adapter-output-r001/results.json)、[C2 最终六入口](test-c2-r008-adapter-output-r001/final-r001/results.json)、[首轮正常结果](normal-default54-r008-r001/results.json) |
| 原始目标影响 | 为 CR-05/07/11/13 提供当前真实接线的回归证据，原89 case、733 trace、147 slot、51 fixture保持。各计数均按其自身集合解释。 |
| 未覆盖边界 | AST 提取和显式 SDK/DOM seam 的局部运行层级保持，真实浏览器完整产品链路仍按后续合同承担。完整 lint 的旧 formatter/empty method 遗留按正式候选记录。 |
| 独立性与验收 | r002 独立核验已在进行，当前仍候选。component18、其它helper15与资源28的无源计数分别更正为6主8supplement及嵌套情境、其它19、原SDK职责24，具名义务继续保留。 |

## 固定对象与后续绑定

[累计源码快照](review-source-snapshot-r001/manifest.json)给出 HEAD 基线、45个 tracked 变化、45个 untracked 新文件、完整 tracked patch 和 untracked 原文归档。它包含 S047/S048/S049 累计工作区及当前 BDD，S049 专属增量按各 lane 的固定基线差异定位。Dashboard 状态另在实际收尾前后冻结。其它任务的 `.codex/skills` 改动单列排除。

正常运行对象由七个按顺序叠加的归档及额外只读 policy 输入完整重建，实际来源与依赖入口已冻结。未执行提交、推送、依赖安装或升级。

本文件当前为实现变更候选记录。正常54终态、本轮独立结论和实际收尾状态完成后，使用追加绑定文件记录新的证据身份，旧候选与失败原件保留。后续 S050–S053 原义务按固定顺序继续，整个 Goal 的完成还需全部24项处置及最终独立审查支持。
