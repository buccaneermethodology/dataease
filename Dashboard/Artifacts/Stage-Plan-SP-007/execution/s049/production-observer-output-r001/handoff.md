# S049 新生产接口的独立测试适配交接

## 原始范围和当前交付

本测试lane依据`SP007-S049-PRODUCTION-OBSERVER-r001`卡，在准入的14个测试路径内适配真实新模块、owner与资源释放接口。冻结范围保留89个case、733条trace、147个资源slot和51个fixture。生产源码由独立生产Builder维护。当前交付为测试适配候选，完整运行结论、源约束审查和状态关闭由主任务与独立Validation依据固定源码执行证据处理。

14个适配前原件及摘要保存在`baseline-bindings.json`和`baseline/`。逐文件前后摘要、保留原件与需要重新绑定的生产路径见`candidate-files.json`。原expected、ID、argv、fixture、registry、历史证据与Runner直接目录文件的机械核对详见`mechanical-final-r001.json`。

## 实际适配内容

- harness在同一真实Vue/Pinia bundle中加载cleanup、capability和coordinator模块，未知导入保持失败。wrapper按真实职责定位W01至W22的前向写入、journal补偿、metadata、owner token、保存事实和阶段结果。
- 前向故障仅在本次前向窗口触发。补偿故障独立计数。owner计数保留实际undefined普通调用、opaque token身份、消费前后ownDelta与外部无参mark。退役token及错误对象的负探针在主场景比较完成后的独立窗口执行。
- 根和owner替换时，原文档字段是否仍属本次与私有renderer指针各有观察。activeKey、node keys、候选dispose/卸载、当前根引用及指向已退役候选的指针进入同次证据。原restored联合画布字段、owner和保存事实求值。
- CleanupReport读取真实items、数字attempts、callEntered、completion、terminal与inProgress。G2原Error数组保留，结构报告从真实cleanupReport读取。回调代理保留this、参数、返回、原异常对象和cleanupReport方法。
- scope只读seam记录真实callback留存和queued/running。实际queueMicrotask调度单列。before-effect故障位于原enterVendor之前，首次失败与成功重试后的vendor进入保留为不同观察。多职责项无法唯一关联时继续保留未知。
- Carousel始终加载真实模块，真实cleanupForChart、owner比较、resize compare-and-cancel闭包均沿生产调用。G2重入分初次事件、旧scope自动最终轮与普通owner dispose。map晚到第一方回调沿真实CleanupCallback子scope观察首错留存和终态释放。
- 类型程序读取真实声明与type-only导入，六个合法阶段正例编译。负例为合法阶段字段的非法组合`{phase:'failed',restored:false}`。真实TS4.9.5只产生一个2322，AST放宽六个phase约束后该错误消失。
- 通知快照的receiver-unregister使用两个独立真实注销事件。U01双错误分离和补偿后ACK应用按真实条件窗口贡献。未触发序列保持原expected与未贡献状态。

## 明确的解释和观察边界

创建保存的迟到ACK按`ack-document-application-clarification-r001.md`记录文档应用轴。原冻结expected为none，实际API可能为identity_only。报告同时保存create/update、原targetId、真实ID绑定、dirty及当前文档前后见证。此解释需要独立Validation复核。

先前过程负例invalid_stage只证明非法阶段值受约束。最终候选已恢复原“混用阶段字段”的负例，先前类型日志继续保留。类型投影排除运行函数体，运行行为仍由实际执行承担。

147个slot在机械映射中均可定位源码入口。wrapper与thin renderer使用各自专用驱动。Carousel的selection RAF和background副作用当前聚合在tooltip-hide职责下，逐副作用的实际故障、其他项继续和引用释放仍需固定源码运行及独立核对。机械定位覆盖不提升为运行覆盖。

TinyMCE的API计数保留第一方cleanup与Editor框架生命周期入口。当前已知过程报告的rich:sdk为attempts=1、partial_unknown，而API总入口可能为2。真实Vue适配器通过TinyMCE manager移除editor，测试double直接调用editor.remove。已新增owner phase与调用深度观察，原违例继续保留，边界交由独立Validator核对。

## 已执行的机械自检

| 检查 | 实际结果 | 证据 |
| --- | --- | --- |
| 14个原件摘要与逐路径diff检查 | 通过 | mechanical-final-r001.json |
| 10个mjs Node解析 | 通过 | mechanical-final-r001.json |
| 10个mjs定向ESLint | 通过 | logs/lint-candidate-r008.stdout |
| 六阶段正例、混用负例和AST约束移除 | 通过 | logs/type-static-r004.stdout |
| 147slot源码入口机械映射 | 147项已定位 | slot-mapping-static-r002.json |
| 观察回调保真、重试历史和歧义负控 | 通过 | observer-mechanical-r001.json |
| 12个Runner直接目录文件及registry/fixtures/clock摘要 | 15项相同 | mechanical-final-r001.json |

定向ESLint先发现新适配代码的排版问题，已在准入文件内格式化并复验。

## 主任务的固定源码执行反馈

过程执行目录保留实际错误与原结果。`production-core-matrix-r002`绑定生产r002与测试r004，G2组因旧Carousel port缺少新方法而执行失败。该接线已在后续测试快照修正。FOREIGN和ACK条件观察随后继续修正，当前结果不能从旧快照直接迁移。

`production-resource-focused-r002`绑定生产r002与测试r005。REENTRANCY四条执行及运行均通过。U02共24条，G2四条尚因prepare未ready进入执行错误。当前候选已在真实catch入口观察原Error、cause、阶段和来源，供主任务进行最小normal定向诊断。l7plot正常场景已根据同报告唯一callEntered职责项补充作用域选择，其他职责的attempts仍来自真实报告。TinyMCE边界审查保持单独归因。

## 独立验证交接

主任务应将完整冻结生产源码和精确测试快照组合到隔离树，逐路径核对摘要后执行。需要重新绑定的生产路径在`candidate-files.json`列出，接口读取来源在`interface-map-r001.json`列出。生产owner修复后的残余状态字段与实际字段、错误、owner观察联合使用。

下一步包括G2未ready原错误诊断、147资源实际创建与释放矩阵、原历史C2与S048回归、完整733trace汇总，以及原源约束的独立source/diff/接线审查。deferred_modules_wired保持pending_independent_source_review。测试运行0仅表达对应运行范围，不能关闭CR、QAC、Session或Goal。

尚待观察的行为、模板/legacy/slider和vendor内部引用图保留在报告中。候选沿真实生产调用收集运行与恢复事实，完整原范围由冻结分母和逐项后续验证继续约束。

| 语言门字段 | 结果 |
| --- | --- |
| Closeout language verdict： | PASS，交接文本的中文说明与证据边界通过语言门检查 |
