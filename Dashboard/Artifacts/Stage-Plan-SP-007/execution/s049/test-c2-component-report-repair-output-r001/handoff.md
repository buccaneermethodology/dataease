# C2组件祖先报告观察的候选修复交接

## 修复与证据上限

本lane按 `test-c2-component-report-repair-package-r001` 卡片及准入执行，卡片摘要为 `248a3e1a860b494f69186a354887427db7d61bad6e836b0a58505cc46dc25fed`。仅修改 observation-evidence.mjs 和必要的 resource-harness.mjs 两测试文件。完整14测试快照中的另外12文件与写前逐字节相等。

最终快照位于 `final-r001/test-snapshot.tar.gz`，SHA-256为 `c380710607564ead2d9cb023d30ddfcdffaef1d206bc1ffc374d75cab31b13cf`。五件、两路径diff、原断言保全、同一真实反例、保护读回和最终bindings均已交付。

当前状态为候选，root继续修后正常54与独立r003 Delta Validation。原89 case、733 trace、147 slot、51 fixture、24CR、11QAC、七Session、10/24和QAC02关闭集合保持原范围和原状态。

## 先复现的真实问题

上一轮观察器在componentHistory为空时仍直接读取低层mapReader，把timer与SDK两项报告放入owner_reports。组件祖先集合为空也没有被拒绝。因此组件没有吸收普通map SDK报告时，原all_other_cleanup_attempted仍可能被判通过。

本lane先在独立临时树复放独立F01的同一最小坏实现，精确删除唯一 `reports.push(...mapRefreshReports)`。原生产摘要为 `a46fb97553373040382521f8d41a1101a946a4e7e598f7a5dbc9876b9899163f`，坏变异摘要为 `cc720a4d3deffe0ad5e9729af5c443bfb54f29854a546133ab18ae80a49f4be3`，与finding完全相同。

| 同一原trace | 实际退出 | 实际结果 |
| --- | --- | --- |
| 修前测试加坏生产单处变异 | 0 | execution ok、behavior pass，组件祖先为空但其它职责被判已尝试 |
| 修后测试加相同坏变异 | 1 | execution ok、behavior not_observed，明确MAP_COMPONENT_ANCESTRY_MISSING |
| 修后测试加健康r008 | 0 | behavior pass，真实组件父1、refresh父5、SDK child6关联完整 |

修前修后使用同一trace、registry和fixture，真实SDK scope报告逐字段相同。变化体现在组件祖先与来源完整性被正确识别。坏实现输出中的all_other_cleanup_attempted与completion保留观察缺口，原因明确对应组件原reader吸收缺失。三个隔离运行均记录输入、真实argv/exit、读集并finally清理。单trace的family policy未知保持原报告含义，完整family另行执行。

## 两测试的窄修复

resource-harness移除component缺失时的mapReader直读fallback。owner_reports保留真实组件合并返回的报告，以及原G2合法对象关系的报告。新增component_report_sources记录实际组件父scope、refresh父scope、SDK child、原reader是否被真实reports数组吸收及报告在实际owner_reports中的索引。

observation-evidence仅对实际动态 `chart:map-refresh:<seq>:sdk` 职责要求唯一非空ownership edge、唯一组件祖先、唯一原reader来源及唯一组件汇总报告。组件/refresh/child身份、原reader吸收布尔值和报告索引必须一致，汇总报告中的当前目标item也必须与真实target scope报告相等。缺失或歧义产生明确不可观察原因。

原G2与strict map桥继续保留自己的合法scope路径。原callback、API接收者和参数、SDK进入前注入、逐item预算、首错Error身份及原时序保持。机械AST核对显示resource-harness原42个assert调用token全部保持，变化函数仅createRendererHarness和vendorCleanupObservation，其余函数token保持。c2-current及其它12测试、生产、原expected/适用性/policy/source约束角色保持原摘要。

## 最终实际验证

执行固定生产r008、map r003、formal final-r002、上一轮C2最终14快照95d001和本轮完整14快照，冻结policy JSON d4faab按原摘要复制。只复用现有node_modules，每入口300秒和64MiB输出额度显式固定。

最终7个入口全部exit0，reason均为空。

| 验证 | 实际结果 |
| --- | --- |
| C2完整family | 90/90通过 |
| 原C2入口 | 原50映射、86/86 current trace通过 |
| U02完整family | 24/24通过 |
| harness完整family | 8/8通过 |
| 冻结SDK职责 | 原24 ID全部通过 |
| 原控制 | 原3真实callback控制和12项负控通过 |
| 新组件控制 | 同一真实坏实现集成反例及12项字段控制通过 |

新字段控制覆盖空ownership edges、空或缺失组件集合、重复或多组件祖先、重复refresh边、缺原reader来源、reader未吸收、多来源、缺组件报告、来源父scope错误与报告索引错误。每项均产生MAP_COMPONENT_ANCESTRY_MISSING，无法给出其它职责已验证结论。这些字段控制在健康实际观察记录上变异，真实生产单处坏实现另有独立集成回放。

C2、U02与harness的执行错误、业务失败、policy失败、policy未知、适用缺证和source drift均为0。隔离树2558文件运行前后摘要逐项相等，自有临时树已删除。最终日志、argv和摘要保存在final-r001。两MJS完整定向ESLint与git diff --check退出0。

## 保护读回与后续责任

写前887保护引用、完整14原件和归档已保全。最终保护读回、2334个live生产源与冻结r008的逐项核对、14归档对live的相等检查及另外12测试对baseline的相等检查均保存在final-readback-r001.json。

root使用最终完整14快照接续正常54与独立r003 Delta，并处理最终状态和适用的BDD等治理收束。root先前正常54-r002使用旧冻结测试，其结果保持原身份。

完整733、正常54、真实浏览器与真实SDK完整产品链路由对应验证负责。当前交付支持本次组件祖先与报告来源观察修复候选，CR/QAC/Session/Goal结论由对应authority另行决定。

## 中文收尾检查

Closeout language verdict: PASS（中文说明）

本交接用中文说明修前误通过、同反例修后结果、实际测试层与后续责任，技术路径、固定ID及字段保留原标识。实际语言门结果在closeout-language-r001.json。
