# S049 六条源码形式映射修正的最小Delta交接

## 当前交付及authority

本轮处理 `validation-observer-delta-r002` 的唯一S049-OD2-F01，依据 `source-form-repair-intake-r001.md` 和原Validator已确认的 `source-constraint-role-clarification-r001.md` 完成最小修正。有效卡为SP007-S049-SOURCE-FORM-REPAIR-r001，canonical SHA为 `474b9caa7a0395255dd45c4d7cba54be04d87ae672a867f1cf6dbaa6ac8fd8d9`，卡及builder admission均已复验。

交付状态为六条测试修正候选及分版本Delta证据，供窄独立复核和root后续有界准入裁定。五项源约束仍保留原expected=false、原case身份、来源、负责方和检查时点，当前状态为pending_independent_source_review。生产准入及原CR/QAC/S049/Goal裁定由root处理。

## 精确候选和版本

最终归档为 `candidate-source-r001.tar.gz`，SHA为 `003bba8306de72777125355f80445ff04e00ae4c1f852258a79fb9fcc99bcf32`，2545文件。相对d41e93基线有4个S049文件改变，其余2541文件字节一致。变更文件为wrapper-traces、observation-evidence、check及README，harness和check-harness保留原字节。

独立安全解包树为 `/private/tmp/s049-source-form-final-fdig1m1h`，逐2545 SHA匹配。实际定向控制树为 `/private/tmp/s049-source-form-controls-viga5frp`，两形式补丁及guard省略控制结束并恢复后，其2545文件也与最终归档逐项一致。两树只显式复用既有node_modules。

正常定向测试源指纹为 `c7ed7d2fed4dca901b08f701788f8cd8599b601b0d9512d23a39f85dc9b61745`。生产版本事实由每次实际source_refs单独记录。注释、空格及guard省略的控制版本在results.json中有明确覆盖路径、修改前后SHA和对应run_id，所有读取引用均已核对。

开始及结束分别核2331生产源、28生产摘要或缺席哨兵、38卡引用，全部匹配。最终工作区2545文件也与manifest匹配。原89 case、733 trace、147 slot、51 fixture、expected、ID、fixture摘要和argv由冻结r005保持。

## 实现内容

### 非扩范围源约束

删除capability_boundary_sources_preserved到deferred_modules_wired的业务映射及两个旧SHA判定。DEV只记录当前实际装载版本、能力分派和permission请求事实。deferred_modules_wired保留原expected=false，证据角色为source_constraint，actual缺席、状态为not_observed/pending_independent_source_review。

原约束来源指向原始请求与角色澄清。负责方为S049生产实现准入及最终独立source/diff/接线审查，S053完整包继续对账。每次生产源码变更后重新绑定源审查证据，时点和Node实际贡献字段随原case进入报告。

行为、overall和CLI退出限定runtime_behavior_and_runtime_policy范围。源约束有独立source_constraints状态与items，原值和责任继续存在。DEV5的适用运行行为和运行矩阵满足时为runtime pass/exit0，同时五项源约束继续pending。原Goal完成门继续消费相应有效独立证据。

### 身份先于metadata读取

metadata-mismatch沿真实query、actual prepare、ready和metadata getter观察。readyTransform保留原首参数及返回语义，并提供实际prepare input和child的第二上下文。hydration仍位于原try/catch边界，既有回调的首参数兼容性已实际验证。

getter通过原handle属性descriptor安装。原descriptor的get只在生产真正访问新getter时调用，观察器在ready回调中取得descriptor而不预读该getter。事件仅在harness.run窗口记录，关闭窗口后冻结事件，再执行诊断、JSON投影和清理。

合法响应身份的真实事件为query_outcome_return、actual_prepare_entry、actual_ready_return、production_metadata_get，各1次，wrong-kind仍返回paste_response_invalid。无效响应id的真实事件只有query_outcome_return，prepare、ready、getter均0次，返回paste_response_invalid。query字段匹配只记录响应事实，拒绝先后性由实际未到达ready/getter的对照验证。

## 实际重放与负控

| 运行组 | 执行身份 | 实际结果 |
| --- | --- | --- |
| baseline-dev | run `2c336420-9977-4101-bd77-f9ef15ba22e7`，DEV5 | 5条execution ok，runtime pass/exit0，五项source_constraint pending |
| baseline-query | run `77bca7ac-bce3-4cc7-b7c9-182fc0a16976`，query8 | 8条execution ok，runtime pass/exit0，8项运行矩阵pass |
| comment-only-dev | 原独立comment-only-control.patch，隔离树实际应用 | DEV5 runtime pass/exit0，dispatch仍为0/0/0/0/1，源约束继续pending，当前hook版本差异留存 |
| layout-only-query | 原独立layout-only-control.patch，隔离树实际应用 | query8 runtime pass/exit0，合法getter1次、无效身份getter0次，来源差异留存 |
| identity-guard-omitted | AST识别真实id/type/render身份guard并将条件改为false | metadata原trace runtime fail/exit1，无效id真实到达prepare/ready/getter各1次，顺序谓词actual=false |

guard省略对照在自有临时树执行。定位依据AST中的三个response/wireRequest身份比较及真实拒绝分支，实际getter由生产访问触发。该受控版本仍返回paste_response_invalid，顺序谓词根据真实提前getter访问拒绝，形成与返回文案独立的见证。原工作区生产写入数为0。

上述5组均execution_error=0、source_drift为空。每组的实际argv、fixture摘要、测试源指纹、生产来源和run_id在 `form-controls-r001/results.json` 及原始stdout中保留。

## 机械一致性与回调兼容

`gate-callback-controls-r002.json` 记录3组门控制、256种原运行门组合及2组回调兼容控制，全部符合预期。

- 源约束待审保留runtime pass/exit0，原expected=false仍无已验证actual。
- 当前分派出现真实断言失败时，源约束分层继续保留运行fail/exit1。
- 当前应贡献运行字段缺证时，仍为not_observed/exit1。
- 256组execution error、源码漂移、业务失败、政策失败、结构缺口、适用缺证和单/多轨迹政策组合，与原门表达式逐项一致。
- 原ready首参数、同一handle、返回和正常采用结果保持；新增上下文只提供实际prepare input及child。

首次gate-callback控制在投影Vue代理时使用structuredClone，引发DataCloneError，发生于控制脚本的结果投影阶段。原r001脚本和stderr保留。改用JSON安全投影后，r002完整重跑通过，恢复过程的现行测试源码变化数为0。

定向ESLint和git diff --check退出0。早期工作区dev-r001/query-r001的指纹为49463e8f版本，保留为开发期原件。当前正式Delta使用form-controls-r001下的c7ed7d2f版本。

## 733分母中的证据关联与复用

`delta-replay-map-r001.json` 按冻结ID关联6条当前修正证据和727条d41e93原证据，合计733个唯一ID。13条新正常运行中，7条query为额外矩阵见证，与727条原证据存在ID重叠，分别保留版本和责任。

原完整733执行身份继续绑定d41e93归档、run `241dfb5b-7f0b-47cc-b474-2f20648efcf7` 和指纹 `08406ca5384c7e66f3dd9891d532100f83e51ecd0405a461377be9a4a5cd5caf`。该原run报告为94 pass、421 fail、218 not_observed。当前候选以13条正常Delta、形式对照及机械控制贡献自身证据，证据映射逐条标明原/新来源。

`reuse-analysis-r001.json` 记录归一AST的具体函数影响集。wrapper除createWrapperHarness上下文扩展、runCapabilityTrace和两个新顺序观察函数外，其余函数保持；helper的变化由DEV/deferred角色分支限定；check原行级行为判定保持，新增运行门函数的256组合已核等价。727条原结果经当前公共投影机械求值后，原predicate、violations、适用缺证、政策义务及观察缺证逐值一致。该操作仅验证投影兼容性，执行证据仍引用其原run。

C2的c2-current/resource-traces/harness/controlled-clock原字节保持，直接使用的evaluatePredicates和observedFingerprint归一AST保持，DEV源角色分支对C2不命中。其86条原限执行与旧52入口按d41e93及此前完整54来源责任复用。其它生产、输入及非S049测试字节保持。原未来item/report/type/recovery/legacy/slider和vendor内部图义务继续在原证据及映射中保留。

## 最终交付

五件为 `handoff.md`、`results.json`、`baseline-bindings.json`、`candidate-files.json` 和 `finding-dispositions.json`。完整版本关联在 `delta-replay-map-r001.json`，来源保全在 `final-source-readback-r001.json`，当前源约束原值、owner、检查时点与运行范围在结果及处置表中保留。

当前源码和交接原件已冻结停写，交root与本轮窄独立Validator复核。所有历史输出、独立发现、原patch、失败及原完整运行保持各自身份，后续有界准入由root裁定。
