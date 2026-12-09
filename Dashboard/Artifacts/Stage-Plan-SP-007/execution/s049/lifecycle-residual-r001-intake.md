# r004 生命周期残余的独立增量核查

本轮保持原 CR05/07/11/13、24CR、11QAC、七Session 与 10/24、QAC02 关闭集合。原架构和预审历史继续，当前只核已冻结 r004 与最终测试 r009 的实际实现和生命周期残余。主任务已核对完整2334生产源、14测试与工作区一致，以及两包最终输出摘要。上轮为 progress，已有新候选、实际回归、独立反例与新增观察纠错，本轮继续实际工作。

固定生产归档为 production-residual-repair-output-r001/production-candidate-source-r004.tar.gz，SHA `1c09b6dfe9a37dc497d7b18c35f81d24404aa763ed89d7e96ab7fb0ef0cf366e`。测试为 observer-repair-output-r001/observer-repair-tests-r009.tar.gz，SHA `bed50a4b0b2031f7db54c501e1452946af935dabe4263d474ea4a7b71ad23941`。旧 r003 等原件继续保留。

独立核四类事项。首先核上轮 renderer 私有补偿、同步 watcher、候选失活与 picture 等修复的实际效果，复用原四条反例，并检查原外写/新owner保护。其次核 receiver 两序列的原注销回调身份、字段留存与首错后其它handle是否继续。再次核 Thin race-timer/render-error-reject 四序列是否真为同一资源尝试，区分后继timer与null optional no-op，核真实 first-party 调用前故障和原F03预算/报告。最后核 G2 owned/legacy 的 g2Timer、首次map500ms的mapTimer字段残余，区分取消完成、活动字段句柄与浏览器内存结论。

根据实际运行与原F03给出成立性、源码首因、同类扩散清单与最小实施方向。追加核原wrapper、Thin各自其它资源职责是否仍有同根缺口，保持原147slot与公共API兼容责任。不能由外层handle报告代答Thin本地timer/reject的释放，不能由不同scope或同名字符串代答相同资源身份。原Thin错误累计与undefined相等误判均已留历史，当前判断须读取最终r009具名证据。

允许在自有隔离树运行有界原轨迹和最小实际回调控制，生产/测试/合同/旧证据/状态只读，仅validation-lifecycle-residual-r001与自有tmp可写。完整733由root已启动在固定r004+r009树中运行，若其结果在本轮完成前可得，按conditional read记录准确版本、实际结果与未闭义务。当前核查无需等待或重复长733，不能提前签完整Validation或关闭状态。

输出review、findings、case-decisions、read-manifest四件。报告支持、反证、unknown与实际层级，列原缺口及有条件修复准入预测。只有原合同内已支持的残余才作为当前修复输入，额外hardening保持后续建议。四件齐后停写，root继续生产修复、完整回归、独立最终核对和Dashboard。
