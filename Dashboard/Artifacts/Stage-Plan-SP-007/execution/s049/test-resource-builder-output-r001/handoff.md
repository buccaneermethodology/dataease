# S049 资源测试支持阶段性交接

本次交接为 `partial`，绑定原资源卡 `SP007-S049-TEST-RESOURCE-r001` 与执行时的 `cases-r004`。该输入包含89个case、733条trace、50个物化fixture及147个资源slot。原资源分派377条与C2现行86条分别记录。完整统一RED、生产修复、独立验收和CR/QAC关闭仍由后续治理入口确认。

root已在本轮结束时组织r005输入切换。本lane交接保留旧r004执行时点及源身份，后续资源新卡承接51fixture与六条创建门修正。

## 当前候选文件

候选源码仅包含原卡三个测试文件，精确摘要见 `candidate-files.json`。

| 文件 | SHA-256 |
| --- | --- |
| resource-harness.mjs | 3b128113b23af3e164fe28f81ac0a41f5c74bc2bc72dfe55374f5a2c6000f158 |
| resource-traces.mjs | 60c6459f15a9ad80f379ea93110d2951ca1f04bafa99d979e907e22a9e2f1039 |
| c2-current.mjs | c7ecc19b1a266316dc8366866c15313332eaf099553c6ce0246b07ef6deccf6e |

`runResourceTrace(trace, fixture, registry)` 与 `runC2Trace(mapping, registry)` 保留原接口，后者兼容单条现行trace。共享工厂支持预加载、同步挂载、原Thin父子层级、完整prepare输入及SHA、封闭hydration来源、真实同bundle Vue/Pinia身份和finally清理。`runPictureFinishTrace`辅助四条仍归主lane调度。

SDK方法、SDK图元和DOM协议使用有界seam。实际SFC、Store、first-party清理函数、原异步控制流及真实资源调用进入观察。实际浏览器、真实权限、数据库和产品保存重开验证仍留在原后续责任中。

## 已执行证据

### 原完整377条运行

`resource-results-r006.json`完整保留377个唯一ID及五个测试依赖的逐row摘要。该轮源码身份一致，原始结果为364个行为失败、1个行为通过和12个执行错误。

其中 `setEdit-timer` 与 `editCursor-timer` 双顺序共4条曾误映射到 `paragraphTimer`。这4条旧结果退出有效slot覆盖，原件继续保留。该轮其余结果与后续修复轮按各自源码版本解释。

### 当前同候选十条定向核验

`focused-current-ten-r001.json`与本次三个候选源码摘要一致。

- `document-cleanup-last`双顺序及U02的L7Plot、L7 Scene两种before-effect场景，共6条执行成功并取得原fingerprint的行为失败。document监听通过实际采用建立，目标按真实cleanup数组末项选择。vendor故障位于原map handler的真实destroy委托点。
- `setEdit-timer`与`editCursor-timer`双顺序共4条保留 `ANONYMOUS_TIMER_RELEASE_MAPPING_GAP`。AST观察唯一绑定原函数的setTimeout。真实DOM双击经过原setEdit、reShow和editCursor链创建timer，完整dispose/unmount后同timer仍pending，匹配clear调用为0，回调随后实际执行一次，原guard阻断晚到副作用。
- 活动阳性控制实际出现编辑标志、setContent，以及editCursor的range、focus和TinyMCE init调用。退役后guard有效属于本次已观察的正面事实。释放异常注入与两轮策略仍待有效证明，用户可见失败未观察。

### C2现行86条

`c2-results-r004.json`绑定本次稳定候选，实际执行50条演进映射的86条现行trace，结果为32个行为通过、54个行为失败、0个执行错误。

报告包含实际 `run_id`、registry摘要、fixtures摘要及runner源码摘要，每row同时包含 `id`、`trace_id`、`fixture_id`和`fixture_sha256`。本轮run_id为 `resource-stable-partial-r001`。54个失败保留未修生产在有限重试、完成报告与首错保留方面的实际观察，独立可信RED核证待续。

CLI无参数完整运行86条，`--case`和`--scenario`按冻结身份选择。重复、未知及空参数均已负控验证。

### 清理与定向检查

`focused-checks-r001.json`记录8个负控全部通过，包括load失败、mount失败、cleanup失败反馈、无效注入锚及四种C2 CLI错误。三个文件的Node语法检查与定向ESLint通过。

`baseline-bindings.json`记录14个原resource-slot生产源文件与4个冻结设计输入的实际摘要相符。状态投影单列在 `authority-delta-readback-r001.json`。原卡59个ref中，ledger已由root更新delivery状态并保全旧字节，生产与oracle绑定独立核验。

## 创建与释放边界缺口

`fixture-creation-gap-r001.json`和对应probe已按root要求冻结保留。

- picture carousel两条原fixture显式 `threshold.enable=true`，创建门要求该字段为false。
- owned-line的column背景和selection RAF四条受原column类型门约束，SFC owned caller同时要求line。legacy-bar正向对照已实际创建相应资源。
- 这六条输入修正由root组织的r005窄rebaseline承接，原ID和总分母保持。

slider pointerdown双family、双顺序共4条采用root限定的普通处置候选规则。原函数真实注册了同一SDK target的callback与capture，完整dispose/unmount后原callback保留，匹配remove API调用为0。`injection.status`如实为 `required_release_not_attempted`，`hit_count=0`。当前证明范围为未解绑，异常注入和全部重试策略待续。源中实际release出现后，driver会选择真实remove入口进行before-effect验证。

## 历史失败与独立重放

初期长进程未完成JSON的未处理拒绝及275后Node heap OOM记录在 `historical-process-failures-r001.json`。这两轮属于执行失败。后续377采用逐trace独立进程，主lane另修复了bundle父引用及Vue全局setter/HMR生命周期。

`clean-replay-manifest-r001.json`保留早期包身份。`clean-stable-candidate-sources-r002.json`已固定新干净副本的六个factory依赖与原生产基线。该最新副本本轮仅完成准备，C2尚未在其中执行。后续同r005共同候选的干净树、runner与replay核对仍待完成。

## 交接时的运行状态与下一入口

本lane所有旧r004长进程及已知handle已结束，三个候选源码停止写入。下一入口为root下发的新资源r005卡，承接新registry、51fixture、六条输入修正以及完整377/733同一候选重放。四个匿名timer与四个slider普通处置观察继续进入独立RED读集。

`results.json`为本次机器可读阶段性摘要。各版本运行保持独立，当前全377/733统一结论仍待新整合运行。
