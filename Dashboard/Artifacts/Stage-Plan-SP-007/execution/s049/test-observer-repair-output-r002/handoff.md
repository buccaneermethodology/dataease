# S049 第二轮测试观测器集中修正候选交接

## 当前状态与 authority

本轮承接DE-QUALITY-001 / SP-007 / S049的原始范围及 `validation-observer-delta-r001` 完整独立反馈，集中处理OD-F01、OD-F02、OD-F03。当前交付为测试接线修正候选及未修生产基线的驱动观察。独立Delta、生产准入及CR/QAC/Session/Goal裁定由root承接。

有效卡为 `test-observer-repair-package-r003/card.json`，canonical SHA为 `bbd96693ccb865d686a9cb12602962a4be35b334cc43d6700eb4d3c607c12c0d`，卡与builder admission均已复验。原89 case、733 trace、147 slot、51 fixture、expected、ID、argv及fixture摘要全部由原r005物化并核对。

## 精确候选与来源

本轮唯一最终归档为 `candidate-source-r001.tar.gz`，SHA为 `d41e93d263bb366d784c962c27a6fbd4c8a0573b083f6edbc94eabaf31782214`，共2545文件。相对上一最终0106fa包，6个S049文件改变，其余2539文件字节相同。变更文件为resource-traces、c2-current、wrapper-traces、check、observation-evidence及README。原输出r001和所有独立报告保留原字节。

精确归档独立安全解包到 `/private/tmp/s049-observer-r003-bhotxe7g`，逐2545 SHA匹配，只链接显式既有node_modules。实际执行通过该树中冻结Runner的executeEntry入口施加原配置限额。声明的已安装依赖、包版本、预备后端jar/classes边界见 `replay-manifest-r001.json`，本包交付源码与输入。

来源保全在开始和结束分别核2331生产源、28生产摘要或缺席哨兵、61卡引用，全部匹配。最终工作区2545文件也与归档manifest逐项一致。证据见 `baseline-bindings.json`、`stable-source-bindings-r001.json`、`independent-unpack-r001.json` 和 `final-source-readback-r001.json`。

r005 registry canonical SHA为 `fc6397e94f7987168b47a1a628a69f403168cb48e91bd868dca99d30196d72c3`，fixture canonical SHA为 `24cdb97ce552b8e63df24b1a3f7350585cb85e16ed673ad521d699450b4f5e5e`。父输入仍为cases-r002，SHA为 `02003e36d1ea7a4dbd7e58d75c3b2b1aea31d79249fb20ef5b3d62e3f4d9924f`。

## 本轮实际执行

### 唯一完整733

实际执行从UTC `2026-11-16T21:01:30.059Z` 至 `2026-11-16T21:15:42.565Z`，测得851.922362秒。Runner实际配置为1200000毫秒、268435456字节，实际exit1，error、error_code、signal为空。stdout为154,968,276字节，stderr为0字节，前后各2545项源码绑定匹配。

run_id为 `241dfb5b-7f0b-47cc-b474-2f20648efcf7`，test_source_fingerprint为 `08406ca5384c7e66f3dd9891d532100f83e51ecd0405a461377be9a4a5cd5caf`。733条全部execution ok，驱动分类421条fail、94条pass、218条not_observed。6条阶段类型结构缺口包含于not_observed，source_drift为空，87个实际读取唯一路径核对通过。

377条资源域为213条fail、8条局部pass、156条not_observed。原139条独立保守分区仍按相同身份读回为10条有驱动违例、129条not_observed。所有总数均为驱动分类，独立审查继续核实可信违例和入口层级。

本轮与上一run按733个ID比对，31条从not_observed转为pass，1条从fail转为pass。该1条为下文保留证据的rich-compare观察oracle纠正。逐项变化见 `behavior-delta-r001.json`。

### 原限C2

原维护入口 `tests/c2-refresh-disposal/check.mjs` 实际施加120000毫秒、16777216字节限制，测得23.987460秒，exit1，error、error_code、signal为空。stdout为9,597,164字节，stderr为0字节，2545项起止摘要匹配。

86条全部execution ok，驱动分类36条fail、50条not_observed。逐86身份、execution、behavior及violations与本次完整733对应行一致。完整同源校对结果在 `results.json` 的current_c2中。

### 旧52入口复用

`legacy52-reuse-r001.json` 绑定上一完整54的52条实际exit0记录，逐入口源码与argv对应源码摘要匹配。整个候选树的变化只在上述6个S049文件，新增导入readFile为Node内置。既有node_modules路径、声明的包版本和Node版本保持其已读回身份。测试可执行源码的S049逆向路由扫描只发现旧C2桥，该桥已经实际重放。

本轮实际重新执行完整S049入口与原限C2，其余52入口依据上述源码、依赖边界与既有实际结果复用。复用记录与本轮执行分别列出。

## OD-F01 不可变timer前态

generationState保留真实timer身份，同时捕获running/destroyed原始值。compareGeneration使用这些保存的标量比较，同一真实timer被clear后仍会发出timer_running和destroyed_state违例。无法读取状态的timer保留观察缺口。

`observer-controls-r001.json` 枚举8类实际prepare状态，包含renderer G2 owned/legacy、S2、richtext、picture、L7、L7Plot以及真实wrapper与Thin原链。实际创建的4个running timer分别为两个G2 resize timer、richtext paragraph timer及wrapper/Thin链的G2 resize timer，均以真实clear操作保持身份并被拒绝，保存的before running仍为true。其余4类在该prepare状态没有running timer，按实际适用性单列。

本轮再次执行8类正常/dispose/replace共24项控制，以及picture两种顺序的九项正常观察和四个真实变异负控，均符合控制预期。证据分别在 `family-controls-r001.json`、`picture-controls-r001.json`。

## OD-F02 有界政策的可达性和当前边界

applyPredicateApplicability撤除全U02对infinite_recovery_promised的无条件actual抹除。资源正式路径经completeRecordedPredicates关联具名check与原谓词，有限恢复check可以映射原expected=false，收集器保留同run/source见证，并拒绝跨run/source混合。

合成机械控制覆盖有界终态、超预算、明确无界调度、缺预算和非法计数，分别得到pass、fail、fail、not_observed、not_observed。另有1条超预算与23条有效见证混合控制，整体政策仍fail。14alias的故障传播、当前variant应贡献字段缺证以及全C2未知控制也分别验证。合成控制只证明收集与映射逻辑可达，产物有synthetic_only标记。

当前真实vendorTrace记录实际API进入、局部注入尝试及terminal_report_present。它尚未取得同资源有限预算、终态和待调度量的联合事实，因此24条真实U02的该政策仍保留具体unknown。recordBoundedRecoveryCheck当前用于机械控制，实际driver中的未来真实事实接线继续交独立核对。原vendor内部partial_unknown及未知保留报告的条件义务继续保留，当前once成功序列不贡献内部失败actual。

完整同源政策中，8项timeout、8项query-adapter、5项DEV权限、6项negative-controls共享规则均pass。regression的原来源、正常成功一次、原40/7/9、50个演进身份均pass。2项政策有驱动fail，分别为failure_retry和entered_partial_vendor_reinvocation，10项政策仍not_observed，包含sentinel、5个vendor内部异常政策及其余条件义务。整体维护入口保持exit1。

## OD-F03 映射与计数层级

8条POSITIVE的customFilter通过真实canonical_filter tree/check接回，原expected tree、实际tree、check oracle及来源指针分列。6条POST-ADOPT的cleanup_errors接回cleanup_errors_reported_without_sensitive_data，原描述字符串保留为expected，实际布尔与比较oracle单列。14个别名均已映射，8条正向case为pass，6条POST仍保留实际违例。

query、DEV、negative-controls和regression的共享表以明确variant角色及同源矩阵关联。本条未创建其它variant时记录本条未贡献，本条应贡献字段缺证时仍为适用unknown。跨trace actual不复制到本行。DEV实际请求计数与原hook/renderer来源摘要共同约束本轮未新增接线边界，来源层级在原观察中单列。

原40owner从当前child的40个case_results读回，7shape从identity.api_shape_guard_self_test_count读回。9项演进从当前S048-QUALITY-EXTENSION下dependency-evolution-positive-and-negative读取，逐项匹配missing-record、dependency-byte、wrong-old、wrong-new、wrong-scope-source、wrong-original-bytes、unknown-second-mapping、scope-byte、missing-source，核每项非零且有EVOLUTION/ENOENT错误、normal exit0/case_count40/creation_regression exit0和historical RED拒映射。原39 case/184轨迹总分母独立保留。

八wrapper的delegate/body进入数与实际SDK销毁次数分别记录。candidate两种顺序均为delegate3、原body进入2、同目标SDK销毁1。三个旧handle各序列为delegate2、body1、SDK销毁1。未来cleanup item尚无真实登记时，released_success_count_per_slot、max_retryable_attempts、expected_fault_slot_attempts保留结构未知，真实unhandled rejection及未继续调用其它node的反例继续贡献。

共享query核查还发现原rich-compare驱动将缺席的fixture.chart.resultMode作为oracle。真实run前canonical与wire均为all，原expected为preserved。现改为捕获真实before canonical的all再比较实际wire，before值独立保存。targeted-r001原伪fail保留，修正后的query-adapter-r003实际8条pass，原expected及fixture字节保持。

## 原358/116机械标签分轴

`gap-taxonomy-dispositions-r001.json` 逐358个原谓词、116条原轨迹保留角色和当前状态，当前40项pass、7项fail、311项not_observed。该清单记录标签与义务的分轴。

| 原角色 | 当前逐谓词读回 |
| --- | --- |
| 148 owner/recovery或复合guard | 148项unknown，72项composite_witness_incomplete、76项production_recovery_not_reached |
| 14明确alias | 8项pass、6项fail |
| 1 legacy模板 | 1项unknown |
| 24 slider正常释放/未来故障 | 4项pass、20项unknown |
| 121共享表角色 | 20项pass、101项本条未贡献 |
| 26 regression元规则 | 8项pass、1项fail、17项unknown或本条未贡献 |
| 24未来阶段类型 | 24项production_structure_absent |

剩余5个test_observer_missing标签分别为TYPE-SWITCH完整legacy模板后继renderer观察，以及4条slider释放故障尚未触发情况下的新代观察。slider已有正常处置后同identity callback保留及实际remove调用零次的有界证据，未来故障/预算子义务继续单列。U01补偿路径与阶段类型保持原义务，由相应真实结构出现后的同身份入口承接。

## 最终文件与后续核对

五项交付为 `handoff.md`、`results.json`、`baseline-bindings.json`、`candidate-files.json` 和 `finding-dispositions.json`。完整执行原始数据在 `full-733-r001/stdout`、`c2-original-limits-r001/stdout`，实际限额、时间、exit及起止源码在各自command.json中。检查器ESLint和git diff --check退出0。

原output-r001、0106fa最终包及其6dc738运行base、旧1ed903/588分类、139分区、OOM、ENOBUFS和全部原始失败继续保留。当前最终源码与原件停写，root和独立Validator可按固定摘要核本轮实际修正、未验义务与可信业务反例，再裁定后续生产入口。
