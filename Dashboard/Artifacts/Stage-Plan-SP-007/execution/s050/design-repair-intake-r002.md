# S050 首轮预审后的设计修订入口

本轮沿用户已核实的执行授权推进，同一 S050 设计身份的第一轮审查已用1/3。下一独立审查为第2轮 Delta，预算不因文件版本改变。原24 CR、11 QAC、7 Session、14/24处置及QAC02/04保持。

## 修订范围

以 pre-review-r001.md、pre-review-findings-r001.json 和自有探针索引为依据，逐项独立核对F01–F05。保留原235个稳定身份和全部r001字节，r002记录具体演进及理由。原生产与已有测试只读。

- F01 保持无设计默认值、有运行选择A、枚举飞行中选C的原意。bootstrap后用真实pick A建立选值，明确refresh捕获时点，模型缺键投影对应。通过隔离真实SFC/model重放再冻结。
- F02 仅为两条dataset-filter-change身份配置实际上游节点和q1目标，事件更改上游。冻结旧、新完整filter字面值，先证明请求输入确实改变，再验证晚到成功/失败屏障。
- F03 共同core明确全condition/node数组按基础输入、字段、形态、plan、directory分阶段校验。添加跨condition及condition/node多故障案例，覆盖各相邻阶段和后续plan/directory优先级，使用独立稳定身份。增加三个模式整体空source/plan/directory的合法正例及输入/输出独立性。逐condition非空限制维持原合同。
- F04 摘要字段明确raw_bytes与canonical_json，工具和调用方按各自实际消费规则核算。
- F05 为12条unsupported轨迹给出真实legacy请求、选择及展示的具体投影和合法副作用，避免用泛化描述代替可判定oracle。

## 交付和验证

只写design-r002.md、cases-r002.json、source-trace-r002.json及design-output-r002目录。可复制自有r001 probe到r002后修改，保全r001。最小可信probe覆盖F01/F02/F03及修订影响，检查执行正常、目标语义与清理。回归原159函数、4集成、共享SFC/model及两单侧坏变异的代表结果，避免重复长733矩阵。所有新增兼容案例必须有完整可执行输入/expected/来源和身份。提供r001到r002映射、同类检查与交付摘要，引用原源码前像而不无效复制大量证据。

交齐即停写。root将派发第2轮集中Delta独立预审。当前没有Builder准入，不以本轮设计输入错误增加CR分母或宣称生产缺陷。
