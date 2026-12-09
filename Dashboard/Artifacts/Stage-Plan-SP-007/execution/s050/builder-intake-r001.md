# S050 Builder 候选实现入口

本件仅准备后续实现范围。必须先接收独立第2轮预审结论并由root签发匹配准入，随后通过已验证任务卡派发。原24/11/7与14/24、QAC02/04状态保持，独立Design通过不关闭原发现。

## 实现范围

按design-r002.md、cases-r002.json及source-trace-r002.json，负责CR08/09/10/12/16与QAC05/06贡献。写域采用Design建议的7个生产路径、3个新增质量入口目录和6个维护文件，另有自有builder-output-r001。原wrapper公开名称、类型和错误union保留，共同core按完整数组逐阶段执行，模式差异明确。JSON工具只消费既有入口验证后的数据。逐condition非空和整体空转换分别遵守冻结案例。

Select、纯模型、session、dvMain、QueryConditionConfiguration、S049源与旧测试默认只读。若可信正式轨迹证明当前合同违约，先提供具体contract/execution/behavior与反例，root匹配扩充准入后再改。不得以修改冻结expected取得GREEN。r001/r002全部设计、case、fixture、probe和旧运行证据均为写排除。

## 分切片交付与验证

先共同JSON数据工具及carrier/target，随后三模式共同流程和wrapper，再真实SFC/独立模型60轨迹与5控制、类型正反例，最后维护registry、空树replay与说明。冻结的原159函数、55兼容、4集成、7工具、60异步轨迹和5控制身份全部保留。兼容阶段坏变异也须实际被目标断言拒绝。真实旧fixture入口按原身份重跑。

维护默认从54追加至57，并保留旧52/53/54版本身份、56来源、S049限额及失败传播。空树重放复制实际冻结字节并检查摘要。新增mock严格声明，内部业务模块真实解析，未知import立即失败。finally恢复全局descriptor、卸载、销毁定时器并删除独立tmp；编译/导入/路径失败与语义RED分开记录。类型反例只有目标约束非法，合法正例同时通过。

Builder先完成定向验证及维护入口验证，不重复运行S049长733矩阵。完整默认57及长矩阵由root在实现候选固定后统一运行，再交独立Validation。输出真实argv、退出、逐case结果、源/fixture摘要、前后写域、实际diff与未覆盖原因。可用已有依赖，不安装升级、不启动服务、不访问业务库、不执行Git写操作。

原件保全见builder-before-r001/manifest.json。Builder交付自有handoff.md、results.json及candidate-manifest.json，含实际源码/测试字节和回归结果绑定，停写待独立Validation。Builder自报只形成候选，Goal维持active。
