# SP-007 修正版规划登记独立审阅

- reviewed_at：2026-11-11T00:53:40Z。
- reviewer/source：独立审阅 lane `/root/registration_review`；不是规划材料作者，未代作者修复输入。
- snapshot_id：`SP007-REGISTRATION-r003`；审阅模式 `full_baseline`，parent 为 null。旧 r001、r002 仅作为保全历史读取，不作为本轮通过结论。
- 有效卡：`registration-review-card-r005.json`；canonical SHA-256：`4962271b9b9aed8f8b71161ca34e46b05c0a8c99521119338c0acab315e13109`。接收端 validate、render 均通过。
- as_of_state：HEAD `b7edf94903f4b26d5124294ee51febb5ca1135a5`；五个 Dashboard 索引合计 +37/-0，index 无暂存差异；DE-QUALITY-001、BI、SP、S047–S053 均待办，修复与独立处置均为 0/24。当前候选包已登记，尚未由本报告产生任何修复启动授权。

## 任务理解与结论边界

本轮交付是把用户提出的24项审查发现整理成可追溯的未来任务，并在用户要求核查原指令后修正不准确的事实与实现预设。审阅检查这些登记是否完整、一致、保留历史且不冒充修复完成。静态代码阅读用于检查修正是否合理，不证明24项均已运行复现，也不作产品验收。

**登记审阅 verdict：pass（规划登记有界通过），阻断项0。** 当前可说明修正版规划已登记；未来修复 Goal 未启动。没有执行产品测试、构建、安装、服务、数据库操作、暂存、提交或推送，没有创建运行中的 Goal、派发修复 Builder 或生成修复 Goal 的 Stop Gate。

## 阅读清单与证据完整性

已读根 AGENTS、项目 SGE kernel、独立 validation recipe、写前保全与单向收尾规则、适用 Validation/语义审阅清单；读取原始 `source-request.md`、当前 README、Goal、Stage Plan、24项台账、planning-context、instruction-assessment、更正后的自检和有效卡，以及五个 Dashboard 索引的完整 Git diff。

已解析写前 baseline、15个冻结文档输入、39个静态来源输入、r001/r002保全清单、当前规划 JSON 和两项观察记录；独立重算摘要，不采用作者的 `passed` 布尔值替代复核。对39个来源均核摘要；其中地图 Java/runner/cases、历史 Symbolic 运行审阅、粘贴发布与结算、空引用重建/carrier、异步模型/Select、renderer metadata 和 watchdog 已按本轮更正重点阅读源码或相关段落。其余来源用于台账位置和绑定完整性检查，未宣称本 lane 对39个文件逐行全量重审。

原方案覆盖由 `source-request.md` 对照当前 Goal/QAC、Stage Plan和逐项台账完成；显式更正由 instruction-assessment 记录。24项完整报告没有 durable 逐字导出，台账已如实标明聊天静态审查的结构化投影；本报告不将其称为原报告逐字保全。旧产品验收、历史运行报告及其被引用整包未重新运行或全量重验摘要。canonical KB、BDD和产品运行验收不适用于当前纯登记交付。

## REG逐项判定

| 检查点 | 结论 | 独立核查依据与上限 |
|---|---|---|
| REG-01 | 通过 | 按实际表头解析BI的10列、SP与Sessions的11列；BI、SP及7个Session各有唯一行，全部todo，TSP与状态/授权/证据/下一步齐备，Sessions唯一归属SP-007。文档明确未授权启动；未把决策记录完成混同修复完成。 |
| REG-02 | 通过 | CR-01–CR-24连续唯一，各有来源、影响、计划、验证、QAC和唯一负责Session。复算映射与原方案相同，处置/修复/独立关闭均为0/24；运行复现、独立处置保留null，未将本轮静态复核算作闭合。 |
| REG-03 | 通过 | 原方案原文SHA仍为`6c43bb7d85d389093ed6ad605aafa8f79474f570ee5931930218cf8519c92894`。7个Session、技术依赖、固定串行顺序、DEV49逐项对账、候选不自动接线、历史证据与S041–S046责任保留；事实/修法更正另列，没有删除原24项义务或追加CR25。地图改为评估已有保护及具体缺口。 |
| REG-04 | 通过，有并发文件说明 | tracked完整diff只有五个索引+37/-0，无删除、无暂存差异；15,976条tracked清单与写前基线一致。五份备份SHA正确且逐字节等于HEAD，旧行原序保留；r001的17份、r002的14份保全文件摘要全部吻合。当前登记候选的未跟踪文件集中在SP-007材料和本登记观察；另有下述外部任务记录，单独排除。 |
| REG-05 | 通过 | 当前规划JSON均可解析；15/15冻结文档、39/39静态来源SHA全部匹配。独立链接解析包含`:行号`的源码链接，共核30处本地引用，未发现缺失，唯一未产生者为本报告预声明输出槽位。作者28处限定链接自检不替代本次检查。没有预填修复成功、修复Goal终态或未来回执。 |

负责映射独立复算：S047＝17–20；S048＝1–4、6、14；S049＝5、7、11、13；S050＝8–10、12、16；S051＝15；S052＝21–24。S053负责全量复核，不代替上述唯一处置归属。

完整 tracked diff（`git diff --binary HEAD`）SHA-256为 `fed93424a09b306cfc95bb3de9d7bc4b8ed91d96371e5372b07175768f2a1b34`；`git diff --check`退出0。登记自检的23条合并检查只是作者检查数量，不是23项产品测试。

## 关键更正的独立复核

1. **地图回归存在，存在边界也保留。** Java实际构造SymbolicMapHandler，Provider查询seam把生成SQL交给内存H2执行；包含聚合、明细ID、代表行、过滤/方言继承、输入不变与两次查询检查，cases实际11例。runner依赖既有jar/support classes，并有外部Provider/连接边界，不能提升为真实权限和所有生产数据库验收。历史SymbolicFreshRuntimeValidation-r002确实记录隔离clone、真实HTTP和正常退出重开，但其自身保留“无新save/paste”、真实权限未验等限制；修正版没有抹去该历史，也未重新宣称当前通过。
2. **本地存在不等于干净检出可得。** 对地图Java和runner执行`git ls-files`均无结果；`git check-ignore -v`均命中`.gitignore:43:/core/core-backend/`。修正版已将源码/cases/依赖的交付与重建路径核对纳入S047、CR-19和QAC-08，不擅自改忽略规则、添加跟踪或把本地可见写成已提交可检出。
3. **粘贴一次结算事实成立。** 发布段先resolve成功再处理旧节点；requestMvpFilterPaste的finish有settled保护，observation更新只接纳pending。故不能由后续清理抛错推断成功必被反转；提交中途逐项写入且无恢复的静态风险仍有依据。修正版两者分开，未来仍需实际故障注入。
4. **空引用政策没有被实现方便预先裁决。** rebuild循环内初始化Map，输出直接keys的路径与carrier非空约束均可见。当前QAC-05及CR-08验证要求已区分“原合同允许则合法空结果、禁止则明确错误、未定义先冻结”，没有强制所有模块统一拒绝。
5. **结构调整不以相似文字替代职责判断。** 独立用difflib逐行重算三组相似度为96.47%、94.76%、96.46%，吻合更正。metadata类型并非第三份相同library数组；纯模型与Select确有身份/请求域差异。当前允许共享最小转移或保留独立oracle并作差异测试，避免为消重破坏验证独立性。
6. **watchdog结果按契约区分。** 源码记录reason、child_reaped、returncode，外层返回主要表达清理完成；自然非零不直接传播的路径存在，但不足以认定旧验收已误报应用成功。自然失败与预期stop/TERM/租约结束已在当前QAC-09分开；历史脚本保留，不把全部预期停止一律改判失败。

上述更正均有静态依据；未运行这些测试或工具，不能把本段当作修复GREEN或新的独立运行验收。

## 阻断、非阻断与并发文件

当前登记合同内阻断项：**0**。无需由Builder修复当前登记输入；不得因此自动进入产品Builder。

保留的非阻断限制：原报告逐字导出缺失、旧运行整包未重新核验、24项未运行复现、本地ignored回归的干净检出可得性尚待未来核实。前两项已限定本报告声明，后两项已保留在未完成任务内，不是此次登记可以关闭的义务。

完整Git状态中还观察到`Dashboard/Artifacts/Goal-DE-GOV-003/data/tasks/TEST-DASHBOARD-20261110/v001.json`，SHA-256为`99fab7a08d72edab05501b7378a6dbccc7941f0d6dd9342a1123f482da26451c`。其自报task_id为TEST-DASHBOARD-20261110、task_family为static_test_coverage_dashboard，来源指向另一份docs/testing-dashboard文档；实际执行者unknown。它与本登记任务不同，本lane没有修改、审定或吸收该记录，也不把其completed状态算成本Goal成果。该并发文件不改变15个冻结文档或39个来源摘要，当前结论限定为本候选包。

本任务观察v001仍为in_progress，未知时间保持null；未把未来7个Session计为已执行样本。后续观察追加记录属于下游结果记录，不得倒写本报告的as-of状态；本报告不预审尚未生成的记录。

## 设计冻结与实施入口判断

**Design Freeze Validity：PASS（仅规划登记边界有效）。** 原24项义务完整保留，原方案和两轮旧字节可追溯；新指令导致的事实及实现预设修正显式记录，没有用原指令本身证明事实、用自检替独立审阅或将Dashboard提升为产品真相。

**Implementation Entry Readiness：NOT APPLICABLE（本轮未授权启动实施，不能凭本材料直接启动Builder）。** 最小未来入口为S047：获得明确启动后重新检查工作区/能力，核实24项和维护入口，处理干净检出可得性、类型正反例与harness证据边界，再冻结相应合同/反例、完成独立预审及匹配准入。之后严格S048→S049→S050→S051→S052→S053；本次登记不代替这些准入材料。

未来误用场景及当前约束：只读到“规划已登记”时仍须检查todo和明确启动授权；看到H2源码时仍须核对ignored跟踪/依赖和具体运行环境；看到“消除重复”时仍须保留独立oracle/模块合同差异。当前Goal、Stage Plan和更正记录已对这三类误用作出明确限制。

Scope Narrowing / Overclaim检查：未见未经批准删减原24项分母或提前关闭；事实和修法更正保持原义务开放，由未来逐项反证/修复及独立复核决定处置。KB/Dashboard分层适当：当前写入执行规划和证据边界，没有形成新的canonical产品结论。

本报告只允许说明：**修正版规划登记通过独立有界审阅；修复Goal尚未启动，修复0/24，独立处置0/24。** 不生成或预判未来Stop Gate、Goal完成、真实权限通过、生产就绪或不存在其他缺陷。
