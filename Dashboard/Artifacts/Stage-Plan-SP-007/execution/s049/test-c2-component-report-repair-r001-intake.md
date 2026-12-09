# C2组件报告祖先链的窄修复

独立r002发现S049-IMPL-r002-F01，durable finding为validation-implementation-r002/blocker-F01-r001.json。先核该finding的实际输入与反例，不依报告直接改码。当前生产r008的component合并语句存在，本次仅修测试观察质量。root正常54-r008-r002使用冻结旧测试正在运行，原结果保留。

## 原合同与写域

仅允许修改core/core-frontend/tests/quality/s049-paste-reliability/observation-evidence.mjs和必要的resource-harness.mjs，以及新test-c2-component-report-repair-output-r001。其余12测试含c2-current、全部生产r008、map r003、formal final-r002、原cases/fixtures/registry/clock/runner/旧output/Skill/状态只读。原89/733/147/51、24CR/11QAC/七Sessions和10/24/QAC02保持。本修复沿已有组件报告完整性义务，不改变oracle、适用性或产品范围。

## 修复与正反例

先保存写前完整14快照和保护引用。复放同一最小真实坏实现，在独立tmp精确删除唯一reports.push(...mapRefreshReports)，确认旧测试仍错误通过，保留可信修前观察。健康r008实际component父→refresh父→SDK child链为正例。

实际动态chart:map-refresh:<seq>:sdk职责必须具有非空且唯一的组件祖先链，并来自组件真实reports数组吸收的同一原reader。空ownership_edges、空component_parent_scope_identities、重复/多组件祖先、缺组件原reader吸收均不能给出已验证结论。不得用mapReader直接读取代替组件汇总报告或从expected回填actual。保留其它G2和strict map bridge合法scope路径及原SDK进入预算/首错Error身份/原callback接收者语义。修复实际source质量，不引入与当前合同无关的新框架。

新增反例必须包含上述真实生产单处坏变异的集成重放，健康时通过、坏变异明确observation_gap或非通过且原因精确对应祖先链缺失。另有空边、空组件集合、缺reader吸收/多祖先的字段最小控制，保原3真callback和12负控。临时生产坏变异仅写自有隔离树，不得修改live生产或原归档，必须finally清理。

## 验证与交付

用固定r008、map r003、formal final-r002和上一C2最终14快照95d001作为基础，叠加本次完整14快照。policy JSON d4faab仍按固定来源复制。最终C2 family90、原C2入口86映射、U0224、harness8、冻结SDK职责实际24及原/新增控制完整执行，保真实argv/exit/source读集/终于清理。每入口300秒、64MiB输出额度显式固定，未知import/loader歧义仍失败。仅现有依赖，不安装/服务/业务库/Git写操作。不重复长733，root后续正常54统一使用修后组合。

交五件handoff/results/baseline-bindings/candidate-files/finding-dispositions、完整当前14测试归档及清单、实际两路径diff、同一真实最小反例修前/修后、保护读回与final bindings。列原断言与非map合法路径保持依据、真实观察层和未覆盖范围。完成停写，独立r003 Delta和最终状态由root继续。r002完整审查四件不由本lane改写。
