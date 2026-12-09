# S049 粘贴发布与资源清理案例说明

本卡把 S049 的维护案例映射为用户操作与工程兼容情境。当前生产固定为 r008，地图维护测试为 r003，G2 oracle 维护测试为 final-r002，C2 组件报告观察修复为新的 final-r001（c380710 完整14测试）。正常54第二轮全部通过，独立 r002 仍发现旧 C2 观察漏检组件祖先报告。修后同一真实坏实现被明确拒绝、健康实现通过，第三轮正常54已54/54通过，独立r003已支持当前实现与测试，S049实际收尾按Dashboard记录，最终状态独立核验接续。

原范围保留 24 项 CR、11 项 QAC 和七个 Session。S049 负责 CR-05、CR-07、CR-11、CR-13，贡献 QAC-04、QAC-06、QAC-08 的对应部分。S050 和 S053 继续承担各自责任。来源为[原设计](/Users/xiaomei/Documents/projects/dataease/Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/design-r002.md)、[设计增量](/Users/xiaomei/Documents/projects/dataease/Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/design-r003.md)、[原 89 案例与 733 轨迹](/Users/xiaomei/Documents/projects/dataease/Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/cases-r005.json)、[地图补充合同](/Users/xiaomei/Documents/projects/dataease/Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/map-refresh-cases-r001.json)和[当前 G2 oracle](/Users/xiaomei/Documents/projects/dataease/Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/legacy-policy-candidate-r003.json)。

## 准备失败时保留原目标

**给定**用户在已启用 DEV 权限桩的同页编辑会话中复制了过滤条件，目标图表当前可用。

**当**目标查询、候选数据克隆、组件挂载、渲染准备或 metadata 读取失败。

**那么**原目标的过滤、画面所属状态与历史保持一致，请求得到一次明确结算。准备时已经发出的合法查询按实际记录，准备失败产生的候选资源进入退役。

映射覆盖 `S049-PREP-*`、`S049-OWNER-*` 和 `S049-POSITIVE-*`。其中 G2、L7、L7Plot、S2、指标、富文本及静态或查询图片组分别保留原支持范围。

## 采用中途失败时恢复自己写入的状态

**给定**候选已经准备完成，系统开始向真实 Store、owner、快照及当前组件发布同一次粘贴。

**当**某个同步写点在生效前或生效后抛错。

**那么**系统识别实际已生效的写入并执行补偿。仍属于这次操作的状态恢复到采用前，外部编辑、同键 ABA 写入、保存确认事实与后继 owner 的状态保留。存在恢复失败或持久字段残余时，结果明确记录恢复失败及未保存状态。

映射覆盖 `S049-ADOPT-W01` 至 `S049-ADOPT-W22`、`S049-U01` 及其冻结子轨迹。保存事实和本地文档补偿使用各自原资格，沿 S048 已有契约接续。

## 采用成功后继续完成旧资源清理

**给定**新候选已经完成采用，当前画布及 Store 已指向新对象。

**当**旧节点清理、事件接收者或诊断反馈发生异常。

**那么**粘贴成功保持一次结算，清理与通知继续按职责完成，失败具有脱敏记录。旧操作、旧节点或迟到回调不能改变后继当前对象。

映射覆盖 `S049-POST-ADOPT-ERRORS`、`S049-LIFECYCLE-*`、`S049-NOTIFY-*` 及 `S049-RECEIVER-HANDLE`。

## 清理失败时逐项结算资源

**给定**图表登记了定时器、监听、observer、renderer、editor 或 SDK 实例。

**当**用户取消、切换目标、切换类型、连续粘贴或卸载组件，某项清理又发生异常。

**那么**其余资源仍进入各自清理路径，重复销毁继续使用原资源身份。明确调用前失败的第一方职责保留首错并使用最多两次的原预算。SDK 已经进入后抛错时保留 `partial_unknown`，该项进入次数保持一次。

报告中的 `api_returned` 表示 API 返回，`partial_unknown` 表示进入后结果未知，`exhausted` 表示有限尝试结束，`unconfirmed_async` 表示异步释放尚未确认。证据按这些实际类别保留。

映射覆盖 `S049-RESOURCE-*`、`S049-PICTURE-FINISH`、`S049-U02` 和 `S049-REGRESSION-RESOURCE-HISTORY`。原 147 个资源槽逐原 trace 保留。receiver 使用真实 mitt，Thin 按本次 prepare 的结算与 timer 分别观察，SDK、DOM 及完整浏览器的观察层分别记录。

## 地图刷新跨越取消或后继时保持所属关系

**给定**地图完成 prepare 并采用，随后发生普通刷新或 resize。

**当**刷新 timer 还未执行就退役，真实 draw 已进入但结果晚到，或者同组件第二次刷新先完成。

**那么**过期代次失去发布资格，晚到新资源进入实际清理，旧 callback、loading 通知与实例引用保持后继隔离。共享同一 Scene 的 wrapper 按底层真实 owner 处理，当前 Scene 保持有效，已退役 Scene 的 SDK 清理保持一次。空返回单列结算。

[独立 F01 反例](/Users/xiaomei/Documents/projects/dataease/Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/validation-implementation-r001/review-r001.md)覆盖三个窗口，共 18 个观察序列。[补充合同](/Users/xiaomei/Documents/projects/dataease/Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/map-refresh-cases-r001.json)冻结七个 fixture 的 35 个身份，pending 和晚到窗口分别覆盖 handle-only、unmount-only，后继先完成单列。当前维护入口还具有 14 个正常刷新、共享 Scene、空结果、跨 library、诊断和释放故障控制。

[地图同快照 RED/GREEN](/Users/xiaomei/Documents/projects/dataease/Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/production-map-refresh-repair-output-r001/results.json)记录原 317 条始终保留，r007 的补充 35 条有 27 条行为失败，r008 的原 317、补充 35 和 14 控制均有候选运行通过证据。跨 G2 控制使用明确空返回端口，真实 G2 的其余行为由对应 renderer/component 回归贡献。

## 旧 handle 的 metadata 绑定自己的生命周期

**给定**某次准备已经返回 handle。

**当**该 handle 退役、组件卸载、原 current 资格失效，或者后继准备完成。

**那么**旧 handle 继续按自己的资格拒绝采用 metadata。准备实例仍有效且 bridge 仍持有它时，active handle 在原请求结算后继续按原 wrapper 的 activeKey、node 和卸载资格读取同一 metadata 对象。普通重绘结束 strict 桥后，原 bridge 失活检查拒绝旧准备 metadata。

地图取消沿原 `paste_map_cancelled`，G2 失活沿既有 `paste_cancelled`。已知地图 error/destroy 的拒绝检查保持。来源为[独立 metadata 核查](/Users/xiaomei/Documents/projects/dataease/Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/validation-metadata-invalidation-r001/review-r001.md)及[修复映射](/Users/xiaomei/Documents/projects/dataease/Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/production-metadata-repair-output-r001/handoff.md)。

## 身份失效与订阅者异常隔离

**给定**剪贴板、观察者或接收者有多位订阅者，其中一个会抛错。

**当**身份失效、登出、登记或注销接收者。

**那么**本次订阅快照逐项得到处理，身份状态先失效，登出剩余清理继续执行。重入与旧注销闭包保持原 registration 身份，后继登记保留。

映射覆盖 `S049-IDENTITY-CLEAR`、`S049-IDENTITY-SWITCH`、`S049-NOTIFY-*` 及 receiver 轨迹。DEV、flag、unknown、deny 和 all-allow 五分支按[原 source 约束](/Users/xiaomei/Documents/projects/dataease/Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/source-constraint-role-clarification-r001.md)保留真实权限与延期模块的边界。r007 的五项接线已有[独立源码支持](/Users/xiaomei/Documents/projects/dataease/Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/validation-implementation-r001/review-r001.md)，r008 由窄 Delta 重新绑定。

## G2 维护接口与重入登记的兼容

原公开 scope 保持实例身份，remove、replace、dispose 的 Error 数组及主 Error/cause 通道保持。每次真实 registration 拥有自己的预算，同函数、同 key 或同 Error 的新登记继续单列。

[正式适配候选](/Users/xiaomei/Documents/projects/dataease/Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/legacy-oracle-adapter-output-r001/handoff.md)执行原 helper 23 条、reentrant 10 条、component 六个主 case、八个补充检查及全部原子情境。helper 为四条演进加十九条其余，reentrant 为四条演进加六条其余。原 callback、this、参数、返回值与逐 attempt throw/catch 引用有单独控制，138 项有效变异按其实际层级记录。

HV003 保留八个 registration、七项 nested 完成返回、五批 raw 通知及固定 phase。原连续两次 dispose 之间的同步关系保持，后续有界 drain 还要求实际 terminal、queued 和 retained 状态满足。当前组件测试默认 `mode=red` 的历史标签保留，报告中的实际 `green_rule_satisfied` 与退出码分别读取。

## 正常入口与证据边界

正常回归入口为 `npm run test:quality`，类型、harness 与 runner 维护检查沿现有脚本执行。当前固定组合的 54 个入口、733 条轨迹、147 个槽及地图补充检查分别报告；病例、轨迹、资源槽、子情境与入口维持各自计数。修前组合的[第二轮正常入口结果](/Users/xiaomei/Documents/projects/dataease/Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/normal-default54-r008-r002/results.json)为54/54通过，原独立漏检反例保持。修后组合见[第三轮正常入口输入](/Users/xiaomei/Documents/projects/dataease/Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/normal-default54-r008-r003/input.json)，实际结果为54/54通过，原733轨迹全部valid/ok/pass。

本仓库当前提供这些阅读卡，自动 BDD runner 与 case catalog 的能力仍待项目实际提供。原确定性 gate 与独立审查承担各自判定。真实 Pinia、SFC、生产 AST 与具名 API/SDK/DOM seam 分别支持实际观察层。真实浏览器、服务器保存重开、完整 SDK 内部释放、真实权限及 DEV49 最终对账继续由对应 Session 与 S053 承担。

## 组件报告遗漏的真实反例

当普通地图 draw 返回后发生卸载或handle退役，SDK清理报告必须沿同一原reader进入组件汇总。独立隔离副本只删除组件吸收mapRefreshReports的语句，旧测试仍把低层timer与SDK报告当作完整组件报告，给出通过。修后观察要求唯一非空组件祖先链、真实reader吸收和对应报告索引，该同一坏实现明确返回MAP_COMPONENT_ANCESTRY_MISSING且行为未观察，健康实现继续通过。[同一真实坏实现对照](/Users/xiaomei/Documents/projects/dataease/Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/test-c2-component-report-repair-output-r001/counterexample-comparison-r001.json)

该反例归入原CR-07/QAC-08，原89 case、733 trace、147 slot、51 fixture保持。新增12字段控制分别约束边集合、组件祖先、reader吸收和报告来源，实际坏变异与字段变异按各自证据层记录。[当前测试修复交接](/Users/xiaomei/Documents/projects/dataease/Dashboard/Artifacts/Stage-Plan-SP-007/execution/s049/test-c2-component-report-repair-output-r001/handoff.md)
