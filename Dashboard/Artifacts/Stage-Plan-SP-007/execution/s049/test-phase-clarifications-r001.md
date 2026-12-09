# S049 测试阶段协作澄清

## 只读Git追溯

启动Goal与AGENTS要求检查status、ls-files、check-ignore、rev-parse、diff和show等只读来源。本阶段准入context的具体禁项为暂存、提交、切换分支、推送、发布等状态变更。任务卡中的“Git”简写按这些具体禁项解释，保留现有只读追溯。

## 共享renderer工厂

资源lane在已有resource-harness.mjs写域内新增createRendererHarness兼容export，精确参数/返回与deferMount见test-resource-builder-output-r001/factory-interface-proposal.md。主lane只读导入，runResourceTrace/runC2Trace原契约及冻结设计输入继续作为兼容核对条件。该增补属于当前测试实现协作。

SDK envelope所需补充字段必须有封闭清单和默认来源，保留已冻结fixture给定值。实际完整prepare输入、补充键、源码和SHA纳入测试派生输入及RED冻结，缺字段/错误注入的负例不得被补充逻辑覆盖。独立RED核对同时检查这些实际输入，原fixture摘要与实际执行身份共同追溯。

## 三个非交叉Builder子域

主lane维护registry、真实Store/wrapper/通知/renderer连接、主聚合与类型。资源lane维护resource-harness、resource-traces和c2-current。runner lane维护8个runner/replay/旧c2桥及README路径。各lane单独交候选与副作用/清理证据，主lane汇总733轨迹，独立Validation随后核对可信RED。当前测试阶段生产源码保持其未修基线，后续生产写入采用另行匹配准入。

## 已排除的工具显示疑点

root曾把工具JSON返回中的转义误读为registry源码双反斜线。主Builder已两次实际loadRegistry返回733，真实换行实现有效，该初步修改建议已撤回。此项作为读回反证保留，装载失败仍按execution_error处理。
