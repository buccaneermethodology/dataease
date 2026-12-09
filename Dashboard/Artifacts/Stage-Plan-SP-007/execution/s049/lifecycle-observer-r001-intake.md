# receiver 与 Thin 本地清理的实际观察适配

本轮沿原24CR/11QAC、89case/733trace/147slot/51fixture和五测试写域，基线为已冻结 observer-repair-output-r001 五件及最终r009快照 `bed50a4b0b2031f7db54c501e1452946af935dabe4263d474ea4a7b71ad23941`。生产 r004 原报告、原Thin target计数纠正、全部旧失败与来源边界保持。原架构审查预算与10/24、QAC02关闭集合保持。

新生产lane按 production-lifecycle-repair-package-r002 修复 receiver、Thin 本地timer/reject及G2/map活动字段。先扩读其实际调用方与实现，保持测试写域，适配原同身份资源入口和报告。生产尚在演进时只能准备接线，正式运行使用已冻结完整 r004 或后续完整 r005及精确测试快照，不能拼在途源求绿。每个过程快照与运行来源分列。

receiver 报告须观察原注销闭包、同一 listener 登记、活动字段、局部scope/实际off、其它handle进入和后继新登记。根因修复将使 registered/off 顺序一致，需在真实函数体和已安装mitt上核注销前一次/持续故障、已生效后的异常、旧callback不误注销后继。原public返回的void仍兼容，测试不得要求为了观察新增产品API。

Thin 每次prepare新增本地scope后，timer/reject各按原target身份观察。记录同prepare的其它职责、原callback首错留存、有限最终轮、活动集合与终态引用、error/finally/unmount/late-ready顺序。对旧target的比较继续排除后继timer及null optional no-op，不能把handle retirement报告合并冒充本地职责完成。真实生产作用域可由测试侧只读reader或原cleanup transition钩子观测，副作用、this/参数/返回/异常、原表达式和顺序保持。

独立已指出首次map500ms的报告混用。原cleanup_report_observation选择首次返回的attempt1/retryable_failed/terminal=false，实际同一scope已attempt2/released，targetRetention、scope_reports及已销毁Timeout都显示最终状态。先定位同一scope及target，分列首次返回快照与终态只读scope观察，各自带来源和时点。不能以无关scope/同名item/最大attempt升级结果，也不能把旧快照当当前未终结。原字段残余失败继续保留至生产真实修复后。

维护 five paths 为 resource-harness、resource-traces、observation-evidence、wrapper-traces、README。其它九测试、Runner、clock、ERBE、registry、fixture、所有生产/SDK、旧输出只读。新输出为 lifecycle-observer-output-r001，需包含写前/后逐14测试摘要、原件可得性、最小diff、过程与最终归档和五件。未知import立即失败，临时树/组件/全局状态统一清理，不能修改原expected、ID、事件合同或缩分母。

可在完整冻结生产与精确本轮测试快照隔离运行原receiver/Thin/G2-map及受影响资源family有界场景，保留所有执行错误/行为失败/缺证。root完整733已在旧r004/r009固定树运行，当前不默认重复长733。新生产 r005冻结后先验证正常入口和资源故障命中，再扩原family，避免把新body接线错误误判生产。最终147索引按实际版本更新，历史跨版本索引不当同源全部通过。

独立lifecycle报告就绪后作为conditional evidence_gap扩读，其中支持、反证与边界须分别处理。交五件、完整14测试最终快照和读回后停写，root负责完整同源运行、独立最终审查与Dashboard。当前没有安装升级、服务/业务库或Git写操作，也不关闭CR/QAC/Session/Goal。
