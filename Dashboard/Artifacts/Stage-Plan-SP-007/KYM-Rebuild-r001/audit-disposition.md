# 默认布局告警的人工处置

最新机器结果来自[goal-rebuild-r005审计](../../../../.kym-tco/dataease-quality-remediation/reports/goal-rebuild-r005/audit.json)及[包结果](../../../../.kym-tco/dataease-quality-remediation/reports/goal-rebuild-r005/package-manifest.json)。0项error、93项warning，其中84项resolution_required；完整包仍阻断。本说明不修改原结果、不豁免工具Gate、不等于独立最终审查。

| 告警 | 数量 | 人工判断与本轮处理 |
|---|---:|---|
| Business Rules似TCO结构 | 52 | 对应26个M及26个TSP；用户本轮明确要求此阅读组织。保留，不生成Coverage，不把层级当运行证据。 |
| Scope含否定边界 | 25 | 主要是切片完成条件与声明上限；保留在其具体目标下，避免将共享边界错误展示成新增功能。 |
| Business Rules疑似交付物清单 | 6 | 输入、Scope或Purpose中涉及runner/证据包/成熟工具，正文同时给独立输入、结果与行为；不以文件存在当功能实现。 |
| Naming疑似规则 | 1 | term_tp是在解释本轮Target Profile的含义；不是产品运行规则，不机械移入Business Rules。 |
| Schedule时间语义提示 | 5 | 节点已位于具体阶段、暂停或未来优先级下，正文表达历史/未来顺序；不为消除关键词提示编日期。 |
| Standards类型提示 | 4 | 表达公共契约兼容、证据分类、工具复用和候选权限的项目约束。保留并接受独立语义复核。 |

以上解释针对本轮人工阅读候选；完整CLI包仍未就绪。已消除真正的原要求半句、历史数量漂移、局部问题归属遗漏和目标要求来源扩写错误。未来若要兼容默认工具包，需要另行决定如何保留用户阅读结构并满足默认布局，不能偷偷删除用户要求或改发行版。
