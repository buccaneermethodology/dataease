# S049 r008 与最终测试维护包独立增量审查

沿用 implementation-review-r001 的完整审查序列。本轮为唯一 F01 修复的 blocker-fix Delta，原 CR05/07/11/13、QAC04/06/08、24/11/7 和已关闭 10/24、QAC02 保持。用户要求先核事实与原指令再执行，原报告和 Builder 自验均须独立核验。

## 固定输入与本轮检查

以 validation-implementation-r001 四件为已完成完整基线，当前生产 r008 的2334源归档、manifest、r007→r008最小diff、全S049 22路径diff与Builder五件已冻结。逐行复核319行地图增量、三个 F01 窗口及同 family，并复核新地图r003测试的可信RED/GREEN、35条原冻结场景和14额外控制、原317保持依据。检查晚到 draw、同Scene多wrapper、旧刷新与当前owner、两个timer、cross-library及真实清理报告；不能只看exit0。

正式G2 oracle final-r002五源码归档、完整diff、五入口实际结果、138有效变异与原callback/this/args/return/首错身份控制一并审查。两个无源计数更正 component18→6主8supplement及嵌套子情境、helper其它15→19必须按真实清单核对。冻结 legacy-policy-candidate-r003.json 是运行正常入口的额外只读输入，隔离树要按摘要复制。

C2三测试适配仍在唯一Builder lane完成，只允许 c2-current/resource-harness/observation-evidence，保护生产、地图、formal五文件、其余11测试、原cases/fixtures/runner/clock。最终14快照、三路径diff、五件和root正常默认54再次运行结果，稍后以追加的摘要绑定 supplement 提供。当前先审上面已冻结生产和formal包。不得预签最终结论或自行重复733；收到最终补证后复验卡基线和补证摘要，继续本轮审查，不新增轮次。对C2必须核真实before-marker注入、instance接收者、WeakMap scope/原reader/组件merge父子链、非空其它职责、错误对象身份，检查负控确能拒绝坏实现，禁止从expected填actual或空集合真值。

正常54前轮52入口exit0，原C2和733入口失败为完整保留事实。最终正常54完整运行后，独立重算54身份/顺序/退出、733/147映射与原89/51分母、runtime政策、2334当前source、5条deferred source约束；复用未变r007结论时明确范围和版本。只按最终实际层级给CR候选处置，浏览器、SDK内部、服务端持久化、真实权限和最终closeout状态绑定留原边界。

读写只限新 validation-implementation-r002，自有tmp和现有依赖可用。禁止改生产/测试/旧材料/原oracle/状态，禁止安装、服务、业务库和Git写操作。首阻断后扫完全部已声明维度，区分合同阻断、非阻断维护项、未覆盖证据。最终四件 review-r002.md、findings-r002.json、case-decisions-r002.json、read-manifest-r002.json齐后停写。本轮不重置既有审查预算，实际Dashboard/BDD收尾后再独立做最终状态绑定。
