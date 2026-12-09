# 原回归入口的真实依赖与兼容维护

本轮位于原 S049 修复影响回归范围，保持原24CR、11QAC、七Session与10/24、QAC02关闭集合。原53个入口的路径、argv、顺序和原56来源分母保持。root在完整冻结生产r004/测试r009树运行旧53，43通过、10失败；实际stderr/stdout、退出码、timeout和源码摘要见 production-legacy53-r004-r001。该结果不等于10项生产缺陷。

生产最终 r006 已冻结停写，完整2334源归档 SHA 为 `c72edd3fbb614fe6c823ac86731b6a07013f74ce3504b4e535d2124ea9e5d566`。root逐2334主源与归档、245最终绑定输出已核对。原公共scope.instance:T/identity、多代drain、Error[]身份/顺序/统一通知已修复。原23helper剩4条、10reentrant剩4条停在旧exact事件序列与已批准F03最终轮的差异上，原assert和失败保留。

本任务由同一Builder在生产交接停写后承担测试维护角色。生产源码全部只读，独立验收仍由单独Validator承担。另一测试Builder独占S049 resource/harness/C2六路径，本任务不写这些路径或消费其演进主文件；每次运行固定完整生产r006和明确测试闭包。

## 当前六个维护入口

maps/check-dot-loaded-r001 与 maps/check 的partial loader未接真实 G2TooltipCarousel.cleanupForChart 及依赖。renderers/check未接真实createFilterPasteCleanupScope，失败路径还导致当前120s超时。tooltip/check提取逻辑遗漏新增cleanup import。paste/check缺新真实owner/journal入口，正常采用已返回false。g2-render-ownership/component-check存在partial依赖与旧cleanup观察差异。先逐原case核生产、原约定与替身边界，不能预先认定全为harness问题。

只允许六个列明test文件、确有复用必要时的 tests/quality/s049-legacy-regression 支持目录，以及新 legacy-regression-output-r001。其它测试、原Runner/inventory、ERBE、fixtures、所有生产/SDK、旧输出和其它任务Skill只读。新增支持目录不得存放未使用的helper，不引入测试框架或依赖。原纯helper check/reentrant两文件当前只读。

接通真实cleanup、Carousel、owner/coordinator模块，复用已有可靠loader或最小实际依赖适配。保留原this、参数、返回、错误身份和生命周期效果，未知import立即失败。不能补noop scope、fake success、宽松默认对象或手写回滚模型绕过新路径。原断言仍须证明其行为和正常/故障分支，失败传播、finally全局恢复、组件卸载和独立tmp清理继续。

六个入口的纯接线问题可以在原断言不变的前提下实施。如果原断言与F03有界清理政策确实冲突，先在输出中列精确旧/新语义、原case ID、原源码/契约位置、行为风险与最小反例，当前不修改冻结expected或把该差异直接改成通过。真实生产兼容回归给具体证据并交root，不改生产求绿。

## 原G2八条历史事件差异

读取 production-lifecycle-repair-output-r001/legacy-policy-delta-r001.json 以及原23helper/10reentrant的全部原ID、steps和assert。可只读重放，确认恢复后的非空身份和Error[]兼容。给出 machine-readable 的当前政策演进拟稿 legacy-policy-proposal-r001.json，逐条保留原oracle身份及旧事件，拟定仅由原F03推出的当前事件/状态、比较方式、原始依据与反例。不得直接抄当前actual作为oracle，也不得删去重入/错误/通知断言。

纯helper和reentrant当前source保持原字节。root会冻结拟稿并安排独立语义核查，再提供匹配的后续写域与固定输入。本任务先交上述拟稿和原六入口的有界适配候选，原历史快照与RED runner保持原样。该阶段边界来源于项目SGE的G03，改变正式测试oracle前需固定预期及独立核查，当前接线修复继续推进。

## 运行与交付

可在自有隔离树组合完整r006、冻结基底、明确的本轮六文件/支持模块快照，逐原入口运行。原C2 current由另一lane维护，其派生入口暂不重复长86或733。quality/check-harness是paste等修复的派生检查，可以按原argv只读重放。原Runner默认120s/16MiB保持，不能提高限额掩盖挂起。

交五件、逐文件写前/后摘要、最小diff、精确测试快照、旧53到本轮实际验证的映射、上述G2政策拟稿和完整读回后停写。源码与测试不能组合演进中的他人文件。主错误与清理错误分别保留，所有失败和unknown照实记录。root继续最终完整54/733、独立验证和Dashboard，当前不关闭CR/QAC/Session/Goal。无安装升级、服务/业务库或Git写操作。
