# S049 主测试构建 partial 交接

本轮按父 Agent 指令保存部分测试候选并释放执行槽。当前输入为 design-r003、cases-r004、source-trace-r004 与 materialize-r004，保留 89 个案例、733 条轨迹、50 个 fixture、147 个资源槽。r005 尚待独立核对及新卡准入，当前代码继续绑定 r004。

## 已落地内容

- registry 对冻结输入、原物化器、派生 fixtures、逐轨迹身份与 S048 最终 39/184 读回作摘要绑定。
- harness 将真实 Vue、Pinia、dvMain、snapshot、user、clipboard、receiver、canvasUtils、wrapper 与 Thin 接到同一运行环境。实际 renderer SFC 进入 Thin 的 prepare、onErrorCaptured 与卸载链，SDK 工厂提供封闭外部依赖。
- wrapper 轨迹保留原算法和 W01–W22 表达式语义，以真实 Store 和 owner/save 事实读回执行准备、采用、失败、生命周期与 owner 交错。
- 通知轨迹执行真实 clipboard、receiver、身份 observer 与 user.clear。隔离控制覆盖请求、Store、snapshot 污染和清理，逐轨迹独立子进程约束多案例运行。
- 主入口提供严格参数检查、run_id、测试源码指纹、逐行身份及初末读集核对。完整选择包含 86 条 C2 依赖时，summary 保留自身 ID，延后聚合同一 run 的实际 86 行。独立 summary 走 current C2 CLI。
- 类型案例面向设计中的 PasteAdoptionOutcome，当前生产类型模块缺失，六条轨迹分类为 type_structure_gap，行为为 not_observed。

## 实测证据

- `main-subset-r001/results.json` 保留 262 条主域诊断原件，共 95 pass、157 业务 RED、6 结构缺口、4 执行错误，原件未改写。实际耗时约 384.8 秒，结果文件 44,372,257 字节。
- `driver-repair-readback-r001/results.json` 独立记录上述四个执行错误的驱动修复后重跑。四条均 execution ok，仍分别观察到 1、1、1、2 项业务谓词违反。每条来自独立 run，不能补计为完整 262 或 733 的新分母。修前摘要取自既有稳定快照，未找到匹配修前原件，因此没有补造 before 源文件。
- `checks-main-r002/commands.json` 的 14 项命令全部匹配预期，包括七项语法、类型结构缺口预期退出、stdin/eval/file 导入与入口、未知轨迹、重复参数及定向 lint。symlink 控制保留在 r001。
- `c2-summary-controls-r001.json` 的 13 项聚合器机械控制通过，覆盖缺失、重复、未知、跨 run/source/registry/fixture、生产源码摘要分歧、执行错误传播与行为失败传播。输入为合成行，实际 C2 执行标记为 false。
- `s048-readback-r001/results.json` 通过真实 S048 子入口完成一条回归，退出 0，39 个案例与 184 个顶层子轨迹的逐案例 label 均匹配最终 compact 读回。实际耗时 23.19 秒，stdout 为 5,362,347 字节。
- `baseline-final-readback-r001.json` 对最初绑定的 2331 个前端 src 文件及 57 个冻结 refs 全量摘要读回，零变更、零增删。
- 既有 `timeouts-r002/results.json` 为 22 条通过，`harness-controls-r002` 为 8 条通过。并发及加载负控见 `concurrent-controls-r003`。同进程 20 轮清理与显式 GC 见 `loader-memory-r002.json`。

## 尚待完成

1. 经独立核对的新 r005 卡与准入落地后，切换 registry、原物化器绑定、派生 manifest、fixtures 数量及 README。Designer 报告候选为 51 个 fixtures，原有 50 值保留，89/733/147 分母维持。
2. 资源 Owner 补齐 current C2 CLI 的 run_id、registry/fixture/runner 摘要及逐行 fixture 身份后，验证独立 summary CLI 和同 run 86 条实际聚合。当前机械控制不能证明该集成行为。
3. 源稳定后执行正式完整 733，记录实际耗时及 stdout 字节。按实测调整新扩展入口 timeout/buffer，同时保留旧入口配置与原回归。
4. runner/replay 由独立 Owner 维护，核其输入包包含本次派生 fixtures、S048 compact 读回、新材料及传递依赖。进行最终候选独立核对。

## 声明上限与观察限制

当前为 partial 测试候选，完整 733 尚未执行。没有生产修复、浏览器、服务、业务数据库、Git 提交或发布。CR、QAC、S049 与 Goal 的状态由父 Agent 管理，本交接不提供关闭依据。

超时轨迹显式缩放时钟，记录原 deadline，S2 使用 0.1 倍，其余使用 0.01 倍，部分请求计时器上限为 1500ms。本轮结果不具备真实墙钟时序证明。

22 条 compensation-persistent 轨迹在完成前向 W22 后抛主错误，当前生产缺少恢复调用，因此二次恢复故障命中数为 0，读回为 not_reached_after_forward_failure_no_recovery_observed。RED 支持当前恢复缺口，恢复自身异常政策尚未实际观察。

候选文件与当前摘要见 `candidate-files.json`，主域新增文件的完整工作区差异见 `main-owned.patch`。源码快照为当前候选留档，用于后续增量比较。所有自检均属于 Builder 证据，待独立核对。
